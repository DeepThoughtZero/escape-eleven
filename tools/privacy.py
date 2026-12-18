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
        require(name == '.github/workflows/pages.yml' or name in REVIEWED or re.fullmatch(r'(?:LICENSE|[A-Z_]+\.md|\.gitignore|\.githooks/(?:pre-commit|commit-msg)|(?:site|tools|tests)/(?:[\w-]+/)*[\w-]+\.(?:html|css|js|mjs|cjs|sh|py|json|woff2|txt))', name),
                'Datei außerhalb der erlaubten Projektstruktur')
        files.add(name)
        data = git('cat-file', 'blob', oid)
        # Media and fonts are individually reviewed, including metadata.
        if name in REVIEWED:
            require(digest(data) == REVIEWED[name], 'geänderte geprüfte Datei')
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


# Approved project assets and original font attribution.
REVIEWED = {
    'site/assets/show/again.mp3': (
        '8a1cf2c22f076c02aae9ad4cce620493' 'b138326b64066f189b5c3c710dc95418'),
    'site/assets/show/blink.mp3': (
        'ce858bce63684c8a207a43ac1ae65c0d' 'e297be041959f427ee602bc15bf03fe6'),
    'site/assets/show/bravo.mp3': (
        'af7291e1d7242a840b5b313c975679b8' '427ad71f3def50cf0873b63b60ce0082'),
    'site/assets/show/cheer.mp3': (
        'edf7add53f02bd2e129e5633958f0146' '6e606730cdc6901979bcc00935857391'),
    'site/assets/show/crumb.mp3': (
        'a09e38746de411b71e627d3d734dae93' '73a97ab91001aeaa2c0cb57d96a757f5'),
    'site/assets/show/dance.mp3': (
        '03b003579c7a610f8e71302e185e9e88' '3e6306b6ae7494f38b6b8d4e4fa9e2be'),
    'site/assets/show/fast.mp3': (
        '264937d3879f0d4799cdd2569dfafedb' '7a9b6b02cd1f55701ffc26182ce4cde1'),
    'site/assets/show/flight.mp4': (
        'f1e180c47051fb1be75c933e6e4f89f1' '70ed01215f0529cebea8e4bf0fbfd3b4'),
    'site/assets/show/lightup.mp3': (
        'f7c4307dc940216ae9175771395c40b3' '2fde1a778507832c10e210eafb4e2767'),
    'site/assets/show/mouse.mp3': (
        '0bf4bb056645ccdd3d4c4f6427a736e6' '06ec4939d26200f55b1034d40c23dd8c'),
    'site/assets/show/notes.mp3': (
        'f4748829fbde3304ad9798f4d346d8e7' '4d3b549f1c2f5d41dfe634165869f002'),
    'site/assets/show/perfect.mp3': (
        'ceb6949e50af38ce06154b9c984a1983' '66030af6b3e158e730b1e45251583422'),
    'site/assets/show/powerup.mp3': (
        'c8c0f1a95a41ba9a5f2bbe28427b3cac' '00e165421edd49ff078aab2dbbc93ae1'),
    'site/assets/show/returnwin.mp3': (
        'a42876da7fa015448926abdc369f18da' '1bc41f56bff0fe0ad80b664276f110e3'),
    'site/assets/show/salute.mp3': (
        'bfbac21cdfb6f46d95b2325b022c7b46' '2473b491e4bfca7c2ae5f9d221f258f0'),
    'site/assets/show/socket.mp3': (
        'ff69b63385df4f5a1124e12d10dec359' '1e436da4cedc3fd9900fdeb44708e41d'),
    'site/assets/show/soup.mp3': (
        'ec3c418fd4b51b58e4dd3c85f6f634b6' '13c33615137b4fc7b8e21a007d2d9d00'),
    'site/assets/show/spin.mp3': (
        'cc563b9b37f373a23c6a3d4fc2da6a27' 'b7c0c4383dacc497dc660b7eff9e892a'),
    'site/assets/show/steady.mp3': (
        '3e5f5631668cb0671a18bbb33ce4e8c0' '063583eb20eaa7d6d0bb0645ec37a984'),
    'site/assets/show/toast.mp3': (
        'e53c19acacd286d535e3fbe0a31eb3c9' 'a85bbde2f3fb94fc952b2e4e5e7179bb'),
    'site/assets/show/wind.mp3': (
        '401743396307466066b2221d133876b9' '4d82e7034536b3c74d2d38d0dafb39ec'),
    'site/assets/show/wire.mp3': (
        'eccb5bba902e79cfa96e0d567bbdc6c5' '4038ddc5eb6e328dfa3c542fdb72660c'),
    'site/assets/show/arcade.webp': (
        '4df7484b7fc87de4469ed0e1b8c61eb1' 'fa33160cbdb03c9bb8a4e6be948d899a'),
    'site/assets/show/back.mp3': (
        '7ef3ac3149d72b13a041b0bfbe50c5ae' 'b0fdeecdccc38044e37435532653afe9'),
    'site/assets/show/balance.mp3': (
        '28748901e8cce45498140bac6c38ba71' '966be25de7e07c6a99c2cfbcdeae3fa1'),
    'site/assets/show/blue.webp': (
        '81deeb6546622f6127defcc3f291d9f5' '32ab7bf9af7949dc44f9a0db3c19da65'),
    'site/assets/show/catch.mp3': (
        '53c66605877621c81001567e7f83d05d' '21945187b911a5d0824eb030eb9cf400'),
    'site/assets/show/chief.mp3': (
        '5c38ae74680ad48bfb827c3f6e56905b' '75fb4024853a792940176ae4630c48f2'),
    'site/assets/show/clear.mp3': (
        '3380268caacf03d9a512e8c0f9646a18' '878c7cd51f6682a937f9174d1dd04b06'),
    'site/assets/show/data.mp3': (
        '848bf2a48e4ebff8e29ff7e266f15179' 'a72c13d13c5e9c102e702292d227c18c'),
    'site/assets/show/echo.mp3': (
        'e3af12cfb6af7a17f3dd7d0bcab477ee' 'cc7e686996617fdbd55fe8674e74698c'),
    'site/assets/show/energy.mp3': (
        '844082db85fe6d4d9adf755a1114366b' '491b5fa8c657e0da1d78ce46745bf920'),
    'site/assets/show/first.mp3': (
        '96534f85da46662c94ea26d4b2f8aca3' '106dc9d8cf31cd027e1ee726bf6590e6'),
    'site/assets/show/green.webp': (
        'b742ceb5c53db86d1dc4221fb0ce58d4' '4fd9904076bcd5e67e0f5609a9cf5176'),
    'site/assets/show/hello.mp3': (
        '0391a7028dfd4939a1358de1ade2d704' 'cff91f3ddcb070c597ee8794c69cd8ba'),
    'site/assets/show/legend.mp3': (
        '2e5321d7e1083d36c559dc4482bb9db5' '94ff19e94919a08d21075a6f2fd37220'),
    'site/assets/show/lose.mp3': (
        'f7560b70950fd2bd0aed2642f842d79f' '4a53d7439c190efe29f0cc4a08e5be4b'),
    'site/assets/show/net.mp3': (
        'bff3843b01c23d22ba8427511b780309' '46f36d35c872fcf79aac6bbcf9e7596c'),
    'site/assets/show/pong.mp3': (
        '865338f298a75ddd3038f43ccfb6bae2' '1e0db3834a68181305f71caffb102f17'),
    'site/assets/show/quick.mp3': (
        'be8612bf65d1866f8bf85f0adcab65d8' 'daeef62ef5fdb46bb490b58b65ed1c0e'),
    'site/assets/show/red.webp': (
        'ca1d2d9bb26564ebd96da6473698c23e' '7e5c5fb3775409424c3385671c15f92d'),
    'site/assets/show/reflex.mp3': (
        '46dd4a77eaed52e1b14811fbce56ba6b' 'a56288f1b87e39f12f39283c9c43f2dd'),
    'site/assets/show/sky.mp4': (
        '817a3783dae31ba1f038c6ed20822c7f' '6951917907c3490edc918a0046554c52'),
    'site/assets/show/sky.webp': (
        'be2de775547f3c5a8c0f55eb525a009a' 'eab0779add0b34bfe85bcd5a6bdbca35'),
    'site/assets/show/win.mp3': (
        '4108affccdd0bf29dc8ed9131b197252' '2de403a71beae2d4df06ccfa49f35274'),
    'site/assets/show/confess.mp3': (
        'a7159f276b11914ca60fec976eef51f5' '2d772e84f5574533c417f10c745e5e9b'),
    'site/assets/show/day.webp': (
        '1d397699cc8e45f1f9144e5ef62a406e' 'dfd6862852fdefbecbfe976fac9fb092'),
    'site/assets/show/encore.mp3': (
        'e6fd94f5b0cd5a8fb0236d3f06daeb6d' '4128ccbae542cfdc5ee7478357b409ee'),
    'site/assets/show/final1.mp3': (
        '4ac125762e13efb6f35a7c0246971dcc' '459dd34e562170fa7ce0f8c6aeed651e'),
    'site/assets/show/final2.mp3': (
        'b10d0812bd99f5a6c16f6946f77f61cb' '53c3a8980a0853429a8278fb8c1604f1'),
    'site/assets/show/final3.mp3': (
        'f9a1a5e6cd676288df5081f9a99188c0' '37dc655d90bc0a145fbe95a3ff9f72e1'),
    'site/assets/show/island.mp3': (
        '49084a8f0b86b3358990457f5f6414ea' '244b8233059c111e0b0df30acf2039c6'),
    'site/assets/show/keep.mp3': (
        'a222c6addd04775818618a90d23c8df8' '558ccaa4345a26557405244924b8798e'),
    'site/assets/show/level11.mp3': (
        '9c59368e7b456b654f85e4ef02abfb7e' 'e5eb593631e82e7377f8cac464b828aa'),
    'site/assets/show/outro.mp3': (
        '2ffdd5afa63174cf9b9d30810db006a0' '6eb8b83f6d81b555ece14bd028ec56ca'),
    'site/assets/show/resume.mp3': (
        '2d4809eddcc3a4e1669648b73de319d0' 'b45af1fc0f94e9cbe5f37836b4ecc0c4'),
    'site/assets/show/retry.mp3': (
        '70ecd838cdaeb1b0f04385094347099e' 'efb88330d5e4e46568cf31904c067448'),
    'site/assets/show/reveal.mp3': (
        'fbf806cbbbb4f961d36c88f45f5f9557' 'da5f7c2cb56a4eeaa5b1e2417bb5685c'),
    'site/assets/show/secret12.mp3': (
        '440bfd171dd2bd0a7546a86cdb391315' 'fc819f82a0e3ea8a0223bcd12e0afcc3'),
    'site/assets/show/toaster.mp3': (
        'eb74e2926bffe9c8c85f5080cab61531' 'e428125c6df0cdb3b2cde52456900d65'),
    'site/assets/show/veggie.mp3': (
        '2024634c50d5fc018e35299b53911ee1' 'a704301c3e124ed541eec996c16e2ef8'),
    'site/assets/show/workshop.mp3': (
        '7ae4655d462fe199499e6ecc330ccb06' 'cab42280caffd6fc7a07a4453f8d6f97'),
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
