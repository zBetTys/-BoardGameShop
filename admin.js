// admin.js - ปรับปรุงการโหลดข้อมูล

// Global variables
let currentOrders = [];
let filteredOrders = [];
let currentFilter = 'all';
let currentPage = 1;
const itemsPerPage = 10;

// Initialize on page load
document.addEventListener('DOMContentLoaded', () => {
    console.log('Admin page loaded');
    loadOrders();
    setupEventListeners();
});

// Setup event listeners
function setupEventListeners() {
    // Filter buttons
    document.querySelectorAll('.filter-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
            document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
            e.target.classList.add('active');
            currentFilter = e.target.dataset.filter;
            filterOrders();
        });
    });

    // Date filter
    const dateFilter = document.getElementById('dateFilter');
    if (dateFilter) {
        dateFilter.addEventListener('change', filterOrders);
    }

    // Search input
    const searchInput = document.getElementById('searchInput');
    if (searchInput) {
        searchInput.addEventListener('input', debounce(filterOrders, 300));
    }

    // Refresh button
    const refreshBtn = document.querySelector('.refresh-btn');
    if (refreshBtn) {
        refreshBtn.addEventListener('click', () => {
            loadOrders();
            showToast('กำลังรีเฟรชข้อมูล...', 'success');
        });
    }
}

// Load orders from server
async function loadOrders() {
    console.log('กำลังโหลดข้อมูลออเดอร์...');
    
    const tbody = document.getElementById('ordersList');
    if (tbody) {
        tbody.innerHTML = `
            <tr>
                <td colspan="9" class="loading-state">
                    <div class="loading-spinner"></div>
                    <span>กำลังโหลดข้อมูล...</span>
                </td>
            </tr>
        `;
    }
    
    try {
        const response = await fetch('get_orders.php');
        console.log('Response status:', response.status);
        
        const data = await response.json();
        console.log('Data received:', data);
        
        if (data.success) {
            currentOrders = data.orders;
            console.log('Orders loaded:', currentOrders.length);
            filterOrders();
            updateStats();
        } else {
            console.error('Error from server:', data.error);
            showToast('เกิดข้อผิดพลาด: ' + (data.error || 'ไม่ทราบสาเหตุ'), 'error');
            
            if (tbody) {
                tbody.innerHTML = `
                    <tr>
                        <td colspan="9" class="loading-state">
                            <i class="fas fa-exclamation-triangle" style="font-size: 48px; color: #ef4444; margin-bottom: 10px;"></i>
                            <span>เกิดข้อผิดพลาด: ${data.error || 'ไม่สามารถโหลดข้อมูลได้'}</span>
                            <button onclick="loadOrders()" style="
                                margin-top: 15px;
                                padding: 8px 20px;
                                background: #4f46e5;
                                color: white;
                                border: none;
                                border-radius: 6px;
                                cursor: pointer;
                            ">ลองใหม่</button>
                        </td>
                    </tr>
                `;
            }
        }
    } catch (error) {
        console.error('Error loading orders:', error);
        showToast('ไม่สามารถเชื่อมต่อกับเซิร์ฟเวอร์ได้', 'error');
        
        if (tbody) {
            tbody.innerHTML = `
                <tr>
                    <td colspan="9" class="loading-state">
                        <i class="fas fa-exclamation-triangle" style="font-size: 48px; color: #ef4444; margin-bottom: 10px;"></i>
                        <span>ไม่สามารถเชื่อมต่อกับเซิร์ฟเวอร์ได้</span>
                        <button onclick="loadOrders()" style="
                            margin-top: 15px;
                            padding: 8px 20px;
                            background: #4f46e5;
                            color: white;
                            border: none;
                            border-radius: 6px;
                            cursor: pointer;
                        ">ลองใหม่</button>
                    </td>
                </tr>
            `;
        }
    }
}

// Filter orders based on current filter and search
function filterOrders() {
    console.log('กำลังกรองข้อมูล...');
    
    let filtered = [...currentOrders];
    
    // Apply status filter
    if (currentFilter !== 'all') {
        filtered = filtered.filter(order => order.status === currentFilter);
    }
    
    // Apply date filter
    const dateFilter = document.getElementById('dateFilter');
    if (dateFilter && dateFilter.value !== 'all') {
        const today = new Date();
        filtered = filtered.filter(order => {
            const orderDate = new Date(order.order_date);
            switch(dateFilter.value) {
                case 'today':
                    return orderDate.toDateString() === today.toDateString();
                case 'week':
                    const weekAgo = new Date(today.setDate(today.getDate() - 7));
                    return orderDate >= weekAgo;
                case 'month':
                    return orderDate.getMonth() === today.getMonth() && 
                           orderDate.getFullYear() === today.getFullYear();
                default:
                    return true;
            }
        });
    }
    
    // Apply search
    const searchInput = document.getElementById('searchInput');
    if (searchInput) {
        const searchTerm = searchInput.value.toLowerCase().trim();
        if (searchTerm) {
            filtered = filtered.filter(order => 
                (order.firstname && order.firstname.toLowerCase().includes(searchTerm)) ||
                (order.lastname && order.lastname.toLowerCase().includes(searchTerm)) ||
                (order.phone && order.phone.includes(searchTerm)) ||
                (order.email && order.email.toLowerCase().includes(searchTerm)) ||
                (order.address && order.address.toLowerCase().includes(searchTerm))
            );
        }
    }
    
    filteredOrders = filtered;
    currentPage = 1;
    renderOrders();
}

// Render orders to table
function renderOrders() {
    console.log('กำลังแสดงข้อมูล...');
    
    const tbody = document.getElementById('ordersList');
    if (!tbody) return;
    
    const start = (currentPage - 1) * itemsPerPage;
    const end = start + itemsPerPage;
    const pageOrders = filteredOrders.slice(start, end);
    
    if (filteredOrders.length === 0) {
        tbody.innerHTML = `
            <tr>
                <td colspan="9" class="loading-state">
                    <i class="fas fa-inbox" style="font-size: 48px; color: #d1d5db; margin-bottom: 10px;"></i>
                    <span>ไม่พบรายการสั่งซื้อ</span>
                </td>
            </tr>
        `;
        return;
    }
    
    if (pageOrders.length === 0) {
        tbody.innerHTML = `
            <tr>
                <td colspan="9" class="loading-state">
                    <span>ไม่มีข้อมูลในหน้านี้</span>
                </td>
            </tr>
        `;
        return;
    }
    
    let html = '';
    pageOrders.forEach(order => {
        const products = order.products || [];
        const totalItems = products.reduce((sum, item) => sum + (item.quantity || 0), 0);
        const date = order.order_date_formatted || new Date(order.order_date).toLocaleDateString('th-TH', {
            year: 'numeric',
            month: 'short',
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
        });
        
        html += `
            <tr>
                <td>
                    <span class="order-id" onclick="viewOrderDetail(${order.id})">
                        #${order.id.toString().padStart(5, '0')}
                    </span>
                </td>
                <td>${date}</td>
                <td>
                    <div class="customer-info">
                        ${order.firstname} ${order.lastname}
                        <div class="customer-phone">
                            <i class="fas fa-phone"></i> ${order.phone || '-'}
                        </div>
                    </div>
                </td>
                <td class="address-cell">
                    <div class="address-text" title="${order.address || ''}">
                        ${order.address || '-'}
                    </div>
                </td>
                <td>
                    <span class="amount">฿${parseInt(order.total_amount || 0).toLocaleString()}</span>
                </td>
                <td class="products-cell">
                    <ul class="products-list">
                        ${products.slice(0, 2).map(item => `
                            <li>
                                <span class="product-name">${item.name || 'สินค้า'}</span>
                                <span class="product-qty">x${item.quantity || 0}</span>
                            </li>
                        `).join('')}
                        ${products.length > 2 ? `
                            <li>
                                <a href="#" onclick="viewOrderDetail(${order.id}); return false;" class="view-products">
                                    +${products.length - 2} รายการเพิ่มเติม
                                </a>
                            </li>
                        ` : ''}
                    </ul>
                </td>
                <td>
                    <button class="slip-btn" onclick="viewSlip('${order.slip_path || ''}')">
                        <i class="fas fa-image"></i> ดูสลิป
                    </button>
                </td>
                <td>
                    <span class="status-badge status-${order.status || 'pending'}">
                        ${getStatusText(order.status)}
                    </span>
                </td>
                <td>
                    <div class="action-buttons">
                        ${order.status === 'pending' ? `
                            <button class="confirm-btn" onclick="confirmOrder(${order.id})">
                                <i class="fas fa-check"></i> ยืนยัน
                            </button>
                        ` : ''}
                        <button class="detail-btn" onclick="viewOrderDetail(${order.id})">
                            <i class="fas fa-info-circle"></i> รายละเอียด
                        </button>
                    </div>
                </td>
            </tr>
        `;
    });
    
    tbody.innerHTML = html;
    updatePagination();
}

// Get status text in Thai
function getStatusText(status) {
    const statusMap = {
        'pending': 'รอตรวจสอบ',
        'paid': 'ยืนยันแล้ว',
        'shipped': 'จัดส่งแล้ว',
        'cancelled': 'ยกเลิก'
    };
    return statusMap[status] || status || 'ไม่ทราบสถานะ';
}

// Update statistics
function updateStats() {
    const pendingCount = currentOrders.filter(o => o.status === 'pending').length;
    const confirmedCount = currentOrders.filter(o => o.status === 'paid').length;
    const totalCount = currentOrders.length;
    const totalRevenue = currentOrders
        .filter(o => o.status === 'paid')
        .reduce((sum, o) => sum + parseFloat(o.total_amount || 0), 0);
    
    const pendingEl = document.getElementById('pendingCount');
    const confirmedEl = document.getElementById('confirmedCount');
    const totalEl = document.getElementById('totalCount');
    const revenueEl = document.getElementById('totalRevenue');
    
    if (pendingEl) pendingEl.textContent = pendingCount;
    if (confirmedEl) confirmedEl.textContent = confirmedCount;
    if (totalEl) totalEl.textContent = totalCount;
    if (revenueEl) revenueEl.textContent = `฿${totalRevenue.toLocaleString()}`;
}

// Update pagination
function updatePagination() {
    const totalPages = Math.ceil(filteredOrders.length / itemsPerPage);
    const pageInfo = document.querySelector('.page-info');
    const prevBtn = document.querySelector('.page-btn:first-child');
    const nextBtn = document.querySelector('.page-btn:last-child');
    
    if (pageInfo) {
        pageInfo.textContent = `หน้า ${currentPage} จาก ${totalPages || 1}`;
    }
    
    if (prevBtn) {
        prevBtn.disabled = currentPage === 1;
        prevBtn.onclick = () => {
            if (currentPage > 1) {
                currentPage--;
                renderOrders();
            }
        };
    }
    
    if (nextBtn) {
        nextBtn.disabled = currentPage === totalPages || totalPages === 0;
        nextBtn.onclick = () => {
            if (currentPage < totalPages) {
                currentPage++;
                renderOrders();
            }
        };
    }
}

// View slip image
function viewSlip(slipPath) {
    if (!slipPath) {
        showToast('ไม่มีสลิปการโอนเงิน', 'error');
        return;
    }
    
    const modal = document.getElementById('slipModal');
    const container = document.getElementById('slipImageContainer');
    
    if (!modal || !container) return;
    
    container.innerHTML = `
        <img src="${slipPath}" alt="สลิปการโอนเงิน" class="slip-image" style="max-width: 100%;">
    `;
    
    modal.classList.add('active');
}

// Close slip modal
function closeSlipModal() {
    const modal = document.getElementById('slipModal');
    if (modal) modal.classList.remove('active');
}

// View order details
async function viewOrderDetail(orderId) {
    try {
        const response = await fetch(`get_order_detail.php?id=${orderId}`);
        const data = await response.json();
        
        if (data.success) {
            const order = data.order;
            const products = order.products || [];
            const date = new Date(order.order_date).toLocaleDateString('th-TH', {
                year: 'numeric',
                month: 'long',
                day: 'numeric',
                hour: '2-digit',
                minute: '2-digit'
            });
            
            const html = `
                <div class="order-info-grid">
                    <div class="info-group">
                        <h3><i class="fas fa-user"></i> ข้อมูลลูกค้า</h3>
                        <p><strong>ชื่อ-นามสกุล:</strong> ${order.firstname} ${order.lastname}</p>
                        <p><strong>เบอร์โทร:</strong> ${order.phone || '-'}</p>
                        <p><strong>อีเมล:</strong> ${order.email || '-'}</p>
                    </div>
                    <div class="info-group">
                        <h3><i class="fas fa-map-marker-alt"></i> ที่อยู่จัดส่ง</h3>
                        <p>${order.address || '-'}</p>
                        ${order.note ? `<p><strong>หมายเหตุ:</strong> ${order.note}</p>` : ''}
                    </div>
                </div>
                
                <div class="info-group">
                    <h3><i class="fas fa-box"></i> รายการสินค้า</h3>
                    <table class="detail-products-table">
                        <thead>
                            <tr>
                                <th>สินค้า</th>
                                <th>ราคา/หน่วย</th>
                                <th>จำนวน</th>
                                <th>รวม</th>
                            </tr>
                        </thead>
                        <tbody>
                            ${products.map(item => `
                                <tr>
                                    <td>${item.name || 'สินค้า'}</td>
                                    <td>฿${parseInt(item.price || 0).toLocaleString()}</td>
                                    <td>${item.quantity || 0}</td>
                                    <td>฿${((item.price || 0) * (item.quantity || 0)).toLocaleString()}</td>
                                </tr>
                            `).join('')}
                            <tr class="total-row">
                                <td colspan="3" style="text-align: right;"><strong>ยอดรวมทั้งสิ้น:</strong></td>
                                <td><strong>฿${parseInt(order.total_amount || 0).toLocaleString()}</strong></td>
                            </tr>
                        </tbody>
                    </table>
                </div>
                
                <div class="info-group">
                    <h3><i class="fas fa-credit-card"></i> ข้อมูลการชำระเงิน</h3>
                    <p><strong>วันที่สั่งซื้อ:</strong> ${date}</p>
                    <p><strong>สถานะ:</strong> ${getStatusText(order.status)}</p>
                    ${order.confirmed_date ? `
                        <p><strong>วันที่ยืนยัน:</strong> ${new Date(order.confirmed_date).toLocaleDateString('th-TH')}</p>
                    ` : ''}
                </div>
                
                <div style="text-align: center; margin-top: 20px;">
                    <button class="slip-btn" onclick="viewSlip('${order.slip_path || ''}')" style="display: inline-flex;">
                        <i class="fas fa-image"></i> ดูสลิปการโอนเงิน
                    </button>
                </div>
            `;
            
            const detailContent = document.getElementById('orderDetailContent');
            if (detailContent) {
                detailContent.innerHTML = html;
            }
            
            const detailModal = document.getElementById('orderDetailModal');
            if (detailModal) {
                detailModal.classList.add('active');
            }
        } else {
            showToast('ไม่พบข้อมูลคำสั่งซื้อ', 'error');
        }
    } catch (error) {
        console.error('Error loading order detail:', error);
        showToast('เกิดข้อผิดพลาดในการโหลดข้อมูล', 'error');
    }
}

// Close order detail modal
function closeOrderDetailModal() {
    const modal = document.getElementById('orderDetailModal');
    if (modal) modal.classList.remove('active');
}

// Confirm order
// ในฟังก์ชัน confirmOrder() เพิ่มการแจ้งเตือนว่าส่งอีเมลหรือไม่
async function confirmOrder(orderId) {
    if (!confirm('คุณต้องการยืนยันคำสั่งซื้อนี้ใช่หรือไม่?')) {
        return;
    }
    
    try {
        const response = await fetch('confirm_order.php', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({ order_id: orderId })
        });
        
        const data = await response.json();
        
        if (data.success) {
            // แสดงข้อความตามสถานะการส่งอีเมล
            if (data.email_sent) {
                showToast('ยืนยันคำสั่งซื้อสำเร็จ และได้ส่งอีเมลแจ้งลูกค้าเรียบร้อย', 'success');
            } else {
                showToast('ยืนยันคำสั่งซื้อสำเร็จ (ไม่สามารถส่งอีเมลได้)', 'warning');
            }
            loadOrders();
            closeOrderDetailModal();
        } else {
            showToast(data.error || 'เกิดข้อผิดพลาด', 'error');
        }
    } catch (error) {
        console.error('Error confirming order:', error);
        showToast('ไม่สามารถยืนยันคำสั่งซื้อได้', 'error');
    }
}

// Show toast notification
function showToast(message, type = 'success') {
    const toast = document.getElementById('toast');
    if (!toast) return;
    
    const icon = toast.querySelector('.toast-icon');
    const messageEl = toast.querySelector('.toast-message');
    
    if (icon) {
        icon.className = `fas fa-${type === 'success' ? 'check-circle' : 'exclamation-circle'} toast-icon ${type}`;
    }
    
    if (messageEl) {
        messageEl.textContent = message;
    }
    
    toast.classList.add('show');
    
    setTimeout(() => {
        toast.classList.remove('show');
    }, 3000);
}

// Debounce function for search
function debounce(func, wait) {
    let timeout;
    return function executedFunction(...args) {
        const later = () => {
            clearTimeout(timeout);
            func(...args);
        };
        clearTimeout(timeout);
        timeout = setTimeout(later, wait);
    };
}

// Close modals when clicking outside
window.onclick = function(event) {
    const slipModal = document.getElementById('slipModal');
    const detailModal = document.getElementById('orderDetailModal');
    
    if (event.target === slipModal) {
        closeSlipModal();
    }
    if (event.target === detailModal) {
        closeOrderDetailModal();
    }
}