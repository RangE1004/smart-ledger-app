"""새 판을 올릴 폴더를 만든다: python3 tools/release.py 나올폴더 설치파일.apk [화면.html] [화면번호]
서명 키는 KEY_FILE(p12), KEY_PASS_FILE, KEY_ALIAS로 준다. 앱은 자기를 서명한 키로 서명한 안내만 믿는다."""
import base64, hashlib, json, os, pathlib, re, shutil, subprocess, sys, tempfile
root = pathlib.Path(__file__).resolve().parent.parent
out, apk = pathlib.Path(sys.argv[1]), pathlib.Path(sys.argv[2])
page = pathlib.Path(sys.argv[3]) if len(sys.argv) > 3 else root / 'android/assets/index.html'
ver = json.loads((root / 'version.json').read_text())
if len(sys.argv) > 4: ver['page'] = int(sys.argv[4])
sign = root / 'android/sign'
key, pw = os.environ.get('KEY_FILE', str(sign / 'key.p12')), os.environ.get('KEY_PASS_FILE', str(sign / 'pass.txt'))
out.mkdir(parents=True, exist_ok=True)
info = subprocess.run([os.environ.get('AAPT2', 'aapt2'), 'dump', 'badging', str(apk)], capture_output=True, text=True, check=True).stdout
code, name = re.search(r"versionCode='(\d+)' versionName='([^']+)'", info).groups()
sha = lambda p: hashlib.sha256(p.read_bytes()).hexdigest()
files = {'page': f"page-{ver['page']}.html", 'app': f'ledger-{name}.apk'}
shutil.copy(page, out / files['page']); shutil.copy(apk, out / files['app'])
(out / 'pay').mkdir(exist_ok=True); shutil.copy(root / 'pay/index.html', out / 'pay/index.html')  # 더치페이 요청 글의 링크가 여는 화면
note = (root / 'docs/news.txt').read_text().strip()
body = json.dumps({'page': {'v': ver['page'], 'need': ver['need'], 'file': files['page'], 'sha256': sha(out / files['page'])},
                   'app': {'code': int(code), 'name': name, 'file': files['app'], 'sha256': sha(out / files['app']), 'note': note}}, ensure_ascii=False, indent=1).encode()
with tempfile.TemporaryDirectory() as d:
    pem = pathlib.Path(d) / 'k.pem'; pem.touch(0o600)
    run = lambda *a, **k: subprocess.run(a, check=True, stdout=subprocess.PIPE, **k).stdout
    run('openssl', 'pkcs12', '-in', key, '-passin', f'file:{pw}', '-nocerts', '-nodes', '-out', str(pem))
    sig = run('openssl', 'dgst', '-sha256', '-sign', str(pem), input=body)
(out / 'update.txt').write_bytes(base64.b64encode(sig) + b'\n' + body)
print('화면', ver['page'], '앱', name, code)
