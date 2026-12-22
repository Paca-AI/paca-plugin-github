// The parts of the GitHub REST API that connecting with a token and linking a
// repository need, on :443. The one accepted token is GOOD_TOKEN. Registered
// repository webhooks are listed on :8080.
declare const Bun: {
	serve(options: object): unknown;
	file(path: string): unknown;
};

const GOOD_TOKEN = "ghp_e2e_good_token";

interface Hook {
	id: number;
	repo: string;
	active: boolean;
	config: { url: string; secret: string };
}

let hooks: Hook[] = [];
let nextHook = 1;

const repo = (name: string, id: number) => ({
	id,
	full_name: `acme/${name}`,
	default_branch: "main",
	private: true,
	description: `The ${name} repository`,
});
const repos = [repo("api", 101), repo("web", 102)];

const notFound = () => Response.json({ message: "Not Found" }, { status: 404 });

Bun.serve({
	port: 443,
	tls: {
		cert: Bun.file("/certs/server.crt"),
		key: Bun.file("/certs/server.key"),
	},
	async fetch(request: Request) {
		const { pathname } = new URL(request.url);
		console.log(request.method, pathname);
		if (!request.headers.get("authorization")?.endsWith(GOOD_TOKEN)) {
			return Response.json({ message: "Bad credentials" }, { status: 401 });
		}
		if (pathname === "/user") {
			return Response.json({
				login: "e2e-bot",
				name: "E2E Bot",
				type: "User",
			});
		}
		if (pathname === "/user/repos") return Response.json(repos);

		const match = /^\/repos\/acme\/(\w+)(\/hooks(?:\/(\d+))?)?$/.exec(pathname);
		const found = repos.find((r) => r.full_name === `acme/${match?.[1]}`);
		if (!match || !found) return notFound();
		const [, , hooksPath, hookId] = match;
		if (!hooksPath) return Response.json(found);
		if (request.method === "GET") {
			return Response.json(hooks.filter((h) => h.repo === found.full_name));
		}
		if (request.method === "DELETE") {
			hooks = hooks.filter((h) => h.id !== Number(hookId));
			return new Response(null, { status: 204 });
		}
		const body = await request.json();
		const hook = {
			id: hookId ? Number(hookId) : nextHook++,
			repo: found.full_name,
			active: body.active,
			config: body.config,
		};
		hooks = [...hooks.filter((h) => h.id !== hook.id), hook];
		return Response.json(hook, { status: 201 });
	},
});

Bun.serve({
	port: 8080,
	fetch: () => Response.json(hooks),
});
