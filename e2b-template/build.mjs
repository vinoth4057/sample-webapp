// Builds the E2B template "boldbi-docker" (4 vCPU, 8 GB RAM, Docker installed).
// Usage: E2B_API_KEY=... node build.mjs   (requires: npm i e2b)
import {Template, defaultBuildLogger} from 'e2b'

const template = Template()
  .fromUbuntuImage('22.04')
  .runCmd(
    'apt-get update && apt-get install -y ca-certificates curl && curl -fsSL https://get.docker.com | sh',
    {user: 'root'}
  )

const result = await Template.build(template, 'boldbi-docker', {
  cpuCount: 4,
  memoryMB: 8192,
  onBuildLogs: defaultBuildLogger(),
})
console.log(result)
