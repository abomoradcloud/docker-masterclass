import React, { useEffect } from 'react';
import { motion } from 'motion/react';
import { Cloud, Cpu, ExternalLink, Linkedin, MessageCircle, Server, ShieldCheck, X, Youtube } from 'lucide-react';

interface InstructorModalProps {
  onClose: () => void;
}

const CONTACT_LINKS = [
  {
    label: 'LinkedIn',
    handle: 'in/abomoradcloud',
    href: 'https://linkedin.com/in/abomoradcloud',
    icon: Linkedin,
    className:
      'cta-cerulean text-white',
    iconWrap: 'bg-white/15 text-white',
    subText: 'text-sky-100/85',
  },
  {
    label: 'YouTube',
    handle: '@abomoradcloud',
    href: 'https://youtube.com/@abomoradcloud',
    icon: Youtube,
    className:
      'bg-[#040b14]/70 border border-sky-200/15 hover:border-rose-400/45 hover:bg-rose-500/10 text-slate-100 transition-colors',
    iconWrap: 'bg-rose-500/15 text-rose-400',
    subText: 'text-slate-400',
  },
  {
    label: 'WhatsApp',
    handle: '+20 112 876 3737',
    href: 'https://wa.me/201128763737',
    icon: MessageCircle,
    className:
      'bg-[#040b14]/70 border border-sky-200/15 hover:border-emerald-400/45 hover:bg-emerald-500/10 text-slate-100 transition-colors',
    iconWrap: 'bg-emerald-500/15 text-emerald-400',
    subText: 'text-slate-400',
  },
];

export function InstructorModal({ onClose }: InstructorModalProps) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      onClick={onClose}
      className="fixed inset-0 bg-[#02070f]/80 backdrop-blur-md z-50 flex items-center justify-center p-4"
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.96, y: 8 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.96, y: 8 }}
        transition={{ duration: 0.18 }}
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-md ocean-glass rounded-2xl p-7 text-center space-y-5"
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close instructor dialog"
          className="absolute right-4 top-4 p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/5 transition-colors cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-[#2496ed]/30 to-[#0c2744] border border-sky-300/35 flex items-center justify-center mx-auto select-none">
          <span className="text-2xl font-display font-bold text-white tracking-wide">AW</span>
        </div>

        <div className="space-y-1">
          <h2 className="text-xl font-semibold text-white">Ahmed Wael</h2>
          <p className="text-xs font-mono text-sky-300">
            DevOps Engineer · Cloud &amp; Systems Instructor
          </p>
        </div>

        <p className="text-sm text-slate-300 leading-relaxed">
          Designing scalable container platforms, cloud-native deployments, and practical
          infrastructure training tailored for engineers moving from local scripts to production
          orchestration.
        </p>

        <div className="grid grid-cols-3 gap-2.5 text-xs">
          {[
            { icon: Cloud, label: 'Cloud Infra' },
            { icon: Server, label: 'Linux Systems' },
            { icon: Cpu, label: 'Containers' },
          ].map((item) => (
            <div
              key={item.label}
              className="rounded-xl bg-[#040b14]/65 border border-sky-200/12 py-3 px-2 flex flex-col items-center gap-1.5"
            >
              <item.icon className="w-4 h-4 text-sky-300" />
              <span className="text-slate-200 font-medium">{item.label}</span>
            </div>
          ))}
        </div>

        <div className="space-y-2 text-left">
          {CONTACT_LINKS.map((link) => (
            <a
              key={link.label}
              href={link.href}
              target="_blank"
              rel="noopener noreferrer"
              className={`w-full py-2.5 px-3.5 rounded-xl flex items-center justify-between gap-3 ${link.className}`}
            >
              <span className="flex items-center gap-3 min-w-0">
                <span className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${link.iconWrap}`}>
                  <link.icon className="w-4 h-4" />
                </span>
                <span className="min-w-0">
                  <span className="block text-sm font-medium leading-tight">{link.label}</span>
                  <span className={`block text-xs font-mono truncate ${link.subText}`}>
                    {link.handle}
                  </span>
                </span>
              </span>
              <ExternalLink className="w-3.5 h-3.5 opacity-80 shrink-0" />
            </a>
          ))}
        </div>

        <div className="inline-flex items-center gap-1.5 text-xs text-slate-400">
          <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
          <span>Course Author &amp; Maintainer</span>
        </div>
      </motion.div>
    </motion.div>
  );
}
