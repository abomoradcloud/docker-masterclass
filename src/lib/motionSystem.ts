import gsap from 'gsap';
import { useGSAP } from '@gsap/react';

// Register React plugin once at module initialization (client-side Vite app)
gsap.registerPlugin(useGSAP);

export type MotionIntensity = 'full' | 'subtle' | 'minimal';

const MOTION_STORAGE_KEY = 'docker-motion-intensity';

type MotionListener = (mode: MotionIntensity) => void;
const listeners = new Set<MotionListener>();

export function getMotionIntensity(): MotionIntensity {
  if (typeof window === 'undefined') return 'full';
  try {
    const saved = localStorage.getItem(MOTION_STORAGE_KEY);
    if (saved === 'full' || saved === 'subtle' || saved === 'minimal') return saved;
  } catch {
    // ignore storage errors
  }
  return 'full';
}

export function setMotionIntensity(mode: MotionIntensity): void {
  try {
    localStorage.setItem(MOTION_STORAGE_KEY, mode);
  } catch {
    // ignore storage errors
  }
  if (typeof document !== 'undefined') {
    document.documentElement.dataset.motion = mode;
  }
  listeners.forEach((cb) => cb(mode));
}

export function subscribeMotionIntensity(cb: MotionListener): () => void {
  listeners.add(cb);
  return () => {
    listeners.delete(cb);
  };
}

/**
 * Multiplier for animation durations and movement distances:
 * - minimal (or OS prefers-reduced-motion): 0 (instant state changes)
 * - subtle: 0.55 duration scale, calmer motion distance
 * - full: 1.0 full fluid GSAP choreography
 */
export function getMotionScale(): number {
  if (typeof window === 'undefined') return 1;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return 0;
  const mode = getMotionIntensity();
  if (mode === 'minimal') return 0;
  if (mode === 'subtle') return 0.55;
  return 1;
}

export function getDistanceScale(): number {
  const mode = getMotionIntensity();
  if (isReducedMotion()) return 0;
  if (mode === 'subtle') return 0.45;
  return 1;
}

export function isReducedMotion(): boolean {
  if (typeof window === 'undefined') return false;
  return (
    window.matchMedia('(prefers-reduced-motion: reduce)').matches ||
    getMotionIntensity() === 'minimal'
  );
}

/**
 * Calm, oceanic motion tokens tuned for focused technical learning:
 * quick responsive feedback, fluid deceleration, zero jarring bounces.
 */
export const MOTION_TOKENS = {
  duration: {
    instant: 0.16,
    snappy: 0.28,
    smooth: 0.42,
    calm: 0.65,
    hero: 0.85,
  },
  ease: {
    oceanOut: 'power3.out',
    oceanInOut: 'power2.inOut',
    tactilePop: 'back.out(1.4)',
    settle: 'expo.out',
    linear: 'none',
  },
  stagger: {
    tight: 0.045,
    card: 0.065,
    step: 0.11,
  },
} as const;

gsap.defaults({
  duration: MOTION_TOKENS.duration.smooth,
  ease: MOTION_TOKENS.ease.oceanOut,
});

/**
 * Sequences slide content along the learner's natural reading path:
 * eyebrow -> heading -> subtitle -> primary content/interactive stage -> bullets.
 */
export function buildSlideEntranceTimeline(scope: HTMLElement): gsap.core.Timeline {
  const scale = getMotionScale();
  const dist = getDistanceScale();
  const tl = gsap.timeline({
    defaults: {
      duration: MOTION_TOKENS.duration.smooth * scale,
      ease: MOTION_TOKENS.ease.oceanOut,
    },
  });

  if (scale === 0) return tl;

  const headerItems = scope.querySelectorAll('[data-anim="header"]');
  const stageItems = scope.querySelectorAll('[data-anim="stage"]');
  const listItems = scope.querySelectorAll('[data-anim="stagger"]');

  tl.addLabel('readStart', 0);

  if (headerItems.length) {
    tl.from(
      headerItems,
      {
        autoAlpha: 0,
        y: 12 * dist,
        stagger: MOTION_TOKENS.stagger.tight * scale,
        clearProps: 'transform,visibility',
      },
      'readStart'
    );
  }

  if (stageItems.length) {
    tl.from(
      stageItems,
      {
        autoAlpha: 0,
        y: 16 * dist,
        stagger: MOTION_TOKENS.stagger.card * scale,
        clearProps: 'transform,visibility',
      },
      headerItems.length ? 'readStart+=0.08' : 'readStart'
    );
  }

  if (listItems.length) {
    tl.from(
      listItems,
      {
        autoAlpha: 0,
        y: 10 * dist,
        duration: MOTION_TOKENS.duration.snappy * scale,
        stagger: MOTION_TOKENS.stagger.tight * scale,
        clearProps: 'transform,visibility',
      },
      '<0.06'
    );
  }

  return tl;
}

/**
 * Calm dusk-ocean hero choreography for the landing slide.
 */
export function buildHeroTimeline(scope: HTMLElement): gsap.core.Timeline {
  const scale = getMotionScale();
  const dist = getDistanceScale();
  const tl = gsap.timeline({
    defaults: {
      duration: MOTION_TOKENS.duration.calm * scale,
      ease: MOTION_TOKENS.ease.settle,
    },
  });

  if (scale === 0) return tl;

  const img = scope.querySelector('[data-hero="img"]');
  const items = scope.querySelectorAll('[data-hero="item"]');
  const pillars = scope.querySelectorAll('[data-hero="pillar"]');

  tl.addLabel('hero', 0);

  if (img) {
    tl.fromTo(
      img,
      { scale: 1 + 0.06 * dist, autoAlpha: 0.45 },
      {
        scale: 1,
        autoAlpha: 0.72,
        duration: MOTION_TOKENS.duration.hero * scale,
        ease: 'power2.out',
      },
      'hero'
    );
  }

  if (items.length) {
    tl.from(
      items,
      {
        autoAlpha: 0,
        y: 18 * dist,
        stagger: MOTION_TOKENS.stagger.card * scale,
        clearProps: 'transform,visibility',
      },
      'hero+=0.05'
    );
  }

  if (pillars.length) {
    tl.from(
      pillars,
      {
        autoAlpha: 0,
        y: 14 * dist,
        stagger: MOTION_TOKENS.stagger.tight * scale,
        duration: MOTION_TOKENS.duration.smooth * scale,
        clearProps: 'transform,visibility',
      },
      'hero+=0.2'
    );
  }

  return tl;
}

/**
 * Rewarding tactile pulse when a learner masters a concept, passes a step, or answers correctly.
 */
export function animateSuccessPulse(target: gsap.TweenTarget | null | undefined): void {
  const scale = getMotionScale();
  if (!target || scale === 0) return;
  const amp = getMotionIntensity() === 'subtle' ? 0.99 : 0.975;
  gsap.fromTo(
    target,
    { scale: amp },
    {
      scale: 1,
      duration: 0.36 * scale,
      ease: MOTION_TOKENS.ease.tactilePop,
      overwrite: 'auto',
      clearProps: 'transform',
    }
  );
}

/**
 * Gentle, respectful horizontal nudge for incorrect quiz selections or invalid CLI commands.
 */
export function animateGentleShake(target: gsap.TweenTarget | null | undefined): void {
  const scale = getMotionScale();
  if (!target || scale === 0) return;
  const dist = getDistanceScale();
  const tl = gsap.timeline({ overwrite: 'auto' });
  tl.to(target, { x: -6 * dist, duration: 0.055 * scale, ease: 'power1.inOut' })
    .to(target, { x: 6 * dist, duration: 0.075 * scale, ease: 'power1.inOut' })
    .to(target, { x: -4 * dist, duration: 0.065 * scale, ease: 'power1.inOut' })
    .to(target, { x: 3 * dist, duration: 0.055 * scale, ease: 'power1.inOut' })
    .to(target, { x: 0, duration: 0.06 * scale, ease: 'power2.out', clearProps: 'transform' });
}

/**
 * Coordinated sequential highlight walking through architecture flow nodes.
 */
export function animateFlowSequence(nodes: HTMLElement[]): gsap.core.Timeline | null {
  const scale = getMotionScale();
  if (!nodes.length || scale === 0) return null;
  const dist = getDistanceScale();
  const tl = gsap.timeline({ overwrite: 'auto' });
  nodes.forEach((node, idx) => {
    tl.fromTo(
      node,
      { y: 6 * dist, scale: 1 - 0.02 * dist, autoAlpha: 0.6 },
      {
        y: 0,
        scale: 1,
        autoAlpha: 1,
        duration: 0.34 * scale,
        ease: MOTION_TOKENS.ease.oceanOut,
        clearProps: 'transform,visibility',
      },
      idx * MOTION_TOKENS.stagger.step * scale
    );
  });
  return tl;
}

/**
 * Animates a luminous SVG packet orb traveling smoothly along a horizontal/linear SVG line.
 */
export function animateSvgPacket(
  orb: SVGCircleElement | null,
  fromX: number,
  toX: number,
  duration = 0.72,
  delay = 0
): gsap.core.Tween | null {
  const scale = getMotionScale();
  if (!orb || scale === 0) return null;
  return gsap.fromTo(
    orb,
    { attr: { cx: fromX }, autoAlpha: 0 },
    {
      attr: { cx: toX },
      autoAlpha: 1,
      duration: duration * scale,
      delay: delay * scale,
      ease: 'power2.inOut',
      overwrite: 'auto',
      onComplete: () => {
        gsap.to(orb, { autoAlpha: 0, duration: 0.16 * scale });
      },
    }
  );
}

/**
 * Silky 3D GSAP card flip with subtle mid-turn scale lift for flashcard learning.
 */
export function animateCardFlip(cardEl: HTMLElement | null, flipped: boolean): void {
  if (!cardEl) return;
  const scale = getMotionScale();
  if (scale === 0) {
    gsap.set(cardEl, { rotationY: flipped ? 180 : 0, scale: 1 });
    return;
  }
  const tl = gsap.timeline({ overwrite: 'auto' });
  tl.to(
    cardEl,
    {
      rotationY: flipped ? 180 : 0,
      duration: 0.52 * scale,
      ease: 'power3.inOut',
    },
    0
  )
    .to(cardEl, { scale: getMotionIntensity() === 'subtle' ? 1.01 : 1.025, duration: 0.22 * scale, ease: 'power2.out' }, 0)
    .to(cardEl, { scale: 1, duration: 0.3 * scale, ease: 'power2.out' }, 0.22 * scale);
}

/**
 * Smooth milestone celebration pop for rank badges and completed labs.
 */
export function animateCelebratePop(target: gsap.TweenTarget | null | undefined): void {
  const scale = getMotionScale();
  if (!target || scale === 0) return;
  gsap.fromTo(
    target,
    { scale: 0.88, autoAlpha: 0.72 },
    {
      scale: 1,
      autoAlpha: 1,
      duration: 0.46 * scale,
      ease: 'back.out(1.9)',
      overwrite: 'auto',
      clearProps: 'transform,visibility',
    }
  );
}
