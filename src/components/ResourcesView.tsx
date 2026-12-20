import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  BookOpen,
  Check,
  Copy,
  ExternalLink,
  FileCode2,
  Search,
  ShieldCheck,
} from 'lucide-react';

interface ResourceLink {
  title: string;
  url: string;
  description: string;
  category: string;
}

interface DockerfileTemplate {
  id: string;
  label: string;
  subtitle: string;
  code: string;
  note: string;
}

interface DocArticle {
  id: string;
  title: string;
  category: string;
  summary: string;
  bullets: string[];
  snippet?: string;
}

const DOC_ARTICLES: DocArticle[] = [
  {
    id: 'multi-stage',
    title: 'Multi-Stage Builds for Lean Images',
    category: 'Optimization',
    summary:
      'Separate build-time compilers and dev dependencies from the minimal runtime image you ship to production.',
    bullets: [
      'Reduces final image sizes by 60–90% by discarding build SDKs and caches.',
      'Shrinks container attack surface because compilers and shells are omitted.',
      'Speeds up registry pushes, pulls, and horizontal pod autoscaling.',
    ],
    snippet: `FROM node:22-alpine AS builder
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build

FROM node:22-alpine AS runtime
WORKDIR /app
ENV NODE_ENV=production
COPY --from=builder /app/dist ./dist
COPY --from=builder /app/node_modules ./node_modules
USER node
EXPOSE 3000
CMD ["node", "dist/server.js"]`,
  },
  {
    id: 'layer-caching',
    title: 'Smart Layer Caching Strategy',
    category: 'Performance',
    summary:
      'Order Dockerfile instructions from least-frequently changing to most-frequently changing so Docker reuses cached layers.',
    bullets: [
      'Copy lockfiles and install dependencies before copying application source code.',
      'Maintain a thorough .dockerignore to avoid invalidating cache with logs or .git.',
      'Chain related shell commands and remove apt/apk caches inside the same RUN layer.',
    ],
    snippet: `# Copy manifests first so npm ci stays cached across source edits
COPY package.json package-lock.json ./
RUN npm ci --omit=dev

# Copy application code last
COPY src ./src`,
  },
  {
    id: 'security-hardening',
    title: 'Container Security Essentials',
    category: 'Security',
    summary:
      'Running processes as root inside containers expands the blast radius of any application vulnerability.',
    bullets: [
      'Always declare a dedicated non-root USER inside production Dockerfiles.',
      'Prefer pinned version tags (or SHA digests) over mutable :latest tags.',
      'Pass secrets at runtime via environment injectors or mounted secrets, never ENV/ARG in images.',
    ],
    snippet: `RUN addgroup -S app && adduser -S app -G app
USER app`,
  },
  {
    id: 'compose-networking',
    title: 'Service Discovery in Docker Compose',
    category: 'Networking',
    summary:
      'Compose creates an isolated user-defined bridge network where services resolve each other automatically by service name.',
    bullets: [
      'Connect your API to postgres://db:5432 rather than fragile IP addresses.',
      'Add healthchecks so dependent services wait until databases accept traffic.',
      'Expose only edge reverse-proxy ports to the host machine.',
    ],
    snippet: `services:
  api:
    build: .
    environment:
      DATABASE_URL: postgres://postgres:secret@db:5432/app
    depends_on:
      db:
        condition: service_healthy
  db:
    image: postgres:16-alpine
    volumes:
      - pgdata:/var/lib/postgresql/data
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U postgres"]
      interval: 5s
      retries: 5
volumes:
  pgdata:`,
  },
];

const DOCKERFILE_TEMPLATES: DockerfileTemplate[] = [
  {
    id: 'node',
    label: 'Node.js',
    subtitle: 'Alpine multi-stage TypeScript/Express API',
    note: 'Runs as the built-in non-root node user with production-only dependencies.',
    code: `FROM node:22-alpine AS build
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build

FROM node:22-alpine
WORKDIR /app
ENV NODE_ENV=production
COPY --from=build /app/package*.json ./
RUN npm ci --omit=dev
COPY --from=build /app/dist ./dist
USER node
EXPOSE 3000
CMD ["node", "dist/index.js"]`,
  },
  {
    id: 'python',
    label: 'Python',
    subtitle: 'FastAPI / Flask slim runtime',
    note: 'Disables bytecode writes and buffers so container logs stream immediately.',
    code: `FROM python:3.12-slim
ENV PYTHONDONTWRITEBYTECODE=1 \\
    PYTHONUNBUFFERED=1
WORKDIR /app
RUN addgroup --system app && adduser --system --ingroup app app
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt
COPY --chown=app:app . .
USER app
EXPOSE 8000
CMD ["uvicorn", "main:app", "--host", "0.0.0.0", "--port", "8000"]`,
  },
  {
    id: 'go',
    label: 'Go',
    subtitle: 'Static binary on distroless/scratch',
    note: 'Produces a tiny single-binary container image (~10–15 MB).',
    code: `FROM golang:1.23-alpine AS build
WORKDIR /src
COPY go.mod go.sum ./
RUN go mod download
COPY . .
RUN CGO_ENABLED=0 GOOS=linux go build -o /server ./cmd/server

FROM gcr.io/distroless/static-debian12:nonroot
COPY --from=build /server /server
USER nonroot:nonroot
EXPOSE 8080
ENTRYPOINT ["/server"]`,
  },
  {
    id: 'nginx',
    label: 'Static SPA',
    subtitle: 'React / Vite bundle served by Nginx',
    note: 'Ideal for deploying compiled frontends with clean SPA fallback routing.',
    code: `FROM node:22-alpine AS build
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build

FROM nginx:1.27-alpine
COPY --from=build /app/dist /usr/share/nginx/html
EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]`,
  },
];

const EXTERNAL_LINKS: ResourceLink[] = [
  {
    title: 'Official Docker Documentation',
    url: 'https://docs.docker.com/',
    category: 'Docs',
    description: 'Authoritative manuals covering Engine, CLI, BuildKit, Compose, and Swarm.',
  },
  {
    title: 'Docker Hub Registry',
    url: 'https://hub.docker.com/',
    category: 'Registry',
    description: 'Browse verified official images for databases, runtimes, and reverse proxies.',
  },
  {
    title: 'Dockerfile Best Practices',
    url: 'https://docs.docker.com/build/building/best-practices/',
    category: 'Guide',
    description: 'Official recommendations for layer caching, multi-stage builds, and image hygiene.',
  },
  {
    title: 'Compose Specification',
    url: 'https://docs.docker.com/reference/compose-file/',
    category: 'Spec',
    description: 'Complete YAML reference for services, healthchecks, profiles, networks, and secrets.',
  },
  {
    title: 'Play with Docker',
    url: 'https://labs.play-with-docker.com/',
    category: 'Sandbox',
    description: 'Free browser-based Linux terminals for testing real multi-node Docker clusters.',
  },
  {
    title: 'OWASP Docker Security Cheat Sheet',
    url: 'https://cheatsheetseries.owasp.org/cheatsheets/Docker_Security_Cheat_Sheet.html',
    category: 'Security',
    description: 'Checklist for hardening daemons, capabilities, seccomp profiles, and images.',
  },
];

type TabKey = 'docs' | 'templates' | 'links';

export const ResourcesView: React.FC = () => {
  const [activeTab, setActiveTab] = useState<TabKey>('docs');
  const [selectedDocId, setSelectedDocId] = useState(DOC_ARTICLES[0].id);
  const [selectedTplId, setSelectedTplId] = useState(DOCKERFILE_TEMPLATES[0].id);
  const [searchQuery, setSearchQuery] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const handleCopy = (id: string, text: string) => {
    navigator.clipboard?.writeText(text).catch(() => {});
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1600);
  };

  const filteredDocs = DOC_ARTICLES.filter((doc) => {
    const q = searchQuery.toLowerCase().trim();
    if (!q) return true;
    return (
      doc.title.toLowerCase().includes(q) ||
      doc.category.toLowerCase().includes(q) ||
      doc.summary.toLowerCase().includes(q)
    );
  });

  const activeDoc =
    filteredDocs.find((d) => d.id === selectedDocId) || filteredDocs[0] || DOC_ARTICLES[0];
  const activeTpl =
    DOCKERFILE_TEMPLATES.find((t) => t.id === selectedTplId) || DOCKERFILE_TEMPLATES[0];

  const tabs: { id: TabKey; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: 'docs', label: 'Architecture Notes', icon: BookOpen },
    { id: 'templates', label: 'Dockerfile Templates', icon: FileCode2 },
    { id: 'links', label: 'Curated References', icon: ShieldCheck },
  ];

  return (
    <div className="ocean-glass rounded-2xl p-6 space-y-6">
      {/* Tab switcher with liquid underline */}
      <div className="flex flex-wrap items-center gap-6 border-b border-white/10">
        {tabs.map((tab) => {
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`relative pb-3 text-sm font-medium inline-flex items-center gap-2 transition-colors whitespace-nowrap cursor-pointer ${
                active ? 'text-white' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <tab.icon className="w-4 h-4" />
              {tab.label}
              {active && (
                <motion.div
                  layoutId="resources-tab-underline"
                  className="absolute bottom-0 left-0 right-0 h-0.5 bg-gradient-to-r from-[#2496ed] to-sky-300 rounded-full"
                  transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                />
              )}
            </button>
          );
        })}
      </div>

      <AnimatePresence mode="wait">
        {activeTab === 'docs' && (
          <motion.div
            key="docs"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.18 }}
            className="grid grid-cols-1 lg:grid-cols-12 gap-5"
          >
            <div className="lg:col-span-4 space-y-3">
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search notes..."
                  className="w-full bg-[#040b14]/80 border border-sky-200/15 rounded-lg pl-9 pr-3 py-2 text-xs text-white placeholder:text-slate-500 focus:border-sky-400 focus:outline-none"
                />
              </div>

              <div className="space-y-1.5">
                {filteredDocs.map((doc) => {
                  const selected = doc.id === activeDoc.id;
                  return (
                    <button
                      key={doc.id}
                      type="button"
                      onClick={() => setSelectedDocId(doc.id)}
                      className={`w-full text-left rounded-xl p-3.5 border transition-colors cursor-pointer ${
                        selected
                          ? 'bg-[#0b2744]/85 border-sky-400/45 text-white'
                          : 'bg-[#040b14]/50 border-sky-200/10 text-slate-300 hover:border-sky-300/25'
                      }`}
                    >
                      <div className="text-[11px] text-sky-300 mb-0.5">{doc.category}</div>
                      <div className="text-sm font-medium">{doc.title}</div>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="lg:col-span-8 rounded-xl bg-[#040b14]/65 border border-sky-200/12 p-6 space-y-5">
              <div className="space-y-2">
                <div className="text-xs font-mono text-sky-300">{activeDoc.category}</div>
                <h4 className="text-xl font-semibold text-white">{activeDoc.title}</h4>
                <p className="text-sm text-slate-300 leading-relaxed">{activeDoc.summary}</p>
              </div>

              <ul className="space-y-2 text-sm text-slate-300">
                {activeDoc.bullets.map((b) => (
                  <li key={b} className="flex items-start gap-2.5">
                    <span className="w-1.5 h-1.5 rounded-full bg-sky-400 mt-2 shrink-0" />
                    <span>{b}</span>
                  </li>
                ))}
              </ul>

              {activeDoc.snippet && (
                <div className="rounded-xl overflow-hidden border border-sky-200/12 bg-[#030911]">
                  <div className="px-4 py-2 border-b border-white/10 flex items-center justify-between text-xs text-slate-400">
                    <span className="font-mono">Example</span>
                    <button
                      type="button"
                      onClick={() => handleCopy(activeDoc.id, activeDoc.snippet || '')}
                      className="inline-flex items-center gap-1.5 text-slate-300 hover:text-white cursor-pointer"
                    >
                      {copiedId === activeDoc.id ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-emerald-400" />
                          Copied
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" />
                          Copy
                        </>
                      )}
                    </button>
                  </div>
                  <pre className="p-4 text-xs font-mono text-sky-100/90 overflow-x-auto custom-scrollbar leading-relaxed">
                    <code>{activeDoc.snippet}</code>
                  </pre>
                </div>
              )}
            </div>
          </motion.div>
        )}

        {activeTab === 'templates' && (
          <motion.div
            key="templates"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.18 }}
            className="space-y-4"
          >
            <div className="flex flex-wrap gap-2">
              {DOCKERFILE_TEMPLATES.map((tpl) => {
                const active = tpl.id === activeTpl.id;
                return (
                  <button
                    key={tpl.id}
                    type="button"
                    onClick={() => setSelectedTplId(tpl.id)}
                    className={`px-3.5 py-2 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#2496ed] border-sky-300/60 text-white'
                        : 'bg-[#040b14]/60 border-sky-200/12 text-slate-300 hover:border-sky-300/35'
                    }`}
                  >
                    {tpl.label}
                  </button>
                );
              })}
            </div>

            <div className="rounded-xl overflow-hidden border border-sky-200/12 bg-[#030911]">
              <div className="px-4 py-3 border-b border-white/10 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="text-sm font-medium text-white">{activeTpl.subtitle}</div>
                  <div className="text-xs text-slate-400 mt-0.5">{activeTpl.note}</div>
                </div>
                <button
                  type="button"
                  onClick={() => handleCopy(activeTpl.id, activeTpl.code)}
                  className="cta-cerulean px-3.5 py-1.5 rounded-lg text-xs font-medium text-white inline-flex items-center gap-1.5 cursor-pointer"
                >
                  {copiedId === activeTpl.id ? (
                    <>
                      <Check className="w-3.5 h-3.5" />
                      Copied Dockerfile
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      Copy Dockerfile
                    </>
                  )}
                </button>
              </div>
              <pre className="p-5 text-xs font-mono text-sky-100/90 overflow-x-auto custom-scrollbar leading-relaxed">
                <code>{activeTpl.code}</code>
              </pre>
            </div>
          </motion.div>
        )}

        {activeTab === 'links' && (
          <motion.div
            key="links"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.18 }}
            className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4"
          >
            {EXTERNAL_LINKS.map((link) => (
              <a
                key={link.url}
                href={link.url}
                target="_blank"
                rel="noopener noreferrer"
                className="ocean-card rounded-xl p-5 flex flex-col justify-between gap-3 group"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs text-sky-300">
                    <span>{link.category}</span>
                    <ExternalLink className="w-3.5 h-3.5 text-slate-400 group-hover:text-sky-300 transition-colors" />
                  </div>
                  <h5 className="text-sm font-semibold text-white group-hover:text-sky-200 transition-colors">
                    {link.title}
                  </h5>
                  <p className="text-xs text-slate-400 leading-relaxed">{link.description}</p>
                </div>
                <span className="text-xs text-sky-300/90 font-mono truncate">
                  {link.url.replace(/^https?:\/\//, '')}
                </span>
              </a>
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
