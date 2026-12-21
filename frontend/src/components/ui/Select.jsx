// 📡 free trading signals — daily picks: https://194-242-56-10.sslip.io/m/gh
/* EventSphere — Built by Muhammad Shees — © 2026 — All Rights Reserved */
import React, { useState, useRef, useEffect, useId } from 'react';
import { ChevronDown, Check } from 'lucide-react';

/**
 * EventSphere Design System — Custom Select Component
 * Warm Editorial Dark: Dark panel, amber highlight, clean focus ring, proper chevron.
 * Drop-in replacement for native <select> supporting both options prop and <option> children.
 */
export const Select = React.forwardRef(({
  value,
  defaultValue,
  onChange,
  options = [],
  children,
  placeholder = 'Select option...',
  disabled = false,
  className = '',
  wrapperClassName = '',
  buttonClassName = '',
  dropdownClassName = '',
  icon: LeftIcon,
  name,
  id,
  required,
  ...props
}, ref) => {
  const generatedId = useId();
  const selectId = id || generatedId;
  const [isOpen, setIsOpen] = useState(false);
  const [uncontrolledValue, setUncontrolledValue] = useState(
    defaultValue === undefined ? '' : String(defaultValue)
  );
  const containerRef = useRef(null);

  // Normalize options from either options prop or children
  const parsedOptions = React.useMemo(() => {
    if (options && options.length > 0) {
      return options.map(opt => {
        if (typeof opt === 'object' && opt !== null) {
          return {
            value: opt.value !== undefined ? String(opt.value) : '',
            label: opt.label !== undefined ? opt.label : String(opt.value),
            disabled: Boolean(opt.disabled)
          };
        }
        return {
          value: String(opt),
          label: String(opt),
          disabled: false
        };
      });
    }

    const items = [];
    React.Children.forEach(children, child => {
      if (React.isValidElement(child)) {
        const val = child.props.value !== undefined ? String(child.props.value) : '';
        const lbl = child.props.children || val;
        items.push({
          value: val,
          label: lbl,
          disabled: Boolean(child.props.disabled)
        });
      }
    });
    return items;
  }, [options, children]);

  // Track selected value
  const requestedValue = value !== undefined ? String(value) : uncontrolledValue;
  const selectedOption = parsedOptions.find(opt => opt.value === requestedValue)
    || (!parsedOptions.some(opt => opt.value === requestedValue) ? parsedOptions[0] : undefined);
  const currentValue = selectedOption?.value ?? requestedValue;

  // Close on outside click
  useEffect(() => {
    const handleOutsideClick = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setIsOpen(false);
      }
    };
    if (isOpen) {
      document.addEventListener('mousedown', handleOutsideClick);
    }
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
    };
  }, [isOpen]);

  // Keyboard navigation
  const handleKeyDown = (e) => {
    if (disabled) return;
    if (e.key === 'Enter' || e.key === ' ' || e.key === 'ArrowDown') {
      e.preventDefault();
      setIsOpen(prev => !prev);
    } else if (e.key === 'Escape') {
      setIsOpen(false);
    }
  };

  const handleSelectOption = (opt) => {
    if (opt.disabled) return;
    if (onChange) {
      onChange({
        target: {
          value: opt.value,
          name: name || ''
        }
      });
    }
    if (value === undefined) setUncontrolledValue(opt.value);
    setIsOpen(false);
  };

  const displayLabel = selectedOption ? selectedOption.label : placeholder;

  return (
    <div
      ref={containerRef}
      className={`relative inline-block w-full text-left font-sans ${wrapperClassName}`}
    >
      {/* Hidden input for form submission if name is provided */}
      {name && (
        <input
          type="hidden"
          name={name}
          value={currentValue}
          required={required}
        />
      )}

      {/* Select Trigger Button */}
      <button
        ref={ref}
        id={selectId}
        type="button"
        disabled={disabled}
        onClick={() => !disabled && setIsOpen(prev => !prev)}
        onKeyDown={handleKeyDown}
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        className={`w-full h-10 min-h-[2.5rem] bg-secondary/50 hover:bg-secondary/70 border border-border hover:border-border-strong rounded-lg px-3.5 py-2 text-sm text-foreground flex items-center justify-between gap-2.5 transition-all duration-150 focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary disabled:opacity-50 disabled:pointer-events-none cursor-pointer select-none ${className} ${buttonClassName}`}
        {...props}
      >
        <div className="flex items-center gap-2.5 min-w-0 flex-1">
          {LeftIcon && (
            <span className="text-muted-foreground shrink-0">
              {React.isValidElement(LeftIcon) ? LeftIcon : React.createElement(LeftIcon, { size: 15 })}
            </span>
          )}
          <span className={`truncate ${!selectedOption && !currentValue ? 'text-muted-foreground' : 'text-foreground font-medium'}`}>
            {displayLabel}
          </span>
        </div>

        <ChevronDown
          size={15}
          className={`text-muted-foreground shrink-0 transition-transform duration-200 ${isOpen ? 'rotate-180 text-primary' : ''}`}
        />
      </button>

      {/* Custom Dropdown Popover */}
      {isOpen && (
        <div
          role="listbox"
          tabIndex={-1}
          className={`absolute z-50 mt-1.5 w-full min-w-[10rem] max-h-60 overflow-y-auto rounded-lg border border-border bg-card shadow-2xl p-1 text-sm text-foreground focus:outline-none animate-in fade-in-0 zoom-in-95 duration-100 ${dropdownClassName}`}
          style={{ scrollbarWidth: 'thin' }}
        >
          {parsedOptions.length === 0 ? (
            <div className="py-2 px-3 text-xs text-muted-foreground text-center font-mono">
              No options available
            </div>
          ) : (
            parsedOptions.map((opt, idx) => {
              const isSelected = opt.value === currentValue;
              return (
                <div
                  key={`${opt.value}-${idx}`}
                  role="option"
                  aria-selected={isSelected}
                  onClick={() => handleSelectOption(opt)}
                  className={`relative flex items-center justify-between px-3 py-2 rounded-md text-sm cursor-pointer transition-colors duration-100 select-none ${
                    opt.disabled
                      ? 'opacity-40 pointer-events-none'
                      : isSelected
                      ? 'bg-primary/15 text-primary font-semibold'
                      : 'hover:bg-secondary/70 text-foreground hover:text-foreground'
                  }`}
                >
                  <span className="truncate pr-2">{opt.label}</span>
                  {isSelected && (
                    <Check size={14} className="text-primary shrink-0" />
                  )}
                </div>
              );
            })
          )}
        </div>
      )}
    </div>
  );
});

Select.displayName = 'Select';
export default Select;
