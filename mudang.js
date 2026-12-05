/*! mudang.js — 복채로또 '신비로운 1:1 무당 점사 상담소'
 *  · 대표님이 보내 주신 남녀 무당 캐릭터(배경 제거)를 밤하늘·촛불·오행 마법진 위에 띄웁니다.
 *  · 점사는 딱 열 가지. 고르면 방울이 울리고, 저장된 사주(일간·오행·용신·2027 세운)와
 *    오늘의 기운을 얹어 그 사람만의 답을 무당 말투로 타자기처럼 풀어 줍니다.
 */
(function (global) {
  "use strict";

  var S = global.Saju;
  var LS_CAST = "bokchae.mudang.cast.v1";
  var LS_GENDER = "unmyeong.gender.v1";     /* 앱이 저장한 이용자 성별 */

  var CAST_INFO = {
    male: {
      name: "청운", role: "박수 · 청운", tag: "1:1 점사",
      alt: "은빛 방울을 든 박수 청운",
      img: "assets/mudang-male.webp",
      boot: "…허. 어서 앉게. 향이 그대를 기다리고 있었다."
    },
    female: {
      name: "월하", role: "만신 · 월하", tag: "1:1 점사",
      alt: "은빛 방울과 염주를 든 만신 월하",
      img: "assets/mudang-female.webp",
      boot: "…어서 와. 방울이 울린 걸 보니, 오늘 볼 일이 있는 사람이네."
    }
  };

  var EH = { 목: "木", 화: "火", 토: "土", 금: "金", 수: "水" };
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

  /* ───────── 무당 말투 ───────── */
  var OPEN = {
    male: [
      "허— 향이 한 번 크게 흔들렸구나. 그대 물음은 신이 먼저 들었다.",
      "앉게. 촛불을 보게, 불꽃이 그대 쪽으로 눕는구나.",
      "방울을 흔들어 보니 소리가 길게 남는구나. 좋은 물음이다.",
      "…조용히 하게. 지금 그대 사주에서 말이 나오고 있으니.",
      "신령이 내려앉았다. 그대는 묻고, 나는 그 소리만 옮길 뿐이다.",
      "어두운 방에 촛불 하나면 족하지. 그대 물음부터 펼쳐 보자."
    ],
    female: [
      "어머, 방울이 먼저 울었네. 그대 마음, 벌써 알아들은 모양이지?",
      "그대, 눈을 감아. 내가 사주를 펴 볼 테니 숨을 고르렴.",
      "아이고야— 오늘 들어온 물음 중에 제일 밝은 기운이야, 이건.",
      "촛불이 반짝했네. 그대에게 할 말이 있다는 뜻이지.",
      "자, 손 내밀어. 내 방울 소리만 따라오면 돼.",
      "이건 그냥 지나칠 물음이 아니야. 한 글자도 흘리지 마."
    ]
  };
  var CLOSE = {
    male: [
      "…이것이 오늘 그대 사주에서 읽힌 바다. 나머지는 그대 몫이다.",
      "신은 말을 아끼라고 했다. 그르지 말고 새겨라.",
      "촛불이 다 타기 전에 하나만 정하라. 하나면 족하다.",
      "허— 무겁게 들어라. 무거운 말이 오래 남는다.",
      "방울 소리 여운이 길다. 그 여운이 곧 그대 답이다."
    ],
    female: [
      "…이만큼이 오늘 그대에게 열린 말이야. 나머지는 그대가 골라.",
      "내 말이 다 맞을 필요는 없어. 다만 마음에 걸리는 한 줄은 진짜야.",
      "방울 소리 여운이 남았지? 그 여운이 그대 답이야.",
      "오늘은 여기까지. 촛불이 꺼지기 전에 한 번만 더 생각해 봐.",
      "그대가 이미 알고 있던 걸, 내가 방울로 대신 울린 것뿐이야."
    ]
  };

  var QS = [
    { q: "올해 내 재물운은 언제 크게 열릴까요?", ic: "💰", build: qMoney },
    { q: "이번 주 로또·횡재수 기운이 있나요?", ic: "🎱", build: qLotto },
    { q: "지금 고민 중인 일·사업, 밀어붙여도 될까요?", ic: "💼", build: qWork },
    { q: "조심해야 할 사람이나 구설수가 있나요?", ic: "🛡️", build: qGuard },
    { q: "올해 연애·인연운은 어떻게 흐르나요?", ic: "💕", build: qLove },
    { q: "건강에서 꼭 챙겨야 할 부분이 있나요?", ic: "🌿", build: qHealth },
    { q: "나에게 복을 가져다줄 귀인의 방향과 시기는요?", ic: "✨", build: qHelper },
    { q: "막혀 있는 돈길을 뚫는 오늘의 비책은요?", ic: "🔑", build: qRemedy },
    { q: "내 사주에 부족한 기운과 행운의 색·숫자는요?", ic: "🎨", build: qElement },
    { q: "오늘 하루 내가 꼭 새겨야 할 점사 한마디는요?", ic: "🕯️", build: qToday }
  ];

  var NUDGE = "그대 생년월일은 아직 이 방에 들어오지 않았다. 넣어 주면 그대 일간과 용신을 얹어 다시 봐 주마.";

  var state = {
    cast: "male", q: -1, typing: false, timer: null, seed: 1, inited: false, initedStage: false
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
  function reduced() { return !!(global.matchMedia && global.matchMedia("(prefers-reduced-motion: reduce)").matches); }
  function pick(arr, n) { return arr[Math.abs(n) % arr.length]; }
  function clean(s) { return String(s || "").replace(/\s+/g, " ").trim(); }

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

  /* ───────── 열 가지 점사 ───────── */

  /* 1. 재물운 */
  function qMoney(c) {
    if (!c.a || !c.ny || !c.f) {
      return {
        t: "재물은 때를 아는 사람에게만 문을 연다. 그대가 어느 쪽인지는 사주를 봐야 알겠으나, 들어온 돈을 어디에 두는지가 먼저다. " + NUDGE,
        q: "벌 때보다 지킬 때를 정하라. 그 순서 하나가 그대 통장을 바꾼다."
      };
    }
    var a = c.a, ny = c.ny, f = c.f;
    var jae = CON[a.dayEl];
    var where = ny.roles.stem === "재성" && ny.roles.branch === "재성" ? "천간과 지지 양쪽에서"
      : ny.roles.stem === "재성" ? "천간에서"
      : ny.roles.branch === "재성" ? "지지에서" : null;
    var good = mon(ny.good), bad = mon(ny.caution);
    var t = "그대 일간은 " + a.dayStemName + " — 재물은 " + el(jae) + " 자리에서 붙는 사주다. ";
    t += where
      ? "정미년엔 그 재물 기운이 " + where + " 들어온다. 벌어들인 것이 그대로 남는 해다. "
      : "정미년엔 재물이 세운으로 곧장 들어오지 않는다. 새 판을 벌이면 힘만 새고, 이미 벌여 둔 판에서 돈이 난다. ";
    t += "재물운은 " + ny.domains[0].score + "점. 문이 크게 열리는 달은 " + (good || "—") + "이다. ";
    t += "오늘 " + f.gz.hanja + "일의 재물운은 " + f.wealth + "점. " + f.luckyTime + "에 " + f.luckyDir + "을 등지고 앉아라. 그때 쥔 돈이 오래 남는다.";
    if (bad) t += " " + bad + "은 문이 닫히는 달이니, 큰 지출과 보증은 그 앞 달로 미뤄라.";
    return {
      t: t,
      q: (good ? good.split("·")[0] : "열리는 달") + "에 들어온 돈은 쥐고, " + (bad ? bad.split("·")[0] : "닫히는 달") + "에 나갈 돈은 미뤄라."
    };
  }

  /* 2. 횡재수 */
  function qLotto(c) {
    var f = c.f;
    var sat = new Date().getDay() === 6;
    var head = sat ? "오늘은 토요일, 추첨의 밤이다. 방울이 유난히 길게 울렸다. " : "";
    if (!c.a || !f) {
      return {
        t: head + "횡재수는 사주에 홈이 있어야 붙는 것이 아니다. 그날의 기운과 그 사람의 그릇이 맞아야 붙는다. " +
          "그대 그릇의 크기를 모르니, 오늘은 크게 걸지 말고 작게 몇 번 굴리는 쪽을 권한다. " + NUDGE,
        q: "오늘의 횡재는 '크게 한 번'이 아니라 '작게 몇 번'에 붙는다."
      };
    }
    var a = c.a, ny = c.ny;
    var t = head;
    t += "횡재수는 " + el(a.lacking[0]) + " 기운이 도는 날에 붙는다. 그대는 그 기운이 얇아 스스로 문을 열어야 하는 사주다. ";
    t += "오늘은 " + f.gz.hanja + "일 — " + f.relText + ". 재물운 " + f.wealth + "점이면 크게 거는 판이 아니다. 작게 여러 번 굴리는 판이다. ";
    t += "그대 손에 붙는 수는 " + f.lucky.join("·") + ". ";
    if (ny) t += "정미년 용신 " + el(ny.yong) + "의 수 " + NUMS[ny.yong].slice(0, 4).join("·") + "도 함께 봐라. ";
    t += "때는 " + f.luckyTime + ", 방위는 " + f.luckyDir + ".";
    return { t: t, q: "잡히면 놓지 말고, 잃어도 하루가 흔들리지 않는 만큼만 걸어라." };
  }

  /* 3. 일·사업 */
  function qWork(c) {
    if (!c.a || !c.ny) {
      return {
        t: "지금 벌인 일이 무거운지 가벼운지는 그대 사주가 안다. 다만 하나는 지금 말해 줄 수 있다 — 벌인 일이 셋을 넘으면, 그중 둘은 그대를 살리지 않고 그대의 시간을 먹는다. " + NUDGE,
        q: "하나만 남기고 나머지는 접어라. 그 하나가 그대를 먹여 살린다."
      };
    }
    var a = c.a, ny = c.ny;
    var gwan = CON_BY[a.dayEl];
    var hasGwan = ny.roles.stem === "관성" || ny.roles.branch === "관성";
    var w = ny.domains[1];
    var good = mon(ny.good), bad = mon(ny.caution);
    var t = "일은 " + el(gwan) + " 기운이 그대를 누르는 자리다. ";    t += hasGwan
      ? "정미년엔 그 기운이 세운으로 들어와 책임이 값으로 매겨진다. 맡은 만큼 이름이 남는 해다. "
      : "정미년엔 책임이 세운으로 오지 않는다. 새로 크게 벌이기보다, 벌여 둔 것을 끝내는 쪽이 남는다. ";
    t += "일운은 " + w.score + "점. " + (w.score >= 72
      ? "밀어붙여도 된다. 지금이 그대 판을 키울 때다. "
      : "밀어붙이면 중간에 힘이 빠진다. 속도를 줄이고 하나에 몰아라. ");
    if (ny.dayClash) t += "다만 일지가 세운과 충이라 사람과 담당이 바뀌는 일이 생긴다. 구두 약속 말고 문서로 남겨라. ";
    t += "미는 때는 " + (good || "—") + ", 힘을 빼는 때는 " + (bad || "—") + "이다.";
    return {
      t: t,
      q: w.score >= 72
        ? (good ? good.split("·")[0] : "지금") + "에 값을 불러라. 값을 부르는 것을 미루면 그대 일은 값이 아니라 호의가 된다."
        : "지금은 벌이지 말고 끝내라. 끝낸 일 하나가 새 일 셋보다 그대를 살린다."
    };
  }

  /* 4. 구설·조심할 사람 */
  function qGuard(c) {
    if (!c.a || !c.ny) {
      return {
        t: "그대를 흔드는 사람은 늘 비슷한 얼굴로 온다. 처음엔 그대 편인 척하고, 나중에 그대 말을 옮긴다. 그런 사람이 나타나면 말리지 말고 자리를 떠라. " + NUDGE,
        q: "말은 줄이고 문서는 늘려라. 그게 그대의 방패다."
      };
    }
    var ny = c.ny, gi = ny.gi;
    var bad = mon(ny.caution);
    var t = "그대 사주를 누르는 기운은 " + el(gi) + " — 그 기운의 사람이 그대 말을 흔든다. " + (PERSON_GI[gi] || "");
    t += (ny.dayClash
      ? " 일지가 흔들리는 해라, 가까운 사람과의 말이 크게 번지기 쉽다."
      : " 올해 그대 말은 크게 번지지 않는다. 다만 오해가 오래 남는다.");
    t += " 흔들리는 달은 " + (bad || "—") + ". 그 달엔 말을 절반으로 줄이고, 정산과 약속만 문서로 남겨라.";
    t += " 구설은 막는 것이 아니라, 재료를 주지 않는 것이다.";
    return { t: t, q: "그 사람 앞에서 그대는 세 마디만 하라. 나머지는 그대 장부에 적어 두어라." };
  }

  /* 5. 연애·인연 */
  function qLove(c) {
    if (!c.a || !c.ny) {
      return {
        t: "인연은 새로 찾는 것이 아니라, 이미 지나간 자리에서 다시 부르는 것이다. 그대가 누구를 오래 기억하는지, 그게 그대 사주다. " + NUDGE,
        q: "새 사람을 찾기 전에, 잊지 못한 사람의 이름을 한 번 불러 보라."
      };
    }
    var a = c.a, ny = c.ny;
    var spouseRole = c.gender === "female" ? "관성" : "재성";
    var spouseEl = c.gender === "female" ? CON_BY[a.dayEl] : CON[a.dayEl];
    var has = ny.roles.stem === spouseRole || ny.roles.branch === spouseRole;
    var good = mon(ny.good);
    var t = "인연은 " + el(spouseEl) + " 기운에서 온다. 색은 " + COLOR[spouseEl] + ", 방위는 " + DIR[spouseEl] + " — 그 쪽에서 걸어오는 사람, 혹은 그대가 먼저 건네야 하는 자리다. ";
    t += has
      ? "정미년엔 그 기운이 세운에 들어와, 인연이 실제로 모습을 드러낸다. "
      : "정미년엔 그 기운이 세운으로 곧장 오지 않는다. 소개와 재회처럼 이미 있던 길로 온다. ";
    t += "연운은 " + ny.domains[3].score + "점. " + (ny.harmony
      ? "일지가 세운과 화합하니 오래가는 인연이 붙는다. 서두르지 않아도 된다. "
      : (ny.dayClash
        ? "일지가 충이라 짧게 스치는 인연이 많다. 붙잡으려 할수록 멀어진다. "
        : "크게 요동치지 않으니, 자주 보는 사람에게 마음을 두어라. "));
    t += "인연이 트이는 달은 " + (good || "—") + "이다.";
    return { t: t, q: (good ? good.split("·")[0] : "그 달") + "에 만난 사람에게는 그대 이야기를 절반만 하라. 나머지 절반은 그 사람이 물어 오게 하라." };
  }

  /* 6. 건강 */
  function qHealth(c) {
    if (!c.a || !c.ny) {
      return {
        t: "몸은 그대가 미루는 것을 가장 오래 기억한다. 잠이 먼저 무너지고, 그다음이 소화다. 오늘은 잠든 시각을 한 번 적어 보라. " + NUDGE,
        q: "잠이 6시간 아래로 내려간 날이 사흘이면, 그 주 결정은 모두 미뤄라."
      };
    }
    var a = c.a, ny = c.ny, weak = a.lacking[0];
    var t = "몸에서 먼저 신호가 오는 곳은 " + BODY[weak] + " — " + subj(weak) + " 얇은 사주다. ";
    t += "정미년은 불과 흙이 그대를 쓰는 해라, 잠이 먼저 무너지고 그다음이 소화다. ";
    t += "건강운은 " + ny.domains[2].score + "점. " + TIP[weak] + " ";
    t += "숨이 끊기는 운동(빠르게 걷기·계단)을 주 세 번. 그게 이 사주에 맞는 약이다.";
    return { t: t, q: "잠을 줄여 벌어들인 돈은, 나중에 잠으로 갚아야 한다. 오늘은 11시 전에 누워라." };
  }

  /* 7. 귀인 */
  function qHelper(c) {
    if (!c.a || !c.ny) {
      return {
        t: "귀인은 하늘에서 오지 않는다. 그대가 한 번 웃어 준 사람, 그대 이야기를 끝까지 들은 사람 — 그중 하나가 귀인이다. " + NUDGE,
        q: "먼저 손을 내미는 사람이 귀인이다. 오늘 한 사람에게 먼저 인사하라."
      };
    }
    var a = c.a, ny = c.ny;
    var inEl = GEN_BY[a.dayEl];
    var good = mon(ny.good);
    var t = "귀인은 " + el(inEl) + " 기운의 사람이다. " + (PERSON_IN[inEl] || "") + " ";
    t += "그 사람은 " + DIR[inEl] + "에서 오고, " + TIME[inEl] + "에 만나면 말이 잘 통한다. ";
    t += "그 기운의 색은 " + COLOR[inEl] + " — 만나는 자리에 그 색을 하나 두어라. ";
    t += "시기는 " + (good || "—") + ". 그 달에 먼저 다가오는 사람이 그대 귀인이다.";
    return { t: t, q: (good ? good.split("·")[0] : "그 달") + "에 먼저 손 내미는 사람을 놓치지 마라. 귀인은 두 번 오지 않는다." };
  }

  /* 8. 돈길 뚫는 비책 */
  function qRemedy(c) {
    if (!c.a || !c.ny) {
      return {
        t: "막힌 돈길은 큰 결심이 아니라 작은 정리에서 열린다. 미뤄 둔 결제 하나, 끊지 않은 구독 하나 — 그게 새는 구멍이다. " + NUDGE,
        q: "오늘 안에 끝낼 한 가지를 정하라. 그것이 그대의 비책이다."
      };
    }
    var a = c.a, ny = c.ny;
    var y = ny.yong;
    var bad = mon(ny.caution);
    var act = ny.dayClash
      ? "돈이 오가는 약속은 문자로 남기고, 보증과 공동명의는 올해 서지 마라."
      : (CON[a.dayEl] === ny.gi
        ? "수익금의 30%는 손대지 않는 계좌로 먼저 옮기고, 남은 돈으로만 판단하라."
        : "큰 지출은 용신 " + el(y) + "의 수 " + NUMS[y].slice(0, 3).join("·") + "가 붙는 날로 미루고, 결제 전 하루를 두어라.");
    var t = "막힌 돈길은 " + el(y) + "로 뚫는다. 용신의 수는 " + NUMS[y].slice(0, 3).join("·") + ", 방위는 " + DIR[y] + ", 때는 " + TIME[y] + "다. ";
    t += "오늘 그대가 할 일은 하나다 — " + act + " ";
    t += "결제·서명·정산은 " + TIME[y] + "에 몰아넣고, 통화는 " + DIR[y] + " 자리에서 하라.";
    if (bad) t += " " + bad + "엔 새 계약을 잡지 말고, 그 앞 달에 미리 끝내라.";
    return { t: t, q: "돈은 큰 결심이 아니라, 오늘 끝낸 작은 정리 하나에서 열린다." };
  }

  /* 9. 부족한 기운·색·숫자 */
  function qElement(c) {
    if (!c.a) {
      return {
        t: "사주에 무엇이 모자란지는 그대 생년월일을 받아야 알 수 있다. 다만 지금 말해 줄 수 있는 것은, 그대가 지금 쓰는 색과 숫자가 그대를 이미 조금 돕고 있다는 것이다. " + NUDGE,
        q: "오늘 입은 옷의 색을 기억하라. 그 색이 그대에게 편한 색이다."
      };
    }
    var a = c.a, lack = a.lacking[0], strong = a.strongest[0];
    var lackN = a.counts[lack] || 0;
    var t = "그대 사주에서 모자란 것은 " + el(lack) + " — " + (lackN === 0 ? "한 자도 없다" : lackN + "자뿐이다") + ". 넘치는 것은 " + el(strong) + " " + a.counts[strong] + "자다. ";
    t += "모자란 기운은 색으로 채운다. " + COLOR[lack] + " — 지갑, 옷깃, 손목에 하나. 방위는 " + DIR[lack] + ", 때는 " + TIME[lack] + ". ";
    t += "그 기운의 수는 " + NUMS[lack].join("·") + " — 이 다섯 수가 그대 손에 붙는 수다. ";
    t += "넘치는 " + top(strong) + " 밖으로 풀어야 한다. 말로, 글로, 움직임으로.";
    return { t: t, q: COLOR[lack] + " 하나, " + DIR[lack] + " 자리 하나, 수 " + NUMS[lack][0] + " 하나. 이 셋이 그대의 부적이다." };
  }

  /* 10. 오늘의 점사 */
  function qToday(c) {
    var f = c.f;
    if (!f) {
      return {
        t: "오늘의 기운은 아직 펼치지 못했다. 다만 어제의 그대를 보니, 오늘은 새로 벌이기보다 하나를 끝내는 날이다. " + NUDGE,
        q: "오늘은 벌이지 말고, 새는 것을 막아라."
      };
    }
    var t = "오늘은 " + f.gz.hanja + "일, 재물운은 " + f.wealth + "점이다. ";
    t += (REL_LINE[f.relation] || REL_LINE.neutral) + " ";
    if (c.a) t += "그대 사주의 얇은 " + obj(c.a.lacking[0]) + " 오늘 기운이 한 번 채워 주는지 보아라 — 채워 준다면 그 일은 오늘 시작해도 된다. ";
    t += "행운의 수는 " + f.lucky.join("·") + ", 때는 " + f.luckyTime + ", 방위는 " + f.luckyDir + ".";
    return {
      t: t,
      q: f.wealth >= 70
        ? "오늘은 버는 날이 아니라 지키는 날로 만들어라. 지킨 돈이 다음 주의 씨앗이 된다."
        : "오늘은 벌이지 말고 새는 것을 막아라. 막은 하나가 번 것 셋이다."
    };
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
    if (opts.speak !== false && state.q < 0) {
      typeOut(castInfo().boot, "");
    }
  }

  /* 타자기 */
  function typeOut(text, quote) {
    var box = $("#mdText");
    if (!box) return;
    if (state.timer) { clearInterval(state.timer); state.timer = null; }
    state.typing = true;
    box.textContent = "";
    box.scrollTop = 0;
    var oldQ = document.querySelector("#mdBubble .md-quote");
    if (oldQ) oldQ.remove();
    var live = $("#mdLive");
    if (live) live.textContent = "";

    var i = 0;
    var full = text;

    function finish() {
      if (state.timer) { clearInterval(state.timer); state.timer = null; }
      state.typing = false;
      box.innerHTML = escapeHtml(full);
      showQuote(quote);
      if (live) live.textContent = full + (quote ? " " + quote : "");
    }

    if (reduced()) { finish(); return; }

    state.timer = setInterval(function () {
      i += 1;
      box.innerHTML = escapeHtml(full.slice(0, i)) + '<span class="md-caret" aria-hidden="true">▍</span>';
      box.scrollTop = box.scrollHeight;
      if (i >= full.length) finish();
    }, 13);
    box._finish = finish;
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

  function escapeHtml(s) {
    return String(s == null ? "" : s).replace(/[&<>"]/g, function (ch) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[ch];
    });
  }

  function factsHtml(c) {
    var out = [];
    if (c.a) {
      out.push("일간 <b>" + c.a.dayStemName + "</b>");
      out.push("부족 <b>" + el(c.a.lacking[0]) + "</b>");
      out.push("강한 <b>" + el(c.a.strongest[0]) + "</b>");
    }
    if (c.ny) out.push("2027 용신 <b>" + el(c.ny.yong) + "</b>");
    if (c.f) out.push("오늘 <b>" + c.f.gz.hanja + "일</b>");
    if (c.f) out.push("재물운 <b>" + c.f.wealth + "</b>");
    if (!out.length) return "";
    return out.map(function (h) { return '<span class="md-fact">' + h + "</span>"; }).join("");
  }

  function ask(qi) {
    var c = ctx();
    var item = QS[qi];
    if (!item) return;
    state.q = qi;
    state.seed += 1;

    var root = $("#mudang");
    if (root) {
      Array.prototype.forEach.call(root.querySelectorAll(".md-q"), function (b, i) {
        var on = i === qi;
        b.classList.toggle("on", on);
        b.setAttribute("aria-pressed", on ? "true" : "false");
      });
      var facts = $("#mdFacts");
      if (facts) facts.innerHTML = factsHtml(c);
      var stage = $("#mdStage");
      if (stage && !reduced()) {
        stage.classList.add("ringing", "casting");
        var rip = document.createElement("span");
        rip.className = "md-ripple";
        var rip2 = document.createElement("span");
        rip2.className = "md-ripple two";
        stage.appendChild(rip); stage.appendChild(rip2);
        setTimeout(function () { stage.classList.remove("ringing"); }, 760);
        setTimeout(function () { stage.classList.remove("casting"); }, 3600);
        setTimeout(function () { rip.remove(); rip2.remove(); }, 1400);
      }
    }

    var built = item.build(c);
    var open = pick(OPEN[state.cast] || OPEN.male, state.seed * 7 + qi);
    var close = pick(CLOSE[state.cast] || CLOSE.male, state.seed * 13 + qi * 3);
    var text = clean(open + " " + built.t + " " + close);
    typeOut(text, built.q);
  }

  function buildQuestions(root) {
    var wrap = $("#mdQs");
    if (!wrap) return;
    wrap.innerHTML = QS.map(function (item, i) {
      var n = (i + 1 < 10 ? "0" : "") + (i + 1);
      return '<button type="button" class="md-q" data-md-q="' + i + '" aria-pressed="false">' +
        '<span class="ic" aria-hidden="true">' + item.ic + '</span>' +
        '<span class="tx">' + item.q + '</span>' +
        '<span class="n" aria-hidden="true">' + n + "</span></button>";
    }).join("");

    wrap.addEventListener("click", function (e) {
      var b = e.target.closest ? e.target.closest("[data-md-q]") : null;
      if (!b) return;
      ask(parseInt(b.getAttribute("data-md-q"), 10));
    });
  }

  function bind() {
    var root = $("#mudang");
    if (!root) return;
    Array.prototype.forEach.call(root.querySelectorAll("[data-md-cast]"), function (b) {
      b.addEventListener("click", function () {
        var which = b.getAttribute("data-md-cast");
        if (which === state.cast) return;
        castTo(which, { speak: false });
        if (state.q >= 0) {
          /* 같은 물음, 다른 목소리로 다시 */
          state.seed += 3;
          ask(state.q);
        } else {
          typeOut(castInfo().boot, "");
        }
      });
    });

    var bub = $("#mdBubble");
    if (bub) {
      var skip = function () {
        var box = $("#mdText");
        if (state.typing && box && box._finish) box._finish();
      };
      bub.addEventListener("click", skip);
      bub.addEventListener("keydown", function (e) {
        if (e.key === "Enter" || e.key === " ") { e.preventDefault(); skip(); }
      });
    }
  }

  function init() {
    var root = $("#mudang");
    if (!root || state.inited) return;
    state.inited = true;

    var stage = $("#mdStage");
    if (stage) buildStage(stage);

    buildQuestions();
    bind();

    /* 저장된 선택이 없으면 웹툰 점집과 같은 규칙 — 이용자 성별의 반대 캐릭터가 먼저 나옵니다 */
    var saved = load(LS_CAST, null);
    var def = (load(LS_GENDER, "male") === "female") ? "male" : "female";
    castTo(saved === "female" ? "female" : (saved === "male" ? "male" : def), { speak: false });

    var facts0 = $("#mdFacts");
    if (facts0) facts0.innerHTML = factsHtml(ctx());

    var boot = castInfo().boot;
    typeOut(boot, "");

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

  global.Mudang = { ask: ask, cast: castTo };
})(window);
