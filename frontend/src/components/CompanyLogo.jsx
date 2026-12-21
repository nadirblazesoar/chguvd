/* EventSphere — Built by Muhammad Shees — © 2026 — All Rights Reserved */
import React, { useState } from 'react';

/**
 * CompanyLogo Component
 * Anti-slop logo renderer:
 * - If real image logo exists, renders it.
 * - If logo is missing, empty, broken, or a colorful DiceBear/identicon glyph,
 *   renders an editorial monogram tile (initials in Fraunces serif display on an amber-tinted tile).
 */
export const CompanyLogo = ({ logoUrl, companyName, className = "h-24 w-full text-2xl" }) => {
  const [imageError, setImageError] = useState(false);

  const isIdenticon = Boolean(
    logoUrl &&
    (logoUrl.includes('dicebear') ||
     logoUrl.includes('identicon') ||
     logoUrl.includes('robohash') ||
     logoUrl.includes('avatar'))
  );

  const shouldRenderImage = logoUrl && !isIdenticon && !imageError;

  const initials = React.useMemo(() => {
    if (!companyName) return 'ES';
    const words = companyName.trim().split(/\s+/).filter(Boolean);
    if (words.length === 1) {
      return words[0].slice(0, 2).toUpperCase();
    }
    return (words[0][0] + words[1][0]).toUpperCase();
  }, [companyName]);

  if (shouldRenderImage) {
    return (
      <div className={`${className} rounded-lg bg-secondary/40 border border-border flex items-center justify-center overflow-hidden p-3`}>
        <img
          src={logoUrl}
          alt={companyName || 'Company'}
          className="max-h-full max-w-full object-contain transition-transform duration-300 group-hover:scale-105"
          onError={() => setImageError(true)}
        />
      </div>
    );
  }

  return (
    <div className={`${className} rounded-lg bg-primary/10 border border-primary/25 text-primary flex items-center justify-center select-none shadow-inner transition-colors duration-200 group-hover:bg-primary/15 group-hover:border-primary/40`}>
      <span className="font-display font-black tracking-tight leading-none italic">
        {initials}
      </span>
    </div>
  );
};

export default CompanyLogo;
