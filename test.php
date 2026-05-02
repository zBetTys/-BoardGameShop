<?php
// ไฟล์ทดสอบการเชื่อมต่อฐานข้อมูล
error_reporting(E_ALL);
ini_set('display_errors', 1);

echo "<h2>ทดสอบการเชื่อมต่อฐานข้อมูล</h2>";

$host = 'localhost';
$dbname = 'boardgame_shop';
$username = 'root';
$password = '';

try {
    // ทดสอบการเชื่อมต่อ
    $pdo = new PDO("mysql:host=$host;charset=utf8mb4", $username, $password);
    echo "✅ เชื่อมต่อ MySQL สำเร็จ<br>";
    
    // ทดสอบการสร้างฐานข้อมูล
    $pdo->exec("CREATE DATABASE IF NOT EXISTS $dbname");
    echo "✅ ตรวจสอบ/สร้างฐานข้อมูลสำเร็จ<br>";
    
    // เลือกใช้ฐานข้อมูล
    $pdo->exec("USE $dbname");
    
    // ทดสอบการสร้างตาราง
    $sql = "CREATE TABLE IF NOT EXISTS orders (
        id INT AUTO_INCREMENT PRIMARY KEY,
        firstname VARCHAR(100) NOT NULL,
        lastname VARCHAR(100) NOT NULL,
        address TEXT NOT NULL,
        phone VARCHAR(10) NOT NULL,
        email VARCHAR(100) NOT NULL,
        total_amount DECIMAL(10,2) NOT NULL,
        slip_path VARCHAR(255) NOT NULL,
        order_date DATETIME NOT NULL,
        status ENUM('pending', 'paid', 'shipped', 'cancelled') DEFAULT 'pending'
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4";
    
    $pdo->exec($sql);
    echo "✅ ตรวจสอบ/สร้างตาราง orders สำเร็จ<br>";
    
    $sql = "CREATE TABLE IF NOT EXISTS order_items (
        id INT AUTO_INCREMENT PRIMARY KEY,
        order_id INT NOT NULL,
        product_id INT NOT NULL,
        product_name VARCHAR(255) NOT NULL,
        price DECIMAL(10,2) NOT NULL,
        quantity INT NOT NULL,
        FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4";
    
    $pdo->exec($sql);
    echo "✅ ตรวจสอบ/สร้างตาราง order_items สำเร็จ<br>";
    
    // ทดสอบการเขียนไฟล์
    $uploadDir = 'uploads/slips/';
    if (!file_exists($uploadDir)) {
        mkdir($uploadDir, 0777, true);
        echo "✅ สร้างโฟลเดอร์อัปโหลดสำเร็จ<br>";
    } else {
        echo "✅ โฟลเดอร์อัปโหลดมีอยู่แล้ว<br>";
    }
    
    // ทดสอบสิทธิ์การเขียน
    if (is_writable($uploadDir)) {
        echo "✅ โฟลเดอร์อัปโหลดสามารถเขียนได้<br>";
    } else {
        echo "❌ โฟลเดอร์อัปโหลดไม่สามารถเขียนได้<br>";
    }
    
    echo "<h3>✅ ระบบพร้อมทำงานแล้ว!</h3>";
    
} catch (PDOException $e) {
    echo "❌ เกิดข้อผิดพลาด: " . $e->getMessage() . "<br>";
}
?>