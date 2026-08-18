import React from 'react';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import { LogOut, Activity } from 'lucide-react';

export default function Navbar({ title = 'Dashboard' }) {
  const { user, logout } = useAuth();
  const { isConnected, socketMeta } = useSocket();

  if (!user) return null;

  return (
    <header className="top-navbar">
      <div>
        <h2 style={{ fontSize: '1.25rem', fontWeight: 700 }}>{title}</h2>
      </div>

      <div style={{ display: 'flex', alignItems: 'center', gap: '1.25rem' }}>
        {/* TCP Socket Status Indicator */}
        <div className="socket-indicator" title="Persistent WebSocket over TCP Connection">
          <span className={`socket-dot ${isConnected ? 'connected' : 'disconnected'}`}></span>
          <span>{isConnected ? 'TCP/WS ONLINE' : 'DISCONNECTED'}</span>
          {socketMeta.port && (
            <span style={{ color: 'var(--text-dim)', marginLeft: '4px' }}>
              ({socketMeta.ip || '127.0.0.1'}:{socketMeta.port})
            </span>
          )}
        </div>

        {/* Profile */}
        <div className="user-profile">
          <div className="user-avatar">{user.name ? user.name[0].toUpperCase() : 'U'}</div>
          <div>
            <div style={{ fontSize: '0.85rem', fontWeight: 600 }}>{user.name}</div>
            <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>
              {user.role === 'ADMIN' ? 'System Admin' : `${user.department} • Yr ${user.year}`}
            </div>
          </div>
        </div>

        <button onClick={logout} className="btn btn-outline" style={{ padding: '0.4rem 0.75rem' }} title="Sign Out">
          <LogOut size={16} />
        </button>
      </div>
    </header>
  );
}
