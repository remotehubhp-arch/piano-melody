#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
=============================================================================
  PUSHGIT CLOUDFLARE CONTROL CENTER
  Universal Automated Build, Cloudflare Deployment & Git Pipeline Manager
=============================================================================
"""

import os
import sys
import subprocess
import json
import time
import zipfile
import urllib.request
from pathlib import Path
from pushgit_auth import run_git_workflow

from PySide6.QtWidgets import (
    QApplication, QMainWindow, QWidget, QVBoxLayout, QHBoxLayout, 
    QPushButton, QLabel, QTextEdit, QFrame, QLineEdit, QDialog, QFormLayout,
    QMessageBox, QGraphicsDropShadowEffect, QProgressBar, QFileDialog
)
from PySide6.QtCore import Qt, QThread, Signal, QSize
from PySide6.QtGui import QFont, QColor, QIcon, QTextCursor

# File Constants
CONFIG_FILE = "pushgit_config.json"
TOKEN_FILE = ".github_token"
CF_CRED_FILE = "cloudflare_credentials.json"

def load_config(base_dir=None):
    base_dir = base_dir or str(Path(__file__).resolve().parent)
    cfg_path = os.path.join(base_dir, CONFIG_FILE)
    config = {
        "repo_owner": "",
        "repo_name": "",
        "repo_email": "",
        "project_name": os.path.basename(os.path.abspath(base_dir)),
        "cf_account_id": "",
        "cf_api_token": ""
    }
    if os.path.exists(cfg_path):
        try:
            with open(cfg_path, "r", encoding="utf-8-sig") as f:
                saved = json.load(f)
            if not isinstance(saved, dict):
                raise ValueError("Configuration must be a JSON object")
            for key in config:
                if key in saved and not isinstance(saved[key], str):
                    raise ValueError(f"{key} must be a string")
            config.update(saved)
        except (OSError, ValueError) as exc:
            raise ValueError(f"Cannot read configuration: {cfg_path}") from exc
    return config

def save_config(base_dir, data):
    cfg_path = os.path.join(base_dir, CONFIG_FILE)
    with open(cfg_path, "w", encoding="utf-8") as f:
        json.dump(data, f, indent=2, ensure_ascii=False)

# Modern Cloudflare Ocean / Emerald Design System
COLOR_PRIMARY = "#0284c7"       # Cloudflare / Ocean Sky
COLOR_PRIMARY_DARK = "#0f172a"  # Dark Slate
COLOR_BG = "#f8fafc"
COLOR_CARD = "#ffffff"
COLOR_TEXT_DARK = "#0f172a"
COLOR_TEXT_LIGHT = "#ffffff"
COLOR_SUCCESS = "#16a34a"
COLOR_WARNING = "#d97706"
COLOR_ERROR = "#dc2626"
COLOR_CONSOLE_BG = "#0f172a"
COLOR_CONSOLE_FG = "#e2e8f0"

STYLE_MAIN = f"""
QMainWindow {{ background-color: {COLOR_BG}; }}
QWidget {{ font-family: 'Segoe UI', system-ui, sans-serif; }}
QFrame#Header {{ background: qlineargradient(x1:0, y1:0, x2:1, y2:0, stop:0 #0f172a, stop:0.6 #0369a1, stop:1 #f97316); }}
QLabel#Title {{ color: {COLOR_TEXT_LIGHT}; font-size: 20px; font-weight: 800; }}
QLabel#SubTitle {{ color: rgba(255, 255, 255, 0.9); font-size: 12px; }}

QFrame#ContentCard {{ background-color: {COLOR_CARD}; border-radius: 14px; border: 1px solid #e2e8f0; }}
QFrame#InfoFrame {{ background-color: #f1f5f9; border-radius: 10px; border: 1px solid #cbd5e1; }}

QLabel#InfoText {{ color: #64748b; font-size: 13px; font-weight: 600; }}
QLabel#InfoValue {{ color: #0f172a; font-size: 13px; font-weight: 700; }}

QPushButton {{ 
    border-radius: 8px; 
    padding: 10px 14px; 
    font-weight: 700;
    font-size: 11px;
    min-width: 110px;
}}
QPushButton:focus {{ outline: none; }}

QPushButton#BtnStatus {{ background-color: #e0f2fe; color: #0369a1; border: 1px solid #bae6fd; }}
QPushButton#BtnStatus:hover {{ background-color: #bae6fd; }}

QPushButton#BtnDev {{ background-color: #fef3c7; color: #92400e; border: 1px solid #fde68a; }}
QPushButton#BtnDev:hover {{ background-color: #fde68a; }}

QPushButton#BtnBuild {{ background-color: #dcfce7; color: #15803d; border: 1px solid #bbf7d0; }}
QPushButton#BtnBuild:hover {{ background-color: #bbf7d0; }}

QPushButton#BtnDeploy {{ background-color: #0284c7; color: white; border: none; font-size: 11px; font-weight: 700; }}
QPushButton#BtnDeploy:hover {{ background-color: #0369a1; }}

QPushButton#BtnWorker {{ background-color: #f97316; color: white; border: none; font-size: 11px; font-weight: 700; }}
QPushButton#BtnWorker:hover {{ background-color: #ea580c; }}

QPushButton#BtnFullDeploy {{ background-color: #059669; color: white; border: none; font-size: 12px; font-weight: 800; }}
QPushButton#BtnFullDeploy:hover {{ background-color: #047857; }}

QPushButton#BtnPull {{ background-color: #ecfdf5; color: #065f46; border: 1px solid #a7f3d0; }}
QPushButton#BtnPull:hover {{ background-color: #a7f3d0; }}

QPushButton#BtnLogs {{ background-color: #f5f3ff; color: #5b21b6; border: 1px solid #ddd6fe; }}
QPushButton#BtnLogs:hover {{ background-color: #ddd6fe; }}

QPushButton#BtnBkLocal {{ background-color: #fff7ed; color: #c2410c; border: 1px solid #fed7aa; }}
QPushButton#BtnBkLocal:hover {{ background-color: #fed7aa; }}

QPushButton#BtnBkGit {{ background-color: #f0fdf4; color: #15803d; border: 1px solid #bbf7d0; }}
QPushButton#BtnBkGit:hover {{ background-color: #bbf7d0; }}

QPushButton#BtnAuth {{ background-color: #f8fafc; color: #475569; border: 1px solid #cbd5e1; }}
QPushButton#BtnAuth:hover {{ background-color: #e2e8f0; }}

QTextEdit {{ background-color: {COLOR_CONSOLE_BG}; color: {COLOR_CONSOLE_FG}; border-radius: 10px; font-family: 'Consolas', 'Courier New', monospace; font-size: 11px; padding: 12px; border: 1px solid #334155; }}
QProgressBar {{ border: none; background-color: #e2e8f0; height: 6px; border-radius: 3px; }}
QProgressBar::chunk {{ background-color: #0284c7; border-radius: 3px; }}
"""

class CMDWorker(QThread):
    output_signal = Signal(str, str) # text, color
    finished_signal = Signal(int)

    def __init__(self, command, cwd=".", parent=None):
        super().__init__(parent)
        self.command = command
        self.cwd = cwd

    def run(self):
        try:
            process = subprocess.Popen(
                self.command, shell=True, cwd=self.cwd,
                stdout=subprocess.PIPE, stderr=subprocess.STDOUT, 
                text=True, encoding='utf-8', errors='ignore'
            )
            for line in process.stdout:
                if line:
                    self.output_signal.emit(line.strip(), None)
            process.wait()
            self.finished_signal.emit(process.returncode)
        except Exception as e:
            self.output_signal.emit(f"Lỗi: {str(e)}", "#dc2626")
            self.finished_signal.emit(-1)

class DeployWorker(QThread):
    log_signal = Signal(str, str)
    progress_signal = Signal(int)
    finished_signal = Signal(bool)

    def __init__(self, token, auth_url, repo_owner, repo_name, repo_email, commit_msg=None, cwd=".", parent=None):
        super().__init__(parent)
        self.token = token
        self.auth_url = auth_url
        self.repo_owner = repo_owner
        self.repo_name = repo_name
        self.repo_email = repo_email
        self.commit_msg = commit_msg
        self.cwd = cwd

    def run(self):
        try:
            run_git_workflow("push", self.auth_url, self.token, self.repo_owner,
                             self.repo_email, self.commit_msg, self.cwd,
                             self.log_signal.emit, self.progress_signal.emit)
        except Exception as exc:
            self.log_signal.emit(str(exc), "#dc2626")
            self.finished_signal.emit(False)
            return
        self.finished_signal.emit(True)

class FullDeployWorker(QThread):
    log_signal = Signal(str, str)
    progress_signal = Signal(int)
    finished_signal = Signal(bool)

    def __init__(self, token, auth_url, repo_owner, repo_name, repo_email, commit_msg=None, cwd=".", parent=None):
        super().__init__(parent)
        self.token = token
        self.auth_url = auth_url
        self.repo_owner = repo_owner
        self.repo_name = repo_name
        self.repo_email = repo_email
        self.commit_msg = commit_msg
        self.cwd = cwd

    def run(self):
        try:
            run_git_workflow("deploy", self.auth_url, self.token, self.repo_owner,
                             self.repo_email, self.commit_msg, self.cwd,
                             self.log_signal.emit, self.progress_signal.emit)
        except Exception as exc:
            self.log_signal.emit(str(exc), "#dc2626")
            self.finished_signal.emit(False)
            return
        self.finished_signal.emit(True)

class GitBackupWorker(QThread):
    log_signal = Signal(str, str)
    progress_signal = Signal(int)
    finished_signal = Signal(bool)

    def __init__(self, token, auth_url, repo_owner, repo_name, repo_email, commit_msg=None, cwd=".", parent=None):
        super().__init__(parent)
        self.token = token
        self.auth_url = auth_url
        self.repo_owner = repo_owner
        self.repo_name = repo_name
        self.repo_email = repo_email
        self.commit_msg = commit_msg
        self.cwd = cwd

    def run(self):
        try:
            run_git_workflow("backup", self.auth_url, self.token, self.repo_owner,
                             self.repo_email, self.commit_msg, self.cwd,
                             self.log_signal.emit, self.progress_signal.emit)
        except Exception as exc:
            self.log_signal.emit(str(exc), "#dc2626")
            self.finished_signal.emit(False)
            return
        self.finished_signal.emit(True)

class PushGitCloudflareApp(QMainWindow):
    def __init__(self, initial_dir=None):
        super().__init__()
        self.current_project_dir = os.path.abspath(initial_dir or Path(__file__).resolve().parent)
        self.config = load_config(self.current_project_dir)
        
        self.repo_owner = self.config["repo_owner"]
        self.repo_name = self.config["repo_name"]
        self.repo_email = self.config["repo_email"]
        self.project_name = self.config.get("project_name", os.path.basename(self.current_project_dir))
        
        self.setWindowTitle("Piano Melody — PushGit")
        self.setWindowIcon(QIcon(str(Path(__file__).resolve().parent / "app_icon.ico")))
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
        self.title_label = QLabel("Piano Melody"); self.title_label.setObjectName("Title")
        self.subtitle_label = QLabel("PushGit · hocpiano.ungdung.cloud · Cloudflare Workers + D1 + R2"); self.subtitle_label.setObjectName("SubTitle")
        h_lay.addWidget(self.title_label); h_lay.addWidget(self.subtitle_label)
        layout.addWidget(header)

        content = QWidget(); c_lay = QVBoxLayout(content); c_lay.setContentsMargins(30,24,30,24); c_lay.setSpacing(16)
        
        ws_card = QFrame(); ws_card.setObjectName("ContentCard")
        ws_lay = QVBoxLayout(ws_card); ws_lay.setContentsMargins(20,20,20,20); ws_lay.setSpacing(14)
        
        # Info & Working Directory Panel
        info_frame = QFrame()
        info_frame.setObjectName("InfoFrame")
        info_frame.setFixedHeight(50)
        info_lay = QHBoxLayout(info_frame)
        info_lay.setContentsMargins(15, 0, 15, 0)
        
        self.lbl_owner = QLabel(self.repo_owner, objectName="InfoValue")
        self.lbl_repo = QLabel(self.repo_name, objectName="InfoValue")
        self.lbl_token = QLabel()
        self.lbl_changes = QLabel("", objectName="InfoValue")
        
        info_lay.addWidget(QLabel("Tài khoản:", objectName="InfoText"))
        info_lay.addWidget(self.lbl_owner)
        info_lay.addSpacing(20)
        info_lay.addWidget(QLabel("Dự án GitHub:", objectName="InfoText"))
        info_lay.addWidget(self.lbl_repo)
        info_lay.addSpacing(20)
        info_lay.addWidget(QLabel("Tệp chờ Push:", objectName="InfoText"))
        info_lay.addWidget(self.lbl_changes)
        info_lay.addStretch()
        info_lay.addWidget(QLabel("Trạng thái:", objectName="InfoText"))
        info_lay.addWidget(self.lbl_token)
        
        ws_lay.addWidget(info_frame)

        # Working Directory Selector
        dir_box = QHBoxLayout(); dir_box.setSpacing(8)
        self.lbl_dir_label = QLabel("📁 Thư mục dự án:", objectName="InfoText")
        self.inp_dir = QLineEdit(self.current_project_dir)
        self.inp_dir.setReadOnly(True)
        self.inp_dir.setStyleSheet("background: #f8fafc; border: 1px solid #cbd5e1; border-radius: 6px; padding: 4px 10px; font-size: 11px; color: #334155;")
        self.btn_change_dir = QPushButton("Đổi thư mục...")
        self.btn_change_dir.setStyleSheet("background: #e2e8f0; color: #1e293b; border: 1px solid #cbd5e1; padding: 6px 12px; font-size: 11px; font-weight: bold; border-radius: 6px;")
        self.btn_change_dir.clicked.connect(self.select_working_dir)
        
        dir_box.addWidget(self.lbl_dir_label)
        dir_box.addWidget(self.inp_dir)
        dir_box.addWidget(self.btn_change_dir)
        ws_lay.addLayout(dir_box)
        
        # Commit Message Input
        commit_box = QHBoxLayout(); commit_box.setSpacing(10)
        self.inp_commit = QLineEdit()
        self.inp_commit.setPlaceholderText("Nhập ghi chú thay đổi (Commit message)...")
        self.inp_commit.setFixedHeight(38)
        self.inp_commit.setStyleSheet(f"border: 1px solid #cbd5e1; border-radius: 8px; padding: 0 12px; font-size: 13px; color: #0f172a; background: white;")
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
        self.btn_bk_local.setToolTip("Tạo file nén ZIP sao lưu toàn bộ mã nguồn dự án")

        self.btn_bk_git = QPushButton("🌿 BACKUP GIT")
        self.btn_bk_git.setObjectName("BtnBkGit")
        self.btn_bk_git.setToolTip("Tạo snapshot và đẩy thẻ Backup Tag lên GitHub")

        self.btn_pull = QPushButton("🔄 SYNC / PULL")
        self.btn_pull.setObjectName("BtnPull")
        self.btn_pull.setToolTip("Tải bản cập nhật mới nhất từ GitHub")

        self.btn_auth = QPushButton("⚙️ CONFIG")
        self.btn_auth.setObjectName("BtnAuth")
        self.btn_auth.setToolTip("Cấu hình tài khoản GitHub & Cloudflare Credentials")

        for b in [self.btn_status, self.btn_bk_local, self.btn_bk_git, self.btn_pull, self.btn_auth]: 
            btn_row1.addWidget(b)
            
        self.btn_dev = QPushButton("🚀 DEV SERVER")
        self.btn_dev.setObjectName("BtnDev")
        self.btn_dev.setToolTip("Chạy server phát triển cục bộ (npm run dev)")
        
        self.btn_build = QPushButton("📦 BUILD FRONTEND")
        self.btn_build.setObjectName("BtnBuild")
        self.btn_build.setToolTip("Kiểm tra cấu hình Cloudflare Worker + Static Assets (npm run cf:build)")

        self.btn_worker = QPushButton("⚡ DEPLOY CLOUDFLARE")
        self.btn_worker.setObjectName("BtnWorker")
        self.btn_worker.setToolTip("Deploy All lên hocpiano.ungdung.cloud: verify → commit/push GitHub → cf:build → cf:deploy → smoke test")

        for b in [self.btn_dev, self.btn_build, self.btn_worker]: 
            btn_row2.addWidget(b)

        self.btn_logs = QPushButton("📋 LOGS")
        self.btn_logs.setObjectName("BtnLogs")
        self.btn_logs.setToolTip("Kiểm tra trạng thái Deploy trên GitHub")

        self.btn_deploy = QPushButton("☁️ PUSH GIT")
        self.btn_deploy.setObjectName("BtnDeploy")
        self.btn_deploy.setToolTip("Chỉ đẩy mã nguồn (Git commit & push) lên GitHub")

        self.btn_full_deploy = QPushButton("🔥 DEPLOY ALL (Build + Cloudflare + Git)")
        self.btn_full_deploy.setObjectName("BtnFullDeploy")
        self.btn_full_deploy.setToolTip("Một nút Deploy All: Kiểm tra mã nguồn ➔ Commit & Push GitHub ➔ Build ➔ Deploy Cloudflare hocpiano.ungdung.cloud ➔ Kiểm tra website")

        for b in [self.btn_logs, self.btn_deploy, self.btn_full_deploy]: 
            btn_row3.addWidget(b)
        
        btn_box.addLayout(btn_row1)
        btn_box.addLayout(btn_row2)
        btn_box.addLayout(btn_row3)
        
        self.btn_status.clicked.connect(lambda: self.run_simple_cmd("git status", "Git Status"))
        self.btn_bk_local.clicked.connect(self.start_local_backup)
        self.btn_bk_git.clicked.connect(self.start_git_backup)
        self.btn_dev.clicked.connect(lambda: self.run_simple_cmd("npm run dev", "Dev Server"))
        self.btn_build.clicked.connect(lambda: self.run_simple_cmd("cmd.exe /c \"npm run cf:build\"", "Cloudflare Build"))
        self.btn_worker.clicked.connect(self.start_full_deploy)
        self.btn_pull.clicked.connect(lambda: self.run_simple_cmd("git pull origin main", "Pull / Sync"))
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

        self.status = QLabel("  ● PushGit Cloudflare System Ready"); self.status.setFixedHeight(30)
        self.status.setStyleSheet("background: white; border-top: 1px solid #e2e8f0; font-size: 11px; color: #0284c7; font-weight: bold;")
        layout.addWidget(self.status)
        
        self.refresh_info()
        self.check_changes()

    def select_working_dir(self):
        new_dir = QFileDialog.getExistingDirectory(self, "Chọn thư mục dự án", self.current_project_dir)
        if new_dir and os.path.exists(new_dir):
            self.current_project_dir = os.path.abspath(new_dir)
            self.inp_dir.setText(self.current_project_dir)
            self.config = load_config(self.current_project_dir)
            self.repo_owner = self.config["repo_owner"]
            self.repo_name = self.config["repo_name"]
            self.repo_email = self.config["repo_email"]
            self.project_name = self.config.get("project_name", os.path.basename(self.current_project_dir))
            self.setWindowTitle("Piano Melody — PushGit")
            self.refresh_info()
            self.check_changes()
            self.log(f"Đã chuyển sang dự án: {self.current_project_dir}", COLOR_SUCCESS)

    def refresh_info(self):
        self.lbl_owner.setText(self.repo_owner)
        self.lbl_repo.setText(self.repo_name)
        token_path = os.path.join(self.current_project_dir, TOKEN_FILE)
        has_token = os.path.exists(token_path)
        token_status = "Đã có Token ✓" if has_token else "Chưa có Token ⚠"
        token_color = COLOR_SUCCESS if has_token else COLOR_ERROR
        self.lbl_token.setText(token_status)
        self.lbl_token.setStyleSheet(f"color: {token_color}; font-weight: 700; font-size: 13px;")

    def check_changes(self):
        try:
            res = subprocess.run("git status -s", shell=True, cwd=self.current_project_dir, capture_output=True, text=True, encoding='utf-8', errors='ignore')
            lines = [l for l in res.stdout.splitlines() if l.strip()]
            count = len(lines)
            if count > 0:
                self.lbl_changes.setText(f"{count} tệp thay đổi")
                self.lbl_changes.setStyleSheet(f"color: {COLOR_WARNING}; font-weight: 700;")
            else:
                self.lbl_changes.setText("Sạch (Clean)")
                self.lbl_changes.setStyleSheet(f"color: {COLOR_SUCCESS}; font-weight: 700;")
        except:
            self.lbl_changes.setText("Không rõ")

    def log(self, text, color=None):
        cursor = self.console.textCursor()
        cursor.movePosition(QTextCursor.End)
        
        color_code = COLOR_CONSOLE_FG
        if color:
            color_code = color
        elif "Error" in text or "fatal:" in text or "Lỗi" in text or "THẤT BẠI" in text:
            color_code = "#f87171"
        elif "warning:" in text or "Warning" in text or "⚠️" in text:
            color_code = "#fbbf24"
        elif "SUCCESS" in text or "THÀNH CÔNG" in text or "✓" in text:
            color_code = "#4ade80"
            
        timestamp = time.strftime("[%H:%M:%S] ")
        formatted = f'<span style="color: #64748b;">{timestamp}</span><span style="color: {color_code};">{text}</span>'
        self.console.append(formatted)
        self.console.ensureCursorVisible()

    def run_simple_cmd(self, command, name):
        self.log(f"--- Đang thực thi: {name} ---", COLOR_PRIMARY)
        self.btn_status.setEnabled(False)
        self.cmd_worker = CMDWorker(command, cwd=self.current_project_dir, parent=self)
        self.cmd_worker.output_signal.connect(self.log)
        self.cmd_worker.finished_signal.connect(lambda code: self.cmd_finished(code, name))
        self.cmd_worker.start()

    def cmd_finished(self, return_code, name):
        self.btn_status.setEnabled(True)
        if return_code == 0:
            self.log(f"✓ {name} hoàn thành thành công.", COLOR_SUCCESS)
        else:
            self.log(f"✗ {name} kết thúc với mã lỗi: {return_code}", COLOR_ERROR)
        self.check_changes()

    def show_config(self):
        d = QDialog(self)
        d.setWindowTitle("Cấu hình GitHub & Cloudflare Repository")
        d.setFixedWidth(440)
        d.setStyleSheet(self.styleSheet() + " QDialog { background: white; } QLabel { font-size: 13px; } QLineEdit { border: 1px solid #cbd5e1; padding: 6px; border-radius: 6px; }")
        
        l = QFormLayout(d)
        l.setContentsMargins(20, 20, 20, 20)
        l.setSpacing(14)
        
        inp_proj = QLineEdit(self.project_name)
        inp_owner = QLineEdit(self.repo_owner)
        inp_email = QLineEdit(self.repo_email)
        inp_repo = QLineEdit(self.repo_name)
        
        token_path = os.path.join(self.current_project_dir, TOKEN_FILE)
        inp_token = QLineEdit()
        inp_token.setEchoMode(QLineEdit.Password)
        inp_token.setPlaceholderText("ghp_xxxxxxxxxxxxxxxxxxx")
        if os.path.exists(token_path):
             with open(token_path, "r", encoding="utf-8") as f:
                 inp_token.setText(f.read().strip())
        
        l.addRow("Tên dự án hiển thị:", inp_proj)
        l.addRow("Tài khoản (Owner):", inp_owner)
        l.addRow("Email GitHub:", inp_email)
        l.addRow("Tên dự án (Repo):", inp_repo)
        l.addRow("GitHub Token:", inp_token)
        
        btn_box = QHBoxLayout()
        btn_save = QPushButton("LƯU CẤU HÌNH VÀ ĐÓNG")
        btn_save.setObjectName("BtnDeploy")
        btn_save.clicked.connect(d.accept)
        btn_box.addStretch()
        btn_box.addWidget(btn_save)
        
        l.addRow("", btn_box)
        
        if d.exec():
            self.project_name = inp_proj.text().strip() or self.repo_name
            self.repo_owner = inp_owner.text().strip()
            self.repo_name = inp_repo.text().strip()
            self.repo_email = inp_email.text().strip()
            
            save_config(self.current_project_dir, {
                "project_name": self.project_name,
                "repo_owner": self.repo_owner,
                "repo_name": self.repo_name,
                "repo_email": self.repo_email
            })
            
            token_val = inp_token.text().strip()
            if token_val:
                with open(token_path, "w", encoding="utf-8") as f:
                    f.write(token_val)
                    
            self.setWindowTitle("Piano Melody — PushGit")
            self.refresh_info()
            self.log("Đã cập nhật cấu hình & Token thành công.", COLOR_SUCCESS)

    def start_deploy(self):
        if not all(value.strip() for value in (self.repo_owner, self.repo_name, self.repo_email)):
            self.log("Please configure repository owner, name and email via CONFIG.", COLOR_ERROR)
            return
        token_path = os.path.join(self.current_project_dir, TOKEN_FILE)
        if not os.path.exists(token_path): 
            self.log("Lỗi: Vui lòng thiết lập GitHub Token trước qua nút CONFIG.", COLOR_ERROR)
            return
            
        with open(token_path, "r", encoding="utf-8") as f: 
            token = f.read().strip()
            
        if not token:
            self.log("Lỗi: Token trống.", COLOR_ERROR)
            return
        
        if QMessageBox.question(self, "Xác nhận Push Git", f"Bạn sắp đẩy mã nguồn lên GitHub:\n{self.repo_owner}/{self.repo_name}\n\nXác nhận tiếp tục?") != QMessageBox.Yes: 
            return
        
        self.progress.show()
        self.progress.setValue(0)
        auth_url = f"https://github.com/{self.repo_owner}/{self.repo_name}.git"
        
        commit_msg = self.inp_commit.text().strip()
        self.worker = DeployWorker(token, auth_url, self.repo_owner, self.repo_name, self.repo_email, commit_msg, cwd=self.current_project_dir, parent=self)
        self.worker.log_signal.connect(self.log)
        self.worker.progress_signal.connect(self.progress.setValue)
        self.worker.finished_signal.connect(self.end_deploy)
        self.worker.start()

    def start_full_deploy(self):
        if not all(value.strip() for value in (self.repo_owner, self.repo_name, self.repo_email)):
            self.log("Please configure repository owner, name and email via CONFIG.", COLOR_ERROR)
            return
        token_path = os.path.join(self.current_project_dir, TOKEN_FILE)
        if not os.path.exists(token_path): 
            self.log("Lỗi: Vui lòng thiết lập GitHub Token trước qua nút CONFIG.", COLOR_ERROR)
            return
            
        with open(token_path, "r", encoding="utf-8") as f: 
            token = f.read().strip()
            
        if not token:
            self.log("Lỗi: Token trống.", COLOR_ERROR)
            return
        
        if QMessageBox.question(self, "Xác nhận DEPLOY ALL", f"Hệ thống sẽ thực hiện quy trình tự động:\n1. Build Frontend (React/Vite)\n2. Triển khai Cloudflare (Workers / Pages / D1 / R2)\n3. Commit & Push lên GitHub ({self.repo_owner}/{self.repo_name})\n\nXác nhận tiếp tục?") != QMessageBox.Yes: 
            return
        
        self.progress.show()
        self.progress.setValue(0)
        auth_url = f"https://github.com/{self.repo_owner}/{self.repo_name}.git"
        
        commit_msg = self.inp_commit.text().strip()
        self.full_worker = FullDeployWorker(token, auth_url, self.repo_owner, self.repo_name, self.repo_email, commit_msg, cwd=self.current_project_dir, parent=self)
        self.full_worker.log_signal.connect(self.log)
        self.full_worker.progress_signal.connect(self.progress.setValue)
        self.full_worker.finished_signal.connect(self.end_full_deploy)
        self.full_worker.start()

    def end_full_deploy(self, success):
        self.progress.hide()
        if success: 
             self.log("🎉 DEPLOY ALL THÀNH CÔNG! Đã cập nhật xong Cloudflare và GitHub.", COLOR_SUCCESS)
             self.inp_commit.clear()
             self.check_changes()
        else: 
             self.log("❌ DEPLOY ALL THẤT BẠI. Vui lòng kiểm tra log lỗi ở trên.", COLOR_ERROR)

    def check_github_status(self):
        if not all(value.strip() for value in (self.repo_owner, self.repo_name, self.repo_email)):
            self.log("Please configure repository owner, name and email via CONFIG.", COLOR_ERROR)
            return
        token_path = os.path.join(self.current_project_dir, TOKEN_FILE)
        if not os.path.exists(token_path):
            self.log("Lỗi: Cần Token GitHub để kiểm tra nhật ký.", COLOR_ERROR)
            return
            
        with open(token_path, "r", encoding="utf-8") as f:
            token = f.read().strip()
            
        self.log(f"Đang lấy trạng thái mới nhất từ GitHub ({self.repo_owner}/{self.repo_name})...", COLOR_PRIMARY)
        
        try:
            url = f"https://api.github.com/repos/{self.repo_owner}/{self.repo_name}/commits/main/check-runs"
            req = urllib.request.Request(url)
            req.add_header('Authorization', f'token {token}')
            req.add_header('Accept', 'application/vnd.github.v3+json')
            req.add_header('User-Agent', 'PushGit-Cloudflare-Control-Center')
            
            with urllib.request.urlopen(req) as response:
                data = json.loads(response.read().decode())
                checks = data.get('check_runs', [])
                if not checks:
                    self.log("Không có check-run hoặc deployment action nào đang chạy trên GitHub.", COLOR_WARNING)
                    return
                
                self.log(f"--- Trạng thái GitHub ({len(checks)} tác vụ) ---", COLOR_SUCCESS)
                for check in checks:
                    name = check.get('name', 'Unknown')
                    status = check.get('status', 'unknown')
                    conclusion = check.get('conclusion', 'pending')
                    
                    color = COLOR_SUCCESS if conclusion == 'success' else (COLOR_WARNING if conclusion == 'pending' else COLOR_ERROR)
                    status_text = f"● {name}: {conclusion.upper()} ({status})"
                    self.log(status_text, color)
                    
        except Exception as e:
            self.log(f"Không thể lấy trạng thái từ GitHub: {str(e)}", COLOR_ERROR)

    def end_deploy(self, success):
        self.progress.hide()
        if success: 
             self.log("ĐẨY MÃ NGUỒN LÊN GITHUB THÀNH CÔNG ✓", COLOR_SUCCESS)
             self.inp_commit.clear()
             self.check_changes()
        else: 
             self.log("ĐẨY MÃ NGUỒN THẤT BẠI ✗", COLOR_ERROR)

    def start_local_backup(self):
        self.log("Bắt đầu sao lưu cục bộ (Tạo file ZIP archive)...", COLOR_PRIMARY)
        
        ts = time.strftime('%Y%m%d_%H%M%S')
        proj_name = os.path.basename(self.current_project_dir)
        zip_filename = f"{proj_name}_backup_{ts}.zip"
        zip_path = os.path.join(self.current_project_dir, zip_filename)
        
        excluded_dirs = {'node_modules', '.git', 'dist', '.wrangler', '.next', '.open-next', '.local-app', 'scratch', '__pycache__', '.system_generated', 'backups'}
        
        try:
            with zipfile.ZipFile(zip_path, 'w', zipfile.ZIP_DEFLATED) as zipf:
                for root, dirs, files in os.walk(self.current_project_dir):
                    dirs[:] = [d for d in dirs if d not in excluded_dirs]
                    for file in files:
                        if file.endswith('.zip') or file == zip_filename or file.startswith('.env') or file in {TOKEN_FILE, CF_CRED_FILE, 'pushgit_config.json', '.worker-release.json'}:
                            continue
                        full_path = os.path.join(root, file)
                        rel_path = os.path.relpath(full_path, self.current_project_dir)
                        zipf.write(full_path, rel_path)
            
            size_mb = os.path.getsize(zip_path) / (1024 * 1024)
            self.log(f"✓ ĐÃ TẠO FILE SAO LƯU: {zip_filename} ({size_mb:.2f} MB)", COLOR_SUCCESS)
        except Exception as e:
            self.log(f"Lỗi khi tạo sao lưu ZIP: {str(e)}", COLOR_ERROR)

    def start_git_backup(self):
        if not all(value.strip() for value in (self.repo_owner, self.repo_name, self.repo_email)):
            self.log("Please configure repository owner, name and email via CONFIG.", COLOR_ERROR)
            return
        token_path = os.path.join(self.current_project_dir, TOKEN_FILE)
        if not os.path.exists(token_path): 
            self.log("Lỗi: Vui lòng thiết lập GitHub Token trước qua nút CONFIG.", COLOR_ERROR)
            return
            
        with open(token_path, "r", encoding="utf-8") as f: 
            token = f.read().strip()
            
        if not token:
            self.log("Lỗi: Token trống.", COLOR_ERROR)
            return
        
        if QMessageBox.question(self, "Xác nhận Backup Git", f"Hệ thống sẽ tạo Snapshot Tag và đẩy bản sao lưu lên GitHub:\n{self.repo_owner}/{self.repo_name}\n\nXác nhận tiếp tục?") != QMessageBox.Yes: 
            return
        
        self.progress.show()
        self.progress.setValue(0)
        auth_url = f"https://github.com/{self.repo_owner}/{self.repo_name}.git"
        
        commit_msg = self.inp_commit.text().strip()
        self.bk_worker = GitBackupWorker(token, auth_url, self.repo_owner, self.repo_name, self.repo_email, commit_msg, cwd=self.current_project_dir, parent=self)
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
    if sys.platform == "win32":
        import ctypes
        ctypes.windll.shell32.SetCurrentProcessExplicitAppUserModelID("UngDung.PianoMelody.PushGit")
    app = QApplication(sys.argv)
    app.setApplicationName("Piano Melody — PushGit")
    app.setWindowIcon(QIcon(str(Path(__file__).resolve().parent / "app_icon.ico")))
    initial_path = sys.argv[1] if len(sys.argv) > 1 else str(Path(__file__).resolve().parent)
    w = PushGitCloudflareApp(initial_path)
    w.showMaximized()
    sys.exit(app.exec())
