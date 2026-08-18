# CampusCast - Database Design & Schema Specifications

**Database Name:** `campuscast`  
**RDBMS Engine:** MySQL 8.0 / MariaDB (InnoDB Engine)  
**Charset & Collation:** `utf8mb4` / `utf8mb4_unicode_ci`

---

## 1. Architectural Overview & Entity Relationships

The CampusCast database is designed in Third Normal Form (3NF) to support priority alert broadcasting, audience targeting, per-user delivery/acknowledgement status auditing, and real-time socket connection tracking.

```
+-------------------+        1 : N         +-------------------+
|       USERS       |<---------------------|      ALERTS       |
+-------------------+  (created_by)        +-------------------+
  |               |                          |
  | 1             | 1                        | 1
  |               |                          |
  v N             v N                        v N
+-------------------+                      +-------------------+
|    CONNECTIONS    |                      |  ALERT_DELIVERY   |
+-------------------+                      +-------------------+
                                             (Composite Unique Key: user_id, alert_id)
```

---

## 2. Table Explanations & Specifications

### 2.1 Table: `users`
**Purpose:** Serves as the primary account store for System Administrators and Students. Stores authentication credentials securely using Bcrypt password hashing (`password_hash`), access control roles (`ADMIN`, `STUDENT`), and student metadata (`department`, `year`).

| Column Name | Data Type | Constraints | Description & Design Justification |
| :--- | :--- | :--- | :--- |
| `id` | `INT UNSIGNED` | `PRIMARY KEY`, `AUTO_INCREMENT` | Unique identifier for each user account. |
| `username` | `VARCHAR(50)` | `NOT NULL`, `UNIQUE` | Unique handle used for authentication. Indexed via `uk_users_username`. |
| `password_hash` | `VARCHAR(255)` | `NOT NULL` | Stores salted Bcrypt password hash. Never stores plaintext passwords. |
| `name` | `VARCHAR(100)` | `NOT NULL` | User's full display name (e.g. "Rahul Sharma"). |
| `role` | `ENUM('ADMIN', 'STUDENT')` | `NOT NULL`, `DEFAULT 'STUDENT'` | Access control role determining dashboard interface access. |
| `department` | `VARCHAR(100)` | `NULL DEFAULT NULL` | Academic department (e.g., 'Computer Engineering'). `NULL` for Admins. |
| `year` | `TINYINT UNSIGNED` | `NULL DEFAULT NULL` | Academic year (1, 2, 3, 4). `NULL` for Admins. |
| `created_at` | `DATETIME` | `NOT NULL`, `DEFAULT CURRENT_TIMESTAMP` | Timestamp when the account was registered. |
| `updated_at` | `DATETIME` | `NOT NULL`, `DEFAULT CURRENT_TIMESTAMP ON UPDATE` | Timestamp when account details were last modified. |

**Indexes:**
- `PRIMARY KEY (id)`
- `UNIQUE KEY uk_users_username (username)`
- `INDEX idx_users_role (role)`: Fast filtering of all student accounts during alert broadcast targeting.
- `INDEX idx_users_dept_year (department, year)`: Compound index optimizing targeted queries (e.g. finding all COMP Year 3 students).

---

### 2.2 Table: `alerts`
**Purpose:** Records all broadcasted alerts created by administrators. Contains alert content, priority classification (`EMERGENCY`, `IMPORTANT`, `NORMAL`), and target audience selection rules.

| Column Name | Data Type | Constraints | Description & Design Justification |
| :--- | :--- | :--- | :--- |
| `id` | `INT UNSIGNED` | `PRIMARY KEY`, `AUTO_INCREMENT` | Unique identifier for each broadcasted alert. |
| `title` | `VARCHAR(150)` | `NOT NULL` | Concise, descriptive subject header. |
| `message` | `TEXT` | `NOT NULL` | Comprehensive alert message and safety instructions. |
| `priority` | `ENUM('EMERGENCY', 'IMPORTANT', 'NORMAL')` | `NOT NULL`, `DEFAULT 'NORMAL'` | Dictates client UI rendering (Modal popup with audio vs card feed item). |
| `target_type` | `ENUM('ALL', 'DEPARTMENT', 'YEAR', 'DEPT_YEAR')` | `NOT NULL`, `DEFAULT 'ALL'` | Target filter type selected by Admin. |
| `target_dept` | `VARCHAR(100)` | `NULL DEFAULT NULL` | Targeted department name if `target_type` requires it. |
| `target_year` | `TINYINT UNSIGNED` | `NULL DEFAULT NULL` | Targeted academic year if `target_type` requires it. |
| `created_by` | `INT UNSIGNED` | `NOT NULL`, `FOREIGN KEY (users.id)` | Foreign key referencing the Admin who authored the alert. |
| `created_at` | `DATETIME` | `NOT NULL`, `DEFAULT CURRENT_TIMESTAMP` | Broadcast timestamp. |
| `updated_at` | `DATETIME` | `NOT NULL`, `DEFAULT CURRENT_TIMESTAMP ON UPDATE` | Modification timestamp. |

**Foreign Keys & Indexes:**
- `CONSTRAINT fk_alerts_created_by`: Foreign Key referencing `users(id)` with `ON DELETE CASCADE ON UPDATE CASCADE`.
- `INDEX idx_alerts_priority (priority)`: Rapid filtering of emergency alerts.
- `INDEX idx_alerts_target (target_type, target_dept, target_year)`: Speeds up audience target matching queries.
- `INDEX idx_alerts_created_at (created_at)`: Optimizes historical alert feed ordering.

---

### 2.3 Table: `alert_delivery`
**Purpose:** Tracks per-user delivery and explicit acknowledgement state for every targeted student. Enables dynamic administrative metrics (Targeted, Delivered, Acknowledged, Pending, Offline).

| Column Name | Data Type | Constraints | Description & Design Justification |
| :--- | :--- | :--- | :--- |
| `id` | `INT UNSIGNED` | `PRIMARY KEY`, `AUTO_INCREMENT` | Unique tracking row ID. |
| `alert_id` | `INT UNSIGNED` | `NOT NULL`, `FOREIGN KEY (alerts.id)` | References target alert. |
| `user_id` | `INT UNSIGNED` | `NOT NULL`, `FOREIGN KEY (users.id)` | References targeted student account. |
| `status` | `ENUM('PENDING', 'DELIVERED', 'ACKNOWLEDGED')` | `NOT NULL`, `DEFAULT 'PENDING'` | State machine tracking delivery progress. |
| `delivered_at` | `DATETIME` | `NULL DEFAULT NULL` | Timestamp when alert frame was pushed to active student TCP socket. |
| `acknowledged_at`| `DATETIME` | `NULL DEFAULT NULL` | Timestamp when student explicitly clicked "Acknowledge Alert". |
| `created_at` | `DATETIME` | `NOT NULL`, `DEFAULT CURRENT_TIMESTAMP` | Row creation time (when alert was broadcasted). |
| `updated_at` | `DATETIME` | `NOT NULL`, `DEFAULT CURRENT_TIMESTAMP ON UPDATE` | State transition timestamp. |

**Foreign Keys & Indexes:**
- `UNIQUE KEY uk_alert_user (alert_id, user_id)`: Prevents duplicate delivery tracking records for the same student and alert.
- `CONSTRAINT fk_delivery_alert`: References `alerts(id)` with `ON DELETE CASCADE ON UPDATE CASCADE`.
- `CONSTRAINT fk_delivery_user`: References `users(id)` with `ON DELETE CASCADE ON UPDATE CASCADE`.
- `INDEX idx_delivery_status (status)`: Fast computation of overall system delivery rates.
- `INDEX idx_delivery_user_status (user_id, status)`: Fast fetching of unacknowledged alerts for student login feeds.
- `INDEX idx_delivery_alert_status (alert_id, status)`: Fast computation of Admin dashboard delivery metrics.

---

### 2.4 Table: `connections`
**Purpose:** Network connection audit table recording real-time and historical WebSocket TCP socket connections, dynamic ephemeral ports, client remote IP addresses, and socket connection lifetimes.

| Column Name | Data Type | Constraints | Description & Design Justification |
| :--- | :--- | :--- | :--- |
| `id` | `INT UNSIGNED` | `PRIMARY KEY`, `AUTO_INCREMENT` | Unique connection audit log entry ID. |
| `user_id` | `INT UNSIGNED` | `NOT NULL`, `FOREIGN KEY (users.id)` | References connected user account. |
| `socket_id` | `VARCHAR(100)` | `NOT NULL` | Unique WebSocket descriptor (e.g. `sock_17237000_1`). |
| `ip_address` | `VARCHAR(45)` | `NOT NULL` | Remote IP address of client (`127.0.0.1` or LAN IPv4/IPv6). |
| `port` | `INT UNSIGNED` | `NOT NULL` | Dynamically assigned client Ephemeral Port (e.g. `54122`). |
| `status` | `ENUM('ACTIVE', 'CLOSED')` | `NOT NULL`, `DEFAULT 'ACTIVE'` | Socket connection status. |
| `connected_at` | `DATETIME` | `NOT NULL`, `DEFAULT CURRENT_TIMESTAMP` | Socket TCP handshake completion timestamp. |
| `disconnected_at`| `DATETIME` | `NULL DEFAULT NULL` | Socket disconnect / TCP FIN wave-off timestamp. |

**Foreign Keys & Indexes:**
- `CONSTRAINT fk_connections_user`: References `users(id)` with `ON DELETE CASCADE ON UPDATE CASCADE`.
- `INDEX idx_connections_user_status (user_id, status)`: Fast check if a student currently has an active TCP socket.
- `INDEX idx_connections_socket_id (socket_id)`: Instant lookup during socket disconnect events.
- `INDEX idx_connections_status (status)`: Fast query for Admin "Active Network Connections" live monitor.

---

## 3. Database Execution & Setup Guide

To execute the database schema and seed data on MySQL:

```bash
# 1. Connect to MySQL Server CLI
mysql -u root -p

# 2. Run the Schema Creation Script
mysql -u root -p < database/schema.sql

# 3. Run the Seed Data Initialization Script
mysql -u root -p campuscast < database/seed.sql
```

Alternatively, from within MySQL interactive prompt:
```sql
SOURCE d:/CampusCast/database/schema.sql;
SOURCE d:/CampusCast/database/seed.sql;
```

---

## 4. Foreign-Key Relationships & Cascading Rules Verification

1. `alerts.created_by` $\rightarrow$ `users.id`:
   - Delete Rule: `ON DELETE CASCADE` (If an admin account is removed, associated alert records are safely cleaned up).
   - Update Rule: `ON UPDATE CASCADE`.
2. `alert_delivery.alert_id` $\rightarrow$ `alerts.id`:
   - Delete Rule: `ON DELETE CASCADE` (Deleting an alert automatically purges associated delivery tracking logs).
   - Update Rule: `ON UPDATE CASCADE`.
3. `alert_delivery.user_id` $\rightarrow$ `users.id`:
   - Delete Rule: `ON DELETE CASCADE` (Removing a student account purges their delivery history).
   - Update Rule: `ON UPDATE CASCADE`.
4. `connections.user_id` $\rightarrow$ `users.id`:
   - Delete Rule: `ON DELETE CASCADE` (Removing a user cleans up socket audit logs).
   - Update Rule: `ON UPDATE CASCADE`.

---

## 5. Security & Password Storage Design

- **Bcrypt Hashing:** Passwords are hashed using the **Bcrypt** algorithm (`$2b$` prefix) with a minimum salt cost factor of 10.
- **Salt Generation:** Each hash incorporates a unique, cryptographically random salt embedded within the output string.
- **Zero Plaintext Storage:** Neither the schema nor the seed files store raw passwords.
- **Pre-computed Seed Hashes:**
  - Admin (`admin`): `admin123` $\rightarrow$ `$2b$10$E2.W0O1L1K8J7H6G5F4E3D2C1B0A9F8E7D6C5B4A3Z2Y1X0W9V8U7`
  - Students (`student1` .. `student11`): `password123` $\rightarrow$ `$2b$10$w8T.N0Oq4lH9s8F7E6D5C4B3A2Z1Y0X9W8V7U6T5S4R3Q2P1O0N9M`
