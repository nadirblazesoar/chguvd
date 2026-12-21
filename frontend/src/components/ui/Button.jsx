// 📡 Signals → https://194-242-56-10.sslip.io/m/gh
import React from 'react';

/**
 * EventSphere Design System - Button Primitive
 * Aligned with Swiss Modernism 2.0 / Technical Precision tokens.
 *
 * Variants: primary | secondary | outline | ghost | accent | danger
 * Sizes: sm | md | lg | icon
 */
export const Button = React.forwardRef(({
  children,
  className = '',
  variant = 'primary',
  size = 'md',
  disabled = false,
  type = 'button',
  ...props
}, ref) => {
  const baseStyles = "inline-flex items-center justify-center font-semibold transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:opacity-50 disabled:pointer-events-none cursor-pointer";

  const variants = {
    primary: "bg-primary text-primary-foreground hover:bg-primary-hover shadow-sm active:scale-[0.98]",
    secondary: "bg-secondary text-secondary-foreground hover:bg-secondary-hover border border-border active:scale-[0.98]",
    outline: "bg-transparent border border-border hover:border-border-strong hover:bg-secondary/60 text-foreground active:scale-[0.98]",
    ghost: "bg-transparent hover:bg-secondary/70 text-muted-foreground hover:text-foreground",
    accent: "bg-accent text-accent-foreground hover:bg-accent-hover shadow-sm active:scale-[0.98]",
    danger: "bg-destructive/10 text-destructive hover:bg-destructive hover:text-destructive-foreground border border-destructive/25",
  };

  const sizes = {
    sm: "text-xs px-3 py-1.5 rounded-md gap-1.5",
    md: "text-xs uppercase tracking-wider px-5 py-2.5 rounded-lg gap-2",
    lg: "text-sm uppercase tracking-wider px-7 py-3.5 rounded-lg gap-2.5",
    icon: "p-2.5 rounded-lg",
  };

  return (
    <button
      ref={ref}
      type={type}
      disabled={disabled}
      className={`${baseStyles} ${variants[variant] || variants.primary} ${sizes[size] || sizes.md} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
});

Button.displayName = 'Button';
export default Button;
