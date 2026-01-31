const API_BASE = 'http://127.0.0.1:8000/api';

const app = {
    user: JSON.parse(localStorage.getItem('user')) || null,
    token: localStorage.getItem('token') || null,
    cart: JSON.parse(localStorage.getItem('cart')) || [],
    products: [],

    init: async function() {
        console.log("App Initializing...");
        await this.fetchProducts();
        this.renderProducts();
        this.updateCartCount();
        this.updateUserUI();
        this.showPage('home');
    },

    fetchProducts: async function() {
        try {
            const response = await fetch(`${API_BASE}/products/`);
            this.products = await response.json();
        } catch (error) {
            console.error('Error fetching products:', error);
            this.showNotification('Failed to load products. Is the server running?', 'error');
        }
    },

    renderProducts: function() {
        const productGrid = document.getElementById('main-product-grid');
        const featuredGrid = document.getElementById('featured-grid');
        
        const generateCard = (product) => `
            <div class="product-card">
                <img src="${product.image_url}" alt="${product.name}" class="product-image">
                <div class="product-info">
                    <h3 class="product-name">${product.name}</h3>
                    <p class="product-price">$${product.price}</p>
                    <p class="product-desc">${product.description.substring(0, 80)}...</p>
                    <div style="display: flex; gap: 10px;">
                        <button class="btn btn-primary" onclick="app.addToCart(${product.id})">Add to Cart</button>
                        <button class="btn btn-outline" onclick="app.viewDetails(${product.id})">Details</button>
                    </div>
                </div>
            </div>
        `;

        if (productGrid) {
            productGrid.innerHTML = this.products.map(generateCard).join('');
        }
        
        if (featuredGrid) {
            featuredGrid.innerHTML = this.products.slice(0, 3).map(generateCard).join('');
        }
    },

    showPage: function(pageId) {
        document.querySelectorAll('.page').forEach(page => page.classList.add('hidden'));
        const targetPage = document.getElementById(`${pageId}-page`);
        if (targetPage) {
            targetPage.classList.remove('hidden');
        }
        
        if (pageId === 'cart') this.renderCart();
        if (pageId === 'checkout') this.renderCheckout();
        window.scrollTo(0, 0);
    },

    addToCart: function(productId) {
        const product = this.products.find(p => p.id === productId);
        if (!product) return;

        const existingItem = this.cart.find(item => item.id === productId);
        if (existingItem) {
            existingItem.quantity += 1;
        } else {
            this.cart.push({ ...product, quantity: 1 });
        }

        this.saveCart();
        this.updateCartCount();
        this.showNotification(`Added ${product.name} to cart`);
    },

    saveCart: function() {
        localStorage.setItem('cart', JSON.stringify(this.cart));
    },

    updateCartCount: function() {
        const count = this.cart.reduce((sum, item) => sum + item.quantity, 0);
        document.querySelectorAll('.cart-count').forEach(el => el.textContent = count);
    },

    renderCart: function() {
        const cartItems = document.getElementById('cart-items');
        const cartContent = document.getElementById('cart-content');
        const cartEmpty = document.getElementById('cart-empty');
        
        if (this.cart.length === 0) {
            cartContent.classList.add('hidden');
            cartEmpty.classList.remove('hidden');
            return;
        }

        cartContent.classList.remove('hidden');
        cartEmpty.classList.add('hidden');

        let total = 0;
        cartItems.innerHTML = this.cart.map(item => {
            const itemTotal = item.price * item.quantity;
            total += itemTotal;
            return `
                <tr>
                    <td>${item.name}</td>
                    <td>$${item.price}</td>
                    <td>
                        <button onclick="app.updateQuantity(${item.id}, -1)">-</button>
                        ${item.quantity}
                        <button onclick="app.updateQuantity(${item.id}, 1)">+</button>
                    </td>
                    <td>$${itemTotal.toFixed(2)}</td>
                    <td><button onclick="app.removeFromCart(${item.id})" class="btn-outline" style="padding: 4px 8px;">Remove</button></td>
                </tr>
            `;
        }).join('');

        document.getElementById('cart-total-value').textContent = total.toFixed(2);
    },

    updateQuantity: function(productId, delta) {
        const item = this.cart.find(i => i.id === productId);
        if (item) {
            item.quantity += delta;
            if (item.quantity <= 0) {
                this.removeFromCart(productId);
            } else {
                this.saveCart();
                this.renderCart();
                this.updateCartCount();
            }
        }
    },

    removeFromCart: function(productId) {
        this.cart = this.cart.filter(i => i.id !== productId);
        this.saveCart();
        this.renderCart();
        this.updateCartCount();
    },

    viewDetails: function(productId) {
        const product = this.products.find(p => p.id === productId);
        if (!product) return;

        const detailPage = document.getElementById('product-detail-page');
        detailPage.innerHTML = `
            <div style="display: flex; gap: 40px; padding: 40px 0; flex-wrap: wrap;">
                <img src="${product.image_url}" alt="${product.name}" style="flex: 1; min-width: 300px; border-radius: 16px;">
                <div style="flex: 1; min-width: 300px;">
                    <h1 style="margin-bottom: 20px;">${product.name}</h1>
                    <p class="product-price" style="font-size: 32px;">$${product.price}</p>
                    <p style="margin: 20px 0; line-height: 1.6; color: var(--text-muted);">${product.description}</p>
                    <p style="margin-bottom: 30px;">In Stock: ${product.stock}</p>
                    <button class="btn btn-primary" style="width: 200px;" onclick="app.addToCart(${product.id})">Add to Cart</button>
                    <button class="btn btn-outline" style="width: 200px; margin-left: 10px;" onclick="app.showPage('products')">Back to Shop</button>
                </div>
            </div>
        `;
        this.showPage('product-detail');
    },

    toggleAuthMode: function(mode) {
        const loginForm = document.getElementById('login-form');
        const registerForm = document.getElementById('register-form');
        if (mode === 'register') {
            loginForm.classList.add('hidden');
            registerForm.classList.remove('hidden');
        } else {
            loginForm.classList.remove('hidden');
            registerForm.classList.add('hidden');
        }
    },

    handleRegister: async function(e) {
        e.preventDefault();
        const username = document.getElementById('reg-username').value;
        const email = document.getElementById('reg-email').value;
        const password = document.getElementById('reg-password').value;

        try {
            const response = await fetch(`${API_BASE}/auth/register/`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ username, email, password })
            });
            const data = await response.json();
            if (response.ok) {
                this.loginSuccess(data);
                this.showNotification('Account created successfully!');
            } else {
                this.showNotification(data.error || 'Registration failed', 'error');
            }
        } catch (error) {
            this.showNotification('Connection error', 'error');
        }
    },

    handleLogin: async function(e) {
        e.preventDefault();
        const username = document.getElementById('login-username').value;
        const password = document.getElementById('login-password').value;

        try {
            const response = await fetch(`${API_BASE}/auth/login/`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ username, password })
            });
            const data = await response.json();
            if (response.ok) {
                this.loginSuccess(data);
                this.showNotification('Logged in successfully!');
            } else {
                this.showNotification(data.error || 'Login failed', 'error');
            }
        } catch (error) {
            this.showNotification('Connection error', 'error');
        }
    },

    loginSuccess: function(data) {
        this.user = data.user;
        this.token = data.token;
        localStorage.setItem('user', JSON.stringify(this.user));
        localStorage.setItem('token', this.token);
        this.updateUserUI();
        this.showPage('home');
    },

    updateUserUI: function() {
        const authLink = document.getElementById('auth-link');
        const greeting = document.getElementById('user-greeting');
        const usernameDisplay = document.getElementById('username-display');

        if (this.user) {
            authLink.textContent = 'Logout';
            authLink.onclick = () => this.logout();
            greeting.classList.remove('hidden');
            usernameDisplay.textContent = this.user.username;
        } else {
            authLink.textContent = 'Login';
            authLink.onclick = () => this.showPage('auth');
            greeting.classList.add('hidden');
        }
    },

    logout: function() {
        this.user = null;
        this.token = null;
        localStorage.removeItem('user');
        localStorage.removeItem('token');
        this.updateUserUI();
        this.showNotification('Logged out');
    },

    showCheckout: function() {
        if (!this.user) {
            this.showNotification('Please login to continue', 'warning');
            this.showPage('auth');
            return;
        }
        if (this.cart.length === 0) {
            this.showNotification('Your cart is empty', 'warning');
            return;
        }
        this.showPage('checkout');
    },

    renderCheckout: function() {
        const total = this.cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
        document.getElementById('checkout-subtotal').textContent = `$${total.toFixed(2)}`;
        document.getElementById('checkout-total-value').textContent = `$${total.toFixed(2)}`;
    },

    handlePlaceOrder: async function(e) {
        e.preventDefault();
        
        const total = this.cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
        const orderData = {
            total_amount: total,
            items: this.cart.map(item => ({
                product: item.id,
                quantity: item.quantity,
                price: item.price
            }))
        };

        try {
            const response = await fetch(`${API_BASE}/orders/`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Token ${this.token}`
                },
                body: JSON.stringify(orderData)
            });

            if (response.ok) {
                this.cart = [];
                this.saveCart();
                this.updateCartCount();
                this.renderCart();
                this.showNotification('Order placed successfully! 🚀 Check your email for confirmation.', 'success');
                this.showPage('home');
            } else {
                const data = await response.json();
                this.showNotification(data.error || 'Checkout failed', 'error');
            }
        } catch (error) {
            this.showNotification('Connection error during checkout', 'error');
        }
    },

    checkout: function() {
        // Redundant now, using handlePlaceOrder
    },

    showNotification: function(message, type = 'success') {
        const notif = document.getElementById('notification');
        notif.textContent = message;
        notif.style.background = type === 'success' ? 'var(--primary)' : 'var(--accent)';
        notif.classList.add('show');
        setTimeout(() => notif.classList.remove('show'), 3000);
    }
};

window.onload = () => app.init();
