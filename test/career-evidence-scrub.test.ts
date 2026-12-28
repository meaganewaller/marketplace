// cspell:ignore CUST LRK jdoe Zoëy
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
		expect(rules("client")).toEqual([
			"chat-user-id",
			"email",
			"never-write:customer-ids",
		]);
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
			"bun",
			SCRIPT,
			"--level",
			"public",
			"--repo",
			repo,
			join(repo, "leaky.md"),
		]);
		expect(leaky.exitCode).toBe(1);
		expect(leaky.stdout.toString()).toContain(
			'leaky.md:5: name:Larkspur Freight "Larkspur Freight"',
		);

		const clean = Bun.spawnSync([
			"bun",
			SCRIPT,
			"--level",
			"public",
			"--repo",
			repo,
			join(repo, "clean.md"),
		]);
		expect(clean.exitCode).toBe(0);

		const bad = Bun.spawnSync([
			"bun",
			SCRIPT,
			"--level",
			"secret",
			"--repo",
			repo,
		]);
		expect(bad.exitCode).toBe(2);
	});
});

const solo = (text: string, client: string, people: string[] = []) =>
	scrub(text, "public", { client, people, neverWrite: [] });

describe("public name matching", () => {
	test("matches a name with accented letters", () => {
		expect(solo("Zoë said hi", "Example", ["Zoë"])).toContainEqual({
			rule: "name:Zoë",
			match: "Zoë",
			line: 1,
		});
	});

	test("matches a name that ends in punctuation", () => {
		expect(solo("with Example Co. today", "Example Co.")).toContainEqual({
			rule: "name:Example Co.",
			match: "Example Co.",
			line: 1,
		});
	});

	test("matches a name split by a line break or repeated spaces", () => {
		for (const text of ["Larkspur\nFreight", "Larkspur  Freight"]) {
			expect(solo(text, "Larkspur Freight").map((f) => f.rule)).toContain(
				"name:Larkspur Freight",
			);
		}
	});

	test("does not match a name inside a longer word", () => {
		expect(solo("Zoëy said hi", "Example", ["Zoë"])).toEqual([]);
	});
});

describe("branch names", () => {
	test("flags conventional branch prefixes and uppercase ticket keys", () => {
		for (const branch of [
			"fix/dock-windows",
			"feature/add-thing",
			"jdoe/LRK-88-x",
		]) {
			expect(scrub(`On ${branch} now`, "private", config)).toContainEqual({
				rule: "branch-name",
				match: branch,
				line: 1,
			});
		}
	});
});

describe("file paths and constants", () => {
	test("flags css paths and bare code filenames", () => {
		expect(scrub("see app/x.css", "private", config)).toContainEqual({
			rule: "file-path",
			match: "app/x.css",
			line: 1,
		});
		expect(scrub("edit config.ts now", "private", config)).toContainEqual({
			rule: "file-path",
			match: "config.ts",
			line: 1,
		});
	});

	test("leaves evidence file citations to wins alone", () => {
		expect(
			scrub("see wins/01-dock.md", "private", config).filter(
				(f) => f.rule === "file-path",
			),
		).toEqual([]);
	});

	test("flags screaming snake constants at private", () => {
		expect(
			scrub("set DOCK_WINDOWS_ENABLED first", "private", config),
		).toContainEqual({
			rule: "screaming-snake",
			match: "DOCK_WINDOWS_ENABLED",
			line: 1,
		});
	});
});

describe("pull request references", () => {
	test("flags pull request URLs and short PR references at internal", () => {
		expect(
			scrub("https://github.com/o/r/pull/412", "internal", config),
		).toContainEqual({
			rule: "pr-number",
			match: "/pull/412",
			line: 1,
		});
		expect(scrub("pr #5", "internal", config)).toContainEqual({
			rule: "pr-number",
			match: "pr #5",
			line: 1,
		});
	});
});

describe("CLI errors", () => {
	const makeRepo = async () => {
		const repo = await mkdtemp(join(tmpdir(), "career-scrub-"));
		await writeFile(
			join(repo, "career.yml"),
			"engagement: E\nclient: Larkspur Freight\ncriteria: c.md\nsince: 2026-10-01\nsources: {}\n",
		);
		return repo;
	};

	const expectOneStderrLine = (stderr: Uint8Array, text: string) => {
		const lines = stderr.toString().trim().split("\n");
		expect(lines).toHaveLength(1);
		expect(lines[0]).toContain(text);
	};

	test("exits 2 with one stderr line for an unreadable input file", async () => {
		const repo = await makeRepo();
		const result = Bun.spawnSync([
			"bun",
			SCRIPT,
			"--level",
			"public",
			"--repo",
			repo,
			join(repo, "missing.md"),
		]);
		expect(result.exitCode).toBe(2);
		expectOneStderrLine(result.stderr, "missing.md");
	});

	test("exits 2 with one stderr line for an unknown flag", async () => {
		const repo = await makeRepo();
		const result = Bun.spawnSync([
			"bun",
			SCRIPT,
			"--level",
			"public",
			"--repo",
			repo,
			"--bogus",
		]);
		expect(result.exitCode).toBe(2);
		expectOneStderrLine(result.stderr, "--bogus");
	});

	test("exits 2 with one stderr line when --repo has no value", async () => {
		const result = Bun.spawnSync([
			"bun",
			SCRIPT,
			"--level",
			"public",
			"--repo",
		]);
		expect(result.exitCode).toBe(2);
		expectOneStderrLine(result.stderr, "--repo needs a directory");
	});
});

describe("bare filenames", () => {
	for (const name of [
		"foo.test.ts",
		"vite.config.ts",
		"types.d.ts",
		"database.config.js",
		"./config.ts",
	]) {
		test(`flags ${name} whole`, () => {
			expect(scrub(`edit ${name} now`, "private", config)).toContainEqual({
				rule: "file-path",
				match: name,
				line: 1,
			});
		});
	}

	test("flags a template filename whole", () => {
		expect(scrub("open show.html.erb now", "private", config)).toContainEqual({
			rule: "file-path",
			match: "show.html.erb",
			line: 1,
		});
	});

	test("does not flag capitalized product names with a .js suffix", () => {
		expect(
			scrub("Node.js and Vue.js are fine", "private", config).filter(
				(f) => f.rule === "file-path",
			),
		).toEqual([]);
	});
});
