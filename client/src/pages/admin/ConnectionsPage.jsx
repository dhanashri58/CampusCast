import React, { useEffect, useState } from 'react';
import Sidebar from '../../components/Sidebar';
import Navbar from '../../components/Navbar';
import { connectionAPI } from '../../services/api';
import { useSocket } from '../../context/SocketContext';
import { RefreshCw, Network } from 'lucide-react';

export default function ConnectionsPage() {
  const { socketService, socketMeta, isConnected } = useSocket();
  const [connections, setConnections] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('ACTIVE');

  const fetchConnections = async () => {
    setLoading(true);
    try {
      const res = await connectionAPI.getConnections(filter === 'ALL' ? undefined : filter);
      setConnections(res.data.connections || []);
    } catch (err) {
      console.error('Connections fetch error:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchConnections();
    const unsubOn = socketService.on('USER_ONLINE', fetchConnections);
    const unsubOff = socketService.on('USER_OFFLINE', fetchConnections);
    return () => { unsubOn(); unsubOff(); };
  }, [filter, socketService]);

  const activeCount = connections.filter(c => c.status === 'ACTIVE').length;

  return (
    <div className="app-shell">
      <Sidebar />
      <div className="main-wrapper">
        <Navbar title="Network Connections" />
        <main className="page-content">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.75rem', flexWrap: 'wrap', gap: '1rem' }}>
            <div>
              <h1 style={{ fontSize: '1.6rem', marginBottom: '0.25rem' }}>Network Connections</h1>
              <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>
                Real TCP socket connections logged by the CampusCast server
              </p>
            </div>
            <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
              {['ACTIVE', 'ALL'].map(f => (
                <button key={f} onClick={() => setFilter(f)} className={`btn ${filter === f ? 'btn-primary' : 'btn-outline'}`} style={{ fontSize: '0.8rem', padding: '0.35rem 0.75rem' }}>
                  {f === 'ACTIVE' ? 'Active Only' : 'All Sessions'}
                </button>
              ))}
              <button onClick={fetchConnections} className="btn btn-outline" style={{ padding: '0.35rem 0.65rem' }}>
                <RefreshCw size={14} />
              </button>
            </div>
          </div>

          {/* Admin's own connection info */}
          <div className="glass-card" style={{ marginBottom: '1.5rem' }}>
            <h3 style={{ fontSize: '0.95rem', fontWeight: 700, marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <Network size={18} style={{ color: 'var(--accent-blue)' }} />
              Your Active WebSocket Session (Admin Console)
            </h3>
            <div className="mono-terminal">
              <div style={{ marginBottom: '0.35rem' }}>
                <span style={{ color: 'var(--text-dim)' }}>Transport Protocol: </span>
                <span>WebSocket (RFC 6455) over TCP/IP</span>
              </div>
              <div style={{ marginBottom: '0.35rem' }}>
                <span style={{ color: 'var(--text-dim)' }}>Connection Status:   </span>
                <span style={{ color: isConnected ? '#34d399' : '#fca5a5' }}>
                  {isConnected ? '● CONNECTED' : '○ DISCONNECTED'}
                </span>
              </div>
              {socketMeta.socketId && (
                <>
                  <div style={{ marginBottom: '0.35rem' }}>
                    <span style={{ color: 'var(--text-dim)' }}>Socket ID:           </span>
                    <span>{socketMeta.socketId}</span>
                  </div>
                  <div style={{ marginBottom: '0.35rem' }}>
                    <span style={{ color: 'var(--text-dim)' }}>Client IP Address:   </span>
                    <span>{socketMeta.ip || '—'}</span>
                  </div>
                  <div>
                    <span style={{ color: 'var(--text-dim)' }}>Ephemeral Port:      </span>
                    <span>{socketMeta.port || '—'}</span>
                    <span style={{ color: 'var(--text-dim)', marginLeft: '0.5rem', fontSize: '0.72rem' }}>
                      (dynamically assigned by OS)
                    </span>
                  </div>
                </>
              )}
            </div>
          </div>

          {/* Active connections count */}
          <div style={{ display: 'flex', gap: '1rem', marginBottom: '1.25rem', flexWrap: 'wrap' }}>
            <div style={{
              padding: '0.75rem 1.25rem',
              borderRadius: '10px',
              background: 'rgba(16,185,129,0.1)',
              border: '1px solid rgba(16,185,129,0.3)',
              fontSize: '0.85rem',
              fontWeight: 600,
              color: '#34d399'
            }}>
              ● {activeCount} Active Socket{activeCount !== 1 ? 's' : ''}
            </div>
            <div style={{
              padding: '0.75rem 1.25rem',
              borderRadius: '10px',
              background: 'rgba(59,130,246,0.1)',
              border: '1px solid rgba(59,130,246,0.3)',
              fontSize: '0.85rem',
              fontWeight: 600,
              color: '#93c5fd'
            }}>
              {connections.length} Total Records
            </div>
          </div>

          {/* Connections Table */}
          <div className="glass-card">
            <h3 style={{ fontSize: '1rem', fontWeight: 700, marginBottom: '1.25rem' }}>
              TCP Socket Connection Log
            </h3>
            {loading ? (
              <p style={{ textAlign: 'center', padding: '3rem', color: 'var(--text-muted)' }}>Loading connections...</p>
            ) : connections.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '3rem' }}>
                <p style={{ color: 'var(--text-muted)', marginBottom: '0.5rem' }}>No connections logged yet.</p>
                <p style={{ fontSize: '0.8rem', color: 'var(--text-dim)' }}>
                  Students connecting via WebSocket will appear here automatically.
                </p>
              </div>
            ) : (
              <div style={{ overflowX: 'auto' }}>
                <table className="custom-table">
                  <thead>
                    <tr>
                      <th>Socket ID</th>
                      <th>User</th>
                      <th>Role</th>
                      <th>Department</th>
                      <th>Client IP</th>
                      <th>Ephemeral Port</th>
                      <th>Status</th>
                      <th>Connected At</th>
                      <th>Disconnected At</th>
                    </tr>
                  </thead>
                  <tbody>
                    {connections.map((c, i) => (
                      <tr key={i}>
                        <td>
                          <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.72rem', color: 'var(--text-dim)', wordBreak: 'break-all' }}>
                            {c.socket_id ? c.socket_id.substring(0, 28) + '...' : '—'}
                          </span>
                        </td>
                        <td style={{ fontWeight: 600 }}>{c.name || c.username || '—'}</td>
                        <td>
                          <span style={{
                            fontSize: '0.72rem', padding: '0.2rem 0.5rem', borderRadius: '4px',
                            background: c.role === 'ADMIN' ? 'rgba(239,68,68,0.15)' : 'rgba(59,130,246,0.15)',
                            color: c.role === 'ADMIN' ? '#fca5a5' : '#93c5fd',
                            fontWeight: 700
                          }}>
                            {c.role || '—'}
                          </span>
                        </td>
                        <td style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>{c.department || '—'}</td>
                        <td style={{ fontFamily: 'var(--font-mono)', fontSize: '0.82rem' }}>
                          {c.ip_address || '—'}
                        </td>
                        <td style={{ fontFamily: 'var(--font-mono)', fontSize: '0.82rem', color: 'var(--accent-blue)' }}>
                          :{c.port || '—'}
                        </td>
                        <td>
                          <span style={{
                            display: 'inline-flex', alignItems: 'center', gap: '0.35rem',
                            fontSize: '0.75rem', fontWeight: 600, padding: '0.2rem 0.55rem',
                            borderRadius: '4px',
                            background: c.status === 'ACTIVE' ? 'rgba(16,185,129,0.15)' : 'rgba(107,114,128,0.15)',
                            color: c.status === 'ACTIVE' ? '#34d399' : 'var(--text-dim)',
                            border: `1px solid ${c.status === 'ACTIVE' ? 'rgba(16,185,129,0.3)' : 'rgba(107,114,128,0.2)'}`
                          }}>
                            <span style={{ width: '6px', height: '6px', borderRadius: '50%', background: 'currentColor', display: 'inline-block' }} />
                            {c.status}
                          </span>
                        </td>
                        <td style={{ fontSize: '0.78rem', color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>
                          {c.connected_at ? new Date(c.connected_at).toLocaleTimeString('en-IN') : '—'}
                        </td>
                        <td style={{ fontSize: '0.78rem', color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>
                          {c.disconnected_at ? new Date(c.disconnected_at).toLocaleTimeString('en-IN') : '—'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </main>
      </div>
    </div>
  );
}
