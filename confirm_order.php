<?php
// confirm_order.php - ยืนยันคำสั่งซื้อ พร้อมส่งอีเมลแจ้งลูกค้า
error_reporting(E_ALL);
ini_set('display_errors', 1);

header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: POST');
header('Access-Control-Allow-Headers: Content-Type');

// Database configuration
$host = 'localhost';
$dbname = 'boardgame_shop';
$username = 'root';
$password = '';

try {
    // รับข้อมูล JSON ที่ส่งมา
    $input = json_decode(file_get_contents('php://input'), true);
    
    if (!isset($input['order_id'])) {
        throw new Exception('กรุณาระบุรหัสคำสั่งซื้อ');
    }
    
    $pdo = new PDO("mysql:host=$host;dbname=$dbname;charset=utf8mb4", $username, $password);
    $pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
    
    // เริ่ม transaction
    $pdo->beginTransaction();
    
    // ดึงข้อมูลออเดอร์ก่อนอัปเดต (เผื่อต้องการใช้ข้อมูล)
    $stmt = $pdo->prepare("SELECT * FROM orders WHERE id = ?");
    $stmt->execute([$input['order_id']]);
    $orderData = $stmt->fetch(PDO::FETCH_ASSOC);
    
    if (!$orderData) {
        throw new Exception('ไม่พบคำสั่งซื้อ');
    }
    
    // ตรวจสอบสถานะปัจจุบัน
    if ($orderData['status'] !== 'pending') {
        throw new Exception('คำสั่งซื้อนี้ถูกดำเนินการไปแล้ว (สถานะ: ' . $orderData['status'] . ')');
    }
    
    // อัปเดตสถานะเป็น paid และบันทึกวันที่ยืนยัน
    $stmt = $pdo->prepare("UPDATE orders SET status = 'paid', confirmed_date = NOW() WHERE id = ? AND status = 'pending'");
    $stmt->execute([$input['order_id']]);
    
    if ($stmt->rowCount() === 0) {
        throw new Exception('ไม่สามารถยืนยันคำสั่งซื้อได้ หรือคำสั่งซื้อนี้ถูกยืนยันไปแล้ว');
    }
    
    // ดึงข้อมูลเพิ่มเติมสำหรับส่งอีเมล (ถ้ามีข้อมูลลูกค้า)
    $orderDetails = [];
    $orderDetails['order'] = $orderData;
    
    // ดึงรายการสินค้าในออเดอร์ (ถ้ามีตาราง order_items)
    try {
        $stmt = $pdo->prepare("
            SELECT oi.*, p.name as product_name, p.price as product_price 
            FROM order_items oi 
            LEFT JOIN products p ON oi.product_id = p.id 
            WHERE oi.order_id = ?
        ");
        $stmt->execute([$input['order_id']]);
        $orderDetails['items'] = $stmt->fetchAll(PDO::FETCH_ASSOC);
    } catch (Exception $e) {
        // ถ้าไม่มีตาราง order_items ให้ใช้ข้อมูลจากฟิลด์ products ใน orders (ถ้ามี)
        if (!empty($orderData['products'])) {
            $orderDetails['items'] = json_decode($orderData['products'], true);
        } else {
            $orderDetails['items'] = [];
        }
    }
    
    // Commit transaction
    $pdo->commit();
    
    // --- ส่งอีเมลแจ้งเตือน (ไม่กระทบการทำงานหลัก) ---
    $emailSent = false;
    $emailError = null;
    
    // ตรวจสอบว่ามีอีเมลลูกค้าหรือไม่
    $customerEmail = $orderData['email'] ?? null;
    
    if ($customerEmail && filter_var($customerEmail, FILTER_VALIDATE_EMAIL)) {
        try {
            $emailSent = sendOrderConfirmationEmail($orderData, $orderDetails['items']);
        } catch (Exception $e) {
            // จับ error การส่งอีเมล แต่ไม่ throw เพื่อไม่ให้กระทบการยืนยันออเดอร์
            $emailError = $e->getMessage();
            error_log("Email sending failed for order {$input['order_id']}: " . $emailError);
        }
    } else {
        // ถ้าไม่มีอีเมล ให้ log ไว้
        error_log("No valid email for order {$input['order_id']}, skipping email notification");
    }
    
    // ส่ง response กลับ
    $response = [
        'success' => true,
        'message' => 'ยืนยันคำสั่งซื้อสำเร็จ',
        'email_sent' => $emailSent
    ];
    
    // ถ้าส่งอีเมลไม่สำเร็จ ให้เพิ่มข้อมูลแจ้งเตือน (แต่ไม่ถือว่า error)
    if (!$emailSent && $customerEmail) {
        $response['email_warning'] = 'ยืนยันคำสั่งซื้อสำเร็จ แต่ไม่สามารถส่งอีเมลแจ้งลูกค้าได้ กรุณาตรวจสอบการตั้งค่า';
    } elseif (!$customerEmail) {
        $response['email_warning'] = 'ยืนยันคำสั่งซื้อสำเร็จ แต่ไม่พบอีเมลลูกค้า';
    }
    
    echo json_encode($response);
    
} catch (Exception $e) {
    // Rollback transaction ถ้ามี error
    if (isset($pdo) && $pdo->inTransaction()) {
        $pdo->rollBack();
    }
    
    echo json_encode([
        'success' => false,
        'error' => $e->getMessage()
    ]);
}

/**
 * ส่งอีเมลยืนยันคำสั่งซื้อ
 * @param array $order ข้อมูลคำสั่งซื้อ
 * @param array $items รายการสินค้า
 * @return bool true ถ้าส่งสำเร็จ, false ถ้าส่งไม่สำเร็จ
 */
function sendOrderConfirmationEmail($order, $items = []) {
    try {
        $to = $order['email'];
        $orderId = str_pad($order['id'], 5, '0', STR_PAD_LEFT);
        $subject = "=?UTF-8?B?" . base64_encode("ยืนยันคำสั่งซื้อ #{$orderId} - BoardGame Shop") . "?=";
        
        // สร้างเนื้อหาอีเมล
        $message = buildEmailTemplate($order, $items);
        
        // Headers สำหรับ HTML email
        $headers = "MIME-Version: 1.0\r\n";
        $headers .= "Content-type: text/html; charset=utf-8\r\n";
        $headers .= "From: BoardGame Shop <no-reply@boardgame-shop.com>\r\n";
        $headers .= "Reply-To: support@boardgame-shop.com\r\n";
        $headers .= "X-Mailer: PHP/" . phpversion() . "\r\n";
        
        // ส่งอีเมล
        $result = mail($to, $subject, $message, $headers, "-f no-reply@boardgame-shop.com");
        
        if (!$result) {
            error_log("mail() function returned false for order {$order['id']}");
        }
        
        return $result;
        
    } catch (Exception $e) {
        error_log("Exception in sendOrderConfirmationEmail: " . $e->getMessage());
        return false;
    }
}

/**
 * สร้างเทมเพลตอีเมล
 * @param array $order ข้อมูลคำสั่งซื้อ
 * @param array $items รายการสินค้า
 * @return string HTML content
 */
function buildEmailTemplate($order, $items = []) {
    $orderId = str_pad($order['id'], 5, '0', STR_PAD_LEFT);
    $date = date('d/m/Y H:i', strtotime($order['order_date'] ?? 'now'));
    $total = number_format($order['total_amount'] ?? 0, 2);
    
    // สร้างรายการสินค้า HTML
    $productsHtml = '';
    if (!empty($items)) {
        foreach ($items as $item) {
            $productName = $item['product_name'] ?? $item['name'] ?? 'สินค้า';
            $price = number_format($item['price'] ?? $item['product_price'] ?? 0, 2);
            $quantity = $item['quantity'] ?? 1;
            $subtotal = number_format(($item['price'] ?? $item['product_price'] ?? 0) * $quantity, 2);
            
            $productsHtml .= "
                <tr>
                    <td style='padding: 10px; border-bottom: 1px solid #e5e7eb;'>{$productName}</td>
                    <td style='padding: 10px; border-bottom: 1px solid #e5e7eb; text-align: center;'>{$quantity}</td>
                    <td style='padding: 10px; border-bottom: 1px solid #e5e7eb; text-align: right;'>฿{$price}</td>
                    <td style='padding: 10px; border-bottom: 1px solid #e5e7eb; text-align: right;'>฿{$subtotal}</td>
                </tr>
            ";
        }
    } else {
        $productsHtml = "
            <tr>
                <td colspan='4' style='padding: 20px; text-align: center; color: #6b7280;'>
                    ไม่พบรายการสินค้า
                </td>
            </tr>
        ";
    }
    
    return <<<HTML
<!DOCTYPE html>
<html>
<head>
    <meta charset="UTF-8">
    <title>ยืนยันคำสั่งซื้อ</title>
</head>
<body style="font-family: 'Sarabun', Arial, sans-serif; background-color: #f3f4f6; margin: 0; padding: 20px;">
    <div style="max-width: 600px; margin: 0 auto; background: white; border-radius: 12px; overflow: hidden; box-shadow: 0 4px 6px rgba(0,0,0,0.1);">
        
        <!-- Header -->
        <div style="background: linear-gradient(135deg, #4f46e5 0%, #6366f1 100%); padding: 30px; text-align: center;">
            <h1 style="color: white; margin: 0; font-size: 24px;">🎉 ยืนยันคำสั่งซื้อสำเร็จ</h1>
            <p style="color: rgba(255,255,255,0.9); margin: 10px 0 0;">ขอบคุณที่ไว้วางใจใช้บริการ BoardGame Shop</p>
        </div>
        
        <!-- Content -->
        <div style="padding: 30px;">
            <h2 style="color: #1f2937; margin-top: 0;">สวัสดีคุณ {$order['firstname']} {$order['lastname']}</h2>
            <p>ทางร้านได้รับคำสั่งซื้อของคุณเรียบร้อยแล้ว และได้ทำการยืนยันออเดอร์แล้ว</p>
            
            <div style="background: #f9fafb; padding: 15px; border-radius: 8px; margin: 20px 0;">
                <p style="margin: 5px 0;"><strong>เลขที่คำสั่งซื้อ:</strong> #{$orderId}</p>
                <p style="margin: 5px 0;"><strong>วันที่สั่งซื้อ:</strong> {$date}</p>
                <p style="margin: 5px 0;"><strong>สถานะ:</strong> <span style="color: #10b981;">✅ ยืนยันแล้ว</span></p>
            </div>
            
            <h3 style="color: #374151;">📦 รายการสินค้า</h3>
            <table style="width: 100%; border-collapse: collapse; margin-bottom: 20px;">
                <thead>
                    <tr style="background: #f3f4f6;">
                        <th style="padding: 10px; text-align: left;">สินค้า</th>
                        <th style="padding: 10px; text-align: center;">จำนวน</th>
                        <th style="padding: 10px; text-align: right;">ราคา/หน่วย</th>
                        <th style="padding: 10px; text-align: right;">รวม</th>
                    </tr>
                </thead>
                <tbody>
                    {$productsHtml}
                </tbody>
                <tfoot>
                    <tr style="background: #fef3c7;">
                        <td colspan="3" style="padding: 10px; text-align: right;"><strong>ยอดรวมทั้งสิ้น</strong></td>
                        <td style="padding: 10px; text-align: right;"><strong style="color: #f59e0b;">฿{$total}</strong></td>
                    </tr>
                </tfoot>
            </table>
            
            <div style="background: #f9fafb; padding: 15px; border-radius: 8px; margin: 20px 0;">
                <h4 style="margin: 0 0 10px; color: #4f46e5;">📌 ที่อยู่จัดส่ง</h4>
                <p style="margin: 0;">{$order['address']}</p>
                <p style="margin: 5px 0 0;">📞 เบอร์ติดต่อ: {$order['phone']}</p>
            </div>
            
            <div style="border-top: 1px solid #e5e7eb; padding-top: 20px; margin-top: 20px;">
                <p style="color: #6b7280; font-size: 14px;">ทางร้านจะดำเนินการจัดส่งสินค้าให้ท่านโดยเร็วที่สุด<br>
                หากมีข้อสงสัยสามารถติดต่อเราได้ที่ Line: @boardgame หรือ โทร: 02-xxx-xxxx</p>
                <p style="color: #9ca3af; font-size: 12px; margin-top: 20px;">อีเมลนี้ถูกส่งโดยอัตโนมัติ กรุณาอย่าตอบกลับ</p>
            </div>
        </div>
        
        <!-- Footer -->
        <div style="background: #f3f4f6; padding: 20px; text-align: center;">
            <p style="margin: 0; color: #6b7280; font-size: 12px;">© 2024 BoardGame Shop - สนุกไปกับเกมกระดานคุณภาพ</p>
        </div>
    </div>
</body>
</html>
HTML;
}
?>