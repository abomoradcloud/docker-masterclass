import React, { useRef, useState } from 'react';
import { CheckCircle2, HelpCircle, XCircle } from 'lucide-react';
import { animateGentleShake, animateSuccessPulse } from '../lib/motionSystem';

interface CheckpointQuestion {
  prompt: string;
  options: string[];
  answerIdx: number;
  note: string;
}

const CHECKPOINTS: Record<string, { label: string; questions: CheckpointQuestion[] }> = {
  'VMs vs Containers': {
    label: 'Quick Architecture Check',
    questions: [
      {
        prompt: 'What do Docker containers share that Virtual Machines duplicate?',
        options: ['The host OS kernel', 'Application source code', 'A separate hypervisor per container'],
        answerIdx: 0,
        note: 'Sharing the host kernel makes containers lightweight and fast to boot.',
      },
      {
        prompt: 'Which Linux feature caps how much CPU or RAM a container may use?',
        options: ['Namespaces', 'Control groups (cgroups)', 'Port mapping'],
        answerIdx: 1,
        note: 'Namespaces isolate visibility while cgroups enforce resource limits.',
      },
    ],
  },
  'Docker Jargon-Free': {
    label: 'Quick Concept Check',
    questions: [
      {
        prompt: 'What is the difference between a Docker image and a container?',
        options: [
          'An image is a read-only template; a container is a running instance',
          'Images only store databases',
          'Containers can never be deleted',
        ],
        answerIdx: 0,
        note: 'Think of an image as a blueprint and each container as a live house built from it.',
      },
      {
        prompt: 'Where should database files live so they survive docker rm?',
        options: ['Inside the container writable layer', 'In a named Docker volume', 'Inside the Dockerfile'],
        answerIdx: 1,
        note: 'Named volumes decouple persistent state from ephemeral container lifecycles.',
      },
    ],
  },
  'Cheat Sheet': {
    label: 'CLI Recall Check',
    questions: [
      {
        prompt: 'Which flag publishes host port 8080 to container port 80?',
        options: ['-p 8080:80', '-v 8080:80', '-e 8080:80'],
        answerIdx: 0,
        note: 'Always write hostPort:containerPort with -p.',
      },
      {
        prompt: 'Which command lists both running AND exited containers?',
        options: ['docker images', 'docker ps -a', 'docker stats'],
        answerIdx: 1,
        note: 'Adding -a reveals stopped containers so you can inspect exit codes and logs.',
      },
    ],
  },
};

interface ChapterCheckpointProps {
  category: string;
}

export const ChapterCheckpoint: React.FC<ChapterCheckpointProps> = ({ category }) => {
  const data = CHECKPOINTS[category];
  const [selected, setSelected] = useState<Record<number, number>>({});
  const cardRefs = useRef<(HTMLDivElement | null)[]>([]);

  if (!data) return null;

  const handlePick = (qIdx: number, optIdx: number) => {
    setSelected((prev) => ({ ...prev, [qIdx]: optIdx }));
    const isCorrect = optIdx === data.questions[qIdx].answerIdx;
    if (isCorrect) animateSuccessPulse(cardRefs.current[qIdx]);
    else animateGentleShake(cardRefs.current[qIdx]);
  };

  return (
    <div className="ocean-glass-subtle rounded-2xl p-5 space-y-4">
      <div className="flex items-center gap-2 text-xs font-mono text-sky-300">
        <HelpCircle className="w-3.5 h-3.5" />
        <span>{data.label}</span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {data.questions.map((q, qIdx) => {
          const picked = selected[qIdx];
          const answered = picked !== undefined;
          const correct = picked === q.answerIdx;

          return (
            <div
              key={q.prompt}
              ref={(el) => {
                cardRefs.current[qIdx] = el;
              }}
              className="rounded-xl bg-[#040b14]/60 border border-sky-200/10 p-4 space-y-3 will-change-transform"
            >
              <p className="text-xs sm:text-sm font-medium text-white leading-snug">{q.prompt}</p>
              <div className="space-y-1.5">
                {q.options.map((opt, optIdx) => {
                  const chosen = picked === optIdx;
                  const isAnswer = optIdx === q.answerIdx;
                  let cls =
                    'bg-[#071627]/70 border-sky-200/10 text-slate-300 hover:border-sky-300/35';
                  if (answered) {
                    if (isAnswer) cls = 'bg-emerald-950/35 border-emerald-400/45 text-emerald-100';
                    else if (chosen) cls = 'bg-amber-950/30 border-amber-400/45 text-amber-100';
                    else cls = 'bg-[#040b14]/40 border-white/5 text-slate-500';
                  }

                  return (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => handlePick(qIdx, optIdx)}
                      className={`w-full text-left px-3 py-2 rounded-lg border text-xs transition-colors flex items-center justify-between gap-2 cursor-pointer ${cls}`}
                    >
                      <span>{opt}</span>
                      {answered && isAnswer && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />}
                      {answered && chosen && !isAnswer && <XCircle className="w-3.5 h-3.5 text-amber-300 shrink-0" />}
                    </button>
                  );
                })}
              </div>
              {answered && (
                <p className={`text-[11px] leading-relaxed ${correct ? 'text-emerald-300' : 'text-amber-200'}`}>
                  {q.note}
                </p>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};
