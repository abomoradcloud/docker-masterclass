import React, { useRef } from 'react';
import gsap from 'gsap';
import { useGSAP } from '@gsap/react';
import {
  MOTION_TOKENS,
  buildHeroTimeline,
  buildSlideEntranceTimeline,
  isReducedMotion,
} from '../lib/motionSystem';

/**
 * Zero-rerender GSAP animated numeric readout (great for XP, RAM estimates, scores, and counts).
 */
interface AnimatedNumberProps {
  value: number;
  decimals?: number;
  prefix?: string;
  suffix?: string;
  className?: string;
  duration?: number;
}

export const AnimatedNumber: React.FC<AnimatedNumberProps> = ({
  value,
  decimals = 0,
  prefix = '',
  suffix = '',
  className = '',
  duration = MOTION_TOKENS.duration.smooth,
}) => {
  const spanRef = useRef<HTMLSpanElement>(null);
  const proxyRef = useRef({ val: value });

  useGSAP(
    () => {
      const el = spanRef.current;
      if (!el) return;

      const format = (num: number) =>
        `${prefix}${decimals > 0 ? num.toFixed(decimals) : Math.round(num).toLocaleString()}${suffix}`;

      if (isReducedMotion()) {
        proxyRef.current.val = value;
        el.textContent = format(value);
        return;
      }

      gsap.to(proxyRef.current, {
        val: value,
        duration,
        ease: MOTION_TOKENS.ease.oceanOut,
        overwrite: 'auto',
        onUpdate: () => {
          if (spanRef.current) {
            spanRef.current.textContent = format(proxyRef.current.val);
          }
        },
      });
    },
    { dependencies: [value, decimals, prefix, suffix, duration] }
  );

  const initialText = `${prefix}${
    decimals > 0 ? value.toFixed(decimals) : Math.round(value).toLocaleString()
  }${suffix}`;

  return (
    <span ref={spanRef} className={`tabular-nums ${className}`}>
      {initialText}
    </span>
  );
};

/**
 * Compositor-only GPU progress bar using scaleX (never triggers layout width thrashing).
 */
interface GpuProgressBarProps {
  progress: number;
  trackClassName?: string;
  barClassName?: string;
  duration?: number;
}

export const GpuProgressBar: React.FC<GpuProgressBarProps> = ({
  progress,
  trackClassName = 'h-1.5 rounded-full bg-slate-800/85 overflow-hidden',
  barClassName = 'h-full w-full rounded-full bg-gradient-to-r from-[#2496ed] to-sky-300',
  duration = 0.45,
}) => {
  const barRef = useRef<HTMLDivElement>(null);
  const clamped = Math.max(0, Math.min(100, progress)) / 100;

  useGSAP(
    () => {
      if (!barRef.current) return;
      gsap.to(barRef.current, {
        scaleX: clamped,
        duration: isReducedMotion() ? 0 : duration,
        ease: MOTION_TOKENS.ease.oceanOut,
        overwrite: 'auto',
      });
    },
    { dependencies: [clamped, duration] }
  );

  return (
    <div className={trackClassName} role="progressbar" aria-valuenow={Math.round(clamped * 100)} aria-valuemin={0} aria-valuemax={100}>
      <div
        ref={barRef}
        className={`${barClassName} will-change-transform`}
        style={{ transformOrigin: 'left center', transform: `scaleX(${clamped})` }}
      />
    </div>
  );
};

/**
 * Soft cerulean pointer-glide spotlight card using gsap.quickTo() for 60fps updates without re-renders.
 */
interface SpotlightCardProps {
  children: React.ReactNode;
  className?: string;
  onClick?: () => void;
  dataHero?: string;
}

export const SpotlightCard: React.FC<SpotlightCardProps> = ({
  children,
  className = '',
  onClick,
  dataHero,
}) => {
  const cardRef = useRef<HTMLButtonElement>(null);
  const glowRef = useRef<HTMLSpanElement>(null);
  const xToRef = useRef<gsap.QuickToFunc | null>(null);
  const yToRef = useRef<gsap.QuickToFunc | null>(null);

  useGSAP(
    () => {
      if (!glowRef.current || isReducedMotion()) return;
      xToRef.current = gsap.quickTo(glowRef.current, 'x', {
        duration: 0.32,
        ease: 'power3.out',
      });
      yToRef.current = gsap.quickTo(glowRef.current, 'y', {
        duration: 0.32,
        ease: 'power3.out',
      });
    },
    { scope: cardRef }
  );

  const handleMove = (e: React.MouseEvent<HTMLButtonElement>) => {
    if (!cardRef.current || !xToRef.current || !yToRef.current || isReducedMotion()) return;
    const rect = cardRef.current.getBoundingClientRect();
    xToRef.current(e.clientX - rect.left - 80);
    yToRef.current(e.clientY - rect.top - 80);
  };

  return (
    <button
      ref={cardRef}
      type="button"
      onClick={onClick}
      onMouseMove={handleMove}
      data-hero={dataHero}
      className={`relative overflow-hidden group ${className}`}
    >
      <span
        ref={glowRef}
        aria-hidden="true"
        className="pointer-events-none absolute top-0 left-0 w-40 h-40 rounded-full bg-sky-400/12 blur-2xl opacity-0 group-hover:opacity-100 transition-opacity duration-300 will-change-transform"
      />
      <span className="relative z-10 block">{children}</span>
    </button>
  );
};

/**
 * Runs sequenced GSAP reading-path entrance animations whenever a slide changes.
 * Uses gsap.matchMedia() via buildSlideEntranceTimeline + automatic useGSAP cleanup.
 */
export function useSlideChoreography(
  containerRef: React.RefObject<HTMLElement | null>,
  slideKey: string | number,
  isHero: boolean
) {
  useGSAP(
    () => {
      const el = containerRef.current;
      if (!el) return;

      const mm = gsap.matchMedia();
      mm.add(
        {
          reduceMotion: '(prefers-reduced-motion: reduce)',
          fullMotion: '(prefers-reduced-motion: no-preference)',
        },
        () => {
          if (isHero) {
            buildHeroTimeline(el);
          } else {
            buildSlideEntranceTimeline(el);
          }
        }
      );

      return () => mm.revert();
    },
    { scope: containerRef, dependencies: [slideKey, isHero], revertOnUpdate: true }
  );
}
