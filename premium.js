/*! premium.js — 유료 등급 전용 콘텐츠
 *   · VIP: 특별 10조합(고정수·제외수 필터) / 1:1 오행 심층 리포트(용신·희신·기신) / 명당 기운 길일
 *   · 연간: 1년 대운 · 월별 재물운 캘린더
 *  모든 잠금 판단은 window.Membership.has(...) 하나만 봅니다. */
(function (global) {
  "use strict";

  var S = global.Saju;
  var M = global.Membership;
  /* 플레이스토어 무료·광고형 모드: 콘텐츠 태그를 '무료 개방'으로 표시 */
  var PLAY = !!global.BOKCHAE_PLAY;

  var GEN = { 목: "화", 화: "토", 토: "금", 금: "수", 수: "목" };     // 내가 생하는(식상)
  var GEN_BY = { 화: "목", 토: "화", 금: "토", 수: "금", 목: "수" };  // 나를 생하는(인성)
  var CON = { 목: "토", 토: "수", 수: "화", 화: "금", 금: "목" };     // 내가 극하는(재성)
  var CON_BY = { 토: "목", 수: "토", 화: "수", 금: "화", 목: "금" };  // 나를 극하는(관성)
  var H = S.ELEM_H;
  var LAST = { 수: [1, 6], 화: [2, 7], 목: [3, 8], 금: [4, 9], 토: [5, 0] };
  var COLOR_TXT = { 목: "청록색", 화: "붉은색", 토: "노란색", 금: "흰색·금색", 수: "검정·남색" };
  var DIR_TXT = { 목: "동쪽", 화: "남쪽", 토: "중앙·집 안", 금: "서쪽", 수: "북쪽" };
  var TIME_TXT = { 목: "03:30~07:30 (인·묘시)", 화: "09:30~13:30 (사·오시)", 토: "07:30~09:30·13:30~15:30", 금: "15:30~19:30 (신·유시)", 수: "21:30~01:30 (해·자시)" };
  var ACT_TXT = { 목: "새 제안·기획·시작", 화: "홍보·발표·사람 만나기", 토: "계약·저축·정리", 금: "결제·마무리·품질 점검", 수: "이동·거래·정보 수집" };
  var EL_SHORT = { 목: "성장과 시작", 화: "열정과 표현", 토: "안정과 축적", 금: "결단과 마무리", 수: "지혜와 흐름" };

  var TODAY = new Date();
  var state = { fixed: [], excluded: [], round: 0, err: "", view: "total", domain: null, month: null };

  function $(s, root) { return (root || document).querySelector(s); }
  function $$(s, root) { return Array.prototype.slice.call((root || document).querySelectorAll(s)); }
  function pad2(n) { return String(n).padStart(2, "0"); }
  function dkey(d) { return d.getFullYear() + "-" + pad2(d.getMonth() + 1) + "-" + pad2(d.getDate()); }
  function hash(s) { return S.hash(s); }

  function analysis() { return global.Unmyeong ? global.Unmyeong.analysis() : null; }
  function draws() { return global.Unmyeong ? global.Unmyeong.draws() : []; }
  function birthKey() { return global.Unmyeong ? global.Unmyeong.birthKey() : ""; }

  var TODAY_DS = dkey(TODAY);   // 앱을 연 날 기준
  /* 이번 주 추첨 회차 기준 씨앗 — 같은 주에는 같은 10조합이 나옵니다 */
  function seedDay() {
    var W = global.Weekly;
    return (W && W.roundKey) ? W.roundKey() : TODAY_DS;
  }
  var TODAY_GZ = S.dayGanzi(TODAY);

  /* 오행 판정 (억부법 간이) — saju.js 계산을 그대로 씁니다 */
  function ohaeng(a) { return S.ohaeng(a); }

  /* 월/일 기운이 나에게 하는 역할 */
  function relTo(myEl, el) {
    if (el === myEl) return "same";
    if (GEN[myEl] === el) return "gives";
    if (GEN[el] === myEl) return "receives";
    if (CON[myEl] === el) return "controls";
    if (CON[el] === myEl) return "controlled";
    return "neutral";
  }
  var REL_BONUS = { receives: 14, gives: 4, controls: 6, controlled: -9, same: 8, neutral: 0 };
  var REL_LINE = {
    receives: "기운이 나를 밀어주는 달", gives: "에너지가 밖으로 나가는 달",
    controls: "재물을 직접 쥐는 달", controlled: "눌리는 달, 지출 주의",
    same: "기운이 겹쳐 강해지는 달", neutral: "잔잔하게 흐르는 달"
  };

  function smallBalls(nums) {
    return nums.map(function (n) {
      var cls = n <= 10 ? "b1" : n <= 20 ? "b2" : n <= 30 ? "b3" : n <= 40 ? "b4" : "b5";
      return '<span class="ball small ' + cls + '">' + n + "</span>";
    }).join("");
  }

  /* ───────── 잠금 화면 ───────── */
  function ghostRow() {
    var out = "";
    for (var i = 0; i < 3; i++) {
      out += '<div class="ghost-row">' + new Array(7).join('<span class="ball small ghost">?</span>') + "</div>";
    }
    return out;
  }
  function gateHtml(feat, msg) {
    var need = (M && M.TIER_GATE[feat]) || "VIP";
    return '<div class="lock-soft">' +
      '<div class="lock-ico" aria-hidden="true">🔒</div>' +
      '<h3>' + need + " 회원 전용</h3>" +
      "<p>" + msg + "</p>" +
      ghostRow() +
      '<button type="button" class="btn btn-gold" data-open-plans style="margin-top:12px">멤버십 보고 열기</button>' +
      '<p class="tiny">이용권 코드를 등록하면 바로 열립니다.</p>' +
      "</div>";
  }
  function needSaju(where) {
    return '<div class="lock-soft">' +
      '<div class="lock-ico" aria-hidden="true">🀄</div>' +
      '<h3>사주를 먼저 입력해 주세요</h3>' +
      "<p>생년월일을 넣으면 " + where + "를 계산합니다. 이 기기 안에서만 계산되고 저장됩니다.</p>" +
      '<button type="button" class="btn btn-ghost" data-goto="saju">내 사주 입력하러 가기</button>' +
      "</div>";
  }
  function tagUpdate(id, feat, label) {
    var el = document.getElementById(id);
    if (!el) return;
    var on = M && M.has(feat);
    el.textContent = on ? (PLAY ? "무료 개방" : "이용 중") : label;
    el.classList.toggle("on", !!on);
  }

  /* ───────── 1) 특별 10조합 ───────── */
  function parseNums(str) {
    if (!str) return [];
    var seen = {}, out = [];
    String(str).split(/[^0-9]+/).forEach(function (t) {
      var n = parseInt(t, 10);
      if (n >= 1 && n <= 45 && !seen[n]) { seen[n] = 1; out.push(n); }
    });
    out.sort(function (a, b) { return a - b; });
    return out;
  }

  function mulberry32(a) {
    return function () {
      a |= 0; a = a + 0x6D2B79F5 | 0;
      var t = Math.imul(a ^ a >>> 15, 1 | a);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }

  function tenCombos(a, fixed, excluded, round) {
    var o = ohaeng(a);
    var st10 = S.statsFrom(draws(), 10);
    var pool = [];
    for (var n = 1; n <= 45; n++) {
      if (excluded.indexOf(n) >= 0 || fixed.indexOf(n) >= 0) continue;
      var el = S.numElem(n), w = 1;
      if (el === o.yong) w = 6;
      else if (el === o.hee) w = 4.5;
      else if (o.counts[el] === 0) w = 3;
      if (el === o.gi) w = 0.5;
      if (el === TODAY_GZ.branchEl) w += 1.2;
      if (st10.seen[n] === 999) w += 0.8;
      pool.push({ n: n, w: w, el: el });
    }
    var rnd = mulberry32(hash(birthKey() + "|ten|" + seedDay() + "|" + round + "|" + fixed.join("-") + "|" + excluded.join("-")));
    var out = [], used = {};
    var need = Math.max(1, 6 - fixed.length);

    for (var k = 0; k < 10; k++) {
      var best = null;
      for (var tryN = 0; tryN < 90; tryN++) {
        var nums = fixed.slice();
        var guard = 0;
        while (nums.length < 6 && guard++ < 900) {
          var totalW = 0, i;
          for (i = 0; i < pool.length; i++) totalW += pool[i].w;
          if (totalW <= 0) break;
          var t = rnd() * totalW, acc = 0, pick = null;
          for (i = 0; i < pool.length; i++) {
            acc += pool[i].w;
            if (t <= acc) { pick = pool[i].n; break; }
          }
          if (pick == null) pick = pool[pool.length - 1].n;
          if (nums.indexOf(pick) < 0) nums.push(pick);
        }
        if (nums.length < 6) continue;
        nums.sort(function (x, y) { return x - y; });
        var q = S.quality(nums);
        var key = nums.join(",");
        if (used[key]) continue;
        var bonus = 0;
        nums.forEach(function (x) { var e = S.numElem(x); if (e === o.yong) bonus += 2; else if (e === o.hee) bonus += 1; });
        var sc = q.score + bonus + (q.ok ? 12 : 0);
        if (!best || sc > best.sc) best = { nums: nums, q: q, sc: sc, key: key };
        if (q.ok && tryN > 6) break;
      }
      if (!best) break;
      used[best.key] = 1;
      out.push(best);
    }
    return { list: out, o: o, need: need };
  }

  function whyLine(combo, o) {
    var y = 0, h = 0, g = 0, d = 0;
    combo.nums.forEach(function (n) {
      var e = S.numElem(n);
      if (e === o.yong) y++;
      else if (e === o.hee) h++;
      else if (e === o.gi) g++;
      if (e === TODAY_GZ.branchEl) d++;
    });
    var parts = [];
    if (y) parts.push("용신 " + H[o.yong] + " " + y + "수");
    if (h) parts.push("희신 " + H[o.hee] + " " + h + "수");
    if (d) parts.push("오늘 기운 " + d + "수");
    if (g) parts.push("기신 " + H[o.gi] + " " + g + "수(주의)");
    return parts.length ? parts.join(" · ") : "균형 배치";
  }

  function renderTen() {
    var box = $("#tenBody");
    if (!box) return;
    tagUpdate("tenTag", "tenCombos", "VIP");
    var a = analysis();
    if (!a) { box.innerHTML = needSaju("이번 주 정밀 10조합"); bindCommon(box); return; }
    if (!(M && M.has("tenCombos"))) {
      box.innerHTML = gateHtml("tenCombos", "이번 주 추첨용 <b>정밀 10조합</b>을 고정수·제외수 필터로 만들고, 용신·희신 수리로 가중치를 줍니다.");
      bindCommon(box);
      return;
    }

    var o = ohaeng(a);
    var res = tenCombos(a, state.fixed, state.excluded, state.round);
    var err = state.err ? '<p class="form-err" style="display:block">' + state.err + "</p>" : "";

    box.innerHTML =
      '<p class="hint" style="margin:0 0 10px">용신 <b class="el-' + o.yong + '">' + H[o.yong] + "(" + o.yong + ")</b> · 희신 <b class=\"el-" + o.hee + '">' + H[o.hee] + "(" + o.hee + ")</b> 수리에 가중치를 두고, 고정수는 반드시 포함·제외수는 전부 뺍니다.</p>" +
      '<div class="filter-grid">' +
        '<label class="filter">고정수 <span>꼭 넣을 번호</span>' +
          '<input type="text" id="tenFixed" inputmode="numeric" placeholder="예) 7, 21" value="' + state.fixed.join(", ") + '" />' +
        "</label>" +
        '<label class="filter">제외수 <span>빼고 싶은 번호</span>' +
          '<input type="text" id="tenExclude" inputmode="numeric" placeholder="예) 13, 34" value="' + state.excluded.join(", ") + '" />' +
        "</label>" +
      "</div>" +
      err +
      '<div class="btn-row" style="margin:0 0 12px">' +
        '<button type="button" class="btn btn-primary" id="tenApply">필터 적용</button>' +
        '<button type="button" class="btn btn-ghost" id="tenShuffle">다른 10조합</button>' +
      "</div>" +
      '<div class="ten-list">' + res.list.map(function (c, i) {
        return '<div class="ten-item">' +
          '<span class="ten-idx">' + (i + 1) + "</span>" +
          '<span class="ten-balls">' + smallBalls(c.nums) + "</span>" +
          '<button type="button" class="icon-btn ten-save" data-ten-save="' + i + '">저장</button>' +
          '<span class="ten-why">' + whyLine(c, o) + " · 합 " + c.q.sum + " · 홀짝 " + c.q.odd + ":" + c.q.even + "</span>" +
          "</div>";
      }).join("") + "</div>" +
      '<p class="hint">같은 주·같은 필터에는 같은 조합이 나옵니다(사주·회차 씨앗 고정). ‘다른 10조합’을 누르면 새로 뽑습니다.</p>' +
      '<p class="tiny">10조합은 사주 수리·오늘 일진·최근 회차 통계를 결합한 참고용이며 당첨을 보장하지 않습니다.</p>';

    $("#tenApply").addEventListener("click", function () {
      var fx = parseNums($("#tenFixed").value).slice(0, 5);
      var ex = parseNums($("#tenExclude").value);
      var conflict = ex.filter(function (n) { return fx.indexOf(n) >= 0; });
      state.fixed = fx;
      state.excluded = ex.filter(function (n) { return fx.indexOf(n) < 0; });
      state.err = conflict.length ? "고정수와 제외수가 겹쳐 제외수에서 " + conflict.join(", ") + "을 뺐습니다." : "";
      state.round = 0;
      renderTen();
    });
    $("#tenShuffle").addEventListener("click", function () {
      state.round += 1;
      state.err = "";
      renderTen();
    });
    $$("[data-ten-save]", box).forEach(function (btn) {
      btn.addEventListener("click", function () {
        var c = res.list[parseInt(btn.getAttribute("data-ten-save"), 10)];
        document.dispatchEvent(new CustomEvent("unmyeong:savecombo", { detail: { nums: c.nums, title: "이번 주 정밀 10조합 " + (parseInt(btn.getAttribute("data-ten-save"), 10) + 1) } }));
        btn.textContent = "저장됨";
        btn.classList.add("saved");
      });
    });
    bindCommon(box);
  }

  /* ───────── 2) 오행 심층 리포트 ───────── */
  function renderDeep() {
    var box = $("#deepBody");
    if (!box) return;
    tagUpdate("deepTag", "deepReport", "VIP");
    var a = analysis();
    if (!a) { box.innerHTML = needSaju("심층 리포트"); bindCommon(box); return; }
    if (!(M && M.has("deepReport"))) {
      box.innerHTML = gateHtml("deepReport", "내 사주의 <b>용신·희신</b>과 <b>피해야 할 숫자</b>를 1:1로 풀어 드립니다. 용신을 채우는 색·방위·시간까지 안내합니다.");
      bindCommon(box);
      return;
    }

    var o = ohaeng(a);
    var meName = a.dayStemName;
    var max = Math.max.apply(null, S.ELEMS.map(function (e) { return a.counts[e]; })) || 1;

    var bars = S.ELEMS.map(function (e) {
      var c = a.counts[e];
      return '<div class="bal-row' + (e === o.yong ? " key" : "") + '"><div class="lbl">' + H[e] + "</div>" +
        '<div class="bal-bar"><i style="width:' + Math.round(c / max * 100) + "%;background:" + S.ELEM_COLOR[e] + '"></i></div>' +
        '<div class="num">' + c + "</div></div>";
    }).join("");

    function cell(kind, label, el, cls) {
      return '<div class="el-card ' + cls + '">' +
        '<span class="el-kind">' + label + "</span>" +
        '<span class="el-big el-' + el + '">' + H[el] + "</span>" +
        '<span class="el-name">' + el + " · " + EL_SHORT[el] + "</span>" +
        '<span class="el-nums">끝수 ' + LAST[el].join("·") + "</span>" +
        "</div>";
    }

    box.innerHTML =
      '<div class="deep-head">' +
        "<b>일간 " + meName + "</b> · " + (o.strong ? "신강(身强)" : "신약(身弱)") + " · " + a.yinyang +
        "<br><span class='tiny'>기운을 받쳐 주는 힘 " + o.support + "/" + o.total + "자 · 부족 " + a.lacking.map(function (e) { return H[e]; }).join("·") + "</span>" +
      "</div>" +
      '<div class="el-cards">' +
        cell("yong", "용신 用神", o.yong, "yong") +
        cell("hee", "희신 喜神", o.hee, "hee") +
        cell("gi", "기신 忌神", o.gi, "gi") +
      "</div>" +
      '<div class="balance" style="margin-top:14px">' + bars + "</div>" +
      '<div class="deep-body">' +
        "<p><b>용신 " + H[o.yong] + "(" + o.yong + ")</b> — " + (o.strong
          ? "기운이 강한 편이라 " + H[o.yong] + "으로 흘려보내고 " + H[o.hee] + "으로 결실을 챙기는 흐름이 좋습니다."
          : "기운이 약한 편이라 " + H[o.yong] + "으로 나를 받쳐 주고 " + H[o.hee] + "으로 힘을 보태는 흐름이 좋습니다.") +
          " 색은 " + COLOR_TXT[o.yong] + ", 방위는 " + DIR_TXT[o.yong] + ", 시간은 " + TIME_TXT[o.yong] + "입니다.</p>" +
        "<p><b>재물 습관</b> — " + H[o.yong] + "의 기운이 도는 때에 " + ACT_TXT[o.yong] + " 같은 일을 하면 흐름이 붙습니다. 구매·계약처럼 되돌리기 어려운 일은 " + H[o.gi] + "의 기운이 강한 날을 피하세요.</p>" +
        "<p><b>번호 활용</b> — 끝수 <b>" + LAST[o.yong].join("·") + "</b>(" + H[o.yong] + ")와 <b>" + LAST[o.hee].join("·") + "</b>(" + H[o.hee] + ")를 중심으로, 오늘 일진 끝수 " + LAST[TODAY_GZ.branchEl].join("·") + "를 1~2개 섞는 구성이 내 사주와 가장 잘 맞습니다." +
          (a.lacking.length ? " 사주에 없는 <b>" + a.lacking.map(function (e) { return H[e]; }).join("·") + "</b>(끝수 " + a.lacking.map(function (e) { return LAST[e].join("·"); }).join(" / ") + ")은 보조 기운으로 함께 쓰면 좋습니다." : "") + "</p>" +
        "<p><b>피해야 할 숫자</b> — 끝수 <b class='el-" + o.gi + "'>" + LAST[o.gi].join("·") + "</b> (" + H[o.gi] + " · 기신). 이 끝수 번호는 10조합에서 자동으로 가중치를 낮춥니다.</p>" +
      "</div>" +
      '<div class="chip-line">' +
        '<span class="chip">용신 숫자 <b>' + S.ELEM_NUMS[o.yong].join(" · ") + "</b></span>" +
        '<span class="chip">희신 숫자 <b>' + S.ELEM_NUMS[o.hee].join(" · ") + "</b></span>" +
      "</div>" +
      '<p class="tiny">억부법(抑扶法) 기준 간이 판정입니다. 같은 사주라도 태어난 시각과 대운에 따라 달라질 수 있으니 재미와 참고로만 봐 주세요.</p>';
    bindCommon(box);
  }

  /* ───────── 3) 1년 대운 · 월별 재물운 ───────── */
  function monthCells(a, o) {
    var me = a.dayEl;
    var cells = [];
    for (var i = 0; i < 12; i++) {
      var d = new Date(TODAY.getFullYear(), TODAY.getMonth() + i, 15);
      var p = S.pillars(d.getFullYear(), d.getMonth() + 1, 15, null, 0);
      var mp = p.pillars[2];
      var bel = S.BRANCH_EL[mp.branch];
      var sel = S.STEM_EL[mp.stem];
      var rel = relTo(me, bel);
      var score = 58 + REL_BONUS[rel];
      if (a.lacking.indexOf(bel) >= 0) score += 10;
      if (a.strongest.indexOf(bel) >= 0 && a.counts[bel] >= 3) score -= 4;
      if (bel === CON[me]) score += 6;          // 재성의 달
      if (bel === CON_BY[me]) score -= 5;       // 관성의 달
      if (bel === o.yong) score += 5;
      score += (hash(d.getFullYear() + "-" + (d.getMonth() + 1) + "|m") % 11) - 5;
      score = Math.max(41, Math.min(97, score));
      cells.push({
        y: d.getFullYear(), m: d.getMonth() + 1,
        hanja: S.STEMS_H[mp.stem] + S.BRANCHES_H[mp.branch],
        name: S.STEMS[mp.stem] + S.BRANCHES[mp.branch],
        el: bel, rel: rel, score: score
      });
    }
    return cells;
  }

  function renderCal() {
    var box = $("#calBody");
    if (!box) return;
    tagUpdate("calTag", "annualReport", "연간");
    var a = analysis();
    if (!a) { box.innerHTML = needSaju("1년 재물운 캘린더"); bindCommon(box); return; }
    if (!(M && M.has("annualReport"))) {
      box.innerHTML = gateHtml("annualReport", "2027 신년 재물운까지 앞으로 12개월의 <b>월별 재물운</b>을 달력으로 정리해 드립니다. 돈이 붙는 달과 눌리는 달을 미리 알고 계획하세요.");
      bindCommon(box);
      return;
    }

    var o = ohaeng(a);
    var cells = monthCells(a, o);
    var best = cells.slice().sort(function (x, y) { return y.score - x.score; })[0];
    var worst = cells.slice().sort(function (x, y) { return x.score - y.score; })[0];
    var avg = Math.round(cells.reduce(function (s, c) { return s + c.score; }, 0) / cells.length);

    box.innerHTML =
      '<div class="cal-summary">' +
        '<div><span>앞으로 1년 평균 재물운</span><b>' + avg + "점</b></div>" +
        '<div><span>가장 좋은 달</span><b>' + best.y + ". " + best.m + ". · " + best.score + "점</b></div>" +
        '<div><span>조심할 달</span><b>' + worst.y + ". " + worst.m + ". · " + worst.score + "점</b></div>" +
      "</div>" +
      '<div class="cal-grid">' +
      cells.map(function (c) {
        var tone = c.score >= 78 ? "hot" : c.score >= 62 ? "mid" : "low";
        return '<div class="cal-cell ' + tone + '">' +
          '<span class="cm">' + c.m + "월" + (c.m === 1 ? " · " + c.y : "") + "</span>" +
          '<span class="cg">' + c.hanja + "</span>" +
          '<span class="cs">' + c.score + "</span>" +
          '<span class="cl">' + REL_LINE[c.rel] + "</span>" +
          "</div>";
      }).join("") +
      "</div>" +
      '<p class="hint" style="margin-top:10px">' + best.y + ". " + best.m + "월(가장 좋은 달)에는 매출·정산·계약처럼 돈이 남는 일을 몰아 두고, " +
      worst.y + ". " + worst.m + "월에는 큰 지출과 확장을 미루는 편이 좋습니다.</p>" +
      '<p class="tiny">월주(節氣 기준)와 세운으로 계산한 간이 리포트입니다. 정식 대운수(생시·성별 기준)는 제공하지 않습니다.</p>';
    bindCommon(box);
  }

  /* ───────── 4) 명당 기운 길일 (VIP) ───────── */
  function luckyDays(a) {
    var out = [];
    for (var i = 1; i <= 60; i++) {
      var d = new Date(TODAY.getFullYear(), TODAY.getMonth(), TODAY.getDate() + i);
      var f = S.fortune(a, birthKey(), d);
      if (f.wealth >= 76) out.push({ date: d, wealth: f.wealth, rel: f.relation, gz: f.gz.name, time: f.luckyTime, dir: f.luckyDir });
    }
    out.sort(function (x, y) { return y.wealth - x.wealth || x.date - y.date; });
    return out.slice(0, 6).sort(function (x, y) { return x.date - y.date; });
  }

  function renderLucky() {
    var box = $("#luckyBody");
    if (!box) return;
    tagUpdate("luckyTag", "luckyDay", "VIP");
    var a = analysis();
    if (!a) { box.innerHTML = needSaju("명당 기운 길일"); bindCommon(box); return; }
    if (!(M && M.has("luckyDay"))) {
      box.innerHTML = gateHtml("luckyDay", "앞으로 60일 중 <b>재물운이 높은 날</b>을 골라 알려 드립니다. 행운 시간·방위까지 함께 표시합니다.");
      bindCommon(box);
      return;
    }
    var days = luckyDays(a);
    var prefOn = !!(M && M.pref("luckyDay"));
    var wd = ["일", "월", "화", "수", "목", "금", "토"];
    box.innerHTML =
      (days.length
        ? '<div class="lucky-list">' + days.map(function (d) {
            return '<div class="lucky-row">' +
              '<span class="lk-date">' + (d.date.getMonth() + 1) + "." + d.date.getDate() + '<small>' + wd[d.date.getDay()] + "</small></span>" +
              '<span class="lk-body"><b>' + d.gz + "일 · 재물운 " + d.wealth + "</b><small>행운 시간 " + d.time + " · " + d.dir + "</small></span>" +
              '<span class="lk-score">' + d.wealth + "</span>" +
              "</div>";
          }).join("") + "</div>"
        : '<p class="hint">앞으로 60일 안에 재물운 76점 이상인 날이 없습니다. 평소 루틴을 지키는 편이 좋습니다.</p>') +
      '<div class="lucky-cta">' +
        '<span>길일 알림 ' + (prefOn ? "<b>켜짐</b>" : "꺼짐") + ' <small>· 앱 출시 후 푸시로 알려 드립니다</small></span>' +
        '<button type="button" class="btn btn-ghost" id="luckyToggle" style="width:auto">' + (prefOn ? "끄기" : "켜기") + "</button>" +
      "</div>";
    var tog = $("#luckyToggle");
    if (tog) tog.addEventListener("click", function () {
      M.setPref("luckyDay", !prefOn);
      renderLucky();
    });
    bindCommon(box);
  }

  /* ───────── 5) 2027 신년 총운세 · 주의할 달 ───────── */
  function tellerOf() {
    var g = "male";
    try { var raw = localStorage.getItem("unmyeong.gender.v1"); if (raw) g = JSON.parse(raw); } catch (e) {}
    return g === "female"
      ? { name: "하윤", role: "점집 미소년", img: "assets/teller-male.webp" }
      : { name: "설아", role: "미녀 점술사", img: "assets/teller-female.webp" };
  }
  function firstSentence(s) {
    var t = String(s || "");
    var i = t.indexOf(". ");
    if (i > 12 && i < 36) return t.slice(0, i + 1);
    return t.length > 34 ? t.slice(0, 34).replace(/[,\s]+$/, "") + "…" : t;
  }
  function blurBlock(html, tag) {
    return '<div class="ny-blur">' + html + '<span class="ny-blur-tag">🔒 ' + (tag || "복채 패스") + "</span></div>";
  }
  function toneCls(s) { return s >= 76 ? "hot" : s >= 66 ? "mid" : "low"; }

  var DOM_LABEL = { money: "금전", work: "사업·일", health: "건강", love: "연애·가족" };

  function currentDomain(A) {
    if (state.domain) {
      for (var i = 0; i < A.domains.length; i++) {
        if (A.domains[i].key === state.domain) return A.domains[i];
      }
    }
    return A.domains[0];
  }

  function domainChips(A, full) {
    var cur = currentDomain(A).key;
    return '<div class="ny-chips wrap" role="tablist" aria-label="분야별 운세 선택">' +
      A.domains.map(function (d) {
        var on = d.key === cur;
        return '<button type="button" role="tab" aria-selected="' + (on ? "true" : "false") + '" class="ny-chip' + (on ? " on " + toneCls(d.score) : "") + '" data-domain="' + d.key + '">' +
          '<span aria-hidden="true">' + d.icon + "</span>" + (DOM_LABEL[d.key] || d.title) +
          '<b class="ny-chip-sc">' + (full ? d.score : "?") + "</b></button>";
      }).join("") + "</div>";
  }

  function domainCard(d, full) {
    var body = full
      ? '<div class="ny-dom-body"><p class="ny-lead">' + d.lead + "</p>" +
          d.lines.map(function (l) { return "<p>" + l + "</p>"; }).join("") +
          '<p class="ny-tip"><b>실천</b> ' + d.tip + "</p></div>"
      : '<p class="ny-lead">' + firstSentence(d.lead) + "</p>" +
          blurBlock("<p>" + d.lines[0] + "</p><p>" + d.lines[1] + '</p><p class="ny-tip"><b>실천</b> ' + d.tip + "</p>", "복채 패스에서 계속");
    return '<div class="ny-dom solo ' + toneCls(d.score) + '">' +
      '<div class="ny-dom-head"><span class="ny-ico">' + d.icon + "</span><b>" + d.title + "</b>" +
        '<span class="ny-num">' + (full ? d.score : "?") + "</span></div>" +
      '<div class="ny-bar"><i style="width:' + d.score + '%"></i></div>' +
      body +
      "</div>";
  }

  function currentMonth(A) {
    var m = state.month;
    if (m) {
      for (var i = 0; i < A.caution.length; i++) if (A.caution[i].m === m) return { c: A.caution[i] };
      for (var j = 0; j < A.good.length; j++) if (A.good[j].m === m) return { g: A.good[j] };
    }
    return { c: A.caution[0] };
  }

  function monthChips(A) {
    var pick = currentMonth(A);
    var cur = pick.g ? pick.g.m : pick.c.m;
    var out = '<div class="ny-chips wrap" role="tablist" aria-label="주의할 달·길한 달 선택">';
    A.caution.slice().sort(function (x, y) { return x.m - y.m; }).forEach(function (c) {
      var on = c.m === cur && !pick.g;
      out += '<button type="button" role="tab" aria-selected="' + (on ? "true" : "false") + '" class="ny-chip warn' + (on ? " on" : "") + '" data-month="' + c.m + '">⚠ ' + c.m + '월<b class="ny-chip-sc">' + c.score + "</b></button>";
    });
    A.good.slice().sort(function (x, y) { return x.m - y.m; }).forEach(function (g) {
      var on = pick.g && g.m === cur;
      out += '<button type="button" role="tab" aria-selected="' + (on ? "true" : "false") + '" class="ny-chip good' + (on ? " on" : "") + '" data-month="' + g.m + '">🍀 ' + g.m + '월<b class="ny-chip-sc">' + g.score + "</b></button>";
    });
    return out + "</div>";
  }

  function warnLine(A) {
    var worst = A.caution[0];
    var list = A.caution.slice().sort(function (x, y) { return x.m - y.m; }).map(function (c) { return c.m + "월"; }).join(" · ");
    var tail = String(worst.headline || "").replace(worst.m + "월, ", "");
    return '<p class="ny-warnline"><b>⚠ ' + list + "</b>은 크게 흔들리는 달입니다. 특히 <b>" + worst.m + "월</b> — " + tail + "</p>";
  }

  function cautionCard(c, full) {
    var head = '<div class="ny-caut-head"><span class="ny-cm">⚠️ ' + c.m + "월</span>" +
      '<span class="ny-cg">' + c.ganzi + "월 · " + c.note.split(" · ")[1] + "</span>";
    var body;
    if (full) {
      body = '<div class="ny-caut-head"><span class="ny-cm">⚠️ ' + c.m + "월</span>" +
        '<span class="ny-cg">' + c.ganzi + "월 · " + c.note.split(" · ")[1] + '</span>' +
        '<span class="ny-cs">' + c.score + "</span></div>" +
        '<p class="ny-caut-headline">' + c.headline + "</p>" +
        '<ul class="ny-why">' + c.reasons.map(function (r) { return "<li>" + r + "</li>"; }).join("") +
          (c.pair ? '<li class="ny-pair">' + c.pair + "</li>" : "") + "</ul>" +
        '<div class="ny-rx"><b>피하는 처방</b><ul>' + c.rx.map(function (r) { return "<li>" + r + "</li>"; }).join("") + "</ul></div>";
    } else {
      body = head + "</div>" +
        '<p class="ny-caut-headline">' + c.headline + "</p>" +
        '<p class="ny-tease">사주 일지와 세운을 대조했을 때 이 달이 크게 흔들립니다. 이유를 알고 피해 가는 것만으로 결과가 달라집니다.</p>' +
        blurBlock(
          '<ul class="ny-why">' + c.reasons.map(function (r) { return "<li>" + r + "</li>"; }).join("") + "</ul>" +
          '<div class="ny-rx"><b>피하는 처방</b><ul>' + c.rx.map(function (r) { return "<li>" + r + "</li>"; }).join("") + "</ul></div>",
          "이유·처방은 복채 패스에서"
        );
    }
    return '<div class="ny-caut hero">' + body + "</div>";
  }

  function goodCard(g, full) {
    var inner = '<div class="ny-good-it"><span class="ny-gm">🍀 ' + g.m + "월</span>" +
      "<b>" + g.reason + "</b><p>" + g.use + '</p><span class="ny-gs">' + g.score + "</span></div>";
    return full ? inner : blurBlock(inner, "길한 달 풀이는 복채 패스에서");
  }

  function miniCta(line) {
    return '<div class="ny-mini-cta"><p>' + line + "</p>" +
      '<button type="button" class="btn btn-gold" data-ny-pay="monthly">복채 패스 6,900원으로 전체 열기</button>' +
      '<p class="tiny">입금 확인 후 받은 이용권 코드로 바로 열립니다</p></div>';
  }

  function annualHero(A) {
    return '<div class="ny-hero">' +
        '<div class="ny-year"><span class="ny-hanja">' + A.yg.hanja + "</span>" +
          '<span class="ny-yr">' + A.year + "년 " + A.yg.name + "년 · " + H[A.yg.stemEl] + "·" + H[A.yg.branchEl] + "의 해</span>" +
          '<span class="ny-me">일간 ' + A.meName + " " + A.meH + " · " + (A.strong ? "신강" : "신약") + " · 용신 " + H[A.yong] + "</span>" +
        "</div>" +
        '<div class="ny-total ' + toneCls(A.score) + '"><b>' + A.score + "</b><span>종합</span></div>" +
      "</div>" +
      '<div class="ny-grade"><b>' + A.grade.t + "</b> <small>" + A.grade.d + "</small></div>" +
      '<div class="ny-kw">' + A.keywords.map(function (k, i) {
        return '<span class="ny-kw-it' + (i === 0 ? " on" : "") + '">' + k + "</span>";
      }).join("") + "</div>";
  }

  /* ── 2027 심층 총운 6개 섹션 ── */
  function deepHead(s, i) {
    return '<div class="ny-deep-h"><span class="ny-deep-no">' + (i + 1) + "</span>" +
      "<b>" + s.icon + " " + s.title + "</b><small>" + s.sub + "</small></div>";
  }

  function deepBody(s) {
    var o = "";
    if (s.paras) o += s.paras.map(function (t) { return '<p class="ny-p">' + t + "</p>"; }).join("");
    if (s.facts) {
      o += '<div class="ny-facts">' + s.facts.map(function (f) {
        return '<span class="ny-fact">' + f + "</span>";
      }).join("") + "</div>";
    }
    if (s.halves) {
      o += '<div class="ny-halves">' + s.halves.map(function (h) {
        return '<div class="ny-half ' + h.tone + '">' +
          '<div class="ny-half-top"><b>' + h.label + "</b><span>" + h.tag + "</span><i>" + h.avg + "</i></div>" +
          "<p>" + h.text + "</p></div>";
      }).join("") + "</div>";
    }
    if (s.seasons) {
      o += '<div class="ny-seasons">' + s.seasons.map(function (q) {
        return '<div class="ny-season ' + q.tone + '">' +
          '<div class="ny-season-top"><b>' + q.key + "</b><span>" + q.label + " · " + q.el + "</span><i>" + q.avg + "</i></div>" +
          "<p>" + q.text + "</p></div>";
      }).join("") + "</div>";
    }
    if (s.pivot) o += '<p class="ny-p ny-pivot"><b>변곡점</b> ' + s.pivot + "</p>";
    if (s.lead) o += '<p class="ny-p">' + s.lead + "</p>";
    if (s.earn) {
      o += '<div class="ny-mini-h earn">돈이 붙는 길</div><ul class="ny-list earn">' +
        s.earn.map(function (t) { return "<li>" + t + "</li>"; }).join("") + "</ul>";
    }
    if (s.leak) {
      o += '<div class="ny-mini-h leak">새는 구멍</div><ul class="ny-list leak">' +
        s.leak.map(function (t) { return "<li>" + t + "</li>"; }).join("") + "</ul>";
    }
    if (s.windows) {
      o += '<div class="ny-win"><span>계약·큰 결정 <b>' + s.windows.good + "</b></span>" +
        '<span>피할 달 <b class="warn">' + s.windows.bad + "</b></span></div>";
    }
    if (s.checks) {
      o += '<div class="ny-mini-h warn">' + (s.checkTitle || "이런 신호가 오면 멈추세요") + '</div><ul class="ny-list check">' +
        s.checks.map(function (t) { return "<li>" + t + "</li>"; }).join("") + "</ul>";
    }
    if (s.rx) {
      o += '<div class="ny-rx-row">' + s.rx.map(function (r) {
        return '<span class="ny-rx-it">' + (r.color ? '<i style="background:' + r.color + '"></i>' : "") + r.label + "</span>";
      }).join("") + "</div>";
    }
    if (s.actions) {
      o += '<ol class="ny-acts">' + s.actions.map(function (t, i) {
        return "<li><b>" + (i + 1) + "</b><span>" + t + "</span></li>";
      }).join("") + "</ol>";
    }
    return o;
  }

  function annualDeep(A, full) {
    var out = "";
    (A.deep ? A.deep.sections : []).forEach(function (s, i) {
      if (i === 0 || full) {
        out += '<section class="ny-deep' + (i === 0 ? " hero" : "") + '">' + deepHead(s, i) +
          '<div class="ny-deep-body">' + deepBody(s) + "</div></section>";
        return;
      }
      out += '<section class="ny-deep lock">' + deepHead(s, i) +
        '<p class="ny-lock-tease">' + s.teaser + "</p>" +
        (i === 1
          ? blurBlock('<div class="ny-deep-body">' + deepBody(s) + "</div>", "복채 패스에서 이어서")
          : '<div class="ny-blur"><div class="ny-deep-body">' + deepBody(s) + "</div></div>") +
        "</section>";
    });
    return out;
  }

  function annualGrid(A) {
    return '<div class="ny-sec-h" style="margin-top:14px">2027년 12개월 기운 지도<span>진한 색일수록 힘이 붙는 달</span></div>' +
      '<div class="ny-grid">' + A.months.map(function (m) {
        return '<div class="ny-cell ' + toneCls(m.score) + '"><b>' + m.m + "</b><span>" + m.score + "</span></div>";
      }).join("") + "</div>" +
      '<p class="hint" style="margin-top:8px">1월은 소한·입춘 절기 기준 월지(丑·寅)로 계산합니다. 점수는 세운·월지·일지의 합충과 용신·기신 관계를 합산한 참고치입니다.</p>';
  }

  function annualHook(A) {
    var t = tellerOf();
    var worst = A.caution[0];
    return '<div class="ny-hook">' +
      '<div class="ny-hook-top">' +
        '<span class="ny-face"><img src="' + t.img + '" alt="' + t.name + '" /></span>' +
        "<div><b>" + t.name + '</b><small>' + t.role + "의 한마디</small></div>" +
      "</div>" +
      '<p class="ny-hook-line">“' + worst.m + '월만 피해 가셔도 한 해가 달라지는데, 뒷이야기는 복채 패스에서 바로 열어드릴게요.”</p>' +
      '<ul class="ny-hook-list">' +
        "<li>금전·사업·건강·연애 <b>4운 전체 풀이</b> — 점수와 근거, 실천법까지</li>" +
        "<li>주의할 달 <b>" + A.caution.slice().sort(function (x, y) { return x.m - y.m; }).map(function (c) { return c.m + "월"; }).join("·") + "</b>의 이유와 피하는 처방</li>" +
        "<li>길한 달 " + A.good.map(function (g) { return g.m + "월"; }).join("·") + " — 돈 되는 일을 몰아 둘 시기</li>" +
      "</ul>" +
      '<button type="button" class="btn btn-gold" data-ny-pay="monthly">복채 패스 6,900원으로 전체 열기</button>' +
      '<button type="button" class="btn btn-ghost" data-ny-pay="annual">1년 패스 59,000원 · 월 4,917원꼴</button>' +
      '<p class="tiny">입금 확인 후 받은 이용권 코드로 바로 열립니다</p>' +
      "</div>";
  }

  var VIEW_TITLE = { total: "2027 신년 총운세", domains: "2027 분야별 운세", months: "2027 주의할 달 · 길한 달" };

  function renderAnnual() {
    var box = $("#annualBody");
    if (!box) return;
    tagUpdate("annualTag", "newYear", "복채 패스");
    var a = analysis();
    if (!a) {
      box.innerHTML = needSaju("2027 신년 총운세와 주의할 달");
      bindCommon(box);
      return;
    }
    var t = tellerOf();
    var A = S.annual(global.Unmyeong.birth().pillars, t.name === "하윤" ? "female" : "male", 2027);
    var full = !!(M && M.has("newYear"));
    var view = state.view || "total";
    var h2 = $("#annual-title");
    if (h2) h2.textContent = VIEW_TITLE[view] || VIEW_TITLE.total;

    if (view === "domains") {
      box.innerHTML = '<div class="ny-sec-h" style="margin-top:0">분야별 운세 4<span>' + (full ? "전체 공개" : "미리보기") + "</span></div>" +
        domainChips(A, full) + domainCard(currentDomain(A), full) +
        (full ? "" : miniCta("나머지 운의 근거·실천법과 12개월 흐름까지 함께 열립니다."));
    } else if (view === "months") {
      var pick = currentMonth(A);
      box.innerHTML = warnLine(A) + monthChips(A) +
        (pick.g ? goodCard(pick.g, full) : cautionCard(pick.c, full)) +
        (full ? "" : annualHook(A)) +
        '<p class="tiny">월별 점수는 세운·월지·일지의 합충과 용신·기신 관계를 합산한 참고치입니다.</p>';
    } else {
      box.innerHTML = annualHero(A) + annualDeep(A, full) + annualGrid(A) +
        (full ? "" : miniCta("2~6번(재물·귀인·건강·계절 로드맵·개운 처방)은 복채 패스에서 한 번에 열립니다."));
    }

    bindCommon(box);
  }

  /* ───────── 6) 로또 구매 길일 (번호 탭 · 월별 달력) ───────── */
  var WD = ["일", "월", "화", "수", "목", "금", "토"];

  function buyState() {
    if (!state.buy) state.buy = { y: TODAY.getFullYear(), m: TODAY.getMonth() + 1, pick: null };
    return state.buy;
  }
  function buyShift(n) {
    var s = buyState();
    var start = TODAY.getFullYear() * 12 + TODAY.getMonth();
    var idx = s.y * 12 + (s.m - 1) + n;
    if (idx < start || idx > start + 11) return false;
    s.y = Math.floor(idx / 12);
    s.m = (idx % 12) + 1;
    s.pick = null;
    return true;
  }
  function buyFull() { return PLAY || !!(M && M.has("noAds")); }

  function renderBuy() {
    var box = $("#buyBody");
    if (!box) return;
    tagUpdate("buyTag", PLAY ? "luckyDay" : "noAds", "복채 패스");
    var a = analysis();
    if (!a) { box.innerHTML = needSaju("로또 구매 길일 달력"); bindCommon(box); return; }

    var s = buyState();
    var isThis = (s.y === TODAY.getFullYear() && s.m === TODAY.getMonth() + 1);
    var res = S.luckyBuyDays(a, s.y, s.m, { fromKey: isThis ? TODAY_DS : null });
    var full = buyFull();
    var top = res.top, caution = res.caution, o = res.o;
    var firstCell = new Date(s.y, s.m - 1, 1).getDay();
    var lastDay = new Date(s.y, s.m, 0).getDate();
    var startIdx = TODAY.getFullYear() * 12 + TODAY.getMonth();
    var curIdx = s.y * 12 + (s.m - 1);
    var canPrev = curIdx > startIdx, canNext = curIdx < startIdx + 11;

    /* 무료는 맨 위 길일 하나만 열고 나머지는 잠급니다 */
    var openSet = {};
    top.forEach(function (c, i) { openSet[c.d] = full || i === 0; });

    var badgeTxt;
    if (!top.length) badgeTxt = "이달에는 남은 길일이 없어요";
    else if (full) badgeTxt = s.m + "월 추천: " + top.map(function (c) { return c.d + "일(" + WD[c.wd] + ")"; }).join(" · ");
    else {
      badgeTxt = s.m + "월 최고 길일: " + top[0].d + "일(" + WD[top[0].wd] + ")";
      if (top.length > 1) badgeTxt += '<span class="bd-hide"> · 외 ' + (top.length - 1) + "일 잠금</span>";
    }

    /* 미니 월간 달력 */
    var byDay = {};
    res.days.forEach(function (c) { byDay[c.d] = c; });
    var cauSet = {};
    caution.forEach(function (c) { cauSet[c.d] = 1; });
    var cells = [];
    for (var i = 0; i < firstCell; i++) cells.push('<span class="bd-cell bd-blank"></span>');
    for (var d = 1; d <= lastDay; d++) {
      var c = byDay[d];
      var cls = "bd-cell", mark = "";
      if (openSet[d] !== undefined) {
        cls += " good";
        mark = openSet[d] ? '<i class="bd-star">★</i>' : '<i class="bd-star dim">✦</i>';
      } else if (cauSet[d]) {
        cls += " warn";
        mark = '<i class="bd-warn">△</i>';
      }
      if (c.key === TODAY_DS) cls += " today";
      if (c.key < TODAY_DS) cls += " past";
      if (s.pick === d) cls += " sel";
      cells.push('<button type="button" class="' + cls + '" data-bd-day="' + d + '" aria-label="' +
        s.m + "월 " + d + "일(" + WD[c.wd] + ")" + (openSet[d] !== undefined ? " 길일" : cauSet[d] ? " 주의일" : "") + '">' +
        "<b>" + d + "</b>" + mark + "</button>");
    }

    /* 날짜를 눌렀을 때 달력 아래 한 줄 상세 */
    function noteHtml() {
      var p = byDay[s.pick];
      if (!p) return '<p class="bd-note-t">날짜를 누르면 그날의 일진·길시·방위를 여기서 바로 볼 수 있어요.</p>';
      var open = !!openSet[p.d];
      var head = '<div class="bd-note-h"><b>' + s.m + "월 " + p.d + "일(" + WD[p.wd] + ")</b><span>" + p.gz + "일</span>" +
        (openSet[p.d] !== undefined ? '<em class="bd-tag good">길일</em>' : cauSet[p.d] ? '<em class="bd-tag warn">주의일</em>' : "") +
        (open ? '<em class="bd-pt">' + p.score + "점</em>" : '<em class="bd-pt lock">🔒</em>') + "</div>";
      if (!open) return head + '<p class="bd-note-b">이날의 사주 이유와 <b>길시·판매점 방위</b>는 복채 패스에서 열립니다.</p>';
      return head + '<p class="bd-note-b">' + p.why + "</p>" +
        '<div class="bd-meta"><span>길시 <b>' + p.time + "</b></span><span>방위 <b>" + p.dir + "</b></span></div>";
    }

    var cards = top.length ? top.map(function (c, i) {
      var open = full || i === 0;
      return '<div class="bd-item' + (open ? "" : " locked") + (s.pick === c.d ? " sel" : "") + '" data-bd-day="' + c.d + '">' +
        '<span class="bd-dt"><b>' + c.d + "</b><small>" + WD[c.wd] + "</small></span>" +
        '<div class="bd-body">' +
          '<div class="bd-line"><span class="bd-gz">' + c.gz + "일</span>" +
            (open ? '<span class="bd-score">구매 점수 <b>' + c.score + "</b></span>" : '<span class="bd-score lock">🔒 구매 점수</span>') +
          "</div>" +
          '<p class="bd-why' + (open ? "" : " blur") + '">' + c.why + "</p>" +
          '<div class="bd-meta' + (open ? "" : " blur") + '"><span>길시 <b>' + c.time + "</b></span><span>방위 <b>" + c.dir + "</b></span></div>" +
        "</div>" +
        (open ? "" : '<span class="bd-lock-ico" aria-hidden="true">🔒</span>') +
      "</div>";
    }).join("") : '<p class="hint">' + (isThis ? "이번 달 남은 기간에는 길일이 없습니다. ‘다음 달’로 넘겨 보세요." : "이 달에는 길일이 없습니다.") + "</p>";

    var warnTxt = caution.length
      ? '<p class="bd-warn-line">주의일 ' + caution.map(function (c) { return c.d + "일(" + WD[c.wd] + ")"; }).join(" · ") + " — 충(沖)·기신이 겹쳐 큰 구매는 미루는 편이 좋아요.</p>"
      : "";

    var more = Math.max(top.length - 1, 0);
    var cta = full ? "" :
      '<div class="bd-cta"><div><b>복채 패스로 길일 달력 전부 열기</b><small>' +
      (more ? "잠긴 길일 " + more + "일의 시간대·방위와 " : "모든 길일의 시간대·방위와 ") +
      "다음 달 달력까지 · 월 6,900원</small></div>" +
      '<button type="button" class="btn btn-gold" data-open-plans>전체 열기</button></div>';

    var foot = '<p class="bd-sum">내 용신 ' + S.ELEM_H[o.yong] + "(" + o.yong + ") · 희신 " + S.ELEM_H[o.hee] + "(" + o.hee +
      ") · 재성 " + S.ELEM_H[res.jae] + "(" + res.jae + ")이 살아나는 날에 힘을 싣습니다.</p>" +
      '<p class="tiny">일진(60갑자)과 사주의 용신·재성·합충을 계산한 참고용 달력입니다. 당첨은 보장하지 않습니다.</p>';

    box.innerHTML =
      '<div class="bd-head">' +
        '<button type="button" class="bd-nav" data-bd-nav="-1"' + (canPrev ? "" : " disabled") + ' aria-label="이전 달">‹</button>' +
        '<div class="bd-month"><b>' + s.y + "년 " + s.m + "월</b><small>" + (isThis ? "이번 달" : curIdx - startIdx + "개월 뒤") + "</small></div>" +
        '<button type="button" class="bd-nav" data-bd-nav="1"' + (canNext ? "" : " disabled") + ' aria-label="다음 달">›</button>' +
      "</div>" +
      '<div class="bd-badge"><span>이달의 로또 구매 길일</span><b>' + badgeTxt + "</b></div>" +
      '<div class="bd-cal"><div class="bd-wk">' +
        WD.map(function (w, i) { return "<span" + (i === 0 ? ' class="sun"' : i === 6 ? ' class="sat"' : "") + ">" + w + "</span>"; }).join("") +
      '</div><div class="bd-grid">' + cells.join("") + "</div></div>" +
      '<div class="bd-note" id="bdNote">' + noteHtml() + "</div>" +
      warnTxt +
      '<div class="bd-list">' + cards + "</div>" +
      foot + cta;

    $$("[data-bd-nav]", box).forEach(function (b) {
      b.addEventListener("click", function () {
        if (buyShift(parseInt(b.getAttribute("data-bd-nav"), 10))) { renderBuy(); }
      });
    });
    $$("[data-bd-day]", box).forEach(function (b) {
      b.addEventListener("click", function () {
        var d = parseInt(b.getAttribute("data-bd-day"), 10);
        s.pick = (s.pick === d) ? null : d;
        renderBuy();
      });
    });
    bindCommon(box);
  }

  /* 공통 바인딩(사주 입력 이동 등) */
  function bindCommon(root) {
    $$("[data-goto]", root).forEach(function (b) {
      b.addEventListener("click", function () {
        var target = document.getElementById(b.getAttribute("data-goto"));
        if (!target) return;
        target.scrollIntoView({ behavior: "smooth", block: "start" });
        if (b.getAttribute("data-goto") === "saju") {
          var f = $("#sajuForm");
          if (f && !f.hidden) { var d = $("#birthDate"); if (d) d.focus(); }
        }
      });
    });
    /* 년간 총운세 안의 결제 유도 버튼 */
    $$("[data-ny-pay]", root).forEach(function (b) {
      b.addEventListener("click", function () { M.openPay(b.getAttribute("data-ny-pay")); });
    });
    /* 분야별 운세 칩 — 한 번에 한 분야만 펼칩니다 */
    $$("[data-domain]", root).forEach(function (b) {
      b.addEventListener("click", function () {
        state.domain = b.getAttribute("data-domain");
        renderAnnual();
      });
    });
    /* 주의할 달 · 길한 달 칩 — 고른 달 한 장만 보여 줍니다 */
    $$("[data-month]", root).forEach(function (b) {
      b.addEventListener("click", function () {
        state.month = parseInt(b.getAttribute("data-month"), 10);
        renderAnnual();
      });
    });
  }

  function render() {
    TODAY = new Date();
    TODAY_DS = dkey(TODAY);
    TODAY_GZ = S.dayGanzi(TODAY);
    renderAnnual();
    renderTen();
    renderDeep();
    renderCal();
    renderLucky();
    renderBuy();
  }

  global.Premium = {
    render: render,
    renderBuy: renderBuy,
    /* 사주 화면의 카테고리 칩(총운 / 4대 운세 / 주의할 달)이 호출합니다. */
    setView: function (v) {
      state.view = v || "total";
      renderAnnual();
    },
    ohaeng: ohaeng
  };

  document.addEventListener("unmyeong:tier", function () {
    state.round = 0;
    render();
  });
})(window);
