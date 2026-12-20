import React, { useEffect, useRef } from 'react';
import { Box, Database, Layers, Network } from 'lucide-react';
import { animateSvgPacket, getMotionScale } from '../lib/motionSystem';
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

/**
 * Live animated SVG topology visualizer showing how the simulated Docker Engine connects
 * local image layers, running/stopped containers, bridge networks, and named volumes.
 */
export const ContainerTopology: React.FC<ContainerTopologyProps> = ({ engine, pulseKey }) => {
  const orbTopRef = useRef<SVGCircleElement | null>(null);
  const orbMidRef = useRef<SVGCircleElement | null>(null);
  const orbBotRef = useRef<SVGCircleElement | null>(null);
  const svgRef = useRef<SVGSVGElement | null>(null);

  useEffect(() => {
    if (pulseKey === 0) return;
    animateSvgPacket(orbTopRef.current, 140, 310, 0.58, 0);
    animateSvgPacket(orbMidRef.current, 330, 500, 0.58, 0.14);
    animateSvgPacket(orbBotRef.current, 330, 500, 0.62, 0.24);
  }, [pulseKey]);

  useEffect(() => {
    if (!svgRef.current || getMotionScale() === 0) return;
    const nodes = svgRef.current.querySelectorAll('[data-topo-node="true"]');
    gsap.fromTo(
      nodes,
      { scale: 0.96 },
      { scale: 1, duration: 0.28, stagger: 0.04, ease: 'power2.out', overwrite: 'auto', clearProps: 'transform' }
    );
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
          className="w-full min-w-[420px] h-[156px]"
          role="img"
          aria-label="Live Docker Engine container topology diagram"
        >
          <defs>
            <linearGradient id="topoLineGrad" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#2496ed" stopOpacity="0.45" />
              <stop offset="100%" stopColor="#38bdf8" stopOpacity="0.7" />
            </linearGradient>
          </defs>

          {/* Static connector rails */}
          <line
            x1="140"
            y1="82"
            x2="260"
            y2="82"
            stroke="url(#topoLineGrad)"
            strokeWidth="2"
            strokeDasharray={engine.images.length > 0 ? undefined : '4 4'}
          />
          <path
            d="M 390 66 C 430 66, 440 44, 490 44"
            fill="none"
            stroke="rgba(56, 189, 248, 0.45)"
            strokeWidth="1.75"
            strokeDasharray={engine.networks.length > 0 ? undefined : '4 4'}
          />
          <path
            d="M 390 98 C 430 98, 440 120, 490 120"
            fill="none"
            stroke="rgba(52, 211, 153, 0.45)"
            strokeWidth="1.75"
            strokeDasharray={engine.volumes.length > 0 ? undefined : '4 4'}
          />

          {/* Animated packet orbs */}
          <circle ref={orbTopRef} cx="140" cy="82" r="4" fill="#38bdf8" opacity="0" />
          <circle ref={orbMidRef} cx="390" cy="44" r="3.5" fill="#38bdf8" opacity="0" />
          <circle ref={orbBotRef} cx="390" cy="120" r="3.5" fill="#34d399" opacity="0" />

          {/* Node 1: Image Cache */}
          <g data-topo-node="true" transform="translate(18, 42)">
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

          {/* Node 2: Containers Runtime */}
          <g data-topo-node="true" transform="translate(260, 32)">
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

          {/* Node 3: Networks */}
          <g data-topo-node="true" transform="translate(490, 14)">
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

          {/* Node 4: Volumes */}
          <g data-topo-node="true" transform="translate(490, 90)">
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
