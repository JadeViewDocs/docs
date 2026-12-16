import { Button } from './JadeLiquidControls';
import { GlassMenu, GlassMenuContent, GlassMenuItem, GlassMenuSeparator, GlassMenuTrigger } from '../vendor/liquid-glass/glass-menu';
import { matchRoutes, useAppData, useLocation, useNavigate } from 'dumi';
import { ArrowLeft, Check, Ellipsis, Pencil } from 'lucide-react';
import isEqual from 'fast-deep-equal';
import { motion, useReducedMotion } from 'motion/react';
import { memo, useEffect, useId, useState } from 'react';
// @ts-ignore 主题 store，深层路径无类型声明
import { useSiteStore } from 'dumi-theme-lobehub/dist/store/useSiteStore';
import { useLocaleBase, useT } from '../locales/strings';

const REPO_EDIT_BASE = 'https://github.com/JadeViewDocs/docs/edit/main/';

// SDK 分区路由段 → strings.ts navbar.sdk 词条 key（标题双语走文案字典）
const SDK_SECTIONS: Record<string, 'web' | 'rust' | 'py' | 'go' | 'ey' | 'vol'> = {
  'web-sdk': 'web',
  'rust-sdk': 'rust',
  'python-sdk': 'py',
  'golang-sdk': 'go',
  'easy-language-sdk': 'ey',
  'voldp-sdk': 'vol',
};

type LocaleId = 'zh-CN' | 'en-US';

interface Contributor {
  login: string | null;
  name: string;
  avatar: string | null;
  url: string | null;
  commits: number;
}

interface Snapshot {
  pages: Record<string, Contributor[]>;
}

// 快照全站一份，模块级缓存：首个组件实例发起 fetch，之后路由切换零请求
let snapshotCache: Promise<Snapshot> | null = null;
const loadSnapshot = () =>
  (snapshotCache ??= fetch('/contributors/data.json')
    .then((r) => (r.ok ? r.json() : null))
    .then((d) => ({ pages: d?.pages ?? {} }))
    .catch(() => ({ pages: {} })));

const AVATAR_SIZE = 24;
const COLLAPSED_STEP = 14;
const EXPANDED_STEP = 30;

function ContributorAvatars({ list, locale }: { list: Contributor[]; locale: LocaleId }) {
  const t = useT();
  const reduceMotion = useReducedMotion();
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const expanded = hovered || focused;
  const step = expanded ? EXPANDED_STEP : COLLAPSED_STEP;
  const width = AVATAR_SIZE + Math.max(0, list.length - 1) * step;

  return (
    <motion.div
      animate={{ width }}
      aria-label={locale === 'zh-CN' ? '文档贡献者' : 'Document contributors'}
      initial={false}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setFocused(false);
      }}
      onFocus={() => setFocused(true)}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      role="group"
      style={{ flexShrink: 0, height: AVATAR_SIZE, position: 'relative' }}
      tabIndex={0}
      transition={reduceMotion ? { duration: 0 } : { bounce: 0.18, duration: 0.32, type: 'spring' }}
    >
      {list.map((c, index) => (
          <motion.span
            key={c.login ?? c.name + '-' + index}
            title={t.doc.contributorsTip(c.name, c.commits)}
            animate={{ x: index * step }}
            initial={false}
            style={{
              display: 'block',
              height: AVATAR_SIZE,
              left: 0,
              lineHeight: 0,
              position: 'absolute',
              top: 0,
              width: AVATAR_SIZE,
              zIndex: list.length - index,
            }}
            transition={
              reduceMotion
                ? { duration: 0 }
                : {
                    bounce: 0.22,
                    delay: expanded ? index * 0.025 : (list.length - index - 1) * 0.018,
                    duration: 0.34,
                    type: 'spring',
                  }
            }
          >
            {c.url ? (
              <a href={c.url} rel="noreferrer" style={{ display: 'block' }} target="_blank">
                <span className="jv-lg-avatar" style={{ width: AVATAR_SIZE, height: AVATAR_SIZE }}>{c.avatar ? <img width={AVATAR_SIZE} height={AVATAR_SIZE} src={c.avatar} alt={c.name} loading="lazy" /> : c.name?.[0]?.toUpperCase()}</span>
              </a>
            ) : (
              <span className="jv-lg-avatar" style={{ width: AVATAR_SIZE, height: AVATAR_SIZE }}>{c.avatar ? <img width={AVATAR_SIZE} height={AVATAR_SIZE} src={c.avatar} alt={c.name} loading="lazy" /> : c.name?.[0]?.toUpperCase()}</span>
            )}
          </motion.span>
      ))}
    </motion.div>
  );
}

// 面包屑行右端：贡献者头像组 + 编辑此页（两者共用同一份快照）
const DocPageActions = memo(function DocPageActions({
  route,
  locale,
  sourceId,
}: {
  route: string;
  locale: LocaleId;
  sourceId?: string;
}) {
  const t = useT();
  const [snap, setSnap] = useState<Snapshot | null>(null);

  useEffect(() => {
    let alive = true;
    loadSnapshot().then((s) => {
      if (alive) setSnap(s);
    });
    return () => {
      alive = false;
    };
  }, []);

  const list = snap?.pages[route] ?? [];
  // The matched markdown route ID includes index files and the actual locale suffix.
  const href = sourceId?.startsWith('docs/') ? REPO_EDIT_BASE + sourceId.split('/').map(encodeURIComponent).join('/') + '.md' : undefined;

  return (
    <div style={{ alignItems: 'center', display: 'flex', flexShrink: 0, gap: 8 }}>
      {list.length > 0 && <ContributorAvatars list={list} locale={locale} />}
      {href && <Button asChild size="sm" variant="glass" icon={<Pencil size={13} />} className="jv-lg-edit">
        <a href={href} rel="noreferrer" target="_blank">{t.doc.editPage}</a>
      </Button>}
    </div>
  );
});

export default memo(function DocBreadcrumb() {
  const { pathname } = useLocation();
  const fusion = `jv-crumb-fusion-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`;
  const reduceMotion = useReducedMotion();
  const { clientRoutes } = useAppData();
  const sourceId = matchRoutes(clientRoutes, pathname)?.at(-1)?.route.id;
  const navigate = useNavigate();
  const title = useSiteStore((s: any) => s.routeMeta?.frontmatter?.title, isEqual);
  const t = useT();
  const base = useLocaleBase();

  // 语言前缀归一：/en-US/docs/xx → /docs/xx（快照路由 key 与 zh 路由一致）
  const b = base.replace(/\/$/, '');
  const rel = b && pathname.startsWith(b) ? pathname.slice(b.length) || '/' : pathname;
  const route = rel.replace(/\/+$/, '');
  const locale: LocaleId = b === '/en-US' ? 'en-US' : 'zh-CN';

  const [, seg1, seg2] = route.split('/'); // seg1: docs | sdks；seg2: 分区
  if (seg1 !== 'docs' && seg1 !== 'sdks') return null;

  const docsTitle = seg2 === 'spec' || seg2 === 'api' || seg2 === 'v3api'
    ? t.navbar.docsSections[seg2].title : t.nav.docs;
  const sdkKey = SDK_SECTIONS[seg2];
  const sdkTitle = sdkKey ? t.navbar.sdk[sdkKey].title : t.nav.sdks;
  const pageTitle = title || (seg1 === 'docs' ? docsTitle : sdkTitle);
  const sectionPath = seg2 && (seg1 === 'docs' ? ['spec', 'api', 'v3api'].includes(seg2) : !!sdkKey) ? `/${seg1}/${seg2}` : undefined;
  const rootPath = seg1 === 'docs' ? '/docs/spec' : '/sdks';
  const trail = [
    { path: rootPath, label: seg1 === 'docs' ? t.nav.docs : t.nav.sdks },
    ...(sectionPath && sectionPath !== rootPath ? [{ path: sectionPath, label: seg1 === 'docs' ? docsTitle : sdkTitle }] : []),
  ].filter(entry => entry.path !== route);
  const back = () => {
    const parent = trail.at(-1)?.path;
    if (Number(window.history.state?.idx) > 0) navigate(-1);
    else navigate(parent ? b + parent : base, { replace: true });
  };

  return (
    <div
      className="jade-doc-breadcrumb"
      style={{
        alignItems: 'center',
        display: 'flex',
        flexWrap: 'wrap',
        gap: 12,
        justifyContent: 'space-between',
        marginBottom: 16,
      }}
    >
      <nav aria-label={locale === 'en-US' ? 'Document navigation' : '文档导航'} className="jv-lg-crumb">
        <motion.div
          className="jv-lg-crumb-buttons"
          initial={reduceMotion ? false : { '--jv-crumb-gap': 0 }}
          animate={{ '--jv-crumb-gap': 8 }}
          transition={{ type: 'spring', stiffness: 340, damping: 15, mass: 0.9, delay: 0.5 }}
        >
          <svg className="jv-lg-crumb-fusion" aria-hidden="true">
            <defs>
              <filter id={fusion} filterUnits="userSpaceOnUse" x="0" y="0" width="100%" height="100%" colorInterpolationFilters="sRGB">
                <feGaussianBlur stdDeviation="2.7" />
                <feColorMatrix type="matrix" values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 16 -7" result="shape" />
                <feMorphology in="shape" operator="erode" radius="1" result="inner" />
                <feComposite in="shape" in2="inner" operator="out" result="rim" />
                <feFlood floodOpacity=".18" floodColor="currentColor" />
                <feComposite in2="shape" operator="in" result="glass" />
                <feFlood floodOpacity=".32" floodColor="currentColor" />
                <feComposite in2="rim" operator="in" />
                <feComposite in2="glass" operator="over" />
              </filter>
            </defs>
            <g filter={`url(#${fusion})`}>
              <rect x="4" y="4" width="36" height="36" rx="18" />
              <rect className="jv-lg-crumb-fusion-bridge" x="22" y="4" width="41" height="36" rx="3" />
              <rect className="jv-lg-crumb-fusion-menu" x="40" y="4" width="46" height="36" rx="18" />
            </g>
          </svg>
          <Button type="button" aria-label={locale === 'en-US' ? 'Back' : '返回'} icon={<ArrowLeft size={17} />}
            className="jv-lg-crumb-control" onClick={back} />
          <GlassMenu tempo="quick">
            <GlassMenuTrigger aria-label={locale === 'en-US' ? 'Breadcrumb' : '面包屑'} className="jv-lg-crumb-control jv-lg-crumb-menu-trigger">
              <Ellipsis size={18} aria-hidden="true" />
            </GlassMenuTrigger>
            <GlassMenuContent align="start" className="jv-lg-crumb-menu">
              {trail.map(({ path, label }) => <GlassMenuItem key={path} onSelect={() => navigate(b + path)}>{label}</GlassMenuItem>)}
              {trail.length > 0 && <GlassMenuSeparator />}
              <GlassMenuItem aria-current="page"><Check size={15} aria-hidden="true" />{pageTitle}</GlassMenuItem>
            </GlassMenuContent>
          </GlassMenu>
        </motion.div>
        <span aria-current="page">{pageTitle}</span>
      </nav>
      <DocPageActions locale={locale} route={route} sourceId={sourceId} />
    </div>
  );
});
