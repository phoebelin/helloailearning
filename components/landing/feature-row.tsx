import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';
import { BrowserFrame } from './browser-frame';

interface FeatureRowProps {
  kicker: string;
  title: string;
  body: string;
  link: { label: string; href: string };
  address: string;
  /** Demo on the left, text on the right. */
  reverse?: boolean;
  /** Extra controls under the paragraph (e.g. the Create row's segmented switch). */
  extra?: ReactNode;
  /** Browser body classes; defaults to a padded column. */
  demoBodyClassName?: string;
  children: ReactNode;
}

/** One alternating feature row: text column + a demo panel holding a browser window. */
export function FeatureRow({ kicker, title, body, link, address, reverse, extra, demoBodyClassName, children }: FeatureRowProps) {
  const text = (
    <div className="flex min-w-0 flex-[1_1_320px] flex-col gap-4">
      <p className="lp-kicker">{kicker}</p>
      <h2 className="lp-h2">{title}</h2>
      <p className="m-0 text-lg leading-[1.55] text-lp-muted">{body}</p>
      {extra}
      <a href={link.href} className="font-bold text-lp-ink no-underline">
        {link.label}
      </a>
    </div>
  );
  // Text comes first in the DOM (and on phones); `reverse` moves the demo left on wide screens.
  return (
    <div className="flex flex-wrap items-center gap-10 lg:gap-14">
      {text}
      <div className={cn('min-w-0 flex-[1.7_1_560px] rounded-[32px] bg-lp-panel px-3 py-6 sm:px-8 sm:py-10', reverse && 'lg:order-first')}>
        <BrowserFrame address={address} bodyClassName={cn('min-h-[420px] p-4 sm:p-6', demoBodyClassName)}>
          {children}
        </BrowserFrame>
      </div>
    </div>
  );
}
