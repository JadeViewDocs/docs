// 覆盖 lobehub 的 DocumentLayout：唯一目的——给「侧栏在 mobile 断点的显隐」加 motion 动画。
//
// 背景：lobehub 原版用 @lobehub/ui 的 <Layout>，其内部写死 `!mobile && sidebar && <aside>`，
//   即过窄到 mobile 断点(≤575)时把整个 <aside> 直接卸载、变宽时再挂载 —— 纯 mount/unmount，
//   无任何过渡（用户反馈「出现和消失没有动画」）。motion 在 Sidebar slot 内部抓不到这个 exit
//   （元素已被 React 卸载），所以必须在「布局层」让侧栏始终挂载，改用动画收起宽度。
//
// 做法：不再用 <Layout> 的 sidebar 分支，改为按 <Layout> 同款结构自建外壳
//   （LayoutHeader / LayoutMain / LayoutToc / LayoutFooter 均由 @lobehub/ui 主包直出，
//    与原版逐像素一致），仅把 aside 换成常驻的 motion.aside：
//     · 文档页恒定挂载；宽度在 sidebarWidth ↔ 0、透明度 1 ↔ 0 间动画（!mobile 控制）；
//     · align-self:flex-start + 显式视口高度 —— 顺手根治原 aside 因 main 的 align-items:stretch
//       被拉伸到正文全高、导致 position:sticky 失去可粘滞行程而「跟随页面滚动」的隐患；
//     · 去掉 DraggablePanel（其宽度/折叠已被 .dumirc 全局 CSS 架空，留之无益且是 sticky 隐患源）。
//
// 导入约束：不引用 `dumi/theme/*` 子路径别名（dev 下 .dumi/tmp 重建会致 'dumi' 解析报错）；
//   本地覆盖的 slot 走相对路径，未覆盖的主题内部件/页面/ store 一律走 `dumi-theme-lobehub/dist/*`。
import { LayoutFooter, LayoutHeader, LayoutMain, LayoutToc } from '@lobehub/ui';
import { ConfigProvider } from 'antd';
import { useResponsive, useTheme } from 'antd-style';
import { Helmet, useIntl, useLocation, usePrefersColor } from 'dumi';
import isEqual from 'fast-deep-equal';
import { motion } from 'motion/react';
import { memo, useCallback, useEffect, useState } from 'react';
import { flushSync } from 'react-dom';
import JadeGlassSearch from '../../components/JadeGlassSearch';
// @ts-ignore 主题内部页面/ slot / store，深层路径无类型声明
import Changelog from 'dumi-theme-lobehub/dist/pages/Changelog';
// @ts-ignore
import Docs from 'dumi-theme-lobehub/dist/pages/Docs';
import Hero from '../../slots/Hero';
import '../../../../src/css/liquid-glass.generated.css';
import '../../../../src/css/homepage.css';
// 本地自定义页底（栏目本地化 + 语言切换移到这里）；是普通组件、非 slot，避免触发 .dumi/tmp 重扫崩坏
import Footer from '../../components/JadeFooter';
// @ts-ignore
import { heroSelectors, siteSelectors, useSiteStore } from 'dumi-theme-lobehub/dist/store';
// 本地覆盖的 slot（相对路径，避免 dumi/theme/* 别名）
import Header from '../../slots/Header';
import Sidebar from '../../slots/Sidebar';
import Toc from '../../slots/Toc';
// 文档主路由面包屑（antd Breadcrumb），注入到 Docs 正文顶部
import DocBreadcrumb from '../../components/DocBreadcrumb';
// 博客文章顶部信息栏（投稿人/投稿时间/编辑此页）：从布局注入而非写进 markdown——
// dumi 对「内嵌组件 + 正文文本」混合的 md 编译会丢正文，纯组件/纯文本均正常（DocBreadcrumb 同款注入模式）
import PostHeader from '../../builtins/PostHeader';

export default memo(function DocumentLayout({ children }: any) {
  const [searchOpen, setSearchOpen] = useState(false);
  const openSearch = useCallback(() => flushSync(() => setSearchOpen(true)), []);
  useEffect(() => {
    const shortcut = (event: KeyboardEvent) => {
      if (!(event.ctrlKey || event.metaKey) || event.altKey || event.shiftKey || event.key.toLowerCase() !== 'k') return;
      event.preventDefault();
      openSearch();
    };
    window.addEventListener('keydown', shortcut);
    return () => window.removeEventListener('keydown', shortcut);
  }, [openSearch]);
  const intl = useIntl();
  const [color] = usePrefersColor();
  useEffect(() => { document.documentElement.dataset.theme = color; }, [color]);
  const { hash, pathname } = useLocation();
  const theme = useTheme() as any;
  const { mobile, laptop } = useResponsive();

  const { loading, page, siteTitle, noToc } = useSiteStore((s: any) => {
    // lobehub 的 heroSelectors.isHeroPage 写死 pathname==='/'，不认 /en-US 这类「语言根」→
    // 英文首页被当成文档页（出现侧栏、Hero/极光消失、正文偏右）。改为「pathname == 当前语言 base 根」
    // 即首页，兼容多语言（zh base '/'，en base '/en-US'）。
    const norm = (pp: string) => (pp !== '/' && pp.endsWith('/') ? pp.slice(0, -1) : pp);
    const localeBase = norm(s.locale?.base || '/');
    const isHomePage = norm(s.location.pathname) === localeBase;
    const isChangelogPage = s.location.pathname === `${localeBase === '/' ? '' : localeBase}/changelog`;
    const p = isHomePage ? 'home' : isChangelogPage ? 'changelog' : 'docs';
    return {
      loading: s.siteData.loading,
      noToc: siteSelectors.tocAnchorItem(s).length === 0,
      page: p,
      siteTitle: siteSelectors.siteTitle(s),
    };
  });
  const fm = useSiteStore((s: any) => s.routeMeta.frontmatter, isEqual);
  // 404 / 无侧栏数据的路由（NotFound 等）：Sidebar 内部 s.sidebar 为空会 return null，但 aside 仍占位
  // → 正文偏右。故只有「确有侧栏数据」时才算侧栏适用。
  const sidebar = useSiteStore((s: any) => s.sidebar, isEqual);
  const hasSidebarData = Array.isArray(sidebar) && sidebar.length > 0;
  // SEO（多语言）：hreflang 互链 + og:locale，需要 locales 列表与站点 hostname。
  const locales = useSiteStore((s: any) => s.siteData?.locales, isEqual);
  const hostname = useSiteStore((s: any) => siteSelectors.hostname(s));

  // 侧栏是否「适用」（文档页 + 未在 frontmatter 关闭 + 确有侧栏数据）—— 决定是否挂载 aside / 左侧占位
  const widePage = page === 'docs' && fm.wide === true;
  const sdkDownloadPage = /^\/(?:en-US\/)?download\/?$/.test(pathname);
  const showcasePage = /^\/(?:en-US\/)?showcase\/?$/.test(pathname);
  const releasePage = /^\/(?:en-US\/)?releases\/?$/.test(pathname);
  const sidebarApplicable = page === 'docs' && !widePage && fm.sidebar !== false && hasSidebarData;
  // 是否展开显示（适用 且 非 mobile）；mobile 下保持挂载但宽度动画收起到 0
  const showSidebar = sidebarApplicable && !mobile;

  const shouldHideToc = fm.toc === false || noToc;
  const hideToc = mobile ? shouldHideToc : !laptop || shouldHideToc;

  // 移动端不再在顶栏内放 TOC 行（与悬浮胶囊冲突，已移除），故无需额外 +36
  const headerHeight = theme.headerHeight;
  const tocWidth = hideToc ? 0 : theme.tocWidth;
  const asideWidth = theme.sidebarWidth;

  const HelmetBlock = useCallback(() => {
    // 把当前路径换算成「目标语言」下的对应路径（用于 hreflang 互链）。
    const curBase = (locales?.find((l: any) => l.id === intl.locale)?.base || '/').replace(/\/$/, '');
    const toLocalePath = (targetBase: string) => {
      let rel = pathname;
      if (curBase && rel.startsWith(curBase)) rel = rel.slice(curBase.length) || '/';
      const tb = targetBase === '/' ? '' : targetBase.replace(/\/$/, '');
      let t = (tb + rel).replace(/\/{2,}/g, '/') || '/';
      if (t.length > 1 && t.endsWith('/')) t = t.slice(0, -1);
      return t;
    };
    const origin = hostname || 'https://jade.run';
    const defaultLoc = locales?.[0];
    return (
      <Helmet>
        <html lang={intl.locale.replace(/-.+$/, '')} />
        {fm.title && <meta content={fm.title} property="og:title" />}
        {fm.description && <meta content={fm.description} name="description" />}
        {fm.description && <meta content={fm.description} property="og:description" />}
        {fm.keywords && <meta content={fm.keywords.join(',')} name="keywords" />}
        {fm.keywords && <meta content={fm.keywords.join(',')} property="og:keywords" />}
        {!fm.title || page === 'home' ? (
          <title>{siteTitle}</title>
        ) : (
          <title>{siteTitle ? `${fm.title}-${siteTitle}` : fm.title}</title>
        )}
        {/* SEO：当前语言 og:locale + 其它语言 alternate */}
        <meta content={intl.locale.replace('-', '_')} property="og:locale" />
        {(locales || [])
          .filter((l: any) => l.id !== intl.locale)
          .map((l: any) => (
            <meta content={l.id.replace('-', '_')} key={l.id} property="og:locale:alternate" />
          ))}
        {/* SEO：多语言 hreflang 互链 + x-default（指向默认语言版本） */}
        {(locales || []).map((l: any) => (
          <link href={origin + toLocalePath(l.base)} hrefLang={l.id} key={l.id} rel="alternate" />
        ))}
        {defaultLoc && <link href={origin + toLocalePath(defaultLoc.base)} hrefLang="x-default" rel="alternate" />}
      </Helmet>
    );
  }, [intl, fm, siteTitle, page, locales, hostname, pathname]);

  // 处理 hash 滚动（异步 chunk 加载后跳转锚点）—— 与原版一致
  useEffect(() => {
    const id = hash.replace('#', '');
    if (!id) return;
    setTimeout(() => {
      const elm = document.getElementById(decodeURIComponent(id));
      if (elm) {
        elm.scrollIntoView();
        window?.scrollBy({ top: -80 });
      }
    }, 1);
  }, [loading, hash]);
  useEffect(() => {
    document.body.scrollTo(0, 0);
  }, [siteTitle]);

  const toc = hideToc ? null : <Toc />;

  return (
    // 全站 antd 主色/链接色改品牌橙：antd reset.css 给所有 <a> 上了 color:var(--ant-color-link)，
    // 本主题该色偏青蓝（面包屑等裸链接因此发蓝）。在布局层套一层 ConfigProvider 覆盖 colorPrimary/
    // colorLink（antd 按当前明暗算法自动推导衍生 token），一次性把 antd 组件与裸链接统一到橙色。
    <ConfigProvider
      theme={{
        token: {
          colorPrimary: '#F97316',
          colorInfo: '#F97316',
          colorLink: '#F97316',
          colorLinkHover: '#FB923C',
          colorLinkActive: '#EA680C',
        },
      }}
    >
      <HelmetBlock />
      <div className={page === 'home' ? 'jv-site jv-home' : releasePage ? 'jv-site jv-releases-page' : showcasePage ? 'jv-site jv-showcase-page' : sdkDownloadPage ? 'jv-site jv-sdk-download-page' : page === 'docs' && !widePage ? 'jv-site jv-reading' : 'jv-site'} style={{ ['--layout-header-height' as any]: `${headerHeight}px` }}>
        <LayoutHeader headerHeight={headerHeight}>
          <Header onSearch={openSearch} />
        </LayoutHeader>
        <LayoutMain>
          {/* 侧栏不适用（首页/变更日志/ fm.sidebar=false）且桌面端：左侧占位，保持正文居中（宽屏独立页 widePage 不占位） */}
          {page !== 'home' && !mobile && !sidebarApplicable && !widePage && <nav style={{ width: tocWidth }} />}
          {/* 侧栏适用：恒定挂载的 motion.aside —— 宽度/透明度随 showSidebar 平滑收展，两个方向都有过渡 */}
          {sidebarApplicable && (
            <motion.aside
              animate={{ width: showSidebar ? asideWidth : 0, opacity: showSidebar ? 1 : 0 }}
              initial={false}
              aria-hidden={!showSidebar}
              inert={!showSidebar}
              style={{
                position: 'sticky',
                zIndex: 2,
                // iOS 全面屏：header 顶部加高了 safe-area-inset-top（全局 CSS），sticky 吸顶
                // 位置与可粘滞行程同步加上该值；env() 不支持时加 0，无副作用。
                top: 'calc(var(--layout-header-height, 80px) + env(safe-area-inset-top, 0px))',
                alignSelf: 'flex-start', // 关键：抵消 main 的 align-items:stretch，避免 aside 被拉到正文全高而 sticky 失效
                height: 'calc(100dvh - var(--layout-header-height, 80px) - env(safe-area-inset-top, 0px))',
                flexShrink: 0,
                overflow: 'hidden', // 宽度收起时裁剪内容（作用于 sticky 元素自身，不影响其吸顶）
              }}
              transition={{ duration: 0.3, ease: [0.4, 0, 0.2, 1] }}
            >
              {/* 内层固定宽度：收起动画期间内容不重排，仅被外层裁剪 */}
              <div style={{ width: asideWidth, height: '100%', overflow: 'hidden' }}>
                <motion.div
                  className="jv-doc-sidebar"
                  animate={{ opacity: 1, y: 0 }}
                  initial={{ opacity: 0, y: 14 }}
                  style={{ height: '100%' }}
                  transition={{ duration: 0.28, ease: 'easeOut' }}
                >
                  <Sidebar onSearch={openSearch} />
                </motion.div>
              </div>
            </motion.aside>
          )}
          <section style={{ position: 'relative', flex: 1, maxWidth: '100%' }}>
            {page === 'home' && <div className="jv-route-home"><Hero />{children}</div>}
            {page === 'changelog' && <Changelog>{children}</Changelog>}
            {page === 'docs' && (widePage ? children : (
              <Docs>
                <DocBreadcrumb />
                {/* 博客文章信息栏：非 /blog/* 路由自动渲染为 null，不影响 API 文档页 */}
                <PostHeader />
                {children}
              </Docs>
            ))}
          </section>
          {page !== 'home' && !mobile && toc && <LayoutToc tocWidth={tocWidth}>{toc}</LayoutToc>}
        </LayoutMain>
        <LayoutFooter>
          <Footer home={page === 'home'} reading={page === 'docs' && !widePage} />
        </LayoutFooter>
      </div>
      {searchOpen && <JadeGlassSearch onClose={() => setSearchOpen(false)} />}
    </ConfigProvider>
  );
});
