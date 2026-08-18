import React, { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import Sidebar from '../../components/Sidebar';
import Navbar from '../../components/Navbar';
import PriorityBadge from '../../components/PriorityBadge';
import StatusBadge from '../../components/StatusBadge';
import StatCard from '../../components/StatCard';
import { alertAPI } from '../../services/api';
import { useSocket } from '../../context/SocketContext';
import { Users, CheckCircle2, Clock, WifiOff, Wifi, RefreshCw, ArrowLeft } from 'lucide-react';

export default function AlertDetails() {
  const { id } = useParams();
  const { socketService } = useSocket();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchDetails = async () => {
    try {
      const res = await alertAPI.getAlertStatus(id);
      setData(res.data);
      setError(null);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load alert details.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDetails();
    // Live update when student acks
    const unsub = socketService.on('ACKNOWLEDGEMENT_UPDATE', (payload) => {
      if (payload.alertId == id) fetchDetails();
    });
    return () => unsub();
  }, [id, socketService]);

  if (loading) {
    return (
      <div className="app-shell">
        <Sidebar />
        <div className="main-wrapper">
          <Navbar title="Alert Details" />
          <main className="page-content">
            <p style={{ color: 'var(--text-muted)', padding: '3rem', textAlign: 'center' }}>Loading alert details...</p>
          </main>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="app-shell">
        <Sidebar />
        <div className="main-wrapper">
          <Navbar title="Alert Details" />
          <main className="page-content">
            <div style={{ padding: '2rem', color: '#fca5a5' }}>{error}</div>
          </main>
        </div>
      </div>
    );
  }

  const { alert, summary, breakdown } = data;

  return (
    <div className="app-shell">
      <Sidebar />
      <div className="main-wrapper">
        <Navbar title="Alert Details" />
        <main className="page-content">
          <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginBottom: '1.5rem' }}>
            <Link to="/admin/alerts" className="btn btn-outline" style={{ padding: '0.4rem 0.8rem', fontSize: '0.85rem' }}>
              <ArrowLeft size={15} /> Back
            </Link>
            <div>
              <h1 style={{ fontSize: '1.4rem', marginBottom: '0.15rem' }}>{alert.title}</h1>
              <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center', flexWrap: 'wrap' }}>
                <PriorityBadge priority={alert.priority} />
                <span style={{ color: 'var(--text-muted)', fontSize: '0.8rem' }}>
                  Alert #{alert.id} · Broadcast {new Date(alert.created_at).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })}
                </span>
              </div>
            </div>
            <button onClick={fetchDetails} className="btn btn-outline" style={{ marginLeft: 'auto', padding: '0.4rem 0.8rem' }}>
              <RefreshCw size={14} />
            </button>
          </div>

          {/* Alert message */}
          <div className="glass-card" style={{ marginBottom: '1.5rem' }}>
            <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginBottom: '0.5rem', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
              Alert Message
            </p>
            <p style={{ color: 'var(--text-main)', lineHeight: '1.7', fontSize: '0.95rem' }}>{alert.message}</p>
            <div style={{ marginTop: '1rem', fontSize: '0.8rem', color: 'var(--text-muted)', display: 'flex', gap: '1.5rem', flexWrap: 'wrap' }}>
              <span>Target: <strong style={{ color: 'var(--text-main)' }}>
                {alert.target_type === 'ALL' ? 'All Students' :
                 alert.target_type === 'DEPT_YEAR' ? `${alert.target_dept} · Year ${alert.target_year}` :
                 alert.target_type === 'DEPARTMENT' ? alert.target_dept :
                 `Year ${alert.target_year}`}
              </strong></span>
            </div>
          </div>

          {/* Summary Stats */}
          <div className="stat-grid" style={{ marginBottom: '1.5rem' }}>
            <StatCard label="Targeted" value={summary.targeted} icon={Users} color="var(--accent-blue)" />
            <StatCard label="Delivered" value={summary.delivered} icon={Wifi} color="var(--accent-purple)" />
            <StatCard label="Acknowledged" value={summary.acknowledged} icon={CheckCircle2} color="var(--accent-emerald)" />
            <StatCard label="Pending" value={summary.pending} icon={Clock} color="var(--accent-amber)" />
            <StatCard label="Offline / Unseen" value={summary.offline} icon={WifiOff} color="var(--text-dim)" />
          </div>

          {/* Progress Bar */}
          {summary.targeted > 0 && (
            <div className="glass-card" style={{ marginBottom: '1.5rem' }}>
              <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', fontWeight: 600, marginBottom: '0.75rem' }}>
                ACKNOWLEDGEMENT PROGRESS — {Math.round((summary.acknowledged / summary.targeted) * 100)}%
              </p>
              <div style={{ background: 'rgba(255,255,255,0.06)', borderRadius: '6px', height: '10px', overflow: 'hidden' }}>
                <div style={{
                  height: '100%',
                  width: `${(summary.acknowledged / summary.targeted) * 100}%`,
                  background: 'linear-gradient(90deg, var(--accent-emerald), #34d399)',
                  borderRadius: '6px',
                  transition: 'width 0.5s ease'
                }} />
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.75rem', color: 'var(--text-dim)', marginTop: '0.4rem' }}>
                <span>{summary.acknowledged} acknowledged</span>
                <span>{summary.targeted - summary.acknowledged} remaining</span>
              </div>
            </div>
          )}

          {/* Student Breakdown */}
          <div className="glass-card">
            <h3 style={{ fontSize: '1rem', fontWeight: 700, marginBottom: '1.25rem' }}>
              Student Delivery Breakdown ({breakdown.length})
            </h3>
            {breakdown.length === 0 ? (
              <p style={{ color: 'var(--text-muted)', textAlign: 'center', padding: '2rem' }}>
                No delivery records found for this alert.
              </p>
            ) : (
              <div style={{ overflowX: 'auto' }}>
                <table className="custom-table">
                  <thead>
                    <tr>
                      <th>Student Name</th>
                      <th>Department</th>
                      <th>Year</th>
                      <th>Status</th>
                      <th>Delivered At</th>
                      <th>Acknowledged At</th>
                      <th>Online</th>
                    </tr>
                  </thead>
                  <tbody>
                    {breakdown.map((row, i) => (
                      <tr key={i}>
                        <td style={{ fontWeight: 600 }}>{row.name || row.username}</td>
                        <td style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>{row.department || '—'}</td>
                        <td style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                          {row.year ? `Year ${row.year}` : '—'}
                        </td>
                        <td><StatusBadge status={row.status} /></td>
                        <td style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                          {row.delivered_at
                            ? new Date(row.delivered_at).toLocaleTimeString('en-IN')
                            : '—'}
                        </td>
                        <td style={{ fontSize: '0.78rem', color: row.acknowledged_at ? 'var(--accent-emerald)' : 'var(--text-muted)' }}>
                          {row.acknowledged_at
                            ? new Date(row.acknowledged_at).toLocaleTimeString('en-IN')
                            : '—'}
                        </td>
                        <td>
                          <span style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '0.35rem',
                            fontSize: '0.75rem',
                            color: row.is_online ? 'var(--accent-emerald)' : 'var(--text-dim)'
                          }}>
                            <span style={{
                              width: '7px', height: '7px', borderRadius: '50%',
                              background: row.is_online ? 'var(--accent-emerald)' : 'var(--text-dim)',
                              display: 'inline-block'
                            }} />
                            {row.is_online ? 'Online' : 'Offline'}
                          </span>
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
