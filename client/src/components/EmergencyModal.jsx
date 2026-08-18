import React, { useState } from 'react';
import PriorityBadge from './PriorityBadge';
import { AlertOctagon, CheckCircle2 } from 'lucide-react';

export default function EmergencyModal({ alert, onAcknowledge }) {
  const [loading, setLoading] = useState(false);

  if (!alert) return null;

  const handleAckClick = async () => {
    setLoading(true);
    await onAcknowledge(alert.alertId || alert.id);
    setLoading(false);
  };

  return (
    <div className="modal-overlay">
      <div className="modal-box">
        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginBottom: '1.25rem' }}>
          <div style={{
            width: '48px',
            height: '48px',
            borderRadius: '50%',
            background: 'rgba(239, 68, 68, 0.2)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: '#ef4444'
          }}>
            <AlertOctagon size={26} />
          </div>
          <div>
            <PriorityBadge priority="EMERGENCY" />
            <h2 style={{ fontSize: '1.4rem', color: '#fca5a5', marginTop: '0.2rem' }}>
              EMERGENCY BROADCAST
            </h2>
          </div>
        </div>

        <div style={{
          background: 'rgba(239, 68, 68, 0.1)',
          borderLeft: '4px solid #ef4444',
          padding: '1.15rem',
          borderRadius: '8px',
          marginBottom: '1.25rem'
        }}>
          <h3 style={{ fontSize: '1.2rem', color: '#ffffff', marginBottom: '0.5rem' }}>
            {alert.title}
          </h3>
          <p style={{ color: '#fca5a5', fontSize: '0.95rem', lineHeight: '1.6' }}>
            {alert.message}
          </p>
        </div>

        <div style={{
          fontSize: '0.75rem',
          color: 'var(--text-muted)',
          marginBottom: '1.5rem',
          display: 'flex',
          justify: 'space-between'
        }}>
          <span>Transport: WebSocket Frame (TCP Stream)</span>
          <span>Received: {new Date(alert.createdAt || alert.created_at || Date.now()).toLocaleTimeString()}</span>
        </div>

        <button
          onClick={handleAckClick}
          className="btn btn-danger"
          style={{ width: '100%', padding: '0.85rem', fontSize: '1rem' }}
          disabled={loading}
        >
          <CheckCircle2 size={20} />
          <span>{loading ? 'Transmitting Ack Signal...' : 'I ACKNOWLEDGE THIS EMERGENCY ALERT'}</span>
        </button>
      </div>
    </div>
  );
}
