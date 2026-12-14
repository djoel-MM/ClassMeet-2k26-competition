'use client';

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import type {
  AppSession,
  AppState,
  CriteriaItem,
  MustHave,
  OutOfScope,
  Priority,
  ReqStatus,
  Scope,
} from './types';
import { structureFromAnswers } from './parser';

const LS_KEY = 'scopeflow.v1';

/* ------------------------------------------------------------------ */
/* Session factories                                                   */
/* ------------------------------------------------------------------ */

function uid(): string {
  return 's-' + Math.random().toString(36).slice(2, 9) + Date.now().toString(36);
}

export function createEmptySession(title = 'Untitled Project'): AppSession {
  const now = new Date().toISOString();
  return {
    id: uid(),
    title,
    deadline: '',
    createdAt: now,
    updatedAt: now,
    answers: ['', '', '', ''],
    scope: { goal: '', mustHave: [], outOfScope: [], doneChecklist: [] },
  };
}

/** Sample session matching the Stitch design (demo-friendly). */
function createDemoSession(): AppSession {
  const now = new Date().toISOString();
  return {
    id: 'demo-rate-limiter',
    title: 'API Rate Limiter Middleware',
    deadline: 'Dec 18, 2026',
    createdAt: now,
    updatedAt: now,
    answers: [
      'Build a deterministic API rate-limiting middleware for Next.js routes using sliding window counters.',
      'It must support per-API-key and per-IP quotas, return HTTP 429 with X-RateLimit headers, allow route-level overrides, and pass automated edge-case tests.',
      'Do not build an admin analytics dashboard, billing tier UI, or multi-region Redis clustering. Keep configuration in a single TypeScript file.',
      'Target deadline is Friday, December 18. We will know it works when load tests confirm 429 responses trigger accurately at threshold with zero false positives.',
    ],
    scope: {
      goal: 'Build a deterministic API rate-limiting middleware for Next.js routes using sliding window counters.',
      mustHave: [
        {
          id: 'REQ-01',
          title: 'Sliding window rate-limit counter',
          priority: 'P1',
          status: 'Approved',
          criteria:
            'Blocks the 101st request within 60 seconds per API key with zero race conditions.',
        },
        {
          id: 'REQ-02',
          title: 'Standard HTTP 429 & Retry-After headers',
          priority: 'P1',
          status: 'Approved',
          criteria:
            'Returns JSON error payload with X-RateLimit-Remaining and Retry-After seconds.',
        },
        {
          id: 'REQ-03',
          title: 'Route-level quota override config',
          priority: 'P2',
          status: 'Draft',
          criteria:
            'Allows auth endpoints to enforce stricter 10 req/min thresholds via TypeScript config.',
        },
      ],
      outOfScope: [
        {
          id: 'EXC-01',
          title: 'Admin analytics & usage dashboard',
          reason: 'Adds UI complexity outside middleware scope for this sprint.',
        },
        {
          id: 'EXC-02',
          title: 'Multi-region Redis cluster replication',
          reason: 'Single-instance store is sufficient for current MVP throughput.',
        },
      ],
      doneChecklist: [
        {
          id: 'AC-1',
          label:
            'Vitest integration suite passes for 429 burst and window reset cases.',
          checked: true,
        },
        {
          id: 'AC-2',
          label:
            'Middleware adds less than 2ms P95 latency overhead on allowed requests.',
          checked: false,
        },
        {
          id: 'AC-3',
          label: 'TypeScript strict mode compiles with zero errors.',
          checked: false,
        },
      ],
    },
  };
}

/** Deterministic seed rendered on the server and the first client render. */
const SEED: AppState = {
  sessions: [createEmptySession(), createDemoSession()],
  activeId: '', // assigned below (stable within a module instance)
};
SEED.activeId = SEED.sessions[0].id;

/* ------------------------------------------------------------------ */
/* Helpers                                                             */
/* ------------------------------------------------------------------ */

function nextId(prefix: string, list: Array<{ id: string }>): string {
  let max = 0;
  for (const item of list) {
    const m = new RegExp(`^${prefix}-(\\d+)$`).exec(item.id);
    if (m) max = Math.max(max, Number(m[1]));
  }
  return `${prefix}-${String(max + 1).padStart(2, '0')}`;
}

function isAppState(value: unknown): value is AppState {
  if (!value || typeof value !== 'object') return false;
  const v = value as AppState;
  return (
    Array.isArray(v.sessions) &&
    v.sessions.length > 0 &&
    typeof v.activeId === 'string' &&
    v.sessions.some((s) => s.id === v.activeId)
  );
}

/* ------------------------------------------------------------------ */
/* Store API                                                           */
/* ------------------------------------------------------------------ */

export interface StoreApi {
  hydrated: boolean;
  active: AppSession;
  recent: AppSession[];
  saveState: 'idle' | 'saving' | 'saved';
  lastSavedAt: number | null;

  newSession(): void;
  loadSession(id: string): void;
  setSessionTitle(title: string): void;

  setAnswer(index: number, text: string): void;

  setGoal(goal: string): void;
  setDeadline(deadline: string): void;

  addMustHave(input: { title: string; criteria: string; priority: Priority }): void;
  updateMustHave(id: string, patch: Partial<Omit<MustHave, 'id'>>): void;
  deleteMustHave(id: string): void;
  moveMustHaveToOut(id: string): void;

  addOutOfScope(input: { title: string; reason: string }): void;
  updateOutOfScope(id: string, patch: Partial<Omit<OutOfScope, 'id'>>): void;
  deleteOutOfScope(id: string): void;
  moveOutToMustHave(id: string): void;

  addCriteria(label?: string): void;
  updateCriteria(id: string, patch: Partial<Omit<CriteriaItem, 'id'>>): void;
  deleteCriteria(id: string): void;

  /** Seeds an empty scope from the capture answers. Idempotent. */
  seedScopeFromAnswers(): boolean;
}

const StoreContext = createContext<StoreApi | null>(null);

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<AppState>(SEED);
  const [hydrated, setHydrated] = useState(false);
  const [saveState, setSaveState] = useState<'idle' | 'saving' | 'saved'>('idle');
  const [lastSavedAt, setLastSavedAt] = useState<number | null>(null);

  // Mirror of state for synchronous reads inside callbacks.
  const stateRef = useRef(state);
  stateRef.current = state;

  /* Hydrate from localStorage (runs once, after mount). */
  useEffect(() => {
    try {
      const raw = localStorage.getItem(LS_KEY);
      if (raw) {
        const parsed: unknown = JSON.parse(raw);
        if (isAppState(parsed)) {
          setState(parsed);
        } else {
          localStorage.setItem(LS_KEY, JSON.stringify(SEED));
        }
      } else {
        localStorage.setItem(LS_KEY, JSON.stringify(SEED));
      }
    } catch {
      /* corrupted storage — keep the seed */
    }
    setHydrated(true);
  }, []);

  /* Debounced persist + save indicator. */
  useEffect(() => {
    if (!hydrated) return;
    setSaveState('saving');
    const t = setTimeout(() => {
      try {
        localStorage.setItem(LS_KEY, JSON.stringify(state));
      } catch {
        /* storage full / unavailable */
      }
      setSaveState('saved');
      setLastSavedAt(Date.now());
    }, 300);
    return () => clearTimeout(t);
  }, [state, hydrated]);

  const updateActive = useCallback(
    (fn: (s: AppSession) => AppSession) => {
      setState((prev) => ({
        ...prev,
        sessions: prev.sessions.map((s) =>
          s.id === prev.activeId
            ? { ...fn(s), updatedAt: new Date().toISOString() }
            : s,
        ),
      }));
    },
    [],
  );

  const newSession = useCallback(() => {
    setState((prev) => {
      const fresh = createEmptySession();
      return { sessions: [fresh, ...prev.sessions], activeId: fresh.id };
    });
  }, []);

  const loadSession = useCallback((id: string) => {
    setState((prev) =>
      prev.sessions.some((s) => s.id === id) ? { ...prev, activeId: id } : prev,
    );
  }, []);

  const setSessionTitle = useCallback(
    (title: string) => updateActive((s) => ({ ...s, title })),
    [updateActive],
  );

  const setAnswer = useCallback(
    (index: number, text: string) =>
      updateActive((s) => {
        const answers = [...s.answers];
        answers[index] = text;
        return { ...s, answers };
      }),
    [updateActive],
  );

  const setGoal = useCallback(
    (goal: string) =>
      updateActive((s) => ({ ...s, scope: { ...s.scope, goal } })),
    [updateActive],
  );

  const setDeadline = useCallback(
    (deadline: string) => updateActive((s) => ({ ...s, deadline })),
    [updateActive],
  );

  const addMustHave = useCallback(
    (input: { title: string; criteria: string; priority: Priority }) =>
      updateActive((s) => ({
        ...s,
        scope: {
          ...s.scope,
          mustHave: [
            ...s.scope.mustHave,
            {
              id: nextId('REQ', s.scope.mustHave),
              title: input.title,
              priority: input.priority,
              status: 'Draft' as ReqStatus,
              criteria: input.criteria,
            },
          ],
        },
      })),
    [updateActive],
  );

  const updateMustHave = useCallback(
    (id: string, patch: Partial<Omit<MustHave, 'id'>>) =>
      updateActive((s) => ({
        ...s,
        scope: {
          ...s.scope,
          mustHave: s.scope.mustHave.map((m) =>
            m.id === id ? { ...m, ...patch } : m,
          ),
        },
      })),
    [updateActive],
  );

  const deleteMustHave = useCallback(
    (id: string) =>
      updateActive((s) => ({
        ...s,
        scope: {
          ...s.scope,
          mustHave: s.scope.mustHave.filter((m) => m.id !== id),
        },
      })),
    [updateActive],
  );

  const moveMustHaveToOut = useCallback(
    (id: string) =>
      updateActive((s) => {
        const item = s.scope.mustHave.find((m) => m.id === id);
        if (!item) return s;
        return {
          ...s,
          scope: {
            ...s.scope,
            mustHave: s.scope.mustHave.filter((m) => m.id !== id),
            outOfScope: [
              ...s.scope.outOfScope,
              {
                id: nextId('EXC', s.scope.outOfScope),
                title: item.title,
                reason:
                  item.criteria ||
                  'Moved from Must-Have — deferred for this session.',
              },
            ],
          },
        };
      }),
    [updateActive],
  );

  const addOutOfScope = useCallback(
    (input: { title: string; reason: string }) =>
      updateActive((s) => ({
        ...s,
        scope: {
          ...s.scope,
          outOfScope: [
            ...s.scope.outOfScope,
            {
              id: nextId('EXC', s.scope.outOfScope),
              title: input.title,
              reason: input.reason,
            },
          ],
        },
      })),
    [updateActive],
  );

  const updateOutOfScope = useCallback(
    (id: string, patch: Partial<Omit<OutOfScope, 'id'>>) =>
      updateActive((s) => ({
        ...s,
        scope: {
          ...s.scope,
          outOfScope: s.scope.outOfScope.map((o) =>
            o.id === id ? { ...o, ...patch } : o,
          ),
        },
      })),
    [updateActive],
  );

  const deleteOutOfScope = useCallback(
    (id: string) =>
      updateActive((s) => ({
        ...s,
        scope: {
          ...s.scope,
          outOfScope: s.scope.outOfScope.filter((o) => o.id !== id),
        },
      })),
    [updateActive],
  );

  const moveOutToMustHave = useCallback(
    (id: string) =>
      updateActive((s) => {
        const item = s.scope.outOfScope.find((o) => o.id === id);
        if (!item) return s;
        return {
          ...s,
          scope: {
            ...s.scope,
            outOfScope: s.scope.outOfScope.filter((o) => o.id !== id),
            mustHave: [
              ...s.scope.mustHave,
              {
                id: nextId('REQ', s.scope.mustHave),
                title: item.title,
                priority: 'P2' as Priority,
                status: 'Draft' as ReqStatus,
                criteria: item.reason,
              },
            ],
          },
        };
      }),
    [updateActive],
  );

  const addCriteria = useCallback(
    (label?: string) =>
      updateActive((s) => ({
        ...s,
        scope: {
          ...s.scope,
          doneChecklist: [
            ...s.scope.doneChecklist,
            {
              id: nextId('AC', s.scope.doneChecklist),
              label:
                label ??
                'New measurable acceptance condition — click to edit.',
              checked: false,
            },
          ],
        },
      })),
    [updateActive],
  );

  const updateCriteria = useCallback(
    (id: string, patch: Partial<Omit<CriteriaItem, 'id'>>) =>
      updateActive((s) => ({
        ...s,
        scope: {
          ...s.scope,
          doneChecklist: s.scope.doneChecklist.map((c) =>
            c.id === id ? { ...c, ...patch } : c,
          ),
        },
      })),
    [updateActive],
  );

  const deleteCriteria = useCallback(
    (id: string) =>
      updateActive((s) => ({
        ...s,
        scope: {
          ...s.scope,
          doneChecklist: s.scope.doneChecklist.filter((c) => c.id !== id),
        },
      })),
    [updateActive],
  );

  const seedScopeFromAnswers = useCallback((): boolean => {
    const current = stateRef.current;
    const active = current.sessions.find((s) => s.id === current.activeId);
    if (!active) return false;
    const scopeEmpty =
      !active.scope.goal &&
      active.scope.mustHave.length === 0 &&
      active.scope.outOfScope.length === 0 &&
      active.scope.doneChecklist.length === 0;
    const hasAnswers = active.answers.some((a) => a.trim().length > 0);
    if (!scopeEmpty || !hasAnswers) return false;

    const { scope, deadline } = structureFromAnswers(active.answers);
    setState((prev) => ({
      ...prev,
      sessions: prev.sessions.map((s) =>
        s.id === prev.activeId
          ? {
              ...s,
              scope,
              deadline: deadline || s.deadline,
              updatedAt: new Date().toISOString(),
            }
          : s,
      ),
    }));
    return true;
  }, []);

  const active =
    state.sessions.find((s) => s.id === state.activeId) ?? state.sessions[0];

  const recent = useMemo(
    () =>
      [...state.sessions]
        .filter((s) => s.id !== state.activeId)
        .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)),
    [state],
  );

  const api: StoreApi = {
    hydrated,
    active,
    recent,
    saveState,
    lastSavedAt,
    newSession,
    loadSession,
    setSessionTitle,
    setAnswer,
    setGoal,
    setDeadline,
    addMustHave,
    updateMustHave,
    deleteMustHave,
    moveMustHaveToOut,
    addOutOfScope,
    updateOutOfScope,
    deleteOutOfScope,
    moveOutToMustHave,
    addCriteria,
    updateCriteria,
    deleteCriteria,
    seedScopeFromAnswers,
  };

  return <StoreContext.Provider value={api}>{children}</StoreContext.Provider>;
}

export function useStore(): StoreApi {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used within <StoreProvider>');
  return ctx;
}
