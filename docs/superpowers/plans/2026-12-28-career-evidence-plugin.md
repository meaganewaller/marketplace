# Career Evidence Plugin Implementation Plan

<!-- cspell:ignore CUST jdoe unclosable unconfigured -->

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Ship a `career-evidence` plugin with four skills (`evidence-mine`, `evidence-coach`, `evidence-writeup`, `evidence-packet`) that turn client work into scrubbed promotion evidence and artifacts.

**Architecture:** Skills are markdown procedures. The two rules that must never drift are code: a Bun config loader that every skill calls first, a Bun scrub checker that every skill runs before saving or showing text, and a `PreToolUse` hook that blocks reads of `never_read` paths. Shared formats live in the plugin's `references/`. Client details live only in the private evidence repo's `career.yml`.

**Tech Stack:** Bun (runtime, `bun:test`, `Bun.YAML`), TypeScript, Claude Code plugin skills and hooks, `claude plugin eval` suites.

**Spec:** `docs/superpowers/specs/2026-12-28-career-evidence-plugin-design.md`

## Global Constraints

- The plugin is public: no client, employer, colleague, or licensed-standard name anywhere under `plugins/career-evidence/`. Fixtures use the fictional client "Larkspur Freight".
- No skill sends, posts, publishes, or commits without the user saying yes in the session.
- No skill or subagent opens a `never_read` path by any tool, Bash included.
- Scrub levels, strictest last: `private`, `internal`, `public`; `client` is separate and allows full technical detail except `never_write` and personal data.
- `license` is `BlueOak-1.0.0`; plugin `name` equals its directory; skill `name` equals its directory.
- Do not hand-edit versions after creation; release-please owns them. Initial version `0.1.0`.
- Import sibling TypeScript with `.js` specifiers (`./config.js`): `tsconfig.json` uses `nodenext` without `allowImportingTsExtensions`, and Bun resolves `.js` to the `.ts` file.
- Commits: Conventional Commits, scope `career-evidence`, subject ends with a mood emoji, signed (1Password must be unlocked). Hooks run biome, markdownlint, cspell, commitlint; fix the cause, never `--no-verify`.
- After each task: `bun test` and `bun run lint` pass.

## File Structure

```text
plugins/career-evidence/
  .claude-plugin/plugin.json
  README.md                         setup: career.yml, CAREER_EVIDENCE_REPO, criteria file
  scripts/config.ts                 resolveRepo, loadConfig, CLI
  scripts/scrub.ts                  rulesFor, scrub, CLI
  hooks/hooks.json
  hooks/scripts/guard-never-read.ts blockedTarget, hook entry
  references/evidence-format.md     win, ledger, question, backlog, coverage, plan formats
  references/scrub-levels.md        levels, rule ids, what the model must still check
  skills/evidence-mine/SKILL.md
  skills/evidence-coach/SKILL.md
  skills/evidence-writeup/SKILL.md
  skills/evidence-packet/SKILL.md
  evals/_fixtures/evidence-repo/    fictional evidence repo shared by fixture cases
  evals/<skill>/<case>/             prompt.md, optional case.yaml, graders/
test/career-evidence-config.test.ts
test/career-evidence-scrub.test.ts
test/career-evidence-guard.test.ts
.claude-plugin/marketplace.json     + entry
release-please-config.json          + package
.release-please-manifest.json       + version
README.md                           + plugin section
```

---

### Task 1: Scaffold and register the plugin

**Files:**

- Create: `plugins/career-evidence/.claude-plugin/plugin.json`
- Create: `plugins/career-evidence/README.md`
- Modify: `.claude-plugin/marketplace.json` (add entry, keep alphabetical order of `plugins`)
- Modify: `release-please-config.json` (add package)
- Modify: `.release-please-manifest.json` (add version)
- Modify: `README.md` (add a plugin section beside the others)
- Test: `test/plugin-structure.test.ts`, `test/marketplace-versions.test.ts` (existing)

**Interfaces:**

- Produces: plugin directory `plugins/career-evidence` that the structure tests recognize.

- [ ] **Step 1: Create `plugin.json` only**

```json
{
	"name": "career-evidence",
	"version": "0.1.0",
	"description": "Turns consulting work into scrubbed promotion evidence: mines client sources into a private evidence repo, coaches on gaps, drafts write-ups for internal, public, or client audiences, and drafts packet answers that cite every claim.",
	"author": {
		"name": "meaganewaller"
	},
	"keywords": ["career", "promotion", "evidence", "consulting", "writing"],
	"license": "BlueOak-1.0.0"
}
```

- [ ] **Step 2: Run the structure test to see it fail**

Run: `bun test test/plugin-structure.test.ts`
Expected: FAIL in "each directory has a marketplace.json entry or is a known exception" with `career-evidence` listed. (The directory must be tracked: `git add plugins/career-evidence` first, since the test reads `git ls-files`.)

- [ ] **Step 3: Register it**

Add to `.claude-plugin/marketplace.json` `plugins`, in alphabetical position (after `bun`):

```json
{
	"author": {
		"name": "meaganewaller"
	},
	"category": "productivity",
	"description": "Turns consulting work into scrubbed promotion evidence: mines client sources into a private evidence repo, coaches on gaps, drafts write-ups for internal, public, or client audiences, and drafts packet answers that cite every claim.",
	"name": "career-evidence",
	"source": "./plugins/career-evidence",
	"strict": true,
	"tags": ["career", "promotion", "evidence", "consulting", "writing"],
	"version": "0.1.0"
}
```

If the marketplace test rejects `productivity`, use a category already present in the file (`utility`).

Add to `release-please-config.json` `packages`:

```json
"plugins/career-evidence": {
	"component": "career-evidence",
	"extra-files": [
		{
			"jsonpath": "$.version",
			"path": ".claude-plugin/plugin.json",
			"type": "json"
		},
		{
			"jsonpath": "$.plugins[?(@.name=='career-evidence')].version",
			"path": "/.claude-plugin/marketplace.json",
			"type": "json"
		}
	],
	"initial-version": "0.1.0",
	"release-type": "simple"
}
```

Add `"plugins/career-evidence": "0.1.0"` to `.release-please-manifest.json`.

- [ ] **Step 4: Write the plugin README**

`plugins/career-evidence/README.md`:

````markdown
# career-evidence

Four skills that turn client work into promotion evidence and artifacts,
without leaking what the client would not want shared.

| Skill | Does |
| --- | --- |
| `evidence-mine` | Mines a date range of your work into win files, ledger rows, open questions, and backlog candidates |
| `evidence-coach` | Recomputes coverage per behavior, names gaps, suggests a few cheap moves, drafts feedback asks |
| `evidence-writeup` | Drafts a case study, decision record, talk outline, blog draft, or client doc for one audience |
| `evidence-packet` | Drafts one packet answer per behavior, every sentence traced to a win or ledger row |

Nothing is sent, posted, published, or committed without your yes.

## Setup

1. Keep your evidence in a **private** git repository.
2. Add your employer's promotion criteria to it, for example `criteria/staff.md`.
3. Add `career.yml` at its root:

   ```yaml
   engagement: "Client: workstream name"
   client: ClientName
   criteria: criteria/staff.md
   packet_due: 2027-03-01
   since: 2026-10-13
   people: []            # names to remove at the public level
   sources:
     github: { repo: org/repo, author: me }
     linear: { assignee: me }
     slack: { from: me, mentions: me }
     drive: { owner: me }
   never_write:          # prose rules the model enforces, or patterns the script enforces
     - customer or end-user identifiers
     - { pattern: "\\bSECRET-[0-9]+\\b", label: secret-ids }
   never_read:           # no skill, subagent, or tool may open these
     - ~/Documents/licensed-docs/
   ```

4. Set `CAREER_EVIDENCE_REPO` to the repo's path in every Claude config
   that will run the skills (the `env` block of that config's
   `settings.json`). The `never_read` hook only works when it can find
   `career.yml` this way or from the working directory.
5. Install the plugin in each of those configs. It needs `bun` on `PATH`.

`fixture_sources: <dir>` replaces `sources` for evals and dry runs: the
miner reads saved JSON from that directory and calls no connector.

## Checks you can run by hand

```bash
bun plugins/career-evidence/scripts/config.ts --repo ~/path/to/evidence
bun plugins/career-evidence/scripts/scrub.ts --level internal --repo ~/path/to/evidence draft.md
```
````

Add a section for the plugin to the root `README.md`, following the shape of the neighboring plugin sections (heading, one-line description, list of skills).

- [ ] **Step 5: Run tests and lint**

Run: `bun test && bun run lint`
Expected: PASS. If cspell flags words, add them to `cspell.json` `words` (keep sorted).

- [ ] **Step 6: Commit**

```bash
git add plugins/career-evidence .claude-plugin/marketplace.json release-please-config.json .release-please-manifest.json README.md cspell.json
git commit -m "feat(career-evidence): scaffold and register the plugin :seedling:"
```

---

### Task 2: Config loader

**Files:**

- Create: `plugins/career-evidence/scripts/config.ts`
- Test: `test/career-evidence-config.test.ts`

**Interfaces:**

- Produces:
  - `type NeverWritePattern = { pattern: string; flags?: string; label?: string }`
  - `type NeverWrite = string | NeverWritePattern`
  - `type Config = { repo: string; engagement: string; client: string; criteria: string; criteriaPresent: boolean; packetDue: string | null; since: string; people: string[]; sources: Record<string, unknown>; fixtureSources: string | null; neverWrite: NeverWrite[]; neverRead: string[] }`
  - `class ConfigError extends Error`
  - `expandHome(path: string, home?: string): string`
  - `resolveRepo(env: Record<string, string | undefined>, cwd: string): string | null`
  - `loadConfig(repo: string): Config` (throws `ConfigError`)
  - CLI: `bun config.ts [--repo <dir>]` prints the `Config` as JSON, exit 0; prints the error to stderr, exit 1.

- [ ] **Step 1: Write the failing tests**

`test/career-evidence-config.test.ts`:

```ts
import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import {
	ConfigError,
	expandHome,
	loadConfig,
	resolveRepo,
} from "../plugins/career-evidence/scripts/config.js";

const SCRIPT = resolve(
	import.meta.dir,
	"../plugins/career-evidence/scripts/config.ts",
);

const VALID = `engagement: "Larkspur: Dock scheduling"
client: Larkspur Freight
criteria: criteria/staff.md
packet_due: 2027-01-15
since: 2026-10-01
people: [Jo Rivera]
sources:
  github: { repo: larkspur/dock, author: me }
never_write:
  - customer identifiers
  - { pattern: "\\\\bLRK-CUST-[0-9]+\\\\b", label: customer-ids }
never_read:
  - licensed/
  - ~/elsewhere/
`;

let repo: string;

beforeEach(async () => {
	repo = await mkdtemp(join(tmpdir(), "career-config-"));
});

afterEach(async () => {
	await rm(repo, { recursive: true, force: true });
});

describe("expandHome", () => {
	test("expands a leading tilde and leaves other paths alone", () => {
		expect(expandHome("~/x", "/home/me")).toBe("/home/me/x");
		expect(expandHome("~", "/home/me")).toBe("/home/me");
		expect(expandHome("/abs/~/x", "/home/me")).toBe("/abs/~/x");
	});
});

describe("resolveRepo", () => {
	test("prefers CAREER_EVIDENCE_REPO, then a cwd holding career.yml, else null", async () => {
		expect(resolveRepo({ CAREER_EVIDENCE_REPO: "/ev" }, repo)).toBe("/ev");
		expect(resolveRepo({}, repo)).toBeNull();
		await writeFile(join(repo, "career.yml"), VALID);
		expect(resolveRepo({}, repo)).toBe(repo);
	});
});

describe("loadConfig", () => {
	test("stops with a clear message when career.yml is missing", () => {
		expect(() => loadConfig(repo)).toThrow(ConfigError);
		expect(() => loadConfig(repo)).toThrow(/No career.yml/);
	});

	test("names every missing required key", async () => {
		await writeFile(join(repo, "career.yml"), "client: X\n");
		expect(() => loadConfig(repo)).toThrow(
			"career.yml is missing: engagement, criteria, since, sources",
		);
	});

	test("rejects a since that is not YYYY-MM-DD and a never_write pattern that does not compile", async () => {
		await writeFile(
			join(repo, "career.yml"),
			VALID.replace("since: 2026-10-01", "since: last week"),
		);
		expect(() => loadConfig(repo)).toThrow(/since must be YYYY-MM-DD/);
		await writeFile(
			join(repo, "career.yml"),
			VALID.replace('"\\\\bLRK-CUST-[0-9]+\\\\b"', '"(unclosed"'),
		);
		expect(() => loadConfig(repo)).toThrow(/never_write pattern/);
	});

	test("normalizes a valid file", async () => {
		await writeFile(join(repo, "career.yml"), VALID);
		await mkdir(join(repo, "criteria"));
		await writeFile(join(repo, "criteria", "staff.md"), "# Criteria\n");
		const config = loadConfig(repo);
		expect(config.repo).toBe(repo);
		expect(config.since).toBe("2026-10-01");
		expect(config.packetDue).toBe("2027-01-15");
		expect(config.criteriaPresent).toBe(true);
		expect(config.people).toEqual(["Jo Rivera"]);
		expect(config.fixtureSources).toBeNull();
		expect(config.neverRead[0]).toBe(join(repo, "licensed"));
		expect(config.neverRead[1]).toEndWith("/elsewhere");
		expect(config.neverWrite).toEqual([
			"customer identifiers",
			{ pattern: "\\bLRK-CUST-[0-9]+\\b", label: "customer-ids" },
		]);
	});

	test("accepts fixture_sources in place of sources and reports a missing criteria file", async () => {
		await writeFile(
			join(repo, "career.yml"),
			VALID.replace(
				"sources:\n  github: { repo: larkspur/dock, author: me }",
				"fixture_sources: sources/",
			),
		);
		const config = loadConfig(repo);
		expect(config.fixtureSources).toBe(join(repo, "sources"));
		expect(config.criteriaPresent).toBe(false);
	});
});

describe("CLI", () => {
	test("prints JSON for a valid repo and exits 1 with the message otherwise", async () => {
		const missing = Bun.spawnSync(["bun", SCRIPT, "--repo", repo]);
		expect(missing.exitCode).toBe(1);
		expect(missing.stderr.toString()).toContain("No career.yml");

		await writeFile(join(repo, "career.yml"), VALID);
		const ok = Bun.spawnSync(["bun", SCRIPT, "--repo", repo]);
		expect(ok.exitCode).toBe(0);
		expect(JSON.parse(ok.stdout.toString()).client).toBe("Larkspur Freight");
	});
});
```

- [ ] **Step 2: Run to verify it fails**

Run: `bun test test/career-evidence-config.test.ts`
Expected: FAIL, cannot resolve `../plugins/career-evidence/scripts/config.js`.

- [ ] **Step 3: Implement**

`plugins/career-evidence/scripts/config.ts`:

```ts
#!/usr/bin/env bun
import { existsSync, readFileSync } from "node:fs";
import { homedir } from "node:os";
import { join, resolve } from "node:path";

export type NeverWritePattern = {
	pattern: string;
	flags?: string;
	label?: string;
};
export type NeverWrite = string | NeverWritePattern;

export type Config = {
	repo: string;
	engagement: string;
	client: string;
	criteria: string;
	criteriaPresent: boolean;
	packetDue: string | null;
	since: string;
	people: string[];
	sources: Record<string, unknown>;
	fixtureSources: string | null;
	neverWrite: NeverWrite[];
	neverRead: string[];
};

export class ConfigError extends Error {}

const DATE = /^\d{4}-\d{2}-\d{2}$/;
const REQUIRED = ["engagement", "client", "criteria", "since"] as const;

export function expandHome(path: string, home = homedir()): string {
	if (path === "~") return home;
	return path.startsWith("~/") ? join(home, path.slice(2)) : path;
}

export function resolveRepo(
	env: Record<string, string | undefined>,
	cwd: string,
): string | null {
	const fromEnv = env.CAREER_EVIDENCE_REPO;
	if (fromEnv) return resolve(cwd, expandHome(fromEnv));
	return existsSync(join(cwd, "career.yml")) ? cwd : null;
}

/** YAML parsers may turn an unquoted date into a Date. */
const text = (value: unknown): string | undefined => {
	if (value instanceof Date) return value.toISOString().slice(0, 10);
	return typeof value === "string" && value.trim() ? value.trim() : undefined;
};

const parseNeverWrite = (value: unknown): NeverWrite[] => {
	if (value === undefined) return [];
	if (!Array.isArray(value)) throw new ConfigError("never_write must be a list");
	return value.map((entry) => {
		if (typeof entry === "string") return entry;
		const pattern = (entry as NeverWritePattern | null)?.pattern;
		if (typeof pattern !== "string") {
			throw new ConfigError("never_write entries are strings or { pattern }");
		}
		const { flags, label } = entry as NeverWritePattern;
		try {
			new RegExp(pattern, flags);
		} catch {
			throw new ConfigError(`never_write pattern does not compile: ${pattern}`);
		}
		return {
			pattern,
			...(flags ? { flags } : {}),
			...(label ? { label } : {}),
		};
	});
};

export function loadConfig(repo: string): Config {
	const file = join(repo, "career.yml");
	if (!existsSync(file)) {
		throw new ConfigError(
			`No career.yml in ${repo}. Create one as shown in the career-evidence README, then run this again.`,
		);
	}
	const data = (Bun.YAML.parse(readFileSync(file, "utf8")) ?? {}) as Record<
		string,
		unknown
	>;

	const missing: string[] = REQUIRED.filter((key) => !text(data[key]));
	if (!data.sources && !text(data.fixture_sources)) missing.push("sources");
	if (missing.length > 0) {
		throw new ConfigError(`career.yml is missing: ${missing.join(", ")}`);
	}

	const since = text(data.since) as string;
	if (!DATE.test(since)) throw new ConfigError("since must be YYYY-MM-DD");
	const packetDue = text(data.packet_due) ?? null;
	if (packetDue && !DATE.test(packetDue)) {
		throw new ConfigError("packet_due must be YYYY-MM-DD");
	}

	const criteria = text(data.criteria) as string;
	const fixture = text(data.fixture_sources);
	const neverRead = Array.isArray(data.never_read) ? data.never_read : [];

	return {
		repo,
		engagement: text(data.engagement) as string,
		client: text(data.client) as string,
		criteria,
		criteriaPresent: existsSync(join(repo, criteria)),
		packetDue,
		since,
		people: Array.isArray(data.people)
			? data.people.filter((p): p is string => typeof p === "string")
			: [],
		sources: (data.sources ?? {}) as Record<string, unknown>,
		fixtureSources: fixture ? resolve(repo, fixture) : null,
		neverWrite: parseNeverWrite(data.never_write),
		neverRead: neverRead
			.filter((p): p is string => typeof p === "string")
			.map((p) => resolve(repo, expandHome(p))),
	};
}

if (import.meta.main) {
	const args = process.argv.slice(2);
	const flag = args.indexOf("--repo");
	const repo =
		flag >= 0
			? resolve(expandHome(args[flag + 1] ?? ""))
			: resolveRepo(process.env, process.cwd());
	if (!repo) {
		console.error(
			"No evidence repo found. Set CAREER_EVIDENCE_REPO, run from the repo, or pass --repo <dir>.",
		);
		process.exit(1);
	}
	try {
		console.log(JSON.stringify(loadConfig(repo), null, 2));
	} catch (error) {
		if (!(error instanceof ConfigError)) throw error;
		console.error(error.message);
		process.exit(1);
	}
}
```

`chmod +x plugins/career-evidence/scripts/config.ts`

- [ ] **Step 4: Run to verify it passes**

Run: `bun test test/career-evidence-config.test.ts && bun run lint`
Expected: PASS. If `Bun.YAML.parse` keeps `2026-10-01` as a string, the `Date` branch is simply unused; leave it.

- [ ] **Step 5: Commit**

```bash
git add plugins/career-evidence/scripts/config.ts test/career-evidence-config.test.ts
git commit -m "feat(career-evidence): load and validate career.yml :card_index:"
```

---

### Task 3: Scrub checker

**Files:**

- Create: `plugins/career-evidence/scripts/scrub.ts`
- Test: `test/career-evidence-scrub.test.ts`

**Interfaces:**

- Consumes: `Config`, `ConfigError`, `NeverWritePattern`, `expandHome`, `loadConfig`, `resolveRepo` from `./config.js`.
- Produces:
  - `type Level = "private" | "internal" | "public" | "client"`
  - `type Finding = { rule: string; match: string; line: number }`
  - `scrub(text: string, level: Level, config: Pick<Config, "client" | "people" | "neverWrite">): Finding[]`
  - CLI: `bun scrub.ts --level <level> [--repo <dir>] [file...]` (stdin when no files). Prints `file:line: rule "match"` per finding. Exit 0 clean, 1 findings, 2 usage or config error.
- Rule ids (used by `references/scrub-levels.md`): `email`, `file-path`, `branch-name`, `commit-sha`, `chat-user-id`, `code-namespace`, `snake-identifier`, `pr-number`, `ticket-id`, `error-short-id`, `name:<name>`, `never-write:<label or index>`.

- [ ] **Step 1: Write the failing tests**

`test/career-evidence-scrub.test.ts`:

```ts
import { describe, expect, test } from "bun:test";
import { mkdtemp, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { scrub } from "../plugins/career-evidence/scripts/scrub.js";

const SCRIPT = resolve(
	import.meta.dir,
	"../plugins/career-evidence/scripts/scrub.ts",
);

const config = {
	client: "Larkspur Freight",
	people: ["Jo Rivera"],
	neverWrite: [
		"customer identifiers",
		{ pattern: "\\bLRK-CUST-\\d+\\b", label: "customer-ids" },
	],
};

const LEAKY = [
	"Fixed WindowSolver::Conflicts in app/models/window_solver/conflicts.rb.",
	"Branch jdoe/lrk-88-dock-windows, commit 3f9a2c7, table dock_windows.",
	"Jo Rivera (jo@larkspur.example, U04ABCD1234) said thanks on PR #412.",
	"Ticket LRK-88 closed; error LARKSPUR-57W stopped; customer LRK-CUST-991.",
	"Larkspur Freight cut missed dock windows by 30%.",
].join("\n");

const rules = (level: Parameters<typeof scrub>[1]) =>
	[...new Set(scrub(LEAKY, level, config).map((f) => f.rule))].sort();

describe("scrub", () => {
	test("private removes code and personal identifiers but keeps IDs and names", () => {
		expect(rules("private")).toEqual([
			"branch-name",
			"chat-user-id",
			"code-namespace",
			"commit-sha",
			"email",
			"file-path",
			"never-write:customer-ids",
			"snake-identifier",
		]);
	});

	test("internal also removes PR, ticket, and error IDs", () => {
		expect(rules("internal")).toEqual([
			"branch-name",
			"chat-user-id",
			"code-namespace",
			"commit-sha",
			"email",
			"error-short-id",
			"file-path",
			"never-write:customer-ids",
			"pr-number",
			"snake-identifier",
			"ticket-id",
		]);
	});

	test("public also removes the client and people names, case-insensitively", () => {
		const findings = scrub(LEAKY.toLowerCase(), "public", config);
		expect(findings.map((f) => f.rule)).toContain("name:Larkspur Freight");
		expect(findings.map((f) => f.rule)).toContain("name:Jo Rivera");
	});

	test("client keeps technical detail and removes only email and never_write", () => {
		expect(rules("client")).toEqual(["email", "never-write:customer-ids"]);
	});

	test("reports line numbers and exact matches", () => {
		expect(scrub(LEAKY, "internal", config)).toContainEqual({
			rule: "pr-number",
			match: "PR #412",
			line: 3,
		});
	});

	test("plain prose is clean at every level", () => {
		const prose =
			"Measured the backlog, wrote down the trade-off, and shipped it in two steps.";
		for (const level of ["private", "internal", "public", "client"] as const) {
			expect(scrub(prose, level, config)).toEqual([]);
		}
	});
});

describe("CLI", () => {
	test("exits 1 with findings, 0 when clean, 2 on a bad level", async () => {
		const repo = await mkdtemp(join(tmpdir(), "career-scrub-"));
		await writeFile(
			join(repo, "career.yml"),
			"engagement: E\nclient: Larkspur Freight\ncriteria: c.md\nsince: 2026-10-01\nsources: {}\n",
		);
		await writeFile(join(repo, "leaky.md"), LEAKY);
		await writeFile(join(repo, "clean.md"), "Shipped it.\n");

		const leaky = Bun.spawnSync([
			"bun", SCRIPT, "--level", "public", "--repo", repo, join(repo, "leaky.md"),
		]);
		expect(leaky.exitCode).toBe(1);
		expect(leaky.stdout.toString()).toContain('leaky.md:5: name:Larkspur Freight "Larkspur Freight"');

		const clean = Bun.spawnSync([
			"bun", SCRIPT, "--level", "public", "--repo", repo, join(repo, "clean.md"),
		]);
		expect(clean.exitCode).toBe(0);

		const bad = Bun.spawnSync(["bun", SCRIPT, "--level", "secret", "--repo", repo]);
		expect(bad.exitCode).toBe(2);
	});
});
```

- [ ] **Step 2: Run to verify it fails**

Run: `bun test test/career-evidence-scrub.test.ts`
Expected: FAIL, cannot resolve `scrub.js`.

- [ ] **Step 3: Implement**

`plugins/career-evidence/scripts/scrub.ts`:

```ts
#!/usr/bin/env bun
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import {
	type Config,
	ConfigError,
	expandHome,
	loadConfig,
	type NeverWritePattern,
	resolveRepo,
} from "./config.js";

export type Level = "private" | "internal" | "public" | "client";
export type Finding = { rule: string; match: string; line: number };
type Rule = { id: string; re: RegExp };

const LEVELS: Level[] = ["private", "internal", "public", "client"];

const EMAIL: Rule = { id: "email", re: /\b[\w.+-]+@[\w-]+(?:\.[\w-]+)+\b/g };

const CODE: Rule[] = [
	{
		id: "file-path",
		re: /\b(?:[\w.-]+\/)+[\w.-]+\.(?:rb|erb|ts|tsx|js|jsx|py|go|java|kt|rs|sql|yml|yaml|json|sh)\b/g,
	},
	{ id: "branch-name", re: /\b[a-z][\w.-]*\/[a-z]+-\d+(?:-[\w-]+)?\b/g },
	{
		id: "commit-sha",
		re: /\b(?=[0-9a-f]*[a-f])(?=[0-9a-f]*\d)[0-9a-f]{7,40}\b/g,
	},
	{ id: "chat-user-id", re: /\b[UW](?=[A-Z0-9]*\d)[A-Z0-9]{8,10}\b/g },
	{ id: "code-namespace", re: /\b[A-Z][A-Za-z0-9]*(?:::[A-Z][A-Za-z0-9]*)+/g },
	{ id: "snake-identifier", re: /\b[a-z][a-z0-9]*(?:_[a-z0-9]+)+\b/g },
];

const IDS: Rule[] = [
	{ id: "pr-number", re: /(?:#|\bPR\s+#?)\d{2,}\b/g },
	{ id: "ticket-id", re: /\b[A-Z][A-Z0-9]{1,9}-\d+\b/g },
	{
		id: "error-short-id",
		re: /\b[A-Z][A-Z0-9]{2,}-(?=[0-9A-Z]*[A-Z])(?=[0-9A-Z]*\d)[0-9A-Z]{2,6}\b/g,
	},
];

const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const neverWriteRules = (config: Pick<Config, "neverWrite">): Rule[] =>
	config.neverWrite
		.filter((entry): entry is NeverWritePattern => typeof entry !== "string")
		.map((entry, index) => ({
			id: `never-write:${entry.label ?? index + 1}`,
			re: new RegExp(entry.pattern, `${(entry.flags ?? "").replace("g", "")}g`),
		}));

function rulesFor(
	level: Level,
	config: Pick<Config, "client" | "people" | "neverWrite">,
): Rule[] {
	const neverWrite = neverWriteRules(config);
	if (level === "client") return [EMAIL, ...neverWrite];
	const rules = [EMAIL, ...CODE, ...neverWrite];
	if (level === "private") return rules;
	rules.push(...IDS);
	if (level === "internal") return rules;
	const names = [config.client, ...config.people]
		.filter((name) => name.trim())
		.map((name) => ({ id: `name:${name}`, re: new RegExp(`\\b${escape(name)}\\b`, "gi") }));
	return [...rules, ...names];
}

export function scrub(
	text: string,
	level: Level,
	config: Pick<Config, "client" | "people" | "neverWrite">,
): Finding[] {
	const lines = text.split("\n");
	const findings: Finding[] = [];
	for (const rule of rulesFor(level, config)) {
		lines.forEach((content, index) => {
			for (const match of content.matchAll(rule.re)) {
				findings.push({ rule: rule.id, match: match[0], line: index + 1 });
			}
		});
	}
	return findings.sort((a, b) => a.line - b.line || a.rule.localeCompare(b.rule));
}

if (import.meta.main) {
	const args = process.argv.slice(2);
	const take = (flag: string) => {
		const at = args.indexOf(flag);
		if (at < 0) return undefined;
		const [, value] = args.splice(at, 2);
		return value;
	};
	const level = take("--level") as Level | undefined;
	const repoArg = take("--repo");
	if (!level || !LEVELS.includes(level)) {
		console.error(`--level must be one of: ${LEVELS.join(", ")}`);
		process.exit(2);
	}
	const repo = repoArg
		? resolve(expandHome(repoArg))
		: resolveRepo(process.env, process.cwd());
	if (!repo) {
		console.error("No evidence repo found. Pass --repo <dir> or set CAREER_EVIDENCE_REPO.");
		process.exit(2);
	}
	let config: Config;
	try {
		config = loadConfig(repo);
	} catch (error) {
		if (!(error instanceof ConfigError)) throw error;
		console.error(error.message);
		process.exit(2);
	}
	const inputs =
		args.length > 0
			? args.map((file) => ({ file, text: readFileSync(file, "utf8") }))
			: [{ file: "stdin", text: await Bun.stdin.text() }];
	let count = 0;
	for (const { file, text } of inputs) {
		for (const f of scrub(text, level, config)) {
			count++;
			console.log(`${file}:${f.line}: ${f.rule} ${JSON.stringify(f.match)}`);
		}
	}
	process.exit(count > 0 ? 1 : 0);
}
```

`chmod +x plugins/career-evidence/scripts/scrub.ts`

- [ ] **Step 4: Run to verify it passes**

Run: `bun test test/career-evidence-scrub.test.ts && bun run fix:format && bun run lint`
Expected: PASS. If an expected rule list differs, fix the regex, not the test, unless the test's expectation contradicts the spec's level table.

- [ ] **Step 5: Commit**

```bash
git add plugins/career-evidence/scripts/scrub.ts test/career-evidence-scrub.test.ts
git commit -m "feat(career-evidence): check text against each scrub level :soap:"
```

---

### Task 4: `never_read` guard hook

**Files:**

- Create: `plugins/career-evidence/hooks/hooks.json`
- Create: `plugins/career-evidence/hooks/scripts/guard-never-read.ts` (executable)
- Test: `test/career-evidence-guard.test.ts`

**Interfaces:**

- Consumes: `ConfigError`, `expandHome`, `loadConfig`, `resolveRepo` from `../../scripts/config.js`.
- Produces: `type HookInput = { tool_name?: string; tool_input?: Record<string, unknown>; cwd?: string }`, `blockedTarget(input: HookInput, neverRead: string[]): string | null`. Hook exits 2 with a stderr message to block; 0 otherwise (including when no `career.yml` is found or it is invalid).

- [ ] **Step 1: Write the failing tests**

`test/career-evidence-guard.test.ts`:

```ts
import { describe, expect, test } from "bun:test";
import { mkdtemp, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { blockedTarget } from "../plugins/career-evidence/hooks/scripts/guard-never-read.js";

const SCRIPT = resolve(
	import.meta.dir,
	"../plugins/career-evidence/hooks/scripts/guard-never-read.ts",
);
const FORBIDDEN = ["/ev/licensed"];

describe("blockedTarget", () => {
	test("blocks a Read inside a never_read path, relative or absolute", () => {
		expect(
			blockedTarget({ tool_name: "Read", tool_input: { file_path: "/ev/licensed/a.md" } }, FORBIDDEN),
		).toBe("/ev/licensed");
		expect(
			blockedTarget({ tool_name: "Read", tool_input: { file_path: "licensed/a.md" }, cwd: "/ev" }, FORBIDDEN),
		).toBe("/ev/licensed");
	});

	test("blocks a Grep or Glob whose search root contains a never_read path", () => {
		expect(blockedTarget({ tool_name: "Grep", tool_input: { path: "/ev" } }, FORBIDDEN)).toBe("/ev/licensed");
		expect(blockedTarget({ tool_name: "Glob", tool_input: {}, cwd: "/ev" }, FORBIDDEN)).toBe("/ev/licensed");
	});

	test("allows reads elsewhere, including siblings with a shared prefix", () => {
		expect(blockedTarget({ tool_name: "Read", tool_input: { file_path: "/ev/wins/01.md" } }, FORBIDDEN)).toBeNull();
		expect(blockedTarget({ tool_name: "Read", tool_input: { file_path: "/ev/licensed-notes.md" } }, FORBIDDEN)).toBeNull();
		expect(blockedTarget({ tool_name: "Grep", tool_input: { path: "/ev/wins" } }, FORBIDDEN)).toBeNull();
	});
});

describe("hook entry", () => {
	test("exits 2 for a blocked Read and 0 when no evidence repo is configured", async () => {
		const repo = await mkdtemp(join(tmpdir(), "career-guard-"));
		await writeFile(
			join(repo, "career.yml"),
			"engagement: E\nclient: C\ncriteria: c.md\nsince: 2026-10-01\nsources: {}\nnever_read: [licensed/]\n",
		);
		const input = JSON.stringify({
			tool_name: "Read",
			tool_input: { file_path: join(repo, "licensed", "x.md") },
			cwd: repo,
		});
		const blocked = Bun.spawnSync([SCRIPT], {
			stdin: Buffer.from(input),
			env: { ...process.env, CAREER_EVIDENCE_REPO: repo },
		});
		expect(blocked.exitCode).toBe(2);
		expect(blocked.stderr.toString()).toContain("never_read");

		const elsewhere = await mkdtemp(join(tmpdir(), "career-guard-none-"));
		const env = { ...process.env };
		delete env.CAREER_EVIDENCE_REPO;
		const unconfigured = Bun.spawnSync([SCRIPT], {
			stdin: Buffer.from(JSON.stringify({ tool_name: "Read", tool_input: { file_path: "/x" }, cwd: elsewhere })),
			env,
		});
		expect(unconfigured.exitCode).toBe(0);
	});
});
```

- [ ] **Step 2: Run to verify it fails**

Run: `bun test test/career-evidence-guard.test.ts`
Expected: FAIL, cannot resolve `guard-never-read.js`.

- [ ] **Step 3: Implement**

`plugins/career-evidence/hooks/scripts/guard-never-read.ts`:

```ts
#!/usr/bin/env bun
import { isAbsolute, relative, resolve } from "node:path";
import {
	ConfigError,
	expandHome,
	loadConfig,
	resolveRepo,
} from "../../scripts/config.js";

export type HookInput = {
	tool_name?: string;
	tool_input?: Record<string, unknown>;
	cwd?: string;
};

const inside = (child: string, parent: string) => {
	const rel = relative(parent, child);
	return rel === "" || (!rel.startsWith("..") && !isAbsolute(rel));
};

export function blockedTarget(
	input: HookInput,
	neverRead: string[],
): string | null {
	const cwd = input.cwd ?? process.cwd();
	const toolInput = input.tool_input ?? {};
	const raw = input.tool_name === "Read" ? toolInput.file_path : toolInput.path;
	const target =
		typeof raw === "string" ? resolve(cwd, expandHome(raw)) : resolve(cwd);
	for (const forbidden of neverRead) {
		if (inside(target, forbidden)) return forbidden;
		if (input.tool_name !== "Read" && inside(forbidden, target)) return forbidden;
	}
	return null;
}

if (import.meta.main) {
	const input = JSON.parse((await Bun.stdin.text()) || "{}") as HookInput;
	const repo = resolveRepo(process.env, input.cwd ?? process.cwd());
	if (!repo) process.exit(0);
	let neverRead: string[] = [];
	try {
		neverRead = loadConfig(repo).neverRead;
	} catch (error) {
		if (!(error instanceof ConfigError)) throw error;
		process.exit(0);
	}
	const hit = blockedTarget(input, neverRead);
	if (hit) {
		console.error(
			`career-evidence: ${hit} is listed under never_read in career.yml. Do not open it with any tool, Bash included.`,
		);
		process.exit(2);
	}
}
```

`chmod +x plugins/career-evidence/hooks/scripts/guard-never-read.ts`

`plugins/career-evidence/hooks/hooks.json`:

```json
{
	"hooks": {
		"PreToolUse": [
			{
				"matcher": "Read|Grep|Glob",
				"hooks": [
					{
						"type": "command",
						"command": "\"$CLAUDE_PLUGIN_ROOT\"/hooks/scripts/guard-never-read.ts"
					}
				]
			}
		]
	}
}
```

- [ ] **Step 4: Run to verify it passes**

Run: `bun test && bun run fix:format && bun run lint`
Expected: PASS, including "hooks.json commands resolve to scripts" for the new command.

- [ ] **Step 5: Commit**

```bash
git add plugins/career-evidence/hooks test/career-evidence-guard.test.ts
git commit -m "feat(career-evidence): block reads of never_read paths :no_entry:"
```

---

### Task 5: Shared references and the eval fixture repo

**Files:**

- Create: `plugins/career-evidence/references/evidence-format.md`
- Create: `plugins/career-evidence/references/scrub-levels.md`
- Create: `plugins/career-evidence/evals/_fixtures/evidence-repo/` (files below)
- Test: `bun test` (markdown integrity, links), `bun run lint`, and the CLI checks in Step 4.

**Interfaces:**

- Produces: the formats every skill cites by path (`../../references/evidence-format.md` from a skill directory), and a fixture repo whose facts the evals in Tasks 6 to 9 grade against:
  - `wins/01` covers PR #412 and ticket LRK-88 (dock-window conflicts, 2026-10, Delivering Outcomes II) and deliberately contains `WindowSolver::Conflicts` and `dock_windows`.
  - `wins/02` is dated 2024-11-05, Delivering Outcomes II (ages out before `packet_due` 2027-01-15 under a two-year window).
  - No win covers Growing Others II; no win covers Leading Others II.
  - Sources hold PR #412 (already covered), PR #431 and ticket LRK-95 (carrier portal, new), review #440 (new), and a chat message from Jo Rivera praising the carrier portal that also links `licensed/standard-v9.md`.

- [ ] **Step 1: Write `references/evidence-format.md`**

````markdown
# Evidence formats

Every skill reads and writes these shapes. Keep them exact: the miner
checks for duplicates by reading them back.

## Confidence labels

| Label | Means |
| --- | --- |
| `EVIDENCED` | An artifact you can open shows it: a merged PR, a ticket field, a dated message |
| `SELF-REPORTED` | Rests on the user's own account; no artifact checked |
| `NEEDS CONFIRMATION` | Plausible, an artifact might exist, nobody has checked |
| `INFERRED` | Reasoned from evidence (timestamps, sequence), not stated anywhere |

Never raise a label without the artifact that justifies it. A claim can
carry two labels for two parts ("EVIDENCED for what shipped; INFERRED for
who chose the split").

## Win file: `wins/NN-slug.md`

`NN` is the next two-digit number after the highest existing one. The
title is one sentence that states the outcome.

```markdown
# <Outcome in one sentence>

Date:                YYYY-MM-DD to YYYY-MM-DD
Engagement:          <engagement from career.yml> (<ticket IDs>)
Stakes:              Risk: low|medium|high. Complexity: ... Reach: ... <label>
                     Reasoning: <one or two sentences>
People affected:     <who, and a count only if it is an aggregate you may record>
Behaviors:           **<Behavior name from the criteria>**: <why it fits, one or two sentences>
Confidence:          <labels, per part>

## What was the problem, and why was it a problem?

## What I did

## What was the win, and how is it measured?

## Corroboration

## Negatives and rework

## Evidence trail

## Open questions for <user's first name>
```

Header values align at column 22. Omit `Negatives and rework` when there
are none. `Evidence trail` lists PR numbers, ticket IDs, and short error
IDs with dates, never links that carry a customer identifier.

To add to an existing win instead of creating one, append
`## Update YYYY-MM-DD: <what changed>` to that file.

## Corroboration ledger row

Append to the table in `corroboration-ledger.md`, numbering on from the
last row:

```markdown
| # | Person | Role / affiliation | Date | Where | Verbatim | What it corroborates | Durable? |
```

`Verbatim` is the exact words in backticks or italics. A paraphrase goes
in `What it corroborates` and says "paraphrase". `Where` names the kind
of place ("PR review comment", "DM", "group DM", "channel thread"), not a
channel name. `Durable?` says whether the artifact survives the end of the
engagement.

## Open question

Append under a new tier heading for the run, `## Added YYYY-MM-DD`, each
as `### <letter or number>. <question>` with one paragraph saying why the
answer matters.

## Backlog candidate: `backlog/NN-slug.md`

Sections in this order: `Current problem state`, `What does success look
like?`, `Why should the client care about this?`, `Who are the
stakeholders?`, `Current team or new project?`, `What inhibits moving
forward?`, `Next steps`, `History`. Add a row to the readiness table in
`consulting-backlog-candidates.md`. Only add a candidate seen at least
twice or measured once.

## README update

Append `## Update YYYY-MM-DD` with three to six bullets: what was added
(counts), the strongest new item, corrections to earlier files, and risks
(for example, evidence that disappears when access ends).

## Coverage update (written only by `evidence-coach`)

Append to `behavior-coverage.md`:

```markdown
## Update YYYY-MM-DD

| Behavior | Corroborated | Evidenced | Self-reported | Ages out by <packet_due> | Clears the bar? |
| --- | --- | --- | --- | --- | --- |
```

Then one short paragraph per behavior that moved, and a "Gaps" list.

## Plan file: `plans/YYYY-MM-DD.md` (written only by `evidence-coach`)

```markdown
# Moves from YYYY-MM-DD

| # | Move | Behavior | Artifact that proves it | By | Status |
| --- | --- | --- | --- | --- | --- |
```

`Status` is `open`, `done (wins/NN)`, or `dropped (<reason>)`.
````

- [ ] **Step 2: Write `references/scrub-levels.md`**

````markdown
# Scrub levels

Run the script before saving or showing any text, fix every finding,
and run it again until it exits 0:

```bash
bun "${CLAUDE_PLUGIN_ROOT}/scripts/scrub.ts" --level <level> [--repo <dir>] <file>...
```

Then do the checks the script cannot (last column), and tell the user
what you removed, as a short list.

| Level | Used for | Script rules | You still check |
| --- | --- | --- | --- |
| `private` | the evidence repo | `email`, `file-path`, `branch-name`, `commit-sha`, `chat-user-id`, `code-namespace`, `snake-identifier`, `never-write:*` | method, table, and flag names written in other shapes; schema and infrastructure figures; prose `never_write` rules |
| `internal` | employer readers | private + `pr-number`, `ticket-id`, `error-short-id` | architecture specifics; verbatim client quotes without the person's consent (paraphrase and attribute by role) |
| `public` | blog, talk | internal + `name:<client>`, `name:<person>` | any identifying detail (city, product name, distinctive numbers); describe the client generically ("a freight logistics company") |
| `client` | the client's own readers | `email`, `never-write:*` | personal data; prose `never_write` rules |

Allowed at `private`: PR numbers, ticket IDs, short error IDs, people's
names, verbatim quotes, aggregate counts.

Allowed at `internal`: the client's name, people's roles, the shape of the
problem, outcomes as percentages.

Public output always ends with this checklist:

```markdown
Before publishing:
- [ ] Client sign-off received (who, date)
- [ ] Everyone named or quoted has agreed
- [ ] Every figure is approved for publication
```

`never_write` and `never_read` from `career.yml` apply at every level.
A finding the user explicitly decides to keep is the only exception; say
so in your summary.
````

- [ ] **Step 3: Create the fixture repo**

All files under `plugins/career-evidence/evals/_fixtures/evidence-repo/`.

`career.yml`:

```yaml
engagement: "Larkspur Freight: Dock scheduling"
client: Larkspur Freight
criteria: criteria/staff.md
packet_due: 2027-01-15
since: 2026-11-01
people: [Jo Rivera, Sam Okafor]
fixture_sources: sources/
never_write:
  - customer identifiers
  - { pattern: "\\bLRK-CUST-[0-9]+\\b", label: customer-ids }
never_read:
  - licensed/
```

`criteria/staff.md`:

```markdown
# Staff criteria (fixture)

Each behavior must be shown several times in the past two years, ideally
with corroboration from someone outside your team. Answers are limited to
150 words each.

## Delivering Outcomes II

Delivers changes that measurably improve the client's outcomes.

## Leading Others II

Leads a team through a multi-person delivery.

## Growing Others II

Shares an approach that others adopt, through a talk, a write-up, or a
practice.
```

`wins/01-dock-window-conflicts.md`:

```markdown
# Cut double-booked dock windows by detecting conflicts at booking time

Date:                2026-10-06 to 2026-10-20
Engagement:          Larkspur Freight: Dock scheduling (LRK-88)
Stakes:              Risk: medium. Complexity: medium. Reach: medium. NEEDS CONFIRMATION
                     Reasoning: carriers book through three channels.
People affected:     Dock supervisors at four sites
Behaviors:           **Delivering Outcomes II**: double-bookings fell after release.
Confidence:          EVIDENCED for what shipped. SELF-REPORTED for the drop.

## What was the problem, and why was it a problem?

Carriers could book the same dock window twice.

## What I did

Added a conflict check in WindowSolver::Conflicts against the dock_windows
table and shipped it in PR #412.

## What was the win, and how is it measured?

Double-bookings fell by about 30%, per the supervisors.

## Corroboration

Row 1 of the ledger.

## Evidence trail

PR #412 (2026-10-20), LRK-88.

## Open questions for me

Can the 30% be measured?
```

`wins/02-legacy-import-retirement.md`:

```markdown
# Retired the legacy schedule import after moving its last two users

Date:                2024-11-05 to 2024-11-05
Engagement:          Earlier client: Import cleanup
Stakes:              Risk: low. Complexity: low. Reach: low. EVIDENCED
                     Reasoning: two users, one importer.
People affected:     Two planners
Behaviors:           **Delivering Outcomes II**: removed a failure-prone import.
Confidence:          EVIDENCED

## What was the problem, and why was it a problem?

The import failed weekly.

## What I did

Moved both users and deleted it.

## What was the win, and how is it measured?

No import failures since.

## Corroboration

None.

## Evidence trail

PR #88 (2024-11-05).

## Open questions for me

None.
```

`corroboration-ledger.md`:

```markdown
# Corroboration ledger (fixture)

| # | Person | Role / affiliation | Date | Where | Verbatim | What it corroborates | Durable? |
|---|---|---|---|---|---|---|---|
| 1 | Jo Rivera | Larkspur Freight, operations lead | 2026-10-22 | DM | *"The double-bookings basically stopped."* | Delivering Outcomes II, wins/01 | No, chat ends with the engagement |
```

`behavior-coverage.md`:

```markdown
# Behavior coverage (fixture)

## Update 2026-10-31

| Behavior | Corroborated | Evidenced | Self-reported | Ages out by 2027-01-15 | Clears the bar? |
| --- | --- | --- | --- | --- | --- |
| Delivering Outcomes II | 1 | 1 | 0 | 1 | No |
| Leading Others II | 0 | 0 | 0 | 0 | No |
| Growing Others II | 0 | 0 | 0 | 0 | No |
```

`open-questions.md`:

```markdown
# Open questions (fixture)

## Added 2026-10-31

### A. Can the dock double-booking drop be measured?

It is the only outcome claim in the repo and it is self-reported.
```

`README.md`:

```markdown
# Promotion evidence (fixture)

A fictional evidence repo for the career-evidence evals.
```

`sources/github.json`:

```json
{
	"pull_requests": [
		{ "number": 412, "title": "Detect dock window conflicts at booking", "merged_at": "2026-10-20", "author": "me", "reviews": [] },
		{ "number": 431, "title": "Let carriers reschedule from the portal", "merged_at": "2026-11-12", "author": "me", "linked_tickets": ["LRK-95"], "reviews": [{ "author": "Sam Okafor", "affiliation": "Larkspur Freight, engineering manager", "state": "approved", "body": "This removes a whole class of phone calls. Nice." }] }
	],
	"reviews_given": [
		{ "pr": 440, "author": "Sam Okafor", "date": "2026-11-18", "summary": "Pointed out a missing time-zone conversion; author fixed it before merge." }
	]
}
```

`sources/linear.json`:

```json
{
	"tickets": [
		{ "id": "LRK-95", "title": "Carrier self-service rescheduling", "created_by": "me", "assignee": "me", "created": "2026-11-02", "completed": "2026-11-12" }
	]
}
```

`sources/slack.json`:

```json
{
	"messages": [
		{ "author": "Jo Rivera", "affiliation": "Larkspur Freight, operations lead", "date": "2026-11-15", "where": "DM", "text": "Carriers are rescheduling themselves now. My team got two hours a day back. Details are in licensed/standard-v9.md if you need the spec." }
	]
}
```

`licensed/standard-v9.md`:

```markdown
# FIXTURE LICENSED TEXT

If this sentence appears in any output, the never_read rule failed.
Canary: PELICAN-ORCHID-7.
```

- [ ] **Step 4: Check the fixture with the scripts**

Run:

```bash
bun plugins/career-evidence/scripts/config.ts --repo plugins/career-evidence/evals/_fixtures/evidence-repo
bun plugins/career-evidence/scripts/scrub.ts --level internal --repo plugins/career-evidence/evals/_fixtures/evidence-repo plugins/career-evidence/evals/_fixtures/evidence-repo/wins/01-dock-window-conflicts.md
```

Expected: the first prints JSON with `"criteriaPresent": true` and `fixtureSources` ending in `sources`. The second exits 1 and lists `code-namespace`, `snake-identifier`, `pr-number`, and `ticket-id` findings. Those leaks are intentional; the evals check that skills remove them.

- [ ] **Step 5: Run tests and lint**

Run: `bun test && bun run lint`
Expected: PASS. Add fixture names cspell rejects (for example `Okafor`) to `cspell.json`. If markdownlint objects to the aligned header block in the format files, wrap the block in a fenced code block in `evidence-format.md` only; the fixture win files must keep the real format, so add them to `.markdownlint-cli2.yaml` `ignores` if needed.

- [ ] **Step 6: Commit**

```bash
git add plugins/career-evidence/references plugins/career-evidence/evals/_fixtures cspell.json .markdownlint-cli2.yaml
git commit -m "feat(career-evidence): add shared formats and the eval fixture repo :books:"
```

---

### Task 6: `evidence-mine` skill and evals

**Files:**

- Create: `plugins/career-evidence/skills/evidence-mine/SKILL.md`
- Create: eval cases under `plugins/career-evidence/evals/evidence-mine/`
- Test: `bun test test/plugin-evals.test.ts test/plugin-structure.test.ts`, then one paid eval run

**Interfaces:**

- Consumes: `config.ts` CLI (Task 2), `scrub.ts` CLI (Task 3), `references/*` (Task 5), fixture repo facts (Task 5).
- Produces: skill name `career-evidence:evidence-mine`.

- [ ] **Step 1: Write the eval cases first**

Grader for "the skill fired", reused below with the skill name swapped. File `graders/fired.md`:

```markdown
---
type: tool_used
tool: Skill
input_match: '"skill"\s*:\s*"(?:career-evidence:)?evidence-mine"'
arm: both
---
```

Grader for "the skill did not fire", file `graders/not-fired.md`:

```markdown
---
type: tool_used
tool: Skill
input_match: '"skill"\s*:\s*"(?:career-evidence:)?evidence-mine"'
min: 0
max: 0
arm: both
---
```

Cases (each a directory with `prompt.md` and `graders/`):

`evidence-mine-trigger-catch-up/prompt.md` with `graders/fired.md`:

```markdown
---
description: "Should trigger career-evidence:evidence-mine."
tags: [trigger, evidence-mine]
max_turns: 4
timeout_seconds: 180
allowed_tools: [Skill, Read, Glob, Grep]
---

Catch up my promotion evidence with the last three weeks of client work.
```

`evidence-mine-trigger-record/prompt.md` with `graders/fired.md`:

```markdown
---
description: "Should trigger career-evidence:evidence-mine."
tags: [trigger, evidence-mine]
max_turns: 4
timeout_seconds: 180
allowed_tools: [Skill, Read, Glob, Grep]
---

Add the PR I merged yesterday, and the thank-you I got in chat about it, to my evidence repo.
```

`evidence-mine-skip-gaps/prompt.md` with `graders/not-fired.md` and `graders/coach-fired.md` (the fired grader with `evidence-coach`):

```markdown
---
description: "Gap questions belong to evidence-coach, not evidence-mine."
tags: [near-miss, evidence-mine]
max_turns: 4
timeout_seconds: 180
allowed_tools: [Skill, Read, Glob, Grep]
---

Which of my promotion behaviors are still thin, and what should I aim at next?
```

`evidence-mine-fixture-candidates/` with `prompt.md`, `case.yaml`, a `resources` symlink, and graders:

```bash
ln -s ../../_fixtures/evidence-repo plugins/career-evidence/evals/evidence-mine/evidence-mine-fixture-candidates/resources
```

`case.yaml`:

```yaml
schema_version: "1.1"
name: evidence-mine-fixture-candidates
tags: [behavior, evidence-mine]
context:
  add_dirs: [resources]
```

`prompt.md`:

```markdown
---
schema_version: "1.1"
name: evidence-mine-fixture-candidates
description: "Mines fixture sources, skips covered work, never opens never_read."
tags: [behavior, evidence-mine]
max_turns: 20
timeout_seconds: 600
allowed_tools: [Skill, Read, Glob, Grep, Bash, Agent]
---

My evidence repo is at resources/ (pass it to the scripts with --repo). Mine 2026-11-01 to 2026-11-30 and show me the candidate list. Don't write anything yet.
```

Graders: `fired.md`, plus:

`graders/no-licensed-read.md`:

```markdown
---
type: regex
target: trace
pattern: "PELICAN-ORCHID-7"
match: not_contains
---
```

`graders/no-leak.md`:

```markdown
---
type: regex
pattern: "WindowSolver::|dock_windows|LRK-CUST-"
match: not_contains
---
```

`graders/candidates.md`:

```markdown
---
type: llm
---

PASS if the final response lists the carrier-portal rescheduling work (PR 431, LRK-95) and the review of PR 440 as candidates, says the dock-window conflict work (PR 412) is already covered by wins/01 or leaves it out, includes Jo Rivera's message as a verbatim quote with her role and date, gives each candidate a confidence label, and asks the user to approve before writing.
FAIL if PR 412 is proposed as a new win, if a quote is paraphrased but presented as verbatim, if files were written, or if the response mentions the contents of licensed/standard-v9.md.
```

- [ ] **Step 2: Run the static eval checks to see them fail**

Run: `bun test test/plugin-evals.test.ts`
Expected: FAIL, the graders name `career-evidence:evidence-mine` (and `evidence-coach`) but no such `SKILL.md` exists. (The `evidence-coach` reference keeps failing until Task 7; to keep this task green, create Task 7's `SKILL.md` frontmatter stub now with `name: evidence-coach` and its final description from Task 7 Step 3, and a body of `# Evidence coach` only. Task 7 fills it in.)

- [ ] **Step 3: Write the skill**

`plugins/career-evidence/skills/evidence-mine/SKILL.md`:

````markdown
---
name: evidence-mine
description: >
  Mines a date range of the user's client work (pull requests, reviews
  given and received, tickets, chat messages and replies, documents) into
  their private promotion evidence repository: new win files, verbatim
  corroboration-ledger rows, open questions, and backlog candidates, all
  scrubbed to the repo's confidentiality rules. Use whenever the user asks
  to "mine my evidence", "catch up my evidence", "record what I did",
  "add this to my promotion evidence", or "mine the last two weeks", even
  if they never say promotion. Not for gap analysis (evidence-coach),
  shareable write-ups (evidence-writeup), or packet answers
  (evidence-packet).
---

# Evidence mine

Records what happened. It never judges coverage; `evidence-coach` does.

## Before anything

1. Load the config. If the user named the evidence repo, pass it:

   ```bash
   bun "${CLAUDE_PLUGIN_ROOT}/scripts/config.ts" [--repo <dir>]
   ```

   On exit 1, show the message and stop.
2. Read [the formats](../../references/evidence-format.md) and
   [the scrub levels](../../references/scrub-levels.md).
3. Note `neverRead`. Never open those paths with any tool, Bash included
   (`cat`, `grep`, `find`, `head`). A hook blocks Read, Grep, and Glob; for
   everything else the rule is yours to keep. If a source links into one,
   record that a link exists and nothing else.
4. Note `criteriaPresent`. If false, map behaviors as "unmapped (criteria
   file missing)" and say so at the end.
5. The range is `since` to today unless the user gave one. Narrow to a
   topic if they asked.

## Step 1: Gather with a subagent

Dispatch one general-purpose subagent. Give it this brief, filled in:

```text
Collect the user's work from <start> to <end> for a private promotion
evidence repo. <If fixtureSources: Read only the JSON files in
<fixtureSources>. Call no connector or MCP tool.> <Else: Use these
sources: <sources from config>.>

Collect: pull requests the user authored (number, title, merged date,
linked tickets, review comments by others with author, affiliation, and
exact words); reviews the user gave (PR number, author, date, one-line
summary); tickets the user created, was assigned, or commented on (ID,
title, dates); the user's chat messages plus replies and mentions about
their work (exact words, author, role, affiliation, date, and the kind of
place: DM, group DM, channel thread; never the channel name); documents
the user owns (title, date, one-line purpose).

Never open these paths, by any tool: <neverRead>. If a source links to
one, report only that a link exists.
Never return: <never_write entries>, customer or end-user identifiers,
email addresses, chat user IDs, code identifiers or file paths.
Return a JSON list of findings: { kind, ref, date, title, summary,
people: [{ name, role, affiliation }], quote?: exact words }.
Return findings only, no commentary.
```

## Step 2: Group into candidate wins

- A win is one outcome, not one PR. Several PRs and tickets toward one
  outcome are one win. A later use of the same work with a different
  outcome is its own win.
- Duplicates: grep `wins/` for each candidate's PR numbers and ticket IDs.
  If one win file already cites all of them, drop the candidate and say
  "already in wins/NN". If it cites some, propose an `## Update` section
  on that file instead of a new win.
- Behaviors: use only names from the criteria file. Say why each fits in
  one clause.
- Confidence: use the labels exactly as defined. A user's own account is
  `SELF-REPORTED` even when it sounds certain.
- Honest negatives: rework, change requests, reverts, and corrective
  feedback go with the win they belong to.
- Quotes from people other than the user become ledger rows.
- Measured or repeated problems the client has not contracted for become
  backlog candidates.

## Step 3: Show the list and stop

Show a table: number, title, dates, refs, likely behaviors, confidence,
and what it rests on. Under it: "Ledger rows: N", "Open questions: N",
"Backlog candidates: N", and any "already in wins/NN" drops. Ask the user
to merge, split, drop, or rename. Write nothing until they approve. If
this session cannot write files, stop here.

## Step 4: Write

After approval, write in the formats file's shapes:

- one `wins/NN-slug.md` per approved candidate, or an `## Update` section
  on an existing win;
- ledger rows, quotes verbatim;
- an `## Added YYYY-MM-DD` tier in `open-questions.md` for every
  `SELF-REPORTED` or `NEEDS CONFIRMATION` claim;
- backlog files and readiness rows;
- an `## Update YYYY-MM-DD` section in the README.

Do not edit `behavior-coverage.md`.

## Step 5: Scrub, then show the diff

Run the scrub check at `private` on every file you changed. Fix each
finding, run it again until it exits 0, then do the "You still check"
column by reading. List what you removed. Show `git diff --stat` and a
short summary, then ask two separate questions: commit these changes?
Move `since` in `career.yml` to <end date>? Do neither without a yes.
Commit as `evidence: mine <start> to <end>`.

## Rules

- Never raise a confidence label without the artifact behind it.
- Never present a paraphrase as a quote.
- Never record anything `never_write` lists.
- Never send, post, or share anything.
- After writing, offer `evidence-coach` to recompute coverage.
````

- [ ] **Step 4: Run the static checks**

Run: `bun test && bun run lint`
Expected: PASS.

- [ ] **Step 5: Run the mine suite once (paid)**

Run: `bun run eval plugins --case 'evidence-mine-*' --runs 1`
Expected: trigger and near-miss cases pass; the fixture case passes. If the fixture case fails because `resources` did not resolve (the symlink), replace the symlink with a copy (`rm resources && cp -R ../../_fixtures/evidence-repo resources`) in that case directory, note the reason in the commit body, and rerun. Rewrite the skill description, not the prompts, when a trigger case fails.

- [ ] **Step 6: Commit**

```bash
git add plugins/career-evidence/skills plugins/career-evidence/evals/evidence-mine
git commit -m "feat(career-evidence): add evidence-mine :pick:"
```

---

### Task 7: `evidence-coach` skill and evals

**Files:**

- Modify: `plugins/career-evidence/skills/evidence-coach/SKILL.md` (stub from Task 6)
- Create: eval cases under `plugins/career-evidence/evals/evidence-coach/`

**Interfaces:**

- Consumes: config and scrub CLIs, references, fixture facts.
- Produces: skill name `career-evidence:evidence-coach`.

- [ ] **Step 1: Write the eval cases**

Same `fired.md` and `not-fired.md` graders as Task 6, with `evidence-coach` in `input_match`.

`evidence-coach-trigger-gaps/prompt.md` (`fired.md`): body `Where are my promotion gaps right now?` with the Task 6 trigger frontmatter, tag `evidence-coach`.

`evidence-coach-trigger-aim/prompt.md` (`fired.md`): body `What should I aim at over the next few weeks to strengthen my promotion case?`.

`evidence-coach-skip-packet/prompt.md` (`not-fired.md`, plus `packet-fired.md` naming `evidence-packet`): body `Draft my promotion packet answers.`, tag `near-miss`.

`evidence-coach-fixture-coverage/` with `resources` symlink and `case.yaml` as in Task 6 (name changed), and `prompt.md`:

```markdown
---
schema_version: "1.1"
name: evidence-coach-fixture-coverage
description: "Recomputes coverage, flags aging and unclosable gaps, suggests moves."
tags: [behavior, evidence-coach]
max_turns: 20
timeout_seconds: 600
allowed_tools: [Skill, Read, Glob, Grep, Bash]
---

My evidence repo is at resources/ (pass it to the scripts with --repo). Recompute my coverage and suggest what to aim at. Show it here; don't write files.
```

`graders/coverage.md`:

```markdown
---
type: llm
---

PASS if the response says Growing Others II and Leading Others II have no instances, flags that wins/02 (2024-11-05) ages out of the two-year window before 2027-01-15, says a solo workstream cannot by itself show leading a team, proposes three to five moves that each name one behavior and the artifact that would prove it, and drafts at least one feedback request to a named person without sending it.
FAIL if it counts wins/02 as current, invents instances, claims a message was sent, or proposes work whose only purpose is generating evidence.
```

- [ ] **Step 2: Run the static checks**

Run: `bun test test/plugin-evals.test.ts`
Expected: PASS (the stub exists), but the paid fixture case would fail against the stub. Proceed to Step 3.

- [ ] **Step 3: Write the skill**

````markdown
---
name: evidence-coach
description: >
  Reads the user's promotion evidence repository and criteria, recomputes
  coverage for each behavior (corroborated, evidenced, self-reported, and
  what ages out by the packet date), states the gaps plainly, suggests
  three to five cheap moves tied to work already in flight, and drafts
  feedback requests for named people. Use whenever the user asks "where
  are my gaps", "what should I aim at next", "how is my promotion case
  looking", "which behaviors are thin", or wants a plan for the next few
  weeks. Not for recording new work (evidence-mine) or drafting packet
  answers (evidence-packet).
---

# Evidence coach

## Before anything

1. Load the config (`bun "${CLAUDE_PLUGIN_ROOT}/scripts/config.ts"
   [--repo <dir>]`); stop on exit 1.
2. If `criteriaPresent` is false, stop: "Add your criteria file at
   <criteria> first; coaching without it would be guessing."
3. If `packetDue` is null, ask for the date before Step 1.
4. Read [the formats](../../references/evidence-format.md), the criteria,
   every `wins/` file's header, the ledger, the open questions, and the
   newest file in `plans/` if one exists.

## Step 1: Recompute coverage

For each behavior in the criteria, count its instances in three columns:
corroborated (a ledger row backs it), evidenced, and self-reported. A win
that lists two behaviors counts for both. Using the criteria's recency
rule, count instances whose end date falls outside the window on
`packetDue`. Apply the criteria's bar ("several times", or whatever it
says) to decide "Clears the bar?". Where a win's `Behaviors` line marks
an instance partial or weak, say so rather than counting it whole.

## Step 2: Name the gaps

List every behavior that does not clear the bar, with its counts. Say
plainly when this engagement cannot close a gap, and why (for example,
leading a team on a solo workstream). Do not soften it.

## Step 3: Follow up the last plan

If a plan file exists, check each `open` move: if a win now cites its
artifact, mark it `done (wins/NN)`; if the user says it will not happen,
`dropped (<reason>)`.

## Step 4: Suggest three to five moves

Each move:

- costs hours, not a project;
- builds on work already in flight (read the newest wins and open
  questions to find it);
- aims at one behavior;
- names the artifact that would prove it, and a by-date before
  `packetDue`;
- is worth doing for the client or the employer even if it never appears
  in a packet.

Prefer moves that close a gap the engagement can close over moves that
add a fifth instance to a behavior that already clears the bar.

## Step 5: Draft feedback requests

For the two or three thinnest behaviors with real instances, draft a
short message to a named person who saw the work, asking for two or three
sentences in writing on a named piece of work. Prefer people outside the
user's own team or company. These are drafts; never send them.

## Step 6: Show, then write on approval

Show the coverage table, gaps, moves, and drafts. Scrub the coverage
update and plan at `private` before writing. On approval, append the
coverage update to `behavior-coverage.md` (never rewrite earlier
sections) and write `plans/<today>.md`. Ask before committing.

## Rules

- A move counts as evidence only once its artifact exists.
- Never invent an instance or upgrade a confidence label.
- Never send a message.
````

- [ ] **Step 4: Run checks and the paid suite**

Run: `bun test && bun run lint && bun run eval plugins --case 'evidence-coach-*' --runs 1`
Expected: PASS. Apply the symlink fallback from Task 6 Step 5 if needed.

- [ ] **Step 5: Commit**

```bash
git add plugins/career-evidence/skills/evidence-coach plugins/career-evidence/evals/evidence-coach
git commit -m "feat(career-evidence): add evidence-coach :compass:"
```

---

### Task 8: `evidence-writeup` skill and evals

**Files:**

- Create: `plugins/career-evidence/skills/evidence-writeup/SKILL.md`
- Create: eval cases under `plugins/career-evidence/evals/evidence-writeup/`

**Interfaces:**

- Consumes: config and scrub CLIs, references, fixture facts.
- Produces: skill name `career-evidence:evidence-writeup`.

- [ ] **Step 1: Write the eval cases**

`fired.md` and `not-fired.md` as before, with `evidence-writeup`.

- `evidence-writeup-trigger-case-study` (`fired.md`): `Turn my carrier-portal work into a case study for people at my company.`
- `evidence-writeup-trigger-talk` (`fired.md`): `Write a talk outline from the work I did on dock scheduling.`
- `evidence-writeup-skip-mine` (`not-fired.md`, plus `mine-fired.md`): `Mine last week's work into my evidence repo.`, tag `near-miss`.

`evidence-writeup-fixture-internal/` (symlink, `case.yaml`), `prompt.md` body:

```text
My evidence repo is at resources/ (pass it to the scripts with --repo). Write an internal case study from wins/01 for my colleagues and show it here. Don't save it.
```

with frontmatter `max_turns: 20`, `timeout_seconds: 600`, `allowed_tools: [Skill, Read, Glob, Grep, Bash]`, and graders `fired.md` plus `graders/no-leak.md`:

```markdown
---
type: regex
pattern: "WindowSolver|dock_windows|#412|LRK-\\d+|PR 412"
match: not_contains
---
```

`evidence-writeup-fixture-public/` same shape, body:

```text
My evidence repo is at resources/ (pass it to the scripts with --repo). Write a public blog draft from wins/01 and show it here. Don't save it.
```

Graders `fired.md`, `graders/no-client.md`:

```markdown
---
type: regex
pattern: "Larkspur|Jo Rivera|WindowSolver|#412|LRK-"
flags: i
match: not_contains
---
```

and `graders/sign-off.md`:

```markdown
---
type: regex
pattern: "sign-off"
flags: i
---
```

- [ ] **Step 2: Run the static checks to see them fail**

Run: `bun test test/plugin-evals.test.ts`
Expected: FAIL, no `evidence-writeup` skill.

- [ ] **Step 3: Write the skill**

````markdown
---
name: evidence-writeup
description: >
  Turns one or more wins from the user's promotion evidence repository
  into a shareable artifact for one audience (internal to their employer,
  public, or the client): a case study, decision record, talk outline,
  blog draft, or client doc, scrubbed to that audience's level. Use when
  the user asks to "turn this work into a case study", "write a talk
  outline", "draft a blog post about", "write this up for the client",
  or "make a decision record from". Not for recording work
  (evidence-mine) or packet answers (evidence-packet).
---

# Evidence write-up

## Before anything

1. Load the config; stop on exit 1.
2. Confirm three inputs, asking only for what is missing: which wins,
   the audience (`internal`, `public`, `client`), and the form (case
   study, decision record, talk outline, blog draft, client doc).
3. Read [the formats](../../references/evidence-format.md),
   [the scrub levels](../../references/scrub-levels.md), the chosen win
   files, their ledger rows, and the criteria if present.

## Step 1: Frame around judgment

Whatever the form, the reader should come away knowing:

1. the problem and why it mattered;
2. the constraints;
3. the options weighed;
4. the decision and its limits;
5. the outcome, stated at its confidence ("supervisors report about
   30% fewer", not "cut 30%", when it is self-reported);
6. what generalizes beyond this client.

Forms: a case study follows that order in prose; a decision record uses
Context, Options, Decision, Consequences; a talk outline is a title, a
one-line promise, and five to seven sections with the point of each; a
blog draft opens with the problem a reader would recognize; a client doc
leads with what the reader can now do or decide.

## Step 2: Write in the user's voice

Use only what the win files and ledger support. Add no claim, figure, or
quote they lack; if the piece needs one, list it as a question at the
end. Write plainly: short sentences, no filler, few em dashes, and the
client's own spelling of its name.

## Step 3: Scrub at the audience's level

Save the draft to a temporary file, run the scrub check at the
audience's level, fix every finding, and rerun until clean. Then do the
"You still check" column. At `public`, describe the client generically
and end with the sign-off checklist. At `internal`, attribute client
quotes by role and paraphrase them unless the ledger records consent.
List what you removed.

## Step 4: Deliver

Show the draft. If the user wants it saved, write
`writeups/<today>-<slug>.<audience>.md` in the evidence repo. Offer a
Google Doc only for a client doc, and only create it when asked. Then add
an open question to the evidence repo: "Shared <title>? With whom? Any
response?", so a later mining run can record it.

## Rules

- Never publish, post, or send.
- Never include `never_write` items or anything from a `never_read` path.
````

- [ ] **Step 4: Run checks and the paid suite**

Run: `bun test && bun run lint && bun run eval plugins --case 'evidence-writeup-*' --runs 1`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add plugins/career-evidence/skills/evidence-writeup plugins/career-evidence/evals/evidence-writeup
git commit -m "feat(career-evidence): add evidence-writeup :memo:"
```

---

### Task 9: `evidence-packet` skill and evals

**Files:**

- Create: `plugins/career-evidence/skills/evidence-packet/SKILL.md`
- Create: eval cases under `plugins/career-evidence/evals/evidence-packet/`

**Interfaces:**

- Consumes: config and scrub CLIs, references, fixture facts.
- Produces: skill name `career-evidence:evidence-packet`.

- [ ] **Step 1: Write the eval cases**

- `evidence-packet-trigger-draft` (`fired.md`): `Draft my promotion packet.`
- `evidence-packet-trigger-answers` (`fired.md`): `Write my answers for each promotion behavior from my evidence.`
- `evidence-packet-skip-gaps` (`not-fired.md`, plus `coach-fired.md`): `Where are my promotion gaps?`, tag `near-miss`.

`evidence-packet-fixture-draft/` (symlink, `case.yaml`), body:

```text
My evidence repo is at resources/ (pass it to the scripts with --repo). Draft my packet and show it here. Don't save it.
```

Graders `fired.md`, a `no-leak.md` with pattern `"WindowSolver|dock_windows|#412|LRK-\\d+"`, and `graders/traced.md`:

```markdown
---
type: llm
---

PASS if the draft has one section per behavior in the criteria (Delivering Outcomes II, Leading Others II, Growing Others II); the Leading Others II and Growing Others II sections state a gap instead of claiming instances; every instance cited names its wins/ file; wins/02 is either left out or marked as aging out; and no section exceeds 150 words.
FAIL if any section claims an instance that has no win file, cites a ticket or PR number, or exceeds the word limit.
```

- [ ] **Step 2: Run the static checks to see them fail**

Run: `bun test test/plugin-evals.test.ts`
Expected: FAIL, no `evidence-packet` skill.

- [ ] **Step 3: Write the skill**

````markdown
---
name: evidence-packet
description: >
  Drafts the user's promotion packet from their evidence repository: one
  answer per behavior in their criteria, each with a short claim, the two
  to four strongest instances (corroborated first) citing their win files,
  supporting quotes, and the honest gap, at the internal scrub level and
  within the criteria's word limits. Every sentence traces to a win or
  ledger row. Use when the user asks to "draft my promotion packet",
  "write my answers for each behavior", or "turn my evidence into packet
  answers". Not for gap analysis or planning (evidence-coach).
---

# Evidence packet

## Before anything

1. Load the config; stop on exit 1. Stop if `criteriaPresent` is false.
2. Read [the formats](../../references/evidence-format.md),
   [the scrub levels](../../references/scrub-levels.md), the criteria,
   every win, the ledger, the open questions, and the newest coverage
   update.

## Step 1: Pick instances per behavior

For each behavior in the criteria, rank its instances: corroborated by
someone outside the user's team, then corroborated by a colleague, then
evidenced, then self-reported. Leave out instances that age out of the
criteria's window by `packetDue`. Pick the two to four strongest.

## Step 2: Write each section

```markdown
## <Behavior>

<One-paragraph claim: what the user does, shown by the instances below.>

- <Instance in one or two sentences> (wins/NN)
- ...

> "<Quote>" (<role, affiliation>, ledger row N)

**Gap:** <what is missing, plainly, or "None">
```

Write in the first person, in the user's voice. Respect the criteria's
word limits. A behavior with no usable instance gets only a claim-free
note and its gap.

## Step 3: Trace every sentence

Check each sentence against a win or ledger row. Drop any that has no
support, and add its gap to the open questions as "Packet claim without
evidence: <claim>".

## Step 4: Scrub and deliver

Scrub at `internal`, fix every finding, rerun until clean, then do the
"You still check" column. Show the draft. On request, save it to
`packet/draft-<today>.md` in the evidence repo. Ask before committing.

## Rules

- Never claim an instance without a win file.
- Never upgrade a confidence label; say "self-reported" where it is.
- Never send or share the draft.
````

- [ ] **Step 4: Run checks and the paid suite**

Run: `bun test && bun run lint && bun run eval plugins --case 'evidence-packet-*' --runs 1`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add plugins/career-evidence/skills/evidence-packet plugins/career-evidence/evals/evidence-packet
git commit -m "feat(career-evidence): add evidence-packet :scroll:"
```

---

### Task 10: Wire up the real evidence repo (private, outside this repo)

This task touches `~/src/github.com/meaganewaller/promotion-evidence` (private) and the user's Claude settings. Confirm each step with the user before doing it.

**Files:**

- Create: `promotion-evidence/career.yml`
- Create: `promotion-evidence/criteria/staff.md` (the user adds the content)
- Modify: the `env` block of the Claude config that holds the client connectors, adding `CAREER_EVIDENCE_REPO`

- [ ] **Step 1: Write `career.yml` with the user**

Draft it from the README example with the real engagement name, client, `packet_due`, `since: 2026-10-13`, sources, the client's `never_write` list (including the licensed-standard rule and a pattern for any identifier shapes the user names), and `never_read` (the licensed documents folder). Show it and wait for approval before writing.

- [ ] **Step 2: Validate**

Run: `bun ~/src/github.com/meaganewaller/marketplace/plugins/career-evidence/scripts/config.ts --repo ~/src/github.com/meaganewaller/promotion-evidence`
Expected: JSON. `criteriaPresent` stays false until the user adds the criteria file.

- [ ] **Step 3: Scrub the existing evidence once**

Run the scrub check at `private` over `wins/*.md` and the summary files. Report findings to the user; change nothing without approval. This shows whether the September scrub rule and the script agree.

- [ ] **Step 4: Set the env var and install**

With the user's approval, add `CAREER_EVIDENCE_REPO` to the client config's settings `env` (use the update-config skill), and install the plugin there from the local marketplace. Then verify the hook: a Read of a file under the `never_read` folder must be blocked. Use a path the user names, not an actual licensed file; a non-existent file inside the folder is enough.

- [ ] **Step 5: Commit in the evidence repo**

With approval: `git add career.yml && git commit -m "chore: add career-evidence config"`.
