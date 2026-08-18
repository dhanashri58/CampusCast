# CampusCast - REST API Specification Document

**Base URL:** `http://localhost:5000/api`  
**Data Format:** JSON (`Content-Type: application/json`)  
**Authentication Header:** `Authorization: Bearer <JWT_TOKEN>`

---

## 1. Authentication Endpoints

### 1.1 `POST /api/auth/login`
- **Purpose:** Authenticate user (Admin or Student) and issue JWT session token.
- **Access:** Public
- **Request Body:**
  ```json
  {
    "username": "admin",
    "password": "admin123"
  }
  ```
- **Success Response (200 OK):**
  ```json
  {
    "success": true,
    "message": "Login successful",
    "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "user": {
      "id": 1,
      "username": "admin",
      "name": "System Administrator",
      "role": "ADMIN",
      "department": null,
      "year": null
    }
  }
  ```
- **Error Responses:**
  - `400 Bad Request`: Missing username or password.
    ```json
    { "success": false, "message": "Username and password are required" }
    ```
  - `401 Unauthorized`: Invalid credentials.
    ```json
    { "success": false, "message": "Invalid credentials" }
    ```

---

## 2. User Management Endpoints

### 2.1 `GET /api/users`
- **Purpose:** Fetch all registered users with optional filtering.
- **Access:** Authenticated Users
- **Query Parameters:** `dept` (optional), `year` (optional), `role` (optional)
- **Success Response (200 OK):**
  ```json
  {
    "success": true,
    "count": 2,
    "users": [
      {
        "id": 2,
        "username": "student1",
        "name": "Rahul Sharma",
        "role": "STUDENT",
        "department": "Computer Engineering",
        "year": 3,
        "created_at": "2026-08-15T11:00:00.000Z"
      }
    ]
  }
  ```
- **Error Responses:**
  - `401 Unauthorized`: Missing or invalid token.

### 2.2 `GET /api/users/online`
- **Purpose:** List all currently connected users with active socket details.
- **Access:** Authenticated Users
- **Success Response (200 OK):**
  ```json
  {
    "success": true,
    "count": 1,
    "onlineUsers": [
      {
        "id": 2,
        "username": "student1",
        "name": "Rahul Sharma",
        "role": "STUDENT",
        "department": "Computer Engineering",
        "year": 3,
        "ip_address": "127.0.0.1",
        "port": 54122,
        "socket_id": "sock_17237000_1",
        "connected_at": "2026-08-15T11:05:00.000Z"
      }
    ]
  }
  ```

---

## 3. Alert Management Endpoints

### 3.1 `POST /api/alerts`
- **Purpose:** Create and broadcast a priority alert to targeted students over WebSocket TCP.
- **Access:** Admin Role Only
- **Request Body:**
  ```json
  {
    "title": "FIRE ALARM - COMP LAB FLOOR 3",
    "message": "Evacuate building via north stairwell immediately.",
    "priority": "EMERGENCY",
    "target_type": "DEPT_YEAR",
    "target_dept": "Computer Engineering",
    "target_year": 3
  }
  ```
- **Success Response (201 Created):**
  ```json
  {
    "success": true,
    "message": "Alert created and broadcast successfully",
    "alert": {
      "id": 1,
      "title": "FIRE ALARM - COMP LAB FLOOR 3",
      "message": "Evacuate building via north stairwell immediately.",
      "priority": "EMERGENCY",
      "target_type": "DEPT_YEAR",
      "target_dept": "Computer Engineering",
      "target_year": 3,
      "created_by": 1,
      "created_at": "2026-08-15T11:15:00.000Z"
    },
    "targetedCount": 3
  }
  ```
- **Error Responses:**
  - `400 Bad Request`: Title or message missing.
  - `403 Forbidden`: User is not an Admin.

### 3.2 `GET /api/alerts`
- **Purpose:** Fetch alert list (Admin sees all with delivery metrics; Student sees assigned alerts).
- **Access:** Authenticated Users
- **Success Response for Student (200 OK):**
  ```json
  {
    "success": true,
    "alerts": [
      {
        "id": 1,
        "title": "FIRE ALARM - COMP LAB FLOOR 3",
        "message": "Evacuate building via north stairwell immediately.",
        "priority": "EMERGENCY",
        "delivery_status": "DELIVERED",
        "delivered_at": "2026-08-15T11:15:01.000Z",
        "acknowledged_at": null
      }
    ]
  }
  ```

### 3.3 `GET /api/alerts/:id`
- **Purpose:** Get detailed information for a single alert.
- **Access:** Authenticated Users
- **Success Response (200 OK):**
  ```json
  {
    "success": true,
    "alert": {
      "id": 1,
      "title": "FIRE ALARM - COMP LAB FLOOR 3",
      "priority": "EMERGENCY"
    }
  }
  ```
- **Error Case:** `404 Not Found` if alert ID does not exist.

### 3.4 `POST /api/alerts/:id/ack`
- **Purpose:** Explicitly acknowledge an alert for the logged-in student.
- **Access:** Student Role
- **Success Response (200 OK):**
  ```json
  {
    "success": true,
    "message": "Alert acknowledged successfully",
    "alertId": 1,
    "acknowledgedAt": "2026-08-15T11:15:12.000Z"
  }
  ```

### 3.5 `GET /api/alerts/:id/status`
- **Purpose:** Fetch granular real-time delivery and acknowledgement audit metrics for an alert.
- **Access:** Admin Role Only
- **Success Response (200 OK):**
  ```json
  {
    "success": true,
    "alert": { "id": 1, "title": "FIRE ALARM - COMP LAB FLOOR 3" },
    "summary": {
      "targeted": 3,
      "delivered": 3,
      "acknowledged": 2,
      "pending": 1,
      "offline": 0
    },
    "breakdown": [
      {
        "user_id": 2,
        "username": "student1",
        "name": "Rahul Sharma",
        "status": "ACKNOWLEDGED",
        "acknowledged_at": "2026-08-15T11:15:12.000Z"
      }
    ]
  }
  ```

---

## 4. Connection Audit Endpoints

### 4.1 `GET /api/connections`
- **Purpose:** Query active and historical TCP socket connection audit logs.
- **Access:** Admin Role Only
- **Query Parameter:** `status` (`ACTIVE` / `CLOSED`)
- **Success Response (200 OK):**
  ```json
  {
    "success": true,
    "count": 1,
    "connections": [
      {
        "id": 1,
        "user_id": 2,
        "username": "student1",
        "name": "Rahul Sharma",
        "socket_id": "sock_17237000_1",
        "ip_address": "127.0.0.1",
        "port": 54122,
        "connected_at": "2026-08-15T11:05:00.000Z",
        "disconnected_at": null,
        "status": "ACTIVE"
      }
    ]
  }
  ```
