import { GlassButton } from '../vendor/liquid-glass/glass-button';
import { Button } from './JadeLiquidControls';
import { GlassButtonGroup, GlassButtonGroupItem } from '../vendor/liquid-glass/glass-button-group';
import { Link, useLocation, useNavigate } from 'dumi';
import { ArrowUp, ArrowUpRight } from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import { memo } from 'react';
// @ts-ignore Theme store has no public type for locale and route data.
import { useSiteStore } from 'dumi-theme-lobehub/dist/store/useSiteStore';
import { localeHref, useLocaleBase, useT } from '../locales/strings';
import Logo3D from './JadeLogo3D';
import ThemeToggle from './JadeThemeToggle';

const LANG_LABEL: Record<string, string> = { 'zh-CN': '简体中文', 'en-US': 'EN' };

export default memo(function JadeFooter({ home = false, reading = false }: { home?: boolean; reading?: boolean }) {
  const strings = useT();
  const t = strings.footer;
  const base = useLocaleBase();
  const en = base !== '/';
  const locales: { id: string; base: string; name: string }[] = useSiteStore((s: any) => s.siteData?.locales) || [];
  const cur = useSiteStore((s: any) => s.locale);
  const { pathname, search, hash } = useLocation();
  const navigate = useNavigate();
  const year = new Date().getFullYear();
  const reduce = useReducedMotion();

  const switchTo = (targetBase: string) => {
    const current = (cur?.base || '/').replace(/\/$/, '');
    const target = targetBase.replace(/\/$/, '');
    const rel = current && pathname.startsWith(current) ? pathname.slice(current.length) : pathname;
    return (target + rel).replace(/\/{2,}/g, '/').replace(/\/$/, '') || '/';
  };

  return (
    <div className="jv-foot">
      <div className="jv-foot-shell">
        {home && (
          <motion.div className="jv-foot-callout" initial={reduce ? false : { opacity: .6, y: 22 }}
            whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: .2 }}
            transition={{ type: 'spring', stiffness: 115, damping: 22 }}>
            <div className="jv-foot-orbits" aria-hidden="true"><i /><i /><i /><i /></div>
            <div>
              <p className="jv-home-kicker">JADEVIEW / NEXT</p>
              <h2>{en ? 'Your first window starts here.' : '打开你的第一个窗口。'}</h2>
            </div>
            <GlassButton asChild size="md" tempo="quick" pull={false} tint={.55}
              className="jv-hero-glass-button" icon={<ArrowUpRight size={18} />}>
              <Link to={localeHref(base, '/docs/v3api')!}>{en ? 'Start with v3' : '从 v3 开始'}</Link>
            </GlassButton>
          </motion.div>
        )}
        {!reading && <div className="jv-foot-main">
          <div className="jv-foot-brand">
            <Link to={base} aria-label="JadeView">
              <Logo3D size={38} />
              <strong>JadeView</strong>
            </Link>
            <p>{t.tagline}</p>
            <Button variant="glass" size="sm" className="jv-foot-top" type="button" onClick={() => window.scrollTo({top: 0, behavior: reduce ? 'auto' : 'smooth'})}>
              <ArrowUp size={14} />{en ? 'Back to top' : '回到顶部'}
            </Button>
          </div>
          <nav className="jv-foot-directory" aria-label={t.navigation}>
            {t.columns.map((col, index) => (
              <div key={col.title}>
                <h2><span>0{index + 1} /</span> {col.title}</h2>
                <ul>{col.items.map(it => (
                  <li key={it.title}>
                    <a href={localeHref(base, it.url)} {...(it.openExternal ? { rel: 'noreferrer', target: '_blank' } : {})}>
                      {it.title}{it.openExternal && <ArrowUpRight aria-hidden="true" size={12} />}
                    </a>
                  </li>
                ))}{index === 1 && <>
                  <li><Link to={localeHref(base, '/blog')!}>{strings.nav.blog}</Link></li>
                </>}</ul>
              </div>
            ))}
          </nav>
        </div>}
        <div className="jv-foot-bottom">
          <div className="jv-foot-legal">
            {reading && <Link to={localeHref(base, '/blog')!}>{strings.nav.blog}</Link>}
            <span>{`© 2022–${year} JadeView · ${t.rights}`}</span>
            <a href="https://beian.miit.gov.cn/" rel="noreferrer" target="_blank">蜀ICP备2022000695号-9</a>
            <span>{t.hosting.prefix}<a href="https://www.dkdun.cn/" rel="noreferrer" target="_blank">林枫云</a>{t.hosting.suffix}</span>
          </div>
          <div className="jv-foot-prefs">
            <ThemeToggle menu />
            <GlassButtonGroup aria-label={t.language} className="jv-foot-lang" size="md" material="clear" tint={.55}>
              {locales.map((loc) => <GlassButtonGroupItem key={loc.id} aria-label={loc.name}
                aria-current={loc.id === cur?.id ? 'page' : undefined}
                onClick={() => {
                  if (loc.id !== cur?.id) navigate(switchTo(loc.base) + search + hash, { preventScrollReset: true });
                }}>{LANG_LABEL[loc.id] || loc.name}</GlassButtonGroupItem>)}
            </GlassButtonGroup>
          </div>
        </div>
      </div>
    </div>
  );
});
