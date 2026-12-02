# Cloudflare Containers deployment

This repository is deployable to [Cloudflare Containers](https://developers.cloudflare.com/containers/), which runs the
ASP.NET Core app in a real Linux container alongside a Worker that routes traffic to it.

## Requirements

- A Cloudflare account on the **Workers Paid** plan with Containers enabled
- A local Docker engine (Wrangler builds the image from the repository `Dockerfile`)
- Node.js 22.12 or later for Wrangler

## Files

| File | Purpose |
| --- | --- |
| `wrangler.toml` | Worker + Container configuration |
| `src/index.ts` | Worker and Durable Object that starts the container and proxies requests to it |
| `Dockerfile` | Builds the ASP.NET Core 7 image (listens on port 80) |

## Deploy

```bash
npm install
npx wrangler deploy
```

Wrangler builds the image, pushes it to the Cloudflare managed registry, and deploys the Worker.
The app is served from the `workers.dev` URL printed at the end of the deploy.

## Local development

```bash
npx wrangler dev
```

## Notes

- The container listens on port 80 and is configured with `instance_type = "standard-1"`
  (0.5 vCPU, 4 GiB memory, 8 GB disk). Raise it in `wrangler.toml` if the app needs more.
- The container is stateless. Any request data is lost when the instance stops.
- `Program.cs` enables `UseForwardedHeaders()` so the app reads the original scheme and host
  from the proxy instead of redirecting to HTTPS in a loop.
- `sub-app/` is a separate API project and is not part of the container image.
