import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Box,
  Check,
  CheckCircle2,
  Copy,
  HardDrive,
  HelpCircle,
  Layers,
  Network,
  Play,
  RefreshCw,
  Terminal as TerminalIcon,
} from 'lucide-react';
import { LabDetails, LabStep } from '../types';
import { AnimatedNumber, GpuProgressBar } from './LearningMotion';
import { animateGentleShake, animateSuccessPulse } from '../lib/motionSystem';
import { ContainerTopology } from './ContainerTopology';

interface TerminalSimulatorProps {
  labDetails: LabDetails;
  onLabComplete: () => void;
}

interface HistoryLine {
  type: 'input' | 'output' | 'error' | 'success' | 'info';
  text: string;
}

interface EngineState {
  images: string[];
  containers: { name: string; image: string; status: string }[];
  volumes: string[];
  networks: string[];
}

const INITIAL_ENGINE: EngineState = {
  images: [],
  containers: [],
  volumes: [],
  networks: ['bridge', 'host', 'none'],
};

function updateEngineFromCommand(prev: EngineState, cmd: string): EngineState {
  const lower = cmd.toLowerCase();
  const next: EngineState = {
    images: [...prev.images],
    containers: [...prev.containers],
    volumes: [...prev.volumes],
    networks: [...prev.networks],
  };

  if (lower.startsWith('docker pull ')) {
    const img = cmd.trim().split(/\s+/)[2] || 'alpine:latest';
    if (!next.images.includes(img)) next.images.push(img);
  }

  if (lower.startsWith('docker build')) {
    const tagMatch = cmd.match(/-t\s+([^\s]+)/);
    const img = tagMatch ? tagMatch[1] : 'custom-app:latest';
    if (!next.images.includes(img)) next.images.push(img);
  }

  if (lower.startsWith('docker run')) {
    const nameMatch = cmd.match(/--name\s+([^\s]+)/);
    const tokens = cmd.trim().split(/\s+/);
    const candidateImg = tokens[tokens.length - 1] || 'nginx:alpine';
    const image = candidateImg.startsWith('-') ? 'nginx:alpine' : candidateImg;
    const name = nameMatch ? nameMatch[1] : `ctr-${next.containers.length + 1}`;
    if (!next.images.includes(image)) next.images.push(image);
    const existing = next.containers.find((c) => c.name === name);
    if (!existing) {
      next.containers.push({ name, image, status: 'Up' });
    } else {
      existing.status = 'Up';
    }
  }

  if (lower.startsWith('docker stop ')) {
    const target = cmd.trim().split(/\s+/).pop();
    next.containers = next.containers.map((c) =>
      c.name === target ? { ...c, status: 'Exited' } : c
    );
  }

  if (lower.startsWith('docker rm ')) {
    const target = cmd.trim().split(/\s+/).pop();
    next.containers = next.containers.filter((c) => c.name !== target);
  }

  if (lower.startsWith('docker volume create ')) {
    const vol = cmd.trim().split(/\s+/).pop();
    if (vol && !next.volumes.includes(vol)) next.volumes.push(vol);
  }

  if (lower.startsWith('docker network create ')) {
    const net = cmd.trim().split(/\s+/).pop();
    if (net && !next.networks.includes(net)) next.networks.push(net);
  }

  if (lower.includes('docker compose up') || lower.includes('docker-compose up')) {
    if (!next.containers.find((c) => c.name === 'web-api')) {
      next.containers.push({ name: 'web-api', image: 'compose-web:latest', status: 'Up' });
    }
    if (!next.containers.find((c) => c.name === 'redis-cache')) {
      next.containers.push({ name: 'redis-cache', image: 'redis:alpine', status: 'Up' });
    }
    if (!next.networks.includes('app_default')) next.networks.push('app_default');
  }

  if (lower.includes('docker compose down') || lower.includes('docker-compose down')) {
    next.containers = [];
  }

  return next;
}

export const TerminalSimulator: React.FC<TerminalSimulatorProps> = ({
  labDetails,
  onLabComplete,
}) => {
  const [currentStepIdx, setCurrentStepIdx] = useState(0);
  const [inputCommand, setInputCommand] = useState('');
  const [cmdHistory, setCmdHistory] = useState<string[]>([]);
  const [historyCursor, setHistoryCursor] = useState(-1);
  const [terminalLines, setTerminalLines] = useState<HistoryLine[]>([]);
  const [isExecuting, setIsExecuting] = useState(false);
  const [completedSteps, setCompletedSteps] = useState<boolean[]>([]);
  const [isLabFinished, setIsLabFinished] = useState(false);
  const [showHint, setShowHint] = useState(false);
  const [copiedCmd, setCopiedCmd] = useState(false);
  const [engine, setEngine] = useState<EngineState>(INITIAL_ENGINE);
  const [topoPulseKey, setTopoPulseKey] = useState(0);

  const terminalEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const terminalShellRef = useRef<HTMLDivElement>(null);
  const runIdRef = useRef(0);

  const activeStep: LabStep | undefined = labDetails.steps[currentStepIdx];
  const completedCount = completedSteps.filter(Boolean).length;
  const progressPct = labDetails.steps.length
    ? Math.round((completedCount / labDetails.steps.length) * 100)
    : 0;

  useEffect(() => {
    runIdRef.current += 1;
    setCurrentStepIdx(0);
    setInputCommand('');
    setCmdHistory([]);
    setHistoryCursor(-1);
    setCompletedSteps(new Array(labDetails.steps.length).fill(false));
    setIsLabFinished(false);
    setShowHint(false);
    setIsExecuting(false);
    setEngine(INITIAL_ENGINE);
    setTerminalLines([
      {
        type: 'info',
        text: `Sandbox ready · ${labDetails.labId.toUpperCase()} (${labDetails.difficulty})`,
      },
      {
        type: 'output',
        text: `Type 'help' for built-in commands, press Tab to autocomplete, or run the step command.`,
      },
      { type: 'output', text: '' },
    ]);
  }, [labDetails]);

  useEffect(() => {
    terminalEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }, [terminalLines]);

  const appendLines = (lines: HistoryLine[]) => {
    setTerminalLines((prev) => [...prev, ...lines]);
  };

  const handleCopyCommand = () => {
    if (!activeStep) return;
    navigator.clipboard?.writeText(activeStep.command).catch(() => {});
    setCopiedCmd(true);
    setTimeout(() => setCopiedCmd(false), 1600);
  };

  const executeCommand = async (rawCommand: string) => {
    const trimmed = rawCommand.trim();
    if (!trimmed || isExecuting) return;

    const myRunId = runIdRef.current;
    setIsExecuting(true);
    setShowHint(false);
    setInputCommand('');
    setCmdHistory((prev) => [trimmed, ...prev.filter((c) => c !== trimmed)].slice(0, 30));
    setHistoryCursor(-1);

    appendLines([{ type: 'input', text: trimmed }]);

    if (trimmed === 'clear') {
      setTerminalLines([]);
      setIsExecuting(false);
      return;
    }

    if (trimmed === 'help') {
      appendLines([
        { type: 'output', text: 'Built-in sandbox commands:' },
        { type: 'output', text: '  docker ps          List simulated running containers' },
        { type: 'output', text: '  docker images      List local cached images' },
        { type: 'output', text: '  docker volume ls   List named volumes' },
        { type: 'output', text: '  docker network ls  List Docker networks' },
        { type: 'output', text: '  pwd / ls           Inspect sandbox directory' },
        { type: 'output', text: '  clear              Clear terminal output' },
        { type: 'output', text: '' },
      ]);
      setIsExecuting(false);
      return;
    }

    if (trimmed === 'pwd') {
      appendLines([
        { type: 'output', text: '/home/docker/masterclass' },
        { type: 'output', text: '' },
      ]);
      setIsExecuting(false);
      return;
    }

    if (trimmed === 'ls' || trimmed === 'ls -la') {
      appendLines([
        { type: 'output', text: 'Dockerfile   docker-compose.yml   app/   package.json' },
        { type: 'output', text: '' },
      ]);
      setIsExecuting(false);
      return;
    }

    const matchesActiveStep =
      activeStep &&
      (trimmed === activeStep.command.trim() ||
        trimmed.toLowerCase().includes(activeStep.validationKeyword.toLowerCase()));

    if (matchesActiveStep && activeStep) {
      const outputLines = activeStep.expectedOutput.split('\n');
      for (const line of outputLines) {
        await new Promise((res) => setTimeout(res, 75));
        if (runIdRef.current !== myRunId) return;
        appendLines([{ type: 'output', text: line }]);
      }

      if (runIdRef.current !== myRunId) return;
      setEngine((prev) => updateEngineFromCommand(prev, trimmed));
      setTopoPulseKey((k) => k + 1);
      animateSuccessPulse(terminalShellRef.current);

      const nextCompleted = [...completedSteps];
      nextCompleted[currentStepIdx] = true;
      setCompletedSteps(nextCompleted);

      appendLines([
        { type: 'success', text: `Step ${currentStepIdx + 1} verified.` },
        { type: 'output', text: '' },
      ]);

      if (currentStepIdx < labDetails.steps.length - 1) {
        setCurrentStepIdx((idx) => idx + 1);
      } else {
        setIsLabFinished(true);
        appendLines([
          {
            type: 'success',
            text: `All ${labDetails.steps.length} steps complete. Lab marked finished.`,
          },
          { type: 'output', text: '' },
        ]);
        onLabComplete();
      }

      setIsExecuting(false);
      return;
    }

    // Handle ad-hoc docker inspection commands
    if (trimmed === 'docker ps' || trimmed === 'docker ps -a') {
      if (engine.containers.length === 0) {
        appendLines([
          { type: 'output', text: 'CONTAINER ID   IMAGE   COMMAND   STATUS   NAMES' },
          { type: 'output', text: '(no containers yet — run a lab step to launch one)' },
          { type: 'output', text: '' },
        ]);
      } else {
        appendLines([
          { type: 'output', text: 'CONTAINER ID   IMAGE              STATUS   NAMES' },
          ...engine.containers.map((c, idx) => ({
            type: 'output' as const,
            text: `a1f8c09d${idx}e2b   ${c.image.padEnd(18)} ${c.status.padEnd(8)} ${c.name}`,
          })),
          { type: 'output', text: '' },
        ]);
      }
      setIsExecuting(false);
      return;
    }

    if (trimmed === 'docker images') {
      if (engine.images.length === 0) {
        appendLines([
          { type: 'output', text: 'REPOSITORY   TAG   IMAGE ID   SIZE' },
          { type: 'output', text: '(local image cache is empty)' },
          { type: 'output', text: '' },
        ]);
      } else {
        appendLines([
          { type: 'output', text: 'REPOSITORY            IMAGE ID       SIZE' },
          ...engine.images.map((img, idx) => ({
            type: 'output' as const,
            text: `${img.padEnd(21)} 8c2e7b4a${idx}1f   ~28MB`,
          })),
          { type: 'output', text: '' },
        ]);
      }
      setIsExecuting(false);
      return;
    }

    if (trimmed === 'docker volume ls') {
      appendLines([
        { type: 'output', text: 'DRIVER    VOLUME NAME' },
        ...(engine.volumes.length
          ? engine.volumes.map((v) => ({ type: 'output' as const, text: `local     ${v}` }))
          : [{ type: 'output' as const, text: '(no custom volumes created yet)' }]),
        { type: 'output', text: '' },
      ]);
      setIsExecuting(false);
      return;
    }

    if (trimmed === 'docker network ls') {
      appendLines([
        { type: 'output', text: 'NETWORK ID     NAME' },
        ...engine.networks.map((n, idx) => ({
          type: 'output' as const,
          text: `7f1a4d9b00${idx}e   ${n}`,
        })),
        { type: 'output', text: '' },
      ]);
      setIsExecuting(false);
      return;
    }

    animateGentleShake(inputRef.current);
    appendLines([
      {
        type: 'error',
        text: activeStep
          ? `Command didn't match Step ${currentStepIdx + 1}. Try Tab to autocomplete or click Run.`
          : `Unrecognized command: ${trimmed}`,
      },
      { type: 'output', text: '' },
    ]);
    setIsExecuting(false);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Tab' && activeStep && !isLabFinished) {
      e.preventDefault();
      setInputCommand(activeStep.command);
      return;
    }
    if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (cmdHistory.length === 0) return;
      const nextCursor = Math.min(historyCursor + 1, cmdHistory.length - 1);
      setHistoryCursor(nextCursor);
      setInputCommand(cmdHistory[nextCursor]);
      return;
    }
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (historyCursor <= 0) {
        setHistoryCursor(-1);
        setInputCommand('');
        return;
      }
      const nextCursor = historyCursor - 1;
      setHistoryCursor(nextCursor);
      setInputCommand(cmdHistory[nextCursor]);
    }
  };

  const handleReset = () => {
    runIdRef.current += 1;
    setCurrentStepIdx(0);
    setInputCommand('');
    setCompletedSteps(new Array(labDetails.steps.length).fill(false));
    setIsLabFinished(false);
    setShowHint(false);
    setIsExecuting(false);
    setEngine(INITIAL_ENGINE);
    setTerminalLines([
      { type: 'info', text: 'Sandbox reset. Ready to start from Step 1.' },
      { type: 'output', text: '' },
    ]);
  };

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
        {/* Left Step Guide */}
        <div className="xl:col-span-5 ocean-glass rounded-2xl p-5 flex flex-col justify-between gap-5">
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-3">
              <div>
                <div className="text-xs font-mono text-sky-300">
                  {labDetails.difficulty} · {labDetails.timeEstimate}
                </div>
                <h4 className="text-base font-semibold text-white mt-0.5">Lab Guide</h4>
              </div>
              <span className="text-xs font-mono text-slate-300 tabular-nums">
                {completedCount}/{labDetails.steps.length} done
              </span>
            </div>

            <GpuProgressBar
              progress={progressPct}
              trackClassName="h-1.5 rounded-full bg-slate-800/80 overflow-hidden"
              barClassName="h-full w-full rounded-full bg-gradient-to-r from-[#2496ed] to-emerald-400"
            />

            <div className="space-y-1.5 max-h-[220px] overflow-y-auto custom-scrollbar pr-1">
              {labDetails.steps.map((step, idx) => {
                const isDone = completedSteps[idx];
                const isCurrent = idx === currentStepIdx && !isLabFinished;
                return (
                  <button
                    key={step.title}
                    type="button"
                    onClick={() => setCurrentStepIdx(idx)}
                    className={`w-full text-left px-3 py-2 rounded-lg border text-xs flex items-center gap-2.5 transition-colors cursor-pointer ${
                      isCurrent
                        ? 'bg-[#0c2744]/85 border-sky-400/45 text-white'
                        : isDone
                        ? 'bg-emerald-950/20 border-emerald-400/20 text-emerald-200'
                        : 'bg-[#040b14]/45 border-sky-200/10 text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {isDone ? (
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                    ) : (
                      <span className="w-4 h-4 rounded-full border border-current flex items-center justify-center text-[10px] font-mono shrink-0 tabular-nums">
                        {idx + 1}
                      </span>
                    )}
                    <span className="truncate">{step.title}</span>
                  </button>
                );
              })}
            </div>

            <AnimatePresence mode="wait">
              {activeStep && !isLabFinished ? (
                <motion.div
                  key={currentStepIdx}
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -4 }}
                  transition={{ duration: 0.16 }}
                  className="rounded-xl bg-[#040b14]/70 border border-sky-200/12 p-4 space-y-3"
                >
                  <p className="text-sm text-slate-200 leading-relaxed">{activeStep.instruction}</p>

                  <div className="rounded-lg bg-[#071627] border border-sky-200/15 px-3 py-2.5 flex items-center justify-between gap-2">
                    <code className="text-xs font-mono text-sky-300 break-all">
                      {activeStep.command}
                    </code>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={handleCopyCommand}
                        aria-label="Copy command"
                        className="p-1.5 rounded-md text-slate-400 hover:text-white hover:bg-white/5 transition-colors cursor-pointer"
                      >
                        {copiedCmd ? (
                          <Check className="w-3.5 h-3.5 text-emerald-400" />
                        ) : (
                          <Copy className="w-3.5 h-3.5" />
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => executeCommand(activeStep.command)}
                        disabled={isExecuting}
                        className="px-2.5 py-1 rounded-md bg-[#2496ed] hover:bg-[#1e88da] text-white text-[11px] font-medium flex items-center gap-1 transition-colors disabled:opacity-50 cursor-pointer"
                      >
                        <Play className="w-3 h-3" />
                        Run
                      </button>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => setShowHint((h) => !h)}
                    className="inline-flex items-center gap-1.5 text-xs text-slate-400 hover:text-sky-300 transition-colors cursor-pointer"
                  >
                    <HelpCircle className="w-3.5 h-3.5" />
                    {showHint ? 'Hide hint' : 'Need a hint?'}
                  </button>

                  {showHint && (
                    <p className="text-xs text-sky-200/90 leading-relaxed pt-1">
                      {activeStep.hint}
                    </p>
                  )}
                </motion.div>
              ) : (
                <motion.div
                  initial={{ opacity: 0, scale: 0.98 }}
                  animate={{ opacity: 1, scale: 1 }}
                  className="rounded-xl bg-emerald-950/25 border border-emerald-400/30 p-4 space-y-2"
                >
                  <div className="flex items-center gap-2 text-emerald-300 font-semibold text-sm">
                    <CheckCircle2 className="w-4 h-4" />
                    Lab completed
                  </div>
                  <p className="text-xs text-slate-300 leading-relaxed">
                    Every command in this module was verified. Use{' '}
                    <code className="text-sky-300">docker ps</code> or{' '}
                    <code className="text-sky-300">docker images</code> to inspect state.
                  </p>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>

        {/* Right Interactive Terminal */}
        <div
          ref={terminalShellRef}
          onClick={() => inputRef.current?.focus()}
          className="xl:col-span-7 ocean-glass rounded-2xl overflow-hidden flex flex-col min-h-[380px] max-h-[500px] will-change-transform"
        >
          <div className="px-4 py-3 border-b border-sky-200/12 bg-[#040b14]/70 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-xs font-mono text-slate-300">
              <TerminalIcon className="w-3.5 h-3.5 text-sky-300" />
              <span>docker@masterclass:~/tutorial</span>
            </div>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                handleReset();
              }}
              className="text-xs text-slate-400 hover:text-white inline-flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <RefreshCw className="w-3 h-3" />
              Reset
            </button>
          </div>

          <div className="flex-1 p-4 overflow-y-auto custom-scrollbar font-mono text-xs leading-relaxed space-y-1 bg-[#030911]/75">
            {terminalLines.map((line, idx) => (
              <div
                key={idx}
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
            <div ref={terminalEndRef} />
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              executeCommand(inputCommand);
            }}
            className="px-4 py-3 border-t border-sky-200/12 bg-[#040b14]/85 flex items-center gap-2"
          >
            <span className="font-mono text-xs text-sky-400 shrink-0">$</span>
            <input
              ref={inputRef}
              type="text"
              value={inputCommand}
              onChange={(e) => setInputCommand(e.target.value)}
              onKeyDown={handleKeyDown}
              disabled={isExecuting}
              placeholder={
                activeStep && !isLabFinished
                  ? `Type command or press Tab for "${activeStep.command}"`
                  : 'Type docker ps, docker images, or help'
              }
              autoComplete="off"
              spellCheck={false}
              className="flex-1 bg-transparent text-xs font-mono text-white placeholder:text-slate-500 focus:outline-none"
            />
            <button
              type="submit"
              disabled={isExecuting || !inputCommand.trim()}
              className="px-3 py-1 rounded-md bg-[#2496ed]/90 hover:bg-[#2496ed] text-white text-xs font-medium disabled:opacity-40 transition-colors cursor-pointer"
            >
              Enter
            </button>
          </form>
        </div>
      </div>

      {/* Live Animated SVG Container Topology */}
      <ContainerTopology engine={engine} pulseKey={topoPulseKey} />

      {/* Live Simulated Engine State Strip */}
      <div className="ocean-glass-subtle rounded-xl px-4 py-3 grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
        <div className="flex items-center gap-2.5">
          <Layers className="w-4 h-4 text-sky-300 shrink-0" />
          <div className="min-w-0">
            <div className="text-slate-400">Images</div>
            <div className="font-mono text-white truncate">
              <AnimatedNumber value={engine.images.length} suffix=" cached" duration={0.28} />
            </div>
          </div>
        </div>
        <div className="flex items-center gap-2.5">
          <Box className="w-4 h-4 text-emerald-300 shrink-0" />
          <div className="min-w-0">
            <div className="text-slate-400">Containers</div>
            <div className="font-mono text-white truncate">
              <AnimatedNumber
                value={engine.containers.filter((c) => c.status === 'Up').length}
                suffix=" running"
                duration={0.28}
              />
            </div>
          </div>
        </div>
        <div className="flex items-center gap-2.5">
          <HardDrive className="w-4 h-4 text-amber-300 shrink-0" />
          <div className="min-w-0">
            <div className="text-slate-400">Volumes</div>
            <div className="font-mono text-white truncate">
              <AnimatedNumber value={engine.volumes.length} suffix=" named" duration={0.28} />
            </div>
          </div>
        </div>
        <div className="flex items-center gap-2.5">
          <Network className="w-4 h-4 text-sky-200 shrink-0" />
          <div className="min-w-0">
            <div className="text-slate-400">Networks</div>
            <div className="font-mono text-white truncate">
              <AnimatedNumber value={engine.networks.length} suffix=" active" duration={0.28} />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
