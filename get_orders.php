<?php
// get_orders.php - ดึงข้อมูลคำสั่งซื้อทั้งหมด
error_reporting(E_ALL);
ini_set('display_errors', 1);

header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET');
header('Access-Control-Allow-Headers: Content-Type');

// Database configuration
$host = 'localhost';
$dbname = 'boardgame_shop';
$username = 'root';
$password = ''; // ถ้าใช้ XAMPP/WAMP ให้ปล่อยว่าง

try {
    $pdo = new PDO("mysql:host=$host;dbname=$dbname;charset=utf8mb4", $username, $password);
    $pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
    
    // ดึงข้อมูลออเดอร์ทั้งหมด เรียงตามวันที่ล่าสุด
    $stmt = $pdo->query("SELECT * FROM orders ORDER BY order_date DESC");
    $orders = $stmt->fetchAll(PDO::FETCH_ASSOC);
    
    // แปลงข้อมูลให้อยู่ในรูปแบบที่ต้องการ
    foreach ($orders as &$order) {
        // แปลง products จาก JSON เป็น array
        $order['products'] = json_decode($order['products'], true);
        
        // จัดรูปแบบวันที่
        $order['order_date_formatted'] = date('d/m/Y H:i', strtotime($order['order_date']));
        
        // เพิ่มชื่อเต็ม
        $order['fullname'] = $order['firstname'] . ' ' . $order['lastname'];
    }
    
    echo json_encode([
        'success' => true,
        'orders' => $orders
    ]);
    
} catch (Exception $e) {
    // ส่ง error กลับ
    echo json_encode([
        'success' => false,
        'error' => $e->getMessage()
    ]);
}
?>