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
    'site/assets/show/back10.mp3': (
        'a3a6a123e6490892bf170d959ab2ecb4' '02f847c453ae3a129f04060852fde3e4'),
    'site/assets/show/back11.mp3': (
        'c97e505d3cd36084db1488a1684fe80c' '24e9717a4d57953605079dea8e59fc6c'),
    'site/assets/show/back12.mp3': (
        'ee551281ea7b0dd452867bed479b3473' '7fd19342a91dee40410cb4940981f7d7'),
    'site/assets/show/back13.mp3': (
        '4802323400b98d98d61eaa00c4816dc3' 'bf94a057e785c08ccaa8d160b5df91cf'),
    'site/assets/show/back14.mp3': (
        'bb4bb012b6471f57aceb64488873a6c2' '0dfaee868956d49f339247d2109586ee'),
    'site/assets/show/back15.mp3': (
        '2d835881fc38f7f1d4c65b938f0ce8a5' '798fa8a91f893e6ffdbf3d3a3dbbabc6'),
    'site/assets/show/back16.mp3': (
        'c28b884116c1da2686c2ca42bd0a4ddb' '28095416d4e18ebda2f3ee797d281ecf'),
    'site/assets/show/back2.mp3': (
        'afa53388ad94f9a82835107d7b5355f0' '8196ad53ce11b4a741a8ae79f0b6176c'),
    'site/assets/show/back3.mp3': (
        'dfa7883f018b607f417b43cc94918a18' '98a08af9b7c8f83da09555bde587766d'),
    'site/assets/show/back4.mp3': (
        '72b6e785ea690a039e1cdd585de3ac34' 'd3daa3eaa07e464cafb92c3a4060cb53'),
    'site/assets/show/back5.mp3': (
        '8c356d2b34f6fd3a8ed30ded6eec9043' 'fcfb65ff1a796921bd8c38e8593a7817'),
    'site/assets/show/back6.mp3': (
        'd3b7357285dd03048a6643fc23e6f8df' '2fce6dce4ef563930033ba7c25320db7'),
    'site/assets/show/back7.mp3': (
        'a1eef1f49cb643457a715c6c188548a0' '894b1074276b15636da387e548467a62'),
    'site/assets/show/back8.mp3': (
        '4921d4fa9bc1f6b5a55185ed4ebafa4f' 'a67f4602662b6b6299703a67251b1e99'),
    'site/assets/show/back9.mp3': (
        '322c8813c7f48e8f1aa478e22a05f3da' '86c8640df8db1fdf9c53c590d9f694b0'),
    'site/assets/show/balance2.mp3': (
        '22fc9cd1ba040ae3d664df5189bf1424' '4dea1d8f27e1cbf4c7fb7aab1c3f081e'),
    'site/assets/show/balance3.mp3': (
        '0ae9fa0703f086177084ab6978f44dbd' '4d815bd3f5028cbc964c6f59af7506ee'),
    'site/assets/show/blink2.mp3': (
        '156c78e0c3c2dbad2b0a2b6305a3168e' '1043d962bc4c60f063526b080926fa20'),
    'site/assets/show/bravo2.mp3': (
        '460d700adfa9f36560d8f44c857b5e38' 'c718a7d84c9ed51a2c9aeed4c88f74ee'),
    'site/assets/show/bravo3.mp3': (
        '8c41d54afcb9bacc4c5ce0f83e88c571' 'a1ce8418106137e8a968cc52769ff9b7'),
    'site/assets/show/bravo4.mp3': (
        '4d617298df9c236f66a14dd5e372506d' '4866f89bd7ad8eddc57932b7e9663e26'),
    'site/assets/show/bravo5.mp3': (
        '631c9c8d53d2e448bab915148faa7f94' '8871d6c321baef95dc8a8ef125094afc'),
    'site/assets/show/bravo6.mp3': (
        '368a6348dd1278c446df6d24b3774f74' 'f710561cce4351d743f20ae9c35cbdbc'),
    'site/assets/show/catch2.mp3': (
        '9907826e87edc6477ca11770590ab61b' '321a4e70cd0402fefa64047721b51d33'),
    'site/assets/show/catch3.mp3': (
        'b44f6d8437e00eece69677bd25236532' '22f853d38fe73423cbf018d89828a55f'),
    'site/assets/show/cheer2.mp3': (
        '710f01f3058e2268534220f3ee8f4961' 'a63138b076b0617e9dec7457629684e5'),
    'site/assets/show/cheer3.mp3': (
        'b60dc489c1a599c675661547bae4f230' '2538a6a728bc0224dcea2e1ef041a083'),
    'site/assets/show/cheer4.mp3': (
        '1d12ed03f95120cfb995716af3f4650e' '1bb83bdf36118cfc05e05eed980ebb02'),
    'site/assets/show/cheer5.mp3': (
        '87fa73967185195be313627f00ea4fd6' '0b1a5df468729b6411e7dfb2d19acdba'),
    'site/assets/show/cheer6.mp3': (
        'ac8f70eba7ef3eb72c21fd919d63ff3d' '46450533614e386ee85cc4711b21c268'),
    'site/assets/show/chief2.mp3': (
        'bd2daaae1072b150d22b37a4ee82c3aa' 'dbc4731ad040221e684430743f924766'),
    'site/assets/show/chief3.mp3': (
        '78318a86ba00561a82239dfd97a981da' 'd3632e2d65da63b0e0710a51d2bc34fb'),
    'site/assets/show/chief4.mp3': (
        '2484027ba55ca4d25745dcbbd86e0959' '525734413360e7c7edf128e086bd7fe0'),
    'site/assets/show/chief5.mp3': (
        '492f84a6bc13033317ae10d16490c523' 'bf164a1684dbeee61b396a4e16cbbc47'),
    'site/assets/show/crumb2.mp3': (
        'd80042a152ddb41c675e199a08527892' '979c83b31b26a1132dac4671c925d3c6'),
    'site/assets/show/dance2.mp3': (
        '0917e6e085b92641db6892d65a4ad734' '6fa90c665101927375a3fdd33951688c'),
    'site/assets/show/dance3.mp3': (
        'eeae2b41f3982bb9dac54466636dbafa' '622a1743feb5c79333d9d2eb099a84d6'),
    'site/assets/show/dance4.mp3': (
        '2ff7e2c6804cf91d9ad353c82419295a' '7191b799d66089b1a9252bd0f4176fc9'),
    'site/assets/show/dance5.mp3': (
        'cb93fe76bf0c43c10a95aa382eb9eecf' '12ba4e1501737e6172df8a2f74afea99'),
    'site/assets/show/data2.mp3': (
        'f839ca916d70ffd27d5ece66176a7d46' 'c282895e2a576dac310241eac8442233'),
    'site/assets/show/data3.mp3': (
        '4109bece9166f79ca6f9b0724876493c' '0e2ec10a3df44833456315c6007689ef'),
    'site/assets/show/echo2.mp3': (
        '93f21a9c71e8babef94784895b916517' 'b1099808c683ad460d2d1e7feb191f98'),
    'site/assets/show/echo3.mp3': (
        '322bfb5c95918294c2c88025aedd649a' '1377b8d67c0320baed524fa3e23fe397'),
    'site/assets/show/energy2.mp3': (
        '5b2564f006498e9a4f346c1f9d5fa251' 'ca840ab97b6ed61643c922f39be4eeb0'),
    'site/assets/show/energy3.mp3': (
        'd9da1e14e82a579baedcdb567f4b365b' '09bd41edd73fbee14cbbbe3421a59ce2'),
    'site/assets/show/fast2.mp3': (
        'a5fceac71ab9ddaf530277b290c9647f' '95c0751b9355ddae26e48e20450b0d3c'),
    'site/assets/show/hello2.mp3': (
        '3b0614d48b6859d70baaec316aeb0212' 'ae8151c4bc52397e194c2d258ee85d8c'),
    'site/assets/show/hello3.mp3': (
        'f337823b820a876b8a0d107ddbb3356c' 'd6ea22c633ca39a9079db1093ea2cb90'),
    'site/assets/show/hello4.mp3': (
        '0792be4b06e0988418251b9d173d0064' '6cc1b465d3af76f743cdb303a5889d01'),
    'site/assets/show/hello5.mp3': (
        '5f238e8203623215c678959117b4d8cd' '75da3d48f912d00facecbf392c5b6cff'),
    'site/assets/show/home1.mp3': (
        '8696245e59b1a1f7b1ff16a8dcff2d8e' '542128d9a739769089eb1c47b09872f0'),
    'site/assets/show/home2.mp3': (
        'ed323efebd74f82b065dc5b217299e64' '9d6b0cfecd99cd417f341f6f8e81ca50'),
    'site/assets/show/home3.mp3': (
        '4e8e02c53fce0281cedca327dc721401' '1eb82af0da2a513e7fc9c683bd9aa977'),
    'site/assets/show/home4.mp3': (
        'f2e13e998e873c3d51d54dd43d2ce10b' '2abfc13da84e91494c1679148654a617'),
    'site/assets/show/island2.mp3': (
        'b5adc174d660679cff05516cc8c483ad' '577262c0c6d66d5d32a6320087af6012'),
    'site/assets/show/island3.mp3': (
        '7c18fbcce0fc742312717786d6b3454c' '535249317e77b01d58ce72404635aa30'),
    'site/assets/show/level11b.mp3': (
        '9233428525883ed335422176c12d102c' 'b3faddd240d0995d15bcbf1633ea0652'),
    'site/assets/show/level11c.mp3': (
        'acbcef952a56526a46e2c6ca3b0f9fdb' 'ad786d4d746606f6d44842d39b6acdc7'),
    'site/assets/show/lightup2.mp3': (
        'a0408de0d6ed9f916fa14600ed13d628' 'ac392d232f8579bc6856f7e0bf9451a1'),
    'site/assets/show/lightup3.mp3': (
        '66d1d924c5b8a0bb27a2992297b8fdff' '5a8d14eac00d72d27b7db9c50483889a'),
    'site/assets/show/net2.mp3': (
        '9daef8d0fe7be9637bc115f5efeb6fee' '5f4e3385ec2e77d84b83fd0e60f763f8'),
    'site/assets/show/net3.mp3': (
        '02750feb825aa00e4ea3d32b5a6142fc' 'ffe03434ad82b859285a95bdd02deb34'),
    'site/assets/show/net4.mp3': (
        '2408a062da08cb885358ad1e05b8d3c7' '4129fac256c3552f1bd3e00f1c7fd2c1'),
    'site/assets/show/net5.mp3': (
        '732099a01db4683a48f77ad0f6563ad5' '70d5fe3ebca310b6051905d2c40572d6'),
    'site/assets/show/netwin1.mp3': (
        'cf3df7a36b6f21363a7851a8fabb971e' 'e917ce22de5c9229d2791667a53a903e'),
    'site/assets/show/netwin2.mp3': (
        'fe643d9d06d8d5fe01974317ce600235' 'e60062f5d51a727f464d4292efccc4a6'),
    'site/assets/show/netwin3.mp3': (
        '9e3beb0c004a3fe6b57ab81a55d48d6e' 'e3ae149de7cc456e61d21623d70be0c2'),
    'site/assets/show/notes2.mp3': (
        '66e6721fefb668b689f2e0a0288635f0' '2ea580fd32c6b9033fead23c5bff9e87'),
    'site/assets/show/perfect2.mp3': (
        '1b1b8b56194a346fda5b42448f009467' 'ebed3a26086bda425303c58ce982d4b9'),
    'site/assets/show/perfect3.mp3': (
        '6be01e2688c126a48bf7a72f7a959b24' '7f08045897b73bb516d008ed02631e37'),
    'site/assets/show/pong2.mp3': (
        '50be7ae990351cf4f6a6dd589532c318' 'fd8b081b7b2545e95cfff28cab665acf'),
    'site/assets/show/pong3.mp3': (
        '3263b538535ee3f4a5bc559ed6e08279' 'cbc473418ee2bb8c697f6b7f4c1ae161'),
    'site/assets/show/quick2.mp3': (
        '07f9ca0be4bce57970c976fcc1ae787f' '34d419fdc7be5d742c42eae607f78dd7'),
    'site/assets/show/quick3.mp3': (
        '96b6c30c1660e14ea1a1e25f19b6badb' '9bfef1b21baada3de8e61cd22dbe49b9'),
    'site/assets/show/reflex2.mp3': (
        '1d587ab59ed3a26721785c55a34103cb' 'ffb336f25e4e57692dbfac6e65c1857d'),
    'site/assets/show/reflex3.mp3': (
        'bad0032a32ab0015f0fc6bc52b95c1bd' '877cb5e4b99e5f6f4de16639a59ece8d'),
    'site/assets/show/resume2.mp3': (
        'caf091b8b06d7663c873b3e4c4ac82ee' 'c67a5ca8bc6334beee661165fd1f394d'),
    'site/assets/show/resume3.mp3': (
        '856bf62aad4792496f7a6ff4b2628115' '22bfaae7118efc1c9db91a95c9bc002f'),
    'site/assets/show/resume4.mp3': (
        '8dc0e646a5164170c4fe410dad7c057d' '4b2015cbf93f2953622b2dbf373f7cc8'),
    'site/assets/show/resume5.mp3': (
        'fa726eac31b2952dff45225a961108bc' 'f6ec1df2569fcb94e4a3bf9ef46c7ff6'),
    'site/assets/show/resume6.mp3': (
        'e0adabea0c0e1b3ca111b77e240743d1' '5f65591b5a2794a06b7ab95af62ffd48'),
    'site/assets/show/resume7.mp3': (
        'e6ceec67617c3eb0a415ea729664efcb' '352d110352b026972a3739131f1682ba'),
    'site/assets/show/resume8.mp3': (
        '5cbbbdbc2e4a8a60a7403ca1de9c9c37' '4ce8bd05f7d8fc5f53cf6efdd3708353'),
    'site/assets/show/retry2.mp3': (
        '66b88e2e3b106f88a27735727622c72a' 'a7ce007eefaf62c7029d8fe2f3239472'),
    'site/assets/show/retry3.mp3': (
        '3090019dc73c3cee63e693fe9cd81649' '92260ddd67f7a267983b026265cdba19'),
    'site/assets/show/returnwin2.mp3': (
        'f5ebef9025c99d4fc29069fc9fbd34e6' '81c21edfd3990cf840a3410db0dceba3'),
    'site/assets/show/returnwin3.mp3': (
        'fd7aa9435581574617d778260ab79815' '2ccfaef97e1c995d5611c82a7a0c6e67'),
    'site/assets/show/returnwin4.mp3': (
        '91b9c5491d76ef708af454cf56039d08' '90bfd5d98348b123a7646809ad3c953c'),
    'site/assets/show/socket2.mp3': (
        'a6a84cad0e3ab3bcef4a5a2449654bb4' '364c4c8a2806a3ec327a2a596fd87063'),
    'site/assets/show/soup2.mp3': (
        '6dd7ee31560ededae9d1c1fb65e94b3d' '59040b3923b5ca0a944be49a7099a62e'),
    'site/assets/show/spin2.mp3': (
        'a0a55dbb90ad43c4b3a1481631f7fb3d' '5b58f731c4754b7d6d11a0c73ce32519'),
    'site/assets/show/veggie2.mp3': (
        '029e6b7e56a210369b3124fb36e47e3a' '0825c64cb7c678ba24b961bc609a3d81'),
    'site/assets/show/veggie3.mp3': (
        '644e3ba8f416ed0401d2fdf330c01a02' '8fb6c7ac850a1f2a8e15428b87d2b31f'),
    'site/assets/show/wind2.mp3': (
        '584bcc814ee4648e6db6f5f82ce7f9ad' 'a7be7c7eefaeb3b2ce4fdfe64a46aacd'),
    'site/assets/show/wire2.mp3': (
        'f551008abb561743922d5f399ad4bcc5' '70b0dc9fcb9e4d6881a91ffea3590a2e'),
    'site/assets/show/wire3.mp3': (
        '21617fc690bad1c0d52f3cee502227e1' 'aef22120f05d6bf392ae6dca45001064'),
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
    'site/assets/show/blue-go.mp4': (
        '508298613143670ebb35e5e1e6eae188' 'ce7fb7b75714dd982ce6be5b13fa8520'),
    'site/assets/show/blue.mp4': (
        '420a81da86f2b25f8cd161831b1b96db' 'e558f63d0ea88117517935ec34ee1ef9'),
    'site/assets/show/dawn.mp4': (
        'ef2f40305251eab8e3a887352824b9b8' '1958f3541e9073f55af1983e95f9495e'),
    'site/assets/show/day.mp4': (
        'c07cd27fd05522709ba8cfe1b0918336' '15edf20a9120c1d7299e41e4a7002664'),
    'site/assets/show/eye-loss.mp4': (
        '368c6bdbfa09d9aa53da20295bb8f24e' '88f485f4497023754970f3e585836bc4'),
    'site/assets/show/eye-win.mp4': (
        'be581e59881e01f1dad091b1be1df6c9' '5783a5eeade9ce6ab2f152028dac4570'),
    'site/assets/show/eye.mp4': (
        'ba5927f65d86146c886540cee151a261' 'f12f0be4fa36d6596be97815170e30cb'),
    'site/assets/show/arena-balance.webp': (
        '08535b3e20872cdb79ed8e8a0c2d9e00' 'f001f1d4990570f751f74813d26100c0'),
    'site/assets/show/arena-catch.webp': (
        'f105bcd734c27cddf54c48026a251da9' '416931250ffda15d04503797ee0ea640'),
    'site/assets/show/arena-data.webp': (
        '933bd45c970f9e44877660d9b3511eea' '59fd8350165bd95ba23b15ecc4915517'),
    'site/assets/show/arena-echo.webp': (
        '63b7e55b11f6a82d7e365bb94b39eb25' 'ad99d0b862ab6a3c63aa9bcd9429bcf9'),
    'site/assets/show/arena-energy.webp': (
        'bd74ffcf4135e2ab9ca1c2579bb56fb6' 'edee6d494e536967782ea32e26e916d0'),
    'site/assets/show/arena-net.webp': (
        '312a6f86d8fb8f431dfbce737cbbd242' 'fa80a3731e38a60af3116f464809a20a'),
    'site/assets/show/arena-pong.webp': (
        'b1b5bb9818b7c157dbb0a3a804196802' '8544ab2b9bae7ee4771e89f14889c817'),
    'site/assets/show/arena-quick.webp': (
        '864ed52db5c9d10010fd26d0e81b5556' 'c2623c3a5166786a99ce923a7e4045d4'),
    'site/assets/show/arena-reflex.webp': (
        '84595761c41dd81fee1489c88fb31389' '01507b5d2ce2704e6038de778ceaa806'),
    'site/assets/show/broccoli.webp': (
        '288f32c4ad06744508b55937f0936bd4' '8b8a09bbbc2d6b94b74e34b4fe91cf8a'),
    'site/assets/show/eye.webp': (
        '4b78d5aa257facd82136cb56b93e1f95' 'cfdb94b9ec93465791708a51ddba05f7'),
    'site/assets/show/game0.mp4': (
        '73bafa5f9ea1f109a159488a61959a35' 'd7ce409d1b43b8a1b0ba839760d7ae4d'),
    'site/assets/show/game1.mp4': (
        '706796c13029255cdeeb5e49a15bec79' '5c83ae082788c5c34fb8f1307670bac6'),
    'site/assets/show/game2.mp4': (
        '52b8d221ee7dfbafb9fb0660c96cc35b' '5498e3e492df33ae7d8929b55bfb1f25'),
    'site/assets/show/game3.mp4': (
        '01d08410909863b657db86064b5296d4' '6e7cf1933b02fb16f4de53af7456dc87'),
    'site/assets/show/game4.mp4': (
        '9c7cb1caeb99a33259ab6fa111f13e9c' 'c5375c91d1efe85dfc998d8cd9b18078'),
    'site/assets/show/game5.mp4': (
        '2287a38e497e45a247e682c5a531cc3c' 'ff756ad659e6ad99b3ce5c9bfc9d32f0'),
    'site/assets/show/game6.mp4': (
        '32804437ee8acef5c823e333fac2c81c' '679bf833cf3c22c9a7bb910427578233'),
    'site/assets/show/game7.mp4': (
        '452021763f8ad21fc1cae1dcbf0f7b89' '0e4e6cc84f55dc71eee2359712eb30a1'),
    'site/assets/show/game8.mp4': (
        'a2deba717be0702ce90b440b6d47e246' '78b1a6c2884053712f31f70590088ac0'),
    'site/assets/show/green-go.mp4': (
        'acead45d4691ba778dd05515b35da637' 'f04903c1ea8c890e5191e2f05a759973'),
    'site/assets/show/green.mp4': (
        '0d7abf84bbe0f3be4402821eae2f8745' 'ae2016a6c473bfeabfc3acfe33ee1938'),
    'site/assets/show/red-go.mp4': (
        '96c4abf144230ed698a1f6bfa1295e00' '13e83d7e1f5a392aa96cc1874ffde6a9'),
    'site/assets/show/red.mp4': (
        '1e7f35573c253b9a1ffa6fc9c93ed4f2' 'f43ff9afa5a9392b6e475f7974e8a38a'),
}

if __name__ == '__main__':
    main()
