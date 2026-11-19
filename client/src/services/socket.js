class CampusSocket {
  constructor() {
    this.ws = null;
    this.listeners = new Map();
    this.isConnected = false;
    this.socketId = null;
    this.clientMeta = { ip: null, port: null };
    this.reconnectTimer = null;
    this.user = null;
    this.token = null;
  }

  connect(user, token) {
    // If a socket is already open for a DIFFERENT user, tear it down first.
    // This prevents a stale socket from remaining associated with the previous
    // user when the same tab logs in as someone else.
    if (this.ws && (this.ws.readyState === WebSocket.OPEN || this.ws.readyState === WebSocket.CONNECTING)) {
      const sameUser = this.user && user && this.user.id === user.id;
      if (sameUser) return; // already connected as this user — nothing to do
      // Different user: disconnect cleanly before reconnecting
      this.disconnect();
    }

    this.user = user;
    this.token = token || sessionStorage.getItem('campuscast_token');

    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const host = window.location.hostname || 'localhost';
    const wsUrl = `${protocol}//${host}:5000`;

    console.log(`📡 [WS CLIENT] Opening persistent WebSocket stream to ${wsUrl}...`);
    this.ws = new WebSocket(wsUrl);

    this.ws.onopen = () => {
      console.log('✅ [WS CLIENT] TCP WebSocket Handshake completed (101 Switching Protocols).');
      this.isConnected = true;
      this.notifyListeners('connection_change', { isConnected: true });

      if (this.token && this.user) {
        this.send('AUTHENTICATE', { token: this.token, user: this.user });
      }
    };

    this.ws.onmessage = (event) => {
      try {
        const payload = JSON.parse(event.data);
        const { type, data, ...rest } = payload;
        const messageType = type || rest.event;
        const messageData = data || rest;

        if (messageType === 'AUTHENTICATED') {
          this.socketId = messageData.socketId;
          this.clientMeta = { ip: messageData.ip, port: messageData.port };
          console.log(`🔌 Registered as Socket ID: ${messageData.socketId} (${messageData.ip}:${messageData.port})`);
        }

        this.notifyListeners(messageType, messageData);
      } catch (err) {
        console.error('Error parsing WS frame:', err);
      }
    };

    this.ws.onclose = () => {
      console.warn('🔴 WebSocket connection closed.');
      this.isConnected = false;
      this.socketId = null;
      this.notifyListeners('connection_change', { isConnected: false });

      if (this.user) {
        clearTimeout(this.reconnectTimer);
        this.reconnectTimer = setTimeout(() => this.connect(this.user, this.token), 3000);
      }
    };

    this.ws.onerror = (err) => {
      console.error('WebSocket Error:', err);
    };
  }

  disconnect() {
    clearTimeout(this.reconnectTimer);
    this.user = null;
    this.token = null;
    if (this.ws) {
      this.ws.close();
      this.ws = null;
    }
    this.isConnected = false;
  }

  send(type, payloadData = {}) {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify({ type, ...payloadData }));
    }
  }

  acknowledgeAlert(alertId) {
    this.send('ALERT_ACKNOWLEDGED', { alertId });
  }

  on(event, callback) {
    if (!this.listeners.has(event)) {
      this.listeners.set(event, []);
    }
    this.listeners.get(event).push(callback);

    return () => {
      const callbacks = this.listeners.get(event) || [];
      this.listeners.set(event, callbacks.filter(cb => cb !== callback));
    };
  }

  notifyListeners(event, data) {
    const callbacks = this.listeners.get(event);
    if (callbacks) {
      callbacks.forEach(cb => cb(data));
    }
  }
}

export const socketService = new CampusSocket();
