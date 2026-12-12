import { useEffect, useState, type ReactNode } from 'react';
import { fetchPublicMediaDataUrl } from '../firebase/chronicleService';

interface ResolvedMediaImageProps {
  src?: string | null;
  alt: string;
  className?: string;
  fallback?: ReactNode;
}

export function ResolvedMediaImage({
  src,
  alt,
  className = '',
  fallback = null,
}: ResolvedMediaImageProps) {
  const trimmed = (src || '').trim();
  const [resolvedUrl, setResolvedUrl] = useState<string>(() =>
    trimmed.startsWith('publicblob://') ? '' : trimmed
  );
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let active = true;
    setFailed(false);

    if (!trimmed) {
      setResolvedUrl('');
      return () => {
        active = false;
      };
    }

    if (!trimmed.startsWith('publicblob://')) {
      setResolvedUrl(trimmed);
      return () => {
        active = false;
      };
    }

    setResolvedUrl('');
    void fetchPublicMediaDataUrl(trimmed).then((dataUrl) => {
      if (!active) return;
      if (dataUrl) {
        setResolvedUrl(dataUrl);
      } else {
        setFailed(true);
      }
    });

    return () => {
      active = false;
    };
  }, [trimmed]);

  if (!trimmed || failed) {
    return <>{fallback}</>;
  }

  if (!resolvedUrl) {
    return (
      <div
        className={`animate-pulse bg-[#141C19] ${className}`}
        aria-label={alt}
      />
    );
  }

  return (
    <img
      src={resolvedUrl}
      alt={alt}
      referrerPolicy="no-referrer"
      className={className}
      onError={() => setFailed(true)}
    />
  );
}
