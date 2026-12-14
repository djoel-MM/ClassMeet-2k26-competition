'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import AppShell from '@/components/AppShell';
import MarkdownPreview from '@/components/MarkdownPreview';
import { useStore } from '@/lib/store';
import { useToast } from '@/components/Toast';
import { compileOutputs } from '@/lib/compiler';

async function copyText(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    /* fall through to legacy path */
  }
  try {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(ta);
    return ok;
  } catch {
    return false;
  }
}

export default function CompilePage() {
  const router = useRouter();
  const toast = useToast();
  const { active, newSession } = useStore();
  const [tabIdx, setTabIdx] = useState(0);
  const [copied, setCopied] = useState(false);

  /* Outputs are derived state — always in sync with the scope. */
  const outputs = useMemo(() => compileOutputs(active), [active]);

  const tabs = [
    { id: 'spec', label: 'SPEC.md', filename: 'SPEC.md', text: outputs.specMarkdown },
    { id: 'plan', label: 'PLAN.md', filename: 'PLAN.md', text: outputs.planMarkdown },
    { id: 'prompt', label: 'Quick Prompt', filename: 'QUICK_PROMPT.md', text: outputs.quickPrompt },
  ];
  const activeTab = tabs[tabIdx];

  const hasContent = Boolean(active.scope.goal.trim()) || active.scope.mustHave.length > 0;

  async function handleCopy() {
    const ok = await copyText(activeTab.text);
    if (ok) {
      setCopied(true);
      toast(`Copied ${activeTab.filename} to clipboard`);
      setTimeout(() => setCopied(false), 1800);
    } else {
      toast('Copy failed — select the text manually');
    }
  }

  function handleDownload() {
    const blob = new Blob([activeTab.text], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = activeTab.filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    toast(`Downloaded ${activeTab.filename}`);
  }

  function handleReset() {
    if (window.confirm('Start a new session? The current one stays in Recent Sessions.')) {
      newSession();
      toast('Started a new session');
      router.push('/capture');
    }
  }

  if (!hasContent) {
    return (
      <AppShell step={2} wide>
        <div className="max-w-5xl mx-auto">
          <div className="bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border border-dashed border-light-outline-variant dark:border-dark-outline-variant rounded-md p-section flex flex-col items-center gap-gutter-lg text-center">
            <span className="material-symbols-outlined text-[40px] text-light-on-surface-variant dark:text-dark-on-surface-variant" aria-hidden="true">
              description
            </span>
            <div className="flex flex-col gap-gutter-xs">
              <h1 className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface">
                Nothing to compile yet
              </h1>
              <p className="font-body text-body-md text-light-secondary dark:text-dark-on-surface-variant max-w-prose">
                Capture your answers and structure the scope first — the compiled
                SPEC.md, PLAN.md, and Quick Prompt are generated from it.
              </p>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-gutter-sm">
              <Link
                href="/capture"
                className="inline-flex items-center justify-center gap-gutter-xs px-gutter-lg py-gutter-sm rounded bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-lg hover:opacity-95 transition-colors duration-state-change"
              >
                <span className="material-symbols-outlined text-[16px]" aria-hidden="true">mic</span>
                Record answers
              </Link>
              <Link
                href="/canvas"
                className="inline-flex items-center justify-center gap-gutter-xs px-gutter-lg py-gutter-sm rounded bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest text-light-on-surface dark:text-dark-on-surface font-label text-label-lg border border-light-outline-variant dark:border-dark-outline-variant hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-low transition-colors duration-state-change"
              >
                <span className="material-symbols-outlined text-[16px]" aria-hidden="true">dashboard</span>
                Structure scope
              </Link>
            </div>
          </div>
        </div>
      </AppShell>
    );
  }

  return (
    <AppShell step={2} wide>
      <div className="max-w-5xl mx-auto flex flex-col gap-gutter-lg">
        {/* Compiler toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-gutter-md">
          {/* Tabs */}
          <div
            role="tablist"
            aria-label="Compiled output formats"
            className="inline-flex items-center gap-1 p-1 rounded bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant"
          >
            {tabs.map((t, i) => (
              <button
                key={t.id}
                role="tab"
                id={`tab-${t.id}`}
                aria-selected={i === tabIdx}
                aria-controls={`panel-${t.id}`}
                tabIndex={i === tabIdx ? 0 : -1}
                onClick={() => setTabIdx(i)}
                className={`px-gutter-md py-1.5 rounded-sm font-mono text-label-lg transition-colors duration-state-change ${
                  i === tabIdx
                    ? 'bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest text-light-on-surface dark:text-dark-on-surface shadow-sm'
                    : 'bg-transparent text-light-secondary dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          {/* Output actions */}
          <div className="flex flex-wrap items-center gap-gutter-sm">
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center justify-center gap-gutter-xs px-gutter-md py-1.5 rounded bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest text-light-on-surface dark:text-dark-on-surface font-label text-label-lg border border-light-outline-variant dark:border-dark-outline-variant hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-low transition-colors duration-state-change"
            >
              <span className="material-symbols-outlined text-[16px] text-light-on-surface-variant dark:text-dark-on-surface-variant" aria-hidden="true">
                content_copy
              </span>
              <span>{copied ? 'Copied!' : 'Copy Markdown'}</span>
            </button>

            <button
              type="button"
              onClick={handleDownload}
              className="inline-flex items-center justify-center gap-gutter-xs px-gutter-md py-1.5 rounded bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest text-light-on-surface dark:text-dark-on-surface font-label text-label-lg border border-light-outline-variant dark:border-dark-outline-variant hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-low transition-colors duration-state-change"
            >
              <span className="material-symbols-outlined text-[16px] text-light-on-surface-variant dark:text-dark-on-surface-variant" aria-hidden="true">
                download
              </span>
              <span>Download .md</span>
            </button>

            <button
              type="button"
              onClick={() => toast('Recompiled SPEC.md, PLAN.md, and Quick Prompt from Scope Canvas')}
              className="inline-flex items-center justify-center gap-gutter-xs px-gutter-md py-1.5 rounded bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-lg hover:opacity-95 transition-colors duration-state-change"
            >
              <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                refresh
              </span>
              <span>Compile / Regenerate</span>
            </button>

            <button
              type="button"
              onClick={handleReset}
              className="inline-flex items-center justify-center gap-gutter-xs px-gutter-md py-1.5 rounded bg-light-error-container dark:bg-dark-error-container text-light-on-error-container dark:text-dark-on-error-container font-label text-label-lg hover:opacity-90 transition-colors duration-state-change"
            >
              <span>Reset Session</span>
            </button>
          </div>
        </div>

        {/* Documentation preview shell */}
        <div className="bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border border-light-outline-variant dark:border-dark-outline-variant rounded-md shadow-sm overflow-hidden">
          {/* Editor header bar */}
          <div className="flex items-center justify-between px-gutter-lg py-gutter-sm bg-light-surface-container-low dark:bg-dark-surface-container-low border-b border-light-outline-variant dark:border-dark-outline-variant">
            <div className="flex items-center gap-gutter-sm">
              <span className="material-symbols-outlined text-[16px] text-light-primary dark:text-dark-primary" aria-hidden="true">
                description
              </span>
              <span className="font-mono text-mono-sm text-light-on-surface dark:text-dark-on-surface">
                {activeTab.filename}
              </span>
            </div>
            <span className="font-mono text-mono-sm text-light-secondary dark:text-dark-on-surface-variant tabular-nums">
              UTF-8 · Markdown
            </span>
          </div>

          {/* Panels */}
          {tabs.map((t, i) => (
            <div
              key={t.id}
              role="tabpanel"
              id={`panel-${t.id}`}
              aria-labelledby={`tab-${t.id}`}
              tabIndex={0}
              hidden={i !== tabIdx}
              className="p-gutter-xl font-mono text-mono-md text-light-on-surface dark:text-dark-on-surface overflow-x-auto leading-relaxed"
            >
              <MarkdownPreview text={t.text} />
            </div>
          ))}
        </div>
      </div>
    </AppShell>
  );
}
