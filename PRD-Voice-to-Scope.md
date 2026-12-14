# Product Requirements Document (PRD)
## Voice to AI-Ready Scope Application

**Version:** 1.0.0  
**Created:** December 2026  
**Audience:** Students, Faculty, Small Teams working on projects/hackathons  
**Primary Use Case:** Convert voice recordings into structured, AI-ready specification documents for coding assistants

---

## 1. Product Vision

Transform spoken ideas into structured, guardrailed specifications (`SPEC.md`, `PLAN.md`, `Quick Prompt`) that can be directly consumed by AI coding assistants. The application focuses on helping students and freelancers break down vague project ideas into clear scopes with explicit "in" and "out" boundaries, then generate ready-to-use specification documents.

**Core Value Proposition:**
- Fast: Record 30 seconds → get structured spec in seconds
- Focused: Guardrails prevent scope creep in AI output
- Flexible: Voice input with text fallback ensures reliability
- Shareable: One-click copy/download for AI coding assistants

---

## 2. Target Audience

| Segment | Use Case |
|---------|----------|
| **Students/Faculty** | Breaking down thesis/assignment ideas into manageable scopes |
| **Freelancers/Small Teams** | Quickly define project boundaries before starting work with AI coding assistants |
| **Hackathon Participants** | Rapidly prototype project scope and generate specs for rapid development |

---

## 3. Feature Set

### 3.1 Front-End Features

#### 3.1.1 Guided Stepper / Prompt Cards
- **4-5 sequential cards** presenting targeted questions:
  1. **Target SKL:** Apa hasil/fitur utama yang harus selesai di sesi ini?
  2. **Must-Have:** Fitur atau alur apa yang wajib jalan agar dianggap tuntas?
  3. **Out-of-Scope:** Apa yang sengaja tidak dikerjakan sekarang agar tidak melebar?
  4. **Done Criteria & Deadline:** Kapan target selesai dan apa bukti bahwa fitur ini sudah benar?
- **Per card features:**
  - Record Audio button with duration indicator and simple waveform/meter animation
  - Text area for transcription results / manual input (editable, required fallback)
  - Skip / Next button

#### 3.1.2 Scope Canvas / Board
- **Visual mapping** of captured scope:
  - **Goal & Deadline** display
  - **Core Scope (Must-Have)** — each item has priority (P1/P2) and status (Draft/Approved)
  - **Out of Scope (Guardrail)** — list of forbidden/deferred items
  - **Acceptance / Done Criteria** — checklist of completion conditions
- **Quick interactions:**
  - Add new item
  - Delete irrelevant item
  - Inline edit text
  - Drag-and-reorder (optional)
  - Move item between Must-Have ↔ Out-of-Scope

#### 3.1.3 AI Spec Output Drawer / Panel
- **Three format tabs:**
  - **SPEC.md (Structured Spec)** — summary of goals, scope boundaries, done criteria, and strict rules (*do not add unrequested features*)
  - **PLAN.md (Step Breakdown)** — logical sequence of small steps for phased execution
  - **Quick Prompt** — concise instruction summary for fast chat
- **Action buttons:**
  - Copy Markdown
  - Download `.md`
  - Reset / New Session

---

## 4. Logic & State Management

### 4.1 Main State Model (Data Structure)

```typescript
// Session metadata
interface Session {
  id: string;          // Unique session identifier
  title: string;       // Session title/name
  deadline: string;    // ISO date string
  createdAt: string;   // ISO timestamp
  updatedAt: string;   // ISO timestamp
}

// Guided steps state
interface Step {
  stepId: string;      // Identifier (1, 2, 3, 4)
  question: string;    // The prompt question
  rawTranscript: string; // Raw voice-to-text output
  manualText: string;  // User-edited text (fallback)
  audioStatus: 'idle' | 'recording' | 'transcribing' | 'done' | 'error';
}

// Scope structure
interface Scope {
  goal: string;
  mustHave: Array<{ id: string; title: string; priority: 'P1' | 'P2'; doneCriteria: string }>;
  outOfScope: Array<{ id: string; title: string; reason: string }>;
  doneChecklist: Array<{ id: string; label: string; checked: boolean }>;
}

// Compiled AI-ready outputs
interface CompiledOutputs {
  specMarkdown: string;
  planMarkdown: string;
  quickPrompt: string;
}
```

### 4.2 Voice → Text → Scope Flow

#### Audio & Transcription
- **Start recording:** On button press, access microphone with proper error handling
- **Transcription pipeline:**
  1. Capture audio stream
  2. Send to speech-to-text service (Web Speech API preferred, with LLM endpoint fallback)
  3. Handle errors: permission denied, network failure, empty results
  4. Display transcription in text area with edit capability
- **Fallback:** If microphone unavailable or transcription fails, show manual text input immediately

#### Scope Extraction & Mapping
- **Merge text answers** from all guide steps
- **Parse/process** to structured data:
  - **Option A (LLM endpoint):** Call LLM with strict JSON schema to extract goal, mustHave, outOfScope, doneCriteria
  - **Option B (Rule-based fallback):** Regex-based parsing if offline/without API
- **Normalization rules:**
  - Remove filler words/phrases ("selamatnya", "sih", "aja")
  - Split lists into individual items
  - Prevent duplicate items in mustHave and outOfScope
  - Standardize priority assignment (P1 = critical, P2 = important but flexible)

#### Compilation Logic
- **Trigger:** On scope change OR on "Compile" button click
- **Reactive update:** Compiled outputs update automatically when scope changes
- **Guardrail insertion:** Consistent rules in output:
  - Limit implementation to mustHave items only
  - Prohibit feature additions outside list without confirmation
  - Include acceptance criteria for measurable AI output
- **Save to localStorage:** Auto-save state to prevent loss on refresh

---

## 5. Technical Specifications

### 5.1 Architecture
- **Single-page application** (SPA) structure
- **Three-pane layout:** Stepper (left) → Scope Canvas (center) → Output Drawer (right/slide-up)
- **Responsive design:** Works mobile (primary) and desktop

### 5.2 State Management
- **React Context** or similar for global state (session, scope, outputs)
- **localStorage** persistence for session recovery
- **URL parameters** optional: `?sessionId=xxx` for sharing specific sessions

### 5.3 Speech-to-Text Strategy
```
Primary: Web Speech API (browser-based, offline-capable)
Fallback: Server-side STT API (AssemblyAI, Google Cloud, etc.)
Last resort: Manual text input field
```

### 5.4 Output Format Grammar

**SPEC.md Template:**
```markdown
# Project Scope: {{title}}

## Goal
{{goal}}

## Must-Have Features
{{#each mustHave}}
- **{{title}}** (Priority: {{priority}})
  - Done Criteria: {{doneCriteria}}
{{/each}}

## Out-of-Scope (Guardrail)
{{#each outOfScope}}
- **{{title}}**: {{reason}}
{{/each}}

## Acceptance Criteria
- [ ] {{criteria_1}}
- [ ] {{criteria_2}}
```

**PLAN.md Template:**
```markdown
# Execution Plan

## Phase 1: Foundation
1. Setup project structure
2. Implement core features
3. Basic UI

## Phase 2: Enhancement
1. Add voice recording
2. Integrate STT
3. Scope mapping

## Phase 3: Polish
1. Output formats
2. Sharing features
3. Polish & bug fixes
```

**Quick Prompt Template:**
```
Buat kodingan [tech stack] berdasarkan spesifikasi berikut:
- Goal: {{goal}}
- Fitur wajib: {{mustHave_join}}
- Jangan tambah fitur dil luar mustHave
- Kriteria selesai: {{doneCriteria}}
```

---

## 6. Guardrail & Security Strategy

### 6.1 Core Flow Separation
- Ensure core flow (text → scope map → compile SPEC.md/PLAN.md) works fully even if voice feature has issues
- Voice is enhancement, not blocker for spec generation

### 6.2 Strict Output Schema
- When using AI to extract scope from transcription, force consistent output format via JSON schema
- Prevent frontend render failures from inconsistent AI output

### 6.3 Data Persistence
- Auto-save to localStorage every 30 seconds or on significant state change
- Export/import session functionality for backup/sharing
- No sensitive audio data stored long-term (transient only)

### 6.4 Error Handling
- Graceful degradation: if STT fails, switch to manual text immediately
- User notifications for: permission denied, network errors, empty transcription, save failures
- Never freeze UI during audio processing

---

## 7. Development Roadmap (MVP → V2)

### Phase 1: MVP (Hackathon Ready)
- [x] Single-page UI with 4 stepper cards
- [x] Manual text input (primary input method)
- [x] Scope mapping canvas (mustHave/outOfScope)
- [x] SPEC.md, PLAN.md, Quick Prompt output generators
- [x] localStorage persistence
- [x] Copy/download output buttons
- [ ] Voice recording (Web Speech API integration)
- [ ] LLM-based scope extraction (optional fallback)

### Phase 2: Post-Hackathon
- [ ] Web Speech API + microphone permission handling
- [ ] Server-side STT integration
- [ ] User accounts + cloud sync
- [ ] Multiple session management
- [ ] AI coding assistant integrations (VS Code extension, etc.)
- [ ] Templates for different project types (web app, mobile app, CLI tool)

### Phase 3: Scale
- [ ] Collaboration features (multiple users per session)
- [ ] Project templates library
- [ ] Export to other formats (JSON, Notion, etc.)
- [ ] Analytics on scope changes
- [ ] Mobile native app wrapper

---

## 8. Success Metrics (for Hackathon Demo)

| Metric | Target |
|--------|--------|
| **Time from open → SPEC.md ready** | < 2 minutes |
| **Voice recording success rate** | > 80% |
| **User understanding of guardrails** | 100% (visible "do not add" rules in output) |
| **Output format correctness** | 100% (proper markdown structure) |
| **Session recovery after refresh** | 100% (localStorage) |

---

## 9. Risks & Mitigations

| Risk | Mitigation |
|------|------------|
| Speech-to-text fails/language not supported | Manual text fallback always available; voice is enhancement only |
| AI output format inconsistent | Strict JSON schema parsing on LLM calls; rule-based fallback if needed |
| Scope creep in user input | Guardrail rules explicitly embedded in every output format |
| Data loss on refresh | localStorage auto-save + export/import session functionality |
| UI overflow/unbounded constraints | Use LayoutBuilder/ MediaQuery patterns; test on multiple screen sizes |

---

## 10. Open Questions & Decisions

1. **STT Service:** Web Speech API (free, offline) vs. paid cloud service (higher accuracy, requires internet)
2. **LLM Provider:** Which LLM for scope extraction if using server-side? (Claude, GPT-4, Gemini)
3. **Default Priorities:** Should P1/P2 be user-configurable or fixed?
4. **Deadline Format:** Relative ("3 days from now") vs. absolute date picker vs. free text
5. **Export Format:** Only `.md` or also `.txt`, `.json` options?

---

## 11. Appendices

### 11.1 User Flow Diagram
```
Open App
    ↓
Show Step 1: Target SKL + Record Audio
    ↓
User speaks → Transcribe → Show text edit
    ↓
Show Step 2: Must-Have + Out-of-Scope
    ↓
User adds items → Priority assignment
    ↓
Show Step 3: Done Criteria + Deadline
    ↓
User sets criteria
    ↓
Show Scope Canvas (visual summary)
    ↓
User reviews/edits scope
    ↓
Click "Compile"
    ↓
Generate SPEC.md + PLAN.md + Quick Prompt
    ↓
User copies/downloads output
    ↓
Start new session or exit
```

### 11.2 Technical Dependencies
- React 18+ or Next.js 14
- Web Speech API (native, no install)
- localStorage (native, no install)
- Optional: framer-motion for animations, react-grid-layout for canvas

### 11.3 Example Session Data
```json
{
  "id": "session_001",
  "title": "Website Landing Page",
  "deadline": "2026-12-20",
  "createdAt": "2026-12-14T10:00:00Z",
  "updatedAt": "2026-12-14T10:30:00Z",
  "steps": [...],
  "scope": {
    "goal": "Buat website landing page sederhana untuk portfolio",
    "mustHave": [
      { "id": "1", "title": "Halaman utama dengan hero section", "priority": "P1", "doneCriteria": "Hero section muncul, fitur navigasi bekerja" },
      { "id": "2", "title": "Formulir kontak dasar", "priority": "P2", "doneCriteria": "Formulir terkirim ke email dummy" }
    ],
    "outOfScope": [
      { "id": "1", "title": "Sistem autentikasi pengguna", "reason": "Terlalu kompleks untuk waktu hackathon" }
    ],
    "doneChecklist": [
      { "id": "1", "label": "Landing page responsive", "checked": false },
      { "id": "2", "label": "Deploy ke Vercel", "checked": false }
    ]
  },
  "compiledOutputs": {
    "specMarkdown": "...",
    "planMarkdown": "...",
    "quickPrompt": "..."
  }
}
