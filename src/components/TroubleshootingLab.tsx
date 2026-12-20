import React, { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Copy,
  HelpCircle,
  Play,
  RefreshCw,
  ShieldCheck,
  Terminal as TerminalIcon,
  Wrench,
  X,
} from 'lucide-react';
import {
  TROUBLESHOOTING_SCENARIOS,
  type TroubleshootingScenario,
} from '../data/troubleshootingData';
import { GpuProgressBar } from './LearningMotion';
import {
  animateGentleShake,
  animateSuccessPulse,
  animateSvgPacket,
} from '../lib/motionSystem';

interface TroubleshootingLabProps {
  resolvedIds: string[];
  onResolve: (scenarioId: string) => void;
  onClose?: () => void;
}

interface LogLine {
  type: 'input' | 'output' | 'error' | 'success' | 'info';
  text: string;
}

export const TroubleshootingLab: React.FC<TroubleshootingLabProps> = ({
  resolvedIds,
  onResolve,
  onClose,
}) => {
  const [activeId, setActiveId] = useState(TROUBLESHOOTING_SCENARIOS[0].id);
  const [stepIdx, setStepIdx] = useState(0);
  const [inputCmd, setInputCmd] = useState('');
  const [showHint, setShowHint] = useState(false);
  const [copied, setCopied] = useState(false);
  const [isDone, setIsDone] = useState(false);
  const [logs, setLogs] = useState<LogLine[]>([]);

  const inputRef = useRef<HTMLInputElement>(null);
  const shellRef = useRef<HTMLDivElement>(null);
  const orbRef = useRef<SVGCircleElement>(null);
  const endRef = useRef<HTMLDivElement>(null);

  const scenario: TroubleshootingScenario =
    TROUBLESHOOTING_SCENARIOS.find((s) => s.id === activeId) || TROUBLESHOOTING_SCENARIOS[0];
  const step = scenario.steps[stepIdx];
  const progressPct = isDone
    ? 100
    : Math.round((stepIdx / scenario.steps.length) * 100);

  useEffect(() => {
    setStepIdx(0);
    setInputCmd('');
    setShowHint(false);
    setIsDone(false);
    setLogs([
      { type: 'info', text: `Incident active: ${scenario.title}` },
      { type: 'error', text: `Symptom: ${scenario.symptom}` },
      { type: 'output', text: '' },
    ]);
  }, [scenario.id, scenario.title, scenario.symptom]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }, [logs]);

  const runCommand = (raw: string) => {
    const trimmed = raw.trim();
    if (!trimmed) return;
    setInputCmd('');
    setShowHint(false);
    setLogs((prev) => [...prev, { type: 'input', text: trimmed }]);

    if (trimmed === 'clear') {
      setLogs([]);
      return;
    }

    const lower = trimmed.toLowerCase();
    const matched =
      step &&
      (lower === step.command.toLowerCase() ||
        step.keywords.every((k) => lower.includes(k.toLowerCase())));

    if (matched && step) {
      setLogs((prev) => [
        ...prev,
        ...step.output.split('\n').map((line) => ({ type: 'output' as const, text: line })),
        { type: 'success', text: `${step.phase} step complete.` },
        { type: 'output', text: '' },
      ]);
      animateSuccessPulse(shellRef.current);
      animateSvgPacket(orbRef.current, 90, 290, 0.55);

      if (stepIdx < scenario.steps.length - 1) {
        setStepIdx((i) => i + 1);
      } else {
        setIsDone(true);
        setLogs((prev) => [
          ...prev,
          { type: 'success', text: 'Incident resolved. System healthy.' },
          { type: 'output', text: '' },
        ]);
        onResolve(scenario.id);
      }
      return;
    }

    animateGentleShake(inputRef.current);
    setLogs((prev) => [
      ...prev,
      {
        type: 'error',
        text: `Not quite right for the ${step?.phase || 'current'} step. Press Tab to autocomplete or click Run.`,
      },
      { type: 'output', text: '' },
    ]);
  };

  const handleReset = () => {
    setStepIdx(0);
    setInputCmd('');
    setShowHint(false);
    setIsDone(false);
    setLogs([
      { type: 'info', text: `Scenario reset: ${scenario.title}` },
      { type: 'error', text: `Symptom: ${scenario.symptom}` },
      { type: 'output', text: '' },
    ]);
  };

  const handleCopy = () => {
    if (!step) return;
    navigator.clipboard?.writeText(step.command).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  return (
    <div className="ocean-glass rounded-2xl p-5 sm:p-6 space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="text-xs font-mono text-amber-300 inline-flex items-center gap-1.5">
            <Wrench className="w-3.5 h-3.5" />
            Incident Troubleshooting Lab · {resolvedIds.length}/{TROUBLESHOOTING_SCENARIOS.length}{' '}
            resolved
          </div>
          <h3 className="text-xl font-semibold text-white mt-1">
            Fix Broken Containers Under Pressure
          </h3>
        </div>
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            aria-label="Close troubleshooting lab"
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/5 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Scenario Selector Tabs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
        {TROUBLESHOOTING_SCENARIOS.map((item) => {
          const active = item.id === scenario.id;
          const resolved = resolvedIds.includes(item.id);
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveId(item.id)}
              className={`text-left rounded-xl p-3 border transition-colors cursor-pointer ${
                active
                  ? 'bg-[#0b2744]/90 border-sky-400/50 text-white'
                  : 'bg-[#040b14]/55 border-sky-200/10 text-slate-300 hover:border-sky-300/30'
              }`}
            >
              <div className="flex items-center justify-between text-[11px] font-mono mb-1">
                <span
                  className={
                    resolved
                      ? 'text-emerald-300'
                      : item.severity === 'Critical'
                      ? 'text-amber-300'
                      : 'text-sky-300'
                  }
                >
                  {resolved ? 'Resolved' : item.severity}
                </span>
                {resolved ? (
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                ) : (
                  <span className="text-slate-500">{item.estimatedTime}</span>
                )}
              </div>
              <div className="text-xs font-semibold leading-snug">{item.title}</div>
            </button>
          );
        })}
      </div>

      {/* Visual Fault -> Recovery SVG Strip */}
      <div className="rounded-xl bg-[#040b14]/70 border border-sky-200/12 px-4 py-3 flex flex-col md:flex-row items-center justify-between gap-4">
        <p className="text-xs text-slate-300 leading-relaxed max-w-xl">{scenario.briefing}</p>

        <svg
          viewBox="0 0 380 56"
          className="w-full md:w-[320px] h-[52px] shrink-0"
          role="img"
          aria-label="Incident health state transition"
        >
          <line
            x1="120"
            y1="28"
            x2="260"
            y2="28"
            stroke={isDone ? 'rgba(52,211,153,0.65)' : 'rgba(251,191,36,0.45)'}
            strokeWidth="2"
            strokeDasharray={isDone ? undefined : '4 4'}
          />
          <circle ref={orbRef} cx="90" cy="28" r="4" fill={isDone ? '#34d399' : '#38bdf8'} opacity="0" />

          <rect
            x="4"
            y="8"
            width="124"
            height="40"
            rx="10"
            fill={isDone ? 'rgba(15, 23, 42, 0.5)' : 'rgba(120, 53, 15, 0.25)'}
            stroke={isDone ? 'rgba(148,163,184,0.2)' : 'rgba(251,191,36,0.45)'}
          />
          <text x="16" y="25" fill="#fde68a" fontSize="9.5" fontFamily="JetBrains Mono, monospace">
            {scenario.brokenState.container}
          </text>
          <text x="16" y="39" fill="#94a3b8" fontSize="9" fontFamily="JetBrains Mono, monospace">
            {scenario.brokenState.status}
          </text>

          <rect
            x="252"
            y="8"
            width="124"
            height="40"
            rx="10"
            fill={isDone ? 'rgba(6, 78, 59, 0.35)' : 'rgba(15, 23, 42, 0.5)'}
            stroke={isDone ? 'rgba(52,211,153,0.55)' : 'rgba(148,163,184,0.2)'}
          />
          <text x="264" y="25" fill={isDone ? '#6ee7b7' : '#cbd5e1'} fontSize="9.5" fontFamily="JetBrains Mono, monospace">
            {scenario.fixedState.container}
          </text>
          <text x="264" y="39" fill="#94a3b8" fontSize="9" fontFamily="JetBrains Mono, monospace">
            {isDone ? scenario.fixedState.status : 'Target state'}
          </text>
        </svg>
      </div>

      {/* Main Split: Guide + Terminal */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
        <div className="xl:col-span-5 rounded-2xl bg-[#040b14]/55 border border-sky-200/12 p-4 space-y-4">
          <div className="flex items-center justify-between text-xs font-mono">
            <span className="text-sky-300">
              {isDone ? 'All steps complete' : `Step ${stepIdx + 1} / ${scenario.steps.length}`}
            </span>
            <span className="text-slate-400 tabular-nums">{progressPct}%</span>
          </div>
          <GpuProgressBar
            progress={progressPct}
            trackClassName="h-1.5 rounded-full bg-slate-800/80 overflow-hidden"
            barClassName="h-full w-full rounded-full bg-gradient-to-r from-amber-400 to-emerald-400"
          />

          {!isDone && step ? (
            <div className="space-y-3">
              <div className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-200">
                <AlertTriangle className="w-3.5 h-3.5" />
                {step.phase}
              </div>
              <p className="text-sm text-slate-200 leading-relaxed">{step.prompt}</p>

              <div className="rounded-lg bg-[#071627] border border-sky-200/15 px-3 py-2.5 flex items-center justify-between gap-2">
                <code className="text-xs font-mono text-sky-300 break-all">{step.command}</code>
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={handleCopy}
                    aria-label="Copy fix command"
                    className="p-1.5 rounded-md text-slate-400 hover:text-white cursor-pointer"
                  >
                    {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                  </button>
                  <button
                    type="button"
                    onClick={() => runCommand(step.command)}
                    className="px-2.5 py-1 rounded-md bg-[#2496ed] hover:bg-[#1e88da] text-white text-[11px] font-medium inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Play className="w-3 h-3" />
                    Run
                  </button>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setShowHint((h) => !h)}
                className="inline-flex items-center gap-1.5 text-xs text-slate-400 hover:text-sky-300 cursor-pointer"
              >
                <HelpCircle className="w-3.5 h-3.5" />
                {showHint ? 'Hide hint' : 'Show hint'}
              </button>
              {showHint && <p className="text-xs text-sky-200/90 leading-relaxed">{step.hint}</p>}
            </div>
          ) : (
            <div className="rounded-xl bg-emerald-950/25 border border-emerald-400/30 p-4 space-y-2">
              <div className="flex items-center gap-2 text-sm font-semibold text-emerald-300">
                <ShieldCheck className="w-4 h-4" />
                Post-Mortem Takeaway
              </div>
              <p className="text-xs text-slate-300 leading-relaxed">{scenario.postMortem}</p>
            </div>
          )}
        </div>

        <div
          ref={shellRef}
          onClick={() => inputRef.current?.focus()}
          className="xl:col-span-7 rounded-2xl border border-sky-200/12 overflow-hidden flex flex-col min-h-[300px] max-h-[390px] bg-[#030911]/85 will-change-transform"
        >
          <div className="px-4 py-2.5 border-b border-sky-200/10 bg-[#040b14]/80 flex items-center justify-between text-xs font-mono text-slate-300">
            <span className="inline-flex items-center gap-2">
              <TerminalIcon className="w-3.5 h-3.5 text-amber-300" />
              ops@prod-cluster:~
            </span>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                handleReset();
              }}
              className="text-slate-400 hover:text-white inline-flex items-center gap-1 cursor-pointer"
            >
              <RefreshCw className="w-3 h-3" />
              Reset
            </button>
          </div>

          <div className="flex-1 p-4 overflow-y-auto custom-scrollbar font-mono text-xs space-y-1">
            {logs.map((line, i) => (
              <div
                key={i}
                className={
                  line.type === 'input'
                    ? 'text-white flex gap-2'
                    : line.type === 'error'
                    ? 'text-amber-300'
                    : line.type === 'success'
                    ? 'text-emerald-300'
                    : line.type === 'info'
                    ? 'text-sky-300'
                    : 'text-slate-300 whitespace-pre-wrap'
                }
              >
                {line.type === 'input' && <span className="text-sky-400 shrink-0">$</span>}
                <span className="break-all">{line.text}</span>
              </div>
            ))}
            <div ref={endRef} />
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              runCommand(inputCmd);
            }}
            className="px-4 py-2.5 border-t border-sky-200/10 bg-[#040b14]/90 flex items-center gap-2"
          >
            <span className="font-mono text-xs text-sky-400">$</span>
            <input
              ref={inputRef}
              type="text"
              value={inputCmd}
              onChange={(e) => setInputCmd(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Tab' && step && !isDone) {
                  e.preventDefault();
                  setInputCmd(step.command);
                }
              }}
              placeholder={step && !isDone ? `Press Tab for "${step.command}"` : 'Incident resolved'}
              autoComplete="off"
              spellCheck={false}
              className="flex-1 bg-transparent text-xs font-mono text-white placeholder:text-slate-500 focus:outline-none"
            />
            <button
              type="submit"
              disabled={!inputCmd.trim()}
              className="px-3 py-1 rounded-md bg-[#2496ed] text-white text-xs font-medium disabled:opacity-40 cursor-pointer"
            >
              Run
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};
