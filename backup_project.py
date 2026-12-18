"""Sao lưu local Piano Melody thành ZIP (loại thư mục nặng + file bí mật)."""
import os
import sys
import time
import zipfile

ROOT = os.path.dirname(os.path.abspath(__file__))
EXCLUDED_DIRS = {'node_modules', '.git', 'dist', '.wrangler', '.next', '.open-next',
                 '.local-app', 'scratch', '__pycache__', '.system_generated', 'backups'}
EXCLUDED_FILES = {'.github_token', 'pushgit_config.json', 'cloudflare_credentials.json',
                  '.worker-release.json'}

def main():
    try:
        sys.stdout.reconfigure(encoding='utf-8')
    except Exception:
        pass
    ts = time.strftime('%Y%m%d_%H%M%S')
    out_dir = os.path.join(ROOT, 'backups')
    os.makedirs(out_dir, exist_ok=True)
    zip_filename = f'piano-melody_backup_{ts}.zip'
    zip_path = os.path.join(out_dir, zip_filename)
    count = 0
    with zipfile.ZipFile(zip_path, 'w', zipfile.ZIP_DEFLATED) as zipf:
        for root, dirs, files in os.walk(ROOT):
            dirs[:] = [d for d in dirs if d not in EXCLUDED_DIRS]
            for file in files:
                if file.endswith('.zip') or file.startswith('.env') or file in EXCLUDED_FILES:
                    continue
                full = os.path.join(root, file)
                zipf.write(full, os.path.relpath(full, ROOT))
                count += 1
    size_mb = os.path.getsize(zip_path) / (1024 * 1024)
    print(f'Đã tạo {zip_filename} ({count} file, {size_mb:.2f} MB) tại {out_dir}')

if __name__ == '__main__':
    main()
