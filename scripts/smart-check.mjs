import crypto from "node:crypto";
import { execSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, "..");
const cacheDir = path.join(rootDir, ".cache");
const cacheFile = path.join(cacheDir, "verified-state.json");

function hashTree(dir) {
  const hash = crypto.createHash("sha256");
  if (!fs.existsSync(dir)) return hash.digest("hex");
  const walk = (d) => {
    for (const entry of fs.readdirSync(d, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
      if (["node_modules", "dist", ".wrangler", ".cache"].includes(entry.name)) continue;
      const full = path.join(d, entry.name);
      if (entry.isDirectory()) walk(full);
      else if (/\.(ts|tsx|css|sql|json|mjs|html)$/.test(entry.name)) {
        hash.update(path.relative(rootDir, full));
        hash.update(fs.readFileSync(full));
      }
    }
  };
  walk(dir);
  return hash.digest("hex");
}

function readCache() {
  try {
    return JSON.parse(fs.readFileSync(cacheFile, "utf8"));
  } catch {
    return { backendTotal: "", frontendTotal: "", games: {} };
  }
}

const prev = readCache();
const contractsHash = hashTree(path.join(rootDir, "backend", "src", "contracts"));
const rngHash = fs.existsSync(path.join(rootDir, "backend", "src", "core", "fair-rng.ts"))
  ? crypto.createHash("sha256").update(fs.readFileSync(path.join(rootDir, "backend", "src", "core", "fair-rng.ts"))).digest("hex")
  : "";
const coreHash = hashTree(path.join(rootDir, "backend", "src", "core")) + contractsHash;
const backendTotal = hashTree(path.join(rootDir, "backend", "src"));
const frontendTotal = hashTree(path.join(rootDir, "frontend", "src"));

// 1. Sync contracts only if contracts changed
if (prev.contractsHash !== contractsHash) {
  execSync("node scripts/sync-contracts.mjs", { cwd: rootDir, stdio: "inherit" });
} else {
  console.log("[MATAU][CACHE] Contracts unchanged -> skipped sync.");
}

// 2. Architecture & line-limit check only if any src changed
if (prev.backendTotal !== backendTotal || prev.frontendTotal !== frontendTotal) {
  execSync("node scripts/verify-structure.mjs", { cwd: rootDir, stdio: "inherit" });
} else {
  console.log("[MATAU][CACHE] All files unchanged -> skipped verify, typecheck & tests (0 token/CPU wasted)!");
  process.exit(0);
}

// 3. Incremental Typecheck: only run backend/frontend tsc if that side changed
if (prev.backendTotal !== backendTotal) {
  execSync("npm --prefix backend run typecheck", { cwd: rootDir, stdio: "inherit" });
} else {
  console.log("[MATAU][CACHE] Backend unchanged -> skipped backend typecheck.");
}

if (prev.frontendTotal !== frontendTotal || prev.contractsHash !== contractsHash) {
  execSync("npm --prefix frontend run typecheck", { cwd: rootDir, stdio: "inherit" });
} else {
  console.log("[MATAU][CACHE] Frontend unchanged -> skipped frontend typecheck.");
}

// 4. Incremental Backend Tests: only re-run tests for core (if core changed) or modified games!
const nextGames = {};
const gamesRoot = path.join(rootDir, "backend", "src", "games");
const changedTestTargets = [];
const soloHash = hashTree(path.join(rootDir, "backend", "src", "solo-vault"))
  + hashTree(path.join(rootDir, "backend", "migrations")) + coreHash;
if (prev.soloHash !== soloHash) changedTestTargets.push("src/solo-vault");

if (fs.existsSync(gamesRoot)) {
  for (const fam of fs.readdirSync(gamesRoot, { withFileTypes: true })) {
    if (!fam.isDirectory() || fam.name.startsWith("_")) continue;
    const famDir = path.join(gamesRoot, fam.name);
    for (const g of fs.readdirSync(famDir, { withFileTypes: true })) {
      if (!g.isDirectory()) continue;
      const key = `${fam.name}/${g.name}`;
      const gHash = hashTree(path.join(famDir, g.name));
      nextGames[key] = gHash;
      if (prev.rngHash !== rngHash || prev.games?.[key] !== gHash) {
        changedTestTargets.push(`src/games/${key}`);
      }
    }
  }
}

if (prev.coreHash !== coreHash) {
  changedTestTargets.unshift("src/core");
}

if (changedTestTargets.length > 0) {
  console.log(`[MATAU][CACHE] Only testing modified target(s): ${changedTestTargets.join(", ")}`);
  execSync(`npm run test:quiet -- ${changedTestTargets.join(" ")}`, {
    cwd: path.join(rootDir, "backend"),
    stdio: "inherit",
  });
} else {
  console.log("[MATAU][CACHE] Backend core & all games unchanged -> skipped 600-match bot tests!");
}

fs.mkdirSync(cacheDir, { recursive: true });
fs.writeFileSync(
  cacheFile,
  JSON.stringify({ soloHash, contractsHash, rngHash, coreHash, backendTotal, frontendTotal, games: nextGames, updatedAt: new Date().toISOString() }, null, 2)
);
console.log("[MATAU][CACHE] Saved verified fingerprint.");
