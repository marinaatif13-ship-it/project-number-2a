// =============================================
//  BACKEND SKILLS - Node.js + Express API
//  Complete server with authentication, database, and caching
// =============================================

// =============================================
// 1. SERVER SETUP (server.js)
// =============================================

const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const compression = require('compression');
const rateLimit = require('express-rate-limit');
const { body, validationResult } = require('express-validator');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const mongoose = require('mongoose');
const Redis = require('ioredis');
const nodemailer = require('nodemailer');

// Configuration
const app = express();
const PORT = process.env.PORT || 3000;
const JWT_SECRET = process.env.JWT_SECRET || 'yagabags_super_secret_key_2026';
const MONGO_URI = process.env.MONGO_URI || 'mongodb://localhost:27017/yagabags';

// =============================================
// 2. MIDDLEWARE
// =============================================

// Security & performance
app.use(helmet());
app.use(cors({
    origin: ['http://localhost:3000', 'http://localhost:5500', 'http://127.0.0.1:5500'],
    credentials: true
}));
app.use(compression());
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));
app.use(morgan('combined'));

// Rate limiting
const limiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 100, // limit each IP to 100 requests per windowMs
    message: { error: 'Too many requests, please try again later.' }
});
app.use('/api/', limiter);

// =============================================
// 3. DATABASE (MongoDB with Mongoose)
// =============================================

// MongoDB connection
mongoose.connect(MONGO_URI, {
    useNewUrlParser: true,
    useUnifiedTopology: true
}).then(() => {
    console.log('✅ MongoDB connected successfully');
}).catch(err => {
    console.error('❌ MongoDB connection error:', err);
    process.exit(1);
});

// Schemas
const UserSchema = new mongoose.Schema({
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    password: { type: String, required: true, minlength: 6 },
    role: { type: String, enum: ['user', 'admin'], default: 'user' },
    createdAt: { type: Date, default: Date.now },
    lastLogin: Date,
    resetPasswordToken: String,
    resetPasswordExpires: Date
});

const ProductSchema = new mongoose.Schema({
    name: { type: String, required: true, trim: true },
    description: String,
    price: { type: Number, required: true, min: 0 },
    oldPrice: Number,
    category: { type: String, required: true, index: true },
    subcategory: String,
    images: [String],
    sizes: [String],
    colors: [String],
    stock: { type: Number, default: 0 },
    rating: { type: Number, min: 0, max: 5, default: 0 },
    reviewsCount: { type: Number, default: 0 },
    isFeatured: { type: Boolean, default: false },
    isSale: { type: Boolean, default: false },
    tags: [String],
    createdAt: { type: Date, default: Date.now },
    updatedAt: { type: Date, default: Date.now }
});

const CartSchema = new mongoose.Schema({
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    items: [{
        productId: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
        quantity: { type: Number, required: true, min: 1 },
        size: String,
        color: String,
        price: Number
    }],
    total: { type: Number, default: 0 },
    updatedAt: { type: Date, default: Date.now }
});

const OrderSchema = new mongoose.Schema({
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    items: [{
        productId: { type: mongoose.Schema.Types.ObjectId, ref: 'Product' },
        name: String,
        quantity: Number,
        price: Number
    }],
    total: { type: Number, required: true },
    shippingAddress: {
        street: String,
        city: String,
        state: String,
        zipCode: String,
        country: String
    },
    paymentMethod: { type: String, enum: ['credit_card', 'paypal', 'cash'] },
    status: { 
        type: String, 
        enum: ['pending', 'processing', 'shipped', 'delivered', 'cancelled'],
        default: 'pending'
    },
    createdAt: { type: Date, default: Date.now },
    updatedAt: { type: Date, default: Date.now }
});

const WishlistSchema = new mongoose.Schema({
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    products: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Product' }],
    updatedAt: { type: Date, default: Date.now }
});

const SubscriberSchema = new mongoose.Schema({
    email: { type: String, required: true, unique: true, lowercase: true },
    subscribedAt: { type: Date, default: Date.now },
    isActive: { type: Boolean, default: true }
});

// Models
const User = mongoose.model('User', UserSchema);
const Product = mongoose.model('Product', ProductSchema);
const Cart = mongoose.model('Cart', CartSchema);
const Order = mongoose.model('Order', OrderSchema);
const Wishlist = mongoose.model('Wishlist', WishlistSchema);
const Subscriber = mongoose.model('Subscriber', SubscriberSchema);

// =============================================
// 4. REDIS CACHING
// =============================================

const redis = new Redis({
    host: process.env.REDIS_HOST || 'localhost',
    port: process.env.REDIS_PORT || 6379,
    password: process.env.REDIS_PASSWORD || '',
    retryStrategy: (times) => {
        if (times > 3) {
            console.log('⚠️ Redis connection failed, continuing without cache');
            return null;
        }
        return Math.min(times * 50, 2000);
    }
});

redis.on('connect', () => console.log('✅ Redis connected'));
redis.on('error', (err) => console.log('⚠️ Redis error:', err.message));

// Cache middleware
async function cacheMiddleware(req, res, next) {
    if (redis.status !== 'ready') return next();
    
    const key = `cache:${req.originalUrl}`;
    try {
        const cachedData = await redis.get(key);
        if (cachedData) {
            return res.json(JSON.parse(cachedData));
        }
        // Override res.json to cache response
        const originalJson = res.json;
        res.json = function(data) {
            if (req.method === 'GET') {
                redis.setex(key, 300, JSON.stringify(data)); // Cache for 5 minutes
            }
            originalJson.call(this, data);
        };
        next();
    } catch (error) {
        console.warn('Cache error:', error);
        next();
    }
}

// =============================================
// 5. AUTHENTICATION
// =============================================

// Register
app.post('/api/auth/register', [
    body('name').notEmpty().trim().escape(),
    body('email').isEmail().normalizeEmail(),
    body('password').isLength({ min: 6 })
], async (req, res) => {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({ errors: errors.array() });
        }

        const { name, email, password } = req.body;
        
        // Check if user exists
        const existingUser = await User.findOne({ email });
        if (existingUser) {
            return res.status(409).json({ error: 'Email already registered' });
        }

        // Hash password
        const hashedPassword = await bcrypt.hash(password, 12);
        
        // Create user
        const user = new User({
            name,
            email,
            password: hashedPassword
        });
        await user.save();

        // Generate JWT
        const token = jwt.sign(
            { userId: user._id, email: user.email, role: user.role },
            JWT_SECRET,
            { expiresIn: '7d' }
        );

        // Create empty cart
        const cart = new Cart({ userId: user._id, items: [] });
        await cart.save();

        // Create empty wishlist
        const wishlist = new Wishlist({ userId: user._id, products: [] });
        await wishlist.save();

        res.status(201).json({
            message: 'User registered successfully',
            token,
            user: {
                id: user._id,
                name: user.name,
                email: user.email,
                role: user.role
            }
        });
    } catch (error) {
        console.error('Registration error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// Login
app.post('/api/auth/login', [
    body('email').isEmail().normalizeEmail(),
    body('password').notEmpty()
], async (req, res) => {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({ errors: errors.array() });
        }

        const { email, password } = req.body;
        
        // Find user
        const user = await User.findOne({ email });
        if (!user) {
            return res.status(401).json({ error: 'Invalid credentials' });
        }

        // Check password
        const isValid = await bcrypt.compare(password, user.password);
        if (!isValid) {
            return res.status(401).json({ error: 'Invalid credentials' });
        }

        // Update last login
        user.lastLogin = new Date();
        await user.save();

        // Generate JWT
        const token = jwt.sign(
            { userId: user._id, email: user.email, role: user.role },
            JWT_SECRET,
            { expiresIn: '7d' }
        );

        res.json({
            message: 'Login successful',
            token,
            user: {
                id: user._id,
                name: user.name,
                email: user.email,
                role: user.role
            }
        });
    } catch (error) {
        console.error('Login error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// Authentication middleware
function authenticate(req, res, next) {
    const token = req.headers.authorization?.split(' ')[1];
    if (!token) {
        return res.status(401).json({ error: 'Authentication required' });
    }

    try {
        const decoded = jwt.verify(token, JWT_SECRET);
        req.userId = decoded.userId;
        req.userRole = decoded.role;
        next();
    } catch (error) {
        return res.status(401).json({ error: 'Invalid or expired token' });
    }
}

// =============================================
// 6. PRODUCT ENDPOINTS
// =============================================

// Get all products (with filtering)
app.get('/api/products', cacheMiddleware, async (req, res) => {
    try {
        const { category, search, minPrice, maxPrice, sort, page = 1, limit = 20 } = req.query;
        
        // Build filter
        const filter = {};
        if (category) filter.category = category;
        if (search) {
            filter.$text = { $search: search };
        }
        if (minPrice || maxPrice) {
            filter.price = {};
            if (minPrice) filter.price.$gte = parseFloat(minPrice);
            if (maxPrice) filter.price.$lte = parseFloat(maxPrice);
        }

        // Build sort
        let sortOption = {};
        if (sort === 'price_asc') sortOption.price = 1;
        else if (sort === 'price_desc') sortOption.price = -1;
        else if (sort === 'rating') sortOption.rating = -1;
        else if (sort === 'newest') sortOption.createdAt = -1;
        else sortOption.createdAt = -1;

        const skip = (parseInt(page) - 1) * parseInt(limit);
        
        const [products, total] = await Promise.all([
            Product.find(filter)
                .sort(sortOption)
                .skip(skip)
                .limit(parseInt(limit)),
            Product.countDocuments(filter)
        ]);

        res.json({
            products,
            pagination: {
                page: parseInt(page),
                limit: parseInt(limit),
                total,
                pages: Math.ceil(total / parseInt(limit))
            }
        });
    } catch (error) {
        console.error('Products error:', error);
        res.status(500).json({ error: 'Failed to fetch products' });
    }
});

// Get trending products
app.get('/api/products/trending', cacheMiddleware, async (req, res) => {
    try {
        const products = await Product.find({ isFeatured: true })
            .limit(8)
            .lean();
        
        // If no featured products, return some random ones
        if (products.length === 0) {
            const randomProducts = await Product.aggregate([
                { $sample: { size: 8 } }
            ]);
            return res.json(randomProducts);
        }
        
        res.json(products);
    } catch (error) {
        console.error('Trending products error:', error);
        res.status(500).json({ error: 'Failed to fetch trending products' });
    }
});

// Get single product
app.get('/api/products/:id', cacheMiddleware, async (req, res) => {
    try {
        const product = await Product.findById(req.params.id);
        if (!product) {
            return res.status(404).json({ error: 'Product not found' });
        }
        
        // Increment view count (optional)
        await product.updateOne({ $inc: { views: 1 } });
        
        res.json(product);
    } catch (error) {
        console.error('Product fetch error:', error);
        res.status(500).json({ error: 'Failed to fetch product' });
    }
});

// =============================================
// 7. CART ENDPOINTS
// =============================================

// Get cart
app.get('/api/cart', authenticate, async (req, res) => {
    try {
        let cart = await Cart.findOne({ userId: req.userId })
            .populate('items.productId');
        
        if (!cart) {
            cart = new Cart({ userId: req.userId, items: [] });
            await cart.save();
        }

        // Calculate total
        let total = 0;
        cart.items.forEach(item => {
            total += (item.productId?.price || item.price) * item.quantity;
        });
        cart.total = total;
        await cart.save();

        res.json(cart);
    } catch (error) {
        console.error('Cart fetch error:', error);
        res.status(500).json({ error: 'Failed to fetch cart' });
    }
});

// Add to cart
app.post('/api/cart/add', authenticate, [
    body('productId').isMongoId(),
    body('quantity').isInt({ min: 1 }),
    body('size').optional(),
    body('color').optional()
], async (req, res) => {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({ errors: errors.array() });
        }

        const { productId, quantity, size, color } = req.body;
        
        // Check if product exists and has stock
        const product = await Product.findById(productId);
        if (!product) {
            return res.status(404).json({ error: 'Product not found' });
        }
        if (product.stock < quantity) {
            return res.status(400).json({ error: 'Insufficient stock' });
        }

        let cart = await Cart.findOne({ userId: req.userId });
        if (!cart) {
            cart = new Cart({ userId: req.userId, items: [] });
        }

        // Check if item already in cart
        const existingItem = cart.items.find(item => 
            item.productId.toString() === productId &&
            item.size === size &&
            item.color === color
        );

        if (existingItem) {
            existingItem.quantity += quantity;
        } else {
            cart.items.push({
                productId,
                quantity,
                size,
                color,
                price: product.price
            });
        }

        // Update total
        cart.total = cart.items.reduce((sum, item) => {
            return sum + (item.price || product.price) * item.quantity;
        }, 0);

        await cart.save();

        // Invalidate cache
        await redis.del(`cache:/api/cart`);

        res.json({
            message: 'Item added to cart',
            cart: await cart.populate('items.productId')
        });
    } catch (error) {
        console.error('Add to cart error:', error);
        res.status(500).json({ error: 'Failed to add to cart' });
    }
});

// Update cart item
app.put('/api/cart/update/:itemId', authenticate, [
    body('quantity').isInt({ min: 0 })
], async (req, res) => {
    try {
        const { quantity } = req.body;
        const itemId = req.params.itemId;

        let cart = await Cart.findOne({ userId: req.userId });
        if (!cart) {
            return res.status(404).json({ error: 'Cart not found' });
        }

        const item = cart.items.id(itemId);
        if (!item) {
            return res.status(404).json({ error: 'Item not found in cart' });
        }

        if (quantity === 0) {
            // Remove item
            cart.items.pull(itemId);
        } else {
            // Check stock
            const product = await Product.findById(item.productId);
            if (product && product.stock < quantity) {
                return res.status(400).json({ error: 'Insufficient stock' });
            }
            item.quantity = quantity;
        }

        // Recalculate total
        let total = 0;
        for (const item of cart.items) {
            const product = await Product.findById(item.productId);
            total += (product?.price || item.price) * item.quantity;
        }
        cart.total = total;
        await cart.save();

        res.json({
            message: 'Cart updated',
            cart: await cart.populate('items.productId')
        });
    } catch (error) {
        console.error('Update cart error:', error);
        res.status(500).json({ error: 'Failed to update cart' });
    }
});

// =============================================
// 8. ORDER ENDPOINTS
// =============================================

// Create order
app.post('/api/orders', authenticate, [
    body('shippingAddress').isObject(),
    body('paymentMethod').isIn(['credit_card', 'paypal', 'cash'])
], async (req, res) => {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({ errors: errors.array() });
        }

        const { shippingAddress, paymentMethod } = req.body;

        // Get cart
        const cart = await Cart.findOne({ userId: req.userId })
            .populate('items.productId');
        
        if (!cart || cart.items.length === 0) {
            return res.status(400).json({ error: 'Cart is empty' });
        }

        // Check stock for all items
        for (const item of cart.items) {
            const product = await Product.findById(item.productId._id);
            if (product.stock < item.quantity) {
                return res.status(400).json({ 
                    error: `Insufficient stock for ${product.name}` 
                });
            }
        }

        // Create order
        const order = new Order({
            userId: req.userId,
            items: cart.items.map(item => ({
                productId: item.productId._id,
                name: item.productId.name,
                quantity: item.quantity,
                price: item.productId.price
            })),
            total: cart.total,
            shippingAddress,
            paymentMethod,
            status: 'pending'
        });
        await order.save();

        // Update stock
        for (const item of cart.items) {
            await Product.findByIdAndUpdate(item.productId._id, {
                $inc: { stock: -item.quantity }
            });
        }

        // Clear cart
        cart.items = [];
        cart.total = 0;
        await cart.save();

        // Invalidate cache
        await redis.del(`cache:/api/orders`);

        // Send confirmation email (optional)
        // await sendOrderConfirmation(req.userId, order);

        res.status(201).json({
            message: 'Order created successfully',
            order
        });
    } catch (error) {
        console.error('Order creation error:', error);
        res.status(500).json({ error: 'Failed to create order' });
    }
});

// Get user orders
app.get('/api/orders', authenticate, async (req, res) => {
    try {
        const orders = await Order.find({ userId: req.userId })
            .sort({ createdAt: -1 })
            .limit(50);
        res.json(orders);
    } catch (error) {
        console.error('Orders fetch error:', error);
        res.status(500).json({ error: 'Failed to fetch orders' });
    }
});

// =============================================
// 9. WISHLIST ENDPOINTS
// =============================================

// Get wishlist
app.get('/api/wishlist', authenticate, async (req, res) => {
    try {
        const wishlist = await Wishlist.findOne({ userId: req.userId })
            .populate('products');
        
        if (!wishlist) {
            const newWishlist = new Wishlist({ userId: req.userId, products: [] });
            await newWishlist.save();
            return res.json({ products: [] });
        }
        
        res.json(wishlist);
    } catch (error) {
        console.error('Wishlist fetch error:', error);
        res.status(500).json({ error: 'Failed to fetch wishlist' });
    }
});

// Add to wishlist
app.post('/api/wishlist/add', authenticate, [
    body('productId').isMongoId()
], async (req, res) => {
    try {
        const { productId } = req.body;
        
        let wishlist = await Wishlist.findOne({ userId: req.userId });
        if (!wishlist) {
            wishlist = new Wishlist({ userId: req.userId, products: [] });
        }

        // Check if product already in wishlist
        if (wishlist.products.includes(productId)) {
            return res.status(400).json({ error: 'Product already in wishlist' });
        }

        wishlist.products.push(productId);
        await wishlist.save();

        // Invalidate cache
        await redis.del(`cache:/api/wishlist`);

        res.json({
            message: 'Added to wishlist',
            wishlist
        });
    } catch (error) {
        console.error('Wishlist add error:', error);
        res.status(500).json({ error: 'Failed to add to wishlist' });
    }
});

// Remove from wishlist
app.delete('/api/wishlist/:productId', authenticate, async (req, res) => {
    try {
        const { productId } = req.params;
        
        const wishlist = await Wishlist.findOne({ userId: req.userId });
        if (!wishlist) {
            return res.status(404).json({ error: 'Wishlist not found' });
        }

        wishlist.products = wishlist.products.filter(
            id => id.toString() !== productId
        );
        await wishlist.save();

        // Invalidate cache
        await redis.del(`cache:/api/wishlist`);

        res.json({
            message: 'Removed from wishlist',
            wishlist
        });
    } catch (error) {
        console.error('Wishlist remove error:', error);
        res.status(500).json({ error: 'Failed to remove from wishlist' });
    }
});

// =============================================
// 10. SUBSCRIPTION ENDPOINTS
// =============================================

// Subscribe to newsletter
app.post('/api/subscribe', [
    body('email').isEmail().normalizeEmail()
], async (req, res) => {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({ errors: errors.array() });
        }

        const { email } = req.body;
        
        // Check if already subscribed
        const existing = await Subscriber.findOne({ email });
        if (existing) {
            if (existing.isActive) {
                return res.status(409).json({ error: 'Email already subscribed' });
            } else {
                // Reactivate
                existing.isActive = true;
                await existing.save();
                return res.json({ message: 'Subscription reactivated' });
            }
        }

        const subscriber = new Subscriber({ email });
        await subscriber.save();

        // Send welcome email (optional)
        // await sendWelcomeEmail(email);

        res.status(201).json({
            message: 'Subscribed successfully',
            email
        });
    } catch (error) {
        console.error('Subscribe error:', error);
        res.status(500).json({ error: 'Failed to subscribe' });
    }
});

// =============================================
// 11. ADMIN ENDPOINTS
// =============================================

// Admin middleware
function isAdmin(req, res, next) {
    if (req.userRole !== 'admin') {
        return res.status(403).json({ error: 'Admin access required' });
    }
    next();
}

// Create product (admin)
app.post('/api/admin/products', authenticate, isAdmin, [
    body('name').notEmpty(),
    body('price').isFloat({ min: 0 }),
    body('category').notEmpty(),
    body('stock').isInt({ min: 0 })
], async (req, res) => {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({ errors: errors.array() });
        }

        const product = new Product(req.body);
        await product.save();

        // Invalidate cache
        await redis.del(`cache:/api/products*`);

        res.status(201).json({
            message: 'Product created',
            product
        });
    } catch (error) {
        console.error('Product creation error:', error);
        res.status(500).json({ error: 'Failed to create product' });
    }
});

// Update product (admin)
app.put('/api/admin/products/:id', authenticate, isAdmin, async (req, res) => {
    try {
        const product = await Product.findByIdAndUpdate(
            req.params.id,
            req.body,
            { new: true, runValidators: true }
        );
        
        if (!product) {
            return res.status(404).json({ error: 'Product not found' });
        }

        // Invalidate cache
        await redis.del(`cache:/api/products*`);
        await redis.del(`cache:/api/products/${req.params.id}`);

        res.json({
            message: 'Product updated',
            product
        });
    } catch (error) {
        console.error('Product update error:', error);
        res.status(500).json({ error: 'Failed to update product' });
    }
});

// Get all orders (admin)
app.get('/api/admin/orders', authenticate, isAdmin, async (req, res) => {
    try {
        const orders = await Order.find()
            .populate('userId', 'name email')
            .sort({ createdAt: -1 });
        res.json(orders);
    } catch (error) {
        console.error('Admin orders error:', error);
        res.status(500).json({ error: 'Failed to fetch orders' });
    }
});

// =============================================
// 12. EMAIL SERVICE (Nodemailer)
// =============================================

const transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST || 'smtp.gmail.com',
    port: process.env.SMTP_PORT || 587,
    secure: false,
    auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS
    }
});

async function sendEmail(to, subject, html) {
    try {
        if (!process.env.SMTP_USER) {
            console.log('📧 Email would be sent (SMTP not configured):', { to, subject });
            return;
        }

        await transporter.sendMail({
            from: process.env.SMTP_USER,
            to,
            subject,
            html
        });
        console.log(`📧 Email sent to ${to}`);
    } catch (error) {
        console.error('Email send error:', error);
    }
}

// =============================================
// 13. HEALTH CHECK
// =============================================

app.get('/api/health', async (req, res) => {
    const health = {
        status: 'ok',
        timestamp: new Date().toISOString(),
        uptime: process.uptime(),
        mongodb: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected',
        redis: redis.status === 'ready' ? 'connected' : 'disconnected'
    };
    res.json(health);
});

// =============================================
// 14. ERROR HANDLING
// =============================================

// 404 handler
app.use((req, res) => {
    res.status(404).json({ error: 'API endpoint not found' });
});

// Global error handler
app.use((err, req, res, next) => {
    console.error('Global error:', err);
    res.status(500).json({ 
        error: 'Internal server error',
        message: process.env.NODE_ENV === 'development' ? err.message : undefined
    });
});

// =============================================
// 15. START SERVER
// =============================================

app.listen(PORT, () => {
    console.log(`🚀 YagaBags API running on port ${PORT}`);
    console.log(`📊 Environment: ${process.env.NODE_ENV || 'development'}`);
    console.log(`🗄️  MongoDB: ${MONGO_URI}`);
    console.log(`📦 Redis: ${redis.status === 'ready' ? 'connected' : 'not connected'}`);
});

// Graceful shutdown
process.on('SIGTERM', async () => {
    console.log('🛑 Shutting down gracefully...');
    await mongoose.disconnect();
    await redis.quit();
    process.exit(0);
});

// =============================================
// 16. SEED DATA (for development)
// =============================================

async function seedProducts() {
    if (process.env.NODE_ENV === 'production') return;
    
    const count = await Product.countDocuments();
    if (count > 0) return;

    const products = [
        {
            name: 'Elegant Leather Tote',
            description: 'Premium leather tote bag with gold hardware',
            price: 89.99,
            oldPrice: 120.00,
            category: 'bags',
            stock: 15,
            isFeatured: true,
            images: ['images/brown bag.webp']
        },
        {
            name: 'Floral Print Handbag',
            description: 'Beautiful floral print handbag with chain strap',
            price: 79.99,
            oldPrice: 99.99,
            category: 'bags',
            stock: 20,
            isFeatured: true,
            images: ['images/flower bag.webp']
        },
        {
            name: 'Minimalist Top-Handle',
            description: 'Clean minimalist design with structured silhouette',
            price: 69.99,
            oldPrice: 89.99,
            category: 'bags',
            stock: 12,
            isFeatured: true,
            images: ['images/bag.jpg']
        },
        {
            name: 'Burgundy Crossbody',
            description: 'Rich burgundy crossbody bag with adjustable strap',
            price: 59.99,
            oldPrice: 79.99,
            category: 'bags',
            stock: 18,
            isFeatured: true,
            images: ['images/red bag.webp']
        }
    ];

    await Product.insertMany(products);
    console.log('🌱 Seed products inserted');
}

// Run seed
seedProducts().catch(console.error);

module.exports = app;