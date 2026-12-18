"""Kiểm thử an toàn PushGit cho Piano Melody: không rò secret, không dính cấu hình dự án mẫu."""
import pathlib
import sys

ROOT = pathlib.Path(__file__).resolve().parent.parent

def read(rel):
    p = ROOT / rel
    return p.read_text(encoding="utf-8-sig") if p.exists() else ""

gitignore = read(".gitignore")
for needle in [".github_token", "pushgit_config.json", ".env", ".dev.vars"]:
    assert needle in gitignore, f".gitignore thiếu: {needle}"

for rel in ["PushGit.py", "PushGit_Cloudflare.py", "pushgit_auth.py", "run_pushgit.bat"]:
    text = read(rel)
    assert text, f"Thiếu file PushGit: {rel}"
    for bad in ["quanlythau", "quanly-hoso-thau", "quanly_hoso_thau", "Quản lý dữ liệu thầu"]:
        assert bad not in text, f"{rel} còn dấu vết dự án mẫu: {bad}"

# Domain đích đúng của dự án này
assert "hocpiano.ungdung.cloud" in read("wrangler.jsonc")
assert "hocpiano.ungdung.cloud" in read("PushGit.py")
assert "hocpiano.ungdung.cloud" in read("PushGit_Cloudflare.py")

# Token GitHub không được nằm trong bất kỳ file PushGit/cấu hình nào được commit
import re
for rel in ["PushGit.py", "PushGit_Cloudflare.py", "pushgit_auth.py", "wrangler.jsonc"]:
    text = read(rel)
    assert not re.search(r"ghp_[A-Za-z0-9]{20,}|github_pat_[A-Za-z0-9_]{20,}", text), f"{rel} chứa token GitHub dạng thô"

print("test-pushgit-security OK")
sys.exit(0)
