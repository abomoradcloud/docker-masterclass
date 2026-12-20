import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Check, ChevronDown, Copy, Search, Terminal } from 'lucide-react';
import { slides } from '../slidesData';
import { CommandCheat } from '../types';

interface CheatSheetProps {
  initialCategory?: string;
}

export const CheatSheetDetailsView: React.FC<CheatSheetProps> = ({ initialCategory }) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [activeCategoryFilter, setActiveCategoryFilter] = useState(initialCategory || 'All');
  const [copiedCmd, setCopiedCmd] = useState<string | null>(null);
  const [expandedCommand, setExpandedCommand] = useState<string | null>(null);

  const allCheatSheetSlides = slides.filter((s) => s.type === 'cheatsheet');
  const categoriesList = [
    'All',
    ...(allCheatSheetSlides
      .map((s) => s.cheatSheetDetails?.categoryName)
      .filter(Boolean) as string[]),
  ];

  const allCommandsFlat: { category: string; commandData: CommandCheat }[] = [];
  allCheatSheetSlides.forEach((slide) => {
    slide.cheatSheetDetails?.commands.forEach((cmd) => {
      allCommandsFlat.push({
        category: slide.cheatSheetDetails!.categoryName,
        commandData: cmd,
      });
    });
  });

  const handleCopyCommand = (command: string) => {
    navigator.clipboard?.writeText(command).catch(() => {});
    setCopiedCmd(command);
    setTimeout(() => setCopiedCmd(null), 1600);
  };

  const query = searchQuery.toLowerCase().trim();
  const filteredCommands = allCommandsFlat.filter((item) => {
    const matchesSearch =
      !query ||
      item.commandData.command.toLowerCase().includes(query) ||
      item.commandData.description.toLowerCase().includes(query) ||
      item.commandData.syntax.toLowerCase().includes(query) ||
      item.commandData.example?.toLowerCase().includes(query);

    const matchesCategory =
      activeCategoryFilter === 'All' || item.category === activeCategoryFilter;

    return matchesSearch && matchesCategory;
  });

  return (
    <div className="ocean-glass rounded-2xl p-6 space-y-5">
      <div className="flex flex-col md:flex-row gap-4 justify-between items-start md:items-center">
        <div>
          <h4 className="text-base font-semibold text-white flex items-center gap-2">
            <Terminal className="w-4 h-4 text-sky-300" />
            Command Reference
          </h4>
          <p className="text-xs text-slate-400 mt-0.5">
            Search, filter, and copy everyday Docker CLI commands with annotated flags.
          </p>
        </div>

        <div className="relative w-full md:w-72">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Filter commands or flags..."
            className="w-full bg-[#040b14]/80 border border-sky-200/15 rounded-lg pl-9 pr-3 py-2 text-xs text-white placeholder:text-slate-500 focus:border-sky-400 focus:outline-none"
          />
        </div>
      </div>

      {/* Category tabs */}
      <div className="flex flex-wrap gap-1.5 pb-3 border-b border-white/10">
        {categoriesList.map((cat) => {
          const active = activeCategoryFilter === cat;
          return (
            <button
              key={cat}
              type="button"
              onClick={() => setActiveCategoryFilter(cat)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                active
                  ? 'bg-[#2496ed] text-white'
                  : 'bg-[#040b14]/55 text-slate-400 hover:text-white hover:bg-white/5'
              }`}
            >
              {cat}
            </button>
          );
        })}
      </div>

      <div className="flex justify-between items-center text-xs text-slate-400 tabular-nums">
        <span>{filteredCommands.length} commands</span>
        {searchQuery && (
          <button
            type="button"
            onClick={() => setSearchQuery('')}
            className="text-sky-300 hover:text-white transition-colors cursor-pointer"
          >
            Clear filter
          </button>
        )}
      </div>

      {filteredCommands.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          {filteredCommands.map((item) => {
            const key = `${item.category}-${item.commandData.command}`;
            const isExpanded = expandedCommand === key;
            const copyValue = item.commandData.example || item.commandData.command;
            return (
              <div
                key={key}
                className={`rounded-xl p-4 border transition-colors ${
                  isExpanded
                    ? 'md:col-span-2 bg-[#09203a]/75 border-sky-400/40'
                    : 'bg-[#040b14]/60 border-sky-200/10 hover:border-sky-300/30'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="text-[11px] text-slate-400 mb-1">{item.category}</div>
                    <h5 className="font-mono text-sm font-semibold text-sky-300 break-all">
                      {item.commandData.command}
                    </h5>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleCopyCommand(copyValue)}
                    aria-label={`Copy ${item.commandData.command}`}
                    className="p-2 rounded-lg bg-white/5 hover:bg-white/10 text-slate-300 hover:text-white transition-colors shrink-0 cursor-pointer"
                  >
                    {copiedCmd === copyValue ? (
                      <Check className="w-3.5 h-3.5 text-emerald-400" />
                    ) : (
                      <Copy className="w-3.5 h-3.5" />
                    )}
                  </button>
                </div>

                <p className="text-xs text-slate-300 leading-relaxed mt-2.5">
                  {item.commandData.description}
                </p>

                <code className="block mt-3 text-xs font-mono text-sky-200/90 bg-[#071526] rounded-lg px-3 py-2 break-all">
                  {item.commandData.syntax}
                </code>

                {(item.commandData.flags?.length || item.commandData.example) && (
                  <button
                    type="button"
                    onClick={() => setExpandedCommand(isExpanded ? null : key)}
                    className="mt-3 inline-flex items-center gap-1 text-xs text-sky-300 hover:text-white transition-colors cursor-pointer"
                  >
                    <ChevronDown
                      className={`w-3.5 h-3.5 transition-transform ${
                        isExpanded ? 'rotate-180' : ''
                      }`}
                    />
                    {isExpanded ? 'Hide example & flags' : 'View example & flags'}
                  </button>
                )}

                <AnimatePresence>
                  {isExpanded && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      exit={{ opacity: 0, height: 0 }}
                      className="overflow-hidden"
                    >
                      <div className="pt-3 mt-3 border-t border-white/10 space-y-3">
                        {item.commandData.example && (
                          <div className="rounded-lg bg-emerald-950/20 border border-emerald-400/25 px-3 py-2.5">
                            <div className="text-[11px] text-emerald-300 mb-1">Example</div>
                            <code className="text-xs font-mono text-emerald-200 break-all">
                              {item.commandData.example}
                            </code>
                          </div>
                        )}
                        {item.commandData.flags && item.commandData.flags.length > 0 && (
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                            {item.commandData.flags.map((flag) => (
                              <div
                                key={flag.flag}
                                className="rounded-lg bg-[#040b14]/75 border border-sky-200/10 px-3 py-2 flex items-start gap-2.5 text-xs"
                              >
                                <code className="font-mono text-sky-300 shrink-0">{flag.flag}</code>
                                <span className="text-slate-300">{flag.desc}</span>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="text-center py-12 rounded-xl border border-dashed border-sky-200/15 bg-[#040b14]/45">
          <p className="text-sm text-slate-400">No commands match &ldquo;{searchQuery}&rdquo;.</p>
          <button
            type="button"
            onClick={() => {
              setSearchQuery('');
              setActiveCategoryFilter('All');
            }}
            className="text-xs text-sky-300 hover:underline mt-2 cursor-pointer"
          >
            Reset filters
          </button>
        </div>
      )}
    </div>
  );
};
