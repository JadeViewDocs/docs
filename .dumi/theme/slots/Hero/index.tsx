import { Glass } from '../../components/JadeLiquidSurface';
import { Link } from 'dumi';
import { GlassButton } from '../../vendor/liquid-glass/glass-button';
import { ArrowDown, ArrowUpRight, Github } from 'lucide-react';
import { memo } from 'react';
// @ts-ignore Theme store has no public type for route metadata.
import { useSiteStore } from 'dumi-theme-lobehub/dist/store/useSiteStore';
import SignalField from '../../components/SignalField';
import { localeHref, useLocaleBase } from '../../locales/strings';

type Action = { text: string; link: string; type?: string; openExternal?: boolean; github?: boolean };

export default memo(function Hero() {
  const base = useLocaleBase();
  const en = base !== '/';
  const hero = useSiteStore((s: any) => s.routeMeta?.frontmatter?.hero) || {};
  const { title, description, actions = [] } = hero;
  return (
    <section className="jv-hero" aria-labelledby="jv-hero-title">
      <div className="jv-hero-ambient" aria-hidden="true" />
      <div className="jv-hero-inner">
        <div className="jv-hero-copy">
          <Link className="jv-home-kicker jv-hero-tag jv-home-glass-link" to={localeHref(base, '/docs/spec/corner-standard')!}>
            <Glass variant="clear" className="jv-nav-material jv-home-glass-fill" aria-hidden="true" />
            <span><i /> {en ? 'JCC · Jade Continuous Corner' : 'JCC 圆弧 · 玉弧'} <ArrowUpRight size={13} /></span>
          </Link>
          <h1 id="jv-hero-title">{title}</h1>
          <p className="jv-hero-line">{en ? 'Build native windows with the web.' : '用 Web，造原生桌面。'}</p>
          <p className="jv-hero-description">{description}</p>
          <div className="jv-hero-actions">
            {actions.map(({ text, link, openExternal, github, type }: Action) => {
              const primary = type === 'primary';
              const target = openExternal
                ? <a href={link} rel="noreferrer" target="_blank">{text}</a>
                : <Link to={link}>{text}</Link>;
              return (
                <GlassButton key={link} asChild size="md" tempo="quick" pull={false}
                  className={'jv-hero-glass-button' + (primary ? ' jv-hero-glass-primary' : '')}
                  material={primary ? 'tinted' : 'clear'} tint={.48}
                  icon={github ? <Github size={17} /> : primary ? <ArrowUpRight size={17} /> : undefined}
                  iconPosition={github ? 'start' : 'end'}>
                  {target}
                </GlassButton>
              );
            })}
          </div>
        </div>
        <SignalField en={en} />
        <div className="jv-hero-rail">
          <div><span>01 / RUNTIME</span><span>Rust · WebView</span></div>
          <div><span>02 / PLATFORMS</span><span>Windows · Linux</span></div>
          <a href="#jv-capabilities">{en ? 'Explore JadeView' : '探索 JadeView'} <ArrowDown size={14} /></a>
        </div>
      </div>
    </section>
  );
});
