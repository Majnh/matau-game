import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, "..");
const srcDir = path.join(rootDir, "backend", "src", "contracts");
const dstDir = path.join(rootDir, "frontend", "src", "contracts");

const BANNER = `/**
 * [AUTO-SYNCED CONTRACT FILE — DO NOT EDIT DIRECTLY IN FRONTEND]
 * Source of truth: backend/src/contracts/
 * Run \`npm run sync\` from the repository root after modifying contracts.
 */\n\n`;

if (!fs.existsSync(srcDir)) {
  console.error("[MATAU][SYNC] Source contracts directory missing:", srcDir);
  process.exit(1);
}

fs.mkdirSync(dstDir, { recursive: true });
const files = fs.readdirSync(srcDir).filter((f) => f.endsWith(".ts"));

for (const file of files) {
  const content = fs.readFileSync(path.join(srcDir, file), "utf8");
  fs.writeFileSync(path.join(dstDir, file), BANNER + content, "utf8");
}

console.log(`[MATAU][SYNC] Synced ${files.length} contract file(s) from backend -> frontend.`);
