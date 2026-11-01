import React from 'react';
import './Badge.css';

export const Badge = ({
  children,
  variant = 'gold', // 'gold' | 'default' | 'success' | 'outline'
  className = ''
}) => {
  return (
    <span className={`ui-badge badge-${variant} ${className}`}>
      {children}
    </span>
  );
};

export default Badge;

