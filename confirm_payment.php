<?php
error_reporting(E_ALL);
ini_set('display_errors', 1);

header('Content-Type: application/json');

$host = 'localhost';
$dbname = 'boardgame_shop';
$username = 'root';
$password = '';

// ฟังก์ชันส่งอีเมล
function sendConfirmationEmail($to, $customerName, $orderId) {
    $subject = "ยืนยันการชำระเงินคำสั่งซื้อ #$orderId";
    
    // ข้อความอีเมลแบบ HTML
    $message = "
    <!DOCTYPE html>
    <html>
    <head>
        <meta charset='UTF-8'>
        <style>
            body {
                font-family: 'Prompt', sans-serif;
                line-height: 1.6;
                color: #333;
            }
            .container {
                max-width: 600px;
                margin: 0 auto;
                padding: 20px;
                background: #f9f9f9;
                border-radius: 10px;
            }
            .header {
                background: linear-gradient(135deg, #4f46e5, #4338ca);
                color: white;
                padding: 20px;
                text-align: center;
                border-radius: 10px 10px 0 0;
            }
            .content {
                background: white;
                padding: 30px;
                border-radius: 0 0 10px 10px;
            }
            .order-info {
                background: #f3f4f6;
                padding: 15px;
                border-radius: 8px;
                margin: 20px 0;
            }
            .button {
                display: inline-block;
                padding: 12px 24px;
                background: #4f46e5;
                color: white;
                text-decoration: none;
                border-radius: 8px;
                margin-top: 20px;
            }
            .footer {
                text-align: center;
                margin-top: 30px;
                padding-top: 20px;
                border-top: 1px solid #ddd;
                color: #666;
                font-size: 0.9em;
            }
        </style>
    </head>
    <body>
        <div class='container'>
            <div class='header'>
                <h1>ยืนยันการชำระเงินสำเร็จ</h1>
            </div>
            <div class='content'>
                <h2>เรียน คุณ$customerName</h2>
                <p>ทางร้านได้รับคำสั่งซื้อและตรวจสอบสลิปการโอนเงินเรียบร้อยแล้ว</p>
                
                <div class='order-info'>
                    <h3>รายละเอียดคำสั่งซื้อ #$orderId</h3>
                    <p><strong>สถานะ:</strong> ยืนยันการชำระเงินแล้ว</p>
                    <p><strong>วันที่ยืนยัน:</strong> " . date('d/m/Y H:i น.') . "</p>
                </div>
                
                <p>ขณะนี้คำสั่งซื้อของท่านอยู่ในระหว่างการจัดเตรียมสินค้า</p>
                <p>ทางร้านจะจัดส่งสินค้าให้ท่านโดยเร็วที่สุด</p>
                
                <p>ขอบคุณที่ใช้บริการ<br>Boardgame Shop</p>
            </div>
            <div class='footer'>
                <p>อีเมลนี้ถูกส่งโดยอัตโนมัติ กรุณาอย่าตอบกลับ</p>
                <p>&copy; " . date('Y') . " Boardgame Shop. All rights reserved.</p>
            </div>
        </div>
    </body>
    </html>
    ";
    
    // Header สำหรับอีเมลแบบ HTML
    $headers = "MIME-Version: 1.0" . "\r\n";
    $headers .= "Content-type:text/html;charset=UTF-8" . "\r\n";
    $headers .= "From: Boardgame Shop <noreply@boardgame-shop.com>" . "\r\n";
    
    // ส่งอีเมล
    return mail($to, $subject, $message, $headers);
}

try {
    // รับข้อมูล JSON ที่ส่งมา
    $input = json_decode(file_get_contents('php://input'), true);
    
    if (!$input) {
        throw new Exception('ไม่พบข้อมูลที่ส่งมา');
    }
    
    $orderId = $input['order_id'] ?? 0;
    $email = $input['email'] ?? '';
    $customerName = $input['customer_name'] ?? '';
    
    if (!$orderId || !$email) {
        throw new Exception('ข้อมูลไม่ครบถ้วน');
    }
    
    // เชื่อมต่อฐานข้อมูล
    $pdo = new PDO("mysql:host=$host;dbname=$dbname;charset=utf8mb4", $username, $password);
    $pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
    
    // ตรวจสอบคำสั่งซื้อ
    $checkSql = "SELECT * FROM orders WHERE id = :id AND status = 'pending'";
    $checkStmt = $pdo->prepare($checkSql);
    $checkStmt->execute([':id' => $orderId]);
    
    if ($checkStmt->rowCount() === 0) {
        throw new Exception('ไม่พบคำสั่งซื้อหรือถูกยืนยันไปแล้ว');
    }
    
    // อัปเดตสถานะ
    $sql = "UPDATE orders SET status = 'confirmed', confirmed_date = NOW() WHERE id = :id";
    $stmt = $pdo->prepare($sql);
    $stmt->execute([':id' => $orderId]);
    
    // ส่งอีเมลยืนยัน
    $emailSent = sendConfirmationEmail($email, $customerName, $orderId);
    
    echo json_encode([
        'success' => true,
        'message' => 'ยืนยันการชำระเงินสำเร็จ',
        'email_sent' => $emailSent
    ]);
    
} catch (Exception $e) {
    echo json_encode([
        'success' => false,
        'error' => $e->getMessage()
    ]);
}
?>