import React, { useEffect, useState } from 'react';
import Sidebar from '../../components/Sidebar';
import Navbar from '../../components/Navbar';
import PriorityBadge from '../../components/PriorityBadge';
import StatusBadge from '../../components/StatusBadge';
import { alertAPI } from '../../services/api';

export default function StudentAlertHistory() {
  const [alerts, setAlerts] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    alertAPI.getAlerts()
      .then(res => setAlerts(res.data.alerts || []))
      .catch(err => console.error(err))
      .finally(() => setLoading(false));
  }, []);

  const ackCount = alerts.filter(a => a.delivery_status === 'ACKNOWLEDGED').length;

  return (
    <div className="app-shell">
      <Sidebar />
      <div className="main-wrapper">
        <Navbar title="Alert History" />
        <main className="page-content">
          <div style={{ marginBottom: '1.75rem' }}>
            <h1 style={{ fontSize: '1.6rem', marginBottom: '0.25rem' }}>My Alert History</h1>
            <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>
              {alerts.length} alerts received · {ackCount} acknowledged
            </p>
          </div>

          <div className="glass-card">
            {loading ? (
              <p style={{ textAlign: 'center', padding: '3rem', color: 'var(--text-muted)' }}>Loading history...</p>
            ) : alerts.length === 0 ? (
              <p style={{ textAlign: 'center', padding: '3rem', color: 'var(--text-muted)' }}>No alerts in your history.</p>
            ) : (
              <div style={{ overflowX: 'auto' }}>
                <table className="custom-table">
                  <thead>
                    <tr>
                      <th>Alert</th>
                      <th>Priority</th>
                      <th>Status</th>
                      <th>Broadcast At</th>
                      <th>Delivered</th>
                      <th>Acknowledged</th>
                    </tr>
                  </thead>
                  <tbody>
                    {alerts.map(a => (
                      <tr key={a.id}>
                        <td>
                          <div style={{ fontWeight: 600, marginBottom: '0.2rem', maxWidth: '280px' }}>
                            {a.title}
                          </div>
                          <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', maxWidth: '280px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                            {a.message}
                          </div>
                        </td>
                        <td><PriorityBadge priority={a.priority} /></td>
                        <td><StatusBadge status={a.delivery_status} /></td>
                        <td style={{ fontSize: '0.78rem', color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>
                          {new Date(a.created_at).toLocaleString('en-IN', { dateStyle: 'short', timeStyle: 'short' })}
                        </td>
                        <td style={{ fontSize: '0.78rem', color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>
                          {a.delivered_at ? new Date(a.delivered_at).toLocaleTimeString('en-IN') : '—'}
                        </td>
                        <td style={{ fontSize: '0.78rem', color: a.acknowledged_at ? 'var(--accent-emerald)' : 'var(--text-dim)', whiteSpace: 'nowrap' }}>
                          {a.acknowledged_at ? new Date(a.acknowledged_at).toLocaleTimeString('en-IN') : '—'}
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
