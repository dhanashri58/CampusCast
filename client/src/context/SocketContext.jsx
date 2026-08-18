import React, { createContext, useContext, useEffect, useState } from 'react';
import { socketService } from '../services/socket';
import { useAuth } from './AuthContext';

const SocketContext = createContext();

export function SocketProvider({ children }) {
  const { user, token } = useAuth();
  const [isConnected, setIsConnected] = useState(socketService.isConnected);
  const [socketMeta, setSocketMeta] = useState({
    socketId: socketService.socketId,
    ip: socketService.clientMeta.ip,
    port: socketService.clientMeta.port
  });

  useEffect(() => {
    if (user && token) {
      socketService.connect(user, token);

      const unsubConn = socketService.on('connection_change', ({ isConnected }) => {
        setIsConnected(isConnected);
      });

      const unsubReg = socketService.on('AUTHENTICATED', (data) => {
        setSocketMeta({
          socketId: data.socketId,
          ip: data.ip,
          port: data.port
        });
      });

      return () => {
        unsubConn();
        unsubReg();
      };
    } else {
      socketService.disconnect();
      setIsConnected(false);
      setSocketMeta({ socketId: null, ip: null, port: null });
    }
  }, [user, token]);

  return (
    <SocketContext.Provider value={{ isConnected, socketMeta, socketService }}>
      {children}
    </SocketContext.Provider>
  );
}

export function useSocket() {
  return useContext(SocketContext);
}
