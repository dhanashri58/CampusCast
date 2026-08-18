import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import Sidebar from '../../components/Sidebar';
import Navbar from '../../components/Navbar';
import PriorityBadge from '../../components/PriorityBadge';
import { alertAPI } from '../../services/api';
import { useSocket } from '../../context/SocketContext';
import { RefreshCw, ChevronRight } from 'lucide-react';

export default function AlertHistory() {
  const { socketService } = useSocket();
  const [alerts, setAlerts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('ALL');

  const fetchAlerts = async () => {
    setLoading(true);
    try {
      const res = await alertAPI.getAlerts();
      setAlerts(res.data.alerts || []);
    } catch (err) {
      console.error('Failed to load alerts:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAlerts();
    const unsub = socketService.on('ACKNOWLEDGEMENT_UPDATE', fetchAlerts);
    return () => unsub();
  }, [socketService]);

  const filtered = filter === 'ALL' ? alerts : alerts.filter(a => a.priority === filter);

  return (
    <div className="app-shell">
      <Sidebar />
      <div className="main-wrapper">
        <Navbar title="Alert History" />
        <main className="page-content">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.75rem', flexWrap: 'wrap', gap: '1rem' }}>
            <div>
              <h1 style={{ fontSize: '1.6rem', marginBottom: '0.25rem' }}>Alert History</h1>
              <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>
                {alerts.length} total alert(s) broadcast from this system
              </p>
            </div>
            <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
              {['ALL', 'EMERGENCY', 'IMPORTANT', 'NORMAL'].map(f => (
                <button
                  key={f}
                  onClick={() => setFilter(f)}
                  className={`btn ${filter === f ? 'btn-primary' : 'btn-outline'}`}
                  style={{ fontSize: '0.78rem', padding: '0.35rem 0.75rem' }}
                >
                  {f}
                </button>
              ))}
              <button onClick={fetchAlerts} className="btn btn-outline" style={{ padding: '0.35rem 0.65rem' }}>
                <RefreshCw size={14} />
              </button>
            </div>
          </div>

          <div className="glass-card">
            {loading ? (
              <p style={{ textAlign: 'center', padding: '3rem', color: 'var(--text-muted)' }}>Loading alerts...</p>
            ) : filtered.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '3rem' }}>
                <p style={{ color: 'var(--text-muted)', marginBottom: '1rem' }}>No alerts found.</p>
                <Link to="/admin/create-alert" className="btn btn-primary">Create First Alert</Link>
              </div>
            ) : (
              <div style={{ overflowX: 'auto' }}>
                <table className="custom-table">
                  <thead>
                    <tr>
                      <th>ID</th>
                      <th>Title</th>
                      <th>Priority</th>
                      <th>Target Audience</th>
                      <th style={{ textAlign: 'center' }}>Targeted</th>
                      <th style={{ textAlign: 'center' }}>Delivered</th>
                      <th style={{ textAlign: 'center' }}>Acknowledged</th>
                      <th style={{ textAlign: 'center' }}>Pending</th>
                      <th>Sent At</th>
                      <th></th>
                    </tr>
                  </thead>
                  <tbody>
                    {filtered.map(a => (
                      <tr key={a.id}>
                        <td style={{ fontFamily: 'var(--font-mono)', color: 'var(--text-dim)', fontSize: '0.8rem' }}>
                          #{a.id}
                        </td>
                        <td style={{ fontWeight: 600, maxWidth: '220px' }}>
                          <span style={{ display: 'block', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                            {a.title}
                          </span>
                        </td>
                        <td><PriorityBadge priority={a.priority} /></td>
                        <td style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                          {a.target_type === 'ALL' ? 'All Students' :
                           a.target_type === 'DEPT_YEAR' ? `${a.target_dept} · Yr ${a.target_year}` :
                           a.target_type === 'DEPARTMENT' ? a.target_dept :
                           `Year ${a.target_year}`}
                        </td>
                        <td style={{ textAlign: 'center', fontFamily: 'var(--font-mono)' }}>
                          {a.targeted_count || 0}
                        </td>
                        <td style={{ textAlign: 'center', fontFamily: 'var(--font-mono)', color: 'var(--accent-purple)' }}>
                          {a.delivered_count || 0}
                        </td>
                        <td style={{ textAlign: 'center', fontFamily: 'var(--font-mono)', color: 'var(--accent-emerald)' }}>
                          {a.acknowledged_count || 0}
                        </td>
                        <td style={{ textAlign: 'center', fontFamily: 'var(--font-mono)', color: 'var(--accent-amber)' }}>
                          {a.pending_count || 0}
                        </td>
                        <td style={{ fontSize: '0.78rem', color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>
                          {new Date(a.created_at).toLocaleString('en-IN', { dateStyle: 'short', timeStyle: 'short' })}
                        </td>
                        <td>
                          <Link
                            to={`/admin/alerts/${a.id}`}
                            className="btn btn-outline"
                            style={{ fontSize: '0.78rem', padding: '0.3rem 0.65rem', display: 'inline-flex', alignItems: 'center', gap: '0.25rem' }}
                          >
                            Details <ChevronRight size={13} />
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
