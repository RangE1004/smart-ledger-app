// tools/web.py가 Rules.java에서 만든다. 직접 고치지 않는다
const RULES = (() => {
  const AMOUNT = new RegExp("[0-9][0-9,]*\\s*[억만천]?\\s*원|(?:출금|입금|이체)\\s*[0-9][0-9,]*\\s[^\\n]{0,20}\\s?잔[액고]\\s*-?[0-9]|[0-9]\\s*\\((?:US)?\\$\\)|[0-9]\\s*\\([A-Z]{3}\\)|[₩￦$€¥£]\\s*[0-9]|(?<![A-Za-z])[A-Z]{3}\\s*[0-9][0-9,.]*|[0-9][0-9,.]*\\s*[A-Z]{3}(?![A-Za-z])|[0-9]\\s*(달러|엔|유로|위안)", "");
  const ACT = new RegExp("승인|매입|결제|출금|입금|이체|송금|취소|환불|충전|사용|납부|보냈|받았|인출|이용\\s?(?:금액|내역)|\\b(paid|payment|purchase|charged|refund(ed)?|receipt|received|sent)\\b", "i");
  const SECRET = new RegExp("(?:인증\\s?(?:번호|코드|문자)|본인\\s?확인\\s?(?:번호|코드)|(?:보안|일회용|로그인|접속)\\s?(?:번호|코드|비밀번호)|결제\\s?확인\\s?(?:번호|코드)|ARS\\s?승인\\s?번호|비밀번호|(?<![A-Za-z])OTP(?![A-Za-z])|(?:security|verification|confirmation|authentication|one.?time)\\s?(?:code|password|passcode|pin)|passcode)[^\\d\\n]{0,10}(?:\\d{4,8}|\\d{3}[ -]\\d{3})(?![\\d,.-]|\\s*원)|(?<![\\d,.-])\\d{4,8}\\]?\\s?(?:은|는|이|가)?\\s?(?:인증\\s?(?:번호|코드)|(?:본인\\s?확인|보안|일회용)\\s?(?:번호|코드))\\s?(?:입니다|이에요|예요|(?:을|를)\\s?입력)|(?<![\\d,.-])\\d{4,8} is your (?:[a-z]+ ){0,3}(?:code|passcode|password|pin)", "i");
  const ASK = new RegExp("인증\\s?(?:번호|코드|문자)|본인\\s?확인|(?:확인|보안|일회용|로그인|접속)\\s?(?:번호|코드)|비밀번호|ARS\\s?승인\\s?번호|인증\\s*[\\[(:]?\\s*\\d{4,8}(?![\\d,.]|\\s*원)|(?<![\\d,])\\d{4,8}\\]?\\s?(?:를|을)?\\s?입력|(?<![A-Za-z])OTP(?![A-Za-z])|(?:security|verification|confirmation|authentication|one.?time)\\s?(?:code|password|passcode|pin)|passcode", "i");
  const WARN = new RegExp("(?:인증\\s?(?:번호|코드)|비밀번호|보안\\s?카드(?:\\s?번호)?|(?:보안|일회용)\\s?(?:번호|코드)|본인\\s?확인|OTP)[^\\d\\n]{0,30}(?:사기|요구|요청하지|묻지|알려\\s?주지|유출|누구|타인|절대|공유|노출)[^\\d\\n]*", "gi");
  const LOOSE = new RegExp("(?<![\\d,./:*(-])\\d{4,8}(?![\\d,./:*)-]|\\s*원|년)", "i");
  const FIRM = new RegExp("(?:승인|출금|입금)(?!\\s?(?:번호|요청|대기|을|를|하시|하려))|결제(?:가|를)?\\s?(?:완료|했|됐|되었)|(?<![a-z])(?:paid|sent|received|refunded)(?![a-z])", "i");
  const SOURCE = new RegExp("(국민|KB|농협|NH|신한|삼성|현대|롯데|우리|하나|비씨|BC|씨티|수협|광주|전북|제주)\\s?(체크|신용)?\\s?(카드|은행|\\()|카카오뱅크|토스뱅크|케이뱅크|카카오페이|네이버페이|토스|IBK|기업은행|새마을금고|신협|우체국|\\[KB\\]|\\[NH\\]|저축은행|우체국|산림조합|페이코|PAYCO|SSG\\s?PAY|SSG페이|L\\.?PAY|엘페이|스마일페이|쿠페이|쿠팡페이|당근페이|제로페이|트래블월렛|지역화폐|동백전|e음|탐나는전|온통대전|대전사랑카드|여민전|PayPal|페이팔|Google Play|Apple|Wise|부산은행|경남은행|iM뱅크|SC제일|대구은행|산업은행|(?:하나|KB)\\s?Pay(?![a-z])|^(?=[\\s\\S]*?(?:[가-힣]\\*+[가-힣]?|\\d\\*\\d\\*|\\d\\*{2,}|일시불|\\d개월|(?:누적|잔액)[^\\n\\d]{0,4}\\d|Web\\s?발신))[\\s\\S]*?(?<![가-힣A-Za-z])(?:KB국민|KB|NH농협|NH|국민|농협|신한|삼성|현대|롯데|우리|하나|비씨|BC|씨티|수협|광주|전북|제주|기업|대구|부산|경남|MG)(?:(?:법인|가족|체크|신용)?(?:\\d\\*\\d\\*|\\d{4}(?!\\d|[,.]\\d|\\s*[원년]))|(?:법인|가족|체크|신용)?\\s?(?:해외)?(?:승인|취소)|체크카드|\\]?\\s?(?:출금|입금)\\s?\\d|\\]?,?\\s?\\d{1,2}/\\d{1,2}[\\s,]+\\d{1,2}:\\d{2}|\\s[A-Za-z][A-Za-z0-9 ]{1,20}승인)", "");
  const CHANNEL = new RegExp("^(?:(?:KB)?국민(?:은행|카드)|신한(?:은행|카드|SOL페이|SOL뱅크|SOLPay)|(?:우리|하나)(?:은행|카드)|(?:삼성|현대|롯데|BC|비씨|씨티|수협|전북|제주|광주|IBK|우체국|새마을금고|신협|카카오뱅크|토스뱅크|케이뱅크)카드|(?:NH)?농협(?:은행|카드)?|(?:IBK)?기업은행|IBK|SC제일은행|(?:한국)?씨티은행|(?:Sh)?수협(?:은행)?|(?:광주|전북|제주|산업|KDB산업|대구|(?:BNK)?부산|(?:BNK)?경남)은행|iM뱅크|우체국(?:예금|은행)?|(?:MG)?새마을금고|신협|산림조합|(?:SBI|OK|웰컴|페퍼|애큐온|다올)저축은행|카카오뱅크|케이뱅크|토스(?:뱅크|페이|증권)?|카카오페이(?:증권)?|네이버페이|Npay|페이코|PAYCO|삼성(?:페이|월렛)|SSG(?:페이|PAY)|L\\.?PAY|스마일페이|쿠팡페이|당근페이|제로페이|KBPay|하나(?:페이|Pay)|BC페이북|페이북|PayPal|페이팔|트래블월렛|카드영수증|모니모|티머니|동백전|탐나는전|온통대전|여민전|인천e음|울산페이|대구로페이|서울페이|코나아이)$", "i");
  const NOT_MONEY = new RegExp("게임|맞고|포커|고스톱|명함|화투|solitaire|카드뉴스", "i");
  const GIFT = new RegExp("^\\s*(?:\\[?(?:카카오페이|송금|송금\\s?봉투|송금보내요)\\]?[\\s:]*){0,3}([0-9][0-9,]*\\s?원을\\s?(?:보냈|받았)어요)[.!]?\\s*(?=$|\\n|송금\\s?받기|\\*|\\(안내|카카오페이|내역\\s?보기)", "");
  const DONE = new RegExp("(?:결제|송금|충전|입금|출금|환불|취소|이체)(?:이|가|를|을)?\\s?(?:완료|했|됐|되었)", "");
  // Rules.java의 secret, keep과 같은 순서다
  const secret = t => SECRET.test(t) || ASK.test(t) && !(FIRM.test(t) && AMOUNT.test(t)) && (LOOSE.test(t) || ASK.test(t.replace(WARN, '')));
  const chat = app => /메시지|메세지|문자|messages|카카오톡|kakaotalk/i.test(app || '') && !/카카오(뱅크|페이)/.test(app);
  const keep = (t, chat) => !secret(t) && (chat ? ACT.test(t) && AMOUNT.test(t) && SOURCE.test(t) : ACT.test(t) || AMOUNT.test(t));
  const channel = who => { const t = who.replace(/\s+/g, '').replace(/(알림톡|알림|알리미|공식|고객센터)$/, ''); return t.length <= 20 && CHANNEL.test(t); };
  const gift = (who, body) => { const m = body.length > 300 || secret(body) ? null : GIFT.exec(body), w = who.replace(/[\s\x00-\x1f\x7f]+/g, ' ').trim(); return m && '[카카오페이 송금] ' + (w ? w.slice(0, 20) : '친구') + '\n' + m[1]; };
  /** 남길 글이면 { raw, mark }, 아니면 null. Reader.java와 같은 순서다. 단축어는 알림의 제목을 첫 줄에 넣으므로 첫 줄을 보낸 사람으로 본다. 한 줄뿐이면 누가 보냈는지 모르는 글이다 */
  const take = (app, raw) => {
    const talk = /카카오톡|kakaotalk/i.test(app || '') && !/카카오(뱅크|페이)/.test(app), mail = /메일|mail|outlook/i.test(app || ''), l = raw.split('\n'), known = l.length > 1 && channel(l[0]);
    // 단체 대화방은 둘째 줄이 방 이름일 수 있다
    if (talk && !known) for (let i = 1; i < 3 && i < l.length; i++) { const g = gift(l[0], l.slice(i).join('\n')); if (g) return { raw: g, mark: ':chat|' }; }
    const ok = talk && known ? !secret(raw) && ACT.test(raw) && (AMOUNT.test(raw) || DONE.test(raw)) : keep(raw, chat(app));
    return ok ? { raw, mark: !(talk || mail) ? '' : known && talk ? ':talk|' : ':chat|' } : null;
  };
  return { chat, keep, channel, take };
})();
const CARD16=/(?<![\d,.*•-])(?!\d{4}-\d{4}-\d{4}-\d{4})\d{4}(?:\s?[ \/.·_–\n-]\s?)\d{4}(?:\s?[ \/.·_–\n-]\s?)\d{4}(?:\s?[ \/.·_–\n-]\s?)(?=\d{4}(?![\d,]|\s*원))/g;
const ACCNO=/(?<![\d,.*•-])(?:\d{2,6}(?:-\d{1,8}){1,4}|\d{10,16})(?![\d*•-]|[,.]\d|\s*원)/g;
const maskAcc=t=>String(t).replace(CARD16,'****-****-****-').replace(ACCNO,m=>{const n=m.replace(/-/g,'').length;if(n<10||n>16||/^0\d{1,2}-\d{3,4}-\d{4}$|^01\d{9}$/.test(m))return m;let i=0;const dash=m.includes('-');return m.replace(/\d/g,d=>{i++;return i<=3||i>n-4?d:dash||i===n-4?'*':'•'})});
const told = t => maskAcc(String(t).slice(0, 3000));
