'use client';

import React, { useEffect, useRef } from 'react';

interface Props {
  value: string;
  onCommit: (next: string) => void;
  className?: string;
  /** When true, Enter blurs and newlines collapse to spaces. */
  singleLine?: boolean;
  ariaLabel?: string;
}

/**
 * Uncontrolled contenteditable that syncs its DOM text only when the incoming
 * `value` differs from the current content. Commits (trimmed) on blur, so the
 * caret is never reset while typing.
 */
export default function EditableText({
  value,
  onCommit,
  className = '',
  singleLine = false,
  ariaLabel,
}: Props) {
  const ref = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (el && el.innerText !== value) {
      el.innerText = value;
    }
  }, [value]);

  return (
    <span
      ref={ref}
      role="textbox"
      tabIndex={0}
      aria-label={ariaLabel}
      contentEditable
      suppressContentEditableWarning
      onKeyDown={(e) => {
        if (singleLine && e.key === 'Enter') {
          e.preventDefault();
          e.currentTarget.blur();
        } else if (e.key === 'Escape') {
          e.currentTarget.blur();
        }
      }}
      onBlur={(e) => {
        let text = e.currentTarget.innerText;
        if (singleLine) text = text.replace(/\n+/g, ' ');
        onCommit(text.trim());
      }}
      className={`focus:outline-none focus:ring-1 focus:ring-light-primary dark:focus:ring-dark-primary rounded-sm ${className}`}
    />
  );
}
