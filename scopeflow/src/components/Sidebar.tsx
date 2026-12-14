'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useStore } from '@/lib/store';
import { useToast } from '@/components/Toast';

function relTime(iso: string): string {
  const ms = Date.now() - new Date(iso).getTime();
  if (ms < 0) return 'now';
  const min = Math.floor(ms / 60000);
  if (min < 1) return 'now';
  if (min < 60) return `${min}m`;
  const h = Math.floor(min / 60);
  if (h < 24) return `${h}h`;
  const d = Math.floor(h / 24);
  return `${d}d`;
}

export default function Sidebar({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const router = useRouter();
  const toast = useToast();
  const { active, recent, newSession, loadSession, hydrated } = useStore();
  const [mounted, setMounted] = useState(false);
  const [isDark, setIsDark] = useState(false);

  useEffect(() => {
    setMounted(true);
    setIsDark(document.documentElement.classList.contains('dark'));
  }, []);

  function toggleTheme() {
    const next = !document.documentElement.classList.contains('dark');
    document.documentElement.classList.toggle('dark', next);
    try {
      localStorage.setItem('scopeflow.theme', next ? 'dark' : 'light');
    } catch {
      /* ignore */
    }
    setIsDark(next);
  }

  function handleNewSession() {
    newSession();
    toast('Started a new session');
    onClose();
    router.push('/capture');
  }

  const recentList = recent.slice(0, 5);

  return (
    <>
      {/* Mobile backdrop */}
      {open && (
        <div
          className="fixed inset-0 bg-light-on-surface/30 dark:bg-dark-background/60 z-30 lg:hidden"
          aria-hidden="true"
          onClick={onClose}
        />
      )}
      <aside
        className={`fixed lg:static inset-y-0 left-0 z-40 w-60 shrink-0 min-h-screen bg-light-surface-container-low dark:bg-dark-surface-container-low border-r border-light-outline-variant dark:border-dark-outline-variant flex flex-col justify-between p-gutter-lg transition-transform duration-surface-enter ease-surface-enter ${
          open ? 'translate-x-0' : '-translate-x-full'
        } lg:translate-x-0`}
      >
        <div className="flex flex-col gap-gutter-xl">
          {/* Brand */}
          <div className="flex items-center justify-between px-gutter-xs">
            <div className="flex items-center gap-gutter-sm">
              <div className="w-7 h-7 rounded bg-light-primary dark:bg-dark-primary flex items-center justify-center text-light-on-primary dark:text-dark-on-primary">
                <svg
                  className="w-4 h-4"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M4 7h10"></path>
                  <path d="M4 12h16"></path>
                  <path d="M4 17h7"></path>
                  <circle cx="18" cy="7" r="2"></circle>
                </svg>
              </div>
              <span className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
                ScopeFlow
              </span>
            </div>
            <button
              type="button"
              aria-label="Close navigation"
              onClick={onClose}
              className="lg:hidden inline-flex items-center justify-center w-7 h-7 rounded-sm text-light-secondary dark:text-dark-on-surface-variant hover:bg-light-surface-container dark:hover:bg-dark-surface-container"
            >
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                close
              </span>
            </button>
          </div>

          {/* New Session */}
          <button
            type="button"
            onClick={handleNewSession}
            className="w-full inline-flex items-center justify-center gap-gutter-sm px-gutter-md py-gutter-sm rounded bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest text-light-on-surface dark:text-dark-on-surface font-label text-label-lg border border-light-outline-variant dark:border-dark-outline-variant hover:border-light-outline dark:hover:border-dark-outline transition-colors duration-state-change ease-state-change"
          >
            <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
              add
            </span>
            <span>New Session</span>
          </button>

          {/* Sessions */}
          <nav aria-label="Workspace navigation" className="flex flex-col gap-gutter-lg">
            <div className="flex flex-col gap-gutter-xs">
              <span className="px-gutter-sm font-label text-label-sm text-light-secondary dark:text-dark-on-surface-variant">
                Current Session
              </span>
              <div className="flex items-center gap-gutter-sm px-gutter-sm py-gutter-sm rounded bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface font-label text-label-lg">
                <span
                  className="w-2 h-2 rounded-full bg-light-primary dark:bg-dark-primary shrink-0"
                  aria-hidden="true"
                />
                <span className="truncate">{active.title || 'Untitled Project'}</span>
              </div>
            </div>

            {hydrated && recentList.length > 0 && (
              <div className="flex flex-col gap-gutter-xs">
                <span className="px-gutter-sm font-label text-label-sm text-light-secondary dark:text-dark-on-surface-variant">
                  Recent Sessions
                </span>
                {recentList.map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => {
                      loadSession(s.id);
                      toast(`Loaded "${s.title || 'Untitled Project'}"`);
                    }}
                    className="flex items-center justify-between gap-gutter-sm px-gutter-sm py-1.5 rounded-sm text-light-secondary dark:text-dark-on-surface-variant hover:bg-light-surface-container dark:hover:bg-dark-surface-container hover:text-light-on-surface dark:hover:text-dark-on-surface font-body text-body-sm transition-colors duration-state-change text-left"
                  >
                    <span className="truncate">{s.title || 'Untitled Project'}</span>
                    <span className="font-mono text-mono-sm tabular-nums shrink-0">
                      {mounted ? relTime(s.updatedAt) : '·'}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </nav>
        </div>

        {/* Bottom: settings & profile */}
        <div className="flex flex-col gap-gutter-sm pt-gutter-lg border-t border-light-outline-variant dark:border-dark-outline-variant">
          <div className="flex items-center justify-between">
            <button
              type="button"
              onClick={() => toast('Settings — coming soon')}
              className="inline-flex items-center gap-gutter-sm px-gutter-sm py-1.5 rounded-sm text-light-secondary dark:text-dark-on-surface-variant hover:bg-light-surface-container dark:hover:bg-dark-surface-container hover:text-light-on-surface dark:hover:text-dark-on-surface font-label text-label-lg transition-colors duration-state-change"
            >
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                settings
              </span>
              <span>Settings</span>
            </button>
            <button
              type="button"
              aria-label="Toggle color theme"
              onClick={toggleTheme}
              className="inline-flex items-center justify-center w-8 h-8 rounded-sm text-light-secondary dark:text-dark-on-surface-variant hover:bg-light-surface-container dark:hover:bg-dark-surface-container hover:text-light-on-surface dark:hover:text-dark-on-surface transition-colors duration-state-change"
            >
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                {mounted ? (isDark ? 'light_mode' : 'dark_mode') : 'dark_mode'}
              </span>
            </button>
          </div>

          <div className="flex items-center gap-gutter-sm px-gutter-sm py-gutter-xs">
            <div className="w-7 h-7 rounded-full bg-light-primary-container dark:bg-dark-primary-container text-light-on-primary-container dark:text-dark-on-primary-container flex items-center justify-center font-label text-label-sm shrink-0">
              SF
            </div>
            <div className="flex flex-col min-w-0">
              <span className="font-label text-label-lg text-light-on-surface dark:text-dark-on-surface truncate">
                ScopeFlow
              </span>
              <span className="font-body text-label-sm text-light-secondary dark:text-dark-on-surface-variant truncate">
                Sessions stored locally
              </span>
            </div>
          </div>
        </div>
      </aside>
    </>
  );
}
