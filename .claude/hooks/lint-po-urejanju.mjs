#!/usr/bin/env node
// PostToolUse hook: po urejanju izvorne datoteke zažene `eslint --fix` v ustreznem paketu.
// ESLint je v projektu hkrati formatter in linter. Napake, ki jih --fix ne popravi,
// vrne agentu (izhod 2), da jih popravi takoj, ne šele ob `npm run lint`.
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { join, relative } from "node:path";

const input = JSON.parse(readFileSync(0, "utf8"));
const file = input.tool_input?.file_path;
const root = process.env.CLAUDE_PROJECT_DIR ?? input.cwd ?? process.cwd();

if (!file || !/\.(ts|tsx|js|mjs)$/.test(file)) process.exit(0);

const rel = relative(root, file);
const pkg = ["backend", "frontend"].find((p) => rel.startsWith(`${p}/`));
if (!pkg || !existsSync(file)) process.exit(0);

const cwd = join(root, pkg);
const eslint = join(cwd, "node_modules", ".bin", "eslint");
if (!existsSync(eslint)) process.exit(0); // odvisnosti še niso nameščene

const result = spawnSync(eslint, ["--fix", "--no-warn-ignored", relative(cwd, file)], { cwd, encoding: "utf8" });
if (result.status !== 0) {
  process.stderr.write(`ESLint je našel napake v ${rel}:\n${result.stdout}${result.stderr}`);
  process.exit(2);
}
