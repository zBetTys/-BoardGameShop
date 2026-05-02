<?php
// ปิดการแสดง error ในโหมด production
error_reporting(E_ALL);
ini_set('display_errors', 1);

// Database configuration
$host = 'localhost';
$dbname = 'boardgame_shop';
$username = 'root';
$password = ''; // ถ้าใช้ XAMPP/WAMP ให้ปล่อยว่าง

// กำหนด header สำหรับ JSON response
header('Content-Type: application/json');

try {
    // เชื่อมต่อฐานข้อมูล
    $pdo = new PDO("mysql:host=$host;dbname=$dbname;charset=utf8mb4", $username, $password);
    $pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
    
    // ตรวจสอบว่ามีการส่งข้อมูลมาหรือไม่
    if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
        throw new Exception('Method not allowed');
    }
    
    // รับข้อมูลจากฟอร์ม
    $firstname = $_POST['firstname'] ?? '';
    $lastname = $_POST['lastname'] ?? '';
    $address = $_POST['address'] ?? '';
    $phone = $_POST['phone'] ?? '';
    $email = $_POST['email'] ?? '';
    $note = $_POST['note'] ?? ''; // หมายเหตุเพิ่มเติม (ถ้ามี)
    $items = $_POST['items'] ?? '';
    
    // แปลง JSON products
    $cartItems = json_decode($items, true);
    
    // คำนวณยอดรวม
    $total = 0;
    foreach ($cartItems as $item) {
        $total += $item['price'] * $item['quantity'];
    }
    
    // ตรวจสอบข้อมูลที่จำเป็น
    if (empty($firstname) || empty($lastname) || empty($address) || empty($phone) || empty($email)) {
        throw new Exception('กรุณากรอกข้อมูลให้ครบถ้วน');
    }
    
    if (empty($cartItems)) {
        throw new Exception('ไม่มีสินค้าในตะกร้า');
    }
    
    // จัดการอัปโหลดไฟล์
    if (!isset($_FILES['slip']) || $_FILES['slip']['error'] !== UPLOAD_ERR_OK) {
        throw new Exception('กรุณาอัปโหลดสลิปการโอนเงิน');
    }
    
    // ตรวจสอบประเภทไฟล์
    $allowedTypes = ['image/jpeg', 'image/jpg', 'image/png'];
    $fileType = $_FILES['slip']['type'];
    
    if (!in_array($fileType, $allowedTypes)) {
        throw new Exception('รองรับเฉพาะไฟล์ .jpg และ .png เท่านั้น');
    }
    
    // ตรวจสอบขนาดไฟล์ (ไม่เกิน 5MB)
    if ($_FILES['slip']['size'] > 5 * 1024 * 1024) {
        throw new Exception('ไฟล์ต้องมีขนาดไม่เกิน 5MB');
    }
    
    // สร้างโฟลเดอร์สำหรับอัปโหลด
    $uploadDir = 'uploads/slips/';
    if (!file_exists($uploadDir)) {
        mkdir($uploadDir, 0777, true);
    }
    
    // สร้างชื่อไฟล์ใหม่
    $fileExtension = pathinfo($_FILES['slip']['name'], PATHINFO_EXTENSION);
    $fileName = date('Ymd_His') . '_' . uniqid() . '.' . $fileExtension;
    $targetPath = $uploadDir . $fileName;
    
    // อัปโหลดไฟล์
    if (!move_uploaded_file($_FILES['slip']['tmp_name'], $targetPath)) {
        throw new Exception('ไม่สามารถอัปโหลดไฟล์ได้');
    }
    
    // เตรียมข้อมูลสินค้าเป็น JSON สำหรับเก็บในฐานข้อมูล
    $productsJson = json_encode($cartItems, JSON_UNESCAPED_UNICODE);
    
    // บันทึกข้อมูลลงฐานข้อมูล (ตารางเดียว)
    $sql = "INSERT INTO orders (
        firstname, lastname, address, phone, email, 
        products, total_amount, slip_path, order_date, status, note
    ) VALUES (
        :firstname, :lastname, :address, :phone, :email,
        :products, :total, :slip, NOW(), 'pending', :note
    )";
    
    $stmt = $pdo->prepare($sql);
    $stmt->execute([
        ':firstname' => $firstname,
        ':lastname' => $lastname,
        ':address' => $address,
        ':phone' => $phone,
        ':email' => $email,
        ':products' => $productsJson,
        ':total' => $total,
        ':slip' => $targetPath,
        ':note' => $note
    ]);
    
    $orderId = $pdo->lastInsertId();
    
    // ส่ง response กลับ
    echo json_encode([
        'success' => true,
        'message' => 'บันทึกข้อมูลสำเร็จ',
        'order_id' => $orderId
    ]);
    
} catch (Exception $e) {
    // ลบไฟล์ที่อัปโหลดถ้ามี error
    if (isset($targetPath) && file_exists($targetPath)) {
        unlink($targetPath);
    }
    
    // ส่ง error กลับ
    echo json_encode([
        'success' => false,
        'error' => $e->getMessage()
    ]);
}
?>