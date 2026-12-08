import { NavGlass } from '../../components/JadeLiquidSurface';
import { useResponsive } from 'antd-style';
import { Link, useLocation } from 'dumi';
import { Github, Search } from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { memo, useRef, useState } from 'react';
import type { FocusEvent, PointerEvent } from 'react';
import useSWR from 'swr';
import { useSiteStore } from 'dumi-theme-lobehub/dist/store';
import Navbar from '../../components/JadeNavbar';
import Burger from '../../components/JadeBurger';
import MobileSearch from '../../components/JadeMobileSearch';
import Logo3D from '../../components/JadeLogo3D';

function DesktopNav({ children }: React.PropsWithChildren) {
  const { pathname } = useLocation();
  const lensTarget = useRef<HTMLElement | null>(null);
  const [lens, setLens] = useState<{ left: number; top: number; width: number; height: number; visible: boolean } | null>(null);
  const show = (event: FocusEvent<HTMLDivElement> | PointerEvent<HTMLDivElement>) => {
    const target = event.target as HTMLElement;
    const item = target.closest<HTMLElement>('.jv-lg-nav-target')
      ?? (event.type === 'focus' ? target.querySelector<HTMLElement>('.jv-lg-nav-target') : null);
    if (!item || item === lensTarget.current || !event.currentTarget.contains(item)) return;
    lensTarget.current = item;
    const { left, top, width, height } = item.getBoundingClientRect();
    const shell = event.currentTarget.getBoundingClientRect();
    setLens({ left: left - shell.left, top: top - shell.top, width, height, visible: true });
  };
  const clear = () => {
    lensTarget.current = null;
    setLens((previous) => previous?.visible ? { ...previous, visible: false } : previous);
  };
  const hover = (event: PointerEvent<HTMLDivElement>) => {
    if (event.pointerType === 'mouse') show(event);
  };
  return (
    <div
      className="jv-lg-nav-pill jv-lg-nav-full"
      onPointerOver={hover}
      onPointerMove={hover}
      onPointerOut={(event) => {
        const previous = lensTarget.current;
        if (event.pointerType === 'mouse' && previous?.contains(event.target as Node) && !previous.contains(event.relatedTarget as Node | null) && !previous.matches(':focus-visible')) clear();
      }}
      onFocus={(event) => { if ((event.target as HTMLElement).matches(':focus-visible')) show(event); }}
      onBlur={() => { if (!lensTarget.current?.matches(':hover')) clear(); }}
    >
      <NavGlass className="jv-lg-nav-surface" data-jv-glass-route={pathname} aria-hidden="true" />
      {lens && (
        <NavGlass lens
          className="jv-lg-nav-lens"
          style={{ left: lens.left, top: lens.top, width: lens.width, height: lens.height }}
          data-visible={lens.visible || undefined}
          aria-hidden="true"
        />
      )}
      {children}
    </div>
  );
}

export default memo(function Header() {
  const visible = useSiteStore((s: any) => Boolean(s.routeMeta.frontmatter));
  const base = useSiteStore((s: any) => s.locale?.base) || '/';
  const ticker = useSWR('jadeview-repo-stars', async () => {
    const response = await fetch('https://api.github.com/repos/JadeViewDocs/JadeView');
    return response.ok ? Number((await response.json()).stargazers_count) : null;
  }, { revalidateOnFocus: false, revalidateOnReconnect: false });
  const { mobile, tablet } = useResponsive();
  const reduce = useReducedMotion();
  const en = base !== '/';
  const search = (en ? base.replace(/\/$/,'') : '') + '/search';
  if (!visible) return null;
  const brand = <Link to={base} className="jv-lg-brand" aria-label="JadeView"><Logo3D size={32} />{tablet && !mobile && <strong>JadeView</strong>}</Link>;
  return (
    <div className="jade-capsule-header jv-lg-header" data-glass-skip="">
      <AnimatePresence initial={false}>
        {mobile ? (
          <motion.div key="mobile" className="jv-lg-nav-mobile" initial={reduce ? false : {opacity:0}} animate={{opacity:1}} exit={{opacity:0}}>
            <NavGlass className="jade-mpill jv-lg-nav-pill"><Burger />{brand}</NavGlass>
            <MobileSearch />
          </motion.div>
        ) : (
          <motion.div key="desktop" className="jv-lg-nav-desktop" initial={reduce ? false : {opacity:0}} animate={{opacity:1}} exit={{opacity:0}}>
            <DesktopNav>
              {brand}
              <Navbar />
              <div className="jv-lg-nav-actions">
                <Link to={search} className="jv-lg-nav-target" aria-label={en ? 'Search docs' : '搜索文档'}><Search size={19}/></Link>
                <a href="https://github.com/JadeViewDocs/JadeView" target="_blank" rel="noreferrer" aria-label="GitHub" className="jv-lg-github jv-lg-nav-target"><Github size={19}/>{!!ticker.data && <span className="jv-lg-github-count">{ticker.data.toLocaleString()} <b aria-hidden="true">★</b></span>}</a>
              </div>
            </DesktopNav>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
});
