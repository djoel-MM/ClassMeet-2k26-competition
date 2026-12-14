'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import AppShell from '@/components/AppShell';
import VoiceRecorder from '@/components/VoiceRecorder';
import { useStore } from '@/lib/store';

const QUESTIONS = [
  {
    category: 'Target Goal',
    title: 'What is the main result or feature you want to accomplish?',
    description:
      'Describe the core problem you are solving and the primary outcome for this build session. Speak naturally or type below.',
    placeholder:
      'Example: Build a lightweight API rate-limiting middleware for Next.js routes using sliding window counters, without adding Redis cluster management.',
  },
  {
    category: 'Must-Have Requirements',
    title: 'What features or workflows must work for this project to be considered complete?',
    description:
      'List the non-negotiable capabilities, endpoints, or user interactions that must ship in this session.',
    placeholder:
      'Example: Per-IP and per-API-key limits, configurable window thresholds, 429 JSON error payload, and unit tests for boundary conditions.',
  },
  {
    category: 'Out of Scope',
    title: 'What should explicitly NOT be included in this development session?',
    description:
      "Define strict guardrails so your AI coding assistant does not invent unrequested dashboards, billing, or infrastructure.",
    placeholder:
      'Example: No admin analytics dashboard, no billing tier UI, no multi-region Redis replication.',
  },
  {
    category: 'Done Criteria & Deadline',
    title: 'When should this be completed, and how will you know it works correctly?',
    description:
      'Specify your target milestone and the concrete verification checks that prove the build is done.',
    placeholder:
      'Example: Target Friday Dec 18. Done when middleware blocks the 101st request in 60s and all Vitest integration specs pass.',
  },
];

export default function CapturePage() {
  const router = useRouter();
  const { active, setAnswer, seedScopeFromAnswers } = useStore();
  const [index, setIndex] = useState(0);

  const q = QUESTIONS[index];
  const answer = active.answers[index] ?? '';
  const isLast = index === QUESTIONS.length - 1;

  function goNext() {
    if (!isLast) {
      setIndex(index + 1);
    } else {
      seedScopeFromAnswers();
      router.push('/canvas');
    }
  }

  function goPrev() {
    if (index > 0) setIndex(index - 1);
  }

  return (
    <AppShell step={0} pad="section">
      <div className="max-w-3xl mx-auto flex flex-col gap-gutter-xl">
        {/* Question progress header */}
        <div className="flex flex-wrap items-center justify-between gap-gutter-md">
          <div className="flex items-center gap-gutter-sm">
            <span className="font-mono text-mono-sm text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
              Question {index + 1} of {QUESTIONS.length}
            </span>
            <span className="text-light-outline-variant dark:text-dark-outline-variant">
              ·
            </span>
            <span className="font-label text-label-sm px-gutter-sm py-0.5 rounded-sm bg-light-primary-container dark:bg-dark-primary-container text-light-on-primary-container dark:text-dark-on-primary-container">
              {q.category}
            </span>
          </div>
          <div className="flex items-center gap-1.5" role="tablist" aria-label="Interview questions">
            {QUESTIONS.map((_, i) => (
              <button
                key={i}
                type="button"
                aria-label={`Question ${i + 1}`}
                onClick={() => setIndex(i)}
                className={`w-6 h-1.5 rounded-full transition-colors ${
                  i === index
                    ? 'bg-light-primary dark:bg-dark-primary'
                    : 'bg-light-outline-variant dark:bg-dark-outline-variant hover:bg-light-outline dark:hover:bg-dark-outline'
                }`}
              />
            ))}
          </div>
        </div>

        {/* Single question card */}
        <article className="bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border border-light-outline-variant dark:border-dark-outline-variant rounded-md p-gutter-xl sm:p-section shadow-sm flex flex-col gap-gutter-xl">
          <header className="flex flex-col gap-gutter-sm">
            <h1 className="font-headline text-headline-lg text-light-on-surface dark:text-dark-on-surface text-balance">
              {q.title}
            </h1>
            <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant text-pretty max-w-prose">
              {q.description}
            </p>
          </header>

          {/* Voice console (Web Speech API + fallback banner) */}
          <VoiceRecorder
            value={answer}
            onChange={(text) => setAnswer(index, text)}
          />

          {/* Always-available editable transcription area */}
          <div className="flex flex-col gap-gutter-sm">
            <div className="flex items-center justify-between">
              <label
                htmlFor="answer-textarea"
                className="font-label text-label-lg text-light-on-surface dark:text-dark-on-surface"
              >
                Transcription &amp; Manual Notes
              </label>
              <span className="font-mono text-mono-sm text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
                {answer.length} {answer.length === 1 ? 'char' : 'chars'}
              </span>
            </div>
            <textarea
              id="answer-textarea"
              rows={5}
              value={answer}
              placeholder={q.placeholder}
              onChange={(e) => setAnswer(index, e.target.value)}
              className="w-full rounded bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface placeholder:text-light-on-surface-variant dark:placeholder:text-dark-on-surface-variant font-body text-body-md p-gutter-md focus:border-light-primary dark:focus:border-dark-primary focus:ring-1 focus:ring-light-primary dark:focus:ring-dark-primary outline-none"
            />
          </div>

          {/* Card navigation footer */}
          <footer className="flex flex-wrap items-center justify-between gap-gutter-md pt-gutter-md border-t border-light-outline-variant dark:border-dark-outline-variant">
            <button
              type="button"
              onClick={goPrev}
              disabled={index === 0}
              className="inline-flex items-center justify-center gap-gutter-xs px-gutter-md py-gutter-sm rounded bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest text-light-on-surface dark:text-dark-on-surface font-label text-label-lg border border-light-outline-variant dark:border-dark-outline-variant hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-low disabled:opacity-45 disabled:cursor-not-allowed transition-colors duration-state-change"
            >
              <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                arrow_back
              </span>
              <span>Previous</span>
            </button>

            <div className="flex items-center gap-gutter-sm">
              <button
                type="button"
                onClick={goNext}
                className="inline-flex items-center justify-center px-gutter-md py-gutter-sm rounded bg-transparent text-light-on-surface-variant dark:text-dark-on-surface-variant font-label text-label-lg hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-low hover:text-light-on-surface dark:hover:text-dark-on-surface transition-colors duration-state-change"
              >
                <span>Skip</span>
              </button>
              <button
                type="button"
                onClick={goNext}
                className="inline-flex items-center justify-center gap-gutter-xs px-gutter-lg py-gutter-sm rounded bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-lg hover:opacity-95 transition-colors duration-state-change"
              >
                <span>{isLast ? 'Structure Scope' : 'Next Question'}</span>
                <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                  arrow_forward
                </span>
              </button>
            </div>
          </footer>
        </article>
      </div>
    </AppShell>
  );
}
