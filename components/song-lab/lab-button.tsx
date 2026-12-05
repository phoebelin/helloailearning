'use client';

import React from 'react';

type LabButtonProps = Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, 'type'> & {
  /** Filled (tomato in the making lane, green in the learning lane). */
  main?: boolean;
  small?: boolean;
};

/**
 * Song Lab's pill button. The reference look (tomato / chalk-green fills) isn't
 * in the Astryx theme, so Song Lab keeps one small shared button instead of
 * styling each card's buttons by hand.
 */
export function LabButton({ main, small, className, ...rest }: LabButtonProps) {
  const cls = ['sl-btn', main && 'sl-main', small && 'sl-sm', className].filter(Boolean).join(' ');
  return <button type="button" className={cls} {...rest} />;
}
