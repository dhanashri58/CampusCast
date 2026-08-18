import React from 'react';
import { CheckCircle2, Clock, Wifi, WifiOff } from 'lucide-react';

export default function StatusBadge({ status }) {
  const s = status ? status.toUpperCase() : 'PENDING';

  let icon = <Clock size={12} />;
  if (s === 'ACKNOWLEDGED') icon = <CheckCircle2 size={12} />;
  if (s === 'DELIVERED') icon = <Wifi size={12} />;

  return (
    <span className={`badge-status ${s}`}>
      {icon}
      <span>{s}</span>
    </span>
  );
}
