'use client';

import React from 'react';

/**
 * Lightweight line-based markdown highlighter for the compiled output panels.
 * Mirrors the coloring of the Stitch design: indigo headings, warning tones
 * for guardrail sections, success for completed checklist items.
 */
export default function MarkdownPreview({ text }: { text: string }) {
  const lines = text.split('\n');
  let section = '';

  return (
    <pre className="whitespace-pre-wrap">
      {lines.map((line, i) => {
        let cls = '';

        if (line.startsWith('## ')) {
          section = line;
          const warn = /out of scope|restrictions|guardrails/i.test(line);
          cls = warn
            ? 'text-light-warning dark:text-dark-warning font-semibold'
            : 'text-light-primary dark:text-dark-primary font-semibold';
        } else if (line.startsWith('# ')) {
          cls = 'text-light-primary dark:text-dark-primary font-semibold';
        } else if (line.startsWith('> ')) {
          cls =
            'text-light-on-surface-variant dark:text-dark-on-surface-variant italic';
        } else if (/^\s*-\s*\[x\]/.test(line)) {
          cls = 'text-light-success dark:text-dark-success';
        } else if (line.startsWith('- ') && /\[EXC-|\[REQ-|\[P[12]\]/.test(line)) {
          const warn = /EXC-/.test(line);
          cls = warn
            ? 'text-light-warning dark:text-dark-warning'
            : 'text-light-primary dark:text-dark-primary';
        } else if (
          line.startsWith('- ') &&
          /out of scope|restrictions/i.test(section)
        ) {
          cls = 'text-light-warning dark:text-dark-warning';
        } else if (/^\s+- \[ \]/.test(line)) {
          cls = 'text-light-on-surface-variant dark:text-dark-on-surface-variant';
        }

        return (
          <span key={i} className={cls}>
            {line}
            {i < lines.length - 1 ? '\n' : ''}
          </span>
        );
      })}
    </pre>
  );
}
