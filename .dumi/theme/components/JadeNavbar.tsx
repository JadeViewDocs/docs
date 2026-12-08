// 自定义顶部导航（替换 lobehub 扁平 Tabs）：
//   - 普通项（首页 / 文档指南 / API）为胶囊式链接，按当前路由高亮；
//   - 「SDKs」做成 lobehub.com 那种「悬浮下拉 mega 卡片」：悬停展开，多列 + 图标 + 标题 + 描述。
// 由 Header slot 以相对路径引用（不走 dumi/theme 别名，也不依赖 slot 覆盖注册，HMR 即生效）。
// 路由/激活用 dumi 主包核心导出（Link / useLocation，主题自带 Navbar 也这么用），安全。
import { createStyles } from 'antd-style';
import { Link, useFullSidebarData, useLocation } from 'dumi';
import { BookOpen, ChevronRight, Code2, Download, FlaskConical } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { memo, useEffect, useId, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
// @ts-ignore 主题 store，深层路径无类型声明
import { useSiteStore } from 'dumi-theme-lobehub/dist/store/useSiteStore';
import { useT, useLocaleBase, localeHref } from '../locales/strings';
import { NavGlass } from './JadeLiquidSurface';

type MenuKey = 'docs' | 'sdk' | 'products';

type SdkKey = 'web' | 'py' | 'go' | 'ey' | 'vol';

// 图标：能用真实品牌 logo 的用真实 logo（彩色 SVG，存于 public/sdk/，devicon 来源）；
// 易语言 / 火山无公开 logo，用品牌色「字徽」（比抽象线条统一、清晰）。
const SDK_ICON: Record<string, { type: 'img'; src: string; bg?: string } | { type: 'char'; char: string; color: string }> = {
  web: { type: 'img', src: '/sdklogo/javascript.svg' },
  py: { type: 'img', src: '/sdklogo/python.svg' },
  go: { type: 'img', src: '/sdklogo/go.svg', bg: '#007D9C' }, // 白色 GO logo → Go 品牌深蓝底
  ey: { type: 'char', char: '易', color: '#F97316' },
  vol: { type: 'char', char: '火', color: '#e8533f' },
};

// 结构（key/链接）固定；标题与描述走 useT()（见 ../locales/strings）。
// 扁平列表（不分类）：所有 SDK 平铺一列，无分组标题。
const SDK_ITEMS: { key: SdkKey; link: string }[] = [
  { key: 'web', link: '/sdks/web-sdk' },
  { key: 'py', link: '/sdks/python-sdk' },
  { key: 'go', link: '/sdks/golang-sdk' },
  { key: 'ey', link: '/sdks/easy-language-sdk' },
  { key: 'vol', link: '/sdks/voldp-sdk' },
];

// SDK 分区已统一收纳在 /sdks 子路由下，激活态只需匹配该前缀
const SDK_ROOT = '/sdks';

// 「文档」下拉的两张大卡片（仿 lobehub.com 顶部导航左侧大卡片）：顶部色块 + 图标 + 页数角标，下方标题/描述。
// 标题/描述走 useT()；这里只放结构（key/链接/图标/配色）。
const DOCS_SECTIONS = [
  {
    key: 'spec' as const,
    link: '/docs/spec',
    icon: <BookOpen size={18} />,
    grad: 'linear-gradient(135deg, rgba(249,115,22,0.22), rgba(249,115,22,0.04))',
    iconBg: '#F97316',
  },
  {
    key: 'v3api' as const,
    link: '/docs/v3api',
    icon: <FlaskConical size={18} />,
    grad: 'linear-gradient(135deg, rgba(56,189,248,0.22), rgba(14,165,233,0.05))',
    iconBg: 'linear-gradient(135deg, #38BDF8, #0EA5E9)',
  },
  {
    key: 'api' as const,
    link: '/docs/api',
    icon: <Code2 size={18} />,
    grad: 'linear-gradient(135deg, rgba(251,191,36,0.22), rgba(234,88,12,0.10))',
    iconBg: 'linear-gradient(135deg, #FBBF24, #EA580C)',
  },
];

// 「产品」下拉的大卡片（复用「文档」的 docBig 卡壳）：JadePack / Jade EC 查看器。
// 标题/描述走 useT()（见 ../locales/strings 的 navbar.products）；logo 为各产品自带的 app 图标（public/product/）。
// 「案例」(/showcase) 不是产品，不放卡片——落在本下拉底部的「案例」菜单行（SDK 同款行式，见 productsFooter）。
const PRODUCTS = [
  { key: 'jadepack' as const, link: '/jadepack', logo: '/product/jadepack.svg', external: false },
  { key: 'jadeEc' as const, link: '/jade-ec', logo: '/product/jade-ec.svg', external: false },
  // Clean Pro 为站外链接（Microsoft Store），点击直接跳转，不走站内路由
  { key: 'cleanPro' as const, link: 'https://apps.microsoft.com/detail/9pmt4mmz1fks', logo: '/product/clean-pro.png', external: true },
];

const useStyles = createStyles(({ css, token, cx, isDarkMode }) => {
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
  panel: css`
    overflow: hidden;
    border-radius: 18px;
  `,
  card: css`
    overflow: hidden;
    width: max-content;
    max-width: 560px;
  `,
  cols: css`
    display: grid;
    grid-template-columns: repeat(2, minmax(200px, 1fr));
    gap: 2px 28px;
    padding: 20px 22px;
  `,
  menuItem: css`
    display: flex;
    gap: 12px;
    align-items: flex-start;

    padding: 8px 10px;
    border-radius: 10px;

    color: inherit;
    text-decoration: none;

    transition: background-color 0.15s ease;

    &:hover {
      background: ${token.colorFillTertiary};
    }
  `,
  // 真实 logo 容器：中性底牌（JS/Python 等全彩 logo 深浅两色都清晰）。
  // 白色单色 logo（如 go.svg 是纯白 GO）单独给品牌深底，见 SDK_ICON.bg —— 否则白 logo 在浅底上看不见。
  icon: css`
    overflow: hidden;
    flex-shrink: 0;

    display: flex;
    align-items: center;
    justify-content: center;

    width: 36px;
    height: 36px;
    border-radius: 9px;

    background: ${token.colorFillSecondary};

    img {
      width: 22px;
      height: 22px;
      object-fit: contain;
    }
  `,
  // 字徽（易语言 / 火山）：品牌色底 + 白字
  iconChar: css`
    flex-shrink: 0;

    display: flex;
    align-items: center;
    justify-content: center;

    width: 36px;
    height: 36px;
    border-radius: 9px;

    font-size: 18px;
    font-weight: 700;
    line-height: 1;
    color: #fff;
  `,
  // 「案例」字徽（产品下拉底部的案例入口，SDK 同行式）：品牌橙底 + 白字
  caseChar: css`
    flex-shrink: 0;

    display: flex;
    align-items: center;
    justify-content: center;

    width: 36px;
    height: 36px;
    border-radius: 9px;

    font-size: 18px;
    font-weight: 700;
    line-height: 1;
    color: #fff;
    background: linear-gradient(135deg, #FDBA74, #F97316);
    box-shadow: 0 4px 12px -4px rgba(249, 115, 22, 0.5);
  `,
  mTitle: css`
    display: block;

    font-size: 14px;
    font-weight: 600;
    line-height: 1.3;
    color: ${token.colorText};
  `,
  mDesc: css`
    display: block;

    margin-top: 3px;
    font-size: 12px;
    line-height: 1.4;
    color: ${token.colorTextSecondary};
  `,
  // 底部「SDK 下载中心」高亮卡片条（仿 lobehub.com 下拉底部那条）：整条可点，hover 浅底 + 箭头微移。
  footer: css`
    padding: 8px 10px;
    border-top: 1px solid ${token.colorBorderSecondary};
  `,
  downloadCard: css`
    display: flex;
    gap: 12px;
    align-items: center;

    padding: 10px 12px;
    border-radius: 12px;

    color: inherit;
    text-decoration: none;

    transition: background-color 0.15s ease;

    &:hover {
      background: ${token.colorFillTertiary};
    }
    &:hover .jade-dl-arrow {
      color: ${token.colorText};
      transform: translateX(3px);
    }
  `,
  // 图标徽标：品牌渐变底 + 白色下载图标（与卡片其余图标体量一致）
  downloadIcon: css`
    flex-shrink: 0;

    display: flex;
    align-items: center;
    justify-content: center;

    width: 36px;
    height: 36px;
    border-radius: 9px;

    color: #fff;
    background: linear-gradient(135deg, #FDBA74, #F97316);
  `,
  downloadBody: css`
    overflow: hidden;
    flex: 1;
    min-width: 0;
  `,
  downloadTitle: css`
    display: block;

    font-size: 14px;
    font-weight: 600;
    line-height: 1.3;
    color: ${token.colorText};
  `,
  downloadDesc: css`
    display: block;

    margin-top: 2px;
    font-size: 12px;
    line-height: 1.4;
    color: ${token.colorTextSecondary};
  `,
  downloadArrow: css`
    flex-shrink: 0;
    color: ${token.colorTextTertiary};
    transition: transform 0.15s ease, color 0.15s ease;
  `,
  // 「文档」下拉：大卡片网格（参考图左侧 Marketplace 卡片）
  docCard: css`
    display: flex;
    gap: 12px;
    padding: 16px;
  `,
  docBig: css`
    display: flex;
    flex-direction: column;
    overflow: hidden;

    width: 232px;
    border: 1px solid ${token.colorBorderSecondary};
    border-radius: 14px;

    color: inherit;
    text-decoration: none;

    background: ${token.colorBgContainer};
    transition: border-color 0.18s ease, box-shadow 0.18s ease, transform 0.18s ease;

    &:hover {
      border-color: ${token.colorBorder};
      box-shadow: ${token.boxShadowTertiary};
      transform: translateY(-2px);
    }
    &:hover .jade-doc-arrow {
      opacity: 1;
      transform: translateX(2px);
    }
  `,
  docMedia: css`
    display: flex;
    align-items: flex-start;
    justify-content: space-between;

    height: 78px;
    padding: 14px;
  `,
  docMediaIcon: css`
    display: flex;
    align-items: center;
    justify-content: center;

    width: 34px;
    height: 34px;
    border-radius: 10px;

    color: #fff;
  `,
  docCount: css`
    font-size: 12px;
    font-weight: 600;
    color: ${token.colorTextSecondary};
    font-variant-numeric: tabular-nums;
  `,
  docBody: css`
    padding: 12px 14px 14px;
  `,
  docCardTitle: css`
    display: flex;
    gap: 4px;
    align-items: center;

    font-size: 15px;
    font-weight: 600;
    color: ${token.colorText};
  `,
  docArrow: css`
    flex-shrink: 0;
    opacity: 0;
    color: ${token.colorTextTertiary};
    transition: transform 0.18s ease, opacity 0.18s ease;
  `,
  docCardDesc: css`
    margin-top: 4px;
    font-size: 12.5px;
    line-height: 1.5;
    color: ${token.colorTextSecondary};
  `,
  prodInner: css`
    display: flex;
    flex-direction: column;
    padding: 16px;
  `,
  prodLogo: css`
    width: 46px;
    height: 46px;
    margin-bottom: 12px;
    border-radius: 11px;
  `,
  };
});

export default memo(function JadeNavbar() {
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
  const widthCache = useRef<Record<MenuKey, number>>({ docs: 510, sdk: 474, products: 510 }); // 面板宽度缓存（实测自愈）
  useEffect(() => setMounted(true), []);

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
  const openMenu = (key: MenuKey, el: HTMLButtonElement, focusFirst = false) => {
    clearTimeout(closeTimer.current);
    keyboardEntry.current = focusFirst;
    trigger.current = el;
    const cap = (el.closest('.jade-capsule-header') as HTMLElement) || el;
    const tr = el.getBoundingClientRect();
    const cr = cap.getBoundingClientRect();
    const centerX = tr.left + tr.width / 2;
    centerXRef.current = centerX;
    setCoords({ left: place(centerX, widthCache.current[key]), top: Math.round(cr.bottom + 12) });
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

  const docsCard = (
    <div className={styles.docCard}>
      {DOCS_SECTIONS.map((s) => {
        const n = countOf(s.link);
        return (
          <Link key={s.link} className={styles.docBig} to={L(s.link)}>
            <div className={styles.docMedia} style={{ background: s.grad }}>
              <span className={styles.docMediaIcon} style={{ background: s.iconBg }}>
                {s.icon}
              </span>
              {n > 0 && <span className={styles.docCount}>{n}{t.navbar.countSuffix}</span>}
            </div>
            <div className={styles.docBody}>
              <span className={styles.docCardTitle}>
                {t.navbar.docsSections[s.key].title}
                <ChevronRight className={cx(styles.docArrow, 'jade-doc-arrow')} size={15} />
              </span>
              <span className={styles.docCardDesc}>{t.navbar.docsSections[s.key].desc}</span>
            </div>
          </Link>
        );
      })}
    </div>
  );

  const megaCard = (
    <div className={styles.card}>
      <div className={styles.cols}>
        {SDK_ITEMS.map((it) => {
          const ic = SDK_ICON[it.key];
          return (
            <Link key={it.link} className={styles.menuItem} to={L(it.link)}>
              {ic.type === 'img' ? (
                <span className={styles.icon} style={ic.bg ? { background: ic.bg, boxShadow: 'none' } : undefined}>
                  <img alt="" src={ic.src} />
                </span>
              ) : (
                <span className={styles.iconChar} style={{ background: ic.color }}>
                  {ic.char}
                </span>
              )}
              <span>
                <span className={styles.mTitle}>{t.navbar.sdk[it.key].title}</span>
                <span className={styles.mDesc}>{t.navbar.sdk[it.key].desc}</span>
              </span>
            </Link>
          );
        })}
      </div>
      <div className={styles.footer}>
        <Link className={styles.downloadCard} to={L('/download')}>
          <span className={styles.downloadIcon}>
            <Download size={18} strokeWidth={2.2} />
          </span>
          <span className={styles.downloadBody}>
            <span className={styles.downloadTitle}>{t.navbar.download.title}</span>
            <span className={styles.downloadDesc}>{t.navbar.download.desc}</span>
          </span>
          <ChevronRight className={cx(styles.downloadArrow, 'jade-dl-arrow')} size={18} />
        </Link>
      </div>
    </div>
  );

  // 「产品」下拉：上方为产品大卡片（docBig，JadePack / Jade EC / Clean Pro），
  //   站内用 Link 走路由；站外（external=true，如 Clean Pro 跳 Microsoft Store）用 <a> 新标签打开。
  // 下方为「案例」菜单行（SDK 同款行式：字徽 + 标题 + 描述 + 箭头），与产品卡片视觉区分。
  const productsCard = (
    <div>
      {/* 产品大卡片（多卡片时自动换行成两列） */}
      <div className={styles.docCard} style={{ flexWrap: 'wrap' }}>
        {PRODUCTS.map((p) => {
          const inner = (
            <div className={styles.prodInner}>
              <img className={styles.prodLogo} src={p.logo} alt="" />
              <span className={styles.docCardTitle}>
                {t.navbar.products[p.key].title}
                <ChevronRight className={cx(styles.docArrow, 'jade-doc-arrow')} size={15} />
              </span>
              <span className={styles.docCardDesc}>{t.navbar.products[p.key].desc}</span>
            </div>
          );
          return p.external ? (
            <a key={p.link} className={styles.docBig} href={p.link} target="_blank" rel="noreferrer">
              {inner}
            </a>
          ) : (
            <Link key={p.link} className={styles.docBig} to={L(p.link)}>
              {inner}
            </Link>
          );
        })}
      </div>

      {/* 「案例」菜单行（产品下拉的底部入口，SDK 同款行式，点击进案例页） */}
      <div className={styles.footer}>
        <Link className={styles.downloadCard} to={L('/showcase')}>
          <span className={styles.caseChar}>案</span>
          <span className={styles.downloadBody}>
            <span className={styles.downloadTitle}>{t.navbar.products.showcase.title}</span>
            <span className={styles.downloadDesc}>{t.navbar.products.showcase.desc}</span>
          </span>
          <ChevronRight className={cx(styles.downloadArrow, 'jade-dl-arrow')} size={18} />
        </Link>
      </div>
    </div>
  );

  return (
    <nav className={styles.nav}>
      {nav.map((item: any) => {
        const key = String(item.activePath || item.link);
        const menu = menuOf(item);
        // 「案例」已收纳进「产品」下拉卡片（PRODUCTS.showcase），PC 顶部导航不再单独占一位；
        // 移动端汉堡菜单（JadeBurger）仍按 nav 渲染独立项，不受影响（只影响 PC）。
        if (String(item.link) === '/showcase') return null;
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
          <Link key={key} onClick={closeMenu} className={cx('jv-lg-nav-target', styles.item, itemActive(item.link) && styles.active)} to={L(item.link)}>
            {navTitle(item)}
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
                // 定位层「任何时刻都不能有 transform 或 opacity<1」（祖先的 transform/opacity 都会掐断面板玻璃的
                //   背景折射，导致「动画完才有玻璃」）→ 这里只动 left/top（非 transform、非 opacity）。
                //   淡入(opacity) + 缩放(scale) 全部下放到「带玻璃的面板自身」。
                animate={{ left: coords.left, top: coords.top, opacity: 1, pointerEvents: 'auto' }}
                className={styles.ddPositioner}
                initial={{ left: coords.left, top: coords.top, opacity: 0 }}
                id={panelId}
                exit={{ opacity: 0, pointerEvents: 'none', transition: { duration: 0.14 } }}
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
                <div className="jv-lg-nav-panel" ref={panelRef} data-glass-skip="">
                  <NavGlass className="jv-lg-nav-panel-face" aria-hidden="true" />
                  <motion.div layout="size" className="jv-lg-nav-panel-content"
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
