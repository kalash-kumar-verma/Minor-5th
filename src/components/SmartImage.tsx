import React, { useEffect, useState } from 'react';
import { ImageOff } from 'lucide-react';

interface SmartImageProps {
  src: string;
  thumbnailSrc?: string;
  alt: string;
  preferThumbnail?: boolean;
  className?: string;
  style?: React.CSSProperties;
  loading?: 'lazy' | 'eager';
  onClick?: () => void;
}

/**
 * Progressive, resilient image loader:
 * - Shows fast CDN thumbnail immediately while full-resolution src loads in background,
 *   eliminating multi-second blank frames on slow origins.
 * - Falls back automatically across direct URL -> server image proxy -> thumbnail CDN -> styled fallback.
 */
export const SmartImage: React.FC<SmartImageProps> = ({
  src,
  thumbnailSrc,
  alt,
  preferThumbnail = false,
  className = '',
  style,
  loading = 'lazy',
  onClick,
}) => {
  const candidates = React.useMemo(() => {
    const list: string[] = [];
    const add = (u?: string) => {
      if (u && !list.includes(u)) list.push(u);
    };

    if (preferThumbnail) {
      add(thumbnailSrc);
      add(src);
      if (src && src.startsWith('http')) {
        add(`/api/image-proxy?url=${encodeURIComponent(src)}`);
      }
    } else {
      add(src);
      if (src && src.startsWith('http')) {
        add(`/api/image-proxy?url=${encodeURIComponent(src)}`);
      }
      add(thumbnailSrc);
    }
    return list;
  }, [src, thumbnailSrc, preferThumbnail]);

  const [attemptIndex, setAttemptIndex] = useState(0);
  const [highResLoaded, setHighResLoaded] = useState(false);

  useEffect(() => {
    setAttemptIndex(0);
    setHighResLoaded(false);
  }, [src, thumbnailSrc, preferThumbnail]);

  const currentSrc = candidates[attemptIndex];
  const showInstantPreview =
    !preferThumbnail &&
    !highResLoaded &&
    Boolean(thumbnailSrc) &&
    thumbnailSrc !== currentSrc;

  if (!currentSrc) {
    return (
      <div
        className={`flex flex-col items-center justify-center gap-2 bg-[#16181F] text-[#7A8191] p-4 text-center ${className}`}
        style={style}
        role="img"
        aria-label={alt}
      >
        <ImageOff className="w-6 h-6 opacity-60" />
        <span className="text-xs line-clamp-2 max-w-[180px]">{alt}</span>
      </div>
    );
  }

  return (
    <>
      {showInstantPreview && thumbnailSrc && (
        <img
          src={thumbnailSrc}
          alt={alt}
          referrerPolicy="no-referrer"
          loading="eager"
          style={style}
          className={`${className} transition-opacity duration-200`}
          onClick={onClick}
        />
      )}
      <img
        src={currentSrc}
        alt={alt}
        referrerPolicy="no-referrer"
        loading={loading}
        style={style}
        className={`${className} ${showInstantPreview ? 'hidden' : ''}`}
        onClick={onClick}
        onLoad={() => setHighResLoaded(true)}
        onError={() => {
          setHighResLoaded(false);
          setAttemptIndex((prev) => prev + 1);
        }}
      />
    </>
  );
};
