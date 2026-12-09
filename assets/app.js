/*!
 * app.js — Breachline 화면. 셈은 breachline.js, 이 파일은 입력·그리기·내보내기만 한다.
 */
import { analyze, toCsv, reportLines, NOTICE_ITEMS, VERSION, RULE_DATE } from "./breachline.js?v=1.0.0";
import { sample } from "../data/samples.js";

const $ = (s) => document.querySelector(s);
const $$ = (s) => [...document.querySelectorAll(s)];
const EN = document.documentElement.lang === "en";
const NF = new Intl.NumberFormat(EN ? "en-US" : "ko-KR");

let state = null;
let filter = "all";

const AXES = [
  { key: "time", max: 30 },
  { key: "content", max: 25 },
  { key: "report", max: 25 },
  { key: "record", max: 20 },
];

const T = {
  ko: {
    ready: (s) => `사고 ${NF.format(s.rows)}건 · 대상 ${NF.format(s.people)}명 · ${s.from || "—"}~${s.to || "—"} · 발견 ${NF.format(s.findings)}건`,
    empty: "대장을 기다리는 중입니다.",
    noDoc: "판정할 대장이 없습니다.",
    badHeader: (h) => `머리글에서 사고번호·인지일시·대상인원 열을 찾지 못했습니다. 지금 머리글: ${h || "없음"}`,
    noRows: "표에 읽을 행이 없습니다.",
    band: {
      ready: "이 대장이 통보를 설명함 — 남은 것은 도달 확인",
      partial: "통보는 대부분 됐으나 시한·신고에 확인할 자리",
      poor: "먼저 볼 자리 많음 — 기한 지난 통지와 신고부터",
    },
    scoreNote: (v) => `규칙 ${v}`,
    axesNote: (p) => `${p} / 4 축`,
    sev: { high: "높음", med: "보통", low: "낮음" },
    noFindings: "걸리는 자리를 찾지 못했습니다. 남은 것은 정보주체별 도달 확인과 신고 접수증입니다.",
    axes: { time: "시한", content: "통지 내용", report: "신고", record: "기록" },
    code: {
      no_aware: {
        title: (d) => `인지일시가 없는 사고 ${NF.format(d.n)}건`,
        text: () => "인지일시가 없으면 72시간이 언제 시작됐는지 셀 수 없습니다. 대장에 사고를 알게 된 시각을 그대로 적으세요.",
      },
      no_notice: {
        title: (d) => `통지하지 않은 사고 ${NF.format(d.n)}건`,
        text: () => "인지한 뒤 통지 기록이 없습니다. 통지하지 않은 유출은 그 자체로 별개의 위반입니다.",
      },
      late_notice: {
        title: (d) => `72시간을 넘겨 통지한 사고 ${NF.format(d.n)}건`,
        text: (d) => `${d.hours && d.hours.length ? `경과 ${d.hours.map((h) => h + "시간").join(", ")} — ` : ""}법정 기한을 넘겼습니다. 늦어진 이유와 그동안의 조치를 함께 남겨야 합니다.`,
      },
      notice_before_aware: {
        title: (d) => `인지보다 먼저 통지한 사고 ${NF.format(d.n)}건`,
        text: (d) => `${d.hours && d.hours.length ? `차이 ${d.hours.map((h) => h + "시간").join(", ")} — ` : ""}알게 된 때보다 통지가 앞서면 두 시각 가운데 하나가 잘못 적힌 것입니다.`,
      },
      items_short: {
        title: (d) => `통지 항목이 빠진 사고 ${NF.format(d.n)}건`,
        text: (d) => `${d.short && d.short.length ? `${d.short.map((n) => n + "개씩").join(", ")} 빠졌습니다 — ` : ""}빠진 항목을 채워 다시 통지하세요.`,
      },
      method_missing: {
        title: (d) => `통지 방법이 없는 사고 ${NF.format(d.n)}건`,
        text: () => "어떻게 알렸는지 없으면 통지가 있었는지도 증명하기 어렵습니다.",
      },
      public_only: {
        title: (d) => `개별 통지 없이 공고만 한 사고 ${NF.format(d.n)}건`,
        text: (d) => `${d.people && d.people.length ? `대상 ${d.people.map((n) => NF.format(n)).join(", ")}명 — ` : ""}공고는 연락처를 알 수 없을 때의 예외입니다. 연락처가 있는 정보주체에게는 개별 통지가 원칙입니다.`,
      },
      post_short: {
        title: (d) => `공고 게시가 30일에 못 미친 사고 ${NF.format(d.n)}건`,
        text: () => "공고로 갈음하려면 30일 이상 게시해야 합니다. 게시 기간을 확인하세요.",
      },
      report_missing: {
        title: (d) => `신고 대상인데 신고하지 않은 사고 ${NF.format(d.n)}건`,
        text: () => "1천명 이상, 민감정보·고유식별정보, 외부의 불법 접근 가운데 하나라도 해당하면 신고 대상입니다.",
      },
      report_late: {
        title: (d) => `신고가 72시간을 넘은 사고 ${NF.format(d.n)}건`,
        text: (d) => `${d.hours && d.hours.length ? `경과 ${d.hours.map((h) => h + "시간").join(", ")} — ` : ""}신고도 통지와 같은 72시간 안에 해야 합니다.`,
      },
      report_not_required: {
        title: (d) => `신고 대상이 아닌데 신고한 사고 ${NF.format(d.n)}건`,
        text: () => "잘못은 아니지만, 왜 신고했는지 근거를 남겨 두면 나중에 설명이 쉬워집니다.",
      },
      report_channel: {
        title: (d) => `신고 기관이 확인되지 않는 사고 ${NF.format(d.n)}건`,
        text: () => "신고는 개인정보보호위원회나 한국인터넷진흥원(KISA)으로 합니다. 접수 기관을 확인하세요.",
      },
      id_missing: {
        title: (d) => `사고번호가 없는 사고 ${NF.format(d.n)}건`,
        text: () => "사고번호가 없으면 뒤에 오는 조치·신고 기록이 어느 사고의 것인지 붙지 않습니다.",
      },
      id_dup: {
        title: (d) => `사고번호가 겹친 사고 ${NF.format(d.n)}건`,
        text: (d) => `${d.list && d.list.length ? d.list.join(", ") + " — " : ""}같은 번호가 두 번 나오면 뒤의 사고는 대장에서 찾을 수 없습니다.`,
      },
      scale_missing: {
        title: (d) => `대상 인원이 없는 사고 ${NF.format(d.n)}건`,
        text: () => "대상 인원이 없으면 신고 대상 여부(1천명 기준)를 가릴 수 없습니다.",
      },
      leak_after_aware: {
        title: (d) => `인지 뒤에 유출된 것으로 적힌 사고 ${NF.format(d.n)}건`,
        text: () => "알게 된 때보다 유출 시점이 뒤면 두 시각 가운데 하나가 잘못 적힌 것입니다.",
      },
      owner_missing: {
        title: (d) => `담당부서·담당자가 없는 사고 ${NF.format(d.n)}건`,
        text: () => "담당이 없으면 통지와 신고를 누가 했는지 남지 않습니다.",
      },
      action_missing: {
        title: (d) => `조치 내용이 없는 사고 ${NF.format(d.n)}건`,
        text: () => "피해 최소화 조치가 비어 있으면 통지 항목의 '대책'도 근거가 없습니다.",
      },
    },
    status: { ok: "통과", late: "기한 초과", before: "시각 역순", no_notice: "통지 없음", no_aware: "인지 없음", items: "항목 누락", report_missing: "신고 누락", report_late: "신고 지연" },
    fixLost: (v) => `−${v.toFixed(1)}점`,
    fixEmpty: "잃은 점수가 없습니다. 남은 것은 도달 확인입니다.",
    fixNote: (n) => `확인 ${NF.format(n)}건`,
    next: {
      time: "72시간을 넘긴 사고의 통지 시각과 사유를 다시 확인하고, 아직 통지하지 않은 사고는 지금 통지하세요.",
      content: "빠진 통지 항목을 채워 다시 알리고, 공고만 한 사고는 개별 통지 대상을 가려내세요.",
      report: "신고 대상인데 신고하지 않은 사고를 즉시 신고하고, 늦은 신고는 경과와 사유를 남기세요.",
      record: "사고번호·대상 인원·담당·조치를 채우고, 인지·유출·통지 시각의 순서를 바로잡으세요.",
    },
    columns: { id: "사고", aware: "인지", notice: "통지", hours: "경과", people: "대상", status: "판정", reason: "신고 사유", report: "신고일시", agency: "신고기관", verdict: "판정" },
    itemNames: { n1: "항목", n2: "규모", n3: "경위", n4: "대책", n5: "구제", n6: "연락처" },
    hours: (h) => `${h < 0 ? "−" : ""}${Math.abs(Math.round(h))}시간`,
    noValue: "—",
    yes: "예",
    no: "아니오",
    reason: { people: "1천명 이상", uid: "고유식별정보", sensitive: "민감정보", intrusion: "불법 접근" },
    reasonNone: "해당 없음",
    copied: "복사했습니다.",
    copyFail: "복사하지 못했습니다. 문장을 직접 선택해 주세요.",
    savedMd: "Markdown을 저장했습니다.",
    savedCsv: "CSV를 저장했습니다.",
    fileBig: "파일이 5MB보다 큽니다. 필요한 부분만 잘라 붙여넣어 주세요.",
    fileOk: (n) => `${NF.format(n)}행을 읽었습니다.`,
    fileError: "파일을 읽지 못했습니다.",
    clockNote: (n) => `${NF.format(n)}건`,
    noticeNote: (n) => `6항목 × ${NF.format(n)}건`,
    reportNote: (n) => `신고 대상 ${NF.format(n)}건`,
    matrixMissing: (n) => `${NF.format(n)}개 빠짐`,
    matrixFull: "6/6",
    missingLabel: "빠진 사고",
    missingTotal: (n) => `${NF.format(n)}칸 빠짐`,
  },
  en: {
    ready: (s) => `${NF.format(s.rows)} cases · ${NF.format(s.people)} people · ${s.from || "—"} to ${s.to || "—"} · ${NF.format(s.findings)} findings`,
    empty: "Waiting for a ledger.",
    noDoc: "No ledger to judge.",
    badHeader: (h) => `No case, awareness or people column in the header. Header now: ${h || "none"}`,
    noRows: "The table has no rows to read.",
    band: {
      ready: "This ledger explains the response — delivery proof remains",
      partial: "Mostly handled, with deadline and reporting to check",
      poor: "Many places to look first — late notices and missing reports",
    },
    scoreNote: (v) => `rules ${v}`,
    axesNote: (p) => `${p} / 4 axes`,
    sev: { high: "High", med: "Medium", low: "Low" },
    noFindings: "Nothing was caught. What remains is proof of delivery and the authority's receipt.",
    axes: { time: "Deadline", content: "Notice content", report: "Reporting", record: "Record" },
    code: {
      no_aware: {
        title: (d) => `${NF.format(d.n)} cases with no awareness time`,
        text: () => "Without an awareness time the 72 hours have no start. Record the moment the breach was known.",
      },
      no_notice: {
        title: (d) => `${NF.format(d.n)} cases never notified`,
        text: () => "No notice is recorded after awareness. An unnotified breach is a violation in itself.",
      },
      late_notice: {
        title: (d) => `${NF.format(d.n)} notices past 72 hours`,
        text: (d) => `${d.hours && d.hours.length ? `Elapsed ${d.hours.map((h) => h + "h").join(", ")} — ` : ""}The statutory deadline was missed; record the reason and what was done meanwhile.`,
      },
      notice_before_aware: {
        title: (d) => `${NF.format(d.n)} notices earlier than awareness`,
        text: (d) => `${d.hours && d.hours.length ? `Difference ${d.hours.map((h) => h + "h").join(", ")} — ` : ""}If the notice precedes awareness, one of the two times is wrong.`,
      },
      items_short: {
        title: (d) => `${NF.format(d.n)} notices missing required items`,
        text: (d) => `${d.short && d.short.length ? `Missing ${d.short.map((n) => n + " item(s)").join(", ")} — ` : ""}Fill the missing items and notify again.`,
      },
      method_missing: {
        title: (d) => `${NF.format(d.n)} cases with no notice method`,
        text: () => "Without the method there is no evidence a notice was given.",
      },
      public_only: {
        title: (d) => `${NF.format(d.n)} cases notified by public posting only`,
        text: (d) => `${d.people && d.people.length ? `${d.people.map((n) => NF.format(n)).join(", ")} people — ` : ""}Posting is the exception for subjects with no contact details; individual notice is the rule otherwise.`,
      },
      post_short: {
        title: (d) => `${NF.format(d.n)} postings shorter than 30 days`,
        text: () => "A posting replaces individual notice only when kept up for 30 days or more.",
      },
      report_missing: {
        title: (d) => `${NF.format(d.n)} reportable cases never reported`,
        text: () => "1,000 or more subjects, sensitive or unique identifiers, or outside intrusion makes a report mandatory.",
      },
      report_late: {
        title: (d) => `${NF.format(d.n)} reports past 72 hours`,
        text: (d) => `${d.hours && d.hours.length ? `Elapsed ${d.hours.map((h) => h + "h").join(", ")} — ` : ""}The report is due within the same 72 hours as the notice.`,
      },
      report_not_required: {
        title: (d) => `${NF.format(d.n)} reports filed though not required`,
        text: () => "Not an error, but record why it was filed so it can be explained later.",
      },
      report_channel: {
        title: (d) => `${NF.format(d.n)} reports to an unrecognised authority`,
        text: () => "Reports go to the Personal Information Protection Commission or KISA.",
      },
      id_missing: {
        title: (d) => `${NF.format(d.n)} cases with no case number`,
        text: () => "Without a case number the later actions and reports cannot be attached.",
      },
      id_dup: {
        title: (d) => `${NF.format(d.n)} cases share a case number`,
        text: (d) => `${d.list && d.list.length ? d.list.join(", ") + " — " : ""}The later case cannot be found in the ledger.`,
      },
      scale_missing: {
        title: (d) => `${NF.format(d.n)} cases with no number of subjects`,
        text: () => "Without the count the 1,000-subject reporting threshold cannot be decided.",
      },
      leak_after_aware: {
        title: (d) => `${NF.format(d.n)} cases where the leak follows awareness`,
        text: () => "A leak later than awareness means one of the two times is wrong.",
      },
      owner_missing: {
        title: (d) => `${NF.format(d.n)} cases with no department or owner`,
        text: () => "Without an owner, nobody is recorded as having notified or reported.",
      },
      action_missing: {
        title: (d) => `${NF.format(d.n)} cases with no action taken`,
        text: () => "Without an action the notice item on measures has nothing to cite.",
      },
    },
    status: { ok: "Pass", late: "Late", before: "Time reversed", no_notice: "Not notified", no_aware: "No awareness", items: "Items short", report_missing: "Not reported", report_late: "Report late" },
    fixLost: (v) => `−${v.toFixed(1)} pts`,
    fixEmpty: "No points lost. What remains is proof of delivery.",
    fixNote: (n) => `${NF.format(n)} to check`,
    next: {
      time: "Recheck the notice time and reason for cases past 72 hours, and notify any case not yet notified now.",
      content: "Fill the missing notice items and notify again; for posting-only cases, identify who should be told individually.",
      report: "Report any reportable case at once, and record the elapsed time and reason for a late report.",
      record: "Fill case numbers, subject counts, owners and actions, and correct the order of awareness, leak and notice times.",
    },
    columns: { id: "Case", aware: "Aware", notice: "Notified", hours: "Elapsed", people: "People", status: "Verdict", reason: "Report ground", report: "Reported", agency: "Agency", verdict: "Verdict" },
    itemNames: { n1: "Data", n2: "Scale", n3: "Cause", n4: "Measures", n5: "Remedy", n6: "Contact" },
    hours: (h) => `${h < 0 ? "−" : ""}${Math.abs(Math.round(h))}h`,
    noValue: "—",
    yes: "Yes",
    no: "No",
    reason: { people: "1,000+ subjects", uid: "Unique identifiers", sensitive: "Sensitive data", intrusion: "Outside intrusion" },
    reasonNone: "None",
    copied: "Copied.",
    copyFail: "Could not copy. Select the text and copy it yourself.",
    savedMd: "Markdown saved.",
    savedCsv: "CSV saved.",
    fileBig: "The file is over 5 MB. Paste only the part you need.",
    fileOk: (n) => `Read ${NF.format(n)} rows.`,
    fileError: "Could not read the file.",
    clockNote: (n) => `${NF.format(n)} cases`,
    noticeNote: (n) => `6 items × ${NF.format(n)} cases`,
    reportNote: (n) => `${NF.format(n)} reportable`,
    matrixMissing: (n) => `${NF.format(n)} missing`,
    matrixFull: "6/6",
    missingLabel: "Missing cases",
    missingTotal: (n) => `${NF.format(n)} cells missing`,
  },
};

const t = T[EN ? "en" : "ko"];
const num = (v) => NF.format(v);

function clearPanels() {
  for (const id of ["#score", "#grade"]) $(id).textContent = "\u2014";
  $("#gate").textContent = t.noDoc;
  $("#gate").dataset.pass = "0";
  for (const id of ["#c-high", "#c-med", "#c-low"]) $(id).textContent = "0";
  for (const id of ["#axis-bars", "#findings", "#clock-chart", "#notice-matrix", "#fix-cards", "#fix-list", "#report-body"]) $(id).innerHTML = "";
  $("#clock-table tbody").innerHTML = "";
  $("#report-table tbody").innerHTML = "";
  for (const id of ["#k-cases", "#k-people", "#k-ontime", "#k-required"]) $(id).textContent = "0";
  $("#k-max").textContent = "\u2014";
  for (const id of ["#clock-note", "#notice-note", "#report-note"]) $(id).textContent = "\u2014";
}

function options() {
  return {
    noticeLimit: Number($("#notice-limit").value) || 72,
    reportLimit: Number($("#report-limit").value) || 72,
    postLimit: Number($("#post-limit").value) || 30,
    threshold: Number($("#report-threshold").value) || 1000,
  };
}

function run() {
  state = analyze($("#doc-text").value, options());
  render();
}

function render() {
  const r = state;
  if (!r || r.ok === false) {
    if (r && r.error === "header") $("#input-status").textContent = t.badHeader(r.header ? r.header.join(", ") : "");
    else if (r && (r.error === "empty" || r.error === "norows")) $("#input-status").textContent = t.noRows;
    clearPanels();
    return;
  }
  const s = r.stats;
  $("#input-status").textContent = t.ready(s);
  $("#score").textContent = r.score.toFixed(1);
  $("#grade").textContent = r.grade;
  $("#score-note").textContent = t.scoreNote(r.ruleDate);
  const passed = AXES.filter((a) => r.axes[a.key] >= a.max * 0.9).length;
  $("#axes-note").textContent = t.axesNote(passed);
  $("#gate").textContent = t.band[r.band];
  $("#gate").dataset.pass = r.band === "ready" ? "1" : "0";
  $("#c-high").textContent = String(s.high);
  $("#c-med").textContent = String(s.med);
  $("#c-low").textContent = String(s.low);

  $("#k-cases").textContent = num(s.rows);
  $("#k-people").textContent = num(s.people);
  $("#k-ontime").textContent = num(s.onTime);
  $("#k-max").textContent = s.maxHours == null ? "\u2014" : t.hours(s.maxHours);
  $("#k-required").textContent = num(s.required);

  renderAxes(r);
  renderFindings(r);
  renderClock(r);
  renderMatrix(r);
  renderReportTable(r);
  renderFixes(r);
  renderReport(r);
}

function renderAxes(r) {
  const box = $("#axis-bars");
  box.innerHTML = "";
  for (const a of AXES) {
    const v = r.axes[a.key];
    const row = document.createElement("div");
    row.className = "axis";
    row.dataset.on = v >= a.max * 0.9 ? "1" : "0";
    const name = document.createElement("span");
    name.className = "axis__name";
    name.textContent = t.axes[a.key];
    const track = document.createElement("span");
    track.className = "axis__track";
    const fill = document.createElement("i");
    fill.style.width = `${Math.max(0, Math.min(100, (v / a.max) * 100))}%`;
    track.appendChild(fill);
    const val = document.createElement("span");
    val.className = "axis__val";
    val.textContent = `${v.toFixed(1)} / ${a.max}`;
    row.append(name, track, val);
    box.appendChild(row);
  }
}

function renderFindings(r) {
  const box = $("#findings");
  box.innerHTML = "";
  const list = r.findings.filter((f) => filter === "all" || f.severity === filter);
  if (!list.length) {
    const li = document.createElement("li");
    li.className = "finding--empty";
    li.textContent = t.noFindings;
    box.appendChild(li);
    return;
  }
  for (const f of list) {
    const c = t.code[f.code] || { title: () => f.code, text: () => "" };
    const li = document.createElement("li");
    li.dataset.sev = f.severity;
    const badge = document.createElement("span");
    badge.className = "sev";
    badge.dataset.sev = f.severity;
    badge.textContent = t.sev[f.severity];
    const body = document.createElement("div");
    body.className = "finding__body";
    const head = document.createElement("div");
    head.className = "finding__head";
    const h = document.createElement("b");
    h.className = "finding__title";
    h.textContent = c.title(f.data);
    head.appendChild(h);
    if (f.rows.length) {
      const where = document.createElement("span");
      where.className = "finding__line";
      where.textContent = EN
        ? `row ${f.rows.slice(0, 8).join(", ")}${f.rows.length > 8 ? ` +${f.rows.length - 8}` : ""}`
        : `행 ${f.rows.slice(0, 8).join(", ")}${f.rows.length > 8 ? ` 외 ${f.rows.length - 8}행` : ""}`;
      head.appendChild(where);
    }
    const p = document.createElement("p");
    p.className = "finding__text";
    p.textContent = c.text(f.data);
    const code = document.createElement("span");
    code.className = "finding__code";
    code.textContent = f.code;
    body.append(head, p);
    li.append(badge, body, code);
    box.appendChild(li);
  }
}

function renderClock(r) {
  const box = $("#clock-chart");
  box.innerHTML = "";
  const limit = r.options.noticeLimit;
  const maxHours = Math.max(limit * 1.35, ...r.incidents.map((i) => (i.hours == null ? 0 : Math.max(0, i.hours))), 24);
  const pct = (h) => `${Math.max(0, Math.min(100, (h / maxHours) * 100))}%`;
  const head = document.createElement("div");
  head.className = "clock-head";
  const hName = document.createElement("span");
  hName.className = "clock-label";
  hName.textContent = EN ? "Case" : "사고";
  head.appendChild(hName);
  const hTrack = document.createElement("span");
  hTrack.className = "clock-track clock-track--head";
  for (const mark of [0, 24, 48, 72]) {
    if (mark > maxHours) continue;
    const tick = document.createElement("span");
    tick.className = "clock-tick";
    tick.style.left = pct(mark);
    tick.textContent = `${mark}h`;
    hTrack.appendChild(tick);
  }
  head.appendChild(hTrack);
  const hVal = document.createElement("span");
  hVal.className = "clock-value clock-value--head";
  hVal.textContent = EN ? "Elapsed" : "경과";
  head.appendChild(hVal);
  box.appendChild(head);

  for (const i of r.incidents) {
    const row = document.createElement("div");
    row.className = "clock-row";
    row.dataset.status = i.status;
    const name = document.createElement("span");
    name.className = "clock-label";
    name.textContent = i.id || t.noValue;
    const track = document.createElement("span");
    track.className = "clock-track";
    const limitLine = document.createElement("span");
    limitLine.className = "clock-limit";
    limitLine.style.left = pct(limit);
    track.appendChild(limitLine);
    if (i.hours != null && i.hours >= 0) {
      const bar = document.createElement("span");
      bar.className = "clock-bar";
      bar.dataset.late = i.hours > limit ? "1" : "0";
      bar.style.width = pct(Math.min(i.hours, maxHours));
      track.appendChild(bar);
    }
    const val = document.createElement("span");
    val.className = "clock-value";
    val.textContent = i.hours == null ? t.noValue : t.hours(i.hours);
    row.append(name, track, val);
    box.appendChild(row);
  }
  $("#clock-note").textContent = t.clockNote(r.incidents.length);

  const tb = $("#clock-table tbody");
  tb.innerHTML = "";
  for (const i of r.incidents) {
    const tr = document.createElement("tr");
    const cells = [
      i.id || t.noValue,
      i.aware ? i.aware.iso : t.noValue,
      i.notice ? i.notice.iso : t.noValue,
      i.hours == null ? t.noValue : t.hours(i.hours),
      i.people == null ? t.noValue : num(i.people),
      t.status[i.status],
    ];
    cells.forEach((v, k) => {
      const td = document.createElement("td");
      td.textContent = v;
      if (k === 5 && i.status !== "ok") td.className = "marked";
      tr.appendChild(td);
    });
    tb.appendChild(tr);
  }
}

function renderMatrix(r) {
  const box = $("#notice-matrix");
  box.innerHTML = "";
  const head = document.createElement("div");
  head.className = "matrix-row matrix-row--head";
  const corner = document.createElement("span");
  corner.className = "matrix-label";
  corner.textContent = EN ? "Case" : "사고";
  head.appendChild(corner);
  for (const k of NOTICE_ITEMS) {
    const cell = document.createElement("span");
    cell.className = "matrix-head";
    cell.textContent = t.itemNames[k];
    head.appendChild(cell);
  }
  const tail = document.createElement("span");
  tail.className = "matrix-sum";
  tail.textContent = EN ? "Items" : "항목";
  head.appendChild(tail);
  box.appendChild(head);

  for (const i of r.incidents) {
    const row = document.createElement("div");
    row.className = "matrix-row";
    const label = document.createElement("span");
    label.className = "matrix-label";
    label.textContent = i.id || t.noValue;
    row.appendChild(label);
    const r2 = r.rows.find((x) => x.n === i.n);
    for (const k of NOTICE_ITEMS) {
      const cell = document.createElement("span");
      cell.className = "matrix-cell";
      cell.dataset.on = r2 && r2.provided[k] ? "1" : "0";
      cell.textContent = r2 && r2.provided[k] ? "●" : "○";
      cell.setAttribute("aria-label", `${t.itemNames[k]} ${r2 && r2.provided[k] ? t.yes : t.no}`);
      row.appendChild(cell);
    }
    const sum = document.createElement("span");
    sum.className = "matrix-sum";
    sum.dataset.on = i.providedCount === 6 ? "1" : "0";
    sum.textContent = i.providedCount === 6 ? t.matrixFull : t.matrixMissing(6 - i.providedCount);
    row.appendChild(sum);
    box.appendChild(row);
  }
  const foot = document.createElement("div");
  foot.className = "matrix-row matrix-row--foot";
  const flabel = document.createElement("span");
  flabel.className = "matrix-label";
  flabel.textContent = t.missingLabel;
  foot.appendChild(flabel);
  let totalMissing = 0;
  for (const k of NOTICE_ITEMS) {
    const missing = r.rows.filter((x) => !x.provided[k]).length;
    totalMissing += missing;
    const cell = document.createElement("span");
    cell.className = "matrix-foot";
    cell.textContent = missing ? String(missing) : "·";
    foot.appendChild(cell);
  }
  const fsum = document.createElement("span");
  fsum.className = "matrix-sum";
  fsum.textContent = totalMissing ? t.missingTotal(totalMissing) : t.matrixFull;
  foot.appendChild(fsum);
  box.appendChild(foot);
  $("#notice-note").textContent = t.noticeNote(r.incidents.length);
}

function renderReportTable(r) {
  const tb = $("#report-table tbody");
  tb.innerHTML = "";
  for (const row of r.rows) {
    const tr = document.createElement("tr");
    const reasons = [
      row.people != null && row.people >= r.options.threshold ? t.reason.people : null,
      row.uid ? t.reason.uid : null,
      row.sensitive ? t.reason.sensitive : null,
      row.intrusion ? t.reason.intrusion : null,
    ].filter(Boolean);
    const verdict = row.required
      ? (!row.report ? t.status.report_missing
        : row.reportHours != null && row.reportHours > r.options.reportLimit ? t.status.report_late : t.status.ok)
      : (row.report ? t.status.ok : t.reasonNone);
    const cells = [
      row.id || t.noValue,
      row.people == null ? t.noValue : num(row.people),
      reasons.length ? reasons.join(" · ") : t.reasonNone,
      row.report ? row.report.iso : t.noValue,
      row.reportHours == null ? t.noValue : t.hours(row.reportHours),
      row.agency || t.noValue,
      verdict,
    ];
    cells.forEach((v, k) => {
      const td = document.createElement("td");
      td.textContent = v;
      if (k === 6 && row.required && (!row.report || (row.reportHours != null && row.reportHours > r.options.reportLimit))) td.className = "marked";
      tr.appendChild(td);
    });
    tb.appendChild(tr);
  }
  $("#report-note").textContent = t.reportNote(r.stats.required);
}

function renderFixes(r) {
  const cards = $("#fix-cards");
  cards.innerHTML = "";
  const rank = AXES.map((a) => ({ ...a, lost: a.max - r.axes[a.key] })).sort((a, b) => b.lost - a.lost).slice(0, 3);
  rank.forEach((a, idx) => {
    const card = document.createElement("div");
    card.className = "fixcard";
    const n = document.createElement("span");
    n.className = "fixcard__rank";
    n.textContent = String(idx + 1);
    const body = document.createElement("div");
    const h = document.createElement("h3");
    h.textContent = t.axes[a.key];
    const lost = document.createElement("p");
    lost.className = "fixcard__lost";
    lost.textContent = a.lost > 0 ? t.fixLost(a.lost) : t.fixEmpty;
    const next = document.createElement("p");
    next.className = "fixcard__next";
    next.textContent = t.next[a.key];
    body.append(h, lost, next);
    card.append(n, body);
    cards.appendChild(card);
  });
  const list = $("#fix-list");
  list.innerHTML = "";
  const items = r.findings.slice(0, 6).map((f) => {
    const c = t.code[f.code];
    return `${c ? c.title(f.data) : f.code} — ${EN ? "rows" : "행"} ${f.rows.slice(0, 6).join(", ")}`;
  });
  if (!items.length) items.push(t.fixEmpty);
  for (const text of items) {
    const li = document.createElement("li");
    li.textContent = text;
    list.appendChild(li);
  }
  $("#fix-note").textContent = t.fixNote(r.findings.length);
}

function renderReport(r) {
  const list = $("#report-body");
  list.innerHTML = "";
  for (const line of reportLines(r, EN ? "en" : "ko")) {
    const li = document.createElement("li");
    li.textContent = line;
    list.appendChild(li);
  }
}

function toast(msg) {
  $("#report-status").textContent = msg;
}

function download(name, text, type) {
  const blob = new Blob([text], { type: type || "text/plain;charset=utf-8" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}

function loadSample(kind, scroll = false) {
  $("#doc-text").value = sample(kind);
  run();
  if (scroll) $("#input-status").scrollIntoView({ behavior: "smooth", block: "center" });
}

function wire() {
  $("#sample-busy").addEventListener("click", () => loadSample("busy", true));
  $("#sample-busy-2").addEventListener("click", () => loadSample("busy", true));
  $("#sample-clean").addEventListener("click", () => loadSample("clean", true));
  $("#run-btn").addEventListener("click", run);
  $("#clear-btn").addEventListener("click", () => {
    $("#doc-text").value = "";
    state = null;
    $("#input-status").textContent = t.empty;
    clearPanels();
  });
  $("#doc-text").addEventListener("input", () => {
    if ($("#doc-text").value.trim().length > 20) run();
  });
  for (const id of ["#notice-limit", "#report-limit", "#post-limit", "#report-threshold"]) {
    $(id).addEventListener("change", run);
  }
  $("#file-input").addEventListener("change", (e) => {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) { toast(t.fileBig); return; }
    const reader = new FileReader();
    reader.onload = () => {
      $("#doc-text").value = String(reader.result || "");
      const lines = $("#doc-text").value.split("\n").filter((l) => l.trim()).length;
      toast(t.fileOk(Math.max(0, lines - 1)));
      run();
    };
    reader.onerror = () => toast(t.fileError);
    reader.readAsText(file, "utf-8");
  });
  $$(".seg").forEach((b) => b.addEventListener("click", () => {
    $$(".seg").forEach((x) => x.setAttribute("aria-pressed", "false"));
    b.setAttribute("aria-pressed", "true");
    filter = b.dataset.sev;
    if (state && state.ok) renderFindings(state);
  }));
  $("#copy-report").addEventListener("click", async () => {
    const text = [...$("#report-body").children].map((li) => li.textContent).join("\n");
    try {
      await navigator.clipboard.writeText(text);
      toast(t.copied);
    } catch (e) {
      toast(t.copyFail);
    }
  });
  $("#export-md").addEventListener("click", () => {
    if (!state || !state.ok) return;
    const lines = [
      `# Breachline — ${EN ? "breach notification verdict" : "유출 통보·신고 판정"}`,
      "",
      ...reportLines(state, EN ? "en" : "ko").map((l) => `- ${l}`),
      "",
      `## ${EN ? "Findings" : "발견한 것"}`,
      "",
      `| ${EN ? "Code" : "코드"} | ${EN ? "Severity" : "심각도"} | ${EN ? "Rows" : "행"} |`,
      "|---|---|---|",
      ...state.findings.map((f) => `| ${f.code} | ${t.sev[f.severity]} | ${f.rows.join(", ")} |`),
      "",
      `Breachline v${VERSION} · ${RULE_DATE}`,
    ];
    download("breachline-report.md", lines.join("\n"), "text/markdown;charset=utf-8");
    toast(t.savedMd);
  });
  $("#export-csv").addEventListener("click", () => {
    if (!state || !state.ok) return;
    download("breachline-cases.csv", toCsv(state), "text/csv;charset=utf-8");
    toast(t.savedCsv);
  });
  $("#print-report").addEventListener("click", () => window.print());
}

wire();
loadSample("busy");
