# CampusCast 📢
### Reliable Network-Based Emergency Alert & Acknowledgement System

[![Node.js](https://img.shields.io/badge/Node.js-v18%2B-339933?logo=node.js)](https://nodejs.org/)
[![React](https://img.shields.io/badge/React-18.3-61DAFB?logo=react)](https://react.dev/)
[![Vite](https://img.shields.io/badge/Vite-5.2-646CFF?logo=vite)](https://vitejs.dev/)
[![MySQL](https://img.shields.io/badge/MySQL-8.0%20(InnoDB)-4479A1?logo=mysql)](https://www.mysql.com/)
[![WebSocket](https://img.shields.io/badge/Protocol-RFC%206455%20WebSocket%20over%20TCP-FF6600)](https://datatracker.ietf.org/doc/html/rfc6455)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind-3.4-38B2AC?logo=tailwind-css)](https://tailwindcss.com/)
[![License](https://img.shields.io/badge/License-MIT-green.svg)](LICENSE)

> **Computer Networks (CNT) Capstone Project**  
> A high-performance, three-tier web application built to demonstrate fundamental Computer Networks principles: **reliable Layer 4 TCP transport**, **RFC 6455 WebSocket framing**, **socket 4-tuple multiplexing**, and **explicit Layer 7 Application Acknowledgements** during campus emergencies.

---

## 📌 Table of Contents
1. [The Problem & The Solution](#-the-problem--the-solution)
2. [Key System Features](#-key-system-features)
3. [System Architecture](#-system-architecture)
4. [Computer Networks (CNT) Concepts Implemented](#-computer-networks-cnt-concepts-implemented)
5. [Technology Stack](#-technology-stack)
6. [Database Design & Schema](#-database-design--schema)
7. [Installation & Setup](#-installation--setup)
8. [Live Demonstration Guide](#-live-demonstration-guide)
9. [Wireshark Packet Analysis Proof](#-wireshark-packet-analysis-proof)
10. [REST API Documentation](#-rest-api-documentation)
11. [Project Directory Structure](#-project-directory-structure)
12. [Frequently Asked Viva Questions](#-frequently-asked-viva-questions)

---

## 🚨 The Problem & The Solution

### The Problem with Traditional Channels
* **Public Address (PA) Loudspeakers:** Cause campus-wide panic and cannot selectively notify a single lab or department without disrupting thousands of unaffected students.
* **Bulk Emails:** Passive pull mechanism. Emails sit unread in inboxes for hours during lab sessions, with zero delivery verification.
* **Notice Boards:** Zero reach during rapid, real-time life-safety emergencies (chemical spill, electrical fire, immediate exam room relocation).
* **No Human Accountability:** Campus administrators cannot verify who actually read safety instructions and who remains trapped inside.

### The CampusCast Solution
CampusCast pairs a stateless **HTTP/REST Control Plane** with an active, persistent **RFC 6455 WebSocket over TCP Data Plane**:
1. Administrators dispatch priority alerts with fine-grained audience filters (`ALL`, `DEPARTMENT`, `YEAR`, `DEPT_YEAR`).
2. The server pushes framed alert packets over persistent TCP streams directly to targeted student browser windows in **under 100 milliseconds**.
3. A high-priority **Red Emergency Modal Overlay** takes over the student screen, presenting clear evacuation directives.
4. Students must click **"I Acknowledge This Emergency Alert"**, sending an application-level acknowledgement that recalculates delivery metrics on the Admin Command Console in real time without page refreshes.

---

## ⚡ Key System Features

* **Sub-100ms Push Broadcast:** Replaces continuous HTTP polling (`setInterval`) with persistent full-duplex TCP streams, reducing server load and network bandwidth by >90%.
* **Granular Multicast Targeting:** Filter recipients by `ALL`, `DEPARTMENT`, `YEAR`, or `DEPT_YEAR` (e.g., Computer Engineering, Year 3).
* **Layer 7 Application Acknowledgement:** Distinguishes between automated OS-level Layer 4 TCP ACKs and verified human user comprehension.
* **Live Network Telemetry & Ephemeral Port Tracker:** Logs dynamic client ephemeral ports (e.g. `:51188`), client IP addresses, socket descriptors, and active/closed states.
* **Offline Queuing & Delivery Guarantee:** When an offline student reconnects, the server automatically queries pending alerts and pushes them immediately, transitioning status from `PENDING` to `DELIVERED`.
* **Zero-Dependency Micro-Framework (`expressLite.js`):** Custom-built HTTP router, middleware chain, and body parser in pure Node.js.
* **Resilient Dual Database Engine:** Native MySQL 8.0 connection pool with an automatic fallback to an in-memory structured data engine (`db.js`) ensuring zero downtime during evaluations.
* **Timing-Attack Resistant Authentication:** Password verification executes constant-time Bcrypt comparisons against dummy hashes to eliminate username enumeration.

---

## 🏗️ System Architecture

CampusCast follows a **Three-Tier Web Architecture** operating over dual communication planes:

```mermaid
flowchart TD
    subgraph Presentation_Tier ["Presentation Tier (Frontend - React 18 + Vite)"]
        A1["Admin Command Console\n(/admin, /admin/create-alert)"]
        A2["Student Alert Terminal\n(/student, EmergencyModal)"]
        S_CTX["SocketContext & AuthContext"]
    end

    subgraph Transport_Plane ["Dual Network Transport Planes"]
        CP["Control Plane:\nHTTP/1.1 REST (JSON)"]
        DP["Data Plane:\nRFC 6455 WebSocket over TCP Stream (:5000)"]
    end

    subgraph Application_Tier ["Application Tier (Node.js Server :5000)"]
        EL["expressLite Router\n(auth, users, alerts, connections)"]
        MW["authMiddleware\n(HMAC-SHA256 JWT & RBAC)"]
        SM["SocketManager Engine\n(Socket Registry, XOR Unmasking, Ephemeral Ports)"]
        AS["AlertService & Delivery Pipeline"]
    end

    subgraph Data_Tier ["Data Tier (Database Layer)"]
        POOL["MySQL Connection Pool\n(mysql2/promise)"]
        FALLBACK["In-Memory Resilient Engine\n(db.js fallbackStore)"]
        DB[("MySQL Database\n(users, alerts, alert_delivery, connections)")]
    end

    A1 -->|REST Operations| CP
    A2 -->|Ack Submissions| CP
    A1 <-->|Persistent WS Stream| DP
    A2 <-->|Persistent WS Stream| DP

    CP --> EL
    EL --> MW
    MW --> AS
    DP <--> SM
    AS <--> SM

    AS --> POOL
    POOL -.->|MySQL Active| DB
    POOL -.->|MySQL Inactive| FALLBACK
```

### Control Plane vs Data Plane
| Feature | Control Plane (HTTP / REST) | Data Plane (WebSocket over TCP) |
| :--- | :--- | :--- |
| **Protocol** | HTTP/1.1 (JSON over short-lived TCP) | RFC 6455 WebSocket (Framed over persistent TCP) |
| **Port** | `http://localhost:5000/api` | `ws://localhost:5000` |
| **Direction** | Half-Duplex (Client Request ➔ Server Response) | Full-Duplex (Bidirectional asynchronous push) |
| **Primary Use** | User login, fetching past history, connection logs | Sub-100ms emergency broadcasts, instant acks |
| **Overhead** | ~800 bytes per request (HTTP headers) | 2–10 bytes framing overhead per packet |

---

## 📡 Computer Networks (CNT) Concepts Implemented

1. **Layer 4 TCP 3-Way Handshake:** Connection initialization using `SYN` ➔ `SYN, ACK` ➔ `ACK` segments.
2. **Ephemeral Port Allocation:** The client operating system assigns dynamic temporary port numbers (e.g. `53583`, `51188`) to each browser tab.
3. **Socket 4-Tuple Multiplexing:** Identifying concurrent client instances using:
   $$\text{Socket Key} = (\text{Source IP}, \text{Source Port}, \text{Destination IP}, \text{Destination Port})$$
4. **RFC 6455 Protocol Upgrade:** Switching from HTTP/1.1 to WebSocket via `HTTP 101 Switching Protocols` using SHA-1 hash concatenation with GUID `258EAFA5-E914-47DA-95CA-C5AB0DC85B11`.
5. **Frame Structure & XOR Masking:** Decoding client frames using bitwise cyclic XOR:
   $$\text{DecodedByte}[i] = \text{Payload}[i] \oplus \text{MaskKey}[i \pmod 4]$$
6. **Layer 4 TCP ACK vs Layer 7 Application ACK:** Differentiating between OS network stack buffer arrival and explicit user acknowledgment.
7. **TCP Connection Teardown:** Graceful 4-way termination with TCP `FIN, ACK` control segments upon tab closure.

---

## 💻 Technology Stack

| Component | Technology | Version | Purpose in Project |
| :--- | :--- | :--- | :--- |
| **Frontend Framework** | React.js | `18.3.1` | Single Page Application with fine-grained UI reactivity |
| **Frontend Build Tool** | Vite | `5.2.11` | Instant Hot Module Replacement (HMR) and optimized build |
| **Styling** | Tailwind CSS | `3.4.19` | Dark mode, responsive design, emergency red pulse effects |
| **Icons** | Lucide React | `0.395.0` | Clean vector UI indicators for status and priority |
| **Backend Runtime** | Node.js | `v18+` | Event-driven, non-blocking I/O event loop |
| **HTTP Framework** | Custom `expressLite.js` | Built-in | Micro-router, path parameter parser (`:id`), and CORS handler |
| **Real-Time Engine** | Native RFC 6455 WebSocket | Built-in | TCP stream handling, frame decoding/encoding, client registry |
| **Database** | MySQL Server | `8.0` | ACID-compliant relational data store using InnoDB engine |
| **Database Driver** | `mysql2/promise` | `3.9.7` | Parameterized SQL query execution and connection pooling |
| **Password Security** | Bcrypt | `6.0.0` | Salted password hashing (cost factor: 10) |
| **Token Security** | Custom HMAC-SHA256 JWT | Built-in | Stateless cryptographically signed 24-hour tokens |

---

## 🗄️ Database Design & Schema

```mermaid
erDiagram
    USERS ||--o{ ALERTS : "creates"
    USERS ||--o{ ALERT_DELIVERY : "receives"
    USERS ||--o{ CONNECTIONS : "opens"
    ALERTS ||--o{ ALERT_DELIVERY : "targets"

    USERS {
        int id PK
        varchar username UK
        varchar password_hash
        varchar name
        enum role
        varchar department
        tinyint year
        datetime created_at
    }

    ALERTS {
        int id PK
        varchar title
        text message
        enum priority
        enum target_type
        varchar target_dept
        tinyint target_year
        int created_by FK
        datetime created_at
    }

    ALERT_DELIVERY {
        int id PK
        int alert_id FK
        int user_id FK
        enum status
        datetime delivered_at
        datetime acknowledged_at
        datetime created_at
    }

    CONNECTIONS {
        int id PK
        int user_id FK
        varchar socket_id
        varchar ip_address
        int port
        enum status
        datetime connected_at
        datetime disconnected_at
    }
```

### Table Breakdown
* **`users`:** Stores accounts for Administrators and Students, academic branch (`department`), semester/year (`year`), and password hashes.
* **`alerts`:** Stores broadcasted alerts, priority levels (`EMERGENCY`, `IMPORTANT`, `NORMAL`), and targeting rules (`ALL`, `DEPARTMENT`, `YEAR`, `DEPT_YEAR`).
* **`alert_delivery`:** Tracks per-student state transitions (`PENDING` ➔ `DELIVERED` ➔ `ACKNOWLEDGED`) with timestamps.
* **`connections`:** Audit log capturing remote client IP addresses, dynamic ephemeral ports, socket IDs, and connection lifecycle (`ACTIVE` / `CLOSED`).

---

## 🚀 Installation & Setup

### Prerequisites
* [Node.js](https://nodejs.org/) (v18.x or higher)
* [MySQL Server](https://www.mysql.com/) (Optional — system automatically engages in-memory store if MySQL is not running)
* [Git](https://git-scm.com/)

### Step 1: Clone the Repository
```bash
git clone https://github.com/dhanashri58/CampusCast.git
cd CampusCast
```

### Step 2: Start Backend Server
```bash
cd server
npm install
node server.js
```
* Backend runs at: `http://localhost:5000`
* WebSocket endpoint: `ws://localhost:5000`

### Step 3: Start Frontend Client (In a new terminal)
```bash
cd client
npm install
npm run dev
```
* Frontend runs at: `http://localhost:5173`

---

## 🔑 Default Credentials (Seed Data)

| Role | Username | Password | Department | Academic Year |
| :--- | :--- | :--- | :--- | :--- |
| **Admin** | `admin` | `admin123` | N/A (System Administrator) | N/A |
| **Student 1** | `student1` | `password123` | Computer Engineering | Year 3 |
| **Student 2** | `student2` | `password123` | Computer Engineering | Year 3 |
| **Student 3** | `student3` | `password123` | Computer Engineering | Year 3 |
| **Student 4** | `student4` | `password123` | Computer Engineering | Year 2 |
| **Student 5** | `student5` | `password123` | Information Technology | Year 3 |

---

## 🎯 Live Demonstration Guide

To demonstrate the system in under 5 minutes:

1. **Open 2 Browser Windows Side-by-Side:**
   * **Left Window:** Login as Admin (`admin` / `admin123`).
   * **Right Window:** Login as Student (`student1` / `password123`).
2. **Inspect Active Sockets:** In the Admin Window, open **Network Connections**. Notice that the student's dynamic ephemeral port (e.g. `:51188`) and socket ID are visible.
3. **Dispatch Targeted Alert:** Go to **Create Alert**, type *"FIRE ALARM - EVACUATE BUILDING"*, set `Priority: EMERGENCY` and `Target: DEPT_YEAR` (Computer Engineering, Year 3). Click **Broadcast Alert**.
4. **Observe Zero-Latency Delivery:** The student window instantly renders a full-screen **Red Emergency Modal Overlay** without page reload.
5. **Observe Verified Acknowledgement:** The student clicks **"I ACKNOWLEDGE THIS EMERGENCY ALERT"**. The modal dismisses, and the Admin Command Console progress bar immediately updates from `0%` to `33% (1/3 Acked)`.

---

## 🔍 Wireshark Packet Analysis Proof

To inspect real network traffic during evaluation, apply display filter:
```text
tcp.port == 5000
```
or to isolate WebSocket events:
```text
http.response.code == 101 || websocket
```

### 1. TCP 3-Way Handshake & Login (Control Plane)
* `[SYN]` from client ephemeral port (e.g. `53583`) to server port `5000`.
* `[SYN, ACK]` from server `5000` to `53583`.
* `[ACK]` from client `53583` to `5000`.
* Followed by `POST /api/auth/login HTTP/1.1` carrying JSON credentials.

### 2. HTTP 101 Switching Protocols (RFC 6455 Upgrade)
* Client sends HTTP GET with `Upgrade: websocket` and `Connection: Upgrade`.
* Server returns `HTTP/1.1 101 Switching Protocols` with the calculated `Sec-WebSocket-Accept` cryptographic key.

### 3. WebSocket Data Framing (Data Plane)
* Packet protocol changes to `WebSocket`.
* Frame header displays `Opcode: 0x1 (Text Frame)` with `Fin: True`.
* ASCII packet dump displays the raw structured JSON payload:
  ```json
  {"type":"NEW_ALERT","title":"FIRE ALARM - EVACUATE BUILDING","priority":"EMERGENCY"}
  ```

---

## 📡 REST API Documentation

| Method | Endpoint | Access Role | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/auth/login` | Public | Authenticates credentials and returns signed JWT token |
| `GET` | `/api/users` | Authenticated | Lists users with optional branch/year query filtering |
| `GET` | `/api/users/online` | Authenticated | Fetches list of active online users and socket metadata |
| `POST` | `/api/alerts` | Admin Only | Inserts alert into DB and pushes over active WebSocket sockets |
| `GET` | `/api/alerts` | Authenticated | Returns alert feed (delivery status for students, metrics for admins) |
| `GET` | `/api/alerts/:id` | Authenticated | Fetches details for a single targeted alert |
| `POST` | `/api/alerts/:id/ack` | Student Only | Explicitly acknowledges alert and updates delivery table |
| `GET` | `/api/alerts/:id/status`| Admin Only | Granular audit breakdown (Targeted, Delivered, Acked, Pending) |
| `GET` | `/api/connections` | Admin Only | Historical and active TCP socket connection audit logs |
| `GET` | `/api/health` | Public | System status, uptime, and database engine mode indicator |

---

## 📂 Project Directory Structure

```
CampusCast/
├── README.md                  # Complete project documentation
├── .gitignore                 # Excludes node_modules, dist, and environment files
├── database/
│   ├── schema.sql             # MySQL InnoDB DDL (users, alerts, alert_delivery, connections)
│   └── seed.sql               # Initial database seed (1 Admin, 11 Students, sample alerts)
├── client/
│   ├── index.html             # React entrypoint
│   ├── package.json           # React, Vite, Tailwind dependencies
│   ├── tailwind.config.js     # Tailwind CSS theme configuration
│   ├── postcss.config.js      # PostCSS plugins
│   └── src/
│       ├── App.jsx            # Application router and protected routes
│       ├── index.css          # Glassmorphism, animations, and modal styling
│       ├── components/        # EmergencyModal, Navbar, Sidebar, StatusBadge, UI buttons
│       ├── context/           # AuthContext (JWT) and SocketContext (WebSocket stream)
│       ├── services/          # api.js (Axios REST) and socket.js (CampusSocket client)
│       └── pages/
│           ├── LoginPage.jsx
│           ├── admin/         # AdminDashboard, CreateAlert, AlertHistory, ConnectionsPage
│           └── student/       # StudentDashboard, StudentActiveAlerts, StudentProfile
└── server/
    ├── server.js              # HTTP server entrypoint and port 5000 binding
    ├── package.json           # Node dependencies (bcrypt, mysql2, ws)
    ├── .env                   # Database credentials, port, and JWT secret
    ├── config/
    │   ├── expressLite.js     # Zero-dependency custom Express micro-framework
    │   └── db.js              # MySQL connection pool + in-memory resilient fallback
    ├── middleware/
    │   ├── authMiddleware.js  # HMAC-SHA256 JWT validation & requireRole guard
    │   └── errorHandler.js    # 404 and 500 JSON error handlers
    ├── routes/                # REST endpoints (auth, users, alerts, connections)
    ├── controllers/           # Request/response controllers
    ├── services/              # Business logic, query filters, and bcrypt hashing
    └── websocket/
        └── socketManager.js   # RFC 6455 engine, TCP upgrade handler, XOR unmasking
```

---

## ❓ Frequently Asked Viva Questions

#### Q1: Why not use simple HTTP REST polling instead of WebSockets?
* **Answer:** HTTP is a client-initiated, half-duplex protocol. Server push is impossible without periodic polling (`setInterval`), which floods the network with continuous HTTP header overhead (~800 bytes per request) and adds substantial latency. WebSockets establish an ongoing, full-duplex TCP stream with only 2 to 10 bytes of framing overhead, achieving sub-100ms push delivery.

#### Q2: What is the difference between a Layer 4 TCP ACK and a Layer 7 Application ACK?
* **Answer:** A Layer 4 TCP ACK is automatically generated by the operating system network stack to confirm that raw bytes arrived error-free in the receiver's TCP buffer. It carries no semantic meaning regarding human comprehension. A Layer 7 Application ACK is an explicit action triggered when a student clicks the "Acknowledge" button, confirming that safety instructions were read.

#### Q3: How does the server differentiate multiple browser windows running on the same PC?
* **Answer:** While all local tabs share IP address `127.0.0.1` and destination port `5000`, the client operating system allocates a unique dynamic **Ephemeral Port** (e.g. `:53583`, `:51188`) to each socket. The server uniquely identifies each connection via its transport-layer **4-tuple**: `(Src IP, Src Port, Dst IP, Dst Port)`.

#### Q4: What happens if a targeted student is offline when an emergency alert is broadcast?
* **Answer:** The delivery pipeline sets the student's status to `PENDING` in the `alert_delivery` table. When the student subsequently logs in and establishes a WebSocket connection, `socketManager.js` queries all pending records, pushes the missed alert across the newly established TCP stream, and updates status to `DELIVERED`.

---

## 👩‍💻 Author & Credits
* **Project Name:** CampusCast
* **Author:** Dhanashri ([@dhanashri58](https://github.com/dhanashri58))
* **Repository:** [https://github.com/dhanashri58/CampusCast](https://github.com/dhanashri58/CampusCast)
* **Domain:** Computer Networks & Distributed Systems
