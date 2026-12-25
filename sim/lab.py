"""새 단축어를 서명받기 전에 가상 아이폰에서 시험한다. 이미 넣은 단축어의 동작만 가상 아이폰의 저장소에서 바꾼다. 진짜 아이폰에서는 쓸 수 없다"""
import plistlib, sqlite3, sys, pathlib, uuid
ID = 'is.workflow.actions.'

def tries():
    """웹 페이지로 JavaScript를 돌리는 여러 길. 되는 길은 R42가 나온다"""
    acts = []
    def do(n, **p):
        u = str(uuid.uuid4()).upper(); acts.append({'WFWorkflowActionIdentifier': ID + n, 'WFWorkflowActionParameters': {**p, 'UUID': u}}); return {'Type': 'ActionOutput', 'OutputUUID': u, 'OutputName': n}
    var = lambda v: {'Value': v, 'WFSerializationType': 'WFTextTokenAttachment'}
    def text(s, v): return {'Value': {'string': s + '\ufffc', 'attachmentsByRange': {f'{{{len(s)}, 1}}': v}}, 'WFSerializationType': 'WFTextTokenString'}
    rich = lambda v: {**v, 'Aggrandizements': [{'Type': 'WFCoercionVariableAggrandizement', 'CoercionItemClass': 'WFRichTextContentItem'}]}
    def say(n, v): do('notification', WFNotificationActionTitle='시험', WFNotificationActionBody=text(n + '=', do('gettext', WFTextActionText=text('VV' + n + '=', v))), WFNotificationActionSound=False)
    js = '<meta charset=utf-8><body><script>document.body.textContent="R"+(40+2)+typeof BigInt</script>'
    b = do('base64encode', WFInput=var(do('gettext', WFTextActionText=js)), WFEncodeMode='Encode', WFBase64LineBreakMode='None')
    url = do('url', WFURLActionURL=text('data:text/html;charset=utf-8;base64,', b)); web = do('getwebpagecontents', WFInput=var(url))
    say('A', do('detect.text', WFInput=var(web))); say('B', rich(web)); say('C', rich(url)); say('D', web)
    plain = do('url', WFURLActionURL='data:text/html;charset=utf-8,<body/><script>document.body.textContent="R"+(40+2)</script>'); say('E', rich(plain)); say('F', do('getwebpagecontents', WFInput=var(plain)))
    say('G', do('getwebpagecontents', WFInput=text('data:text/html;base64,', b))); say('H', do('getrichtextfromhtml', WFHTML=var(do('gettext', WFTextActionText=js))))
    say('I', do('getwebpagecontents', WFInput=var(do('url', WFURLActionURL='https://example.com'))))
    say('J', do('gettypeaction', WFInput=var(url), WFFileType='public.rtf')); return acts

db = sqlite3.connect(next(iter(pathlib.Path(sys.argv[1]).glob('**/Shortcuts/Shortcuts.sqlite'))))
print('LAB', [r[0] for r in db.execute("select name from sqlite_master where type='table'")]); print('LAB', [r[1] for r in db.execute('pragma table_info(ZSHORTCUT)')])
print('LAB', db.execute('select Z_PK, ZNAME, ZACTIONS from ZSHORTCUT').fetchall()); print('LAB', db.execute('select sql from sqlite_master where name="ZSHORTCUTACTIONS"').fetchall())
for k, s, d in db.execute('select Z_PK, ZSHORTCUT, ZDATA from ZSHORTCUTACTIONS').fetchall():
    print('LAB', k, s, len(d), d[:12]); old = plistlib.loads(d); print('LAB', type(old), len(old))
    name = db.execute('select ZNAME from ZSHORTCUT where Z_PK=?', (s,)).fetchone()
    if name and name[0] == 'AutoLedger':
        new = tries() if len(sys.argv) < 3 else plistlib.loads(pathlib.Path(sys.argv[2]).read_bytes())['WFWorkflowActions']
        db.execute('update ZSHORTCUTACTIONS set ZDATA=? where Z_PK=?', (plistlib.dumps(new, fmt=plistlib.FMT_BINARY), k))
        if any(r[1] == 'ZACTIONCOUNT' for r in db.execute('pragma table_info(ZSHORTCUT)')): db.execute('update ZSHORTCUT set ZACTIONCOUNT=? where Z_PK=?', (len(new), s))
        print('LAB 바꿈', len(new))
db.commit(); db.execute('pragma wal_checkpoint(truncate)'); db.close()
