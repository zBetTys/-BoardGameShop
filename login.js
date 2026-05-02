// login.js - จัดการการล็อกอิน

// ข้อมูลผู้ใช้ตัวอย่าง (ในระบบจริงควรตรวจสอบกับฐานข้อมูล)
const validUsers = [
    { username: 'admin', password: 'admin123456', role: 'admin', name: 'ผู้ดูแลระบบ' },
    { username: 'staff', password: 'staff123', role: 'staff', name: 'พนักงาน' }
];

// DOM Elements
const loginForm = document.getElementById('loginForm');
const usernameInput = document.getElementById('username');
const passwordInput = document.getElementById('password');
const rememberCheckbox = document.getElementById('remember');
const loginBtn = document.getElementById('loginBtn');
const toast = document.getElementById('toast');
const loadingOverlay = document.getElementById('loadingOverlay');

// Check if user is already logged in
document.addEventListener('DOMContentLoaded', () => {
    // ตรวจสอบการจดจำการล็อกอิน
    const rememberedUser = localStorage.getItem('rememberedUser');
    if (rememberedUser) {
        const user = JSON.parse(rememberedUser);
        usernameInput.value = user.username;
        passwordInput.value = user.password;
        rememberCheckbox.checked = true;
    }
    
    // ตรวจสอบ session
    const session = sessionStorage.getItem('adminSession');
    if (session) {
        // ถ้ามี session อยู่แล้ว ให้ไปหน้า admin ทันที
        window.location.href = 'admin.html';
    }
    
    // เพิ่ม event listeners
    setupEventListeners();
});

// Setup event listeners
function setupEventListeners() {
    // ทำให้ input สวยงามเมื่อมีการพิมพ์
    usernameInput.addEventListener('input', validateForm);
    passwordInput.addEventListener('input', validateForm);
    
    // กด Enter เพื่อ submit
    usernameInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') {
            passwordInput.focus();
        }
    });
    
    passwordInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') {
            loginForm.dispatchEvent(new Event('submit'));
        }
    });
}

// Validate form
function validateForm() {
    const username = usernameInput.value.trim();
    const password = passwordInput.value.trim();
    
    if (username.length > 0 && password.length > 0) {
        loginBtn.disabled = false;
        loginBtn.style.opacity = '1';
    } else {
        loginBtn.disabled = true;
        loginBtn.style.opacity = '0.6';
    }
}

// Toggle password visibility
window.togglePassword = function() {
    const passwordInput = document.getElementById('password');
    const toggleBtn = document.querySelector('.password-toggle i');
    
    if (passwordInput.type === 'password') {
        passwordInput.type = 'text';
        toggleBtn.classList.remove('fa-eye');
        toggleBtn.classList.add('fa-eye-slash');
    } else {
        passwordInput.type = 'password';
        toggleBtn.classList.remove('fa-eye-slash');
        toggleBtn.classList.add('fa-eye');
    }
}

// Handle login form submission
loginForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    
    const username = usernameInput.value.trim();
    const password = passwordInput.value.trim();
    
    if (!username || !password) {
        showToast('กรุณากรอกชื่อผู้ใช้และรหัสผ่าน', 'error');
        return;
    }
    
    // แสดง loading
    showLoading();
    
    // จำลองการเรียก API (ในระบบจริงควรเรียกจาก backend)
    setTimeout(() => {
        // ตรวจสอบข้อมูลผู้ใช้
        const user = validUsers.find(u => u.username === username && u.password === password);
        
        if (user) {
            // ล็อกอินสำเร็จ
            handleLoginSuccess(user);
        } else {
            // ล็อกอินไม่สำเร็จ
            hideLoading();
            showToast('ชื่อผู้ใช้หรือรหัสผ่านไม่ถูกต้อง', 'error');
            
            // เขย่า input เพื่อแสดง error
            shakeInputs();
        }
    }, 1500); // จำลองการโหลด 1.5 วินาที
});

// Handle login success
function handleLoginSuccess(user) {
    // บันทึก session
    const sessionData = {
        username: user.username,
        role: user.role,
        name: user.name,
        loginTime: new Date().toISOString()
    };
    
    sessionStorage.setItem('adminSession', JSON.stringify(sessionData));
    
    // บันทึกการจดจำ (ถ้าเลือก)
    if (rememberCheckbox.checked) {
        localStorage.setItem('rememberedUser', JSON.stringify({
            username: user.username,
            password: user.password
        }));
    } else {
        localStorage.removeItem('rememberedUser');
    }
    
    // ซ่อน loading
    hideLoading();
    
    // แสดงข้อความสำเร็จ
    showToast(`ยินดีต้อนรับคุณ ${user.name}`, 'success');
    
    // เอฟเฟกต์ก่อน redirect
    animateSuccess();
    
    // ไปที่หน้า admin
    setTimeout(() => {
        window.location.href = 'admin.html';
    }, 1500);
}

// Animate success
function animateSuccess() {
    const loginBox = document.querySelector('.login-box');
    loginBox.style.transform = 'scale(0.95)';
    loginBox.style.transition = 'all 0.3s';
    
    setTimeout(() => {
        loginBox.style.transform = 'scale(1)';
    }, 150);
}

// Shake inputs on error
function shakeInputs() {
    const inputs = document.querySelectorAll('.input-group');
    inputs.forEach(input => {
        input.style.animation = 'shake 0.5s ease';
        setTimeout(() => {
            input.style.animation = '';
        }, 500);
    });
}

// Show loading overlay
function showLoading() {
    loadingOverlay.classList.add('show');
    loginBtn.disabled = true;
}

// Hide loading overlay
function hideLoading() {
    loadingOverlay.classList.remove('show');
    loginBtn.disabled = false;
}

// Show toast notification
function showToast(message, type = 'success') {
    const toastIcon = toast.querySelector('.toast-icon');
    const toastMessage = toast.querySelector('.toast-message');
    
    toastMessage.textContent = message;
    
    if (type === 'success') {
        toastIcon.className = 'fas fa-check-circle toast-icon';
        toast.classList.remove('error');
    } else {
        toastIcon.className = 'fas fa-exclamation-circle toast-icon';
        toast.classList.add('error');
    }
    
    toast.classList.add('show');
    
    // ซ่อน toast อัตโนมัติ
    setTimeout(() => {
        toast.classList.remove('show');
    }, 3000);
}

// Add shake animation to head
const style = document.createElement('style');
style.textContent = `
    @keyframes shake {
        0%, 100% { transform: translateX(0); }
        10%, 30%, 50%, 70%, 90% { transform: translateX(-5px); }
        20%, 40%, 60%, 80% { transform: translateX(5px); }
    }
`;
document.head.appendChild(style);

// ตรวจสอบการพิมพ์ผิด
let loginAttempts = 0;
const maxAttempts = 5;

// เพิ่มการป้องกันการลองรหัสผ่านหลายครั้ง
function incrementLoginAttempts() {
    loginAttempts++;
    
    if (loginAttempts >= maxAttempts) {
        loginBtn.disabled = true;
        loginBtn.style.opacity = '0.6';
        loginBtn.innerHTML = '<span>ลองใหม่ใน 30 วินาที</span>';
        
        setTimeout(() => {
            loginAttempts = 0;
            loginBtn.disabled = false;
            loginBtn.style.opacity = '1';
            loginBtn.innerHTML = '<span>เข้าสู่ระบบ</span><i class="fas fa-arrow-right"></i>';
        }, 30000);
    }
}

// Logout function (เรียกใช้จากหน้า admin)
window.logout = function() {
    sessionStorage.removeItem('adminSession');
    localStorage.removeItem('rememberedUser');
    window.location.href = 'login.html';
}