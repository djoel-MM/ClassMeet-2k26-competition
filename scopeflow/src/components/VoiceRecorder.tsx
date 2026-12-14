'use client';

import React, { useEffect, useRef, useState } from 'react';
import { VoiceController, isVoiceSupported } from '@/lib/speech';

type RecStatus =
  | 'idle'
  | 'recording'
  | 'processing'
  | 'done'
  | 'denied'
  | 'unsupported'
  | 'network';

interface Props {
  /** Current answer text (from the store). */
  value: string;
  onChange: (next: string) => void;
}

const WAVE_BARS = [
  'h-3', 'h-5', 'h-7', 'h-4', 'h-6',
  'h-8', 'h-5', 'h-3', 'h-6', 'h-4',
];
const WAVE_DELAYS = [
  0, 120, 240, 360, 180, 60, 300, 420, 150, 270,
];

function formatTime(sec: number): string {
  const m = String(Math.floor(sec / 60)).padStart(2, '0');
  const s = String(sec % 60).padStart(2, '0');
  return `${m}:${s}`;
}

export default function VoiceRecorder({ value, onChange }: Props) {
  const [status, setStatus] = useState<RecStatus>('idle');
  const [duration, setDuration] = useState(0);
  const [interim, setInterim] = useState('');
  const [supported, setSupported] = useState(true);

  const controllerRef = useRef<VoiceController | null>(null);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const finalCountRef = useRef(0);
  const valueRef = useRef(value);
  const onChangeRef = useRef(onChange);
  const langRef = useRef('en-US');

  useEffect(() => {
    valueRef.current = value;
  }, [value]);
  useEffect(() => {
    onChangeRef.current = onChange;
  }, [onChange]);

  useEffect(() => {
    if (typeof navigator !== 'undefined' && navigator.language) {
      langRef.current = navigator.language;
    }
    setSupported(isVoiceSupported());
  }, []);

  /* Stop everything when the card unmounts mid-recording. */
  useEffect(
    () => () => {
      controllerRef.current?.destroy();
      if (timerRef.current) clearInterval(timerRef.current);
    },
    [],
  );

  function stopTimer() {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
  }

  function handleFinal(delta: string) {
    finalCountRef.current += 1;
    const current = valueRef.current;
    const merged = current.trim()
      ? `${current.trimEnd()} ${delta}`
      : delta;
    onChangeRef.current(merged);
  }

  function startRecording() {
    finalCountRef.current = 0;
    setInterim('');

    const controller = new VoiceController({
      lang: langRef.current,
      onFinal: handleFinal,
      onInterim: (t) => setInterim(t),
      onError: (kind) => {
        if (kind === 'not-allowed') {
          setStatus('denied');
          stopTimer();
        } else if (kind === 'network') {
          setStatus('network');
          stopTimer();
        }
        // 'no-speech' / 'unknown': controller auto-restarts, keep recording.
      },
      onEnd: () => {
        /* status transitions handled by stopRecording / onError */
      },
    });

    controllerRef.current = controller;
    const ok = controller.start();
    if (!ok) {
      setStatus('unsupported');
      return;
    }
    setStatus('recording');
    setDuration(0);
    timerRef.current = setInterval(() => setDuration((d) => d + 1), 1000);
  }

  function stopRecording() {
    controllerRef.current?.stop();
    controllerRef.current = null;
    stopTimer();
    setInterim('');
    setStatus('processing');
    setTimeout(() => {
      setStatus(finalCountRef.current > 0 ? 'done' : 'idle');
    }, 450);
  }

  function toggle() {
    if (status === 'recording') {
      stopRecording();
    } else {
      startRecording();
    }
  }

  const isRecording = status === 'recording';

  const statusText = () => {
    switch (status) {
      case 'recording':
        return interim ? `“${interim}”` : 'Recording audio...';
      case 'processing':
        return 'Processing transcription...';
      case 'done':
        return 'Transcription complete';
      case 'denied':
      case 'network':
      case 'unsupported':
        return 'Microphone unavailable';
      default:
        return 'Ready to record';
    }
  };

  const dotClass = () => {
    switch (status) {
      case 'recording':
        return 'bg-light-error dark:bg-dark-error';
      case 'processing':
        return 'bg-light-warning dark:bg-dark-warning';
      case 'done':
        return 'bg-light-success dark:bg-dark-success';
      case 'denied':
      case 'network':
      case 'unsupported':
        return 'bg-light-warning dark:bg-dark-warning';
      default:
        return 'bg-light-outline dark:bg-dark-outline';
    }
  };

  const showBanner =
    status === 'denied' || status === 'network' || status === 'unsupported';

  const banner = () => {
    if (status === 'denied') {
      return {
        icon: 'mic_off',
        title: 'Microphone permission denied',
        body: 'Enable mic access in your browser settings, or continue typing your answer directly below.',
        retry: true,
      };
    }
    if (status === 'network') {
      return {
        icon: 'cloud_off',
        title: 'Transcription service unreachable',
        body: 'Check your connection and retry, or continue typing your answer below.',
        retry: true,
      };
    }
    return {
      icon: 'mic_off',
      title: 'Voice input not supported',
      body: "This browser doesn't support the Web Speech API. Continue typing your answer below.",
      retry: false,
    };
  };

  return (
    <div className="flex flex-col gap-gutter-lg">
      {/* Error / permission banner */}
      {showBanner && (
        <div className="flex items-start justify-between gap-gutter-md p-gutter-md rounded bg-light-warning-container dark:bg-dark-warning-container text-light-on-warning-container dark:text-dark-on-warning-container">
          <div className="flex items-start gap-gutter-sm">
            <span
              className="material-symbols-outlined text-[18px] mt-0.5 shrink-0"
              aria-hidden="true"
            >
              {banner().icon}
            </span>
            <div className="flex flex-col gap-0.5">
              <span className="font-label text-label-lg">
                {banner().title}
              </span>
              <span className="font-body text-body-sm">{banner().body}</span>
            </div>
          </div>
          {banner().retry && (
            <button
              type="button"
              onClick={() => {
                setStatus('idle');
                startRecording();
              }}
              className="shrink-0 font-label text-label-sm underline hover:opacity-80"
            >
              Retry
            </button>
          )}
        </div>
      )}

      {/* Voice recording console */}
      <div className="bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-md p-gutter-lg flex flex-col sm:flex-row items-center justify-between gap-gutter-lg">
        <div className="flex items-center gap-gutter-lg w-full sm:w-auto">
          <button
            type="button"
            onClick={toggle}
            disabled={!supported && status !== 'recording'}
            aria-label={isRecording ? 'Stop voice recording' : 'Start voice recording'}
            className={`w-14 h-14 rounded-full flex items-center justify-center shrink-0 hover:opacity-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary focus-visible:ring-offset-2 disabled:opacity-45 disabled:cursor-not-allowed transition-colors duration-state-change ${
              isRecording
                ? 'bg-light-error dark:bg-dark-error text-light-on-primary dark:text-dark-on-primary'
                : 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
            }`}
          >
            <span className="material-symbols-outlined text-[24px]" aria-hidden="true">
              {isRecording ? 'stop' : 'mic'}
            </span>
          </button>
          <div className="flex flex-col gap-0.5 min-w-0">
            <div className="flex items-center gap-gutter-sm">
              <span
                className={`w-2 h-2 rounded-full shrink-0 ${dotClass()}`}
                aria-hidden="true"
              />
              <span className="font-label text-label-lg text-light-on-surface dark:text-dark-on-surface truncate">
                {statusText()}
              </span>
            </div>
            <span className="font-mono text-mono-md text-light-secondary dark:text-dark-on-surface-variant tabular-nums">
              {formatTime(duration)}
            </span>
          </div>
        </div>

        {/* Audio waveform visualization */}
        <div className="flex items-center justify-end w-full sm:w-auto">
          <div
            className={`flex items-center gap-1 h-8 px-gutter-sm ${
              isRecording ? '' : 'wave-paused'
            }`}
            aria-hidden="true"
          >
            {WAVE_BARS.map((h, i) => (
              <span
                key={i}
                className={`wave-bar w-1 ${h} rounded-full ${
                  isRecording
                    ? 'bg-light-error dark:bg-dark-error'
                    : 'bg-light-primary dark:bg-dark-primary'
                }`}
                style={{ animationDelay: `${WAVE_DELAYS[i]}ms` }}
              />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
