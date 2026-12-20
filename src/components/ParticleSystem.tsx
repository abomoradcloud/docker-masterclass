import React, { useEffect, useRef, useState } from 'react';
import {
  getMotionIntensity,
  isReducedMotion,
  subscribeMotionIntensity,
  type MotionIntensity,
} from '../lib/motionSystem';

interface ParticleSystemProps {
  burstTrigger?: number;
}

interface FloatingBubble {
  x: number;
  y: number;
  radius: number;
  speedY: number;
  driftAmp: number;
  driftSpeed: number;
  phase: number;
  opacity: number;
}

interface Ripple {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  opacity: number;
}

interface BurstParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  life: number;
  maxLife: number;
  color: string;
}

const BURST_COLORS = ['#38bdf8', '#2496ed', '#34d399', '#fbbf24', '#bae6fd'];

export const ParticleSystem: React.FC<ParticleSystemProps> = ({ burstTrigger = 0 }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const burstsRef = useRef<BurstParticle[]>([]);
  const lastBurstRef = useRef<number>(burstTrigger);
  const sizeRef = useRef({ width: 0, height: 0 });
  const [motionMode, setMotionMode] = useState<MotionIntensity>(() => getMotionIntensity());

  useEffect(() => {
    return subscribeMotionIntensity(setMotionMode);
  }, []);

  // Emit an elegant radial celebration burst when burstTrigger increments
  useEffect(() => {
    if (burstTrigger <= lastBurstRef.current) return;
    lastBurstRef.current = burstTrigger;

    if (isReducedMotion()) return;

    const { width, height } = sizeRef.current;
    const originX = width * 0.5;
    const originY = height * 0.42;

    const count = 48;
    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.25;
      const speed = 2.2 + Math.random() * 4.4;
      burstsRef.current.push({
        x: originX + (Math.random() - 0.5) * 32,
        y: originY + (Math.random() - 0.5) * 20,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 1.2,
        radius: 2 + Math.random() * 2.5,
        life: 0,
        maxLife: 65 + Math.random() * 35,
        color: BURST_COLORS[i % BURST_COLORS.length],
      });
    }
  }, [burstTrigger]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReduced =
      window.matchMedia('(prefers-reduced-motion: reduce)').matches || motionMode === 'minimal';
    const speedFactor = motionMode === 'subtle' ? 0.45 : 1;
    let animId = 0;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);
    let width = window.innerWidth;
    let height = window.innerHeight;

    const setCanvasSize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      sizeRef.current = { width, height };
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    setCanvasSize();

    const baseCount = Math.min(28, Math.max(12, Math.floor((width * height) / 68000)));
    const bubbleCount = motionMode === 'minimal' ? 0 : motionMode === 'subtle' ? Math.round(baseCount * 0.5) : baseCount;
    const bubbles: FloatingBubble[] = Array.from({ length: bubbleCount }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      radius: 1.2 + Math.random() * 2.6,
      speedY: (0.14 + Math.random() * 0.28) * speedFactor,
      driftAmp: (0.25 + Math.random() * 0.45) * speedFactor,
      driftSpeed: 0.0005 + Math.random() * 0.0007,
      phase: Math.random() * Math.PI * 2,
      opacity: (0.08 + Math.random() * 0.14) * (motionMode === 'subtle' ? 0.65 : 1),
    }));

    const ripples: Ripple[] = [];

    const handleClick = (e: MouseEvent) => {
      if (prefersReduced || motionMode === 'subtle') return;
      if (ripples.length > 5) ripples.shift();
      ripples.push({
        x: e.clientX,
        y: e.clientY,
        radius: 6,
        maxRadius: 90,
        opacity: 0.14,
      });
    };

    window.addEventListener('resize', setCanvasSize);
    window.addEventListener('click', handleClick);

    const drawWaves = (t: number) => {
      const waveConfigs = [
        { amp: 24, freq: 0.0014, speed: 0.00035, yRatio: 0.84, color: 'rgba(36, 150, 237, 0.032)' },
        { amp: 18, freq: 0.0019, speed: -0.00028, yRatio: 0.89, color: 'rgba(56, 189, 248, 0.025)' },
      ];

      for (const wave of waveConfigs) {
        ctx.beginPath();
        const baseY = height * wave.yRatio;
        ctx.moveTo(0, height);
        for (let x = 0; x <= width; x += 28) {
          const y =
            baseY +
            Math.sin(x * wave.freq + t * wave.speed) * wave.amp +
            Math.cos(x * wave.freq * 0.6 - t * wave.speed * 0.7) * (wave.amp * 0.4);
          ctx.lineTo(x, y);
        }
        ctx.lineTo(width, height);
        ctx.closePath();
        ctx.fillStyle = wave.color;
        ctx.fill();
      }
    };

    const drawCaustics = (t: number) => {
      const grad1 = ctx.createRadialGradient(
        width * (0.28 + Math.sin(t * 0.00018) * 0.06),
        height * 0.14,
        0,
        width * (0.28 + Math.sin(t * 0.00018) * 0.06),
        height * 0.14,
        Math.max(width, height) * 0.48
      );
      grad1.addColorStop(0, 'rgba(56, 189, 248, 0.055)');
      grad1.addColorStop(1, 'rgba(56, 189, 248, 0)');
      ctx.fillStyle = grad1;
      ctx.fillRect(0, 0, width, height);

      const grad2 = ctx.createRadialGradient(
        width * (0.76 + Math.cos(t * 0.00015) * 0.05),
        height * 0.72,
        0,
        width * (0.76 + Math.cos(t * 0.00015) * 0.05),
        height * 0.72,
        Math.max(width, height) * 0.44
      );
      grad2.addColorStop(0, 'rgba(36, 150, 237, 0.045)');
      grad2.addColorStop(1, 'rgba(36, 150, 237, 0)');
      ctx.fillStyle = grad2;
      ctx.fillRect(0, 0, width, height);
    };

    const renderFrame = (time: number) => {
      ctx.clearRect(0, 0, width, height);

      drawCaustics(time);
      drawWaves(time);

      // Gentle ascending bubbles
      for (const b of bubbles) {
        if (!prefersReduced) {
          b.y -= b.speedY;
          b.x += Math.sin(time * b.driftSpeed + b.phase) * b.driftAmp;
          if (b.y < -12) {
            b.y = height + 12;
            b.x = Math.random() * width;
          }
        }
        ctx.beginPath();
        ctx.arc(b.x, b.y, b.radius, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(186, 230, 253, ${b.opacity})`;
        ctx.fill();
      }

      // Soft click ripples
      for (let i = ripples.length - 1; i >= 0; i--) {
        const r = ripples[i];
        r.radius += 1.9;
        r.opacity *= 0.94;
        if (r.opacity < 0.006 || r.radius > r.maxRadius) {
          ripples.splice(i, 1);
          continue;
        }
        ctx.beginPath();
        ctx.arc(r.x, r.y, r.radius, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(125, 211, 252, ${r.opacity})`;
        ctx.lineWidth = 1;
        ctx.stroke();
      }

      // Victory burst particles
      const bursts = burstsRef.current;
      for (let i = bursts.length - 1; i >= 0; i--) {
        const p = bursts[i];
        p.life += 1;
        if (p.life >= p.maxLife) {
          bursts.splice(i, 1);
          continue;
        }
        p.x += p.vx;
        p.y += p.vy;
        p.vx *= 0.965;
        p.vy = p.vy * 0.965 + 0.075;
        const alpha = 1 - p.life / p.maxLife;
        ctx.save();
        ctx.globalAlpha = Math.max(0, alpha);
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.radius * (0.6 + alpha * 0.4), 0, Math.PI * 2);
        ctx.fillStyle = p.color;
        ctx.fill();
        ctx.restore();
      }

      if (!prefersReduced) {
        animId = window.requestAnimationFrame(renderFrame);
      }
    };

    renderFrame(0);

    return () => {
      window.removeEventListener('resize', setCanvasSize);
      window.removeEventListener('click', handleClick);
      if (animId) window.cancelAnimationFrame(animId);
    };
  }, [motionMode]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="fixed inset-0 pointer-events-none z-0"
    />
  );
};
