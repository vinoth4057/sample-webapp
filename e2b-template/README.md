# E2B template: boldbi-docker

Ubuntu 22.04 with Docker, 4 vCPU / 8 GB RAM.

1. `npm i e2b && E2B_API_KEY=... node build.mjs`
2. Create a sandbox from template `boldbi-docker`.
3. In it: `docker run -d --name boldbi -p 80:80 syncfusion/boldbi` (Docker is already running as a service).
4. Open `https://80-<sandboxId>.e2b.app`.
