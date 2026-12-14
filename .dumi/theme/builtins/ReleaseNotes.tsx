// JadeView release hub. A site snapshot is shown while the two official sources refresh.
import { useLocation, useNavigate } from 'dumi';
import { ArrowLeft, ArrowLeftRight, ArrowUpRight, Check, ChevronLeft, ChevronRight, Copy, Github } from 'lucide-react';
import { lazy, memo, Suspense, useEffect, useMemo, useState, type MouseEvent, type ReactNode } from 'react';
import { Button, SegmentedControl, Select, Spinner } from '../components/JadeLiquidControls';
import { GlassButtonGroup, GlassButtonGroupItem } from '../vendor/liquid-glass/glass-button-group';
import { Glass } from '../components/JadeLiquidSurface';
import { publishStableRelease, readReleaseSnapshot, type ReleaseRecord as Release } from '../components/release-catalog';
import { useT } from '../locales/strings';
import '../../../src/css/hub.css';
import '../../../src/css/releases.css';

// Markdown（@lobehub/ui）内部静态依赖 katex/shiki，builtins 又是静态注册的，
// 会拖进所有页面的首屏 chunk。lazy 化后只在打开版本详情时加载。
const Markdown = lazy(() => import('@lobehub/ui').then((m) => ({ default: m.Markdown })));

const PAGE_SIZE = 10;
// AtomGit 发行页：单版本直链为 `${ATOMGIT_RELEASES_URL}/{tag_name}`，正式版与预发布版一致
const ATOMGIT_RELEASES_URL = 'https://atomgit.com/ituyang/JadeView/releases';
// 线上发行列表，两个上游（均免认证、CORS 放开任意 Origin）：
//   AtomGit 国内快，但历史版本少、只有 created_at；GitHub 数据全、日期准，国内可能不通。
const ATOMGIT_API_URL = 'https://api.atomgit.com/api/v5/repos/ituyang/JadeView/releases?per_page=100';
const GITHUB_API_URL = 'https://api.github.com/repos/JadeViewDocs/JadeView/releases?per_page=100';
const GITHUB_TAG_BASE = 'https://github.com/JadeViewDocs/JadeView/releases/tag';
const WEB_SDK_RELEASE_URL = 'https://github.com/JadeViewDocs/web_Sdk/releases/latest';
const WEB_SDK_API_URL = 'https://registry.npmjs.org/jadeview';
// 上游限流都很紧（AtomGit 2 次/秒、GitHub 未登录 60 次/小时）：两个来源共用一套闸门——
//   任意两次请求至少间隔 2 秒，各自响应缓存 10 秒，命中缓存不发请求。
const ATOMGIT_CACHE_KEY = 'jadeview:releases:atomgit';
const GITHUB_CACHE_KEY = 'jadeview:releases:github';
const RELEASES_LAST_REQ_KEY = 'jadeview:releases:last-req';
const RELEASES_CACHE_TTL = 10_000;
const RELEASES_MIN_INTERVAL = 2_000;

type AtomgitRelease = {
  tag_name?: string;
  name?: string;
  body?: string;
  prerelease?: boolean;
  created_at?: string;
};

type GithubRelease = {
  tag_name?: string;
  name?: string;
  body?: string;
  prerelease?: boolean;
  published_at?: string;
  html_url?: string;
};

type CacheEntry = { at: number; releases: Release[] };
type WebSdkRelease = { tag: string; publishedAt?: string };
let sdkLatest: { at: number; request: Promise<WebSdkRelease | null> } | undefined;

function fetchLatestWebSdk() {
  if (sdkLatest && Date.now() - sdkLatest.at < 300_000) return sdkLatest.request;
  const signal = typeof AbortSignal.timeout === "function" ? AbortSignal.timeout(6500) : undefined;
  const request = fetch(WEB_SDK_API_URL, { headers: { Accept: "application/json" }, signal })
    .then(async res => {
      if (!res.ok) return null;
      // Follow the npm tag, not GitHub releases or the numerically highest version.
      const metadata = await res.json();
      const version = metadata?.['dist-tags']?.latest;
      if (typeof version !== 'string' || !/^\d+\.\d+\.\d+(?:-[\w.-]+)?(?:\+[\w.-]+)?$/.test(version)) return null;
      const publishedAt = metadata?.time?.[version];
      return { tag: 'v' + version, publishedAt: typeof publishedAt === 'string' ? publishedAt : undefined };
    })
    .catch(() => null);
  sdkLatest = { at: Date.now(), request };
  return request;
}

type DateWords = {
  justNow: string;
  minutesAgo: (minutes: number) => string;
  halfHourAgo: string;
  almostAnHourAgo: string;
  hoursAgo: (hours: number) => string;
  yesterday: string;
  dateLocale: string;
};

// 展示规则（按本地时间）：
//   不足 1 小时 → 口语化（刚刚 / x 分钟前 / 半个小时前 / 快一个小时前），跨不跨自然日都一样
//   同一自然日内 → x 个小时前
//   前一自然日   → 昨天
//   更早         → 年月日
function formatDate(dateStr: string, t: DateWords) {
  const date = new Date(dateStr);
  const elapsedMinutes = (Date.now() - date.getTime()) / 60000;
  if (elapsedMinutes < 1) return t.justNow;
  if (elapsedMinutes < 20) return t.minutesAgo(Math.floor(elapsedMinutes));
  if (elapsedMinutes < 45) return t.halfHourAgo;
  if (elapsedMinutes < 60) return t.almostAnHourAgo;

  const startOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  // round 而不是 floor：夏令时会让两天相差 23 或 25 小时
  const diffDays = Math.round((startOfDay(new Date()) - startOfDay(date)) / 86400000);
  if (diffDays === 0) return t.hoursAgo(Math.floor(elapsedMinutes / 60));
  if (diffDays === 1) return t.yesterday;
  return date.toLocaleDateString(t.dateLocale, { year: 'numeric', month: '2-digit', day: '2-digit' });
}

// 拉线上发行列表。
function readCache(key: string): Release[] | null {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return null;
    const entry = JSON.parse(raw) as CacheEntry;
    if (!Array.isArray(entry.releases)) return null;
    return Date.now() - entry.at < RELEASES_CACHE_TTL ? entry.releases : null;
  } catch {
    // 存储不可用（隐私模式 / 配额满）时当作无缓存
    return null;
  }
}

function writeCache(key: string, releases: Release[]) {
  try {
    window.localStorage.setItem(key, JSON.stringify({ at: Date.now(), releases } satisfies CacheEntry));
  } catch {
    // 写不进缓存不影响展示
  }
}

// 共用闸门：两次上游请求至少间隔 2 秒（时间戳落 localStorage，刷新页面 / 多标签页同样生效）
async function passGate() {
  let lastReq = 0;
  try {
    lastReq = Number(window.localStorage.getItem(RELEASES_LAST_REQ_KEY)) || 0;
  } catch {
    // 读不到时间戳时不额外等待
  }
  const wait = RELEASES_MIN_INTERVAL - (Date.now() - lastReq);
  if (wait > 0) await new Promise((resolve) => setTimeout(resolve, wait));
  try {
    window.localStorage.setItem(RELEASES_LAST_REQ_KEY, String(Date.now()));
  } catch {
    // 记不了时间戳，退化为不跨页节流
  }
}

async function loadReleaseList<T>(
  cacheKey: string,
  url: string,
  toRelease: (r: T) => Release | null,
): Promise<Release[]> {
  const cached = readCache(cacheKey);
  if (cached) return cached;

  await passGate();
  const signal = typeof AbortSignal.timeout === 'function' ? AbortSignal.timeout(6500) : undefined;
  const res = await fetch(url, { headers: { Accept: 'application/json' }, signal });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const data: unknown = await res.json();
  if (!Array.isArray(data)) throw new Error('接口返回格式异常');
  const releases = (data as T[])
    .map(toRelease)
    .filter((r): r is Release => r !== null)
    // 接口按创建顺序返回（旧→新），页面约定首项为最新
    .sort((a, b) => (Date.parse(b.published_at) || 0) - (Date.parse(a.published_at) || 0));
  writeCache(cacheKey, releases);
  return releases;
}

const fetchAtomgitReleases = () =>
  loadReleaseList<AtomgitRelease>(ATOMGIT_CACHE_KEY, ATOMGIT_API_URL, (r) =>
    r.tag_name
      ? {
          tag_name: r.tag_name,
          name: r.name || r.tag_name,
          // AtomGit 只有 created_at：新发布的版本它≈发布时间，更早的版本是迁移进 AtomGit 的时间
          published_at: r.created_at || '',
          prerelease: Boolean(r.prerelease),
          html_url: `${GITHUB_TAG_BASE}/${r.tag_name}`,
          body: r.body || '',
        }
      : null,
  );

const fetchGithubReleases = () =>
  loadReleaseList<GithubRelease>(GITHUB_CACHE_KEY, GITHUB_API_URL, (r) =>
    r.tag_name
      ? {
          tag_name: r.tag_name,
          name: r.name || r.tag_name,
          published_at: r.published_at || '',
          prerelease: Boolean(r.prerelease),
          html_url: r.html_url || `${GITHUB_TAG_BASE}/${r.tag_name}`,
          body: r.body || '',
        }
      : null,
  );

// 合并两份列表：primary（GitHub：日期/正文准、历史全）优先，再补它没有的版本，按发布时间倒序
function mergeReleases(primary: Release[], extra: Release[]): Release[] {
  const seen = new Set(primary.map((r) => r.tag_name));
  return [...primary, ...extra.filter((r) => !seen.has(r.tag_name))].sort(
    (a, b) => (Date.parse(b.published_at) || 0) - (Date.parse(a.published_at) || 0),
  );
}

const VALID_TABS = ['releases', 'calendar', 'all', 'compare'] as const;
const VALID_FILTERS = ['all', 'stable', 'prerelease'] as const;
type Tab = typeof VALID_TABS[number];
type Filter = typeof VALID_FILTERS[number];
type RouteState = { v: string; tab: Tab; filter: Filter; page: number; from: string; to: string };
const tabs = <T extends string,>(value: string | null, valid: readonly T[], fallback: T): T =>
  valid.includes(value as T) ? value as T : fallback;

function readParams(search: string): RouteState {
  const p = new URLSearchParams(search);
  return {
    v: p.get('v') || '',
    tab: tabs(p.get('tab'), VALID_TABS, 'releases'),
    filter: tabs(p.get('filter'), VALID_FILTERS, 'all'),
    page: Math.max(1, parseInt(p.get('page') || '1', 10) || 1),
    from: p.get('from') || '', to: p.get('to') || '',
  };
}

function buildQuery(s: RouteState) {
  const p = new URLSearchParams();
  if (s.v) p.set('v', s.v);
  if (s.tab !== 'releases') p.set('tab', s.tab);
  if (s.tab === 'all' && s.filter !== 'all') p.set('filter', s.filter);
  if (s.tab === 'all' && s.page > 1) p.set('page', String(s.page));
  if (s.tab === 'compare') {
    if (s.from) p.set('from', s.from);
    if (s.to) p.set('to', s.to);
  }
  const q = p.toString();
  return q ? '?' + q : '';
}

const ghPage = (r: Release) => GITHUB_TAG_BASE + '/' + encodeURIComponent(r.tag_name);
const atomPage = (r: Release) => ATOMGIT_RELEASES_URL + '/' + encodeURIComponent(r.tag_name);
const dateKnown = (r: Release) => Number.isFinite(Date.parse(r.published_at));

function ReleaseDate({ value, t, exact = false }: { value: string; t: DateWords; exact?: boolean }) {
  const full = new Date(value).toLocaleDateString(t.dateLocale, { dateStyle: 'medium' });
  return <time dateTime={value} title={full}>{exact ? full : formatDate(value, t)}</time>;
}

function ReleaseBadge({ pre, children }: { pre?: boolean; children: ReactNode }) {
  return <span className="jv-rel-badge" data-pre={pre || undefined}><i aria-hidden />{children}</span>;
}

function LatestWebSdkRelease() {
  const t = useT().releases;
  const [release, setRelease] = useState<WebSdkRelease | null>(null);
  const { tag, publishedAt } = release ?? {};
  const [copyState, setCopyState] = useState<'idle' | 'failed' | number>('idle');
  const copied = typeof copyState === 'number';
  useEffect(() => {
    if (typeof copyState !== 'number') return;
    const timer = window.setTimeout(() => setCopyState('idle'), Math.max(0, copyState - performance.now()));
    return () => window.clearTimeout(timer);
  }, [copyState]);
  const packageSpec = 'jadeview@' + (tag?.replace(/^v/, '') ?? 'latest');
  const install = 'npm install ' + packageSpec;
  const copyInstall = async () => {
    try {
      await navigator.clipboard.writeText(install);
      setCopyState(performance.now() + 5000);
    } catch {
      setCopyState('failed');
    }
  };
  useEffect(() => {
    let live = true;
    void fetchLatestWebSdk().then(version => { if (live) setRelease(version); });
    return () => { live = false; };
  }, []);

  return (
    <section className="jv-rel-sdk" aria-labelledby="jv-rel-sdk-title">
      <div className="jv-rel-sdk-title">
        <h2 id="jv-rel-sdk-title">Web SDK</h2>
        {tag && <ReleaseBadge>{tag}</ReleaseBadge>}
        {publishedAt && Number.isFinite(Date.parse(publishedAt)) && <ReleaseDate value={publishedAt} t={t} />}
        <div className="jv-rel-sdk-install">
          <code><b>npm</b>{' install '}<span>{packageSpec}</span></code>
          <button type="button" onClick={copyInstall} title={t.copyInstall} aria-label={t.copyInstall}>
            {copied ? <Check size={15} aria-hidden /> : <Copy size={15} aria-hidden />}
          </button>
          <span className="sr-only" role="status">
            {copied ? t.installCopied : copyState === 'failed' ? t.installCopyFailed : ''}
          </span>
        </div>
      </div>
      <Button asChild size="sm">
        <a href={WEB_SDK_RELEASE_URL} target="_blank" rel="noreferrer">
          {t.webSdkLatest}<ArrowUpRight size={15} aria-hidden />
        </a>
      </Button>
    </section>
  );
}

function Notes({ body, empty, loading }: { body?: string; empty: string; loading: string }) {
  return body ? (
    <div className="jv-rel-markdown">
      <Suspense fallback={<p role="status">{loading}</p>}><Markdown>{body}</Markdown></Suspense>
    </div>
  ) : <p className="jv-rel-muted">{empty}</p>;
}

export default memo(function ReleaseNotes() {
  const t = useT().releases;
  const { pathname, search } = useLocation();
  const navigate = useNavigate();
  const state = readParams(search);
  const { tab, v: detailTag, filter: allFilter, page: allPage } = state;
  const [releases, setReleases] = useState<Release[]>([]);
  const [loading, setLoading] = useState(true);
  const [offline, setOffline] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [calYear, setCalYear] = useState<number | null>(null);

  useEffect(() => {
    let live = true;
    setLoading(true);
    setOffline(false);
    const accept = (items: Release[], prefer = true) => {
      if (!live || !items.length) return;
      setReleases(prev => prefer ? mergeReleases(items, prev) : mergeReleases(prev, items));
      setLoading(false);
    };
    // 快照先提供可用列表；实时来源成功时覆盖同版本的快照，保留已归档的旧版。
    const snapshot = readReleaseSnapshot().then(items => accept(items, false)).catch(() => {});
    const load = async () => {
      let reachable = false;
      try {
        const atom = await fetchAtomgitReleases();
        reachable = atom.length > 0;
        accept(atom);
      } catch {}
      try {
        const github = await fetchGithubReleases();
        reachable = reachable || github.length > 0;
        accept(github);
        if (live) publishStableRelease(github, true);
      } catch {}
      await snapshot;
      if (live) {
        setOffline(!reachable);
        setLoading(false);
      }
    };
    void load();
    return () => { live = false; };
  }, [attempt]);

  const urlFor = (change: Partial<RouteState>) => pathname + buildQuery({ ...state, ...change });
  const update = (change: Partial<RouteState>, replace = true) =>
    navigate(urlFor(change), { replace, preventScrollReset: true });
  const goDetail = (tag: string, event: MouseEvent<HTMLAnchorElement>) => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return;
    event.preventDefault();
    update({ v: tag }, false);
    window.scrollTo({ top: 0, behavior: 'instant' });
  };

  const stable = releases.filter(r => !r.prerelease);
  const prerelease = releases.filter(r => r.prerelease);
  const latest = stable[0];
  const versions = new Map(releases.map(r => [r.tag_name, r]));
  const fallbackTo = latest ?? releases[0];
  const to = versions.get(state.to) ?? fallbackTo;
  const from = (state.from !== to?.tag_name ? versions.get(state.from) : undefined)
    ?? stable.find(r => r.tag_name !== to?.tag_name) ?? releases.find(r => r.tag_name !== to?.tag_name);
  const dated = useMemo(() => releases.filter(dateKnown), [releases]);
  const dateKey = (d: Date) => d.getFullYear() + '-' + d.getMonth() + '-' + d.getDate();
  const years = [...new Set(dated.map(r => new Date(r.published_at).getFullYear()))].sort((a,b) => b-a);
  const today = new Date();
  const todayKey = dateKey(today);
  const activeYear = calYear ?? years[0] ?? today.getFullYear();
  const yearly = Array.from({ length: 12 }, () => ({ stable: 0, preview: 0 }));
  for (const r of dated) {
    const date = new Date(r.published_at);
    if (date.getFullYear() === activeYear) yearly[date.getMonth()][r.prerelease ? 'preview' : 'stable']++;
  }
  const stableCount = yearly.reduce((n, month) => n + month.stable, 0);
  const previewCount = yearly.reduce((n, month) => n + month.preview, 0);
  const dateMap = new Map<string, Release[]>();
  for (const r of dated) {
    const key = dateKey(new Date(r.published_at));
    const day = dateMap.get(key) ?? [];
    day.push(r);
    dateMap.set(key, day);
  }
  const baseVer = (tag: string) => tag.replace(/^v/i, '').split('-', 1)[0];
  const stableBases = new Set(stable.map(r => baseVer(r.tag_name)));
  const preview = prerelease.find(r => !stableBases.has(baseVer(r.tag_name)));
  const filtered = allFilter === 'stable' ? stable : allFilter === 'prerelease' ? prerelease : releases;
  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const page = Math.min(allPage, totalPages);
  const pageItems = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const typeBadge = (r: Release) => <ReleaseBadge pre={r.prerelease}>{r.prerelease ? t.prerelease : t.stable}</ReleaseBadge>;
  const dateText = (r: Release, exact = false) => {
    if (!dateKnown(r)) return null;
    return <ReleaseDate value={r.published_at} t={t} exact={exact} />;
  };
  const note = (r: Release) => <Notes body={r.body} empty={t.noDetail} loading={t.loading} />;
  const detailLink = (r: Release, children: ReactNode, cls?: string) => (
    <a href={urlFor({ v: r.tag_name })} onClick={event => goDetail(r.tag_name, event)} className={cls}>{children}</a>
  );
  const mirrors = (r: Release) => (
    <GlassButtonGroup className="jv-rel-platforms" aria-label={t.platforms} tempo="quick">
      <GlassButtonGroup className="jv-rel-platform-pill" aria-label="GitHub" material="clear" tint={.62} tempo="quick">
        <GlassButtonGroupItem asChild reveal="GitHub">
          <a href={ghPage(r)} target="_blank" rel="noreferrer"><Github size={18} aria-hidden /></a>
        </GlassButtonGroupItem>
      </GlassButtonGroup>
      <GlassButtonGroup className="jv-rel-platform-pill" aria-label="AtomGit" material="clear" tint={.62} tempo="quick">
        <GlassButtonGroupItem asChild reveal="AtomGit">
          <a href={atomPage(r)} target="_blank" rel="noreferrer"><img src="/brand/atomgit-mark.svg" alt="" width={19} height={19} /></a>
        </GlassButtonGroupItem>
      </GlassButtonGroup>
    </GlassButtonGroup>
  );
  const row = (r: Release) => (
    <li key={r.tag_name}>{detailLink(r, <>
      <span className="jv-rel-row-text"><strong>{r.tag_name}</strong>{r.name !== r.tag_name && <small>{r.name}</small>}</span>
      {typeBadge(r)}
      <span className="jv-rel-row-date">{dateText(r)}</span>
      <ChevronRight size={16} aria-hidden />
    </>, 'jv-rel-row')}</li>
  );
  const setPair = (older: string, newer: string) => update({ from: older, to: newer });
  const setTab = (v: string) => update(v === 'compare'
    ? { tab: 'compare', v: '', from: from?.tag_name ?? '', to: to?.tag_name ?? '' }
    : { tab: v as Tab, v: '' });
  const card = (r: Release, label: string) => (
    <article className="jv-rel-note-panel">
      <div className="jv-rel-note-head">
        <span className="jv-home-kicker">{label}</span>
        <h3>{detailLink(r, r.tag_name)}</h3>
        <div className="jv-rel-meta">{typeBadge(r)}{dateText(r, true)}</div>
      </div>
      {note(r)}
    </article>
  );
  const versionOptions = (other: Release) => releases.map(r => ({
    value: r.tag_name,
    label: r.tag_name + (r.prerelease ? ' · ' + t.prerelease : ''),
    disabled: r.tag_name === other.tag_name,
  }));
  const detail = versions.get(detailTag);

  return (
    <section className="jv-releases">
      <header className="jv-rel-hero">
        <div className="jv-rel-inner">
          <p className="jv-home-kicker">JADEVIEW / RELEASE NOTES</p>
          <h1>{detailTag || t.title}</h1>
          <p className="jv-rel-intro">{detail?.name && detail.name !== detail.tag_name ? detail.name : t.subtitle}</p>
          {detail && <div className="jv-rel-meta">{typeBadge(detail)}{dateText(detail, true)}</div>}
          {!detailTag && <div className="jv-rel-tabs">
            <SegmentedControl
              aria-label={t.title}
              value={tab}
              onValueChange={setTab}
              items={[
                { label: t.tabReleases, value: 'releases' }, { label: t.tabCalendar, value: 'calendar' },
                { label: t.tabAll, value: 'all' }, { label: t.tabCompare, value: 'compare' },
              ]}
            />
          </div>}
        </div>
      </header>

      <div className="jv-rel-inner jv-rel-main">
        {detailTag && <div className="jv-rel-actions jv-rel-detail-toolbar">
          <Button type="button" className="jv-rel-back" onClick={() => update({ v: '' })}>
            <span><ArrowLeft size={16} aria-hidden />{t.backToList}</span>
          </Button>
          {detail && mirrors(detail)}
        </div>}
        {loading ? <div className="jv-rel-state" role="status"><Spinner /> {t.loading}</div>
          : !releases.length ? <div className="jv-rel-state" role="status">
            {offline ? t.loadFailed : t.empty}
            {offline && <Button type="button" onClick={() => setAttempt(n => n + 1)}>{t.retry}</Button>}
          </div>
          : <>
            {offline && <p className="jv-rel-offline" role="status">{t.offline}</p>}
            {detailTag ? (detail ? (
              <article className="jv-rel-detail">
                {note(detail)}
              </article>
            ) : <p className="jv-rel-state">{t.notFound}</p>) : <>
              {tab === 'releases' && <>
                {latest && <div className="jv-rel-feature">
                  <Glass className="jv-rel-feature-glass" aria-hidden="true" variant="clear" />
                  <div className="jv-rel-feature-main" data-glass-skip="">
                    <ReleaseBadge>{t.latestStable}</ReleaseBadge>
                    <h2>{detailLink(latest, latest.tag_name)}</h2>
                    <div className="jv-rel-meta">{dateText(latest)}
                      {latest.name !== latest.tag_name && <span>{latest.name}</span>}</div>
                  </div>
                  <div className="jv-rel-feature-actions" data-glass-skip="">
                    {mirrors(latest)}
                    <Button type="button" icon={<ArrowUpRight size={16} aria-hidden />}
                      onClick={() => { update({ v: latest.tag_name }, false); window.scrollTo(0, 0); }}>{t.viewNotes}</Button>
                  </div>
                </div>}
                <LatestWebSdkRelease />
                <section className="jv-rel-section"><h2>{t.recent}</h2>
                  <ul className="jv-rel-list">{stable.slice(1, 6).map(row)}{preview && row(preview)}</ul>
                  {!stable.slice(1, 6).length && !preview && <p className="jv-rel-muted">{t.empty}</p>}
                </section>
                <details className="jv-rel-policy">
                  <summary>{t.versionPolicy}</summary>
                  <dl>{t.policy.map(p => <div key={p.t}><dt>{p.t}</dt><dd>{p.d}</dd></div>)}</dl>
                </details>
              </>}
              {tab === 'all' && <section className="jv-rel-section">
                <div className="jv-rel-section-head">
                  <h2>{t.tabAll}</h2>
                  <SegmentedControl aria-label={t.filterLabel} value={allFilter} onValueChange={v => update({ filter: v as Filter, page: 1 })}
                    items={[{ label: t.filterAll, value: 'all' }, { label: t.stable, value: 'stable' }, { label: t.prerelease, value: 'prerelease' }]} />
                </div>
                {pageItems.length ? <ul className="jv-rel-list">{pageItems.map(row)}</ul> : <p className="jv-rel-state">{t.empty}</p>}
                <div className="jv-rel-pager"><span>{t.pageInfo(page, totalPages, filtered.length)}</span>
                  <div className="jv-rel-actions">
                    <Button type="button" size="sm" disabled={page <= 1} onClick={() => update({ page: page - 1 })} icon={<ChevronLeft size={15} aria-hidden />}>{t.prev}</Button>
                    <Button type="button" size="sm" disabled={page >= totalPages} onClick={() => update({ page: page + 1 })}>{t.next}<ChevronRight size={15} aria-hidden /></Button>
                  </div>
                </div>
              </section>}
              {tab === 'calendar' && <section className="jv-rel-section">
                <div className="jv-rel-calendar-head">
                  <Glass className="jv-rel-calendar-glass" variant="clear" aria-hidden="true" />
                  <div className="jv-rel-calendar-summary" data-glass-skip="">
                    <p className="jv-home-kicker">JADEVIEW / RELEASE CALENDAR</p>
                    <h2>{t.tabCalendar}</h2>
                    <div className="jv-rel-calendar-legend">
                      <ReleaseBadge>{t.stable} · {stableCount}</ReleaseBadge>
                      <ReleaseBadge pre>{t.prerelease} · {previewCount}</ReleaseBadge>
                    </div>
                  </div>
                  {years.length > 0 && <div className="jv-rel-year" data-glass-skip="">
                    <span>{t.year}</span>
                    <Select aria-label={t.year} value={String(activeYear)} onValueChange={v => setCalYear(Number(v))}
                      items={years.map(y => ({ value: String(y), label: String(y) }))} />
                  </div>}
                </div>
                {years.length === 0 ? <p className="jv-rel-state">{t.empty}</p>
                  : <div className="jv-rel-calendar">
                    {t.months.map((mName, m) => {
                      const month = new Date(activeYear, m, 1);
                      const days = new Date(activeYear, m + 1, 0).getDate();
                      const dayOffset = month.getDay();
                      const cells = 42;
                      const count = yearly[m].stable + yearly[m].preview;
                      return <article key={mName} className="jv-rel-month" data-active={count > 0 || undefined}>
                        <div className="jv-rel-month-heading">
                          <h3>{mName}</h3>
                          {count > 0 && <span title={t.eventCount(count)}>{count}</span>}
                        </div>
                        <div className="jv-rel-days">
                          {t.week.map(w => <span className="jv-rel-week" key={w}>{w}</span>)}
                          {Array.from({ length: cells }, (_, i) => {
                            const day = i - dayOffset + 1;
                            if (day < 1 || day > days) return <span key={i} aria-hidden="true" />;
                            const key = dateKey(new Date(activeYear, m, day));
                            const found = dateMap.get(key);
                            const current = key === todayKey ? 'date' : undefined;
                            if (!found?.length) return <span className="jv-rel-day" key={i} aria-current={current}>{day}</span>;
                            const labels = found.map(r => r.tag_name).join(', ');
                            return <a className="jv-rel-day jv-rel-day-link" data-pre={found.every(r => r.prerelease) || undefined}
                              href={urlFor({ v: found[0].tag_name })} onClick={e => goDetail(found[0].tag_name, e)} key={i}
                              title={labels} aria-current={current} aria-label={mName + ' ' + day + ': ' + labels}>{day}</a>;
                          })}
                        </div>
                      </article>;
                    })}
                  </div>}
              </section>}
              {tab === 'compare' && <section className="jv-rel-section jv-rel-compare">
                <h2>{t.tabCompare}</h2>
                <p className="jv-rel-muted">{t.compareIntro}</p>
                {from && to ? <>
                  <div className="jv-rel-pickers">
                    <div className="jv-rel-picker"><span>{t.baseVersion}</span>
                      <Select aria-label={t.baseVersion} value={from.tag_name} onValueChange={v => setPair(v, to.tag_name)} items={versionOptions(to)} />
                    </div>
                    <Button type="button" aria-label={t.swapVersions} title={t.swapVersions}
                      onClick={() => setPair(to.tag_name, from.tag_name)} icon={<ArrowLeftRight size={18} aria-hidden />} />
                    <div className="jv-rel-picker"><span>{t.targetVersion}</span>
                      <Select aria-label={t.targetVersion} value={to.tag_name} onValueChange={v => setPair(from.tag_name, v)} items={versionOptions(from)} />
                    </div>
                  </div>
                  <div className="jv-rel-compare-grid">{card(from, t.baseVersion)}{card(to, t.targetVersion)}</div>
                </> : <p className="jv-rel-state">{t.compareEmpty}</p>}
              </section>}
            </>}
          </>}
        {!detailTag && tab === "releases" && !loading && !releases.length && <LatestWebSdkRelease />}
      </div>
    </section>
  );
});
