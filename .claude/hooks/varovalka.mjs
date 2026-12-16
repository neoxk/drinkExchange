#!/usr/bin/env node
// PreToolUse hook: zavrne nevarne ukaze in dostop do skrivnosti.
// Dopolnjuje pravila "deny" v .claude/settings.json, ki ujamejo samo predpono ukaza.
// Izhod 2 = klic je zavrnjen, stderr dobi agent kot razlog.
import { readFileSync } from "node:fs";

const input = JSON.parse(readFileSync(0, "utf8"));
const tool = input.tool_name;
const args = input.tool_input ?? {};

// Datoteke s skrivnostmi; .env.example in .env.test sta v repozitoriju namenoma.
const SECRET_FILE = /(^|[\s/"'=])\.env(?!\.example|\.test)(\.[\w-]+)?(?=$|[\s"';|&)])|\.(pem|key|p12|pfx)\b|id_(rsa|ed25519)\b/;

const DANGEROUS_COMMANDS = [
  [/\brm\s+(-[a-zA-Z]*r[a-zA-Z]*f|-[a-zA-Z]*f[a-zA-Z]*r|--recursive\s+--force|--force\s+--recursive)\b/, "rm -rf"],
  [/\bgit\s+push\b.*(\s--force\b|\s-f\b|\s--force-with-lease\b|\s\+\S)/, "git push --force"],
  [/\bgit\s+reset\s+--hard\b/, "git reset --hard"],
  [/\bgit\s+clean\s+-[a-zA-Z]*f/, "git clean -f"],
  [/\bgit\s+push\b.*\s(\S+:)?main\b/, "neposreden push na main (uporabi pull request)"],
  [/\bprisma\s+migrate\s+reset\b/, "prisma migrate reset (izbriše bazo)"],
  [/\bprisma\s+db\s+push\b/, "prisma db push (mimo migracij)"],
  [/\bdocker\s+compose\s+down\b.*\s-v\b/, "docker compose down -v (izbriše podatke baze)"],
  [/\b(DROP|TRUNCATE)\s+(TABLE|DATABASE|SCHEMA)\b/i, "DROP/TRUNCATE v ukazni vrstici"],
  [/\b(curl|wget)\b[^|]*\|\s*(ba|z|fi)?sh\b/, "izvajanje skripte iz omrežja"],
];

function block(reason) {
  process.stderr.write(`Zavrnjeno z varovalko (.claude/hooks/varovalka.mjs): ${reason}. Glej AGENTS.md, razdelek »Varnost«.\n`);
  process.exit(2);
}

if (tool === "Bash") {
  const command = String(args.command ?? "");
  // Vsak del verige (;, &&, ||, |, nova vrstica) preveri posebej, da se vzorec ne razteza čez
  // več ukazov (npr. `git push; git log main..HEAD` ni push na main).
  const segments = command.split(/;|&&|\|\||\n|\|(?!\s*(?:ba|z|fi)?sh\b)/).filter(Boolean);
  for (const [pattern, label] of DANGEROUS_COMMANDS) {
    if (segments.some((s) => pattern.test(s))) block(`nevaren ukaz – ${label}`);
  }
  if (SECRET_FILE.test(command)) block("ukaz dostopa do datoteke s skrivnostmi (.env, zasebni ključ)");
} else {
  const path = String(args.file_path ?? args.path ?? args.notebook_path ?? "");
  if (path && SECRET_FILE.test(path)) block(`dostop do datoteke s skrivnostmi (${path})`);
}

process.exit(0);
