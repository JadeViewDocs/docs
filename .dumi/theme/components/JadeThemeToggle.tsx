import { Button, Menu } from './JadeLiquidControls';
import { usePrefersColor } from 'dumi';
import { Check, Monitor, Moon, Sun } from 'lucide-react';
import { memo, useEffect } from 'react';
import { useLocaleBase } from '../locales/strings';
// @ts-ignore 主题 store，深层路径无类型声明
import { useThemeStore } from 'dumi-theme-lobehub/dist/store/useThemeStore';

const ORDER = ['auto', 'light', 'dark'] as const;
const ICON: Record<string, typeof Monitor> = { auto: Monitor, light: Sun, dark: Moon };

export default memo(function JadeThemeToggle({ menu = false, withinDialog = false }: { menu?: boolean; withinDialog?: boolean }) {
  const en = useLocaleBase() !== '/';
  const themeMode = useThemeStore((s: any) => s.themeMode) as 'auto' | 'light' | 'dark';
  const setColorMode = (usePrefersColor() as any)[2];

  useEffect(() => {
    setColorMode(themeMode);
  }, [themeMode]);

  const cycle = () => {
    const next = ORDER[(ORDER.indexOf(themeMode) + 1) % ORDER.length];
    useThemeStore.setState({ themeMode: next });
  };

  const Icon = ICON[themeMode] || Monitor;
  const label = en ? 'Theme' : '主题';
  if (menu) {
    const names = en ? ['System', 'Light', 'Dark'] : ['跟随系统', '浅色', '深色'];
    return (
      <Menu
        aria-label={label}
        icon={<Icon size={19} />}
        withinDialog={withinDialog}
        onKeyDown={(event) => {
          const target = event.target as HTMLElement;
          // A reopened menu can still have focus on its trigger during the exit animation.
          if (event.key === 'Escape' && target.matches('button[aria-haspopup="menu"][aria-expanded="true"]')) {
            event.preventDefault();
            target.click();
          }
        }}
        items={ORDER.map((mode, i) => {
          const ModeIcon = ICON[mode];
          return {
            icon: <ModeIcon size={17} />,
            label: <span className="jv-theme-menu-label">{names[i]}{mode === themeMode && <Check size={14} aria-label={en ? 'Selected' : '已选'} />}</span>,
            onSelect: () => useThemeStore.setState({ themeMode: mode }),
          };
        })}
      />
    );
  }
  return <Button aria-label={label} icon={<Icon size={19} />} type="button" onClick={cycle} size="lg" title={label} />;
});
