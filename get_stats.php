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
    
    // Get total orders
    $stmt = $pdo->query("SELECT COUNT(*) as total FROM orders");
    $totalOrders = $stmt->fetch(PDO::FETCH_ASSOC)['total'];
    
    // Get pending orders
    $stmt = $pdo->query("SELECT COUNT(*) as total FROM orders WHERE status = 'pending'");
    $pendingOrders = $stmt->fetch(PDO::FETCH_ASSOC)['total'];
    
    // Get paid orders
    $stmt = $pdo->query("SELECT COUNT(*) as total FROM orders WHERE status = 'paid'");
    $paidOrders = $stmt->fetch(PDO::FETCH_ASSOC)['total'];
    
    // Get total revenue (from paid orders only)
    $stmt = $pdo->query("SELECT SUM(total_amount) as total FROM orders WHERE status = 'paid'");
    $totalRevenue = $stmt->fetch(PDO::FETCH_ASSOC)['total'] ?? 0;
    
    echo json_encode([
        'success' => true,
        'total_orders' => (int)$totalOrders,
        'pending_orders' => (int)$pendingOrders,
        'paid_orders' => (int)$paidOrders,
        'total_revenue' => (float)$totalRevenue
    ]);
    
} catch (Exception $e) {
    echo json_encode([
        'success' => false,
        'error' => $e->getMessage()
    ]);
}
?>