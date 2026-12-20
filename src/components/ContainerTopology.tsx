import React, { useEffect, useRef } from 'react';
import { Box, Database, Layers, Network } from 'lucide-react';
import { getMotionScale } from '../lib/motionSystem';
import gsap from 'gsap';

export interface TopologyEngineState {
  images: string[];
  containers: { name: string; image: string; status: string }[];
  volumes: string[];
  networks: string[];
}

interface ContainerTopologyProps {
  engine: TopologyEngineState;
  pulseKey: number;
}

const RAIL_IMG_D = 'M 140 82 L 260 82';
const RAIL_NET_D = 'M 390 66 C 430 66, 440 44, 490 44';
const RAIL_VOL_D = 'M 390 98 C 430 98, 440 120, 490 120';

function addPathPacketTween(
  tl: gsap.core.Timeline,
  orb: SVGGElement | null,
  path: SVGPathElement | null,
  duration: number,
  startAt: number
) {
  if (!orb || !path) return;
  const totalLen = path.getTotalLength();
  const proxy = { t: 0 };

  const placeAt = (t: number) => {
    const pt = path.getPointAtLength(t * totalLen);
    orb.setAttribute('transform', `translate(${pt.x.toFixed(2)}, ${pt.y.toFixed(2)})`);
  };

  placeAt(0);
  tl.set(orb, { autoAlpha: 0 }, startAt)
    .to(orb, { autoAlpha: 1, duration: Math.min(0.12, duration * 0.25), ease: 'power1.out' }, startAt)
    .to(
      proxy,
      {
        t: 1,
        duration,
        ease: 'power2.inOut',
        onUpdate: () => placeAt(proxy.t),
      },
      startAt
    )
    .to(
      orb,
      { autoAlpha: 0, duration: Math.min(0.16, duration * 0.28), ease: 'power1.in' },
      startAt + Math.max(0.05, duration - Math.min(0.16, duration * 0.28))
    );
}

/**
 * Live animated SVG topology visualizer showing how the simulated Docker Engine connects
 * local image layers, running/stopped containers, bridge networks, and named volumes.
 */
export const ContainerTopology: React.FC<ContainerTopologyProps> = ({ engine, pulseKey }) => {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const railImgRef = useRef<SVGPathElement | null>(null);
  const railNetRef = useRef<SVGPathElement | null>(null);
  const railVolRef = useRef<SVGPathElement | null>(null);
  const orbImgRef = useRef<SVGGElement | null>(null);
  const orbNetRef = useRef<SVGGElement | null>(null);
  const orbVolRef = useRef<SVGGElement | null>(null);
  const pulseTlRef = useRef<gsap.core.Timeline | null>(null);

  useEffect(() => {
    if (pulseKey === 0) return;
    pulseTlRef.current?.kill();

    const scale = getMotionScale();
    if (scale === 0) {
      [orbImgRef.current, orbNetRef.current, orbVolRef.current].forEach((el) => {
        if (el) gsap.set(el, { autoAlpha: 0 });
      });
      return;
    }

    const tl = gsap.timeline();
    addPathPacketTween(tl, orbImgRef.current, railImgRef.current, 0.56 * scale, 0);
    addPathPacketTween(tl, orbNetRef.current, railNetRef.current, 0.52 * scale, 0.34 * scale);
    addPathPacketTween(tl, orbVolRef.current, railVolRef.current, 0.54 * scale, 0.42 * scale);
    pulseTlRef.current = tl;

    return () => {
      tl.kill();
    };
  }, [pulseKey]);

  useEffect(() => {
    if (!svgRef.current) return;
    const scale = getMotionScale();
    if (scale === 0) return;

    // Animate only the inner <g> wrapper (no translate attribute) so node positions never collapse.
    const nodes = svgRef.current.querySelectorAll('[data-topo-node="true"]');
    const tween = gsap.fromTo(
      nodes,
      { scale: 0.96, transformOrigin: '50% 50%' },
      {
        scale: 1,
        duration: 0.28 * scale,
        stagger: 0.04 * scale,
        ease: 'power2.out',
        overwrite: 'auto',
      }
    );

    return () => {
      tween.kill();
    };
  }, [engine.containers.length, engine.images.length, engine.volumes.length, engine.networks.length]);

  const runningCount = engine.containers.filter((c) => c.status === 'Up').length;
  const stoppedCount = engine.containers.length - runningCount;
  const customNets = engine.networks.filter((n) => !['bridge', 'host', 'none'].includes(n));

  return (
    <div className="ocean-glass-subtle rounded-2xl p-4 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <span className="font-semibold text-white">Live Container Topology</span>
        <span className="text-slate-400 font-mono tabular-nums">
          {runningCount} up · {stoppedCount} exited · {engine.images.length} images ·{' '}
          {engine.volumes.length} vols
        </span>
      </div>

      {/* Animated SVG Graph */}
      <div className="w-full overflow-x-auto no-scrollbar">
        <svg
          ref={svgRef}
          viewBox="0 0 640 164"
          className="w-full min-w-[460px] h-[160px] block"
          role="img"
          aria-label="Live Docker Engine container topology diagram"
        >
          <defs>
            <linearGradient id="topoLineGrad" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#2496ed" stopOpacity="0.45" />
              <stop offset="100%" stopColor="#38bdf8" stopOpacity="0.75" />
            </linearGradient>
          </defs>

          {/* Static connector rails (source of truth for packet motion paths) */}
          <path
            ref={railImgRef}
            d={RAIL_IMG_D}
            fill="none"
            stroke="url(#topoLineGrad)"
            strokeWidth="2"
            strokeDasharray={engine.images.length > 0 ? undefined : '4 4'}
          />
          <path
            ref={railNetRef}
            d={RAIL_NET_D}
            fill="none"
            stroke="rgba(56, 189, 248, 0.45)"
            strokeWidth="1.75"
            strokeDasharray={customNets.length > 0 ? undefined : '4 4'}
          />
          <path
            ref={railVolRef}
            d={RAIL_VOL_D}
            fill="none"
            stroke="rgba(52, 211, 153, 0.45)"
            strokeWidth="1.75"
            strokeDasharray={engine.volumes.length > 0 ? undefined : '4 4'}
          />

          {/* Animated packet orbs following exact SVG connector paths */}
          <g ref={orbImgRef} style={{ opacity: 0, visibility: 'hidden' }} aria-hidden="true">
            <circle r="8" fill="#38bdf8" opacity="0.22" />
            <circle r="4" fill="#7dd3fc" />
          </g>
          <g ref={orbNetRef} style={{ opacity: 0, visibility: 'hidden' }} aria-hidden="true">
            <circle r="7.5" fill="#38bdf8" opacity="0.22" />
            <circle r="3.5" fill="#7dd3fc" />
          </g>
          <g ref={orbVolRef} style={{ opacity: 0, visibility: 'hidden' }} aria-hidden="true">
            <circle r="7.5" fill="#34d399" opacity="0.22" />
            <circle r="3.5" fill="#6ee7b7" />
          </g>

          {/* Node 1: Image Cache */}
          <g transform="translate(18, 42)">
            <g data-topo-node="true">
              <rect
                width="122"
                height="80"
                rx="12"
                fill={engine.images.length ? 'rgba(12, 39, 68, 0.85)' : 'rgba(6, 16, 30, 0.6)'}
                stroke={engine.images.length ? 'rgba(56, 189, 248, 0.5)' : 'rgba(148, 163, 184, 0.22)'}
              />
              <text x="14" y="24" fill="#7dd3fc" fontSize="10" fontFamily="JetBrains Mono, monospace">
                IMAGES
              </text>
              <text x="14" y="48" fill="#ffffff" fontSize="18" fontWeight="700" fontFamily="JetBrains Mono, monospace">
                {engine.images.length}
              </text>
              <text x="14" y="66" fill="#94a3b8" fontSize="10" fontFamily="Plus Jakarta Sans, sans-serif">
                {engine.images[0] ? engine.images[0].slice(0, 15) : 'Empty cache'}
              </text>
            </g>
          </g>

          {/* Node 2: Containers Runtime */}
          <g transform="translate(260, 32)">
            <g data-topo-node="true">
              <rect
                width="130"
                height="100"
                rx="14"
                fill={runningCount > 0 ? 'rgba(9, 44, 58, 0.86)' : 'rgba(6, 16, 30, 0.65)'}
                stroke={runningCount > 0 ? 'rgba(52, 211, 153, 0.55)' : 'rgba(148, 163, 184, 0.24)'}
              />
              <text x="14" y="24" fill="#6ee7b7" fontSize="10" fontFamily="JetBrains Mono, monospace">
                CONTAINERS
              </text>
              <text x="14" y="52" fill="#ffffff" fontSize="22" fontWeight="700" fontFamily="JetBrains Mono, monospace">
                {runningCount}
                <tspan fontSize="11" fill="#94a3b8" fontWeight="400">
                  {' '}
                  up
                </tspan>
              </text>
              <text x="14" y="72" fill="#cbd5e1" fontSize="10" fontFamily="JetBrains Mono, monospace">
                {engine.containers[0] ? engine.containers[0].name.slice(0, 15) : 'None launched'}
              </text>
              <text x="14" y="88" fill="#64748b" fontSize="9.5" fontFamily="Plus Jakarta Sans, sans-serif">
                {engine.containers.length > 1
                  ? `+${engine.containers.length - 1} more container(s)`
                  : 'dockerd / runc'}
              </text>
            </g>
          </g>

          {/* Node 3: Networks */}
          <g transform="translate(490, 14)">
            <g data-topo-node="true">
              <rect
                width="132"
                height="60"
                rx="12"
                fill={customNets.length ? 'rgba(12, 39, 68, 0.85)' : 'rgba(6, 16, 30, 0.6)'}
                stroke={customNets.length ? 'rgba(56, 189, 248, 0.5)' : 'rgba(148, 163, 184, 0.2)'}
              />
              <text x="14" y="23" fill="#7dd3fc" fontSize="10" fontFamily="JetBrains Mono, monospace">
                NETWORKS ({engine.networks.length})
              </text>
              <text x="14" y="44" fill="#cbd5e1" fontSize="10.5" fontFamily="JetBrains Mono, monospace">
                {(customNets[0] || engine.networks[0] || 'bridge').slice(0, 15)}
              </text>
            </g>
          </g>

          {/* Node 4: Volumes */}
          <g transform="translate(490, 90)">
            <g data-topo-node="true">
              <rect
                width="132"
                height="60"
                rx="12"
                fill={engine.volumes.length ? 'rgba(10, 42, 38, 0.82)' : 'rgba(6, 16, 30, 0.6)'}
                stroke={engine.volumes.length ? 'rgba(52, 211, 153, 0.5)' : 'rgba(148, 163, 184, 0.2)'}
              />
              <text x="14" y="23" fill="#6ee7b7" fontSize="10" fontFamily="JetBrains Mono, monospace">
                VOLUMES ({engine.volumes.length})
              </text>
              <text x="14" y="44" fill="#cbd5e1" fontSize="10.5" fontFamily="JetBrains Mono, monospace">
                {(engine.volumes[0] || 'Ephemeral RW').slice(0, 15)}
              </text>
            </g>
          </g>
        </svg>
      </div>

      {/* Compact legend row */}
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-slate-400">
        <span className="inline-flex items-center gap-1">
          <Layers className="w-3 h-3 text-sky-300" />
          Layers
        </span>
        <span className="inline-flex items-center gap-1">
          <Box className="w-3 h-3 text-emerald-300" />
          Runtime
        </span>
        <span className="inline-flex items-center gap-1">
          <Network className="w-3 h-3 text-sky-200" />
          DNS Bridge
        </span>
        <span className="inline-flex items-center gap-1">
          <Database className="w-3 h-3 text-emerald-200" />
          Persistent Storage
        </span>
      </div>
    </div>
  );
};
