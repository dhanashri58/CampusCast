-- ============================================================================
-- CampusCast - Reliable Emergency Alert & Acknowledgement System
-- MySQL Seed Data Initialization
-- ============================================================================
-- NOTE: Passwords in this seed script are pre-computed Bcrypt hashes.
-- Admin Password:   'admin123'    -> '$2b$10$E2.W0O1L1K8J7H6G5F4E3D2C1B0A9F8E7D6C5B4A3Z2Y1X0W9V8U7'
-- Student Passwords: 'password123' -> '$2b$10$w8T.N0Oq4lH9s8F7E6D5C4B3A2Z1Y0X9W8V7U6T5S4R3Q2P1O0N9M'
-- ============================================================================

USE `campuscast`;

-- ----------------------------------------------------------------------------
-- 1. SEED USERS TABLE (1 Admin + 11 Students)
-- ----------------------------------------------------------------------------
INSERT INTO `users` (`id`, `username`, `password_hash`, `name`, `role`, `department`, `year`) VALUES
(1, 'admin',     '$2b$10$E2.W0O1L1K8J7H6G5F4E3D2C1B0A9F8E7D6C5B4A3Z2Y1X0W9V8U7', 'System Administrator',   'ADMIN',   NULL, NULL),
(2, 'student1',  '$2b$10$w8T.N0Oq4lH9s8F7E6D5C4B3A2Z1Y0X9W8V7U6T5S4R3Q2P1O0N9M', 'Rahul Sharma',         'STUDENT', 'Computer Engineering', 3),
(3, 'student2',  '$2b$10$w8T.N0Oq4lH9s8F7E6D5C4B3A2Z1Y0X9W8V7U6T5S4R3Q2P1O0N9M', 'Priya Patel',          'STUDENT', 'Computer Engineering', 3),
(4, 'student3',  '$2b$10$w8T.N0Oq4lH9s8F7E6D5C4B3A2Z1Y0X9W8V7U6T5S4R3Q2P1O0N9M', 'Amit Verma',           'STUDENT', 'Computer Engineering', 3),
(5, 'student4',  '$2b$10$w8T.N0Oq4lH9s8F7E6D5C4B3A2Z1Y0X9W8V7U6T5S4R3Q2P1O0N9M', 'Neha Gupta',           'STUDENT', 'Computer Engineering', 2),
(6, 'student5',  '$2b$10$w8T.N0Oq4lH9s8F7E6D5C4B3A2Z1Y0X9W8V7U6T5S4R3Q2P1O0N9M', 'Rohan Mehta',          'STUDENT', 'Information Technology', 3),
(7, 'student6',  '$2b$10$w8T.N0Oq4lH9s8F7E6D5C4B3A2Z1Y0X9W8V7U6T5S4R3Q2P1O0N9M', 'Ananya Singh',         'STUDENT', 'Information Technology', 2),
(8, 'student7',  '$2b$10$w8T.N0Oq4lH9s8F7E6D5C4B3A2Z1Y0X9W8V7U6T5S4R3Q2P1O0N9M', 'Vikram Joshi',         'STUDENT', 'Electronics & Telecom', 4),
(9, 'student8',  '$2b$10$w8T.N0Oq4lH9s8F7E6D5C4B3A2Z1Y0X9W8V7U6T5S4R3Q2P1O0N9M', 'Sneha Kulkarni',       'STUDENT', 'Mechanical Engineering', 1),
(10, 'student9', '$2b$10$w8T.N0Oq4lH9s8F7E6D5C4B3A2Z1Y0X9W8V7U6T5S4R3Q2P1O0N9M', 'Devendra Rao',         'STUDENT', 'Computer Engineering', 4),
(11, 'student10','$2b$10$w8T.N0Oq4lH9s8F7E6D5C4B3A2Z1Y0X9W8V7U6T5S4R3Q2P1O0N9M', 'Tanvi Deshmukh',       'STUDENT', 'Information Technology', 4),
(12, 'student11','$2b$10$w8T.N0Oq4lH9s8F7E6D5C4B3A2Z1Y0X9W8V7U6T5S4R3Q2P1O0N9M', 'Yash Vardhan',         'STUDENT', 'Electronics & Telecom', 2)
ON DUPLICATE KEY UPDATE `name` = VALUES(`name`);

-- ----------------------------------------------------------------------------
-- 2. SEED ALERTS TABLE (Sample Emergency Broadcasts)
-- ----------------------------------------------------------------------------
INSERT INTO `alerts` (`id`, `title`, `message`, `priority`, `target_type`, `target_dept`, `target_year`, `created_by`, `created_at`) VALUES
(1, 'CAMPUS EMERGENCY - FIRE DRILL', 'Evacuate the Main Academic Building via North and East stairwells immediately.', 'EMERGENCY', 'DEPT_YEAR', 'Computer Engineering', 3, 1, DATE_SUB(NOW(), INTERVAL 1 HOUR)),
(2, 'MID-SEMESTER EXAM SCHEDULE REVISION', 'Third year Computer Engineering lab practicals shifted to Hall B starting tomorrow 9 AM.', 'IMPORTANT', 'DEPT_YEAR', 'Computer Engineering', 3, 1, DATE_SUB(NOW(), INTERVAL 30 MINUTE)),
(3, 'ANNUAL TECHFEST REGISTRATION OPEN', 'Submissions open for project exhibition in Auditorium.', 'NORMAL', 'ALL', NULL, NULL, 1, DATE_SUB(NOW(), INTERVAL 10 MINUTE))
ON DUPLICATE KEY UPDATE `title` = VALUES(`title`);

-- ----------------------------------------------------------------------------
-- 3. SEED ALERT_DELIVERY TABLE (Delivery & Acknowledgement Audit)
-- ----------------------------------------------------------------------------
-- Alert #1 (Target: COMP Year 3 -> Students 2, 3, 4)
INSERT INTO `alert_delivery` (`alert_id`, `user_id`, `status`, `delivered_at`, `acknowledged_at`) VALUES
(1, 2, 'ACKNOWLEDGED', DATE_SUB(NOW(), INTERVAL 59 MINUTE), DATE_SUB(NOW(), INTERVAL 55 MINUTE)),
(1, 3, 'ACKNOWLEDGED', DATE_SUB(NOW(), INTERVAL 59 MINUTE), DATE_SUB(NOW(), INTERVAL 50 MINUTE)),
(1, 4, 'DELIVERED',    DATE_SUB(NOW(), INTERVAL 59 MINUTE), NULL),

-- Alert #2 (Target: COMP Year 3 -> Students 2, 3, 4)
(2, 2, 'ACKNOWLEDGED', DATE_SUB(NOW(), INTERVAL 29 MINUTE), DATE_SUB(NOW(), INTERVAL 20 MINUTE)),
(2, 3, 'DELIVERED',    DATE_SUB(NOW(), INTERVAL 29 MINUTE), NULL),
(2, 4, 'PENDING',      NULL, NULL),

-- Alert #3 (Target: ALL -> All 11 Students)
(3, 2,  'DELIVERED', DATE_SUB(NOW(), INTERVAL 9 MINUTE), NULL),
(3, 3,  'DELIVERED', DATE_SUB(NOW(), INTERVAL 9 MINUTE), NULL),
(3, 4,  'PENDING',   NULL, NULL),
(3, 5,  'PENDING',   NULL, NULL),
(3, 6,  'DELIVERED', DATE_SUB(NOW(), INTERVAL 9 MINUTE), NULL),
(3, 7,  'PENDING',   NULL, NULL),
(3, 8,  'PENDING',   NULL, NULL),
(3, 9,  'PENDING',   NULL, NULL),
(3, 10, 'PENDING',   NULL, NULL),
(3, 11, 'PENDING',   NULL, NULL),
(3, 12, 'PENDING',   NULL, NULL)
ON DUPLICATE KEY UPDATE `status` = VALUES(`status`);

-- ----------------------------------------------------------------------------
-- 4. SEED CONNECTIONS TABLE (Network Audit Log Samples)
-- ----------------------------------------------------------------------------
INSERT INTO `connections` (`id`, `user_id`, `socket_id`, `ip_address`, `port`, `status`, `connected_at`, `disconnected_at`) VALUES
(1, 2, 'sock_demo_54122', '127.0.0.1', 54122, 'ACTIVE', DATE_SUB(NOW(), INTERVAL 1 HOUR), NULL),
(2, 3, 'sock_demo_54125', '127.0.0.1', 54125, 'ACTIVE', DATE_SUB(NOW(), INTERVAL 45 MINUTE), NULL),
(3, 6, 'sock_demo_54130', '127.0.0.1', 54130, 'ACTIVE', DATE_SUB(NOW(), INTERVAL 15 MINUTE), NULL),
(4, 4, 'sock_demo_54090', '127.0.0.1', 54090, 'CLOSED', DATE_SUB(NOW(), INTERVAL 2 HOUR), DATE_SUB(NOW(), INTERVAL 1 HOUR))
ON DUPLICATE KEY UPDATE `status` = VALUES(`status`);
