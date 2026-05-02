<?php
// products.php - แก้ไขให้แยก POST (เพิ่ม) และ PUT (แก้ไข) อย่างชัดเจน
error_reporting(E_ALL);
ini_set('display_errors', 1);

header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, POST, PUT, DELETE');
header('Access-Control-Allow-Headers: Content-Type');

$host = 'localhost';
$dbname = 'boardgame_shop';
$username = 'root';
$password = '';

try {
    $pdo = new PDO("mysql:host=$host;dbname=$dbname;charset=utf8mb4", $username, $password);
    $pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
    
    // สร้างตารางสินค้าหากยังไม่มี
    $pdo->exec("
        CREATE TABLE IF NOT EXISTS products (
            id INT AUTO_INCREMENT PRIMARY KEY,
            name VARCHAR(255) NOT NULL,
            price DECIMAL(10,2) NOT NULL,
            category VARCHAR(100) NOT NULL,
            image VARCHAR(500),
            description TEXT,
            players VARCHAR(50),
            age VARCHAR(50),
            time VARCHAR(50),
            stock INT DEFAULT 0,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            updated_at DATETIME ON UPDATE CURRENT_TIMESTAMP
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
    ");
    
    // จัดการตาม HTTP method
    $method = $_SERVER['REQUEST_METHOD'];
    
    // ตรวจสอบว่ามี _method ใน POST หรือไม่ (สำหรับกรณีที่ใช้ POST แต่ต้องการ PUT)
    if ($method === 'POST' && isset($_POST['_method'])) {
        $method = strtoupper($_POST['_method']);
    }
    
    switch($method) {
        case 'GET':
            // ดึงข้อมูลสินค้า
            if (isset($_GET['id'])) {
                $stmt = $pdo->prepare("SELECT * FROM products WHERE id = ?");
                $stmt->execute([$_GET['id']]);
                $product = $stmt->fetch(PDO::FETCH_ASSOC);
                
                if ($product) {
                    echo json_encode(['success' => true, 'product' => $product]);
                } else {
                    echo json_encode(['success' => false, 'error' => 'ไม่พบสินค้า']);
                }
            } else {
                $category = isset($_GET['category']) ? $_GET['category'] : '';
                $search = isset($_GET['search']) ? $_GET['search'] : '';
                
                $sql = "SELECT * FROM products WHERE 1=1";
                $params = [];
                
                if (!empty($category)) {
                    $sql .= " AND category = ?";
                    $params[] = $category;
                }
                
                if (!empty($search)) {
                    $sql .= " AND (name LIKE ? OR description LIKE ?)";
                    $params[] = "%$search%";
                    $params[] = "%$search%";
                }
                
                $sql .= " ORDER BY created_at DESC";
                
                $stmt = $pdo->prepare($sql);
                $stmt->execute($params);
                $products = $stmt->fetchAll(PDO::FETCH_ASSOC);
                
                echo json_encode(['success' => true, 'products' => $products]);
            }
            break;
            
        case 'POST':
            // เพิ่มสินค้าใหม่เท่านั้น
            error_log("===== POST: เพิ่มสินค้าใหม่ =====");
            
            // รับข้อมูลจาก FormData
            $name = $_POST['name'] ?? '';
            $price = $_POST['price'] ?? 0;
            $category = $_POST['category'] ?? '';
            $stock = $_POST['stock'] ?? 0;
            $players = $_POST['players'] ?? '';
            $time = $_POST['time'] ?? '';
            $age = $_POST['age'] ?? '';
            $description = $_POST['description'] ?? '';
            $imageUrl = $_POST['image_url'] ?? '';
            
            error_log("ข้อมูลที่รับมา: " . json_encode([
                'name' => $name,
                'price' => $price,
                'category' => $category
            ]));
            
            // ตรวจสอบข้อมูลที่จำเป็น
            if (empty($name) || empty($price) || empty($category)) {
                throw new Exception('กรุณากรอกข้อมูลให้ครบถ้วน');
            }
            
            // จัดการอัปโหลดรูปภาพ
            $imagePath = '';
            
            if (isset($_FILES['image']) && $_FILES['image']['error'] === UPLOAD_ERR_OK) {
                // มีการอัปโหลดไฟล์
                $uploadDir = 'uploads/products/';
                
                if (!file_exists($uploadDir)) {
                    mkdir($uploadDir, 0777, true);
                }
                
                $allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/gif', 'image/webp'];
                $fileType = $_FILES['image']['type'];
                
                if (!in_array($fileType, $allowedTypes)) {
                    throw new Exception('รองรับเฉพาะไฟล์รูปภาพ (JPEG, PNG, GIF, WebP) เท่านั้น');
                }
                
                if ($_FILES['image']['size'] > 5 * 1024 * 1024) {
                    throw new Exception('ไฟล์รูปต้องมีขนาดไม่เกิน 5MB');
                }
                
                $fileExtension = pathinfo($_FILES['image']['name'], PATHINFO_EXTENSION);
                $fileName = 'product_' . date('Ymd_His') . '_' . uniqid() . '.' . $fileExtension;
                $targetPath = $uploadDir . $fileName;
                
                if (move_uploaded_file($_FILES['image']['tmp_name'], $targetPath)) {
                    $imagePath = $targetPath;
                    error_log("อัปโหลดรูปสำเร็จ: " . $targetPath);
                } else {
                    throw new Exception('ไม่สามารถอัปโหลดไฟล์ได้');
                }
            } else if (!empty($imageUrl)) {
                $imagePath = $imageUrl;
                error_log("ใช้ URL รูป: " . $imageUrl);
            } else {
                $imagePath = 'https://images.unsplash.com/photo-1610890716171-6b1bb98ffd09?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80';
                error_log("ใช้รูป default");
            }
            
            // บันทึกลงฐานข้อมูล (INSERT)
            $sql = "INSERT INTO products (name, price, category, image, description, players, age, time, stock) 
                    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)";
            
            $stmt = $pdo->prepare($sql);
            $stmt->execute([
                $name,
                $price,
                $category,
                $imagePath,
                $description,
                $players,
                $age,
                $time,
                $stock
            ]);
            
            $productId = $pdo->lastInsertId();
            error_log("บันทึกสินค้าใหม่ ID: " . $productId);
            
            echo json_encode([
                'success' => true,
                'message' => 'เพิ่มสินค้าสำเร็จ',
                'product_id' => $productId,
                'action' => 'create'
            ]);
            break;
            
        case 'PUT':
            // แก้ไขสินค้า
            error_log("===== PUT: แก้ไขสินค้า =====");
            
            // รับข้อมูล (อาจเป็น JSON หรือ FormData)
            if (!empty($_POST)) {
                // เป็น FormData
                $id = $_POST['id'] ?? 0;
                $name = $_POST['name'] ?? '';
                $price = $_POST['price'] ?? 0;
                $category = $_POST['category'] ?? '';
                $stock = $_POST['stock'] ?? 0;
                $players = $_POST['players'] ?? '';
                $time = $_POST['time'] ?? '';
                $age = $_POST['age'] ?? '';
                $description = $_POST['description'] ?? '';
                $imageUrl = $_POST['image_url'] ?? '';
                
                error_log("รับข้อมูลจาก FormData - ID: " . $id);
            } else {
                // เป็น JSON
                $input = json_decode(file_get_contents('php://input'), true);
                $id = $input['id'] ?? 0;
                $name = $input['name'] ?? '';
                $price = $input['price'] ?? 0;
                $category = $input['category'] ?? '';
                $stock = $input['stock'] ?? 0;
                $players = $input['players'] ?? '';
                $time = $input['time'] ?? '';
                $age = $input['age'] ?? '';
                $description = $input['description'] ?? '';
                $imageUrl = $input['image_url'] ?? '';
                
                error_log("รับข้อมูลจาก JSON - ID: " . $id);
            }
            
            if (empty($id)) {
                throw new Exception('กรุณาระบุรหัสสินค้า');
            }
            
            // ดึงข้อมูลรูปเก่า
            $stmt = $pdo->prepare("SELECT image FROM products WHERE id = ?");
            $stmt->execute([$id]);
            $oldProduct = $stmt->fetch(PDO::FETCH_ASSOC);
            
            if (!$oldProduct) {
                throw new Exception('ไม่พบสินค้าที่ต้องการแก้ไข');
            }
            
            $oldImage = $oldProduct['image'];
            $imagePath = $oldImage; // ใช้รูปเดิมเป็นค่าเริ่มต้น
            
            // ตรวจสอบว่ามีการอัปโหลดรูปใหม่หรือไม่
            if (isset($_FILES['image']) && $_FILES['image']['error'] === UPLOAD_ERR_OK) {
                error_log("มีการอัปโหลดรูปใหม่");
                
                $uploadDir = 'uploads/products/';
                
                if (!file_exists($uploadDir)) {
                    mkdir($uploadDir, 0777, true);
                }
                
                $allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/gif', 'image/webp'];
                $fileType = $_FILES['image']['type'];
                
                if (!in_array($fileType, $allowedTypes)) {
                    throw new Exception('รองรับเฉพาะไฟล์รูปภาพ (JPEG, PNG, GIF, WebP) เท่านั้น');
                }
                
                if ($_FILES['image']['size'] > 5 * 1024 * 1024) {
                    throw new Exception('ไฟล์รูปต้องมีขนาดไม่เกิน 5MB');
                }
                
                $fileExtension = pathinfo($_FILES['image']['name'], PATHINFO_EXTENSION);
                $fileName = 'product_' . date('Ymd_His') . '_' . uniqid() . '.' . $fileExtension;
                $targetPath = $uploadDir . $fileName;
                
                if (move_uploaded_file($_FILES['image']['tmp_name'], $targetPath)) {
                    $imagePath = $targetPath;
                    error_log("อัปโหลดรูปใหม่สำเร็จ: " . $targetPath);
                    
                    // ลบรูปเก่าถ้าเป็นไฟล์ที่อัปโหลดไว้
                    if (!empty($oldImage) && strpos($oldImage, 'uploads/') === 0 && file_exists($oldImage)) {
                        unlink($oldImage);
                        error_log("ลบรูปเก่า: " . $oldImage);
                    }
                } else {
                    throw new Exception('ไม่สามารถอัปโหลดไฟล์ได้');
                }
            } else if (!empty($imageUrl) && $imageUrl !== $oldImage) {
                // เปลี่ยน URL รูป
                $imagePath = $imageUrl;
                error_log("เปลี่ยน URL รูป: " . $imageUrl);
                
                // ลบรูปเก่าถ้าเป็นไฟล์ที่อัปโหลดไว้
                if (!empty($oldImage) && strpos($oldImage, 'uploads/') === 0 && file_exists($oldImage)) {
                    unlink($oldImage);
                    error_log("ลบรูปเก่า: " . $oldImage);
                }
            }
            
            // อัปเดตข้อมูล (UPDATE)
            $sql = "UPDATE products SET 
                    name = ?, 
                    price = ?, 
                    category = ?, 
                    image = ?, 
                    description = ?, 
                    players = ?, 
                    age = ?, 
                    time = ?, 
                    stock = ? 
                    WHERE id = ?";
            
            $stmt = $pdo->prepare($sql);
            $stmt->execute([
                $name,
                $price,
                $category,
                $imagePath,
                $description,
                $players,
                $age,
                $time,
                $stock,
                $id
            ]);
            
            error_log("อัปเดตสินค้า ID: " . $id . " สำเร็จ");
            
            echo json_encode([
                'success' => true,
                'message' => 'แก้ไขสินค้าสำเร็จ',
                'action' => 'update',
                'id' => $id
            ]);
            break;
            
        case 'DELETE':
            // ลบสินค้า (เหมือนเดิม)
            if (!isset($_GET['id'])) {
                throw new Exception('กรุณาระบุรหัสสินค้า');
            }
            
            $stmt = $pdo->prepare("SELECT image FROM products WHERE id = ?");
            $stmt->execute([$_GET['id']]);
            $product = $stmt->fetch(PDO::FETCH_ASSOC);
            
            if ($product && !empty($product['image']) && strpos($product['image'], 'uploads/') === 0) {
                if (file_exists($product['image'])) {
                    unlink($product['image']);
                }
            }
            
            $stmt = $pdo->prepare("DELETE FROM products WHERE id = ?");
            $stmt->execute([$_GET['id']]);
            
            echo json_encode([
                'success' => true,
                'message' => 'ลบสินค้าสำเร็จ'
            ]);
            break;
            
        default:
            throw new Exception('Method not allowed');
    }
    
} catch (Exception $e) {
    error_log("Error: " . $e->getMessage());
    echo json_encode([
        'success' => false,
        'error' => $e->getMessage()
    ]);
}
?>