import { forwardRef, type ComponentPropsWithoutRef } from 'react';
import { GlassCard } from '../vendor/liquid-glass/glass-card';
import type { GlassOptics } from '../vendor/liquid-glass/glass-layer';

type Props = ComponentPropsWithoutRef<'div'> & { variant?: 'clear' | 'regular'; interactive?: boolean };

const neutral = { dark: { borderAlpha: .23 } };

export const Glass = forwardRef<HTMLDivElement, Props>(({ variant = 'regular', interactive, className, ...props }, ref) => (
  <GlassCard {...{ ref, ...props }} blur={variant === 'clear' ? 3 : 8} tint={variant === 'clear' ? .31 : .74}
    optics={neutral} data-variant={variant} data-interactive={interactive || undefined}
    className={'jv-liquid-surface rounded-[inherit] ' + (className ?? '')} />
));
Glass.displayName = 'JadeLiquidSurface';

export const DESKTOP_NAV_GLASS_TINT = .48;

const navOptics: GlassOptics = {
  bendMode: 'bezel', refraction: 3.6, bendDepth: .52, dispersion: .23, rimShine: .29,
  borderColor: '#2e2e2e', borderAlpha: .14,
  frostMix: .77, saturation: 1.22,
  dark: { tintColor: '#242424', borderAlpha: .23, borderColor: '#ffffff' },
};

const navControlOptics: GlassOptics = { ...navOptics, light: .48, cursorLight: true };

export function NavGlass({ lens = false, interactive = false, className, blur, tint, ...props }:
  ComponentPropsWithoutRef<'div'> & { lens?: boolean; interactive?: boolean; blur?: number; tint?: number }) {
  return <GlassCard {...props} data-jv-nav-glass="" data-jv-nav-interactive={interactive || undefined} interactive={interactive} liveBackdrop
    blur={blur ?? (lens ? 1.7 : 3.4)} tint={tint ?? (lens ? .30 : .48)}
    optics={interactive ? navControlOptics : navOptics} className={`jv-nav-material rounded-[inherit] ${className ?? ''}`} />;
}
