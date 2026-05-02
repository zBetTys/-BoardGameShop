<?php
header('Content-Type: application/json');

// Database configuration
$host = 'localhost';
$dbname = 'boardgame_shop';
$username = 'root';
$password = '';

try {
    $pdo = new PDO("mysql:host=$host;dbname=$dbname;charset=utf8mb4", $username, $password);
    $pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
    
    // Get unique customers with their order history
    $sql = "SELECT 
                firstname,
                lastname,
                phone,
                email,
                address,
                COUNT(*) as order_count,
                SUM(total_amount) as total_spent,
                MAX(order_date) as last_order
            FROM orders 
            GROUP BY email 
            ORDER BY last_order DESC";
    
    $stmt = $pdo->query($sql);
    $customers = $stmt->fetchAll(PDO::FETCH_ASSOC);
    
    echo json_encode([
        'success' => true,
        'customers' => $customers
    ]);
    
} catch (Exception $e) {
    echo json_encode([
        'success' => false,
        'error' => $e->getMessage()
    ]);
}
?>