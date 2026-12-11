import { GlassBadge } from '../vendor/liquid-glass/glass-badge';

export default function JadeDocBadge({ label, className = '', speed = .26 }: { label: string; className?: string; speed?: number }) {
  return <GlassBadge className={'jv-doc-glass-badge ' + className} speed={speed} tint={.9}>{label}</GlassBadge>;
}
