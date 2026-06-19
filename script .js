// =============================================
//  YAGABAGS - COMPLETE JAVASCRIPT
//  جميع وظائف الموقع في ملف واحد
// =============================================

document.addEventListener('DOMContentLoaded', function() {
    'use strict';

    // =============================================
    // 1. التهيئة الأساسية - التحقق من وجود العناصر
    // =============================================
    console.log('🚀 YagaBags JavaScript loaded successfully!');

    // =============================================
    // 2. إدارة السلة (CART)
    // =============================================
    let cartCount = 0;
    let cartItems = [];
    const cartBadge = document.getElementById('cart-count');
    const toast = document.getElementById('toast');

    // إنشاء توست إذا لم يكن موجوداً
    if (!toast) {
        const newToast = document.createElement('div');
        newToast.id = 'toast';
        newToast.className = 'toast';
        newToast.style.cssText = `
            position: fixed;
            bottom: 30px;
            right: 30px;
            background: #1e1e1e;
            color: white;
            padding: 14px 28px;
            border-radius: 40px;
            box-shadow: 0 8px 24px rgba(0,0,0,0.3);
            z-index: 9999;
            opacity: 0;
            transition: opacity 0.3s ease;
            font-family: system-ui, sans-serif;
            pointer-events: none;
        `;
        document.body.appendChild(newToast);
    }

    const toastElement = document.getElementById('toast');

    function showToast(message, duration = 2500) {
        if (!toastElement) return;
        toastElement.textContent = message;
        toastElement.style.opacity = '1';
        clearTimeout(toastElement._timeout);
        toastElement._timeout = setTimeout(() => {
            toastElement.style.opacity = '0';
        }, duration);
    }

    function updateCartBadge() {
        if (cartBadge) {
            cartBadge.textContent = cartCount;
            cartBadge.style.display = cartCount > 0 ? 'inline-block' : 'none';
        }
    }

    function addToCart(productName, price, quantity = 1) {
        cartCount += quantity;
        updateCartBadge();
        
        // حفظ في localStorage
        try {
            const cartData = {
                count: cartCount,
                items: cartItems,
                updatedAt: new Date().toISOString()
            };
            localStorage.setItem('yagabags_cart', JSON.stringify(cartData));
        } catch (e) {
            console.warn('Could not save cart:', e);
        }
        
        showToast(`✅ ${productName} added to cart!`);
        console.log(`🛒 Cart: ${cartCount} items`);
        
        // محاولة إرسال للـ backend (إذا كان موجوداً)
        try {
            fetch('/api/cart', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ 
                    product: productName, 
                    price: price,
                    quantity: quantity 
                })
            }).catch(() => {});
        } catch (e) {}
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
                return true;
            }
        } catch (e) {
            console.warn('Could not load cart:', e);
        }
        return false;
    }

    // =============================================
    // 3. إدارة المفضلة (WISHLIST)
    // =============================================
    let wishlistItems = [];

    function toggleWishlist(productName, element) {
        const heartIcon = element.querySelector('i') || element;
        const isInWishlist = heartIcon.classList.contains('fas');
        
        if (isInWishlist) {
            // إزالة من المفضلة
            heartIcon.classList.remove('fas');
            heartIcon.classList.add('far');
            heartIcon.style.color = '';
            showToast(`💔 ${productName} removed from wishlist`);
        } else {
            // إضافة إلى المفضلة
            heartIcon.classList.remove('far');
            heartIcon.classList.add('fas');
            heartIcon.style.color = '#e74c3c';
            showToast(`❤️ ${productName} added to wishlist!`);
        }
        
        // حفظ في localStorage
        try {
            const wishlistData = {
                items: wishlistItems,
                updatedAt: new Date().toISOString()
            };
            localStorage.setItem('yagabags_wishlist', JSON.stringify(wishlistData));
        } catch (e) {}
    }

    // =============================================
    // 4. بيانات المنتجات (من الصفحة الأصلية)
    // =============================================
    const productsData = {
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
    // 5. عرض المنتجات في الصفحة
    // =============================================
    function renderProducts() {
        // عرض المنتجات الرائجة
        const trendContainer = document.getElementById('trendingProducts');
        if (trendContainer) {
            // نأخذ المنتجات من الصفحة الموجودة بالفعل
            const existingProducts = trendContainer.querySelectorAll('div');
            if (existingProducts.length === 0) {
                // إذا لم توجد منتجات، نضيفها
                trendContainer.innerHTML = productsData.trending.map((product, index) => `
                    <div data-product-index="${index}">
                        <img src="${product.img}" alt="${product.name}" loading="lazy" 
                             onerror="this.src='data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 width=%22200%22 height=%22200%22%3E%3Crect width=%22200%22 height=%22200%22 fill=%22%23ddd%22/%3E%3Ctext x=%2250%25%22 y=%2250%25%22 text-anchor=%22middle%22 dy=%22.3em%22 fill=%22%23999%22 font-family=%22sans-serif%22 font-size=%2214%22%3ENo Image%3C/text%3E%3C/svg%3E'">
                        <div class="icon">
                            <a href="#" class="add-cart" data-name="${product.name}" data-price="${product.price}">
                                <i class="fas fa-cart-plus"></i>
                            </a>
                            <a href="#" class="add-wishlist" data-name="${product.name}">
                                <i class="far fa-heart"></i>
                            </a>
                            <a href="#">
                                <i class="fas fa-search-plus"></i>
                            </a>
                        </div>
                        <a href="#">${product.name}</a>
                        <p>$${product.price.toFixed(2)} <span>$${product.oldPrice.toFixed(2)}</span></p>
                    </div>
                `).join('');
            }
        }

        // عرض "قد يعجبك"
        const mayLikeContainer = document.getElementById('mayLikeProducts');
        if (mayLikeContainer) {
            const existingProducts = mayLikeContainer.querySelectorAll('.card');
            if (existingProducts.length === 0) {
                mayLikeContainer.innerHTML = productsData.mayLike.map((product) => `
                    <div class="card">
                        <div class="img-box">
                            <img src="${product.img}" alt="${product.name}" loading="lazy"
                                 onerror="this.src='data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 width=%22200%22 height=%22200%22%3E%3Crect width=%22200%22 height=%22200%22 fill=%22%23ddd%22/%3E%3Ctext x=%2250%25%22 y=%2250%25%22 text-anchor=%22middle%22 dy=%22.3em%22 fill=%22%23999%22 font-family=%22sans-serif%22 font-size=%2214%22%3ENo Image%3C/text%3E%3C/svg%3E'">
                            <div class="icons">
                                <i class="fas fa-cart-plus add-cart" data-name="${product.name}" data-price="${product.price}"></i>
                                <i class="far fa-heart add-wishlist" data-name="${product.name}"></i>
                                <i class="fas fa-search-plus"></i>
                            </div>
                        </div>
                        <h3>${product.name}</h3>
                        <p>$${product.price.toFixed(2)} <span>$${product.oldPrice.toFixed(2)}</span></p>
                    </div>
                `).join('');
            }
        }
    }

    // =============================================
    // 6. ربط الأحداث (Event Binding)
    // =============================================
    function bindEvents() {
        // === أزرار إضافة إلى السلة ===
        document.querySelectorAll('.add-cart').forEach(btn => {
            btn.addEventListener('click', function(e) {
                e.preventDefault();
                e.stopPropagation();
                
                const name = this.dataset.name || this.closest('[data-name]')?.dataset.name || 'Product';
                const price = parseFloat(this.dataset.price) || 99.99;
                
                // تأثير حركي
                const icon = this.querySelector('i') || this;
                icon.style.transform = 'scale(1.5)';
                setTimeout(() => { icon.style.transform = 'scale(1)'; }, 300);
                
                addToCart(name, price);
            });
        });

        // === أزرار المفضلة ===
        document.querySelectorAll('.add-wishlist').forEach(btn => {
            btn.addEventListener('click', function(e) {
                e.preventDefault();
                e.stopPropagation();
                
                const name = this.dataset.name || 'Product';
                toggleWishlist(name, this);
            });
        });

        // === أزرار التنقل (اليسار واليمين) ===
        const leftBtn = document.querySelector('.trend-area .left');
        const rightBtn = document.querySelector('.trend-area .right');
        
        if (leftBtn) {
            leftBtn.addEventListener('click', function(e) {
                e.preventDefault();
                const container = document.getElementById('trendingProducts');
                if (container) {
                    container.scrollBy({ left: -200, behavior: 'smooth' });
                }
                showToast('⬅️ Swipe left');
            });
        }
        
        if (rightBtn) {
            rightBtn.addEventListener('click', function(e) {
                e.preventDefault();
                const container = document.getElementById('trendingProducts');
                if (container) {
                    container.scrollBy({ left: 200, behavior: 'smooth' });
                }
                showToast('➡️ Swipe right');
            });
        }

        // === زر Shop Now ===
        const shopBtn = document.getElementById('shopNowBtn');
        if (shopBtn) {
            shopBtn.addEventListener('click', function(e) {
                e.preventDefault();
                showToast('🛍️ Welcome to YagaBags!');
            });
        }

        // === زر الاشتراك في النشرة البريدية ===
        const subscribeBtn = document.getElementById('subscribeBtn');
        if (subscribeBtn) {
            subscribeBtn.addEventListener('click', function(e) {
                e.preventDefault();
                const emailInput = document.getElementById('emailInput');
                if (emailInput && emailInput.value.trim()) {
                    const email = emailInput.value.trim();
                    if (email.includes('@') && email.includes('.')) {
                        showToast(`✅ Subscribed with ${email}!`);
                        emailInput.value = '';
                    } else {
                        showToast('⚠️ Please enter a valid email');
                    }
                } else {
                    showToast('📧 Please enter your email');
                }
            });
        }

        // === أيقونة السلة ===
        const bagIcon = document.querySelector('.bag');
        if (bagIcon) {
            bagIcon.addEventListener('click', function(e) {
                e.preventDefault();
                showToast(`🛒 Cart has ${cartCount} items`);
            });
        }

        // === أيقونة البحث ===
        const searchIcon = document.querySelector('.right-area .fa-search')?.parentElement;
        if (searchIcon) {
            searchIcon.addEventListener('click', function(e) {
                e.preventDefault();
                showToast('🔍 Search functionality coming soon!');
            });
        }

        // === أيقونة المستخدم ===
        const userIcon = document.querySelector('.right-area .fa-user')?.parentElement;
        if (userIcon) {
            userIcon.addEventListener('click', function(e) {
                e.preventDefault();
                showToast('👤 Login / Register');
            });
        }

        // === روابط التصنيفات ===
        document.querySelectorAll('.trending-type a').forEach(link => {
            link.addEventListener('click', function(e) {
                e.preventDefault();
                // إزالة التحديد من الكل
                document.querySelectorAll('.trending-type a').forEach(l => l.classList.remove('link-select'));
                // إضافة التحديد للعنصر الحالي
                this.classList.add('link-select');
                showToast(`🔍 Showing: ${this.textContent}`);
            });
        });

        // === روابط "Shop Now" في قسم المنتجات ===
        document.querySelectorAll('.product a, .herocontainer a, .section1 .product a').forEach(link => {
            if (link.textContent.trim() === 'Shop Now' || link.textContent.trim() === 'SHOP NOW') {
                link.addEventListener('click', function(e) {
                    e.preventDefault();
                    showToast('🛒 Start shopping!');
                });
            }
        });

        // === أزرار "Read More" ===
        document.querySelectorAll('.more').forEach(link => {
            link.addEventListener('click', function(e) {
                e.preventDefault();
                showToast('📖 Read more about this article');
            });
        });

        // === روابط الفوتر ===
        document.querySelectorAll('.footer a, .div2 a').forEach(link => {
            if (link.href && link.href.includes('#')) {
                link.addEventListener('click', function(e) {
                    if (this.getAttribute('href') === '#') {
                        e.preventDefault();
                        showToast(`🔗 ${this.textContent.trim()}`);
                    }
                });
            }
        });
    }

    // =============================================
    // 7. دوال إضافية
    // =============================================
    
    // التعامل مع الصور المفقودة
    function handleMissingImages() {
        document.querySelectorAll('img').forEach(img => {
            img.addEventListener('error', function() {
                this.src = 'data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 width=%22200%22 height=%22200%22%3E%3Crect width=%22200%22 height=%22200%22 fill=%22%23f0f0f0%22/%3E%3Ctext x=%2250%25%22 y=%2250%25%22 text-anchor=%22middle%22 dy=%22.3em%22 fill=%22%23999%22 font-family=%22sans-serif%22 font-size=%2216%22%3E📦 No Image%3C/text%3E%3C/svg%3E';
            });
        });
    }

    // =============================================
    // 8. التهيئة النهائية
    // =============================================
    function init() {
        console.log('📦 Initializing YagaBags...');
        
        // تحميل السلة من التخزين المحلي
        loadCartFromStorage();
        
        // عرض المنتجات
        renderProducts();
        
        // ربط الأحداث
        bindEvents();
        
        // معالجة الصور المفقودة
        handleMissingImages();
        
        // تحديث واجهة المفضلة من localStorage
        try {
            const savedWishlist = localStorage.getItem('yagabags_wishlist');
            if (savedWishlist) {
                const data = JSON.parse(savedWishlist);
                wishlistItems = data.items || [];
                // تحديث الأيقونات
                document.querySelectorAll('.add-wishlist i').forEach(icon => {
                    const parent = icon.closest('.add-wishlist');
                    if (parent) {
                        const name = parent.dataset.name;
                        if (name && wishlistItems.some(item => item.name === name)) {
                            icon.classList.remove('far');
                            icon.classList.add('fas');
                            icon.style.color = '#e74c3c';
                        }
                    }
                });
            }
        } catch (e) {}
        
        console.log(`✅ YagaBags initialized! Cart: ${cartCount} items`);
        console.log('📊 Status: All systems ready!');
    }

    // بدء التطبيق
    init();

    // =============================================
    // 9. تصدير دوال للاستخدام الخارجي (اختياري)
    // =============================================
    window.YagaBags = {
        cart: {
            add: addToCart,
            count: () => cartCount,
            items: () => cartItems
        },
        wishlist: {
            toggle: toggleWishlist,
            items: () => wishlistItems
        },
        showToast: showToast
    };

    console.log('💡 Tip: Use window.YagaBags to access features from console');
});

// =============================================
// 10. Polyfill للمتصفحات القديمة (اختياري)
// =============================================
if (!Element.prototype.matches) {
    Element.prototype.matches = Element.prototype.msMatchesSelector || 
                              Element.prototype.webkitMatchesSelector;
}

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