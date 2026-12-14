'use client';

import React from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useStore } from '@/lib/store';
import { useToast } from '@/components/Toast';

export default function WorkspaceHeader({
  onOpenSidebar,
}: {
  onOpenSidebar: () => void;
}) {
  const router = useRouter();
  const toast = useToast();
  const { active, setSessionTitle, saveState, newSession } = useStore();

  function handleNewSession() {
    newSession();
    toast('Started a new session');
    router.push('/capture');
  }

  return (
    <header className="bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border-b border-light-outline-variant dark:border-dark-outline-variant px-gutter-lg lg:px-gutter-xl py-gutter-md flex flex-wrap items-center justify-between gap-gutter-md">
      <div className="flex items-center gap-gutter-md min-w-0">
        <button
          type="button"
          aria-label="Open navigation"
          onClick={onOpenSidebar}
          className="lg:hidden inline-flex items-center justify-center w-8 h-8 rounded-sm border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface"
        >
          <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
            menu
          </span>
        </button>
        <div className="flex items-center gap-gutter-sm min-w-0">
          <input
            type="text"
            value={active.title}
            aria-label="Session title"
            onChange={(e) => setSessionTitle(e.target.value)}
            placeholder="Untitled Project"
            className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface bg-transparent border border-transparent hover:border-light-outline-variant dark:hover:border-dark-outline-variant focus:border-light-primary dark:focus:border-dark-primary focus:ring-0 rounded-sm px-gutter-sm py-1 w-44 sm:w-56 transition-colors duration-state-change placeholder:text-light-on-surface-variant dark:placeholder:text-dark-on-surface-variant"
          />
          <span className="hidden sm:inline-flex items-center gap-1.5 font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
            <span
              className={`w-1.5 h-1.5 rounded-full ${
                saveState === 'saving'
                  ? 'bg-light-warning dark:bg-dark-warning animate-pulse'
                  : 'bg-light-success dark:bg-dark-success'
              }`}
              aria-hidden="true"
            />
            <span>{saveState === 'saving' ? 'Saving…' : 'Saved'}</span>
          </span>
        </div>
      </div>

      <div className="flex items-center gap-gutter-sm">
        <button
          type="button"
          onClick={handleNewSession}
          className="hidden sm:inline-flex items-center justify-center gap-gutter-sm px-gutter-md py-gutter-sm rounded bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest text-light-on-surface dark:text-dark-on-surface font-label text-label-lg border border-light-outline-variant dark:border-dark-outline-variant hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-low transition-colors duration-state-change"
        >
          <span>New Session</span>
        </button>
        <Link
          href="/compile"
          className="inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-gutter-sm rounded bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-lg hover:opacity-95 transition-colors duration-state-change"
        >
          <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
            bolt
          </span>
          <span>Compile Specification</span>
        </Link>
      </div>
    </header>
  );
}
