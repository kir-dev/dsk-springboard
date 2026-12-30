import { cn } from 'cn';
import { Volleyball } from 'lucide-react';

interface Props {
  /** The small version in lists, the full one in the details. */
  src?: string | null;
  className?: string;
  lazy?: boolean;
}

/** The name of the equipment always stands next to it, so the image itself is only decoration. */
export function EquipmentImage({ src, className, lazy = true }: Props) {
  if (!src) {
    return (
      <div aria-hidden className={cn('bg-accent grid place-items-center text-blue-300', className)}>
        <Volleyball className="size-2/5 max-h-16" strokeWidth={1.25} />
      </div>
    );
  }
  return <img src={src} alt="" loading={lazy ? 'lazy' : undefined} className={cn('bg-white object-cover', className)} />;
}
