import { Link } from 'dumi';
import { ArrowUpRight, Terminal } from 'lucide-react';
import { memo } from 'react';
import { Button } from '../components/JadeLiquidControls';
import { useT } from '../locales/strings';
import '../../../src/css/hub.css';
import '../../../src/css/showcase.css';

export default memo(function Showcase() {
  const t = useT().showcase;
  const [featured, ...apps] = t.cases;

  return (
    <section className="jv-showcase" aria-labelledby="jv-showcase-title">
      <header className="jv-showcase-hero">
        <div className="jv-showcase-inner">
          <p className="jv-home-kicker">JADEVIEW / SHOWCASE</p>
          <h1 id="jv-showcase-title">{t.title}</h1>
          <p className="jv-showcase-intro">{t.subtitle}</p>
        </div>
      </header>

      <div className="jv-showcase-inner jv-showcase-main">
        <article id="playground" className="jv-showcase-feature">
          <div className="jv-showcase-feature-copy">
            <span className="jv-showcase-tag">{featured.badge}</span>
            <h2>{featured.name}</h2>
            <p>{featured.desc}</p>
            <Button asChild size="sm">
              <a href={featured.link} target="_blank" rel="noreferrer">
                {featured.cta}<ArrowUpRight size={15} aria-hidden />
              </a>
            </Button>
          </div>
          <div className="jv-showcase-terminal" aria-hidden="true">
            <div><Terminal size={15} /> jadeview-playground</div>
            <code><b>$</b> npm ci<br /><b>$</b> python run.py --dev</code>
          </div>
        </article>

        <section className="jv-showcase-apps" aria-labelledby="jv-showcase-apps-title">
          <h2 id="jv-showcase-apps-title">{t.appsTitle}</h2>
          <div className="jv-showcase-grid">
            {apps.map((app) => (
              <article key={app.name} className="jv-showcase-card">
                {app.image && <img src={app.image} alt="" loading="lazy" />}
                <div className="jv-showcase-card-copy">
                  {app.badge && <span className="jv-showcase-tag">{app.badge}</span>}
                  <h3>{app.name}</h3>
                  <p>{app.desc}</p>
                  <Button asChild size="sm">
                    {app.link.startsWith('/') ? (
                      <Link to={app.link}>{t.cta}<ArrowUpRight size={15} aria-hidden /></Link>
                    ) : (
                      <a href={app.link} target="_blank" rel="noreferrer">
                        {t.cta}<ArrowUpRight size={15} aria-hidden />
                      </a>
                    )}
                  </Button>
                </div>
              </article>
            ))}
          </div>
        </section>
      </div>
    </section>
  );
});
