import React, { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Award,
  Check,
  CheckCircle2,
  ChevronRight,
  Download,
  Flame,
  RotateCcw,
  X,
  XCircle,
} from 'lucide-react';
import { QuizDetail } from '../types';
import { AnimatedNumber, GpuProgressBar } from './LearningMotion';
import { animateCelebratePop, animateGentleShake, animateSuccessPulse } from '../lib/motionSystem';

interface QuizWidgetProps {
  quizDetails: QuizDetail;
  onQuizComplete?: (score: number, total: number) => void;
}

export const QuizWidget: React.FC<QuizWidgetProps> = ({ quizDetails, onQuizComplete }) => {
  const total = quizDetails.questions.length;
  const [currentIdx, setCurrentIdx] = useState(0);
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [isAnswered, setIsAnswered] = useState(false);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [bestStreak, setBestStreak] = useState(0);
  const [finished, setFinished] = useState(false);
  const [credentialId, setCredentialId] = useState('');
  const [learnerName, setLearnerName] = useState('Docker Engineer');
  const [userAnswers, setUserAnswers] = useState<(number | null)[]>(() =>
    new Array(total).fill(null)
  );
  const [showReview, setShowReview] = useState(false);

  const activeQuestion = quizDetails.questions[currentIdx];
  const progressPct = total ? Math.round(((currentIdx + (isAnswered ? 1 : 0)) / total) * 100) : 0;
  const optionRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const badgeRef = useRef<HTMLDivElement | null>(null);
  const streakRef = useRef<HTMLSpanElement | null>(null);

  useEffect(() => {
    if (finished && badgeRef.current) {
      animateCelebratePop(badgeRef.current);
    }
  }, [finished]);

  const handleSubmitAnswer = () => {
    if (selectedOption === null || isAnswered) return;
    setIsAnswered(true);

    const updatedAnswers = [...userAnswers];
    updatedAnswers[currentIdx] = selectedOption;
    setUserAnswers(updatedAnswers);

    const targetEl = optionRefs.current[selectedOption];
    if (selectedOption === activeQuestion.correctAnswerIndex) {
      setScore((s) => s + 1);
      setStreak((st) => {
        const next = st + 1;
        setBestStreak((bs) => Math.max(bs, next));
        return next;
      });
      animateSuccessPulse(targetEl);
      if (streakRef.current) animateSuccessPulse(streakRef.current);
    } else {
      setStreak(0);
      animateGentleShake(targetEl);
    }
  };

  const handleNext = () => {
    if (currentIdx < total - 1) {
      setCurrentIdx((i) => i + 1);
      setSelectedOption(null);
      setIsAnswered(false);
    } else {
      const code = `DKR-${Math.floor(100000 + Math.random() * 900000)}`;
      setCredentialId(code);
      setFinished(true);
      onQuizComplete?.(score, total);
    }
  };

  const handleRestart = () => {
    setCurrentIdx(0);
    setSelectedOption(null);
    setIsAnswered(false);
    setScore(0);
    setStreak(0);
    setBestStreak(0);
    setFinished(false);
    setShowReview(false);
    setCredentialId('');
    setUserAnswers(new Array(total).fill(null));
  };

  const downloadCertificate = () => {
    const canvas = document.createElement('canvas');
    canvas.width = 1280;
    canvas.height = 760;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const grad = ctx.createLinearGradient(0, 0, 1280, 760);
    grad.addColorStop(0, '#040b14');
    grad.addColorStop(0.5, '#071b33');
    grad.addColorStop(1, '#040b14');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 1280, 760);

    ctx.strokeStyle = 'rgba(56, 189, 248, 0.35)';
    ctx.lineWidth = 3;
    ctx.strokeRect(48, 48, 1184, 664);

    ctx.strokeStyle = 'rgba(148, 210, 255, 0.14)';
    ctx.lineWidth = 1;
    ctx.strokeRect(64, 64, 1152, 632);

    ctx.fillStyle = '#38bdf8';
    ctx.font = '600 18px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('DOCKER MASTERCLASS · COMPLETION RECORD', 640, 165);

    ctx.fillStyle = '#ffffff';
    ctx.font = '700 52px sans-serif';
    ctx.fillText('Certificate of Mastery', 640, 250);

    ctx.fillStyle = '#94a3b8';
    ctx.font = '400 22px sans-serif';
    ctx.fillText('Presented to', 640, 330);

    ctx.fillStyle = '#e0f2fe';
    ctx.font = '700 44px sans-serif';
    ctx.fillText(learnerName.trim() || 'Docker Engineer', 640, 398);

    ctx.fillStyle = '#94a3b8';
    ctx.font = '400 22px sans-serif';
    const pct = Math.round((score / total) * 100);
    ctx.fillText(
      `For completing the ${quizDetails.title} with a score of ${score}/${total} (${pct}%)`,
      640,
      472
    );

    ctx.fillStyle = '#38bdf8';
    ctx.font = '600 18px monospace';
    ctx.fillText(`Credential ID: ${credentialId}`, 640, 560);

    ctx.fillStyle = '#64748b';
    ctx.font = '400 16px sans-serif';
    ctx.fillText(new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' }), 640, 608);

    const link = document.createElement('a');
    link.download = `docker-masterclass-${credentialId.toLowerCase()}.png`;
    link.href = canvas.toDataURL('image/png');
    link.click();
  };

  // Keyboard shortcuts: 1-4 to select option, Enter to submit/advance
  useEffect(() => {
    if (finished) return;
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return;

      if (['1', '2', '3', '4'].includes(e.key) && !isAnswered) {
        const idx = Number(e.key) - 1;
        if (idx >= 0 && idx < activeQuestion.options.length) {
          setSelectedOption(idx);
        }
      } else if (e.key === 'Enter') {
        if (!isAnswered && selectedOption !== null) {
          e.preventDefault();
          handleSubmitAnswer();
        } else if (isAnswered) {
          e.preventDefault();
          handleNext();
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  if (finished) {
    const pct = Math.round((score / total) * 100);
    const passed = pct >= 70;

    return (
      <div className="ocean-glass rounded-2xl p-6 sm:p-8 space-y-6">
        <div className="text-center max-w-xl mx-auto space-y-4">
          <div
            ref={badgeRef}
            className="w-14 h-14 rounded-2xl bg-sky-500/15 border border-sky-300/30 flex items-center justify-center mx-auto will-change-transform"
          >
            <Award className={`w-7 h-7 ${passed ? 'text-emerald-300' : 'text-amber-300'}`} />
          </div>
          <div className="space-y-1.5">
            <h4 className="text-2xl font-semibold text-white">
              {passed ? 'Assessment Passed' : 'Good Practice Run'}
            </h4>
            <p className="text-sm text-slate-300">
              You scored <strong className="text-white tabular-nums">{score}/{total}</strong>{' '}
              (<span className="font-mono text-sky-300"><AnimatedNumber value={pct} suffix="%" /></span>) with a best
              streak of <span className="font-mono text-amber-300"><AnimatedNumber value={bestStreak} /></span>.
            </p>
          </div>

          <div className="grid grid-cols-3 gap-3 pt-2">
            <div className="rounded-xl bg-[#040b14]/70 border border-sky-200/12 p-3">
              <div className="text-xs text-slate-400">Score</div>
              <div className="text-lg font-mono font-semibold text-white mt-0.5">
                <AnimatedNumber value={pct} suffix="%" />
              </div>
            </div>
            <div className="rounded-xl bg-[#040b14]/70 border border-sky-200/12 p-3">
              <div className="text-xs text-slate-400">Best Streak</div>
              <div className="text-lg font-mono font-semibold text-amber-300 mt-0.5">
                <AnimatedNumber value={bestStreak} />
              </div>
            </div>
            <div className="rounded-xl bg-[#040b14]/70 border border-sky-200/12 p-3">
              <div className="text-xs text-slate-400">Credential</div>
              <div className="text-sm font-mono font-semibold text-sky-300 tabular-nums mt-1 truncate">
                {credentialId}
              </div>
            </div>
          </div>

          {passed && (
            <div className="rounded-xl bg-[#040b14]/70 border border-sky-200/12 p-4 flex flex-col sm:flex-row gap-3 items-center">
              <input
                type="text"
                value={learnerName}
                onChange={(e) => setLearnerName(e.target.value)}
                placeholder="Name on certificate"
                className="flex-1 w-full bg-[#071627] border border-sky-200/15 rounded-lg px-3 py-2 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-sky-400"
              />
              <button
                type="button"
                onClick={downloadCertificate}
                className="cta-cerulean px-4 py-2 rounded-lg text-sm font-medium text-white inline-flex items-center gap-2 whitespace-nowrap cursor-pointer"
              >
                <Download className="w-4 h-4" />
                Download PNG
              </button>
            </div>
          )}

          <div className="flex flex-wrap justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => setShowReview((r) => !r)}
              className="px-4 py-2 rounded-lg text-sm font-medium bg-[#082038] border border-sky-200/15 text-slate-200 hover:border-sky-300/40 transition-colors cursor-pointer"
            >
              {showReview ? 'Hide Breakdown' : 'Review Answers'}
            </button>
            <button
              type="button"
              onClick={handleRestart}
              className="px-4 py-2 rounded-lg text-sm font-medium bg-[#040b14]/70 border border-sky-200/15 text-slate-300 hover:text-white inline-flex items-center gap-2 transition-colors cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              Retake Quiz
            </button>
          </div>
        </div>

        <AnimatePresence>
          {showReview && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="overflow-hidden"
            >
              <div className="pt-4 border-t border-white/10 space-y-3">
                {quizDetails.questions.map((q, idx) => {
                  const picked = userAnswers[idx];
                  const correct = picked === q.correctAnswerIndex;
                  return (
                    <div
                      key={q.question}
                      className={`rounded-xl p-4 border text-sm space-y-1.5 ${
                        correct
                          ? 'bg-emerald-950/15 border-emerald-400/25'
                          : 'bg-amber-950/15 border-amber-400/25'
                      }`}
                    >
                      <div className="flex items-start gap-2.5">
                        {correct ? (
                          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                        ) : (
                          <XCircle className="w-4 h-4 text-amber-300 shrink-0 mt-0.5" />
                        )}
                        <div className="space-y-1">
                          <div className="font-medium text-white">
                            {idx + 1}. {q.question}
                          </div>
                          <div className="text-xs text-slate-300">
                            Correct answer:{' '}
                            <span className="text-emerald-300 font-medium">
                              {q.options[q.correctAnswerIndex]}
                            </span>
                            {!correct && picked !== null && (
                              <span className="text-amber-200 ml-2">
                                (You chose: {q.options[picked]})
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-slate-400 leading-relaxed">{q.explanation}</p>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    );
  }

  return (
    <div className="ocean-glass rounded-2xl p-6 sm:p-8 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="text-xs font-mono text-sky-300 tabular-nums">
            Question {currentIdx + 1} of {total}
          </div>
          <h4 className="text-base font-semibold text-white">{quizDetails.title}</h4>
        </div>

        <div className="flex items-center gap-4 text-xs font-mono tabular-nums">
          <span className="text-slate-300">
            Score: <strong className="text-white"><AnimatedNumber value={score} /></strong>
          </span>
          {streak > 0 && (
            <span ref={streakRef} className="inline-flex items-center gap-1 text-amber-300 will-change-transform">
              <Flame className="w-3.5 h-3.5" />
              {streak} streak
            </span>
          )}
        </div>
      </div>

      <GpuProgressBar
        progress={progressPct}
        trackClassName="h-1.5 rounded-full bg-slate-800/90 overflow-hidden"
        barClassName="h-full w-full rounded-full bg-gradient-to-r from-[#2496ed] to-sky-300"
      />

      <AnimatePresence mode="wait">
        <motion.div
          key={currentIdx}
          initial={{ opacity: 0, x: 14 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: -14 }}
          transition={{ duration: 0.2 }}
          className="space-y-5"
        >
          <p className="text-lg font-medium text-white leading-snug text-balance">
            {activeQuestion.question}
          </p>

          <div className="space-y-2.5">
            {activeQuestion.options.map((opt, idx) => {
              const isSelected = selectedOption === idx;
              const isCorrectOption = idx === activeQuestion.correctAnswerIndex;
              let style =
                'bg-[#051221]/75 border-sky-200/12 text-slate-200 hover:border-sky-300/40';

              if (isAnswered) {
                if (isCorrectOption) {
                  style = 'bg-emerald-950/35 border-emerald-400/55 text-emerald-100';
                } else if (isSelected) {
                  style = 'bg-amber-950/30 border-amber-400/55 text-amber-100';
                } else {
                  style = 'bg-[#040b14]/45 border-white/5 text-slate-500';
                }
              } else if (isSelected) {
                style = 'bg-[#0c2744] border-sky-400/60 text-white';
              }

              return (
                <button
                  key={opt}
                  ref={(el) => {
                    optionRefs.current[idx] = el;
                  }}
                  type="button"
                  disabled={isAnswered}
                  onClick={() => setSelectedOption(idx)}
                  className={`w-full text-left px-4 py-3.5 rounded-xl border transition-colors flex items-center justify-between gap-3 cursor-pointer disabled:cursor-default will-change-transform ${style}`}
                >
                  <span className="flex items-center gap-3 text-sm">
                    <span className="w-6 h-6 rounded-md bg-white/5 border border-white/10 flex items-center justify-center text-xs font-mono text-slate-300 shrink-0 tabular-nums">
                      {idx + 1}
                    </span>
                    <span>{opt}</span>
                  </span>
                  {isAnswered && isCorrectOption && (
                    <Check className="w-4 h-4 text-emerald-400 shrink-0" />
                  )}
                  {isAnswered && isSelected && !isCorrectOption && (
                    <X className="w-4 h-4 text-amber-300 shrink-0" />
                  )}
                </button>
              );
            })}
          </div>

          {isAnswered && (
            <motion.div
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              className="rounded-xl bg-[#040b14]/75 border border-sky-200/12 p-4 text-sm text-slate-300 leading-relaxed"
            >
              <span className="text-sky-300 font-medium mr-1.5">Explanation:</span>
              {activeQuestion.explanation}
            </motion.div>
          )}
        </motion.div>
      </AnimatePresence>

      <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-white/10">
        <span className="text-xs text-slate-400">
          Press <kbd className="px-1.5 py-0.5 rounded bg-white/5 text-slate-300">1–4</kbd> to
          select, <kbd className="px-1.5 py-0.5 rounded bg-white/5 text-slate-300">Enter</kbd> to
          confirm.
        </span>

        {!isAnswered ? (
          <button
            type="button"
            disabled={selectedOption === null}
            onClick={handleSubmitAnswer}
            className="cta-cerulean px-5 py-2.5 rounded-lg text-sm font-medium text-white disabled:opacity-40 cursor-pointer"
          >
            Check Answer
          </button>
        ) : (
          <button
            type="button"
            onClick={handleNext}
            className="cta-cerulean px-5 py-2.5 rounded-lg text-sm font-medium text-white inline-flex items-center gap-1.5 cursor-pointer"
          >
            {currentIdx < total - 1 ? 'Next Question' : 'View Results'}
            <ChevronRight className="w-4 h-4" />
          </button>
        )}
      </div>
    </div>
  );
};
