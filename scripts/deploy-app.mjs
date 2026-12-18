import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const root = process.cwd();
const base = (process.env.DEPLOY_BASE_URL || "https://hocpiano.ungdung.cloud").replace(/\/$/, "");
const wranglerBin = path.join(root, "node_modules", "wrangler", "bin", "wrangler.js");
if (!fs.existsSync(wranglerBin)) throw new Error("Chưa cài wrangler — chạy: npm install");

function run(args, opts = {}) {
  const r = spawnSync(process.execPath, args, { cwd: root, stdio: "inherit", encoding: "utf8", ...opts });
  if (r.status !== 0) process.exit(r.status || 1);
  return r;
}

// 1) Verify mã nguồn trước khi deploy
const npmCli = process.env.npm_execpath || path.join(path.dirname(process.execPath), "node_modules", "npm", "bin", "npm-cli.js");
run([npmCli, "run", "verify"]);

// 2) Deploy Worker + Static Assets (+ D1/R2 bindings, custom domain) — giữ nguyên vars hiện tại
run([wranglerBin, "deploy", "--config", "wrangler.jsonc", "--keep-vars"]);

// 3) Smoke test website thật
async function smoke(url, expectStatus, mustInclude) {
  let lastErr = "";
  for (let i = 0; i < 6; i++) {
    try {
      const res = await fetch(url, { redirect: "manual", signal: AbortSignal.timeout(15000) });
      const text = await res.text();
      if (res.status === expectStatus && (!mustInclude || text.includes(mustInclude))) return text;
      lastErr = `${url} -> HTTP ${res.status}`;
    } catch (e) { lastErr = `${url} -> ${e.message}`; }
    await new Promise(r => setTimeout(r, 4000));
  }
  throw new Error("Smoke test thất bại: " + lastErr);
}
let usedBase = base;
try {
  await smoke(base + "/", 200, "Piano Melody");
} catch (e) {
  // DNS tên miền riêng có thể chưa lan tới resolver cục bộ; kiểm tra qua workers.dev cùng Worker.
  usedBase = "https://piano-melody.remotehubhp.workers.dev";
  console.warn("Smoke qua tên miền riêng lỗi (" + e.message + ") — thử lại qua " + usedBase);
  await smoke(usedBase + "/", 200, "Piano Melody");
}
const home = await smoke(usedBase + "/", 200, "Piano Melody");
const health = await smoke(usedBase + "/api/health", 200, "\"ok\":true");
const healthJson = JSON.parse(health);
if (!healthJson.d1) throw new Error("Smoke test: Worker chưa gắn D1 (binding DB).");
console.log(`Deploy OK: ${usedBase} · /api/health d1=${healthJson.d1} r2=${healthJson.r2} assets=${healthJson.assets}`);
