import React, { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Award,
  CheckCircle2,
  Pause,
  Play,
  RotateCcw,
  Sparkles,
  Timer,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { AnimatedNumber, GpuProgressBar } from './LearningMotion';
import {
  animateCelebratePop,
  getMotionIntensity,
  setMotionIntensity,
  type MotionIntensity,
} from '../lib/motionSystem';

interface StudyMotivationCenterProps {
  currentIdx: number;
  slidesCount: number;
  bookmarkedSlides: number[];
  completedLabs: string[];
  masteredCardsCount?: number;
  quizBestPct?: number;
  activeSlideTitle?: string;
}

interface RankInfo {
  level: number;
  title: string;
  minXp: number;
}

const RANKS: RankInfo[] = [
  { level: 1, title: 'Deck Cadet', minXp: 0 },
  { level: 2, title: 'Container Apprentice', minXp: 120 },
  { level: 3, title: 'Image Builder', minXp: 280 },
  { level: 4, title: 'Harbor Engineer', minXp: 480 },
  { level: 5, title: 'Cluster Navigator', minXp: 720 },
  { level: 6, title: 'Fleet Architect', minXp: 1020 },
];

function getRankForXp(xp: number): { current: RankInfo; next: RankInfo | null; pct: number } {
  let idx = 0;
  for (let i = RANKS.length - 1; i >= 0; i--) {
    if (xp >= RANKS[i].minXp) {
      idx = i;
      break;
    }
  }
  const current = RANKS[idx];
  const next = RANKS[idx + 1] || null;
  if (!next) return { current, next: null, pct: 100 };
  const span = next.minXp - current.minXp;
  const pct = Math.min(100, Math.max(0, Math.round(((xp - current.minXp) / span) * 100)));
  return { current, next, pct };
}

interface ToastItem {
  id: number;
  title: string;
  subtitle: string;
}

export const StudyMotivationCenter: React.FC<StudyMotivationCenterProps> = ({
  currentIdx,
  slidesCount,
  bookmarkedSlides,
  completedLabs,
  masteredCardsCount = 0,
  quizBestPct = 0,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [visitedSlides, setVisitedSlides] = useState<number[]>(() => {
    try {
      const saved = localStorage.getItem('docker-visited-slides');
      return saved ? (JSON.parse(saved) as number[]) : [currentIdx];
    } catch {
      return [currentIdx];
    }
  });
  const [focusDuration, setFocusDuration] = useState(25 * 60);
  const [secondsLeft, setSecondsLeft] = useState(25 * 60);
  const [timerRunning, setTimerRunning] = useState(false);
  const [soundOn, setSoundOn] = useState(false);
  const [soundVolume, setSoundVolume] = useState(0.18);
  const [motionMode, setMotionMode] = useState<MotionIntensity>(() => getMotionIntensity());
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [levelUpBanner, setLevelUpBanner] = useState<RankInfo | null>(null);

  const audioCtxRef = useRef<AudioContext | null>(null);
  const gainNodeRef = useRef<GainNode | null>(null);
  const toastTimerIdsRef = useRef<number[]>([]);
  const toastSeqRef = useRef(0);
  const launcherRef = useRef<HTMLButtonElement | null>(null);
  const promoBadgeRef = useRef<HTMLDivElement | null>(null);

  // Track unique visited slides cleanly in state
  useEffect(() => {
    setVisitedSlides((prev) => {
      if (prev.includes(currentIdx)) return prev;
      const next = [...prev, currentIdx];
      try {
        localStorage.setItem('docker-visited-slides', JSON.stringify(next));
      } catch {
        // ignore storage errors
      }
      return next;
    });
  }, [currentIdx]);

  // Compute XP purely from real learner actions (prevents desync / double-counting)
  const xp =
    visitedSlides.length * 10 +
    completedLabs.length * 75 +
    bookmarkedSlides.length * 15 +
    masteredCardsCount * 10 +
    (quizBestPct >= 70 ? 120 : quizBestPct > 0 ? 40 : 0);

  const { current: rank, next: nextRank, pct: rankPct } = getRankForXp(xp);
  const prevLevelRef = useRef<number>(rank.level);

  // Helper to queue a bottom-left toast with the requested 2-second delay
  const queueDelayedToast = (title: string, subtitle: string) => {
    const showTimer = window.setTimeout(() => {
      toastSeqRef.current += 1;
      const id = toastSeqRef.current;
      setToasts((prev) => [...prev.slice(-2), { id, title, subtitle }]);

      const hideTimer = window.setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 4200);
      toastTimerIdsRef.current.push(hideTimer);
    }, 2000);
    toastTimerIdsRef.current.push(showTimer);
  };

  // Detect rank promotions cleanly
  useEffect(() => {
    if (rank.level > prevLevelRef.current) {
      setLevelUpBanner(rank);
      queueDelayedToast(`Promoted to Level ${rank.level}`, rank.title);
      try {
        const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        if (Ctx) {
          const ctx = new Ctx();
          const now = ctx.currentTime;
          [440, 554.37, 659.25].forEach((freq, i) => {
            const osc = ctx.createOscillator();
            const g = ctx.createGain();
            osc.type = 'sine';
            osc.frequency.setValueAtTime(freq, now + i * 0.08);
            g.gain.setValueAtTime(0.0001, now + i * 0.08);
            g.gain.exponentialRampToValueAtTime(0.05, now + i * 0.08 + 0.04);
            g.gain.exponentialRampToValueAtTime(0.0001, now + i * 0.08 + 0.65);
            osc.connect(g);
            g.connect(ctx.destination);
            osc.start(now + i * 0.08);
            osc.stop(now + i * 0.08 + 0.7);
          });
          window.setTimeout(() => ctx.close().catch(() => {}), 1400);
        }
      } catch {
        // ignore audio errors
      }
    }
    prevLevelRef.current = rank.level;
  }, [rank]);

  useEffect(() => {
    if (levelUpBanner && promoBadgeRef.current) {
      animateCelebratePop(promoBadgeRef.current);
    }
  }, [levelUpBanner]);

  // Trigger delayed toast when completing a lab
  const prevLabsCountRef = useRef(completedLabs.length);
  useEffect(() => {
    if (completedLabs.length > prevLabsCountRef.current) {
      animateCelebratePop(launcherRef.current);
      queueDelayedToast('Lab verified (+75 XP)', `${completedLabs.length} hands-on lab(s) complete`);
    }
    prevLabsCountRef.current = completedLabs.length;
  }, [completedLabs.length]);

  // Cleanup toast timers on unmount
  useEffect(() => {
    return () => {
      toastTimerIdsRef.current.forEach((id) => window.clearTimeout(id));
    };
  }, []);

  // Focus timer countdown
  useEffect(() => {
    if (!timerRunning) return;
    const id = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setTimerRunning(false);
          queueDelayedToast('Focus session complete', 'Take a short break before your next module.');
          return focusDuration;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [timerRunning, focusDuration]);

  // Gentle ocean-wave ambient noise via Web Audio filtered pink/brown noise
  useEffect(() => {
    if (!soundOn) {
      if (audioCtxRef.current) {
        audioCtxRef.current.close().catch(() => {});
        audioCtxRef.current = null;
        gainNodeRef.current = null;
      }
      return;
    }

    try {
      const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!Ctx) return;
      const ctx = new Ctx();
      const bufferSize = ctx.sampleRate * 2;
      const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      let lastOut = 0;
      for (let i = 0; i < bufferSize; i++) {
        const white = Math.random() * 2 - 1;
        data[i] = (lastOut + 0.02 * white) / 1.02;
        lastOut = data[i];
        data[i] *= 2.4;
      }

      const source = ctx.createBufferSource();
      source.buffer = buffer;
      source.loop = true;

      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 340;

      const gain = ctx.createGain();
      gain.gain.value = soundVolume;

      source.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      source.start();

      audioCtxRef.current = ctx;
      gainNodeRef.current = gain;
    } catch {
      setSoundOn(false);
    }

    return () => {
      if (audioCtxRef.current) {
        audioCtxRef.current.close().catch(() => {});
        audioCtxRef.current = null;
        gainNodeRef.current = null;
      }
    };
  }, [soundOn]);

  useEffect(() => {
    if (gainNodeRef.current) {
      gainNodeRef.current.gain.value = soundVolume;
    }
  }, [soundVolume]);

  const selectPreset = (minutes: number) => {
    setTimerRunning(false);
    setFocusDuration(minutes * 60);
    setSecondsLeft(minutes * 60);
  };

  const formatTime = (secs: number) => {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  const achievements = [
    { label: 'First 5 slides explored', done: visitedSlides.length >= 5 },
    { label: 'First hands-on lab done', done: completedLabs.length >= 1 },
    { label: '3+ slides bookmarked', done: bookmarkedSlides.length >= 3 },
    { label: '5+ flashcards mastered', done: masteredCardsCount >= 5 },
    { label: 'Quiz passed (70%+)', done: quizBestPct >= 70 },
  ];

  return (
    <>
      {/* Delayed bottom-left notifications */}
      <div className="fixed bottom-5 left-5 z-50 flex flex-col gap-2.5 pointer-events-none max-w-xs">
        <AnimatePresence>
          {toasts.map((toast) => (
            <motion.div
              key={toast.id}
              initial={{ opacity: 0, x: -24, y: 12 }}
              animate={{ opacity: 1, x: 0, y: 0 }}
              exit={{ opacity: 0, x: -24 }}
              transition={{ duration: 0.25 }}
              className="pointer-events-auto ocean-glass rounded-xl px-4 py-3 flex items-start gap-3 shadow-2xl"
            >
              <Sparkles className="w-4 h-4 text-sky-300 shrink-0 mt-0.5" />
              <div className="min-w-0">
                <div className="text-xs font-semibold text-white">{toast.title}</div>
                <div className="text-[11px] text-slate-300 mt-0.5">{toast.subtitle}</div>
              </div>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>

      {/* Collapsed floating launcher (bottom-right) */}
      <div className="fixed bottom-5 right-5 z-40">
        <AnimatePresence>
          {isOpen && (
            <motion.div
              initial={{ opacity: 0, y: 12, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 12, scale: 0.97 }}
              transition={{ duration: 0.18 }}
              className="mb-3 w-[320px] sm:w-[340px] ocean-glass rounded-2xl p-5 space-y-5"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="text-xs font-mono text-sky-300">Level {rank.level}</div>
                  <h4 className="text-base font-semibold text-white">{rank.title}</h4>
                </div>
                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  aria-label="Close study panel"
                  className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/5 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="space-y-1.5">
                <div className="flex justify-between text-xs text-slate-400 font-mono tabular-nums">
                  <span>
                    <AnimatedNumber value={xp} suffix=" XP" />
                  </span>
                  <span>{nextRank ? `Next: ${nextRank.minXp} XP` : 'Max Rank'}</span>
                </div>
                <GpuProgressBar
                  progress={rankPct}
                  trackClassName="h-1.5 rounded-full bg-slate-800 overflow-hidden"
                  barClassName="h-full w-full rounded-full bg-gradient-to-r from-[#2496ed] to-sky-300"
                />
              </div>

              {/* Focus timer */}
              <div className="rounded-xl bg-[#040b14]/65 border border-sky-200/12 p-3.5 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-slate-200 inline-flex items-center gap-1.5">
                    <Timer className="w-3.5 h-3.5 text-sky-300" />
                    Focus Timer
                  </span>
                  <div className="flex gap-1">
                    {[25, 15, 5].map((m) => (
                      <button
                        key={m}
                        type="button"
                        onClick={() => selectPreset(m)}
                        className={`px-2 py-0.5 rounded text-[11px] font-mono cursor-pointer transition-colors ${
                          focusDuration === m * 60
                            ? 'bg-[#2496ed] text-white'
                            : 'text-slate-400 hover:text-white'
                        }`}
                      >
                        {m}m
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex items-center justify-between">
                  <span className="text-2xl font-mono font-semibold text-white tabular-nums">
                    {formatTime(secondsLeft)}
                  </span>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setTimerRunning((r) => !r)}
                      aria-label={timerRunning ? 'Pause timer' : 'Start timer'}
                      className="p-2 rounded-lg bg-[#2496ed] hover:bg-[#1d85d6] text-white transition-colors cursor-pointer"
                    >
                      {timerRunning ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setTimerRunning(false);
                        setSecondsLeft(focusDuration);
                      }}
                      aria-label="Reset timer"
                      className="p-2 rounded-lg bg-white/5 hover:bg-white/10 text-slate-300 transition-colors cursor-pointer"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>

              {/* Ocean wave ambience */}
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setSoundOn((s) => !s)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium inline-flex items-center gap-1.5 border transition-colors cursor-pointer whitespace-nowrap ${
                    soundOn
                      ? 'bg-[#0c2744] border-sky-400/40 text-sky-200'
                      : 'bg-[#040b14]/60 border-sky-200/12 text-slate-300 hover:text-white'
                  }`}
                >
                  {soundOn ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
                  Ocean Ambience
                </button>
                {soundOn && (
                  <input
                    type="range"
                    min={0.02}
                    max={0.4}
                    step={0.02}
                    value={soundVolume}
                    onChange={(e) => setSoundVolume(Number(e.target.value))}
                    aria-label="Ambience volume"
                    className="ocean-range flex-1"
                  />
                )}
              </div>

              {/* Motion intensity control */}
              <div className="space-y-2 pt-2 border-t border-white/10">
                <div className="text-xs text-slate-400">Animation Intensity</div>
                <div className="grid grid-cols-3 gap-1 p-1 rounded-lg bg-[#040b14]/75 border border-sky-200/10">
                  {(['full', 'subtle', 'minimal'] as MotionIntensity[]).map((mode) => (
                    <button
                      key={mode}
                      type="button"
                      onClick={() => {
                        setMotionMode(mode);
                        setMotionIntensity(mode);
                      }}
                      className={`py-1 rounded-md text-xs font-medium capitalize transition-colors cursor-pointer ${
                        motionMode === mode
                          ? 'bg-[#2496ed] text-white'
                          : 'text-slate-400 hover:text-white'
                      }`}
                    >
                      {mode}
                    </button>
                  ))}
                </div>
              </div>

              {/* Milestones */}
              <div className="space-y-1.5 pt-2 border-t border-white/10">
                <div className="text-xs text-slate-400 mb-2 tabular-nums">
                  Progress: {visitedSlides.length}/{slidesCount} slides viewed
                </div>
                {achievements.map((a) => (
                  <div
                    key={a.label}
                    className={`flex items-center gap-2 text-xs ${
                      a.done ? 'text-emerald-300' : 'text-slate-500'
                    }`}
                  >
                    <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                    <span>{a.label}</span>
                  </div>
                ))}
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        <button
          ref={launcherRef}
          type="button"
          onClick={() => setIsOpen((o) => !o)}
          className="ocean-glass rounded-full px-4 py-2.5 flex items-center gap-2.5 text-xs font-medium text-white hover:border-sky-300/40 transition-colors cursor-pointer ml-auto will-change-transform"
        >
          <Award className="w-4 h-4 text-sky-300" />
          <span className="tabular-nums">Lvl {rank.level}</span>
          <span className="text-slate-400">
            <AnimatedNumber value={xp} suffix=" XP" />
          </span>
        </button>
      </div>

      {/* Rank promotion modal */}
      <AnimatePresence>
        {levelUpBanner && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setLevelUpBanner(null)}
            className="fixed inset-0 bg-[#02070f]/70 backdrop-blur-sm z-50 flex items-center justify-center p-4"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.94, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.94, y: 12 }}
              onClick={(e) => e.stopPropagation()}
              className="ocean-glass rounded-2xl p-7 max-w-sm w-full text-center space-y-4"
            >
              <div
                ref={promoBadgeRef}
                className="w-14 h-14 rounded-2xl bg-sky-500/15 border border-sky-300/35 flex items-center justify-center mx-auto will-change-transform"
              >
                <Award className="w-7 h-7 text-sky-300" />
              </div>
              <div className="text-xs font-mono text-sky-300">Rank Promotion</div>
              <h3 className="text-2xl font-semibold text-white">
                Level {levelUpBanner.level} · {levelUpBanner.title}
              </h3>
              <p className="text-sm text-slate-300">
                Keep exploring labs, flashcards, and architecture notes to unlock the next rank.
              </p>
              <button
                type="button"
                onClick={() => setLevelUpBanner(null)}
                className="cta-cerulean px-5 py-2 rounded-lg text-sm font-medium text-white cursor-pointer"
              >
                Continue Learning
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
};
