/*!
 * breachline.js — 개인정보 유출 통보·신고 대장 판정 엔진 (순수 함수, DOM 없음).
 *
 * 한 행 = 한 건의 유출 사고. 인지·통지·신고 시각과 통지 6항목, 신고 대상 여부를 견준다.
 * 판정은 네 축(시한 30 / 통지 내용 25 / 신고 25 / 기록 20)의 합이다.
 */

export const VERSION = "1.0.0";
export const RULE_DATE = "2026-12-09";

const AXIS_MAX = { time: 30, content: 25, report: 25, record: 20 };
const HOUR = 3600000;

const COST = {
  no_aware: { axis: "time", sev: "high", base: 5 },
  no_notice: { axis: "time", sev: "high", base: 5 },
  late_notice: { axis: "time", sev: "high", base: 5 },
  notice_before_aware: { axis: "time", sev: "high", base: 5 },
  items_short: { axis: "content", sev: "med", base: 3 },
  method_missing: { axis: "content", sev: "med", base: 3 },
  public_only: { axis: "content", sev: "high", base: 4 },
  post_short: { axis: "content", sev: "med", base: 3 },
  report_missing: { axis: "report", sev: "high", base: 5 },
  report_late: { axis: "report", sev: "high", base: 5 },
  report_not_required: { axis: "report", sev: "low", base: 2 },
  report_channel: { axis: "report", sev: "med", base: 3 },
  id_missing: { axis: "record", sev: "med", base: 3 },
  id_dup: { axis: "record", sev: "med", base: 3 },
  scale_missing: { axis: "record", sev: "med", base: 3 },
  leak_after_aware: { axis: "record", sev: "med", base: 3 },
  owner_missing: { axis: "record", sev: "med", base: 3 },
  action_missing: { axis: "record", sev: "med", base: 3 },
};

const HEAD = {
  id: ["사고번호", "사건번호", "관리번호", "id", "case_no", "incident", "case", "no"],
  aware: ["인지일시", "인지일", "인지", "aware_at", "aware", "known_at"],
  leak: ["유출시점", "유출일시", "유출일", "leak_at", "leak", "breach_at"],
  items: ["유출항목", "유출 정보", "유출정보", "items", "data_types", "data"],
  uid: ["고유식별", "고유식별정보", "고유식별정보 여부", "unique_id"],
  sensitive: ["민감정보", "민감정보 여부", "sensitive"],
  intrusion: ["불법접근", "외부침입", "불법접근 여부", "intrusion"],
  people: ["대상인원", "정보주체 수", "대상 인원", "people", "affected"],
  notice: ["통지일시", "통지일", "통지", "notice_at", "notified_at", "notified"],
  method: ["통지방법", "통지 방법", "method", "channel"],
  n1: ["통지항목", "통지 항목", "notice_item", "n item"],
  n2: ["통지규모", "통지 규모", "notice_scale", "n scale"],
  n3: ["통지경위", "통지 경위", "notice_cause", "n cause"],
  n4: ["통지대책", "통지 대책", "notice_action", "n action"],
  n5: ["통지구제", "통지 구제", "notice_remedy", "n remedy"],
  n6: ["통지연락처", "통지 연락처", "notice_contact", "n contact"],
  post: ["게시일수", "게시 일수", "post_days"],
  report: ["신고일시", "신고일", "신고", "report_at", "reported_at", "reported"],
  agency: ["신고기관", "신고 기관", "agency"],
  dept: ["담당부서", "담당 부서", "dept", "department"],
  owner: ["담당자", "담당", "owner", "staff"],
  action: ["조치", "조치내용", "조치 내용", "action", "measures"],
};

export const NOTICE_ITEMS = ["n1", "n2", "n3", "n4", "n5", "n6"];

const KO_DATE = /(\d{4})[.\-/년]\s*(\d{1,2})[.\-/월]\s*(\d{1,2})일?/;
const KO_MONTH_DAY = /(?:^|[^\d])(\d{1,2})\s*[.\-/]\s*(\d{1,2})(?:[^\d]|$)/;
const TIME = /(\d{1,2}):(\d{2})/;

export function splitCsvLine(line) {
  const out = [];
  let cur = "";
  let quote = false;
  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i];
    if (quote) {
      if (ch === '"') {
        if (line[i + 1] === '"') { cur += '"'; i += 1; } else quote = false;
      } else cur += ch;
    } else if (ch === '"') quote = true;
    else if (ch === "," || ch === "\t" || ch === ";") { out.push(cur); cur = ""; }
    else cur += ch;
  }
  out.push(cur);
  return out.map((s) => s.trim());
}

function norm(s) {
  return String(s == null ? "" : s).replace(/\s+/g, " ").trim();
}

function key(s) {
  return norm(s).toLowerCase().replace(/[\s_()]/g, "");
}

export function parseWhen(raw, fallbackYear) {
  const s = norm(raw).replace(/[()]/g, " ");
  if (!s) return null;
  let y = null; let m = null; let d = null;
  const full = s.match(KO_DATE);
  if (full) {
    y = Number(full[1]); m = Number(full[2]); d = Number(full[3]);
  } else {
    const md = s.match(KO_MONTH_DAY);
    if (md) {
      m = Number(md[1]); d = Number(md[2]); y = fallbackYear || null;
    } else if (/^\d{8}$/.test(s)) {
      y = Number(s.slice(0, 4)); m = Number(s.slice(4, 6)); d = Number(s.slice(6, 8));
    } else return null;
  }
  if (!y || !m || !d) return null;
  if (m < 1 || m > 12 || d < 1 || d > 31) return null;
  const t = s.match(TIME);
  const hh = t ? Math.min(23, Number(t[1])) : 0;
  const mm = t ? Math.min(59, Number(t[2])) : 0;
  const ms = Date.UTC(y, m - 1, d, hh, mm);
  const probe = new Date(ms);
  if (probe.getUTCFullYear() !== y || probe.getUTCMonth() !== m - 1 || probe.getUTCDate() !== d) return null;
  return {
    iso: `${y}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`,
    y, m, d, hh, mm, ms,
    hasTime: Boolean(t),
    day: Date.UTC(y, m - 1, d) / 86400000,
  };
}

function flag(raw) {
  const s = norm(raw).toLowerCase();
  return /^(y|yes|예|o|○|true|1|있음|해당)$/.test(s);
}

export function analyze(text, options = {}) {
  const opt = {
    noticeLimit: Number.isFinite(options.noticeLimit) ? options.noticeLimit : 72,
    reportLimit: Number.isFinite(options.reportLimit) ? options.reportLimit : 72,
    postLimit: Number.isFinite(options.postLimit) ? options.postLimit : 30,
    threshold: Number.isFinite(options.threshold) ? options.threshold : 1000,
  };
  const raw = String(text || "").replace(/\r\n?/g, "\n").trim();
  if (!raw) return { ok: false, error: "empty" };
  const lines = raw.split("\n").filter((l) => l.trim() !== "");
  const header = splitCsvLine(lines[0]);
  const map = {};
  header.forEach((h, i) => {
    const k = key(h);
    for (const [field, names] of Object.entries(HEAD)) {
      if (names.some((n) => key(n) === k)) {
        if (!(field in map)) map[field] = i;
        break;
      }
    }
  });
  for (const f of ["id", "aware", "people"]) {
    if (!(f in map)) return { ok: false, error: "header", header };
  }
  const dataLines = lines.slice(1);
  if (!dataLines.length) return { ok: false, error: "norows" };

  const rows = dataLines.map((line, idx) => {
    const cells = splitCsvLine(line);
    const g = (f) => (f in map ? norm(cells[map[f]]) : "");
    const peopleRaw = g("people").replace(/[^\d]/g, "");
    return {
      n: idx + 1,
      id: g("id"),
      awareRaw: g("aware"),
      leakRaw: g("leak"),
      items: g("items"),
      uid: flag(g("uid")),
      sensitive: flag(g("sensitive")),
      intrusion: flag(g("intrusion")),
      people: peopleRaw ? Number(peopleRaw) : null,
      noticeRaw: g("notice"),
      method: g("method"),
      provided: Object.fromEntries(NOTICE_ITEMS.map((k) => [k, flag(g(k))])),
      post: Number(g("post").replace(/[^\d]/g, "")) || 0,
      reportRaw: g("report"),
      agency: g("agency"),
      dept: g("dept"),
      owner: g("owner"),
      action: g("action"),
    };
  });

  const years = rows.map((r) => parseWhen(r.awareRaw, null)).filter(Boolean).map((d) => d.y);
  const fallbackYear = years.length ? Math.max(...years) : new Date().getUTCFullYear();
  for (const r of rows) {
    r.aware = parseWhen(r.awareRaw, fallbackYear);
    r.leak = parseWhen(r.leakRaw, fallbackYear);
    r.notice = parseWhen(r.noticeRaw, fallbackYear);
    r.report = parseWhen(r.reportRaw, fallbackYear);
    r.providedCount = NOTICE_ITEMS.filter((k) => r.provided[k]).length;
    r.missing = NOTICE_ITEMS.filter((k) => !r.provided[k]);
    r.hours = r.aware && r.notice ? Math.round(((r.notice.ms - r.aware.ms) / HOUR) * 100) / 100 : null;
    r.reportHours = r.aware && r.report ? Math.round(((r.report.ms - r.aware.ms) / HOUR) * 100) / 100 : null;
    r.required = Boolean((r.people != null && r.people >= opt.threshold) || r.uid || r.sensitive || r.intrusion);
    r.publicOnly = /공고|홈페이지|게시|public notice|website|posting/i.test(r.method)
      && !/개별|서면|전자|전화|문자|individual|letter|electronic|phone|text/i.test(r.method);
  }

  const findings = [];
  const push = (code, list, extra = {}) => {
    if (!list.length) return;
    findings.push({
      code,
      axis: COST[code].axis,
      severity: COST[code].sev,
      rows: list.map((r) => r.n),
      data: { n: list.length, ...extra },
    });
  };

  push("no_aware", rows.filter((r) => !r.aware));
  push("no_notice", rows.filter((r) => r.aware && !r.notice));
  push("late_notice", rows.filter((r) => r.hours != null && r.hours > opt.noticeLimit), {
    hours: rows.filter((r) => r.hours != null && r.hours > opt.noticeLimit).map((r) => r.hours).slice(0, 6),
  });
  push("notice_before_aware", rows.filter((r) => r.hours != null && r.hours < 0), {
    hours: rows.filter((r) => r.hours != null && r.hours < 0).map((r) => r.hours).slice(0, 6),
  });

  push("items_short", rows.filter((r) => r.notice && r.providedCount < 6), {
    short: rows.filter((r) => r.notice && r.providedCount < 6).map((r) => 6 - r.providedCount).slice(0, 6),
  });
  push("method_missing", rows.filter((r) => !r.method));
  push("public_only", rows.filter((r) => r.publicOnly && (r.people || 0) >= opt.threshold), {
    people: rows.filter((r) => r.publicOnly && (r.people || 0) >= opt.threshold).map((r) => r.people).slice(0, 6),
  });
  push("post_short", rows.filter((r) => r.publicOnly && r.post > 0 && r.post < opt.postLimit));

  push("report_missing", rows.filter((r) => r.required && !r.report));
  push("report_late", rows.filter((r) => r.required && r.reportHours != null && r.reportHours > opt.reportLimit), {
    hours: rows.filter((r) => r.required && r.reportHours != null && r.reportHours > opt.reportLimit).map((r) => r.reportHours).slice(0, 6),
  });
  push("report_not_required", rows.filter((r) => !r.required && r.report));
  push("report_channel", rows.filter((r) => r.report && r.agency && !/한국인터넷진흥원|KISA|보호위원회|개인정보보호위원회|kisa/i.test(r.agency)));

  push("id_missing", rows.filter((r) => !r.id));
  const seen = new Map();
  const dup = [];
  for (const r of rows) {
    if (!r.id) continue;
    if (seen.has(r.id)) dup.push(r);
    else seen.set(r.id, r);
  }
  push("id_dup", dup, { list: [...new Set(dup.map((r) => r.id))].slice(0, 6) });
  push("scale_missing", rows.filter((r) => r.people == null || r.people <= 0));
  push("leak_after_aware", rows.filter((r) => r.aware && r.leak && r.leak.ms > r.aware.ms));
  push("owner_missing", rows.filter((r) => !r.dept || !r.owner));
  push("action_missing", rows.filter((r) => !r.action));

  const lost = { time: 0, content: 0, report: 0, record: 0 };
  for (const f of findings) {
    lost[f.axis] += COST[f.code].base + Math.max(0, f.data.n - 1) * 1;
  }
  const axes = {};
  for (const a of Object.keys(AXIS_MAX)) axes[a] = Math.max(0, Math.round((AXIS_MAX[a] - lost[a]) * 10) / 10);
  const score = Math.round(Object.values(axes).reduce((s, v) => s + v, 0) * 10) / 10;
  const grade = score >= 95 ? "A+" : score >= 85 ? "A" : score >= 75 ? "B" : score >= 60 ? "C" : "D";
  const high = findings.filter((f) => f.severity === "high").length;
  const band = !high && score >= 95 ? "ready" : high <= 1 && score >= 80 ? "partial" : "poor";

  const incidents = rows.map((r) => ({
    n: r.n,
    id: r.id,
    aware: r.aware,
    notice: r.notice,
    report: r.report,
    hours: r.hours,
    reportHours: r.reportHours,
    required: r.required,
    publicOnly: r.publicOnly,
    people: r.people,
    providedCount: r.providedCount,
    missing: r.missing,
    status: !r.aware ? "no_aware"
      : !r.notice ? "no_notice"
        : r.hours > opt.noticeLimit ? "late"
          : r.hours < 0 ? "before"
            : r.providedCount < 6 ? "items"
              : r.required && !r.report ? "report_missing"
                : r.required && r.reportHours != null && r.reportHours > opt.reportLimit ? "report_late"
                  : "ok",
  }));

  const noticeHours = incidents.filter((i) => i.hours != null).map((i) => Math.max(0, i.hours));
  const stats = {
    rows: rows.length,
    incidents: incidents.length,
    people: rows.reduce((s, r) => s + (r.people || 0), 0),
    noticeDone: rows.filter((r) => r.notice).length,
    required: rows.filter((r) => r.required).length,
    reported: rows.filter((r) => r.report).length,
    onTime: incidents.filter((i) => i.hours != null && i.hours >= 0 && i.hours <= opt.noticeLimit).length,
    maxHours: noticeHours.length ? Math.max(...noticeHours) : null,
    from: rows.map((r) => r.aware).filter(Boolean).sort((a, b) => a.ms - b.ms)[0]?.iso || null,
    to: rows.map((r) => r.aware).filter(Boolean).sort((a, b) => b.ms - a.ms)[0]?.iso || null,
    findings: findings.length,
    high, med: findings.filter((f) => f.severity === "med").length, low: findings.filter((f) => f.severity === "low").length,
  };

  return {
    ok: true, rows, findings, axes, score, grade, band, incidents, stats,
    ruleDate: RULE_DATE, version: VERSION, options: opt,
  };
}

export function toCsv(result) {
  const head = ["사고번호", "인지일시", "통지일시", "경과(시간)", "신고일시", "신고 대상", "통지항목", "판정", "지적 코드"];
  const byRow = new Map();
  for (const f of result.findings) for (const n of f.rows) {
    if (!byRow.has(n)) byRow.set(n, []);
    byRow.get(n).push(f.code);
  }
  const lines = [head.join(",")];
  for (const r of result.rows) {
    const codes = byRow.get(r.n) || [];
    lines.push([
      r.id, r.awareRaw, r.noticeRaw, r.hours == null ? "" : r.hours,
      r.reportRaw, r.required ? "예" : "아니오", `${r.providedCount}/6`,
      codes.length ? "확인" : "통과", codes.join(" "),
    ].map((v) => `"${String(v == null ? "" : v).replace(/"/g, '""')}"`).join(","));
  }
  return "\ufeff" + lines.join("\n") + "\n";
}

export function reportLines(result, lang = "ko") {
  const NF = new Intl.NumberFormat(lang === "en" ? "en-US" : "ko-KR");
  const s = result.stats;
  if (lang === "en") {
    return [
      `${NF.format(s.rows)} breach cases covering ${NF.format(s.people)} data subjects were judged (${s.from || "—"} to ${s.to || "—"}).`,
      `The verdict is ${result.score.toFixed(1)} ${result.grade}: deadline ${result.axes.time}/30, notice content ${result.axes.content}/25, reporting ${result.axes.report}/25, record ${result.axes.record}/20.`,
      `${NF.format(s.onTime)} cases notified within 72 hours; ${NF.format(s.required)} required a report to the authority and ${NF.format(s.reported)} were reported.`,
      result.findings.length
        ? `Fix first: ${result.findings.slice(0, 3).map((f) => f.code).join(", ")}.`
        : "No finding was raised. What remains is proof of delivery to the data subjects and the authority's receipt.",
      "This verdict reads the ledger only. It does not confirm that a notice actually reached each data subject, nor the content of the report filed with the authority.",
    ];
  }
  return [
    `유출 사고 ${NF.format(s.rows)}건·정보주체 ${NF.format(s.people)}명을 ${s.from || "—"}~${s.to || "—"} 인지분으로 판정했습니다.`,
    `판정은 ${result.score.toFixed(1)}점 ${result.grade}이며, 네 축은 시한 ${result.axes.time}/30 · 통지 내용 ${result.axes.content}/25 · 신고 ${result.axes.report}/25 · 기록 ${result.axes.record}/20입니다.`,
    `72시간 안에 통지한 사고는 ${NF.format(s.onTime)}건이고, 신고 대상은 ${NF.format(s.required)}건, 실제 신고는 ${NF.format(s.reported)}건입니다.`,
    result.findings.length
      ? `먼저 손댈 것은 ${result.findings.slice(0, 3).map((f) => f.code).join(", ")}입니다.`
      : "걸리는 자리를 찾지 못했습니다. 남은 것은 정보주체별 도달 확인과 신고 접수증입니다.",
    "이 판정은 대장만 읽습니다. 통지가 정보주체 각자에게 실제로 닿았는지, 신고서에 적은 내용이 사실과 맞는지는 확인하지 못합니다.",
  ];
}
