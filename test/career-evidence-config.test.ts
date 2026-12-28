// cspell:ignore CUST
import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { homedir, tmpdir } from "node:os";
import { join, resolve } from "node:path";
import {
	ConfigError,
	expandHome,
	loadConfig,
	loadNeverRead,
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

	test("walks up from a nested directory to the nearest career.yml", async () => {
		await writeFile(join(repo, "career.yml"), VALID);
		const nested = join(repo, "notes", "2026");
		await mkdir(nested, { recursive: true });
		expect(resolveRepo({}, nested)).toBe(repo);
	});

	test("prefers CAREER_EVIDENCE_REPO over a career.yml above the cwd", async () => {
		await writeFile(join(repo, "career.yml"), VALID);
		const nested = join(repo, "notes");
		await mkdir(nested);
		expect(resolveRepo({ CAREER_EVIDENCE_REPO: "/ev" }, nested)).toBe("/ev");
	});
});

describe("loadNeverRead", () => {
	test("returns null when there is no career.yml", () => {
		expect(loadNeverRead(repo)).toBeNull();
	});

	test("resolves never_read and ignores every other key", async () => {
		await writeFile(
			join(repo, "career.yml"),
			"never_read:\n  - licensed/\n  - ~/elsewhere/\nsince: last week\nsources: 7\n",
		);
		expect(loadNeverRead(repo)).toEqual([
			join(repo, "licensed"),
			join(homedir(), "elsewhere"),
		]);
	});

	test("returns an empty list when never_read is empty or absent", async () => {
		await writeFile(join(repo, "career.yml"), "never_read:\n");
		expect(loadNeverRead(repo)).toEqual([]);
		await writeFile(join(repo, "career.yml"), "client: X\n");
		expect(loadNeverRead(repo)).toEqual([]);
	});

	test("rejects a malformed never_read with ConfigError", async () => {
		await writeFile(join(repo, "career.yml"), "never_read: licensed/\n");
		expect(() => loadNeverRead(repo)).toThrow(ConfigError);
		expect(() => loadNeverRead(repo)).toThrow(
			"never_read must be a list of paths",
		);
	});

	test("raises ConfigError when career.yml does not parse", async () => {
		await writeFile(join(repo, "career.yml"), "a: [unclosed");
		expect(() => loadNeverRead(repo)).toThrow(ConfigError);
		expect(() => loadNeverRead(repo)).toThrow(/career.yml is not valid YAML/);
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
		expect(config.neverRead[1]).toBe(join(homedir(), "elsewhere"));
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

describe("never_read and YAML errors", () => {
	test("rejects a never_read that is a scalar or has a non-string entry", async () => {
		await writeFile(
			join(repo, "career.yml"),
			VALID.replace(
				"never_read:\n  - licensed/\n  - ~/elsewhere/\n",
				"never_read: licensed/\n",
			),
		);
		expect(() => loadConfig(repo)).toThrow(
			"never_read must be a list of paths",
		);
		await writeFile(
			join(repo, "career.yml"),
			VALID.replace("  - ~/elsewhere/\n", "  - 42\n"),
		);
		expect(() => loadConfig(repo)).toThrow(
			"never_read must be a list of paths",
		);
	});

	test("treats an empty never_read as no paths", async () => {
		await writeFile(
			join(repo, "career.yml"),
			VALID.replace(
				"never_read:\n  - licensed/\n  - ~/elsewhere/\n",
				"never_read:\n",
			),
		);
		expect(loadConfig(repo).neverRead).toEqual([]);
	});

	test("raises ConfigError for YAML that does not parse", async () => {
		await writeFile(join(repo, "career.yml"), "a: [unclosed");
		expect(() => loadConfig(repo)).toThrow(ConfigError);
		expect(() => loadConfig(repo)).toThrow(/career.yml is not valid YAML/);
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
