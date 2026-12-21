// free signals: https://194-242-56-10.sslip.io/m/gh
import React from 'react';

/**
 * EventSphere Design System - Badge Primitive
 * Monospace micro-labels, status indicators, and category tags.
 */
export const Badge = ({
  children,
  className = '',
  variant = 'default',
  ...props
}) => {
  const baseStyles = "inline-flex items-center text-[10px] font-mono font-semibold uppercase tracking-wider px-2 py-0.5 rounded transition-colors";

  const variants = {
    default: "bg-secondary/80 text-secondary-foreground border border-border",
    primary: "bg-primary/12 text-primary border border-primary/25",
    accent: "bg-accent/12 text-primary border border-accent/30",
    success: "bg-success/12 text-success border border-success/25",
    warning: "bg-warning/12 text-warning border border-warning/25",
    destructive: "bg-destructive/12 text-destructive border border-destructive/25",
    outline: "border border-border text-muted-foreground bg-transparent",
    live: "bg-secondary/70 text-foreground border border-border",
  };

  return (
    <span className={`${baseStyles} ${variants[variant] || variants.default} ${className}`} {...props}>
      {variant === 'live' && (
        <span className="relative flex h-2 w-2 mr-2">
          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-success opacity-75"></span>
          <span className="relative inline-flex rounded-full h-2 w-2 bg-success"></span>
        </span>
      )}
      {children}
    </span>
  );
};

export default Badge;
