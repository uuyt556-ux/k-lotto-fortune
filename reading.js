/*! reading.js — 복채로또 '철학관 심층 풀이'
 *  · 내 사주 팔자 화면 아래에 붙는 긴 호흡의 총평입니다.
 *  · 실제 철학관 선생님이 차근차근 짚어 주듯, 사주 용어(일주·오행·용신·대운·재성)를
 *    한자와 함께 풀어 쓰고 바로 생활 처방까지 이어지게 구성했습니다.
 *  · 계산은 saju.js의 만세력·오행 분석을 그대로 쓰고, 여기서는 '말'을 만듭니다.
 */
(function (global) {
  "use strict";

  var S = global.Saju;

  var GEN = { 목: "화", 화: "토", 토: "금", 금: "수", 수: "목" };      /* 상생 */
  var CON = { 목: "토", 토: "수", 수: "화", 화: "금", 금: "목" };      /* 상극 */
  var GEN_BY = { 화: "목", 토: "화", 금: "토", 수: "금", 목: "수" };   /* 나를 생하는 */
  var CON_BY = { 토: "목", 수: "토", 화: "수", 금: "화", 목: "금" };   /* 나를 극하는 */

  /* ───────── 십간(十天干) 성정 ───────── */
  var STEM = {
    0: { nick: "큰 나무", img: "하늘을 향해 곧게 뻗은 큰 나무", trait: "앞에 나서서 길을 열고, 한번 세운 원칙은 잘 굽히지 않습니다. 사람들이 무의식적으로 기대는 기둥 같은 기운입니다.", like: "명분이 서는 일, 새로 시작하는 일, 사람을 가르치고 이끄는 자리", hate: "말 바꾸기, 뒤에서 하는 잔꾀, 목적 없는 모임", work: "기획·개척·교육·총괄" },
    1: { nick: "덩굴과 화초", img: "담장을 타고 오르는 덩굴과 이른 봄의 화초", trait: "부드러워 보이지만 어디에도 붙어 살아남는 끈기가 있습니다. 사람의 마음을 읽는 감각이 좋아, 강하게 밀기보다 흐름을 타고 이깁니다.", like: "사람 사이의 조율, 오래된 인연, 섬세한 손끝의 일", hate: "무뚝뚝한 정면충돌, 갑작스러운 판 바꾸기", work: "영업·기획·콘텐츠·중재" },
    2: { nick: "태양", img: "한낮의 태양", trait: "숨기지 못하는 사람입니다. 기분이 얼굴에 다 드러나고, 좋으면 크게 좋아해 주변까지 밝힙니다. 뒤끝이 적은 대신 말이 먼저 나가는 법이 있습니다.", like: "무대, 발표, 사람을 모으는 일, 시원한 승부", hate: "의심과 뒷말, 답답한 대기", work: "홍보·영업·방송·조직 대표" },
    3: { nick: "촛불", img: "어둠을 밝히는 촛불과 모닥불", trait: "겉은 조용한데 안이 뜨겁습니다. 한 사람에게 깊게 마음을 주고, 남이 모르는 디테일을 오래 기억합니다. 그만큼 상처도 안으로 오래 삭힙니다.", like: "한 사람과의 깊은 대화, 밤의 사색, 손으로 만드는 일", hate: "무시, 조롱, 내 편이 없는 자리", work: "전문직·연구·상담·디자인" },
    4: { nick: "산", img: "구름을 이고 있는 큰 산", trait: "쉽게 흔들리지 않고, 한번 맡으면 끝까지 갑니다. 사람을 품는 그릇이 크지만, 그만큼 자기 고집을 세울 때 주위가 힘들어합니다.", like: "책임지는 자리, 오래 쌓는 일, 부동산·땅·조직 관리", hate: "계획 없는 변동, 가벼운 약속", work: "관리·부동산·행정·총무" },
    5: { nick: "밭흙", img: "곡식을 기르는 기름진 밭흙", trait: "실속을 아는 사람입니다. 화려한 말보다 실제로 남는 것을 챙기고, 남이 싫어하는 잔일을 묵묵히 해냅니다. 속으로 계산이 빠릅니다.", like: "현실적인 이익, 꾸준한 저축, 손에 잡히는 성과", hate: "허세, 떠먹여 주기만 하는 관계", work: "재무·회계·유통·실무 관리" },
    6: { nick: "바위와 도끼", img: "쪼개지지 않는 바위와 잘 드는 도끼", trait: "결단이 빠르고 의리가 있습니다. 옳다고 믿으면 밀어붙이고, 뒤로 빠지는 사람을 싫어합니다. 말이 직선이라 정이 없어 보일 때가 있습니다.", like: "정면 승부, 의리 있는 사람, 결판나는 일", hate: "우유부단, 책임 회피", work: "영업·법무·제조·현장 지휘" },
    7: { nick: "보석과 칼날", img: "빛을 머금은 보석과 서릿발 같은 칼날", trait: "감각이 예민하고 완성도를 따집니다. 예쁜 것과 촌스러운 것을 정확히 가려내며, 자기 기준에 못 미치면 쉽게 넘기지 않습니다.", like: "정갈한 것, 정확한 약속, 품위 있는 자리", hate: "지저분함, 대충 하는 일, 무례", work: "금융·품질·디자인·미용·정밀 업무" },
    8: { nick: "큰 바다", img: "끝이 보이지 않는 바다와 큰 강", trait: "그릇이 넓고 큰 그림을 그립니다. 사람을 가리지 않고 받아들이며, 움직임과 변화 속에서 기회를 잡습니다. 다만 마음이 넓은 만큼 돈도 크게 들어오고 크게 나갑니다.", like: "새로운 판, 이동과 확장, 큰 거래", hate: "옹졸한 간섭, 좁은 울타리", work: "사업·무역·물류·플랫폼" },
    9: { nick: "이슬과 샘물", img: "새벽 이슬과 마르지 않는 샘물", trait: "직관이 빠르고 마음이 섬세합니다. 남의 기분을 먼저 읽고, 말하지 않아도 알아주기를 바랍니다. 생각이 많아 밤에 혼자 오래 뒤척입니다.", like: "조용한 배려, 감성적인 것, 깊은 신뢰", hate: "무심한 말투, 소란한 자리", work: "상담·기획·글·예술·서비스" }
  };

  /* ───────── 십이지(地支) 결 ───────── */
  var BRANCH = {
    0: { nick: "쥐", line: "밤에 눈이 밝은 쥐의 자리라, 남이 자는 시간에 정보를 먼저 줍습니다." },
    1: { nick: "소", line: "겨울 밭을 갈아 두는 소의 자리라, 느려 보여도 결국 끝을 봅니다." },
    2: { nick: "호랑이", line: "봄의 기세를 처음 여는 호랑이의 자리라, 시작하는 힘이 남보다 셉니다." },
    3: { nick: "토끼", line: "새벽 풀숲의 토끼의 자리라, 부드러운데도 위기 감각이 빠릅니다." },
    4: { nick: "용", line: "안개 낀 골짜기의 용의 자리라, 크게 되지만 때를 기다려야 합니다." },
    5: { nick: "뱀", line: "한낮의 뱀의 자리라, 겉으로 드러내지 않고 조용히 판을 봅니다." },
    6: { nick: "말", line: "달리는 말의 자리라, 몸이 가볍고 움직이면 기회가 따라옵니다." },
    7: { nick: "양", line: "여름 언덕의 양의 자리라, 온순하지만 자기 무리는 확실히 챙깁니다." },
    8: { nick: "원숭이", line: "나무 위 원숭이의 자리라, 재치와 순발력으로 판을 바꿉니다." },
    9: { nick: "닭", line: "해 질 무렵 닭의 자리라, 마무리와 정리가 정확합니다." },
    10: { nick: "개", line: "저녁 마당의 개의 자리라, 한번 정 붙이면 끝까지 지킵니다." },
    11: { nick: "돼지", line: "겨울 깊은 물의 돼지 자리라, 베푸는 만큼 결국 돌아오는 복이 있습니다." }
  };

  var ELEM = {
    목: {
      h: "木", thing: "나무", img: "봄의 새순과 곧게 자란 나무",
      over: [
        "생각이 가지를 치듯 뻗어 나가, 시작하는 일은 많은데 마무리되는 일이 적습니다. 머릿속에 늘 서너 개의 계획이 동시에 떠 있습니다.",
        "그래서 남들은 부러워하지만, 정작 본인은 '다 벌려 놓고 하나도 못 끝냈다'는 조급함을 안고 삽니다."
      ],
      lack: [
        "뿌리가 얕으면 바람에 흔들립니다. 결정을 미루고, 오래 붙잡아야 할 일에서 손을 떼기 쉽습니다.",
        "시작하는 힘이 약해 늘 남이 먼저 문을 열어 주기를 기다리는 자리가 생깁니다."
      ],
      act: "아침에 창을 열고, 새 일은 하루 하나만 꺼내 끝까지 밀어붙이는 연습이 약이 됩니다."
    },
    화: {
      h: "火", thing: "불", img: "타오르는 불꽃과 따뜻한 아궁이",
      over: [
        "감정이 빨리 달아오르고 말이 앞섭니다. 좋은 일은 크게 기뻐하고 싫은 일은 바로 티가 나서, 주변에서 표정을 금방 읽습니다.",
        "기세가 좋을 때는 누구도 못 말리지만, 그 불이 꺼지면 갑자기 모든 것이 시들해 보이는 기복이 옵니다."
      ],
      lack: [
        "속에 담아 두다가 표현할 때를 놓칩니다. 마음은 뜨거운데 전달이 안 되어 오해를 사는 자리가 반복됩니다.",
        "열정이 오래가지 않아, 시작은 하는데 '그 일이 왜 좋은지'를 남에게 설명하는 데 약합니다."
      ],
      act: "사람을 만나 이야기하고, 하고 싶은 일은 하루 안에 입 밖에 내는 것이 개운법입니다."
    },
    토: {
      h: "土", thing: "흙", img: "곡식을 기르는 밭과 든든한 산",
      over: [
        "고집과 걱정이 함께 많습니다. 변동을 싫어하고 익숙한 것을 지키려 해서, 판이 바뀌는 자리에서 한 박자 늦습니다.",
        "대신 맡은 일은 배신하지 않습니다. 사람들은 '결국 해내는 사람'으로 기억합니다."
      ],
      lack: [
        "중심이 흔들려 약속이 자주 바뀌고, 돈이 들어와도 남는 자리가 만들어지지 않습니다.",
        "몸으로 버티는 힘이 약해, 일이 몰리면 곧장 위장과 잠부터 무너집니다."
      ],
      act: "숫자를 정리하고, 저녁 시간과 식사 시간을 일정하게 고정하는 것이 재물과 건강을 함께 잡습니다."
    },
    금: {
      h: "金", thing: "쇠", img: "잘 벼린 칼과 단단한 바위",
      over: [
        "칼같이 끊고 원칙이 강합니다. 옳고 그름이 분명해 신뢰는 두터운데도, 정이 적어 보여 사람이 조금씩 멀어집니다.",
        "완벽을 따지다 마무리 문턱에서 스스로를 몰아세우는 버릇이 있습니다."
      ],
      lack: [
        "마무리가 약하고 결단이 늦습니다. 좋은 기회를 눈앞에 두고 '조금만 더 확인하자'며 놓치는 자리가 생깁니다.",
        "경계를 긋지 못해 남의 부탁을 다 받아 안고 나서 뒤에 후회합니다."
      ],
      act: "미뤄 둔 결제·정산·연락을 오늘 안에 끝내고, 집 안의 물건을 하나씩 정리하세요."
    },
    수: {
      h: "水", thing: "물", img: "깊은 바다와 마르지 않는 샘",
      over: [
        "생각이 많아 밤에 뒤척입니다. 정보는 남보다 빨리 줍지만, 결정을 내리기까지 물속에서 오래 헤엄칩니다.",
        "돈도 물처럼 들어오고 물처럼 나갑니다. 통장에 자리 잡기 전에 새는 구멍이 늘 하나 있습니다."
      ],
      lack: [
        "정보와 흐름을 놓칩니다. 남들이 이미 아는 소식을 늦게 듣고, 목이 마른 듯 조급해집니다.",
        "허리와 신장이 먼저 신호를 보냅니다. 물을 안 챙겨 마시는 습관이 그대로 몸에 쌓입니다."
      ],
      act: "물을 자주 마시고, 큰 결정은 밤이 아니라 오전에 내리는 습관을 들이세요."
    }
  };

  var ROLE = {
    비겁: { name: "비겁(比劫)", mean: "나와 같은 기운" },
    식상: { name: "식상(食傷)", mean: "내가 밖으로 내보내는 기운" },
    재성: { name: "재성(財星)", mean: "내가 다스리는 재물의 자리" },
    관성: { name: "관성(官星)", mean: "나를 누르고 책임을 지우는 자리" },
    인성: { name: "인성(印星)", mean: "나를 살리고 감싸 주는 자리" }
  };

  var ROLE_FLOW = {
    비겁: "사람이 몰리고 경쟁과 지출이 함께 늘어나는 시기입니다. 동업·모임·가족 사이로 돈이 오가니, 나눌 몫을 미리 정해 두어야 남는 것이 있습니다.",
    식상: "벌려 놓고 알리는 일이 많아지는 시기입니다. 말과 손이 바빠지고 새로운 채널·상품·작업이 생기며, 그중 하나가 평생 밥벌이가 됩니다.",
    재성: "재물과 현실이 눈에 보이기 시작하는 시기입니다. 결혼·계약·집·사업장처럼 '책임이 따르는 돈'이 들어오니, 감당할 그릇을 함께 키워야 합니다.",
    관성: "직책과 책임이 붙는 시기입니다. 시험·심사·계약·관청 일이 생기고 남의 눈이 신경 쓰이지만, 그 자리를 버티면 이름과 값이 남습니다.",
    인성: "배움과 후원이 들어오는 시기입니다. 자격·문서·공부·건강 회복처럼 나를 채우는 일이 잘 되고, 누군가의 도움으로 판이 열립니다."
  };

  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) {
      return ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c];
    });
  }
  function pad(n) { return (n < 10 ? "0" : "") + n; }

  /* 받침에 따라 조사를 고릅니다 (이가 / 을를 / 은는 / 과와) */
  function josa(word, pair) {
    var t = String(word || "").replace(/[()\s]/g, "");
    if (!t) return pair.charAt(0);
    var c = t.charCodeAt(t.length - 1);
    var hasJong = (c - 0xAC00) % 28 !== 0;
    if (c < 0xAC00 || c > 0xD7A3) hasJong = false;
    return hasJong ? pair.charAt(0) : pair.charAt(1);
  }

  function roleOf(me, el) {
    if (el === me) return "비겁";
    if (el === GEN[me]) return "식상";
    if (el === CON[me]) return "재성";
    if (el === CON_BY[me]) return "관성";
    return "인성";
  }

  /* ───────── 간이 대운 ─────────
     · 순행/역행은 년간의 음양과 성별로 정합니다.
     · 대운수(몇 살부터 대운이 바뀌는지)는 태어난 날에서 가장 가까운 절기까지의 날수를 3으로 나눠 잡습니다.
       (절기 시각까지 초 단위로 맞추지 않은 '간이' 계산이라 ±1년 차이가 날 수 있습니다) */
  var TERMS = [
    { m: 2, d: 4 }, { m: 3, d: 6 }, { m: 4, d: 5 }, { m: 5, d: 6 }, { m: 6, d: 6 }, { m: 7, d: 7 },
    { m: 8, d: 8 }, { m: 9, d: 8 }, { m: 10, d: 8 }, { m: 11, d: 7 }, { m: 12, d: 7 }, { m: 1, d: 6 }
  ];

  function termDates(y) {
    return TERMS.map(function (t) { return new Date(y, t.m - 1, t.d); })
      .concat(TERMS.map(function (t) { return new Date(y + 1, t.m - 1, t.d); }))
      .concat(TERMS.map(function (t) { return new Date(y - 1, t.m - 1, t.d); }))
      .sort(function (a, b) { return a - b; });
  }

  function daewoon(birth, yStem, mStem, mBranch, gender) {
    var day = new Date(birth.solarY, birth.solarM - 1, birth.solarD);
    var list = termDates(birth.solarY);
    var forward = ((yStem % 2 === 0) === (gender === "male"));
    var near = null;
    for (var i = 0; i < list.length; i++) {
      var diff = (list[i] - day) / 86400000;
      if (forward && diff > 0 && (near === null || diff < near)) near = diff;
      if (!forward && diff < 0 && (near === null || -diff < near)) near = -diff;
    }
    var startAge = Math.max(1, Math.min(10, Math.round((near === null ? 9 : near) / 3)));
    var base = 0;
    for (var g = 0; g < 60; g++) { if (g % 10 === mStem && g % 12 === mBranch) { base = g; break; } }
    var steps = [];
    for (var k = 1; k <= 8; k++) {
      var idx = ((base + (forward ? k : -k)) % 60 + 60) % 60;
      steps.push({
        k: k,
        from: startAge + (k - 1) * 10,
        to: startAge + k * 10 - 1,
        stem: idx % 10, branch: idx % 12,
        stemEl: S.STEM_EL[idx % 10], branchEl: S.BRANCH_EL[idx % 12]
      });
    }
    return { forward: forward, startAge: startAge, steps: steps };
  }

  function ageOf(birth) {
    var now = new Date();
    var age = now.getFullYear() - birth.solarY;
    if (now.getMonth() + 1 < birth.solarM || (now.getMonth() + 1 === birth.solarM && now.getDate() < birth.solarD)) age -= 1;
    return Math.max(1, age);
  }

  var ELEM_DIR = { 목: "동쪽", 화: "남쪽", 토: "중앙·집", 금: "서쪽", 수: "북쪽" };
  var ELEM_COLORNAME = { 목: "청록색", 화: "붉은색", 토: "노란색", 금: "흰색·금색", 수: "검정·남색" };
  var ELEM_TIME = { 목: "인시·묘시(03:30~07:30)", 화: "사시·오시(09:30~13:30)", 토: "진시·미시·술시·축시", 금: "신시·유시(15:30~19:30)", 수: "자시·해시(21:30~01:30)" };
  var ELEM_JOB = { 목: "새로운 제안·기획", 화: "홍보·발표·소통", 토: "계약·저축·정리", 금: "결제·품질·마무리", 수: "이동·거래·정보" };

  var GUI_SHORT = ["지혜로운", "성실한", "용기 있는", "섬세한", "포용하는", "열정적인", "활동적인", "다정한", "영리한", "정확한", "의리 있는", "베푸는"];

  /* 오행별 몸 처방 (saju.js의 BODY_PART와 짝을 이루는 생활 조언) */
  var BODY_TIP = {
    목: "눈을 자주 쉬게 하고 스트레칭으로 옆구리를 펴 주세요.",
    화: "카페인과 늦은 술을 줄이고 잠드는 시간을 고정하세요.",
    토: "저녁은 가볍게, 식사 시간은 일정하게 두세요.",
    금: "환기를 자주 하고, 목이 칼칼하면 바로 물을 마시세요.",
    수: "물을 챙겨 마시고 허리와 무릎을 차게 두지 마세요."
  };

  /* 천을귀인(天乙貴人) — 일간별로 귀인이 서는 지지 */
  var CHEONEUL = {
    0: [1, 7], 4: [1, 7], 6: [1, 7],
    1: [0, 8], 5: [0, 8],
    2: [11, 9], 3: [11, 9],
    8: [3, 5], 9: [3, 5],
    7: [6, 2]
  };

  /* 초년에는 ROLE_FLOW의 성인 문구가 어색하므로 어린 시절용 문구를 따로 씁니다 */
  var ROLE_FLOW_CHILD = {
    비겁: "형제·친구와 어울리며 나눔과 경쟁을 배우는 시기입니다. 집안에 사람이 늘고 씀씀이가 커지는 자리가 먼저 드러납니다.",
    식상: "말과 손이 먼저 트이는 시기입니다. 어른 보기에는 말을 잘 듣지 않는 아이였을 수 있지만, 그 표현력이 자라서 훗날 밥벌이가 됩니다.",
    재성: "집안 형편이 이 무렵 한 번 크게 달라집니다. 돈을 보는 눈이 일찍 생기지만, 어린 나이에 어른 걱정을 짊어지기 쉬운 자리입니다.",
    관성: "규칙과 책임을 일찍 배우는 시기입니다. 부모와 스승의 기대가 컸고, 그 눈이 지금도 남아 있습니다.",
    인성: "배움과 보호를 받는 시기입니다. 공부·자격의 씨앗이 여기서 심어졌고, 지금의 공부 습관과 문서 취향도 이때 만들어졌습니다."
  };

  function currentDaewoon(dw, age) {
    var cur = null;
    dw.steps.forEach(function (s) { if (age >= s.from && age <= s.to) cur = s; });
    return cur;
  }

  /* ───────── 본문 조립 ───────── */
  function sajuDeep(a, birth) {
    if (!a || !birth || !birth.pillars) return "";
    var p = birth.pillars, o = S.ohaeng(a), me = a.dayEl;
    var name = "";
    try { if (global.Membership && global.Membership.displayName) name = global.Membership.displayName(); } catch (e) {}
    var who = name ? esc(name) + "님" : "사주님";
    var stem = a.dayStem, br = a.dayBranch;
    var prof = STEM[stem], bprof = BRANCH[br];
    var meH = S.ELEM_H[me];
    var strong = o.strong;
    var cnt = a.counts;
    var em = ELEM[me];
    var lack = a.lacking[0], lackEl = ELEM[lack];
    var over = a.strongest[0], overEl = ELEM[over];
    var today = new Date();
    var age = ageOf(birth);
    var gender = "male";
    try { var g = localStorage.getItem("unmyeong.gender.v1"); if (g) gender = JSON.parse(g); } catch (e2) {}
    var dw = daewoon(birth, p.pillars[3].stem, p.pillars[2].stem, p.pillars[2].branch, gender);
    var cur = currentDaewoon(dw, age);

    var hourTxt = birth.hour === null ? "태어난 시간은 모르는 채로" : S.HOUR_LABEL[Math.floor(((birth.hour * 60 + 30) % 1440) / 120)] + "에";
    var dateTxt = birth.solarY + "년 " + birth.solarM + "월 " + birth.solarD + "일";

    var out = [];

    /* ── 머리 ── */
    var guiBranches = (CHEONEUL[stem] || []).filter(function (b) {
      return [p.pillars[0].branch, p.pillars[1].branch, p.pillars[2].branch, p.pillars[3].branch].indexOf(b) >= 0;
    });
    var luck = Math.max(52, Math.min(94, 62 + a.total - Math.abs(cnt[over] - cnt[lack]) * 2 + (guiBranches.length ? 5 : 0) + (o.support * 2 === o.total ? 0 : 3)));

    out.push('<div class="th-hero">' +
      '<div class="th-hero-top">' +
        '<span class="th-seal">命</span>' +
        '<div class="th-hero-t"><b>철학관 심층 풀이</b>' +
          '<small>일주 ' + S.STEMS_H[stem] + S.BRANCHES_H[br] + " · " + (strong ? "신강" : "신약") +
          " · 용신 " + S.ELEM_H[o.yong] + "(" + o.yong + ")</small></div>" +
        '<div class="th-luck"><b>' + luck + '</b><span>사주 그릇</span></div>' +
      "</div>" +
      '<p class="th-lead">' + who + ', ' + dateTxt + " " + hourTxt + " 나신 분입니다. 여덟 글자를 놓고 보면 " +
        "하늘에 <b class='el-" + me + "'>" + S.STEMS_H[stem] + "</b>, 땅에 <b class='el-" + S.BRANCH_EL[br] + "'>" + S.BRANCHES_H[br] + "</b>를 깔고 앉았으니, " +
        "타고난 바탕은 <b>" + em.img + "</b>입니다. 아래에 일곱 갈래로 나눠 차근차근 풀어 드리고, 끝에 선생님의 당부를 드리겠습니다.</p>" +
      '<div class="th-facts">' +
        '<span class="th-fact">사주 <b>' + esc(p.text) + '</b></span>' +
        '<span class="th-fact">일간 <b class="el-' + me + '">' + S.STEMS_H[stem] + " " + meH + "</b></span>" +
        '<span class="th-fact">' + (strong ? "신강" : "신약") + ' <b>' + o.support + "/" + o.total + '</b></span>' +
        '<span class="th-fact">용신 <b class="el-' + o.yong + '">' + S.ELEM_H[o.yong] + "</b></span>" +
        '<span class="th-fact">기신 <b class="el-' + o.gi + '">' + S.ELEM_H[o.gi] + "</b></span>" +
        (guiBranches.length ? '<span class="th-fact">천을귀인 <b>' + S.BRANCHES[guiBranches[0]] + "(" + S.BRANCHES_H[guiBranches[0]] + ")</b></span>" : "") +
      "</div></div>");

    /* ── 1. 일주와 성정 ── */
    var s1 = [];
    s1.push("선생님이 사주를 볼 때 제일 먼저 드는 것이 <b>일주(日柱)</b>입니다. 태어난 날의 하늘 글자와 땅 글자, 그 두 글자가 그 사람의 속을 가장 많이 닮기 때문입니다. " +
      who + "은 <b>" + S.STEMS[stem] + S.BRANCHES[br] + "(" + S.STEMS_H[stem] + S.BRANCHES_H[br] + ")</b> 일주로, 하늘에는 <b class='el-" + me + "'>" + S.STEMS[stem] + "(" + S.STEMS_H[stem] + ")</b> " + meH +
      "의 기운을, 땅에는 <b class='el-" + S.BRANCH_EL[br] + "'>" + S.BRANCHES[br] + "(" + S.BRANCHES_H[br] + ")</b> " + S.ELEM_H[S.BRANCH_EL[br]] + "의 기운을 두고 있습니다.");
    s1.push("일간 " + S.STEMS[stem] + "은 <b>" + prof.nick + "</b>입니다. " + prof.trait);
    s1.push("여기에 일지 " + S.BRANCHES[br] + "(" + S.BRANCHES_H[br] + ")" + josa(S.BRANCHES[br], "이가") + " 받쳐 주니, " + bprof.line + " 겉으로 보이는 모습과 혼자 있을 때의 모습이 제법 다를 수 있습니다. " +
      "사람들 앞에서는 " + (STEM[stem].nick.indexOf("바다") >= 0 || STEM[stem].nick.indexOf("태양") >= 0 || STEM[stem].nick.indexOf("산") >= 0 ? "크게 보이려 애쓰지 않아도 존재감이 있고" : "부드럽게 흐르지만") +
      ", 문을 닫고 혼자 있을 때는 <b class='el-" + S.BRANCH_EL[br] + "'>" + ELEM[S.BRANCH_EL[br]].thing + "</b> 같은 결로 오래 생각하는 사람입니다.");
    s1.push("이 사람이 좋아하는 자리는 <b>" + prof.like + "</b>이고, 유독 기가 빨리는 자리는 <b>" + prof.hate + "</b>입니다. " +
      "일을 고를 때도 결국 <b>" + prof.work + "</b> 쪽으로 손이 갑니다. 십 년을 지나도 이 취향은 잘 바뀌지 않으니, 직업을 정할 때 이 줄을 한 번 더 읽어 보십시오.");

    var sang = [];
    sang.push("장점으로는 " + (strong ? "밀어붙이는 힘과 존재감" : "눈치와 적응력") + "이 첫째입니다. " +
      "여덟 글자 중 " + overEl.thing + " 기운이 " + cnt[over] + "자로 가장 두터워, " + (strong ? "어디에 놓아도 주인이 되는 자리를 잡습니다." : "누가 시키지 않아도 먼저 움직이는 자리가 생깁니다."));
    if (guiBranches.length) sang.push("또 하나, 사주 안에 <b>천을귀인(天乙貴人)</b>이 앉아 있습니다. " + S.BRANCHES[guiBranches[0]] + "(" + S.BRANCHES_H[guiBranches[0]] + ") 자리인데, " +
      "큰일이 났을 때 뜻밖의 사람이 손을 내미는 복입니다. 스스로 알지 못하는 사이에 위기를 피해 온 것도 이 귀인 덕이 적지 않습니다.");
    var shadow = (strong ? "고집이 세어 남의 말을 끝까지 듣지 않는 점" : "결정을 미루다 때를 놓치는 점") +
      ", " + (cnt[lack] <= 1 ? "체력이 바닥나면 곧장 몸이 먼저 신호를 보내는 점" : "쓸데없는 걱정으로 밤을 새우는 점") + "입니다. " +
      "이 두 가지는 아버지도 어머니도 고쳐 주지 못하고, 본인이 평생 손봐야 하는 숙제입니다.";

    out.push(sec("1", "命", "타고난 일주와 성정", "일주·기질", s1, { list: sang, listTitle: "타고난 강점", warn: shadow }));

    /* ── 2. 오행 균형 ── */
    var s2 = [];
    var countLine = S.ELEMS.map(function (e) { return S.ELEM_H[e] + "(" + e + ") " + cnt[e] + "자"; }).join(" · ");
    s2.push("여덟 글자의 오행을 세어 보면 <b>" + countLine + "</b>입니다. " + (birth.hour === null ? "태어난 시간을 모르니 시주 두 글자는 빼고 센 숫자입니다. " : "") +
      "사주는 네 기둥 여덟 글자가 서로 밀고 당기는 힘으로 읽습니다. 많다고 무조건 좋고 적다고 무조건 나쁜 것이 아니라, <b>넘치는 기운이 어디로 새는지</b>와 <b>모자란 기운을 누가 채워 주는지</b>를 보는 것이 핵심입니다.");
    s2.push("가장 두터운 것은 <b class='el-" + over + "'>" + overEl.thing + "(" + overEl.h + ")</b> 기운으로 " + cnt[over] + "자입니다. " + overEl.over[0] + " " + overEl.over[1]);
    s2.push("반대로 가장 얇은 것은 <b class='el-" + lack + "'>" + lackEl.thing + "(" + lackEl.h + ")</b> 기운으로 " + cnt[lack] + "자입니다. " + lackEl.lack[0] + " " + lackEl.lack[1]);
    s2.push("그래서 " + who + "의 팔자는 <b>" + overEl.thing + josa(overEl.thing, "이가") + " 세고 " + lackEl.thing + josa(lackEl.thing, "이가") + " 약한 판</b>입니다. " +
      "이 판을 타고난 사람은 잘될 때 " + overEl.thing + " 쪽으로 지나치게 달려서 몸과 관계를 잃고, 막힐 때 " + lackEl.thing + " 쪽이 없어 답답해합니다. " +
      "그래서 아래에 말씀드리는 <b>용신</b>과 <b>개운 처방</b>이 이 사주에서는 남의 이야기보다 훨씬 요긴합니다.");

    out.push(sec("2", "五行", "오행의 균형 — 넘침과 모자람", "과다·결핍", s2, {
      bars: S.ELEMS.map(function (e) {
        return { el: e, n: cnt[e] };
      })
    }));

    /* ── 3. 용신·희신·기신 ── */
    var s3 = [];
    s3.push("<b>용신(用神)</b>은 이 사주에 약으로 쓰이는 기운입니다. 판정은 이렇게 합니다. 일간 " + meH + "을 도와주는 힘(같은 " + meH + ", 나를 살리는 " + S.ELEM_H[GEN_BY[me]] + "(" + GEN_BY[me] + "))이 모두 <b>" + o.support + "자</b>, 여덟 글자 가운데 " + (o.support * 2 > o.total ? "절반을 넘습니다" : "절반에 못 미칩니다") + ". " +
      (strong
        ? "도와주는 힘이 넘치니 <b>신강(身强)</b>한 사주입니다. 이렇게 힘이 남는 사람은 더 채우면 독이 됩니다. 그래서 나가고(食傷), 눌러 주고(官星), 다스리는(財星) 기운이 약이 됩니다."
        : "도와주는 힘이 모자라니 <b>신약(身弱)</b>한 사주입니다. 이렇게 힘이 모자란 사람은 더 내보내면 몸이 상합니다. 그래서 나를 살리고(印星) 보태 주는(比劫) 기운이 약이 됩니다."));
    s3.push("정리하면 " + who + "의 <b class='el-" + o.yong + "'>용신은 " + S.ELEM_H[o.yong] + "(" + o.yong + ")</b>, <b class='el-" + o.hee + "'>희신은 " + S.ELEM_H[o.hee] + "(" + o.hee + ")</b>, <b class='el-" + o.gi + "'>기신은 " + S.ELEM_H[o.gi] + "(" + o.gi + ")</b>입니다. " +
      "용신은 '꼭 필요한 약', 희신은 '약을 도와주는 보조약', 기신은 '먹으면 탈이 나는 음식'이라고 생각하시면 됩니다.");
    s3.push("그래서 이런 것을 먼저 해 보십시오.");
    var rx = [];
    rx.push("<b>아침 루틴</b> — " + (o.yong === "수" ? "일어나자마자 미지근한 물 한 컵, 밤에는 전자기기 끄고 11시 전에 눕기. 물이 약인 사람은 잠이 곧 재물입니다." :
      o.yong === "목" ? "창을 열고 10분 산책, 새 일은 오전에 하나만 꺼내 끝내기. 나무가 약인 사람은 '시작'이 곧 재물입니다." :
      o.yong === "화" ? "아침 햇빛을 10분 쬐고, 오늘 고마운 사람 하나에게 연락하기. 불이 약인 사람은 '표현'이 곧 재물입니다." :
      o.yong === "토" ? "아침에 하루 지출 한도를 정하고, 저녁 식사 시간을 고정하기. 흙이 약인 사람은 '정리'가 곧 재물입니다." :
      "아침에 어제 미룬 결제·연락 하나를 끝내기. 쇠가 약인 사람은 '마무리'가 곧 재물입니다."));
    rx.push("<b>사람</b> — " + (o.yong === "수" ? "말이 느리고 생각이 깊은 사람, 물가·바다 쪽에서 일하는 사람을 가까이 두십시오. 반대로 말만 앞서는 사람과는 돈 문제를 섞지 마십시오." :
      o.yong === "목" ? "새로 시작하는 사람, 젊은 사람, 기획하는 사람을 곁에 두십시오. 늘 불평만 하는 사람과는 오래 앉아 있지 마십시오." :
      o.yong === "화" ? "밝고 잘 웃는 사람, 사람을 모으는 사람을 곁에 두십시오. 냉소적인 사람과는 마음을 나누지 마십시오." :
      o.yong === "토" ? "말수가 적고 약속을 지키는 사람, 실무에 강한 사람을 곁에 두십시오. 말만 크고 실행이 없는 사람을 조심하십시오." :
      "정확하고 깔끔한 사람, 마무리를 해 주는 사람을 곁에 두십시오. 어중간하게 흐지부지하는 사람과는 일을 같이하지 마십시오."));
    rx.push("<b>돈</b> — " + (strong ? "들어오는 돈의 일부를 무조건 떼어 두는 '자동이체 통장'을 하나 더 만드십시오. 신강한 사람은 벌이는 능력이 좋은 대신 새는 구멍도 큽니다." :
      "큰돈을 한 번에 노리지 말고 작게 여러 번 들어오는 구조를 만드십시오. 신약한 사람은 한 번에 크게 걸면 그 판에 휩쓸립니다."));
    rx.push("<b>공간</b> — " + ELEM_DIR[o.yong] + " 방향에 책상이나 앉는 자리를 두고, " + (ELEM_COLORNAME[o.yong] || "밝은 색") + " 소품을 하나 두십시오. 방위와 색은 하루아침에 바뀌지 않지만, 매일 눈에 들어오는 것이 판단을 조금씩 바꿉니다.");
    s3.push("");

    var giWarn = [];
    giWarn.push("<b class='el-" + o.gi + "'>" + S.ELEM_H[o.gi] + "(" + o.gi + ")</b> 기운이 강한 날·달에는 큰 계약과 큰 지출을 피하십시오. 기신이 도는 때는 판단이 아니라 흥분이 결정을 합니다.");
    giWarn.push(S.ELEM_H[o.gi] + " 기운이 겹치는 사람과는 돈을 함께 묶지 마십시오. 정이 있어도 통장은 따로 두는 것이 오래 갑니다.");
    giWarn.push("기신이 강한 해에는 '새로 벌이기'보다 '지키기'가 이깁니다. 이기는 판보다 지지 않는 판을 고르십시오.");

    out.push(sec("3", "用神", "용신·희신·기신, 생활에 어떻게 쓰나", "약(藥)과 독(毒)", s3, { rx: rx, warnList: giWarn }));

    /* ── 4. 대운 ── */
    var s4 = [];
    s4.push("이제 큰 흐름을 봅니다. 사주가 타고난 바탕이라면 <b>대운(大運)</b>은 십 년마다 갈아 끼우는 옷입니다. " +
      who + "은 " + (dw.forward ? "순행(順行)" : "역행(逆行)") + "으로 대운이 흐르고, <b>" + dw.startAge + "세</b>에 첫 대운을 받아 십 년마다 판이 바뀝니다. " +
      "같은 사주라도 어떤 옷을 입고 있느냐에 따라 벌이가 달라지니, 지금 내가 어느 옷을 입고 있는지 아는 것만으로도 절반은 아는 셈입니다.");
    function stepsIn(fromAge, toAge) {
      var arr = dw.steps.filter(function (s) { return s.to >= fromAge && s.from <= toAge; });
      return arr.length ? arr : [dw.steps[dw.steps.length - 1]];
    }
    var sCho = stepsIn(1, 20), sJung = stepsIn(21, 50), sMal = stepsIn(51, 200);
    var stages = [
      { label: "초년", range: "1~20세", a1: sCho[0], a2: sCho[sCho.length - 1] },
      { label: "중년", range: "21~50세", a1: sJung[0], a2: sJung[sJung.length - 1] },
      { label: "말년", range: "51세 이후", a1: sMal[0], a2: sMal[sMal.length - 1] }
    ];
    stages.forEach(function (st) {
      var a1 = st.a1, a2 = st.a2;
      var r1 = roleOf(me, a1.stemEl), r2 = roleOf(me, a2.stemEl);
      var good = (a1.stemEl === o.yong || a1.stemEl === o.hee || a2.stemEl === o.yong || a2.stemEl === o.hee);
      s4.push("<b>" + st.label + "(" + st.range + ")</b> — " + S.STEMS[a1.stem] + S.BRANCHES[a1.branch] + "대운에서 " + S.STEMS[a2.stem] + S.BRANCHES[a2.branch] + "대운으로 이어집니다. " +
        "십성으로 보면 <b>" + ROLE[r1].name + "·" + ROLE[r2].name + "</b>의 결입니다. " +
        (st.label === "초년" ? ROLE_FLOW_CHILD[r1] + (r1 === r2 ? "" : " " + ROLE_FLOW_CHILD[r2]) + " " : ROLE_FLOW[r1] + " " + (r1 === r2 ? "" : ROLE_FLOW[r2] + " ")) +
        (good
          ? "이 시기는 용신·희신이 들어오는 자리라, 무리하지 않아도 일이 풀립니다. 다만 편할 때 사람을 함부로 대하면 그 복이 다음 대운에서 끊깁니다."
          : "이 시기는 기신이 섞여 들어오는 자리라, 벌이는 것보다 지키는 것이 남습니다. 몸과 돈을 따로 관리하십시오."));
    });
    if (cur) {
      s4.push("지금 " + who + "은 <b>" + age + "세</b>, <b>" + S.STEMS[cur.stem] + S.BRANCHES[cur.branch] + "대운(" + cur.from + "~" + cur.to + "세)</b> 한가운데에 있습니다. " +
        "이 대운의 간은 <b class='el-" + cur.stemEl + "'>" + S.ELEM_H[cur.stemEl] + "(" + cur.stemEl + ")</b>, 지는 <b class='el-" + cur.branchEl + "'>" + S.ELEM_H[cur.branchEl] + "(" + cur.branchEl + ")</b>입니다. " +
        ROLE_FLOW[roleOf(me, cur.stemEl)] +
        ((cur.stemEl === o.yong || cur.branchEl === o.yong)
          ? " 게다가 이 대운은 용신이 들어와 있는 자리입니다. 지금 벌인 일은 이 십 년이 끝나기 전에 반드시 결실을 맺으니, 미루지 마십시오."
          : (cur.stemEl === o.gi || cur.branchEl === o.gi)
            ? " 다만 이 대운에는 기신이 함께 있어, 크게 벌이기보다 실속을 챙기는 쪽이 맞습니다."
            : " 용신도 기신도 아닌 무난한 자리라, 내가 만든 만큼 남는 십 년입니다."));
    }
    var tl = dw.steps.slice(0, 6).map(function (st) {
      var isNow = cur && cur.k === st.k;
      return '<div class="th-dw' + (isNow ? " now" : "") + '">' +
        '<span class="th-dw-n">' + S.STEMS[st.stem] + S.BRANCHES[st.branch] + "</span>" +
        '<span class="th-dw-a">' + st.from + "~" + st.to + "세</span>" +
        '<span class="th-dw-r">' + ROLE[roleOf(me, st.stemEl)].name + "</span>" +
        "</div>";
    }).join("");

    out.push(sec("4", "大運", "초년·중년·말년, 십 년의 흐름", dw.startAge + "세 시작 · " + (dw.forward ? "순행" : "역행"), s4, { timeline: tl }));

    /* ── 5. 재물 그릇 ── */
    var jaeEl = CON[me];
    var jaeN = cnt[jaeEl];
    var jeongN = 0, pyeonN = 0;
    a.chars.forEach(function (c) {
      if (c.el !== jaeEl) return;
      var isStemCh = c.kind === "천간";
      var parity = isStemCh ? (S.STEMS.indexOf(c.ch) % 2) : (S.BRANCHES.indexOf(c.ch) % 2);
      if (parity === stem % 2) jeongN++; else pyeonN++;
    });
    var s5 = [];
    s5.push("재물은 <b>재성(財星)</b>으로 봅니다. " + who + "의 재성은 <b class='el-" + jaeEl + "'>" + S.ELEM_H[jaeEl] + "(" + jaeEl + ")</b> — " + meH + "이 다스리는 자리이고, 사주 안에 <b>" + jaeN + "자</b> 있습니다. " +
      (jaeN === 0
        ? "재성이 아예 없지는 않지만 아주 얇은 편입니다. 이 경우 돈이 없는 것이 아니라 '돈이 머무는 자리'가 약합니다. 벌어도 통장에 오래 앉아 있지 못하고, 쓰임새가 먼저 생깁니다."
        : jaeN <= 2
          ? "재성이 얇지도 두껍지도 않은 균형형입니다. 큰돈을 한 번에 노리기보다 여러 곳에서 조금씩 들어오는 구조가 몸에 맞습니다."
          : "재성이 두터운 편입니다. 돈이 보이고 판이 커지는 대신, 그 돈을 감당할 몸과 사람이 함께 커야 합니다. 재성이 넘치는데 힘이 약한 '재다신약(財多身弱)'이면 돈이 나를 부리는 판이 되니 특히 조심하십시오."));
    s5.push("그 재성이 <b>정재(正財) " + jeongN + "자 · 편재(偏財) " + pyeonN + "자</b>로 갈립니다. " +
      "정재는 한 우물에서 꾸준히 들어오는 돈(월급·정기 주문·단골)이고, 편재는 판을 키워 한 번에 들어오는 돈(투자·신규 채널·큰 거래)입니다. " +
      (jeongN > pyeonN
        ? "정재가 더 많으니 <b>꾸준한 반복 수입</b>이 이 사람의 복입니다. 새 일을 벌이기 전에 이미 있는 채널의 재주문을 먼저 늘리십시오."
        : pyeonN > jeongN
          ? "편재가 더 많으니 <b>새 판을 여는 쪽</b>이 이 사람의 복입니다. 다만 편재는 들어온 만큼 크게 나가므로, 번 돈의 일부를 무조건 정재(예금·고정 수입)로 옮겨 놓아야 남습니다."
          : "정재와 편재가 고르게 섞여 있습니다. 한 우물을 깊게 파면서 새 채널 하나를 곁들이는 방식이 가장 잘 맞습니다."));
    s5.push("돈이 붙는 길은 이렇습니다.");
    var earn = [];
    earn.push("<b>" + ELEM_JOB[o.yong] + "</b> 쪽에서 수입을 만드십시오. 용신이 들어오는 자리가 곧 돈이 붙는 자리입니다.");
    earn.push("<b>반복 주문</b>을 구조로 만드십시오. 한 번 팔고 끝나는 것보다, 같은 손님이 다시 오는 장치(정기구독·재구매 알림·단골 쿠폰)가 이 사주에 남습니다.");
    earn.push("<b>가격을 먼저 올려 보십시오</b>. " + (strong ? "신강한 사람은 밀어붙이는 힘이 있어 가격 인상이 잘 먹힙니다." : "신약한 사람은 물량으로 버티기보다 단가를 올려야 몸이 남습니다.") + " 싸게 많이 파는 구조는 이 사주를 먼저 지치게 합니다.");
    earn.push("<b>통장을 셋으로 나누십시오</b> — 생활비·사업비·비상금. 재성이 얇은 판일수록 '어디로 새는지'가 보이지 않는 것이 문제입니다.");
    var leak = [];
    leak.push("<b>" + S.ELEM_H[o.gi] + "(" + o.gi + ")</b> 기운이 강한 달의 큰 지출 — 기신이 도는 달에는 충동이 판단을 이깁니다.");
    leak.push("<b>사람에게 빌려주는 돈</b> — 재성 옆에 비겁이 붙으면 돈이 사람으로 새어 나갑니다. 정을 베풀되 통장은 지키십시오.");
    leak.push("<b>설명되지 않는 고정비</b> — 구독, 광고, 수수료. 한 달에 한 번 30분만 통장을 훑어도 한 해 몇십만 원이 남습니다.");
    leak.push("<b>조급한 확장</b> — " + (strong ? "이기는 판을 계속 키우고 싶은 마음이 가장 큰 구멍입니다." : "매출이 늘면 당장 사람과 재고를 늘리려는 마음이 가장 큰 구멍입니다."));

    out.push(sec("5", "財", "재물 그릇 — 정재와 편재", "돈이 붙는 길 / 새는 구멍", s5, { earn: earn, leak: leak }));

    /* ── 6. 인연과 귀인 ── */
    var s6 = [];
    s6.push("배우자와 인연은 <b>일지(日支)</b>와 재성·관성으로 봅니다. " + who + "의 일지는 <b>" + S.BRANCHES[br] + "(" + S.BRANCHES_H[br] + ")</b>. " + bprof.line + " " +
      "이 자리에 앉는 사람은 화려하게 다가오기보다, 처음에는 평범해 보이다가 시간이 지나면서 없으면 안 되는 사람이 됩니다.");
    var loveTxt;
    if (gender === "male") {
      loveTxt = "남성 사주에서 인연은 <b>재성</b>으로 봅니다. 재성이 " + jaeN + "자이니, 인연은 " +
        (jaeN <= 1
          ? "늦게 오는 편입니다. 서두르면 오히려 판이 흔들리니, 일이 자리를 잡은 뒤에 만나는 사람이 오래 갑니다."
          : "일과 사람 사이에서 자연스럽게 이어집니다. 일로 만난 사람이 인연이 되는 자리가 특히 많습니다.");
    } else {
      var gwanN = cnt[CON_BY[me]];
      if (gwanN === 0) {
        loveTxt = "여성 사주에서 인연은 <b>관성</b>으로 봅니다. 관성은 이 사주에 한 자도 없습니다. 그래서 인연의 기준을 남에게 기대지 말고 스스로 세워야 합니다. 책임을 대신 지려는 버릇만 조심하면, 오히려 편한 사람을 만납니다.";
      } else if (gwanN === 1) {
        loveTxt = "여성 사주에서 인연은 <b>관성</b>으로 봅니다. 관성이 " + gwanN + "자이니, 기준이 분명한 사람에게 마음이 갑니다. 다만 상대의 책임을 대신 지려는 버릇을 조심하십시오.";
      } else {
        loveTxt = "여성 사주에서 인연은 <b>관성</b>으로 봅니다. 관성이 " + gwanN + "자이니, 책임지는 사람에게 끌립니다. 일하는 모습을 먼저 보고 마음이 가는 자리가 많습니다.";
      }
    }
    s6.push(loveTxt);
    s6.push("인연의 결은 이렇게 갈립니다. <b>충(沖)이 있는 해</b>에는 만남과 이별이 함께 일어나고, <b>합(合)이 있는 해</b>에는 미뤄 둔 인연이 그대로 이어집니다. " +
      "그래서 큰 결정을 앞두고는 그해의 세운이 내 일지와 부딪는지부터 보아야 합니다. 감정이 아니라 <b>때</b>가 사람을 맺어 주는 법입니다.");
    var gui = [];
    if (guiBranches.length) {
      gui.push("<b>천을귀인</b>이 <b>" + S.BRANCHES[guiBranches[0]] + "(" + S.BRANCHES_H[guiBranches[0]] + ")</b> 자리에 앉아 있습니다. 이 사람은 " + GUI_SHORT[guiBranches[0]] + " 결의 사람으로, 말없이 뒤에서 도와주는 자리입니다.");
    } else {
      gui.push("이 사주에는 천을귀인이 뚜렷하게 앉아 있지 않습니다. 대신 <b>스스로 만든 사람</b>이 귀인이 됩니다. 도움을 기다리지 말고 먼저 베푸는 쪽이 결국 이깁니다.");
    }
    gui.push("<b>귀인은 조용한 사람</b>에게서 옵니다. 말 잘하는 사람보다 뒤에서 일을 끝내 주는 사람을 오래 곁에 두십시오.");
    gui.push("<b>가족</b>은 시주(時柱)로 봅니다. " + (birth.hour === null ? "시간을 모르니 시주는 비워 두었습니다. 다만 아이와의 인연은 늦게라도 반드시 붙는 사주입니다." : "시주가 " + S.STEMS_H[p.pillars[0].stem] + S.BRANCHES_H[p.pillars[0].branch] + "이니, 자녀와는 " + (p.pillars[0].branch % 2 === 0 ? "말이 잘 통하는 편입니다. 다만 잔소리가 길어지면 문을 닫습니다." : "정으로 이어지는 편입니다. 표현을 아끼면 서운해하니 먼저 말해 주십시오.")));

    out.push(sec("6", "緣", "인연·배우자·귀인운", "일지와 귀인", s6, { list: gui, listTitle: "귀인을 부르는 법" }));

    /* ── 7. 건강과 개운 ── */
    var s7 = [];
    s7.push("건강은 오행의 넘치고 모자람으로 봅니다. " + who + "은 <b>" + overEl.thing + "</b>" + josa(overEl.thing, "이가") + " 넘치고 <b>" + lackEl.thing + "</b>" + josa(lackEl.thing, "이가") + " 모자랍니다. " +
      overEl.thing + josa(overEl.thing, "이가") + " 넘치면 " + S.BODY_PART[over] + " 쪽에 부담이 먼저 쌓이고, " + lackEl.thing + josa(lackEl.thing, "이가") + " 모자라면 " + S.BODY_PART[lack] + " 쪽이 약해집니다. " +
      BODY_TIP[over] + " " + BODY_TIP[lack]);
    s7.push("큰 병보다 <b>반복되는 잔병</b>이 이 사주의 특징입니다. " + (strong ? "기는 센데 쉬는 법을 모르니, 몸이 신호를 보낼 때는 이미 한참 쌓인 뒤입니다." : "기는 약한데 할 일은 많으니, 조금만 무리해도 다음 날이 무너집니다.") +
      " 그래서 이 사주에서는 '치료'보다 '리듬'이 중요합니다. 같은 시간에 자고, 같은 시간에 먹는 것만으로 절반이 해결됩니다.");
    var rx7 = [];
    rx7.push("<b>색</b> — " + (ELEM_COLORNAME[o.yong] || "밝은 색") + " 계열을 하나 곁에 두십시오. 옷이나 소품 하나면 충분합니다.");
    rx7.push("<b>방위</b> — " + ELEM_DIR[o.yong] + " 방향으로 책상을 두고, 그 방향으로 산책하십시오.");
    rx7.push("<b>시간</b> — " + ELEM_TIME[o.yong] + "에 중요한 결정과 약속을 잡으십시오.");
    rx7.push("<b>음식</b> — " + (o.yong === "수" ? "물·국·국물 요리와 검은콩·미역. 차가운 음료는 오히려 해가 됩니다." : o.yong === "목" ? "푸른 채소·새싹·신맛 나는 과일. 기름진 야식은 줄이십시오." : o.yong === "화" ? "따뜻한 차·붉은 곡물·매콤한 양념. 단 것과 카페인은 줄이십시오." : o.yong === "토" ? "단호박·고구마·곡물 위주의 든든한 식사. 저녁은 가볍게 드십시오." : "무·배·도라지처럼 목을 편하게 하는 것. 찬 음료보다 미지근한 물이 좋습니다."));
    rx7.push("<b>습관</b> — " + (o.yong === "수" ? "자기 전 30분은 물속에 있는 셈 치고 조용히 두십시오. 샤워를 마치고 바로 눕는 습관이 잠을 살립니다." : o.yong === "목" ? "아침 스트레칭으로 옆구리를 펴 주십시오. 오래 앉는 일이 이 사주에는 특히 해롭습니다." : o.yong === "화" ? "낮에 15분 햇빛을 쬐고, 저녁엔 화면을 줄이십시오. 밝은 빛이 잠을 만듭니다." : o.yong === "토" ? "식사 후 10분 걷기, 주 3회 규칙적인 식사 시간. 몸의 리듬이 곧 재물 리듬입니다." : "환기를 자주 하고, 목이 칼칼할 때 바로 물을 드십시오."));

    out.push(sec("7", "康", "건강과 생활 개운 처방", "몸과 습관", s7, { rx: rx7 }));

    /* ── 8. 마무리 ── */
    var s8 = [];
    s8.push("여기까지 읽으셨다면 이미 아실 겁니다. " + who + "의 사주는 <b>" + em.thing + josa(em.thing, "이가") + " 바탕이고 " + overEl.thing + josa(overEl.thing, "이가") + " 강하며 " + lackEl.thing + josa(lackEl.thing, "이가") + " 약한</b> 판입니다. " +
      (strong
        ? "힘이 넘치니 벌이는 능력은 타고났습니다. 문제는 늘 '새는 구멍'과 '나누는 사람'이었습니다."
        : "힘이 얇으니 혼자 다 짊어지면 오래 못 갑니다. 문제는 늘 '손을 빌리는 용기'였습니다.") +
      " 사주는 정해진 답이 아니라 <b>타고난 기울기</b>입니다. 그 기울기를 알고 한 발짝 반대로 가는 것, 그게 개운(開運)입니다.");
    s8.push("그래서 이번 달에 딱 세 가지만 해 보십시오.");
    var acts = [
      "아침 10분, " + ELEM_DIR[o.yong] + " 방향으로 창을 열고 오늘의 결정 하나를 정하십시오. 용신 " + S.ELEM_H[o.yong] + "(" + o.yong + ") 기운을 하루의 첫 자리에 놓는 일입니다.",
      "통장을 하나 더 만들어 수입의 10%를 자동이체하십시오. 재성이 " + jaeN + "자인 이 사주에는 '머무는 자리'가 곧 복입니다.",
      "이번 주에 한 번, 나를 도와준 사람에게 먼저 연락하십시오. " + (guiBranches.length ? "천을귀인은 그 연락에서 다시 움직입니다." : "귀인은 부르는 사람에게 옵니다.") + " 그리고 기신 " + S.ELEM_H[o.gi] + "(" + o.gi + ") 기운이 강한 날에는 큰 지출을 하지 마십시오."
    ];
    s8.push("");

    out.push(sec("8", "結", "선생님의 당부", "개운 세 가지", s8, { acts: acts }));
    out.push("<p class='th-note'>이 풀이는 만세력·오행 계산과 전통 사주 이론을 바탕으로 한 참고용입니다. 사람의 삶을 정해 놓은 답은 없습니다 — 오늘의 선택이 사주보다 셉니다.</p>");

    return '<div class="th-wrap">' + out.join("") + "</div>";
  }

  /* 섹션 한 벌 만들기 */
  function sec(no, hanja, title, sub, paras, opt) {
    opt = opt || {};
    var h = '<section class="th-deep">' +
      '<div class="th-deep-h">' +
        '<span class="th-deep-no">' + no + "</span>" +
        '<span class="th-deep-hj">' + hanja + "</span>" +
        "<b>" + title + "</b><small>" + sub + "</small>" +
      "</div><div class='th-body'>";
    h += paras.filter(function (x) { return x !== ""; }).map(function (t) { return '<p class="th-p">' + t + "</p>"; }).join("");
    if (opt.bars) {
      var mx = 1;
      opt.bars.forEach(function (b) { if (b.n > mx) mx = b.n; });
      h += '<div class="th-bars">' + opt.bars.map(function (b) {
        return '<div class="th-bar-row"><span class="el-' + b.el + '">' + S.ELEM_H[b.el] + "</span>" +
          '<i><b style="width:' + Math.round(b.n / mx * 100) + "%;background:" + S.ELEM_COLOR[b.el] + '"></b></i>' +
          "<em>" + b.n + "자</em></div>";
      }).join("") + "</div>";
    }
    if (opt.list) {
      h += '<div class="th-mini">' + (opt.listTitle || "이렇게 보입니다") + "</div><ul class='th-list'>" +
        opt.list.map(function (t) { return "<li>" + t + "</li>"; }).join("") + "</ul>";
    }
    if (opt.warn) h += '<p class="th-warn">숙제 — ' + opt.warn + "</p>";
    if (opt.rx) {
      h += '<div class="th-mini">생활에 이렇게 쓰십시오</div><ul class="th-list rx">' +
        opt.rx.map(function (t) { return "<li>" + t + "</li>"; }).join("") + "</ul>";
    }
    if (opt.warnList) {
      h += '<div class="th-mini warn">기신(忌神) 주의</div><ul class="th-list leak">' +
        opt.warnList.map(function (t) { return "<li>" + t + "</li>"; }).join("") + "</ul>";
    }
    if (opt.timeline) h += '<div class="th-dws">' + opt.timeline + "</div>";
    if (opt.earn) {
      h += '<div class="th-mini">돈이 붙는 길</div><ul class="th-list rx">' +
        opt.earn.map(function (t) { return "<li>" + t + "</li>"; }).join("") + "</ul>";
    }
    if (opt.leak) {
      h += '<div class="th-mini warn">새는 구멍</div><ul class="th-list leak">' +
        opt.leak.map(function (t) { return "<li>" + t + "</li>"; }).join("") + "</ul>";
    }
    if (opt.acts) {
      h += '<ol class="th-acts">' + opt.acts.map(function (t, i) {
        return "<li><b>" + (i + 1) + "</b><span>" + t + "</span></li>";
      }).join("") + "</ol>";
    }
    return h + "</div></section>";
  }

  global.Reading = {
    sajuDeep: sajuDeep,
    STEM: STEM,
    BRANCH: BRANCH,
    ELEM: ELEM,
    ROLE: ROLE,
    ROLE_FLOW: ROLE_FLOW,
    roleOf: roleOf,
    GEN: GEN, CON: CON, GEN_BY: GEN_BY, CON_BY: CON_BY,
    esc: esc
  };
})(window);
