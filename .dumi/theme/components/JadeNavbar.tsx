// 自定义顶部导航（替换 lobehub 扁平 Tabs）：
//   - 普通项（首页 / 文档指南 / API）为胶囊式链接，按当前路由高亮；
// 由 Header slot 以相对路径引用（不走 dumi/theme 别名，也不依赖 slot 覆盖注册，HMR 即生效）。
// 路由/激活用 dumi 主包核心导出（Link / useLocation，主题自带 Navbar 也这么用），安全。
import JadeDocBadge from './JadeDocBadge';
import { createStyles } from 'antd-style';
import { Link, useFullSidebarData, useLocation } from 'dumi';
import { ArrowUpRight, BookOpen, Code2, Download, History, PanelsTopLeft } from 'lucide-react';
import { AnimatePresence, motion, usePresence, useReducedMotion } from 'motion/react';
import { memo, useEffect, useId, useRef, useState, type CSSProperties, type RefObject } from 'react';
import { createPortal } from 'react-dom';
// @ts-ignore 主题 store，深层路径无类型声明
import { useSiteStore } from 'dumi-theme-lobehub/dist/store/useSiteStore';
import { useT, useLocaleBase, localeHref } from '../locales/strings';
import { DESKTOP_NAV_GLASS_TINT } from './JadeLiquidSurface';
import { GlassLayer } from '../vendor/liquid-glass/glass-layer';
import { GlassPopupAnchor, GlassPopupSurface, useGlassPopup, type GlassPopup } from '../vendor/liquid-glass/glass-popup';

type MenuKey = 'docs' | 'sdk' | 'products';

type NavGlassAnchor = { x: number; width: number };

function NavOpeningGlass({ reveal, panel }: { reveal: GlassPopup; panel: RefObject<HTMLDivElement | null> }) {
  const [isPresent, safeToRemove] = usePresence();
  useEffect(() => {
    if (isPresent || !safeToRemove) return;
    const node = panel.current;
    if (!node) return safeToRemove();

    // Same exit handshake as GlassSelect: the engine finishes the hold when the glass lands.
    node.setAttribute('data-ending-style', '');
    const hold = node.querySelector(':scope > [data-glass-hold]')?.getAnimations()[0];
    if (!hold) return safeToRemove();
    let cancelled = false;
    const finish = () => { if (!cancelled) safeToRemove(); };
    hold.finished.then(finish, finish);
    const fallback = window.setTimeout(finish, 1200);
    return () => {
      cancelled = true;
      clearTimeout(fallback);
      node.removeAttribute('data-ending-style');
    };
  }, [isPresent, panel, safeToRemove]);
  return <GlassPopupSurface popup={reveal} />;
}

type SdkKey = 'web' | 'rust' | 'py' | 'go' | 'ey' | 'vol';
const NAV_MENU_WIDTH = 736;

// 图标：能用真实品牌 logo 的用真实 logo（彩色 SVG，存于 public/sdk/，devicon 来源）；
// 易语言 / 火山无公开 logo，用品牌色「字徽」（比抽象线条统一、清晰）。
const SDK_ICON: Record<string, { type: 'img'; src: string } | { type: 'char'; char: string }> = {
  web: { type: 'img', src: '/sdklogo/javascript.svg' },
  rust: { type: 'char', char: 'Rs' },
  py: { type: 'img', src: '/sdklogo/python.svg' },
  go: { type: 'img', src: '/sdklogo/go.svg' }, // 白色 GO logo → Go 品牌深蓝底
  ey: { type: 'char', char: '易' },
  vol: { type: 'char', char: '火' },
};

// 结构（key/链接）固定；标题与描述走 useT()（见 ../locales/strings）。
// 扁平列表（不分类）：所有 SDK 平铺一列，无分组标题。
const SDK_ITEMS: { key: SdkKey; link: string }[] = [
  { key: 'web', link: '/sdks/web-sdk/quickstart' },
  { key: 'rust', link: '/sdks/rust-sdk' },
  { key: 'py', link: '/sdks/python-sdk' },
  { key: 'go', link: '/sdks/golang-sdk' },
  { key: 'ey', link: '/sdks/easy-language-sdk' },
  { key: 'vol', link: '/sdks/voldp-sdk' },
];

// SDK 分区已统一收纳在 /sdks 子路由下，激活态只需匹配该前缀
const SDK_ROOT = '/sdks';

// 标题/描述走 useT()；这里只放结构（key/链接/图标/配色）。
const DOCS_SECTIONS = [
  {
    key: 'spec' as const,
    link: '/docs/spec',
    icon: <BookOpen size={18} />,
  },
  {
    key: 'v3api' as const,
    link: '/docs/v3api',
    icon: <Code2 size={18} />,
  },
  {
    key: 'api' as const,
    link: '/docs/api',
    icon: <History size={18} />,
  },
];

// 标题/描述走 useT()（见 ../locales/strings 的 navbar.products）；logo 为各产品自带的 app 图标（public/product/）。
// 「案例」(/showcase) 不是产品，不放卡片——落在本下拉底部的「案例」菜单行（SDK 同款行式，见 productsFooter）。
const PRODUCTS = [
  { key: 'jadepack' as const, link: '/jadepack', logo: '/product/jadepack.svg', external: false },
  { key: 'jadeEc' as const, link: '/jade-ec', logo: '/product/jade-ec.svg', external: false },
  // Clean Pro 为站外链接（Microsoft Store），点击直接跳转，不走站内路由
  { key: 'cleanPro' as const, link: 'https://apps.microsoft.com/detail/9pmt4mmz1fks', logo: '/product/clean-pro.png', external: true },
];

const useStyles = createStyles(({ css, isDarkMode }) => {
  // 玻璃胶囊很通透，导航文字必须高对比：深色纯白、浅色纯黑，避免与背后折射画面糊在一起。
  const fg = isDarkMode ? '#fff' : '#000';
  return {
  nav: css`
    display: flex;
    align-items: center;
    gap: 2px;
  `,
  item: css`
    cursor: pointer;
    user-select: none;

    display: inline-flex;
    gap: 4px;
    align-items: center;

    height: 36px; /* 与右侧动作按钮（GitHub 等 36px）等高 */
    padding: 0 14px;
    border: none;
    border-radius: 9999px;

    font-size: 14px;
    font-weight: 500;
    line-height: 1;
    color: ${fg};
    white-space: nowrap;
    text-decoration: none;

    background: transparent;
    transition:
      background-color 0.2s ease,
      color 0.2s ease;

    /* 窄桌面（576–767，>575 仍是横排导航但空间吃紧）：收紧内边距，配合 Header 的「图标 Logo + 小间距」
       让 5 个导航项仍能完整排下、不被胶囊 overflow:hidden 裁切。 */
    @media (max-width: 767.98px) {
      gap: 2px;
      padding: 0 9px;
    }
  `,
  active: css`
    font-weight: 650;
  `,
  chevron: css`
    width: 14px;
    height: 14px;
    opacity: 0.55;
    transition: transform 0.2s ease;
  `,
  chevronOpen: css`
    transform: rotate(180deg);
  `,
  // 共享下拉「定位层」：portal 到 body、fixed 定位；left/top 由 motion 动画（用非 transform 属性，
  //   避免成为 backdrop 根而掐断子级玻璃层的背景模糊）。
  ddPositioner: css`
    position: fixed;
    z-index: 1100;
  `,
  };
});

export default memo(function JadeNavbar({ recentRelease }: { recentRelease?: string }) {
  const { styles, cx } = useStyles();
  const t = useT();
  const base = useLocaleBase();
  const L = (link?: string) => localeHref(base, link); // 站内链接补当前语言前缀
  // 顶部导航标题本地化：link 不变，按 link 取字典标题（themeConfig.nav 里的中文标题被覆盖）。
  const navTitle = (item: any): string => {
    const l = String(item.link || '');
    if (l.startsWith('/docs')) return t.nav.docs;
    if (l === SDK_ROOT || item.title === 'SDKs') return t.nav.sdks;
    if (l === '/jadepack' || item.title === '产品') return t.nav.products;
    if (l === '/showcase') return t.nav.showcase;
    if (l === '/blog') return t.nav.blog;
    if (l === '/releases') return t.nav.releases;
    return item.title;
  };
  const nav = useSiteStore((s: any) => s.navData) || [];
  const { pathname, search, hash } = useLocation();
  const fullSidebar = useFullSidebarData();
  const [active, setActive] = useState<MenuKey | null>(null);
  const [coords, setCoords] = useState<{ left: number; top: number }>({ left: 0, top: 0 });
  const [mounted, setMounted] = useState(false);
  const closeTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const trigger = useRef<HTMLButtonElement>(null);
  const positioner = useRef<HTMLDivElement>(null);
  const keyboardEntry = useRef(false);
  const panelId = useId();
  const panelRef = useRef<HTMLDivElement>(null);
  const centerXRef = useRef(0); // 当前激活触发器的水平中心（用于把面板居中其下）
  const widthCache = useRef<Record<MenuKey, number>>({ docs: NAV_MENU_WIDTH, sdk: NAV_MENU_WIDTH, products: NAV_MENU_WIDTH }); // 面板宽度缓存（实测自愈）
  const navRef = useRef<HTMLElement>(null);
  const [bar, setBar] = useState<HTMLElement | null>(null);
  const reveal = useGlassPopup({ opening: 'stretch', tempo: 'quick' });
  useEffect(() => {
    const element = navRef.current?.closest<HTMLElement>('.jv-lg-nav-full');
    if (element) {
      // GlassSelect's labels are siblings of its anchor canvas; keep the same structure here.
      element.dataset.jvNavNeckX = '';
      setBar(element);
    }
    setMounted(true);
    return () => {
      if (!element) return;
      delete element.dataset.jvNavNeckX;
      delete element.dataset.jvNavNeckWidth;
    };
  }, []);

  const matches = (link: string) => {
    const target = L(link);
    return pathname === target || (link !== '/' && pathname.startsWith(target + '/'));
  };
  const sdkActive = matches(SDK_ROOT);
  const productsActive = ['/jadepack', '/jade-ec', '/showcase'].some((l) => matches(l));

  // 「文档」项链接到 /docs/spec，但需在整个文档主路由（含 /docs/api 子分区）下都高亮。
  const itemActive = (link: string) =>
    link?.startsWith('/docs') ? matches('/docs') : matches(link);

  // 某文档分区（/docs/spec、/docs/api）下的文档篇数 —— 作为大卡片右上角角标。
  const countOf = (prefix: string) => {
    const entry: any = (fullSidebar as any)?.[prefix];
    const groups = Array.isArray(entry) ? entry : [];
    return groups.reduce((n: number, g: any) => n + (g?.children?.length || 0), 0);
  };

  const isSdk = (item: any) => item.title === 'SDKs' || item.link === SDK_ROOT;
  const isDocs = (item: any) => String(item.link || '').startsWith('/docs');
  const isProducts = (item: any) => item.title === '产品' || item.link === '/jadepack';
  const menuOf = (item: any): 'docs' | 'sdk' | 'products' | null =>
    isSdk(item) ? 'sdk' : isProducts(item) ? 'products' : isDocs(item) ? 'docs' : null;

  // 悬停某个带下拉的触发器：测量其所在胶囊底边 → 面板定位到「胶囊下方 12px」、并相对触发器水平居中。
  // 切换菜单时 active/coords 变化驱动面板滑动 + 内容交叉淡入（见下方共享面板）。
  // 文档面板加入 v3 卡片后宽约 750px，居中到较窄视口时会被裁掉，故统一夹在视口内（左右各留 12px）。
  const place = (centerX: number, width: number) => {
    const max = Math.max(12, window.innerWidth - width - 12);
    return Math.round(Math.max(12, Math.min(centerX - width / 2, max)));
  };
  const reduceMotion = useReducedMotion();
  const openingId = useRef(0);
  const [openingAnchor, setOpeningAnchor] = useState<NavGlassAnchor | null>(null);
  useEffect(() => {
    if (!bar || !openingAnchor) return;
    bar.dataset.jvNavNeckX = String(openingAnchor.x);
    bar.dataset.jvNavNeckWidth = String(openingAnchor.width);
  }, [bar, openingAnchor]);
  const openMenu = (key: MenuKey, el: HTMLButtonElement, focusFirst = false) => {
    clearTimeout(closeTimer.current);
    keyboardEntry.current = focusFirst;
    trigger.current = el;
    const cap = (el.closest('.jade-capsule-header') as HTMLElement) || el;
    const tr = el.getBoundingClientRect();
    const cr = cap.getBoundingClientRect();
    // Pair the actual navigation capsule with the popup, as GlassSelect pairs its two surfaces.
    if (!active) {
      openingId.current += 1;
      setOpeningAnchor(!reduceMotion && !focusFirst && bar
        ? { x: tr.left + tr.width / 2 - bar.getBoundingClientRect().left, width: tr.width }
        : null);
    } else if (active !== key && openingAnchor && bar) {
      setOpeningAnchor({ x: tr.left + tr.width / 2 - bar.getBoundingClientRect().left, width: tr.width });
    }
    const centerX = tr.left + tr.width / 2;
    centerXRef.current = centerX;
    setCoords({ left: place(centerX, Math.min(widthCache.current[key], window.innerWidth - 24)), top: Math.round(cr.bottom + 12) });
    setActive(key);
  };
  const closeMenu = () => {
    clearTimeout(closeTimer.current);
    keyboardEntry.current = false;
    setActive(null);
  };
  const scheduleClose = () => {
    clearTimeout(closeTimer.current);
    closeTimer.current = setTimeout(() => {
      if (!positioner.current?.contains(document.activeElement)) closeMenu();
    }, 180);
  };

  useEffect(() => {
    closeMenu();
    return () => clearTimeout(closeTimer.current);
  }, [pathname, search, hash]);

  useEffect(() => {
    if (!active) return;
    const outside = (event: PointerEvent) => {
      const target = event.target as Node;
      if (!trigger.current?.contains(target) && !positioner.current?.contains(target)) closeMenu();
    };
    const escape = (event: KeyboardEvent) => {
      if (event.key !== 'Escape' || event.defaultPrevented) return;
      if (positioner.current?.contains(document.activeElement)) trigger.current?.focus({ preventScroll: true });
      closeMenu();
    };
    document.addEventListener('pointerdown', outside, true);
    document.addEventListener('keydown', escape);
    window.addEventListener('resize', closeMenu);
    return () => {
      document.removeEventListener('pointerdown', outside, true);
      document.removeEventListener('keydown', escape);
      window.removeEventListener('resize', closeMenu);
    };
  }, [active]);

  useEffect(() => {
    if (!active || !panelRef.current) return;
    if (keyboardEntry.current) {
      panelRef.current.querySelector('a')?.focus({ preventScroll: true });
      keyboardEntry.current = false;
    }
    const w = panelRef.current.offsetWidth;
    if (!w) return;
    widthCache.current[active] = w;
    const target = place(centerXRef.current, w);
    setCoords((c) => (Math.abs(c.left - target) > 1 ? { ...c, left: target } : c));
  }, [active]);

  // 触发项右侧的下拉箭头（SDKs / 文档共用）
  const chevron = (o: boolean) => (
    <svg
      className={cx(styles.chevron, o && styles.chevronOpen)}
      fill="none"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth="2.2"
      viewBox="0 0 24 24"
    >
      <path d="m6 9 6 6 6-6" />
    </svg>
  );

  const tileBody = (icon: React.ReactNode, title: string, description: string, badge?: string) => (
    <>
      <span className="jv-nav-tile-icon" aria-hidden="true">{icon}</span>
      <span className="jv-nav-tile-copy">
        <strong>{title}</strong>
        <span>{description}</span>
      </span>
      {badge ? <span className="jv-nav-tile-badge">{badge}</span> : <ArrowUpRight className="jv-nav-tile-arrow" size={14} aria-hidden="true" />}
    </>
  );

  const featureBody = (icon: React.ReactNode, title: string, description: string, label: string) => (
    <>
      <span className="jv-nav-feature-label">{label}</span>
      <span className="jv-nav-feature-art" aria-hidden="true">{icon}</span>
      <span className="jv-nav-feature-copy">
        <strong>{title}</strong>
        <span>{description}</span>
      </span>
      <ArrowUpRight className="jv-nav-feature-arrow" size={17} aria-hidden="true" />
    </>
  );

  const docsCard = (
    <div className="jv-nav-tiles jv-nav-tiles-docs" data-section="docs" style={{ width: NAV_MENU_WIDTH }}>
      {DOCS_SECTIONS.map((item) => {
        const text = t.navbar.docsSections[item.key];
        const count = countOf(item.link);
        return (
          <Link key={item.link} className="jv-nav-tile" to={L(item.link)}>
            {tileBody(item.icon, text.title, text.desc, count > 0 ? count + t.navbar.countSuffix : undefined)}
          </Link>
        );
      })}
    </div>
  );

  const megaCard = (
    <div className="jv-nav-tiles" data-section="sdk" style={{ width: NAV_MENU_WIDTH }}>
      <Link className="jv-nav-feature" to={L('/download')}>
        {featureBody(<Download size={32} strokeWidth={1.5} />, t.navbar.download.title, t.navbar.download.desc, 'JADEVIEW SDK')}
      </Link>
      <div className="jv-nav-tile-list jv-nav-tile-list-sdks">
        {SDK_ITEMS.map((item) => {
          const icon = SDK_ICON[item.key];
          const text = t.navbar.sdk[item.key];
          return (
            <Link key={item.link} className="jv-nav-tile" to={L(item.link)}>
              {tileBody(icon.type === 'img' ? <img src={icon.src} alt="" /> : icon.char, text.title, text.desc)}
            </Link>
          );
        })}
      </div>
    </div>
  );

  const productsCard = (
    <div className="jv-nav-tiles" data-section="products" style={{ width: NAV_MENU_WIDTH }}>
      <Link className="jv-nav-feature" to={L('/showcase')}>
        {featureBody(<PanelsTopLeft size={32} strokeWidth={1.5} />, t.navbar.products.showcase.title, t.navbar.products.showcase.desc, 'MADE WITH JADEVIEW')}
      </Link>
      <div className="jv-nav-tile-list">
        {PRODUCTS.map((item) => {
          const text = t.navbar.products[item.key];
          const body = tileBody(<img className="jv-nav-tile-product-icon" src={item.logo} alt="" />, text.title, text.desc);
          return item.external ? (
            <a key={item.link} className="jv-nav-tile" href={item.link} target="_blank" rel="noreferrer">{body}</a>
          ) : (
            <Link key={item.link} className="jv-nav-tile" to={L(item.link)}>{body}</Link>
          );
        })}
      </div>
    </div>
  );

  return (
    <nav ref={navRef} className={styles.nav}>
      {bar && !reduceMotion && createPortal(<GlassPopupAnchor popup={reveal} />, bar)}
      {nav.map((item: any) => {
        const key = String(item.activePath || item.link);
        const menu = menuOf(item);
        // 案例在产品下拉里，博客单独放在页底。
        if (['/showcase', '/blog'].includes(String(item.link))) return null;
        if (menu) {
          // 带下拉的触发器（文档 / SDKs）：悬停打开共享面板；点击仍按链接跳转。
          const itemActiveNow = menu === 'sdk' ? sdkActive : menu === 'products' ? productsActive : itemActive(item.link);
          return (
            <button
              key={key}
              type="button"
              className={cx('jv-lg-nav-target', styles.item, itemActiveNow && styles.active)}
              aria-expanded={active === menu}
              aria-controls={active === menu ? panelId : undefined}
              onPointerEnter={(e) => { if (e.pointerType === 'mouse') openMenu(menu, e.currentTarget); }}
              onPointerLeave={(e) => { if (e.pointerType === 'mouse') scheduleClose(); }}
              onClick={(e) => active === menu ? closeMenu() : openMenu(menu, e.currentTarget, e.detail === 0)}
              onKeyDown={(e) => {
                if (e.key !== 'ArrowDown') return;
                e.preventDefault();
                if (active === menu) panelRef.current?.querySelector('a')?.focus({ preventScroll: true });
                else openMenu(menu, e.currentTarget, true);
              }}
            >
              {navTitle(item)}
              {chevron(active === menu)}
            </button>
          );
        }
        return (
          <Link key={key} onClick={closeMenu} className={cx('jv-lg-nav-target', item.link === '/releases' && 'jv-release-nav-link', styles.item, itemActive(item.link) && styles.active)} to={L(item.link)}>
            {navTitle(item)}
            {item.link === '/releases' && recentRelease && <span className="jv-release-new" title={recentRelease}>
              <JadeDocBadge label={recentRelease} speed={0} />
            </span>}
          </Link>
        );
      })}

      {/* One portal exit; menu changes only fade the incoming content. */}
      {mounted &&
        createPortal(
          <AnimatePresence>
            {active && (
              <motion.div
                key="jade-nav-dropdown"
                animate={{ left: coords.left, top: coords.top, opacity: 1, pointerEvents: 'auto' }}
                className={styles.ddPositioner}
                style={{ '--jv-nav-capsule-fill': DESKTOP_NAV_GLASS_TINT } as CSSProperties}
                initial={{ left: coords.left, top: coords.top, opacity: 1 }}
                id={panelId}
                exit={{ opacity: openingAnchor ? 1 : 0, pointerEvents: 'none', transition: { duration: openingAnchor ? 0 : 0.14 } }}
                ref={positioner}
                onPointerEnter={(e) => { if (e.pointerType === 'mouse') clearTimeout(closeTimer.current); }}
                onPointerLeave={(e) => { if (e.pointerType === 'mouse') scheduleClose(); }}
                onBlur={(e) => {
                  if (!e.currentTarget.contains(e.relatedTarget)) closeMenu();
                }}
                onClick={(e) => {
                  if ((e.target as Element).closest('a')) closeMenu();
                }}
                transition={{
                  // 切换触发器时的「来回滑动」：用 duration+bounce 的弹簧，bounce 0.42 给明显过冲回弹 → iOS Q 弹手感。
                  left: { type: 'spring', duration: 0.52, bounce: 0.42 },
                  top: { type: 'spring', duration: 0.52, bounce: 0.42 },
                  opacity: { duration: 0.14, ease: 'easeOut' },
                }}
              >
                <div key={openingId.current} className="jv-lg-nav-panel jv-lg-nav-chrome" ref={panelRef} data-glass-skip="" data-glass-host={!openingAnchor ? '' : undefined}
                  data-glass-popup={openingAnchor ? '' : undefined} data-open={openingAnchor ? '' : undefined}
                  data-side={openingAnchor ? 'bottom' : undefined} data-jv-nav-reveal={openingAnchor ? '' : undefined}
                  data-jv-nav-menu={active}
                >
                  {openingAnchor
                    ? <NavOpeningGlass reveal={reveal} panel={panelRef} />
                    : <GlassLayer material="clear" tint={DESKTOP_NAV_GLASS_TINT} swell={false} liveBackdrop />}
                  <motion.div layout="size" className="jv-lg-nav-panel-content" data-glass-list={openingAnchor ? '' : undefined}
                    transition={{ layout: { type: 'spring', duration: 0.52, bounce: 0.42 } }}
                  >
                    <motion.div
                      animate={{ opacity: 1 }}
                      initial={{ opacity: 0 }}
                      key={active}
                      transition={{ duration: 0.16 }}
                    >
                      {active === 'docs' ? docsCard : active === 'products' ? productsCard : megaCard}
                    </motion.div>
                  </motion.div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>,
          document.body,
        )}
    </nav>
  );
});
