// cspell:ignore unconfigured
import { describe, expect, test } from "bun:test";
import { mkdir, mkdtemp, symlink, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import {
	blockedTarget,
	normalizeForCompare,
} from "../plugins/career-evidence/hooks/scripts/guard-never-read.js";

const SCRIPT = resolve(
	import.meta.dir,
	"../plugins/career-evidence/hooks/scripts/guard-never-read.ts",
);
const FORBIDDEN = ["/ev/licensed"];

const runHook = (input: unknown, evidenceRepo?: string) => {
	const env = { ...process.env };
	delete env.CAREER_EVIDENCE_REPO;
	if (evidenceRepo) env.CAREER_EVIDENCE_REPO = evidenceRepo;
	return Bun.spawnSync([SCRIPT], {
		stdin: Buffer.from(JSON.stringify(input)),
		env,
	});
};

describe("blockedTarget", () => {
	test("blocks a Read inside a never_read path, relative or absolute", () => {
		expect(
			blockedTarget(
				{ tool_name: "Read", tool_input: { file_path: "/ev/licensed/a.md" } },
				FORBIDDEN,
			),
		).toBe("/ev/licensed");
		expect(
			blockedTarget(
				{
					tool_name: "Read",
					tool_input: { file_path: "licensed/a.md" },
					cwd: "/ev",
				},
				FORBIDDEN,
			),
		).toBe("/ev/licensed");
	});

	test("blocks a Grep or Glob whose search root contains a never_read path", () => {
		expect(
			blockedTarget(
				{ tool_name: "Grep", tool_input: { path: "/ev" } },
				FORBIDDEN,
			),
		).toBe("/ev/licensed");
		expect(
			blockedTarget(
				{ tool_name: "Glob", tool_input: {}, cwd: "/ev" },
				FORBIDDEN,
			),
		).toBe("/ev/licensed");
	});

	test("allows reads elsewhere, including siblings with a shared prefix", () => {
		expect(
			blockedTarget(
				{ tool_name: "Read", tool_input: { file_path: "/ev/wins/01.md" } },
				FORBIDDEN,
			),
		).toBeNull();
		expect(
			blockedTarget(
				{
					tool_name: "Read",
					tool_input: { file_path: "/ev/licensed-notes.md" },
				},
				FORBIDDEN,
			),
		).toBeNull();
		expect(
			blockedTarget(
				{ tool_name: "Grep", tool_input: { path: "/ev/wins" } },
				FORBIDDEN,
			),
		).toBeNull();
	});

	test("blocks a Glob whose pattern reaches a never_read path from anywhere", () => {
		expect(
			blockedTarget(
				{
					tool_name: "Glob",
					tool_input: { pattern: "/ev/licensed/**" },
					cwd: "/tmp",
				},
				FORBIDDEN,
			),
		).toBe("/ev/licensed");
		expect(
			blockedTarget(
				{
					tool_name: "Glob",
					tool_input: { path: "/ev/wins", pattern: "../licensed/*" },
				},
				FORBIDDEN,
			),
		).toBe("/ev/licensed");
		expect(
			blockedTarget(
				{
					tool_name: "Glob",
					tool_input: { path: "/ev/wins", pattern: "../lic*" },
				},
				FORBIDDEN,
			),
		).toBe("/ev/licensed");
	});

	test("allows a Glob that stays in its own directory", () => {
		expect(
			blockedTarget(
				{
					tool_name: "Glob",
					tool_input: { path: "/ev/wins", pattern: "**/*.md" },
				},
				FORBIDDEN,
			),
		).toBeNull();
	});

	test("treats a child whose name starts with two dots as inside", () => {
		expect(
			blockedTarget(
				{
					tool_name: "Read",
					tool_input: { file_path: "/ev/licensed/..notes.md" },
				},
				FORBIDDEN,
			),
		).toBe("/ev/licensed");
	});

	test("blocks a path that reaches a never_read directory through a symlink", async () => {
		const root = await mkdtemp(join(tmpdir(), "career-guard-link-"));
		const forbidden = join(root, "licensed");
		await mkdir(forbidden);
		await symlink(forbidden, join(root, "link"));
		expect(
			blockedTarget(
				{
					tool_name: "Read",
					tool_input: { file_path: join(root, "link", "a.md") },
					cwd: root,
				},
				[forbidden],
			),
		).toBe(forbidden);
	});
});

describe("normalizeForCompare", () => {
	test("lowercases on darwin and win32 only", () => {
		expect(normalizeForCompare("/Ev/Licensed/a.md", "darwin")).toBe(
			"/ev/licensed/a.md",
		);
		expect(normalizeForCompare("/Ev/Licensed/a.md", "win32")).toBe(
			"/ev/licensed/a.md",
		);
		expect(normalizeForCompare("/Ev/Licensed/a.md", "linux")).toBe(
			"/Ev/Licensed/a.md",
		);
	});

	test("resolves an existing symlinked ancestor to its real path", async () => {
		const root = await mkdtemp(join(tmpdir(), "career-guard-norm-"));
		const real = join(root, "real");
		await mkdir(real);
		await symlink(real, join(root, "link"));
		expect(normalizeForCompare(join(root, "link", "new.md"), "linux")).toBe(
			join(normalizeForCompare(real, "linux"), "new.md"),
		);
	});
});

describe("hook entry", () => {
	test("exits 2 for a blocked Read and 0 when no evidence repo is configured", async () => {
		const repo = await mkdtemp(join(tmpdir(), "career-guard-"));
		await writeFile(
			join(repo, "career.yml"),
			"engagement: E\nclient: C\ncriteria: c.md\nsince: 2026-10-01\nsources: {}\nnever_read: [licensed/]\n",
		);
		const blocked = runHook(
			{
				tool_name: "Read",
				tool_input: { file_path: join(repo, "licensed", "x.md") },
				cwd: repo,
			},
			repo,
		);
		expect(blocked.exitCode).toBe(2);
		expect(blocked.stderr.toString()).toContain("never_read");

		const elsewhere = await mkdtemp(join(tmpdir(), "career-guard-none-"));
		const unconfigured = runHook({
			tool_name: "Read",
			tool_input: { file_path: "/x" },
			cwd: elsewhere,
		});
		expect(unconfigured.exitCode).toBe(0);
	});

	test("still blocks when career.yml lacks required keys but never_read is valid", async () => {
		const repo = await mkdtemp(join(tmpdir(), "career-guard-partial-"));
		await writeFile(
			join(repo, "career.yml"),
			"engagement: E\nclient: C\ncriteria: c.md\nsources: {}\nnever_read: [licensed/]\n",
		);
		const blocked = runHook(
			{
				tool_name: "Read",
				tool_input: { file_path: join(repo, "licensed", "x.md") },
				cwd: repo,
			},
			repo,
		);
		expect(blocked.exitCode).toBe(2);
		expect(blocked.stderr.toString()).toContain("never_read");
	});

	test("exits 2 with a message when career.yml is not valid YAML", async () => {
		const repo = await mkdtemp(join(tmpdir(), "career-guard-invalid-yaml-"));
		await writeFile(join(repo, "career.yml"), "a: [unclosed");
		const result = runHook(
			{ tool_name: "Read", tool_input: { file_path: "/x" }, cwd: repo },
			repo,
		);
		expect(result.exitCode).toBe(2);
		expect(result.stderr.toString()).toContain(
			"career-evidence: career.yml is invalid (",
		);
		expect(result.stderr.toString()).toContain(
			"never_read cannot be enforced.",
		);
	});
});
