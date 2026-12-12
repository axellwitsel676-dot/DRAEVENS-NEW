import { useState } from 'react';
import { SealOfDraeven } from './ArcaneGeometry';

interface DimensionalImageProps {
  src: string;
  alt: string;
  title?: string;
  subtitle?: string;
  className?: string;
  imgClassName?: string;
}

export function DimensionalImage({
  src,
  alt,
  title,
  subtitle,
  className = '',
  imgClassName = '',
}: DimensionalImageProps) {
  const [hasError, setHasError] = useState(false);

  if (hasError || !src) {
    return (
      <div
        className={`relative flex flex-col items-center justify-center overflow-hidden bg-gradient-to-b from-[#10251B] via-[#0B1410] to-[#080B09] border border-[#BFC8C1]/15 p-6 text-center ${className}`}
        role="img"
        aria-label={alt}
      >
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(29,86,58,0.22),transparent_70%)]" />
        <SealOfDraeven className="relative z-10 h-12 w-12 text-[#BFC8C1]/50 mb-3" />
        {title && (
          <p className="relative z-10 font-serif text-lg tracking-wide text-[#E7ECE8]">
            {title}
          </p>
        )}
        {subtitle && (
          <p className="relative z-10 mt-1 text-xs tracking-widest uppercase text-[#BFC8C1]/65">
            {subtitle}
          </p>
        )}
      </div>
    );
  }

  return (
    <div className={`relative overflow-hidden bg-[#0B120E] ${className}`}>
      <img
        src={src}
        alt={alt}
        referrerPolicy="no-referrer"
        onError={() => setHasError(true)}
        className={`h-full w-full object-cover ${imgClassName}`}
      />
    </div>
  );
}
