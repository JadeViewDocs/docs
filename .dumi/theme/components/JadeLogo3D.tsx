import { memo, useEffect, useRef, useState, type CSSProperties } from 'react';
import './JadeLogoMotion.css';

let accelerated: boolean | undefined;
function hasAcceleration() {
  if (accelerated !== undefined) return accelerated;
  try {
    // One capability probe for the site. No WebGL context is used to play an animation.
    const gl = document.createElement('canvas').getContext('webgl2', {
      failIfMajorPerformanceCaveat: true, powerPreference: 'low-power',
    });
    accelerated = Boolean(gl);
    gl?.getExtension('WEBGL_lose_context')?.loseContext();
  } catch {
    accelerated = false;
  }
  return accelerated;
}

export default memo(function JadeLogo3D({
  size = 32,
  fallback = '/favicon-ca0d8df22450.png',
  fallbackRadius = 9,
  overscan = 1.35,
  alt = 'JadeView',
  paused = false,
  hardware,
  style,
}: {
  size?: number;
  fallback?: string;
  fallbackRadius?: number;
  overscan?: number;
  alt?: string;
  paused?: boolean;
  hardware?: boolean;
  style?: CSSProperties;
}) {
  const host = useRef<HTMLSpanElement>(null);
  const [visible, setVisible] = useState(false);
  const [canPlay, setCanPlay] = useState(false);
  const [ready, setReady] = useState(false);
  const large = size >= 96;
  const filename = large ? '/logo/mascot-motion.webp' : '/logo/mascot-motion-compact.webp';
  const box = Math.round(size * overscan);

  useEffect(() => {
    const node = host.current;
    if (!node) return;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    const update = () => setCanPlay(!reduced.matches && !document.hidden && (hardware ?? hasAcceleration()));
    const observer = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting));
    observer.observe(node);
    update();
    reduced.addEventListener('change', update);
    document.addEventListener('visibilitychange', update);
    return () => {
      observer.disconnect();
      reduced.removeEventListener('change', update);
      document.removeEventListener('visibilitychange', update);
    };
  }, [hardware]);

  return (
    <span ref={host} role="img" aria-label={alt}
      className="jv-mascot"
      style={{ position: 'relative', display: 'inline-block', width: size, height: size, flexShrink: 0, ...style }}>
      <img alt="" src={fallback} width={large ? box : size} height={large ? box : size} aria-hidden="true"
        className="jv-mascot-still"
        style={{ borderRadius: fallbackRadius, opacity: canPlay && ready ? 0 : 1, objectFit: 'contain', inset: large ? (size - box) / 2 : 0 }} />
      {(ready || visible && canPlay) && (
        <span className="jv-mascot-clip" aria-hidden="true"
          style={{ width: box, height: box, inset: (size - box) / 2, opacity: canPlay && ready ? 1 : 0 }}>
          <img className="jv-mascot-sheet" alt="" src={filename} onLoad={() => setReady(true)}
            style={{ animationPlayState: visible && canPlay && !paused ? 'running' : 'paused' }} />
        </span>
      )}
    </span>
  );
});
