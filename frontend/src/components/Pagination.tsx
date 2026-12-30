import { ChevronLeft, ChevronRight } from 'lucide-react';
import type { Page } from '@/api/types';
import { Button } from '@/components/ui/button';

interface Props {
  page: Pick<Page<unknown>, 'page' | 'totalPages' | 'totalElements'>;
  onChange: (page: number) => void;
}

export function Pagination({ page: { page, totalPages, totalElements }, onChange }: Props) {
  if (totalPages <= 1) return null;
  return (
    <nav aria-label="Lapozó" className="flex items-center justify-between gap-3 pt-4 text-sm">
      <Button variant="outline" disabled={page <= 0} onClick={() => onChange(Math.min(page, totalPages) - 1)}>
        <ChevronLeft aria-hidden />
        Előző
      </Button>
      <span className="text-muted-foreground text-center tabular-nums">
        {page + 1}. oldal / {totalPages} <span className="max-sm:hidden">({totalElements} találat)</span>
      </span>
      <Button variant="outline" disabled={page >= totalPages - 1} onClick={() => onChange(page + 1)}>
        Következő
        <ChevronRight aria-hidden />
      </Button>
    </nav>
  );
}
