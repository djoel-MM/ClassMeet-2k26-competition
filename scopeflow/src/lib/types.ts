export type Priority = 'P1' | 'P2';
export type ReqStatus = 'Draft' | 'Approved';

export interface MustHave {
  id: string;
  title: string;
  priority: Priority;
  status: ReqStatus;
  criteria: string;
}

export interface OutOfScope {
  id: string;
  title: string;
  reason: string;
}

export interface CriteriaItem {
  id: string;
  label: string;
  checked: boolean;
}

export interface Scope {
  goal: string;
  mustHave: MustHave[];
  outOfScope: OutOfScope[];
  doneChecklist: CriteriaItem[];
}

/** One full workspace session (persisted to localStorage). */
export interface AppSession {
  id: string;
  title: string;
  deadline: string;
  createdAt: string;
  updatedAt: string;
  /** Answers for the 4 guided capture questions (transcript or manual text). */
  answers: string[];
  scope: Scope;
}

export interface AppState {
  sessions: AppSession[];
  activeId: string;
}

export interface CompiledOutputs {
  specMarkdown: string;
  planMarkdown: string;
  quickPrompt: string;
}
