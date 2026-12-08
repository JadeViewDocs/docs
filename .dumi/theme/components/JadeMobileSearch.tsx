import { Button, Sheet } from './JadeLiquidControls';
import { useLocation } from 'dumi';
import { Search } from 'lucide-react';
import { memo, useState } from 'react';
import JadeGlassSearch from './JadeGlassSearch';
import { useLocaleBase } from '../locales/strings';

export default memo(function JadeMobileSearch() {
  const [open, setOpen] = useState(false);
  const en = useLocaleBase() !== '/';
  const { pathname } = useLocation();
  const title = en ? 'Search docs' : '搜索文档';
  return <>
    <Button aria-label={en ? 'Search' : '搜索'} icon={<Search size={19} />} type="button" onClick={() => {
      if (pathname.replace(/\/$/, '').endsWith('/search')) document.querySelector<HTMLInputElement>('#jv-site-search')?.focus();
      else setOpen(true);
    }} />
    <Sheet aria-label={title} className="jv-lg-sheet" open={open} onOpenChange={setOpen} title={title}>
      <div className="jv-lg-sheet-content jv-liquid-mobile-search">
        <JadeGlassSearch en={en} onSelect={() => setOpen(false)} />
      </div>
    </Sheet>
  </>;
});
