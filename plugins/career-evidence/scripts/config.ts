#!/usr/bin/env bun
import { existsSync, readFileSync } from "node:fs";
import { homedir } from "node:os";
import { dirname, join, resolve } from "node:path";

export type NeverWritePattern = {
	pattern: string;
	flags?: string;
	label?: string;
};
type NeverWrite = string | NeverWritePattern;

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
	let dir = resolve(cwd);
	while (!existsSync(join(dir, "career.yml"))) {
		const parent = dirname(dir);
		if (parent === dir) return null;
		dir = parent;
	}
	return dir;
}

/** YAML parsers may turn an unquoted date into a Date. */
const text = (value: unknown): string | undefined => {
	if (value instanceof Date) return value.toISOString().slice(0, 10);
	return typeof value === "string" && value.trim() ? value.trim() : undefined;
};

const readCareerYaml = (repo: string): Record<string, unknown> | null => {
	const file = join(repo, "career.yml");
	if (!existsSync(file)) return null;
	let parsed: unknown;
	try {
		parsed = Bun.YAML.parse(readFileSync(file, "utf8"));
	} catch (error) {
		const message = error instanceof Error ? error.message : String(error);
		throw new ConfigError(`career.yml is not valid YAML: ${message}`);
	}
	return (parsed ?? {}) as Record<string, unknown>;
};

const parseNeverRead = (value: unknown): string[] => {
	if (value === undefined || value === null) return [];
	if (!Array.isArray(value) || !value.every((p) => typeof p === "string")) {
		throw new ConfigError("never_read must be a list of paths");
	}
	return value;
};

const resolveNeverRead = (value: unknown, repo: string): string[] =>
	parseNeverRead(value).map((p) => resolve(repo, expandHome(p)));

const parseNeverWrite = (value: unknown): NeverWrite[] => {
	if (value === undefined) return [];
	if (!Array.isArray(value))
		throw new ConfigError("never_write must be a list");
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

/** Reads only never_read, so a guard can enforce it while the rest of career.yml is broken. */
export function loadNeverRead(repo: string): string[] | null {
	const data = readCareerYaml(repo);
	return data ? resolveNeverRead(data.never_read, repo) : null;
}

export function loadConfig(repo: string): Config {
	const data = readCareerYaml(repo);
	if (!data) {
		throw new ConfigError(
			`No career.yml in ${repo}. Create one as shown in the career-evidence README, then run this again.`,
		);
	}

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
		neverRead: resolveNeverRead(data.never_read, repo),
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
