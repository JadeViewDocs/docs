import { Link, useLocation } from 'dumi';
import isEqual from 'fast-deep-equal';
import { ArrowDownToLine, ArrowUpRight, BookOpen, ChevronDown, ChevronRight, Code2, Github, Grid2X2, History, ListTree, MenuIcon, Package, Terminal, type LucideIcon } from 'lucide-react';
import { memo, useState, type ReactNode } from 'react';
// @ts-ignore Theme store has no declarations for this entry point.
import { siteSelectors, useSiteStore } from 'dumi-theme-lobehub/dist/store';
import { localeHref, useLocaleBase, useT } from '../locales/strings';
import { Button, Sheet } from './JadeLiquidControls';
import ThemeToggle from './JadeThemeToggle';
import JadeDocBadge from './JadeDocBadge';
import { NavGlass } from './JadeLiquidSurface';
import { GlassTabs } from '../vendor/liquid-glass/glass-tabs';

const sections = [['docs', BookOpen], ['sdks', Terminal], ['products', Package]] as const;
const docSections = [['spec', BookOpen], ['v3api', Code2], ['api', History]] as const;
const sdks = [['web','web-sdk','javascript.svg'], ['rust','rust-sdk','Rs'], ['py','python-sdk','python.svg'], ['go','golang-sdk','go.svg'], ['ey','easy-language-sdk','易'], ['vol','voldp-sdk','火']] as const;
type Section = typeof sections[number][0];
type SidebarPage = { title: string; link: string; frontmatter?: { sidebar_parent?: string; badge?: string } };
type SidebarGroup = { title?: string; children?: SidebarPage[] };

export default memo(function JadeBurger({ recentRelease }: { recentRelease?: string }) {
  const [open, setOpen] = useState(false);
  const [section, setSection] = useState<Section>('docs');
  const sidebar = useSiteStore((s: any) => s.sidebar, isEqual) as SidebarGroup[] | undefined;
  const repoUrl = useSiteStore(siteSelectors.github);
  const { pathname } = useLocation();
  const base = useLocaleBase();
  const t = useT();
  const en = base !== '/';
  const title = en ? 'Navigation' : '导航';
  const trim = (path: string) => path.replace(/\/$/, '') || '/';
  const current = trim(pathname);
  const href = (path: string) => localeHref(base, path) ?? path;
  const matches = (path: string) => current === href(path) || current.startsWith(href(path) + '/');
  const pathSection: Section = matches('/sdks') || matches('/download') ? 'sdks'
    : ['/showcase','/jadepack','/jade-ec'].some(matches) ? 'products' : 'docs';
  const close = () => setOpen(false);

  const row = (path: string, label: string, icon?: ReactNode, desc?: string, className = '', badge?: string) => {
    const external = path.startsWith('https://');
    const css = 'jv-mobile-nav-row ' + className;
    const body = <>{icon && <span className="jv-mobile-nav-icon" aria-hidden>{icon}</span>}
      <span className="jv-mobile-nav-copy"><strong className={badge ? "jv-mobile-nav-title-with-badge" : undefined}>
        {badge ? <><span title={label}>{label}</span><JadeDocBadge className="jv-doc-sidebar-badge" label={badge} /></> : label}
      </strong>{desc && <small>{desc}</small>}</span>
      {external ? <ArrowUpRight size={15} aria-hidden /> : <ChevronRight size={15} aria-hidden />}</>;
    return external ? <a className={css} href={path} target="_blank" rel="noreferrer" onClick={close}>{body}</a>
      : <Link className={css} to={href(path)} onClick={close} aria-current={current === trim(href(path)) ? 'page' : undefined}>{body}</Link>;
  };
  const footerLink = (path: string, label: string, Icon: LucideIcon, badge?: string) => {
    const external = /^https?:\/\//.test(path);
    const Arrow = external ? ArrowUpRight : ChevronRight;
    const body = <span className="jv-mobile-nav-footer-label"><Icon size={17} aria-hidden /><span>{label}</span><Arrow size={14} aria-hidden />
      {badge && <span className="jv-release-new" title={badge}><JadeDocBadge label={badge} speed={0} /></span>}
    </span>;
    return <Button asChild tint={.87} className="jv-mobile-nav-footer-button">
      {external ? <a href={path} target="_blank" rel="noreferrer" onClick={close}>{body}</a>
        : <Link to={href(path)} onClick={close} aria-current={current === trim(href(path)) ? 'page' : undefined}>{body}</Link>}
    </Button>;
  };
  const icon = (Graphic: LucideIcon) => <Graphic size={17} />;
  const outline = () => {
    if (!sidebar?.length || !((section === 'docs' && (matches('/docs') || matches('/blog'))) || (section === 'sdks' && matches('/sdks')))) return null;
    return <details className="jv-mobile-nav-outline">
      <summary><ListTree size={17} aria-hidden /><span>{matches('/blog') ? (en ? 'Blog articles' : '博客文章') : (en ? 'Browse this section' : '当前分区目录')}</span><ChevronDown size={15} aria-hidden /></summary>
      <div className="jv-mobile-nav-outline-body">
        {sidebar.map(({ title, children }, index) => {
          if (!children?.length) return null;
          const titles = new Set(children.map(page => page.title));
          const pages = children.filter(page => !titles.has(page.frontmatter?.sidebar_parent ?? '') && !(matches('/blog') && trim(page.link) === href('/blog')));
          const list = <ul className="jv-mobile-nav-outline-list">{pages.map(page => {
            const subpages = children.filter(child => child.frontmatter?.sidebar_parent === page.title);
            return <li key={page.link}>
              {row(page.link, page.title, undefined, undefined, '', page.frontmatter?.badge)}
              {subpages.length > 0 && <ul className="jv-mobile-nav-outline-list jv-mobile-nav-outline-children">
                {subpages.map(child => <li key={child.link}>{row(child.link, child.title, undefined, undefined, '', child.frontmatter?.badge)}</li>)}
              </ul>}
            </li>;
          })}</ul>;
          const active = children.some(page => trim(page.link) === current);
          return title ? <details key={title} className="jv-mobile-nav-outline-group" data-current={active || undefined} open={active || undefined}>
            <summary><span>{title}</span><ChevronRight size={14} aria-hidden /></summary>
            {list}
          </details> : <div key={index}>{list}</div>;
        })}
      </div>
    </details>;
  };

  return <>
    <Button aria-label={en ? 'Open navigation' : '打开导航'} aria-haspopup="dialog" aria-expanded={open}
      icon={<MenuIcon size={20} />} onClick={() => { setSection(pathSection); setOpen(true); }} type="button" />
    <Sheet navigationGlass className="jv-lg-sheet jv-lg-sheet-nav" title={title} closeLabel={en ? 'Close' : '关闭'}
      heading={<><img alt="" src="/favicon-ca0d8df22450.png" /><span>JadeView<small>{title}</small></span></>}
      open={open} onOpenChange={setOpen} action={<ThemeToggle menu withinDialog />}>
      <nav className="jv-mobile-nav" aria-label={title}>
        <NavGlass lens blur={8} tint={.64} className="jv-mobile-nav-track">
          <GlassTabs<Section> options={sections.map(([value, Icon]) => ({ value, label: t.nav[value], icon: <Icon size={15} aria-hidden /> }))}
            value={section} onValueChange={setSection} aria-label={en ? 'Navigation sections' : '导航分区'}
            className="jv-liquid-tabs jv-mobile-nav-switch" highlightClassName="jv-mobile-nav-switch-highlight" />
        </NavGlass>
        <div className="jv-mobile-nav-scroll" key={section}>
          {section === 'docs' && <div className="jv-mobile-nav-cards">
            {docSections.map(([key, Icon]) => {
              const path = '/docs/' + key, copy = t.navbar.docsSections[key];
              return <div key={key}>{row(path, copy.title, icon(Icon), copy.desc, 'is-card' + (matches(path) ? ' is-section-active' : ''))}</div>;
            })}
          </div>}
          {section === 'sdks' && <>
            {row('/download', t.navbar.download.title, icon(ArrowDownToLine), t.navbar.download.desc, 'is-feature')}
            <div className="jv-mobile-nav-sdk">
              {sdks.map(([key, slug, art]) => <div key={key}>{row('/sdks/'+slug+(key==='web'?'/quickstart':''),t.navbar.sdk[key].title, art.endsWith('.svg') ? <img alt="" src={'/sdklogo/'+art}/> : art, undefined, matches('/sdks/'+slug) ? 'is-section-active' : '')}</div>)}
              {row('/sdks', en ? 'SDK overview' : 'SDK 总览', icon(Terminal))}
            </div>
          </>}
          {section === 'products' && <>
            {row('/showcase', t.nav.showcase, icon(Grid2X2), t.navbar.products.showcase.desc, 'is-feature')}
            <div className="jv-mobile-nav-cards">
              {row('/jadepack', t.navbar.products.jadepack.title, <img alt="" src="/product/jadepack.svg"/>, t.navbar.products.jadepack.desc)}
              {row('/jade-ec', t.navbar.products.jadeEc.title, <img alt="" src="/product/jade-ec.svg"/>, t.navbar.products.jadeEc.desc)}
              {row('https://apps.microsoft.com/detail/9pmt4mmz1fks', t.navbar.products.cleanPro.title, <img alt="" src="/product/clean-pro.png"/>, t.navbar.products.cleanPro.desc)}
            </div>
          </>}
          {outline()}
        </div>
        <div className="jv-mobile-nav-footer">
          {footerLink('/releases', t.nav.releases, Package, recentRelease)}
          {repoUrl && footerLink(repoUrl, 'GitHub', Github)}
        </div>
      </nav>
    </Sheet>
  </>;
});
