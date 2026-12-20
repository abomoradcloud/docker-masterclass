import React, { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  AlertTriangle,
  ArrowDown,
  ArrowRight,
  Box,
  CheckCircle2,
  Cpu,
  Database,
  Globe,
  HardDrive,
  Layers,
  Network,
  Play,
  RefreshCw,
  Server,
  ShieldCheck,
  Terminal,
  WifiOff,
} from 'lucide-react';
import { AnimatedNumber, GpuProgressBar } from './LearningMotion';
import {
  animateFlowSequence,
  animateGentleShake,
  animateSuccessPulse,
  animateSvgPacket,
} from '../lib/motionSystem';

import diagramKernelLayers from '../assets/images/diagram_kernel_layers_1797766407061.jpg';
import diagramNetworkBridge from '../assets/images/diagram_network_bridge_1797766406102.jpg';
import diagramStorageVolumes from '../assets/images/diagram_storage_volumes_1797766405578.jpg';

interface VisualDiagramProps {
  id: string;
}

const DiagramBanner: React.FC<{
  src: string;
  alt: string;
  caption: string;
}> = ({ src, alt, caption }) => (
  <div className="relative w-full aspect-[21/8] min-h-[140px] max-h-[210px] rounded-xl overflow-hidden border border-sky-200/12 bg-gradient-to-br from-[#07182d] via-[#0b2340] to-[#040b14]">
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      className="w-full h-full object-cover opacity-80"
    />
    <div className="absolute inset-0 bg-gradient-to-t from-[#040b14]/90 via-[#040b14]/25 to-transparent" />
    <p className="absolute bottom-3 left-4 right-4 text-xs text-slate-300/90 leading-snug">
      {caption}
    </p>
  </div>
);

/* 1. Shipping Container Analogy */
const ShippingContainerSim: React.FC = () => {
  const [isolated, setIsolated] = useState(true);

  const payloads = [
    { name: 'Node 20 API', dep: 'openssl 3.1', conflict: false },
    { name: 'Python ML', dep: 'python 3.11 / libpq', conflict: true },
    { name: 'Legacy Billing', dep: 'node 14 / openssl 1.1', conflict: true },
    { name: 'Redis Cache', dep: 'alpine libc', conflict: false },
  ];

  return (
    <div className="ocean-glass rounded-2xl p-6 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h4 className="text-base font-semibold text-white tracking-tight">
            Dependency Isolation Simulator
          </h4>
          <p className="text-xs text-slate-400 mt-0.5">
            Compare bare-metal runtime collisions against standardized containers.
          </p>
        </div>

        <div className="inline-flex rounded-lg p-1 bg-[#040b14]/80 border border-sky-200/12">
          <button
            type="button"
            onClick={() => setIsolated(false)}
            className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
              !isolated ? 'bg-amber-500/20 text-amber-200' : 'text-slate-400 hover:text-white'
            }`}
          >
            Shared Host
          </button>
          <button
            type="button"
            onClick={() => setIsolated(true)}
            className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
              isolated ? 'bg-[#2496ed] text-white' : 'text-slate-400 hover:text-white'
            }`}
          >
            Containerized
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {payloads.map((item) => {
          const hasCollision = !isolated && item.conflict;
          return (
            <motion.div
              key={item.name}
              layout
              transition={{ duration: 0.25 }}
              className={`rounded-xl p-4 border transition-colors ${
                hasCollision
                  ? 'bg-amber-950/25 border-amber-400/40'
                  : isolated
                  ? 'bg-[#09203a]/70 border-sky-400/30'
                  : 'bg-[#09182a]/60 border-slate-700/50'
              }`}
            >
              <div className="flex items-center justify-between gap-2 mb-3">
                <Box
                  className={`w-4 h-4 ${
                    hasCollision
                      ? 'text-amber-300'
                      : isolated
                      ? 'text-sky-300'
                      : 'text-slate-400'
                  }`}
                />
                {hasCollision ? (
                  <AlertTriangle className="w-4 h-4 text-amber-300 shrink-0" />
                ) : (
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                )}
              </div>
              <div className="text-sm font-medium text-white">{item.name}</div>
              <div className="text-xs font-mono text-slate-400 mt-1">{item.dep}</div>
              <div
                className={`text-[11px] mt-3 pt-2.5 border-t border-white/10 ${
                  hasCollision
                    ? 'text-amber-200'
                    : isolated
                    ? 'text-emerald-300'
                    : 'text-slate-400'
                }`}
              >
                {hasCollision
                  ? 'Shared library clash detected'
                  : isolated
                  ? 'Sealed filesystem & runtime'
                  : 'Reading global /usr/lib'}
              </div>
            </motion.div>
          );
        })}
      </div>

      <div className="rounded-xl bg-[#040b14]/70 border border-sky-200/10 px-4 py-3 flex items-center justify-between flex-wrap gap-2 text-xs">
        <span className="text-slate-300">
          {isolated
            ? 'Every workload carries its exact libraries inside an isolated container boundary.'
            : 'Installing OpenSSL 3.1 overwrites OpenSSL 1.1 and breaks Legacy Billing on the same host.'}
        </span>
        <span
          className={`font-medium tabular-nums ${
            isolated ? 'text-emerald-300' : 'text-amber-300'
          }`}
        >
          {isolated ? '0 conflicts' : '2 runtime collisions'}
        </span>
      </div>
    </div>
  );
};

/* 2 & 3. VM vs Container Architecture Inspector */
const ArchitectureStackSim: React.FC<{ initialMode: 'vm' | 'container' }> = ({ initialMode }) => {
  const [mode, setMode] = useState<'vm' | 'container'>(initialMode);
  const [selectedLayer, setSelectedLayer] = useState<string>(
    initialMode === 'vm' ? 'Guest OS' : 'Container Engine'
  );

  const vmLayers = [
    {
      name: 'App + Dependencies',
      role: 'Isolated application binaries and libraries running inside each VM.',
      accent: 'text-sky-200',
      size: '~180 MB',
    },
    {
      name: 'Guest OS',
      role: 'A full independent operating system kernel, init system, and drivers per VM.',
      accent: 'text-amber-200',
      size: '4–12 GB',
    },
    {
      name: 'Hypervisor',
      role: 'Type 1/2 layer (KVM, ESXi, Hyper-V) virtualizing CPU, RAM, and disks.',
      accent: 'text-slate-200',
      size: 'Hardware emulation',
    },
    {
      name: 'Host OS & Hardware',
      role: 'Physical server CPU, memory, NICs, and storage arrays.',
      accent: 'text-slate-300',
      size: 'Physical layer',
    },
  ];

  const containerLayers = [
    {
      name: 'App + Dependencies',
      role: 'Packaged app and user-space libraries stored as layered read-only images.',
      accent: 'text-sky-200',
      size: '15–150 MB',
    },
    {
      name: 'Container Engine',
      role: 'Docker (containerd + runc) orchestrates namespaces, cgroups, and union mounts.',
      accent: 'text-sky-300',
      size: 'Shared daemon',
    },
    {
      name: 'Host OS Kernel',
      role: 'One shared Linux kernel serves every container directly via fast syscalls.',
      accent: 'text-emerald-300',
      size: 'Shared kernel',
    },
    {
      name: 'Physical / Cloud Hardware',
      role: 'Bare-metal or VM compute infrastructure without nested guest OS bloat.',
      accent: 'text-slate-300',
      size: 'Physical layer',
    },
  ];

  const layers = mode === 'vm' ? vmLayers : containerLayers;
  const activeDetail = layers.find((l) => l.name === selectedLayer) || layers[0];

  return (
    <div className="ocean-glass rounded-2xl p-6 space-y-5">
      <DiagramBanner
        src={diagramKernelLayers}
        alt="Isometric translucent container layers resting on a shared host foundation"
        caption="Containers share a single host OS kernel while isolating user-space processes cleanly."
      />

      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h4 className="text-base font-semibold text-white">Interactive Layer Inspector</h4>
          <p className="text-xs text-slate-400 mt-0.5">
            Select a stack layer to inspect its runtime responsibility and memory cost.
          </p>
        </div>
        <div className="inline-flex rounded-lg p-1 bg-[#040b14]/80 border border-sky-200/12">
          <button
            type="button"
            onClick={() => {
              setMode('vm');
              setSelectedLayer('Guest OS');
            }}
            className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
              mode === 'vm' ? 'bg-amber-500/20 text-amber-200' : 'text-slate-400 hover:text-white'
            }`}
          >
            Virtual Machines
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('container');
              setSelectedLayer('Container Engine');
            }}
            className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
              mode === 'container' ? 'bg-[#2496ed] text-white' : 'text-slate-400 hover:text-white'
            }`}
          >
            Containers
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        <div className="lg:col-span-7 space-y-2">
          {layers.map((layer) => {
            const isActive = layer.name === activeDetail.name;
            return (
              <button
                key={`${mode}-${layer.name}`}
                type="button"
                onClick={() => setSelectedLayer(layer.name)}
                className={`w-full text-left px-4 py-3 rounded-xl border transition-all flex items-center justify-between gap-3 cursor-pointer ${
                  isActive
                    ? 'bg-[#0b2744]/90 border-sky-400/50 text-white'
                    : 'bg-[#051221]/70 border-sky-200/10 text-slate-300 hover:border-sky-300/30'
                }`}
              >
                <span className="flex items-center gap-2.5 text-sm font-medium">
                  <Layers className={`w-4 h-4 ${isActive ? 'text-sky-300' : 'text-slate-500'}`} />
                  {layer.name}
                </span>
                <span className="text-xs font-mono text-slate-400 tabular-nums">{layer.size}</span>
              </button>
            );
          })}
        </div>

        <div className="lg:col-span-5 rounded-xl bg-[#040b14]/75 border border-sky-200/12 p-5 flex flex-col justify-between">
          <AnimatePresence mode="wait">
            <motion.div
              key={`${mode}-${activeDetail.name}`}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.18 }}
              className="space-y-3"
            >
              <div className="text-xs font-mono text-sky-300 uppercase tracking-wider">
                {mode === 'vm' ? 'Virtual Machine Stack' : 'Container Stack'}
              </div>
              <h5 className={`text-lg font-semibold ${activeDetail.accent}`}>
                {activeDetail.name}
              </h5>
              <p className="text-sm text-slate-300 leading-relaxed">{activeDetail.role}</p>
            </motion.div>
          </AnimatePresence>

          <div className="pt-4 mt-4 border-t border-white/10 grid grid-cols-2 gap-3 text-xs">
            <div>
              <div className="text-slate-400">Typical boot</div>
              <div className="text-white font-semibold font-mono tabular-nums mt-0.5">
                {mode === 'vm' ? '30–90 sec' : '0.2–0.8 sec'}
              </div>
            </div>
            <div>
              <div className="text-slate-400">Host density</div>
              <div className="text-white font-semibold font-mono tabular-nums mt-0.5">
                {mode === 'vm' ? '5–15 VMs' : '50–300+'}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

/* 4. Interactive Performance Scale Charts */
const PerformanceScaleSim: React.FC = () => {
  const [instances, setInstances] = useState(12);

  const vmRamGb = instances * 2.0; // ~2 GB per guest OS + app
  const containerRamGb = instances * 0.14; // ~140 MB per container
  const vmDiskGb = instances * 12;
  const containerDiskGb = 0.6 + instances * 0.08;
  const vmBootSec = instances * 38;
  const containerBootSec = 0.4 + instances * 0.09;
  const savingsPct = Math.round(((vmRamGb - containerRamGb) / vmRamGb) * 100);

  return (
    <div className="ocean-glass rounded-2xl p-6 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h4 className="text-base font-semibold text-white">Microservice Scale Calculator</h4>
          <p className="text-xs text-slate-400 mt-0.5">
            Drag to simulate scaling identical web API instances on one cluster.
          </p>
        </div>
        <div className="text-right">
          <div className="text-xs text-slate-400">Active Instances</div>
          <div className="text-2xl font-bold font-mono text-sky-300">
            <AnimatedNumber value={instances} duration={0.28} />
          </div>
        </div>
      </div>

      <div className="space-y-2">
        <input
          type="range"
          min={1}
          max={50}
          value={instances}
          onChange={(e) => setInstances(Number(e.target.value))}
          aria-label="Number of microservice instances"
          className="ocean-range w-full"
        />
        <div className="flex justify-between text-[11px] font-mono text-slate-400 tabular-nums">
          <span>1 instance</span>
          <span>25 instances</span>
          <span>50 instances</span>
        </div>
      </div>

      <div className="space-y-4">
        {[
          {
            label: 'Estimated RAM Overhead',
            vmValue: `${vmRamGb.toFixed(1)} GB`,
            ctValue: `${containerRamGb.toFixed(1)} GB`,
            ctPct: Math.max(4, (containerRamGb / vmRamGb) * 100),
          },
          {
            label: 'Disk Footprint (Shared Layers)',
            vmValue: `${vmDiskGb.toFixed(0)} GB`,
            ctValue: `${containerDiskGb.toFixed(1)} GB`,
            ctPct: Math.max(3, (containerDiskGb / vmDiskGb) * 100),
          },
          {
            label: 'Sequential Cold Boot Time',
            vmValue: `${vmBootSec >= 60 ? `${(vmBootSec / 60).toFixed(1)} min` : `${vmBootSec} s`}`,
            ctValue: `${containerBootSec.toFixed(1)} s`,
            ctPct: Math.max(3, (containerBootSec / vmBootSec) * 100),
          },
        ].map((metric) => (
          <div key={metric.label} className="rounded-xl bg-[#040b14]/65 border border-sky-200/10 p-4 space-y-2.5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-slate-200">{metric.label}</span>
              <span className="text-slate-400 font-mono tabular-nums">
                VM {metric.vmValue} · Container{' '}
                <strong className="text-sky-300">{metric.ctValue}</strong>
              </span>
            </div>
            <div className="space-y-1.5">
              <GpuProgressBar
                progress={100}
                trackClassName="h-2 rounded-full bg-slate-800 overflow-hidden"
                barClassName="h-full w-full rounded-full bg-amber-400/75"
              />
              <GpuProgressBar
                progress={metric.ctPct}
                trackClassName="h-2 rounded-full bg-slate-800 overflow-hidden"
                barClassName="h-full w-full rounded-full bg-gradient-to-r from-[#2496ed] to-sky-300"
                duration={0.35}
              />
            </div>
          </div>
        ))}
      </div>

      <div className="flex items-center justify-between text-xs pt-2 border-t border-white/10">
        <span className="text-slate-400">
          Shared image layers &amp; kernel cut baseline RAM consumption drastically.
        </span>
        <span className="font-mono font-semibold text-emerald-300">
          ~<AnimatedNumber value={savingsPct} suffix="% lower RAM" duration={0.3} />
        </span>
      </div>
    </div>
  );
};

/* 5. Kernel Syscalls Flow */
const KernelSyscallsSim: React.FC = () => {
  const syscalls = [
    {
      name: 'write()',
      desc: 'Flushes HTTP response bytes directly to a socket buffer managed by the host kernel.',
      latency: '0.18 μs',
      layer: 'VFS / Socket Buffer',
    },
    {
      name: 'socket()',
      desc: 'Allocates a network endpoint scoped strictly to the container’s net namespace.',
      latency: '0.32 μs',
      layer: 'Linux Netfilter',
    },
    {
      name: 'fork()',
      desc: 'Spawns a child worker process mapped cleanly into the container PID namespace.',
      latency: '14 μs',
      layer: 'Process Scheduler',
    },
  ];
  const [activeCall, setActiveCall] = useState(syscalls[0]);
  const [pulseKey, setPulseKey] = useState(0);
  const nodeRefs = useRef<(HTMLDivElement | null)[]>([]);
  const syscallOrb1 = useRef<SVGCircleElement | null>(null);
  const syscallOrb2 = useRef<SVGCircleElement | null>(null);

  useEffect(() => {
    const els = nodeRefs.current.filter(Boolean) as HTMLElement[];
    if (els.length) animateFlowSequence(els);
    animateSvgPacket(syscallOrb1.current, 60, 290, 0.52, 0);
    animateSvgPacket(syscallOrb2.current, 310, 540, 0.52, 0.24);
  }, [pulseKey]);

  const trigger = (call: (typeof syscalls)[number]) => {
    setActiveCall(call);
    setPulseKey((k) => k + 1);
  };

  return (
    <div className="ocean-glass rounded-2xl p-6 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h4 className="text-base font-semibold text-white">Direct Kernel Syscall Path</h4>
          <p className="text-xs text-slate-400 mt-0.5">
            Trigger a syscall to trace how containerized apps reach hardware without a guest OS.
          </p>
        </div>
        <div className="flex gap-2">
          {syscalls.map((call) => (
            <button
              key={call.name}
              type="button"
              onClick={() => trigger(call)}
              className={`px-3 py-1.5 rounded-lg font-mono text-xs border transition-colors cursor-pointer ${
                activeCall.name === call.name
                  ? 'bg-[#2496ed] border-sky-300/60 text-white'
                  : 'bg-[#040b14]/70 border-sky-200/15 text-slate-300 hover:border-sky-300/40'
              }`}
            >
              {call.name}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-3 items-center relative">
        {[
          { icon: Box, title: 'Container Process', sub: 'User-space app' },
          { icon: Cpu, title: 'Shared Host Kernel', sub: activeCall.layer },
          { icon: Server, title: 'Host Hardware', sub: 'CPU / NIC / NVMe' },
        ].map((node, idx) => (
          <div
            key={node.title}
            ref={(el) => {
              nodeRefs.current[idx] = el;
            }}
            className="rounded-xl bg-[#051221]/80 border border-sky-300/20 p-4 text-center will-change-transform"
          >
            <node.icon className="w-5 h-5 text-sky-300 mx-auto mb-2" />
            <div className="text-sm font-medium text-white">{node.title}</div>
            <div className="text-xs text-slate-400 mt-0.5">{node.sub}</div>
          </div>
        ))}
      </div>

      {/* Animated SVG Syscall Packet Bus */}
      <svg viewBox="0 0 600 22" className="w-full h-5 hidden md:block" aria-hidden="true">
        <line x1="60" y1="11" x2="290" y2="11" stroke="rgba(56,189,248,0.28)" strokeWidth="1.5" strokeDasharray="4 4" />
        <line x1="310" y1="11" x2="540" y2="11" stroke="rgba(52,211,153,0.28)" strokeWidth="1.5" strokeDasharray="4 4" />
        <circle cx="60" cy="11" r="3" fill="#38bdf8" opacity="0.6" />
        <circle cx="300" cy="11" r="3.5" fill="#7dd3fc" opacity="0.7" />
        <circle cx="540" cy="11" r="3" fill="#34d399" opacity="0.6" />
        <circle ref={syscallOrb1} cx="60" cy="11" r="4.5" fill="#38bdf8" opacity="0" />
        <circle ref={syscallOrb2} cx="310" cy="11" r="4.5" fill="#34d399" opacity="0" />
      </svg>

      <div className="rounded-xl bg-[#040b14]/70 border border-sky-200/10 p-4 flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-slate-300 max-w-xl">{activeCall.desc}</p>
        <div className="text-right shrink-0">
          <div className="text-[11px] text-slate-400">Typical syscall overhead</div>
          <div className="text-sm font-mono font-semibold text-emerald-300 tabular-nums">
            {activeCall.latency}
          </div>
        </div>
      </div>
    </div>
  );
};

/* 6. Namespaces & Cgroups Control Deck */
const NamespacesCgroupsSim: React.FC = () => {
  const [cpuLimit, setCpuLimit] = useState(2);
  const [ramLimit, setRamLimit] = useState(512);
  const [enabledNs, setEnabledNs] = useState<string[]>(['PID', 'NET', 'MNT', 'UTS']);

  const nsItems = [
    { id: 'PID', label: 'Process IDs', isolated: 'Sees app as PID 1', shared: 'Sees all 240 host PIDs' },
    { id: 'NET', label: 'Networking', isolated: 'Own eth0 & port map', shared: 'Shares host ports' },
    { id: 'MNT', label: 'Filesystem', isolated: 'Private rootfs /', shared: 'Sees host /etc' },
    { id: 'UTS', label: 'Hostname', isolated: 'api-node-01', shared: 'prod-server-eu' },
  ];

  const toggleNs = (id: string) => {
    setEnabledNs((prev) => (prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]));
  };

  return (
    <div className="ocean-glass rounded-2xl p-6 space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="space-y-3">
          <div>
            <h4 className="text-base font-semibold text-white">Namespaces (Visibility)</h4>
            <p className="text-xs text-slate-400 mt-0.5">
              Toggle each Linux namespace to see how container isolation behaves.
            </p>
          </div>
          <div className="space-y-2">
            {nsItems.map((ns) => {
              const active = enabledNs.includes(ns.id);
              return (
                <button
                  key={ns.id}
                  type="button"
                  onClick={() => toggleNs(ns.id)}
                  className={`w-full rounded-xl px-4 py-3 border flex items-center justify-between gap-3 text-left transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#09203a]/75 border-sky-400/35'
                      : 'bg-[#040b14]/65 border-amber-400/30'
                  }`}
                >
                  <div>
                    <div className="text-sm font-medium text-white">
                      <span className="font-mono text-sky-300 mr-2">{ns.id}</span>
                      {ns.label}
                    </div>
                    <div className="text-xs text-slate-400 mt-0.5">
                      {active ? ns.isolated : ns.shared}
                    </div>
                  </div>
                  <span
                    className={`text-xs font-medium shrink-0 ${
                      active ? 'text-emerald-300' : 'text-amber-300'
                    }`}
                  >
                    {active ? 'Isolated' : 'Host-shared'}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="space-y-5">
          <div>
            <h4 className="text-base font-semibold text-white">Cgroups (Resource Quotas)</h4>
            <p className="text-xs text-slate-400 mt-0.5">
              Tune limits enforced by <code className="text-sky-300">--cpus</code> and{' '}
              <code className="text-sky-300">--memory</code>.
            </p>
          </div>

          <div className="rounded-xl bg-[#040b14]/70 border border-sky-200/12 p-4 space-y-4">
            <div className="space-y-2">
              <div className="flex justify-between text-xs">
                <span className="text-slate-300">CPU Quota</span>
                <span className="font-mono text-sky-300 tabular-nums">{cpuLimit.toFixed(1)} cores</span>
              </div>
              <input
                type="range"
                min={0.5}
                max={8}
                step={0.5}
                value={cpuLimit}
                onChange={(e) => setCpuLimit(Number(e.target.value))}
                className="ocean-range w-full"
              />
            </div>

            <div className="space-y-2">
              <div className="flex justify-between text-xs">
                <span className="text-slate-300">Memory Limit</span>
                <span className="font-mono text-sky-300 tabular-nums">{ramLimit} MB</span>
              </div>
              <input
                type="range"
                min={128}
                max={4096}
                step={128}
                value={ramLimit}
                onChange={(e) => setRamLimit(Number(e.target.value))}
                className="ocean-range w-full"
              />
            </div>

            <div className="pt-3 border-t border-white/10">
              <div className="text-[11px] text-slate-400 mb-1.5">Generated CLI Flags</div>
              <code className="block text-xs font-mono text-emerald-300 bg-[#071526] rounded-lg px-3 py-2 break-all">
                docker run --cpus=&quot;{cpuLimit.toFixed(1)}&quot; --memory=&quot;{ramLimit}m&quot; api-app
              </code>
            </div>
          </div>

          <div className="flex items-center gap-2 text-xs text-slate-300">
            <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>
              {enabledNs.length === 4
                ? 'Full standard namespace isolation active.'
                : `${4 - enabledNs.length} namespace(s) shared with host kernel.`}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};

/* 7. Client <-> Daemon Architecture */
const ClientDaemonSim: React.FC = () => {
  const actions = [
    {
      cmd: 'docker pull nginx:alpine',
      steps: ['CLI sends HTTP GET over /var/run/docker.sock', 'dockerd checks local layer cache', 'Fetches compressed tarballs from Docker Hub', 'Stores image layers in overlay2'],
    },
    {
      cmd: 'docker build -t api:v1 .',
      steps: ['CLI tars build context directory', 'BuildKit executes Dockerfile steps with cache', 'Commits immutable image manifest', 'Tags api:v1 in local store'],
    },
    {
      cmd: 'docker run -d -p 8080:80 nginx',
      steps: ['CLI sends POST /containers/create', 'dockerd delegates lifecycle to containerd', 'runc configures namespaces & cgroups', 'Container starts & forwards port 8080'],
    },
  ];
  const [selected, setSelected] = useState(actions[2]);
  const [runKey, setRunKey] = useState(0);
  const stageRefs = useRef<(HTMLDivElement | null)[]>([]);
  const daemonOrbRef = useRef<SVGCircleElement | null>(null);

  useEffect(() => {
    const els = stageRefs.current.filter(Boolean) as HTMLElement[];
    if (els.length) animateFlowSequence(els);
    animateSvgPacket(daemonOrbRef.current, 40, 560, 0.85, 0);
  }, [runKey]);

  return (
    <div className="ocean-glass rounded-2xl p-6 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h4 className="text-base font-semibold text-white">Docker Engine Request Flow</h4>
          <p className="text-xs text-slate-400 mt-0.5">
            Run a command to trace communication from CLI to kernel container runtime.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {actions.map((a) => (
            <button
              key={a.cmd}
              type="button"
              onClick={() => {
                setSelected(a);
                setRunKey((k) => k + 1);
              }}
              className={`px-3 py-1.5 rounded-lg font-mono text-xs border transition-colors cursor-pointer ${
                selected.cmd === a.cmd
                  ? 'bg-[#2496ed] border-sky-300/60 text-white'
                  : 'bg-[#040b14]/70 border-sky-200/15 text-slate-300 hover:border-sky-300/40'
              }`}
            >
              {a.cmd.split(' ').slice(0, 2).join(' ')}
            </button>
          ))}
        </div>
      </div>

      <div className="rounded-xl bg-[#040b14]/80 border border-sky-200/12 px-4 py-2.5 flex items-center gap-2 font-mono text-xs text-sky-300">
        <Terminal className="w-3.5 h-3.5 shrink-0" />
        <span>$ {selected.cmd}</span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {['Docker CLI', 'dockerd API', 'containerd', 'runc / Kernel'].map((stage, i) => (
          <div
            key={stage}
            ref={(el) => {
              stageRefs.current[i] = el;
            }}
            className="rounded-xl bg-[#07192e]/75 border border-sky-300/20 p-4 space-y-2 relative will-change-transform"
          >
            <div className="flex items-center justify-between text-xs font-mono text-sky-300">
              <span>0{i + 1}</span>
              {i < 3 ? (
                <ArrowRight className="w-3.5 h-3.5 text-slate-500 hidden lg:block" />
              ) : (
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
              )}
            </div>
            <div className="text-sm font-semibold text-white">{stage}</div>
            <p className="text-xs text-slate-400 leading-relaxed">{selected.steps[i]}</p>
          </div>
        ))}
      </div>

      {/* Animated SVG REST socket flow indicator */}
      <svg viewBox="0 0 600 20" className="w-full h-5 hidden sm:block" aria-hidden="true">
        <line x1="40" y1="10" x2="560" y2="10" stroke="rgba(56,189,248,0.28)" strokeWidth="1.5" strokeDasharray="5 5" />
        {[40, 213, 386, 560].map((cx) => (
          <circle key={cx} cx={cx} cy="10" r="3" fill="#38bdf8" opacity="0.55" />
        ))}
        <circle ref={daemonOrbRef} cx="40" cy="10" r="4.5" fill="#38bdf8" opacity="0" />
      </svg>
    </div>
  );
};

/* 8. Volumes & Ephemeral Storage Simulation */
const VolumesMountsSim: React.FC = () => {
  const [generation, setGeneration] = useState(1);
  const [tempFiles, setTempFiles] = useState(3);
  const [dbRecords] = useState(1420);
  const ephemeralRef = useRef<HTMLDivElement | null>(null);
  const volumeRef = useRef<HTMLDivElement | null>(null);

  const recreateContainer = () => {
    setGeneration((g) => g + 1);
    setTempFiles(0);
    animateGentleShake(ephemeralRef.current);
    animateSuccessPulse(volumeRef.current);
  };

  return (
    <div className="ocean-glass rounded-2xl p-6 space-y-5">
      <DiagramBanner
        src={diagramStorageVolumes}
        alt="Translucent container connected to a brushed-titanium persistent storage volume"
        caption="Named volumes live outside the container lifecycle so database state survives restarts and upgrades."
      />

      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h4 className="text-base font-semibold text-white">Persistence Lifecycle Test</h4>
          <p className="text-xs text-slate-400 mt-0.5">
            Replace container instance <span className="font-mono text-sky-300">#{generation}</span>{' '}
            to observe what gets wiped vs preserved.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setTempFiles((n) => n + 1)}
            className="px-3 py-1.5 rounded-lg text-xs font-medium bg-[#082038] border border-sky-200/15 text-slate-200 hover:border-sky-300/40 transition-colors cursor-pointer"
          >
            Write Temp File
          </button>
          <button
            type="button"
            onClick={recreateContainer}
            className="cta-cerulean px-3.5 py-1.5 rounded-lg text-xs font-medium text-white flex items-center gap-1.5 cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Recreate Container
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div
          ref={ephemeralRef}
          className="rounded-xl bg-amber-950/20 border border-amber-400/25 p-4 space-y-2 will-change-transform"
        >
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-amber-200 flex items-center gap-2">
              <HardDrive className="w-4 h-4" />
              Ephemeral RW Layer
            </span>
            <span className="text-xs font-mono text-amber-300">
              <AnimatedNumber value={tempFiles} suffix=" temp files" duration={0.25} />
            </span>
          </div>
          <p className="text-xs text-slate-300 leading-relaxed">
            {tempFiles === 0
              ? 'Container was recreated. All writable-layer files inside the old container were discarded.'
              : 'Stored strictly inside the running container filesystem. Lost immediately on docker rm.'}
          </p>
        </div>

        <div
          ref={volumeRef}
          className="rounded-xl bg-emerald-950/20 border border-emerald-400/25 p-4 space-y-2 will-change-transform"
        >
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-emerald-200 flex items-center gap-2">
              <Database className="w-4 h-4" />
              Named Volume: pgdata
            </span>
            <span className="text-xs font-mono text-emerald-300 tabular-nums">
              {dbRecords.toLocaleString()} rows
            </span>
          </div>
          <p className="text-xs text-slate-300 leading-relaxed">
            Mounted at <code className="text-emerald-200">/var/lib/postgresql/data</code>. Survives
            upgrades across container generation #{generation}.
          </p>
        </div>
      </div>
    </div>
  );
};

/* 9. Container Networking Simulation */
const ContainerNetworksSim: React.FC = () => {
  type Driver = 'bridge' | 'host' | 'overlay' | 'none';
  const [driver, setDriver] = useState<Driver>('bridge');
  const [pingResult, setPingResult] = useState<string | null>(null);

  const info: Record<Driver, { summary: string; dns: boolean; latency: string }> = {
    bridge: {
      summary: 'Isolated software bridge on a single host with automatic container DNS by service name.',
      dns: true,
      latency: '0.12 ms',
    },
    host: {
      summary: 'Removes network isolation so the container binds directly to the host network stack.',
      dns: false,
      latency: '0.04 ms',
    },
    overlay: {
      summary: 'Encrypted VXLAN mesh connecting containers across multiple Docker host nodes.',
      dns: true,
      latency: '0.85 ms',
    },
    none: {
      summary: 'Loopback only — completely air-gapped with zero external or container-to-container routing.',
      dns: false,
      latency: 'Blocked',
    },
  };

  const pingNodesRef = useRef<(HTMLDivElement | null)[]>([]);
  const netOrbRef = useRef<SVGCircleElement | null>(null);

  const runPing = () => {
    const d = info[driver];
    const els = pingNodesRef.current.filter(Boolean) as HTMLElement[];
    if (driver === 'none') {
      setPingResult('ERR: Network unreachable (container attached to none driver).');
      if (els[1]) animateGentleShake(els[1]);
    } else if (d.dns) {
      setPingResult(`200 OK · Resolved pg-db → 172.18.0.3:5432 (${d.latency} avg)`);
      if (els.length) animateFlowSequence(els);
      animateSvgPacket(netOrbRef.current, 40, 560, 0.72, 0);
    } else {
      setPingResult(`200 OK · Direct localhost:5432 socket (${d.latency} avg, no isolated DNS)`);
      if (els.length) animateFlowSequence(els);
      animateSvgPacket(netOrbRef.current, 40, 560, 0.56, 0);
    }
  };

  return (
    <div className="ocean-glass rounded-2xl p-6 space-y-5">
      <DiagramBanner
        src={diagramNetworkBridge}
        alt="Two translucent container nodes linked across a cerulean bridge network"
        caption="User-defined bridge networks include embedded DNS so services discover each other by name."
      />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex flex-wrap rounded-lg p-1 bg-[#040b14]/80 border border-sky-200/12 gap-1">
          {(['bridge', 'host', 'overlay', 'none'] as Driver[]).map((d) => (
            <button
              key={d}
              type="button"
              onClick={() => {
                setDriver(d);
                setPingResult(null);
              }}
              className={`px-3 py-1.5 rounded-md font-mono text-xs transition-colors cursor-pointer ${
                driver === d ? 'bg-[#2496ed] text-white' : 'text-slate-400 hover:text-white'
              }`}
            >
              {d}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={runPing}
          className="cta-cerulean px-3.5 py-1.5 rounded-lg text-xs font-medium text-white flex items-center gap-1.5 cursor-pointer"
        >
          <Play className="w-3.5 h-3.5" />
          Test Connection
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-3 items-center">
        <div
          ref={(el) => {
            pingNodesRef.current[0] = el;
          }}
          className="rounded-xl bg-[#07192e]/75 border border-sky-300/25 p-4 flex items-center gap-3 will-change-transform"
        >
          <Globe className="w-5 h-5 text-sky-300 shrink-0" />
          <div>
            <div className="text-sm font-medium text-white">web-api</div>
            <div className="text-xs font-mono text-slate-400">172.18.0.2</div>
          </div>
        </div>

        <div
          ref={(el) => {
            pingNodesRef.current[1] = el;
          }}
          className="flex flex-col items-center justify-center gap-1 text-center py-2 will-change-transform"
        >
          {driver === 'none' ? (
            <WifiOff className="w-5 h-5 text-amber-300" />
          ) : (
            <Network className="w-5 h-5 text-sky-300" />
          )}
          <span className="text-xs font-mono text-slate-300">{driver} driver</span>
          <ArrowDown className="w-3.5 h-3.5 text-slate-500 md:hidden" />
        </div>

        <div
          ref={(el) => {
            pingNodesRef.current[2] = el;
          }}
          className="rounded-xl bg-[#07192e]/75 border border-sky-300/25 p-4 flex items-center gap-3 will-change-transform"
        >
          <Database className="w-5 h-5 text-emerald-300 shrink-0" />
          <div>
            <div className="text-sm font-medium text-white">pg-db</div>
            <div className="text-xs font-mono text-slate-400">
              {driver === 'none' ? 'Unreachable' : driver === 'host' ? '127.0.0.1:5432' : '172.18.0.3:5432'}
            </div>
          </div>
        </div>
      </div>

      {/* Animated SVG Packet Line */}
      <svg viewBox="0 0 600 20" className="w-full h-5 hidden md:block" aria-hidden="true">
        <line
          x1="40"
          y1="10"
          x2="560"
          y2="10"
          stroke={driver === 'none' ? 'rgba(251,191,36,0.35)' : 'rgba(56,189,248,0.32)'}
          strokeWidth="1.5"
          strokeDasharray={driver === 'none' ? '2 6' : '5 5'}
        />
        <circle ref={netOrbRef} cx="40" cy="10" r="4.5" fill="#34d399" opacity="0" />
      </svg>

      <p className="text-xs text-slate-300 leading-relaxed">{info[driver].summary}</p>

      {pingResult && (
        <div
          className={`rounded-xl px-4 py-2.5 font-mono text-xs border ${
            driver === 'none'
              ? 'bg-amber-950/25 border-amber-400/30 text-amber-200'
              : 'bg-emerald-950/25 border-emerald-400/30 text-emerald-300'
          }`}
        >
          {pingResult}
        </div>
      )}
    </div>
  );
};

export const VisualDiagram: React.FC<VisualDiagramProps> = ({ id }) => {
  switch (id) {
    case 'shipping-container':
      return <ShippingContainerSim />;
    case 'vm-architecture':
      return <ArchitectureStackSim initialMode="vm" />;
    case 'container-architecture':
      return <ArchitectureStackSim initialMode="container" />;
    case 'performance-charts':
      return <PerformanceScaleSim />;
    case 'kernel-syscalls':
      return <KernelSyscallsSim />;
    case 'namespaces-cgroups':
      return <NamespacesCgroupsSim />;
    case 'client-daemon':
      return <ClientDaemonSim />;
    case 'volumes-mounts':
      return <VolumesMountsSim />;
    case 'container-networks':
      return <ContainerNetworksSim />;
    default:
      return null;
  }
};

export const VisualDiagrams: React.FC<{ diagramId: string }> = ({ diagramId }) => (
  <VisualDiagram id={diagramId} />
);

