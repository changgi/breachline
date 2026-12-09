/*!
 * i18n.template.js v2.1 — KO/EN bilingual overlay, zero network requests.
 *
 *   <script src="./i18n.js" data-base="ko" data-slot=".topbar__inner" data-theme="light" defer></script>
 *
 * Language resolution, highest priority first:
 *   1. URL            ?lang=ko | ?lang=en      (explicit; remembered for this browser)
 *   2. localStorage   i18n-lang                (the visitor pressed KO | EN)
 *   3. automatic      timezone Asia/Seoul or navigator.language "ko*" → ko, else en
 * Search/preview bots are left on the base language so the Korean original stays indexed.
 *
 * The KO/EN control sits in the header (data-slot); on ≤640px, or inside a header that
 * has backdrop-filter/transform, it moves to <body> as a fixed 44×44 pill (a fixed child
 * of a filtered element would be positioned by that element, not the viewport).
 * <html lang> and data-lang are set synchronously so hub-nav.js (which watches them)
 * follows without extra wiring.
 *
 * Dictionary keys are Korean strings exactly as rendered; values are the English edition.
 * Inline markup (<em>, <b>, <a>) is allowed in values.
 */
(function () {
  'use strict';

  var DICT = {
"01 — 대장": "01 — Register",
"02 — 판정": "02 — Verdict",
"03 — 시한": "03 — Deadline",
"04 — 통지": "04 — Notice",
"05 — 신고": "05 — Reporting",
"06 — 할 일": "06 — To do",
"07 — 보고서": "07 — Report",
"08 — 규칙": "08 — Rules",
"0원": "Free",
"17시간": "17h",
"1천명 이상, 민감정보·고유식별정보, 외부의 불법 접근 가운데 하나라도 해당하면 신고 대상입니다. 대상인데 신고가 없거나 72시간을 넘기면 높음으로, 대상이 아닌데 신고했으면 확인할 자리로 남깁니다.": "One thousand or more subjects, sensitive or unique identifier data, or unlawful access from outside makes a case reportable. Reportable with no report, or past 72 hours, is raised as high; a report filed when none was required is left as a place to check.",
"72시간": "72 hours",
"72시간 내 통지": "Notified within 72h",
"72시간 안": "Within 72h",
"72시간 초과": "Past 72h",
"72시간이 시작된다": "when you know",
"98시간": "98h",
"Breachline 홈": "Breachline home",
"CSV 저장": "Save CSV",
"GitHub 저장소": "GitHub repository",
"MIT 라이선스": "MIT licence",
"Markdown 저장": "Save Markdown",
"© 2026 송창기 · MIT License · 개인정보 처리 없음(no server)": "© 2026 Song Chang-gi · MIT License · no personal data (no server)",
"· 외부 CDN 0 · 정적 페이지": "· no external CDN · static page",
"— 날짜는": "— Dates are read in the forms",
"개인정보 유출 사고 대장에서 72시간 통지·통지 6항목·신고 대상과 기한·기록을 가려 통보 상태와 보고 문장을 만드는 정적 페이지입니다. 대장을 저장하거나 어디로 보내지 않습니다.": "A static page that reads a breach register for the 72-hour notice, the six notice items, the reporting duty and the record, and turns them into a verdict and report sentences. It neither stores nor sends the register.",
"개인정보 유출 사고 대장을 그대로 넣으면, 인지한 때부터 72시간 안에 정보주체에게 통지했는지, 통지에 법이 정한 여섯 가지가 들어갔는지, 신고 대상인데 신고하지 않았거나 늦지 않았는지를 견줍니다. 유출은 발견이 늦으면 통보도 늦고, 통보가 늦으면 그 사실 자체가 두 번째 사고가 됩니다. 대장은 저장되지도 전송되지도 않습니다.": "Paste the breach register as it is and Breachline checks whether the data subjects were told within 72 hours of awareness, whether the notice carried the six items the law requires, and whether a report was due but missing or late. A breach found late is told late, and a late notice becomes a second incident in itself. The register is neither stored nor sent.",
"경과": "Elapsed",
"공고 게시(일)": "Posting (days)",
"규칙": "Rules",
"기록": "Record",
"낮음": "Low",
"내 대장 넣기": "Use my register",
"네 축": "Four axes",
"높음": "High",
"대상": "People",
"대상 인원": "Data subjects",
"대장": "Ledger",
"대장 · 한빛기록원 2026년 11월": "Register · Hanbit Archives, Nov 2026",
"대장 넣기로 바로 가기": "Skip to the ledger input",
"대장 파일 고르기": "Choose a register file",
"막대는 인지한 때부터 통지한 때까지입니다. 세로선이 법정 72시간이고, 선을 넘은 막대는 그만큼 늦은 통지입니다. 통지하지 않은 사고는 막대 없이 표시됩니다.": "The bar runs from awareness to notice. The vertical line is the statutory 72 hours, and a bar crossing it is a late notice by that much. A case never notified shows no bar.",
"만든 사람": "Made by",
"머리글": "Header",
"무엇을 세고, 무엇은 세지 않는가": "What is counted, and what is not",
"문장 복사": "Copy sentences",
"문장마다 그 숫자가 나온 조건(인지 기간·사고 수·대상 인원·기한)을 함께 적습니다. 이 보고서는 통지의 도달과 신고서의 내용을 판정하지 않고, 대장의 상태만 남깁니다.": "Every sentence carries the conditions that produced the number — period, cases, data subjects, limits. This report does not judge delivery of the notice or the content of the report; it leaves the state of the register.",
"바닥글 링크": "Footer links",
"바로 판정하기": "Try the sample",
"발견 9건": "9 findings",
"발견한 것": "What was found",
"버전": "Version",
"법정 72시간": "Statutory 72h",
"보고서": "Report",
"보통": "Medium",
"비용": "cost",
"비우기": "Clear",
"사고": "Case",
"사고 7건 · 대상 5,312명": "7 cases · 5,312 people",
"사고번호, 인지일시, 유출시점, 유출항목, 고유식별, 민감정보, 불법접근, 대상인원, 통지일시, 통지방법, 통지항목, 통지규모, 통지경위, 통지대책, 통지구제, 통지연락처, 게시일수, 신고일시, 신고기관, 담당부서, 담당자, 조치": "case, aware, leak, data, unique id, sensitive, intrusion, people, notified, method, n item, n scale, n cause, n action, n remedy, n contact, post days, reported, agency, department, owner, action",
"사용 안내": "User guide",
"숫자에 조건을 붙여": "Put the conditions next to the numbers",
"시계는 인지한 때에 시작된다": "The clock starts at awareness",
"시한": "Deadline",
"시한은 지나면 되돌릴 수 없으므로 시한 축부터 봅니다. 고친 뒤 같은 대장으로 다시 판정해, 남은 사고의 경과 시간이 그대로인지 확인하세요.": "A missed deadline cannot be undone, so the deadline axis comes first. After fixing, judge the same register again and confirm the elapsed hours of the remaining cases are unchanged.",
"신고": "Report",
"신고 기한(시간)": "Report limit (h)",
"신고 대상": "Reportable",
"신고 대상인가, 신고했나": "Was it reportable, and was it reported",
"신고 사유": "Report ground",
"신고 없음": "Not reported",
"신고 인원 기준": "Report threshold",
"신고 판정": "Reporting verdict",
"신고기관": "Agency",
"신고는 대상부터 가린다": "Reporting is decided by the ground first",
"신고일시": "Reported",
"심각도 필터": "Filter by severity",
"알게 된 때부터": "The clock starts",
"여섯 항목이 다 들어갔나": "Did all six items go in",
"유출 사고 대장": "Breach case register",
"유출 사고 대장 판정 요약": "Breach register verdict summary",
"유출 사고 대장을 그대로": "The breach register, as it is",
"유출 통보·신고 판정": "Breach notice & report verdict",
"유출된 개인정보의 항목, 유출 시점과 경위, 피해 최소화 대책·조치와 결과, 정보주체가 할 수 있는 피해 최소화 방법과 구제 절차, 담당부서·담당자와 연락처 — 그리고 규모. 여섯 칸 가운데 빠진 것이 있으면 통지 내용 축에서 셉니다.": "The items of data leaked, when and how, the measures taken and their result, what the subject can do and where to seek remedy, the responsible department and contact — and the scale. A missing column among the six is counted on the notice-content axis.",
"을 읽습니다.": "are accepted.",
"이 대장이 통보를 설명할 수 있나": "Can this register explain the response",
"이 도구는 대장만 읽습니다. 통지가 정보주체 각자에게 닿았는지, 신고서에 적은 내용이 사실과 맞는지, 유출 규모가 실제와 같은지는 확인하지 못합니다. 기관의 기준이 이 도구보다 엄하면 그 기준으로 읽으세요. 모든 표본은 가상 기관의 가상 사고입니다.": "This tool reads the register only. It cannot tell whether each data subject received the notice, whether the filed report is accurate, or whether the scale is real. If your institution's rules are stricter, read against them. Every sample is an invented incident at an invented institution.",
"이 도구는 브라우저에서 대장을 읽습니다. JavaScript를 켜 주세요.": "This tool reads the register in your browser. Please turn on JavaScript.",
"인쇄 · PDF": "Print · PDF",
"인지": "Aware",
"인지에서 통지까지 몇 시간": "Hours from awareness to notice",
"전송": "sent",
"전체": "All",
"점수는 네 축의 합입니다. 점수와 별도로, 이 대장으로는 알 수 없는 것(정보주체별 도달 여부, 신고서 내용의 사실성)을 늘 함께 적습니다.": "The score is the sum of four axes. Apart from the score, the page always says what this register cannot tell — whether each data subject received the notice, and whether the filed report is accurate.",
"정보주체 1천명 이상, 민감정보·고유식별정보, 외부의 불법 접근 가운데 하나라도 해당하면 보호위원회나 한국인터넷진흥원에 72시간 안에 신고해야 합니다.": "One thousand or more subjects, sensitive or unique identifier data, or unlawful access from outside makes a report to the Commission or KISA due within 72 hours.",
"주요 섹션": "Main sections",
"지금 먼저 할 세 가지": "Three things to do now",
"최장 경과": "Longest elapsed",
"통지": "Notice",
"통지 6항목": "Six notice items",
"통지 기한(시간)": "Notice limit (h)",
"통지 내용": "Notice content",
"통지 시한": "Notice deadline",
"통지 없음": "Not notified",
"통지 항목": "notice items",
"통지·신고": "notice & report",
"통지는 여섯 항목을 담는다": "A notice carries six items",
"통지는 유출을 알게 된 때부터 72시간 안에, 신고도 같은 72시간 안에 해야 합니다. 이 도구는 대장에 적힌 인지일시를 기산점으로 삼습니다. 인지일시가 비어 있으면 시한을 셀 수 없으므로 그 자체를 지적으로 남깁니다.": "Notice is due within 72 hours of learning of the breach, and so is the report. This tool starts the clock at the awareness time written in the register. A blank awareness time makes the deadline uncountable, so it is raised as a finding itself.",
"통지는 짧은 안내가 아니라 여섯 항목을 담은 고지입니다. 찬 원은 대장에 적혀 있는 항목, 빈 원은 빠진 항목입니다. 하나가 빠지면 정보주체는 무엇이 유출됐는지, 무엇을 해야 하는지 알 수 없습니다.": "A notice is not a short heads-up but a statement with six items. A filled circle is present in the register, a hollow one is missing — and with one missing the data subject cannot tell what leaked or what to do.",
"판정": "Verdict",
"판정 규칙": "Verdict rules",
"판정 점수": "Verdict score",
"판정하기": "Judge",
"표본 — 손볼 곳이 많은 달": "Sample — a month to fix",
"표본 — 잘 관리된 달": "Sample — a well-kept month",
"한 행이 한 건의 사고입니다. 인지일시와 통지일시만 있으면 72시간을 세고, 통지 여섯 항목과 신고 대상 여부는 칸에 적힌 대로 읽습니다. 엑셀에서 복사한 표를 붙여넣어도 됩니다.": "One row is one case. Awareness and notice times are enough to count the 72 hours; the six notice items and the reporting grounds are read exactly as written. A table copied from a spreadsheet can be pasted as is.",
"할 일": "To do",
"확인 목록": "Checklist"
};
  var RULES = [];
  var TITLE_EN = "Breachline — the clock starts when you know";
  var META_EN = {"og:locale": "en_US", "og:title": "The clock starts when you know", "og:description": "Paste a breach register and Breachline checks the 72-hour notice, the six required notice items, who must be reported and when, and the record itself. The register never leaves the browser.", "twitter:title": "Breachline — the clock starts when you know", "twitter:description": "72-hour notice, six items, reporting duty — one screen. In the browser only.", "description": "Review a personal data breach register: was notice given within 72 hours of awareness, did it carry the six required items, was a report due and filed in time. The register never leaves the browser."};
  var SITE_CSS = "";

  var KO = /[\uac00-\ud7af]/;
  var KO_G = /[\uac00-\ud7af]/g;
  var LS_KEY = 'i18n-lang';
  var BOT = /bot|crawl|spider|slurp|bingpreview|facebookexternalhit|embedly|pinterest|kakaotalk|telegrambot|whatsapp|discordbot/i;

  var script = document.currentScript || document.querySelector('script[src*="i18n.js"]');
  var ds = (script && script.dataset) || {};
  var slotSel = ds.slot || '';
  var baseLang = (ds.base || 'ko').toLowerCase().slice(0, 2) === 'en' ? 'en' : 'ko';
  if (ds.key) LS_KEY = ds.key;

  var params = null;
  try { params = new URLSearchParams(location.search); } catch (e) { params = null; }

  function paramLang() {
    try {
      var v = String((params && params.get('lang')) || '').toLowerCase();
      return v === 'en' || v === 'ko' ? v : '';
    } catch (e) { return ''; }
  }

  function storedLang() {
    try {
      var v = String(localStorage.getItem(LS_KEY) || '').toLowerCase();
      return v === 'en' || v === 'ko' ? v : '';
    } catch (e) { return ''; }
  }

  function remember(lang) {
    try { localStorage.setItem(LS_KEY, lang); } catch (e) { /* private mode */ }
  }

  function autoLang() {
    try {
      if (BOT.test(navigator.userAgent || '')) return baseLang;
      var tz = '';
      try { tz = Intl.DateTimeFormat().resolvedOptions().timeZone || ''; } catch (e) { tz = ''; }
      var nav = String(navigator.language || navigator.userLanguage || '').toLowerCase();
      if (tz === 'Asia/Seoul' || nav.indexOf('ko') === 0) return 'ko';
      return 'en';
    } catch (e) { return baseLang; }
  }

  var qLang = paramLang();
  var lang, source;
  if (qLang) {
    lang = qLang;
    source = 'url';
    remember(lang);          // a shared ?lang=en link keeps its language on later pages
  } else {
    var s = storedLang();
    if (s) { lang = s; source = 'stored'; }
    else { lang = autoLang(); source = 'auto'; }
  }
  var isEN = lang === 'en';

  /* 계열 내비(hub-nav.js)가 실행 순서와 무관하게 같은 언어를 보도록 즉시 동기화한다. */
  try {
    document.documentElement.lang = lang;
    document.documentElement.setAttribute('data-lang', lang);
    document.documentElement.setAttribute('data-i18n-source', source);
  } catch (e) { /* noop */ }

  function norm(s) { return String(s == null ? '' : s).replace(/\s+/g, ' ').trim(); }

  function lookup(s) {
    var k = norm(s);
    if (!k || !KO.test(k)) return null;
    return Object.prototype.hasOwnProperty.call(DICT, k) ? DICT[k] : null;
  }

  /* Dynamic strings (counts, dates, numbers) — an ordered rule list per site. */
  /* 억원 → KRW with a readable magnitude (437억원 → KRW 43.7bn, 74,000억원 → KRW 7.4tn). */
  function eok(n) {
    if (!isFinite(n)) return null;
    var v, u;
    if (n >= 10000) { v = n / 10000; u = 'tn'; }
    else if (n >= 10) { v = n / 10; u = 'bn'; }
    else { v = n * 100; u = 'm'; }
    var d = v >= 100 ? 0 : 1;
    return 'KRW ' + v.toFixed(d).replace(/\.0$/, '') + u;
  }

  function ruleify(s) {
    if (!KO.test(s)) return null;
    var out = s;
    for (var i = 0; i < RULES.length; i++) {
      var r = RULES[i], fmt = r[3] || '';
      try {
        if (fmt === 'eok') {
          out = out.replace(new RegExp(r[0], r[1] || 'g'), function (m, g1) {
            var t = eok(parseFloat(String(g1).replace(/,/g, '')));
            return t == null ? m : t;
          });
        } else {
          out = out.replace(new RegExp(r[0], r[1] || 'g'), r[2]);
        }
      } catch (e) { /* noop */ }
    }
    /* Accept a partial rule pass when most of the Korean is gone — the echo of a
       user's own query (?q=진료기록부) legitimately stays in Korean. */
    if (out === s) return null;
    var before = (s.match(KO_G) || []).length, after = (out.match(KO_G) || []).length;
    return !after || after <= before * 0.4 ? out : null;
  }

  var ATTRS = ['placeholder', 'aria-label', 'title', 'alt', 'aria-description'];

  function applyAttrs(root) {
    var els = root.querySelectorAll('[placeholder],[aria-label],[title],[alt],[aria-description]');
    for (var i = 0; i < els.length; i++) {
      var el = els[i], tag = (el.tagName || '').toLowerCase();
      if (tag === 'script' || tag === 'style') continue;
      for (var j = 0; j < ATTRS.length; j++) {
        var a = ATTRS[j], v = el.getAttribute(a);
        if (!v || !KO.test(v)) continue;
        var t = lookup(v) || ruleify(v);
        if (t != null) el.setAttribute(a, t);
      }
    }
  }

  /* A text node inside <pre>/<code> can hold several lines; translate line by line so the
     terminal layout and its indentation survive. */
  function applyLines(n) {
    var raw = n.nodeValue;
    if (raw.indexOf('\n') < 0) return null;
    var lines = raw.split('\n'), hit = false;
    for (var i = 0; i < lines.length; i++) {
      var m = lines[i].match(/^(\s*)([\s\S]*?)(\s*)$/);
      if (!m || !KO.test(m[2])) continue;
      var t = lookup(m[2]) || ruleify(m[2]);
      if (t != null) { lines[i] = m[1] + t + m[3]; hit = true; }
    }
    return hit ? lines.join('\n') : null;
  }

  function applyTextNodes(root) {
    var walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, null);
    var jobs = [], n, t, r;
    while ((n = walker.nextNode())) {
      if (!n.nodeValue || !KO.test(n.nodeValue)) continue;
      var parent = (n.parentNode && n.parentNode.nodeName || '').toLowerCase();
      if (parent === 'script' || parent === 'style') continue;   /* JS/CSS 문자열은 건드리지 않는다 */
      t = lookup(n.nodeValue);
      if (t != null) { jobs.push([n, t, 1]); continue; }
      var pl = applyLines(n);
      if (pl != null) { jobs.push([n, pl, 0]); continue; }
      r = ruleify(n.nodeValue);
      if (r != null) jobs.push([n, r, 0]);
    }
    for (var i = 0; i < jobs.length; i++) {
      if (!jobs[i][2]) { jobs[i][0].nodeValue = jobs[i][1]; continue; }
      var raw = jobs[i][0].nodeValue;
      var lead = (raw.match(/^\s*/) || [''])[0];
      var trail = (raw.match(/\s*$/) || [''])[0];
      jobs[i][0].nodeValue = lead + jobs[i][1] + trail;
    }
  }

  /* Block pass: a sentence split by inline markup (<b>, <br>, <em>) is matched whole.
     Only an element that holds Korean in its *own* text nodes qualifies — a decorative
     container (<div class="ph"><span class="dots">…</span><b>실측 규모</b></div>) whose
     Korean sits inside styled children keeps its structure; the child is translated by
     the text-node pass instead. Interactive or media descendants are never replaced
     unless the EN edition carries its own <a>/<button> markup. */
  var BLOCK_SEL = 'h1,h2,h3,h4,h5,h6,p,li,td,th,summary,figcaption,dt,dd,blockquote,caption,label,div,strong,em,b,small';
  var GUARD = 'a,button,input,select,textarea,img,svg,video,iframe,audio,[role="button"],[onclick]';

  function ownText(el) {
    var s = '';
    for (var n = el.firstChild; n; n = n.nextSibling) {
      if (n.nodeType === 3) s += n.nodeValue;
    }
    return s;
  }

  function applyBlocks(root) {
    var els = root.querySelectorAll(BLOCK_SEL);
    for (var i = 0; i < els.length; i++) {
      var el = els[i];
      if (!el.children.length) continue;
      if (!KO.test(ownText(el))) continue;
      if (!KO.test(el.textContent)) continue;
      var t = lookup(el.innerText) || lookup(el.textContent);
      if (t == null) continue;
      if (el.querySelector(GUARD) && t.indexOf('<a ') === -1 && t.indexOf('<button') === -1) continue;
      el.innerHTML = t;
    }
  }

  function setMeta() {
    if (!isEN) return;
    if (TITLE_EN && document.title !== TITLE_EN) document.title = TITLE_EN;
    for (var k in META_EN) {
      if (!Object.prototype.hasOwnProperty.call(META_EN, k)) continue;
      var el = document.querySelector('meta[name="' + k + '"],meta[property="' + k + '"]');
      if (el) el.setAttribute('content', META_EN[k]);
    }
  }

  var applying = false;
  function applyAll() {
    if (applying) return;
    applying = true;
    try {
      if (document.body) {
        applyBlocks(document.body);
        applyTextNodes(document.body);
        applyAttrs(document.body);
      }
      setMeta();
    } finally { applying = false; }
  }

  /* ── KO/EN control — header slot, fixed pill as fallback ─────────────────── */
  var CSS = '' +
    '.ls{--ls-line:rgba(127,127,127,.42);--ls-hover:rgba(127,127,127,.14);--ls-on:rgba(127,127,127,.20);' +
    '--ls-ink:#0f172a;color:var(--ls-ink);' +
    'display:inline-flex;align-items:center;gap:0;flex:0 0 auto;padding:2px;border:1px solid var(--ls-line);' +
    'border-radius:999px;font:800 12px/1 ui-sans-serif,system-ui,-apple-system,"Segoe UI",Roboto,"Apple SD Gothic Neo","Malgun Gothic",sans-serif;' +
    'letter-spacing:.04em;vertical-align:middle}' +
    '.ls[data-ink="light"]{--ls-ink:#f5f7fa;--ls-line:rgba(255,255,255,.46);--ls-hover:rgba(255,255,255,.16);--ls-on:rgba(255,255,255,.24)}' +
    '.ls a{display:inline-flex;align-items:center;justify-content:center;min-width:44px;min-height:44px;padding:0 10px;' +
    'border-radius:999px;color:var(--ls-ink);text-decoration:none;transition:background-color .18s,color .18s}' +
    '.ls a:hover{background:var(--ls-hover)}' +
    '.ls a:focus-visible{outline:2px solid currentColor;outline-offset:2px}' +
    '.ls a[aria-current="true"]{background:var(--ls-on);text-decoration:underline;text-underline-offset:3px;text-decoration-thickness:2px}' +
    '.ls-sep{width:1px;height:14px;background:var(--ls-line)}' +
    '.ls .ls-d{display:contents}' +
    '.ls .ls-m{display:none}' +
    '@media (max-width:640px){.ls .ls-d{display:none}.ls .ls-m{display:inline-flex}}' +
    /* 떠 있는 필: backdrop-filter/transform 이 걸린 헤더 안에서는 position:fixed 의 기준이
       그 헤더가 되므로 body 로 옮겨 단다. 어두운 판 위에서도 4.5:1 이 넘는 밝은 잉크. */
    '.ls[data-placed="float"]{position:fixed;left:12px;bottom:calc(12px + env(safe-area-inset-bottom));z-index:2147483000;' +
    '--ls-ink:#f8fafc;--ls-line:rgba(255,255,255,.46);--ls-hover:rgba(255,255,255,.16);--ls-on:rgba(255,255,255,.24);' +
    'background:rgba(18,22,30,.92);-webkit-backdrop-filter:blur(12px);backdrop-filter:blur(12px);' +
    'box-shadow:0 6px 22px rgba(0,0,0,.28)}' +
    '.ls[data-placed="float"] a{min-width:44px;min-height:44px}' +
    '#ls-fixed{position:fixed;left:12px;bottom:calc(12px + env(safe-area-inset-bottom));z-index:2147483000;' +
    'background:rgba(18,22,30,.92);color:#f8fafc;--ls-ink:#f8fafc;--ls-line:rgba(255,255,255,.46);' +
    '--ls-hover:rgba(255,255,255,.16);--ls-on:rgba(255,255,255,.24);' +
    '-webkit-backdrop-filter:blur(12px);backdrop-filter:blur(12px);box-shadow:0 6px 22px rgba(0,0,0,.28)}' +
    '#ls-fixed a{min-width:44px;min-height:44px}' +
    '#ls-fixed[data-inv="1"]{background:rgba(255,255,255,.94);color:#0f172a;--ls-ink:#0f172a;' +
    '--ls-line:rgba(15,23,42,.20);--ls-hover:rgba(15,23,42,.06);--ls-on:rgba(15,23,42,.12)}' +
    '@media print{.ls,#ls-fixed{display:none}}';

  function hrefFor(target) {
    var u;
    try { u = new URL(location.href); } catch (e) {
      return target === 'en' ? '?lang=en' : '?lang=ko';
    }
    u.searchParams.set('lang', target);   /* KO 쪽도 lang=ko 로 못 박아 공유·재방문에 같은 언어가 뜨게 */
    return u.pathname + (u.search || '') + u.hash;
  }

  function esc(s) { return String(s).replace(/"/g, '%22').replace(/</g, '%3C'); }

  function buildSwitch() {
    if (document.getElementById('ls-fixed') || document.querySelector('.ls')) return;
    var st = document.createElement('style');
    st.textContent = CSS + SITE_CSS;
    document.head.appendChild(st);

    var box = document.createElement('div');
    box.className = 'ls';
    box.setAttribute('data-ink', ds.ink || 'dark');
    box.setAttribute('role', 'group');
    box.setAttribute('aria-label', isEN ? 'Language' : 'Language / 언어');
    box.innerHTML =
      '<span class="ls-d">' +
      '<a href="' + esc(hrefFor('ko')) + '" lang="ko" hreflang="ko" data-set="ko"' + (isEN ? '' : ' aria-current="true"') + '>KO</a>' +
      '<span class="ls-sep" aria-hidden="true"></span>' +
      '<a href="' + esc(hrefFor('en')) + '" lang="en" hreflang="en" data-set="en"' + (isEN ? ' aria-current="true"' : '') + '>EN</a>' +
      '</span>' +
      '<a class="ls-m" href="' + esc(hrefFor(isEN ? 'ko' : 'en')) + '" lang="' + (isEN ? 'ko' : 'en') + '"' +
      ' data-set="' + (isEN ? 'ko' : 'en') + '" hreflang="' + (isEN ? 'ko' : 'en') + '"' +
      ' aria-label="' + (isEN ? 'View in Korean' : 'View in English') + '">' +
      (isEN ? 'KO' : 'EN') + '</a>';

    /* 토글 클릭 = 수동 선택 → localStorage 에 남겨 다음 페이지·재방문에도 유지. */
    box.addEventListener('click', function (e) {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      var a = e.target;
      while (a && a !== box && !(a.getAttribute && a.getAttribute('data-set'))) a = a.parentNode;
      if (a && a !== box) remember(a.getAttribute('data-set'));
    });

    var host = null;
    if (slotSel) {
      try { host = document.querySelector(slotSel); } catch (e) { host = null; }
    }

    function narrow() {
      try { return window.matchMedia('(max-width:640px)').matches; } catch (e) { return false; }
    }
    /* 헤더에 backdrop-filter 가 있으면 fixed 자식이 뷰포트가 아니라 그 헤더 기준으로
       놓인다 → body 로 옮긴다(transform 은 애니메이션 중인 헤더까지 끌어내지 않도록 보지 않는다). */
    function filtered(el) {
      try {
        var cs = window.getComputedStyle(el);
        var v = cs.backdropFilter || cs.webkitBackdropFilter || '';
        return !!v && v !== 'none';
      } catch (e) { return false; }
    }
    function place() {
      if (!host) {
        box.id = 'ls-fixed';
        box.setAttribute('data-placed', 'float');
        if (box.parentNode !== document.body) document.body.appendChild(box);
        return;
      }
      var float = narrow() || filtered(host);
      var target = float ? document.body : host;
      if (box.parentNode !== target) target.appendChild(box);
      box.setAttribute('data-placed', float ? 'float' : 'header');
    }
    place();
    if (window.matchMedia) {
      try {
        var mq = window.matchMedia('(max-width:640px)');
        if (mq.addEventListener) mq.addEventListener('change', place);
        else if (mq.addListener) mq.addListener(place);
      } catch (e) { /* noop */ }
    }
    window.addEventListener('resize', place, { passive: true });
  }

  function start() {
    if (isEN) applyAll();
    buildSwitch();
    if (!isEN) return;
    // dynamic content (React views, hub-nav, tab panels) — re-apply as it appears
    var pending = false;
    var obs = new MutationObserver(function () {
      if (pending) return;
      pending = true;
      setTimeout(function () { pending = false; applyAll(); }, 60);
    });
    obs.observe(document.body, { childList: true, subtree: true, characterData: true });
  }

  function boot() {
    var delay = Number(ds.delay || 0);
    if (ds.when === 'load') setTimeout(start, delay || 150);
    else start();
  }
  if (document.readyState === 'complete') boot();
  else if (ds.when === 'load') window.addEventListener('load', boot);
  else if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
