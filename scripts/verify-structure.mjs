import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, "..");
const MAX_LINES = 260;

const GAME_FAMILIES = [
  "bluff-hidden-role",
  "simultaneous-card",
  "map-sabotage",
  "press-your-luck",
  "dice-engine-combo",
];

const REQUIRED_BACKEND_GAME_FILES = [
  "config.ts",
  "cards.ts",
  "rules.ts",
  "view.ts",
  "bot.ts",
  "index.ts",
];

const REQUIRED_FRONTEND_GAME_FILES = [
  "theme.ts",
  "i18n.ts",
  "RuleExamples.tsx",
  "Board.tsx",
];

let errors = 0;

function checkLineLimits(dir) {
  if (!fs.existsSync(dir)) return;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (entry.name === "node_modules" || entry.name === "dist" || entry.name === ".wrangler") continue;
      checkLineLimits(full);
    } else if (
      /\.(ts|tsx)$/.test(entry.name) &&
      !entry.name.endsWith(".test.ts") &&
      !entry.name.includes("i18n") &&
      !entry.name.startsWith("catalog-")
    ) {
      const lines = fs.readFileSync(full, "utf8").split(/\r?\n/).length;
      if (lines > MAX_LINES) {
        console.error(`[ARCH-ERROR] File exceeds ${MAX_LINES} lines (${lines} lines): ${path.relative(rootDir, full)}`);
        errors++;
      }
    }
  }
}

checkLineLimits(path.join(rootDir, "backend", "src"));
checkLineLimits(path.join(rootDir, "frontend", "src"));

for (const family of GAME_FAMILIES) {
  const beFamily = path.join(rootDir, "backend", "src", "games", family);
  if (!fs.existsSync(beFamily)) continue;
  for (const game of fs.readdirSync(beFamily, { withFileTypes: true })) {
    if (!game.isDirectory()) continue;
    for (const req of REQUIRED_BACKEND_GAME_FILES) {
      const target = path.join(beFamily, game.name, req);
      if (!fs.existsSync(target)) {
        console.error(`[ARCH-ERROR] Game '${family}/${game.name}' missing backend file: ${req}`);
        errors++;
      }
    }
    const feGameDir = path.join(rootDir, "frontend", "src", "games-ui", family, game.name);
    for (const req of REQUIRED_FRONTEND_GAME_FILES) {
      const target = path.join(feGameDir, req);
      if (!fs.existsSync(target)) {
        console.error(`[ARCH-ERROR] Game '${family}/${game.name}' missing frontend file: ${req}`);
        errors++;
      }
    }
  }
}

if (errors > 0) {
  console.error(`\n[MATAU][VERIFY] FAILED with ${errors} architecture violation(s). Fix before committing!`);
  process.exit(1);
} else {
  console.log("[MATAU][VERIFY] Architecture & line-limit check PASSED 100%.");
}
