// checkout.js - แก้ไขให้ลบสินค้าได้

// Cart array
let cart = JSON.parse(localStorage.getItem('cart')) || [];

// DOM Elements
const cartItems = document.getElementById('cartItems');
const totalPrice = document.getElementById('totalPrice');
const qrCode = document.getElementById('qrCode');
const qrAmount = document.getElementById('qrAmount');
const orderForm = document.getElementById('orderForm');
const phoneNumber = '0827108768';

// Display cart items
function displayCartItems() {
    if (cart.length === 0) {
        cartItems.innerHTML = `
            <div class="empty-cart" style="text-align: center; padding: 40px;">
                <i class="fas fa-shopping-cart" style="font-size: 64px; color: #d1d5db; margin-bottom: 20px;"></i>
                <p style="color: #6b7280; font-size: 18px; margin-bottom: 20px;">ไม่มีสินค้าในตะกร้า</p>
                <a href="index.html#products" style="
                    background: #4f46e5;
                    color: white;
                    text-decoration: none;
                    padding: 12px 30px;
                    border-radius: 8px;
                    display: inline-block;
                ">
                    <i class="fas fa-arrow-left"></i> กลับไปเลือกสินค้า
                </a>
            </div>
        `;
        totalPrice.textContent = '฿0';
        updateQRCode(0);
        
        // Disable form fields
        document.querySelectorAll('#orderForm input, #orderForm textarea, #orderForm button[type="submit"]')
            .forEach(el => el.disabled = true);
        return;
    }
    
    // Enable form fields
    document.querySelectorAll('#orderForm input, #orderForm textarea, #orderForm button[type="submit"]')
        .forEach(el => el.disabled = false);
    
    // สร้าง HTML สำหรับแสดงสินค้า
    let html = '';
    cart.forEach((item, index) => {
        html += `
            <div class="cart-item" style="
                display: flex;
                align-items: center;
                padding: 15px;
                border-bottom: 1px solid #e5e7eb;
                gap: 15px;
                position: relative;
            ">
                <div style="width: 80px; height: 80px; border-radius: 8px; overflow: hidden;">
                    <img src="${item.image || 'https://images.unsplash.com/photo-1610890716171-6b1bb98ffd09?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80'}" 
                         style="width: 100%; height: 100%; object-fit: cover;"
                         onerror="this.src='https://images.unsplash.com/photo-1610890716171-6b1bb98ffd09?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80'">
                </div>
                
                <div style="flex: 1;">
                    <div style="font-weight: 600; color: #1f2937; margin-bottom: 5px;">${item.name}</div>
                    <div style="color: #4f46e5; font-weight: 600;">฿${parseInt(item.price).toLocaleString()}</div>
                </div>
                
                <div style="display: flex; align-items: center; gap: 15px;">
                    <div style="display: flex; align-items: center; gap: 8px; background: #f3f4f6; padding: 5px; border-radius: 8px;">
                        <button onclick="updateQuantity(${item.id}, 'decrease')" style="
                            width: 30px;
                            height: 30px;
                            border: none;
                            background: white;
                            border-radius: 6px;
                            cursor: pointer;
                        "><i class="fas fa-minus"></i></button>
                        
                        <span style="font-weight: 600; min-width: 30px; text-align: center;">${item.quantity}</span>
                        
                        <button onclick="updateQuantity(${item.id}, 'increase')" style="
                            width: 30px;
                            height: 30px;
                            border: none;
                            background: white;
                            border-radius: 6px;
                            cursor: pointer;
                        "><i class="fas fa-plus"></i></button>
                    </div>
                    
                    <button onclick="removeFromCart(${item.id})" style="
                        background: none;
                        border: 1px solid #ef4444;
                        color: #ef4444;
                        padding: 8px 15px;
                        border-radius: 6px;
                        cursor: pointer;
                        display: flex;
                        align-items: center;
                        gap: 5px;
                        transition: all 0.3s;
                    "
                    onmouseover="this.style.background='#ef4444'; this.style.color='white'"
                    onmouseout="this.style.background='none'; this.style.color='#ef4444'">
                        <i class="fas fa-trash-alt"></i> ลบ
                    </button>
                </div>
                
                <div style="font-weight: 700; color: #1f2937; min-width: 100px; text-align: right;">
                    ฿${(item.price * item.quantity).toLocaleString()}
                </div>
            </div>
        `;
    });
    
    cartItems.innerHTML = html;
    updateTotalPrice();
}

// Update quantity
window.updateQuantity = function(productId, action) {
    console.log('updateQuantity called', productId, action);
    
    // หาสินค้าตาม id
    const index = cart.findIndex(item => item.id == productId);
    
    if (index === -1) {
        console.log('ไม่พบสินค้า');
        return;
    }
    
    if (action === 'increase') {
        cart[index].quantity += 1;
    } else if (action === 'decrease') {
        if (cart[index].quantity > 1) {
            cart[index].quantity -= 1;
        } else {
            // ถ้าลดเหลือ 0 ให้ถามก่อนลบ
            if (confirm(`ต้องการลบ "${cart[index].name}" ออกจากตะกร้าใช่หรือไม่?`)) {
                // เรียกใช้ฟังก์ชันลบ
                window.removeFromCart(productId);
                return;
            }
        }
    }
    
    // Save to localStorage
    localStorage.setItem('cart', JSON.stringify(cart));
    
    // Update display
    displayCartItems();
    
    // Update cart count in header
    updateCartCount();
    
    // Show notification
    showNotification('อัปเดตจำนวนสินค้าเรียบร้อย');
}

// Remove from cart - ต้องเป็น global function
window.removeFromCart = function(productId) {
    console.log('removeFromCart called', productId);
    
    // หาสินค้าตาม id
    const item = cart.find(item => item.id == productId);
    
    if (!item) {
        console.log('ไม่พบสินค้า');
        return;
    }
    
    if (confirm(`ต้องการลบ "${item.name}" ออกจากตะกร้าใช่หรือไม่?`)) {
        // กรองเอารายการที่ไมใช้ id นี้ออก
        cart = cart.filter(item => item.id != productId);
        
        // Save to localStorage
        localStorage.setItem('cart', JSON.stringify(cart));
        
        // Update display
        displayCartItems();
        
        // Update cart count in header
        updateCartCount();
        
        // Show notification
        showNotification('ลบสินค้าสำเร็จ');
    }
}

// Clear all items
window.clearCart = function() {
    if (cart.length === 0) return;
    
    if (confirm('ต้องการลบสินค้าทั้งหมดออกจากตะกร้าใช่หรือไม่?')) {
        cart = [];
        localStorage.setItem('cart', JSON.stringify(cart));
        displayCartItems();
        updateCartCount();
        showNotification('ลบสินค้าทั้งหมดสำเร็จ');
    }
}

// Calculate total price
function calculateTotal() {
    return cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
}

// Update total price and QR code
function updateTotalPrice() {
    const total = calculateTotal();
    totalPrice.textContent = `฿${total.toLocaleString()}`;
    updateQRCode(total);
}

// Update QR code with amount
function updateQRCode(amount) {
    if (qrCode) {
        qrCode.src = `https://promptpay.io/${phoneNumber}/${amount}.png`;
    }
    if (qrAmount) {
        qrAmount.textContent = `จำนวนเงิน: ฿${amount.toLocaleString()}`;
    }
}

// Update cart count in header
function updateCartCount() {
    const totalItems = cart.reduce((sum, item) => sum + item.quantity, 0);
    const cartCounts = document.querySelectorAll('.cart-count');
    
    cartCounts.forEach(count => {
        if (count) {
            count.textContent = totalItems;
            if (totalItems > 0) {
                count.style.display = 'flex';
            } else {
                count.style.display = 'none';
            }
        }
    });
}

// Show notification
function showNotification(message, type = 'success') {
    // Remove existing notification
    const existingNotification = document.getElementById('cartNotification');
    if (existingNotification) {
        existingNotification.remove();
    }
    
    const notification = document.createElement('div');
    notification.id = 'cartNotification';
    notification.style.cssText = `
        position: fixed;
        bottom: 30px;
        right: 30px;
        background: ${type === 'success' ? '#10b981' : '#ef4444'};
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
    
    notification.innerHTML = `
        <i class="fas fa-${type === 'success' ? 'check-circle' : 'exclamation-circle'}" style="font-size: 20px;"></i>
        <span>${message}</span>
    `;
    
    document.body.appendChild(notification);
    
    // Show notification
    setTimeout(() => {
        notification.style.transform = 'translateX(0)';
    }, 100);
    
    // Hide after 3 seconds
    setTimeout(() => {
        notification.style.transform = 'translateX(400px)';
        setTimeout(() => {
            notification.remove();
        }, 300);
    }, 3000);
}

// Show success modal
function showSuccessModal() {
    const modal = document.createElement('div');
    modal.className = 'success-modal';
    modal.style.cssText = `
        position: fixed;
        top: 0;
        left: 0;
        width: 100%;
        height: 100%;
        background: rgba(0,0,0,0.5);
        display: flex;
        align-items: center;
        justify-content: center;
        z-index: 10001;
        animation: fadeIn 0.3s ease;
    `;
    
    modal.innerHTML = `
        <div class="success-content" style="
            background: white;
            padding: 40px;
            border-radius: 12px;
            text-align: center;
            max-width: 400px;
            animation: slideUp 0.3s ease;
        ">
            <i class="fas fa-check-circle" style="font-size: 64px; color: #10b981; margin-bottom: 20px;"></i>
            <h3 style="font-size: 24px; color: #1f2937; margin-bottom: 10px;">สั่งซื้อสำเร็จ!</h3>
            <p style="color: #6b7280; margin-bottom: 30px;">
                ขอบคุณที่สั่งซื้อสินค้ากับเรา<br>
                เจ้าหน้าที่จะตรวจสอบสลิปและติดต่อกลับโดยเร็ว
            </p>
            <button onclick="window.location.href='index.html'" style="
                background: #4f46e5;
                color: white;
                border: none;
                padding: 12px 40px;
                border-radius: 8px;
                font-size: 16px;
                cursor: pointer;
                transition: all 0.3s;
            ">
                กลับหน้าหลัก
            </button>
        </div>
    `;
    
    document.body.appendChild(modal);
    
    // Close modal when clicking outside
    modal.addEventListener('click', (e) => {
        if (e.target === modal) {
            modal.remove();
        }
    });
}

// Handle form submission
if (orderForm) {
    orderForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        
        if (cart.length === 0) {
            showNotification('ไม่สามารถสั่งซื้อได้ เนื่องจากตะกร้าว่าง', 'error');
            return;
        }
        
        // แสดง loading
        const submitBtn = orderForm.querySelector('button[type="submit"]');
        const originalText = submitBtn.innerHTML;
        submitBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> กำลังดำเนินการ...';
        submitBtn.disabled = true;
        
        try {
            // Get form data
            const formData = new FormData(orderForm);
            
            // Add cart items to form data
            formData.append('items', JSON.stringify(cart));
            
            // Send data to PHP
            const response = await fetch('save_order.php', {
                method: 'POST',
                body: formData
            });
            
            const result = await response.json();
            
            if (result.success) {
                // Clear cart
                cart = [];
                localStorage.removeItem('cart');
                
                // Show success modal
                showSuccessModal();
                
                // Update cart count
                updateCartCount();
            } else {
                showNotification('เกิดข้อผิดพลาด: ' + result.error, 'error');
            }
        } catch (error) {
            showNotification('เกิดข้อผิดพลาดในการเชื่อมต่อ: ' + error.message, 'error');
        } finally {
            // Restore button
            submitBtn.innerHTML = originalText;
            submitBtn.disabled = false;
        }
    });
}

// Add clear cart button
function addClearCartButton() {
    const cartSummary = document.querySelector('.cart-summary h3');
    if (cartSummary && !document.getElementById('clearCartBtn')) {
        const clearBtn = document.createElement('button');
        clearBtn.id = 'clearCartBtn';
        clearBtn.innerHTML = '<i class="fas fa-trash-alt"></i> ลบทั้งหมด';
        clearBtn.style.cssText = `
            background: #ef4444;
            color: white;
            border: none;
            padding: 8px 20px;
            border-radius: 6px;
            font-size: 14px;
            cursor: pointer;
            margin-left: 15px;
            float: right;
            transition: all 0.3s;
        `;
        clearBtn.onmouseover = () => {
            clearBtn.style.background = '#dc2626';
        };
        clearBtn.onmouseout = () => {
            clearBtn.style.background = '#ef4444';
        };
        clearBtn.onclick = window.clearCart;
        cartSummary.appendChild(clearBtn);
    }
}

// Initialize page
document.addEventListener('DOMContentLoaded', () => {
    console.log('Checkout page loaded');
    displayCartItems();
    updateCartCount();
    addClearCartButton();
    
    // Add animation styles
    const style = document.createElement('style');
    style.textContent = `
        @keyframes fadeIn {
            from { opacity: 0; }
            to { opacity: 1; }
        }
        
        @keyframes slideUp {
            from {
                opacity: 0;
                transform: translateY(50px);
            }
            to {
                opacity: 1;
                transform: translateY(0);
            }
        }
    `;
    document.head.appendChild(style);
});