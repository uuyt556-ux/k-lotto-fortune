/*! app.js — 복채로또 UI */
(function () {
  "use strict";

  /* 플레이스토어 앱(?channel=play)은 무료·광고형 모드로 동작합니다 */
  var PLAY = !!window.BOKCHAE_PLAY;
  /* 플레이 앱이 '전 기능 무료' 모드인지 — account.js의 PLAY_PAID_GATE가 결정합니다.
     (등급제이면 잠금·결제 UI를 그대로 쓰고, 무료 모드면 예전처럼 광고 톤으로 보여 줍니다) */
  function playFreeMode() {
    return !!(PLAY && !(window.Membership && window.Membership.Play && window.Membership.Play.gate));
  }
  function applyPlayChannel() {
    var pl = $("#privacyLink");
    if (pl) pl.setAttribute("href", "./privacy.html?channel=play");
  }

  var LS = {
    saju: "unmyeong.saju.v1",
    saved: "unmyeong.saved.v1",
    unlock: "unmyeong.unlock.v1",
    adbar: "unmyeong.adbar.v1",
    weekly: "unmyeong.weekly.v1"
  };

  /* 데이터를 못 받아도 앱이 동작하도록 넣어 둔 최소 회차 (동행복권 실제 결과) */
  var FALLBACK = {
    source: "동행복권 (내장 데이터)",
    latestEpsd: 1251,
    latestDate: "2026-11-21",
    draws: [
      { epsd: 1251, date: "2026-11-21", n: [14, 18, 19, 29, 40, 45], b: 1, p1: 2068843286, w1: 14 },
      { epsd: 1250, date: "2026-11-14", n: [1, 5, 18, 23, 27, 28], b: 8, p1: 3103164459, w1: 0 },
      { epsd: 1249, date: "2026-11-07", n: [2, 11, 16, 25, 34, 35], b: 14, p1: 2025045509, w1: 0 },
      { epsd: 1248, date: "2026-10-31", n: [16, 18, 27, 36, 38, 42], b: 22, p1: 1933658450, w1: 0 },
      { epsd: 1247, date: "2026-10-24", n: [8, 14, 21, 22, 42, 45], b: 24, p1: 3637439250, w1: 0 },
      { epsd: 1246, date: "2026-10-17", n: [16, 22, 23, 24, 27, 28], b: 6, p1: 1881025430, w1: 0 },
      { epsd: 1245, date: "2026-10-10", n: [4, 5, 25, 28, 32, 42], b: 12, p1: 3006515775, w1: 0 },
      { epsd: 1244, date: "2026-10-03", n: [1, 13, 18, 26, 34, 38], b: 25, p1: 1604686625, w1: 0 },
      { epsd: 1243, date: "2026-09-26", n: [9, 18, 24, 38, 43, 44], b: 35, p1: 2592525282, w1: 0 },
      { epsd: 1242, date: "2026-09-19", n: [2, 4, 10, 16, 31, 41], b: 9, p1: 3281029250, w1: 0 },
      { epsd: 1204, date: "2025-12-27", n: [8, 16, 28, 30, 31, 44], b: 27, p1: 1661007688, w1: 0 },
      { epsd: 1203, date: "2025-12-20", n: [3, 6, 18, 29, 35, 39], b: 24, p1: 1368060733, w1: 0 },
      { epsd: 1202, date: "2025-12-13", n: [5, 12, 21, 33, 37, 40], b: 7, p1: 1920410813, w1: 0 },
      { epsd: 1201, date: "2025-12-06", n: [7, 9, 24, 27, 35, 36], b: 37, p1: 1414555718, w1: 0 },
      { epsd: 1200, date: "2025-11-29", n: [1, 2, 4, 16, 20, 32], b: 45, p1: 2357299875, w1: 0 },
      { epsd: 1199, date: "2025-11-22", n: [16, 24, 25, 30, 31, 32], b: 7, p1: 1695609839, w1: 0 },
      { epsd: 1198, date: "2025-11-15", n: [26, 30, 33, 38, 39, 41], b: 21, p1: 2953686638, w1: 0 },
      { epsd: 1197, date: "2025-11-08", n: [1, 5, 7, 26, 28, 43], b: 30, p1: 2205089827, w1: 0 },
      { epsd: 1196, date: "2025-11-01", n: [8, 12, 15, 29, 40, 45], b: 14, p1: 2001627550, w1: 0 },
      { epsd: 1195, date: "2025-10-25", n: [3, 15, 27, 33, 34, 36], b: 37, p1: 2939186738, w1: 0 }
    ]
  };

  var state = {
    birth: null,        // {cal, y, m, d, leap, hour}
    saju: null,         // pillars
    analysis: null,
    data: FALLBACK,
    rec: null,
    saved: [],
    unlocked: false,
    todayKey: ""
  };

  /* ───── 유틸 ───── */
  function $(s, root) { return (root || document).querySelector(s); }
  function $$(s, root) { return Array.prototype.slice.call((root || document).querySelectorAll(s)); }
  function pad(n) { return String(n).padStart(2, "0"); }
  function todayKey(d) {
    d = d || new Date();
    return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate());
  }
  function won(n) {
    if (!n) return "—";
    var eok = Math.floor(n / 100000000);
    var man = Math.floor((n % 100000000) / 10000);
    if (eok > 0) return eok + "억 " + (man ? man.toLocaleString() + "만" : "") + "원";
    return n.toLocaleString() + "원";
  }
  function ballClass(n) {
    if (n <= 10) return "b1";
    if (n <= 20) return "b2";
    if (n <= 30) return "b3";
    if (n <= 40) return "b4";
    return "b5";
  }
  function balls(nums, opts) {
    opts = opts || {};
    var html = nums.map(function (n, i) {
      return '<span class="ball ' + ballClass(n) + (opts.small ? " small" : "") + '" style="animation-delay:' + (i * 40) + 'ms">' + n + "</span>";
    }).join("");
    if (opts.bonus) html += '<span class="ball plus">+</span><span class="ball ' + ballClass(opts.bonus) + (opts.small ? " small" : "") + '">' + opts.bonus + "</span>";
    return html;
  }
  /* ───── 당첨 번호 공 (로또 공식 공 색) ─────
     1~10 노랑 #f4b400 · 11~20 파랑 #4285f4 · 21~30 빨강 #ea4335
     31~40 회색 #757575 · 41~45 초록 #34a853 — 당첨된 숫자는 흰 글씨 공으로,
     맞지 않은 숫자는 연한 기본 톤으로 보여 줍니다. */
  function lottoTone(n) {
    if (n <= 10) return "t1";
    if (n <= 20) return "t2";
    if (n <= 30) return "t3";
    if (n <= 40) return "t4";
    return "t5";
  }
  function lottoBall(n, hit, opts) {
    opts = opts || {};
    return '<span class="lball ' + lottoTone(n) + (hit ? " hit" : " miss") + (opts.bonus ? " bonus" : "") + '"' +
      (opts.delay ? ' style="animation-delay:' + opts.delay + 'ms"' : "") + ">" + pad(n) + "</span>";
  }

  var toastTimer = null;
  function toast(msg) {
    var t = $("#toast");
    t.textContent = msg;
    t.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.classList.remove("show"); }, 1900);
  }
  function store(key, val) {
    try { localStorage.setItem(key, JSON.stringify(val)); } catch (e) { /* 사생활 보호 모드 */ }
  }
  function load(key, fallback) {
    try {
      var raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (e) { return fallback; }
  }

  /* ───── 카테고리(탭) 화면 전환 ─────
     하단 내비 5개 화면과, 각 화면 안의 카테고리 칩을 show/hide로 전환합니다.
     다른 스크립트가 쓰는 scrollIntoView도 가로채서, 숨겨진 화면의 요소로 이동할 때
     그 화면과 카테고리를 먼저 열어 준 뒤 스크롤합니다. */
  var PANEL_IDS = { today: 1, saju: 1, numbers: 1, saved: 1, membership: 1 };
  var TABS = {};   /* group -> { key, view } */

  function syncNavUI(name) {
    $$(".nav a").forEach(function (a) {
      var on = a.getAttribute("data-target") === name;
      a.classList.toggle("on", on);
      if (on) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current");
    });
  }

  function showPanel(name, opts) {
    if (!PANEL_IDS[name]) return false;
    var found = false;
    $$("main > .panel").forEach(function (p) {
      var on = p.getAttribute("data-panel") === name;
      p.hidden = !on;
      if (on) found = true;
    });
    if (!found) return false;
    syncNavUI(name);
    document.documentElement.setAttribute("data-view", name);
    if (!opts || opts.scroll !== false) {
      window.scrollTo({ top: 0, behavior: (opts && opts.smooth) ? "smooth" : "auto" });
    }
    return true;
  }

  /* group 안에서 key(카테고리)와 view(세부 보기)를 화면에 반영합니다. */
  function setTab(group, key, view, opts) {
    var st = TABS[group] || (TABS[group] = { key: null, view: null });
    view = view || (key === st.key ? st.view : null) || null;
    if (key === "year") view = view || "total";
    st.key = key;
    if (view) st.view = view;

    var bar = $('[data-tabgroup="' + group + '"]');
    if (bar) {
      $$("[data-tab]", bar).forEach(function (b) {
        var bv = b.getAttribute("data-view");
        var on = b.getAttribute("data-tab") === key && (!bv || bv === view);
        b.classList.toggle("on", on);
        b.setAttribute("aria-selected", on ? "true" : "false");
      });
    }
    $$("[data-tabpane]").forEach(function (p) {
      var ref = String(p.getAttribute("data-tabpane")).split(":");
      if (ref[0] !== group) return;
      p.hidden = ref[1] !== key;
    });

    if (group === "saju" && key === "year" && window.Premium && window.Premium.setView) {
      window.Premium.setView(view || "total");
    }
    if (!opts || opts.scroll !== false) window.scrollTo({ top: 0, behavior: "auto" });
  }

  /* 요소가 숨은 화면·카테고리에 있으면 먼저 열어 줍니다. */
  function reveal(el) {
    if (!el || el.nodeType !== 1) return;
    var node = el, pane = null, panel = null, guard = 0;
    while (node && node.nodeType === 1 && guard++ < 24) {
      if (!pane && node.hasAttribute("data-tabpane")) pane = node;
      if (!panel && node.hasAttribute("data-panel")) panel = node;
      node = node.parentElement;
    }
    if (pane) {
      var ref = String(pane.getAttribute("data-tabpane")).split(":");
      var view = pane.getAttribute("data-tabview") || null;
      if (ref[1] === "year" && !view) view = (TABS.saju && TABS.saju.view) || "total";
      setTab(ref[0], ref[1], view, { scroll: false });
    }
    if (panel) showPanel(panel.getAttribute("data-panel"), { scroll: false });
  }

  /* 기존 코드의 el.scrollIntoView(...) 호출을 그대로 살리면서 화면도 함께 전환 */
  var nativeScrollIntoView = Element.prototype.scrollIntoView;
  if (nativeScrollIntoView) {
    Element.prototype.scrollIntoView = function (arg) {
      try { reveal(this); } catch (e) { /* 무시 */ }
      return nativeScrollIntoView.call(this, arg);
    };
  }

  function goHash() {
    var id = String(location.hash || "").replace(/^#/, "");
    if (!id) return false;
    var el = document.getElementById(id);
    if (!el) return false;
    reveal(el);
    el.scrollIntoView({ behavior: "auto", block: "start" });
    return true;
  }

  function bindNav() {
    $$(".nav a").forEach(function (a) {
      a.addEventListener("click", function (e) {
        e.preventDefault();
        var name = a.getAttribute("data-target");
        showPanel(name, { smooth: false });
        if (history.replaceState) history.replaceState(null, "", a.getAttribute("href") || ("#" + name));
      });
    });
    $$("[data-tabgroup]").forEach(function (bar) {
      var group = bar.getAttribute("data-tabgroup");
      $$("[data-tab]", bar).forEach(function (b) {
        b.addEventListener("click", function () {
          var key = b.getAttribute("data-tab");
          setTab(group, key, b.getAttribute("data-view") || null, { scroll: false });
          if (group === "numbers" && key === "buydays" && window.Premium && window.Premium.renderBuy) window.Premium.renderBuy();
          var panel = bar.parentElement;
          if (panel && panel.classList.contains("panel")) {
            window.scrollTo({ top: 0, behavior: "smooth" });
          }
        });
      });
    });
    var top = $('.foot a[href="#today"]');
    if (top) top.addEventListener("click", function (e) { e.preventDefault(); showPanel("today"); });
    window.addEventListener("hashchange", goHash);
  }

  /* ───── 오늘의 기운 ───── */
  function renderToday() {
    var now = new Date();
    var days = ["일", "월", "화", "수", "목", "금", "토"];
    var lunar = window.LunarCal ? window.LunarCal.solarToLunar(now.getFullYear(), now.getMonth() + 1, now.getDate()) : null;
    var lunarTxt = lunar ? "음력 " + lunar.month + "월 " + lunar.day + "일" + (lunar.leap ? "(윤)" : "") : "";
    $("#todayDate").textContent = now.getFullYear() + "년 " + (now.getMonth() + 1) + "월 " + now.getDate() + "일 " + days[now.getDay()] + "요일" + (lunarTxt ? " · " + lunarTxt : "");

    var f = Saju.fortune(state.analysis, state.birth ? state.birth.key : "", now);
    state.f = f;
    $("#todayGz").innerHTML = f.gz.hanja + "<small>" + f.gz.name + "일 · " + f.gz.animal + "날</small>";
    $("#todayElLine").innerHTML = "오늘의 기운 <b class='el-" + f.gz.branchEl + "'>" + Saju.ELEM_H[f.gz.branchEl] + " · " + Saju.ELEM_H[f.gz.stemEl] + "</b> · " + f.relText;
    $("#gaugeVal").textContent = f.wealth;
    var arc = $("#gaugeArc");
    var len = 264;
    arc.setAttribute("stroke-dashoffset", len);
    requestAnimationFrame(function () {
      arc.style.transition = "stroke-dashoffset .9s cubic-bezier(.2,.7,.3,1)";
      arc.setAttribute("stroke-dashoffset", String(Math.round(len - len * f.wealth / 100)));
    });
    $("#todayNote").innerHTML = f.guide;

    var chips = [
      "<span class='chip'><span class='dot'></span>행운 숫자 <b>" + f.lucky.join(" · ") + "</b></span>",
      "<span class='chip'>행운 시간 <b>" + f.luckyTime + "</b></span>",
      "<span class='chip'>행운 방위 <b>" + f.luckyDir + "</b></span>"
    ];
    if (state.analysis) {
      chips.push("<span class='chip'>부족 오행 <b class='el-" + state.analysis.lacking[0] + "'>" + Saju.ELEM_H[state.analysis.lacking[0]] + " " + state.analysis.lacking[0] + "</b> 보완</span>");
    }
    $("#todayChips").innerHTML = chips.join("");
  }

  /* ───── 사주 ───── */
  function buildBirth(cal, y, m, d, leap, hour) {
    var solarY = y, solarM = m, solarD = d;
    if (cal === "lunar" && window.LunarCal) {
      var dt = window.LunarCal.lunarToSolar(y, m, d, leap);
      if (!dt) return null;
      solarY = dt.getFullYear(); solarM = dt.getMonth() + 1; solarD = dt.getDate();
    }
    var p = Saju.pillars(solarY, solarM, solarD, hour, 0);
    var key = solarY + "-" + pad(solarM) + "-" + pad(solarD) + "-" + (hour === null ? "x" : hour);
    return {
      cal: cal, y: y, m: m, d: d, leap: !!leap, hour: hour,
      solarY: solarY, solarM: solarM, solarD: solarD,
      pillars: p, key: key
    };
  }

  function renderSaju() {
    if (!state.birth) {
      $("#sajuForm").hidden = false;
      $("#sajuResult").hidden = true;
      $("#numbersFor").textContent = "사주 미입력";
      var deep0 = $("#sajuDeep");
      if (deep0) deep0.innerHTML = "";
      return;
    }
    var b = state.birth, p = b.pillars, a = state.analysis;
    $("#sajuForm").hidden = true;
    $("#sajuResult").hidden = false;
    $("#numbersFor").textContent = b.solarM + "월 " + b.solarD + "일생";

    $("#pillars").innerHTML = p.pillars.map(function (pl) {
      if (pl.stem === null) {
        return '<div class="pillar unknown"><div class="pl">' + pl.label + '</div><div class="ch">모름</div><div class="el">시주 제외</div></div>';
      }
      var se = Saju.STEM_EL[pl.stem], be = Saju.BRANCH_EL[pl.branch];
      return '<div class="pillar">' +
        '<div class="pl">' + pl.label + "</div>" +
        '<div class="ch"><span class="el-' + se + '">' + Saju.STEMS[pl.stem] + '</span><span class="el-' + be + '">' + Saju.BRANCHES[pl.branch] + "</span>" +
        '<span class="h">' + Saju.STEMS_H[pl.stem] + Saju.BRANCHES_H[pl.branch] + "</span></div>" +
        '<div class="el el-' + be + '">' + Saju.ELEM_H[se] + "·" + Saju.ELEM_H[be] + "</div></div>";
    }).join("");

    var solarTxt = b.cal === "lunar" ? "음력 " + b.m + "월 " + b.d + "일" + (b.leap ? "(윤)" : "") + " → 양력 " + b.solarY + "." + b.solarM + "." + b.solarD : b.solarY + "년 " + b.solarM + "월 " + b.solarD + "일";
    $("#sajuSummary").innerHTML = "<b>" + solarTxt + "</b> · " + (b.hour === null ? "시간 모름" : Saju.HOUR_LABEL[Math.floor(((b.hour * 60 + 30) % 1440) / 120)]) + "생<br>" +
      "일간은 <b class='el-" + a.dayEl + "'>" + a.dayStemName + " " + Saju.ELEM_H[a.dayEl] + "(" + a.dayEl + ")</b>, " + a.yinyang + "의 기운입니다. " + p.animal + "띠 · " + p.term + " 절기생.";

    var badges = [
      "<span class='chip'>부족 <b class='el-" + a.lacking[0] + "'>" + Saju.ELEM_H[a.lacking[0]] + " " + a.lacking[0] + "</b></span>",
      "<span class='chip'>강한 <b class='el-" + a.strongest[0] + "'>" + Saju.ELEM_H[a.strongest[0]] + " " + a.strongest[0] + "</b></span>",
      "<span class='chip'>보완색 <b>" + (Saju.ELEM_COLOR ? "" : "") + ({ 목: "청록", 화: "붉은색", 토: "노란색", 금: "흰·금색", 수: "검정·남색" })[a.lacking[0]] + "</b></span>",
      "<span class='chip'>보완 방위 <b>" + ({ 목: "동쪽", 화: "남쪽", 토: "중앙", 금: "서쪽", 수: "북쪽" })[a.lacking[0]] + "</b></span>"
    ];
    $("#sajuBadges").innerHTML = badges.join("");

    var max = Math.max.apply(null, Saju.ELEMS.map(function (e) { return a.counts[e]; })) || 1;
    $("#sajuBalance").innerHTML = Saju.ELEMS.map(function (e) {
      var c = a.counts[e];
      var lack = a.lacking.indexOf(e) >= 0;
      return '<div class="bal-row ' + (lack ? "lack" : "") + '">' +
        '<div class="lbl">' + Saju.ELEM_H[e] + "</div>" +
        '<div class="bal-bar"><i style="width:' + Math.round(c / max * 100) + "%;background:" + Saju.ELEM_COLOR[e] + '"></i></div>' +
        '<div class="num">' + c + "/" + a.total + "</div></div>";
    }).join("");

    /* 철학관 심층 풀이 — 사주 총평을 길게 풀어 붙입니다 */
    var deep = $("#sajuDeep");
    if (deep) {
      try {
        deep.innerHTML = (window.Reading && window.Reading.sajuDeep) ? window.Reading.sajuDeep(a, b) : "";
      } catch (err) {
        deep.innerHTML = "";
      }
    }
  }

  /* ───── 번호 카드 ───── */
  function saveCombo(combo) {
    var limit = window.Membership ? window.Membership.saveLimit() : 0;
    if (limit && state.saved.length >= limit) {
      toast("내 번호는 " + limit + "개까지 저장됩니다 · 멤버십에서 늘릴 수 있어요");
      return false;
    }
    var nums = combo.nums.slice();
    var exists = state.saved.some(function (s) { return s.nums.join(",") === nums.join(","); });
    if (exists) { toast("이미 저장한 조합입니다"); return false; }
    var now = new Date();
    /* 저장 시점의 "다음 추첨 회차"를 함께 기록 — 이후 이 회차의 결과와만 대조합니다 */
    state.saved.unshift({
      id: Date.now() + "-" + Math.floor(Math.random() * 999),
      nums: nums,
      title: combo.title,
      at: now.toISOString(),
      targetRound: targetDrawFor(now).round
    });
    store(LS.saved, state.saved);
    renderSaved();
    toast("내 번호에 저장했습니다");
    return true;
  }

  function comboCard(combo, i, gold) {
    var q = combo.q;
    var reasons = Saju.reasonLines(combo, state.analysis);
    var id = "why-" + (gold ? "g" : "f") + i;
    return '<div class="combo ' + (gold ? "gold" : "") + '">' +
      '<div class="combo-head">' +
      '<span class="idx">' + (gold ? (i + 1) + "호" : "기본") + "</span>" +
      '<span class="name">' + combo.title + "</span>" +
      '<span class="save"><button type="button" class="icon-btn" data-save="' + (gold ? "g" : "f") + i + '">저장</button></span>' +
      "</div>" +
      '<div class="balls">' + balls(combo.nums) + "</div>" +
      '<div class="combo-meta"><span>합계 <b>' + q.sum + "</b></span><span>홀:짝 <b>" + q.odd + ":" + q.even + "</b></span><span>구간 <b>" + q.bands + "/5</b></span></div>" +
      '<details class="why" id="' + id + '"><summary>왜 이 번호일까?</summary><ul>' +
      reasons.map(function (r) { return "<li><b>" + pad(r.n) + "</b> — " + r.text + "</li>"; }).join("") +
      "</ul><p class='hint' style='margin-top:6px'>" + combo.desc + "</p></details>" +
      "</div>";
  }

  function renderNumbers() {
    var now = new Date();
    var rec = Saju.recommend(state.analysis, state.birth ? state.birth.key : "", now, state.data.draws);
    state.rec = rec;
    $("#comboFree").innerHTML = comboCard(rec.free, 0, false);

    /* 월간 이상이면 광고 없이 즉시 열립니다 */
    var paid = !!(window.Membership && window.Membership.has("goldInstant"));
    var unlocked = paid || state.unlocked;
    $("#comboLock").hidden = unlocked;
    $("#comboPaid").hidden = !unlocked;
    if (unlocked) {
      $("#comboPaid").innerHTML = reportHtml(rec) +
        '<div class="card-head" style="margin:18px 0 10px"><span class="hanja">五</span><h2 style="font-size:15px">황금 5조합</h2><span class="rule"></span></div>' +
        rec.combos.map(function (c, i) { return comboCard(c, i, true); }).join("");
    }
    bindSaveButtons();
    renderWeekly();
  }

  function reportHtml(rec) {
    var f = rec.fortune, a = state.analysis;
    var h = Saju.hash(f.dateKey + "|rep");
    var work = Math.max(40, Math.min(97, f.score + (h % 13) - 6));
    var love = Math.max(40, Math.min(97, f.score + ((h >> 5) % 15) - 8));
    var lack = a ? a.lacking[0] : f.todayEl;
    var lackH = Saju.ELEM_H[lack];
    var relLine = {
      receives: "오늘의 기운이 내 편에 서는 날입니다. 먼저 움직이는 쪽이 이깁니다.",
      gives: "내 기운이 밖으로 흐르는 날입니다. 베푼 만큼 늦게 돌아오니 아끼지 마세요.",
      controls: "재물의 자리를 내가 쥐는 날입니다. 다만 판을 키우기보다 한 번에 확실히 챙기세요.",
      controlled: "기운이 눌리는 날입니다. 큰 결정은 미루고 정리와 확인에 집중하세요.",
      same: "기운이 겹쳐 강해지는 날입니다. 자신감은 좋지만 독단은 금물입니다.",
      neutral: "잔잔하게 흐르는 날입니다. 하던 일을 이어가기에 좋습니다."
    }[f.relation];

    var moneyLine = {
      receives: "들어오는 자리가 열려 있습니다. 미뤄둔 정산·청구를 오늘 처리하면 좋습니다.",
      gives: "나가는 지출이 늘기 쉬운 날입니다. 결제 전 장바구니를 하루 묵혀 두세요.",
      controls: "재물운이 가장 좋은 흐름입니다. 판매·계약처럼 이익이 남는 일을 오전에 배치하세요.",
      controlled: "큰 지출과 투자는 피하세요. 현금 흐름을 확인하는 것으로 만족하는 게 좋습니다.",
      same: "벌이와 씀씀이가 같이 커집니다. 수입의 10%는 먼저 떼어 두세요.",
      neutral: "무난한 흐름입니다. 고정 지출을 점검하기 좋은 날입니다."
    }[f.relation];

    var scores = [
      { k: "총운", v: f.score }, { k: "재물운", v: f.wealth },
      { k: "일·사업운", v: work }, { k: "관계운", v: love }
    ];

    return '<div class="combo gold" style="padding:15px 14px">' +
      '<div class="combo-head"><span class="idx">리포트</span><span class="name">오늘의 상세 사주 풀이</span></div>' +
      '<div style="font-size:12.5px;color:var(--meok-2);line-height:1.75">' +
      "<p style='margin:0 0 8px'>오늘은 <b>" + f.gz.hanja + "(" + f.gz.name + ")</b>일, <b class='el-" + f.todayEl + "'>" + Saju.ELEM_H[f.todayEl] + "(" + f.todayEl + ")</b> 기운이 도는 날입니다. " + relLine + "</p>" +
      "<p style='margin:0 0 8px'><b>재물</b> — " + moneyLine + "</p>" +
      "<p style='margin:0 0 8px'><b>보완</b> — 부족한 <b class='el-" + lack + "'>" + lackH + "(" + lack + ")</b> 기운을 채우면 흐름이 부드러워집니다. " + (a ? ({ 목: "아침에 창을 열고 새 일을 먼저 꺼내세요.", 화: "사람을 만나 이야기하고 알리세요.", 토: "숫자를 정리하고 저축·계약을 확인하세요.", 금: "미룬 결제와 마무리를 끝내세요.", 수: "이동하고 묻고 살펴보세요." })[lack] : "생년월일을 넣으면 더 정확해집니다.") + "</p>" +
      "<p style='margin:0'><b>주의</b> — " + f.caution + "</p></div>" +
      '<div class="balance" style="margin-top:13px">' + scores.map(function (s) {
        return '<div class="bal-row"><div class="lbl" style="width:56px">' + s.k + "</div>" +
          '<div class="bal-bar"><i style="width:' + s.v + '%;background:linear-gradient(90deg,#E7C87A,#C9972C)"></i></div>' +
          '<div class="num">' + s.v + "</div></div>";
      }).join("") + "</div>" +
      '<div class="combo-meta" style="margin-top:10px"><span>행운 시간 <b>' + f.luckyTime + "</b></span><span>방위 <b>" + f.luckyDir + "</b></span><span>색 <b>" + f.luckyColor + "</b></span><span>숫자 <b>" + f.lucky.join("·") + "</b></span></div>" +
      "</div>";
  }

  function bindSaveButtons() {
    $$("[data-save]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var id = btn.getAttribute("data-save");
        var combo;
        if (id.charAt(0) === "f") combo = state.rec.free;
        else combo = state.rec.combos[parseInt(id.slice(1), 10)];
        if (saveCombo(combo)) {
          btn.classList.add("saved");
          btn.textContent = "저장됨";
        }
      });
    });
  }


  /* ───── 이번 주 내 복채 5조합 (복채 패스 이상 자동 발급) ───── */
  function nextDrawDate(now) {
    var d = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    var add = (6 - d.getDay() + 7) % 7;                 // 이번 주 토요일까지 남은 날
    if (add === 0 && now.getHours() >= 20) add = 7;      // 토요일 20시 추첨 이후면 다음 주
    d.setDate(d.getDate() + add);
    return d;
  }

  /* 저장·표시가 같은 "목표 회차"를 쓰도록 한 곳에서 계산합니다.
     기준: 그 주 토요일 20:00 이전이면 그 주 회차, 20:00 이후(추첨이 끝난 뒤)면 다음 주 회차.
     회차는 lotto.json의 추첨일로 찾고, 아직 결과가 없는 회차는 최근 발표 회차에서 주 단위로 셉니다.
     (저장 시각을 넣어 부르면 그 시점에 저장했어야 할 회차를 그대로 돌려줍니다 — 기존 저장분 마이그레이션용) */
  function targetDrawFor(at) {
    var now = at || new Date();
    var target = nextDrawDate(now);
    var key = todayKey(target);
    var draws = (state.data && state.data.draws) || [];
    var latest = draws[0] || null;
    var found = null;
    for (var i = 0; i < draws.length; i++) {
      if (draws[i].date === key) { found = draws[i]; break; }
    }
    var round = 0;
    if (found) round = found.epsd;
    else if (latest) {
      var base = new Date(latest.date + "T00:00:00");
      round = latest.epsd + Math.round((target.getTime() - base.getTime()) / 604800000);
    }
    if (!(round > 0)) round = 0;
    return { round: round, date: target, key: key, draw: found, latest: latest };
  }

  function weekInfo() {
    var now = new Date();
    var t = targetDrawFor(now);
    var midnight = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    var dday = Math.round((t.date.getTime() - midnight.getTime()) / 86400000);
    return { round: t.round, date: t.date, key: t.key, dday: dday, latest: t.latest, draw: t.draw };
  }

  function weekOwner() {
    var M = window.Membership;
    var u = M && M.user ? M.user() : null;
    return u && u.email ? u.email : "guest";
  }

  /* 회차별로 한 번 만든 조합을 그대로 보관합니다 (같은 주에는 같은 조합 · 사주를 바꾸면 새로 발급) */
  function weekRecord() {
    if (!state.birth || !state.analysis) return null;
    var info = weekInfo();
    if (!info.round) return null;
    var bag = load(LS.weekly, {}) || {};
    var ownerBag = bag[weekOwner()] || {};
    var wkKey = state.birth.key + "|weekly";   /* 일일 황금 5조합과 겹치지 않는 주간 전용 씨앗 */
    var rec = ownerBag[info.round];
    if (rec && rec.birthKey === wkKey && rec.combos && rec.combos.length === 5) return rec;

    var seedDate = new Date(info.date.getTime());
    seedDate.setHours(12, 0, 0, 0);
    var gen = Saju.recommend(state.analysis, wkKey, seedDate, (state.data && state.data.draws) || []);
    rec = {
      round: info.round,
      date: info.key,
      birthKey: wkKey,
      combos: gen.combos.slice(0, 5).map(function (c) {
        return { id: c.id, title: c.title, nums: c.nums, tags: c.tags, q: c.q, desc: c.desc };
      }),
      issuedAt: new Date().toISOString()
    };
    ownerBag[info.round] = rec;
    /* 최근 20회차만 남깁니다 */
    Object.keys(ownerBag).map(Number).sort(function (a, b) { return b - a; })
      .slice(20).forEach(function (r) { delete ownerBag[r]; });
    bag[weekOwner()] = ownerBag;
    store(LS.weekly, bag);
    return rec;
  }

  function weekCard(combo, i) {
    var q = combo.q || Saju.quality(combo.nums);
    var reasons = Saju.reasonLines(combo, state.analysis);
    return '<div class="combo gold week-combo">' +
      '<div class="combo-head">' +
        '<span class="idx">' + (i + 1) + "호</span>" +
        '<span class="name">' + combo.title + "</span>" +
        '<span class="save"><button type="button" class="icon-btn" data-week="' + i + '">저장</button></span>' +
      "</div>" +
      '<div class="balls">' + balls(combo.nums) + "</div>" +
      '<div class="combo-meta"><span>합계 <b>' + q.sum + "</b></span><span>홀:짝 <b>" + q.odd + ":" + q.even + "</b></span><span>구간 <b>" + q.bands + "/5</b></span></div>" +
      '<details class="why"><summary>왜 이 번호일까?</summary><ul>' +
        reasons.map(function (r) { return "<li><b>" + pad(r.n) + "</b> — " + r.text + "</li>"; }).join("") +
      "</ul><p class='hint' style='margin-top:6px'>" + (combo.desc || "") + "</p></details>" +
      "</div>";
  }

  function bindWeek(root) {
    $$("[data-week]", root).forEach(function (btn) {
      if (btn._weekBound) return;
      btn._weekBound = true;
      btn.addEventListener("click", function () {
        var rec = weekRecord();
        if (!rec) return;
        var i = parseInt(btn.getAttribute("data-week"), 10);
        var c = rec.combos[i];
        if (c && saveCombo({ nums: c.nums.slice(), title: "이번 주 복채 " + (i + 1) + "호" })) {
          btn.classList.add("saved");
          btn.textContent = "저장됨";
        }
      });
    });
    var toSaju = $("[data-week-saju]", root);
    if (toSaju) toSaju.addEventListener("click", function () {
      var el = $("#saju");
      if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
    });
    var toTen = $("[data-week-ten]", root);
    if (toTen) toTen.addEventListener("click", function () {
      var el = $("#tencombos");
      if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
    });
  }

  function renderWeekly() {
    var body = $("#weeklyBody");
    if (!body) return;
    var M = window.Membership;
    var paid = !!(M && M.has("weekly5"));
    var t = M ? M.tier() : "free";
    var info = weekInfo();
    var tag = $("#weeklyRound");
    if (tag) tag.textContent = paid ? ((M && M.TIER_NAME && M.TIER_NAME[t]) || "복채 패스") : "복채 패스";

    if (!paid) {
      body.innerHTML =
        '<div class="lock-soft">' +
          '<div class="lock-ico" aria-hidden="true">🧧</div>' +
          "<h3>복채 패스 회원 전용</h3>" +
          "<p>월 6,900원 <b>복채 패스</b>부터 매주 토요일 추첨 회차 기준 <b>복채 5조합</b>이 자동으로 발급됩니다. 회차별 보관함에 그대로 남아 다음 주에도 다시 열어 볼 수 있습니다.</p>" +
          '<div class="ghost-row">' + new Array(7).join('<span class="ball small ghost">?</span>') + "</div>" +
          '<button type="button" class="btn btn-gold" data-open-plans style="margin-top:12px">복채 패스 보고 열기</button>' +
          '<p class="tiny">이용권 코드를 등록하면 이번 주 복채 5조합이 바로 발급됩니다.</p>' +
        "</div>";
      return;
    }

    if (!state.birth) {
      body.innerHTML =
        '<div class="lock-soft">' +
          '<div class="lock-ico" aria-hidden="true">🀄</div>' +
          "<h3>사주를 먼저 입력해 주세요</h3>" +
          "<p>생년월일을 넣으면 이번 주 " + (info.round ? info.round + "회" : "") + " 추첨용 복채 5조합을 내 사주·오행으로 만들어 드립니다.</p>" +
          '<button type="button" class="btn btn-ghost" data-week-saju>내 사주 입력하러 가기</button>' +
        "</div>";
      bindWeek(body);
      return;
    }

    var rec = weekRecord();
    if (!rec) { body.innerHTML = '<div class="empty">이번 주 조합을 만들지 못했습니다. 잠시 후 다시 시도해 주세요.</div>'; return; }

    var when = info.date.getFullYear() + ". " + (info.date.getMonth() + 1) + ". " + info.date.getDate() + ". 토요일 추첨";
    var dd = info.dday <= 0 ? "오늘 추첨" : "D-" + info.dday;
    var issued = new Date(rec.issuedAt);
    var issuedTxt = issued.getFullYear() + ". " + pad(issued.getMonth() + 1) + ". " + pad(issued.getDate()) + " 발급";

    body.innerHTML =
      '<div class="week-top">' +
        '<div class="week-round"><b>' + rec.round + "회</b><span>" + when + " · " + dd + "</span></div>" +
        '<span class="week-badge">매주 자동 발급</span>' +
      "</div>" +
      '<p class="hint" style="margin:0 0 10px">내 사주·오행과 최근 회차 통계로 <b>이번 회차용</b>으로 만든 복채 5조합입니다. 회차마다 고정 보관되어 다시 열어도 같은 조합이 나옵니다.</p>' +
      '<div class="week-list">' + rec.combos.map(function (c, i) { return weekCard(c, i); }).join("") + "</div>" +
      '<p class="week-note">' + issuedTxt + " · 저장한 조합은 추첨 후 자동으로 대조합니다. 당첨을 보장하지 않습니다.</p>" +
      (t === "vip"
        ? '<div class="week-vip"><b>황금 사주 패스</b>는 이번 주 <b>정밀 10조합</b>(고정수·제외수 필터)도 매주 열립니다.<button type="button" class="btn btn-ghost" data-week-ten>이번 주 정밀 10조합 보기</button></div>'
        : "");
    bindWeek(body);
  }

  /* ───── 최신 회차 ───── */
  function renderLatest() {
    var d = state.data;
    var latest = d.draws[0];
    if (!latest) { $("#latestDraw").innerHTML = '<div class="empty">회차 정보가 없습니다.</div>'; return; }
    $("#latestDraw").innerHTML =
      '<div class="draw-head"><div class="epsd">' + latest.epsd + '회<small>당첨번호</small></div><div class="date">' + latest.date.replace(/-/g, ".") + "</div></div>" +
      '<div class="balls draw-balls">' + balls(latest.n, { bonus: latest.b }) + "</div>" +
      '<div class="prize"><div><span>1등 당첨금</span><b>' + won(latest.p1) + "</b></div>" +
      "<div><span>1등 당첨자</span><b>" + (latest.w1 ? latest.w1 + "명" : "집계 전") + "</b></div></div>";

    $("#pastList").innerHTML = d.draws.slice(1, 11).map(function (r) {
      return '<div class="past-row"><span class="r">' + r.epsd + "회</span><span class='b'>" + r.n.map(pad).join(" · ") + '</span><span class="bb">+' + pad(r.b) + "</span></div>";
    }).join("");

    var upd = d.updatedAt ? new Date(d.updatedAt) : null;
    $("#dataMeta").textContent = "출처: " + (d.source || "동행복권") + " · 최근 " + d.draws.length + "회" + (upd ? " · 갱신 " + upd.getFullYear() + "." + pad(upd.getMonth() + 1) + "." + pad(upd.getDate()) : "") + " · 매주 토요일 자동 갱신";
  }

  /* ───── 저장한 번호 ───── */
  function latestDraw() {
    return (state.data && state.data.draws && state.data.draws[0]) || null;
  }
  function drawDateText(draw) { return draw.date.replace(/-/g, "."); }
  /* "12.12" — 좁은 배지·토스트에 쓰는 짧은 날짜 */
  function shortDate(key) {
    var p = String(key || "").split("-");
    return p.length === 3 ? p[1] + "." + p[2] : "";
  }

  /* 회차 하나의 결과 — state.data.draws에서 그 회차만 찾습니다 (없으면 아직 결과가 없음) */
  function drawByRound(round) {
    var draws = (state.data && state.data.draws) || [];
    if (!round) return null;
    for (var i = 0; i < draws.length; i++) if (draws[i].epsd === round) return draws[i];
    return null;
  }
  /* 회차의 추첨일 — 결과가 아직 없으면 최근 발표 회차에서 주 단위로 세어 구합니다 */
  function roundDateKey(round, draw) {
    if (draw) return draw.date;
    var latest = latestDraw();
    if (!latest || !round) return "";
    var d = new Date(latest.date + "T00:00:00");
    d.setDate(d.getDate() + (round - latest.epsd) * 7);
    return todayKey(d);
  }
  /* 저장 항목의 목표 회차 — 저장할 때 기록해 둔 값을 씁니다.
     기록이 없는 예전 항목은 저장 시각으로 계산합니다(migrateSaved가 저장소에 되씁니다). */
  function roundOf(item) {
    var r = Number(item && item.targetRound);
    if (r > 0 && r === Math.floor(r)) return r;
    return targetRoundFromAt(item && item.at);
  }
  function targetRoundFromAt(at) {
    var d = at ? new Date(at) : null;
    var latest = latestDraw();
    if (d && !isNaN(d.getTime())) {
      var t = targetDrawFor(d);
      if (t.round > 0) return t.round;
    }
    /* 저장 시각 정보가 깨진 항목 — 목표 회차를 알 수 없으므로 다음 회차로 보수 처리합니다 */
    return (latest ? latest.epsd : 0) + 1;
  }
  /* targetRound가 없는 기존 저장분에 목표 회차를 채우고 localStorage에 되써서 이후 고정합니다 */
  function migrateSaved() {
    var changed = false;
    (state.saved || []).forEach(function (s) {
      var r = Number(s.targetRound);
      if (r > 0 && r === Math.floor(r)) return;
      s.targetRound = targetRoundFromAt(s.at);
      changed = true;
    });
    if (changed) store(LS.saved, state.saved);
    return changed;
  }

  /* 목표 회차 "이후"에 추첨된 회차만 훑습니다 — 목표 회차 이전 회차와의 우연 일치를
     '지난 회차 당첨'으로 보여 주면 같은 혼란이 생깁니다.
     목표 회차 결과가 아직 없으면 이후 회차도 없으므로 아무 배지도 뜨지 않습니다. */
  function bestRankAfter(item, round) {
    if (!round) return null;
    var best = null;
    ((state.data && state.data.draws) || []).forEach(function (draw) {
      if (!(draw.epsd > round)) return;
      var r = Saju.winRank(item.nums, draw);
      if (r && r.rank > 0 && (!best || r.rank < best.rank)) best = Object.assign({}, r, { epsd: draw.epsd });
    });
    return best;
  }

  /* 지금 저장하면 어느 회차와 대조되는지 — "1254회(12.12 추첨)" */
  function nowTargetText() {
    var t = targetDrawFor(new Date());
    if (!t.round) return "다음 추첨 회차";
    var sd = shortDate(roundDateKey(t.round, t.draw));
    return t.round + "회" + (sd ? "(" + sd + " 추첨)" : "");
  }

  /* 요약 헤더 — 최근 발표 회차의 당첨번호 6개 + 보너스 공 7개를 보여 주되,
     대조 기준은 항목마다의 목표 회차임을 분명히 적습니다 */
  function checkSummaryHtml(draw) {
    return '<div class="cs-top">' +
        '<span class="cs-round">최근 발표 <b>' + draw.epsd + '회</b></span>' +
        '<span class="cs-date">' + drawDateText(draw) + ' 추첨</span>' +
      '</div>' +
      '<div class="cs-balls">' + draw.n.map(function (n, i) { return lottoBall(n, true, { delay: i * 30 }); }).join("") +
        '<span class="lplus">+</span>' + lottoBall(draw.b, true, { bonus: true, delay: 180 }) + '</div>' +
      '<p class="cs-note">저장한 번호는 <b>저장할 때의 다음 추첨 회차</b>와 대조합니다. 지금 저장하면 <b>' + nowTargetText() + '</b> 결과와 대조되고, 그 회차 결과가 나오면 자동으로 바뀝니다.</p>';
  }

  function renderSaved() {
    $("#savedCount").textContent = state.saved.length + "조합";
    var ref = latestDraw();
    var sum = $("#checkSummary");
    if (!state.saved.length) {
      $("#savedList").innerHTML = '<div class="empty">마음에 드는 조합을 저장해 보세요. 저장한 번호는 저장할 때의 다음 추첨 회차와 대조합니다. 지금 저장하면 ' + nowTargetText() + ' 결과와 대조됩니다.</div>';
      if (sum) { sum.hidden = true; sum.innerHTML = ""; }
      return;
    }
    if (sum) {
      if (ref) { sum.innerHTML = checkSummaryHtml(ref); sum.hidden = false; }
      else { sum.hidden = true; sum.innerHTML = ""; }
    }
    $("#savedList").innerHTML = state.saved.map(function (s) {
      var round = roundOf(s);
      var draw = drawByRound(round);       /* 이 항목이 대조할 회차의 결과 (없으면 결과 대기) */
      var dt = new Date(s.at);
      var when = isNaN(dt.getTime()) ? "" : pad(dt.getMonth() + 1) + "." + pad(dt.getDate());
      var badge, bonus = "", past = "";
      var hits = null;                     /* 당첨 표시를 입힐 회차 — 결과가 없으면 null */
      if (!draw) {
        /* 그 회차 결과가 아직 없음 — 공의 당첨 표시·보너스 배지·일치 개수를 모두 끕니다 */
        var sd = shortDate(roundDateKey(round, null));
        badge = '<span class="badge pending">결과 대기' + (sd ? " · " + sd + " 추첨" : "") + '</span>';
      } else {
        hits = draw;
        var r = Saju.winRank(s.nums, draw);
        if (r.rank > 0) badge = '<span class="badge win">' + r.label + " (" + r.hit + "개)</span>";
        else if (r.hit > 0) badge = '<span class="badge near">' + r.hit + "개 일치</span>";
        else badge = '<span class="badge">낙첨 (0개)</span>';
        if (s.nums.indexOf(draw.b) >= 0) bonus = '<span class="badge bonusb">보너스 ' + pad(draw.b) + '</span>';
        /* 목표 회차 이후 회차에서 당첨된 적이 있으면 함께 남겨 둡니다 */
        var hist = bestRankAfter(s, round);
        if (hist) past = '<span class="badge past-win">' + hist.epsd + "회 " + hist.label + "</span>";
      }
      var roundBadge = round ? '<span class="badge round">' + round + "회</span>" : "";
      return '<div class="saved-item">' +
        '<div class="row1"><span class="when">' + when + '</span>' + roundBadge + badge + bonus + past +
          '<button class="del" data-del="' + s.id + '" aria-label="삭제">×</button></div>' +
        '<div class="nums">' + s.nums.map(function (n) {
          return lottoBall(n, !!(hits && hits.n.indexOf(n) >= 0), { bonus: !!(hits && n === hits.b) });
        }).join("") + '</div>' +
        '</div>';
    }).join("");
    $$("[data-del]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var id = btn.getAttribute("data-del");
        state.saved = state.saved.filter(function (s) { return s.id !== id; });
        store(LS.saved, state.saved);
        renderSaved();
        toast("삭제했습니다");
      });
    });
  }

  /* ───── 보상형 광고(모의) ───── */
  var adTimer = null;
  var AD_TXT = {
    title: "잠시 후 열립니다",
    desc: "짧은 광고가 끝나면 오늘의 황금 5조합과 사주 리포트가 열립니다.",
    doneTitle: "열렸습니다",
    doneDesc: "오늘의 황금 5조합과 상세 사주 리포트가 열렸습니다.",
    doneBtn: "5조합 · 리포트 열기"
  };
  function adText() {
    if (playFreeMode()) {
      return {
        title: "잠시 후 열립니다",
        desc: "무료로 이용 중이에요 · 짧은 광고가 끝나면 오늘의 5조합과 사주 리포트가 열립니다.",
        doneTitle: "열렸습니다",
        doneDesc: "오늘의 황금 5조합과 상세 사주 리포트가 열렸습니다.",
        doneBtn: "5조합 · 리포트 열기"
      };
    }
    return AD_TXT;
  }
  function openAd() {
    var modal = $("#adModal");
    var T = adText();
    modal.classList.add("show");
    $("#adTitle").textContent = T.title;
    $("#adDesc").textContent = T.desc;
    var sec = 3, total = 3;
    $("#adSec").textContent = sec;
    $("#adDone").disabled = true;
    $("#adDone").textContent = "준비 중…";
    var arc = $("#adArc");
    arc.setAttribute("stroke-dashoffset", "0");
    clearInterval(adTimer);
    adTimer = setInterval(function () {
      sec -= 1;
      arc.style.transition = "stroke-dashoffset 1s linear";
      arc.setAttribute("stroke-dashoffset", String(258 * (1 - sec / total)));
      if (sec <= 0) {
        clearInterval(adTimer);
        $("#adDone").disabled = false;
        $("#adDone").textContent = T.doneBtn;
        $("#adSec").textContent = "✓";
        $("#adTitle").textContent = T.doneTitle;
        $("#adDesc").textContent = T.doneDesc;
      } else {
        $("#adSec").textContent = sec;
      }
    }, 1000);
  }
  function closeAd() {
    clearInterval(adTimer);
    $("#adModal").classList.remove("show");
    $("#adTitle").textContent = AD_TXT.title;
    $("#adDesc").textContent = AD_TXT.desc;
  }  function unlock() {
    state.unlocked = true;
    store(LS.unlock, { date: state.todayKey });
    renderNumbers();
    document.dispatchEvent(new CustomEvent("unmyeong:unlocked"));
    toast("5조합과 리포트가 열렸습니다");
    var el = $("#numbers");
    if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  /* ───── 초기화 ───── */
  function initHourSelect() {
    var sel = $("#birthHour");
    var ranges = ["23:30~01:29", "01:30~03:29", "03:30~05:29", "05:30~07:29", "07:30~09:29", "09:30~11:29", "11:30~13:29", "13:30~15:29", "15:30~17:29", "17:30~19:29", "19:30~21:29", "21:30~23:29"];
    var html = '<option value="">모름</option>';
    Saju.HOUR_LABEL.forEach(function (h, i) {
      html += '<option value="' + (i * 2) + '">' + h + " (" + ranges[i] + ")</option>";
    });
    sel.innerHTML = html;
  }

  function readForm() {
    var dateVal = $("#birthDate").value;
    if (!dateVal) { toast("생년월일을 선택해 주세요"); return; }
    var parts = dateVal.split("-").map(Number);
    var cal = $(".seg button.on").getAttribute("data-cal");
    var leap = cal === "lunar" && $("#leapChk") && $("#leapChk").checked;
    var hourVal = $("#birthHour").value;
    var hour = hourVal === "" ? null : parseInt(hourVal, 10);
    var birth = buildBirth(cal, parts[0], parts[1], parts[2], leap, hour);
    if (!birth) { toast("음력 날짜를 확인해 주세요 (윤달 여부 포함)"); return; }

    state.birth = birth;
    state.saju = birth.pillars;
    state.analysis = Saju.analyze(birth.pillars);
    store(LS.saju, {
      cal: cal, y: parts[0], m: parts[1], d: parts[2], leap: leap, hour: hour
    });
    renderSaju();
    renderToday();
    renderNumbers();
    if (window.Premium) window.Premium.render();
    $("#sajuResult").scrollIntoView({ behavior: "smooth", block: "center" });
    document.dispatchEvent(new CustomEvent("unmyeong:saju"));
  }

  function restoreSaju(saved) {
    if (!saved) return;
    var birth = buildBirth(saved.cal, saved.y, saved.m, saved.d, saved.leap, saved.hour);
    if (!birth) return;
    state.birth = birth;
    state.saju = birth.pillars;
    state.analysis = Saju.analyze(birth.pillars);
    $("#birthDate").value = saved.y + "-" + pad(saved.m) + "-" + pad(saved.d);
    $("#birthHour").value = saved.hour === null ? "" : String(saved.hour);
    if (saved.cal === "lunar") {
      $$(".seg button").forEach(function (b) { b.classList.toggle("on", b.getAttribute("data-cal") === "lunar"); });
      if ($("#leapChk")) $("#leapChk").checked = !!saved.leap;
    }
  }

  function bind() {
    $$(".seg button").forEach(function (btn) {
      btn.addEventListener("click", function () {
        $$(".seg button").forEach(function (b) { b.classList.remove("on"); });
        btn.classList.add("on");
        var lunar = btn.getAttribute("data-cal") === "lunar";
        $("#leapRow").hidden = !lunar;
        $("#calHint").textContent = lunar ? "음력으로 입력합니다. 윤달생이면 ‘윤달’에 체크하세요." : "양력(현재 달력) 기준으로 입력합니다.";
      });
    });

    $("#sajuForm").addEventListener("submit", function (e) {
      e.preventDefault();
      readForm();
    });

    $("#sajuEdit").addEventListener("click", function () {
      $("#sajuForm").hidden = false;
      $("#sajuResult").hidden = true;
      $("#sajuForm").scrollIntoView({ behavior: "smooth", block: "center" });
    });

    $("#unlockBtn").addEventListener("click", openAd);
    $("#adDone").addEventListener("click", function () {
      closeAd();
      unlock();
    });
    $("#adCancel").addEventListener("click", closeAd);
    $("#adModal").addEventListener("click", function (e) {
      if (e.target === $("#adModal")) closeAd();
    });

    /* 당첨 확인 — 항목마다의 목표 회차 결과로 집계합니다.
       결과가 나온 항목이 없으면 "아직 결과가 없습니다"로만 알리고 낙첨을 단정하지 않습니다. */
    $("#checkBtn").addEventListener("click", function () {
      if (!state.saved.length) { toast("먼저 번호를 저장해 주세요"); return; }
      renderSaved();
      var settled = {}, pending = {};
      state.saved.forEach(function (s) {
        var round = roundOf(s);
        if (!round) return;
        var draw = drawByRound(round);
        if (!draw) { pending[round] = (pending[round] || 0) + 1; return; }
        var g = settled[round] || (settled[round] = { best: 0, winners: 0 });
        var r = Saju.winRank(s.nums, draw);
        if (r.rank > 0) g.winners += 1;
        if (r.hit > g.best) g.best = r.hit;
      });
      var sRounds = Object.keys(settled).map(Number).sort(function (a, b) { return b - a; });
      var pRounds = Object.keys(pending).map(Number).sort(function (a, b) { return a - b; });
      var pCnt = pRounds.reduce(function (n, r) { return n + pending[r]; }, 0);
      if (!sRounds.length) {
        var pWhat = pRounds.length
          ? pRounds.map(function (r) { var sd = shortDate(roundDateKey(r, null)); return r + "회" + (sd ? "(" + sd + ")" : ""); }).join("·") + " 결과"
          : "다음 추첨 회차 결과";
        toast("아직 결과가 없습니다 · 저장한 번호는 " + pWhat + "와 대조됩니다");
        return;
      }
      var best = 0, winners = 0;
      sRounds.forEach(function (r) {
        if (settled[r].best > best) best = settled[r].best;
        winners += settled[r].winners;
      });
      var rTxt = sRounds.length === 1 ? sRounds[0] + "회" : sRounds[sRounds.length - 1] + "~" + sRounds[0] + "회";
      toast(rTxt + " 결과 · 최고 " + best + "개 일치" + (winners ? " · " + winners + "조합 당첨" : " · 낙첨") +
        (pRounds.length ? " · " + pRounds.join("·") + "회 대기 " + pCnt + "조합" : ""));
      var sum = $("#checkSummary");
      if (sum && sum.hidden === false && sum.scrollIntoView) sum.scrollIntoView({ behavior: "smooth", block: "center" });
    });

    $("#clearBtn").addEventListener("click", function () {
      if (!state.saved.length) { toast("저장한 번호가 없습니다"); return; }
      if (!confirm("저장한 번호를 모두 지울까요?")) return;
      state.saved = [];
      store(LS.saved, state.saved);
      renderSaved();
      toast("모두 삭제했습니다");
    });

    $("#adClose").addEventListener("click", function () {
      $("#adbar").style.display = "none";
      try { sessionStorage.setItem(LS.adbar, "1"); } catch (e) {}
    });

    bindNav();
  }

  function loadData() {
    return fetch("lotto.json", { cache: "no-cache" })
      .then(function (r) { if (!r.ok) throw new Error("HTTP " + r.status); return r.json(); })
      .then(function (d) {
        if (!d || !d.draws || !d.draws.length) throw new Error("empty");
        state.data = d;
      })
      .catch(function () {
        state.data = FALLBACK;
        $("#dataMeta").textContent = "출처: 내장 데이터 (동행복권 최근 회차) · 서버 데이터를 불러오지 못했습니다";
      });
  }

  /* ───── 등급(멤버십) 연동 ───── */
  function renderTierUI() {
    var paid = !!(window.Membership && window.Membership.has("noAds"));
    var bar = $("#adbar");
    if (bar) {
      if (PLAY) {
        var slot = $(".ad-slot", bar);
        if (slot) slot.textContent = playFreeMode()
          ? "복채로또 · 이번 주 복채 5조합 무료 공개 · 2027 총운 전체 열림"
          : "복채로또 · 매주 토요일 복채 5조합 · 2027 신년 총운세";
      }
      if (paid) {
        bar.style.display = "none";
      } else {
        var closed = false;
        try { closed = sessionStorage.getItem(LS.adbar) === "1"; } catch (e) {}
        bar.style.display = closed ? "none" : "";
      }
    }
    document.body.classList.toggle("vip-theme", !!(window.Membership && window.Membership.has("vipTheme")));
  }

  /* 플레이스토어 무료·광고형 화면 적용 — 결제를 안내하는 문구를 광고 톤으로 바꿉니다 */
  function applyPlayUi() {
    /* 하단 내비: '멤버십' → '심층' (요금제 대신 심층 콘텐츠 모음) */
    var navM = $("#navMembership");
    if (navM) {
      Array.prototype.slice.call(navM.childNodes).forEach(function (n) {
        if (n.nodeType === 3 && n.textContent.trim()) n.textContent = " 심층 ";
      });
    }
    /* 멤버십 화면 기본 탭: 요금제 대신 '정밀 10조합' (탭 리스너가 붙은 뒤 실행) */
    var ten = $('[data-tabgroup="membership"] [data-tab="ten"]');
    if (ten) setTimeout(function () { ten.click(); }, 0);
    /* 개인정보처리방침도 같은 채널로 엽니다 */
    var pl = $("#privacyLink");
    if (pl) pl.setAttribute("href", "./privacy.html?channel=play");
    /* 오늘의 5조합 잠금 문구 — 결제 유도 대신 광고 톤으로 */
    var tenTitle = $("#ten-title");
    if (tenTitle) tenTitle.textContent = "이번 주 정밀 10조합";
    var lock = $("#comboLock");
    if (lock) {
      lock.innerHTML =
        '<div class="pouch" aria-hidden="true">🧧</div>' +
        '<h3>오늘의 황금 5조합 + 상세 사주 리포트</h3>' +
        '<p>짧은 광고를 보면 오늘의 다섯 조합과 사주 풀이가 열립니다.<br />무료로 이용 중이에요.</p>' +
        '<button type="button" class="btn btn-gold" id="unlockBtn">5조합 보기 <small>무료</small></button>' +
        '<p class="tiny">광고는 3초 카운트다운으로 재생됩니다 · 하루 1회</p>';
    }
    /* 광고 대기 모달 문구 */
    var adTitle = $("#adTitle"), adDesc = $("#adDesc");
    if (adTitle) adTitle.textContent = AD_TXT.title;
    if (adDesc) adDesc.textContent = AD_TXT.desc;
  }

  document.addEventListener("unmyeong:tier", function () {
    renderTierUI();
    renderNumbers();
    renderWeekly();
    renderSaved();
    if (window.Premium) window.Premium.render();
  });

  document.addEventListener("unmyeong:savecombo", function (e) {
    var d = e.detail || {};
    if (d.nums && d.nums.length === 6) saveCombo({ nums: d.nums.slice(), title: d.title || "VIP 10조합" });
  });

  /* 다른 스크립트(멤버십·프리미엄)가 사주 결과를 읽을 수 있게 노출 */
  window.Unmyeong = {
    analysis: function () { return state.analysis; },
    draws: function () { return (state.data && state.data.draws) || []; },
    birthKey: function () { return state.birth ? state.birth.key : ""; },
    birth: function () { return state.birth; },
    fortune: function () { return state.f || null; }
  };

  /* 다른 스크립트(VIP 10조합 등)가 이번 주 회차를 같은 씨앗으로 쓸 수 있게 노출 */
  window.Weekly = {
    info: function () { var i = weekInfo(); return { round: i.round, date: i.key, dday: i.dday }; },
    roundKey: function () { return weekInfo().key; },
    current: function () { return (window.Membership && window.Membership.has("weekly5")) ? weekRecord() : null; },
    render: renderWeekly
  };

  document.addEventListener("DOMContentLoaded", function () {
    state.todayKey = todayKey();
    initHourSelect();

    state.saved = load(LS.saved, []) || [];
    var savedSaju = load(LS.saju, null);
    var unlockRec = load(LS.unlock, null);
    state.unlocked = !!(unlockRec && unlockRec.date === state.todayKey);

    if (savedSaju) restoreSaju(savedSaju);

    renderToday();
    renderSaju();
    renderSaved();
    renderLatest();
    renderNumbers();
    if (PLAY) {
      applyPlayChannel();
      if (playFreeMode()) applyPlayUi();
    }
    bind();

    /* 첫 화면: 주소에 섹션 해시가 있으면 그 화면을, 없으면 오늘의 기운 */
    showPanel("today", { scroll: false });
    if (location.hash) goHash();

    try {
      if (sessionStorage.getItem(LS.adbar) === "1") $("#adbar").style.display = "none";
    } catch (e) {}

    renderTierUI();
    if (window.Premium) window.Premium.render();

    loadData().then(function () {
      /* 회차 데이터를 받은 뒤 예전 저장분(targetRound 없음)에 목표 회차를 채워 고정합니다 */
      migrateSaved();
      renderLatest();
      renderNumbers();
      renderSaved();
      if (window.Premium) window.Premium.render();
    });

    if ("serviceWorker" in navigator && location.protocol.indexOf("http") === 0) {
      navigator.serviceWorker.register("./sw.js").catch(function () {});
    }
  });
})();
