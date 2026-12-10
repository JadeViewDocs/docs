import { Link, useSiteSearch, useNavigate } from 'dumi';
import { Search } from 'lucide-react';
import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { createPortal } from 'react-dom';
import { GlassSearch } from '../vendor/liquid-glass/glass-search';
import { Input } from './JadeLiquidControls';

const optics = { dark: { tint: .87 } };

export default function JadeGlassSearch({ en, scope, docked = false, mobile = false, onSelect }: {
  en: boolean; scope?: string; docked?: boolean; mobile?: boolean; onSelect?: () => void;
}) {
  const { keywords, result, loading, setKeywords } = useSiteSearch();
  const navigate = useNavigate();
  const anchor = useRef<HTMLDivElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const [box, setBox] = useState<CSSProperties>();
  const [generation, setGeneration] = useState(0);
  const query = keywords.trim();
  const label = en ? 'Search docs' : '搜索文档';
  const empty = loading ? (en ? 'Searching…' : '正在搜索…') : (en ? 'No results' : '没有找到匹配项');
  const rows = new Map<string, { value: string; label: string; description?: string; keywords: string[] }>();
  if (query && !loading) {
    for (const { hints } of result) {
      for (const hit of hints) {
        const route = ('/' + hit.link.replace(/^\/+/, '')).replace(/^\/en-US(?=\/|$)/, '');
        if ((scope && route !== scope && !route.startsWith(scope + '/')) || rows.has(hit.link)) continue;
        rows.set(hit.link, {
          value: hit.link, label: hit.highlightTitleTexts.map(({ text }) => text).join('') || hit.pageTitle,
          description: hit.highlightTexts.map(({ text }) => text).join(''),
          keywords: [query],
        });
        if (rows.size >= 40) break;
      }
      if (rows.size >= 40) break;
    }
  }

  const clear = () => {
    setKeywords('');
    setGeneration((n) => n + 1);
  };

  useEffect(() => {
    if (!docked) return;
    let frame = 0;
    const align = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const el = anchor.current;
        const sidebar = el?.closest('aside');
        if (!sidebar?.getBoundingClientRect().width || sidebar.getAttribute('aria-hidden') === 'true') {
          setBox(undefined);
          return;
        }
        const r = el?.getBoundingClientRect();
        if (!r?.width) return;
        const wide = Math.min(420, window.innerWidth - 24);
        setBox({ top: r.top, left: Math.max(12, Math.min(r.left, innerWidth - wide - 12)), width: r.width,
          '--jv-search-wide': wide + 'px', '--jv-search-depth': Math.max(78, innerHeight - r.bottom - 12) + 'px' } as CSSProperties);
      });
    };
    // The portaled field must follow the sidebar's entrance transform, which does not resize its anchor.
    const sidebar = anchor.current?.closest('.jv-doc-sidebar');
    sidebar?.addEventListener('jv-sidebar-motion', align);
    const observer = new ResizeObserver(align);
    if (anchor.current) observer.observe(anchor.current);
    align();
    window.addEventListener('resize', align);
    window.addEventListener('scroll', align, true);
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      sidebar?.removeEventListener('jv-sidebar-motion', align);
      window.removeEventListener('resize', align);
      window.removeEventListener('scroll', align, true);
    };
  }, [docked]);

  useEffect(() => {
    if (!docked) return;
    const keys = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k' && panel.current) {
        event.preventDefault();
        panel.current.querySelector('input')?.focus();
      }
    };
    const outside = (event: PointerEvent) => {
      if (query && !panel.current?.contains(event.target as Node)) clear();
    };
    window.addEventListener('keydown', keys);
    document.addEventListener('pointerdown', outside, true);
    return () => {
      window.removeEventListener('keydown', keys);
      document.removeEventListener('pointerdown', outside, true);
    };
  }, [docked, query, setKeywords]);

  if (mobile) {
    const items = [...rows.values()];
    const finish = () => { setKeywords(''); onSelect?.(); };
    return (
      <div className="jv-lg-sheet-content jv-liquid-mobile-search jv-mobile-search-flow" role="search" aria-label={label}>
        <Input size="lg" type="text" inputMode="search" role="searchbox" aria-label={label} placeholder={label + '…'}
          icon={<Search size={18} aria-hidden />} value={keywords} onValueChange={setKeywords}
          clearLabel={en ? 'Clear search' : '清空搜索'} autoComplete="off" autoCorrect="off"
          spellCheck={false} enterKeyHint="search"
          onKeyDown={(e) => {
            if (e.key !== 'Enter' || e.nativeEvent.isComposing || e.keyCode === 229 || !items.length) return;
            e.preventDefault();
            navigate(items[0].value);
            finish();
          }} />
        {query && (
          <div className="jv-mobile-search-results" key={query} aria-busy={loading || undefined}>
            {items.length ? (
              <ul aria-label={en ? 'Search results' : '搜索结果'}>
                {items.map(item => (
                  <li key={item.value}>
                    <Link to={item.value} onClick={e => {
                      if (!e.metaKey && !e.ctrlKey && !e.altKey && !e.shiftKey && e.button === 0) finish();
                    }}>
                      <strong>{item.label}</strong>
                      {item.description && <span>{item.description}</span>}
                    </Link>
                  </li>
                ))}
              </ul>
            ) : <p role="status">{empty}</p>}
          </div>
        )}
      </div>
    );
  }

  const control = (
    <div ref={panel} data-jv-client-only={docked ? '' : undefined} className={docked ? 'jv-liquid-search jv-liquid-search-dock' : 'jv-liquid-search'} style={docked ? box : undefined}>
      <GlassSearch
        key={generation} label={label} placeholder={label + '…'} tempo="quick" optics={optics}
        tint={.84} blur={5} layersAfter={1_000_000_000} limit={40}
        empty={empty}
        layers={[{ value: 'docs', label, icon: null, items: [...rows.values()] }]}
        onQueryChange={setKeywords}
        onAction={(item) => { navigate(item.value); onSelect?.(); }}
      />
    </div>
  );
  if (!docked) return control;
  return <div className="jv-liquid-search-anchor" ref={anchor}>{box && createPortal(control, document.body)}</div>;
}
