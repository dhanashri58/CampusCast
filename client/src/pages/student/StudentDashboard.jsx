import React, { useEffect, useState, useCallback } from 'react';
import Sidebar from '../../components/Sidebar';
import Navbar from '../../components/Navbar';
import StatCard from '../../components/StatCard';
import PriorityBadge from '../../components/PriorityBadge';
import StatusBadge from '../../components/StatusBadge';
import EmergencyModal from '../../components/EmergencyModal';
import { alertAPI } from '../../services/api';
import { useSocket } from '../../context/SocketContext';
import { useAuth } from '../../context/AuthContext';
import { Bell, CheckCircle2, Clock, Wifi } from 'lucide-react';

export default function StudentDashboard() {
  const { user } = useAuth();
  const { socketService, isConnected } = useSocket();
  const [alerts, setAlerts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [pendingEmergency, setPendingEmergency] = useState(null); // incoming WS alert
  const [ackedIds, setAckedIds] = useState(new Set());

  const fetchAlerts = useCallback(async () => {
    try {
      const res = await alertAPI.getAlerts();
      const list = res.data.alerts || [];
      setAlerts(list);
      // Track already-acked alerts
      const acked = new Set(list.filter(a => a.delivery_status === 'ACKNOWLEDGED').map(a => a.id));
      setAckedIds(acked);
    } catch (err) {
      console.error('Alerts fetch error:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchAlerts();

    // Listen for real-time new alerts from WebSocket
    const unsubAlert = socketService.on('NEW_ALERT', (payload) => {
      // Add to alerts list and show emergency modal
      setAlerts(prev => {
        const alreadyExists = prev.find(a => a.id === payload.alertId);
        if (alreadyExists) return prev;
        const newAlert = {
          id: payload.alertId,
          title: payload.title,
          message: payload.message,
          priority: payload.priority,
          target_type: payload.targetType,
          target_dept: payload.targetDept,
          target_year: payload.targetYear,
          created_at: payload.createdAt || new Date().toISOString(),
          delivery_status: 'DELIVERED',
          delivered_at: new Date().toISOString(),
          acknowledged_at: null
        };
        return [newAlert, ...prev];
      });

      // Show emergency modal for EMERGENCY/IMPORTANT alerts
      if (payload.priority === 'EMERGENCY' || payload.priority === 'IMPORTANT') {
        setPendingEmergency(payload);
      }
    });

    return () => { unsubAlert(); };
  }, [fetchAlerts, socketService]);

  const handleAcknowledge = async (alertId) => {
    try {
      // Try REST API acknowledge first (primary path)
      await alertAPI.acknowledgeAlert(alertId);
      // Also send WebSocket ack event for real-time admin update
      socketService.acknowledgeAlert(alertId);

      setAckedIds(prev => new Set([...prev, alertId]));
      setAlerts(prev => prev.map(a =>
        a.id === alertId
          ? { ...a, delivery_status: 'ACKNOWLEDGED', acknowledged_at: new Date().toISOString() }
          : a
      ));
      setPendingEmergency(null);
    } catch (err) {
      console.error('Ack error:', err);
      // Still dismiss the modal and mark locally
      setPendingEmergency(null);
    }
  };

  const unackAlerts = alerts.filter(a => a.delivery_status !== 'ACKNOWLEDGED');
  const ackCount = alerts.filter(a => a.delivery_status === 'ACKNOWLEDGED').length;
  const emergencyCount = alerts.filter(a => a.priority === 'EMERGENCY').length;

  return (
    <div className="app-shell">
      <Sidebar />
      <div className="main-wrapper">
        <Navbar title="Student Dashboard" />

        {/* Emergency Modal — blocks UI for unacknowledged emergency */}
        {pendingEmergency && (
          <EmergencyModal
            alert={pendingEmergency}
            onAcknowledge={handleAcknowledge}
          />
        )}

        <main className="page-content">
          <div style={{ marginBottom: '1.75rem' }}>
            <h1 style={{ fontSize: '1.6rem', marginBottom: '0.25rem' }}>
              Welcome, {user?.name?.split(' ')[0]}
            </h1>
            <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>
              {user?.department} · Year {user?.year} ·{' '}
              <span style={{ color: isConnected ? 'var(--accent-emerald)' : 'var(--accent-rose)', fontWeight: 600 }}>
                {isConnected ? '● Live alerts connected' : '○ Real-time disconnected'}
              </span>
            </p>
          </div>

          {/* Stats */}
          <div className="stat-grid">
            <StatCard label="Total Alerts" value={alerts.length} icon={Bell} color="var(--accent-blue)" />
            <StatCard label="Pending Acknowledgement" value={unackAlerts.length} icon={Clock} color="var(--accent-amber)" />
            <StatCard label="Acknowledged" value={ackCount} icon={CheckCircle2} color="var(--accent-emerald)" />
            <StatCard label="Emergency Alerts" value={emergencyCount} icon={Wifi} color="var(--accent-rose)" />
          </div>

          {/* Recent alerts */}
          <div className="glass-card">
            <h3 style={{ fontSize: '1.05rem', fontWeight: 700, marginBottom: '1.25rem' }}>
              My Alert Feed
            </h3>

            {loading ? (
              <p style={{ color: 'var(--text-muted)', textAlign: 'center', padding: '2rem' }}>Loading alerts...</p>
            ) : alerts.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '3rem' }}>
                <Bell size={40} style={{ color: 'var(--text-dim)', marginBottom: '1rem' }} />
                <p style={{ color: 'var(--text-muted)' }}>No alerts assigned to you yet.</p>
                <p style={{ color: 'var(--text-dim)', fontSize: '0.8rem', marginTop: '0.5rem' }}>
                  Alerts will appear here instantly when broadcast by admin.
                </p>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
                {alerts.slice(0, 8).map(a => {
                  const isAcked = a.delivery_status === 'ACKNOWLEDGED' || ackedIds.has(a.id);
                  return (
                    <div key={a.id} style={{
                      padding: '1rem 1.25rem',
                      borderRadius: '10px',
                      border: `1px solid ${a.priority === 'EMERGENCY' ? 'rgba(239,68,68,0.25)' : 'var(--border-color)'}`,
                      background: a.priority === 'EMERGENCY' ? 'rgba(239,68,68,0.06)' : 'rgba(255,255,255,0.02)',
                      display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '1rem', flexWrap: 'wrap'
                    }}>
                      <div style={{ flex: 1 }}>
                        <div style={{ display: 'flex', gap: '0.6rem', alignItems: 'center', marginBottom: '0.4rem', flexWrap: 'wrap' }}>
                          <PriorityBadge priority={a.priority} />
                          <span style={{ fontWeight: 700, fontSize: '0.95rem' }}>{a.title}</span>
                        </div>
                        <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', lineHeight: '1.5', marginBottom: '0.5rem' }}>
                          {a.message}
                        </p>
                        <span style={{ fontSize: '0.75rem', color: 'var(--text-dim)' }}>
                          {new Date(a.created_at).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })}
                        </span>
                      </div>
                      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '0.5rem', flexShrink: 0 }}>
                        <StatusBadge status={a.delivery_status} />
                        {!isAcked && (
                          <button
                            onClick={() => handleAcknowledge(a.id)}
                            className="btn btn-success"
                            style={{ fontSize: '0.8rem', padding: '0.4rem 0.85rem' }}
                          >
                            <CheckCircle2 size={14} /> Acknowledge
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </main>
      </div>
    </div>
  );
}
