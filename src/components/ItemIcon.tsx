import React from 'react';
import { InventoryItem } from '../types/game';

interface ItemIconProps {
  type: InventoryItem['icon'];
  className?: string;
}

export const ItemIcon: React.FC<ItemIconProps> = ({ type, className = 'w-6 h-6' }) => {
  switch (type) {
    case 'brassKey':
    case 'silverKey':
    case 'goldKey':
    case 'key': {
      const stroke =
        type === 'brassKey'
          ? '#d9a962'
          : type === 'silverKey'
          ? '#cbd5e1'
          : type === 'goldKey'
          ? '#f5c451'
          : '#9ca3af';
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke={stroke} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
          <circle cx="7.5" cy="15.5" r="4.5" />
          <path d="m21 2-9.6 9.6" />
          <path d="m15.5 7.5 3 3L22 7l-3-3" />
        </svg>
      );
    }
    case 'note':
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="#e7d6b5" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className={className}>
          <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
          <polyline points="14 2 14 8 20 8" />
          <line x1="8" y1="13" x2="16" y2="13" />
          <line x1="8" y1="17" x2="13" y2="17" />
        </svg>
      );
    case 'lens':
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="#e2a856" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className={className}>
          <rect x="3" y="6" width="18" height="12" rx="2" />
          <path d="M8 10v4" />
          <path d="M12 10l4 0-3 4" />
        </svg>
      );
    case 'gearBronze':
    case 'gearSteel':
    case 'gearGold': {
      const color =
        type === 'gearBronze' ? '#cd8c48' : type === 'gearSteel' ? '#b8c4d4' : '#f2c14e';
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className={className}>
          <circle cx="12" cy="12" r="3.5" />
          <path d="M12 2v2.5M12 19.5V22M4.93 4.93l1.77 1.77M17.3 17.3l1.77 1.77M2 12h2.5M19.5 12H22M4.93 19.07l1.77-1.77M17.3 6.7l1.77-1.77" />
          <circle cx="12" cy="12" r="7.5" strokeDasharray="3 2" />
        </svg>
      );
    }
    case 'prism':
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="#7dd3fc" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className={className}>
          <polygon points="12 3 20 19 4 19 12 3" />
          <line x1="12" y1="3" x2="12" y2="19" />
        </svg>
      );
  }
};
