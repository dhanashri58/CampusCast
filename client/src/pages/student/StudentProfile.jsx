import React from 'react';
import Sidebar from '../../components/Sidebar';
import Navbar from '../../components/Navbar';
import { useAuth } from '../../context/AuthContext';
import { useSocket } from '../../context/SocketContext';
import { User, GraduationCap, Building, Hash, Wifi, WifiOff } from 'lucide-react';

export default function StudentProfile() {
  const { user } = useAuth();
  const { isConnected, socketMeta } = useSocket();

  if (!user) return null;

  const infoRows = [
    { icon: User, label: 'Full Name', value: user.name },
    { icon: Hash, label: 'Username', value: user.username, mono: true },
    { icon: Building, label: 'Department', value: user.department || '—' },
    { icon: GraduationCap, label: 'Academic Year', value: user.year ? `Year ${user.year}` : '—' },
    { icon: User, label: 'System Role', value: user.role }
  ];

  return (
    <div className="app-shell">
      <Sidebar />
      <div className="main-wrapper">
        <Navbar title="Student Profile" />
        <main className="page-content">
          <div style={{ maxWidth: '680px' }}>
            <div style={{ marginBottom: '1.75rem' }}>
              <h1 style={{ fontSize: '1.6rem', marginBottom: '0.25rem' }}>Student Profile</h1>
              <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>
                Your account information and active network session details.
              </p>
            </div>

            {/* Avatar + name */}
            <div className="glass-card" style={{ marginBottom: '1.25rem', display: 'flex', alignItems: 'center', gap: '1.5rem' }}>
              <div style={{
                width: '72px', height: '72px', borderRadius: '50%', flexShrink: 0,
                background: 'linear-gradient(135deg, var(--accent-blue), var(--accent-purple))',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                fontSize: '1.75rem', fontWeight: 800, color: 'white',
                boxShadow: '0 0 20px rgba(59,130,246,0.35)'
              }}>
                {user.name ? user.name[0].toUpperCase() : 'S'}
              </div>
              <div>
                <h2 style={{ fontSize: '1.4rem', marginBottom: '0.25rem' }}>{user.name}</h2>
                <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>
                  {user.department} · Year {user.year} · CampusCast Student
                </p>
              </div>
            </div>

            {/* Profile Info */}
            <div className="glass-card" style={{ marginBottom: '1.25rem' }}>
              <h3 style={{ fontSize: '0.9rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '1.25rem' }}>
                Account Information
              </h3>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                {infoRows.map(({ icon: Icon, label, value, mono }) => (
                  <div key={label} style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                    <div style={{
                      width: '36px', height: '36px', borderRadius: '8px',
                      background: 'rgba(59,130,246,0.1)', display: 'flex',
                      alignItems: 'center', justifyContent: 'center',
                      color: 'var(--accent-blue)', flexShrink: 0
                    }}>
                      <Icon size={17} />
                    </div>
                    <div>
                      <div style={{ fontSize: '0.72rem', color: 'var(--text-dim)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                        {label}
                      </div>
                      <div style={{
                        fontSize: '0.95rem', fontWeight: 600,
                        fontFamily: mono ? 'var(--font-mono)' : 'inherit'
                      }}>
                        {value}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Network Session */}
            <div className="glass-card">
              <h3 style={{ fontSize: '0.9rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '1.25rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                {isConnected ? <Wifi size={16} style={{ color: 'var(--accent-emerald)' }} /> : <WifiOff size={16} style={{ color: 'var(--accent-rose)' }} />}
                Active Network Session
              </h3>
              <div className="mono-terminal">
                <div style={{ marginBottom: '0.4rem' }}>
                  <span style={{ color: 'var(--text-dim)' }}>Protocol:        </span>
                  <span>WebSocket (RFC 6455) over TCP/IP — Port 5000</span>
                </div>
                <div style={{ marginBottom: '0.4rem' }}>
                  <span style={{ color: 'var(--text-dim)' }}>Status:          </span>
                  <span style={{ color: isConnected ? '#34d399' : '#fca5a5' }}>
                    {isConnected ? '● CONNECTED (101 Switching Protocols)' : '○ DISCONNECTED'}
                  </span>
                </div>
                {socketMeta.socketId ? (
                  <>
                    <div style={{ marginBottom: '0.4rem' }}>
                      <span style={{ color: 'var(--text-dim)' }}>Socket ID:       </span>
                      <span style={{ fontSize: '0.75rem' }}>{socketMeta.socketId}</span>
                    </div>
                    <div style={{ marginBottom: '0.4rem' }}>
                      <span style={{ color: 'var(--text-dim)' }}>Your IP Address: </span>
                      <span>{socketMeta.ip || 'localhost'}</span>
                    </div>
                    <div>
                      <span style={{ color: 'var(--text-dim)' }}>Ephemeral Port:  </span>
                      <span style={{ color: '#93c5fd' }}>{socketMeta.port || '—'}</span>
                      <span style={{ color: 'var(--text-dim)', marginLeft: '0.5rem', fontSize: '0.72rem' }}>
                        (OS-assigned dynamic port)
                      </span>
                    </div>
                  </>
                ) : (
                  <div style={{ color: 'var(--text-dim)' }}>
                    {isConnected ? 'Authenticating socket...' : 'No active session. Reconnecting...'}
                  </div>
                )}
              </div>
              <p style={{ fontSize: '0.72rem', color: 'var(--text-dim)', marginTop: '0.75rem', lineHeight: '1.5' }}>
                This persistent connection allows the server to push emergency alerts directly to your
                browser without polling. The WebSocket protocol operates over the same TCP transport as HTTP,
                established via an HTTP Upgrade handshake (HTTP 101).
              </p>
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}
