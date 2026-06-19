// ========================================
// YAGABAGS - Complete JavaScript
// Shopping Bag & Shoes Store
// ========================================

// ========== 1. SHOPPING CART SYSTEM ==========

let cart = [];
let cartCount = 0;

// Load cart from localStorage
function loadCart() {
    const savedCart = localStorage.getItem('yagabagsCart');
    if (savedCart) {
        cart = JSON.parse(savedCart);
        cartCount = cart.reduce((sum, item) => sum + item.quantity, 0);
    }
    updateCartCount();
}

// Save cart to localStorage
function saveCart() {
    localStorage.setItem('yagabagsCart', JSON.stringify(cart));
    cartCount = cart.reduce((sum, item) => sum + item.quantity, 0);
    updateCartCount();
}

// Update cart count display
function updateCartCount() {
    const cartCountElement = document.getElementById('cart-count');
    if (cartCountElement) {
        cartCountElement.textContent = cartCount;
        cartCountElement.style.display = cartCount > 0 ? 'inline-block' : 'none';
    }
    
    // Update bag icon count
    const bagIcon = document.querySelector('.bag');
    if (bagIcon) {
        const existingBadge = bagIcon.querySelector('.badge-count');
        if (existingBadge) {
            existingBadge.textContent = cartCount;
            existingBadge.style.display = cartCount > 0 ? 'inline' : 'none';
        } else if (cartCount > 0) {
            const badge = document.createElement('span');
            badge.className = 'badge-count';
            badge.textContent = cartCount;
            badge.style.cssText = `
                position: absolute;
                top: -8px;
                right: -8px;
                background: #e91e63;
                color: white;
                border-radius: 50%;
                padding: 2px 6px;
                font-size: 10px;
                min-width: 18px;
                text-align: center;
            `;
            bagIcon.style.position = 'relative';
            bagIcon.appendChild(badge);
        }
    }
}

// Add to cart
function addToCart(productName, productImage, price, originalPrice = null) {
    // Clean price (remove $ and convert to number)
    const cleanPrice = parseFloat(price.toString().replace(/[^0-9.]/g, ''));
    
    const existingItem = cart.find(item => item.name === productName);
    
    if (existingItem) {
        existingItem.quantity++;
    } else {
        cart.push({
            id: Date.now(),
            name: productName,
            image: productImage,
            price: cleanPrice,
            originalPrice: originalPrice ? parseFloat(originalPrice.toString().replace(/[^0-9.]/g, '')) : null,
            quantity: 1
        });
    }
    
    saveCart();
    showNotification(`✅ "${productName}" added to cart!`, 'success');
}

// Show cart details
function showCartDetails() {
    if (cart.length === 0) {
        alert('🛒 Your shopping bag is currently empty.');
        return;
    }
    
    let cartMessage = '🛍️ YOUR SHOPPING BAG:\n\n';
    let total = 0;
    
    cart.forEach((item, index) => {
        const itemTotal = item.price * item.quantity;
        total += itemTotal;
        cartMessage += `${index + 1}. ${item.name}\n   Quantity: ${item.quantity} × $${item.price.toFixed(2)} = $${itemTotal.toFixed(2)}\n\n`;
    });
    
    cartMessage += `━━━━━━━━━━━━━━━━━━━━\n💰 Total: $${total.toFixed(2)}\n━━━━━━━━━━━━━━━━━━━━\n\n`;
    cartMessage += `✅ Click OK to proceed to checkout`;
    
    if (confirm(cartMessage + '\n\nDo you want to complete your purchase?')) {
        checkout();
    }
}

// ========== 2. REMOVE FROM CART ==========

function removeFromCart(productName) {
    const index = cart.findIndex(item => item.name === productName);
    if (index !== -1) {
        cart.splice(index, 1);
        saveCart();
        showNotification(`🗑️ "${productName}" removed from cart.`, 'info');
    }
}

function updateQuantity(productName, newQuantity) {
    const item = cart.find(item => item.name === productName);
    if (item) {
        if (newQuantity <= 0) {
            removeFromCart(productName);
        } else {
            item.quantity = newQuantity;
            saveCart();
        }
    }
}

// ========== 3. CHECKOUT SYSTEM ==========

function checkout() {
    if (cart.length === 0) {
        alert('Your shopping bag is empty.');
        return;
    }
    
    const total = cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
    
    // Collect customer info
    const customerName = prompt('📝 Enter your full name:', '');
    if (!customerName) return;
    
    const customerPhone = prompt('📱 Enter your phone number:', '');
    if (!customerPhone) return;
    
    const customerEmail = prompt('📧 Enter your email address:', '');
    if (!customerEmail) return;
    
    const deliveryAddress = prompt('📍 Enter your delivery address:', '');
    if (!deliveryAddress) return;
    
    // Create order
    const order = {
        id: 'ORD-' + Date.now(),
        customer: {
            name: customerName,
            phone: customerPhone,
            email: customerEmail,
            address: deliveryAddress
        },
        items: [...cart],
        total: total,
        date: new Date().toLocaleString(),
        status: 'confirmed'
    };
    
    // Save order
    let orders = JSON.parse(localStorage.getItem('yagabagsOrders') || '[]');
    orders.push(order);
    localStorage.setItem('yagabagsOrders', JSON.stringify(orders));
    
    // Clear cart
    cart = [];
    saveCart();
    
    // Send WhatsApp confirmation
    sendWhatsAppConfirmation(order);
    
    alert(`✅ Order confirmed!\n\nOrder Number: ${order.id}\nTotal: $${total.toFixed(2)}\n\nA WhatsApp confirmation has been sent.`);
    showNotification(`🎉 Thank you ${customerName}! Order confirmed.`, 'success');
}

// ========== 4. WHATSAPP CONFIRMATION ==========

function sendWhatsAppConfirmation(order) {
    const customerPhone = order.customer.phone;
    
    if (!customerPhone) {
        showNotification('⚠️ No phone number provided.', 'error');
        return;
    }
    
    // Clean phone number
    let cleanPhone = customerPhone.toString().replace(/\D/g, '');
    if (cleanPhone.startsWith('0')) {
        cleanPhone = cleanPhone.substring(1);
    }
    
    // Build message
    const orderItems = order.items.map(item => 
        `• ${item.name} (${item.quantity} × $${item.price.toFixed(2)} = $${(item.price * item.quantity).toFixed(2)})`
    ).join('\n');
    
    const message = `👜 *YAGABAGS* 👜
    
━━━━━━━━━━━━━━━━━━━━
*✅ ORDER CONFIRMATION*
━━━━━━━━━━━━━━━━━━━━

👤 *Customer:* ${order.customer.name}
📦 *Order #:* ${order.id}
📅 *Date:* ${order.date}

*🛒 Products:*
${orderItems}

━━━━━━━━━━━━━━━━━━━━
💰 *Total:* $${order.total.toFixed(2)}
━━━━━━━━━━━━━━━━━━━━

📍 *Delivery:* ${order.customer.address}

*Thank you for shopping at YagaBags!* 👠

We will deliver your order soon.`;
    
    const encodedMessage = encodeURIComponent(message);
    const whatsappUrl = `https://wa.me/${cleanPhone}?text=${encodedMessage}`;
    
    window.open(whatsappUrl, '_blank');
}

// ========== 5. FAVORITES / WISHLIST SYSTEM ==========

let wishlist = [];

function loadWishlist() {
    const savedWishlist = localStorage.getItem('yagabagsWishlist');
    if (savedWishlist) {
        wishlist = JSON.parse(savedWishlist);
    }
    updateWishlistUI();
}

function saveWishlist() {
    localStorage.setItem('yagabagsWishlist', JSON.stringify(wishlist));
}

function updateWishlistUI() {
    const heartIcons = document.querySelectorAll('.icon .fa-heart, .icons .fa-heart');
    heartIcons.forEach(heart => {
        const productDiv = heart.closest('div')?.parentElement;
        const productName = productDiv?.querySelector('a')?.textContent || 
                           productDiv?.querySelector('h3')?.textContent;
        
        if (productName && wishlist.includes(productName)) {
            heart.classList.add('liked');
            heart.style.color = '#e91e63';
        } else {
            heart.classList.remove('liked');
            heart.style.color = '';
        }
    });
}

function toggleWishlist(productName) {
    const index = wishlist.indexOf(productName);
    if (index !== -1) {
        wishlist.splice(index, 1);
        showNotification('❤️ Removed from wishlist', 'info');
    } else {
        wishlist.push(productName);
        showNotification('💖 Added to wishlist!', 'success');
    }
    saveWishlist();
    updateWishlistUI();
}

// ========== 6. ADD INTERACTIONS FOR BUTTONS ==========

function setupProductInteractions() {
    // Cart buttons
    const cartButtons = document.querySelectorAll('.icon .fa-cart-plus, .icons .fa-cart-plus');
    cartButtons.forEach(btn => {
        btn.addEventListener('click', function(e) {
            e.preventDefault();
            e.stopPropagation();
            
            const productDiv = this.closest('div')?.parentElement;
            const productName = productDiv?.querySelector('a')?.textContent || 
                               productDiv?.querySelector('h3')?.textContent || 
                               'Product';
            const productImage = productDiv?.querySelector('img')?.src || '';
            const priceElement = productDiv?.querySelector('p');
            let price = 99.99;
            
            if (priceElement) {
                const priceText = priceElement.textContent;
                const match = priceText.match(/\$([\d.]+)/);
                if (match) price = parseFloat(match[1]);
            }
            
            addToCart(productName, productImage, price);
        });
    });
    
    // Heart buttons (Wishlist)
    const heartButtons = document.querySelectorAll('.icon .fa-heart, .icons .fa-heart');
    heartButtons.forEach(btn => {
        btn.addEventListener('click', function(e) {
            e.preventDefault();
            e.stopPropagation();
            
            const productDiv = this.closest('div')?.parentElement;
            const productName = productDiv?.querySelector('a')?.textContent || 
                               productDiv?.querySelector('h3')?.textContent || 
                               'Product';
            
            toggleWishlist(productName);
            
            // Visual feedback
            if (this.classList.contains('liked')) {
                this.classList.remove('liked');
                this.style.color = '';
            } else {
                this.classList.add('liked');
                this.style.color = '#e91e63';
            }
        });
    });
    
    // Search buttons (Zoom)
    const searchButtons = document.querySelectorAll('.icon .fa-search-plus, .icons .fa-search-plus');
    searchButtons.forEach(btn => {
        btn.addEventListener('click', function(e) {
            e.preventDefault();
            e.stopPropagation();
            
            const productDiv = this.closest('div')?.parentElement;
            const productName = productDiv?.querySelector('a')?.textContent || 
                               productDiv?.querySelector('h3')?.textContent || 
                               'Product';
            
            alert(`🔍 ${productName}\n\nView product details:\n\nMaterial: Premium Quality\nCollection: 2024\nAvailable: In Stock`);
        });
    });
}

// ========== 7. SHOP NOW BUTTONS ==========

function setupShopButtons() {
    const shopButtons = document.querySelectorAll('.herocontainer a, .product a, .section3 a');
    shopButtons.forEach(btn => {
        btn.addEventListener('click', function(e) {
            e.preventDefault();
            const target = document.querySelector('.product-trend');
            if (target) {
                target.scrollIntoView({ behavior: 'smooth' });
            }
        });
    });
}

// ========== 8. SEARCH FUNCTIONALITY ==========

function setupSearch() {
    const searchIcon = document.querySelector('.right-area .fa-search');
    const searchInput = document.createElement('input');
    searchInput.type = 'text';
    searchInput.placeholder = 'Search products...';
    searchInput.style.cssText = `
        position: fixed;
        top: 100px;
        right: 20px;
        padding: 12px 20px;
        border: 2px solid #e91e63;
        border-radius: 25px;
        width: 300px;
        font-size: 14px;
        z-index: 1000;
        display: none;
        box-shadow: 0 5px 20px rgba(0,0,0,0.15);
    `;
    document.body.appendChild(searchInput);
    
    if (searchIcon) {
        searchIcon.addEventListener('click', function(e) {
            e.preventDefault();
            if (searchInput.style.display === 'block') {
                searchInput.style.display = 'none';
            } else {
                searchInput.style.display = 'block';
                searchInput.focus();
            }
        });
    }
    
    searchInput.addEventListener('keypress', function(e) {
        if (e.key === 'Enter') {
            const searchTerm = this.value.trim().toLowerCase();
            if (searchTerm) {
                alert(`🔍 Searching for: "${searchTerm}"\n\nTry: Bags, Heels, Dior, Gucci, Zara, Leather, Handbag`);
                this.value = '';
                this.style.display = 'none';
            }
        }
    });
    
    // Close search on outside click
    document.addEventListener('click', function(e) {
        if (!searchInput.contains(e.target) && !searchIcon?.contains(e.target)) {
            searchInput.style.display = 'none';
        }
    });
}

// ========== 9. USER / LOGIN FUNCTIONALITY ==========

function setupUser() {
    const userIcon = document.querySelector('.right-area .fa-user');
    if (userIcon) {
        userIcon.addEventListener('click', function(e) {
            e.preventDefault();
            
            const isLoggedIn = localStorage.getItem('yagabagsUser');
            
            if (isLoggedIn) {
                const user = JSON.parse(isLoggedIn);
                const choice = confirm(`👋 Welcome back, ${user.name}!\n\nClick OK to logout or Cancel to stay.`);
                if (choice) {
                    localStorage.removeItem('yagabagsUser');
                    showNotification('👋 Logged out successfully.', 'info');
                }
            } else {
                // Show login/register prompt
                const name = prompt('👤 Enter your name to login:', '');
                if (name && name.trim()) {
                    const email = prompt('📧 Enter your email:', '');
                    if (email && email.includes('@')) {
                        const user = { name: name.trim(), email: email.trim(), loginDate: new Date().toLocaleString() };
                        localStorage.setItem('yagabagsUser', JSON.stringify(user));
                        showNotification(`✅ Welcome ${name}!`, 'success');
                    } else {
                        showNotification('❌ Invalid email address.', 'error');
                    }
                }
            }
        });
    }
}

// ========== 10. CART ICON ==========

function setupCartIcon() {
    const cartIcon = document.querySelector('.right-area .fa-shopping-cart');
    if (cartIcon) {
        cartIcon.addEventListener('click', function(e) {
            e.preventDefault();
            showCartDetails();
        });
    }
}

// ========== 11. READ MORE BUTTONS ==========

function setupReadMore() {
    const readMoreLinks = document.querySelectorAll('.more');
    readMoreLinks.forEach(link => {
        link.addEventListener('click', function(e) {
            e.preventDefault();
            const parent = this.closest('div');
            const title = parent?.querySelector('a')?.textContent || 'Product';
            const description = parent?.querySelector('p')?.textContent || '';
            
            alert(`📖 ${title}\n\n${description}\n\nFor more details, contact us:\n📞 +20 123 456 7890\n📧 info@yagabags.com`);
        });
    });
}

// ========== 12. NEWSLETTER SUBSCRIPTION ==========

function setupNewsletter() {
    const subscribeBtn = document.querySelector('.subscribe');
    const emailInput = document.querySelector('.send-email input');
    
    if (subscribeBtn && emailInput) {
        subscribeBtn.addEventListener('click', function(e) {
            e.preventDefault();
            const email = emailInput.value.trim();
            
            if (!email) {
                alert('✉️ Please enter your email address.');
                return;
            }
            
            if (!email.includes('@') || !email.includes('.')) {
                alert('⚠️ Please enter a valid email address.');
                return;
            }
            
            let subscribers = JSON.parse(localStorage.getItem('yagabagsSubscribers') || '[]');
            if (!subscribers.includes(email)) {
                subscribers.push(email);
                localStorage.setItem('yagabagsSubscribers', JSON.stringify(subscribers));
                showNotification(`🎉 Subscribed successfully! 5% discount sent to ${email}`, 'success');
                emailInput.value = '';
            } else {
                showNotification('This email is already subscribed!', 'info');
            }
        });
    }
}

// ========== 13. ANIMATED STATISTICS ==========

function animateStats() {
    const statNumbers = document.querySelectorAll('.stat h3, .customer h2');
    
    if (statNumbers.length === 0) return;
    
    const animateNumber = (element, target) => {
        if (isNaN(target)) return;
        let current = 0;
        const increment = target / 50;
        const timer = setInterval(() => {
            current += increment;
            if (current >= target) {
                element.textContent = target + '+';
                clearInterval(timer);
            } else {
                element.textContent = Math.floor(current) + '+';
            }
        }, 30);
    };
    
    const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                const stat = entry.target;
                const text = stat.textContent;
                const target = parseInt(text.replace('+', ''));
                if (!isNaN(target) && !stat.dataset.animated) {
                    stat.dataset.animated = 'true';
                    animateNumber(stat, target);
                }
            }
        });
    }, { threshold: 0.5 });
    
    statNumbers.forEach(stat => observer.observe(stat));
}

// ========== 14. NOTIFICATION SYSTEM ==========

function showNotification(message, type = 'success') {
    const oldNotification = document.querySelector('.custom-notification');
    if (oldNotification) oldNotification.remove();
    
    const colors = {
        success: '#2ecc71',
        error: '#e74c3c',
        info: '#3498db',
        warning: '#f39c12'
    };
    
    const notification = document.createElement('div');
    notification.className = 'custom-notification';
    notification.innerHTML = `
        <div style="
            position: fixed;
            bottom: 20px;
            right: 20px;
            background: ${colors[type] || colors.success};
            color: white;
            padding: 15px 25px;
            border-radius: 8px;
            z-index: 9999;
            font-family: 'Segoe UI', sans-serif;
            box-shadow: 0 4px 15px rgba(0,0,0,0.2);
            animation: slideIn 0.3s ease;
            max-width: 380px;
        ">
            ${message}
        </div>
    `;
    
    if (!document.querySelector('#notification-styles')) {
        const style = document.createElement('style');
        style.id = 'notification-styles';
        style.textContent = `
            @keyframes slideIn {
                from { transform: translateX(100%); opacity: 0; }
                to { transform: translateX(0); opacity: 1; }
            }
            @keyframes slideOut {
                from { transform: translateX(0); opacity: 1; }
                to { transform: translateX(100%); opacity: 0; }
            }
        `;
        document.head.appendChild(style);
    }
    
    document.body.appendChild(notification);
    
    setTimeout(() => {
        notification.style.animation = 'slideOut 0.3s ease';
        setTimeout(() => notification.remove(), 300);
    }, 3500);
}

// ========== 15. SCROLL TO TOP BUTTON ==========

function setupScrollToTop() {
    const scrollBtn = document.createElement('button');
    scrollBtn.innerHTML = '<i class="fas fa-arrow-up"></i>';
    scrollBtn.style.cssText = `
        position: fixed;
        bottom: 30px;
        right: 30px;
        background: #e91e63;
        color: white;
        border: none;
        border-radius: 50%;
        width: 50px;
        height: 50px;
        font-size: 20px;
        cursor: pointer;
        opacity: 0;
        visibility: hidden;
        transition: all 0.3s ease;
        z-index: 1000;
        box-shadow: 0 4px 15px rgba(233, 30, 99, 0.4);
    `;
    document.body.appendChild(scrollBtn);
    
    window.addEventListener('scroll', function() {
        if (window.scrollY > 400) {
            scrollBtn.style.opacity = '1';
            scrollBtn.style.visibility = 'visible';
        } else {
            scrollBtn.style.opacity = '0';
            scrollBtn.style.visibility = 'hidden';
        }
    });
    
    scrollBtn.addEventListener('click', function() {
        window.scrollTo({ top: 0, behavior: 'smooth' });
    });
}

// ========== 16. DROPDOWN MENU ==========

function setupDropdown() {
    const mainMenu = document.querySelector('.main-menue');
    const dropdown = document.querySelector('.drop-menue');
    
    if (mainMenu && dropdown) {
        mainMenu.addEventListener('mouseenter', function() {
            dropdown.style.display = 'flex';
        });
        
        mainMenu.addEventListener('mouseleave', function() {
            setTimeout(() => {
                if (!dropdown.matches(':hover')) {
                    dropdown.style.display = 'none';
                }
            }, 200);
        });
        
        dropdown.addEventListener('mouseenter', function() {
            this.style.display = 'flex';
        });
        
        dropdown.addEventListener('mouseleave', function() {
            this.style.display = 'none';
        });
    }
}

// ========== 17. PAGE LOAD ANIMATION ==========

function setupPageLoad() {
    const elements = document.querySelectorAll('.div, .card, .product-trend > div, .latest-news > div, .delivery > div');
    
    const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.style.opacity = '1';
                entry.target.style.transform = 'translateY(0)';
            }
        });
    }, { threshold: 0.1 });
    
    elements.forEach(el => {
        el.style.opacity = '0';
        el.style.transform = 'translateY(30px)';
        el.style.transition = 'all 0.6s ease';
        observer.observe(el);
    });
}

// ========== 18. PRODUCT VIEWER (Quick View) ==========

function setupQuickView() {
    const productImages = document.querySelectorAll('.product-trend img, .card img, .latest-news img');
    
    productImages.forEach(img => {
        img.addEventListener('dblclick', function() {
            const parent = this.closest('div');
            const name = parent?.querySelector('a, h3')?.textContent || 'Product';
            const price = parent?.querySelector('p')?.textContent || '$99.99';
            
            alert(`🛍️ Quick View\n\nProduct: ${name}\nPrice: ${price}\n\n✅ In Stock\n⭐ Rated 4.5/5\n\nClick "Add to Cart" to purchase.`);
        });
    });
}

// ========== 19. CAROUSEL / SLIDER CONTROLS ==========

function setupCarousel() {
    const leftArrows = document.querySelectorAll('.left');
    const rightArrows = document.querySelectorAll('.right');
    const productTrend = document.querySelector('.product-trend');
    
    if (productTrend && leftArrows.length > 0 && rightArrows.length > 0) {
        let scrollPosition = 0;
        const cardWidth = 280; // Approximate width of each product card
        
        rightArrows.forEach(arrow => {
            arrow.addEventListener('click', function(e) {
                e.preventDefault();
                const maxScroll = productTrend.scrollWidth - productTrend.clientWidth;
                scrollPosition = Math.min(scrollPosition + cardWidth, maxScroll);
                productTrend.scrollTo({ left: scrollPosition, behavior: 'smooth' });
            });
        });
        
        leftArrows.forEach(arrow => {
            arrow.addEventListener('click', function(e) {
                e.preventDefault();
                scrollPosition = Math.max(scrollPosition - cardWidth, 0);
                productTrend.scrollTo({ left: scrollPosition, behavior: 'smooth' });
            });
        });
    }
}

// ========== 20. INITIALIZE ALL FUNCTIONS ==========

document.addEventListener('DOMContentLoaded', function() {
    loadCart();
    loadWishlist();
    setupSearch();
    setupUser();
    setupCartIcon();
    setupShopButtons();
    setupProductInteractions();
    setupReadMore();
    setupNewsletter();
    setupDropdown();
    setupScrollToTop();
    setupPageLoad();
    setupQuickView();
    setupCarousel();
    animateStats();
    
    // Add style for cart-count
    const style = document.createElement('style');
    style.textContent = `
        #cart-count {
            display: none;
            position: fixed;
            top: 100px;
            right: 45px;
            background: #e91e63;
            color: white;
            border-radius: 50%;
            padding: 2px 8px;
            font-size: 12px;
            min-width: 20px;
            text-align: center;
            z-index: 999;
        }
        
        .product-trend {
            display: flex;
            overflow-x: auto;
            gap: 20px;
            padding: 20px 0;
            scroll-behavior: smooth;
        }
        
        .product-trend::-webkit-scrollbar {
            height: 5px;
        }
        
        .product-trend::-webkit-scrollbar-thumb {
            background: #e91e63;
            border-radius: 10px;
        }
        
        .product-trend > div {
            min-width: 250px;
            flex-shrink: 0;
        }
        
        .liked {
            color: #e91e63 !important;
        }
    `;
    document.head.appendChild(style);
    
    console.log('👜 YagaBags - All functions loaded successfully!');
    console.log(`🛒 Cart items: ${cartCount}`);
    console.log(`❤️ Wishlist items: ${wishlist.length}`);
});


// ========================================
// YAGABAGS - API INTEGRATION
// ========================================

// API Base URL
const API_URL = 'http://localhost:5000/api';
let authToken = localStorage.getItem('yagabagsToken');

// ========== API HELPERS ==========

// Get headers with authentication
function getHeaders() {
    const headers = {
        'Content-Type': 'application/json'
    };
    if (authToken) {
        headers['Authorization'] = `Bearer ${authToken}`;
    }
    return headers;
}

// ========== AUTH API ==========

// Register user
async function registerUser(name, email, password, phone) {
    try {
        const response = await fetch(`${API_URL}/auth/register`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ name, email, password, phone })
        });
        
        const data = await response.json();
        
        if (data.success) {
            authToken = data.token;
            localStorage.setItem('yagabagsToken', authToken);
            localStorage.setItem('yagabagsUser', JSON.stringify(data.user));
            showNotification('✅ Registration successful!', 'success');
        } else {
            showNotification(data.message || 'Registration failed', 'error');
        }
        
        return data;
    } catch (error) {
        console.error('Register error:', error);
        showNotification('Server error. Please try again.', 'error');
    }
}

// Login user
async function loginUser(email, password) {
    try {
        const response = await fetch(`${API_URL}/auth/login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email, password })
        });
        
        const data = await response.json();
        
        if (data.success) {
            authToken = data.token;
            localStorage.setItem('yagabagsToken', authToken);
            localStorage.setItem('yagabagsUser', JSON.stringify(data.user));
            showNotification(`✅ Welcome back ${data.user.name}!`, 'success');
        } else {
            showNotification(data.message || 'Login failed', 'error');
        }
        
        return data;
    } catch (error) {
        console.error('Login error:', error);
        showNotification('Server error. Please try again.', 'error');
    }
}

// Logout user
function logoutUser() {
    authToken = null;
    localStorage.removeItem('yagabagsToken');
    localStorage.removeItem('yagabagsUser');
    showNotification('👋 Logged out successfully', 'info');
}

// Get current user
async function getCurrentUser() {
    try {
        const response = await fetch(`${API_URL}/auth/me`, {
            method: 'GET',
            headers: getHeaders()
        });
        
        const data = await response.json();
        return data;
    } catch (error) {
        console.error('Get user error:', error);
        return null;
    }
}

// ========== PRODUCTS API ==========

// Get all products
async function getProducts(params = {}) {
    try {
        const queryString = new URLSearchParams(params).toString();
        const response = await fetch(`${API_URL}/products?${queryString}`, {
            method: 'GET',
            headers: getHeaders()
        });
        
        const data = await response.json();
        return data;
    } catch (error) {
        console.error('Get products error:', error);
        return { success: false, products: [] };
    }
}

// Get single product
async function getProduct(id) {
    try {
        const response = await fetch(`${API_URL}/products/${id}`, {
            method: 'GET',
            headers: getHeaders()
        });
        
        const data = await response.json();
        return data;
    } catch (error) {
        console.error('Get product error:', error);
        return { success: false };
    }
}

// ========== CART API ==========

// Get cart
async function getCart() {
    try {
        const response = await fetch(`${API_URL}/cart`, {
            method: 'GET',
            headers: getHeaders()
        });
        
        const data = await response.json();
        return data;
    } catch (error) {
        console.error('Get cart error:', error);
        return { success: false };
    }
}

// Add to cart
async function addToCartAPI(productId, quantity = 1, size = null, color = null) {
    try {
        const response = await fetch(`${API_URL}/cart/add`, {
            method: 'POST',
            headers: getHeaders(),
            body: JSON.stringify({ productId, quantity, size, color })
        });
        
        const data = await response.json();
        if (data.success) {
            showNotification('✅ Added to cart!', 'success');
        }
        return data;
    } catch (error) {
        console.error('Add to cart error:', error);
        showNotification('Failed to add to cart', 'error');
        return { success: false };
    }
}

// Remove from cart
async function removeFromCartAPI(productId) {
    try {
        const response = await fetch(`${API_URL}/cart/remove/${productId}`, {
            method: 'DELETE',
            headers: getHeaders()
        });
        
        const data = await response.json();
        return data;
    } catch (error) {
        console.error('Remove from cart error:', error);
        return { success: false };
    }
}

// Clear cart
async function clearCart() {
    try {
        const response = await fetch(`${API_URL}/cart/clear`, {
            method: 'DELETE',
            headers: getHeaders()
        });
        
        const data = await response.json();
        return data;
    } catch (error) {
        console.error('Clear cart error:', error);
        return { success: false };
    }
}

// ========== ORDERS API ==========

// Create order
async function createOrder(shippingAddress, paymentMethod, notes = '') {
    try {
        const response = await fetch(`${API_URL}/orders`, {
            method: 'POST',
            headers: getHeaders(),
            body: JSON.stringify({ shippingAddress, paymentMethod, notes })
        });
        
        const data = await response.json();
        if (data.success) {
            showNotification('✅ Order placed successfully!', 'success');
        }
        return data;
    } catch (error) {
        console.error('Create order error:', error);
        showNotification('Failed to place order', 'error');
        return { success: false };
    }
}

// Get user orders
async function getUserOrders() {
    try {
        const response = await fetch(`${API_URL}/orders/my-orders`, {
            method: 'GET',
            headers: getHeaders()
        });
        
        const data = await response.json();
        return data;
    } catch (error) {
        console.error('Get orders error:', error);
        return { success: false, orders: [] };
    }
}

// Cancel order
async function cancelOrder(orderId) {
    try {
        const response = await fetch(`${API_URL}/orders/${orderId}/cancel`, {
            method: 'PUT',
            headers: getHeaders()
        });
        
        const data = await response.json();
        return data;
    } catch (error) {
        console.error('Cancel order error:', error);
        return { success: false };
    }
}

// ========== CHECKOUT FUNCTION (Modified) ==========

// Override the original checkout function to use API
async function checkoutAPI() {
    if (cart.length === 0) {
        alert('Your shopping bag is empty.');
        return;
    }
    
    const total = cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
    
    // Collect customer info
    const customerName = prompt('📝 Enter your full name:', '');
    if (!customerName) return;
    
    const customerPhone = prompt('📱 Enter your phone number:', '');
    if (!customerPhone) return;
    
    const customerEmail = prompt('📧 Enter your email address:', '');
    if (!customerEmail) return;
    
    const deliveryAddress = prompt('📍 Enter your delivery address:', '');
    if (!deliveryAddress) return;
    
    // Choose payment method
    const paymentOptions = ['Cash on Delivery', 'Credit Card', 'PayPal', 'Vodafone Cash'];
    const paymentChoice = prompt(`💳 Select payment method:\n1. Cash on Delivery\n2. Credit Card\n3. PayPal\n4. Vodafone Cash\n\nEnter number (1-4):`, '1');
    
    const paymentMethods = ['cash_on_delivery', 'credit_card', 'paypal', 'vodafone_cash'];
    const selectedPayment = paymentMethods[parseInt(paymentChoice) - 1] || 'cash_on_delivery';
    
    // Prepare shipping address
    const shippingAddress = {
        street: deliveryAddress,
        city: 'Cairo',
        country: 'Egypt',
        zipCode: '12345',
        phone: customerPhone
    };
    
    // Create order via API
    const result = await createOrder(shippingAddress, selectedPayment, '');
    
    if (result.success) {
        // Clear local cart
        cart = [];
        saveCart();
        
        alert(`✅ Order confirmed!\n\nOrder Number: ${result.order.id}\nTotal: $${total.toFixed(2)}\n\nA confirmation has been sent.`);
        showNotification(`🎉 Thank you ${customerName}! Order confirmed.`, 'success');
        
        // Send WhatsApp confirmation
        const orderData = {
            id: result.order.id,
            customer: { name: customerName, phone: customerPhone },
            items: cart,
            total: total,
            date: new Date().toLocaleString()
        };
        sendWhatsAppConfirmation(orderData);
    }
}

// ========== INITIALIZE ==========

// Check if user is logged in
const savedUser = localStorage.getItem('yagabagsUser');
if (savedUser) {
    console.log('👤 Logged in as:', JSON.parse(savedUser).name);
}

console.log('👜 YagaBags API Integration Ready!');