"""새 단축어를 서명받기 전에 가상 아이폰에서 시험한다. 이미 넣은 단축어의 동작만 가상 아이폰의 저장소에서 바꾼다. 진짜 아이폰에서는 쓸 수 없다"""
import plistlib, sqlite3, sys, pathlib, uuid
ID = 'is.workflow.actions.'

def tries(ids):
    """알림 자동화가 넘겨주는 값을 여러 꼴로 읽어 본다. 기록에 VV로 남는다"""
    acts = []
    def do(n, **p):
        u = str(uuid.uuid4()).upper(); acts.append({'WFWorkflowActionIdentifier': ID + n, 'WFWorkflowActionParameters': {**p, 'UUID': u}}); return {'Type': 'ActionOutput', 'OutputUUID': u, 'OutputName': n}
    def text(s, v): return {'Value': {'string': s + '\ufffc', 'attachmentsByRange': {f'{{{len(s)}, 1}}': v}}, 'WFSerializationType': 'WFTextTokenString'}
    prop = lambda k: {'Aggrandizements': [{'Type': 'WFPropertyVariableAggrandizement', 'PropertyName': k}]}
    say = lambda n, v: do('gettext', WFTextActionText=text('VV' + n + '=', v))
    say('S', {'Type': 'CurrentDate'}); N = {'Type': 'TriggerOutput', 'TriggerIdentifier': 'WFNotificationTrigger'}
    for n, k in zip('ABCDE', ['Title', 'Subtitle', 'Body', 'App', 'Date']): say(n, {**N, **prop(k)})
    say('F', N); say('G', {'Type': 'ExtensionInput'})
    for n, i in zip('HIJKL', ids): say(n, {'Type': 'TriggerOutput', 'TriggerIdentifier': i, **prop('Title')})
    for n, k in zip('MN', ['Title', 'Body']): say(n, {'Type': 'ExtensionInput', **prop(k)})
    do('notification', WFNotificationActionTitle='시험', WFNotificationActionBody='끝', WFNotificationActionSound=False); return acts

db = sqlite3.connect(next(iter(pathlib.Path(sys.argv[1]).glob('**/Shortcuts/Shortcuts.sqlite'))))
print('LAB', [r[0] for r in db.execute("select name from sqlite_master where type='table'")]); print('LAB', [r[1] for r in db.execute('pragma table_info(ZSHORTCUT)')])
print('LAB', db.execute('select Z_PK, ZNAME, ZACTIONS from ZSHORTCUT').fetchall()); print('LAB', db.execute('select sql from sqlite_master where name="ZSHORTCUTACTIONS"').fetchall())
for t in ('ZTRIGGER', 'ZUNIFIEDTRIGGER'):
    c = [r[1] for r in db.execute(f'pragma table_info({t})')]
    for r in db.execute(f'select * from {t}').fetchall(): print('LAB', t, {k: v if not isinstance(v, bytes) else v[:700] for k, v in zip(c, r) if v is not None})
flow = plistlib.loads(pathlib.Path(sys.argv[2] if len(sys.argv) > 2 else 'next.plist').read_bytes())
for k, s, d in db.execute('select Z_PK, ZSHORTCUT, ZDATA from ZSHORTCUTACTIONS').fetchall():
    print('LAB', k, s, len(d), d[:12]); old = plistlib.loads(d); print('LAB', type(old), len(old))
    name = db.execute('select ZNAME from ZSHORTCUT where Z_PK=?', (s,)).fetchone()
    if name and name[0] == 'AutoLedger':
        new = tries([t['WFTriggerUUID'] for t in flow['WFWorkflowTriggers']]) if len(sys.argv) < 3 else flow['WFWorkflowActions']
        db.execute('update ZSHORTCUTACTIONS set ZDATA=? where Z_PK=?', (plistlib.dumps(new, fmt=plistlib.FMT_BINARY), k))
        if any(r[1] == 'ZACTIONCOUNT' for r in db.execute('pragma table_info(ZSHORTCUT)')): db.execute('update ZSHORTCUT set ZACTIONCOUNT=? where Z_PK=?', (len(new), s))
        print('LAB 바꿈', len(new))
db.commit(); db.execute('pragma wal_checkpoint(truncate)'); db.close()
