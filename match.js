/*! match.js — 복채로또 '궁합(合婚)'
 *  · 사주 카테고리 정중앙의 [궁합] 탭.
 *  · 내 사주 + 상대 사주 + 관계 유형을 넣으면 철학관식 심층 궁합 총평이 나옵니다.
 *  · 점수는 일간 합충 · 일지 관계 · 오행 보완 · 겉궁합(년·월) · 속궁합(일·시)을
 *    관계 유형별 무게로 합산한 참고치입니다.
 */
(function (global) {
  "use strict";

  var S = global.Saju;

  var GEN = { 목: "화", 화: "토", 토: "금", 금: "수", 수: "목" };
  var CON = { 목: "토", 토: "수", 수: "화", 화: "금", 금: "목" };
  var GEN_BY = { 화: "목", 토: "화", 금: "토", 수: "금", 목: "수" };
  var CON_BY = { 토: "목", 수: "토", 화: "수", 금: "화", 목: "금" };

  var GAN_HAP = { 0: 5, 5: 0, 1: 6, 6: 1, 2: 7, 7: 2, 3: 8, 8: 3, 4: 9, 9: 4 };
  var GAN_CHUNG = { 0: 6, 6: 0, 1: 7, 7: 1, 2: 8, 8: 2, 3: 9, 9: 3 };
  var YUK_HAP = [1, 0, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2];
  var CHUNG = [6, 7, 8, 9, 10, 11, 0, 1, 2, 3, 4, 5];
  var HAE = [7, 6, 5, 4, 3, 2, 1, 0, 11, 10, 9, 8];
  var SAMHAP = [[8, 0, 4], [11, 3, 7], [2, 6, 10], [5, 9, 1]];
  var HYEONG_PAIR = [[2, 5], [5, 8], [2, 8], [1, 10], [10, 7], [1, 7], [0, 3]];

  var ELEM_MISS = { 목: "시작하는 힘", 화: "표현하는 힘", 토: "버티는 힘", 금: "끊는 힘", 수: "흐르는 힘" };

  var REL_LABEL = { love: "연인·부부", biz: "동업·비즈니스", family: "가족·지인" };
  var REL_ICON = { love: "💑", biz: "🤝", family: "🏠" };

  var W = {
    love: { gan: 0.26, ji: 0.25, fill: 0.22, inner: 0.15, outer: 0.12 },
    biz: { gan: 0.20, ji: 0.18, fill: 0.20, inner: 0.12, outer: 0.30 },
    family: { gan: 0.26, ji: 0.24, fill: 0.24, inner: 0.14, outer: 0.12 }
  };

  var PAIR_LINE = {
    목목: "같은 나무가 두 그루 서 있는 인연 — 서로의 키를 다투지 않으면 숲이 됩니다",
    목화: "나무가 불을 살리는 인연 — 한 사람이 벌린 판을 다른 사람이 빛으로 바꿉니다",
    목토: "나무가 흙을 파고드는 인연 — 한 사람의 추진이 다른 사람의 안정을 흔듭니다",
    목금: "나무와 칼이 마주 선 인연 — 서로를 다듬지만 자주 긁히는 사이입니다",
    목수: "물이 나무를 키우는 인연 — 한 사람의 배려가 다른 사람의 성장이 됩니다",
    화목: "불이 나무를 태워 크는 인연 — 한 사람의 열정이 다른 사람의 힘을 씁니다",
    화화: "불이 둘 모인 인연 — 밝지만 서로를 태우기 쉬워 온도를 조절해야 합니다",
    화토: "불이 흙을 구워 그릇을 만드는 인연 — 한 사람의 열정이 다른 사람의 실속이 됩니다",
    화금: "불이 쇠를 벼리는 인연 — 한 사람의 기준이 다른 사람을 단단하게 만듭니다",
    화수: "물이 불을 끄는 인연 — 다투면 한쪽이 꺼지니 거리를 두는 지혜가 필요합니다",
    토목: "흙이 나무의 뿌리가 되는 인연 — 한 사람의 품이 다른 사람의 성장을 받쳐 줍니다",
    토화: "흙이 불을 머금는 인연 — 한 사람의 안정이 다른 사람의 열정을 오래 태웁니다",
    토토: "같은 흙이 겹친 인연 — 든든하지만 변화가 없어 답답해질 수 있습니다",
    토금: "흙이 쇠를 낳는 인연 — 한 사람의 성실이 다른 사람의 결실이 됩니다",
    토수: "흙이 물을 막는 인연 — 한 사람의 고집이 다른 사람의 흐름을 막기 쉽습니다",
    금목: "쇠가 나무를 베는 인연 — 한 사람의 결단이 다른 사람에게 상처가 되기 쉽습니다",
    금화: "쇠가 불에 녹아 다시 태어나는 인연 — 아프게 다듬어지지만 값이 올라갑니다",
    금토: "쇠가 흙에서 나온 인연 — 한 사람의 성실이 다른 사람의 바탕이 됩니다",
    금금: "칼이 둘 부딪히는 인연 — 원칙이 같아 통하지만 자존심 싸움이 잦습니다",
    금수: "쇠가 물을 만나 흐르게 하는 인연 — 한 사람의 결단이 다른 사람의 판을 엽니다",
    수목: "물이 나무를 키우는 인연 — 한 사람의 흐름이 다른 사람의 성장이 됩니다",
    수화: "물과 불이 서로를 아는 인연 — 가까우면 끄고 멀면 어두우니 거리 조절이 관건입니다",
    수토: "물이 흙에 스며드는 인연 — 한 사람의 유연함이 다른 사람의 고집을 녹입니다",
    수금: "물이 쇠를 반짝이게 하는 인연 — 한 사람의 정보가 다른 사람의 값이 됩니다",
    수수: "같은 물이 합쳐진 인연 — 넓어지지만 넘치면 둘 다 휩쓸립니다"
  };

  var GAN_REL = {
    hap: { t: "천간합(天干合)", s: "두 일간이 합을 이룹니다" },
    same: { t: "같은 오행", s: "같은 결의 일간입니다" },
    aToB: { t: "상생(相生)", s: "내 기운이 상대를 살립니다" },
    bToA: { t: "상생(相生)", s: "상대 기운이 나를 살립니다" },
    aConB: { t: "상극(相剋)", s: "내 기운이 상대를 누릅니다" },
    bConA: { t: "상극(相剋)", s: "상대 기운이 나를 누릅니다" },
    chung: { t: "천간충(天干沖)", s: "두 일간이 정면으로 부딪칩니다" }
  };

  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]; }); }
  /* 받침에 따라 조사를 고릅니다 (이가 / 은는 / 을를) */
  function j(name, pair) {
    var t = String(name || "").replace(/<[^>]*>/g, "").replace(/[^\uAC00-\uD7A3]/g, "");
    if (!t) return pair.charAt(0);
    var c = t.charCodeAt(t.length - 1);
    return (c - 0xAC00) % 28 !== 0 ? pair.charAt(0) : pair.charAt(1);
  }
  function h(x) { return S.ELEM_H[x]; }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }

  function chart(cal, y, m, d, leap, hour) {
    var solarY = y, solarM = m, solarD = d;
    if (cal === "lunar" && global.LunarCal) {
      var dt = global.LunarCal.lunarToSolar(y, m, d, leap);
      if (!dt) return null;
      solarY = dt.getFullYear(); solarM = dt.getMonth() + 1; solarD = dt.getDate();
    }
    var p = S.pillars(solarY, solarM, solarD, hour, 0);
    var a = S.analyze(p);
    return { cal: cal, y: y, m: m, d: d, leap: !!leap, hour: hour, solarY: solarY, solarM: solarM, solarD: solarD, p: p, a: a, o: S.ohaeng(a) };
  }

  /* ── 관계 판정 ── */
  function ganTag(A, B) {
    var s1 = A.a.dayStem, s2 = B.a.dayStem, e1 = S.STEM_EL[s1], e2 = S.STEM_EL[s2];
    if (GAN_HAP[s1] === s2) return "hap";
    if (GAN_CHUNG[s1] === s2) return "chung";
    if (e1 === e2) return "same";
    if (GEN[e1] === e2) return "aToB";
    if (GEN[e2] === e1) return "bToA";
    if (CON[e1] === e2) return "aConB";
    return "bConA";
  }

  function jiTag(b1, b2) {
    if (b1 === null || b1 === undefined || b2 === null || b2 === undefined) return "none";
    if (YUK_HAP[b1] === b2) return "hap";
    var sam = SAMHAP.some(function (g) { return g.indexOf(b1) >= 0 && g.indexOf(b2) >= 0; });
    if (sam) return "samhap";
    if (CHUNG[b1] === b2) return "chung";
    if (HAE[b1] === b2) return "hae";
    var hy = HYEONG_PAIR.some(function (p) { return (p[0] === b1 && p[1] === b2) || (p[0] === b2 && p[1] === b1); });
    if (hy) return "hyeong";
    if (b1 === b2) return "same";
    return "none";
  }

  var GAN_SCORE = { hap: 94, bToA: 88, aToB: 84, same: 78, aConB: 60, bConA: 60, chung: 44, none: 73 };
  var JI_SCORE = { hap: 94, samhap: 87, same: 78, none: 73, hae: 58, hyeong: 52, chung: 42 };

  function pillarScore(A, B, keys) {
    var tot = 0, n = 0, notes = [];
    keys.forEach(function (k) {
      var ia = { year: 3, month: 2, day: 1, hour: 0 }[k];
      var pa = A.p.pillars[ia], pb = B.p.pillars[ia];
      if (!pa || !pb || pa.stem === null || pb.stem === null) return;
      var g = "none";
      if (GAN_HAP[pa.stem] === pb.stem) g = "hap";
      else if (GAN_CHUNG[pa.stem] === pb.stem) g = "chung";
      else if (S.STEM_EL[pa.stem] === S.STEM_EL[pb.stem]) g = "same";
      else if (GEN[S.STEM_EL[pa.stem]] === S.STEM_EL[pb.stem] || GEN[S.STEM_EL[pb.stem]] === S.STEM_EL[pa.stem]) g = "hap";
      var jt = jiTag(pa.branch, pb.branch);
      tot += (GAN_SCORE[g] || 70) * 0.4 + (JI_SCORE[jt] || 70) * 0.6;
      n++;
      if (g === "chung" || jt === "chung" || jt === "hyeong") notes.push(pa.label + "·" + pb.label);
    });
    return { score: n ? Math.round(tot / n) : 70, notes: notes };
  }

  function fill(A, B) {
    var list = [];
    S.ELEMS.forEach(function (e) {
      var needA = A.a.lacking.indexOf(e) >= 0 ? 2 : (A.a.counts[e] <= 1 ? 1 : 0);
      var giveB = B.a.counts[e];
      var gain = Math.min(needA, giveB);
      if (gain > 0) list.push({ el: e, need: needA, give: giveB, gain: gain, who: "B" });
    });
    var back = [];
    S.ELEMS.forEach(function (e) {
      var needB = B.a.lacking.indexOf(e) >= 0 ? 2 : (B.a.counts[e] <= 1 ? 1 : 0);
      var giveA = A.a.counts[e];
      var gain = Math.min(needB, giveA);
      if (gain > 0) back.push({ el: e, need: needB, give: giveA, gain: gain, who: "A" });
    });
    var sum = list.concat(back).reduce(function (t, x) { return t + x.gain; }, 0);
    return { list: list, back: back, sum: sum, score: clamp(54 + sum * 8, 48, 96) };
  }

  function luckNumbers(A, B, todayKey) {
    var seed = S.hash((A.solarY + "-" + A.solarM + "-" + A.solarD) + "|" + (B.solarY + "-" + B.solarM + "-" + B.solarD) + "|" + todayKey);
    var rnd = seed;
    function next() { rnd = (rnd * 1103515245 + 12345) & 0x7fffffff; return rnd; }
    var want = [A.o.yong, A.o.hee, B.o.yong, B.o.hee];
    var pool = [];
    for (var n = 1; n <= 45; n++) {
      var el = S.numElem(n);
      var w = want.indexOf(el) >= 0 ? 4 : 1;
      for (var i = 0; i < w; i++) pool.push(n);
    }
    var picked = [];
    var guard = 0;
    while (picked.length < 6 && guard++ < 4000) {
      if (!pool.length) break;
      var k = next() % pool.length;
      var num = pool[k];
      if (picked.indexOf(num) < 0) picked.push(num);
    }
    var all = [];
    for (var m = 1; m <= 45; m++) all.push(m);
    while (picked.length < 6) {
      var c = all[next() % 45];
      if (picked.indexOf(c) < 0) picked.push(c);
    }
    picked.sort(function (x, y) { return x - y; });
    var bonus = all[next() % 45];
    var g = 0;
    while (picked.indexOf(bonus) >= 0 && g++ < 60) bonus = all[next() % 45];
    return { nums: picked, bonus: bonus, want: want };
  }

  function gradeOf(s) {
    if (s >= 88) return { t: "천생연분형", d: "손대지 않아도 굴러가는 판" };
    if (s >= 80) return { t: "상보형 인연", d: "서로의 빈 곳을 채우는 판" };
    if (s >= 72) return { t: "성장형 인연", d: "부딪히며 함께 커지는 판" };
    if (s >= 64) return { t: "노력형 인연", d: "맞출 것이 몇 가지 있는 판" };
    if (s >= 56) return { t: "주의형 인연", d: "거리와 규칙이 필요한 판" };
    return { t: "상극형 인연", d: "가까울수록 다치는 판" };
  }

  /* ── 본문 ── */
  function reading(A, B, rel, myName, otherName) {
    var eA = A.a.dayEl, eB = B.a.dayEl;
    var g = ganTag(A, B), jt = jiTag(A.a.dayBranch, B.a.dayBranch);
    var f = fill(A, B);
    var outer = pillarScore(A, B, ["year", "month"]);
    var inner = pillarScore(A, B, ["day", "hour"]);
    var w = W[rel] || W.love;
    var total = Math.round(
      (GAN_SCORE[g] || 70) * w.gan +
      (JI_SCORE[jt] || 70) * w.ji +
      f.score * w.fill +
      inner.score * w.inner +
      outer.score * w.outer
    );
    total = clamp(total, 34, 97);
    var grade = gradeOf(total);
    var line = PAIR_LINE[eA + eB] || "서로 다른 결이 만나 판을 이루는 인연";
    var me = myName ? esc(myName) : "나", you = esc(otherName);
    var out = [];

    /* 머리 */
    out.push('<div class="mt-hero">' +
      '<div class="mt-hero-top">' +
        '<div class="mt-names"><b>' + me + " <span>·</span> " + you + "</b>" +
          "<small>" + REL_ICON[rel] + " " + REL_LABEL[rel] + " · " + A.a.dayStemName.replace(/\(.*\)/, "") + "(" + h(eA) + ") ↔ " + B.a.dayStemName.replace(/\(.*\)/, "") + "(" + h(eB) + ")</small></div>" +
        '<div class="mt-total"><b>' + total + "</b><span>궁합</span></div>" +
      "</div>" +
      '<div class="mt-grade"><b>' + grade.t + "</b> <small>" + grade.d + "</small></div>" +
      '<p class="mt-line">' + line + "</p>" +
      '<div class="mt-bars">' +
        bar("겉궁합", outer.score, "처음 만났을 때·집안·사회") +
        bar("속궁합", inner.score, "같이 살 때·습관·속내") +
        bar("오행 보완", f.score, "빈 곳을 채워 주는 정도") +
      "</div></div>");

    /* ① 일간 합충 · 겉궁합/속궁합 */
    var s1 = [];
    s1.push("먼저 두 사람의 <b>일간(日干)</b>을 마주 세웁니다. " + me + j(me, "은는") + " <b class='el-" + eA + "'>" + A.a.dayStemName + " " + h(eA) + "</b>, " + you + j(you, "은는") + " <b class='el-" + eB + "'>" + B.a.dayStemName + " " + h(eB) + "</b>입니다. " +
      "이 두 글자의 관계가 궁합의 뼈대입니다. 지금은 <b>" + GAN_REL[g].t + "</b> — " + GAN_REL[g].s + ".");
    s1.push(ganText(g, eA, eB, me, you));
    s1.push("<b>겉궁합</b>은 년주·월주로 봅니다. 두 사람이 처음 만났을 때 끌린 이유, 집안과 사회에서 보이는 모습, 초반의 설렘과 주변의 시선이 여기에 담깁니다. 이 부분이 <b>" + outer.score + "점</b>이니 " +
      (outer.score >= 80 ? "주변도 두 사람을 자연스럽게 인정하는 자리입니다. 소개·인연이 공식적으로 이어질수록 힘이 붙습니다." : outer.score >= 70 ? "무난하게 시작되는 인연입니다. 처음의 인상이 크게 어긋나지 않아 시간이 지나도 불편함이 적습니다." : "처음에 주변이 고개를 갸웃할 수 있습니다. 두 사람이 먼저 확신을 보여 주어야 밖의 말이 줄어듭니다."));
    s1.push("<b>속궁합</b>은 일주·시주로 봅니다. 같이 밥을 먹고 잠드는 시간, 돈을 쓰는 습관, 화났을 때의 말투 — 남에게 안 보이는 부분입니다. <b>" + inner.score + "점</b>이니 " +
      (inner.score >= 80 ? "문을 닫으면 오히려 더 편한 사이입니다. 이 궁합은 밖에서보다 안에서 강합니다." : inner.score >= 70 ? "같이 있는 시간이 길어져도 크게 어긋나지 않습니다. 다만 습관 하나씩은 서로 다르다는 것을 인정해야 합니다." : "생활 리듬이 꽤 다릅니다. 잠드는 시간·식사·돈 쓰는 방식 중 하나를 미리 규칙으로 정해 두면 크게 다투지 않습니다."));
    s1.push("두 사람의 일지로 보면 이렇습니다. <b>" + jiText(jt) + "</b> — " + jiMeaning(jt, A, B, me, you));

    out.push(sec("1", "日干", "일간 합충 · 겉궁합과 속궁합", GAN_REL[g].t + " / 일지 " + jiText(jt), s1));

    /* ② 오행 보완 */
    var s2 = [];
    var aLack = A.a.lacking[0], bLack = B.a.lacking[0];
    s2.push("오행을 겹쳐 보면 두 사람이 서로에게 어떤 약이 되는지 보입니다. " + me + j(me, "은는") + " <b class='el-" + aLack + "'>" + h(aLack) + "(" + aLack + ")</b>" + j(aLack, "이가") + " 모자라고, " + you + j(you, "은는") + " <b class='el-" + bLack + "'>" + h(bLack) + "(" + bLack + ")</b>" + j(bLack, "이가") + " 모자랍니다.");
    if (f.list.length) {
      f.list.forEach(function (x) {
        s2.push(you + "의 사주에는 " + me + "에게 없는 <b class='el-" + x.el + "'>" + h(x.el) + "(" + x.el + ")</b> 기운이 <b>" + x.give + "자</b> 있습니다. " +
          me + j(me, "이가") + " 그 기운을 <b>" + x.need + "자</b> 필요로 하니, " + you + " 곁에 있으면 " + me + "의 " + ELEM_MISS[x.el] + "이 채워집니다. " +
          "이런 사람은 곁에 두면 이상하게 일이 풀립니다. 이유를 설명하기 어려운데도 자꾸 손이 가는 것은 이 때문입니다.");
      });
    } else {
      s2.push(me + j(me, "이가") + " 모자란 기운을 " + you + "도 크게 갖고 있지는 않습니다. 그래서 두 사람이 함께 있어도 결핍은 결핍대로 남습니다. 이 빈 곳은 사람이 아니라 <b>습관과 환경</b>으로 채워야 합니다.");
    }
    if (f.back.length) {
      var backs = f.back.map(function (x) {
        return "<b class='el-" + x.el + "'>" + h(x.el) + "(" + x.el + ")</b> <b>" + x.give + "자</b>";
      });
      s2.push("반대로 " + you + "에게 모자란 기운은 " + backs.join(", ") + "인데, 이것이 모두 " + me + "의 사주 안에 있습니다. " +
        "그래서 " + you + j(you, "은는") + " " + me + " 곁에서 안심하고, " + me + j(me, "은는") + " " + you + "에게 쓸모 있는 사람이 됩니다. 이 방향의 보완은 관계를 오래 가게 만드는 힘입니다.");
    }
    s2.push("두 사람의 오행 보완은 <b>" + f.score + "점</b>입니다. " +
      (f.score >= 80 ? "서로의 빈 곳을 정확히 채우는 판이라, 같이 있으면 각자 혼자일 때보다 결정이 빨라집니다." :
        f.score >= 68 ? "한쪽이 더 많이 채워 주는 구조입니다. 채워 주는 쪽이 지치지 않도록, 받는 쪽이 먼저 말로 고마움을 표현해야 오래 갑니다." :
          "서로에게 없는 것이 겹치는 판입니다. 이 경우 두 사람 모두에게 없는 기운(색·방위·습관)을 함께 만들어 채우는 것이 좋습니다."));

    out.push(sec("2", "五行", "오행 상호 보완", "내가 없는 것을 상대가 갖고 있는가", s2, {
      chips: [
        { el: aLack, t: me + " 부족 " + h(aLack) },
        { el: bLack, t: you + " 부족 " + h(bLack) },
        { el: A.o.yong, t: me + " 용신 " + h(A.o.yong) },
        { el: B.o.yong, t: you + " 용신 " + h(B.o.yong) }
      ]
    }));

    /* ③ 재물·현실 */
    var s3 = [];
    var jaeA = CON[eA], jaeB = CON[eB];
    var nA = A.a.counts[jaeA], nB = B.a.counts[jaeB];
    s3.push("현실 궁합은 <b>재성(財星)</b>으로 봅니다. " + me + "의 재성은 <b class='el-" + jaeA + "'>" + h(jaeA) + "(" + jaeA + ")</b> 기운 <b>" + nA + "자</b>, " + you + "의 재성은 <b class='el-" + jaeB + "'>" + h(jaeB) + "(" + jaeB + ")</b> 기운 <b>" + nB + "자</b>입니다. " +
      "두 사람을 합치면 <b>" + (nA + nB) + "자</b>의 재물 그릇이 되는 셈입니다. " +
      (nA + nB >= 4 ? "함께하면 돈이 모이는 판입니다. 다만 그릇이 큰 만큼 새는 곳도 크니, 누가 무엇을 맡는지 먼저 정해야 합니다."
        : nA + nB >= 2 ? "한 사람이 벌고 한 사람이 지키는 구조가 맞습니다. 둘 다 벌이에만 나서면 통장이 비어 있습니다."
          : "재성이 얇아 돈이 머무는 힘이 약한 판입니다. 두 사람 모두 '버는 일'보다 '남기는 일'에 힘을 써야 합니다."));
    s3.push(relMoney(rel, A, B, me, you, nA, nB));
    s3.push("<b>역할 분담</b>은 이렇게 잡으십시오.");
    out.push(sec("3", "財", "재물·현실 궁합", "함께할 때 돈이 모이는가", s3, {
      list: [
        (A.a.dayEl === "금" || A.a.dayEl === "수" ? me + j(me, "이가") + " <b>계약·정산·마감</b>을 맡고, " + you + j(you, "이가") + " <b>사람·영업</b>을 맡으십시오." : me + j(me, "이가") + " <b>사람·영업</b>을 맡고, " + you + j(you, "이가") + " <b>계약·정산·마감</b>을 맡으십시오."),
        "큰 지출은 <b>두 사람이 모두 동의</b>해야 하는 금액선을 정하십시오. 이 선을 정하지 않으면 정이 있어도 돈 문제로 상처가 남습니다.",
        "공동 통장과 각자 통장을 반드시 나누십시오. " + (rel === "biz" ? "동업이라면 지분·수익 배분을 문서로 남기십시오. 말로 한 약속은 십 년을 못 갑니다." : "부부·가족이라도 각자 쓸 돈은 따로 있어야 오래 갑니다.")
      ]
    }));
    var s3extra = [];
    s3extra.push(rel === "biz"
      ? "동업으로 본다면 두 사람의 <b>년주·월주</b>가 곧 사업의 대외 관계입니다. 겉궁합 " + outer.score + "점은 거래처·직원·투자자에게 보이는 인상입니다. 이 점수가 낮으면 두 사람이 함께 나서기보다 <b>한 사람만 얼굴을 내미는</b> 구조로 가는 것이 안전합니다."
      : rel === "love"
        ? "부부로 본다면 <b>일지</b>가 부부궁입니다. 일지 관계가 " + jiText(jt) + "이니, 두 사람이 사는 집·생활 방식에서 " + (jt === "chung" ? "서로의 생활 방식을 고치려 들면 크게 다툽니다. 각자의 방·시간을 인정하는 것이 첫 번째 화합법입니다." : "생활 리듬에서 큰 충돌 없이 맞춰 갈 수 있습니다. 다만 한쪽이 늘 양보하는 구조가 되면 그 사람이 먼저 지칩니다.") + " 혹시 자녀 계획을 세운다면 시주가 약한 쪽의 컨디션을 먼저 챙기십시오."
        : "가족·지인으로 본다면 <b>월주</b>가 함께 살아온 시간입니다. 월주 관계가 부드러우면 오래된 정으로 이어지고, 부딪히면 같은 집에 있어도 말이 줄어듭니다. 돈을 빌려주고 빌리는 일만은 피하십시오 — 이 관계에서는 그 한 번이 십 년을 갑니다.");

    out.push(sec("4", "現實", "관계 유형별 현실 조언", REL_LABEL[rel], s3extra));

    /* ⑤ 갈등 포인트와 처방 */
    var s5 = [];
    var points = [];
    if (g === "chung") points.push("두 일간이 <b>천간충</b>입니다. 말의 온도가 다릅니다. " + me + j(me, "은는") + " " + (eA === "금" || eA === "수" ? "차분하게 논리로" : "감정을 실어") + " 말하고, " + you + j(you, "은는") + " " + (eB === "화" ? "즉시 반응으로" : "한 박자 두고") + " 받습니다. 이 온도차가 '무시당했다'는 서운함으로 쌓입니다.");
    if (jt === "chung") points.push("다툼의 문은 대개 <b>생활 리듬과 잠자리</b>에서 열립니다. 일지가 충(沖)이면 잠드는 시간·식사·정리 방식이 어긋나고, 피곤한 날 그 어긋남이 말의 날이 됩니다. 충은 서로를 깨우는 자극이지만, 지친 날에는 그 자극이 상처로 남습니다.");
    if (jt === "hyeong") points.push("일지가 <b>형(刑)</b>입니다. 서로의 약점을 정확히 아는 사이입니다. 그래서 화가 나면 가장 아픈 곳을 찌릅니다. 이 궁합은 '참는 것'이 아니라 <b>말을 멈추는 규칙</b>이 필요합니다.");
    if (jt === "hae") points.push("일지가 <b>해(害)</b>입니다. 겉으로는 괜찮은데 속으로 삭히는 자리가 생깁니다. 오해를 쌓지 않으려면 의심이 들 때 바로 물어보는 편이 낫습니다.");
    if (g === "aConB" || g === "bConA") points.push("두 일간이 <b>상극</b>입니다. 누르는 쪽과 눌리는 쪽이 정해지면 그 관계는 오래 못 갑니다. 힘으로 이기려 하지 말고 <b>역할로 나누십시오</b>.");
    if (!points.length) points.push("두 사주 사이에 뚜렷한 충·형·해는 없습니다. 그래서 다툼은 사주가 아니라 <b>말투와 타이밍</b>에서 생깁니다. 큰 갈등이 없다는 것이 오히려 방심을 만들지 않도록 하십시오.");
    if (A.o.gi === eB || B.o.gi === eA) points.push("한 사람의 <b>기신(忌神)</b>이 다른 사람의 일간과 겹칩니다. 이 경우 상대가 나쁜 사람이 아니라, 상대의 방식이 나에게 유독 피곤하게 작동합니다. 함께 있는 시간을 짧게 나누고 각자의 회복 시간을 확보하십시오.");

    s5.push("궁합에서 중요한 것은 좋은 점이 아니라 <b>어디서 다치는지</b>입니다. 두 사주를 겹쳐 보면 이런 자리가 눈에 들어옵니다.");
    points.slice(0, 3).forEach(function (t) { s5.push(t); });
    s5.push("그래서 처방은 이렇게 드립니다.");

    out.push(sec("5", "沖", "갈등 포인트와 처방", "다툼을 피하는 법", s5, {
      acts: [
        "화가 오르면 <b>십 분을 벌리십시오</b>. " + (jt === "chung" ? "충이 있는 판은 그 십 분이 사고를 막습니다." : "감정이 올라온 자리에서 결론을 내면 반드시 후회합니다.") + " 말은 다음에, 물 한 잔을 먼저.",
        "돈과 가족 문제는 <b>정해진 날에만</b> 꺼내십시오. 아무 때나 꺼내면 그 대화는 언제나 싸움이 됩니다.",
        (rel === "love" ? "한 달에 한 번은 <b>둘만의 시간</b>을 미리 달력에 박아 두십시오. 이 궁합은 함께 있는 시간의 양보다 '정해진 시간'에 강합니다."
          : rel === "biz" ? "결정이 갈리면 <b>숫자와 기한</b>으로 돌아오십시오. 이 판은 감정으로 싸우면 지고, 숫자로 싸우면 이깁니다."
            : "서로의 생활에 <b>간섭하지 않는 선</b>을 정하십시오. 가족·지인 사이는 가까운 만큼 선을 넘기 쉽습니다.")
      ]
    }));

    /* ⑥ 오늘의 행운 번호 */
    var todayKey = new Date().getFullYear() + "-" + (new Date().getMonth() + 1) + "-" + new Date().getDate();
    var ln = luckNumbers(A, B, todayKey);
    var s6 = [];
    s6.push("마지막으로 두 사람의 기운을 합쳐 오늘의 번호를 뽑았습니다. " + me + "의 용신 " + h(A.o.yong) + "·" + h(A.o.hee) + ", " + you + "의 용신 " + h(B.o.yong) + "·" + h(B.o.hee) + " — 이 네 기운이 끝수에 붙는 번호를 먼저 담았습니다.");
    s6.push("같이 로또를 한 장 사 볼 때, 또는 두 사람의 기념일 숫자와 겹쳐 볼 때 재미로 쓰십시오. 두 사람이 함께 웃으라고 뽑은 번호입니다.");

    out.push(sec("6", "數", "오늘의 궁합 행운 번호", "두 기운을 합친 6+1", s6, { balls: ln }));

    out.push('<p class="th-note mt-note">궁합은 두 사람의 사주를 계산해 전통 이론으로 풀어 쓴 참고용입니다. 사람 사이를 정해 놓은 답은 없습니다 — 오늘의 말 한마디가 사주보다 셉니다.</p>');

    return {
      total: total, grade: grade, line: line, html: '<div class="th-wrap mt-wrap">' + out.join("") + "</div>",
      gan: g, ji: jt, outer: outer.score, inner: inner.score, fill: f.score
    };
  }

  function ganText(g, eA, eB, me, you) {
    var p;
    if (g === "hap") p = "천간합은 서로가 서로를 끌어당기는 자리입니다. 처음 만나면 이유를 모르는데도 자꾸 눈이 가고, 떨어져 있어도 생각이 납니다. 다만 합은 <b>정이 깊은 만큼 집착도 깊어지기 쉬워서</b>, 서로의 시간을 얼마나 존중하느냐가 오래 가는 비결입니다. " + me + "과 " + you + " 중 한 사람이 유난히 상대의 일거수일투족이 궁금해진다면 그것이 합의 그림자입니다.";
    else if (g === "same") p = "같은 오행의 일간은 <b>동지(同志)</b> 같은 사이입니다. 말이 통하고 취향이 비슷해 처음부터 편합니다. 다만 같은 결은 부딪히면 더 세게 부딪힙니다. " + me + j(me, "이가") + " " + h(eA) + "의 기운으로 밀면 " + you + "도 " + h(eB) + "의 기운으로 받아치니, <b>누가 먼저 물러설 것인가</b>를 정해 두지 않으면 작은 일이 자존심 싸움이 됩니다.";
    else if (g === "aToB") p = "상생의 방향이 " + me + "에서 " + you + "로 흐릅니다. " + me + j(me, "이가") + " 벌리고 밀어 주면 " + you + j(you, "이가") + " 그것을 피워 냅니다. 이 구조는 " + you + "에게 크게 유리하고, " + me + j(me, "은는") + " 베푸는 자리에 섭니다. 베푸는 사람이 서운해지지 않으려면 " + you + j(you, "이가") + " <b>먼저 고마움을 말하는 습관</b>을 가져야 합니다.";
    else if (g === "bToA") p = "상생의 방향이 " + you + "에서 " + me + "로 흐릅니다. " + you + j(you, "이가") + " 밀어 주고 " + me + j(me, "이가") + " 피어나는 구조라, " + me + j(me, "은는") + " 이 사람 곁에서 유난히 일이 잘 풀립니다. 다만 " + you + j(you, "이가") + " 지치면 관계 전체가 흔들리니, " + me + j(me, "이가") + " <b>먼저 챙기는 쪽</b>이 되어야 오래 갑니다.";
    else if (g === "aConB") p = "상극의 방향이 " + me + "에서 " + you + "로 향합니다. " + me + j(me, "이가") + " 방향을 잡고 " + you + j(you, "을를") + " 이끄는 구조인데, 이끄는 쪽이 세게 나가면 상대는 눌립니다. 이 궁합은 <b>" + me + j(me, "이가") + " 힘을 빼는 것</b>만으로 절반이 좋아집니다. 명령이 아니라 부탁으로 말하십시오.";
    else if (g === "bConA") p = "상극의 방향이 " + you + "에서 " + me + "로 향합니다. " + you + "의 방식이 " + me + j(me, "을를") + " 누르는 구조라, " + me + j(me, "은는") + " 이 사람 앞에서 자꾸 작아지는 느낌을 받습니다. 상대가 나쁜 것이 아니라 <b>기운의 방향이 그렇다</b>는 것만 알아도 덜 상합니다. " + you + j(you, "이가") + " 결정을 미루고 " + me + j(me, "이가") + " 자기 자리를 지키면 균형이 잡힙니다.";
    else p = "두 일간이 정면으로 부딪치는 천간충입니다. 충은 <b>서로를 깨우는 관계</b>이기도 합니다. 이 사람과 있으면 게을러지지 않고, 나태해지면 곧 부딪힙니다. 다만 말이 날카로워지면 그 자극이 상처로 남으니, <b>싸울 때도 존댓말을 지키는 규칙</b> 하나만 정해 두십시오.";
    return p;
  }

  function jiText(jt) {
    return {
      hap: "육합(六合)", samhap: "삼합(三合)", same: "같은 지지", none: "무충무합",
      chung: "충(沖)", hyeong: "형(刑)", hae: "해(害)"
    }[jt] || "무충무합";
  }
  function jiMeaning(jt, A, B, me, you) {
    var b1 = S.BRANCHES[A.a.dayBranch], b2 = S.BRANCHES[B.a.dayBranch];
    var HB = "(" + S.BRANCHES_H[A.a.dayBranch] + ")", HB2 = "(" + S.BRANCHES_H[B.a.dayBranch] + ")";
    if (jt === "hap") return "일지 " + b1 + HB + j(b1, "과와") + " " + b2 + HB2 + j(b2, "이가") + " 육합을 이룹니다. 같이 있으면 마음이 편하고, 오래 있어도 싫증이 덜 나는 자리입니다. 부부·연인으로는 최상의 결이고, 동업으로는 서로를 믿고 맡길 수 있는 판입니다.";
    if (jt === "samhap") return "일지 " + b1 + HB + j(b1, "과와") + " " + b2 + HB2 + j(b2, "이가") + " 삼합의 한 자리를 이룹니다. 셋 중 둘이 만난 셈이라, 한 사람이 더해지면 큰 판이 됩니다. 다만 두 사람만 있을 때는 어딘가 비어 있는 느낌이 있어, 함께하는 목표가 있어야 관계가 삽니다.";
    if (jt === "same") return "일지가 같은 " + b1 + HB + "입니다. 취향과 생활 방식이 닮아 편하지만, 단점까지 똑같아서 함께 있으면 같은 실수를 반복합니다. 한 사람이 의식적으로 반대 역할을 맡아야 균형이 잡힙니다.";
    if (jt === "chung") return "일지 " + b1 + HB + j(b1, "과와") + " " + b2 + HB2 + j(b2, "이가") + " 충입니다. 생활 리듬이 어긋나고 사소한 일로 판이 뒤집힙니다. 다만 충은 서로를 깨우는 힘이기도 해서, 무기력해질 때 서로를 끌어올립니다.";
    if (jt === "hyeong") return "일지 " + b1 + HB + j(b1, "과와") + " " + b2 + HB2 + j(b2, "이가") + " 형입니다. 서로의 약점을 정확히 아는 사이이고, 화가 나면 그곳을 찌릅니다. 감정이 올라올 때 말을 멈추는 규칙이 꼭 필요합니다.";
    if (jt === "hae") return "일지 " + b1 + HB + j(b1, "과와") + " " + b2 + HB2 + j(b2, "이가") + " 해입니다. 겉은 괜찮은데 속으로 삭히는 자리가 생깁니다. 의심이 들면 미루지 말고 그 자리에서 물어보십시오.";
    return "일지 " + b1 + HB + j(b1, "과와") + " " + b2 + HB2 + j(b2, "이가") + " 충도 합도 되지 않습니다. 크게 부딪히지도, 크게 끌리지도 않는 무난한 판이라 관계의 온도는 두 사람이 만드는 대로 됩니다.";
  }

  function relMoney(rel, A, B, me, you, nA, nB) {
    var richer = nA >= nB ? me : you, poorer = nA >= nB ? you : me;
    if (rel === "biz") {
      return "동업으로 보면 " + richer + "이 <b>돈을 만드는 자리</b>에 강하고, " + poorer + "는 <b>지키는 자리</b>에 강합니다. " +
        "그래서 매출을 여는 일과 마감·정산을 나누는 것이 가장 안전합니다. 한 사람이 둘 다 하려 하면 그 사람이 먼저 지치고, 그때 판이 무너집니다.";
    }
    if (rel === "love") {
      return "부부·연인으로 보면 " + richer + "이 벌이에 강하고 " + poorer + "가 살림을 지키는 그림이 자연스럽습니다. " +
        "다만 이 그림이 굳어지면 " + poorer + "가 '나는 아무것도 아닌 사람'이 되는 자리가 생깁니다. " + poorer + " 몫의 결정권을 하나는 반드시 남겨 두십시오.";
    }
    return "가족·지인으로 보면 " + richer + "이 먼저 베푸는 자리에 서기 쉽습니다. " +
      "정으로 시작한 도움이 반복되면 서운함이 쌓입니다. 금액이 아니라 <b>기한</b>을 정해 두는 것이 이 관계를 지키는 방법입니다.";
  }

  function bar(label, score, sub) {
    return '<div class="mt-bar-row"><div class="mt-bar-top"><b>' + label + "</b><span>" + score + "</span></div>" +
      '<i><b style="width:' + score + '%"></b></i><small>' + sub + "</small></div>";
  }

  function sec(no, hanja, title, sub, paras, opt) {
    opt = opt || {};
    var h2 = '<section class="th-deep">' +
      '<div class="th-deep-h"><span class="th-deep-no">' + no + "</span>" +
      '<span class="th-deep-hj">' + hanja + "</span><b>" + title + "</b><small>" + sub + "</small></div><div class='th-body'>";
    h2 += paras.filter(function (x) { return x; }).map(function (t) { return '<p class="th-p">' + t + "</p>"; }).join("");
    if (opt.chips) {
      h2 += '<div class="th-facts mini">' + opt.chips.map(function (c) {
        return '<span class="th-fact el-' + c.el + '">' + c.t + "</span>";
      }).join("") + "</div>";
    }
    if (opt.list) {
      h2 += '<div class="th-mini">이 궁합의 규칙</div><ul class="th-list rx">' +
        opt.list.map(function (t) { return "<li>" + t + "</li>"; }).join("") + "</ul>";
    }
    if (opt.acts) {
      h2 += '<ol class="th-acts">' + opt.acts.map(function (t, i) {
        return "<li><b>" + (i + 1) + "</b><span>" + t + "</span></li>";
      }).join("") + "</ol>";
    }
    if (opt.balls) {
      h2 += '<div class="mt-balls">' + opt.balls.nums.map(function (n) {
        return '<span class="mt-ball el-' + S.numElem(n) + '">' + (n < 10 ? "0" : "") + n + "</span>";
      }).join("") +
        '<span class="mt-plus">+</span><span class="mt-ball bonus">' + (opt.balls.bonus < 10 ? "0" : "") + opt.balls.bonus + "</span></div>" +
        '<p class="hint" style="margin-top:7px">보너스 번호는 두 사람의 기운이 겹치는 자리에서 뽑았습니다 · 끝수 오행: ' +
        opt.balls.nums.map(function (n) { return h(S.numElem(n)); }).join(" · ") + "</p>";
    }
    return h2 + "</div></section>";
  }

  /* ───────── 화면 ───────── */
  var state = { cal: "solar", leap: false, gender: "female", rel: "love", last: null };

  function $(s) { return document.querySelector(s); }
  function $$(s) { return Array.prototype.slice.call(document.querySelectorAll(s)); }

  function myChart() {
    var b = global.Unmyeong && global.Unmyeong.birth ? global.Unmyeong.birth() : null;
    if (!b) return null;
    return chart(b.cal === "lunar" ? "lunar" : "solar", b.cal === "lunar" ? b.y : b.solarY, b.cal === "lunar" ? b.m : b.solarM, b.cal === "lunar" ? b.d : b.solarD, b.leap, b.hour);
  }

  function myGender() {
    var g = "male";
    try { var raw = localStorage.getItem("unmyeong.gender.v1"); if (raw) g = JSON.parse(raw); } catch (e) {}
    return g === "female" ? "female" : "male";
  }

  function fillHours(sel) {
    if (!sel) return;
    var ranges = ["23:30~01:29", "01:30~03:29", "03:30~05:29", "05:30~07:29", "07:30~09:29", "09:30~11:29", "11:30~13:29", "13:30~15:29", "15:30~17:29", "17:30~19:29", "19:30~21:29", "21:30~23:29"];
    var html = '<option value="">모름</option>';
    S.HOUR_LABEL.forEach(function (lbl, i) {
      html += '<option value="' + (i * 2) + '">' + lbl + " (" + ranges[i] + ")</option>";
    });
    sel.innerHTML = html;
  }

  function renderMine() {
    var box = $("#matchMine");
    if (!box) return;
    var b = global.Unmyeong && global.Unmyeong.birth ? global.Unmyeong.birth() : null;
    var direct = $("#matchMineDirect");
    if (b) {
      var a = S.analyze(b.pillars);
      box.hidden = false;
      if (direct) direct.hidden = true;
      box.innerHTML = '<span class="mt-mine-ico">我</span><div><b>내 사주</b><small>' +
        b.solarY + "." + b.solarM + "." + b.solarD + " · " + (b.hour === null ? "시간 모름" : S.HOUR_LABEL[Math.floor(((b.hour * 60 + 30) % 1440) / 120)]) +
        " · " + (myGender() === "male" ? "남" : "여") + '</small><small class="mt-mine-day">일간 ' + a.dayStemName + " · " + S.ELEM_H[a.dayEl] + "(" + a.dayEl + ") · 부족 " + S.ELEM_H[a.lacking[0]] + "</small></div>" +
        '<button type="button" class="mt-mine-edit" id="matchMineEdit">사주 고치기</button>';
      var ed = $("#matchMineEdit");
      if (ed) ed.addEventListener("click", function () {
        var t = $('[data-tabgroup="saju"] [data-tab="mine"]');
        if (t) t.click();
        var f = $("#sajuEdit"); if (f) f.click();
      });
    } else {
      box.hidden = true;
      if (direct) direct.hidden = false;
    }
  }

  function run() {
    var res = $("#matchResult");
    var name = ($("#matchName").value || "").trim();
    var dateVal = $("#matchDate").value;
    if (!dateVal) { alert("상대방 생년월일을 선택해 주세요."); return; }
    var parts = dateVal.split("-").map(Number);
    var hourVal = $("#matchHour").value;
    var hour = hourVal === "" ? null : parseInt(hourVal, 10);
    var B = chart(state.cal, parts[0], parts[1], parts[2], state.leap, hour);
    if (!B) { alert("음력 날짜를 확인해 주세요 (윤달 여부 포함)."); return; }

    var A = myChart();
    if (!A) {
      var d2 = $("#matchMyDate").value;
      if (!d2) { alert("내 사주를 먼저 입력해 주세요."); return; }
      var pp = d2.split("-").map(Number);
      var mh = $("#matchMyHour").value;
      var myCalBtn = $$("[data-mycal]").filter(function (x) { return x.classList.contains("on"); })[0];
      var myCal = myCalBtn ? myCalBtn.getAttribute("data-mycal") : "solar";
      A = chart(myCal, pp[0], pp[1], pp[2], $("#matchMyLeap").checked, mh === "" ? null : parseInt(mh, 10));
      if (!A) { alert("내 생년월일을 확인해 주세요."); return; }
    }

    var myName = "";
    try { if (global.Membership && global.Membership.displayName) myName = global.Membership.displayName(); } catch (e) {}

    var r = reading(A, B, state.rel, myName || "나", name || "상대");
    state.last = { A: A, B: B, rel: state.rel, name: name };
    res.hidden = false;
    res.innerHTML = r.html;
    res.scrollIntoView({ behavior: "smooth", block: "start" });
    document.dispatchEvent(new CustomEvent("unmyeong:match", { detail: { total: r.total } }));
  }

  function bindSegs() {
    $$("[data-mcal]").forEach(function (b) {
      b.addEventListener("click", function () {
        $$("[data-mcal]").forEach(function (x) { x.classList.remove("on"); });
        b.classList.add("on");
        state.cal = b.getAttribute("data-mcal");
        var leapRow = $("#matchLeapRow");
        if (leapRow) leapRow.hidden = state.cal !== "lunar";
      });
    });
    $$("[data-mg]").forEach(function (b) {
      b.addEventListener("click", function () {
        $$("[data-mg]").forEach(function (x) { x.classList.remove("on"); });
        b.classList.add("on");
        state.gender = b.getAttribute("data-mg");
      });
    });
    $$("[data-rel]").forEach(function (b) {
      b.addEventListener("click", function () {
        $$("[data-rel]").forEach(function (x) { x.classList.remove("on"); });
        b.classList.add("on");
        state.rel = b.getAttribute("data-rel");
      });
    });
    $$("[data-mycal]").forEach(function (b) {
      b.addEventListener("click", function () {
        $$("[data-mycal]").forEach(function (x) { x.classList.remove("on"); });
        b.classList.add("on");
        var r = $("#matchMyLeapRow"); if (r) r.hidden = b.getAttribute("data-mycal") !== "lunar";
      });
    });
  }

  function init() {
    fillHours($("#matchHour"));
    fillHours($("#matchMyHour"));
    bindSegs();
    var form = $("#matchForm");
    if (form) form.addEventListener("submit", function (e) { e.preventDefault(); run(); });
    renderMine();
    document.addEventListener("unmyeong:saju", renderMine);
    document.addEventListener("unmyeong:tier", renderMine);
    /* app.js(app.js의 DOMContentLoaded 뒤)가 저장된 사주를 복원한 다음에 다시 읽습니다 */
    setTimeout(renderMine, 0);
    setTimeout(renderMine, 400);
  }

  global.Match = { reading: reading, chart: chart, init: init, run: run, renderMine: renderMine };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})(window);
