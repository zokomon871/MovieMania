'use client';

import React, { useId } from 'react';
import { X, Keyboard } from 'lucide-react';
import { AccessibleModal } from '@/components/common/AccessibleModal';

interface ShortcutsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const SHORTCUTS = [
  { key: '⌘K / /', desc: 'Open global spotlight search' },
  { key: 'Space / K', desc: 'Play / Pause live stream' },
  { key: 'M', desc: 'Mute / Unmute audio' },
  { key: '↑ / ↓', desc: 'Volume up / down' },
  { key: 'N / P', desc: 'Next / Previous channel' },
  { key: 'L', desc: 'Jump to live edge' },
  { key: 'G', desc: 'Show / Hide channel guide' },
  { key: 'F', desc: 'Toggle fullscreen (or double-click video)' },
  { key: 'A', desc: 'Cycle picture size (Fit, Zoom, Stretch)' },
  { key: 'Esc', desc: 'Close video player or dialog' },
];

export function ShortcutsModal({ isOpen, onClose }: ShortcutsModalProps) {
  const titleId = useId();

  return (
    <AccessibleModal isOpen={isOpen} onClose={onClose} ariaLabelledBy={titleId}>
      <div className="modal-card">
        <div className="modal-header">
          <h2 id={titleId} className="modal-title">
            <Keyboard size={20} color="var(--accent-text)" aria-hidden="true" />
            <span>Keyboard Shortcuts</span>
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="modal-close-btn"
            aria-label="Close keyboard shortcuts"
          >
            <X size={18} aria-hidden="true" />
          </button>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
          {SHORTCUTS.map((s) => (
            <div key={s.key} className="shortcut-row">
              <span className="shortcut-desc">{s.desc}</span>
              <kbd className="shortcut-kbd">{s.key}</kbd>
            </div>
          ))}
        </div>
      </div>
    </AccessibleModal>
  );
}
