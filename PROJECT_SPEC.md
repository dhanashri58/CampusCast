# CampusCast - Project Specification Document

**Project Title:** CampusCast – Reliable Network-Based Emergency Alert & Acknowledgement System  
**Course:** 3rd-Year Computer Networks Course Project (40-Mark Individual Submission)  
**Author:** 3rd-Year Computer Engineering Student  
**Target Platform:** Web Application (React, Node.js/Express, MySQL, WebSocket over TCP)

---

## 1. Problem Statement

In academic institutions and college campuses, broadcasting critical emergency announcements (e.g., fire hazards, severe weather warnings, security alerts, exam schedule shifts) efficiently and reliably is a major operational challenge. Traditional communication channels like public address systems, emails, or static notice boards suffer from significant limitations:

- **Lack of Immediate Visibility:** Emails may sit unread in inboxes for hours.
- **No Delivery Verification:** Campus administrators cannot verify how many students actually received an alert.
- **No Explicit Acknowledgement:** Administrators cannot confirm whether targeted students have read and acknowledged critical safety instructions.
- **Unfiltered Mass Messages:** General public address systems cannot selectively target specific academic departments or year groups without disturbing the entire campus.

---

## 2. Proposed Solution

**CampusCast** solves this problem by providing a centralized, reliable network-based alert dissemination system. Built upon fundamental Computer Networks principles, CampusCast pairs an Express REST API (for control operations) with a persistent **WebSocket over TCP** real-time transport layer.

When an administrator broadcasts a priority alert:
1. The server identifies targeted online student sockets.
2. The alert is pushed instantly over persistent TCP streams directly to student browser windows.
3. Students receive an urgent visual modal/feed item and explicitly click **Acknowledge**.
4. The server records the acknowledgement timestamp and updates the Admin dashboard metrics in real time without requiring page refreshes.

---

## 3. Objectives

- **Demonstrate Core Computer Network Concepts:** Implement Client-Server architecture, TCP reliable transport, IP addressing, dynamic ephemeral port tracking, HTTP REST, WebSocket streams, and packet tracing using Wireshark.
- **Reliable Real-Time Alert Delivery:** Achieve sub-100ms message dissemination across multiple connected client browser nodes under local network conditions.
- **Audience Filtering:** Enable granular target filtering by Department, Academic Year, or Department + Year combination.
- **Verifiable Acknowledgement Tracking:** Provide dynamic administrative metrics for Targeted, Delivered, Acknowledged, Pending, and Offline users.
- **Observable Network State:** Log active socket descriptors, remote IP addresses, and ephemeral ports to prove real network communication during viva evaluation.

---

## 4. Project Scope

### In Scope:
- **User Authentication & Role Management:** Secure JWT login for Admin and Student accounts.
- **Priority-Based Broadcast:** `EMERGENCY` (high priority with modal overlay), `IMPORTANT` (medium priority notice card), `NORMAL` (standard feed item).
- **Target Filtering:** `ALL`, `DEPARTMENT`, `YEAR`, `DEPT_YEAR`.
- **Real-Time Push Communication:** Dual REST + WebSocket over TCP layer.
- **Application-Level Acknowledgement:** Explicit student acknowledgement tracking.
- **Network Connection Auditor:** Dynamic display of live client socket IDs, IP addresses (`127.0.0.1` / LAN IP), dynamic ports, and connection status (`ACTIVE` / `CLOSED`).
- **Wireshark Demonstration:** Packet trace scripts demonstrating TCP handshakes, HTTP 101 WS upgrades, and WebSocket frame payloads.

### Out of Scope (Constraints):
- **No Third-Party Services:** No external SMS gateways, Twilio, WhatsApp API, or email SMTP services.
- **No Artificial Intelligence:** No AI text generation or chatbot components.
- **No Native Mobile Apps:** Pure web-based architecture accessible via desktop/laptop browsers.
- **No Simulated Network Claims:** All socket states, delivery flags, and timestamps are driven by actual network events and database states.

---

## 5. Users & User Roles

| User Role | Credentials / Identity | Access Permissions | Primary Responsibilities |
| :--- | :--- | :--- | :--- |
| **ADMIN** | `admin` / `admin123` | Full Administrative Console (`/admin`) | Create alerts, select priority & target criteria, monitor delivery & acknowledgement metrics, inspect live active network connections. |
| **STUDENT** | `student1` .. `student10` / `password123` | Student Alert Terminal (`/student`) | Belongs to specific `department` and `year`. Connects socket to server, receives live alerts, reads emergency instructions, explicitly acknowledges alerts. |

---

## 6. System Features

1. **Role-Based Access Control (RBAC):** Protected routes ensuring students cannot access admin broadcasting tools.
2. **Dynamic Alert Targeting Engine:** Query logic matching student metadata (`department`, `year`) against alert criteria.
3. **Emergency Modal & Audio Alert:** Visual red modal overlay with audible tone for `EMERGENCY` alerts forcing immediate acknowledgement.
4. **Live Administrative Delivery Dashboard:** Progress bars and status counters for Targeted, Delivered, Acknowledged, Pending, and Offline users.
5. **Active Network Connection Table:** Table displaying live connected sockets, remote IP addresses, dynamic ephemeral ports, and socket IDs.
6. **Network Diagnostic Log (Terminal View):** Live client packet event log displaying raw WebSocket frame receptions for lab demonstration.

---

## 7. Technical Limitations

- **Browser Raw TCP Sandbox:** Modern web browsers block direct raw `net.Socket` creation for security reasons. CampusCast uses **WebSocket over TCP**, which runs on top of standard Layer 4 TCP socket streams.
- **Local Network Scope:** Designed for local network / campus LAN deployment (`http://localhost:3000` or `192.168.x.x` LAN IP).
- **Database Pool Cap:** MySQL connection pool capped at 10 to prevent connection exhaustion during concurrent lab client reconnections.
