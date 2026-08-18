# CampusCast - System Architecture Document

**Project Title:** CampusCast – Reliable Network-Based Emergency Alert & Acknowledgement System  
**Architecture Type:** Three-Tier Web Architecture with Dual Control/Data Plane Communication

---

## 1. High-Level Three-Tier Architecture

CampusCast follows a classic, clean **Three-Tier System Architecture**:

```
+-----------------------------------------------------------------------------------+
|                            PRESENTATION TIER (FRONTEND)                           |
|  +-----------------------------------------------------------------------------+  |
|  |                             React Single Page App                           |  |
|  |  +---------------------------+       +-----------------------------------+  |  |
|  |  |   Admin Command Console   |       |       Student Alert Terminal      |  |  |
|  |  +---------------------------+       +-----------------------------------+  |  |
|  +----------------------|---------------------------------|--------------------+  |
+-------------------------|---------------------------------|-----------------------+
                          | HTTP/REST (Control)             | WebSocket (TCP Stream)
                          v                                 v
+-----------------------------------------------------------------------------------+
|                            APPLICATION TIER (BACKEND)                             |
|  +-----------------------------------------------------------------------------+  |
|  |                           Node.js + Express Server                          |  |
|  |  +---------------------------+       +-----------------------------------+  |  |
|  |  |    Express REST Router    |       |      WebSocket Manager (TCP)      |  |  |
|  |  |  (Auth, Users, Alerts)    |       | (Socket Mapping, IP/Port Logger)  |  |  |
|  |  +-------------+-------------+       +-----------------+-----------------+  |  |
|  +----------------|---------------------------------------|--------------------+  |
+-------------------|---------------------------------------|-----------------------+
                    | SQL (mysql2/promise pool)             | SQL Queries
                    v                                       v
+-----------------------------------------------------------------------------------+
|                              DATA TIER (DATABASE)                                 |
|  +-----------------------------------------------------------------------------+  |
|  |                             MySQL Relational DB                             |  |
|  |        (Tables: users, alerts, alert_delivery, connections)                 |  |
|  +-----------------------------------------------------------------------------+  |
+-----------------------------------------------------------------------------------+
```

---

## 2. Technology Stack & Tier Responsibilities

### 2.1 Presentation Tier (React Frontend)
- **Framework:** React 18, Vite build tool, React Router v6.
- **Styling:** CSS Modules / Vanilla CSS with custom properties (Dark mode, glassmorphism, emergency red pulse effects).
- **Network Layer:**
  - `Axios`: Executes stateless REST requests (`/api/auth/login`, `/api/alerts`, `/api/connections`).
  - `Native WebSocket Client`: Maintains persistent full-duplex TCP stream to backend port `5000`.
- **State Management:** `AuthContext` for JWT authentication and user profile; `SocketContext` for live socket status and real-time event routing.

### 2.2 Application Tier (Node.js + Express Backend)
- **Runtime:** Node.js v18+ asynchronous, non-blocking I/O event loop.
- **Framework:** Express.js REST API router.
- **WebSocket Server:** `ws` package attached directly to HTTP server instance on Port `5000`.
- **Responsibilities:**
  - Authenticates login credentials and generates signed JWT tokens.
  - Computes targeted user sets based on department and year filtering.
  - Manages active socket descriptor table mapping `userId -> socketId, IP, Port`.
  - Pushes real-time alert frames over TCP to targeted connected student sockets.
  - Processes explicit student acknowledgements and updates MySQL status tables.

### 2.3 Data Tier (MySQL Database)
- **Relational DBMS:** MySQL Server 8.0 (with fallback to structured local store for lab environment reliability).
- **Driver:** `mysql2/promise` with connection pooling.
- **Responsibilities:** Persistent storage of user profiles, alert contents, per-user delivery state transitions (`PENDING` $\rightarrow$ `DELIVERED` $\rightarrow$ `ACKNOWLEDGED`), and socket connection logs.

---

## 3. Communication Protocols: Control Plane vs Data Plane

| Plane | Protocol | Purpose | Characteristics |
| :--- | :--- | :--- | :--- |
| **Control Plane** | **HTTP / REST (JSON)** | Administrative actions: Login, User query, Initial history fetch, Status audit. | Request/Response, Stateless, Short-lived TCP connection per request. |
| **Data Plane** | **WebSocket over TCP** | Real-time push dissemination: Emergency alert frame, Ack signals, Online/Offline updates. | Bidirectional, Stateful, Long-lived persistent TCP stream on Port `5000`. |

---

## 4. End-to-End Data Flow Sequences

### Sequence A: Alert Broadcast & Real-Time Dissemination
```
Admin              React (Admin)          Express REST        SocketManager          Student Socket        MySQL DB
  |                      |                     |                    |                      |                  |
  |-- Fills Alert Form ->|                     |                    |                      |                  |
  |   (Priority, Dept)   |-- POST /api/alerts->|                    |                      |                  |
  |                      |                     |-- Save Alert ---------------------------------------------->|
  |                      |                     |-- Insert PENDING alert_delivery records ------------------------>|
  |                      |                     |-- Get Online Targeted Sockets ------>|                  |
  |                      |                     |                    |-- WS Frame (new_alert) ->|                  |
  |                      |                     |                    |                      |-- Update status ->|
  |                      |                     |                    |                      |   'DELIVERED'    |
  |                      |                     |                    |                      |                  |
```

### Sequence B: Student Acknowledgement
```
Student            React (Student)         Student Socket       SocketManager          Admin Socket        MySQL DB
  |                      |                       |                    |                      |                  |
  |-- Clicks Acknowledge->|                       |                    |                      |                  |
  |                      |-- Send WS Frame ----->|                    |                      |                  |
  |                      |   ('acknowledge')     |-- Process Ack ----->|                      |                  |
  |                      |                       |                    |-- Update DB ---------------------------->|
  |                      |                       |                    |   'ACKNOWLEDGED'     |                  |
  |                      |                       |                    |-- Broadcast Ack ---->|                  |
  |                      |                       |                    |   Update to Admin    |                  |
  |                      |<-- Ack Confirmed -----|                    |                      |                  |
```

---

## 5. Component Responsibilities Breakdown

### Backend Modules (`/server`):
- `server.js`: Entrypoint binding Express and WebSocket server to HTTP port `5000`.
- `config/db.js`: Database pool management and query execution wrapper.
- `middleware/authMiddleware.js`: JWT token validation and role authorization.
- `controllers/authController.js`: Authenticates username/password and issues JWT.
- `controllers/alertController.js`: Creates alerts, computes target student lists, initializes delivery records, handles ack updates.
- `controllers/connectionController.js`: Queries historical and active connection logs.
- `websocket/socketManager.js`: Socket registry, client IP & dynamic port extraction, ping/pong heartbeats, real-time push methods.

### Frontend Components (`/client`):
- `Header.jsx`: Navbar displaying brand title, user profile, and live TCP/WS socket connection status badge.
- `AlertBroadcastForm.jsx`: Admin UI for selecting priority and target audience filters.
- `DeliveryMetricsCard.jsx`: Admin card rendering real-time counters and progress bars for Targeted, Delivered, Acknowledged, Pending, and Offline users.
- `ActiveConnectionsTable.jsx`: Admin table listing active student IP addresses, dynamic ephemeral ports, socket IDs, and connected timestamps.
- `EmergencyModal.jsx`: Urgent modal popup requiring explicit student acknowledgement.
- `AlertFeed.jsx`: Student timeline feed displaying alerts with priority badges and status indicators.
- `NetworkStatusCard.jsx`: Technical diagnostic card displaying socket endpoint, protocol parameters, and live packet log.
