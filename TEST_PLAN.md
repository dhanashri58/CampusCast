# CampusCast - Test Plan Document

**Project Title:** CampusCast – Reliable Network-Based Emergency Alert & Acknowledgement System  
**Testing Scope:** Functional, Integration, Concurrency, Failure Mode, and Network Protocol Verification

---

## 1. Test Strategy Overview

The CampusCast test strategy combines automated unit/API test suites with structured manual network simulation scenarios to ensure total reliability, accurate metric tracking, and graceful handling of network drops.

---

## 2. Test Categories & Test Cases

### 2.1 Authentication & Security Testing
| Test ID | Scenario | Procedure | Expected Result | Pass Criteria |
| :--- | :--- | :--- | :--- | :--- |
| `AUTH-01` | Admin Login | Submit valid `admin` credentials to `POST /api/auth/login` | 200 OK response with JWT token & Admin profile | Token generated |
| `AUTH-02` | Student Login | Submit valid `student1` credentials | 200 OK response with JWT token & Student profile | Role set to `STUDENT` |
| `AUTH-03` | Invalid Credentials | Submit incorrect password | 401 Unauthorized response | Error message returned |
| `AUTH-04` | Role Authorization | Student attempts to access `POST /api/alerts` | 403 Forbidden response | Action blocked |

### 2.2 Alert Creation & Target Filtering Testing
| Test ID | Scenario | Procedure | Expected Result | Pass Criteria |
| :--- | :--- | :--- | :--- | :--- |
| `ALT-01` | All Broadcast | Admin creates alert with target `ALL` | `alert_delivery` records generated for all 10 students | 10 PENDING records |
| `ALT-02` | Dept Target | Admin targets `Computer Engineering` | `alert_delivery` generated ONLY for COMP dept students | IT students excluded |
| `ALT-03` | Dept + Year Target | Admin targets `COMP` + `Year 3` | Records generated ONLY for COMP Year 3 students | Exact target matching |

### 2.3 Real-Time Delivery & Acknowledgement Testing
| Test ID | Scenario | Procedure | Expected Result | Pass Criteria |
| :--- | :--- | :--- | :--- | :--- |
| `DEL-01` | WS Push Delivery | Broadcast alert while Student 1 socket is active | Socket receives `new_alert` event; DB updates to `DELIVERED` | Instant WS push |
| `ACK-01` | Explicit Ack | Student 1 clicks "Acknowledge Alert" | Status updates to `ACKNOWLEDGED`; Admin console receives real-time update | Progress bar updates |
| `ACK-02` | Emergency Modal | Broadcast `EMERGENCY` priority alert | Red modal overlay displays on targeted student browser forcing Ack | UI modal pop-up |

### 2.4 Multi-Client & Network Concurrency Testing
| Test ID | Scenario | Procedure | Expected Result | Pass Criteria |
| :--- | :--- | :--- | :--- | :--- |
| `NET-01` | Multiple Clients | Open 5 student browser windows concurrently | Admin `connections` table displays 5 active sockets with distinct dynamic ports | 5 unique 4-tuples |
| `NET-02` | Disconnect Cleanup | Close Student 1 browser tab | Server detects socket close; updates status to `CLOSED`; emits `user_offline` | Offline log recorded |
| `NET-03` | Auto-Reconnect | Temporarily disconnect network adapter for 5 seconds | Socket client detects connection loss and auto-reconnects | Socket restored |

### 2.5 Error Handling & Robustness Testing
| Test ID | Scenario | Procedure | Expected Result | Pass Criteria |
| :--- | :--- | :--- | :--- | :--- |
| `ERR-01` | Malformed JSON | Send corrupted JSON string over WebSocket | Server logs parse warning without crashing | Server remains up |
| `ERR-02` | DB Connection Fallback | Stop MySQL service and start backend server | Server auto-detects MySQL drop and switches to local data store | System stays functional |

---

## 3. Execution Matrix

```
[Phase 1: REST API Validation] ---> [Phase 2: Single-Client WS Test] ---> [Phase 3: Multi-Client Target Test] ---> [Phase 4: Network Wireshark Trace]
```
