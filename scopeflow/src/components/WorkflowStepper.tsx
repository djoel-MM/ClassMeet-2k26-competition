'use client';

import React from 'react';
import Link from 'next/link';

const STEPS = [
  { href: '/capture', num: '01', label: 'Capture' },
  { href: '/canvas', num: '02', label: 'Structure' },
  { href: '/compile', num: '03', label: 'Compile' },
];

export default function WorkflowStepper({
  step,
  wide = false,
}: {
  step: 0 | 1 | 2;
  wide?: boolean;
}) {
  return (
    <div className="bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border-b border-light-outline-variant dark:border-dark-outline-variant px-gutter-lg lg:px-gutter-xl py-gutter-md">
      <nav
        aria-label="Workflow stages"
        className={`${wide ? 'max-w-5xl' : 'max-w-3xl'} mx-auto grid grid-cols-3 gap-gutter-sm`}
      >
        {STEPS.map((s, i) => {
          const isActive = i === step;
          const isDone = i < step;
          return (
            <Link
              key={s.href}
              href={s.href}
              aria-current={isActive ? 'step' : undefined}
              className={
                isActive
                  ? 'flex items-center gap-gutter-sm px-gutter-md py-gutter-sm rounded bg-light-primary-container dark:bg-dark-primary-container border border-light-primary/25 dark:border-dark-primary/30 text-light-on-primary-container dark:text-dark-on-primary-container'
                  : 'flex items-center gap-gutter-sm px-gutter-md py-gutter-sm rounded bg-light-surface-container-low dark:bg-dark-surface-container-low border border-transparent hover:border-light-outline-variant dark:hover:border-dark-outline-variant text-light-secondary dark:text-dark-on-surface-variant transition-colors duration-state-change'
              }
            >
              {isDone && (
                <span
                  className="material-symbols-outlined text-[16px] text-light-success dark:text-dark-success"
                  aria-hidden="true"
                >
                  check_circle
                </span>
              )}
              <span
                className={`font-mono text-mono-sm tabular-nums ${
                  isDone
                    ? 'text-light-secondary dark:text-dark-on-surface-variant hidden sm:inline'
                    : ''
                }`}
              >
                {s.num}
              </span>
              <span className="font-label text-label-lg truncate">{s.label}</span>
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
