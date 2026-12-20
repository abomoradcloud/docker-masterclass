import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  ArrowRight,
  Bookmark,
  BookOpen,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Container,
  Download,
  FileText,
  Grid,
  HelpCircle,
  Keyboard,
  Layers,
  Menu,
  RotateCw,
  Terminal,
  User,
  Wrench,
  X,
} from 'lucide-react';
import { slides } from './slidesData';
import { VisualDiagram } from './components/VisualDiagrams';
import { TerminalSimulator } from './components/TerminalSimulator';
import { CheatSheetDetailsView } from './components/CheatSheetDetailsView';
import { QuizWidget } from './components/QuizWidget';
import { ResourcesView } from './components/ResourcesView';
import { ParticleSystem } from './components/ParticleSystem';
import { InstructorModal } from './components/InstructorModal';
import { PdfExportModal } from './components/PdfExportModal';
import { StudyMotivationCenter } from './components/StudyMotivationCenter';
import {
  GpuProgressBar,
  SpotlightCard,
  useSlideChoreography,
} from './components/LearningMotion';
import { animateCardFlip, animateSuccessPulse } from './lib/motionSystem';
import { TroubleshootingLab } from './components/TroubleshootingLab';
import { FlashcardHub } from './components/FlashcardHub';
import { ChapterCheckpoint } from './components/ChapterCheckpoint';
import heroContainerOcean from './assets/images/hero_container_ocean_1797766404575.jpg';

const NAV_CHAPTERS = [
  { id: 'intro', label: 'Intro', startIdx: 0, categories: ['Introduction'] },
  { id: 'arch', label: 'Architecture', startIdx: 2, categories: ['VMs vs Containers'] },
  {
    id: 'concepts',
    label: 'Concepts',
    startIdx: 7,
    categories: ['Terminology', 'Docker Jargon-Free'],
  },
  { id: 'labs', label: 'Labs', startIdx: 16, categories: ['Hands-on Labs'] },
  {
    id: 'reference',
    label: 'Reference',
    startIdx: 25,
    categories: ['Cheat Sheet', 'Summary & Best Practices', 'Resources'],
  },
];

type SidebarFilter = 'all' | 'labs' | 'saved';

function readStored<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

export default function App() {
  const [currentIdx, setCurrentIdx] = useState(0);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [sidebarFilter, setSidebarFilter] = useState<SidebarFilter>('all');
  const [showMatrix, setShowMatrix] = useState(false);
  const [showShortcuts, setShowShortcuts] = useState(false);
  const [showInstructor, setShowInstructor] = useState(false);
  const [showPdfExport, setShowPdfExport] = useState(false);
  const [showSpeakerNotes, setShowSpeakerNotes] = useState(false);
  const [showFlashcardHub, setShowFlashcardHub] = useState(false);
  const [showTroubleshoot, setShowTroubleshoot] = useState(false);
  const [flashcardMode, setFlashcardMode] = useState(false);
  const [isFlipped, setIsFlipped] = useState(false);
  const [burstTrigger, setBurstTrigger] = useState(0);
  const touchStartRef = useRef<{ x: number; y: number } | null>(null);

  const [bookmarkedSlides, setBookmarkedSlides] = useState<number[]>(() =>
    readStored<number[]>('docker-bookmarks', [])
  );
  const [completedLabs, setCompletedLabs] = useState<string[]>(() =>
    readStored<string[]>('docker-completed-labs', [])
  );
  const [resolvedIncidents, setResolvedIncidents] = useState<string[]>(() =>
    readStored<string[]>('docker-resolved-incidents', [])
  );
  const [visitedSlides, setVisitedSlides] = useState<number[]>(() =>
    readStored<number[]>('docker-visited-slides', [0])
  );
  const [masteredCards, setMasteredCards] = useState<number[]>(() =>
    readStored<number[]>('docker-mastered-cards', [])
  );
  const [quizBestPct, setQuizBestPct] = useState<number>(() =>
    readStored<number>('docker-quiz-best', 0)
  );

  const activeSlide = slides[currentIdx];
  const stageRef = useRef<HTMLElement | null>(null);
  const flashcardElRef = useRef<HTMLDivElement | null>(null);
  const totalLabs = useMemo(() => slides.filter((s) => s.type === 'lab').length, []);
  const firstLabIdx = useMemo(() => slides.findIndex((s) => s.type === 'lab'), []);
  const isCurrentBookmarked = bookmarkedSlides.includes(activeSlide.id);

  // GSAP sequenced reading-path choreography on every slide change
  useSlideChoreography(stageRef, activeSlide.id, activeSlide.type === 'title');

  // GSAP 3D card flip for flashcards
  useEffect(() => {
    if (flashcardMode && flashcardElRef.current) {
      animateCardFlip(flashcardElRef.current, isFlipped);
    }
  }, [isFlipped, flashcardMode]);

  // Determine active top-level nav tab
  const activeNavId = useMemo(() => {
    const match = NAV_CHAPTERS.find((ch) => ch.categories.includes(activeSlide.category));
    return match ? match.id : 'intro';
  }, [activeSlide.category]);

  // Persist user progress in localStorage
  useEffect(() => {
    try {
      localStorage.setItem('docker-bookmarks', JSON.stringify(bookmarkedSlides));
    } catch {
      // ignore
    }
  }, [bookmarkedSlides]);

  useEffect(() => {
    try {
      localStorage.setItem('docker-completed-labs', JSON.stringify(completedLabs));
    } catch {
      // ignore
    }
  }, [completedLabs]);

  useEffect(() => {
    try {
      localStorage.setItem('docker-mastered-cards', JSON.stringify(masteredCards));
    } catch {
      // ignore
    }
  }, [masteredCards]);

  useEffect(() => {
    try {
      localStorage.setItem('docker-resolved-incidents', JSON.stringify(resolvedIncidents));
    } catch {
      // ignore
    }
  }, [resolvedIncidents]);

  useEffect(() => {
    setVisitedSlides((prev) => {
      if (prev.includes(currentIdx)) return prev;
      const next = [...prev, currentIdx];
      try {
        localStorage.setItem('docker-visited-slides', JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
    setIsFlipped(false);
    if (!activeSlide.analogy) setFlashcardMode(false);
  }, [currentIdx, activeSlide.analogy]);

  const selectSlide = useCallback((idx: number) => {
    const bounded = Math.max(0, Math.min(slides.length - 1, idx));
    setCurrentIdx(bounded);
    setShowMatrix(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleNext = useCallback(() => {
    if (currentIdx < slides.length - 1) selectSlide(currentIdx + 1);
  }, [currentIdx, selectSlide]);

  const handlePrev = useCallback(() => {
    if (currentIdx > 0) selectSlide(currentIdx - 1);
  }, [currentIdx, selectSlide]);

  const toggleBookmark = useCallback(() => {
    const id = activeSlide.id;
    setBookmarkedSlides((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  }, [activeSlide.id]);

  const handleLabComplete = useCallback((labId: string) => {
    setCompletedLabs((prev) => {
      if (prev.includes(labId)) return prev;
      setBurstTrigger((n) => n + 1);
      return [...prev, labId];
    });
  }, []);

  const handleQuizComplete = useCallback((score: number, total: number) => {
    const pct = total ? Math.round((score / total) * 100) : 0;
    if (pct >= 70) setBurstTrigger((n) => n + 1);
    setQuizBestPct((prev) => {
      const best = Math.max(prev, pct);
      try {
        localStorage.setItem('docker-quiz-best', JSON.stringify(best));
      } catch {
        // ignore
      }
      return best;
    });
  }, []);

  const markCardMastery = (mastered: boolean) => {
    const id = activeSlide.id;
    setMasteredCards((prev) => {
      if (mastered) return prev.includes(id) ? prev : [...prev, id];
      return prev.filter((item) => item !== id);
    });
    if (mastered && flashcardElRef.current) {
      animateSuccessPulse(flashcardElRef.current);
    }
    if (currentIdx < slides.length - 1) {
      setIsFlipped(false);
    }
  };

  const handleIncidentResolved = useCallback((incidentId: string) => {
    setResolvedIncidents((prev) => {
      if (prev.includes(incidentId)) return prev;
      setBurstTrigger((n) => n + 1);
      return [...prev, incidentId];
    });
  }, []);

  const handleToggleCardMastery = useCallback((slideId: number, mastered: boolean) => {
    setMasteredCards((prev) => {
      if (mastered) return prev.includes(slideId) ? prev : [...prev, slideId];
      return prev.filter((item) => item !== slideId);
    });
  }, []);

  const handleTouchStart = (e: React.TouchEvent<HTMLElement>) => {
    const target = e.target as HTMLElement | null;
    if (
      target &&
      target.closest('input, textarea, pre, table, svg, .overflow-x-auto, [role="slider"]')
    ) {
      touchStartRef.current = null;
      return;
    }
    const t = e.touches[0];
    touchStartRef.current = { x: t.clientX, y: t.clientY };
  };

  const handleTouchEnd = (e: React.TouchEvent<HTMLElement>) => {
    const start = touchStartRef.current;
    touchStartRef.current = null;
    if (!start) return;
    const t = e.changedTouches[0];
    const dx = t.clientX - start.x;
    const dy = t.clientY - start.y;
    if (Math.abs(dx) > 68 && Math.abs(dx) > Math.abs(dy) * 1.45) {
      if (dx < 0) handleNext();
      else handlePrev();
    }
  };

  // Global keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const inField =
        target &&
        (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable);

      if (e.key === 'Escape') {
        setShowMatrix(false);
        setShowShortcuts(false);
        setShowInstructor(false);
        setShowPdfExport(false);
        setShowFlashcardHub(false);
        setShowTroubleshoot(false);
        setSidebarOpen(false);
        return;
      }

      if (inField) return;

      if (e.key === 'ArrowRight') handleNext();
      else if (e.key === 'ArrowLeft') handlePrev();
      else if (e.key.toLowerCase() === 'b') toggleBookmark();
      else if (e.key.toLowerCase() === 'g') setShowMatrix((v) => !v);
      else if (e.key.toLowerCase() === 's') setSidebarOpen((v) => !v);
      else if (e.key === '?') setShowShortcuts((v) => !v);
      else if (e.key.toLowerCase() === 'f' && activeSlide.analogy) {
        if (!flashcardMode) setFlashcardMode(true);
        else setIsFlipped((v) => !v);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleNext, handlePrev, toggleBookmark, activeSlide.analogy, flashcardMode]);

  const filteredSidebarSlides = useMemo(() => {
    return slides
      .map((slide, idx) => ({ slide, idx }))
      .filter(({ slide }) => {
        if (sidebarFilter === 'labs') return slide.type === 'lab';
        if (sidebarFilter === 'saved') return bookmarkedSlides.includes(slide.id);
        return true;
      });
  }, [sidebarFilter, bookmarkedSlides]);

  const coursePct = Math.round((visitedSlides.length / slides.length) * 100);

  return (
    <div className="min-h-screen ocean-backdrop text-slate-100 relative flex flex-col">
      <ParticleSystem burstTrigger={burstTrigger} />

      {/* Strict 3-Zone Single-Line Header */}
      <header className="sticky top-0 z-30 ocean-topbar">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-6">
          {/* Zone 1: Brand Wordmark */}
          <button
            type="button"
            onClick={() => selectSlide(0)}
            className="flex items-center gap-2.5 text-white whitespace-nowrap shrink-0 cursor-pointer group"
          >
            <span className="w-8 h-8 rounded-lg bg-[#2496ed]/18 border border-sky-300/30 flex items-center justify-center group-hover:bg-[#2496ed]/28 transition-colors">
              <Container className="w-4 h-4 text-sky-300" />
            </span>
            <span className="font-display font-semibold text-base tracking-tight">
              Docker Masterclass
            </span>
          </button>

          {/* Zone 2: Concise Chapter Navigation with Liquid Underline */}
          <nav
            aria-label="Course chapters"
            className="hidden md:flex items-center gap-7 whitespace-nowrap"
          >
            {NAV_CHAPTERS.map((chapter) => {
              const active = activeNavId === chapter.id;
              return (
                <button
                  key={chapter.id}
                  type="button"
                  onClick={() => selectSlide(chapter.startIdx)}
                  className={`relative py-2 text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active ? 'text-white' : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {chapter.label}
                  {active && (
                    <motion.span
                      layoutId="nav-liquid-underline"
                      className="absolute left-0 right-0 -bottom-0.5 h-0.5 rounded-full bg-gradient-to-r from-[#2496ed] to-sky-300"
                      transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                    />
                  )}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Single Primary Action */}
          <button
            type="button"
            onClick={() => selectSlide(firstLabIdx >= 0 ? firstLabIdx : 17)}
            className="cta-cerulean px-4 py-2 rounded-lg text-sm font-medium text-white inline-flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Terminal className="w-4 h-4" />
            Start Labs
          </button>
        </div>

        {/* Thin GPU-Accelerated Course Progress Hairline */}
        <GpuProgressBar
          progress={coursePct}
          trackClassName="h-[2px] w-full bg-white/5 overflow-hidden"
          barClassName="h-full w-full bg-gradient-to-r from-[#2496ed] to-sky-300"
          duration={0.55}
        />

        {/* Compact Mobile Chapter Switcher */}
        <div className="md:hidden flex items-center gap-1.5 px-3 py-2 overflow-x-auto no-scrollbar border-t border-white/5">
          {NAV_CHAPTERS.map((chapter) => {
            const active = activeNavId === chapter.id;
            return (
              <button
                key={chapter.id}
                type="button"
                onClick={() => selectSlide(chapter.startIdx)}
                className={`px-3 py-1 rounded-md text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  active ? 'bg-[#2496ed] text-white' : 'bg-white/5 text-slate-300'
                }`}
              >
                {chapter.label}
              </button>
            );
          })}
        </div>
      </header>

      {/* Main Content Workspace */}
      <div className="relative z-10 flex-1 flex max-w-7xl w-full mx-auto px-3 sm:px-6 pt-4 sm:pt-5 pb-24 gap-5 sm:gap-6">
        {/* Slide-Out Curriculum Sidebar */}
        <AnimatePresence>
          {sidebarOpen && (
            <>
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => setSidebarOpen(false)}
                className="fixed inset-0 bg-[#02070f]/60 backdrop-blur-sm z-40 lg:hidden"
              />
              <motion.aside
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                transition={{ duration: 0.2 }}
                className="fixed lg:sticky top-0 lg:top-20 left-0 h-screen lg:h-[calc(100vh-7rem)] w-72 shrink-0 z-50 lg:z-20 ocean-glass lg:rounded-2xl flex flex-col overflow-hidden"
              >
                <div className="p-4 border-b border-white/10 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-semibold text-white">Curriculum</span>
                    <button
                      type="button"
                      onClick={() => setSidebarOpen(false)}
                      aria-label="Close sidebar"
                      className="p-1 rounded-md text-slate-400 hover:text-white cursor-pointer"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="grid grid-cols-3 gap-1 p-1 rounded-lg bg-[#040b14]/75 border border-sky-200/10">
                    {(['all', 'labs', 'saved'] as SidebarFilter[]).map((filter) => (
                      <button
                        key={filter}
                        type="button"
                        onClick={() => setSidebarFilter(filter)}
                        className={`py-1 rounded-md text-xs font-medium capitalize transition-colors cursor-pointer ${
                          sidebarFilter === filter
                            ? 'bg-[#2496ed] text-white'
                            : 'text-slate-400 hover:text-white'
                        }`}
                      >
                        {filter}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex-1 overflow-y-auto custom-scrollbar p-2 space-y-1">
                  {filteredSidebarSlides.map(({ slide, idx }) => {
                    const isActive = idx === currentIdx;
                    const isVisited = visitedSlides.includes(idx);
                    const isLabDone =
                      slide.labDetails && completedLabs.includes(slide.labDetails.labId);
                    return (
                      <button
                        key={slide.id}
                        type="button"
                        onClick={() => {
                          selectSlide(idx);
                          if (window.innerWidth < 1024) setSidebarOpen(false);
                        }}
                        className={`w-full text-left px-3 py-2.5 rounded-xl border transition-colors flex items-start gap-2.5 cursor-pointer ${
                          isActive
                            ? 'bg-[#0b2744]/90 border-sky-400/45 text-white'
                            : 'border-transparent text-slate-400 hover:text-slate-100 hover:bg-white/5'
                        }`}
                      >
                        <span className="text-[11px] font-mono text-slate-500 mt-0.5 tabular-nums w-5 shrink-0">
                          {String(slide.id).padStart(2, '0')}
                        </span>
                        <span className="flex-1 min-w-0">
                          <span className="block text-xs font-medium truncate">{slide.title}</span>
                          <span className="block text-[10px] text-slate-500 mt-0.5">
                            {slide.category}
                          </span>
                        </span>
                        {isLabDone ? (
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
                        ) : isVisited ? (
                          <span className="w-1.5 h-1.5 rounded-full bg-sky-400/60 mt-1.5 shrink-0" />
                        ) : null}
                      </button>
                    );
                  })}
                  {filteredSidebarSlides.length === 0 && (
                    <div className="text-center py-8 px-4 text-xs text-slate-400">
                      No slides match this filter yet.
                    </div>
                  )}
                </div>

                <div className="p-3.5 border-t border-white/10 text-xs text-slate-400 flex items-center justify-between tabular-nums">
                  <span>{visitedSlides.length}/{slides.length} viewed</span>
                  <span>{completedLabs.length}/{totalLabs} labs</span>
                </div>
              </motion.aside>
            </>
          )}
        </AnimatePresence>

        {/* Active Slide Stage (with mobile swipe navigation) */}
        <main
          onTouchStart={handleTouchStart}
          onTouchEnd={handleTouchEnd}
          className="flex-1 min-w-0 space-y-4 sm:space-y-5"
        >
          {/* Compact Workspace Utility Strip */}
          <div className="flex flex-wrap items-center justify-between gap-2 sm:gap-3 pb-2 border-b border-white/10">
            <div className="flex items-center gap-2 sm:gap-3 text-xs text-slate-400 tabular-nums">
              <button
                type="button"
                onClick={() => setSidebarOpen((v) => !v)}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-slate-200 transition-colors cursor-pointer"
              >
                <Menu className="w-3.5 h-3.5" />
                <span>Lessons</span>
              </button>
              <span className="hidden sm:inline">
                Slide {currentIdx + 1} / {slides.length} · {completedLabs.length} / {totalLabs} labs
                done
              </span>
            </div>

            <div className="flex items-center gap-1 sm:gap-1.5">
              <button
                type="button"
                onClick={() => setShowTroubleshoot(true)}
                title="Incident Troubleshooting Labs"
                className="px-2.5 py-1.5 rounded-lg text-xs font-medium inline-flex items-center gap-1.5 bg-amber-500/12 border border-amber-400/25 text-amber-200 hover:bg-amber-500/20 transition-colors cursor-pointer"
              >
                <Wrench className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Debug Labs</span>
              </button>

              <button
                type="button"
                onClick={() => setShowFlashcardHub(true)}
                title="Flashcard Review Hub"
                className="px-2.5 py-1.5 rounded-lg text-xs font-medium inline-flex items-center gap-1.5 bg-white/5 hover:bg-white/10 text-slate-200 transition-colors cursor-pointer"
              >
                <BookOpen className="w-3.5 h-3.5 text-sky-300" />
                <span className="hidden sm:inline">Cards</span>
              </button>

              {activeSlide.analogy && (
                <button
                  type="button"
                  onClick={() => setFlashcardMode((v) => !v)}
                  className={`px-2.5 py-1.5 rounded-lg text-xs font-medium inline-flex items-center gap-1.5 border transition-colors cursor-pointer ${
                    flashcardMode
                      ? 'bg-[#2496ed] border-sky-300/50 text-white'
                      : 'bg-white/5 border-transparent text-slate-300 hover:text-white'
                  }`}
                >
                  <RotateCw className="w-3.5 h-3.5" />
                  <span className="hidden md:inline">Flip</span>
                </button>
              )}

              <button
                type="button"
                onClick={toggleBookmark}
                aria-label={isCurrentBookmarked ? 'Remove bookmark' : 'Bookmark slide'}
                className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                  isCurrentBookmarked
                    ? 'text-sky-300 bg-sky-500/15'
                    : 'text-slate-400 hover:text-white hover:bg-white/5'
                }`}
              >
                <Bookmark
                  className="w-4 h-4"
                  fill={isCurrentBookmarked ? 'currentColor' : 'none'}
                />
              </button>

              <button
                type="button"
                onClick={() => setShowMatrix(true)}
                aria-label="Open course overview map"
                title="Course overview (G)"
                className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/5 transition-colors cursor-pointer"
              >
                <Grid className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={() => setShowInstructor(true)}
                aria-label="View instructor profile"
                title="Instructor"
                className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/5 transition-colors cursor-pointer"
              >
                <User className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={() => setShowPdfExport(true)}
                aria-label="Export PDF study guide"
                title="Export PDF"
                className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/5 transition-colors cursor-pointer"
              >
                <Download className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={() => setShowShortcuts(true)}
                aria-label="Keyboard shortcuts"
                title="Shortcuts (?)"
                className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/5 transition-colors cursor-pointer"
              >
                <Keyboard className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Slide Surface Choreographed by GSAP */}
          <section ref={stageRef} className="space-y-6">
              {/* Title Slide (Hero) */}
              {activeSlide.type === 'title' ? (
                <div className="space-y-6">
                  <div className="relative rounded-2xl overflow-hidden border border-sky-200/15 bg-gradient-to-br from-[#07182d] via-[#0b2340] to-[#040b14] min-h-[380px] sm:min-h-[440px] flex items-end">
                    <img
                      data-hero="img"
                      src={heroContainerOcean}
                      alt="Steel intermodal container ship gliding across calm dusk ocean water"
                      referrerPolicy="no-referrer"
                      className="absolute inset-0 w-full h-full object-cover opacity-70 will-change-transform"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#040b14] via-[#040b14]/60 to-transparent" />
                    <div className="absolute inset-0 bg-gradient-to-r from-[#040b14]/90 via-[#040b14]/45 to-transparent" />

                    <div className="relative z-10 p-7 sm:p-11 max-w-2xl space-y-5">
                      <p data-hero="item" className="text-xs font-mono text-sky-300 tracking-wide">
                        {slides.length} interactive lessons · {totalLabs} hands-on labs · Local sandbox
                      </p>
                      <h1
                        data-hero="item"
                        className="text-4xl sm:text-5xl font-bold text-white tracking-tight leading-[1.08] text-balance"
                      >
                        {activeSlide.title}
                      </h1>
                      <p
                        data-hero="item"
                        className="text-base sm:text-lg text-slate-300 leading-relaxed max-w-xl"
                      >
                        {activeSlide.subtitle ||
                          'Go from zero to production-ready containers through visual simulations, plain-English analogies, and an interactive CLI sandbox.'}
                      </p>
                      <div data-hero="item" className="flex flex-wrap items-center gap-3 pt-2">
                        <button
                          type="button"
                          onClick={() => selectSlide(1)}
                          className="cta-cerulean px-6 py-3 rounded-xl text-sm font-semibold text-white inline-flex items-center gap-2 cursor-pointer"
                        >
                          Begin Course
                          <ArrowRight className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => selectSlide(firstLabIdx >= 0 ? firstLabIdx : 17)}
                          className="px-5 py-3 rounded-xl text-sm font-medium bg-[#082038]/85 hover:bg-[#0c2d4d] border border-sky-200/20 text-slate-100 inline-flex items-center gap-2 transition-colors cursor-pointer"
                        >
                          <Terminal className="w-4 h-4 text-sky-300" />
                          Jump to Lab 1
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Clean 4-Pillar Course Preview */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                    {[
                      {
                        icon: Layers,
                        title: 'Architecture Sims',
                        desc: 'Explore VMs vs containers, syscalls, namespaces, and scaling live.',
                        idx: 2,
                      },
                      {
                        icon: BookOpen,
                        title: 'Jargon-Free Guide',
                        desc: 'Understand images, registries, volumes, and networks via flashcards.',
                        idx: 8,
                      },
                      {
                        icon: Terminal,
                        title: `${totalLabs} Terminal Labs`,
                        desc: 'Practice real Docker CLI workflows with a live engine state inspector.',
                        idx: firstLabIdx >= 0 ? firstLabIdx : 17,
                      },
                      {
                        icon: FileText,
                        title: 'Cheat Sheets & Quiz',
                        desc: 'Searchable command references, Dockerfiles, and a mastery certificate.',
                        idx: 25,
                      },
                    ].map((pillar) => (
                      <SpotlightCard
                        key={pillar.title}
                        dataHero="pillar"
                        onClick={() => selectSlide(pillar.idx)}
                        className="ocean-card rounded-2xl p-5 text-left cursor-pointer"
                      >
                        <div className="space-y-2.5">
                          <pillar.icon className="w-5 h-5 text-sky-300" />
                          <h3 className="text-sm font-semibold text-white group-hover:text-sky-200 transition-colors">
                            {pillar.title}
                          </h3>
                          <p className="text-xs text-slate-400 leading-relaxed">{pillar.desc}</p>
                        </div>
                      </SpotlightCard>
                    ))}
                  </div>
                </div>
              ) : (
                <>
                  {/* Slide Header */}
                  <div className="space-y-2">
                    <div data-anim="header" className="text-xs font-mono text-sky-300">
                      {activeSlide.category} · Lesson {String(activeSlide.id).padStart(2, '0')}
                    </div>
                    <h1
                      data-anim="header"
                      className="text-3xl sm:text-4xl font-bold text-white tracking-tight text-balance"
                    >
                      {activeSlide.title}
                    </h1>
                    {activeSlide.subtitle && (
                      <p
                        data-anim="header"
                        className="text-base text-slate-400 max-w-3xl leading-relaxed"
                      >
                        {activeSlide.subtitle}
                      </p>
                    )}
                  </div>

                  {/* Interactive Flashcard Mode for Analogy Slides */}
                  {flashcardMode && activeSlide.analogy ? (
                    <div data-anim="stage" className="space-y-4">
                      <div className="perspective-1200">
                        <div
                          ref={flashcardElRef}
                          role="button"
                          tabIndex={0}
                          onClick={() => setIsFlipped((v) => !v)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' || e.key === ' ') {
                              e.preventDefault();
                              setIsFlipped((v) => !v);
                            }
                          }}
                          className="relative w-full min-h-[280px] preserve-3d cursor-pointer will-change-transform"
                        >
                          {/* Front */}
                          <div className="absolute inset-0 backface-hidden ocean-glass rounded-2xl p-8 flex flex-col items-center justify-center text-center gap-4">
                            <span className="text-xs font-mono text-sky-300">
                              Term · Click or press F to flip
                            </span>
                            <h2 className="text-3xl sm:text-4xl font-bold text-white">
                              {activeSlide.analogy.jargonWord}
                            </h2>
                            <p className="text-sm text-slate-400 max-w-md">
                              {activeSlide.analogy.title}
                            </p>
                          </div>

                          {/* Back */}
                          <div className="absolute inset-0 backface-hidden rotate-y-180 ocean-glass rounded-2xl p-8 flex flex-col justify-center gap-4 border-sky-400/35">
                            <div>
                              <div className="text-xs font-mono text-sky-300 mb-1">
                                Everyday Analogy
                              </div>
                              <p className="text-base text-white leading-relaxed">
                                {activeSlide.analogy.simpleAnalogy}
                              </p>
                            </div>
                            <div className="pt-4 border-t border-white/10">
                              <div className="text-xs font-mono text-emerald-300 mb-1">
                                Under the Hood
                              </div>
                              <p className="text-sm text-slate-300 leading-relaxed">
                                {activeSlide.analogy.technicalReality}
                              </p>
                            </div>
                          </div>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <span className="text-xs text-slate-400 tabular-nums">
                          {masteredCards.includes(activeSlide.id)
                            ? 'Marked as mastered'
                            : 'Assess your recall after flipping'}
                        </span>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => markCardMastery(false)}
                            className="px-4 py-2 rounded-lg text-xs font-medium bg-[#040b14]/75 border border-sky-200/15 text-slate-300 hover:text-white cursor-pointer"
                          >
                            Still learning
                          </button>
                          <button
                            type="button"
                            onClick={() => markCardMastery(true)}
                            className="cta-cerulean px-4 py-2 rounded-lg text-xs font-medium text-white inline-flex items-center gap-1.5 cursor-pointer"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            Got it (+10 XP)
                          </button>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-6">
                      {/* Paragraphs & Bullets */}
                      {(activeSlide.contentParagraphs?.length || activeSlide.bullets?.length) && (
                        <div data-anim="stage" className="ocean-glass rounded-2xl p-6 space-y-4">
                          {activeSlide.contentParagraphs?.map((para) => (
                            <p key={para} className="text-sm sm:text-base text-slate-200 leading-relaxed">
                              {para}
                            </p>
                          ))}
                          {activeSlide.bullets && activeSlide.bullets.length > 0 && (
                            <ul className="space-y-2.5 pt-1">
                              {activeSlide.bullets.map((bullet) => (
                                <li
                                  key={bullet}
                                  data-anim="stagger"
                                  className="flex items-start gap-3 text-sm text-slate-300 leading-relaxed"
                                >
                                  <span className="w-1.5 h-1.5 rounded-full bg-sky-400 mt-2 shrink-0" />
                                  <span>{bullet}</span>
                                </li>
                              ))}
                            </ul>
                          )}
                        </div>
                      )}

                      {/* Jargon-Free Analogy Card */}
                      {activeSlide.analogy && (
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          <div className="ocean-glass rounded-2xl p-6 space-y-2.5">
                            <div className="text-xs font-mono text-sky-300">Everyday Analogy</div>
                            <h3 className="text-lg font-semibold text-white">
                              {activeSlide.analogy.title}
                            </h3>
                            <p className="text-sm text-slate-300 leading-relaxed">
                              {activeSlide.analogy.simpleAnalogy}
                            </p>
                          </div>
                          <div className="ocean-glass rounded-2xl p-6 space-y-2.5">
                            <div className="text-xs font-mono text-emerald-300">
                              Technical Reality
                            </div>
                            <h3 className="text-lg font-semibold text-white font-mono">
                              {activeSlide.analogy.jargonWord}
                            </h3>
                            <p className="text-sm text-slate-300 leading-relaxed">
                              {activeSlide.analogy.technicalReality}
                            </p>
                          </div>
                        </div>
                      )}

                      {/* Comparison Table */}
                      {activeSlide.comparisonData && (
                        <div className="ocean-glass rounded-2xl overflow-hidden">
                          <div className="overflow-x-auto">
                            <table className="w-full text-left border-collapse text-sm">
                              <thead>
                                <tr className="border-b border-white/10 bg-[#040b14]/60 text-xs font-mono text-slate-400">
                                  <th className="py-3.5 px-5 font-medium">Dimension</th>
                                  <th className="py-3.5 px-5 font-medium">Virtual Machine</th>
                                  <th className="py-3.5 px-5 font-medium">Container</th>
                                  <th className="py-3.5 px-5 font-medium">Edge</th>
                                </tr>
                              </thead>
                              <tbody className="divide-y divide-white/5">
                                {activeSlide.comparisonData.map((row) => (
                                  <tr
                                    key={row.feature}
                                    className="hover:bg-white/[0.03] transition-colors"
                                  >
                                    <td className="py-3.5 px-5 font-medium text-white whitespace-nowrap">
                                      {row.feature}
                                    </td>
                                    <td className="py-3.5 px-5 text-slate-300">{row.vm}</td>
                                    <td className="py-3.5 px-5 text-sky-200">{row.container}</td>
                                    <td
                                      className={`py-3.5 px-5 font-mono text-xs whitespace-nowrap ${
                                        row.winner === 'Container'
                                          ? 'text-emerald-300'
                                          : row.winner === 'VM'
                                          ? 'text-amber-300'
                                          : 'text-slate-400'
                                      }`}
                                    >
                                      {row.winner}
                                    </td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                        </div>
                      )}

                      {/* Interactive Architecture Diagrams */}
                      {activeSlide.diagramId && <VisualDiagram id={activeSlide.diagramId} />}

                      {/* Hands-on Terminal Lab */}
                      {activeSlide.type === 'lab' && activeSlide.labDetails && (
                        <TerminalSimulator
                          labDetails={activeSlide.labDetails}
                          onLabComplete={() => handleLabComplete(activeSlide.labDetails!.labId)}
                        />
                      )}

                      {/* Cheat Sheet Explorer */}
                      {activeSlide.type === 'cheatsheet' && (
                        <CheatSheetDetailsView
                          initialCategory={activeSlide.cheatSheetDetails?.categoryName}
                        />
                      )}

                      {/* Interactive Quiz */}
                      {activeSlide.type === 'interactive-quiz' && activeSlide.quizDetails && (
                        <QuizWidget
                          quizDetails={activeSlide.quizDetails}
                          onQuizComplete={handleQuizComplete}
                        />
                      )}

                      {/* Resources View */}
                      {activeSlide.type === 'resources' && <ResourcesView />}

                      {/* Inline Incident Troubleshooting Labs on Labs Intro Slide */}
                      {activeSlide.id === 17 && (
                        <TroubleshootingLab
                          resolvedIds={resolvedIncidents}
                          onResolve={handleIncidentResolved}
                        />
                      )}

                      {/* Quick 2-Question Chapter Checkpoints */}
                      {(activeSlide.id === 7 || activeSlide.id === 13 || activeSlide.id === 28) && (
                        <ChapterCheckpoint category={activeSlide.category} />
                      )}

                      {/* Optional Speaker Notes Toggle */}
                      {activeSlide.speakerNotes && (
                        <div className="pt-1">
                          <button
                            type="button"
                            onClick={() => setShowSpeakerNotes((v) => !v)}
                            className="inline-flex items-center gap-1.5 text-xs text-slate-400 hover:text-sky-300 transition-colors cursor-pointer"
                          >
                            <HelpCircle className="w-3.5 h-3.5" />
                            {showSpeakerNotes ? 'Hide instructor note' : 'Show instructor note'}
                          </button>
                          <AnimatePresence>
                            {showSpeakerNotes && (
                              <motion.p
                                initial={{ opacity: 0, height: 0 }}
                                animate={{ opacity: 1, height: 'auto' }}
                                exit={{ opacity: 0, height: 0 }}
                                className="overflow-hidden mt-2 text-xs text-slate-400 leading-relaxed max-w-3xl"
                              >
                                {activeSlide.speakerNotes}
                              </motion.p>
                            )}
                          </AnimatePresence>
                        </div>
                      )}
                    </div>
                  )}
                </>
              )}
            </section>

          {/* Bottom Slide Navigation Controls */}
          <div className="pt-6 flex items-center justify-between gap-4 border-t border-white/10">
            <button
              type="button"
              onClick={handlePrev}
              disabled={currentIdx === 0}
              className="px-4 py-2.5 rounded-xl text-sm font-medium bg-[#082038]/70 border border-sky-200/12 text-slate-200 hover:border-sky-300/35 disabled:opacity-35 inline-flex items-center gap-2 transition-colors cursor-pointer disabled:cursor-default"
            >
              <ChevronLeft className="w-4 h-4" />
              Previous
            </button>

            <span className="text-xs font-mono text-slate-400 tabular-nums hidden sm:inline">
              {currentIdx + 1} / {slides.length}
            </span>

            <button
              type="button"
              onClick={handleNext}
              disabled={currentIdx === slides.length - 1}
              className="cta-cerulean px-5 py-2.5 rounded-xl text-sm font-medium text-white disabled:opacity-35 inline-flex items-center gap-2 cursor-pointer disabled:cursor-default"
            >
              Next Lesson
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </main>
      </div>

      {/* Floating Study Motivation & Focus Center (collapsed by default) */}
      <StudyMotivationCenter
        currentIdx={currentIdx}
        slidesCount={slides.length}
        bookmarkedSlides={bookmarkedSlides}
        completedLabs={completedLabs}
        masteredCardsCount={masteredCards.length}
        quizBestPct={quizBestPct}
        activeSlideTitle={activeSlide.title}
      />

      {/* Course Overview Matrix Modal */}
      <AnimatePresence>
        {showMatrix && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setShowMatrix(false)}
            className="fixed inset-0 bg-[#02070f]/80 backdrop-blur-md z-50 flex items-center justify-center p-4"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.97 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.97 }}
              onClick={(e) => e.stopPropagation()}
              className="ocean-glass rounded-2xl w-full max-w-4xl max-h-[82vh] flex flex-col overflow-hidden"
            >
              <div className="px-6 py-4 border-b border-white/10 flex items-center justify-between">
                <div>
                  <h3 className="text-lg font-semibold text-white">Course Map</h3>
                  <p className="text-xs text-slate-400 tabular-nums">
                    {visitedSlides.length} of {slides.length} lessons viewed · {completedLabs.length}{' '}
                    of {totalLabs} labs completed
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowMatrix(false)}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-white cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <div className="p-6 overflow-y-auto custom-scrollbar grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {slides.map((slide, idx) => {
                  const active = idx === currentIdx;
                  const done =
                    slide.labDetails && completedLabs.includes(slide.labDetails.labId);
                  return (
                    <button
                      key={slide.id}
                      type="button"
                      onClick={() => selectSlide(idx)}
                      className={`text-left rounded-xl p-4 border transition-colors cursor-pointer ${
                        active
                          ? 'bg-[#0b2744] border-sky-400/50 text-white'
                          : 'bg-[#040b14]/60 border-sky-200/10 text-slate-300 hover:border-sky-300/35'
                      }`}
                    >
                      <div className="flex items-center justify-between text-[11px] font-mono text-sky-300 mb-1.5 tabular-nums">
                        <span>{String(slide.id).padStart(2, '0')} · {slide.category}</span>
                        {done && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />}
                      </div>
                      <div className="text-sm font-medium leading-snug">{slide.title}</div>
                    </button>
                  );
                })}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Keyboard Shortcuts Modal */}
      <AnimatePresence>
        {showShortcuts && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setShowShortcuts(false)}
            className="fixed inset-0 bg-[#02070f]/80 backdrop-blur-md z-50 flex items-center justify-center p-4"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.96 }}
              onClick={(e) => e.stopPropagation()}
              className="ocean-glass rounded-2xl w-full max-w-sm p-6 space-y-4"
            >
              <div className="flex items-center justify-between">
                <h3 className="text-base font-semibold text-white">Keyboard Shortcuts</h3>
                <button
                  type="button"
                  onClick={() => setShowShortcuts(false)}
                  className="p-1 rounded-lg text-slate-400 hover:text-white cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="space-y-2.5 text-sm">
                {[
                  ['← / →', 'Previous / next lesson'],
                  ['F', 'Toggle & flip flashcard'],
                  ['B', 'Bookmark current lesson'],
                  ['S', 'Toggle lessons sidebar'],
                  ['G', 'Open course map'],
                  ['?', 'Show this shortcut guide'],
                  ['Esc', 'Close open panels'],
                ].map(([key, label]) => (
                  <div key={key} className="flex items-center justify-between gap-4">
                    <span className="text-slate-300">{label}</span>
                    <kbd className="px-2 py-0.5 rounded bg-white/5 border border-white/10 font-mono text-xs text-sky-300 shrink-0">
                      {key}
                    </kbd>
                  </div>
                ))}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Instructor Profile Modal */}
      <AnimatePresence>
        {showInstructor && <InstructorModal onClose={() => setShowInstructor(false)} />}
      </AnimatePresence>

      {/* Flashcard Review Hub Modal */}
      <AnimatePresence>
        {showFlashcardHub && (
          <FlashcardHub
            masteredIds={masteredCards}
            onToggleMastery={handleToggleCardMastery}
            onClose={() => setShowFlashcardHub(false)}
          />
        )}
      </AnimatePresence>

      {/* Troubleshooting Incident Lab Modal */}
      <AnimatePresence>
        {showTroubleshoot && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setShowTroubleshoot(false)}
            className="fixed inset-0 bg-[#02070f]/80 backdrop-blur-md z-50 flex items-center justify-center p-3 sm:p-5 overflow-y-auto"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.97, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.97, y: 10 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-5xl my-auto max-h-[92vh] overflow-y-auto custom-scrollbar"
            >
              <TroubleshootingLab
                resolvedIds={resolvedIncidents}
                onResolve={handleIncidentResolved}
                onClose={() => setShowTroubleshoot(false)}
              />
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* PDF Export Modal */}
      {showPdfExport && (
        <PdfExportModal
          slides={slides}
          currentIdx={currentIdx}
          bookmarkedIds={bookmarkedSlides}
          onClose={() => setShowPdfExport(false)}
        />
      )}
    </div>
  );
}
