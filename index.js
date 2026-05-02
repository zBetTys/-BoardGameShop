// index.js - ปรับปรุงระบบตะกร้า

// Global variables
let products = [];
let filteredProducts = [];
let cart = JSON.parse(localStorage.getItem('cart')) || [];
let currentCategory = 'all';
let categories = [];

// DOM Elements
const productGrid = document.getElementById('productGrid');
const categoryTabs = document.getElementById('categoryTabs');
const categoryLoading = document.getElementById('categoryLoading');
const productCount = document.getElementById('productCount');
const modal = document.getElementById('productModal');
const modalBody = document.getElementById('modalBody');
const closeModal = document.querySelector('.close-modal');
const cartCount = document.querySelector('.cart-count');

// Load products from database
async function loadProducts() {
    try {
        const response = await fetch('products.php');
        const data = await response.json();
        
        if (data.success) {
            products = data.products;
            extractCategories();
            renderCategoryTabs();
            filterProductsByCategory('all');
        } else {
            console.error('Error loading products:', data.error);
            showErrorMessage('ไม่สามารถโหลดสินค้าได้ กรุณาลองใหม่อีกครั้ง');
        }
    } catch (error) {
        console.error('Error loading products:', error);
        showErrorMessage('ไม่สามารถเชื่อมต่อกับเซิร์ฟเวอร์ได้');
    }
}

// Extract unique categories from products
function extractCategories() {
    const categorySet = new Set();
    products.forEach(product => {
        if (product.category) {
            categorySet.add(product.category);
        }
    });
    
    categories = Array.from(categorySet).sort();
    categories.unshift('all');
}

// Render category tabs
function renderCategoryTabs() {
    categoryLoading.style.display = 'none';
    
    const categoryIcons = {
        'all': 'fa-solid fa-grid-2',
        'เกมวางแผน': 'fa-solid fa-chess-board',
        'เกมปาร์ตี้': 'fa-solid fa-champagne-glasses',
        'เกมแฟนตาซี': 'fa-solid fa-dragon',
        'เกมครอบครัว': 'fa-solid fa-family'
    };
    
    categoryTabs.innerHTML = categories.map(category => {
        const displayName = category === 'all' ? 'ทั้งหมด' : category;
        const icon = categoryIcons[category] || 'fa-solid fa-tag';
        const isActive = category === currentCategory ? 'active' : '';
        
        return `
            <button class="category-tab ${category === 'all' ? 'all-tab' : ''} ${isActive}" 
                    onclick="filterProductsByCategory('${category}')"
                    data-category="${category}">
                <i class="${icon}"></i>
                ${displayName}
            </button>
        `;
    }).join('');
}

// Filter products by category
function filterProductsByCategory(category) {
    currentCategory = category;
    
    document.querySelectorAll('.category-tab').forEach(tab => {
        if (tab.dataset.category === category) {
            tab.classList.add('active');
        } else {
            tab.classList.remove('active');
        }
    });
    
    if (category === 'all') {
        filteredProducts = products;
    } else {
        filteredProducts = products.filter(product => product.category === category);
    }
    
    updateProductCount();
    displayProducts();
}

// Update product count display
function updateProductCount() {
    const categoryName = currentCategory === 'all' ? 'ทั้งหมด' : currentCategory;
    const count = filteredProducts.length;
    
    productCount.innerHTML = `
        <i class="fas fa-cube"></i>
        <span>พบ ${count} รายการ ในหมวด ${categoryName}</span>
    `;
}

// Display products
function displayProducts() {
    if (!filteredProducts || filteredProducts.length === 0) {
        productGrid.innerHTML = `
            <div class="no-products fade-in">
                <i class="fas fa-box-open"></i>
                <h3>ไม่พบสินค้าในหมวดหมู่นี้</h3>
                <p>ลองเลือกหมวดหมู่อื่น หรือกลับมาตรวจสอบใหม่อีกครั้ง</p>
            </div>
        `;
        return;
    }
    
    productGrid.innerHTML = filteredProducts.map(product => {
        const stockStatus = product.stock > 10 ? 'stock-high' : 
                          product.stock > 0 ? 'stock-low' : 'stock-out';
        const stockText = product.stock > 10 ? 'มีสินค้า' :
                         product.stock > 0 ? 'สินค้าใกล้หมด' : 'หมดชั่วคราว';
        
        return `
            <div class="product-card fade-in" onclick="showProductDetails(${product.id})">
                <div class="product-image">
                    <img src="${product.image || 'https://images.unsplash.com/photo-1610890716171-6b1bb98ffd09?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80'}" 
                         alt="${product.name}" 
                         loading="lazy"
                         onerror="this.src='https://images.unsplash.com/photo-1610890716171-6b1bb98ffd09?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80'">
                    
                    <span class="product-category-badge">
                        <i class="fas fa-tag"></i> ${product.category || 'ไม่ระบุ'}
                    </span>
                    
                    <span class="product-stock-badge ${stockStatus}">
                        <i class="fas fa-${product.stock > 0 ? 'check' : 'times'}"></i> 
                        ${stockText}
                    </span>
                </div>
                <div class="product-info">
                    <h3 class="product-title">${product.name}</h3>
                    <div class="product-price">฿${parseInt(product.price).toLocaleString()}</div>
                    
                    <div style="display: flex; gap: 12px; margin-top: 8px; font-size: 12px; color: #6b7280;">
                        ${product.players ? `
                            <span><i class="fas fa-user"></i> ${product.players}</span>
                        ` : ''}
                        ${product.time ? `
                            <span><i class="fas fa-clock"></i> ${product.time}</span>
                        ` : ''}
                        ${product.age ? `
                            <span><i class="fas fa-baby"></i> ${product.age}</span>
                        ` : ''}
                    </div>
                    
                    ${product.stock <= 0 ? 
                        '<div style="color: #ef4444; font-size: 13px; margin-top: 10px;"><i class="fas fa-exclamation-circle"></i> สินค้าหมดชั่วคราว</div>' : 
                        product.stock <= 5 ?
                        '<div style="color: #f59e0b; font-size: 13px; margin-top: 10px;"><i class="fas fa-exclamation-triangle"></i> เหลือน้อย</div>' :
                        ''
                    }
                </div>
            </div>
        `;
    }).join('');
}

// Show error message
function showErrorMessage(message) {
    categoryLoading.style.display = 'none';
    
    productCount.innerHTML = `
        <i class="fas fa-exclamation-triangle" style="color: #ef4444;"></i>
        <span style="color: #ef4444;">เกิดข้อผิดพลาด</span>
    `;
    
    productGrid.innerHTML = `
        <div class="no-products">
            <i class="fas fa-exclamation-circle" style="color: #ef4444;"></i>
            <h3>เกิดข้อผิดพลาด</h3>
            <p>${message}</p>
            <button onclick="loadProducts()" style="
                margin-top: 20px;
                padding: 10px 30px;
                background: #4f46e5;
                color: white;
                border: none;
                border-radius: 8px;
                cursor: pointer;
                font-size: 16px;
            ">
                <i class="fas fa-sync-alt"></i> ลองใหม่
            </button>
        </div>
    `;
}

// Show product details in modal
function showProductDetails(productId) {
    const product = products.find(p => p.id == productId);
    
    if (!product) return;
    
    const stockStatus = product.stock > 0 ? 'มีสินค้า' : 'สินค้าหมด';
    const stockColor = product.stock > 0 ? '#10b981' : '#ef4444';
    
    modalBody.innerHTML = `
        <div class="modal-image">
            <img src="${product.image || 'https://images.unsplash.com/photo-1610890716171-6b1bb98ffd09?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80'}" 
                 alt="${product.name}"
                 onerror="this.src='https://images.unsplash.com/photo-1610890716171-6b1bb98ffd09?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80'">
        </div>
        <div class="modal-details">
            <div style="display: flex; justify-content: space-between; align-items: start; margin-bottom: 10px;">
                <h2 style="margin: 0;">${product.name}</h2>
                <span style="
                    background: #f3f4f6;
                    padding: 4px 12px;
                    border-radius: 20px;
                    font-size: 14px;
                    color: #4f46e5;
                ">
                    <i class="fas fa-tag"></i> ${product.category || 'ไม่ระบุ'}
                </span>
            </div>
            
            <div class="price">฿${parseInt(product.price).toLocaleString()}</div>
            
            <div class="players">
                ${product.players ? `
                    <span><i class="fas fa-user"></i> ${product.players}</span>
                ` : ''}
                ${product.time ? `
                    <span><i class="fas fa-clock"></i> ${product.time}</span>
                ` : ''}
                ${product.age ? `
                    <span><i class="fas fa-baby"></i> ${product.age}</span>
                ` : ''}
            </div>
            
            <p class="description">${product.description || 'ไม่มีรายละเอียดสินค้า'}</p>
            
            <div style="margin: 20px 0; padding: 15px; background: #f9fafb; border-radius: 8px;">
                <div style="display: flex; justify-content: space-between; align-items: center;">
                    <span style="color: #4b5563; font-weight: 500;">สถานะสินค้า:</span>
                    <span style="color: ${stockColor}; font-weight: 600;">
                        <i class="fas fa-${product.stock > 0 ? 'check-circle' : 'times-circle'}"></i> 
                        ${stockStatus}
                    </span>
                </div>
                <div style="display: flex; justify-content: space-between; align-items: center; margin-top: 10px;">
                    <span style="color: #4b5563; font-weight: 500;">จำนวนคงเหลือ:</span>
                    <span style="font-weight: 600;">${product.stock || 0} ชิ้น</span>
                </div>
            </div>
            
            <button class="add-to-cart" onclick="addToCart(${product.id})" 
                    ${product.stock <= 0 ? 'disabled style="background: #9ca3af; cursor: not-allowed;"' : ''}>
                <i class="fas fa-shopping-cart"></i> 
                ${product.stock > 0 ? 'เพิ่มลงตะกร้า' : 'สินค้าหมดชั่วคราว'}
            </button>
        </div>
    `;
    
    modal.style.display = 'block';
    document.body.style.overflow = 'hidden';
}

// Add to cart
function addToCart(productId) {
    const product = products.find(p => p.id == productId);
    
    if (!product || product.stock <= 0) {
        alert('ไม่สามารถเพิ่มสินค้าที่หมดสต็อกได้');
        return;
    }
    
    // ตรวจสอบว่ามีสินค้าในตะกร้าหรือไม่
    const existingItem = cart.find(item => item.id == productId);
    
    if (existingItem) {
        // เช็คจำนวนในสต็อก
        if (existingItem.quantity >= product.stock) {
            alert('สินค้ามีจำนวนไม่เพียงพอในสต็อก');
            return;
        }
        existingItem.quantity += 1;
    } else {
        cart.push({
            id: product.id,
            name: product.name,
            price: product.price,
            image: product.image,
            quantity: 1
        });
    }
    
    // บันทึกลง localStorage
    localStorage.setItem('cart', JSON.stringify(cart));
    
    // อัปเดตตัวเลขที่ตะกร้า
    updateCartCount();
    
    // แสดง Toast Notification แทน alert
    showAddToCartToast(product.name);
    
    // ปิด modal
    modal.style.display = 'none';
    document.body.style.overflow = 'auto';
}

// แสดง Toast Notification เมื่อเพิ่มสินค้า
function showAddToCartToast(productName) {
    // สร้าง toast element ถ้ายังไม่มี
    let toast = document.getElementById('cartToast');
    
    if (!toast) {
        toast = document.createElement('div');
        toast.id = 'cartToast';
        toast.style.cssText = `
            position: fixed;
            bottom: 30px;
            right: 30px;
            background: #10b981;
            color: white;
            padding: 15px 25px;
            border-radius: 8px;
            box-shadow: 0 4px 12px rgba(0,0,0,0.15);
            z-index: 10000;
            display: flex;
            align-items: center;
            gap: 12px;
            transform: translateX(400px);
            transition: transform 0.3s ease;
            font-family: 'Kanit', sans-serif;
        `;
        document.body.appendChild(toast);
    }
    
    toast.innerHTML = `
        <i class="fas fa-check-circle" style="font-size: 20px;"></i>
        <div>
            <strong>เพิ่มสินค้าสำเร็จ!</strong><br>
            <span style="font-size: 14px; opacity: 0.9;">${productName} ถูกเพิ่มในตะกร้าแล้ว</span>
        </div>
    `;
    
    // แสดง toast
    toast.style.transform = 'translateX(0)';
    
    // ซ่อนหลังจาก 3 วินาที
    setTimeout(() => {
        toast.style.transform = 'translateX(400px)';
    }, 3000);
}

// Update cart count - ปรับปรุงให้มี animation
function updateCartCount() {
    const totalItems = cart.reduce((sum, item) => sum + item.quantity, 0);
    
    if (cartCount) {
        cartCount.textContent = totalItems;
        
        // ถ้ามีสินค้าในตะกร้า ให้แสดงตัวเลข
        if (totalItems > 0) {
            cartCount.style.display = 'flex';
            
            // เพิ่ม animation กระตุก
            cartCount.classList.add('bounce');
            setTimeout(() => {
                cartCount.classList.remove('bounce');
            }, 300);
        } else {
            cartCount.style.display = 'none';
        }
    }
    
    // อัปเดต localStorage
    localStorage.setItem('cart', JSON.stringify(cart));
}

// ฟังก์ชันสำหรับไปที่หน้า checkout
function goToCheckout() {
    window.location.href = 'checkout.html';
}

// Close modal
closeModal.onclick = function() {
    modal.style.display = 'none';
    document.body.style.overflow = 'auto';
}

// Close modal when clicking outside
window.onclick = function(event) {
    if (event.target == modal) {
        modal.style.display = 'none';
        document.body.style.overflow = 'auto';
    }
}

// Initialize the page
document.addEventListener('DOMContentLoaded', () => {
    console.log('หน้าโหลดแล้ว');
    loadProducts();
    updateCartCount(); // อัปเดตตัวเลขตะกร้าตอนโหลดหน้า
    
    // เพิ่ม animation ให้กับ cart count
    const style = document.createElement('style');
    style.textContent = `
        .cart-count {
            display: ${cart.reduce((sum, item) => sum + item.quantity, 0) > 0 ? 'flex' : 'none'};
            position: absolute;
            top: -8px;
            right: -8px;
            background: #ef4444;
            color: white;
            border-radius: 50%;
            width: 20px;
            height: 20px;
            font-size: 12px;
            align-items: center;
            justify-content: center;
            font-weight: 600;
            transition: all 0.3s;
        }
        
        .cart-count.bounce {
            animation: bounce 0.3s ease;
        }
        
        @keyframes bounce {
            0%, 100% { transform: scale(1); }
            50% { transform: scale(1.5); }
        }
        
        #cart-link {
            position: relative;
            display: inline-block;
        }
        
        .add-to-cart {
            background: #4f46e5;
            color: white;
            border: none;
            padding: 12px 30px;
            border-radius: 8px;
            font-size: 16px;
            font-weight: 600;
            cursor: pointer;
            transition: all 0.3s;
            width: 100%;
            display: flex;
            align-items: center;
            justify-content: center;
            gap: 10px;
        }
        
        .add-to-cart:hover:not(:disabled) {
            background: #4338ca;
            transform: translateY(-2px);
            box-shadow: 0 4px 12px rgba(79, 70, 229, 0.3);
        }
        
        .add-to-cart:disabled {
            opacity: 0.5;
            cursor: not-allowed;
        }
        
        .add-to-cart i {
            font-size: 18px;
        }
    `;
    document.head.appendChild(style);
    
    // Add smooth scrolling for all links
    document.querySelectorAll('a[href^="#"]').forEach(anchor => {
        anchor.addEventListener('click', function (e) {
            e.preventDefault();
            const target = document.querySelector(this.getAttribute('href'));
            if (target) {
                target.scrollIntoView({
                    behavior: 'smooth'
                });
            }
        });
    });
});

// Add keyboard support for modal
document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && modal.style.display === 'block') {
        modal.style.display = 'none';
        document.body.style.overflow = 'auto';
    }
});