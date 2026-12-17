"""Integration checks with synthetic data in a disposable, uncommitted repository."""
from pathlib import Path
import os
import subprocess
import tempfile

root = Path(__file__).resolve().parents[1]
env = {k:v for k,v in os.environ.items() if not k.startswith('GIT_')}


def run(*args, fail=False, patch=None):
    result = subprocess.run(args, cwd=work, env={**env, **(patch or {})}, capture_output=True)
    if bool(result.returncode) != fail:
        raise AssertionError((args[0], args[1], result.returncode, result.stderr.decode()[-150:]))


with tempfile.TemporaryDirectory() as tmp:
    work = Path(tmp) / "project"
    work.mkdir()
    subprocess.run(['git','checkout-index','--all','--prefix=' + str(work) + '/'],cwd=root,check=True)
    run('git','init','-q')
    for key, value in [('core.hooksPath','.githooks'), ('user.name','Escape Eleven'),
                       ('user.email','maintainer' + '@example.invalid')]:
        run('git','config','--local',key,value)
    run('git','add','--all')
    hook = ('git','hook','run','pre-commit')
    msg = ('git','hook','run','commit-msg','--','.git/test-message')
    check = ('python3','-I','-B','tools/privacy.py')
    run(*check,'scan',fail=True)
    run('git','config','--local','privacy.termsFile','../privacy-terms')
    (Path(tmp)/'privacy-terms').write_text('Synthetic' + 'ForbiddenTerm\n')
    run(*check,'scan')
    run(*hook,fail=True)
    subject = 'Testlauf'
    run(*check,'approve',subject)
    run(*hook)
    run(*hook,patch={'GIT_AUTHOR_NAME':'Other'},fail=True)
    message = work/'.git/test-message'
    message.write_text('Different')
    run(*msg,fail=True)
    message.write_text(subject)
    run(*msg)
    run(*hook,fail=True)
    path = work/'README.md'
    original = path.read_text()
    for example in ('synthetic' + 'ForbiddenTerm','/ho' + 'me/test', '10.' + '0.1.1',
                    'ghp' + '_' + 'x'*24, 'a' + '@test.invalid', 'x'*60):
        path.write_text(original + example)
        run('git','add','README.md')
        path.write_text(original)
        run(*check,'scan',fail=True)
    run('git','add','README.md')
    run(*check,'approve',subject)
    path.write_text(original + 'Update')
    run('git','add','README.md')
    run(*hook,fail=True)
    (work/'site/link.js').symlink_to('index.html')
    run('git','add','site/link.js')
    run(*check,'scan',fail=True)
    print('OK · Sperrliste, Index, Freigabe, Autor, Betreff, Muster und Symlink')
