"""Release and GitHub Pages package verification for Escape Eleven."""
import gzip
import os
from pathlib import Path
import re
import subprocess
import sys

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / 'tools'))
import privacy  # noqa: E402

SITE = ROOT / 'site'
BUDGET_KB = 1500.0
ALLOWED_SITE_EXT = {
    '.html', '.css', '.js', '.json', '.woff2', '.txt', '.webp', '.mp3', '.mp4',
}
NEUTRAL_IDENT = 'Escape Eleven <maintainer' + '@example.invalid>'


def require(ok, reason):
    if not ok:
        raise SystemExit('Release-Prüfung fehlgeschlagen: ' + reason)


def check_site_files():
    require((SITE / 'index.html').is_file(), 'site/index.html fehlt')
    files = []
    total_bytes = 0
    for dirpath, dirnames, filenames in os.walk(SITE, followlinks=False):
        dp = Path(dirpath)
        for name in list(dirnames) + list(filenames):
            p = dp / name
            require(not p.is_symlink(), f'Symlink in site/ unzulässig: {p.relative_to(ROOT)}')
        for name in filenames:
            p = dp / name
            rel = p.relative_to(ROOT).as_posix()
            require(not name.startswith('.'), f'Versteckte Datei in site/: {rel}')
            require(p.suffix in ALLOWED_SITE_EXT, f'Unerlaubter Dateityp in site/: {rel}')
            files.append(p)
            total_bytes += p.stat().st_size

    # Verify all REVIEWED files exist and match exact SHA-256
    for rel, expected_hash in privacy.REVIEWED.items():
        p = ROOT / rel
        require(p.is_file(), f'Geprüfte Datei fehlt: {rel}')
        actual = privacy.digest(p.read_bytes())
        require(actual == expected_hash, f'Prüfsumme weicht ab: {rel}')

    # Ensure every binary media/font file in site/ is explicitly listed in REVIEWED
    for p in files:
        if p.suffix in {'.webp', '.mp3', '.mp4', '.woff2'}:
            rel = p.relative_to(ROOT).as_posix()
            require(rel in privacy.REVIEWED, f'Ungeprüfte Mediendatei in site/: {rel}')

    return files, total_bytes


def check_standalone_and_security(files):
    index_html = (SITE / 'index.html').read_text(encoding='utf-8')
    require('name="referrer" content="no-referrer"' in index_html, 'Referrer-Policy fehlt')
    require("default-src 'self'" in index_html, 'CSP default-src fehlt')
    require("connect-src 'none'" in index_html, 'CSP connect-src fehlt')

    ext_url_re = re.compile(r'https?://', re.IGNORECASE)
    abs_path_re = re.compile(r'''(?:href|src)\s*=\s*["']/(?!/)''')
    for p in files:
        if p.suffix not in {'.html', '.css', '.js', '.json'}:
            continue
        rel = p.relative_to(ROOT).as_posix()
        text = p.read_text(encoding='utf-8')
        require(not ext_url_re.search(text), f'Externe URL in {rel}')
        if p.suffix == '.html':
            require(not abs_path_re.search(text), f'Absoluter Pfad in {rel}')


def check_service_worker():
    sw_text = (SITE / 'sw.js').read_text(encoding='utf-8')
    ver_match = re.search(r"const VERSION = '([^']+)';", sw_text)
    require(ver_match is not None, 'Service-Worker-VERSION fehlt')
    version = ver_match.group(1)
    require(re.fullmatch(r'eleven-revanche-v\d+', version) is not None,
            f'Unerwartetes VERSION-Format: {version}')

    core_match = re.search(r'const CORE = \[(.*?)\];', sw_text, re.DOTALL)
    require(core_match is not None, 'CORE-Liste in site/sw.js fehlt')
    entries = re.findall(r"'([^']+)'", core_match.group(1))
    require(len(entries) >= 20, 'CORE-Liste zu kurz')

    core_files = set()
    raw_bytes = 0
    gzip_bytes = 0
    seen_paths = set()
    for entry in entries:
        target = SITE / ('index.html' if entry == './' else entry.removeprefix('./'))
        require(target.is_file(), f'CORE-Eintrag fehlt auf Platte: {entry}')
        rel = target.relative_to(SITE).as_posix()
        core_files.add(rel)
        if rel not in seen_paths:
            seen_paths.add(rel)
            data = target.read_bytes()
            raw_bytes += len(data)
            gzip_bytes += len(gzip.compress(data, compresslevel=9))

    # Verify all main runtime modules and fonts are precached
    for folder, skip in (
        ('app', {'probe.js', 'probe.css'}),
        ('content', {'master.json'}),
        ('games', {'pulse.js'}),
        ('assets/fonts', {'OFL-Rajdhani.txt', 'OFL-ShareTechMono.txt'}),
    ):
        for p in sorted((SITE / folder).iterdir()):
            if p.name in skip or not p.is_file():
                continue
            rel = p.relative_to(SITE).as_posix()
            require(rel in core_files, f'Laufzeitdatei fehlt im Service-Worker-CORE: {rel}')

    gzip_kb = gzip_bytes / 1024.0
    require(gzip_kb <= BUDGET_KB, f'Startpaket zu groß: {gzip_kb:.1f} KB > {BUDGET_KB:.0f} KB')
    return version, raw_bytes / 1024.0, gzip_kb


def check_audio_clips():
    lines_text = (SITE / 'content' / 'lines.js').read_text(encoding='utf-8')
    keys = re.findall(r'^\s*"([a-z0-9_-]+)"\s*:', lines_text, re.MULTILINE)
    require(len(keys) >= 30, f'Zu wenige Funkzeilen gefunden: {len(keys)}')
    for key in keys:
        rel = f'site/assets/show/{key}.mp3'
        require((ROOT / rel).is_file(), f'Sprachclip fehlt: {rel}')
        require(rel in privacy.REVIEWED, f'Sprachclip nicht in REVIEWED: {rel}')
    return len(keys)


def check_git_history():
    raw = subprocess.check_output(
        ['git', 'log', '--format=%H%x00%an <%ae>%x00%cn <%ce>%x00%s'],
        cwd=ROOT,
    ).decode('utf-8')
    commits = [line.split('\x00') for line in raw.splitlines() if line.strip()]
    require(len(commits) > 0, 'Kein Git-Verlauf gefunden')

    words = []
    setting = subprocess.run(
        ['git', 'config', '--local', '--path', 'privacy.termsFile'],
        cwd=ROOT, capture_output=True, text=True,
    )
    if setting.returncode == 0:
        terms = Path(setting.stdout.strip()).resolve()
        if terms.is_file():
            words = [privacy.normalize(t.strip()) for t in terms.read_text().splitlines() if t.strip()]

    for sha, author, committer, subject in commits:
        require(author == NEUTRAL_IDENT, f'Unerlaubter Autor in {sha[:7]}')
        require(committer == NEUTRAL_IDENT, f'Unerlaubter Committer in {sha[:7]}')
        if words:
            privacy.inspect(subject, words)

    # Ensure no untracked files exist inside site/
    untracked = subprocess.check_output(
        ['git', 'ls-files', '--others', '--exclude-standard', 'site/'],
        cwd=ROOT,
    ).decode('utf-8').strip()
    require(not untracked, f'Ungetrackte Dateien in site/: {untracked}')
    return len(commits)


def main():
    ci_mode = '--ci' in sys.argv[1:]
    files, total_bytes = check_site_files()
    check_standalone_and_security(files)
    sw_version, raw_kb, gzip_kb = check_service_worker()
    clips = check_audio_clips()
    commits = None if ci_mode else check_git_history()

    summary = (
        f'OK · Pages-Paket geprüft ({len(files)} Dateien, '
        f'{total_bytes / (1024 * 1024):.2f} MB gesamt, '
        f'Kern {raw_kb:.1f} KB / {gzip_kb:.1f} KB gzip, '
        f'SW {sw_version}, {clips} Sprachclips'
    )
    if commits is not None:
        summary += f', {commits} Commits neutral'
    summary += ')'
    print(summary)


if __name__ == '__main__':
    main()
