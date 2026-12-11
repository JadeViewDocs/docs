import { useNavigate, useSiteSearch } from 'dumi';
import { BookOpen, Code2, History, Package, X } from 'lucide-react';
import { useLayoutEffect, useMemo, useRef } from 'react';
import { useLocaleBase } from '../locales/strings';
import { Button } from './JadeLiquidControls';
import { GlassSearch, type GlassSearchLayer } from '../vendor/liquid-glass/glass-search';

const optics = { dark: { tint: .87 } };
const sections = [
  { value: 'guide', path: 'docs/spec', zh: '文档指南', en: 'Guide', icon: BookOpen },
  { value: 'sdks', path: 'sdks', zh: 'SDKs', en: 'SDKs', icon: Package },
  { value: 'v3', path: 'docs/v3api', zh: 'V3 API', en: 'V3 API', icon: Code2 },
  { value: 'v2', path: 'docs/api', zh: 'V2 API', en: 'V2 API', icon: History },
];

export default function JadeGlassSearch({ onClose }: { onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const navigate = useNavigate();
  const en = useLocaleBase() !== '/';
  const title = en ? 'Search docs' : '搜索文档';
  const { keywords, result, loading, setKeywords } = useSiteSearch();
  const query = keywords.trim();
  const layers = useMemo<GlassSearchLayer[]>(() => {
    const groups: GlassSearchLayer[] = sections.map(({ value, zh, en: english, icon: Icon }) => ({
      value, label: en ? english : zh, icon: <Icon />, items: [],
    }));
    const seen = new Set<string>();
    if (!query || loading) return groups;
    for (const { hints } of result) {
      for (const hit of hints) {
        if (seen.has(hit.link)) continue;
        const route = hit.link.replace(/^\/+/, '').replace(/^en-US(?:\/|$)/, '').split(/[?#]/, 1)[0];
        const group = groups[sections.findIndex(({ path }) => route === path || route.startsWith(path + '/'))];
        if (!group) continue;
        group.items!.push({
          value: hit.link, label: hit.highlightTitleTexts.map(({ text }) => text).join('') || hit.pageTitle,
          description: hit.highlightTexts.map(({ text }) => text).join(''), keywords: [query],
        });
        seen.add(hit.link);
      }
    }
    return groups;
  }, [en, loading, query, result]);

  useLayoutEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    const viewport = window.visualViewport;
    const fit = () => {
      dialog.style.setProperty('--jv-search-viewport', (viewport?.height ?? window.innerHeight) + 'px');
      dialog.style.setProperty('--jv-search-offset', (viewport?.offsetTop ?? 0) + 'px');
    };
    fit();
    dialog.showModal();
    dialog.querySelector('input')?.focus({ preventScroll: true });
    window.addEventListener('resize', fit);
    viewport?.addEventListener('resize', fit);
    viewport?.addEventListener('scroll', fit);
    return () => {
      dialog.close();
      window.removeEventListener('resize', fit);
      viewport?.removeEventListener('resize', fit);
      viewport?.removeEventListener('scroll', fit);
    };
  }, []);

  return (
    <dialog ref={ref} aria-label={title} className="jv-search-dialog" data-glass-skip=""
      onCancel={(event) => { event.preventDefault(); onClose(); }}
      onClick={(event) => { if (event.target === event.currentTarget) onClose(); }}
      onKeyDownCapture={(event) => {
        if (event.key !== 'Escape' || event.nativeEvent.isComposing) return;
        event.preventDefault();
        event.stopPropagation();
        onClose();
      }}>
      <div className="jv-liquid-search">
        <GlassSearch
          label={title} placeholder={en ? 'Search guides, SDKs, or APIs…' : '搜索指南、SDK 或 API…'}
          arrive tempo="quick" optics={optics} tint={.84} blur={5} limit={40} layers={layers} layersAfter={240}
          empty={!query ? (en ? 'Type to search this category' : '输入关键词搜索此分类')
            : loading ? (en ? 'Searching…' : '正在搜索…') : (en ? 'No results' : '没有找到匹配项')}
          onQueryChange={setKeywords}
          onAction={(item) => { onClose(); navigate(item.value); }}
        />
        <Button type="button" className="jv-search-dismiss" aria-label={en ? 'Close search' : '关闭搜索'}
          icon={<X size={17} aria-hidden />} onClick={onClose} />
      </div>
    </dialog>
  );
}
