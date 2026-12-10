import { X } from 'lucide-react';
import { createPortal } from 'react-dom';
import { useCallback, useEffect, useId, useRef, useState, type ReactNode, type HTMLAttributes } from 'react';
import { GlassButton, type GlassButtonProps } from '../vendor/liquid-glass/glass-button';
import { GlassInput, type GlassInputProps } from '../vendor/liquid-glass/glass-input';
import { GlassTabs } from '../vendor/liquid-glass/glass-tabs';
import { GlassSelect } from '../vendor/liquid-glass/glass-select';
import { GlassMenu, GlassMenuTrigger, GlassMenuContent, GlassMenuItem } from '../vendor/liquid-glass/glass-menu';
import { NavGlass } from './JadeLiquidSurface';

export function Spinner({ className, ...props }: HTMLAttributes<HTMLSpanElement>) {
  return <span {...props} className={'jv-liquid-spinner ' + (className ?? '')} role="status" />;
}

export function Button({ variant, loading, className, disabled, children, icon, size, tint = .56, ...props }:
  GlassButtonProps & { variant?: 'filled' | 'glass'; loading?: boolean }) {
  return <GlassButton {...props} size={size === 'lg' ? 'md' : size} tempo="quick" tint={tint} pull={false}
    icon={loading ? <Spinner /> : icon} disabled={disabled || loading} aria-busy={loading || undefined}
    className={['jv-liquid-button', icon && !children ? 'jv-liquid-icon-button' : '', variant === 'filled' ? 'jv-liquid-primary' : '', className].filter(Boolean).join(' ')}>
    {children}
  </GlassButton>;
}

export function Input({ icon, className, ...props }: GlassInputProps & { icon?: ReactNode }) {
  return <GlassInput {...props} start={icon} className={'jv-liquid-input ' + (className ?? '')} tint={.76} />;
}

export function SegmentedControl({ items, value, onValueChange, size, style, 'aria-label': label = 'Options' }:
  { items: { value: string; label: ReactNode }[]; value?: string | null; onValueChange: (value: string) => void;
    size?: 'sm' | 'md' | 'lg'; style?: React.CSSProperties; 'aria-label'?: string }) {
  return <div style={style}><GlassTabs options={items} value={value ?? null} onValueChange={onValueChange}
    size={size} aria-label={label} className="jv-liquid-tabs" /></div>;
}

type Option = { value: string; label: string; disabled?: boolean };
type Picker = { items: Option[]; value?: string | null; onValueChange: (value: string) => void;
  id?: string; disabled?: boolean; placeholder?: string; 'aria-label'?: string; className?: string; style?: React.CSSProperties };

export function Select({ items, value, onValueChange, id, disabled, placeholder, className, style, 'aria-label': label }: Picker) {
  return <div id={id} style={style} className="jv-liquid-select">
    <GlassSelect label={label ?? 'Options'} options={items} value={value ?? null} placeholder={placeholder} tempo="quick"
      labelClassName="sr-only" disabled={disabled} onValueChange={(next) => { if (next !== null) onValueChange(next); }} className={className} />
  </div>;
}

export function Combobox({ items, onValueChange, value, id, ...props }: Picker) {
  const list = useId();
  const selected = items.find((item) => item.value === value)?.label ?? '';
  const [entered, setEntered] = useState(selected);
  useEffect(() => setEntered(selected), [selected]);
  return <>
    <Input id={id} {...props} list={list} value={entered} onBlur={() => setEntered(selected)}
      onValueChange={(text) => {
        setEntered(text);
        const option = items.find((item) => !item.disabled && (item.label === text || item.value === text));
        if (option || !text) onValueChange(option?.value ?? '');
      }} />
    <datalist id={list}>{items.filter((item) => !item.disabled).map((item) => <option key={item.value} value={item.label} />)}</datalist>
  </>;
}

export function Menu({ 'aria-label': label, icon, items, onKeyDown, withinDialog = false }:
  { 'aria-label': string; icon: ReactNode; withinDialog?: boolean; onKeyDown?: React.KeyboardEventHandler<HTMLButtonElement>;
    items: { label: ReactNode; icon?: ReactNode; onSelect: () => void }[] }) {
  const [container, setContainer] = useState<HTMLDialogElement | null>(null);
  const findDialog = useCallback((el: HTMLSpanElement | null) => { setContainer(el?.closest('dialog') ?? null); }, []);
  const menu = <GlassMenu tempo="quick">
    <GlassMenuTrigger aria-label={label} className="jv-liquid-menu-trigger" onKeyDown={onKeyDown}>{icon}</GlassMenuTrigger>
    <GlassMenuContent container={container} side={withinDialog ? "bottom" : "top"} align="end" sideOffset={8} className="jv-liquid-theme-popup">
      {items.map((item, index) => <GlassMenuItem key={index} onSelect={item.onSelect}>{item.icon}{item.label}</GlassMenuItem>)}
    </GlassMenuContent>
  </GlassMenu>;
  // A body-portaled menu would sit outside the native modal and become inert.
  return withinDialog ? <span className="jv-mobile-theme" ref={findDialog}>{menu}</span> : menu;
}

// Body portal keeps the mobile dialog outside animated and clipped navigation surfaces.
export function Sheet({ open, onOpenChange, title, action, children, className, closeLabel, heading, navigationGlass = false }:
  { open: boolean; onOpenChange: (v: boolean) => void; title: string; closeLabel: string;
    action?: ReactNode; children?: ReactNode; className?: string; heading?: ReactNode; navigationGlass?: boolean }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  useEffect(() => {
    const el = dialog.current;
    if (!open || !el) return;
    const trigger = document.activeElement;
    const { scrollX, scrollY } = window;
    const openedAt = location.href;
    document.body.style.setProperty('--jv-sheet-scroll-top', -scrollY + 'px');
    const viewport = window.visualViewport;
    const size = () => { if (viewport) el.style.setProperty('--jv-sheet-viewport', viewport.height + 'px'); };
    size();
    viewport?.addEventListener('resize', size);
    el.showModal();
    return () => {
      viewport?.removeEventListener('resize', size);
      el.close();
      document.body.style.removeProperty('--jv-sheet-scroll-top');
      if (location.href === openedAt) {
        window.scrollTo({ left: scrollX, top: scrollY, behavior: 'instant' });
        if (trigger instanceof HTMLElement && trigger.isConnected) trigger.focus({ preventScroll: true });
      }
    };
  }, [open]);

  if (!open || typeof document === 'undefined') return null;
  const face = <>
    <div className="jv-liquid-sheet-heading"><strong id={titleId} aria-label={heading ? title : undefined}>{heading ?? title}</strong>
      {action}{navigationGlass
        ? <Button type="button" aria-label={closeLabel} onClick={() => onOpenChange(false)} className="jv-mobile-nav-close" icon={<X size={19} aria-hidden />} />
        : <button type="button" aria-label={closeLabel} onClick={() => onOpenChange(false)} className="jv-liquid-sheet-close"><X size={19} aria-hidden /></button>}
    </div>
    {children}
  </>;
  return createPortal(
    <dialog ref={dialog} aria-labelledby={titleId} data-glass-skip="" data-glass-scope={navigationGlass ? "" : undefined} data-jv-client-only="" className={'jv-liquid-sheet ' + (className ?? '')}
      onCancel={(e) => { e.preventDefault(); onOpenChange(false); }}
      onClick={(e) => { if (e.target === e.currentTarget) onOpenChange(false); }}>
      {navigationGlass
        ? <NavGlass className="jv-liquid-sheet-face" data-glass-scope-shell="" blur={12} tint={.55}>{face}</NavGlass>
        : <div className="jv-liquid-sheet-face">{face}</div>}
    </dialog>,
    document.body,
  );
}
