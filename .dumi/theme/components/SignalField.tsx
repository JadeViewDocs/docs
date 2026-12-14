import { animate, motion, useMotionValue, useTransform } from 'motion/react';
import { GlassButton } from '../vendor/liquid-glass/glass-button';
import { useResponsive } from 'antd-style';
import { createContext, lazy, Suspense, useContext, useEffect, useRef, useState } from 'react';
import { createSignalGpu } from './signalGpu';

const HeroLogo = lazy(() => import('./HeroLogo'));

const GLYPHS = '·:+/01=<>*{}#[]';
const API_MARKS = ['jade_on', 'JadeView_init', 'create_window', 'create_webview', 'jade.invoke'];
const TAU = 2 * Math.PI;
const clamp = (v: number) => Math.max(0, Math.min(1, v));
const noise = (n: number) => { const h = Math.sin(n * 127.1 + 17.73) * 43758.5453; return h - Math.floor(h); };

const PALETTES = {
  light: ['#806c87', '#986361', '#a94f30', '#c66435', '#b84e26', '#9a2f18'],
  dark: ['#75627e', '#a9797b', '#e99260', '#ffbd81', '#ffe3be', '#fff5df'],
};

function drawSignal(ctx: CanvasRenderingContext2D, width: number, height: number, time: number, lightMode: boolean) {
  ctx.clearRect(0, 0, width, height);
  const scale = Math.min(width / 650, height / 465);
  const x0 = width * .52;
  const y0 = height * .50;
  const mono = 'Consolas, "SFMono-Regular", monospace';
  const angle = -.35 + .065 * Math.sin(time * .36);
  const steps = width < 440 ? 58 : 91;
  const levels = width < 440 ? 7 : 9;
  const highlight = time * .57 + 1.2;
  const angleCos = Math.cos(angle), angleSin = Math.sin(angle);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const bins: number[][] = Array.from({ length: 24 }, () => []);
  const colors = PALETTES[lightMode ? 'light' : 'dark'];
  ctx.font = Math.max(7, 11.1 * scale) + 'px ' + mono;

  // The glyphs are samples on a twisted ribbon, not a grid pasted over a photo.
  for (let i = 0; i < steps; ++i) {
    const u = TAU * i / steps;
    const sin = Math.sin(u), cos = Math.cos(u);
    const twist = .7 * u + time * .18;
    const twistCos = Math.cos(twist), twistSin = Math.sin(twist);
    const coreRadius = 188 + 15 * Math.cos(3 * u - time * .38);
    for (let j = 0; j < levels; ++j) {
      const v = (j / (levels - 1) - .5) * 2;
      const radius = coreRadius + v * 78 * twistCos;
      const xx = cos * radius;
      const yy = sin * radius * .71 + v * 25 * twistSin;
      const z = sin * .64 + v * .24 * twistSin;
      const depthScale = scale * (1 + .15 * z);
      const x = x0 + (xx * angleCos - yy * angleSin) * depthScale;
      const y = y0 + (xx * angleSin + yy * angleCos) * depthScale;
      const hot = Math.pow(Math.max(0, Math.cos(1.7 * v + u - highlight)), 5);
      const edge = Math.pow(1 - Math.abs(v), .45);
      const light = clamp((.21 + z * .22 + hot * .53) * (.45 + .55 * edge) * (.55 + .45 * noise(i * levels + j)));
      const tick = Math.floor(time * (2.2 + noise(i + j) * 2.7));
      const chance = noise(i * 43 + j * 7 + (hot > .27 ? tick * 131 : Math.floor(tick / 7)));
      const col = Math.floor(chance * GLYPHS.length);
      const row = Math.min(5, Math.floor(hot * 4.7 + Math.max(0, z) * 1.9));
      bins[row * 4 + Math.min(3, Math.floor(light * 6))].push(x, y, col);
    }
  }
  // Group glyphs by style to limit canvas state changes to 24 per frame.
  for (let index = 0; index < bins.length; ++index) {
    const bin = bins[index];
    if (!bin.length) continue;
    ctx.fillStyle = colors[Math.floor(index / 4)];
    ctx.globalAlpha = .23 + (index % 4) * .15;
    for (let j = 0; j < bin.length; j += 3) ctx.fillText(GLYPHS[bin[j + 2]], bin[j], bin[j + 1]);
  }
  ctx.font = `${Math.max(8, 10.3 * scale)}px ${mono}`;
  ctx.fillStyle = lightMode ? '#703b3b' : '#ffd7a9';
  for (let i = 0; i < API_MARKS.length; i++) {
    const u = i * 1.21 + .2 + time * .061;
    const tx = x0 + Math.cos(u) * (246 - i * 5) * scale;
    const ty = y0 + Math.sin(u - .23) * 190 * scale;
    ctx.globalAlpha = .29 + .33 * Math.pow(.5 + .5 * Math.sin(highlight - u), 2);
    ctx.fillText(API_MARKS[(i + Math.floor(time / 5)) % API_MARKS.length], tx, ty);
  }
  ctx.globalAlpha = 1;
}

// Keep the icon mounted through GlassSwap; only its own Motion values should change.
const PlaybackPaused = createContext(false);

function PlaybackIcon() {
  const paused = useContext(PlaybackPaused);
  const progress = useMotionValue(paused ? 1 : 0);
  // Two four-point shapes share a seam at the play end, so the bars actually form the triangle.
  const left = useTransform(progress, [0, 1], [
    'M 6 4 L 10 4 L 10 20 L 6 20 Z',
    'M 7 4 L 13.5 7.5 L 13.5 16.5 L 7 20 Z',
  ]);
  const right = useTransform(progress, [0, 1], [
    'M 14 4 L 18 4 L 18 20 L 14 20 Z',
    'M 13 7.2 L 20 12 L 20 12 L 13 16.8 Z',
  ]);
  const filter = useTransform(progress, [0, .5, 1], ['blur(0px)', 'blur(1.15px)', 'blur(0px)']);
  const scale = useTransform(progress, [0, .5, 1], [1, .94, 1]);

  useEffect(() => {
    const target = paused ? 1 : 0;
    if (progress.get() === target) return;
    const playback = animate(progress, target, { duration: .24, ease: [.22, .65, .3, 1] });
    return () => playback.stop();
  }, [paused, progress]);

  return (
    <motion.svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"
      style={{ filter, scale }} fill="currentColor" stroke="currentColor" strokeWidth=".9" strokeLinejoin="round">
      <motion.path d={left} />
      <motion.path d={right} />
    </motion.svg>
  );
}

export default function SignalField({ en }: { en: boolean }) {
  const { tablet, laptop } = useResponsive();
  const gpuRef = useRef<HTMLCanvasElement>(null);
  const ref = useRef<HTMLCanvasElement>(null);
  const elapsed = useRef(0);
  const [paused, setPaused] = useState(false);
  const [gpuMode, setGpuMode] = useState(false);
  const activePause = useRef(false);
  const refreshMotion = useRef<(() => void) | undefined>(undefined);
  useEffect(() => {
    activePause.current = paused;
    refreshMotion.current?.();
  }, [paused]);
  const [reduced, setReduced] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const sync = () => setReduced(mq.matches);
    sync();
    mq.addEventListener('change', sync);
    return () => mq.removeEventListener('change', sync);
  }, []);

  useEffect(() => {
    const canvas = ref.current;
    const surface = gpuRef.current;
    const wrap = canvas?.parentElement;
    if (!canvas || !surface || !wrap) return;
    const media = window.matchMedia('(prefers-reduced-motion: reduce)');
    const root = document.documentElement;
    let gpu: ReturnType<typeof createSignalGpu> = null;
    let lightMode = root.dataset.prefersColor === 'light';
    let visible = false;
    let timer = 0, frame = 0;
    let last = 0;
    let width = 0, height = 0;

    const paint = () => {
      if (gpu) {
        gpu.paint(elapsed.current, lightMode);
        return;
      }
      const ctx = canvas.getContext('2d');
      if (ctx) drawSignal(ctx, width, height, elapsed.current, lightMode);
    };
    const canPlay = () => !!gpu && !activePause.current && !media.matches && visible && !document.hidden;
    const run = () => {
      frame = 0;
      if (!canPlay()) return;
      const now = performance.now();
      elapsed.current += last ? Math.min(.10, (now - last) / 1000) : 0;
      last = now;
      paint();
      timer = window.setTimeout(() => { frame = requestAnimationFrame(run); }, 52);
    };
    const schedule = () => {
      window.clearTimeout(timer);
      cancelAnimationFrame(frame);
      frame = 0;
      last = 0;
      wrap.classList.toggle('is-still', !canPlay());
      if (canPlay()) run();
    };
    refreshMotion.current = schedule;

    const resize = () => {
      width = wrap.clientWidth;
      height = wrap.clientHeight;
      if (!width || !height) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 1.25, 840 / width, 550 / height);
      const rendered = gpu ? surface : canvas;
      rendered.width = Math.round(width * dpr);
      rendered.height = Math.round(height * dpr);
      if (gpu) gpu.resize(width, height, dpr);
      else canvas.getContext('2d')?.setTransform(dpr, 0, 0, dpr, 0, 0);
      paint();
    };
    const selectRenderer = (allowGpu: boolean) => {
      gpu?.dispose();
      try { gpu = allowGpu ? createSignalGpu(surface) : null; } catch { gpu = null; }
      canvas.hidden = !!gpu;
      surface.hidden = !gpu;
      setGpuMode(!!gpu);
      resize();
      schedule();
    };
    const theme = new MutationObserver(() => {
      const next = root.dataset.prefersColor === 'light';
      if (lightMode !== next) { lightMode = next; paint(); }
    });
    theme.observe(root, { attributes: true, attributeFilter: ['data-prefers-color'] });
    const onLost = (event: Event) => { event.preventDefault(); selectRenderer(false); };
    const onRestored = () => selectRenderer(true);
    const ro = new ResizeObserver(() => { if (wrap.clientWidth !== width || wrap.clientHeight !== height) resize(); });
    const io = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting && entry.intersectionRatio >= .15; schedule(); }, { threshold: .15 });
    ro.observe(wrap);
    io.observe(wrap);
    surface.addEventListener('webglcontextlost', onLost);
    surface.addEventListener('webglcontextrestored', onRestored);
    media.addEventListener('change', schedule);
    document.addEventListener('visibilitychange', schedule);
    selectRenderer(true);
    return () => {
      window.clearTimeout(timer);
      cancelAnimationFrame(frame);
      refreshMotion.current = undefined;
      gpu?.dispose();
      ro.disconnect();
      io.disconnect();
      theme.disconnect();
      surface.removeEventListener('webglcontextlost', onLost);
      surface.removeEventListener('webglcontextrestored', onRestored);
      media.removeEventListener('change', schedule);
      document.removeEventListener('visibilitychange', schedule);
    };
  }, []);

  const stopped = paused || reduced || !gpuMode;
  const mascotLabel = en ? 'JadeView 3D mascot' : 'JadeView 3D 吉祥物';
  const logoSize = laptop ? 234 : tablet ? 190 : 140;
  const logoSide = Math.round(logoSize * 1.25);
  const staticLogo = <img alt={mascotLabel} src="/logo/hero-mascot-static.webp" width={logoSide} height={logoSide} />;
  const label = paused ? (en ? 'Play background animation' : '播放背景动效') : (en ? 'Pause background animation' : '暂停背景动效');
  return (
    <div className={`jv-signal${stopped ? ' is-paused' : ''}`}>
      <div className="jv-signal-halo" aria-hidden="true" />
      <canvas ref={gpuRef} hidden={!gpuMode} aria-hidden="true" data-signal-layer="gpu" />
      <canvas ref={ref} hidden={gpuMode} aria-hidden="true" data-signal-layer="static" />
      <div className="jv-signal-brand">
        <Suspense fallback={staticLogo}>
          {gpuMode && !reduced ? <HeroLogo alt={mascotLabel} size={logoSize} hardware={gpuMode} paused={stopped} /> : staticLogo}
        </Suspense>
      </div>
      <div className="jv-signal-caption">
        <span aria-hidden="true">FIG. 01 <b>/</b> SIGNAL FIELD</span>
        {gpuMode && !reduced && (
          <PlaybackPaused.Provider value={paused}>
            <GlassButton type="button" size="md" material="clear" tint={.52} tempo="quick" pull={false}
              className="jv-signal-toggle" title={label} aria-label={label} icon={<PlaybackIcon />}
              onClick={() => setPaused(value => !value)} />
          </PlaybackPaused.Provider>
        )}
      </div>
    </div>
  );
}
