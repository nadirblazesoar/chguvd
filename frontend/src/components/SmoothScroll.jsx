// free signals: https://194-242-56-10.sslip.io/m/gh
import { ReactLenis } from 'lenis/react';
import React from 'react';

/**
 * @component SmoothScroll
 * @description Application-wide smooth scrolling using Lenis.
 */
export default function SmoothScroll({ children }) {
  
  const lenisOptions = {
    lerp: 0.1,         // Smoothness factor (0.1 is perfect balance)
    duration: 1.2,     // Thoda fast rakha hai taaki navigation boring na ho
    smoothWheel: true,
    wheelMultiplier: 1, // Standard mouse wheel speed
    infinite: false,
  };

  return (
    // 'root' prop poori window par scroll apply karega
    <ReactLenis root options={lenisOptions}>
      <div className="min-h-screen bg-background text-foreground">
        {children}
      </div>
    </ReactLenis>
  );
}