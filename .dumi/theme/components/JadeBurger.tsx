import { Link, useLocation } from 'dumi';
import isEqual from 'fast-deep-equal';
import { ArrowDownToLine, ArrowUpRight, BookOpen, ChevronDown, ChevronRight, Grid2X2, MenuIcon, Newspaper, Package, Terminal } from 'lucide-react';
import { memo, useState, type ReactNode } from 'react';
// @ts-ignore Theme store has no declarations for this entry point.
import { useSiteStore } from 'dumi-theme-lobehub/dist/store';
import { localeHref, useLocaleBase, useT } from '../locales/strings';
import { Button, Sheet } from './JadeLiquidControls';
import ThemeToggle from './JadeThemeToggle';

const docSections = ['spec', 'v3api', 'api'] as const;
const sdks = [
  ['web', 'web-sdk'], ['py', 'python-sdk'], ['go', 'golang-sdk'],
  ['ey', 'easy-language-sdk'], ['vol', 'voldp-sdk'],
] as const;

type SidebarPage = { title: string; link: string; frontmatter?: { sidebar_parent?: string } };
type SidebarGroup = { title?: string; children?: SidebarPage[] };

export default memo(function JadeBurger() {
  const [open, setOpen] = useState(false);
  const sidebar = useSiteStore((s: any) => s.sidebar, isEqual) as SidebarGroup[] | undefined;
  const { pathname } = useLocation();
  const base = useLocaleBase();
  const t = useT();
  const en = base !== '/';
  const title = en ? 'Navigation' : '导航';
  const trim = (path: string) => path.replace(/\/$/, '') || '/';
  const current = trim(pathname);
  const href = (path: string) => localeHref(base, path) ?? path;
  const matches = (path: string) => current === href(path) || current.startsWith(href(path) + '/');
  const close = () => setOpen(false);

  const row = (path: string, label: ReactNode, className?: string, icon?: ReactNode) => (
    <Link className={['jv-mobile-nav-row', className].filter(Boolean).join(' ')} to={href(path)} onClick={close}
      aria-current={current === trim(href(path)) ? 'page' : undefined}>
      {icon}<span>{label}</span><ChevronRight size={15} aria-hidden />
    </Link>
  );
  const accordion = (label: string, icon: ReactNode, children: ReactNode, expanded = false) => (
    <details className="jv-mobile-nav-group" open={expanded || undefined}>
      <summary>{icon}<span>{label}</span><ChevronDown size={16} aria-hidden /></summary>
      <div className="jv-mobile-nav-group-body">{children}</div>
    </details>
  );
  const outline = (path: string) => {
    if (!matches(path) || !sidebar?.length) return null;
    return (
      <div className="jv-mobile-nav-outline">
        {sidebar.map(({ title, children }, index) => {
          if (!children?.length) return null;
          const titles = new Set(children.map(page => page.title));
          const pages = children.filter(page => !titles.has(page.frontmatter?.sidebar_parent ?? '') &&
            !(path === '/blog' && trim(page.link) === href('/blog')));
          const links = pages.map(page => <div key={page.link}>
            {row(page.link, page.title)}
            {children.filter(child => child.frontmatter?.sidebar_parent === page.title).map(child =>
              <div key={child.link} className="jv-mobile-nav-child">{row(child.link, child.title)}</div>
            )}
          </div>);
          return title ? <details key={title} open={children.some(page => trim(page.link) === current) || undefined}>
            <summary><span>{title}</span><ChevronDown size={14} aria-hidden /></summary>{links}
          </details> : <div key={index}>{links}</div>;
        })}
      </div>
    );
  };

  return <>
    <Button aria-label={en ? 'Open navigation' : '打开导航'} aria-haspopup="dialog" aria-expanded={open}
      icon={<MenuIcon size={20} />} onClick={() => setOpen(true)} type="button" />
    <Sheet className="jv-lg-sheet jv-lg-sheet-nav" title={title} closeLabel={en ? 'Close' : '关闭'}
      open={open} onOpenChange={setOpen} action={<ThemeToggle />}>
      <nav className="jv-lg-sheet-content jv-mobile-nav" aria-label={title}>
        {accordion(t.nav.docs, <BookOpen size={19} aria-hidden />, docSections.map(key => {
          const path = '/docs/' + key;
          return <div key={key}>{row(path, t.navbar.docsSections[key].title, matches(path) ? 'is-section-active' : undefined)}{outline(path)}</div>;
        }), matches('/docs'))}
        {accordion(t.nav.sdks, <Terminal size={19} aria-hidden />, <>
          {row('/download', t.navbar.download.title, 'is-feature', <ArrowDownToLine size={17} aria-hidden />)}
          {row('/sdks', en ? 'SDK overview' : 'SDK 总览')}
          {sdks.map(([key, slug]) => {
            const path = '/sdks/' + slug;
            return <div key={key}>{row(path, t.navbar.sdk[key].title, matches(path) ? 'is-section-active' : undefined)}{outline(path)}</div>;
          })}
        </>, matches('/sdks') || matches('/download'))}
        {accordion(t.nav.products, <Package size={19} aria-hidden />, <>
          {row('/showcase', t.nav.showcase, 'is-feature', <Grid2X2 size={17} aria-hidden />)}
          {row('/jadepack', t.navbar.products.jadepack.title)}
          {row('/jade-ec', t.navbar.products.jadeEc.title)}
          <a className="jv-mobile-nav-row" href="https://apps.microsoft.com/detail/9pmt4mmz1fks" target="_blank" rel="noreferrer" onClick={close}><span>{t.navbar.products.cleanPro.title}</span><ArrowUpRight size={15} aria-hidden /></a>
        </>, ['/showcase', '/jadepack', '/jade-ec'].some(matches))}
        {matches('/blog') && sidebar?.length
          ? accordion(t.nav.blog, <Newspaper size={19} aria-hidden />, <>
            {row('/blog', en ? 'All articles' : '博客首页')}{outline('/blog')}
          </>)
          : row('/blog', t.nav.blog, 'is-root', <Newspaper size={19} aria-hidden />)}
        {row('/releases', t.nav.releases, 'is-root', <Package size={19} aria-hidden />)}
      </nav>
    </Sheet>
  </>;
});
