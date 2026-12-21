import React from 'react';

/**
 * EventSphere Design System - Input Primitive
 * Accessible form input supporting design system tokens.
 * Supports optional leading icon via `icon` / `leftIcon`.
 */
export const Input = React.forwardRef(({
  className = '',
  type = 'text',
  icon,
  leftIcon,
  containerClassName = '',
  ...props
}, ref) => {
  const IconComponent = icon || leftIcon;
  const hasCustomPaddingLeft = className.includes('pl-') || Boolean(IconComponent);
  const paddingX = hasCustomPaddingLeft ? (className.includes('pl-') ? 'pr-4' : 'pl-10 pr-4') : 'px-4';

  const inputElement = (
    <input
      type={type}
      ref={ref}
      className={`w-full bg-secondary/50 border border-border rounded-lg ${paddingX} py-2.5 text-sm text-foreground placeholder:text-muted-foreground transition-all duration-150 focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary disabled:opacity-50 disabled:pointer-events-none ${className}`}
      {...props}
    />
  );

  if (IconComponent) {
    return (
      <div className={`relative w-full ${containerClassName}`}>
        <div className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground pointer-events-none flex items-center justify-center z-10 transition-colors">
          {React.isValidElement(IconComponent) 
            ? IconComponent 
            : React.createElement(IconComponent, { size: 16 })}
        </div>
        {inputElement}
      </div>
    );
  }

  return inputElement;
});

Input.displayName = 'Input';
export default Input;
