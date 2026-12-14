/**
 * Web Speech API wrapper.
 *
 * Chrome / Edge support SpeechRecognition; Firefox does not. When the API is
 * missing or permission is denied the UI falls back to the manual textarea —
 * the core flow (text → scope → spec) never depends on the microphone.
 */

export type VoiceErrorKind = 'not-allowed' | 'network' | 'no-speech' | 'unknown';

export interface VoiceCallbacks {
  lang: string;
  /** Fired once per finalized utterance with the new transcript fragment. */
  onFinal: (delta: string) => void;
  /** Fired with the current interim (partial) transcript, may be ''. */
  onInterim: (text: string) => void;
  onError: (kind: VoiceErrorKind) => void;
  /** Fired when recognition fully ends (manual stop or fatal error). */
  onEnd: () => void;
}

/* Minimal structural type for the vendor-prefixed API. */
type AnyRecognition = {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  start(): void;
  stop(): void;
  abort(): void;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  onresult: ((event: any) => void) | null;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  onerror: ((event: any) => void) | null;
  onend: (() => void) | null;
};

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type RecognitionCtor = new () => any;

export function getRecognitionCtor(): RecognitionCtor | null {
  if (typeof window === 'undefined') return null;
  const w = window as unknown as Record<string, unknown>;
  const ctor = (w.SpeechRecognition || w.webkitSpeechRecognition) as
    | RecognitionCtor
    | undefined;
  return ctor ?? null;
}

export function isVoiceSupported(): boolean {
  return getRecognitionCtor() !== null;
}

export class VoiceController {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  private recognition: any = null;
  private manualStop = false;
  private fatal = false;

  constructor(private cb: VoiceCallbacks) {}

  /** Starts recognition. Returns false when unsupported or failed to start. */
  start(): boolean {
    const Ctor = getRecognitionCtor();
    if (!Ctor) return false;
    try {
      const rec = new Ctor() as AnyRecognition;
      rec.lang = this.cb.lang;
      rec.continuous = true;
      rec.interimResults = true;
      rec.maxAlternatives = 1;
      rec.onresult = (event: unknown) => this.handleResult(event);
      rec.onerror = (event: unknown) => this.handleError(event);
      rec.onend = () => {
        if (this.manualStop || this.fatal) {
          this.cb.onEnd();
          return;
        }
        // Auto-restart for continuity (Chrome ends the session periodically).
        try {
          rec.start();
        } catch {
          /* already started — ignore */
        }
      };
      this.recognition = rec;
      this.manualStop = false;
      this.fatal = false;
      rec.start();
      return true;
    } catch {
      return false;
    }
  }

  /** Stops after the current utterance; triggers onEnd. */
  stop() {
    this.manualStop = true;
    try {
      this.recognition?.stop();
    } catch {
      /* ignore */
    }
  }

  /** Hard abort — used on unmount. */
  destroy() {
    this.manualStop = true;
    this.fatal = true;
    try {
      this.recognition?.abort();
    } catch {
      /* ignore */
    }
    this.recognition = null;
  }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  private handleResult(event: any) {
    let interim = '';
    const results = event?.results;
    if (!results || typeof results.length !== 'number') return;
    for (let i = event.resultIndex ?? 0; i < results.length; i++) {
      const res = results[i];
      const text: string = res?.[0]?.transcript ?? '';
      if (res?.isFinal) {
        const trimmed = text.trim();
        if (trimmed) this.cb.onFinal(trimmed);
      } else {
        interim += text;
      }
    }
    this.cb.onInterim(interim.trim());
  }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  private handleError(event: any) {
    const err: string = event?.error ?? '';
    switch (err) {
      case 'not-allowed':
      case 'service-not-allowed':
        this.fatal = true;
        this.cb.onError('not-allowed');
        break;
      case 'network':
        this.fatal = true;
        this.cb.onError('network');
        break;
      case 'no-speech':
      case 'aborted':
        // onend will auto-restart; nothing fatal.
        this.cb.onError('no-speech');
        break;
      default:
        this.cb.onError('unknown');
    }
  }
}
