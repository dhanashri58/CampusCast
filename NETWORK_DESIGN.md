# CampusCast - Network Design & Protocol Architecture

**Project Title:** CampusCast – Reliable Network-Based Emergency Alert & Acknowledgement System  
**Core Domain:** Computer Networks & Data Communications  
**Transport Protocol:** Transmission Control Protocol (TCP)  
**Application Layer Protocols:** HTTP/1.1 (REST) & WebSocket (RFC 6455)

---

## 1. Client-Server Architecture

CampusCast implements a strict **Client-Server Network Architecture**:

- **Server Node:** Centralized Node.js instance listening on all network interfaces (`0.0.0.0`) on TCP Port `5000`.
- **Client Nodes:** Student and Administrator web browser instances connecting over TCP.
- **Role Distinction:** The server maintains central state, manages database operations, maps socket descriptors, and dictates priority broadcast routing. Clients consume state and initiate interactive acknowledgements.

---

## 2. Protocol Layer Mapping (OSI / TCP-IP Model)

```
+-----------------------------------------------------------------------+
|  OSI LAYER          |  CAMPUSCAST IMPLEMENTATION                      |
+---------------------+-------------------------------------------------+
|  Application (L7)   |  HTTP (REST API) & WebSocket (Real-time Frames) |
+---------------------+-------------------------------------------------+
|  Transport (L4)     |  TCP (Transmission Control Protocol)            |
+---------------------+-------------------------------------------------+
|  Network (L3)       |  IP (Internet Protocol v4 / v6)                 |
+---------------------+-------------------------------------------------+
|  Data Link (L2)     |  Ethernet / Wi-Fi (IEEE 802.11)                 |
+---------------------+-------------------------------------------------+
```

---

## 3. Detailed Network Concepts

### 3.1 HTTP & REST API (Control Plane)
Stateless HTTP requests are used for initial authentication (`POST /api/auth/login`), fetching historical data, and querying connection metrics.
- **Request Format:** HTTP/1.1 with JSON body.
- **Lifecycle:** Short-lived TCP connection established per request (or reused via HTTP Persistent Connection `keep-alive`).

### 3.2 WebSocket over TCP (Data Plane)
Stateless HTTP cannot push unsolicited emergency alerts to client browsers. CampusCast solves this by upgrading the HTTP connection to a persistent **WebSocket stream (RFC 6455)** over TCP.
- **Handshake:** Client sends HTTP `GET /socket.io/?...` with `Upgrade: websocket` and `Connection: Upgrade` headers.
- **Server Response:** `HTTP/1.1 101 Switching Protocols`.
- **Stream:** Full-duplex bidirectional framing over the existing TCP connection on Port `5000`.

### 3.3 IP Addressing & Dynamic Port Numbers
- **Server IP:** `127.0.0.1` (Localhost) or Campus LAN IP (e.g. `192.168.1.100`).
- **Server Port:** Fixed well-known port `:5000`.
- **Client Ephemeral Ports:** When each student browser tab connects to the server, the client operating system assigns a unique, dynamically allocated **Ephemeral Port** (e.g. `:54122`, `:54123`, `:54124`).
- **Socket 4-Tuple Identification:** The server OS and Node.js event loop distinguish multiple connected student windows using the unique 4-tuple:
  $$\text{Socket Key} = (\text{Server IP}, \text{Server Port}, \text{Client IP}, \text{Client Port})$$

---

## 4. Connection Establishment & Termination Lifecycles

### 4.1 Connection Establishment (TCP 3-Way Handshake + WS Upgrade)
```
Client (Port 54122)                         Server (Port 5000)
    |                                                |
    |-------------- 1. TCP SYN --------------------->|  (Layer 4: TCP Init)
    |<------------- 2. TCP SYN-ACK ------------------|
    |-------------- 3. TCP ACK --------------------->|  (TCP Connection Established)
    |                                                |
    |-------------- 4. HTTP GET (Upgrade: WS) ------>|  (Layer 7: HTTP Handshake)
    |<------------- 5. HTTP 101 Switching Protocols--|  (WebSocket Stream Ready)
    |                                                |
```

### 4.2 Connection Termination (TCP Graceful Wave-Off)
```
Client (Port 54122)                         Server (Port 5000)
    |                                                |
    |-------------- 1. TCP FIN, ACK ---------------->|  (Client closes tab)
    |<------------- 2. TCP ACK ----------------------|
    |<------------- 3. TCP FIN, ACK -----------------|  (Server wave-off)
    |-------------- 4. TCP ACK --------------------->|  (Socket Closed)
```

---

## 5. Multiple Simultaneous Clients Handling

Node.js manages multiple simultaneous student connections using a **single-threaded non-blocking I/O Event Loop** backed by OS-level I/O multiplexing (`epoll` on Linux, `kqueue` on macOS, `IOCP` on Windows).

Rather than spawning a heavy OS thread per socket, Node.js registers file descriptors (`FD`) for each open client socket. When incoming data packets arrive, the OS signals the event loop, allowing CampusCast to handle hundreds of concurrent student clients seamlessly.

---

## 6. Layer 4 TCP ACK vs Layer 7 Application ACK

A critical theoretical distinction required for viva evaluation:

```
+-----------------------------------------------------------------------------------+
| LAYER 4: TCP ACKNOWLEDGEMENT (Transport Layer)                                     |
| - Automatic protocol-level acknowledgement executed by OS Network Stack.         |
| - Confirms raw bytes arrived error-free in receiver's TCP buffer.                |
| - Does NOT mean the student saw, read, or understood the emergency alert.         |
+-----------------------------------------------------------------------------------+

+-----------------------------------------------------------------------------------+
| LAYER 7: APPLICATION ACKNOWLEDGEMENT (CampusCast App Layer)                       |
| - Explicit human action triggered when student clicks "Acknowledge Alert" button.  |
| - Carries business logic meaning: student has read emergency safety instructions. |
| - Updates database alert_delivery table status to 'ACKNOWLEDGED' with timestamp. |
+-----------------------------------------------------------------------------------+
```

---

## 7. Wireshark Demonstration Plan

To demonstrate network packet flow during evaluation:

### Step 1: Capture Filter Setup
Launch Wireshark, select the active network loopback/LAN interface, and apply filter:
```
tcp.port == 5000
```

### Step 2: Key Packets to Inspect
1. **TCP Handshake:** Locate `SYN` packet sent from dynamic client port to server port `5000`.
2. **HTTP 101 Upgrade:** Inspect HTTP payload showing `Upgrade: websocket`.
3. **WebSocket Frames:** Filter `websocket` protocol to inspect masked client data frames and unmasked server data frames.
4. **TCP FIN Wave-Off:** Close a student tab to observe TCP `FIN, ACK` packet release.
