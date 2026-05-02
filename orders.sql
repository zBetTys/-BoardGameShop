-- phpMyAdmin SQL Dump
-- version 5.2.1
-- https://www.phpmyadmin.net/
--
-- Host: 127.0.0.1
-- Generation Time: Mar 03, 2026 at 04:39 AM
-- Server version: 10.4.32-MariaDB
-- PHP Version: 8.0.30

SET SQL_MODE = "NO_AUTO_VALUE_ON_ZERO";
START TRANSACTION;
SET time_zone = "+00:00";


/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!40101 SET NAMES utf8mb4 */;

--
-- Database: `boardgame_shop`
--

-- --------------------------------------------------------

--
-- Table structure for table `orders`
--

CREATE TABLE `orders` (
  `id` int(11) NOT NULL,
  `firstname` varchar(100) NOT NULL,
  `lastname` varchar(100) NOT NULL,
  `address` text NOT NULL,
  `phone` varchar(10) NOT NULL,
  `email` varchar(100) NOT NULL,
  `products` text NOT NULL,
  `total_amount` decimal(10,2) NOT NULL,
  `slip_path` varchar(255) NOT NULL,
  `order_date` datetime NOT NULL,
  `confirmed_date` datetime DEFAULT NULL,
  `status` enum('pending','paid','shipped','cancelled') DEFAULT 'pending',
  `note` text DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `orders`
--

INSERT INTO `orders` (`id`, `firstname`, `lastname`, `address`, `phone`, `email`, `products`, `total_amount`, `slip_path`, `order_date`, `confirmed_date`, `status`, `note`) VALUES
(1, 'ธราดร สุวรรณแสง', 'ธราดร สุวรรณแสง', '1/2\r\nห้อง', '0954311178', 'tadadnarak@gmail.com', '[{\"id\":2,\"name\":\"Ticket to Ride - ทิกเก็ตทูไรด์\",\"price\":1890,\"category\":\"เกมวางแผน\",\"image\":\"https:\\/\\/images.unsplash.com\\/photo-1546456073-6712f79251bb?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80\",\"description\":\"เกมสร้างเส้นทางรถไฟข้ามทวีป ผู้เล่นต้องสะสมการ์ดรถไฟและเชื่อมต่อเมืองต่างๆ ให้สำเร็จ\",\"players\":\"2-5 คน\",\"age\":\"8+ ปี\",\"time\":\"30-60 นาที\",\"quantity\":1}]', 1890.00, 'uploads/slips/20260302_122845_69a5746d3c4a9.png', '2026-03-02 18:28:45', NULL, 'paid', ''),
(2, 'ธราดร สุวรรณแสง', 'ธราดร สุวรรณแสง', 'หหห', '0954311178', 'tadadnarak@gmail.com', '[{\"id\":1,\"name\":\"Catan - ผู้ตั้งถิ่นฐานแห่งคาทาน\",\"price\":1290,\"category\":\"เกมวางแผน\",\"image\":\"https:\\/\\/images.unsplash.com\\/photo-1606503153255-59aa8c4b3f57?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80\",\"description\":\"เกมกระดานยอดนิยมระดับโลก ผู้เล่นจะได้สร้างถิ่นฐาน แลกเปลี่ยนทรัพยากร และขยายอาณาจักรของตนบนเกาะคาทาน\",\"players\":\"3-4 คน\",\"age\":\"10+ ปี\",\"time\":\"60-90 นาที\",\"quantity\":1}]', 1290.00, 'uploads/slips/20260302_125155_69a579db6473b.jpg', '2026-03-02 18:51:55', NULL, 'paid', ''),
(3, 'ธราดร สุวรรณแสง', 'ธราดร สุวรรณแสง', '1/2\r\nห้อง', '0954311178', 'tadadnarak@gmail.com', '[{\"id\":1,\"name\":\"Catan - ผู้ตั้งถิ่นฐานแห่งคาทาน\",\"price\":1290,\"category\":\"เกมวางแผน\",\"image\":\"https:\\/\\/images.unsplash.com\\/photo-1606503153255-59aa8c4b3f57?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80\",\"description\":\"เกมกระดานยอดนิยมระดับโลก ผู้เล่นจะได้สร้างถิ่นฐาน แลกเปลี่ยนทรัพยากร และขยายอาณาจักรของตนบนเกาะคาทาน\",\"players\":\"3-4 คน\",\"age\":\"10+ ปี\",\"time\":\"60-90 นาที\",\"quantity\":1}]', 1290.00, 'uploads/slips/20260302_130327_69a57c8fd9a3a.png', '2026-03-02 19:03:27', NULL, '', '');

--
-- Indexes for dumped tables
--

--
-- Indexes for table `orders`
--
ALTER TABLE `orders`
  ADD PRIMARY KEY (`id`),
  ADD KEY `idx_phone` (`phone`),
  ADD KEY `idx_email` (`email`),
  ADD KEY `idx_status` (`status`),
  ADD KEY `idx_order_date` (`order_date`);

--
-- AUTO_INCREMENT for dumped tables
--

--
-- AUTO_INCREMENT for table `orders`
--
ALTER TABLE `orders`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=4;
COMMIT;

/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
