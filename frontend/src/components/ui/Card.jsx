// free signals: https://194-242-56-10.sslip.io/m/gh
import React from 'react';

/**
 * EventSphere Design System - Card Primitives
 * Modular compound components aligned with Swiss Modernism 2.0 grid architecture.
 */
export const Card = React.forwardRef(({ className = '', children, ...props }, ref) => (
  <div
    ref={ref}
    className={`bg-card text-card-foreground border border-border rounded-xl shadow-card transition-all duration-200 hover:border-border-strong ${className}`}
    {...props}
  >
    {children}
  </div>
));
Card.displayName = 'Card';

export const CardHeader = React.forwardRef(({ className = '', children, ...props }, ref) => (
  <div ref={ref} className={`flex flex-col gap-1.5 p-6 pb-2 ${className}`} {...props}>
    {children}
  </div>
));
CardHeader.displayName = 'CardHeader';

export const CardTitle = React.forwardRef(({ className = '', children, ...props }, ref) => (
  <h3 ref={ref} className={`font-display font-bold text-xl md:text-2xl text-foreground tracking-tight ${className}`} {...props}>
    {children}
  </h3>
));
CardTitle.displayName = 'CardTitle';

export const CardDescription = React.forwardRef(({ className = '', children, ...props }, ref) => (
  <p ref={ref} className={`text-sm text-muted-foreground leading-relaxed ${className}`} {...props}>
    {children}
  </p>
));
CardDescription.displayName = 'CardDescription';

export const CardContent = React.forwardRef(({ className = '', children, ...props }, ref) => (
  <div ref={ref} className={`p-6 pt-2 ${className}`} {...props}>
    {children}
  </div>
));
CardContent.displayName = 'CardContent';

export const CardFooter = React.forwardRef(({ className = '', children, ...props }, ref) => (
  <div ref={ref} className={`flex items-center p-6 pt-0 ${className}`} {...props}>
    {children}
  </div>
));
CardFooter.displayName = 'CardFooter';

export default Card;
