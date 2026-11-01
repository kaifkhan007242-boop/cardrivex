import React from 'react';
import './Card.css';

export const Card = ({
  children,
  className = '',
  elevated = false,
  glass = true,
  onClick,
  ...props
}) => {
  const classes = [
    'ui-card',
    glass ? 'card-glass' : '',
    elevated ? 'card-elevated' : '',
    onClick ? 'card-interactive' : '',
    className
  ].filter(Boolean).join(' ');

  return (
    <div className={classes} onClick={onClick} {...props}>
      {children}
    </div>
  );
};

export default Card;

