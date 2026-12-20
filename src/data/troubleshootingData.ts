export interface IncidentStep {
  phase: 'Diagnose' | 'Inspect' | 'Fix' | 'Verify';
  prompt: string;
  hint: string;
  command: string;
  keywords: string[];
  output: string;
}

export interface TroubleshootingScenario {
  id: string;
  title: string;
  severity: 'High' | 'Medium' | 'Critical';
  symptom: string;
  briefing: string;
  estimatedTime: string;
  brokenState: {
    container: string;
    status: string;
    issueLabel: string;
  };
  fixedState: {
    container: string;
    status: string;
    resolutionLabel: string;
  };
  steps: IncidentStep[];
  postMortem: string;
}

export const TROUBLESHOOTING_SCENARIOS: TroubleshootingScenario[] = [
  {
    id: 'inc-port-conflict',
    title: 'Port 8080 Already Allocated',
    severity: 'Medium',
    symptom: 'Error starting userland proxy: listen tcp4 0.0.0.0:8080: bind: address already in use.',
    briefing:
      'A staging deploy of web-gateway failed to start because another forgotten container is still holding port 8080 on the host.',
    estimatedTime: '3 min',
    brokenState: {
      container: 'legacy-proxy',
      status: 'Conflict :8080',
      issueLabel: 'Port collision blocks web-gateway',
    },
    fixedState: {
      container: 'web-gateway',
      status: 'Up :8080',
      resolutionLabel: 'Clean port binding restored',
    },
    steps: [
      {
        phase: 'Diagnose',
        prompt: 'List running containers to find which process is bound to host port 8080.',
        hint: 'Use docker ps to inspect running containers and published ports.',
        command: 'docker ps',
        keywords: ['docker ps'],
        output: `CONTAINER ID   IMAGE          STATUS        PORTS                    NAMES
9f2a1d84e01c   nginx:alpine   Up 6 hours    0.0.0.0:8080->80/tcp     legacy-proxy`,
      },
      {
        phase: 'Fix',
        prompt: 'Stop the stale legacy-proxy container to release port 8080.',
        hint: 'Run docker stop legacy-proxy (or remove it afterwards).',
        command: 'docker stop legacy-proxy',
        keywords: ['docker stop', 'legacy-proxy'],
        output: 'legacy-proxy',
      },
      {
        phase: 'Fix',
        prompt: 'Launch the new web-gateway container publishing port 8080 to container port 80.',
        hint: 'Try docker run -d --name web-gateway -p 8080:80 nginx:alpine',
        command: 'docker run -d --name web-gateway -p 8080:80 nginx:alpine',
        keywords: ['docker run', '8080', 'web-gateway'],
        output: 'c81a4e9b2f7d0318a991c7d410b9e56a412d83a764f51290b8a3f92d10a4c711',
      },
      {
        phase: 'Verify',
        prompt: 'Check the endpoint locally to confirm web-gateway answers HTTP 200.',
        hint: 'Run curl -I http://localhost:8080',
        command: 'curl -I http://localhost:8080',
        keywords: ['curl', '8080'],
        output: `HTTP/1.1 200 OK
Server: nginx/1.27.3
Content-Type: text/html`,
      },
    ],
    postMortem:
      'Always clean up stale containers or use Docker Compose project names so old replicas cannot silently hold published host ports.',
  },
  {
    id: 'inc-crash-loop',
    title: 'Crash Loop (Missing ENV)',
    severity: 'High',
    symptom: 'Container billing-api exits immediately with code 1 every time it starts.',
    briefing:
      'After a manual re-run, billing-api refuses to stay up. Read its logs, diagnose the missing runtime variable, and relaunch it cleanly.',
    estimatedTime: '4 min',
    brokenState: {
      container: 'billing-api',
      status: 'Exited (1)',
      issueLabel: 'Missing DATABASE_URL at startup',
    },
    fixedState: {
      container: 'billing-api',
      status: 'Up (healthy)',
      resolutionLabel: 'Configured & connected to DB',
    },
    steps: [
      {
        phase: 'Diagnose',
        prompt: 'List all containers including exited ones to inspect billing-api status.',
        hint: 'Pass -a to docker ps to reveal stopped containers.',
        command: 'docker ps -a',
        keywords: ['docker ps', '-a'],
        output: `CONTAINER ID   IMAGE              STATUS                      NAMES
4b7c21e0a319   billing-api:v2     Exited (1) 12 seconds ago   billing-api`,
      },
      {
        phase: 'Inspect',
        prompt: 'Read the stderr output from billing-api to find why it crashed.',
        hint: 'Run docker logs billing-api',
        command: 'docker logs billing-api',
        keywords: ['docker logs', 'billing-api'],
        output: `[boot] Loading billing-api v2.4.1
[fatal] Missing required environment variable: DATABASE_URL
[exit] Process terminated with status code 1`,
      },
      {
        phase: 'Fix',
        prompt: 'Remove the broken container and relaunch with DATABASE_URL injected via -e.',
        hint: 'Run docker run -d --name billing-api -e DATABASE_URL=postgres://pg-db:5432/billing billing-api:v2',
        command: 'docker run -d --name billing-api -e DATABASE_URL=postgres://pg-db:5432/billing billing-api:v2',
        keywords: ['docker run', 'DATABASE_URL'],
        output: '7e19c3b8a2f40d5198b32a7f61c0d4e298a1b6c5f4e3d2a1b0c9d8e7f6a5b4c3',
      },
      {
        phase: 'Verify',
        prompt: 'Check the logs of the new container to confirm healthy startup.',
        hint: 'Run docker logs billing-api',
        command: 'docker logs billing-api',
        keywords: ['docker logs'],
        output: `[boot] Loading billing-api v2.4.1
[db] Connected to postgres://pg-db:5432/billing
[ready] Listening on 0.0.0.0:3000`,
      },
    ],
    postMortem:
      'Fail-fast validation on missing env vars is good practice, and docker logs is always your first stop for non-zero exit codes.',
  },
  {
    id: 'inc-dns-isolation',
    title: 'Cannot Resolve pg-db Hostname',
    severity: 'High',
    symptom: 'getaddrinfo ENOTFOUND pg-db when web-api attempts to connect over the default bridge.',
    briefing:
      'Both web-api and pg-db are running, yet name resolution fails because they were started on Docker’s default bridge network, which has no embedded DNS.',
    estimatedTime: '4 min',
    brokenState: {
      container: 'web-api',
      status: 'DNS Fail',
      issueLabel: 'Isolated on default bridge',
    },
    fixedState: {
      container: 'web-api',
      status: 'Linked',
      resolutionLabel: 'Connected via app-net DNS',
    },
    steps: [
      {
        phase: 'Diagnose',
        prompt: 'Inspect the existing Docker networks.',
        hint: 'Use docker network ls',
        command: 'docker network ls',
        keywords: ['docker network ls'],
        output: `NETWORK ID     NAME      DRIVER    SCOPE
a8f2c10e74bd   bridge    bridge    local
12de9b4a03ff   host      host      local
9c41f7e2d1a0   none      null      local`,
      },
      {
        phase: 'Fix',
        prompt: 'Create a user-defined bridge network named app-net to enable automatic DNS.',
        hint: 'Run docker network create app-net',
        command: 'docker network create app-net',
        keywords: ['docker network create', 'app-net'],
        output: '5d2a9f4b1c8e7a6d3f0e2b4c6a8d1f3e5b7a9c0d2e4f6a8b1c3d5e7f9a0b2c4d',
      },
      {
        phase: 'Fix',
        prompt: 'Connect both pg-db and web-api to the new app-net network.',
        hint: 'Run docker network connect app-net pg-db && docker network connect app-net web-api',
        command: 'docker network connect app-net pg-db && docker network connect app-net web-api',
        keywords: ['docker network connect', 'app-net'],
        output: 'Attached pg-db and web-api to app-net (embedded DNS 127.0.0.11 enabled)',
      },
      {
        phase: 'Verify',
        prompt: 'Ping pg-db from inside web-api to verify automatic DNS discovery.',
        hint: 'Run docker exec web-api ping -c 2 pg-db',
        command: 'docker exec web-api ping -c 2 pg-db',
        keywords: ['docker exec', 'ping', 'pg-db'],
        output: `PING pg-db (172.18.0.3): 56 data bytes
64 bytes from 172.18.0.3: seq=0 ttl=64 time=0.14 ms
64 bytes from 172.18.0.3: seq=1 ttl=64 time=0.11 ms`,
      },
    ],
    postMortem:
      'Docker’s legacy default bridge lacks built-in service DNS. Always place multi-container apps on a user-defined bridge or Compose network.',
  },
  {
    id: 'inc-oom-killed',
    title: 'OOMKilled (Exit Code 137)',
    severity: 'Critical',
    symptom: 'worker-pdf keeps getting killed under load with Exit Code 137 (SIGKILL).',
    briefing:
      'A heavy PDF export job keeps hitting the container’s hard memory cgroup ceiling. Inspect the exit state and raise the limit safely.',
    estimatedTime: '3 min',
    brokenState: {
      container: 'worker-pdf',
      status: 'OOM (137)',
      issueLabel: 'Hit 128m memory cgroup cap',
    },
    fixedState: {
      container: 'worker-pdf',
      status: 'Up (512m)',
      resolutionLabel: 'Memory quota expanded safely',
    },
    steps: [
      {
        phase: 'Diagnose',
        prompt: 'Inspect whether the kernel OOM killer terminated worker-pdf.',
        hint: 'Run docker inspect worker-pdf --format "{{.State.OOMKilled}}"',
        command: 'docker inspect worker-pdf --format "{{.State.OOMKilled}}"',
        keywords: ['docker inspect', 'worker-pdf'],
        output: 'true',
      },
      {
        phase: 'Fix',
        prompt: 'Remove the undersized worker-pdf container.',
        hint: 'Run docker rm -f worker-pdf',
        command: 'docker rm -f worker-pdf',
        keywords: ['docker rm', 'worker-pdf'],
        output: 'worker-pdf',
      },
      {
        phase: 'Fix',
        prompt: 'Relaunch worker-pdf with a 512 MB memory quota and restart policy.',
        hint: 'Run docker run -d --name worker-pdf --memory=512m --restart=unless-stopped worker-pdf:latest',
        command: 'docker run -d --name worker-pdf --memory=512m --restart=unless-stopped worker-pdf:latest',
        keywords: ['docker run', '--memory=512m', 'worker-pdf'],
        output: '2a1b4c6d8e0f1a3b5c7d9e0f2a4b6c8d0e1f3a5b7c9d0e2f4a6b8c0d2e4f6a8b',
      },
      {
        phase: 'Verify',
        prompt: 'Check live memory consumption with docker stats --no-stream.',
        hint: 'Run docker stats --no-stream',
        command: 'docker stats --no-stream',
        keywords: ['docker stats'],
        output: `CONTAINER     CPU %     MEM USAGE / LIMIT     MEM %
worker-pdf    4.20%     184MiB / 512MiB       35.94%`,
      },
    ],
    postMortem:
      'Exit code 137 means SIGKILL (128 + 9). Confirm OOMKilled with docker inspect before increasing memory caps or fixing memory leaks.',
  },
];
