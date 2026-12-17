"""Check the complete Git index, including file names, plus the final commit message."""
import hashlib
from pathlib import Path
import re
import subprocess
import sys
import unicodedata
from urllib.parse import unquote


def git(*args):
    return subprocess.check_output(['git', *args])


def require(ok, reason):
    if not ok:
        raise SystemExit('Commit gesperrt: ' + reason)


def normalize(value):
    return unicodedata.normalize('NFKC', unquote(value)).casefold()


def digest(value):
    return hashlib.sha256(value).hexdigest()


def inspect(value, words):
    text = normalize(value)
    if value.startswith('# Verbindlicher Datenschutz'):
        text = text.replace('maintainer' + '@example.invalid', '')
    require(not any(term in text for term in words), 'privater Begriff')
    patterns = {
        'persönlicher Pfad': r'/(?:home|users|root|snap|mnt|media|opt)/|\b[a-z]:[\\/]|~/\.',
        'Netzwerkadresse': r'\b(?!127\.0\.0\.1\b)(?:\d{1,3}\.){3}\d{1,3}\b|(?:https?://|["\x27])[\w-]+\.local\b',
        'Zugangsdaten': r'-----begin [^-\n]*private key|\b(?:gh[pousr]_|github_pat_|sk-|akia|xox[baprs]-)[\w-]{12,}|://[^/\s]+:[^/\s]+@',
        'mögliches Geheimnis': r'(?:password|passwd|secret|api[_-]?key|token|authorization)["\x27]?\s*[:=]\s*["\x27]?[^\s,;]{6,}|[a-z0-9+/_=-]{48,}',
        'Kontaktadresse': r'[\w.+-]+@[\w.-]+\.[a-z]{2,}',
    }
    for reason, pattern in patterns.items():
        require(not re.search(pattern, text), reason)


def check():
    require(Path('site/index.html').is_file() and git('rev-parse', '--show-prefix').strip() == b'',
            'im Spiel-Repository ausführen')
    require(git('config', '--get', 'core.hooksPath').strip() == b'.githooks', 'Hooks inaktiv')
    for role in ('GIT_AUTHOR_IDENT', 'GIT_COMMITTER_IDENT'):
        require(git('var', role).startswith(b'Escape Eleven <maintainer' + b'@example.invalid> '),
                'Commit-Identität überprüfen')
    private = Path(git('rev-parse', '--absolute-git-dir').decode().strip())
    setting = subprocess.run(['git', 'config', '--local', '--path', 'privacy.termsFile'],
                             capture_output=True, text=True)
    require(setting.returncode == 0, 'lokale Sperrliste nicht eingerichtet')
    terms = Path(setting.stdout.strip()).resolve()
    require(not terms.is_relative_to(Path.cwd()), 'Sperrliste außerhalb des Repositorys ablegen')
    require(terms.is_file(), 'lokale Sperrliste fehlt')
    words = [normalize(t.strip()) for t in terms.read_text().splitlines() if t.strip()]
    require(words, 'leere Sperrliste')
    tree = git('write-tree').strip()
    entries = git('ls-tree', '-rz', tree).split(b'\0')
    files = set()
    for entry in filter(None, entries):
        meta, raw = entry.split(b'\t', 1)
        mode, kind, oid = meta.split()
        name = raw.decode()
        inspect(name, words)
        require(mode in (b'100644', b'100755') and kind == b'blob', 'Link oder Untermodul')
        require(re.fullmatch(r'(?:LICENSE|[A-Z_]+\.md|\.gitignore|\.githooks/(?:pre-commit|commit-msg)|(?:site|tools|tests)/(?:[\w-]+/)*[\w-]+\.(?:html|css|js|mjs|cjs|sh|py|json|woff2|txt))', name),
                'Datei außerhalb der erlaubten Projektstruktur')
        files.add(name)
        data = git('cat-file', 'blob', oid)
        # Exact byte identities only for reviewed third-party fonts and license texts.
        if name in REVIEWED:
            require(digest(data) == REVIEWED[name], 'geänderte Schrift oder Lizenz')
            continue
        require(b'\0' not in data and not name.endswith('.woff2'), 'ungeprüfte Binärdatei')
        try:
            inspect(data.decode(), words)
        except UnicodeError:
            raise SystemExit('Commit gesperrt: kein UTF-8-Text')
        except SystemExit as error:
            raise SystemExit(str(error) + ' (' + name + ')')
    require({'.githooks/pre-commit', '.githooks/commit-msg', 'tools/privacy.py',
             'AGENTS.md', 'LICENSE', 'site/index.html', *REVIEWED} <= files, 'Pflichtdatei fehlt')
    require(tree == git('write-tree').strip(), 'Index während der Prüfung verändert')
    return private, words, tree


def main():
    args = sys.argv[1:]
    private, words, tree = check()
    approval = private / 'privacy-review'
    if args == ['scan']:
        print('Index geprüft. Manuelle Freigabe steht separat.')
        return
    if len(args) == 2 and args[0] in ('approve', 'message'):
        message = args[1] if args[0] == 'approve' else Path(args[1]).read_text()
        message = message.strip()
        require(message and '\n' not in message and '#' not in message, 'eine neutrale Betreffzeile verwenden')
        inspect(message, words)
        record = tree + b' ' + digest(message.encode()).encode()
        if args[0] == 'approve':
            approval.write_bytes(record)
            print('Geprüfter Index und Betreff lokal freigegeben.')
        else:
            require(approval.is_file() and approval.read_bytes() == record, 'Betreff oder Index geändert')
            approval.unlink()
    elif args == ['check']:
        require(approval.is_file() and approval.read_bytes().split(b' ')[0] == tree,
                'manuelle Freigabe für diesen Index fehlt')
    else:
        raise SystemExit('Aufruf siehe AGENTS.md')


# Public font distribution, including original attribution.
REVIEWED = {
    'site/assets/fonts/OFL-Rajdhani.txt': (
        'f62ef357d3a1c3d27edd35a6e1ba350e' '8a8d13499797964eeadefbf0b3b15d1f'),
    'site/assets/fonts/OFL-ShareTechMono.txt': (
        '9d96f445b6e9c701428811d0177f8948' '74f8d6f07ecc30d568c506542368f3ff'),
    'site/assets/fonts/rajdhani-500.woff2': (
        '23afdb9b5b89b878fab04d80cc30bf41' 'bb4f3f7e8be88e5f16a7cc7671cdb2dc'),
    'site/assets/fonts/rajdhani-600.woff2': (
        '433a7007e4747a02a790167a6efa2625' '855f013970ba49b9b739a5d3db8b2601'),
    'site/assets/fonts/rajdhani-700.woff2': (
        '5b7e4a6f97163c2636724d4de90304fc' '895653dcfe64c67a7a22f26331ca5c5f'),
    'site/assets/fonts/share-tech-mono.woff2': (
        '41e6b9f297f7d9a2df2aaa274092f76d' '2f72711a15ca455f7f4f4f92caf16b72'),
}

if __name__ == '__main__':
    main()
