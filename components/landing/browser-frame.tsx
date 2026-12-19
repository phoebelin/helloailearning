import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

interface BrowserFrameProps {
  /** Shown in the address pill, e.g. "ailearningforkids.app/create". */
  address: string;
  /** lg: the hero "Try it" window. md: the feature-row demo windows. */
  size?: 'md' | 'lg';
  className?: string;
  bodyClassName?: string;
  children: ReactNode;
}

/** A light browser window: three grey dots, an address pill, then the demo. */
export function BrowserFrame({ address, size = 'md', className, bodyClassName, children }: BrowserFrameProps) {
  const lg = size === 'lg';
  return (
    <div
      className={cn(
        'relative overflow-hidden bg-lp-white',
        lg ? 'lp-window-shadow-lg rounded-[18px]' : 'lp-window-shadow rounded-2xl',
        className,
      )}
    >
      <div
        className={cn(
          'flex items-center gap-3 border-b border-lp-hairline bg-lp-chrome',
          lg ? 'h-11 px-4' : 'h-10 px-3.5',
        )}
      >
        <span aria-hidden="true" className={cn('flex', lg ? 'gap-[7px]' : 'gap-1.5')}>
          {[0, 1, 2].map((i) => (
            <span key={i} className={cn('rounded-full bg-lp-border', lg ? 'size-3' : 'size-[11px]')} />
          ))}
        </span>
        <span
          className={cn(
            'mx-auto flex min-w-0 flex-1 items-center justify-center truncate rounded-lg bg-lp-panel px-2 text-lp-muted-2',
            lg ? 'h-[26px] max-w-[380px] text-[13px]' : 'h-6 max-w-[320px] text-xs',
          )}
        >
          <span className="truncate">{address}</span>
        </span>
        {/* Balances the dots so the address pill stays centred. */}
        <span aria-hidden="true" className={lg ? 'w-[50px]' : 'w-[45px]'} />
      </div>
      <div className={bodyClassName}>{children}</div>
    </div>
  );
}
