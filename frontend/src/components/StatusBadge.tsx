import { cn } from 'cn';
import type { ReactNode } from 'react';
import { Badge } from '@/components/ui/badge';

export type Tone = 'neutral' | 'info' | 'success' | 'warning' | 'danger';

const TONES: Record<Tone, string> = {
  neutral: 'bg-neutral-200',
  info: 'bg-secondary',
  success: 'bg-success-soft',
  warning: 'bg-warning-soft',
  danger: 'bg-danger-soft',
};

export function StatusBadge({ tone, children }: { tone: Tone; children: ReactNode }) {
  return <Badge className={cn('text-foreground px-2.5 font-semibold', TONES[tone])}>{children}</Badge>;
}
