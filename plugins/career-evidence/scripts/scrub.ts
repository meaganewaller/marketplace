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

type Level = "private" | "internal" | "public" | "client";
type Finding = { rule: string; match: string; line: number };
type Rule = { id: string; re: RegExp };

const LEVELS: Level[] = ["private", "internal", "public", "client"];

function fail(message: string): never {
	console.error(message);
	process.exit(2);
}

const EMAIL: Rule = { id: "email", re: /\b[\w.+-]+@[\w-]+(?:\.[\w-]+)+\b/g };
const CHAT_USER: Rule = {
	id: "chat-user-id",
	re: /\b[UW](?=[A-Z0-9]*\d)[A-Z0-9]{8,10}\b/g,
};

const CODE: Rule[] = [
	{
		id: "file-path",
		re: /\b(?:[\w.-]+\/)+[\w.-]+\.(?:rb|erb|ts|tsx|js|jsx|py|go|java|kt|rs|sql|yml|yaml|json|sh|css|scss|html|toml)\b|(?<![\w./-])(?:\.{0,2}\/)?[a-z._][\w-]*(?:\.[\w-]+)*\.(?:rb|erb|ts|tsx|js|jsx|py|go|java|kt|rs|sql|yml|yaml|json|sh|css|scss|html|toml)\b/g,
	},
	{
		id: "branch-name",
		re: /\b[a-z][\w.-]*\/[a-zA-Z]+-\d+(?:-[\w-]+)?\b|\b(?:feat|feature|fix|chore|docs|refactor|hotfix|release)\/[\w.-]+/g,
	},
	{
		id: "commit-sha",
		re: /\b(?=[0-9a-f]*[a-f])(?=[0-9a-f]*\d)[0-9a-f]{7,40}\b/g,
	},
	CHAT_USER,
	{ id: "code-namespace", re: /\b[A-Z][A-Za-z0-9]*(?:::[A-Z][A-Za-z0-9]*)+/g },
	{ id: "snake-identifier", re: /\b[a-z][a-z0-9]*(?:_[a-z0-9]+)+\b/g },
	{ id: "screaming-snake", re: /\b[A-Z][A-Z0-9]*(?:_[A-Z0-9]+)+\b/g },
];

const IDS: Rule[] = [
	{
		id: "pr-number",
		re: /#\d{2,}\b|\bpr\s*#?\d+\b|\/pull\/\d+\b/gi,
	},
	{ id: "ticket-id", re: /\b[A-Z][A-Z0-9]{1,9}-\d+\b/g },
	{
		id: "error-short-id",
		re: /\b[A-Z][A-Z0-9]{2,}-(?=[0-9A-Z]*[A-Z])(?=[0-9A-Z]*\d)[0-9A-Z]{2,6}\b/g,
	},
];

const escapeRegex = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const neverWriteRules = (config: Pick<Config, "neverWrite">): Rule[] =>
	config.neverWrite
		.filter((entry): entry is NeverWritePattern => typeof entry !== "string")
		.map((entry, index) => ({
			id: `never-write:${entry.label ?? index + 1}`,
			re: new RegExp(entry.pattern, `${(entry.flags ?? "").replace("g", "")}g`),
		}));

/** Words must not touch another letter, digit, or underscore; any whitespace between words counts. */
const nameRule = (name: string): Rule => {
	const words = name.trim().split(/\s+/).map(escapeRegex).join("\\s+");
	return {
		id: `name:${name}`,
		re: new RegExp(`(?<![\\p{L}\\p{N}_])${words}(?![\\p{L}\\p{N}_])`, "giu"),
	};
};

function rulesFor(
	level: Level,
	config: Pick<Config, "client" | "people" | "neverWrite">,
): Rule[] {
	const neverWrite = neverWriteRules(config);
	if (level === "client") return [EMAIL, CHAT_USER, ...neverWrite];
	const rules = [EMAIL, ...CODE, ...neverWrite];
	if (level === "private") return rules;
	rules.push(...IDS);
	if (level === "internal") return rules;
	const names = [config.client, ...config.people]
		.filter((name) => name.trim())
		.map(nameRule);
	return [...rules, ...names];
}

export function scrub(
	text: string,
	level: Level,
	config: Pick<Config, "client" | "people" | "neverWrite">,
): Finding[] {
	const findings: Finding[] = [];
	for (const rule of rulesFor(level, config)) {
		for (const match of text.matchAll(rule.re)) {
			const index = match.index ?? 0;
			const line = text.slice(0, index).split("\n").length;
			findings.push({ rule: rule.id, match: match[0], line });
		}
	}
	return findings.sort(
		(a, b) => a.line - b.line || a.rule.localeCompare(b.rule),
	);
}

if (import.meta.main) {
	const args = process.argv.slice(2);
	const take = (flag: string) => {
		const at = args.indexOf(flag);
		if (at < 0) return undefined;
		const [, value] = args.splice(at, 2);
		return value ?? "";
	};
	const level = take("--level") as Level | undefined;
	const repoArg = take("--repo");
	const unknown = args.find((arg) => arg.startsWith("-"));
	if (unknown) fail(`unknown option ${unknown}`);
	if (repoArg !== undefined && (repoArg === "" || repoArg.startsWith("-"))) {
		fail("--repo needs a directory");
	}
	if (!level || !LEVELS.includes(level)) {
		fail(`--level must be one of: ${LEVELS.join(", ")}`);
	}
	const repo = repoArg
		? resolve(expandHome(repoArg))
		: resolveRepo(process.env, process.cwd());
	if (!repo) {
		fail(
			"No evidence repo found. Pass --repo <dir> or set CAREER_EVIDENCE_REPO.",
		);
	}
	let config: Config;
	try {
		config = loadConfig(repo);
	} catch (error) {
		if (!(error instanceof ConfigError)) throw error;
		fail(error.message);
	}
	let inputs: { file: string; text: string }[];
	try {
		inputs =
			args.length > 0
				? args.map((file) => ({ file, text: readFileSync(file, "utf8") }))
				: [{ file: "stdin", text: await Bun.stdin.text() }];
	} catch (error) {
		const message = error instanceof Error ? error.message : String(error);
		fail(`cannot read input: ${message}`);
	}
	let count = 0;
	for (const { file, text } of inputs) {
		for (const f of scrub(text, level, config)) {
			count++;
			console.log(`${file}:${f.line}: ${f.rule} ${JSON.stringify(f.match)}`);
		}
	}
	process.exit(count > 0 ? 1 : 0);
}
