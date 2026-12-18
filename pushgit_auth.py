"""Git operations use argv and transient authentication, never credential URLs."""
import base64
import json
import os
import re
import subprocess
import time
from pathlib import Path
from urllib.parse import urlsplit, urlunsplit


def hidden_process_options():
    return {'creationflags': subprocess.CREATE_NO_WINDOW} if os.name == 'nt' else {}


def clean_git_url(url):
    parsed = urlsplit(url)
    if parsed.scheme != 'https' or parsed.hostname != 'github.com':
        raise ValueError('Expected an HTTPS GitHub repository URL.')
    if not re.fullmatch(r'/[A-Za-z0-9_.-]+/[A-Za-z0-9_.-]+(?:\.git)?', parsed.path):
        raise ValueError('Invalid GitHub owner or repository name.')
    return urlunsplit(('https', 'github.com', parsed.path, '', ''))


def git_environment(token=None):
    env = os.environ.copy()
    env['GIT_TERMINAL_PROMPT'] = '0'
    env['GCM_INTERACTIVE'] = 'never'
    if token:
        encoded = base64.b64encode(('x-access-token:' + token).encode()).decode()
        count = int(env.get('GIT_CONFIG_COUNT', '0'))
        env.update({'GIT_CONFIG_COUNT': str(count + 3),
                    f'GIT_CONFIG_KEY_{count}': 'http.extraheader',
                    f'GIT_CONFIG_VALUE_{count}': '',
                    f'GIT_CONFIG_KEY_{count + 1}': 'http.https://github.com/.extraheader',
                    f'GIT_CONFIG_VALUE_{count + 1}': 'Authorization: Basic ' + encoded,
                    f'GIT_CONFIG_KEY_{count + 2}': 'credential.helper',
                    f'GIT_CONFIG_VALUE_{count + 2}': ''})
    return env


def check_git_access(auth_url, cwd='.', token=None):
    result = subprocess.run(['git', 'ls-remote', clean_git_url(auth_url), 'HEAD'], cwd=cwd,
                            env=git_environment(token), capture_output=True, timeout=30,
                            **hidden_process_options())
    if result.returncode:
        raise RuntimeError('GitHub access check failed. Check the saved token and repository in CONFIG; interactive account selection is disabled.')


def project_deploy_commands(cwd='.'):
    manifest = Path(cwd) / 'package.json'
    scripts = json.loads(manifest.read_text(encoding='utf-8-sig')).get('scripts', {}) if manifest.exists() else {}
    if 'cf:build' in scripts and 'cf:deploy' in scripts:
        return 'npm run cf:build', 'npm run cf:deploy'
    return 'npm run build', 'npx wrangler deploy'


def run_git_workflow(mode, auth_url, token, owner, email, message, cwd, log, progress):
    url = clean_git_url(auth_url)
    check_git_access(url, cwd, token)
    task_env = git_environment(token)
    task_env['CI'] = 'true'

    def run(args, allowed=(0,)):
        env = task_env if args[0] == 'git' else {**os.environ, 'CI': 'true', 'GCM_INTERACTIVE': 'never', 'GIT_TERMINAL_PROMPT': '0'}
        label = ' '.join(args[:2]) if args[0] == 'git' else 'npm ' + ' '.join(args[2:])
        log('Starting: ' + label, None)
        if args[0] == 'git':
            result = subprocess.run(args, cwd=cwd, env=env, capture_output=True,
                                    text=True, encoding='utf-8', errors='replace', shell=False,
                                    stdin=subprocess.DEVNULL, **hidden_process_options())
        else:
            process = subprocess.Popen(args, cwd=cwd, env=env, stdout=subprocess.PIPE,
                                       stderr=subprocess.STDOUT, stdin=subprocess.DEVNULL,
                                       text=True, encoding='utf-8', errors='replace', shell=False,
                                       **hidden_process_options())
            for line in process.stdout:
                log(line.rstrip().replace(token, '[redacted]') if token else line.rstrip(), None)
            result = subprocess.CompletedProcess(args, process.wait(), '', '')
        for output in (result.stdout, result.stderr):
            if output.strip():
                log(output.replace(token, '[redacted]') if token else output, None)
        if result.returncode not in allowed:
            raise RuntimeError('Failed: ' + label + ' (exit ' + str(result.returncode) + '). See the preceding log for the error.')
        return result

    branch = run(['git', 'symbolic-ref', '--quiet', '--short', 'HEAD']).stdout.strip()
    if not branch:
        raise RuntimeError('Cannot push a detached HEAD. Select a branch first.')
    log('Current branch: ' + branch + '; push target: origin/' + branch, None)
    run(['git', 'config', 'user.email', email])
    run(['git', 'config', 'user.name', owner])
    if 'origin' not in run(['git', 'remote']).stdout.splitlines():
        run(['git', 'remote', 'add', 'origin', url])
    else:
        run(['git', 'remote', 'set-url', 'origin', url])
    run(['git', 'config', '--local', '--unset-all', 'http.extraheader'], (0, 5))
    progress(10)
    if mode == 'deploy':
        npm_cli = _npm_cli()
        run(['node', npm_cli, 'run', 'verify'])
    run(['git', 'add', '.'])
    if run(['git', 'diff', '--cached', '--quiet'], (0, 1)).returncode:
        run(['git', 'commit', '-m', message or 'Update ' + time.strftime('%Y-%m-%d %H:%M:%S')])
    run(['git', 'push', '-u', 'origin', 'HEAD:refs/heads/' + branch])
    progress(70)
    if mode == 'backup':
        tag = 'backup-v' + time.strftime('%Y%m%d_%H%M%S')
        run(['git', 'tag', '-a', tag, '-m', message or 'Backup snapshot'])
        run(['git', 'push', 'origin', tag])
    if mode == 'deploy':
        run(['node', _npm_cli(), 'run', 'cf:build'])
        run(['node', _npm_cli(), 'run', 'cf:deploy'])
    progress(100)


def _npm_cli():
    import shutil
    node = shutil.which('node')
    if node:
        candidate = Path(node).parent / 'node_modules/npm/bin/npm-cli.js'
        if candidate.exists():
            return str(candidate)
    raise RuntimeError('Cannot locate npm CLI next to Node.js.')
