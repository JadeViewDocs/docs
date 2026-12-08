import { Glass } from '../../components/JadeLiquidSurface';
import { createStyles } from 'antd-style';
import { Link, useLocation } from 'dumi';
import isEqual from 'fast-deep-equal';
import { BookOpen, Code2, FlaskConical, Library, Package } from 'lucide-react';
import { memo } from 'react';
import JadeGlassSearch from '../../components/JadeGlassSearch';
import { useT, useLocaleBase, localeHref } from '../../locales/strings';
// @ts-ignore
import { useSiteStore } from 'dumi-theme-lobehub/dist/store/useSiteStore';

const useStyles = createStyles(({ css, token }) => ({
  panel: css`
    --lg-sidebar-icon: ${token.colorPrimary};
    margin-block: 8px 12px;
    margin-inline-start: 8px;
    min-width: 0;
  `,
  search: css`
    position: relative;
    z-index: 1;
  `,
  sections: css`
    gap: 0;
  `,
  sdkIcon: css`
    display: grid;
    place-items: center;
    flex: none;
    width: 18px;
    height: 18px;
    border-radius: 4px;
    color: ${token.colorPrimary};
  `,
  rowText: css`
    font-size: inherit;
  `,
  badge: css`
    display: inline-flex;
    flex-shrink: 0;
    align-items: center;
    justify-content: center;

    min-width: 30px;
    height: 18px;
    margin-inline-start: 6px;
    padding-inline: 6px;
    border-radius: 999px;

    font-size: 10px;
    font-weight: 700;
    line-height: 1;
    color: #fff;
    vertical-align: 1px;

    background: #f97316;
  `,
}));

// 「文档」主路由下的子分区（title 走 useT 本地化；仅在 /docs/* 页面顶部展示切换）。
const SECTIONS: { key: 'spec' | 'api' | 'v3api'; root: string; icon: () => React.ReactNode }[] = [
  { key: 'spec', root: '/docs/spec', icon: () => <BookOpen size={16} /> },
  { key: 'v3api', root: '/docs/v3api', icon: () => <FlaskConical size={16} /> },
  { key: 'api', root: '/docs/api', icon: () => <Code2 size={16} /> },
];

// 「SDKs」主路由下的 SDK 列表（title 走 useT 本地化）。
// 图标与 JadeNavbar 下拉同源：有品牌 logo 的用彩色 SVG（public/sdklogo/），易语言/火山用品牌色字徽；
const SDK_SECTIONS: { key: 'web' | 'py' | 'go' | 'ey' | 'vol'; root: string; bg?: string; icon: () => React.ReactNode }[] = [
  { key: 'web', root: '/sdks/web-sdk', icon: () => <img alt="" height={15} src="/sdklogo/javascript.svg" width={15} /> },
  { key: 'py', root: '/sdks/python-sdk', icon: () => <img alt="" height={15} src="/sdklogo/python.svg" width={15} /> },
  { key: 'go', root: '/sdks/golang-sdk', bg: '#007D9C', icon: () => <img alt="" height={15} src="/sdklogo/go.svg" width={15} /> },
  { key: 'ey', root: '/sdks/easy-language-sdk', icon: () => <b style={{ color: '#F97316', fontSize: 13 }}>易</b> },
  { key: 'vol', root: '/sdks/voldp-sdk', icon: () => <b style={{ color: '#e8533f', fontSize: 13 }}>火</b> },
];

export default memo(function Sidebar({ searchVisible = true }: { searchVisible?: boolean }) {
  const { styles } = useStyles();
  const t = useT();
  const base = useLocaleBase();
  const sidebar = useSiteStore((s: any) => s.sidebar, isEqual);
  const { pathname } = useLocation();
  if (!sidebar || sidebar.length === 0) return null;

  // 文档主路由（/docs/*）顶部展示「文档」分区切换，SDK 主路由（/sdks/*）展示 SDK 列表切换；
  // 发行版本等其它文档区不显示。
  // ⚠️ 必须先剥掉当前语言前缀：英文路径是 /en-US/docs|sdks/…，不剥则 inDocs/inSdks 全 false →
  // 顶部分区切换整块不渲染（即「英文版文档/SDK 页侧边栏导航没了」）。
  const rel = base !== '/' && pathname.startsWith(base) ? pathname.slice(base.length) || '/' : pathname;
  const inDocs = rel === '/docs' || rel.startsWith('/docs/');
  const inSdks = rel === '/sdks' || rel.startsWith('/sdks/');
  // 剥掉侧边栏链接的语言前缀（英文形如 /en-US/blog/…），用于识别「博客首页」重定向壳
  const stripLocale = (link: string) =>
    base !== '/' && link.startsWith(base) ? link.slice(base.length) || '/' : link;

  const scope = rel.split('/').filter(Boolean)[0];
  const row = (child: any) => (
    <span className={styles.rowText}>
      {child.title}
      {child.frontmatter?.badge && <span className={styles.badge}>{child.frontmatter.badge}</span>}
    </span>
  );

  return (
    <Glass className={styles.panel + " jv-liquid-sidebar"}>
      <nav className="jv-liquid-sidebar-inner" aria-label={t.nav.docs}>
      {searchVisible && <div className={"jv-liquid-sidebar-head " + styles.search}>
        <JadeGlassSearch docked en={base !== '/'} scope={scope ? '/' + scope : undefined} />
      </div>}
      <div className="jv-liquid-sidebar-scroll">
        {(inDocs || inSdks) && (
          <>
            <section className={styles.sections}>
              <div className="jv-liquid-sidebar-label">{inDocs ? <Library size={14} /> : <Package size={14} />} {inDocs ? t.nav.docs : t.nav.sdks}</div>

                <ul>
                  {(inDocs ? SECTIONS : SDK_SECTIONS).map((s: any) => {
                    const title = inDocs ? t.navbar.docsSections[s.key].title : t.navbar.sdk[s.key].title;
                    return (
                      <li key={s.root}>
                        <Link to={localeHref(base, s.root)} aria-current={rel === s.root || rel.startsWith(s.root + '/') ? 'page' : undefined}>
                          {inDocs ? s.icon() : <span className={styles.sdkIcon} style={{ background: s.bg }}>{s.icon()}</span>}
                          <span>{title}</span>
                        </Link>
                      </li>
                    );
                  })}
                </ul>

            </section>
            <hr />
          </>
        )}
        {sidebar.map((item: any, index: number) => {
          // The blog index only redirects to the latest article, already in this list.
          const children = (item.children || []).filter(
            (child: any) => !['/blog', '/blog/'].includes(stripLocale(child.link)),
          );
          if (!children.length) return null;
          const titles = new Set(children.map((child: any) => child.title));
          const Group = item.title ? 'details' : 'section';
          return (
            <Group key={item.title || index} open={item.title ? true : undefined}>
              {item.title && <summary className="jv-liquid-sidebar-label">{item.title}</summary>}
                <ul>
                  {children.map((child: any) => {
                    if (titles.has(child.frontmatter?.sidebar_parent)) return null;
                    const nested = children.filter((entry: any) => entry.frontmatter?.sidebar_parent === child.title);
                    return (
                      <li key={child.link}>
                        <Link to={child.link} title={child.title} aria-current={pathname === child.link ? "page" : undefined}>
                          {row(child)}
                        </Link>
                        {nested.length > 0 && (
                          <ul>
                            {nested.map((entry: any) => (
                              <li key={entry.link}>
                                <Link to={entry.link} title={entry.title} aria-current={pathname === entry.link ? "page" : undefined}>
                                  {row(entry)}
                                </Link>
                              </li>
                            ))}
                          </ul>
                        )}
                      </li>
                    );
                  })}
                </ul>
            </Group>
          );
        })}
      </div>
    </nav>
    </Glass>
  );
});
