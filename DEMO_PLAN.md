# CampusCast - Final Viva Demonstration Plan

**Project Title:** CampusCast – Reliable Network-Based Emergency Alert & Acknowledgement System  
**Evaluation Duration:** 10 Minutes (Individual Viva & Lab Demonstration)

---

## 1. Demonstration Setup & Window Layout

Prior to inviting the evaluator, arrange your laptop screen as follows:

```
+------------------------------------+------------------------------------+
|  WINDOW 1 (LEFT HALF)              |  WINDOW 2 (TOP RIGHT)              |
|  Admin Command Console             |  Student 1 (COMP Dept, Year 3)     |
|  - Login: admin                    |  - Login: student1                 |
|  - Broadcast Form & Metrics        |  - Live Emergency Alert Feed       |
+------------------------------------+------------------------------------+
|  WINDOW 3 (BOTTOM RIGHT)           |  WINDOW 4 (BACKGROUND / MINIMIZED) |
|  Student 5 (IT Dept, Year 2)       |  Wireshark Packet Capture Window   |
|  - Login: student5                 |  - Filter: tcp.port == 5000        |
+------------------------------------+------------------------------------+
```

---

## 2. Minute-by-Minute Viva Script (10-Minute Walkthrough)

### Minute 0:00 - 1:30 | Introduction & Architecture Overview
- **Action:** Open Window 1 (Admin Console) and present the architecture diagram.
- **Script:** *"Good morning Professor. My project is CampusCast, a reliable network-based emergency alert and acknowledgement system built on Node.js, Express, React, and MySQL. It uses an Express REST API for control operations and persistent WebSocket over TCP for real-time alert pushes."*
- **Highlight:** Point out the **TCP/WS Active** indicator showing connection state over Port `5000`.

### Minute 1:30 - 3:30 | Multi-Client TCP Socket Tracking
- **Action:** Show Windows 2 & 3 connected as Student 1 (COMP Yr 3) and Student 5 (IT Yr 2).
- **Script:** *"Here I have two student clients connected simultaneously over TCP. If we examine the Admin Console's 'Active TCP / WebSocket Connections' table, we can see both clients connected to 127.0.0.1, but assigned distinct dynamic ephemeral ports (:54122 and :54125). This demonstrates how the operating system multiplexes multiple client sockets over TCP port 5000 using 4-tuples."*

### Minute 3:30 - 6:00 | Targeted Emergency Broadcast & Real-Time Push
- **Action:** On Admin Console, select `Priority: EMERGENCY` and `Target Filter: COMP Dept + Year 3`. Title: `FIRE DRILL IN MAIN BUILDING`. Click **Broadcast Alert Now**.
- **Script:** *"Now I am broadcasting a high-priority emergency alert targeting Computer Engineering Year 3 students only. Notice Window 2 (COMP Year 3) immediately receives the red emergency popup with an audible alert tone. Window 3 (IT Year 2) receives nothing, demonstrating exact server-side target filtering."*

### Minute 6:00 - 7:30 | Explicit Application Acknowledgement
- **Action:** In Window 2 (Student 1), click **"I ACKNOWLEDGE THIS EMERGENCY ALERT"**.
- **Script:** *"When Student 1 clicks Acknowledge, an application-level acknowledgement is sent back over the WebSocket TCP stream. The Admin Console metrics update in real time without refreshing: Targeted: 1, Delivered: 1, Acknowledged: 1 (100% Acknowledgement Rate)."*

### Minute 7:30 - 9:00 | Wireshark Packet Capture Defense
- **Action:** Bring Wireshark window to front.
- **Script:** *"To verify real network traffic, here is the Wireshark packet capture filtered by `tcp.port == 5000`. We can see the TCP 3-way handshake (SYN, SYN-ACK, ACK), followed by the HTTP 101 Switching Protocols header that upgraded our connection to a persistent WebSocket stream. Here is the raw WebSocket text frame containing our emergency alert payload."*

### Minute 9:00 - 10:00 | Conclusion & Q&A Defense
- **Action:** Answer professor questions using the cheat sheet below.

---

## 3. Top Viva Defense Questions & Expert Answers

### Q1: Why use WebSocket instead of standard HTTP REST polling?
**Answer:** *"HTTP polling introduces high overhead and latency because the client must repeatedly send request headers every few seconds. WebSocket establishes a single persistent TCP connection via an HTTP 101 upgrade header, allowing the server to push emergency alerts to clients in under 5 milliseconds with minimal frame overhead."*

### Q2: What is the difference between a TCP ACK and your Application ACK?
**Answer:** *"A TCP ACK is executed automatically by the OS transport layer to confirm that network packets arrived error-free in the receiver's TCP buffer. An Application ACK in CampusCast is triggered explicitly by the student clicking the Acknowledge button, confirming that a human has actually read and acknowledged the safety instructions."*

### Q3: How does the server differentiate multiple connected browser windows on the same PC?
**Answer:** *"Even though all local windows share IP address 127.0.0.1 and server port 5000, the client operating system assigns a unique dynamic Ephemeral Port number to each socket connection. The server identifies each connection using the 4-tuple: `(Server IP, Server Port, Client IP, Client Port)`."*

### Q4: What happens if a student's network disconnects during an emergency?
**Answer:** *"When a socket drops, the server WebSocket manager receives a socket `close` event, marks the connection as `CLOSED` in the database, and broadcasts a `user_offline` event to the admin dashboard. The alert delivery status remains `PENDING`, allowing the administrator to see exactly which students are offline."*
