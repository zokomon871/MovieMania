import React from 'react';

interface StatusBadgeProps {
  isOffline: boolean;
  isVerified: boolean;
  quality?: string;
}

export function StatusBadge({ isOffline, isVerified, quality }: StatusBadgeProps) {
  if (isOffline) {
    return (
      <span className="badge badge-offline" title="Broadcast feed is offline or not working">
        <span className="pulse-dot-red" aria-hidden="true" />
        <span>OFFLINE</span>
      </span>
    );
  }

  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
      {isVerified ? (
        <span className="badge badge-online" title="Verified High Reliability Broadcast Stream">
          <span
            className="pulse-dot"
            style={{ background: '#10b981', boxShadow: '0 0 8px #10b981' }}
            aria-hidden="true"
          />
          <span>24/7 LIVE</span>
        </span>
      ) : (
        <span className="badge badge-community" title="Community Broadcast Feed">
          <span
            className="pulse-dot"
            style={{ background: '#f59e0b', boxShadow: '0 0 8px #f59e0b' }}
            aria-hidden="true"
          />
          <span>COMMUNITY</span>
        </span>
      )}
      {quality && <span className="badge badge-quality">{quality}</span>}
    </div>
  );
}
