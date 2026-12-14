import type { AppSession, CompiledOutputs, MustHave, Scope } from './types';

/**
 * Compiles the structured scope into AI-ready markdown outputs.
 * Outputs are derived state: recompute on every scope change (reactive).
 */

function orderedMustHaves(scope: Scope): MustHave[] {
  const rank = (m: MustHave) => (m.priority === 'P1' ? 0 : 1);
  return [...scope.mustHave].sort((a, b) => rank(a) - rank(b));
}

export function compileSpec(sess: AppSession): string {
  const s = sess.scope;
  const title = sess.title || 'Untitled Project';
  const L: string[] = [];

  L.push(`# SPEC.md — ${title}`, '');
  L.push('## 1. Project Overview');
  L.push(
    s.goal ||
      'No goal captured yet — record your answer in Guided Capture (step 01).',
  );
  if (sess.deadline) {
    L.push('', `Target completion: ${sess.deadline}.`);
  }

  L.push('', '## 2. Main Goal');
  if (s.goal) {
    L.push(sess.deadline ? `${s.goal} by ${sess.deadline}.` : `${s.goal}.`);
  } else {
    L.push('—');
  }

  L.push('', '## 3. Must-Have Requirements');
  if (s.mustHave.length === 0) {
    L.push('- None defined yet.');
  }
  s.mustHave.forEach((m) => {
    const flags = `[${m.id}] [${m.priority}]${m.status === 'Draft' ? ' (Draft)' : ''}`;
    L.push(`- ${flags} ${m.title}${m.criteria ? ` — ${m.criteria}` : ''}`);
  });

  L.push('', '## 4. Out of Scope (Guardrails)');
  if (s.outOfScope.length === 0) {
    L.push('- None defined — consider adding guardrails before compiling.');
  }
  s.outOfScope.forEach((o) => {
    L.push(`- [${o.id}] ${o.title}${o.reason ? ` — ${o.reason}` : ''}`);
  });

  L.push('', '## 5. Acceptance Criteria');
  if (s.doneChecklist.length === 0) {
    L.push('- None defined yet.');
  }
  s.doneChecklist.forEach((c) => {
    L.push(`- [${c.checked ? 'x' : ' '}] ${c.label}`);
  });

  L.push('', '## 6. Technical Constraints');
  L.push(
    '- Keep the implementation minimal and free of unrequested dependencies.',
    '- No unrequested UI libraries, abstractions, or database migrations.',
  );

  L.push('', '## 7. AI Implementation Guardrails');
  L.push(
    '> Only implement the explicitly approved Must-Have requirements. Do not add, assume, or introduce unrequested features. Respect every Out of Scope item. If something is unclear, ask for confirmation before proceeding.',
    '',
  );

  return L.join('\n');
}

export function compilePlan(sess: AppSession): string {
  const s = sess.scope;
  const items = orderedMustHaves(s);
  const L: string[] = [`# PLAN.md — Incremental Implementation Plan`, ''];

  const p1 = items.filter((m) => m.priority === 'P1');
  const p2 = items.filter((m) => m.priority === 'P2');
  const phases: Array<{ title: string; items: MustHave[] }> = [];
  if (p1.length) phases.push({ title: 'Phase 1: Core Requirements (P1)', items: p1 });
  if (p2.length) phases.push({ title: 'Phase 2: Secondary Requirements (P2)', items: p2 });

  if (phases.length === 0) {
    L.push('No requirements defined yet — structure your scope first (step 02).', '');
    return L.join('\n');
  }

  let taskNo = 0;
  for (const phase of phases) {
    L.push(`## ${phase.title}`);
    for (const m of phase.items) {
      taskNo += 1;
      L.push(`${taskNo}. **${m.title}**`);
      L.push(`   - Dependency: ${taskNo === 1 ? 'None' : `Task ${taskNo - 1}`}`);
      L.push(
        `   - Outcome: ${m.criteria || `Implementation of "${m.title}" is complete and verifiable.`}`,
      );
    }
    L.push('');
  }

  if (s.doneChecklist.length > 0) {
    taskNo += 1;
    L.push(`## Phase ${phases.length + 1}: Verification & Acceptance`);
    L.push(`${taskNo}. **Run the acceptance checklist**`);
    L.push(`   - Dependency: Task ${taskNo - 1}`);
    L.push('   - Outcome: Every acceptance criterion below passes:');
    s.doneChecklist.forEach((c) => {
      L.push(`     - [${c.checked ? 'x' : ' '}] ${c.label}`);
    });
    L.push('');
  }

  return L.join('\n');
}

export function compilePrompt(sess: AppSession): string {
  const s = sess.scope;
  const goal = s.goal || 'Undefined — capture the main goal first (step 01).';
  const L: string[] = [];

  L.push('### Context');
  L.push(`You are implementing "${sess.title || 'Untitled Project'}".`);
  L.push(`Goal: ${goal}`, '');

  L.push('### Main Objective');
  L.push(goal + (sess.deadline ? ` Target completion: ${sess.deadline}.` : ''), '');

  L.push('### Approved Scope');
  if (s.mustHave.length === 0) {
    L.push('- No requirements captured yet.');
  }
  s.mustHave.forEach((m) => {
    L.push(`- ${m.id}: ${m.title} (${m.priority}, ${m.status})`);
  });

  L.push('', '### Restrictions');
  if (s.outOfScope.length === 0) {
    L.push('- No explicit exclusions defined.');
  }
  s.outOfScope.forEach((o) => {
    L.push(`- Do NOT build ${o.title}${o.reason ? ` — ${o.reason}` : ''}`);
  });
  L.push(
    '- Only implement the explicitly approved Must-Have requirements. Do not add, assume, or introduce unrequested features. If something is unclear, ask for confirmation before proceeding.',
    '',
  );

  L.push('### Expected Output');
  L.push(
    'Implement the Phase 1 tasks first (see PLAN.md), then wait for confirmation before continuing.',
    '',
  );

  return L.join('\n');
}

export function compileOutputs(sess: AppSession): CompiledOutputs {
  return {
    specMarkdown: compileSpec(sess),
    planMarkdown: compilePlan(sess),
    quickPrompt: compilePrompt(sess),
  };
}
