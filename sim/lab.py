"""새 단축어를 서명받기 전에 가상 아이폰에서 시험한다. 이미 넣은 단축어의 동작만 가상 아이폰의 저장소에서 바꾼다. 진짜 아이폰에서는 쓸 수 없다"""
import plistlib, sqlite3, sys, pathlib, uuid
ID = 'is.workflow.actions.'

def pay(acts):
    """가상 아이폰은 알림 글을 넘겨주지 못한다(UserNotificationEntity 오류). 그래서 연결한 뒤의 자동 실행에는 결제 글이 온 것처럼 넣어 나머지를 시험한다"""
    key = {'WFStoredContentKey': 'lab', 'WFStoredContentGlobalValue': False}; u = str(uuid.uuid4()).upper()
    i = next(i for i, a in enumerate(acts) if 'WFNotificationTrigger' in str(a)); acts[i]['WFWorkflowActionParameters']['WFTextActionText'] = {'Value': {'string': '\ufffc\n', 'attachmentsByRange': {'{0, 1}': {'Type': 'ActionOutput', 'OutputUUID': u, 'OutputName': 'lab'}}}, 'WFSerializationType': 'WFTextTokenString'}
    j = next(i for i, a in enumerate(acts) if a['WFWorkflowActionIdentifier'] == ID + 'setstoredcontent' and a['WFWorkflowActionParameters']['WFStoredContentKey'] == 'sent') + 1
    acts.insert(j, {'WFWorkflowActionIdentifier': ID + 'setstoredcontent', 'WFWorkflowActionParameters': {**key, 'WFInput': '토스\n김밥천국에서 6,300원 결제했어요', 'UUID': str(uuid.uuid4()).upper()}})
    acts.insert(i, {'WFWorkflowActionIdentifier': ID + 'getstoredcontent', 'WFWorkflowActionParameters': {**key, 'UUID': u}}); return acts

db = sqlite3.connect(next(iter(pathlib.Path(sys.argv[1]).glob('**/Shortcuts/Shortcuts.sqlite'))))
flow = plistlib.loads(pathlib.Path(sys.argv[2]).read_bytes())
for k, s, d in db.execute('select Z_PK, ZSHORTCUT, ZDATA from ZSHORTCUTACTIONS').fetchall():
    name = db.execute('select ZNAME from ZSHORTCUT where Z_PK=?', (s,)).fetchone()
    if name and name[0] == 'AutoLedger':
        new = flow if isinstance(flow, list) else pay(flow['WFWorkflowActions'])
        db.execute('update ZSHORTCUTACTIONS set ZDATA=? where Z_PK=?', (plistlib.dumps(new, fmt=plistlib.FMT_BINARY), k))
        if any(r[1] == 'ZACTIONCOUNT' for r in db.execute('pragma table_info(ZSHORTCUT)')): db.execute('update ZSHORTCUT set ZACTIONCOUNT=? where Z_PK=?', (len(new), s))
        print('LAB 바꿈', len(new))
db.commit(); db.execute('pragma wal_checkpoint(truncate)'); db.close()
