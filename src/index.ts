import { DurableObject } from "cloudflare:workers";

const CONTAINER_PORT = 80;
const INACTIVITY_TIMEOUT_MS = 10 * 60 * 1000;
const READINESS_ATTEMPTS = 100;
const READINESS_INTERVAL_MS = 200;

export interface Env {
	SAMPLE_WEBAPP: DurableObjectNamespace<SampleWebAppContainer>;
}

export class SampleWebAppContainer extends DurableObject<Env> {
	private starting: Promise<void> | undefined;
	private monitoring: Promise<void> | undefined;

	constructor(ctx: DurableObjectState, env: Env) {
		super(ctx, env);
		const container = ctx.container;
		if (container?.running) {
			void ctx.blockConcurrencyWhile(() =>
				container.setInactivityTimeout(INACTIVITY_TIMEOUT_MS),
			);
			this.observeExit();
		}
	}

	async fetch(request: Request): Promise<Response> {
		// Concurrent requests share one startup and readiness check.
		this.starting ??= this.startAndWaitForPort().finally(() => {
			this.starting = undefined;
		});
		await this.starting;

		const url = new URL(request.url);
		url.protocol = "http:";
		url.host = "container";
		const forwarded = new Request(url, request);
		forwarded.headers.delete("host");
		return this.ctx.container!.getTcpPort(CONTAINER_PORT).fetch(forwarded);
	}

	private async startAndWaitForPort(): Promise<void> {
		const container = this.ctx.container!;
		if (!container.running) {
			// The image and instance size come from wrangler.toml (default scheduling policy).
			container.start();
		}
		this.observeExit();
		await container.setInactivityTimeout(INACTIVITY_TIMEOUT_MS);

		const port = container.getTcpPort(CONTAINER_PORT);
		let lastError: unknown;
		for (let attempt = 0; attempt < READINESS_ATTEMPTS; attempt++) {
			try {
				const response = await port.fetch("http://container/", {
					signal: AbortSignal.timeout(2000),
				});
				await response.body?.cancel();
				if (!response.ok) {
					throw new Error(`Readiness check returned ${response.status}`);
				}
				return;
			} catch (error) {
				// The port is not listening yet, keep polling.
				lastError = error;
				await scheduler.wait(READINESS_INTERVAL_MS);
			}
		}
		throw new Error(
			`Container did not become ready on port ${CONTAINER_PORT}`,
			{ cause: lastError },
		);
	}

	private observeExit(): void {
		if (this.monitoring) return;
		this.monitoring = this.ctx
			.container!.monitor()
			.then(() => console.log("Container exited successfully"))
			.catch((error: unknown) => console.error("Container failed:", error))
			.finally(() => {
				this.monitoring = undefined;
			});
		this.ctx.waitUntil(this.monitoring);
	}
}

export default {
	async fetch(request: Request, env: Env): Promise<Response> {
		return env.SAMPLE_WEBAPP.getByName("sample-webapp").fetch(request);
	},
} satisfies ExportedHandler<Env>;
