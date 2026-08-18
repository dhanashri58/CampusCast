import React from 'react';
import { AlertOctagon, AlertTriangle, Info } from 'lucide-react';

export default function PriorityBadge({ priority }) {
  const p = priority ? priority.toUpperCase() : 'NORMAL';

  let icon = <Info size={13} />;
  if (p === 'EMERGENCY') icon = <AlertOctagon size={13} />;
  if (p === 'IMPORTANT') icon = <AlertTriangle size={13} />;

  return (
    <span className={`badge-priority ${p}`}>
      {icon}
      <span>{p}</span>
    </span>
  );
}
