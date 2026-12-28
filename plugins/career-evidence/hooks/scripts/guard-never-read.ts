#!/usr/bin/env bun
import { existsSync, realpathSync } from "node:fs";
import {
	basename,
	dirname,
	isAbsolute,
	join,
	relative,
	resolve,
	sep,
} from "node:path";
import {
	ConfigError,
	expandHome,
	loadNeverRead,
	resolveRepo,
} from "../../scripts/config.js";

type HookInput = {
	tool_name?: string;
	tool_input?: Record<string, unknown>;
	cwd?: string;
};

const GLOB_CHARS = /[*?[{]/;

/** Resolves symlinks in the existing part of a path and lowercases on case-insensitive platforms. */
export function normalizeForCompare(
	path: string,
	platform: string = process.platform,
): string {
	let existing = resolve(path);
	const rest: string[] = [];
	while (!existsSync(existing) && dirname(existing) !== existing) {
		rest.unshift(basename(existing));
		existing = dirname(existing);
	}
	const real = join(realpathSync.native(existing), ...rest);
	return platform === "darwin" || platform === "win32"
		? real.toLowerCase()
		: real;
}

const inside = (child: string, parent: string) => {
	const rel = relative(parent, child);
	return (
		rel === "" ||
		(rel !== ".." && !rel.startsWith(`..${sep}`) && !isAbsolute(rel))
	);
};

/** The directory part of a glob's literal prefix, so `../lic*` yields `../`. */
const patternDirectory = (pattern: string): string => {
	const glob = pattern.search(GLOB_CHARS);
	if (glob === -1) return pattern;
	const head = pattern.slice(0, glob);
	return head.slice(0, head.lastIndexOf("/") + 1);
};

export function blockedTarget(
	input: HookInput,
	neverRead: string[],
): string | null {
	const cwd = input.cwd ?? process.cwd();
	const toolInput = input.tool_input ?? {};
	const isRead = input.tool_name === "Read";
	const resolveIn = (base: string, raw: unknown) =>
		resolve(base, typeof raw === "string" ? expandHome(raw) : ".");

	const targets: string[] = [];
	if (isRead) {
		targets.push(resolveIn(cwd, toolInput.file_path));
	} else {
		const root = resolveIn(cwd, toolInput.path);
		targets.push(root);
		if (input.tool_name === "Glob" && typeof toolInput.pattern === "string") {
			targets.push(resolveIn(root, patternDirectory(toolInput.pattern)));
		}
	}

	for (const target of targets.map((t) => normalizeForCompare(t))) {
		for (const forbidden of neverRead) {
			const normalized = normalizeForCompare(forbidden);
			if (inside(target, normalized)) return forbidden;
			if (!isRead && inside(normalized, target)) return forbidden;
		}
	}
	return null;
}

if (import.meta.main) {
	const input = JSON.parse((await Bun.stdin.text()) || "{}") as HookInput;
	const repo = resolveRepo(process.env, input.cwd ?? process.cwd());
	if (!repo) process.exit(0);
	let neverRead: string[] | null = null;
	try {
		neverRead = loadNeverRead(repo);
	} catch (error) {
		if (!(error instanceof ConfigError)) throw error;
		console.error(
			`career-evidence: career.yml is invalid (${error.message}); fix it before reading files. never_read cannot be enforced.`,
		);
		process.exit(2);
	}
	if (!neverRead) process.exit(0);
	const hit = blockedTarget(input, neverRead);
	if (hit) {
		console.error(
			`career-evidence: ${hit} is listed under never_read in career.yml. Do not open it with any tool, Bash included.`,
		);
		process.exit(2);
	}
}
