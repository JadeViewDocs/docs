import { NavGlass } from '../../components/JadeLiquidSurface';
import { useResponsive } from 'antd-style';
import { Link, useLocation } from 'dumi';
import { Search } from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { memo, useRef, useState } from 'react';
import type { FocusEvent, PointerEvent } from 'react';
import GithubButton from 'dumi-theme-lobehub/dist/slots/Header/GithubButton';
import { useSiteStore } from 'dumi-theme-lobehub/dist/store';
import Navbar from '../../components/JadeNavbar';
import { useRecentStableRelease } from '../../components/release-catalog';
import Burger from '../../components/JadeBurger';
import { Button } from '../../components/JadeLiquidControls';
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
    const host = event.currentTarget;
    const shell = host.getBoundingClientRect();
    const style = getComputedStyle(host);
    // Measure in the capsule's layout space. A press can scale the whole capsule,
    // so viewport offsets would otherwise be scaled a second time by the lens.
    const layoutWidth = style.boxSizing === 'border-box' ? parseFloat(style.width) || host.offsetWidth : host.offsetWidth;
    const layoutHeight = style.boxSizing === 'border-box' ? parseFloat(style.height) || host.offsetHeight : host.offsetHeight;
    const sx = shell.width && layoutWidth ? shell.width / layoutWidth : 1;
    const sy = shell.height && layoutHeight ? shell.height / layoutHeight : 1;
    setLens({
      left: (left - shell.left) / sx - host.clientLeft,
      top: (top - shell.top) / sy - host.clientTop,
      width: width / sx,
      height: height / sy,
      visible: true,
    });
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
      className="jv-lg-nav-pill jv-lg-nav-full"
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

export default memo(function Header({ onSearch }: { onSearch: () => void }) {
  const visible = useSiteStore((s: any) => Boolean(s.routeMeta.frontmatter));
  const base = useSiteStore((s: any) => s.locale?.base) || '/';
  const { mobile } = useResponsive();
  const reduce = useReducedMotion();
  const en = base !== '/';
  const recent = useRecentStableRelease();
  const searchLabel = en ? 'Search docs' : '搜索文档';
  if (!visible) return null;
  const brand = <Link to={base} className="jv-lg-brand" aria-label="JadeView"><Logo3D size={32} /><strong>JadeView</strong></Link>;
  return (
    <div className="jade-capsule-header jv-lg-header" data-glass-skip="">
      <AnimatePresence initial={false}>
        {mobile ? (
          <motion.div key="mobile" className="jv-lg-nav-mobile" initial={reduce ? false : {opacity:0}} animate={{opacity:1}} exit={{opacity:0}}>
            <NavGlass interactive={!reduce} className="jade-mpill jv-lg-nav-pill jv-lg-brand-pill">{brand}</NavGlass>
            <div className="jv-lg-mobile-tools"><Button aria-label={searchLabel} aria-haspopup="dialog" type="button" icon={<Search size={19} />} onClick={onSearch} /><Burger recentRelease={recent?.tag_name} /></div>
          </motion.div>
        ) : (
          <motion.div key="desktop" className="jv-lg-nav-desktop" initial={reduce ? false : {opacity:0}} animate={{opacity:1}} exit={{opacity:0}}>
            <NavGlass interactive={!reduce} className="jv-lg-nav-pill jv-lg-brand-pill">{brand}</NavGlass>
            <DesktopNav>
              <Navbar recentRelease={recent?.tag_name} />
              <div className="jv-lg-nav-repo" role="group" aria-label="GitHub"><GithubButton /></div>
            </DesktopNav>
            <NavGlass interactive={!reduce} className="jv-lg-nav-pill jv-lg-search-pill">
              <button type="button" className="jv-lg-search-link" aria-label={searchLabel} aria-haspopup="dialog" aria-keyshortcuts="Control+K Meta+K" onClick={onSearch}><Search size={19} /></button>
            </NavGlass>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
});
