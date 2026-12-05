/*! mudang.js — 복채로또 '신비로운 1:1 무당 점사 상담소' v2.1
 *  · 질문 열 가지를 늘어놓던 목록을 걷어 내고, 직접 쓰는 1:1 채팅창(최대 열 번)으로 바꿨습니다.
 *  · [🔔 물어보기]를 누르면 실제 놋방울 녹음(assets/mudang-bell.wav)이 딸랑~ 딸랑~ 딸랑~ 울리고,
 *    적은 말에서 의도와 핵심 단어를 읽어 사주·내년 흐름·오늘 기운을 얹은 답을
 *    한자·전문 용어 없이 쉬운 말로 풀어 줍니다.
 */
(function (global) {
  "use strict";

  var S = global.Saju;
  var LS_CAST = "bokchae.mudang.cast.v1";
  var LS_GENDER = "unmyeong.gender.v1";     /* 앱이 저장한 이용자 성별 */
  var LS_SOUND = "bokchae.mudang.sound.v1"; /* 방울소리 켜기/끄기 */
  var LS_CHAT = "bokchae.mudang.chat.v1";   /* 오늘의 물음 수·대화 내역 */
  var MAX_Q = 10;

  var CAST_INFO = {
    male: {
      name: "청운", role: "박수 · 청운", tag: "1:1 점사",
      alt: "은빛 방울을 든 박수 청운",
      img: "assets/mudang-male.webp",
      boot: "…허. 어서 앉게. 향이 그대를 기다리고 있었다.",
      hello: "무엇이든 물어보게. 오늘은 열 번까지 방울을 울려 주마. 묻는 말에 그대 사주와 오늘 기운을 얹어 답하지."
    },
    female: {
      name: "월하", role: "만신 · 월하", tag: "1:1 점사",
      alt: "은빛 방울과 염주를 든 만신 월하",
      img: "assets/mudang-female.webp",
      boot: "…어서 와. 방울이 울린 걸 보니, 오늘 볼 일이 있는 사람이네.",
      hello: "무엇이든 물어봐. 오늘은 열 번까지 방울을 울려 줄게. 네 사주와 오늘 기운을 얹어서 답할 테니까."
    }
  };

  var EH = { 목: "木", 화: "火", 토: "土", 금: "金", 수: "水" };
  /* 쉬운 말 — 한자·전문 용어 대신 일상어로 */
  var PLAIN = { 목: "나무", 화: "불", 토: "흙", 금: "쇠", 수: "물" };
  var COLOR = { 목: "청록색", 화: "붉은색", 토: "노란색", 금: "흰색·금색", 수: "검정·남색" };
  var DIR = { 목: "동쪽", 화: "남쪽", 토: "중앙·집 안", 금: "서쪽", 수: "북쪽" };
  var TIME = {
    목: "인시·묘시(03:30~07:30)", 화: "사시·오시(09:30~13:30)",
    토: "진시·미시·술시·축시", 금: "신시·유시(15:30~19:30)", 수: "자시·해시(21:30~01:30)"
  };
  var GEN = { 목: "화", 화: "토", 토: "금", 금: "수", 수: "목" };
  var CON = { 목: "토", 토: "수", 수: "화", 화: "금", 금: "목" };
  var GEN_BY = { 화: "목", 토: "화", 금: "토", 수: "금", 목: "수" };
  var CON_BY = { 토: "목", 수: "토", 화: "수", 금: "화", 목: "금" };
  var NUMS = { 수: [1, 6, 11, 16, 21], 화: [2, 7, 12, 17, 22], 목: [3, 8, 13, 18, 23], 금: [4, 9, 14, 19, 24], 토: [5, 10, 15, 20, 25] };
  var BODY = { 목: "간·담과 눈", 화: "심장·혈압·수면", 토: "위·소화·체중", 금: "폐·기관지·피부", 수: "신장·허리" };
  var TIP = {
    목: "눈을 자주 쉬게 하고, 옆구리를 펴는 스트레칭을 아침에 하라.",
    화: "카페인과 늦은 술을 줄이고, 잠드는 시각을 고정하라.",
    토: "저녁은 가볍게, 식사 시각은 하루도 어기지 마라.",
    금: "환기를 자주 하고, 목이 칼칼하면 그 자리에서 물을 마셔라.",
    수: "물을 챙겨 마시고, 허리와 무릎을 차게 두지 마라."
  };
  var PERSON_GI = {
    목: "말이 길고 시작만 하는 사람이다. 그 말에 휘둘리면 그대 일이 흩어진다.",
    화: "말이 빠르고 자존심이 센 사람이다. 그 사람 앞에서 그대 말이 커지면 진다.",
    토: "제자리만 지키며 남의 일을 재단하는 사람이다. 그 판에 끼면 시간만 잃는다.",
    금: "정확한 대신 날카로운 사람이다. 그 사람의 지적은 옳지만, 그 자리에서 받으면 상처만 남는다.",
    수: "말을 아끼고 속을 보이지 않는 사람이다. 그 침묵에 그대가 먼저 다 말하게 된다."
  };
  var PERSON_IN = {
    목: "새 일을 들고 온다.",
    화: "사람을 모아 온다.",
    토: "앉을 자리를 만들어 준다.",
    금: "뒤처리를 대신해 준다.",
    수: "정보를 들고 온다."
  };
  var REL_LINE = {
    receives: "오늘은 그대를 살리는 기운이 들어오는 날이다. 문은 한 번만 두드려라.",
    gives: "오늘은 그대 기운이 밖으로 새는 날이다. 남을 챙기다 내 몫을 놓치지 마라.",
    controls: "오늘은 그대가 재물을 쥐는 날이다. 다만 한 번에 크게 걸지는 마라.",
    controlled: "오늘은 기운이 그대를 누르는 날이다. 큰 결정과 큰 지출은 내일로 넘겨라.",
    same: "오늘은 그대 기운이 두 배가 되는 날이다. 고른 말이 그대로 이뤄진다.",
    neutral: "오늘은 잔잔한 날이다. 루틴을 지키는 것이 가장 좋은 점사다."
  };

  var NUDGE = "그대 생년월일이 아직 이 방에 없다. 넣어 주면 그대에게 맞는 기운과 내년 흐름을 얹어 다시 봐 주마.";

  var state = {
    cast: "male", typing: false, timer: null, seed: 1, inited: false,
    used: 0, log: [], dateKey: "", limitShown: false, pending: null
  };

  /* ───────── 유틸 ───────── */
  function $(s) { return document.querySelector(s); }
  function store(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  function load(k, d) { try { var r = localStorage.getItem(k); return r ? JSON.parse(r) : d; } catch (e) { return d; } }
  function el(e) { return e + "(" + (EH[e] || "") + ")"; }
  /* 오행 글자 뒤 조사 — 목·금은 받침이 있어 '이/을', 나머지는 '가/를' */
  function subj(e) { return el(e) + (e === "목" || e === "금" ? "이" : "가"); }
  function obj(e) { return el(e) + (e === "목" || e === "금" ? "을" : "를"); }
  function top(e) { return el(e) + (e === "목" || e === "금" ? "은" : "는"); }
  function mon(arr) {
    var ms = (arr || []).map(function (x) { return (x && x.m) ? x.m : x; }).filter(Boolean);
    return ms.map(function (m) { return m + "월"; }).join("·");
  }
  function firstMonth(arr) {
    var ms = (arr || []).map(function (x) { return (x && x.m) ? x.m : x; }).filter(Boolean);
    return ms.length ? ms[0] + "월" : "";
  }
  function reduced() { return !!(global.matchMedia && global.matchMedia("(prefers-reduced-motion: reduce)").matches); }
  function pick(arr, n) { return arr[Math.abs(n) % arr.length]; }
  function clean(s) { return String(s || "").replace(/\s+/g, " ").trim(); }
  function hash(s) {
    var h = 0, i;
    for (i = 0; i < s.length; i++) { h = ((h * 31) + s.charCodeAt(i)) & 0x7fffffff; }
    return h;
  }
  function escapeHtml(s) {
    return String(s == null ? "" : s).replace(/[&<>"]/g, function (ch) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[ch];
    });
  }
  function roleWhere(ny, role) {
    if (!ny || !ny.roles) return "";
    var s = ny.roles.stem === role, b = ny.roles.branch === role;
    if (s && b) return "천간과 지지 양쪽에서";
    if (s) return "천간에서";
    if (b) return "지지에서";
    return "";
  }
  /* '북쪽'처럼 이미 쪽으로 끝나는 방위에 '쪽'을 또 붙이지 않습니다 */
  function side(d) { return /(쪽|안)$/.test(String(d)) ? String(d) : String(d) + " 쪽"; }
  function dayKey() {
    var d = new Date();
    return d.getFullYear() + "-" + (d.getMonth() + 1) + "-" + d.getDate();
  }

  /* ───────── 오늘·사주 재료 ───────── */
  function ctx() {
    var birth = (global.Unmyeong && global.Unmyeong.birth) ? global.Unmyeong.birth() : null;
    var a = (global.Unmyeong && global.Unmyeong.analysis) ? global.Unmyeong.analysis() : null;
    var f = (global.Unmyeong && global.Unmyeong.fortune) ? global.Unmyeong.fortune() : null;
    var gender = load(LS_GENDER, "male") || "male";
    var ny = null;
    if (birth && birth.pillars && S && S.annual) {
      try { ny = S.annual(birth.pillars, gender, 2027); } catch (e) { ny = null; }
    }
    return { birth: birth, a: a, f: f, ny: ny, gender: gender };
  }

  /* ───────── 놋방울 소리 — 실제 방울 녹음(assets/mudang-bell.wav), 실패하면 합성음 ───────── */
  var BELL_SRC = "assets/mudang-bell.wav?v=41";
  var Bell = (function () {
    var AC = global.AudioContext || global.webkitAudioContext;
    var ac = null, master = null, verb = null;
    var enabled = load(LS_SOUND, true) !== false;

    function impulse(sec, decay) {
      var rate = ac.sampleRate, len = Math.max(1, Math.floor(rate * sec));
      var buf = ac.createBuffer(2, len, rate), ch, i;
      for (ch = 0; ch < 2; ch++) {
        var d = buf.getChannelData(ch);
        for (i = 0; i < len; i++) {
          d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, decay);
        }
      }
      return buf;
    }

    function ensure() {
      if (!AC) return false;
      if (!ac) {
        try { ac = new AC(); } catch (e) { ac = null; return false; }
        try {
          master = ac.createGain();
          master.gain.value = 0.72;
          master.connect(ac.destination);
        } catch (e) { ac = null; return false; }
        /* 짧은 합성 잔향 — 방울 여운이 방 안에 남는 느낌 */
        try {
          verb = ac.createConvolver();
          verb.buffer = impulse(0.85, 2.8);
          var wet = ac.createGain();
          wet.gain.value = 0.30;
          verb.connect(wet);
          wet.connect(master);
        } catch (e) { verb = null; }
      }
      /* iOS·삼성 인터넷은 사용자 제스처 안에서 resume 해야 소리가 납니다 */
      try { if (ac.state === "suspended" && ac.resume) ac.resume(); } catch (e) {}
      return true;
    }

    function noise(dur) {
      var n = Math.max(1, Math.floor(ac.sampleRate * dur));
      var b = ac.createBuffer(1, n, ac.sampleRate), d = b.getChannelData(0), i;
      for (i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n);
      return b;
    }

    /* 한 번의 '딸랑' — 정수비가 아닌 금속 배음 + 때리는 순간의 잡음 */
    function strike(t, amp, base, pan) {
      var out = ac.createGain();
      out.gain.value = 1;
      if (ac.createStereoPanner) {
        try {
          var p = ac.createStereoPanner();
          p.pan.value = pan || 0;
          out.connect(p);
          p.connect(master);
        } catch (e) { out.connect(master); }
      } else {
        out.connect(master);
      }
      if (verb) { try { out.connect(verb); } catch (e) {} }

      var PART = [[1, 1.00, 1.00], [1.98, 0.58, 0.78], [3.02, 0.36, 0.58],
                  [4.61, 0.20, 0.42], [6.83, 0.12, 0.30], [9.20, 0.06, 0.20]];
      var dur = 1.15;
      for (var i = 0; i < PART.length; i++) {
        var ratio = PART[i][0], pg = PART[i][1], pd = PART[i][2];
        var f0 = base * ratio;
        if (f0 > ac.sampleRate * 0.45) continue;
        var o = ac.createOscillator();
        o.type = "sine";
        try { o.detune.value = (i % 2 ? 4 : -3); } catch (e) {}
        o.frequency.setValueAtTime(f0, t);
        try {
          o.frequency.exponentialRampToValueAtTime(f0 * 0.992, t + dur * pd);
        } catch (e) {}
        var g = ac.createGain();
        var peak = Math.max(0.0002, amp * pg);
        g.gain.setValueAtTime(0.0001, t);
        g.gain.exponentialRampToValueAtTime(peak, t + 0.006);
        g.gain.exponentialRampToValueAtTime(0.0001, t + dur * pd);
        o.connect(g);
        g.connect(out);
        o.start(t);
        o.stop(t + dur * pd + 0.05);
      }

      /* 쇠를 때리는 순간의 '칙' — 아주 짧은 대역 잡음 */
      try {
        var src = ac.createBufferSource();
        src.buffer = noise(0.05);
        var bp = ac.createBiquadFilter();
        bp.type = "bandpass";
        bp.frequency.value = 4200;
        bp.Q.value = 0.9;
        var ng = ac.createGain();
        ng.gain.setValueAtTime(amp * 1.6, t);
        ng.gain.exponentialRampToValueAtTime(0.0001, t + 0.055);
        src.connect(bp);
        bp.connect(ng);
        ng.connect(out);
        src.start(t);
        src.stop(t + 0.06);
      } catch (e) {}
    }

    /* 음원이 없거나 막힐 때만 쓰는 합성 방울 */
    function synth() {
      if (!ensure()) return false;
      var t0 = ac.currentTime + 0.01;
      strike(t0, 0.12, 1480, -0.14);
      strike(t0 + 0.155, 0.105, 1565, 0.12);
      strike(t0 + 0.325, 0.09, 1415, 0.0);
      return true;
    }

    var el = null, elBroken = false;

    function ensureSample() {
      if (el || elBroken) return el;
      var A = global.Audio;
      if (!A) { elBroken = true; return null; }
      try {
        el = new A(BELL_SRC);
        el.preload = "auto";
        el.volume = 0.95;
        el.addEventListener("error", function () { elBroken = true; });
        try { el.load(); } catch (e) {}
      } catch (e) { el = null; elBroken = true; }
      return el;
    }

    function playSample() {
      var au = ensureSample();
      if (!au || elBroken) return false;
      try {
        au.currentTime = 0;
        var p = au.play();
        if (p && p.catch) p.catch(function () { synth(); });   /* 자동재생 차단·디코드 실패 → 합성음 */
        return true;
      } catch (e) { return false; }
    }

    function ring() {
      if (!enabled) return false;
      if (playSample()) return true;
      return synth();
    }

    return {
      ring: ring,
      unlock: function () { ensureSample(); return ensure(); },
      load: ensureSample,
      setOn: function (v) { enabled = !!v; store(LS_SOUND, enabled); return enabled; },
      isOn: function () { return enabled; }
    };
  })();

  /* ───────── 물음 읽기 — 주제·핵심 단어·의도 ───────── */
  var TOPICS = [
    { id: "lotto", name: "횡재", kw: ["로또", "복권", "당첨", "횡재", "추첨", "대박", "한방", "당첨번호", "로또번호"] },
    { id: "business", name: "사업", kw: ["사업", "장사", "가게", "창업", "매출", "판매", "스토어", "광고", "마케팅", "거래처", "도매", "입점", "쿠팡", "유튜브", "블로그", "부업", "쇼츠", "상품", "재고", "주문", "배송"] },
    { id: "work", name: "일·직장", kw: ["직장", "회사", "이직", "퇴사", "상사", "부장", "팀장", "동료", "면접", "승진", "연봉", "업무", "프로젝트", "출근", "야근", "직업", "알바", "구직", "사직", "인사"] },
    { id: "money", name: "재물", kw: ["재물", "돈", "금전", "수입", "월급", "벌이", "통장", "대출", "빚", "투자", "주식", "코인", "재테크", "카드값", "정산", "보증", "자금", "용돈", "지출", "저축", "목돈"] },
    { id: "exam", name: "시험·공부", kw: ["시험", "공부", "자격증", "수능", "입시", "합격", "성적", "학원", "토익", "고시", "논술"] },
    { id: "love", name: "인연", kw: ["연애", "애인", "남자친구", "여자친구", "썸", "고백", "이별", "재회", "인연", "결혼", "배우자", "남편", "아내", "와이프", "신랑", "소개팅", "맞선", "마음에 드는"] },
    { id: "family", name: "가족", kw: ["가족", "아들", "딸", "자녀", "아이", "부모", "어머니", "아버지", "엄마", "아빠", "형제", "자매", "며느리", "장모", "시어머니", "친정"] },
    { id: "health", name: "건강", kw: ["건강", "몸", "병원", "병", "아파", "수술", "검사", "혈압", "당뇨", "잠", "불면", "피로", "다이어트", "운동", "허리", "어깨", "소화", "위장", "기침", "면역"] },
    { id: "move", name: "이사·집", kw: ["이사", "이삿", "부동산", "전세", "월세", "매매", "청약", "집값", "사무실", "계약금", "집을", "집이", "방을"] },
    { id: "people", name: "인간관계", kw: ["인간관계", "친구", "사람", "구설", "오해", "관계", "모임", "동창", "이웃", "사귀", "말다툼", "갈등", "배신", "소문"] },
    { id: "travel", name: "여행·출장", kw: ["여행", "출장", "해외", "비행기", "휴가", "항공", "숙소", "이민", "유학"] },
    { id: "saju", name: "사주", kw: ["사주", "팔자", "오행", "용신", "일간", "운세", "신년", "2027", "정미년"] }
  ];

  var SMALLTALK = [
    { re: /(누구세요|누구야|누구냐|정체가|이름이 뭐|당신은 누구)/, free: true },
    { re: /(고마워|고맙|감사|thank)/i, free: true },
    { re: /^(안녕|하이|반가|여보세요|안뇽|hi|hello)/i, free: true }
  ];

  function parse(raw) {
    var s = clean(raw);
    var low = s.toLowerCase();
    var best = null;
    TOPICS.forEach(function (tp, ti) {
      var hits = [], score = 0, maxLen = 0;
      tp.kw.forEach(function (kw) {
        var at = low.indexOf(kw);
        if (at < 0) return;
        var len = kw.length;
        hits.push({ kw: kw, at: at, len: len });
        score += len >= 3 ? 3 : (len === 2 ? 2 : 1);
        if (len > maxLen) maxLen = len;
      });
      if (!score) return;
      var rank = maxLen * 100 + score;
      if (!best || rank > best.rank) {
        best = { id: tp.id, name: tp.name, rank: rank, hits: hits, score: score, order: ti };
      }
    });

    var kws = [];
    if (best) {
      best.hits.sort(function (x, y) { return (y.len - x.len) || (x.at - y.at); });
      best.hits.forEach(function (h) {
        if (kws.length < 4 && kws.indexOf(h.kw) < 0) kws.push(h.kw);
      });
    }

    return {
      raw: s,
      topic: best ? best.id : "general",
      topicName: best ? best.name : "그 물음",
      kws: kws,
      kw: kws.length ? kws[0] : "",
      intent: {
        when: /(언제|시기|몇 ?월|몇월|날짜|올해|내년|이번 ?주|이번 ?달|다음 ?달|요즘)/.test(s),
        yesno: /(될까|될까요|괜찮|해도|해야|할까|할까요|되나|가능|맞을까|좋을까|어때|어떨까|먹힐|통할|무리|괜찮을)/.test(s),
        amount: /(얼마|금액|규모|몇 ?개|몇개|몇 ?번|몇번|큰돈|목돈)/.test(s),
        who: /(누구|어떤 사람|어떤 인연|사람이 올|사람이 오)/.test(s),
        how: /(어떻게|방법|비책|대비|조언|팁|고칠|뚫|막을|이기는)/.test(s)
      },
      seed: hash(s)
    };
  }

  /* ───────── 쉬운 말 도우미 ───────── */
  function mtext(arr) {
    var ms = (arr || []).map(function (x) { return (x && x.m) ? x.m : x; }).filter(Boolean);
    if (!ms.length) return "";
    return ms.map(function (m) { return m + "월"; }).join(", ");
  }
  function yearWord() {
    var y = new Date().getFullYear();
    if (y === 2027) return "올해";
    if (y === 2026) return "내년";
    return "2027년";
  }
  function noSaju(m, name, tip, q) {
    return {
      t: "그대 생년월일이 아직 이 방에 없으니 " + name + "은 일반론으로만 말해 주마. " + tip + " " + NUDGE,
      q: q || "오늘 안에 끝낼 한 가지를 정하라. 그것이 그대 답이다."
    };
  }

  /* 1. 돈 */
  function bMoney(c, m) {
    var a = c.a, ny = c.ny, f = c.f;
    if (!a) return noSaju(m, "돈", "돈은 버는 재주보다 지키는 습관에서 갈린다. 오늘 새는 곳 하나만 막아도 다음 달이 달라진다.", "버는 것보다 지키는 것부터 시작하라.");
    var lack = a.lacking[0];
    var score = ny ? ny.domains[0].score : 60;
    var t = (score >= 72
      ? yearWord() + "에는 돈이 들어오는 문이 열린다. 다만 들어온 돈을 쥐는 습관이 먼저다. "
      : "지금은 버는 때가 아니라 지키는 때다. 새는 곳 하나만 막아도 그게 벌이가 된다. ");
    t += "그대는 " + PLAIN[lack] + " 기운이 얇아서 돈이 들어와도 손에서 잘 빠져나간다. ";
    if (ny) {
      var good = mtext(ny.good), bad = mtext(ny.caution);
      if (good) t += "돈이 크게 들어오는 때는 " + good + "이다. 그때 들어온 돈은 그달에 쓰지 말고 그대로 두어라. ";
      if (bad) t += bad + "은 나가는 돈이 많은 달이니 큰 지출과 보증은 그 앞달로 미뤄라. ";
      t += "돈을 불러오는 색은 " + COLOR[lack] + ", 방향은 " + DIR[lack] + "이다. 지갑 색부터 바꿔 보아라. ";
    }
    if (f) {
      t += "오늘 재물운은 " + f.wealth + "점, 돈이 저절로 붙는 날은 아니다. ";
      t += "그래도 " + f.luckyTime + "에 " + side(f.luckyDir) + " 자리에서 정산하면 흐름이 풀린다. ";
    }
    t += "하나만 지켜라. 들어온 돈의 셋 중 하나는 손대지 않는 통에 먼저 옮겨라. 그 한 칸이 통장을 바꾼다.";
    var q = (ny && mtext(ny.good))
      ? mtext(ny.good) + "에 들어온 돈은 쓰지 말고, " + (mtext(ny.caution) || "나가는 달") + "에 나갈 돈은 미뤄라."
      : "오늘은 벌지 말고, 새는 곳부터 막아라.";
    return { t: t, q: q };
  }

  /* 2. 로또·횡재 */
  function bLotto(c, m) {
    var a = c.a, ny = c.ny, f = c.f;
    var t = "오늘 로또는 재미로만 보아라. 크게 걸 날이 아니다. ";
    t += "그대는 한 방에 크게 터지는 쪽보다 작은 재물이 쌓이는 쪽이다. ";
    if (f) {
      t += "오늘 재물운은 " + f.wealth + "점이고, " + (REL_LINE[f.relation] || REL_LINE.neutral) + " ";
      t += "그래도 오늘 손에 붙는 수는 " + f.lucky.join(", ") + "이다. 한 장, 재미로만. ";
      t += "뽑는다면 " + f.luckyTime + "에 조용한 자리에서 골라라. ";
    }
    if (ny && mtext(ny.good)) {
      t += yearWord() + "에는 큰 횡재보다 " + mtext(ny.good) + " 무렵의 작은 돈이 오래 남는다. ";
    }
    t += "잃어도 하루가 흔들리지 않는 만큼만 걸어라. 그 선을 넘으면 횡재가 아니라 화가 된다.";
    return { t: t, q: "오늘의 횡재는 '크게 한 번'이 아니라 '작게 몇 번'에 붙는다." };
  }

  /* 3. 사업 */
  function bizTip(m) {
    var map = {
      "광고": "광고는 재물운이 70을 넘는 날에 걸고, 사흘 뒤 성과를 보아라. 첫날 반응이 없으면 예산을 늘리지 마라.",
      "마케팅": "마케팅은 문구보다 순서다. 상세페이지를 고치고, 그다음 가격, 마지막에 광고를 건드려라.",
      "쿠팡": "쿠팡은 노출보다 전환이다. 광고를 늘리기 전에 상세 첫 화면과 가격을 먼저 손봐라.",
      "스토어": "스토어는 새 상품보다 잘 나가는 상품의 재고와 후기다. 그 둘을 채우면 돈이 저절로 돈다.",
      "유튜브": "영상은 한 편에 걸지 마라. 같은 주제로 세 편을 올려 무엇이 먹히는지 먼저 보아라.",
      "블로그": "글은 검색되는 제목 하나가 열 편을 먹여 살린다. 제목부터 다시 잡아라.",
      "쇼츠": "쇼츠는 첫 3초에 다 걸려 있다. 인사말을 지우고 결과부터 보여라.",
      "상품": "상품은 무엇을 파는지보다 누구에게 파는지다. 사는 사람의 얼굴을 하나 정해 두어라.",
      "재고": "재고는 돈이 얼어붙은 것이다. 안 팔리는 것부터 정리해야 새것이 들어온다.",
      "배송": "배송은 신뢰의 문제다. 하루 늦으면 그 손님은 다시 오지 않는다.",
      "도매": "도매처는 값보다 결제 조건을 보아라. 외상이 길면 마진이 아니라 빚을 산다.",
      "주문": "주문은 문의에서 갈린다. 답이 빠른 쪽이 결국 이긴다."
    };
    for (var i = 0; i < m.kws.length; i++) {
      if (map[m.kws[i]]) return map[m.kws[i]];
    }
    return "";
  }

  function bBusiness(c, m) {
    var a = c.a, ny = c.ny, f = c.f;
    if (!a) return noSaju(m, "사업", "벌인 일이 셋을 넘으면 그중 둘은 그대를 살리지 않고 시간을 먹는다. 하나만 남기고 나머지는 접어라.", "하나만 남기고 나머지는 접어라. 그 하나가 그대를 먹여 살린다.");
    var score = ny ? ny.domains[1].score : 62;
    var t = (score >= 76 ? "지금은 밀어붙여도 된다. 판을 키울 때다. "
      : score >= 68 ? "지금은 새로 벌이기보다 벌여 둔 것을 끝내는 때다. "
        : "새 판은 아직 이르다. 있는 손님과 상품에서 돈을 만들어라. ");
    if (ny) {
      var good = mtext(ny.good), bad = mtext(ny.caution);
      t += "사업운은 " + score + "점이다. ";
      if (good) t += "값을 부를 때는 " + good + " — 미루면 그대 일은 값이 아니라 호의가 된다. ";
      if (bad) t += bad + "은 정산이 어긋나는 때이니 새 계약은 그 앞달에 끝내라. ";
      if (ny.dayClash) t += "사람과 담당이 바뀌는 일이 생기니 구두 약속 말고 문서로 남겨라. ";
    }
    if (f) t += "오늘 재물운은 " + f.wealth + "점, 결제와 계약은 " + f.luckyTime + "에 끝내라. ";
    var tip = bizTip(m);
    if (tip) t += tip + " ";
    t += "사업은 기운이 아니라 장부에서 갈린다. 장부에 안 적힌 약속은 내일 그대 목을 조른다.";
    return {
      t: t,
      q: score >= 76 ? (ny && mtext(ny.good) ? mtext(ny.good) : "지금") + "에 값을 불러라. 미루면 값이 아니라 호의가 된다."
        : "지금은 벌이지 말고 끝내라. 끝낸 일 하나가 새 일 셋보다 그대를 살린다."
    };
  }

  /* 4. 직장·이직 */
  function bWork(c, m) {
    var a = c.a, ny = c.ny, f = c.f;
    if (!a) return noSaju(m, "일", "지금 자리가 그대를 살리는지는 그 자리에서 무엇을 배우는지로 갈린다. 배울 게 없으면 이미 답이 나온 것이다.", "옮길 때는 값이 아니라 배울 것을 보아라.");
    var score = ny ? ny.domains[1].score : 60;
    var kws = m.kws.join(" ");
    var isMove = kws.indexOf("이직") >= 0 || kws.indexOf("퇴사") >= 0 || kws.indexOf("사직") >= 0;
    var isPerson = /(상사|부장|팀장|동료|관계|갈등|힘들|사이)/.test(m.raw);
    var t;
    if (isPerson) {
      t = "그 사람과의 일은 그대 잘못이 아니다. ";
      t += "그 사람은 이렇다 — " + (PERSON_GI[ny ? ny.gi : a.lacking[0]] || "") + " ";
      t += "맞히려 들지 말고 물어서 확인하라. 말을 절반으로 줄이면 그 판에서 이긴다. ";
    } else if (isMove) {
      t = (score >= 74 ? "옮기는 건 서두를 일이 아니다. 지금 자리에서 이름을 남길 때다. " : "지금은 옮겨도 될 때가 아니다. 실력을 쌓는 쪽이 남는다. ");
    } else {
      t = (score >= 74 ? "지금 자리에서 값을 인정받는 때다. " : "지금은 실력을 쌓는 때다. ");
    }
    if (ny) {
      var good = mtext(ny.good), bad = mtext(ny.caution);
      t += "일운은 " + score + "점. ";
      if (good) t += "움직이기 좋은 때는 " + good + ". ";
      if (bad) t += bad + "은 말이 커지는 때이니 그때는 조용히 지나가라. ";
      if (ny.dayClash) t += "담당이 바뀌는 일이 생기니 새 제안은 문서로 받아라. ";
    }
    if (isMove) {
      t += "옮긴다면 " + (ny && mtext(ny.good) ? mtext(ny.good) : "흐름이 트이는 때") + "에 정하고, 나오는 건 월급날이 지난 뒤가 좋다. ";
      t += "새 자리에서는 연봉을 먼저 말하지 말고, 그대가 무엇을 내놓을지 먼저 말하게 하라. 그 순서가 값을 바꾼다. ";
    }
    if (kws.indexOf("연봉") >= 0 || kws.indexOf("승진") >= 0) {
      t += "값을 부를 때는 숫자보다 지난해 남긴 것부터 보여 주고, 그다음 숫자를 불러라. ";
    }
    if (f) t += "말이 오가는 일은 " + f.luckyTime + "에 하라. " + side(f.luckyDir) + "에서 만난 사람이 그대 편이 된다. ";
    t += "직장에서 그대를 살리는 건 재주가 아니라 기록이다. 오늘 한 줄이라도 남겨라.";
    return {
      t: t,
      q: score >= 74 ? "값을 부르는 것을 미루지 마라. 미룬 값은 호의가 된다." : "지금은 옮기지 말고, 그 자리에서 이름을 남겨라."
    };
  }

  /* 5. 시험·공부 */
  function bExam(c, m) {
    var a = c.a, ny = c.ny, f = c.f;
    if (!a) return noSaju(m, "공부", "합격은 재주보다 리듬이다. 같은 시간에 앉는 습관 하나가 성적을 바꾼다.", "매일 같은 시각에 앉아라. 그 하나가 합격을 부른다.");
    var inEl = GEN_BY[a.dayEl];
    var score = ny ? ny.domains[1].score : 63;
    var t = (score >= 72 ? "합격할 힘은 있다. 문제는 재주가 아니라 자리다. " : "지금은 시간을 늘리기보다 자리를 바꿔야 한다. ");
    t += "그대에게 공부를 도와주는 건 " + PLAIN[inEl] + " 기운이다. ";
    t += "집중이 잘 되는 시간은 " + TIME[inEl] + ", 방향은 " + DIR[inEl] + ", 색은 " + COLOR[inEl] + "이다. ";
    if (ny) {
      var good = mtext(ny.good), bad = mtext(ny.caution);
      t += "학업운은 " + score + "점. ";
      if (good) t += "결과가 잘 나오는 때는 " + good + ". ";
      if (bad) t += bad + "은 집중이 흐트러지니 시험 일정은 그 앞뒤로 잡아라. ";
    }
    if (f) t += "오늘 행운의 수는 " + f.lucky.join(", ") + ". ";
    t += "비책은 하나다. 오답부터 다시 봐라. 맞은 것만 다시 보는 시간이 그대를 가장 많이 속인다.";
    return {
      t: t,
      q: "매일 " + TIME[inEl].split("(")[0] + "에 앉아라. 그 시간이 그대 합격의 방이다."
    };
  }

  /* 6. 인연·연애 */
  function bLove(c, m) {
    var a = c.a, ny = c.ny, f = c.f;
    if (!a) return noSaju(m, "인연", "인연은 새로 찾는 것이 아니라 이미 지나간 자리에서 다시 부르는 것이다. 잊지 못한 이름 하나가 그대 답이다.", "새 사람을 찾기 전에, 잊지 못한 사람의 이름을 한 번 불러 보라.");
    var spouseEl = c.gender === "female" ? CON_BY[a.dayEl] : CON[a.dayEl];
    var score = ny ? ny.domains[3].score : 64;
    var t = (ny && ny.harmony ? "오래가는 인연이 붙는 때다. 서두르지 않아도 된다. "
      : ny && ny.dayClash ? "짧게 스치는 인연이 많다. 붙잡으려 할수록 멀어진다. "
        : "크게 흔들리지 않는다. 자주 보는 사람에게 마음이 붙는다. ");
    t += "그대에게 인연이 오는 색은 " + COLOR[spouseEl] + ", 방향은 " + DIR[spouseEl] + "이다. ";
    if (ny) {
      var good = mtext(ny.good), bad = mtext(ny.caution);
      t += "연운은 " + score + "점. ";
      if (good) t += "만남이 트이는 때는 " + good + ". ";
      if (bad) t += bad + "에는 서두르지 마라. 그때 만난 사람은 오래가지 않는다. ";
    }
    if (m.raw.indexOf("이별") >= 0 || m.raw.indexOf("재회") >= 0 || m.raw.indexOf("헤어") >= 0) {
      t += "이별을 물었으니 — 지금은 붙잡는 때가 아니라 정리하는 때다. 마지막 한 마디를 남겨라. 말이 안 남으면 그 자리가 평생 남는다. ";
    } else if (m.raw.indexOf("결혼") >= 0 || m.raw.indexOf("배우자") >= 0 || m.raw.indexOf("상견례") >= 0) {
      t += "혼인을 물었으니 — 두 집의 말보다 두 사람의 말이 먼저 오게 하라. 그 순서가 오래 간다. ";
    } else if (m.raw.indexOf("썸") >= 0 || m.raw.indexOf("고백") >= 0) {
      t += "고백을 물었으니 — 때는 " + TIME[spouseEl] + ", 자리는 " + DIR[spouseEl] + "이다. 그대 이야기를 절반만 하고 나머지는 그 사람이 묻게 하라. ";
    }
    if (f) t += "오늘 만남은 " + f.luckyTime + ", " + side(f.luckyDir) + " 자리가 좋다. ";
    t += "인연은 잡는 것이 아니라 곁에 두는 것이다. 오늘 한 사람에게 마음을 반쯤만 보여라.";
    return {
      t: t,
      q: (ny && mtext(ny.good) ? mtext(ny.good) : "그때") + "에 만난 사람에게는 그대 이야기를 절반만 하라. 나머지는 그 사람이 물어 오게 하라."
    };
  }

  /* 7. 가족 */
  function bFamily(c, m) {
    var a = c.a, ny = c.ny, f = c.f;
    if (!a) return noSaju(m, "가족", "가족의 문제는 대개 돈과 말에서 온다. 그 둘을 나눠 놓으면 절반은 풀린다.", "돈과 말을 한자리에서 꺼내지 마라.");
    var t = (ny && ny.dayClash ? "요즘 가족과 말이 자주 어긋난다. 말을 줄이는 게 먼저다. " : "가족 사이는 크게 흔들리지 않는다. 다만 오해가 오래 남는다. ");
    t += "가족 문제는 대개 돈과 말에서 온다. 그 둘을 한자리에서 꺼내면 가족도 남이 된다. ";
    if (ny) {
      var bad = mtext(ny.caution), good = mtext(ny.good);
      if (good) t += "마음을 열기 좋은 때는 " + good + ". ";
      if (bad) t += bad + "에는 말을 절반으로 줄이고 정산과 약속만 문서로 남겨라. ";
    }
    if (m.raw.indexOf("아들") >= 0 || m.raw.indexOf("딸") >= 0 || m.raw.indexOf("자녀") >= 0 || m.raw.indexOf("아이") >= 0) {
      t += "아이에게는 그대 방식이 아니라 그 아이의 방식으로 말해라. ";
    }
    if (f) t += "가족과의 말은 " + f.luckyTime + "에 하라. 저녁 늦게 꺼내면 같은 말도 다르게 들린다. ";
    t += "오늘은 맞히려 들지 마라. 이기는 말 한 마디가 삼 년을 갚는다.";
    return { t: t, q: "돈과 말을 한자리에서 꺼내지 마라. 그 둘이 겹치면 가족도 남이 된다." };
  }

  /* 몸에서 말한 증상을 오행 자리로 옮깁니다 */
  var SYMPTOM = [
    { el: "화", re: /(잠|불면|수면|가슴|혈압|심장|두근|더위|화병|열)/ },
    { el: "토", re: /(위|소화|속쓰|체중|복부|장|설사|변비|식욕|배)/ },
    { el: "금", re: /(기침|목|폐|피부|알레르|비염|코|숨|기관지)/ },
    { el: "수", re: /(허리|신장|콩팥|이명|귀|무릎|다리|부종|밤중)/ },
    { el: "목", re: /(눈|간|옆구리|근육|힘줄|어깨|목덜미)/ }
  ];
  function symptomEl(raw) {
    for (var i = 0; i < SYMPTOM.length; i++) {
      if (SYMPTOM[i].re.test(raw)) return SYMPTOM[i].el;
    }
    return "";
  }

  /* 8. 건강 */
  function bHealth(c, m) {
    var a = c.a, ny = c.ny, f = c.f;
    var sym = symptomEl(m.raw);
    if (!a) {
      return noSaju(m, "건강", "몸은 그대가 미루는 것을 가장 오래 기억한다. 잠이 먼저 무너지고, 그다음이 소화다.", "잠이 6시간 아래로 내려간 날이 사흘이면 그 주 결정은 모두 미뤄라.");
    }
    var weak = sym || a.lacking[0];
    var score = ny ? ny.domains[2].score : 64;
    var t = (score >= 72 ? "버티는 힘은 있다. 다만 버티는 걸 건강이라 부르면 안 된다. " : "지금은 무리한 일정부터 줄여야 한다. ");
    t += "몸에서 먼저 신호가 오는 곳은 " + BODY[weak] + "이다. ";
    if (sym) t += "그대가 말한 그 증상도 같은 자리에서 온다. ";
    if (ny) {
      var good = mtext(ny.good), bad = mtext(ny.caution);
      t += "건강운은 " + score + "점. ";
      if (good) t += "몸이 편해지는 때는 " + good + ". ";
      if (bad) t += bad + "에는 일정을 줄여라. ";
    }
    t += TIP[weak] + " ";
    t += "잠드는 시각과 식사 시각을 먼저 고정하라. 그 둘이 흔들리면 어떤 약도 듣지 않는다. ";
    t += "숨이 끊기는 운동(빠르게 걷기·계단)을 주 세 번. 그게 지금 그대에게 맞는 약이다.";
    if (f && f.relation === "controlled") t += " 오늘은 몸이 눌리는 날이니 저녁 일정은 비워 두어라.";
    return { t: t, q: "잠을 줄여 벌어들인 돈은 나중에 잠으로 갚아야 한다. 오늘은 11시 전에 누워라." };
  }

  /* 9. 이사·집 */
  function bMove(c, m) {
    var a = c.a, ny = c.ny, f = c.f;
    if (!a) return noSaju(m, "이사·집", "집은 값보다 방향과 햇빛이다. 아침 햇빛이 드는 쪽을 골라라. 이사는 그다음이다.", "아침 햇빛이 드는 집을 골라라. 값은 그다음이다.");
    var yong = ny ? ny.yong : a.lacking[0];
    var t = (ny && ny.dayClash ? "이사는 서두르면 탈이 난다. 계약 전에 한 번 더 확인하라. " : "이사는 자리가 잡히는 때다. 다만 계약서가 먼저다. ");
    t += "그대를 살리는 방향은 " + DIR[yong] + ", 색은 " + COLOR[yong] + "이다. 그쪽 집부터 보아라. ";
    if (ny) {
      var good = mtext(ny.good), bad = mtext(ny.caution);
      if (good) t += "계약은 " + good + "에 하는 게 좋다. ";
      if (bad) t += bad + "에는 서명하지 마라. ";
      t += "중개 수수료와 특약은 문서로 못 박아라. 그대는 말로 한 약속에 자주 흔들린다. ";
    }
    if (f) t += "집을 보러 가는 때는 " + f.luckyTime + ", " + side(f.luckyDir) + " 집부터. ";
    if (m.raw.indexOf("전세") >= 0 || m.raw.indexOf("월세") >= 0 || m.raw.indexOf("매매") >= 0) {
      t += "보증금은 그 자리에서 정하지 마라. 하루 재우면 값이 달라진다. ";
    }
    t += "터는 눈이 아니라 발로 밟아 보는 것이다. 낮에 한 번, 밤에 한 번 가 보아라.";
    return {
      t: t,
      q: DIR[yong] + " 쪽, " + (ny && mtext(ny.good) ? mtext(ny.good) : "트이는 때") + "에 계약하라. 그 전에는 서명하지 마라."
    };
  }

  /* 10. 인간관계·구설 */
  function bPeople(c, m) {
    var a = c.a, ny = c.ny, f = c.f;
    if (!a) return noSaju(m, "인간관계", "그대를 흔드는 사람은 늘 비슷한 얼굴로 온다. 처음엔 편인 척하고, 나중에 그대 말을 옮긴다.", "말은 줄이고 문서는 늘려라. 그게 그대의 방패다.");
    var gi = ny ? ny.gi : a.lacking[0];
    var t = (ny && ny.dayClash ? "요즘은 말이 크게 번지는 때다. 말을 절반으로 줄여라. " : "크게 번지지는 않는다. 다만 오해가 오래 남는다. ");
    t += "그대를 흔드는 사람은 이렇다 — " + (PERSON_GI[gi] || "") + " ";
    if (ny) {
      var bad = mtext(ny.caution);
      if (bad) t += "흔들리는 때는 " + bad + ". 그때는 정산과 약속만 문서로 남겨라. ";
    }
    if (m.raw.indexOf("친구") >= 0) t += "친구라면 — 돈 이야기를 꺼내는 순간 관계의 값이 매겨진다. 빌려주지도 말고 빌리지도 마라. ";
    else if (m.raw.indexOf("상사") >= 0 || m.raw.indexOf("부장") >= 0 || m.raw.indexOf("팀장") >= 0) t += "윗사람이라면 — 그 앞에서 맞히려 들지 마라. 물어서 확인하는 사람이 결국 오래 간다. ";
    else if (m.raw.indexOf("동료") >= 0 || m.raw.indexOf("직장") >= 0) t += "동료라면 — 그 모임에서 그대 이야기를 가장 적게 한 사람이 그대 편이다. ";
    if (f) t += "사람을 만날 때는 " + f.luckyTime + ", " + side(f.luckyDir) + " 자리를 피하면 말이 덜 붙는다. ";
    t += "구설은 막는 게 아니라 재료를 주지 않는 것이다.";
    return { t: t, q: "그 사람 앞에서 그대는 세 마디만 하라. 나머지는 그대 장부에 적어 두어라." };
  }

  /* 11. 여행·출장 */
  function bTravel(c, m) {
    var a = c.a, ny = c.ny, f = c.f;
    var yong = ny ? ny.yong : (a ? a.lacking[0] : "화");
    var t = (ny && ny.dayClash ? "이번 이동은 변수가 생긴다. 하루 앞당겨 움직여라. " : "길은 무난하다. 다만 예약과 결제는 미리 끝내라. ");
    t += "그대를 살리는 방향은 " + DIR[yong] + "이다. ";
    t += "나서는 시간은 " + TIME[yong] + "이 좋다. ";
    if (ny) {
      var good = mtext(ny.good), bad = mtext(ny.caution);
      if (good) t += "떠나기 좋은 때는 " + good + ". ";
      if (bad) t += bad + "에는 일정을 잡지 마라. ";
    }
    if (f) t += "예약과 결제는 " + f.luckyTime + "에 끝내고, 출발 전날은 아무것도 사지 마라. ";
    t += "낯선 땅에서 그대를 지키는 건 지도가 아니라 사람이다. 숙소 주인에게 먼저 인사해 두어라.";
    return { t: t, q: DIR[yong] + " 쪽으로 떠나되, 출발은 " + TIME[yong].split("(")[0] + "에 하라." };
  }

  /* 12. 내 흐름 읽기 */
  function bSaju(c, m) {
    var a = c.a, ny = c.ny, f = c.f;
    if (!a) {
      return { t: "그대 생년월일이 아직 이 방에 없으니 흐름을 펼칠 수가 없다. " + NUDGE, q: "생년월일을 넣으면 그대에게 맞는 기운부터 읽어 주마." };
    }
    var strong = a.strongest[0], lack = a.lacking[0];
    var t = "그대는 " + PLAIN[strong] + " 기운이 강하고 " + PLAIN[lack] + " 기운이 거의 없는 사람이다. ";
    t += "그래서 " + PLAIN[strong] + " 기운은 밖으로 풀고, " + PLAIN[lack] + " 기운은 안으로 채워야 편해진다. ";
    t += "채우는 방법은 색(" + COLOR[lack] + "), 방향(" + DIR[lack] + "), 숫자(" + NUMS[lack][0] + ")다. ";
    if (ny) {
      t += yearWord() + "은 재물 " + ny.domains[0].score + "점, 일 " + ny.domains[1].score + "점, 건강 " + ny.domains[2].score + "점, 인연 " + ny.domains[3].score + "점이다. ";
      var good = mtext(ny.good), bad = mtext(ny.caution);
      if (good) t += "기운이 트이는 때는 " + good + ". ";
      if (bad) t += bad + "은 조심하는 게 좋다. ";
    }
    if (f) t += "오늘 재물운은 " + f.wealth + "점, 행운의 수는 " + f.lucky.join(", ") + "이다.";
    return {
      t: t,
      q: COLOR[lack] + " 하나, " + DIR[lack] + " 자리 하나, 숫자 " + NUMS[lack][0] + " 하나. 이 셋이 그대 부적이다."
    };
  }

  /* 13. 그 밖의 물음 */
  function bGeneral(c, m) {
    var a = c.a, ny = c.ny, f = c.f;
    var t = (f && f.wealth >= 70 ? "오늘은 미뤄 둔 일 하나를 끝내면 풀린다. 새로 벌이는 다음이다. " : "오늘은 새로 벌이지 말고 새는 것을 막아라. ");
    if (f) {
      t += "오늘 재물운은 " + f.wealth + "점, 손에 붙는 수는 " + f.lucky.join(", ") + ", 좋은 때는 " + f.luckyTime + ", 방향은 " + side(f.luckyDir) + "이다. ";
    }
    if (a && ny) {
      t += "그대에게 얇은 " + PLAIN[a.lacking[0]] + " 기운을 오늘 채워 주는지 보아라. 채워 준다면 그 일은 오늘 시작해도 된다. ";
      t += "그 기운을 채우는 색은 " + COLOR[a.lacking[0]] + ", 방향은 " + DIR[a.lacking[0]] + "이다. ";
    } else {
      t += NUDGE + " ";
    }
    t += "그대가 이미 답을 알고 물었다면, 방울은 그 답을 한 번 더 울려 줄 뿐이다.";
    return { t: t, q: "오늘 안에 끝낼 한 가지를 정하라. 끝낸 것이 그대 답이다." };
  }

  var BUILDERS = {
    money: bMoney, lotto: bLotto, business: bBusiness, work: bWork,
    exam: bExam, love: bLove, family: bFamily, health: bHealth,
    move: bMove, people: bPeople, travel: bTravel, saju: bSaju, general: bGeneral
  };

  function answer(m, c) {
    var fn = BUILDERS[m.topic] || bGeneral;
    var built = fn(c, m) || {};
    return { t: clean(built.t || ""), q: clean(built.q || "") };
  }

  function smallTalk(raw) {
    for (var i = 0; i < SMALLTALK.length; i++) {
      if (SMALLTALK[i].re.test(raw)) return i;
    }
    return -1;
  }

  function smallTalkText(kind) {
    var male = state.cast !== "female";
    if (kind === 0) {
      return male
        ? "…허. 이름을 묻는구나. 나는 이 방의 박수, 청운이라 한다. 방울이 내 목소리요, 촛불이 내 눈이다. 그런 것은 세지 않으마 — 물음이 있으면 방울을 울려라."
        : "나는 이 방의 만신, 월하야. 방울이 내 목소리고, 촛불이 내 눈이지. 그건 물음이 아니니 세지 않을게 — 궁금한 게 있으면 방울을 울려.";
    }
    if (kind === 1) {
      return male
        ? "고맙다는 말은 신에게 하게. 나는 그 소리만 옮겼을 뿐이다. …허, 그래도 그 한 마디에 방울이 가볍게 울렸구나."
        : "고맙긴. 네가 이미 알고 있던 걸 내가 방울로 대신 울린 것뿐이야. 그래도 그 한 마디, 향이 기뻐하네.";
    }
    return male
      ? "…허. 인사로구나. 그런 말은 세지 않으마. 앉게, 향이 아직 타고 있다. 물음이 있으면 방울을 울려라."
      : "어머, 인사까지. 그런 말은 세지 않을게. 향이 아직 타고 있으니, 물음이 있으면 방울을 울려.";
  }

  /* ───────── 채팅 기록 ───────── */
  function chatEl() { return $("#mdChat"); }

  function loadChat() {
    var st = load(LS_CHAT, null);
    if (!st || st.d !== dayKey()) return { used: 0, log: [], limitShown: false };
    var used = Math.max(0, Math.min(MAX_Q, parseInt(st.used, 10) || 0));
    var log = [];
    if (st.log && st.log.length) {
      for (var i = 0; i < st.log.length; i++) {
        var m = st.log[i];
        if (m && (m.r === "u" || m.r === "m" || m.r === "n") && typeof m.t === "string") log.push(m);
      }
    }
    return { used: used, log: log.slice(-24), limitShown: used >= MAX_Q };
  }

  function saveChat() {
    store(LS_CHAT, { d: state.dateKey, used: state.used, log: state.log.slice(-24) });
  }

  function scrollChat() {
    var w = chatEl();
    if (w) { w.scrollTop = w.scrollHeight; }
  }

  function renderMsg(msg) {
    var wrap = chatEl();
    if (!wrap) return null;
    var div = document.createElement("div");
    div.className = "md-msg " + (msg.r === "u" ? "u" : (msg.r === "n" ? "n" : "m"));
    var html = "";
    if (msg.r === "m") html += '<span class="md-who">' + escapeHtml(msg.n || castInfo().name) + "</span>";
    html += '<p class="md-say">' + escapeHtml(msg.t) + "</p>";
    if (msg.q) html += '<p class="md-quote2">「' + escapeHtml(msg.q) + "」</p>";
    div.innerHTML = html;
    wrap.appendChild(div);
    scrollChat();
    return div;
  }

  function appendMsg(msg) {
    if (msg.r !== "u") msg.n = msg.n || castInfo().name;
    state.log.push(msg);
    if (state.log.length > 24) state.log = state.log.slice(-24);
    var node = renderMsg(msg);
    var wrap = chatEl();
    if (wrap && node && msg.r === "m" && typeof node.offsetHeight === "number" && node.offsetHeight > 0) {
      /* 긴 답변은 말풍선 맨 앞이 보이도록 (대화창 위쪽에 맞춰) */
      wrap.scrollTop = Math.max(0, wrap.scrollHeight - node.offsetHeight - 6);
    }
    saveChat();
    return node;
  }

  function renderCount() {
    var left = MAX_Q - state.used;
    var box = $("#mdCount");
    if (box) {
      box.innerHTML = state.used >= MAX_Q
        ? "오늘의 물음 <b>" + MAX_Q + "</b>가지를 다 썼습니다"
        : "남은 점사 질문 <b>" + left + "</b> / " + MAX_Q;
      box.className = "md-count" + (state.used >= MAX_Q ? " done" : "");
    }
    var inp = $("#mdInput");
    if (inp) {
      inp.disabled = state.used >= MAX_Q;
      inp.placeholder = state.used >= MAX_Q ? "오늘의 방울은 다 울렸습니다" : "궁금한 것을 직접 적어 보세요";
    }
    var btn = $("#mdSend");
    if (btn) btn.disabled = state.used >= MAX_Q;
    var reset = $("#mdReset");
    if (reset) reset.hidden = state.used < MAX_Q;
    var tips = $("#mdTips");
    if (tips) tips.hidden = state.used > 0;
  }

  function limitNotice() {
    if (state.limitShown) return;
    state.limitShown = true;
    appendMsg({
      r: "n",
      t: "오늘의 방울 열 번을 다 울렸다. 새 방울을 잡으려면 아래 [🔄 새 점사 시작]을 눌러라."
    });
    renderCount();
  }

  function resetSession() {
    state.used = 0;
    state.log = [];
    state.limitShown = false;
    state.dateKey = dayKey();
    var wrap = chatEl();
    if (wrap) wrap.innerHTML = "";
    saveChat();
    renderCount();
    appendMsg({
      r: "m",
      t: state.cast === "female"
        ? "새 방울을 잡았어. 다시 열 번, 무엇이든 물어봐."
        : "새 방울을 잡았다. 다시 열 번, 무엇이든 물어보게."
    });
    typeOut(castInfo().boot, "");
  }

  /* ───────── 화면 ───────── */
  function castInfo() { return CAST_INFO[state.cast] || CAST_INFO.male; }

  function buildStage(root) {
    var stars = "";
    for (var i = 0; i < 44; i++) {
      var sz = (Math.random() * 1.7 + 0.9).toFixed(1);
      stars += '<span class="md-star" style="left:' + (Math.random() * 100).toFixed(1) + "%;top:" + (Math.random() * 62).toFixed(1) +
        "%;width:" + sz + "px;height:" + sz + "px;--d:" + (2.4 + Math.random() * 3.4).toFixed(1) + "s;--dl:" + (Math.random() * 3).toFixed(1) + 's"></span>';
    }

    /* 별자리(북두 같은 꺾인 선) */
    var constel = '<svg class="md-constel" viewBox="0 0 132 116" aria-hidden="true">' +
      '<g fill="#DFF0FF" opacity=".9">' +
      '<circle cx="14" cy="18" r="1.8"/><circle cx="42" cy="30" r="1.4"/><circle cx="36" cy="58" r="2"/><circle cx="66" cy="46" r="1.5"/><circle cx="86" cy="70" r="1.8"/><circle cx="112" cy="60" r="1.4"/><circle cx="104" cy="94" r="1.6"/><circle cx="58" cy="86" r="1.3"/></g>' +
      '<path d="M14 18 L42 30 L36 58 L66 46 L86 70 L112 60 M86 70 L104 94 L58 86 L36 58" fill="none" stroke="rgba(200,226,255,.55)" stroke-width=".8" stroke-dasharray="3 4"/></svg>';

    /* 오행 마법진 — 회전하는 기하 + 고정된 글자 */
    function ring(size, inner, cls, dash) {
      return '<svg class="md-circle ' + cls + '" viewBox="0 0 ' + size + ' ' + size + '" aria-hidden="true">' +
        '<circle cx="' + size / 2 + '" cy="' + size / 2 + '" r="' + (size / 2 - 4) + '" fill="none" stroke="rgba(160,210,255,.55)" stroke-width="1.2"/>' +
        '<circle cx="' + size / 2 + '" cy="' + size / 2 + '" r="' + inner + '" fill="none" stroke="rgba(231,200,122,.5)" stroke-width=".9" stroke-dasharray="2 7"/>' +
        '<circle cx="' + size / 2 + '" cy="' + size / 2 + '" r="' + (inner - 16) + '" fill="none" stroke="rgba(160,210,255,.35)" stroke-width=".8"/>' +
        '<g stroke="rgba(231,200,122,.45)" stroke-width=".9" fill="none">' + dash + '</g>' +
        '<path d="' + pent(size) + '" fill="none" stroke="rgba(231,200,122,.5)" stroke-width=".9"/>' +
        '</svg>';
    }
    function pent(size) {
      var c = size / 2, r = c - 34, d = "";
      for (var i = 0; i < 5; i++) {
        var ang = (-90 + i * 144) * Math.PI / 180;
        d += (i ? "L" : "M") + (c + Math.cos(ang) * r).toFixed(1) + " " + (c + Math.sin(ang) * r).toFixed(1) + " ";
      }
      return d + "Z";
    }
    var ticks = "";
    for (var t = 0; t < 24; t++) {
      var a1 = t * 15 * Math.PI / 180;
      var r1 = 150 - 4, r2 = t % 3 === 0 ? 150 - 16 : 150 - 11;
      ticks += '<line x1="' + (150 + Math.cos(a1) * r1).toFixed(1) + '" y1="' + (150 + Math.sin(a1) * r1).toFixed(1) +
        '" x2="' + (150 + Math.cos(a1) * r2).toFixed(1) + '" y2="' + (150 + Math.sin(a1) * r2).toFixed(1) + '"/>';
    }

    var glyphs = "";
    ["목", "화", "토", "금", "수"].forEach(function (g, i) {
      var ang = -90 + i * 72;
      glyphs += '<span style="transform:translate(-50%,-50%) rotate(' + ang + "deg) translateY(-118px) rotate(" + (-ang) + 'deg)">' + EH[g] + "</span>";
    });

    var candles =
      '<span class="md-candle l" aria-hidden="true"><i></i><b></b></span>' +
      '<span class="md-candle r" aria-hidden="true"><i></i><b></b></span>';

    var parts = "";
    for (var p = 0; p < 18; p++) {
      var cool = p % 3 === 0;
      parts += '<span class="md-particle' + (cool ? " cool" : "") + '" style="left:' + (Math.random() * 100).toFixed(1) +
        "%;--dur:" + (7 + Math.random() * 6).toFixed(1) + "s;--dl:" + (Math.random() * 8).toFixed(1) + 's"></span>';
    }

    root.innerHTML =
      '<div class="md-sky" aria-hidden="true">' + stars +
      '<span class="md-moon"></span>' + constel +
      ring(300, 128, "", ticks) + ring(244, 104, "rev", "") +
      '<div class="md-glyphs">' + glyphs + "</div></div>" +
      candles +
      '<div class="md-figure" id="mdFigure">' +
      '<img class="md-img" data-cast="male" src="' + CAST_INFO.male.img + '" alt="' + CAST_INFO.male.alt + '" decoding="async" />' +
      '<img class="md-img" data-cast="female" src="' + CAST_INFO.female.img + '" alt="' + CAST_INFO.female.alt + '" decoding="async" />' +
      "</div>" +
      '<div class="md-particles" id="mdParticles" aria-hidden="true">' + parts + "</div>" +
      '<div class="md-fog" aria-hidden="true"></div>' +
      '<div class="md-bubble" id="mdBubble" role="button" tabindex="0" aria-label="점사 문장 바로 보기">' +
      '<div class="md-name"><span class="dot" aria-hidden="true"></span><span id="mdName">' + castInfo().role + '</span><span class="tag" id="mdTag">' + castInfo().tag + "</span></div>" +
      '<p class="md-text" id="mdText"></p>' +
      "</div>";
  }

  function castTo(which, opts) {
    opts = opts || {};
    state.cast = CAST_INFO[which] ? which : "male";
    store(LS_CAST, state.cast);

    var root = $("#mudang");
    if (root) {
      Array.prototype.forEach.call(root.querySelectorAll("[data-md-cast]"), function (b) {
        var on = b.getAttribute("data-md-cast") === state.cast;
        b.classList.toggle("on", on);
        b.setAttribute("aria-pressed", on ? "true" : "false");
      });
      var imgs = root.querySelectorAll(".md-img");
      Array.prototype.forEach.call(imgs, function (im) {
        var on = im.getAttribute("data-cast") === state.cast;
        im.classList.toggle("on", on);
        im.setAttribute("aria-hidden", on ? "false" : "true");
      });
      var nm = $("#mdName"); if (nm) nm.textContent = castInfo().role;
      var tg = $("#mdTag"); if (tg) tg.textContent = castInfo().tag;
    }
    if (opts.speak !== false) typeOut(castInfo().boot, "");
  }

  /* 타자기 — 최신 답변이 무대 말풍선에 생생하게 출력됩니다 */
  function typeOut(text, quote, done, instant) {
    var box = $("#mdText");
    if (state.timer) { clearInterval(state.timer); state.timer = null; }
    state.pending = done || null;
    state.typing = true;
    if (!box) { var cb0 = state.pending; state.pending = null; state.typing = false; if (cb0) cb0(); return; }
    box.textContent = "";
    box.scrollTop = 0;
    var oldQ = document.querySelector("#mdBubble .md-quote");
    if (oldQ) oldQ.remove();
    var live = $("#mdLive");
    if (live) live.textContent = "";

    var i = 0;
    var full = String(text || "");

    function finish() {
      if (state.timer) { clearInterval(state.timer); state.timer = null; }
      state.typing = false;
      box.innerHTML = escapeHtml(full);
      showQuote(quote);
      if (live) live.textContent = full + (quote ? " " + quote : "");
      box._finish = null;
      var cb = state.pending;
      state.pending = null;
      /* 긴 점사는 끝나면 맨 앞부터 읽도록 올려 둔다 */
      box.scrollTop = 0;
      if (cb) cb();
    }

    if (instant || reduced()) { finish(); return; }

    state.timer = setInterval(function () {
      i += 1;
      box.innerHTML = escapeHtml(full.slice(0, i)) + '<span class="md-caret" aria-hidden="true">▍</span>';
      box.scrollTop = box.scrollHeight;
      if (i >= full.length) finish();
    }, 13);
    box._finish = finish;
  }

  function skipTyping() {
    var box = $("#mdText");
    if (state.typing && box && box._finish) box._finish();
  }

  function showQuote(quote) {
    var bub = $("#mdBubble");
    if (!bub) return;
    var old = bub.querySelector(".md-quote");
    if (old) old.remove();
    if (!quote) return;
    var q = document.createElement("p");
    q.className = "md-quote";
    q.innerHTML = "「" + escapeHtml(quote) + "」";
    bub.appendChild(q);
    var box = $("#mdText");
    if (box) box.scrollTop = box.scrollHeight;
  }

  function factsHtml(c) {
    var out = [];
    if (c.a) {
      out.push("채울 기운 <b>" + COLOR[c.a.lacking[0]] + "</b>");
      out.push("넘치는 기운 <b>" + PLAIN[c.a.strongest[0]] + "</b>");
    }
    if (c.ny) out.push(yearWord() + " 행운 <b>" + PLAIN[c.ny.yong] + "</b>");
    if (c.f) out.push("오늘 재물운 <b>" + c.f.wealth + "점</b>");
    if (c.f) out.push("행운의 수 <b>" + c.f.lucky.join("·") + "</b>");
    if (!out.length) return "";
    return out.map(function (h) { return '<span class="md-fact">' + h + "</span>"; }).join("");
  }

  function stageEffect() {
    var stage = $("#mdStage");
    if (!stage || reduced()) return;
    stage.classList.add("ringing", "casting");
    var rip = document.createElement("span");
    rip.className = "md-ripple";
    var rip2 = document.createElement("span");
    rip2.className = "md-ripple two";
    stage.appendChild(rip);
    stage.appendChild(rip2);
    setTimeout(function () { stage.classList.remove("ringing"); }, 760);
    setTimeout(function () { stage.classList.remove("casting"); }, 3600);
    setTimeout(function () { if (rip.remove) rip.remove(); if (rip2.remove) rip2.remove(); }, 1400);
  }

  /* ───────── 물음 하나 처리 ───────── */
  function ask(raw) {
    var text = clean(raw).slice(0, 120);
    if (!text) return false;

    if (state.typing) skipTyping();   /* 앞 답변이 아직 찍히는 중이면 먼저 마무리 */

    var kind = smallTalk(text);
    if (kind < 0 && state.used >= MAX_Q) {
      limitNotice();
      renderCount();
      return false;
    }

    var m = parse(text);
    m.seed = m.seed + state.seed;
    state.seed += 1;

    appendMsg({ r: "u", t: text });

    if (kind >= 0) {
      var st = smallTalkText(kind);
      typeOut(st, "", function () {
        appendMsg({ r: "m", t: st });
      });
      renderCount();
      return true;
    }

    state.used += 1;
    renderCount();
    saveChat();
    stageEffect();

    var c = ctx();
    var facts = $("#mdFacts");
    if (facts) facts.innerHTML = factsHtml(c);

    var built = answer(m, c);
    /* 인사·도입·마무리는 입장 때 한 번뿐 — 답변은 바로 핵심부터 이어집니다 */
    var full = clean(built.t);

    typeOut(full, built.q, function () {
      appendMsg({ r: "m", t: full, q: built.q, n: castInfo().name });
      if (state.used >= MAX_Q) limitNotice();
    });
    return true;
  }

  function submit() {
    var inp = $("#mdInput");
    var v = inp ? inp.value : "";
    if (!clean(v)) { if (inp && inp.focus) inp.focus(); return; }
    if (inp) inp.value = "";
    Bell.ring();   /* 사용자 제스처 안에서 바로 울립니다 */
    ask(v);
  }

  function bind() {
    var root = $("#mudang");
    if (!root) return;

    Array.prototype.forEach.call(root.querySelectorAll("[data-md-cast]"), function (b) {
      b.addEventListener("click", function () {
        var which = b.getAttribute("data-md-cast");
        if (which === state.cast) return;
        castTo(which);
      });
    });

    var bub = $("#mdBubble");
    if (bub) {
      bub.addEventListener("click", skipTyping);
      bub.addEventListener("keydown", function (e) {
        if (e.key === "Enter" || e.key === " ") { e.preventDefault(); skipTyping(); }
      });
    }

    var form = $("#mdAsk");
    if (form) {
      form.addEventListener("submit", function (e) {
        if (e && e.preventDefault) e.preventDefault();
        submit();
      });
    }

    var tips = $("#mdTips");
    if (tips) {
      tips.addEventListener("click", function (e) {
        var b = e.target && e.target.closest ? e.target.closest("[data-md-tip]") : null;
        if (!b) return;
        var v = b.getAttribute("data-md-tip");
        var inp = $("#mdInput");
        if (inp) inp.value = v;
        submit();
      });
    }

    var left = $("#mdLeft");
    if (left) { /* 이전 화면 호환용 — 없으면 무시 */ }

    var reset = $("#mdReset");
    if (reset) reset.addEventListener("click", resetSession);

    var snd = $("#mdSound");
    if (snd) {
      snd.addEventListener("click", function () {
        var next = !Bell.isOn();
        Bell.setOn(next);
        if (next) Bell.ring();
        paintSound(snd);
      });
      paintSound(snd);
    }

    /* 방울 음원은 미리 받아 두고, 앱 안에서 사운드가 잠겨 있으면 첫 터치에 풀어 둡니다 */
    Bell.load();
    root.addEventListener("touchstart", function () { Bell.unlock(); }, { passive: true });
  }

  function paintSound(btn) {
    if (!btn) return;
    var on = Bell.isOn();
    btn.setAttribute("aria-pressed", on ? "true" : "false");
    btn.innerHTML = on ? '🔊 방울소리 <b>ON</b>' : '🔇 방울소리 <b>OFF</b>';
    btn.title = on ? "방울 소리 끄기" : "방울 소리 켜기";
    btn.classList.toggle("off", !on);
  }

  function init() {
    var root = $("#mudang");
    if (!root || state.inited) return;
    state.inited = true;
    state.dateKey = dayKey();

    var stage = $("#mdStage");
    if (stage) buildStage(stage);

    bind();

    /* 오늘의 대화 복원 */
    var saved = loadChat();
    state.used = saved.used;
    state.log = saved.log.slice();
    state.limitShown = saved.limitShown;

    /* 저장된 선택이 없으면 웹툰 점집과 같은 규칙 — 이용자 성별의 반대 캐릭터가 먼저 나옵니다 */
    var castSaved = load(LS_CAST, null);
    var def = (load(LS_GENDER, "male") === "female") ? "male" : "female";
    castTo(castSaved === "female" ? "female" : (castSaved === "male" ? "male" : def), { speak: false });

    var facts0 = $("#mdFacts");
    if (facts0) facts0.innerHTML = factsHtml(ctx());

    var wrap = chatEl();
    if (wrap) wrap.innerHTML = "";

    if (state.log.length) {
      state.log.forEach(renderMsg);
      var last = state.log[state.log.length - 1];
      if (last.r === "m") typeOut(last.t, last.q || "", null, true);
      else typeOut(castInfo().boot, "", null, true);
    } else {
      appendMsg({ r: "m", t: castInfo().hello });
      typeOut(castInfo().boot, "");
    }
    renderCount();

    /* 사주를 입력한 뒤 다시 들어오면 근거 칩을 갱신 */
    document.addEventListener("unmyeong:tier", function () {
      var facts = $("#mdFacts");
      if (facts) facts.innerHTML = factsHtml(ctx());
    });
    document.addEventListener("unmyeong:saju", function () {
      var facts = $("#mdFacts");
      if (facts) facts.innerHTML = factsHtml(ctx());
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }

  global.Mudang = {
    ask: ask,
    cast: castTo,
    parse: parse,
    bell: Bell.ring,
    reset: resetSession,
    sound: Bell.setOn,
    isSoundOn: Bell.isOn,
    state: function () { return { used: state.used, log: state.log.length, cast: state.cast }; }
  };
})(window);
