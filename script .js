// =============================================
//  YAGABAGS - JAVASCRIPT COMPLETE
//  مخصص لملف index.html بالكامل
// =============================================

document.addEventListener('DOMContentLoaded', function() {
    'use strict';

    console.log('🚀 YagaBags JavaScript started...');

    // =============================================
    // 1. إدارة السلة (CART MANAGEMENT)
    // =============================================
    
    let cartCount = 0;
    let cartItems = [];
    const cartBadge = document.getElementById('cart-count');
    
    // إنشاء عنصر الإشعارات (Toast) إذا لم يكن موجوداً
    let toastElement = document.getElementById('toast');
    if (!toastElement) {
        toastElement = document.createElement('div');
        toastElement.id = 'toast';
        toastElement.style.cssText = `
            position: fixed;
            bottom: 30px;
            right: 30px;
            background: #1e1e1e;
            color: white;
            padding: 14px 28px;
            border-radius: 40px;
            box-shadow: 0 8px 24px rgba(0,0,0,0.3);
            z-index: 9999;
            font-family: system-ui, sans-serif;
            opacity: 0;
            transition: opacity 0.3s ease;
            pointer-events: none;
            font-size: 14px;
            max-width: 90%;
        `;
        document.body.appendChild(toastElement);
    }

    // دالة عرض الإشعارات
    function showToast(message, duration = 2500) {
        if (!toastElement) return;
        toastElement.textContent = message;
        toastElement.style.opacity = '1';
        clearTimeout(toastElement._timeout);
        toastElement._timeout = setTimeout(() => {
            toastElement.style.opacity = '0';
        }, duration);
    }

    // تحديث عداد السلة
    function updateCartBadge() {
        if (cartBadge) {
            cartBadge.textContent = cartCount;
            cartBadge.style.display = cartCount > 0 ? 'inline-block' : 'none';
        }
    }

    // إضافة منتج إلى السلة
    function addToCart(productName, price, quantity = 1) {
        cartCount += quantity;
        updateCartBadge();
        
        // حفظ في localStorage
        try {
            const cartData = {
                count: cartCount,
                items: cartItems,
                timestamp: new Date().toISOString()
            };
            localStorage.setItem('yagabags_cart', JSON.stringify(cartData));
        } catch (e) {
            console.warn('Could not save cart:', e);
        }
        
        showToast(`✅ ${productName} added to cart! (${cartCount} items)`);
        console.log(`🛒 Cart: ${cartCount} items | Added: ${productName}`);
    }

    // تحميل السلة من localStorage
    function loadCartFromStorage() {
        try {
            const saved = localStorage.getItem('yagabags_cart');
            if (saved) {
                const data = JSON.parse(saved);
                cartCount = data.count || 0;
                cartItems = data.items || [];
                updateCartBadge();
                console.log(`📦 Cart loaded from storage: ${cartCount} items`);
                return true;
            }
        } catch (e) {
            console.warn('Could not load cart:', e);
        }
        return false;
    }

    // =============================================
    // 2. إدارة المفضلة (WISHLIST MANAGEMENT)
    // =============================================
    
    let wishlistItems = [];

    // تبديل حالة المفضلة
    function toggleWishlist(productName, element) {
        const heartIcon = element.querySelector('i') || element;
        const isInWishlist = heartIcon.classList.contains('fas');
        
        if (isInWishlist) {
            // إزالة من المفضلة
            heartIcon.classList.remove('fas');
            heartIcon.classList.add('far');
            heartIcon.style.color = '';
            // إزالة من القائمة
            wishlistItems = wishlistItems.filter(item => item.name !== productName);
            showToast(`💔 ${productName} removed from wishlist`);
        } else {
            // إضافة إلى المفضلة
            heartIcon.classList.remove('far');
            heartIcon.classList.add('fas');
            heartIcon.style.color = '#e74c3c';
            // إضافة إلى القائمة
            if (!wishlistItems.some(item => item.name === productName)) {
                wishlistItems.push({ 
                    name: productName, 
                    addedAt: new Date().toISOString() 
                });
            }
            showToast(`❤️ ${productName} added to wishlist!`);
        }
        
        // حفظ في localStorage
        try {
            localStorage.setItem('yagabags_wishlist', JSON.stringify({
                items: wishlistItems,
                timestamp: new Date().toISOString()
            }));
        } catch (e) {
            console.warn('Could not save wishlist:', e);
        }
    }

    // تحميل المفضلة من localStorage
    function loadWishlistFromStorage() {
        try {
            const saved = localStorage.getItem('yagabags_wishlist');
            if (saved) {
                const data = JSON.parse(saved);
                wishlistItems = data.items || [];
                console.log(`❤️ Wishlist loaded: ${wishlistItems.length} items`);
                return true;
            }
        } catch (e) {
            console.warn('Could not load wishlist:', e);
        }
        return false;
    }

    // تحديث واجهة المفضلة
    function updateWishlistUI() {
        document.querySelectorAll('.add-wishlist').forEach(el => {
            const name = el.dataset.name || el.closest('[data-name]')?.dataset.name;
            if (name && wishlistItems.some(item => item.name === name)) {
                const icon = el.querySelector('i') || el;
                icon.classList.remove('far');
                icon.classList.add('fas');
                icon.style.color = '#e74c3c';
            }
        });
    }

    // =============================================
    // 3. بيانات المنتجات (من الملف الأصلي)
    // =============================================
    
    const products = {
        trending: [
            { name: 'сумка Bag', price: 99.99, oldPrice: 120.00, img: 'images/ranabag.jpg' },
            { name: 'Renne Sholuder Bag', price: 99.99, oldPrice: 120.00, img: 'images/mmmmm.jpg' },
            { name: 'Arua sholuder Bag', price: 99.99, oldPrice: 120.00, img: 'images/bbbb.jpg' },
            { name: 'Special Sale 74%', price: 99.99, oldPrice: 120.00, img: 'images/ladias bag social media.webp' }
        ],
        mayLike: [
            { name: 'Vintage Leather Satchel', price: 99.99, oldPrice: 120.00, img: 'images/brown bag.webp' },
            { name: 'Monogram Floral Tote', price: 99.99, oldPrice: 120.00, img: 'images/flower bag.webp' },
            { name: 'Minimalist Top-Handle Bag', price: 99.99, oldPrice: 120.00, img: 'images/bag.jpg' },
            { name: 'Elegant Burgundy Handbag', price: 99.99, oldPrice: 120.00, img: 'images/red bag.webp' }
        ]
    };

    // =============================================
    // 4. عرض المنتجات في الصفحة
    // =============================================
    
    function renderProducts() {
        // عرض المنتجات الرائجة
        const trendContainer = document.getElementById('trendingProducts');
        if (trendContainer) {
            // التحقق من وجود منتجات مسبقاً
            const existingProducts = trendContainer.querySelectorAll('div');
            if (existingProducts.length === 0) {
                trendContainer.innerHTML = products.trending.map((product, index) => `
                    <div data-product-name="${product.name}">
                        <img src="${product.img}" alt="${product.name}" loading="lazy"
                             onerror="this.src='data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 width=%22200%22 height=%22200%22%3E%3Crect width=%22200%22 height=%22200%22 fill=%22%23f0f0f0%22/%3E%3Ctext x=%2250%25%22 y=%2250%25%22 text-anchor=%22middle%22 dy=%22.3em%22 fill=%22%23999%22 font-family=%22sans-serif%22 font-size=%2214%22%3E📦 No Image%3C/text%3E%3C/svg%3E'">
                        <div class="icon">
                            <a href="#" class="add-cart" data-name="${product.name}" data-price="${product.price}">
                                <i class="fas fa-cart-plus"></i>
                            </a>
                            <a href="#" class="add-wishlist" data-name="${product.name}">
                                <i class="far fa-heart"></i>
                            </a>
                            <a href="#" class="quick-view" data-name="${product.name}">
                                <i class="fas fa-search-plus"></i>
                            </a>
                        </div>
                        <a href="#" class="product-link">${product.name}</a>
                        <p>$${product.price.toFixed(2)} <span>$${product.oldPrice.toFixed(2)}</span></p>
                    </div>
                `).join('');
                console.log('✅ Trending products rendered');
            }
        }

        // عرض قسم "قد يعجبك"
        const mayLikeContainer = document.getElementById('mayLikeProducts');
        if (mayLikeContainer) {
            const existingProducts = mayLikeContainer.querySelectorAll('.card');
            if (existingProducts.length === 0) {
                mayLikeContainer.innerHTML = products.mayLike.map((product) => `
                    <div class="card" data-product-name="${product.name}">
                        <div class="img-box">
                            <img src="${product.img}" alt="${product.name}" loading="lazy"
                                 onerror="this.src='data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 width=%22200%22 height=%22200%22%3E%3Crect width=%22200%22 height=%22200%22 fill=%22%23f0f0f0%22/%3E%3Ctext x=%2250%25%22 y=%2250%25%22 text-anchor=%22middle%22 dy=%22.3em%22 fill=%22%23999%22 font-family=%22sans-serif%22 font-size=%2214%22%3E📦 No Image%3C/text%3E%3C/svg%3E'">
                            <div class="icons">
                                <i class="fas fa-cart-plus add-cart" data-name="${product.name}" data-price="${product.price}"></i>
                                <i class="far fa-heart add-wishlist" data-name="${product.name}"></i>
                                <i class="fas fa-search-plus quick-view" data-name="${product.name}"></i>
                            </div>
                        </div>
                        <h3>${product.name}</h3>
                        <p>$${product.price.toFixed(2)} <span>$${product.oldPrice.toFixed(2)}</span></p>
                    </div>
                `).join('');
                console.log('✅ "May Like" products rendered');
            }
        }
    }

    // =============================================
    // 5. ربط الأحداث (EVENT BINDING)
    // =============================================
    
    function bindEvents() {
        // === 5.1 إضافة إلى السلة ===
        document.querySelectorAll('.add-cart').forEach(btn => {
            btn.addEventListener('click', function(e) {
                e.preventDefault();
                e.stopPropagation();
                
                const name = this.dataset.name || 
                           this.closest('[data-name]')?.dataset.name || 
                           'Product';
                const price = parseFloat(this.dataset.price) || 99.99;
                
                // تأثير حركي للأيقونة
                const icon = this.querySelector('i') || this;
                icon.style.transform = 'scale(1.5)';
                setTimeout(() => { 
                    icon.style.transform = 'scale(1)'; 
                }, 300);
                
                addToCart(name, price);
            });
        });

        // === 5.2 المفضلة ===
        document.querySelectorAll('.add-wishlist').forEach(btn => {
            btn.addEventListener('click', function(e) {
                e.preventDefault();
                e.stopPropagation();
                
                const name = this.dataset.name || 
                           this.closest('[data-name]')?.dataset.name || 
                           'Product';
                
                // تأثير حركي
                const icon = this.querySelector('i') || this;
                icon.style.transform = 'scale(1.3)';
                setTimeout(() => { 
                    icon.style.transform = 'scale(1)'; 
                }, 300);
                
                toggleWishlist(name, this);
            });
        });

        // === 5.3 Quick View ===
        document.querySelectorAll('.quick-view').forEach(btn => {
            btn.addEventListener('click', function(e) {
                e.preventDefault();
                e.stopPropagation();
                
                const name = this.dataset.name || 
                           this.closest('[data-name]')?.dataset.name || 
                           'Product';
                showToast(`🔍 ${name} - Quick view coming soon!`);
            });
        });

        // === 5.4 أزرار التنقل (اليسار واليمين) ===
        const leftBtn = document.querySelector('.trend-area .left');
        const rightBtn = document.querySelector('.trend-area .right');
        
        if (leftBtn) {
            leftBtn.addEventListener('click', function(e) {
                e.preventDefault();
                const container = document.querySelector('.product-trend');
                if (container) {
                    container.scrollBy({ left: -250, behavior: 'smooth' });
                    showToast('⬅️ Scrolling...');
                }
            });
        }
        
        if (rightBtn) {
            rightBtn.addEventListener('click', function(e) {
                e.preventDefault();
                const container = document.querySelector('.product-trend');
                if (container) {
                    container.scrollBy({ left: 250, behavior: 'smooth' });
                    showToast('➡️ Scrolling...');
                }
            });
        }

        // === 5.5 زر Shop Now في الهيرو ===
        const shopBtn = document.getElementById('shopNowBtn');
        if (shopBtn) {
            shopBtn.addEventListener('click', function(e) {
                e.preventDefault();
                showToast('🛍️ Welcome to YagaBags! Start shopping now.');
            });
        }

        // === 5.6 زر الاشتراك في النشرة البريدية ===
        const subscribeBtn = document.getElementById('subscribeBtn');
        if (subscribeBtn) {
            subscribeBtn.addEventListener('click', function(e) {
                e.preventDefault();
                const emailInput = document.getElementById('emailInput');
                if (emailInput) {
                    const email = emailInput.value.trim();
                    if (email && email.includes('@') && email.includes('.')) {
                        showToast(`✅ Subscribed with ${email}! Welcome!`);
                        emailInput.value = '';
                        // حفظ الاشتراك في localStorage
                        try {
                            const subscribers = JSON.parse(localStorage.getItem('yagabags_subscribers') || '[]');
                            if (!subscribers.includes(email)) {
                                subscribers.push(email);
                                localStorage.setItem('yagabags_subscribers', JSON.stringify(subscribers));
                            }
                        } catch (e) {}
                    } else {
                        showToast('⚠️ Please enter a valid email address');
                    }
                } else {
                    showToast('📧 Please enter your email');
                }
            });
        }

        // === 5.7 أيقونة السلة ===
        const bagIcon = document.querySelector('.bag');
        if (bagIcon) {
            bagIcon.addEventListener('click', function(e) {
                e.preventDefault();
                if (cartCount > 0) {
                    showToast(`🛒 Cart has ${cartCount} items. Total: $${(cartCount * 99.99).toFixed(2)}`);
                } else {
                    showToast('🛒 Your cart is empty');
                }
            });
        }

        // === 5.8 أيقونة البحث ===
        const searchIcon = document.querySelector('.right-area .fa-search')?.parentElement;
        if (searchIcon) {
            searchIcon.addEventListener('click', function(e) {
                e.preventDefault();
                showToast('🔍 Search feature coming soon!');
            });
        }

        // === 5.9 أيقونة المستخدم ===
        const userIcon = document.querySelector('.right-area .fa-user')?.parentElement;
        if (userIcon) {
            userIcon.addEventListener('click', function(e) {
                e.preventDefault();
                showToast('👤 Please login or register');
            });
        }

        // === 5.10 روابط التصنيفات ===
        document.querySelectorAll('.trending-type a').forEach(link => {
            link.addEventListener('click', function(e) {
                e.preventDefault();
                // إزالة التحديد من الكل
                document.querySelectorAll('.trending-type a').forEach(l => {
                    l.classList.remove('link-select');
                });
                // إضافة التحديد للعنصر الحالي
                this.classList.add('link-select');
                showToast(`🔍 Showing: ${this.textContent}`);
            });
        });

        // === 5.11 روابط "Shop Now" في المنتجات ===
        document.querySelectorAll('.product a, .herocontainer a, .section1 .product a').forEach(link => {
            if (link.textContent.trim() === 'Shop Now' || link.textContent.trim() === 'SHOP NOW') {
                link.addEventListener('click', function(e) {
                    e.preventDefault();
                    showToast('🛒 Browse our collection!');
                });
            }
        });

        // === 5.12 أزرار "Read More" ===
        document.querySelectorAll('.more').forEach(link => {
            link.addEventListener('click', function(e) {
                e.preventDefault();
                showToast('📖 Reading more...');
            });
        });

        // === 5.13 روابط الفوتر ===
        document.querySelectorAll('.footer a, .div2 a, .div3 a').forEach(link => {
            if (link.getAttribute('href') === '#') {
                link.addEventListener('click', function(e) {
                    e.preventDefault();
                    const text = this.textContent.trim() || 'link';
                    showToast(`🔗 ${text}`);
                });
            }
        });

        // === 5.14 روابط الهيدر ===
        document.querySelectorAll('.header-area .area-1 a, .header-area .area-2 .link-center').forEach(link => {
            if (link.getAttribute('href') === '#') {
                link.addEventListener('click', function(e) {
                    e.preventDefault();
                    const text = this.textContent.trim() || 'page';
                    showToast(`📄 ${text}`);
                });
            }
        });

        // === 5.15 أيقونات التواصل الاجتماعي ===
        document.querySelectorAll('.i-1, .div1 .fab, .footer .fab').forEach(icon => {
            const parent = icon.closest('a');
            if (parent && parent.getAttribute('href') === '#') {
                parent.addEventListener('click', function(e) {
                    e.preventDefault();
                    const social = this.querySelector('i')?.className || 'social';
                    showToast(`🌐 Follow us on ${social}`);
                });
            }
        });
    }

    // =============================================
    // 6. دوال إضافية (UTILITIES)
    // =============================================
    
    // معالجة الصور المفقودة
    function handleMissingImages() {
        document.querySelectorAll('img').forEach(img => {
            img.addEventListener('error', function() {
                this.src = 'data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 width=%22200%22 height=%22200%22%3E%3Crect width=%22200%22 height=%22200%22 fill=%22%23f0f0f0%22/%3E%3Ctext x=%2250%25%22 y=%2250%25%22 text-anchor=%22middle%22 dy=%22.3em%22 fill=%22%23999%22 font-family=%22sans-serif%22 font-size=%2216%22%3E📦 No Image%3C/text%3E%3C/svg%3E';
            });
        });
    }

    // إضافة تأثيرات حركية للعناصر عند التمرير
    function addScrollAnimations() {
        const observer = new IntersectionObserver((entries) => {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    entry.target.style.opacity = '1';
                    entry.target.style.transform = 'translateY(0)';
                }
            });
        }, { threshold: 0.1 });

        document.querySelectorAll('.card, .product-trend > div, .latest-news > div, .delivery > div').forEach(el => {
            el.style.opacity = '0';
            el.style.transform = 'translateY(20px)';
            el.style.transition = 'opacity 0.6s ease, transform 0.6s ease';
            observer.observe(el);
        });
    }

    // تغيير لون الهيدر عند التمرير
    function handleHeaderScroll() {
        const header = document.querySelector('.header-area');
        if (!header) return;
        
        let lastScroll = 0;
        window.addEventListener('scroll', function() {
            const currentScroll = window.pageYOffset;
            if (currentScroll > 100) {
                header.style.boxShadow = '0 2px 20px rgba(0,0,0,0.1)';
                header.style.transition = 'box-shadow 0.3s ease';
            } else {
                header.style.boxShadow = 'none';
            }
            lastScroll = currentScroll;
        });
    }

    // =============================================
    // 7. دالة النسخ الاحتياطي للبيانات
    // =============================================
    
    function backupData() {
        // نسخ احتياطي للسلة والمفضلة كل 30 ثانية
        setInterval(() => {
            try {
                const cartBackup = localStorage.getItem('yagabags_cart');
                const wishlistBackup = localStorage.getItem('yagabags_wishlist');
                if (cartBackup) {
                    localStorage.setItem('yagabags_cart_backup', cartBackup);
                }
                if (wishlistBackup) {
                    localStorage.setItem('yagabags_wishlist_backup', wishlistBackup);
                }
            } catch (e) {}
        }, 30000);
    }

    // =============================================
    // 8. التهيئة النهائية (INITIALIZATION)
    // =============================================
    
    function init() {
        console.log('📦 Initializing YagaBags...');
        
        // تحميل البيانات المحفوظة
        loadCartFromStorage();
        loadWishlistFromStorage();
        
        // عرض المنتجات
        renderProducts();
        
        // ربط الأحداث
        bindEvents();
        
        // تحديث واجهة المفضلة
        updateWishlistUI();
        
        // معالجة الصور المفقودة
        handleMissingImages();
        
        // إضافة تأثيرات حركية
        addScrollAnimations();
        
        // معالجة تمرير الهيدر
        handleHeaderScroll();
        
        // نسخ احتياطي
        backupData();
        
        console.log(`✅ YagaBags initialized successfully!`);
        console.log(`📊 Cart: ${cartCount} items`);
        console.log(`❤️ Wishlist: ${wishlistItems.length} items`);
        console.log('💡 Tip: Use window.YagaBags to access features');
    }

    // بدء التطبيق
    init();

    // =============================================
    // 9. تصدير دوال للاستخدام الخارجي
    // =============================================
    
    window.YagaBags = {
        cart: {
            add: addToCart,
            count: () => cartCount,
            items: () => cartItems,
            clear: () => {
                cartCount = 0;
                cartItems = [];
                updateCartBadge();
                localStorage.removeItem('yagabags_cart');
                showToast('🛒 Cart cleared');
            }
        },
        wishlist: {
            toggle: toggleWishlist,
            items: () => wishlistItems,
            clear: () => {
                wishlistItems = [];
                localStorage.removeItem('yagabags_wishlist');
                updateWishlistUI();
                showToast('💔 Wishlist cleared');
            }
        },
        showToast: showToast,
        products: products,
        version: '1.0.0'
    };

    console.log('✅ All systems ready!');
    console.log('🎯 YagaBags v1.0.0');

    // =============================================
    // 10. إضافة اختصارات لوحة المفاتيح (KEYBOARD SHORTCUTS)
    // =============================================
    
    document.addEventListener('keydown', function(e) {
        // ESC - إغلاق أي شيء
        if (e.key === 'Escape') {
            showToast('👋 Goodbye!');
        }
        
        // C - عرض السلة
        if (e.key === 'c' || e.key === 'C') {
            if (e.ctrlKey || e.metaKey) return;
            e.preventDefault();
            if (cartCount > 0) {
                showToast(`🛒 Cart: ${cartCount} items`);
            } else {
                showToast('🛒 Cart is empty');
            }
        }
        
        // W - عرض المفضلة
        if (e.key === 'w' || e.key === 'W') {
            if (e.ctrlKey || e.metaKey) return;
            e.preventDefault();
            showToast(`❤️ Wishlist: ${wishlistItems.length} items`);
        }
        
        // H - عرض المساعدة
        if (e.key === 'h' || e.key === 'H') {
            if (e.ctrlKey || e.metaKey) return;
            e.preventDefault();
            showToast('⌨️ Shortcuts: C=Cart, W=Wishlist, ESC=Close');
        }
    });

    console.log('⌨️ Keyboard shortcuts: C=Cart, W=Wishlist, ESC=Close, H=Help');

});

// =============================================
// 11. Polyfill للمتصفحات القديمة
// =============================================

// Element.matches polyfill
if (!Element.prototype.matches) {
    Element.prototype.matches = Element.prototype.msMatchesSelector || 
                              Element.prototype.webkitMatchesSelector;
}

// Element.closest polyfill
if (!Element.prototype.closest) {
    Element.prototype.closest = function(s) {
        let el = this;
        do {
            if (el.matches(s)) return el;
            el = el.parentElement || el.parentNode;
        } while (el !== null && el.nodeType === 1);
        return null;
    };
}

// Array.prototype.find polyfill
if (!Array.prototype.find) {
    Array.prototype.find = function(predicate) {
        if (this === null) {
            throw new TypeError('Array.prototype.find called on null or undefined');
        }
        if (typeof predicate !== 'function') {
            throw new TypeError('predicate must be a function');
        }
        const list = Object(this);
        const length = list.length >>> 0;
        const thisArg = arguments[1];
        for (let i = 0; i < length; i++) {
            const value = list[i];
            if (predicate.call(thisArg, value, i, list)) {
                return value;
            }
        }
        return undefined;
    };
}

console.log('✅ All polyfills loaded');