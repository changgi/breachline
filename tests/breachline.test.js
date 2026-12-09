import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { analyze, parseWhen, splitCsvLine, toCsv, reportLines, VERSION, NOTICE_ITEMS } from "../assets/breachline.js";

const HEAD = "사고번호,인지일시,유출시점,유출항목,고유식별,민감정보,불법접근,대상인원,통지일시,통지방법,통지항목,통지규모,통지경위,통지대책,통지구제,통지연락처,게시일수,신고일시,신고기관,담당부서,담당자,조치";

function csv(rows) {
  return [HEAD, ...rows.map((r) => r.join(","))].join("\n");
}

function row(over = {}) {
  const base = {
    id: "B-2026-001", aware: "2026-11-03 10:00", leak: "2026-11-02 20:00", items: "성명·연락처",
    uid: "아니오", sensitive: "아니오", intrusion: "아니오", people: "320",
    notice: "2026-11-04 09:00", method: "전자",
    n1: "예", n2: "예", n3: "예", n4: "예", n5: "예", n6: "예", post: "0",
    report: "", agency: "", dept: "개인정보보호팀", owner: "보호팀 담당", action: "회수·삭제",
  };
  const r = { ...base, ...over };
  return [r.id, r.aware, r.leak, r.items, r.uid, r.sensitive, r.intrusion, r.people,
    r.notice, r.method, r.n1, r.n2, r.n3, r.n4, r.n5, r.n6, r.post, r.report, r.agency, r.dept, r.owner, r.action];
}

const codes = (r) => r.findings.map((f) => f.code);

describe("parsing", () => {
  it("점·슬래시·시각 표기", () => {
    expect(parseWhen("2026-11-06 08:00").iso).toBe("2026-11-06");
    expect(parseWhen("2026.11.6").iso).toBe("2026-11-06");
    expect(parseWhen("11/06", 2026).iso).toBe("2026-11-06");
    expect(parseWhen("2026-11-06 08:00").hh).toBe(8);
  });
  it("없는 날짜는 null", () => {
    expect(parseWhen("2026-02-30")).toBeNull();
    expect(parseWhen("")).toBeNull();
    expect(parseWhen("모름")).toBeNull();
  });
  it("따옴표·탭을 읽는다", () => {
    expect(splitCsvLine('"성명, 연락처",예')).toEqual(["성명, 연락처", "예"]);
    expect(splitCsvLine("가\t나")).toEqual(["가", "나"]);
  });
  it("한국어·영문 머리글", () => {
    expect(analyze(csv([row()])).ok).toBe(true);
    const en = readFileSync(new URL("../data/sample-busy-en.csv", import.meta.url), "utf8");
    expect(analyze(en).ok).toBe(true);
  });
  it("필수 열이 없으면 header", () => {
    expect(analyze("이름,값\n가,1").error).toBe("header");
  });
});

describe("시한", () => {
  it("72시간 안은 통과", () => {
    expect(codes(analyze(csv([row({ aware: "2026-11-03 10:00", notice: "2026-11-06 09:59" })])))).not.toContain("late_notice");
  });
  it("72시간을 넘으면 late_notice", () => {
    const r = analyze(csv([row({ aware: "2026-11-03 10:00", notice: "2026-11-06 10:30" })]));
    expect(codes(r)).toContain("late_notice");
    expect(r.findings.find((f) => f.code === "late_notice").data.hours[0]).toBeGreaterThan(72);
  });
  it("통지가 없으면 no_notice", () => {
    expect(codes(analyze(csv([row({ notice: "" })])))).toContain("no_notice");
  });
  it("통지가 인지보다 앞서면 notice_before_aware", () => {
    const r = analyze(csv([row({ aware: "2026-11-03 10:00", notice: "2026-11-03 09:00" })]));
    expect(codes(r)).toContain("notice_before_aware");
    expect(r.findings.find((f) => f.code === "notice_before_aware").data.hours[0]).toBe(-1);
  });
  it("인지일시가 없으면 no_aware", () => {
    const r = analyze(csv([row({ aware: "" })]));
    expect(codes(r)).toContain("no_aware");
    expect(codes(r)).not.toContain("late_notice");
  });
  it("기한을 24시간으로 바꾸면 판정이 달라진다", () => {
    const text = csv([row({ aware: "2026-11-03 10:00", notice: "2026-11-04 12:00" })]);
    expect(codes(analyze(text))).not.toContain("late_notice");
    expect(codes(analyze(text, { noticeLimit: 24 }))).toContain("late_notice");
  });
});

describe("통지 내용", () => {
  it("항목이 빠지면 items_short", () => {
    const r = analyze(csv([row({ n6: "아니오", n5: "아니오" })]));
    const f = r.findings.find((x) => x.code === "items_short");
    expect(f).toBeTruthy();
    expect(f.data.short[0]).toBe(2);
  });
  it("통지 방법이 없으면 method_missing", () => {
    expect(codes(analyze(csv([row({ method: "" })])))).toContain("method_missing");
  });
  it("1천명 이상인데 공고만 하면 public_only", () => {
    const r = analyze(csv([row({ method: "공고", people: "3600", post: "45" })]));
    expect(codes(r)).toContain("public_only");
  });
  it("소규모 공고는 public_only가 아니다", () => {
    expect(codes(analyze(csv([row({ method: "공고", people: "45", post: "45" })])))).not.toContain("public_only");
  });
  it("공고 게시가 30일 미만이면 post_short", () => {
    expect(codes(analyze(csv([row({ method: "공고", people: "45", post: "12" })])))).toContain("post_short");
  });
  it("개별 통지에 공고를 곁들인 것은 public_only가 아니다", () => {
    expect(codes(analyze(csv([row({ method: "전자·공고", people: "3600", post: "45" })])))).not.toContain("public_only");
  });
});

describe("신고", () => {
  it("1천명 이상인데 신고가 없으면 report_missing", () => {
    const r = analyze(csv([row({ people: "1240" })]));
    expect(codes(r)).toContain("report_missing");
  });
  it("고유식별정보면 소규모도 신고 의무가 있다", () => {
    const r = analyze(csv([row({ people: "10", uid: "예" })]));
    expect(codes(r)).toContain("report_missing");
  });
  it("민감정보·불법접근도 신고 사유다", () => {
    expect(codes(analyze(csv([row({ people: "10", sensitive: "예" })])))).toContain("report_missing");
    expect(codes(analyze(csv([row({ people: "10", intrusion: "예" })])))).toContain("report_missing");
  });
  it("72시간 안 신고는 통과, 넘으면 report_late", () => {
    const okRow = row({ people: "1500", report: "2026-11-06 09:00", agency: "한국인터넷진흥원" });
    expect(codes(analyze(csv([okRow])))).not.toContain("report_late");
    const lateRow = row({ people: "1500", report: "2026-11-07 09:00", agency: "한국인터넷진흥원" });
    expect(codes(analyze(csv([lateRow])))).toContain("report_late");
  });
  it("신고 대상이 아닌데 신고하면 report_not_required", () => {
    expect(codes(analyze(csv([row({ report: "2026-11-04 12:00", agency: "한국인터넷진흥원" })])))).toContain("report_not_required");
  });
  it("신고기관이 KISA·보호위원회가 아니면 report_channel", () => {
    expect(codes(analyze(csv([row({ people: "1500", report: "2026-11-04 12:00", agency: "경찰서" })])))).toContain("report_channel");
  });
  it("신고 인원 기준을 바꾸면 신고 대상이 달라진다", () => {
    const text = csv([row({ people: "800" })]);
    expect(codes(analyze(text))).not.toContain("report_missing");
    expect(codes(analyze(text, { threshold: 500 }))).toContain("report_missing");
  });
});

describe("기록", () => {
  it("사고번호 중복", () => {
    const r = analyze(csv([row(), row({ notice: "2026-11-05 09:00" })]));
    expect(codes(r)).toContain("id_dup");
  });
  it("사고번호·대상 인원 누락", () => {
    const c = codes(analyze(csv([row({ id: "", people: "" })])));
    expect(c).toEqual(expect.arrayContaining(["id_missing", "scale_missing"]));
  });
  it("인지 뒤 유출은 leak_after_aware", () => {
    expect(codes(analyze(csv([row({ aware: "2026-11-03 10:00", leak: "2026-11-04 09:00" })])))).toContain("leak_after_aware");
  });
  it("담당·조치 누락", () => {
    const c = codes(analyze(csv([row({ dept: "", owner: "", action: "" })])));
    expect(c).toEqual(expect.arrayContaining(["owner_missing", "action_missing"]));
  });
});

describe("점수·표본", () => {
  const busy = readFileSync(new URL("../data/sample-busy-ko.csv", import.meta.url), "utf8");
  const clean = readFileSync(new URL("../data/sample-clean-ko.csv", import.meta.url), "utf8");
  const en = readFileSync(new URL("../data/sample-busy-en.csv", import.meta.url), "utf8");

  it("손볼 곳이 많은 달 62.0 C · 발견 9건", () => {
    const r = analyze(busy);
    expect(r.score).toBe(62);
    expect(r.grade).toBe("C");
    expect(r.findings).toHaveLength(9);
    expect([r.stats.high, r.stats.med, r.stats.low]).toEqual([6, 3, 0]);
  });
  it("네 축의 합이 총점", () => {
    const r = analyze(busy);
    expect(Math.round(Object.values(r.axes).reduce((s, v) => s + v, 0) * 10) / 10).toBe(r.score);
  });
  it("잘 관리된 달 100.0 A+ · 발견 0", () => {
    const r = analyze(clean);
    expect(r.score).toBe(100);
    expect(r.grade).toBe("A+");
    expect(r.findings).toHaveLength(0);
    expect(r.band).toBe("ready");
  });
  it("한국어·영문 표본의 판정이 같다", () => {
    const a = analyze(busy);
    const b = analyze(en);
    expect(b.score).toBe(a.score);
    expect(b.findings.map((f) => f.code)).toEqual(a.findings.map((f) => f.code));
    expect(b.stats.people).toBe(a.stats.people);
  });
  it("통계 — 사고 7 · 대상 5,312 · 72시간 내 4 · 최장 98시간 · 신고 대상 3", () => {
    const r = analyze(busy);
    expect(r.stats.rows).toBe(7);
    expect(r.stats.people).toBe(5312);
    expect(r.stats.onTime).toBe(4);
    expect(r.stats.maxHours).toBe(98);
    expect(r.stats.required).toBe(3);
    expect(r.stats.findings).toBe(9);
  });
  it("사고 상태가 사건별로 표시된다", () => {
    const r = analyze(busy);
    const by = Object.fromEntries(r.incidents.map((i) => [i.n, i.status]));
    expect(by[2]).toBe("late");
    expect(by[3]).toBe("no_notice");
    expect(by[4]).toBe("before");
    expect(by[1]).toBe("ok");
  });
  it("축은 0 아래로 내려가지 않는다", () => {
    const bad = csv(Array.from({ length: 12 }, (_, i) => row({ id: `B-${i}`, aware: "", notice: "" })));
    for (const v of Object.values(analyze(bad).axes)) expect(v).toBeGreaterThanOrEqual(0);
  });
});

describe("내보내기", () => {
  const busy = readFileSync(new URL("../data/sample-busy-ko.csv", import.meta.url), "utf8");
  const r = analyze(busy);
  it("CSV BOM·머리글·행 수", () => {
    const out = toCsv(r);
    expect(out.charCodeAt(0)).toBe(0xfeff);
    expect(out.trimEnd().split("\n")).toHaveLength(8);
    expect(out.split("\n")[0]).toContain("경과(시간)");
  });
  it("한국어 보고서 5문장", () => {
    const lines = reportLines(r, "ko");
    expect(lines).toHaveLength(5);
    expect(lines[1]).toContain("62.0");
  });
  it("영문 보고서에 한글 없음", () => {
    const lines = reportLines(r, "en");
    expect(lines.join(" ")).not.toMatch(/[가-힣]/);
    expect(lines[0]).toContain("7 breach cases");
  });
  it("6항목 상수를 노출", () => {
    expect(NOTICE_ITEMS).toHaveLength(6);
    expect(VERSION).toBe("1.0.0");
  });
});
