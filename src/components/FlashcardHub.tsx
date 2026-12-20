import React, { useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'motion/react';
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  RotateCw,
  Shuffle,
  X,
} from 'lucide-react';
import { slides } from '../slidesData';
import { GpuProgressBar } from './LearningMotion';
import { animateCardFlip, animateSuccessPulse } from '../lib/motionSystem';

interface FlashcardHubProps {
  masteredIds: number[];
  onToggleMastery: (slideId: number, mastered: boolean) => void;
  onClose: () => void;
}

type DeckFilter = 'all' | 'learning' | 'mastered';

export const FlashcardHub: React.FC<FlashcardHubProps> = ({
  masteredIds,
  onToggleMastery,
  onClose,
}) => {
  const allCards = useMemo(() => slides.filter((s) => Boolean(s.analogy)), []);
  const [filter, setFilter] = useState<DeckFilter>('all');
  const [cardIdx, setCardIdx] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);
  const [orderSeed, setOrderSeed] = useState(0);
  const cardRef = useRef<HTMLDivElement | null>(null);

  const deck = useMemo(() => {
    const filtered = allCards.filter((s) => {
      const done = masteredIds.includes(s.id);
      if (filter === 'learning') return !done;
      if (filter === 'mastered') return done;
      return true;
    });
    if (orderSeed === 0) return filtered;
    return [...filtered].sort((a, b) => ((a.id * (orderSeed + 3)) % 17) - ((b.id * (orderSeed + 3)) % 17));
  }, [allCards, filter, masteredIds, orderSeed]);

  const safeIdx = deck.length ? Math.min(cardIdx, deck.length - 1) : 0;
  const activeCard = deck[safeIdx];
  const masteredPct = allCards.length
    ? Math.round((masteredIds.length / allCards.length) * 100)
    : 0;

  useEffect(() => {
    if (cardRef.current) {
      animateCardFlip(cardRef.current, isFlipped);
    }
  }, [isFlipped, safeIdx]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      else if (e.key === ' ' || e.key.toLowerCase() === 'f') {
        e.preventDefault();
        setIsFlipped((v) => !v);
      } else if (e.key === 'ArrowRight' && deck.length > 0) {
        setIsFlipped(false);
        setCardIdx((i) => (i + 1) % deck.length);
      } else if (e.key === 'ArrowLeft' && deck.length > 0) {
        setIsFlipped(false);
        setCardIdx((i) => (i - 1 + deck.length) % deck.length);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [deck.length, onClose]);

  const handleAssess = (mastered: boolean) => {
    if (!activeCard) return;
    if (mastered) animateSuccessPulse(cardRef.current);
    onToggleMastery(activeCard.id, mastered);
    setIsFlipped(false);
    if (deck.length > 1) {
      setCardIdx((i) => (i + 1) % deck.length);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      onClick={onClose}
      className="fixed inset-0 bg-[#02070f]/80 backdrop-blur-md z-50 flex items-center justify-center p-4"
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.96, y: 10 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.96, y: 10 }}
        transition={{ duration: 0.2 }}
        onClick={(e) => e.stopPropagation()}
        className="ocean-glass rounded-2xl w-full max-w-2xl p-5 sm:p-7 space-y-5"
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="text-xs font-mono text-sky-300 tabular-nums">
              Spaced Review · {masteredIds.length}/{allCards.length} mastered
            </div>
            <h3 className="text-xl font-semibold text-white mt-0.5">Flashcard Review Hub</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close flashcard hub"
            className="p-1.5 rounded-lg text-slate-400 hover:text-white cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <GpuProgressBar
          progress={masteredPct}
          trackClassName="h-1.5 rounded-full bg-slate-800/85 overflow-hidden"
          barClassName="h-full w-full rounded-full bg-gradient-to-r from-[#2496ed] to-emerald-400"
        />

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex rounded-lg p-1 bg-[#040b14]/75 border border-sky-200/12 gap-1">
            {(['all', 'learning', 'mastered'] as DeckFilter[]).map((key) => (
              <button
                key={key}
                type="button"
                onClick={() => {
                  setFilter(key);
                  setCardIdx(0);
                  setIsFlipped(false);
                }}
                className={`px-3 py-1 rounded-md text-xs font-medium capitalize transition-colors cursor-pointer ${
                  filter === key ? 'bg-[#2496ed] text-white' : 'text-slate-400 hover:text-white'
                }`}
              >
                {key}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => {
              setOrderSeed((s) => s + 1);
              setCardIdx(0);
              setIsFlipped(false);
            }}
            className="px-3 py-1.5 rounded-lg text-xs text-slate-300 hover:text-white bg-white/5 inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Shuffle className="w-3.5 h-3.5" />
            Shuffle
          </button>
        </div>

        {activeCard && activeCard.analogy ? (
          <>
            <div className="perspective-1200">
              <div
                ref={cardRef}
                role="button"
                tabIndex={0}
                onClick={() => setIsFlipped((v) => !v)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    setIsFlipped((v) => !v);
                  }
                }}
                className="relative w-full min-h-[240px] preserve-3d cursor-pointer will-change-transform"
              >
                <div className="absolute inset-0 backface-hidden ocean-card rounded-2xl p-6 sm:p-8 flex flex-col items-center justify-center text-center gap-3">
                  <span className="text-xs font-mono text-sky-300 tabular-nums">
                    Card {safeIdx + 1} / {deck.length} · Click or press Space to flip
                  </span>
                  <h4 className="text-3xl font-bold text-white">{activeCard.analogy.jargonWord}</h4>
                  <p className="text-sm text-slate-400 max-w-md">{activeCard.analogy.title}</p>
                </div>

                <div className="absolute inset-0 backface-hidden rotate-y-180 rounded-2xl bg-[#071d35] border border-sky-400/40 p-6 sm:p-8 flex flex-col justify-center gap-4">
                  <div>
                    <div className="text-xs font-mono text-sky-300 mb-1">Everyday Analogy</div>
                    <p className="text-sm sm:text-base text-white leading-relaxed">
                      {activeCard.analogy.simpleAnalogy}
                    </p>
                  </div>
                  <div className="pt-3 border-t border-white/10">
                    <div className="text-xs font-mono text-emerald-300 mb-1">Technical Reality</div>
                    <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                      {activeCard.analogy.technicalReality}
                    </p>
                  </div>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setIsFlipped(false);
                    setCardIdx((i) => (i - 1 + deck.length) % deck.length);
                  }}
                  aria-label="Previous card"
                  className="p-2 rounded-lg bg-white/5 hover:bg-white/10 text-slate-300 cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setIsFlipped((v) => !v)}
                  className="px-3 py-2 rounded-lg bg-white/5 hover:bg-white/10 text-xs text-slate-200 inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <RotateCw className="w-3.5 h-3.5" />
                  Flip
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setIsFlipped(false);
                    setCardIdx((i) => (i + 1) % deck.length);
                  }}
                  aria-label="Next card"
                  className="p-2 rounded-lg bg-white/5 hover:bg-white/10 text-slate-300 cursor-pointer"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleAssess(false)}
                  className="px-3.5 py-2 rounded-lg text-xs font-medium bg-[#040b14]/75 border border-sky-200/15 text-slate-300 hover:text-white cursor-pointer"
                >
                  Still learning
                </button>
                <button
                  type="button"
                  onClick={() => handleAssess(true)}
                  className="cta-cerulean px-4 py-2 rounded-lg text-xs font-medium text-white inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  Got it
                </button>
              </div>
            </div>
          </>
        ) : (
          <div className="text-center py-12 rounded-xl border border-dashed border-sky-200/15 bg-[#040b14]/45 space-y-2">
            <p className="text-sm text-slate-300">
              {filter === 'learning'
                ? 'Every flashcard is marked mastered.'
                : 'No flashcards match this filter yet.'}
            </p>
            <button
              type="button"
              onClick={() => setFilter('all')}
              className="text-xs text-sky-300 hover:underline cursor-pointer"
            >
              Show full deck
            </button>
          </div>
        )}
      </motion.div>
    </motion.div>
  );
};
