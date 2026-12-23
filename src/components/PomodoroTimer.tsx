import React, { useEffect, useState } from 'react';
import { Coffee, Pause, Play, RotateCcw, Timer } from 'lucide-react';

interface PomodoroTimerProps {
  focusMinutes?: number;
  breakMinutes?: number;
}

export const PomodoroTimer: React.FC<PomodoroTimerProps> = ({
  focusMinutes = 25,
  breakMinutes = 5,
}) => {
  const [mode, setMode] = useState<'focus' | 'break'>('focus');
  const [secondsLeft, setSecondsLeft] = useState(focusMinutes * 60);
  const [running, setRunning] = useState(false);

  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setRunning(false);
          const nextMode = mode === 'focus' ? 'break' : 'focus';
          setMode(nextMode);
          return (nextMode === 'focus' ? focusMinutes : breakMinutes) * 60;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [running, mode, focusMinutes, breakMinutes]);

  const mins = String(Math.floor(secondsLeft / 60)).padStart(2, '0');
  const secs = String(secondsLeft % 60).padStart(2, '0');

  const toggleMode = () => {
    const next = mode === 'focus' ? 'break' : 'focus';
    setMode(next);
    setRunning(false);
    setSecondsLeft((next === 'focus' ? focusMinutes : breakMinutes) * 60);
  };

  const reset = () => {
    setRunning(false);
    setSecondsLeft((mode === 'focus' ? focusMinutes : breakMinutes) * 60);
  };

  return (
    <div
      className={`flex items-center gap-1 rounded-lg border px-2 py-1 text-xs transition-colors ${
        running
          ? mode === 'focus'
            ? 'border-amber-500/40 bg-amber-500/10 text-amber-400'
            : 'border-emerald-500/40 bg-emerald-500/10 text-emerald-400'
          : 'border-[var(--lumen-border)] bg-[var(--lumen-surface-elevated)] text-[var(--lumen-text-muted)]'
      }`}
      title="CS Study Pomodoro Timer"
    >
      <button
        type="button"
        onClick={toggleMode}
        title={mode === 'focus' ? 'Switch to 5m Break' : 'Switch to 25m Focus'}
        className="hover:text-[var(--lumen-text)]"
      >
        {mode === 'focus' ? <Timer className="h-3.5 w-3.5" /> : <Coffee className="h-3.5 w-3.5" />}
      </button>

      <span className="min-w-[42px] text-center font-mono text-[11px] font-semibold">
        {mins}:{secs}
      </span>

      <button
        type="button"
        onClick={() => setRunning((r) => !r)}
        title={running ? 'Pause study timer' : 'Start study timer'}
        className="rounded p-0.5 hover:bg-black/15 hover:text-[var(--lumen-text)]"
      >
        {running ? <Pause className="h-3 w-3" /> : <Play className="h-3 w-3" />}
      </button>

      <button
        type="button"
        onClick={reset}
        title="Reset timer"
        className="rounded p-0.5 hover:bg-black/15 hover:text-[var(--lumen-text)]"
      >
        <RotateCcw className="h-3 w-3" />
      </button>
    </div>
  );
};
