#!/usr/bin/env python3
"""mudang.js(1:1 채팅판) 동작 검사 — 브라우저 없이 DOM·Web Audio를 흉내 내어
   · 스크립트가 예외 없이 초기화되는지
   · 자유 질문에서 주제(의도·세부 갈래)를 제대로 읽는지
   · 열 가지 질문의 답변이 모두 만들어지는지(서로 다른 문장, undefined/NaN 없음)
   · 10회 카운트가 차감되고 11번째가 막히며 '새 점사 시작'으로 되돌아가는지
   · 방울 소리(Web Audio 합성)가 오류 없이 울리는지 / AudioContext가 없을 때 조용히 false인지
   · (2026-12-05 개편) 자식 질문에 재물운·행운수·방위·색 같은 고정 블록이 끼지 않는지
   · 12지시(진시·미시·술시·축시 …) 한자 시간 표현이 0건인지
   · 연속 10문항 답변의 문장이 얼마나 겹치는지(유사도) · 청운/월하가 같은 문장을 쓰지 않는지
   를 확인하고 실제 답변 문장을 출력합니다.
"""
import json
import re
from difflib import SequenceMatcher
from pathlib import Path

import dukpy

ROOT = Path(__file__).resolve().parents[1]
src = (ROOT / "mudang.js").read_text(encoding="utf-8")

PRELUDE = r"""
var window = this;
var els = {};
var created = [];
function mk(id) {
  var e = {
    id: id, innerHTML: "", textContent: "", value: "", hidden: false,
    scrollTop: 0, scrollHeight: 120,
    classList: { add: function(){}, remove: function(){}, toggle: function(){}, contains: function(){ return false; } },
    addEventListener: function(){}, setAttribute: function(){}, getAttribute: function(){ return null; },
    querySelector: function(){ return null; }, querySelectorAll: function(){ return []; },
    appendChild: function(n){ this.children.push(n); }, remove: function(){},
    children: [], style: {}, closest: function(){ return null; }, focus: function(){}
  };
  return e;
}
var document = {
  readyState: "complete",
  querySelector: function(s){ if (!els[s]) els[s] = mk(s); return els[s]; },
  addEventListener: function(){},
  createElement: function(t){ var n = mk(t); created.push(n); return n; }
};
window.document = document;
var pending = [];
window.setInterval = function(fn){ pending.push(fn); return pending.length; };
window.clearInterval = function(id){ if (id) pending[id - 1] = null; };
window.setTimeout = function(fn){ return 1; };
window.clearTimeout = function(){};
window.matchMedia = function(){ return { matches: false }; };
var LS = {};
window.localStorage = {
  getItem: function(k){ return Object.prototype.hasOwnProperty.call(LS, k) ? LS[k] : null; },
  setItem: function(k, v){ LS[k] = String(v); }
};

/* ── Web Audio 목(실제 합성 경로를 그대로 태워 봄) ── */
var audioLog = { osc: 0, noise: 0, started: 0, connected: 0 };
function mkParam() {
  return {
    value: 0,
    setValueAtTime: function(){ return this; },
    exponentialRampToValueAtTime: function(){ return this; },
    linearRampToValueAtTime: function(){ return this; }
  };
}
function mkNode() {
  return {
    gain: mkParam(), pan: mkParam(), detune: mkParam(),
    frequency: mkParam(), Q: mkParam(),
    type: "", buffer: null,
    connect: function(){ audioLog.connected++; return this; },
    start: function(){ audioLog.started++; },
    stop: function(){}
  };
}
function FakeCtx() {
  this.currentTime = 0;
  this.sampleRate = 44100;
  this.state = "running";
  this.destination = mkNode();
}
FakeCtx.prototype.createGain = function(){ return mkNode(); };
FakeCtx.prototype.createOscillator = function(){ audioLog.osc++; return mkNode(); };
FakeCtx.prototype.createBiquadFilter = function(){ return mkNode(); };
FakeCtx.prototype.createStereoPanner = function(){ return mkNode(); };
FakeCtx.prototype.createConvolver = function(){ return mkNode(); };
FakeCtx.prototype.createBufferSource = function(){ audioLog.noise++; return mkNode(); };
FakeCtx.prototype.createBuffer = function(ch, len, rate){
  return {
    length: len,
    getChannelData: function(){ return { 0: 0, length: len, set: function(){}, fill: function(){} }; }
  };
};
FakeCtx.prototype.resume = function(){ this.state = "running"; };
window.AudioContext = FakeCtx;

/* ── 실제 방울 음원(Audio 엘리먼트) 흉내 ── */
audioLog.played = 0; audioLog.src = "";
window.Audio = function (src) {
  audioLog.src = src;
  this.src = src; this.volume = 1; this.currentTime = 0; this.preload = "";
  this.addEventListener = function () {};
  this.load = function () {};
  this.play = function () { audioLog.played++; return { then: function(){}, catch: function(){} }; };
};

/* ── 가짜 사주 데이터 ── */
var SAJU = {
  annual: function (p, gender, year) {
    return {
      yong: "화", hee: "목", gi: "금",
      roles: { stem: "재성", branch: "정인" },
      domains: [ { score: 78 }, { score: 74 }, { score: 66 }, { score: 71 } ],
      good: [{ m: 3, score: 82 }, { m: 9, score: 79 }],
      caution: [{ m: 7, score: 54 }, { m: 11, score: 58 }],
      dayClash: false, harmony: true,
      days: [], months: [],
      score: 81, grade: "상"
    };
  }
};
window.Saju = SAJU;

window.Unmyeong = {
  birth: function () { return { pillars: {} }; },
  analysis: function () {
    return {
      dayEl: "토", dayStem: 5, dayStemName: "己(기)", yinyang: "음",
      lacking: ["목", "수", "화", "토", "금"],
      strongest: ["토"], counts: { 목: 1, 화: 1, 토: 4, 금: 1, 수: 1 }, total: 8
    };
  },
  fortune: function () {
    return {
      gz: { hanja: "丁未", name: "정미", animal: "양", stemEl: "화", branchEl: "토" },
      score: 72, wealth: 76, relation: "controls", relText: "내가 재물을 쥐는 날",
      todayEl: "토", lucky: [5, 10, 25],
      luckyTime: "진시·미시·술시·축시", luckyDir: "중앙·집", luckyColor: "노란색",
      caution: "과한 베팅은 금물"
    };
  }
};
"""

ASK_HARNESS = r"""
var out = { ask: [] };
function drain() {
  var guard = 0;
  while (pending.length && guard < 40000) {
    var f = pending[pending.length - 1];
    if (!f) break;
    f();
    guard++;
  }
  pending.length = 0;
}
var qs = __QS__;
for (var i = 0; i < qs.length; i++) {
  var ok = window.Mudang.ask(qs[i]);
  drain();
  out.ask.push({
    q: qs[i], ok: ok,
    t: document.querySelector("#mdText").innerHTML,
    bubble: (function () {
      var kids = document.querySelector("#mdChat").children;
      for (var k = kids.length - 1; k >= 0; k--) {
        if (kids[k].className === "md-msg m") return kids[k].innerHTML;
      }
      return "";
    })(),
    used: window.Mudang.state().used,
    cast: window.Mudang.state().cast
  });
}
JSON.stringify(out);
"""

PARSE_HARNESS = r"""
var probes = __QS__;
var out = [];
for (var i = 0; i < probes.length; i++) {
  var m = window.Mudang.parse(probes[i][0]);
  out.push({ q: probes[i][0], want: probes[i][1], got: m.topic, kw: m.kw });
}
JSON.stringify(out);
"""

COUNT_HARNESS = r"""
var out = { count: {} };
function drain() {
  var guard = 0;
  while (pending.length && guard < 20000) {
    var f = pending[pending.length - 1];
    if (!f) break;
    f();
    guard++;
  }
  pending.length = 0;
}
var qs = ["이번 주 재물운이 궁금해요", "로또 이번 주에 당첨될까요?", "지금 사업을 더 밀어붙여도 될까요",
          "이직해도 될까요", "올해 연애운 어때요", "요즘 건강에서 조심할 게 있나요",
          "이사 시기는 언제가 좋을까요", "직장 상사와의 관계가 힘든데 어떻게 해야 할까요",
          "자격증 시험에 합격할 수 있을까요", "가족과의 갈등을 어떻게 풀어야 할까요"];
for (var qi = 0; qi < qs.length; qi++) { window.Mudang.ask(qs[qi]); drain(); }
out.count.afterTen = window.Mudang.state().used;
out.count.blocked = window.Mudang.ask("한 번 더 물어볼 수 있나요");
out.count.afterBlocked = window.Mudang.state().used;
var kids = document.querySelector("#mdChat").children;
out.count.notice = kids[kids.length - 1].className;
window.Mudang.reset(); drain();
out.count.afterReset = window.Mudang.state().used;
kids = document.querySelector("#mdChat").children;
out.count.resetBubble = kids[kids.length - 1].innerHTML;
out.count.resetOk = window.Mudang.ask("다시 물어봐도 되나요");
out.count.afterResetAsk = window.Mudang.state().used;
out.count.beforeHello = window.Mudang.state().used;
window.Mudang.ask("안녕하세요"); drain();
out.count.afterHello = window.Mudang.state().used;
var rang = window.Mudang.bell();
out.count.rang = rang;
out.count.bellSrc = audioLog.src;
out.count.bellPlayed = audioLog.played;
JSON.stringify(out);
"""


def jsrun(harness, cast=None):
    pre = PRELUDE
    if cast:
        pre = PRELUDE.replace("var LS = {};", "var LS = {\"bokchae.mudang.cast.v1\": '\"%s\"'};" % cast)
    code = pre + "\n" + src + "\n" + harness
    return json.loads(dukpy.evaljs([code]))


def strip(html):
    return re.sub(r"<[^>]*>", "", html or "")


def sent(text):
    return [s.strip() for s in re.split(r"(?<=[.!?])\s+", text) if len(s.strip()) > 8]


def sim(a, b):
    return SequenceMatcher(None, a, b).ratio()


ok = True
notes = []


def bad(msg):
    global ok
    ok = False
    notes.append(msg)
    print("  !! " + msg)


# ─────────────────────────── ① 주제·세부 갈래 읽기
PARSE_Q = [
    ["이번 주 재물운이 궁금해요", "money"],
    ["로또 이번 주에 당첨될까요?", "lotto"],
    ["지금 사업을 더 밀어붙여도 될까요", "business"],
    ["이직해도 될까요", "work"],
    ["올해 연애운 어때요", "love"],
    ["요즘 건강에서 조심할 게 있나요", "health"],
    ["이사 시기는 언제가 좋을까요", "move"],
    ["직장 상사와의 관계가 힘든데 어떻게 해야 할까요", "work"],
    ["자격증 시험에 합격할 수 있을까요", "exam"],
    ["가족과의 갈등을 어떻게 풀어야 할까요", "family"],
    ["친구랑 돈 때문에 다퉜는데 어떻게 해야 하지", "people"],
    ["내 사주 좀 봐 주세요", "saju"],
    ["그냥 다 잘될까요", "general"],
    ["제 자식들은 잘될까요?", "child"],
    ["우리 아이 성적이 오를까요?", "child"],
    ["아들 진로를 어떻게 밀어줘야 할까요?", "child"],
    ["딸이 사춘기라 말을 안 들어요", "child"],
    ["아이디어가 안 떠올라요", "general"],
    ["창업을 해도 될까요?", "business"],
    ["매출이 자꾸 떨어져요", "business"],
]
parsed = jsrun(PARSE_HARNESS.replace("__QS__", json.dumps(PARSE_Q)))
print("─" * 78)
print("① 질문 주제·세부 갈래 읽기")
for p in parsed:
    flag = "" if p["got"] == p["want"] else "   <-- 기대 %s" % p["want"]
    print("  %-36s → %-9s kw=%-6s%s" % (p["q"][:36], p["got"], p["kw"], flag))
    if p["got"] != p["want"]:
        bad("%s → %s (기대 %s)" % (p["q"], p["got"], p["want"]))

# ─────────────────────────── ② 청운·월하 각각 열 문항
SET1 = [
    "제 자식들은 잘될까요?",
    "우리 아이 성적이 오를까요?",
    "아들 진로를 어떻게 밀어줘야 할까요?",
    "딸이 사춘기라 말을 안 들어요",
    "이번 주 재물운이 궁금해요",
    "로또 이번 주에 당첨될까요?",
    "지금 사업을 더 밀어붙여도 될까요",
    "이직해도 될까요",
    "올해 연애운 어때요",
    "요즘 건강에서 조심할 게 있나요",
]
SET2 = [
    "창업을 해도 될까요?",
    "매출이 자꾸 떨어져요",
    "동업 제안이 왔는데 해도 될까요",
    "승진할 수 있을까요",
    "퇴사하고 싶어요",
    "전세를 구해야 할까요",
    "집을 사는 게 좋을까요",
    "요즘 잠을 못 자요",
    "소화가 안 돼요",
    "허리가 아파요",
]

SET3 = [
    "내 사주 좀 봐 주세요",
    "요즘 구설이 도는 것 같아요",
    "부모님 건강이 걱정이에요",
    "다음 달 출장을 가도 될까요",
    "시험 날짜를 언제로 잡을까요",
    "헤어진 사람이 자꾸 생각나요",
    "결혼해도 될까요",
    "로또 번호를 어떻게 골라야 할까요",
    "그냥 다 잘될까요",
    "사업 자금을 대출받아도 될까요",
]

male1 = jsrun(ASK_HARNESS.replace("__QS__", json.dumps(SET1)), cast="male")["ask"]
female1 = jsrun(ASK_HARNESS.replace("__QS__", json.dumps(SET1)), cast="female")["ask"]
male2 = jsrun(ASK_HARNESS.replace("__QS__", json.dumps(SET2)), cast="male")["ask"]
male3 = jsrun(ASK_HARNESS.replace("__QS__", json.dumps(SET3)), cast="male")["ask"]
female2 = jsrun(ASK_HARNESS.replace("__QS__", json.dumps(SET2)), cast="female")["ask"]

HOUR_RE = re.compile(r"(?:자|축|인|묘|진|사|오|미|신|유|술|해)시(?=[·,()\s]|$)")
FORBID = ["재물운", "행운의 수", "행운 수", "손에 붙는 수", "노란색", "붉은색", "청록색", "흰색·금색",
          "검정·남색", "중앙·집", "북쪽", "남쪽", "동쪽", "서쪽", "방위", "점이다", "점이에요"]
JARGON = ["木", "火", "土", "金", "水", "일간", "용신", "기신", "희신", "세운", "천간", "지지",
          "오행", "정미", "계축", "癸", "乙", "재성", "관성", "인성"]

print()
print("② 답변 본문 — 청운 / 월하 (각 10문항 × 2세트)")
for label, rows in (("청운", male1), ("월하", female1), ("청운", male2), ("월하", female2), ("청운", male3)):
    for i, a in enumerate(rows):
        t = strip(a["t"])
        flag = ""
        if len(t) < 200:
            flag += "  <-- 짧음(%d자)" % len(t)
        if any(x in t for x in ("undefined", "NaN", "null")):
            flag += "  <-- undefined/NaN"
        if not a["bubble"]:
            flag += "  <-- 채팅 말풍선 없음"
        jb = [w for w in JARGON if (w in t if re.match(r"[\u4e00-\u9fff]", w) else re.search(r"(?<![가-힣])" + w + r"(?![가-힣])", t))]
        if jb:
            flag += "  <-- 어려운 말: " + ",".join(jb)
        hb = HOUR_RE.findall(t)
        if hb:
            flag += "  <-- 12지시: " + ",".join(hb)
        print("  [%s] %02d %-30s %d자" % (label, i + 1, a["q"][:30], len(t)))
        print("     %s" % t)
        if flag:
            bad("%s / %s%s" % (label, a["q"], flag))
            print("     " + flag)

# ─────────────────────────── ③ 자식 질문에 고정 블록이 없는지
print()
print("③ 자식·자녀 질문에 재물운·행운수·방위·색 블록이 섞이지 않는지")
for label, rows in (("청운", male1[:4]), ("월하", female1[:4])):
    for a in rows:
        t = strip(a["t"])
        hits = [w for w in FORBID if w in t]
        has_month = bool(re.search(r"\d+월", t))
        has_action = any(w in t for w in ("시키는 말", "묻는 말", "대화", "잔소리", "학원", "습관", "진로", "밥상"))
        has_care = any(w in t for w in ("조심", "마라", "마세요", "삼가"))
        print("  [%s] %-32s 금지블록=%s 달=%s 행동=%s 주의=%s" %
              (label, a["q"][:32], "없음" if not hits else ",".join(hits), has_month, has_action, has_care))
        if hits:
            bad("자식 답변에 고정 블록: " + ",".join(hits))
        if not (has_month and has_action and has_care):
            bad("자식 답변에 시기·행동·주의가 빠짐: " + a["q"])

# ─────────────────────────── ④ 재물·로또에는 기운 블록이 있어야
print()
print("④ 재물·로또 질문에는 오늘 기운·숫자가 제대로 실리는지")
for a in male1[4:6] + female1[4:6]:
    t = strip(a["t"])
    need = "재물운" if "재물" in a["q"] else "손에 붙는 수"
    print("  %-30s '%s' 포함=%s" % (a["q"][:30], need, need in t))
    if need not in t:
        bad("기운 문장 누락: " + a["q"])

# ─────────────────────────── ⑤ 연속 문항 겹침
print()
print("⑤ 같은 사람에게 연속으로 물었을 때 문장이 얼마나 겹치는지")
for label, rows in (("청운", male1), ("월하", female1), ("청운", male2), ("월하", female2), ("청운", male3)):
    texts = [strip(a["t"]) for a in rows]
    mx, pair = 0.0, ""
    for i in range(len(texts)):
        for j in range(i + 1, len(texts)):
            r = sim(texts[i], texts[j])
            if r > mx:
                mx, pair = r, "%d↔%d" % (i + 1, j + 1)
    all_sent = []
    for t in texts:
        all_sent += sent(t)
    dup = {}
    for s in all_sent:
        dup[s] = dup.get(s, 0) + 1
    worst = sorted(dup.items(), key=lambda kv: -kv[1])[:3]
    print("  [%s] 최고 유사도 %.2f (%s) · 문장 %d개 · 최다 반복 %s" %
          (label, mx, pair, len(all_sent), [(s[:26], n) for s, n in worst]))
    if mx > 0.62:
        bad("%s 연속 답변 유사도 %.2f" % (label, mx))
    if worst and worst[0][1] > 2:
        bad("%s 같은 문장 3회 이상 반복: %s" % (label, worst[0][0][:30]))

# ─────────────────────────── ⑥ 청운 vs 월하
print()
print("⑥ 같은 질문에 청운과 월하가 같은 문장을 쓰지 않는지")
same_all = 0
for m, f in zip(male1, female1):
    tm, tf = strip(m["t"]), strip(f["t"])
    sm, sf = set(sent(tm)), set(sent(tf))
    shared = [s for s in (sm & sf) if len(s) > 12]
    jac = len(sm & sf) / max(1, len(sm | sf))
    r = sim(tm, tf)
    same_all += len(shared)
    print("  %-30s 글자유사도 %.2f · 문장겹침 %.2f (%d/%d)" % (m["q"][:30], r, jac, len(sm & sf), len(sm | sf)))
    if shared:
        print("     겹친 문장: %s" % shared[:2])
    if shared or jac > 0.15:
        bad("청운/월하 문장 겹침: %s (겹친 문장 %d, Jaccard %.2f)" % (m["q"], len(shared), jac))

# ─────────────────────────── ⑦ 세부 갈래별 답이 실제로 다른지
print()
print("⑦ 같은 주제 안에서 갈래별 답이 다른지 (창업·매출·동업 / 이직·승진·퇴사 / 전세·매수 / 잠·소화·허리)")
def ans(rows, key):
    for a in rows:
        if key in a["q"]:
            return strip(a["t"])
    return ""

checks = [
    ("창업", ans(male2, "창업"), ("간판", "첫 석 달", "사흘")),
    ("매출", ans(male2, "매출"), ("광고", "새는 곳", "첫 화면", "팔리는")),
    ("동업", ans(male2, "동업"), ("지분", "정산", "문서")),
    ("승진", ans(male2, "승진"), ("값을 부르", "지난해", "마무리")),
    ("퇴사", ans(male2, "퇴사"), ("월급날", "배울", "나오는")),
    ("전세", ans(male2, "전세"), ("보증금", "특약", "하루")),
    ("매수", ans(male2, "집을 사"), ("햇빛", "밤에", "동네", "두 번")),
    ("잠", ans(male2, "잠을"), ("잠", "새벽", "11시")),
    ("소화", ans(male2, "소화"), ("저녁", "위", "여덟")),
    ("허리", ans(male2, "허리"), ("허리", "한 시간", "일어나")),
]
for name, t, keys in checks:
    hit = [k for k in keys if k in t]
    print("  %-4s %s  (%s)" % (name, "구체 ✓" if hit else "구체 ✗", ",".join(hit) or "-"))
    if not hit:
        bad("갈래별 구체 문장 없음: " + name)

biz = [ans(male2, "창업"), ans(male2, "매출"), ans(male2, "동업")]
mx = max(sim(biz[i], biz[j]) for i in range(3) for j in range(i + 1, 3))
print("  사업 세 갈래 최고 유사도 %.2f" % mx)
if mx > 0.55:
    bad("사업 갈래 답변이 서로 비슷함 (%.2f)" % mx)

# ─────────────────────────── ⑧ 10회 카운트·잠금·방울
cnt = jsrun(COUNT_HARNESS)["count"]
print()
print("⑧ 10회 카운트 · 잠금 · 새 점사 · 방울")
print("  10번 뒤 사용=%d / 11번째 ask()=%s (사용 %d, class=%s)" %
      (cnt["afterTen"], cnt["blocked"], cnt["afterBlocked"], cnt["notice"]))
print("  새 점사 뒤 사용=%d / 다시 묻기=%s (사용 %d)" %
      (cnt["afterReset"], cnt["resetOk"], cnt["afterResetAsk"]))
print("  한담: '안녕하세요' 전 %d → 후 %d" % (cnt["beforeHello"], cnt["afterHello"]))
print("  방울: ring()=%s 음원=%s 재생=%d회" % (cnt["rang"], cnt["bellSrc"], cnt["bellPlayed"]))
if cnt["afterTen"] != 10 or cnt["blocked"] is not False or cnt["afterBlocked"] != 10:
    bad("10회 제한이 동작하지 않음")
if cnt["afterReset"] != 0 or cnt["afterResetAsk"] != 1 or cnt["notice"] != "md-msg n":
    bad("새 점사 시작이 동작하지 않음")
if cnt["afterHello"] != cnt["beforeHello"]:
    bad("한담이 10회 카운트를 먹음")
if not cnt["rang"] or "mudang-bell.wav" not in cnt["bellSrc"] or cnt["bellPlayed"] < 1:
    bad("실제 방울 음원이 재생되지 않음")

# ─────────────────────────── ⑨ 음원·오디오 장치 없음
code2 = (PRELUDE.replace("window.AudioContext = FakeCtx;", "window.AudioContext = null; window.webkitAudioContext = null;")
         + "\nwindow.Audio = null;\n" + src
         + '\nJSON.stringify({ ring: window.Mudang.bell(), isOn: window.Mudang.isSoundOn() });')
fallback = json.loads(dukpy.evaljs([code2]))
print()
print("⑨ 음원·오디오 장치가 없을 때 ring()=%s" % fallback["ring"])
if fallback["ring"] is not False:
    bad("오디오 장치가 없을 때 조용히 실패하지 않음")

print()
print("RESULT:", "OK" if ok else "FAIL")
if not ok:
    print("실패 항목:", len(notes))
raise SystemExit(0 if ok else 1)
