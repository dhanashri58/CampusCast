import React, { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import Sidebar from '../../components/Sidebar';
import Navbar from '../../components/Navbar';
import StatCard from '../../components/StatCard';
import PriorityBadge from '../../components/PriorityBadge';
import { alertAPI, userAPI, connectionAPI } from '../../services/api';
import { useSocket } from '../../context/SocketContext';
import {
  Users, Wifi, Bell, Clock, AlertOctagon, ChevronRight, RefreshCw
} from 'lucide-react';

export default function AdminDashboard() {
  const { socketService } = useSocket();
  const [alerts, setAlerts] = useState([]);
  const [onlineUsers, setOnlineUsers] = useState([]);
  const [connections, setConnections] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchData = useCallback(async () => {
    try {
      const [alertsRes, onlineRes, connRes] = await Promise.all([
        alertAPI.getAlerts(),
        userAPI.getOnlineUsers(),
        connectionAPI.getConnections('ACTIVE')
      ]);
      setAlerts(alertsRes.data.alerts || []);
      setOnlineUsers(onlineRes.data.onlineUsers || []);
      setConnections(connRes.data.connections || []);
    } catch (err) {
      console.error('Dashboard fetch error:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();

    // Live updates via WebSocket
    const unsubAck = socketService.on('ACKNOWLEDGEMENT_UPDATE', () => fetchData());
    const unsubOnline = socketService.on('USER_ONLINE', () => fetchData());
    const unsubOffline = socketService.on('USER_OFFLINE', () => fetchData());

    return () => { unsubAck(); unsubOnline(); unsubOffline(); };
  }, [fetchData, socketService]);

  const today = new Date().toDateString();
  const alertsToday = alerts.filter(a => new Date(a.created_at).toDateString() === today);
  const totalPending = alerts.reduce((sum, a) => sum + (parseInt(a.pending_count) || 0), 0);
  const recentAlerts = alerts.slice(0, 6);

  return (
    <div className="app-shell">
      <Sidebar />
      <div className="main-wrapper">
        <Navbar title="Admin Dashboard" />
        <main className="page-content">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.75rem' }}>
            <div>
              <h1 style={{ fontSize: '1.6rem', marginBottom: '0.25rem' }}>System Overview</h1>
              <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>
                Live campus network alert monitoring and control centre
              </p>
            </div>
            <button onClick={fetchData} className="btn btn-outline" style={{ gap: '0.4rem' }}>
              <RefreshCw size={15} />
              Refresh
            </button>
          </div>

          {/* Stats */}
          <div className="stat-grid">
            <StatCard
              label="Online Users"
              value={onlineUsers.length}
              icon={Users}
              color="var(--accent-emerald)"
              subtext="Active WebSocket connections"
            />
            <StatCard
              label="Active Connections"
              value={connections.length}
              icon={Wifi}
              color="var(--accent-blue)"
              subtext="TCP socket sessions"
            />
            <StatCard
              label="Alerts Today"
              value={alertsToday.length}
              icon={Bell}
              color="var(--accent-amber)"
              subtext={`${alerts.length} total in system`}
            />
            <StatCard
              label="Pending Acknowledgements"
              value={totalPending}
              icon={Clock}
              color="var(--accent-rose)"
              subtext="Awaiting student confirmation"
            />
          </div>

          {/* Online Users */}
          {onlineUsers.length > 0 && (
            <div className="glass-card" style={{ marginBottom: '1.5rem' }}>
              <h3 style={{ marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <span className="socket-dot connected" style={{ width: '10px', height: '10px', display: 'inline-block', borderRadius: '50%' }}></span>
                Currently Online ({onlineUsers.length})
              </h3>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.6rem' }}>
                {onlineUsers.map((u, i) => (
                  <span key={i} style={{
                    padding: '0.35rem 0.8rem',
                    borderRadius: '20px',
                    background: 'rgba(16,185,129,0.1)',
                    border: '1px solid rgba(16,185,129,0.3)',
                    color: '#34d399',
                    fontSize: '0.8rem',
                    fontWeight: 600
                  }}>
                    {u.name || u.username}
                    {u.department && <span style={{ color: 'var(--text-dim)', marginLeft: '4px' }}>• {u.department}</span>}
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Recent Alerts Table */}
          <div className="glass-card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem' }}>
              <h3 style={{ fontSize: '1.05rem', fontWeight: 700 }}>Recent Alerts</h3>
              <Link to="/admin/alerts" className="btn btn-outline" style={{ fontSize: '0.8rem', padding: '0.35rem 0.85rem' }}>
                View All <ChevronRight size={14} />
              </Link>
            </div>

            {loading ? (
              <p style={{ color: 'var(--text-muted)', textAlign: 'center', padding: '2rem' }}>Loading...</p>
            ) : recentAlerts.length === 0 ? (
              <p style={{ color: 'var(--text-muted)', textAlign: 'center', padding: '2rem' }}>
                No alerts yet. <Link to="/admin/create-alert">Create your first alert →</Link>
              </p>
            ) : (
              <div style={{ overflowX: 'auto' }}>
                <table className="custom-table">
                  <thead>
                    <tr>
                      <th>ID</th>
                      <th>Title</th>
                      <th>Priority</th>
                      <th>Target</th>
                      <th>Targeted</th>
                      <th>Acked</th>
                      <th>Pending</th>
                      <th>Sent</th>
                      <th></th>
                    </tr>
                  </thead>
                  <tbody>
                    {recentAlerts.map(a => (
                      <tr key={a.id}>
                        <td style={{ fontFamily: 'var(--font-mono)', color: 'var(--text-dim)', fontSize: '0.8rem' }}>#{a.id}</td>
                        <td style={{ fontWeight: 600, maxWidth: '200px' }}>
                          <span style={{ display: 'block', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                            {a.title}
                          </span>
                        </td>
                        <td><PriorityBadge priority={a.priority} /></td>
                        <td style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                          {a.target_type === 'ALL' ? 'All Students' :
                           a.target_type === 'DEPT_YEAR' ? `${a.target_dept} Yr ${a.target_year}` :
                           a.target_type === 'DEPARTMENT' ? a.target_dept :
                           `Year ${a.target_year}`}
                        </td>
                        <td style={{ fontFamily: 'var(--font-mono)', textAlign: 'center' }}>{a.targeted_count || 0}</td>
                        <td style={{ fontFamily: 'var(--font-mono)', textAlign: 'center', color: 'var(--accent-emerald)' }}>{a.acknowledged_count || 0}</td>
                        <td style={{ fontFamily: 'var(--font-mono)', textAlign: 'center', color: 'var(--accent-amber)' }}>{a.pending_count || 0}</td>
                        <td style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                          {new Date(a.created_at).toLocaleString('en-IN', { dateStyle: 'short', timeStyle: 'short' })}
                        </td>
                        <td>
                          <Link to={`/admin/alerts/${a.id}`} style={{ fontSize: '0.8rem', color: 'var(--accent-blue)' }}>
                            Details →
                          </Link>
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
