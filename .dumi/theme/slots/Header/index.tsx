import { DESKTOP_NAV_GLASS_TINT, NavGlass } from '../../components/JadeLiquidSurface';
import { GlassButtonGroup, GlassButtonGroupItem } from '../../vendor/liquid-glass/glass-button-group';
import { useResponsive } from 'antd-style';
import { Link, useLocation } from 'dumi';
import { Github, Search } from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { memo, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { followGlass, GlassLayer } from '../../vendor/liquid-glass/glass-layer';
import type { CSSProperties, FocusEvent, PointerEvent } from 'react';
import { createPortal } from 'react-dom';
import { BottomGradientButton } from '@lobehub/ui/awesome';
import { siteSelectors, useSiteStore } from 'dumi-theme-lobehub/dist/store';
import Navbar from '../../components/JadeNavbar';
import { useRecentStableRelease } from '../../components/release-catalog';
import Burger from '../../components/JadeBurger';
import { Button } from '../../components/JadeLiquidControls';
import Logo3D from '../../components/JadeLogo3D';

// Keep the theme's original capsule even when GitHub rate-limits the count request.
function GithubButton() {
  const repoUrl = useSiteStore(siteSelectors.github);
  const [count, setCount] = useState<number | null>(null);

  useEffect(() => {
    if (!repoUrl) return;
    const key = `jadeview:github-stars:${repoUrl}`;
    try {
      const cached = JSON.parse(localStorage.getItem(key) ?? 'null');
      if (Number.isSafeInteger(cached?.count) && cached.count >= 0 && Date.now() - cached.at < 10 * 60_000) {
        setCount(cached.count);
        return;
      }
    } catch { /* Storage can be unavailable. */ }

    const controller = new AbortController();
    void fetch(repoUrl.replace('https://github.com/', 'https://api.github.com/repos/'), { signal: controller.signal })
      .then(async (res) => {
        if (!res.ok) return;
        const stars = (await res.json()).stargazers_count;
        if (controller.signal.aborted || !Number.isSafeInteger(stars) || stars < 0) return;
        setCount(stars);
        try { localStorage.setItem(key, JSON.stringify({ count: stars, at: Date.now() })); } catch {}
      }).catch(() => {});
    return () => controller.abort();
  }, [repoUrl]);

  if (!repoUrl) return null;
  return (
    <BottomGradientButton href={repoUrl} icon={Github} rel="noreferrer" target="_blank" aria-label="GitHub">
      {count === null ? '⭐️' : count > 1000 ? `${(count / 1000).toFixed(1)}K` : `${count} ⭐️`}
    </BottomGradientButton>
  );
}

function DesktopBrand({ base, pathname }: { base: string; pathname: string }) {
  const slot = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const host = slot.current;
    const rail = host?.parentElement;
    const pill = host?.firstElementChild;
    if (!host || !rail || !pill) return;
    // The whole row re-centers during reveal. Keep its glass canvases in sync.
    const resize = new ResizeObserver(() => followGlass(rail));
    resize.observe(pill);
    return () => resize.disconnect();
  }, []);

  return (
    <div className="jv-lg-brand-slot" ref={slot}>
      <GlassButtonGroup className="jv-lg-nav-pill jv-lg-brand-pill jv-lg-brand-reveal jv-lg-nav-chrome" aria-label="JadeView"
        material="clear" tint={DESKTOP_NAV_GLASS_TINT} tempo="quick" liveBackdrop data-jv-nav-glass="" data-jv-glass-route={pathname}>
        <GlassButtonGroupItem asChild reveal="JadeView">
          <Link to={base} aria-label="JadeView"><span data-jv-nav-logo=""><Logo3D size={32} /></span></Link>
        </GlassButtonGroupItem>
      </GlassButtonGroup>
    </div>
  );
}

function DesktopNav({ children, pathname }: React.PropsWithChildren<{ pathname: string }>) {
  const lensTarget = useRef<HTMLElement | null>(null);
  const [lens, setLens] = useState<{ target: HTMLElement; visible: boolean } | null>(null);
  const show = (event: FocusEvent<HTMLDivElement> | PointerEvent<HTMLDivElement>) => {
    const target = event.target as HTMLElement;
    const item = target.closest<HTMLElement>('.jv-lg-nav-target');
    if (!item || item === lensTarget.current || !event.currentTarget.contains(item)) return;
    lensTarget.current = item;
    setLens({ target: item, visible: true });
  };
  const clear = () => {
    lensTarget.current = null;
    setLens((previous) => previous?.visible ? { ...previous, visible: false } : previous);
  };
  const targetOf = (event: PointerEvent<HTMLDivElement>) =>
    (event.target as Element).closest('.jv-lg-nav-target');
  const hover = (event: PointerEvent<HTMLDivElement>) => {
    if (event.pointerType !== 'mouse') return;
    if (targetOf(event)) show(event);
    else if (lensTarget.current && !lensTarget.current.matches(':focus-visible')) clear();
  };
  return (
    <div
      className="jv-lg-nav-pill jv-lg-nav-full jv-lg-nav-chrome"
      data-glass-host="" data-jv-glass-route={pathname}
      onPointerOver={hover}
      onPointerMove={hover}
      onPointerDown={(event) => { if (!targetOf(event)) clear(); }}
      onPointerOut={(event) => {
        const previous = lensTarget.current;
        if (event.pointerType === 'mouse' && previous?.contains(event.target as Node) && !previous.contains(event.relatedTarget as Node | null) && !previous.matches(':focus-visible')) clear();
      }}
      onFocus={(event) => { if ((event.target as HTMLElement).matches(':focus-visible')) show(event); }}
      onBlur={() => { if (!lensTarget.current?.matches(':hover')) clear(); }}
    >
      {lens && createPortal(
        <NavGlass lens
          className="jv-lg-nav-lens"
          data-visible={lens.visible || undefined}
          aria-hidden="true"
        />,
        lens.target,
      )}
      {children}
    </div>
  );
}

export default memo(function Header({ onSearch }: { onSearch: () => void }) {
  const { pathname } = useLocation();
  const visible = useSiteStore((s: any) => Boolean(s.routeMeta.frontmatter));
  const base = useSiteStore((s: any) => s.locale?.base) || '/';
  const { md } = useResponsive();
  const compact = md === false;
  const reduce = useReducedMotion();
  const en = base !== '/';
  const recent = useRecentStableRelease();
  const searchLabel = en ? 'Search docs' : '搜索文档';
  if (!visible) return null;
  const brand = <Link to={base} className="jv-lg-brand" aria-label="JadeView"><Logo3D size={32} /><strong>JadeView</strong></Link>;
  return (
    <div className="jade-capsule-header jv-lg-header" data-glass-skip="">
      <AnimatePresence initial={false}>
        {compact ? (
          <motion.div key="mobile" className="jv-lg-nav-mobile" initial={reduce ? false : {opacity:0}} animate={{opacity:1}} exit={{opacity:0}}>
            <NavGlass interactive={!reduce} className="jade-mpill jv-lg-nav-pill jv-lg-brand-pill" data-jv-glass-route={pathname}>{brand}</NavGlass>
            <div className="jv-lg-mobile-tools"><Button aria-label={searchLabel} aria-haspopup="dialog" type="button" icon={<Search size={19} />} onClick={onSearch} /><Burger recentRelease={recent?.tag_name} /></div>
          </motion.div>
        ) : (
          <motion.div key="desktop" className="jv-lg-nav-desktop" data-jv-nav-cohesion="" style={{ '--jv-nav-capsule-fill': DESKTOP_NAV_GLASS_TINT } as CSSProperties} initial={reduce ? false : {opacity:0}} animate={{opacity:1}} exit={{opacity:0}}>
            <DesktopBrand base={base} pathname={pathname} />
            <DesktopNav pathname={pathname}>
              <Navbar recentRelease={recent?.tag_name} />
              <div className="jv-lg-nav-repo" role="group" aria-label="GitHub"><GithubButton /></div>
            </DesktopNav>
            <div className="jv-lg-nav-pill jv-lg-search-pill jv-lg-nav-chrome" data-jv-nav-glass="" data-glass-host="" data-jv-glass-route={pathname}>
              <GlassLayer material="clear" tint={DESKTOP_NAV_GLASS_TINT} liveBackdrop />
              <button type="button" className="jv-lg-search-link" aria-label={searchLabel} aria-haspopup="dialog" aria-keyshortcuts="Control+K Meta+K" onClick={onSearch}><Search size={19} /></button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
});
