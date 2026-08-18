import React, { useEffect, useState } from 'react';
import Sidebar from '../../components/Sidebar';
import Navbar from '../../components/Navbar';
import PriorityBadge from '../../components/PriorityBadge';
import EmergencyModal from '../../components/EmergencyModal';
import { alertAPI } from '../../services/api';
import { useSocket } from '../../context/SocketContext';
import { CheckCircle2, Bell } from 'lucide-react';

export default function StudentActiveAlerts() {
  const { socketService } = useSocket();
  const [alerts, setAlerts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [pendingEmergency, setPendingEmergency] = useState(null);
  const [ackingId, setAckingId] = useState(null);

  const fetchAlerts = async () => {
    try {
      const res = await alertAPI.getAlerts();
      const list = (res.data.alerts || []).filter(a => a.delivery_status !== 'ACKNOWLEDGED');
      setAlerts(list);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAlerts();
    const unsub = socketService.on('NEW_ALERT', (payload) => {
      setAlerts(prev => {
        if (prev.find(a => a.id === payload.alertId)) return prev;
        return [{
          id: payload.alertId,
          title: payload.title,
          message: payload.message,
          priority: payload.priority,
          created_at: payload.createdAt || new Date().toISOString(),
          delivery_status: 'DELIVERED'
        }, ...prev];
      });
      if (payload.priority === 'EMERGENCY') setPendingEmergency(payload);
    });
    return () => unsub();
  }, [socketService]);

  const handleAcknowledge = async (alertId) => {
    setAckingId(alertId);
    try {
      await alertAPI.acknowledgeAlert(alertId);
      socketService.acknowledgeAlert(alertId);
      setAlerts(prev => prev.filter(a => a.id !== alertId));
      setPendingEmergency(null);
    } catch (err) {
      console.error('Ack error:', err);
      setPendingEmergency(null);
    } finally {
      setAckingId(null);
    }
  };

  return (
    <div className="app-shell">
      <Sidebar />
      <div className="main-wrapper">
        <Navbar title="Active Alerts" />
        {pendingEmergency && (
          <EmergencyModal alert={pendingEmergency} onAcknowledge={handleAcknowledge} />
        )}
        <main className="page-content">
          <div style={{ marginBottom: '1.75rem' }}>
            <h1 style={{ fontSize: '1.6rem', marginBottom: '0.25rem' }}>Active Alerts</h1>
            <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>
              Alerts awaiting your acknowledgement — {alerts.length} pending
            </p>
          </div>

          {loading ? (
            <p style={{ color: 'var(--text-muted)', textAlign: 'center', padding: '3rem' }}>Loading...</p>
          ) : alerts.length === 0 ? (
            <div className="glass-card" style={{ textAlign: 'center', padding: '3rem' }}>
              <CheckCircle2 size={48} style={{ color: 'var(--accent-emerald)', marginBottom: '1rem' }} />
              <h3 style={{ marginBottom: '0.5rem' }}>All Clear!</h3>
              <p style={{ color: 'var(--text-muted)' }}>You have acknowledged all alerts.</p>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              {alerts.map(a => (
                <div key={a.id} className="glass-card" style={{
                  borderColor: a.priority === 'EMERGENCY' ? 'rgba(239,68,68,0.4)' : 'var(--border-color)',
                  background: a.priority === 'EMERGENCY' ? 'rgba(24,8,8,0.85)' : 'var(--bg-card)'
                }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '1rem', flexWrap: 'wrap' }}>
                    <div style={{ flex: 1 }}>
                      <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center', marginBottom: '0.75rem', flexWrap: 'wrap' }}>
                        <PriorityBadge priority={a.priority} />
                        <Bell size={15} style={{ color: 'var(--text-dim)' }} />
                        <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                          {new Date(a.created_at).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })}
                        </span>
                      </div>
                      <h2 style={{ fontSize: '1.15rem', marginBottom: '0.6rem' }}>{a.title}</h2>
                      <p style={{ color: 'var(--text-muted)', lineHeight: '1.6', fontSize: '0.9rem' }}>{a.message}</p>
                    </div>
                    <button
                      onClick={() => handleAcknowledge(a.id)}
                      className="btn btn-success"
                      style={{ flexShrink: 0, padding: '0.65rem 1.25rem' }}
                      disabled={ackingId === a.id}
                    >
                      <CheckCircle2 size={16} />
                      {ackingId === a.id ? 'Sending...' : 'Acknowledge'}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
