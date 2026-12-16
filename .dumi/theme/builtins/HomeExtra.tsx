import HomeBlog from './HomeBlog';
import { Glass } from '../components/JadeLiquidSurface';
import { Link } from 'dumi';
import { ArrowRight, ArrowUpRight, Blocks, Cpu, Globe2, LockKeyhole, Terminal, Workflow } from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { useState } from 'react';
import { localeHref, useLocaleBase, useT } from '../locales/strings';

const icons = [Cpu, Globe2, Terminal, Workflow, Blocks, LockKeyhole];
const signals = ['RUST CORE', 'SYSTEM WEBVIEW', 'C ABI', 'IPC BRIDGE', 'MCP', 'JAPK'];
const techs = ['HTML', 'CSS', 'JavaScript', 'React', 'Vue', 'TypeScript', 'Tailwind CSS', 'Next.js', 'Three.js', 'Angular'];
const paths = ['/docs/spec/behavior', '/docs/spec/compatibility', '/docs/v3api', '/docs/v3api/messaging/ipc-api', '/docs/spec/mcp', '/docs/v3api/resources/japk'];
const featureText = {
  zh: [
    ['Rust 核心', '窗口与页面由 Rust 核心管理，桌面应用可直接调用原生能力。'],
    ['系统 WebView', 'Windows 使用 WebView2，Linux 使用 WebKitGTK，沿用系统提供的网页渲染引擎。'],
    ['C 语言 API', '通过 C ABI 在不同宿主语言中使用 JadeView，窗口和页面各自独立配置。'],
    ['双向通信', '网页用 jade.invoke 请求宿主；宿主也可以主动把消息推给指定页面。'],
    ['MCP', '通过模型上下文协议发现 JadeView 的开发工具与相关文档。'],
    ['JAPK 资源包', '把前端资源打包、签名并挂载，打包与加载由各自的工具和 API 处理。'],
  ],
  en: [
    ['Rust core', 'A Rust core manages native windows and their pages, giving desktop apps direct access to native features.'],
    ['System WebView', 'Use WebView2 on Windows and WebKitGTK on Linux, with the rendering engine provided by the system.'],
    ['C API', 'Call JadeView from different host languages through a C ABI. Configure the window and its pages independently.'],
    ['Two-way IPC', 'Request work from the host with jade.invoke, or push a message from the host to a specific page.'],
    ['MCP', 'Discover JadeView development tools and documentation through the Model Context Protocol.'],
    ['JAPK assets', 'Package, sign and mount your front-end assets with separate tools and APIs for packaging and loading.'],
  ],
};

export default function HomeExtra() {
  const t = useT();
  const base = useLocaleBase();
  const en = base !== '/';
  const reduce = useReducedMotion();
  const href = (path: string) => localeHref(base, path)!;
  const [active, setActive] = useState(0);
  const text = featureText[en ? 'en' : 'zh'];
  const Icon = icons[active];
  const steps = en
    ? [['Start the runtime', 'Subscribe to app-ready, then initialize.'], ['Create a host window', 'Choose the frame and window options.'], ['Attach a page', 'Give the page its own ID and layout.']]
    : [['启动运行时', '订阅 app-ready，再初始化。'], ['创建宿主窗口', '设置窗框及窗口选项。'], ['挂载页面', '单独设置页面的 ID 和布局。']];
  const reveal = reduce ? {} : {
    initial: { opacity: .55, y: 23 },
    whileInView: { opacity: 1, y: 0 },
    viewport: { once: true, amount: .13 },
    transition: { type: 'spring' as const, stiffness: 120, damping: 22, opacity: { duration: .32 } },
  };
  return (
    <div className="jv-home-content">
      <HomeBlog />

      <motion.section className="jv-home-section jv-edition" id="jv-capabilities" {...reveal}>
        <div>
          <p className="jv-home-kicker">01 / THE RUNTIME</p>
          <h2>{en ? 'Native where it matters.' : '原生能力，交给原生。'}</h2>
        </div>
        <div>
          <p>{en ? 'Build the interface with web tools. Let JadeView handle the desktop.' : '用 Web 技术做界面，桌面窗口和系统能力交给 JadeView。'}</p>
          <Link className="jv-home-link" to={href(t.home.v3.link)}>{t.home.v3.cta} <ArrowUpRight size={17} /></Link>
        </div>
      </motion.section>

      <motion.section className="jv-runtime" aria-label={en ? 'JadeView capabilities' : 'JadeView 能力'} {...reveal}>
        <Glass variant="clear" className="jv-nav-material jv-runtime-face" aria-hidden="true" />
        <div className="jv-runtime-index" role="tablist" aria-label={en ? 'Choose a capability' : '选择一项能力'} aria-orientation="vertical">
          {text.map(([title], index) => (
            <button key={title} id={`jv-capability-tab-${index}`} type="button" role="tab" aria-selected={active === index}
              aria-controls="jv-capability-detail" tabIndex={active === index ? 0 : -1}
              onClick={() => setActive(index)}
              onKeyDown={(event) => {
                const key = event.key;
                if (!['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(key)) return;
                const next = key === 'Home' ? 0 : key === 'End' ? text.length - 1
                  : (index + (key === 'ArrowUp' || key === 'ArrowLeft' ? -1 : 1) + text.length) % text.length;
                event.preventDefault();
                setActive(next);
                document.getElementById(`jv-capability-tab-${next}`)?.focus();
              }}
            >
              {active === index && <Glass variant="clear" className="jv-nav-material jv-home-glass-fill" aria-hidden="true" />}
              <span>0{index + 1}</span><strong>{title}</strong><ArrowRight size={15} aria-hidden="true" />
            </button>
          ))}
        </div>
        <div className="jv-runtime-stage" role="tabpanel" id="jv-capability-detail" aria-labelledby={`jv-capability-tab-${active}`} tabIndex={0}>
          <div className="jv-runtime-drawing" aria-hidden="true">
            <i /><i /><i />
            <AnimatePresence initial={false} mode="popLayout">
              <motion.div className="jv-runtime-icon" key={active} initial={reduce ? false : { opacity: 0, y: 12, scale: .85 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={reduce ? { opacity: 0, transition: { duration: 0 } } : { opacity: 0, y: -10, scale: 1.08 }}
                transition={{ type: 'spring', stiffness: 225, damping: 26 }}>
                <Icon size={74} strokeWidth={.95} />
              </motion.div>
            </AnimatePresence>
          </div>
          <div className="jv-runtime-detail">
            <p className="jv-home-kicker">SIGNAL 0{active + 1} / {signals[active]}</p>
            <motion.h3 key={text[active][0]} initial={reduce ? false : { opacity: .5, y: 7 }}
              animate={{ opacity: 1, y: 0 }} transition={{ duration: .25 }}>{text[active][0]}</motion.h3>
            <p>{text[active][1]}</p>
            <Link className="jv-home-link" to={href(paths[active])}>{en ? 'Read the docs' : '阅读文档'} <ArrowUpRight size={17} /></Link>
          </div>
        </div>
      </motion.section>

      <motion.section className="jv-home-section jv-start" {...reveal}>
        <div className="jv-start-copy">
          <p className="jv-home-kicker">02 / FIRST WINDOW</p>
          <h2>{en ? 'From code to a window.' : '从代码，到一个窗口。'}</h2>
          <ol className="jv-start-steps">
            {steps.map(([title, desc], i) => <li key={title}><span>0{i + 1}</span><div><h3>{title}</h3><p>{desc}</p></div></li>)}
          </ol>
          <div className="jv-start-links">
            <Link className="jv-home-link" to={href('/docs/v3api')}>{en ? 'v3 quick start' : 'v3 快速上手'} <ArrowRight size={17} /></Link>
            <Link className="jv-home-link" to={href('/sdks')}>{en ? 'Browse SDKs' : '浏览 SDK'} <ArrowUpRight size={17} /></Link>
          </div>
        </div>
        <Glass variant="clear" className="jv-nav-material jv-code" aria-label={en ? 'JadeView C API outline' : 'JadeView C API 流程示意'}>
          <div className="jv-code-head"><i /><i /><i /><span>main.c / C API</span></div>
          <div className="jv-code-body">
            <div><small>01</small><code><b>jade_on</b>(&quot;app-ready&quot;, on_ready);</code></div>
            <div><small>02</small><code><b>JadeView_init</b>(…);</code></div>
            <div className="jv-code-comment"><small>03</small><code>// {en ? 'Inside the app-ready callback' : '在 app-ready 回调中'}</code></div>
            <div><small>04</small><code>id = <b>create_window</b>(…);</code></div>
            <div><small>05</small><code><b>create_webview</b>(url, &amp;settings);</code></div>
          </div>
          <div className="jv-code-foot"><span /><span>{en ? 'API outline · see the full example' : '调用流程 · 完整示例见文档'}</span></div>
        </Glass>
      </motion.section>

      <motion.section className="jv-home-stack" {...reveal}>
        <div><p className="jv-home-kicker">03 / WEB STACK</p><h2>{en ? 'Keep your web stack.' : '沿用熟悉的前端栈。'}</h2></div>
        <ul>{techs.map(tech => <li key={tech}>{tech}</li>)}</ul>
      </motion.section>

      <motion.section className="jv-home-section jv-people" {...reveal}>
        <div><p className="jv-home-kicker">04 / THE PEOPLE</p><h2>{t.home.devsTitle}</h2><p>{t.home.devsSub}</p></div>
        <ul className="jv-people-list">
          {t.home.devs.map(person => (
            <li key={person.name}><a className="jv-person" href={person.url} rel="noreferrer" target="_blank">
              <img className="jv-lg-avatar" alt="" loading="lazy" src={person.avatar} width={36} height={36} />
              <div><h3>{person.name}</h3><p>{person.bio}</p></div><ArrowUpRight size={15} />
            </a></li>
          ))}
        </ul>
      </motion.section>
    </div>
  );
}
