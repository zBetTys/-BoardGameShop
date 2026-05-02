<?php
header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: POST');
header('Access-Control-Allow-Headers: Content-Type');

require_once '../db_config.php';

use PHPMailer\PHPMailer\PHPMailer;
use PHPMailer\PHPMailer\SMTP;
use PHPMailer\PHPMailer\Exception;

// โหลด PHPMailer (ต้องติดตั้งก่อนด้วย Composer)
require '../vendor/autoload.php';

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
$customerEmail = $input['email'] ?? null;
$type = $input['type'] ?? 'payment_confirmed';

if (!$orderId || !$customerEmail) {
    echo json_encode([
        'success' => false,
        'error' => 'Missing required fields'
    ]);
    exit;
}

try {
    // ดึงข้อมูลคำสั่งซื้อ
    $pdo = new PDO("mysql:host=$host;dbname=$dbname;charset=utf8mb4", $username, $password);
    $pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
    
    $stmt = $pdo->prepare("SELECT * FROM orders WHERE id = ?");
    $stmt->execute([$orderId]);
    $order = $stmt->fetch(PDO::FETCH_ASSOC);
    
    if (!$order) {
        echo json_encode([
            'success' => false,
            'error' => 'Order not found'
        ]);
        exit;
    }
    
    $products = json_decode($order['products'], true);
    $fullname = $order['firstname'] . ' ' . $order['lastname'];
    
    // สร้างอีเมล
    $mail = new PHPMailer(true);
    
    // การตั้งค่า SMTP (ปรับตามผู้ให้บริการอีเมลของคุณ)
    $mail->isSMTP();
    $mail->Host = 'smtp.gmail.com'; // ใช้ SMTP ของ Gmail
    $mail->SMTPAuth = true;
    $mail->Username = 'your-email@gmail.com'; // เปลี่ยนเป็นอีเมลของคุณ
    $mail->Password = 'your-app-password'; // เปลี่ยนเป็นรหัสผ่าน App Password
    $mail->SMTPSecure = PHPMailer::ENCRYPTION_STARTTLS;
    $mail->Port = 587;
    
    // ผู้ส่งและผู้รับ
    $mail->setFrom('your-email@gmail.com', 'Board Game Shop');
    $mail->addAddress($customerEmail, $fullname);
    
    // เนื้อหาอีเมล
    $mail->isHTML(true);
    
    if ($type === 'payment_confirmed') {
        $mail->Subject = 'ยืนยันการชำระเงินคำสั่งซื้อ #' . $orderId;
        
        // สร้างรายการสินค้า
        $productList = '';
        $total = 0;
        foreach ($products as $item) {
            $subtotal = $item['price'] * $item['quantity'];
            $total += $subtotal;
            $productList .= "
                <tr>
                    <td style='padding: 10px; border-bottom: 1px solid #ddd;'>{$item['name']}</td>
                    <td style='padding: 10px; border-bottom: 1px solid #ddd; text-align: right;'>฿" . number_format($item['price'], 2) . "</td>
                    <td style='padding: 10px; border-bottom: 1px solid #ddd; text-align: center;'>{$item['quantity']}</td>
                    <td style='padding: 10px; border-bottom: 1px solid #ddd; text-align: right;'>฿" . number_format($subtotal, 2) . "</td>
                </tr>
            ";
        }
        
        $body = "
        <!DOCTYPE html>
        <html>
        <head>
            <style>
                body { font-family: 'Sarabun', sans-serif; line-height: 1.6; color: #333; }
                .container { max-width: 600px; margin: 0 auto; padding: 20px; }
                .header { background: #4a6fdc; color: white; padding: 20px; text-align: center; border-radius: 10px 10px 0 0; }
                .content { background: #f9f9f9; padding: 30px; border-radius: 0 0 10px 10px; }
                .order-info { background: white; padding: 20px; border-radius: 10px; margin: 20px 0; }
                table { width: 100%; border-collapse: collapse; }
                th { background: #4a6fdc; color: white; padding: 12px; text-align: left; }
                .total { font-size: 18px; font-weight: bold; color: #28a745; text-align: right; margin-top: 20px; }
                .footer { text-align: center; margin-top: 30px; color: #666; }
                .button { display: inline-block; padding: 12px 30px; background: #4a6fdc; color: white; text-decoration: none; border-radius: 5px; }
            </style>
        </head>
        <body>
            <div class='container'>
                <div class='header'>
                    <h1>ยืนยันการชำระเงินสำเร็จ</h1>
                </div>
                <div class='content'>
                    <p>เรียน คุณ{$fullname}</p>
                    <p>ทางร้านได้รับและตรวจสอบสลิปการโอนเงินของท่านเรียบร้อยแล้ว</p>
                    
                    <div class='order-info'>
                        <h3>รายละเอียดคำสั่งซื้อ #{$orderId}</h3>
                        <p><strong>วันที่สั่งซื้อ:</strong> " . date('d/m/Y H:i', strtotime($order['order_date'])) . "</p>
                        <p><strong>ที่อยู่จัดส่ง:</strong> {$order['address']}</p>
                        <p><strong>เบอร์โทร:</strong> {$order['phone']}</p>
                        
                        <h4>รายการสินค้า</h4>
                        <table>
                            <thead>
                                <tr>
                                    <th>สินค้า</th>
                                    <th>ราคา</th>
                                    <th>จำนวน</th>
                                    <th>รวม</th>
                                </tr>
                            </thead>
                            <tbody>
                                {$productList}
                            </tbody>
                        </table>
                        
                        <div class='total'>
                            ยอดรวมทั้งสิ้น: ฿" . number_format($order['total_amount'], 2) . "
                        </div>
                    </div>
                    
                    <p>ทางร้านจะดำเนินการจัดส่งสินค้าให้ท่านโดยเร็วที่สุด</p>
                    <p>สามารถติดตามสถานะคำสั่งซื้อได้ที่เว็บไซต์ของเรา</p>
                    
                    <div style='text-align: center; margin: 30px 0;'>
                        <a href='http://localhost/boardgame_shop/track_order.php?id={$orderId}' class='button'>ติดตามสถานะคำสั่งซื้อ</a>
                    </div>
                    
                    <p>ขอบคุณที่ใช้บริการ</p>
                    <p>Board Game Shop</p>
                </div>
                <div class='footer'>
                    <p>อีเมลนี้ถูกส่งโดยอัตโนมัติ กรุณาอย่าตอบกลับ</p>
                </div>
            </div>
        </body>
        </html>
        ";
    } else {
        $mail->Subject = 'สถานะคำสั่งซื้อ #' . $orderId . ' ถูกเปลี่ยนแปลง';
        $body = "<p>สถานะคำสั่งซื้อ #{$orderId} ของท่านถูกเปลี่ยนแปลง</p>";
    }
    
    $mail->Body = $body;
    $mail->AltBody = strip_tags(str_replace(['<br>', '</p>'], "\n", $body));
    
    $mail->send();
    
    echo json_encode([
        'success' => true,
        'message' => 'Email sent successfully'
    ]);
    
} catch (Exception $e) {
    echo json_encode([
        'success' => false,
        'error' => 'Email could not be sent. Error: ' . $mail->ErrorInfo
    ]);
} catch (PDOException $e) {
    echo json_encode([
        'success' => false,
        'error' => 'Database error: ' . $e->getMessage()
    ]);
}
?>