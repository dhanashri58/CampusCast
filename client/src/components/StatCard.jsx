import React from 'react';

export default function StatCard({ label, value, icon: Icon, color = '#3b82f6', subtext }) {
  return (
    <div className="stat-card">
      <div>
        <div className="stat-val" style={{ color }}>{value}</div>
        <div className="stat-label">{label}</div>
        {subtext && <div style={{ fontSize: '0.7rem', color: 'var(--text-dim)', marginTop: '0.2rem' }}>{subtext}</div>}
      </div>
      {Icon && (
        <div className="stat-icon-bg" style={{ background: `${color}18`, color }}>
          <Icon size={24} />
        </div>
      )}
    </div>
  );
}
