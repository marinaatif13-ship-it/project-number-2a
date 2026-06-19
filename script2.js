// =============================================
//  BACKEND SKILLS - Python (Flask) Alternative
//  Complete REST API with SQLAlchemy and JWT
// =============================================

# =============================================
# 1. FLASK APP (app.py)
# =============================================

from flask import Flask, request, jsonify, g
from flask_sqlalchemy import SQLAlchemy
from flask_migrate import Migrate
from flask_cors import CORS
from flask_jwt_extended import JWTManager, create_access_token, jwt_required, get_jwt_identity
from flask_bcrypt import Bcrypt
from flask_caching import Cache
from flask_limiter import Limiter
from flask_limiter.util import get_remote_address
from datetime import datetime, timedelta
import os
import re
from functools import wraps

# Initialize app
app = Flask(__name__)

# Configuration
app.config['SQLALCHEMY_DATABASE_URI'] = os.getenv('DATABASE_URL', 'sqlite:///yagabags.db')
app.config['SQLALCHEMY_TRACK_MODIFICATIONS'] = False
app.config['JWT_SECRET_KEY'] = os.getenv('JWT_SECRET_KEY', 'yagabags_secret_key_2026')
app.config['JWT_ACCESS_TOKEN_EXPIRES'] = timedelta(days=7)
app.config['CACHE_TYPE'] = 'redis'
app.config['CACHE_REDIS_URL'] = os.getenv('REDIS_URL', 'redis://localhost:6379/0')

# Initialize extensions
db = SQLAlchemy(app)
migrate = Migrate(app, db)
CORS(app)
bcrypt = Bcrypt(app)
jwt = JWTManager(app)
cache = Cache(app)
limiter = Limiter(app, key_func=get_remote_address)

# =============================================
# 2. MODELS
# =============================================

class User(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(100), nullable=False)
    email = db.Column(db.String(120), unique=True, nullable=False)
    password_hash = db.Column(db.String(200), nullable=False)
    role = db.Column(db.String(20), default='user')
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    last_login = db.Column(db.DateTime)

    def set_password(self, password):
        self.password_hash = bcrypt.generate_password_hash(password).decode('utf-8')

    def check_password(self, password):
        return bcrypt.check_password_hash(self.password_hash, password)

    def to_dict(self):
        return {
            'id': self.id,
            'name': self.name,
            'email': self.email,
            'role': self.role,
            'created_at': self.created_at.isoformat() if self.created_at else None
        }

class Product(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(200), nullable=False)
    description = db.Column(db.Text)
    price = db.Column(db.Float, nullable=False)
    old_price = db.Column(db.Float)
    category = db.Column(db.String(50), nullable=False)
    stock = db.Column(db.Integer, default=0)
    rating = db.Column(db.Float, default=0)
    reviews_count = db.Column(db.Integer, default=0)
    is_featured = db.Column(db.Boolean, default=False)
    is_sale = db.Column(db.Boolean, default=False)
    images = db.Column(db.Text)  # JSON string
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    def to_dict(self):
        return {
            'id': self.id,
            'name': self.name,
            'description': self.description,
            'price': self.price,
            'old_price': self.old_price,
            'category': self.category,
            'stock': self.stock,
            'rating': self.rating,
            'reviews_count': self.reviews_count,
            'is_featured': self.is_featured,
            'is_sale': self.is_sale,
            'images': self.images.split(',') if self.images else [],
            'created_at': self.created_at.isoformat() if self.created_at else None
        }

class Cart(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey('user.id'), nullable=False)
    items = db.Column(db.Text, default='[]')  # JSON string
    total = db.Column(db.Float, default=0)
    updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    def to_dict(self):
        return {
            'id': self.id,
            'user_id': self.user_id,
            'items': self.get_items(),
            'total': self.total,
            'updated_at': self.updated_at.isoformat() if self.updated_at else None
        }

    def get_items(self):
        import json
        return json.loads(self.items) if self.items else []

    def set_items(self, items_list):
        import json
        self.items = json.dumps(items_list)

class Order(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey('user.id'), nullable=False)
    items = db.Column(db.Text, nullable=False)  # JSON string
    total = db.Column(db.Float, nullable=False)
    shipping_address = db.Column(db.Text)
    payment_method = db.Column(db.String(50))
    status = db.Column(db.String(50), default='pending')
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

class Subscriber(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    email = db.Column(db.String(120), unique=True, nullable=False)
    is_active = db.Column(db.Boolean, default=True)
    subscribed_at = db.Column(db.DateTime, default=datetime.utcnow)

# =============================================
# 3. DECORATORS & HELPERS
# =============================================

def admin_required(fn):
    @wraps(fn)
    @jwt_required()
    def wrapper(*args, **kwargs):
        user_id = get_jwt_identity()
        user = User.query.get(user_id)
        if not user or user.role != 'admin':
            return jsonify({'error': 'Admin access required'}), 403
        return fn(*args, **kwargs)
    return wrapper

def validate_email(email):
    pattern = r'^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$'
    return re.match(pattern, email) is not None

# =============================================
# 4. AUTHENTICATION ENDPOINTS
# =============================================

@app.route('/api/auth/register', methods=['POST'])
@limiter.limit('5 per minute')
def register():
    data = request.get_json()
    
    if not data.get('name') or not data.get('email') or not data.get('password'):
        return jsonify({'error': 'Missing required fields'}), 400
    
    if not validate_email(data['email']):
        return jsonify({'error': 'Invalid email format'}), 400
    
    if len(data['password']) < 6:
        return jsonify({'error': 'Password must be at least 6 characters'}), 400
    
    if User.query.filter_by(email=data['email']).first():
        return jsonify({'error': 'Email already registered'}), 409
    
    user = User(name=data['name'], email=data['email'])
    user.set_password(data['password'])
    db.session.add(user)
    db.session.commit()
    
    # Create empty cart
    cart = Cart(user_id=user.id)
    cart.set_items([])
    db.session.add(cart)
    db.session.commit()
    
    access_token = create_access_token(identity=user.id)
    
    return jsonify({
        'message': 'User registered successfully',
        'access_token': access_token,
        'user': user.to_dict()
    }), 201

@app.route('/api/auth/login', methods=['POST'])
@limiter.limit('10 per minute')
def login():
    data = request.get_json()
    
    if not data.get('email') or not data.get('password'):
        return jsonify({'error': 'Email and password required'}), 400
    
    user = User.query.filter_by(email=data['email']).first()
    
    if not user or not user.check_password(data['password']):
        return jsonify({'error': 'Invalid credentials'}), 401
    
    user.last_login = datetime.utcnow()
    db.session.commit()
    
    access_token = create_access_token(identity=user.id)
    
    return jsonify({
        'message': 'Login successful',
        'access_token': access_token,
        'user': user.to_dict()
    })

# =============================================
# 5. PRODUCT ENDPOINTS
# =============================================

@app.route('/api/products', methods=['GET'])
@cache.cached(timeout=300, query_string=True)
def get_products():
    category = request.args.get('category')
    search = request.args.get('search')
    limit = request.args.get('limit', 20, type=int)
    page = request.args.get('page', 1, type=int)
    
    query = Product.query
    
    if category:
        query = query.filter_by(category=category)
    
    if search:
        query = query.filter(Product.name.contains(search))
    
    products = query.offset((page - 1) * limit).limit(limit).all()
    total = query.count()
    
    return jsonify({
        'products': [p.to_dict() for p in products],
        'pagination': {
            'page': page,
            'limit': limit,
            'total': total,
            'pages': (total + limit - 1) // limit
        }
    })

@app.route('/api/products/trending', methods=['GET'])
@cache.cached(timeout=300)
def get_trending():
    products = Product.query.filter_by(is_featured=True).limit(8).all()
    
    if not products:
        # Fallback: random products
        products = Product.query.order_by(db.func.random()).limit(8).all()
    
    return jsonify([p.to_dict() for p in products])

@app.route('/api/products/<int:product_id>', methods=['GET'])
@cache.cached(timeout=600)
def get_product(product_id):
    product = Product.query.get(product_id)
    if not product:
        return jsonify({'error': 'Product not found'}), 404
    
    # Increment views (optional)
    product.views = getattr(product, 'views', 0) + 1
    db.session.commit()
    
    return jsonify(product.to_dict())

# =============================================
# 6. CART ENDPOINTS
# =============================================

@app.route('/api/cart', methods=['GET'])
@jwt_required()
def get_cart():
    user_id = get_jwt_identity()
    cart = Cart.query.filter_by(user_id=user_id).first()
    
    if not cart:
        cart = Cart(user_id=user_id)
        cart.set_items([])
        db.session.add(cart)
        db.session.commit()
    
    # Calculate total
    items = cart.get_items()
    total = sum(item.get('price', 0) * item.get('quantity', 1) for item in items)
    cart.total = total
    db.session.commit()
    
    return jsonify(cart.to_dict())

@app.route('/api/cart/add', methods=['POST'])
@jwt_required()
def add_to_cart():
    user_id = get_jwt_identity()
    data = request.get_json()
    
    if not data.get('product_id'):
        return jsonify({'error': 'Product ID required'}), 400
    
    product = Product.query.get(data['product_id'])
    if not product:
        return jsonify({'error': 'Product not found'}), 404
    
    quantity = data.get('quantity', 1)
    if product.stock < quantity:
        return jsonify({'error': 'Insufficient stock'}), 400
    
    cart = Cart.query.filter_by(user_id=user_id).first()
    if not cart:
        cart = Cart(user_id=user_id)
        cart.set_items([])
        db.session.add(cart)
    
    items = cart.get_items()
    
    # Check if item already in cart
    existing = None
    for item in items:
        if item.get('product_id') == data['product_id']:
            existing = item
            break
    
    if existing:
        existing['quantity'] += quantity
    else:
        items.append({
            'product_id': data['product_id'],
            'name': product.name,
            'price': product.price,
            'quantity': quantity,
            'size': data.get('size'),
            'color': data.get('color')
        })
    
    cart.set_items(items)
    cart.total = sum(item['price'] * item['quantity'] for item in items)
    db.session.commit()
    
    # Invalidate cache
    cache.delete(f'cart_{user_id}')
    
    return jsonify({
        'message': 'Item added to cart',
        'cart': cart.to_dict()
    })

# =============================================
# 7. ORDER ENDPOINTS
# =============================================

@app.route('/api/orders', methods=['POST'])
@jwt_required()
def create_order():
    user_id = get_jwt_identity()
    data = request.get_json()
    
    cart = Cart.query.filter_by(user_id=user_id).first()
    if not cart or not cart.get_items():
        return jsonify({'error': 'Cart is empty'}), 400
    
    # Check stock
    items = cart.get_items()
    for item in items:
        product = Product.query.get(item['product_id'])
        if not product or product.stock < item['quantity']:
            return jsonify({'error': f'Insufficient stock for {product.name}'}), 400
    
    # Create order
    order = Order(
        user_id=user_id,
        items=cart.items,
        total=cart.total,
        shipping_address=data.get('shipping_address'),
        payment_method=data.get('payment_method'),
        status='pending'
    )
    db.session.add(order)
    
    # Update stock
    for item in items:
        product = Product.query.get(item['product_id'])
        if product:
            product.stock -= item['quantity']
    
    # Clear cart
    cart.set_items([])
    cart.total = 0
    db.session.commit()
    
    return jsonify({
        'message': 'Order created successfully',
        'order_id': order.id,
        'total': order.total
    }), 201

# =============================================
# 8. SUBSCRIPTION ENDPOINT
# =============================================

@app.route('/api/subscribe', methods=['POST'])
@limiter.limit('5 per hour')
def subscribe():
    data = request.get_json()
    email = data.get('email')
    
    if not email or not validate_email(email):
        return jsonify({'error': 'Valid email required'}), 400
    
    subscriber = Subscriber.query.filter_by(email=email).first()
    
    if subscriber:
        if subscriber.is_active:
            return jsonify({'error': 'Already subscribed'}), 409
        else:
            subscriber.is_active = True
            db.session.commit()
            return jsonify({'message': 'Subscription reactivated'})
    
    new_subscriber = Subscriber(email=email)
    db.session.add(new_subscriber)
    db.session.commit()
    
    return jsonify({
        'message': 'Subscribed successfully',
        'email': email
    }), 201

# =============================================
# 9. ADMIN ENDPOINTS
# =============================================

@app.route('/api/admin/products', methods=['POST'])
@admin_required
def create_product():
    data = request.get_json()
    
    if not data.get('name') or not data.get('price') or not data.get('category'):
        return jsonify({'error': 'Missing required fields'}), 400
    
    product = Product(
        name=data['name'],
        description=data.get('description'),
        price=data['price'],
        old_price=data.get('old_price'),
        category=data['category'],
        stock=data.get('stock', 0),
        is_featured=data.get('is_featured', False),
        is_sale=data.get('is_sale', False)
    )
    
    if data.get('images'):
        product.images = ','.join(data['images'])
    
    db.session.add(product)
    db.session.commit()
    
    # Invalidate cache
    cache.clear()
    
    return jsonify({
        'message': 'Product created',
        'product': product.to_dict()
    }), 201

# =============================================
# 10. HEALTH CHECK
# =============================================

@app.route('/api/health', methods=['GET'])
def health():
    return jsonify({
        'status': 'ok',
        'timestamp': datetime.utcnow().isoformat(),
        'database': 'connected' if db.engine.connect() else 'disconnected'
    })

# =============================================
# 11. ERROR HANDLING
# =============================================

@app.errorhandler(404)
def not_found(e):
    return jsonify({'error': 'Endpoint not found'}), 404

@app.errorhandler(500)
def internal_error(e):
    return jsonify({'error': 'Internal server error'}), 500

# =============================================
# 12. RUN APP
# =============================================

if __name__ == '__main__':
    with app.app_context():
        db.create_all()
    
    app.run(
        host='0.0.0.0',
        port=int(os.getenv('PORT', 5000)),
        debug=os.getenv('DEBUG', 'False') == 'True'
    )