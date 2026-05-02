<?php
header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: POST');
header('Access-Control-Allow-Headers: Content-Type');

require_once '../db_config.php';

// รับข้อมูล JSON ที่ส่งมา
$input = json_decode(file_get_contents('php://input'), true);

if (!$input) {
    echo json_encode([
        'success' => false,
        'error' => 'Invalid input'
    ]);
    exit;
}

$orderId = $input['order_id'] ?? null;
$status = $input['status'] ?? null;
$confirmedDate = $input['confirmed_date'] ?? null;

if (!$orderId || !$status) {
    echo json_encode([
        'success' => false,
        'error' => 'Missing required fields'
    ]);
    exit;
}

// ตรวจสอบสถานะที่ส่งมา
$allowedStatus = ['pending', 'paid', 'shipped', 'cancelled'];
if (!in_array($status, $allowedStatus)) {
    echo json_encode([
        'success' => false,
        'error' => 'Invalid status'
    ]);
    exit;
}

try {
    $pdo = new PDO("mysql:host=$host;dbname=$dbname;charset=utf8mb4", $username, $password);
    $pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
    
    if ($status === 'paid') {
        // อัปเดตสถานะและวันที่ยืนยัน
        $sql = "UPDATE orders SET status = :status, confirmed_date = :confirmed_date WHERE id = :id";
        $stmt = $pdo->prepare($sql);
        $stmt->execute([
            ':status' => $status,
            ':confirmed_date' => $confirmedDate,
            ':id' => $orderId
        ]);
    } else {
        // อัปเดตเฉพาะสถานะ
        $sql = "UPDATE orders SET status = :status WHERE id = :id";
        $stmt = $pdo->prepare($sql);
        $stmt->execute([
            ':status' => $status,
            ':id' => $orderId
        ]);
    }
    
    if ($stmt->rowCount() > 0) {
        echo json_encode([
            'success' => true,
            'message' => 'Update status successfully'
        ]);
    } else {
        echo json_encode([
            'success' => false,
            'error' => 'Order not found or no changes made'
        ]);
    }
    
} catch (PDOException $e) {
    echo json_encode([
        'success' => false,
        'error' => 'Database error: ' . $e->getMessage()
    ]);
}
?>