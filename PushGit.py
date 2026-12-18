import os
import sys
import subprocess
from pushgit_auth import run_git_workflow, git_environment, hidden_process_options
from html import escape
import json
import time
import urllib.request

from PySide6.QtWidgets import (
    QApplication, QMainWindow, QWidget, QVBoxLayout, QHBoxLayout, 
    QPushButton, QLabel, QTextEdit, QFrame, QLineEdit, QDialog, QFormLayout,
    QMessageBox, QGraphicsDropShadowEffect, QProgressBar
)
from PySide6.QtCore import Qt, QThread, Signal, QSize
from PySide6.QtGui import QFont, QColor, QIcon, QTextCursor

# Configuration
PROJECT_DIR = os.path.dirname(os.path.abspath(__file__))
CONFIG_FILE = os.path.join(PROJECT_DIR, "pushgit_config.json")
TOKEN_FILE = os.path.join(PROJECT_DIR, ".github_token")

# Apply to every child process, including Git launched by auxiliary commands.
os.environ['GCM_INTERACTIVE'] = 'never'
os.environ['GIT_TERMINAL_PROMPT'] = '0'

def command_environment(command):
    if command.strip().lower().startswith('git '):
        token = ''
        if os.path.exists(TOKEN_FILE):
            with open(TOKEN_FILE, encoding='utf-8-sig') as file:
                token = file.read().strip()
        return git_environment(token)
    return os.environ.copy()

def load_config():
    config = {"repo_owner": "", "repo_name": "", "repo_email": ""}
    if os.path.exists(CONFIG_FILE):
        try:
            with open(CONFIG_FILE, "r", encoding="utf-8-sig") as f:
                saved = json.load(f)
            if not isinstance(saved, dict):
                raise ValueError("Configuration must be a JSON object")
            for key in config:
                if key in saved and not isinstance(saved[key], str):
                    raise ValueError(f"{key} must be a string")
            config.update(saved)
        except (OSError, ValueError) as exc:
            raise ValueError(f"Cannot read configuration: {CONFIG_FILE}") from exc
    return config

def save_config(owner, name, email):
    with open(CONFIG_FILE, "w", encoding="utf-8") as f:
        json.dump({"repo_owner": owner, "repo_name": name, "repo_email": email}, f)

# Colors
COLOR_PRIMARY = "#0078d4"
COLOR_BG = "#f3f5f8"
COLOR_CARD = "#ffffff"
COLOR_TEXT_DARK = "#1a1c1e"
COLOR_TEXT_LIGHT = "#ffffff"
COLOR_SUCCESS = "#28a745"
COLOR_WARNING = "#ff9800"
COLOR_ERROR = "#d32f2f"
COLOR_CONSOLE_BG = "#1e1e1e"
COLOR_CONSOLE_FG = "#d4d4d4"

STYLE_MAIN = f"""
QMainWindow {{ background-color: {COLOR_BG}; }}
QWidget {{ font-family: 'Segoe UI', sans-serif; }}
QFrame#Header {{ background: qlineargradient(x1:0, y1:0, x2:1, y2:0, stop:0 #0078d4, stop:1 #00bcf2); }}
QLabel#Title {{ color: {COLOR_TEXT_LIGHT}; font-size: 20px; font-weight: 800; }}
QLabel#SubTitle {{ color: rgba(255, 255, 255, 0.9); font-size: 12px; }}

QFrame#ContentCard {{ background-color: {COLOR_CARD}; border-radius: 12px; border: 1px solid #e1e4e8; }}
QFrame#InfoFrame {{ background-color: #f8fafc; border-radius: 8px; border: 1px solid #e2e8f0; }}

QLabel#InfoText {{ color: #475569; font-size: 13px; font-weight: 500; }}
QLabel#InfoValue {{ color: #0f172a; font-size: 13px; font-weight: 700; }}

QPushButton {{ 
    border-radius: 8px; 
    padding: 10px 16px; 
    font-weight: 700;
    font-size: 11px;
    min-width: 120px;
}}
QPushButton:focus {{ outline: none; }}

QPushButton#BtnStatus {{ background-color: #e0f2fe; color: #0369a1; border: 1px solid #bae6fd; }}
QPushButton#BtnStatus:hover {{ background-color: #bae6fd; }}

QPushButton#BtnDev {{ background-color: #fef08a; color: #854d0e; border: 1px solid #fde047; }}
QPushButton#BtnDev:hover {{ background-color: #fde047; }}

QPushButton#BtnBuild {{ background-color: #dcfce7; color: #15803d; border: 1px solid #bbf7d0; }}
QPushButton#BtnBuild:hover {{ background-color: #bbf7d0; }}

QPushButton#BtnDeploy {{ background-color: {COLOR_PRIMARY}; color: white; border: none; font-size: 11px; font-weight: 700; }}
QPushButton#BtnDeploy:hover {{ background-color: #005a9e; }}

QPushButton#BtnPages {{ background-color: #0284c7; color: white; border: none; font-size: 11px; font-weight: 700; }}
QPushButton#BtnPages:hover {{ background-color: #0369a1; }}

QPushButton#BtnWorker {{ background-color: #7c3aed; color: white; border: none; font-size: 11px; font-weight: 700; }}
QPushButton#BtnWorker:hover {{ background-color: #6d28d9; }}

QPushButton#BtnFullDeploy {{ background-color: #ea580c; color: white; border: none; font-size: 12px; font-weight: 800; }}
QPushButton#BtnFullDeploy:hover {{ background-color: #c2410c; }}

QPushButton#BtnPull {{ background-color: #ecfdf5; color: #065f46; border: 1px solid #a7f3d0; }}
QPushButton#BtnPull:hover {{ background-color: #a7f3d0; }}

QPushButton#BtnLogs {{ background-color: #f5f3ff; color: #5b21b6; border: 1px solid #ddd6fe; }}
QPushButton#BtnLogs:hover {{ background-color: #ddd6fe; }}

QPushButton#BtnBkLocal {{ background-color: #fff7ed; color: #c2410c; border: 1px solid #fed7aa; }}
QPushButton#BtnBkLocal:hover {{ background-color: #fed7aa; }}

QPushButton#BtnBkGit {{ background-color: #f0fdf4; color: #15803d; border: 1px solid #bbf7d0; }}
QPushButton#BtnBkGit:hover {{ background-color: #bbf7d0; }}

QPushButton#BtnAuth {{ background-color: #f8fafc; color: #475569; border: 1px solid #e2e8f0; }}
QPushButton#BtnAuth:hover {{ background-color: #e2e8f0; }}

QTextEdit {{ background-color: #1e1e1e; color: #d4d4d4; border-radius: 8px; font-family: 'Consolas', monospace; font-size: 11px; padding: 12px; }}
QProgressBar {{ border: none; background-color: #e5e7eb; height: 6px; border-radius: 3px; }}
QProgressBar::chunk {{ background-color: #0078d4; border-radius: 3px; }}
"""

class CMDWorker(QThread):
    output_signal = Signal(str, str) # text, color
    finished_signal = Signal(int)

    def __init__(self, command, parent=None):
        super().__init__(parent)
        self.command = command

    def run(self):
        try:
            process = subprocess.Popen(
                self.command, shell=True, cwd=PROJECT_DIR, env=command_environment(self.command),
                stdout=subprocess.PIPE, stderr=subprocess.STDOUT, 
                text=True, encoding='utf-8', errors='ignore', **hidden_process_options()
            )
            for line in process.stdout:
                if line:
                    self.output_signal.emit(line.strip(), None)
            process.wait()
            self.finished_signal.emit(process.returncode)
        except Exception as e:
            self.output_signal.emit(f"Error: {str(e)}", "#d32f2f")
            self.finished_signal.emit(-1)

class GitWorkflowWorker(QThread):
    log_signal = Signal(str, str)
    progress_signal = Signal(int)
    finished_signal = Signal(bool)

    def __init__(self, mode, token, auth_url, repo_owner, repo_name, repo_email, commit_msg=None, parent=None):
        super().__init__(parent)
        self.mode = mode
        self.token = token
        self.auth_url = auth_url
        self.repo_owner = repo_owner
        self.repo_name = repo_name
        self.repo_email = repo_email
        self.commit_msg = commit_msg

    def run(self):
        try:
            run_git_workflow(self.mode, self.auth_url, self.token, self.repo_owner,
                             self.repo_email, self.commit_msg, PROJECT_DIR,
                             self.log_signal.emit, self.progress_signal.emit)
        except Exception as exc:
            self.log_signal.emit(str(exc), "#dc2626")
            self.finished_signal.emit(False)
            return
        self.finished_signal.emit(True)

class GitHubStatusWorker(QThread):
    log_signal = Signal(str, str)
    finished_signal = Signal(bool)

    def __init__(self, repo_owner, repo_name, token, parent=None):
        super().__init__(parent)
        self.repo_owner = repo_owner
        self.repo_name = repo_name
        self.token = token

    def run(self):
        try:
            url = f"https://api.github.com/repos/{self.repo_owner}/{self.repo_name}/commits/main/check-runs"
            req = urllib.request.Request(url)
            req.add_header('Authorization', f'token {self.token}')
            req.add_header('Accept', 'application/vnd.github.v3+json')
            req.add_header('User-Agent', 'PianoMelody-PushGit')

            with urllib.request.urlopen(req, timeout=15) as response:
                data = json.loads(response.read().decode())
            checks = data.get('check_runs', [])
            if not checks:
                self.log_signal.emit("No active checks or deployment logs found for the latest commit.", COLOR_WARNING)
                self.finished_signal.emit(True)
                return

            self.log_signal.emit(f"--- Latest GitHub Status ({len(checks)} checks) ---", COLOR_SUCCESS)
            for check in checks:
                name = check.get('name', 'Unknown')
                status = check.get('status', 'unknown')
                conclusion = check.get('conclusion') or 'pending'
                color = COLOR_SUCCESS if conclusion == 'success' else (COLOR_WARNING if conclusion == 'pending' else COLOR_ERROR)
                self.log_signal.emit(f"● {name}: {conclusion.upper()} ({status})", color)
            self.finished_signal.emit(True)
        except Exception as exc:
            self.log_signal.emit(f"Failed to fetch logs: {str(exc)}", COLOR_ERROR)
            self.finished_signal.emit(False)

class ModernPushGit(QMainWindow):
    def __init__(self):
        super().__init__()
        # Load Config
        self.config = load_config()
        self.repo_owner = self.config["repo_owner"]
        self.repo_name = self.config["repo_name"]
        self.repo_email = self.config["repo_email"]
        
        self.setWindowTitle("Piano Melody — PushGit")
        self.setWindowIcon(QIcon(os.path.join(os.path.dirname(os.path.abspath(__file__)), "app_icon.ico")))
        self.setStyleSheet(STYLE_MAIN)
        self.setup_ui()

    def setup_ui(self):
        central = QWidget()
        self.setCentralWidget(central)
        layout = QVBoxLayout(central)
        layout.setContentsMargins(0, 0, 0, 0)
        layout.setSpacing(0)

        header = QFrame(); header.setObjectName("Header"); header.setFixedHeight(100)
        h_lay = QVBoxLayout(header); h_lay.setContentsMargins(30,0,30,0)
        t = QLabel("Piano Melody"); t.setObjectName("Title")
        st = QLabel("hocpiano.ungdung.cloud · Automated Build & Deployment Pipeline"); st.setObjectName("SubTitle")
        h_lay.addWidget(t); h_lay.addWidget(st)
        layout.addWidget(header)

        content = QWidget(); c_lay = QVBoxLayout(content); c_lay.setContentsMargins(30,30,30,30); c_lay.setSpacing(20)
        
        ws_card = QFrame(); ws_card.setObjectName("ContentCard")
        ws_lay = QVBoxLayout(ws_card); ws_lay.setContentsMargins(20,20,20,20); ws_lay.setSpacing(15)
        
        # Info Panel
        info_frame = QFrame()
        info_frame.setObjectName("InfoFrame")
        info_frame.setFixedHeight(50)
        info_lay = QHBoxLayout(info_frame)
        info_lay.setContentsMargins(15, 0, 15, 0)
        
        self.lbl_owner = QLabel()
        self.lbl_owner.setObjectName("InfoValue")
        self.lbl_repo = QLabel()
        self.lbl_repo.setObjectName("InfoValue")
        self.lbl_token = QLabel()
        
        info_lay.addWidget(QLabel("Tài khoản:", objectName="InfoText"))
        info_lay.addWidget(self.lbl_owner)
        info_lay.addSpacing(20)
        info_lay.addWidget(QLabel("Dự án Github:", objectName="InfoText"))
        info_lay.addWidget(self.lbl_repo)
        info_lay.addSpacing(20)
        info_lay.addWidget(QLabel("Tệp chờ Push:", objectName="InfoText"))
        self.lbl_changes = QLabel()
        self.lbl_changes.setObjectName("InfoValue")
        info_lay.addWidget(self.lbl_changes)
        info_lay.addStretch()
        info_lay.addWidget(QLabel("Trạng thái:", objectName="InfoText"))
        info_lay.addWidget(self.lbl_token)
        
        self.refresh_info()
        self.check_changes()
        ws_lay.addWidget(info_frame)
        
        # New: Commit Message Input
        commit_box = QHBoxLayout(); commit_box.setSpacing(10)
        self.inp_commit = QLineEdit()
        self.inp_commit.setPlaceholderText("Nhập ghi chú thay đổi (Commit message)...")
        self.inp_commit.setFixedHeight(38)
        self.inp_commit.setStyleSheet(f"border: 1px solid #cbd5e1; border-radius: 6px; padding: 0 12px; font-size: 13px; color: #1e293b;")
        commit_box.addWidget(self.inp_commit)
        ws_lay.addLayout(commit_box)
        
        # Buttons Panel (3 rows)
        btn_box = QVBoxLayout(); btn_box.setSpacing(10)
        btn_row1 = QHBoxLayout(); btn_row1.setSpacing(10)
        btn_row2 = QHBoxLayout(); btn_row2.setSpacing(10)
        btn_row3 = QHBoxLayout(); btn_row3.setSpacing(10)
        
        self.btn_status = QPushButton("🔍 STATUS")
        self.btn_status.setObjectName("BtnStatus")
        self.btn_status.setToolTip("Kiểm tra trạng thái Git cục bộ")
        
        self.btn_bk_local = QPushButton("💾 BACKUP LOCAL")
        self.btn_bk_local.setObjectName("BtnBkLocal")
        self.btn_bk_local.setToolTip("Tạo file nén ZIP sao lưu toàn bộ mã nguồn cục bộ")

        self.btn_bk_git = QPushButton("🌿 BACKUP GIT")
        self.btn_bk_git.setObjectName("BtnBkGit")
        self.btn_bk_git.setToolTip("Tạo snapshot và đẩy thẻ Backup Tag lên GitHub")

        self.btn_pull = QPushButton("🔄 SYNC")
        self.btn_pull.setObjectName("BtnPull")
        self.btn_pull.setToolTip("Tải bản cập nhật mới nhất từ GitHub")

        self.btn_auth = QPushButton("⚙️ CONFIG")
        self.btn_auth.setObjectName("BtnAuth")
        self.btn_auth.setToolTip("Cấu hình tài khoản Github")

        for b in [self.btn_status, self.btn_bk_local, self.btn_bk_git, self.btn_pull, self.btn_auth]: 
            btn_row1.addWidget(b)
            
        self.btn_dev = QPushButton("🚀 DEV (PM2)")
        self.btn_dev.setObjectName("BtnDev")
        self.btn_dev.setToolTip("Chạy hệ thống cục bộ qua PM2")
        
        self.btn_build = QPushButton("📦 BUILD CF")
        self.btn_build.setObjectName("BtnBuild")
        self.btn_build.setToolTip("Kiểm tra cấu hình Cloudflare Worker + Static Assets (npm run cf:build)")

        self.btn_pages = QPushButton("🚀 LOCAL RESTART")
        self.btn_pages.setObjectName("BtnPages")
        self.btn_pages.setToolTip("Restart server local qua PM2 (npm run pm2:restart)")

        self.btn_worker = QPushButton("⚡ DEPLOY CF")
        self.btn_worker.setObjectName("BtnWorker")
        self.btn_worker.setToolTip("Deploy lên Cloudflare Worker hocpiano.ungdung.cloud (npm run cf:deploy)")

        for b in [self.btn_dev, self.btn_build, self.btn_pages, self.btn_worker]: 
            btn_row2.addWidget(b)

        self.btn_logs = QPushButton("📋 LOGS")
        self.btn_logs.setObjectName("BtnLogs")
        self.btn_logs.setToolTip("Kiểm tra trạng thái Deploy trên GitHub")

        self.btn_deploy = QPushButton("☁️ PUSH GIT")
        self.btn_deploy.setObjectName("BtnDeploy")
        self.btn_deploy.setToolTip("Chỉ đẩy mã nguồn (Git commit & push) lên GitHub")

        self.btn_full_deploy = QPushButton("🔥 DEPLOY ALL (Git + Cloudflare)")
        self.btn_full_deploy.setObjectName("BtnFullDeploy")
        self.btn_full_deploy.setToolTip("Tự động quy trình toàn bộ: Kiểm tra ➔ Commit & Push GitHub ➔ Build & Deploy Cloudflare Worker")

        for b in [self.btn_logs, self.btn_deploy, self.btn_full_deploy]: 
            btn_row3.addWidget(b)
        
        btn_box.addLayout(btn_row1)
        btn_box.addLayout(btn_row2)
        btn_box.addLayout(btn_row3)
        
        self.btn_status.clicked.connect(lambda: self.run_simple_cmd("git status", "Status"))
        self.btn_bk_local.clicked.connect(self.start_local_backup)
        self.btn_bk_git.clicked.connect(self.start_git_backup)
        self.btn_dev.clicked.connect(lambda: self.run_simple_cmd("pm2 start ecosystem.config.js", "PM2 Dev Server"))
        self.btn_build.clicked.connect(lambda: self.run_simple_cmd("npm run cf:build", "Cloudflare Build"))
        self.btn_pages.clicked.connect(lambda: self.run_simple_cmd("npm run pm2:restart", "Local Restart (PM2)"))
        self.btn_worker.clicked.connect(lambda: self.run_simple_cmd("npm run cf:deploy", "Cloudflare Deploy"))
        self.btn_pull.clicked.connect(lambda: self.run_simple_cmd("git pull --ff-only", "Pull / Sync"))
        self.btn_logs.clicked.connect(self.check_github_status)
        self.btn_deploy.clicked.connect(self.start_deploy)
        self.btn_full_deploy.clicked.connect(self.start_full_deploy)
        self.btn_auth.clicked.connect(self.show_config)
        
        ws_lay.addLayout(btn_box)
        self.progress = QProgressBar(); self.progress.hide()
        ws_lay.addWidget(self.progress)
        c_lay.addWidget(ws_card)

        # Output Console
        self.console = QTextEdit(); self.console.setReadOnly(True)
        c_lay.addWidget(self.console)
        layout.addWidget(content)

        self.status = QLabel("  ● System Ready"); self.status.setFixedHeight(30)
        self.status.setStyleSheet("background: white; border-top: 1px solid #ddd; font-size: 11px;")
        layout.addWidget(self.status)
        
    def refresh_info(self):
        self.lbl_owner.setText(self.repo_owner)
        self.lbl_repo.setText(self.repo_name)
        has_token = os.path.exists(TOKEN_FILE)
        token_status = "Đã có Token ✓" if has_token else "Chưa có Token ⚠"
        token_color = COLOR_SUCCESS if has_token else COLOR_ERROR
        self.lbl_token.setText(token_status)
        self.lbl_token.setStyleSheet(f"color: {token_color}; font-weight: bold; font-size: 13px;")

    def check_changes(self):
        try:
            result = subprocess.run(["git", "status", "--porcelain"], cwd=PROJECT_DIR, env=git_environment(), capture_output=True, text=True, **hidden_process_options())
            if result.returncode == 0:
                lines = [line for line in result.stdout.splitlines() if line.strip()]
                count = len(lines)
                if count > 0:
                    self.lbl_changes.setText(f"{count} file(s) ⚠")
                    self.lbl_changes.setStyleSheet(f"color: {COLOR_WARNING}; font-weight: bold; font-size: 13px;")
                else:
                    self.lbl_changes.setText("0 (Sạch) ✓")
                    self.lbl_changes.setStyleSheet(f"color: {COLOR_SUCCESS}; font-weight: bold; font-size: 13px;")
            else:
                self.lbl_changes.setText("Lỗi Git")
        except (OSError, subprocess.SubprocessError):
             self.lbl_changes.setText("Không rõ")

    def log(self, text, color=None):
        ts = time.strftime("%H:%M:%S")
        log_dir = os.path.join(PROJECT_DIR, '.local-app')
        try:
            os.makedirs(log_dir, exist_ok=True)
            with open(os.path.join(log_dir, 'pushgit.log'), 'a', encoding='utf-8') as file:
                file.write(f'[{ts}] {text}\n')
        except OSError:
            pass
        safe_text = escape(text).replace('\n', '<br>')
        if color: self.console.append(f'<span style="color: {color}">[{ts}] {safe_text}</span>')
        else: self.console.append(f'[{ts}] {safe_text}')
        self.console.moveCursor(QTextCursor.End)

    def run_simple_cmd(self, cmd, title):
        if self.operation_running():
            return
        self.log(f"Starting {title}...", COLOR_PRIMARY)
        w = CMDWorker(cmd, self)
        self.cmd_worker = w
        w.output_signal.connect(self.log)
        def on_finished(c):
             self.log(f"--- {title} Finished ({c}) ---", COLOR_SUCCESS if c==0 else COLOR_ERROR)
             if title == "Status": self.check_changes()
        w.finished_signal.connect(on_finished)
        w.start()

    def show_config(self):
        d = QDialog(self)
        d.setWindowTitle("Cấu hình Dự án & Mã Token")
        d.setFixedSize(450, 260)
        d.setStyleSheet(self.styleSheet() + " QDialog { background: white; } QLabel { font-size: 13px; } QLineEdit { border: 1px solid #ccc; padding: 6px; border-radius: 4px; }")
        
        l = QFormLayout(d)
        l.setContentsMargins(20, 20, 20, 20)
        l.setSpacing(15)
        
        inp_owner = QLineEdit(self.repo_owner)
        inp_owner.setPlaceholderText("GitHub owner")
        
        inp_email = QLineEdit(self.repo_email)
        inp_email.setPlaceholderText("Git commit email")
        
        inp_repo = QLineEdit(self.repo_name)
        inp_repo.setPlaceholderText("Repository name")
        
        inp_token = QLineEdit()
        inp_token.setEchoMode(QLineEdit.Password)
        inp_token.setPlaceholderText("ghp_xxxxxxxxxxxxxxxxxxx")
        if os.path.exists(TOKEN_FILE):
             with open(TOKEN_FILE, "r") as f:
                 inp_token.setText(f.read().strip())
        
        l.addRow("Tài khoản (Owner):", inp_owner)
        l.addRow("Email Github:", inp_email)
        l.addRow("Tên dự án (Repo):", inp_repo)
        l.addRow("GitHub Token:", inp_token)
        
        btn_box = QHBoxLayout()
        btn_save = QPushButton("LƯU CẤU HÌNH VÀ ĐÓNG")
        btn_save.setObjectName("BtnDeploy") # Reuse blue button style
        btn_save.clicked.connect(d.accept)
        btn_box.addStretch()
        btn_box.addWidget(btn_save)
        
        l.addRow("", btn_box)
        
        if d.exec():
            # Save config
            self.repo_owner = inp_owner.text().strip()
            self.repo_name = inp_repo.text().strip()
            self.repo_email = inp_email.text().strip()
            save_config(self.repo_owner, self.repo_name, self.repo_email)
            
            # Save token
            token_val = inp_token.text().strip()
            if token_val:
                with open(TOKEN_FILE, "w") as f:
                    f.write(token_val)
                    
            self.refresh_info()
            self.log("Configurations & Token updated successfully.", COLOR_SUCCESS)

    def start_deploy(self):
        if self.operation_running():
            return
        if not all(value.strip() for value in (self.repo_owner, self.repo_name, self.repo_email)):
            self.log("Please configure repository owner, name and email via CONFIG.", COLOR_ERROR)
            return
        if not os.path.exists(TOKEN_FILE): 
            self.log("Error: Please set Auth token first via CONFIG.", COLOR_ERROR)
            return
            
        with open(TOKEN_FILE, "r") as f: 
            token = f.read().strip()
            
        if not token:
            self.log("Error: Token is empty.", COLOR_ERROR)
            return
        
        if QMessageBox.question(self, "Xác nhận Deploy", f"Bạn sắp đẩy mã nguồn lên dự án:\n{self.repo_owner}/{self.repo_name}\n\nXác nhận tiếp tục?") != QMessageBox.Yes: 
            return
        
        self.progress.show()
        self.progress.setValue(0)
        auth_url = f"https://github.com/{self.repo_owner}/{self.repo_name}.git"
        
        commit_msg = self.inp_commit.text().strip()
        self.worker = GitWorkflowWorker("push", token, auth_url, self.repo_owner, self.repo_name, self.repo_email, commit_msg, self)
        self.worker.log_signal.connect(self.log)
        self.worker.progress_signal.connect(self.progress.setValue)
        self.worker.finished_signal.connect(self.end_deploy)
        self.worker.start()

    def start_full_deploy(self):
        if self.operation_running():
            return
        if not all(value.strip() for value in (self.repo_owner, self.repo_name, self.repo_email)):
            self.log("Please configure repository owner, name and email via CONFIG.", COLOR_ERROR)
            return
        if not os.path.exists(TOKEN_FILE): 
            self.log("Error: Please set Auth token first via CONFIG.", COLOR_ERROR)
            return
            
        with open(TOKEN_FILE, "r") as f: 
            token = f.read().strip()
            
        if not token:
            self.log("Error: Token is empty.", COLOR_ERROR)
            return
        
        if QMessageBox.question(self, "Xác nhận FULL DEPLOY", f"Triển khai {self.repo_owner}/{self.repo_name}:\n1. Kiểm tra mã nguồn\n2. Commit và push nhánh hiện tại\n3. Build/kiểm tra cấu hình cho Cloudflare\n4. Deploy Worker + Static Assets lên hocpiano.ungdung.cloud và kiểm tra web/API\n\nXác nhận tiếp tục?") != QMessageBox.Yes:
            return
        
        self.progress.show()
        self.progress.setValue(0)
        auth_url = f"https://github.com/{self.repo_owner}/{self.repo_name}.git"
        
        commit_msg = self.inp_commit.text().strip()
        self.full_worker = GitWorkflowWorker("deploy", token, auth_url, self.repo_owner, self.repo_name, self.repo_email, commit_msg, self)
        self.full_worker.log_signal.connect(self.log)
        self.full_worker.progress_signal.connect(self.progress.setValue)
        self.full_worker.finished_signal.connect(self.end_full_deploy)
        self.full_worker.start()

    def operation_running(self):
        for name in ('worker', 'full_worker', 'bk_worker', 'cmd_worker', 'status_worker'):
            worker = getattr(self, name, None)
            if worker is not None and worker.isRunning():
                self.log('Một tác vụ đang chạy. Vui lòng chờ hoàn tất trước khi chạy tiếp.', COLOR_WARNING)
                return True
        return False

    def end_full_deploy(self, success):
        self.progress.hide()
        if success: 
             self.log("FULL DEPLOY THÀNH CÔNG: đã push GitHub, triển khai Cloudflare Worker và kiểm tra web.", COLOR_SUCCESS)
             self.inp_commit.clear()
             self.check_changes()
        else: 
             self.log("❌ FULL DEPLOYMENT THẤT BẠI. Vui lòng kiểm tra log lỗi ở trên.", COLOR_ERROR)

    def check_github_status(self):
        if self.operation_running():
            return
        if not all(value.strip() for value in (self.repo_owner, self.repo_name, self.repo_email)):
            self.log("Please configure repository owner, name and email via CONFIG.", COLOR_ERROR)
            return
        if not os.path.exists(TOKEN_FILE):
            self.log("Error: Token required for checking logs.", COLOR_ERROR)
            return
            
        with open(TOKEN_FILE, "r") as f:
            token = f.read().strip()
            
        self.log(f"Fetching latest status from GitHub...", COLOR_PRIMARY)
        self.status_worker = GitHubStatusWorker(self.repo_owner, self.repo_name, token, self)
        self.status_worker.log_signal.connect(self.log)
        self.status_worker.start()

    def end_deploy(self, success):
        self.progress.hide()
        if success: 
             self.log("DEPLOYMENT SUCCESSFUL", COLOR_SUCCESS)
             self.inp_commit.clear() # Clear msg on success
             self.check_changes() # Refresh file count to 0
        else: 
             self.log("DEPLOYMENT FAILED", COLOR_ERROR)

    def start_local_backup(self):
        self.log("Bắt đầu sao lưu cục bộ (Tạo file ZIP archive)...", COLOR_PRIMARY)
        self.run_simple_cmd("python backup_project.py", "Local Backup")

    def start_git_backup(self):
        if not all(value.strip() for value in (self.repo_owner, self.repo_name, self.repo_email)):
            self.log("Please configure repository owner, name and email via CONFIG.", COLOR_ERROR)
            return
        if not os.path.exists(TOKEN_FILE): 
            self.log("Error: Please set Auth token first via CONFIG.", COLOR_ERROR)
            return
            
        with open(TOKEN_FILE, "r") as f: 
            token = f.read().strip()
            
        if not token:
            self.log("Error: Token is empty.", COLOR_ERROR)
            return
        
        if QMessageBox.question(self, "Xác nhận Backup Git", f"Hệ thống sẽ tạo Snapshot Tag và đẩy bản sao lưu lên GitHub:\n{self.repo_owner}/{self.repo_name}\n\nXác nhận tiếp tục?") != QMessageBox.Yes: 
            return
        
        self.progress.show()
        self.progress.setValue(0)
        auth_url = f"https://github.com/{self.repo_owner}/{self.repo_name}.git"
        
        commit_msg = self.inp_commit.text().strip()
        self.bk_worker = GitWorkflowWorker("backup", token, auth_url, self.repo_owner, self.repo_name, self.repo_email, commit_msg, self)
        self.bk_worker.log_signal.connect(self.log)
        self.bk_worker.progress_signal.connect(self.progress.setValue)
        self.bk_worker.finished_signal.connect(self.end_git_backup)
        self.bk_worker.start()

    def end_git_backup(self, success):
        self.progress.hide()
        if success: 
             self.log("SAO LƯU GIT THÀNH CÔNG (Tag backup đã được đẩy lên GitHub)", COLOR_SUCCESS)
             self.inp_commit.clear()
             self.check_changes()
        else: 
             self.log("SAO LƯU GIT THẤT BẠI", COLOR_ERROR)

if __name__ == "__main__":
    os.chdir(PROJECT_DIR)
    app = QApplication(sys.argv)
    w = ModernPushGit()
    w.log("Running: " + os.path.abspath(__file__))
    w.log("Git authentication: project token; interactive account selection disabled.")
    w.showMaximized()
    sys.exit(app.exec())
