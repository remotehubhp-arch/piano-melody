import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

// Bản tĩnh + Worker: không cần build bundle như OpenNext.
// Bước này kiểm tra cấu hình Cloudflare và ghi dấu lần build để deploy-app đối chiếu.
const root = process.cwd();
const cfgText = fs.readFileSync(path.join(root, "wrangler.jsonc"), "utf8");
if (cfgText.includes("REPLACE_WITH_YOUR")) throw new Error("wrangler.jsonc còn database_id mẫu — hãy điền D1 database_id thật.");
for (const rel of ["index.html", "js/config.js", "worker/src/index.js"]) {
  if (!fs.existsSync(path.join(root, rel))) throw new Error("Thiếu file build: " + rel);
}
function git(args) {
  try { return execFileSync("git", args, { encoding: "utf8" }).trim(); } catch { return ""; }
}
const commit = git(["rev-parse", "HEAD"]) || "no-git";
const clean = !git(["status", "--porcelain", "--untracked-files=normal"]);
const manifest = {
  app: "piano-melody",
  domain: "hocpiano.ungdung.cloud",
  commit,
  clean,
  builtAt: new Date().toISOString(),
};
fs.writeFileSync(path.join(root, ".worker-release.json"), JSON.stringify(manifest, null, 2));
console.log("prepare-worker OK:", manifest);
