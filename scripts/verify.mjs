import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const root = process.cwd();
function walk(dir, ext) {
  const out = [];
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) out.push(...walk(p, ext));
    else if (p.endsWith(ext)) out.push(p);
  }
  return out;
}
let failed = false;
const jsFiles = [
  ...walk(path.join(root, "js"), ".js"),
  path.join(root, "worker", "src", "index.js"),
  path.join(root, "sw.js"),
];
for (const f of jsFiles) {
  const r = spawnSync(process.execPath, ["--check", f], { encoding: "utf8" });
  if (r.status !== 0) { console.error("Syntax lỗi:", f); console.error(r.stderr || r.stdout); failed = true; }
}
console.log(`Syntax OK: ${jsFiles.length} file JS`);

// Ràng buộc font: không weight 800/900 trong code app
const cssFiles = [...walk(path.join(root, "css"), ".css"), path.join(root, "index.html"), ...walk(path.join(root, "js"), ".js")];
for (const f of cssFiles) {
  const text = fs.readFileSync(f, "utf8");
  if (/font-weight:\s*(800|900)/.test(text)) { console.error("Dùng font-weight 800/900 bị cấm:", f); failed = true; }
}
// Không dùng alert()/confirm() gốc của trình duyệt
for (const f of walk(path.join(root, "js"), ".js")) {
  const text = fs.readFileSync(f, "utf8");
  if (/\balert\(|[^A-Za-z]confirm\(/.test(text)) { console.error("Dùng alert()/confirm() gốc:", f); failed = true; }
}
// File cấu hình bắt buộc cho Cloudflare
for (const rel of ["wrangler.jsonc", "index.html", "worker/src/index.js", "worker/schema.sql", "js/config.js"]) {
  if (!fs.existsSync(path.join(root, rel))) { console.error("Thiếu file:", rel); failed = true; }
}
const cfg = fs.readFileSync(path.join(root, "wrangler.jsonc"), "utf8");
if (cfg.includes("REPLACE_WITH_YOUR")) { console.error("wrangler.jsonc còn database_id mẫu"); failed = true; }
if (!cfg.includes("hocpiano.ungdung.cloud")) { console.error("wrangler.jsonc thiếu custom domain hocpiano.ungdung.cloud"); failed = true; }

if (failed) process.exit(1);
console.log("verify OK");
