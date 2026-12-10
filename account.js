/*! account.js — 회원·구독(요금제) 엔진 + 멤버십 UI
 *
 *  결제 방식: 계좌이체 → 입금 확인 → 이용권 코드 발급 → 앱에서 코드 등록 시 즉시 활성화
 *  · 계정·구독 상태는 이 기기(localStorage)에만 저장합니다. 카드·계좌 정보는 받지 않습니다.
 *  · 이용권 코드는 등급별 접두사 + 체크섬으로 검증하고, 같은 브라우저에서 두 번 쓸 수 없습니다.
 *  · 앱스토어 인앱 결제로 옮길 때의 교체 지점 (아래 어댑터만 바꾸면 UI는 그대로 씁니다)
 *      1) 인증         : Supabase Auth / Firebase Auth  → Auth.signUp, Auth.signIn, Auth.signOut
 *      2) 구독 상태     : Supabase/Firebase 테이블(entitlements) → Billing.fetchSubscription()
 *      3) 결제          : Google Play Billing → Billing.purchase(planId)
 *      4) 영수증 검증    : 서버에서 Google Play Developer API로 purchaseToken 검증 후 등급 부여
 */
(function (global) {
  "use strict";

  var K = {
    users: "unmyeong.users.v1",
    session: "unmyeong.session.v1",
    subs: "unmyeong.subs.v1",
    prefs: "unmyeong.prefs.v1",
    saved: "unmyeong.saved.v1",
    vouchers: "unmyeong.vouchers.v1"
  };

  /* ───────── 요금제 정의 (서버 상품 ID와 1:1로 맞출 것) ───────── */
  var VIP_FEATURES = [
    "1년 패스 혜택 전체 (매주 복채 5조합 자동 발급)",
    "매주 VIP 정밀 10조합 (고정수·제외수 필터)",
    "1:1 맞춤 사주 오행 심층 리포트 (용신·희신·기신)",
    "명당 기운 길일 알림 · VIP 금박 테마"
  ];

  var PLANS = {
    monthly: {
      id: "monthly", tier: "monthly", name: "복채 패스", hanja: "月",
      price: 6900, unit: "원 / 월", cycle: "1개월 이용 · 자동갱신 없음", months: 1, autoRenew: false, badge: "", 
      features: [
        "배너·보상형 광고 완전 제거",
        "2027 신년 총운세 · 금전·사업·건강·연애 4운",
        "주의할 달 이유·처방 + 길한 달 전체 공개",
        "매주 토요일 추첨 대비 복채 5조합 자동 발급",
        "회차별 보관함에서 바로 확인·저장",
        "내 번호 저장 최대 30개",
        "매주 토요일 당첨 알림 (설정)"
      ]
    },
    annual: {
      id: "annual", tier: "annual", name: "1년 패스", hanja: "年",
      price: 59000, unit: "원 / 년", cycle: "12개월 이용 · 월 4,917원꼴", months: 12, autoRenew: false, badge: "인기", 
      features: [
        "복채 패스 혜택 전체 (매주 5조합 자동 발급)",
        "2027 신년 총운세 12개월 전체 풀이",
        "내 번호 무제한 저장",
        "2027 월별 재물운 캘린더 리포트"
      ]
    },
    vip_monthly: {
      id: "vip_monthly", tier: "vip", name: "황금 사주 패스", hanja: "貴",
      price: 12900, unit: "원 / 월", cycle: "1개월 이용 · 자동갱신 없음", months: 1, autoRenew: false, badge: "VIP", 
      features: VIP_FEATURES
    },
    vip_lifetime: {
      id: "vip_lifetime", tier: "vip", name: "황금 사주 패스 평생", hanja: "永",
      price: 89000, unit: "원 / 1회", cycle: "평생 이용 · 추가 결제 없음", months: 0, autoRenew: false, badge: "VIP", 
      features: VIP_FEATURES.concat(["추가 결제·자동갱신 없음"])
    },
    /* 무료 배포용 (BC-F- 코드) — 값은 0원, 권한은 황금 사주 패스와 같습니다 */
    free_vip: {
      id: "free_vip", tier: "vip", name: "복채 무료 패스", hanja: "贈",
      price: 0, unit: "원", cycle: "1개월 이용 · 무료 배포 코드", months: 1, autoRenew: false, badge: "무료", 
      features: VIP_FEATURES
    }
  };

  /* 등급별 실제 기능 권한 — 화면 잠금은 모두 이 표를 기준으로 판단합니다 */
  var FEATURES = {
    free:    { noAds: false, goldInstant: false, saveLimit: 5, weeklyAlert: false, weekly5: false, annualReport: false, deepReport: false, tenCombos: false, filters: false, vipTheme: false, luckyDay: false, newYear: false },
    monthly: { noAds: true,  goldInstant: true,  saveLimit: 30, weeklyAlert: true,  weekly5: true,  annualReport: false, deepReport: false, tenCombos: false, filters: false, vipTheme: false, luckyDay: false, newYear: true },
    annual:  { noAds: true,  goldInstant: true,  saveLimit: 0,  weeklyAlert: true,  weekly5: true,  annualReport: true,  deepReport: false, tenCombos: false, filters: false, vipTheme: false, luckyDay: false, newYear: true },
    vip:     { noAds: true,  goldInstant: true,  saveLimit: 0,  weeklyAlert: true,  weekly5: true,  annualReport: true,  deepReport: true,  tenCombos: true,  filters: true,  vipTheme: true,  luckyDay: true,  newYear: true }
  };

  var TIER_NAME = { free: "무료 회원", monthly: "복채 패스", annual: "1년 패스", vip: "황금 사주 패스" };

  /* ───────── 채널 ─────────
     · 웹(일반 접속): 계좌이체 → 이용권 코드 등록 방식 그대로
     · 플레이스토어 앱(?channel=play): 웹과 같은 등급제 + Google Play 인앱결제(Digital Goods API)
       무료 회원은 오늘의 5조합·매주 5조합·심층 리포트·신년 총운세 등이 잠기고,
       결제하면 열립니다. 결제·복원은 아래 PlayBilling 이 담당합니다.
     · PLAY_PAID_GATE = false 로 두면 v1.0.0처럼 전 기능 무료·광고형 모드로 돌아갑니다. */
  var PLAY = !!global.BOKCHAE_PLAY;
  var PLAY_PAID_GATE = true;                 /* 플레이 앱도 유료 등급제(대표님 결정 2026-12-09) */
  var PLAY_FREE = PLAY && !PLAY_PAID_GATE;   /* 전 기능 무료·광고형 모드(예전 동작) */

  /* ───────── 입금 계좌 ───────── */
  var BANK = {
    bank: "카카오뱅크",
    account: "3333-06-3329778",
    holder: "이원철",
    contact: "uuyt77@naver.com"
  };

  /* 비로그인 상태에서 요금제를 고른 뒤 가입·로그인을 마치면
     그 요금제 결제창으로 다시 돌아오게 하기 위한 기억값 */
  var pendingPlan = null;

  /* ───────── 이용권 코드 ─────────
     BC-<등급>-<페이로드 3자><체크섬 2자>   예) BC-P-K7M2Q
       P 복채 패스(월) · Y 1년 패스 · V 황금 사주 패스(월) · L 황금 사주 패스(평생) · W 3일 소원 부적
       F 무료 배포권 — 황금 사주 패스 1개월과 같은 권한(0원, 이벤트·체험용)
     마지막 두 자리는 페이로드·등급·비밀값으로 계산한 체크섬입니다. 아무 문자열이나 넣으면 통과하지 않습니다. */
  var VOUCHER = {
    alpha: "ABCDEFGHJKLMNPQRSTUVWXYZ23456789",
    salt: "BOKCHAE-LOTTO-2026",
    prefix: {
      P: { plan: "monthly", label: "복채 패스" },
      Y: { plan: "annual", label: "1년 패스" },
      V: { plan: "vip_monthly", label: "황금 사주 패스" },
      L: { plan: "vip_lifetime", label: "황금 사주 패스 평생" },
      F: { plan: "free_vip", label: "복채 무료 패스" },
      W: { plan: "wish", label: "3일 소원 부적" }
    }
  };
  var TIER_GATE = { noAds: "복채 패스", goldInstant: "복채 패스", weeklyAlert: "복채 패스", weekly5: "복채 패스", newYear: "복채 패스", annualReport: "1년 패스", deepReport: "황금 사주 패스", tenCombos: "황금 사주 패스", filters: "황금 사주 패스", luckyDay: "황금 사주 패스", vipTheme: "황금 사주 패스" };

  /* ───────── 저장소 ───────── */
  function load(k, d) {
    try {
      var raw = localStorage.getItem(k);
      return raw ? JSON.parse(raw) : d;
    } catch (e) { return d; }
  }
  function save(k, v) {
    try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* 사생활 보호 모드 */ }
  }
  function $(s, root) { return (root || document).querySelector(s); }
  function $$(s, root) { return Array.prototype.slice.call((root || document).querySelectorAll(s)); }
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function won(n) { return Number(n || 0).toLocaleString("ko-KR"); }
  function fmtDate(v) {
    if (!v) return "—";
    var d = new Date(v);
    return d.getFullYear() + ". " + (d.getMonth() + 1) + ". " + d.getDate() + ".";
  }
  function addMonths(date, n) {
    var d = new Date(date.getTime());
    var day = d.getDate();
    d.setDate(1);
    d.setMonth(d.getMonth() + n);
    var last = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
    d.setDate(Math.min(day, last));
    return d;
  }
  function randId(n) {
    var a = "abcdefghijklmnopqrstuvwxyz0123456789", s = "";
    for (var i = 0; i < n; i++) s += a[Math.floor(Math.random() * a.length)];
    return s;
  }
  function toast(msg) {
    var t = $("#toast");
    if (!t) return;
    t.textContent = msg;
    t.classList.add("show");
    clearTimeout(toast._t);
    toast._t = setTimeout(function () { t.classList.remove("show"); }, 2200);
  }

  /* 비밀번호는 평문으로 저장하지 않고 기기 안에서 소금+SHA-256으로만 저장합니다 */
  function hashPass(pass, salt) {
    var text = salt + "::" + pass;
    if (global.crypto && global.crypto.subtle && global.TextEncoder) {
      return global.crypto.subtle.digest("SHA-256", new TextEncoder().encode(text)).then(function (buf) {
        return Array.prototype.map.call(new Uint8Array(buf), function (b) {
          return ("0" + b.toString(16)).slice(-2);
        }).join("");
      });
    }
    var h = 2166136261 >>> 0;
    for (var i = 0; i < text.length; i++) { h ^= text.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; }
    return Promise.resolve("fallback-" + (h >>> 0).toString(16));
  }

  /* ───────── 계정 ───────── */
  function users() { return load(K.users, {}) || {}; }
  function session() { return load(K.session, null); }
  function currentUser() {
    var s = session();
    if (!s) return null;
    return users()[s.email] || null;
  }
  function displayName() {
    var u = currentUser();
    if (!u) return "";
    return u.nick || String(u.email).split("@")[0];
  }
  function prefsAll() { return load(K.prefs, {}) || {}; }
  function prefs() {
    var s = session();
    if (!s) return {};
    return prefsAll()[s.email] || {};
  }
  function setPref(key, val) {
    var s = session();
    if (!s) return;
    var all = prefsAll();
    all[s.email] = all[s.email] || {};
    all[s.email][key] = val;
    save(K.prefs, all);
  }

  /* ───────── 구독 ───────── */
  function subsAll() { return load(K.subs, {}) || {}; }
  /* 로그인 전에 산 플레이스토어 이용권도 잃지 않도록, 계정이 없으면 기기 키에 보관합니다 */
  function subKey() {
    var s = session();
    return s ? s.email : "__device__";
  }
  function rawSub() {
    return subsAll()[subKey()] || null;
  }
  /* 이 기기(계정)에 저장된 '플레이' 구독만 지웁니다.
     회원 정보·프로필·내 번호·이용권 코드 기록은 그대로 두고 구독 상태만 무료로 돌립니다.
     (Play Console에서 환불·취소된 구독이 앱에 '이용 중'으로 남는 문제 해결용) */
  function clearPlaySub() {
    var key = subKey();
    var all = subsAll();
    var sub = all[key];
    if (!sub || sub.mode !== "play") return false;
    delete all[key];
    save(K.subs, all);
    emit();
    return true;
  }
  /* 자동갱신 구독이 만료일을 지나면 다음 주기로 넘깁니다(자동갱신 상품용) */
  function rollRenewals() {
    var key = subKey();
    var all = subsAll(), sub = all[key];
    if (!sub || !sub.autoRenew || !sub.expiresAt) return;
    var plan = PLANS[sub.plan];
    if (!plan || !plan.months) return;
    var guard = 0, changed = false;
    while (new Date(sub.expiresAt).getTime() < Date.now() && guard++ < 36) {
      sub.expiresAt = addMonths(new Date(sub.expiresAt), plan.months).toISOString();
      sub.renewals = (sub.renewals || 0) + 1;
      sub.lastRenewedAt = new Date().toISOString();
      changed = true;
    }
    if (changed) { all[key] = sub; save(K.subs, all); }
  }
  function activeSub() {
    var sub = rawSub();
    if (!sub) return null;
    if (sub.expiresAt && new Date(sub.expiresAt).getTime() < Date.now()) return null;
    return sub;
  }
  function tier() {
    var sub = activeSub();
    return sub ? sub.tier : "free";
  }
  function has(feature) {
    if (PLAY_FREE) {
      /* 전 기능 무료·광고형: 유료 콘텐츠는 전부 열고, 광고(자체 배너·3초 대기)는 유지 */
      if (feature === "noAds" || feature === "goldInstant") return false;
      return true;
    }
    var f = FEATURES[tier()] || FEATURES.free;
    return !!f[feature];
  }
  function saveLimit() {
    if (PLAY_FREE) return 0; /* 전 기능 무료 모드: 내 번호 저장 제한 없음 */
    var f = FEATURES[tier()] || FEATURES.free;
    return f.saveLimit; // 0 = 무제한
  }
  function limitText() {
    var n = saveLimit();
    return n ? n + "개" : "무제한";
  }

  /* ───────── 이용권 코드 검증 · 등록 ───────── */
  function vHash(str) {
    var h = 2166136261;
    for (var i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619) >>> 0;
    }
    return h >>> 0;
  }
  function vCheck(prefix, payload) {
    var h = vHash("BC|" + prefix + "|" + payload + "|" + VOUCHER.salt);
    return VOUCHER.alpha.charAt(h % 32) + VOUCHER.alpha.charAt((h >>> 5) % 32);
  }
  /* 입력값을 정리해 등급·체크섬을 확인합니다. 형식이 아니면 null, 체크섬이 틀리면 valid:false */
  function parseVoucher(raw) {
    var s = String(raw == null ? "" : raw).toUpperCase().replace(/[^A-Z0-9]/g, "");
    if (s.indexOf("BC") !== 0) return null;
    var prefix = s.charAt(2);
    if (!VOUCHER.prefix[prefix]) return null;
    var body = s.slice(3);
    if (body.length !== 5) return null;
    for (var i = 0; i < body.length; i++) {
      if (VOUCHER.alpha.indexOf(body.charAt(i)) < 0) return null;
    }
    var payload = body.slice(0, 3), check = body.slice(3);
    return {
      code: "BC-" + prefix + "-" + body,
      prefix: prefix,
      valid: vCheck(prefix, payload) === check,
      meta: VOUCHER.prefix[prefix]
    };
  }
  function usedCodes() { return load(K.vouchers, {}) || {}; }

  /*
   * 코드 한 개를 등록합니다.
   *  - 등급 코드(P·Y·V·L): 로그인한 계정의 구독으로 등록 (같은 등급이면 남은 기간에 이어 붙임)
   *  - 소원 부적 코드(W): 이 기기의 부적 카드 잠금을 해제
   *  - 등록한 코드는 이 브라우저에서 다시 쓸 수 없습니다.
   */
  function redeemVoucher(raw, opts) {
    opts = opts || {};
    var p = parseVoucher(raw);
    if (!p) return { ok: false, msg: "이용권 코드 형식이 올바르지 않습니다. (예: BC-P-XXXXX)" };
    if (!p.valid) return { ok: false, msg: "유효하지 않은 이용권 코드입니다. 입금 확인 후 받은 코드를 다시 확인해 주세요." };
    var used = usedCodes();
    if (used[p.code]) return { ok: false, msg: "이미 등록된 이용권 코드입니다. 새 코드를 받아 주세요." };

    var now = new Date();
    if (p.prefix === "W") {
      used[p.code] = { at: now.toISOString(), product: "wish" };
      save(K.vouchers, used);
      if (global.Wish && global.Wish.grant) global.Wish.grant(p.code);
      document.dispatchEvent(new CustomEvent("unmyeong:voucher", { detail: { kind: "wish", code: p.code } }));
      return { ok: true, kind: "wish", meta: p.meta };
    }

    var s = session();
    if (!s) return { ok: false, needLogin: true, msg: "이용권을 등록하려면 먼저 로그인해 주세요." };
    var plan = PLANS[p.meta.plan];
    if (!plan) return { ok: false, msg: "이용권 정보를 확인할 수 없습니다." };

    var prev = rawSub();
    var prevActive = !!(prev && prev.tier !== "free" && (!prev.expiresAt || new Date(prev.expiresAt).getTime() > now.getTime()));
    if (prevActive && !prev.expiresAt) {
      return { ok: false, msg: "이미 황금 사주 패스 평생 이용권을 등록하셨습니다. 이 코드는 아직 쓰지 않았으니 다른 기기에서 등록하시거나 문의해 주세요." };
    }
    if (prevActive && prev.plan !== plan.id && !opts.force) {
      var curName = (PLANS[prev.plan] && PLANS[prev.plan].name) || TIER_NAME[prev.tier];
      return {
        ok: false, confirmSwitch: true,
        msg: "지금 이용 중인 등급은 " + curName + "입니다.\n" + p.meta.label + " 이용권으로 바꾸면 남은 기간은 사라집니다. 계속할까요?"
      };
    }

    var base = now;
    if (prevActive && prev.plan === plan.id && prev.expiresAt) base = new Date(prev.expiresAt);
    var sub = {
      plan: plan.id,
      tier: plan.tier,
      name: plan.name,
      price: plan.price,
      currency: "KRW",
      startedAt: now.toISOString(),
      expiresAt: plan.months ? addMonths(base, plan.months).toISOString() : null,
      autoRenew: false,
      mode: p.prefix === "F" ? "free" : "voucher",
      voucher: p.code,
      renewals: 0,
      orderId: "VC-" + p.code
    };
    var all = subsAll();
    all[s.email] = sub;
    save(K.subs, all);
    used[p.code] = { at: now.toISOString(), product: plan.id, email: s.email };
    save(K.vouchers, used);
    emit();
    renderMy();
    return { ok: true, kind: "plan", plan: plan, sub: sub };
  }

  /* ───────── 계좌이체 안내 · 이용권 코드 입력 UI ───────── */
  function copyText(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) return navigator.clipboard.writeText(text);
    return new Promise(function (resolve, reject) {
      try {
        var ta = document.createElement("textarea");
        ta.value = text;
        ta.setAttribute("readonly", "");
        ta.style.position = "fixed";
        ta.style.top = "-1000px";
        document.body.appendChild(ta);
        ta.select();
        ta.setSelectionRange(0, text.length);
        var ok = document.execCommand("copy");
        ta.remove();
        ok ? resolve() : reject(new Error("copy-failed"));
      } catch (e) { reject(e); }
    });
  }

  /* 입금 확인 메일 — 제목·본문을 미리 채워 고객은 '보내기'만 누르면 됩니다 */
  function mailtoHref(amount, planName) {
    var u = currentUser();
    var subject = "[복채로또] 입금 확인 요청 · " + (planName ? planName + " · " : "") + won(amount) + "원";
    var d = new Date();
    var lines = [
      "복채로또 계좌이체 입금을 확인해 주세요.",
      "",
      "· 요금제: " + (planName || "이용권"),
      "· 금액: " + won(amount) + "원",
      "· 입금자명: " + (u ? (u.nick || "") : ""),
      "· 입금일시: " + (d.getMonth() + 1) + "월 " + d.getDate() + "일",
      "· 가입 계정(코드 받을 이메일): " + (u ? u.email : ""),
      "",
      "입금자명과 입금 시각이 다르면 고쳐서 보내주세요.",
      "이용권 코드를 보내주시면 바로 등록하겠습니다."
    ];
    return "mailto:" + BANK.contact +
      "?subject=" + encodeURIComponent(subject) +
      "&body=" + encodeURIComponent(lines.join("\n"));
  }

  function bankBoxHtml(amount, planName) {
    return '<div class="bank-box">' +
      '<div class="bank-title">계좌이체로 입금해 주세요</div>' +
      '<div class="bank-row"><span>은행</span><b>' + BANK.bank + '</b></div>' +
      '<div class="bank-row"><span>계좌번호</span><b class="bank-acc">' + BANK.account + '</b>' +
        '<button type="button" class="bank-copy" data-copy-acc>계좌 복사</button></div>' +
      '<div class="bank-row"><span>예금주</span><b>' + BANK.holder + '</b></div>' +
      '<div class="bank-row bank-amount"><span>입금 금액</span><b>' + won(amount) + '원</b></div>' +
      '</div>' +
      '<p class="pay-guide">입금자명에 <b>본인 성함 또는 닉네임</b>을 적어 주세요. 입금하신 뒤 아래 버튼을 누르면 ' +
        '요금제·금액·가입 계정이 메일에 미리 채워집니다 — 그대로 <b>보내기</b>만 누르시면 <b>이용권 코드</b>를 보내드립니다.</p>' +
      '<p class="pay-guide"><a class="bank-mail" href="' + mailtoHref(amount, planName).replace(/"/g, '&quot;') + '">메일로 입금 확인 요청 보내기</a>' +
        ' <span class="bank-mail-addr">' + BANK.contact + '</span></p>' +
      '<p class="pay-guide">받은 코드를 아래에 입력하면 바로 적용됩니다.</p>';
  }

  function voucherBoxHtml(prefix, label, placeholder) {
    var p = prefix || "top";
    return '<div class="voucher-box">' +
      '<div class="voucher-title">' + (label || "이용권 코드 등록") + '</div>' +
      '<div class="voucher-row">' +
        '<input type="text" class="voucher-input" id="vc-' + p + '-in" placeholder="' + (placeholder || "BC-P-XXXXX") + '" maxlength="14" autocomplete="off" autocapitalize="characters" spellcheck="false" />' +
        '<button type="button" class="voucher-btn" id="vc-' + p + '-go">적용</button>' +
      '</div>' +
      '<p class="voucher-msg" id="vc-' + p + '-msg" hidden></p>' +
      '</div>';
  }

  function setVoucherMsg(el, text, ok) {
    if (!el) return;
    el.hidden = !text;
    el.textContent = text || "";
    el.className = "voucher-msg" + (text ? (ok ? " ok" : " err") : "");
  }

  /* 계좌 복사 버튼만 묶습니다(멤버십 상단 요약 등) */
  function bindCopy(root) {
    $$("[data-copy-acc]", root).forEach(function (b) {
      b.addEventListener("click", function () {
        copyText(BANK.account).then(function () {
          toast(BANK.bank + " " + BANK.account + " 계좌번호를 복사했습니다");
        }).catch(function () {
          toast("계좌번호 " + BANK.account + " 를 길게 눌러 복사해 주세요");
        });
      });
    });
  }

  /* 등록된 이용권 코드 복사 버튼 */ 
  function bindCodeCopy(root) {
    $$("[data-copy-code]", root || document).forEach(function (b) {
      b.addEventListener("click", function () {
        var code = b.getAttribute("data-copy-code") || "";
        if (!code) return;
        copyText(code).then(function () {
          toast("이용권 코드 " + code + " 를 복사했습니다");
        }).catch(function () {
          toast("코드를 길게 눌러 복사해 주세요");
        });
      });
    });
  }

  /* 계좌이체 안내 + 코드 입력 상자를 한 번에 묶습니다 */
  function bindPayBox(root, prefix, onDone) {
    root = root || document;
    bindCopy(root);
    var input = root.querySelector("#vc-" + prefix + "-in");
    var btn = root.querySelector("#vc-" + prefix + "-go");
    var msg = root.querySelector("#vc-" + prefix + "-msg");
    if (!input || !btn) return;

    function submit() {
      var raw = input.value;
      if (!raw.trim()) { setVoucherMsg(msg, "이용권 코드를 입력해 주세요.", false); input.focus(); return; }
      var r = redeemVoucher(raw);
      if (r.confirmSwitch) {
        if (!confirm(r.msg)) return;
        r = redeemVoucher(raw, { force: true });
      }
      if (!r.ok) {
        setVoucherMsg(msg, r.msg, false);
        if (r.needLogin) { closeModal("payModal"); openAuth("login"); }
        return;
      }
      input.value = "";
      setVoucherMsg(msg, "", false);
      if (onDone) onDone(r);
    }
    btn.addEventListener("click", submit);
    input.addEventListener("keydown", function (e) {
      if (e.key === "Enter") { e.preventDefault(); submit(); }
    });
  }

  /* ───────── 플레이스토어 인앱결제 ─────────
     Digital Goods API(window.getDigitalGoodsService) + Payment Request API(https://play.google.com/billing)
     · 상품 ID는 Play Console > 수익 창출 > 상품 > 인앱 상품 / 정기 결제에 등록한 ID와 같아야 합니다.
     · 결제창은 Play 스토어 앱이 그리고, 구매 확인·복원은 Digital Goods API로 처리합니다.
     · purchaseToken은 지금은 이 기기에만 보관합니다(정식 출시 후 서버 검증 연결 지점). */
  var PLAY_BILLING = "https://play.google.com/billing";
  var PLAY_SKUS = {
    bokchae_pass_monthly: { plan: "monthly", type: "subs", name: "복채 패스", period: "월 6,900원", cycle: "매월 자동 갱신" },
    bokchae_vip_monthly: { plan: "vip_monthly", type: "subs", name: "황금 사주 패스", period: "월 12,900원", cycle: "매월 자동 갱신" },
    bokchae_pass_yearly: { plan: "annual", type: "inapp", name: "1년 패스", period: "59,000원 / 년", cycle: "1회 결제 · 12개월" },
    bokchae_vip_lifetime: { plan: "vip_lifetime", type: "inapp", name: "황금 사주 패스 평생", period: "89,000원 / 1회", cycle: "1회 결제 · 평생" },
    bokchae_wish_talisman: { plan: "wish", type: "inapp", name: "3일 소원 부적", period: "10,000원 / 1건", cycle: "1회 결제 · 1건" }
  };
  var PLAY_ORDER = [
    "bokchae_pass_monthly", "bokchae_vip_monthly", "bokchae_pass_yearly",
    "bokchae_vip_lifetime", "bokchae_wish_talisman"
  ];

  /* Play가 주는 가격(현지 통화)을 화면용 문구로 바꿉니다 */
  function moneyText(currency, value) {
    var n = Number(value);
    if (value == null || !isFinite(n)) return "";
    if (currency === "KRW") return won(n) + "원";
    try {
      return n.toLocaleString("ko-KR", { style: "currency", currency: currency || "KRW" });
    } catch (e) { return (currency || "") + " " + n; }
  }

  /* ───── 무료 체험(7일) 오퍼 ─────
     Play Console: bokchae_pass_monthly > 기본 플랜 monthly-base 아래 오퍼 free-trial-7d (7일 무료)
     · Digital Goods API 표준 응답: getDetails() 결과의 subscriptionOfferDetails(없으면 offerDetails) 배열에
       offerId·offerToken·pricingPhases 가 들어 있습니다. 체험은 첫 가격 구간이 0원인 오퍼입니다.
     · Chrome TWA 브리지(android-browser-helper): 오퍼 배열 대신 freeTrialPeriod("P7D")·introductoryPrice* 로
       평탄화해서 줍니다. 이 경우 웹에서 오퍼를 고를 수는 없고(브리지가 첫 오퍼를 자동 선택),
       화면 안내 문구만 무료 체험 여부에 맞춰 줍니다. */
  var PLAY_TRIAL_SKU = "bokchae_pass_monthly";
  var PLAY_TRIAL_OFFER_ID = "free-trial-7d";

  /* ISO 8601 기간(P7D·P1W·P1M·P1Y) → 일수 */
  function isoDays(iso) {
    var m = /^P(?:(\d+)Y)?(?:(\d+)M)?(?:(\d+)W)?(?:(\d+)D)?$/.exec(String(iso || "").toUpperCase());
    if (!m) return 0;
    return (Number(m[1] || 0) * 365) + (Number(m[2] || 0) * 30) + (Number(m[3] || 0) * 7) + Number(m[4] || 0);
  }

  /* 상품 상세에 들어 있는 오퍼 목록 */
  function playOfferList(d) {
    if (!d) return [];
    var list = d.subscriptionOfferDetails || d.offerDetails || [];
    return (list && list.length) ? list : [];
  }
  /* 오퍼의 가격 구간 목록 */
  function playPhases(offer) {
    var p = offer && offer.pricingPhases;
    var list = p && (p.pricingPhaseList || p);
    return (list && list.length) ? list : [];
  }
  /* 가격 구간의 금액(원 단위) */
  function phasePrice(phase) {
    if (!phase) return NaN;
    if (phase.priceAmountMicros != null) return Number(phase.priceAmountMicros) / 1000000;
    var pr = phase.price || null;
    return (pr && pr.value != null) ? Number(pr.value) : NaN;
  }
  /* 이 상품에 붙은 무료 체험 → { days, token, offerId } (없으면 days 0) */
  function playTrial(d) {
    var offers = playOfferList(d), pick = null, i;
    /* ① Play Console에서 정한 오퍼 ID를 먼저 찾습니다 */
    for (i = 0; i < offers.length && !pick; i++) {
      if (String(offers[i].offerId || offers[i].offer_id || "") === PLAY_TRIAL_OFFER_ID) pick = offers[i];
    }
    /* ② 오퍼 ID가 안 오면 첫 가격 구간이 0원인 오퍼를 체험으로 봅니다 */
    for (i = 0; i < offers.length && !pick; i++) {
      var ph = playPhases(offers[i]);
      if (ph.length && phasePrice(ph[0]) === 0 && (ph[0].billingCycleCount == null || Number(ph[0].billingCycleCount) >= 1)) pick = offers[i];
    }
    if (pick) {
      var phases = playPhases(pick);
      return {
        days: phases.length ? isoDays(phases[0].billingPeriod) : 0,
        token: String(pick.offerToken || ""),
        offerId: String(pick.offerId || "")
      };
    }
    /* ③ 평탄화된 브리지 응답 — 체험 기간만 알려 줍니다(오퍼 토큰 없음) */
    return { days: isoDays(d && d.freeTrialPeriod), token: "", offerId: "" };
  }

  var PlayBilling = {
    /* 이 앱(브라우저)이 Play 결제를 쓸 수 있는 환경인지 */
    supported: function () {
      return !!(PLAY && global.getDigitalGoodsService && global.PaymentRequest);
    },
    _svc: null, _svcP: null, _svcErr: "",
    service: function () {
      if (PlayBilling._svc) return Promise.resolve(PlayBilling._svc);
      if (PlayBilling._svcP) return PlayBilling._svcP;
      PlayBilling._svcP = global.getDigitalGoodsService(PLAY_BILLING).then(function (svc) {
        PlayBilling._svc = svc;
        PlayBilling._svcErr = "";
        return svc;
      }, function (e) {
        /* 결제 실패 원인을 화면에서 바로 볼 수 있도록 서비스 오류를 남겨 둡니다 */
        PlayBilling._svcErr = ((e && e.name) ? e.name + ": " : "") + ((e && e.message) || String(e || "err"));
        PlayBilling._svcP = null;
        throw e;
      });
      return PlayBilling._svcP;
    },
    /* 상품 정보(제목·현지 가격). 실패해도 화면 기본 가격으로 계속 진행합니다 */
    details: function () {
      if (!PlayBilling.supported()) return Promise.resolve({});
      return PlayBilling.service().then(function (svc) {
        var idsOf = function (type) {
          return PLAY_ORDER.filter(function (id) { return PLAY_SKUS[id].type === type; });
        };
        var one = function (type) {
          var ids = idsOf(type);
          if (!ids.length) return Promise.resolve([]);
          return svc.getDetails(ids, { type: type }).catch(function () {
            return svc.getDetails(ids).catch(function () { return []; });
          });
        };
        return Promise.all([one("subs"), one("inapp")]).then(function (r) {
          var map = {};
          r[0].concat(r[1]).forEach(function (d) {
            if (!d || !d.itemId) return;
            /* 오퍼 목록(무료 체험 offerToken 포함)을 상품 정보에 함께 담아 둡니다 */
            try { d.offers = playOfferList(d); } catch (e) { /* 읽기 전용이면 원본만 */ }
            map[d.itemId] = d;
          });
          PlayBilling._details = map;
          return map;
        });
      }).catch(function () { return {}; });
    },
    /* 결제 — 성공하면 { sku, purchaseToken, at } */
    purchase: function (sku) {
      var meta = PLAY_SKUS[sku];
      if (!meta) return Promise.reject(new Error("unknown-sku"));
      if (!PlayBilling.supported()) return Promise.reject(new Error("unsupported"));
      return PlayBilling.details().then(function (map) {
        var d = map[sku] || {};
        var plan = PLANS[meta.plan];
        /* 정기 결제는 첫 달 가격(introductoryPrice) 대신 정상가(price)를 보여 줍니다 */
        var price = d.price || null;
        var amount = (price && price.currency && price.value != null)
          ? { currency: price.currency, value: String(price.value) }
          : { currency: "KRW", value: String(plan ? plan.price : 0) };
        /* 무료 체험 상품은 오퍼 토큰을 함께 넘겨야 체험 가격으로 결제됩니다.
           토큰이 없으면(브리지가 오퍼를 안 알려 주거나 이 계정이 체험 대상이 아니면) 예전처럼 sku만 넘깁니다. */
        var data = { sku: sku };
        if (sku === PLAY_TRIAL_SKU) {
          var trial = playTrial(d);
          if (trial.token) data = { sku: sku, offerToken: trial.token };
        }
        return PlayBilling._show(sku, d, meta, amount, data, true);
      });
    },
    /* 결제창을 열고 구매를 승인합니다. data.offerToken 이 있으면 그 오퍼(무료 체험)로 결제합니다. */
    _show: function (sku, d, meta, amount, data, retry) {
      var request = new global.PaymentRequest(
        [{ supportedMethods: PLAY_BILLING, data: data }],
        { total: { label: (d && d.title) || meta.name, amount: amount } }
      );
      return request.show().then(function (response) {
        var det = response.details || {};
        var token = det.purchaseToken || det.token || "";
        /* 3일 안에 승인하지 않으면 Play가 자동 환불하므로 바로 acknowledge 합니다 */
        var ack = token
          ? PlayBilling.service().then(function (svc) {
            return svc.acknowledge(token, meta.type).catch(function () { /* 이미 승인됨 */ });
          }).catch(function () {})
          : Promise.resolve();
        return ack.then(function () {
          return (response.complete ? response.complete("success").catch(function () {}) : Promise.resolve());
        }).then(function () {
          return { sku: sku, purchaseToken: token, at: new Date().toISOString() };
        });
      }, function (err) {
        /* 오퍼 토큰 때문에 결제창이 열리지 않았다면 토큰 없이 한 번만 다시 시도합니다.
           사용자가 결제창을 닫은 경우(AbortError)는 다시 열지 않습니다. */
        var aborted = err && (err.name === "AbortError" || /abort|cancel/i.test(String(err.message || err)));
        if (retry && data && data.offerToken && !aborted) {
          if (global.console && console.warn) { console.warn("[play] offerToken 결제 실패 → 기본 결제로 재시도:", err && err.name, err && err.message); }
          return PlayBilling._show(sku, d, meta, amount, { sku: sku }, false);
        }
        throw err;
      });
    },
    /* 구매 복원 — 이 Google 계정의 구매 내역에서 이용권을 찾아 다시 적용합니다 */
    restore: function () {
      if (!PlayBilling.supported()) return Promise.reject(new Error("unsupported"));
      return PlayBilling.service().then(function (svc) {
        var failed = false;
        var list = function (type) {
          return svc.listPurchases({ type: type }).catch(function () { failed = true; return []; });
        };
        return Promise.all([list("subs"), list("inapp")]).then(function (r) {
          var found = [];
          r[0].concat(r[1]).forEach(function (p) {
            if (!p || !PLAY_SKUS[p.itemId]) return;
            found.push({ sku: p.itemId, purchaseToken: p.purchaseToken || "", at: p.purchaseTime || null });
          });
          /* 구매 내역을 못 읽은 경우는 '구매 없음'과 다릅니다 — 이때는 기존 이용권을 지우지 않습니다 */
          if (failed) throw new Error("list-failed");
          return found;
        });
      });
    }
  };

  /* 결제한 상품을 이 기기의 이용권으로 반영합니다.
     restore=true 는 구매 복원이라 남은 기간을 계속 늘리지 않고 구매 시점 기준으로만 계산합니다. */
  function grantPlayPurchase(p, restore) {
    var meta = p && PLAY_SKUS[p.sku];
    if (!meta) return { ok: false, msg: "알 수 없는 상품입니다." };
    var purchasedAt = p.at ? new Date(p.at) : new Date();

    /* 3일 소원 부적 — 이용권 코드와 같은 방식으로 부적 잠금을 풉니다 */
    if (meta.plan === "wish") {
      var code = "GP-" + (p.purchaseToken ? String(p.purchaseToken).slice(-8).toUpperCase() : randId(8).toUpperCase());
      var usedW = usedCodes();
      if (usedW[code]) return { ok: true, kind: "wish", code: code, already: true };
      usedW[code] = { at: new Date().toISOString(), product: "wish", mode: "play" };
      save(K.vouchers, usedW);
      if (global.Wish && global.Wish.grant) global.Wish.grant(code);
      document.dispatchEvent(new CustomEvent("unmyeong:voucher", { detail: { kind: "wish", code: code } }));
      return { ok: true, kind: "wish", code: code };
    }

    var plan = PLANS[meta.plan];
    if (!plan) return { ok: false, msg: "요금제 정보를 확인할 수 없습니다." };

    var key = subKey();
    var all = subsAll(), prev = all[key];
    var sameSku = !!(prev && prev.mode === "play" && prev.sku === p.sku);
    /* 같은 구매를 다시 복원하면 기간을 늘리지 않고 그대로 둡니다 */
    if (sameSku && p.purchaseToken && prev.purchaseToken === p.purchaseToken) {
      return { ok: true, kind: "plan", plan: plan, sub: prev, already: true };
    }
    var prevActive = !!(prev && prev.tier !== "free" && (!prev.expiresAt || new Date(prev.expiresAt).getTime() > Date.now()));
    var anchor;
    if (restore) anchor = purchasedAt;
    else if (prevActive && prev.plan === plan.id && prev.expiresAt) anchor = new Date(prev.expiresAt);
    else anchor = new Date();
    var expiresAt = plan.months ? addMonths(anchor, plan.months).toISOString() : null;
    /* 복원인데 이미 더 긴 기간이 적용돼 있으면 그대로 둡니다 */
    if (restore && prevActive && prev.expiresAt && expiresAt && new Date(expiresAt) <= new Date(prev.expiresAt)) {
      return { ok: true, kind: "plan", plan: plan, sub: prev, already: true };
    }

    var sub = {
      plan: plan.id,
      tier: plan.tier,
      name: plan.name,
      price: plan.price,
      currency: "KRW",
      startedAt: (prev && prev.plan === plan.id && prev.startedAt) ? prev.startedAt : purchasedAt.toISOString(),
      expiresAt: expiresAt,
      autoRenew: !!plan.autoRenew,
      mode: "play",
      sku: p.sku,
      purchaseToken: p.purchaseToken || "",
      renewals: (prevActive && prev.plan === plan.id) ? (prev.renewals || 0) + (restore ? 0 : 1) : 0,
      orderId: "GP-" + (p.purchaseToken ? String(p.purchaseToken).slice(-10).toUpperCase() : randId(10).toUpperCase())
    };
    all[key] = sub;
    save(K.subs, all);
    emit();
    renderMy();
    return { ok: true, kind: "plan", plan: plan, sub: sub };
  }

  /* 결제 버튼을 누를 때 — Play 결제창을 띄우고 결과를 반영·안내합니다. */
  function playBuy(sku, onDone) {
    if (!PlayBilling.supported()) {
      toast("지금 환경에서는 스토어 결제를 열 수 없습니다. 플레이스토어에서 설치한 앱에서 이용해 주세요");
      return;
    }
    toast("Google Play 결제창을 여는 중…");
    PlayBilling.purchase(sku).then(function (res) {
      var r = grantPlayPurchase(res, false);
      if (!r.ok) { toast(r.msg || "결제를 반영하지 못했습니다"); return; }
      if (r.kind === "wish") { toast("3일 소원 부적을 결제했습니다 · 원본 카드를 저장할 수 있어요"); }
      else { toast(r.plan.name + " 이용권이 적용되었습니다" + (r.sub.expiresAt ? " · " + fmtDate(r.sub.expiresAt) + "까지" : " · 평생 이용")); }
      if (onDone) onDone(r);
    }).catch(function (err) {
      var name = err && err.name;
      if (name === "AbortError" || name === "NotAllowedError") { toast("결제를 취소했습니다"); return; }
      if (err && err.message === "unsupported") { toast("지금 환경에서는 스토어 결제를 열 수 없습니다"); return; }
      if (window.console && console.warn) { console.warn("[play] purchase failed:", err && err.name, err && err.message, PlayBilling._svcErr); }
      toast("결제를 마치지 못했습니다. 잠시 후 다시 시도해 주세요");
    });
  }

  /* 구매 복원 버튼 */
  function playRestore(btn) {
    if (!PlayBilling.supported()) {
      toast("지금 환경에서는 구매 복원을 할 수 없습니다. 플레이스토어 앱에서 이용해 주세요");
      return;
    }
    if (btn) btn.disabled = true;
    toast("구매 내역을 확인하는 중…");
    PlayBilling.restore().then(function (list) {
      if (!list.length) { restoreNoPlayEntitlement("이 Google 계정으로 구매한 이용권이 없습니다"); return; }
      /* 여러 건이 있으면 남는 기간이 긴 상품을 마지막에 적용해 최종 등급이 되게 합니다 */
      var rank = function (sku) {
        var p = PLAY_SKUS[sku] && PLAY_SKUS[sku].plan;
        if (p === "wish") return -1;
        if (p === "vip_lifetime") return 3;
        if (p === "annual") return 2;
        return 1;
      };
      list.sort(function (a, b) { return rank(a.sku) - rank(b.sku); });
      var best = null;
      list.forEach(function (p) {
        var r = grantPlayPurchase(p, true);
        if (!r.ok || !r.sub) return;
        if (!best || scoreSub(r.sub) > scoreSub(best.sub)) best = r;
      });
      if (best) {
        toast(best.plan.name + " 이용권을 복원했습니다" + (best.sub.expiresAt ? " · " + fmtDate(best.sub.expiresAt) + "까지" : " · 평생 이용"));
        renderAll();
        renderMy();
      } else {
        restoreNoPlayEntitlement("복원할 이용권을 찾지 못했습니다");
      }
    }).catch(function () {
      /* 네트워크·Digital Goods API 실패 — 확인하지 못했으므로 기존 이용권은 그대로 둡니다 */
      toast("구매 복원을 마치지 못했습니다. 잠시 후 다시 시도해 주세요");
    }).then(function () { if (btn) btn.disabled = false; });
  }

  /* Play 계정에 되살릴 이용권이 없을 때(환불·해지·만료).
     이 기기에 '플레이'로 남은 구독이 있으면 무료 회원으로 되돌리고, 그 외(무료·코드 등록)는 안내만 합니다. */
  function restoreNoPlayEntitlement(fallback) {
    var cur = rawSub();
    if (cur && cur.mode === "play" && clearPlaySub()) {
      toast("Google Play에 활성 이용권이 없어 무료 회원으로 전환했습니다");
      renderAll();
      renderMy();
      return;
    }
    toast(fallback);
  }
  function scoreSub(sub) {
    if (!sub) return 0;
    if (!sub.expiresAt) return 9e15;
    return new Date(sub.expiresAt).getTime();
  }

  /* 로그인 전에(기기 키에) 산 플레이 이용권을 계정으로 옮깁니다 */
  function migrateDeviceSub() {
    if (!PLAY) return;
    var s = session();
    if (!s) return;
    var all = subsAll();
    var dev = all["__device__"];
    if (!dev) return;
    var cur = all[s.email];
    all[s.email] = (cur && scoreSub(cur) >= scoreSub(dev)) ? cur : dev;
    delete all["__device__"];
    save(K.subs, all);
  }

  /* ───────── 결제 어댑터 ─────────
     ↓↓ 정식 출시 시 이 객체만 스토어/서버 호출로 바꾸면 됩니다. */
  var Billing = {
    mode: "test",
    /* 실제 구현 예: playBilling.purchase(productId) → purchaseToken → 서버 검증 → entitlement 반환 */
    purchase: function (plan) {
      /* 플레이스토어 앱은 Google Play 인앱결제로 처리합니다 */
      var sku = null;
      PLAY_ORDER.forEach(function (id) {
        if (!sku && PLAY_SKUS[id].plan === plan.id) sku = id;
      });
      if (PLAY && sku) {
        return PlayBilling.purchase(sku).then(function (res) {
          var r = grantPlayPurchase(res, false);
          if (!r.ok) throw new Error("grant-failed");
          return r.sub;
        });
      }
      var s = session();
      if (!s) return Promise.reject(new Error("no-session"));
      var now = new Date();
      var sub = {
        plan: plan.id,
        tier: plan.tier,
        name: plan.name,
        price: plan.price,
        currency: "KRW",
        startedAt: now.toISOString(),
        expiresAt: plan.months ? addMonths(now, plan.months).toISOString() : null,
        autoRenew: !!plan.autoRenew,
        mode: "test",
        renewals: 0,
        orderId: "TEST-" + randId(10).toUpperCase()
      };
      var all = subsAll();
      all[s.email] = sub;
      save(K.subs, all);
      return Promise.resolve(sub);
    },
    cancel: function () {
      var key = subKey();
      var all = subsAll(), sub = all[key];
      if (!sub) return false;
      sub.autoRenew = false;
      sub.canceledAt = new Date().toISOString();
      all[key] = sub;
      save(K.subs, all);
      return true;
    },
    resume: function () {
      var key = subKey();
      var all = subsAll(), sub = all[key];
      if (!sub || !PLANS[sub.plan] || !PLANS[sub.plan].autoRenew) return false;
      sub.autoRenew = true;
      delete sub.canceledAt;
      all[key] = sub;
      save(K.subs, all);
      return true;
    },
    reset: function () {
      var key = subKey();
      var all = subsAll();
      delete all[key];
      save(K.subs, all);
    }
  };

  /* ───────── 모달 제어 ───────── */
  function openModal(id) {
    var m = document.getElementById(id);
    if (m) m.classList.add("show");
  }
  function closeModal(id) {
    var m = document.getElementById(id);
    if (m) m.classList.remove("show");
  }
  function closeAll() {
    $$(".modal-back.show").forEach(function (m) { m.classList.remove("show"); });
  }

  /* ───────── 상단 계정 칩 ───────── */
  function renderChip() {
    var label = $("#acctLabel"), dot = $("#acctDot");
    var u = currentUser(), t = tier();
    if (!label) return;
    label.textContent = u ? displayName() : "로그인";
    if (dot) {
      dot.className = "acct-dot" + (t === "free" ? "" : " paid tier-" + t);
    }
    var btn = $("#acctBtn");
    if (btn) {
      btn.classList.toggle("on", !!u);
      btn.setAttribute("aria-label", u ? displayName() + " · " + TIER_NAME[t] + " · 내 정보 열기" : "로그인 · 회원가입");
    }
    document.body.classList.toggle("is-member", t !== "free");
    document.body.classList.toggle("vip-theme", has("vipTheme"));
  }

  /* ───────── 번호 카드 위 등급 표시 ───────── */
  function renderMemberBar() {
    var el = $("#memberBar");
    if (!el) return;
    if (PLAY_FREE) {
      el.hidden = false;
      el.className = "member-bar tier-free";
      el.innerHTML = '<span class="mb-badge">무료 이용</span>' +
        "<span>모든 콘텐츠가 열려 있습니다 · 광고를 포함한 무료 앱입니다.</span>";
      return;
    }
    var t = tier();
    if (t === "free") {
      /* 플레이 앱 무료 회원: 잠금 안내 + 멤버십으로 */
      if (PLAY) {
        el.hidden = false;
        el.className = "member-bar tier-free";
        el.innerHTML = '<span class="mb-badge">무료 회원</span>' +
          "<span>전체 풀이·심층 리포트·매주 5조합은 멤버십에서 열립니다 (Google Play 결제) · <a href='#membership' data-open-plans>멤버십 보기</a></span>";
        return;
      }
      el.hidden = true; el.innerHTML = ""; return;
    }
    el.hidden = false;
    el.className = "member-bar tier-" + t;
    el.innerHTML =
      '<span class="mb-badge">' + TIER_NAME[t] + "</span>" +
      "<span>" + (t === "vip"
        ? "이번 주 복채 5조합 · 정밀 10조합 · 심층 리포트까지 모두 열려 있습니다."
        : "광고 없이 오늘의 황금 5조합과 이번 주 복채 5조합이 열려 있습니다.") + "</span>";
  }

  /* ───────── 요금제 카드 ───────── */
  var vipChoice = "vip_monthly";

  function planCard(plan, opts) {
    opts = opts || {};
    var isNow = opts.now;
    var btn;
    if (plan.id === "free") {
      btn = currentUser() && tier() !== "free"
        ? '<p class="plan-foot">이용 기간이 끝나면 자동으로 무료 회원이 됩니다</p>'
        : '<button type="button" class="btn btn-ghost" data-free="1">' + (currentUser() ? "현재 등급" : "무료로 시작") + "</button>";
    } else {
      btn = '<button type="button" class="btn ' + (plan.tier === "vip" ? "btn-gold" : "btn-primary") + '" data-buy="' + plan.id + '">' +
        (isNow ? "이용 기간 연장하기" : plan.name.replace(" 회원", "") + " 시작하기") + "</button>";
    }
    return '<div class="plan plan-' + plan.tier + (isNow ? " now" : "") + '" data-plan="' + plan.id + '">' +
      '<div class="plan-top">' +
        '<span class="plan-name"><i aria-hidden="true">' + plan.hanja + "</i>" + plan.name + "</span>" +
        (plan.badge ? '<span class="plan-badge badge-' + (plan.tier === "vip" ? "vip" : "popular") + '">' + plan.badge + "</span>" : "") +
        (isNow ? '<span class="plan-now">이용 중</span>' : "") +
      "</div>" +
      '<div class="plan-price"><b>' + won(plan.price) + "</b><small>" + plan.unit + "</small><em>" + plan.cycle + "</em></div>" +
      '<ul class="plan-feats">' + plan.features.map(function (f) { return "<li>" + f + "</li>"; }).join("") + "</ul>" +
      btn +
      "</div>";
  }

  function vipCard() {
    var plan = PLANS[vipChoice];
    var isNow = tier() === "vip";
    var cur = rawSub();
    var forever = !!(cur && cur.tier === "vip" && !cur.expiresAt);
    return '<div class="plan plan-vip' + (isNow ? " now" : "") + '" data-plan="vip">' +
      '<div class="plan-top">' +
        '<span class="plan-name"><i aria-hidden="true">' + plan.hanja + "</i>황금 사주 패스</span>" +
        '<span class="plan-badge badge-vip">VIP</span>' +
        (isNow ? '<span class="plan-now">이용 중</span>' : "") +
      "</div>" +
      '<div class="seg seg-vip" role="group" aria-label="VIP 결제 방식 선택">' +
        '<button type="button" data-vip="vip_monthly" class="' + (vipChoice === "vip_monthly" ? "on" : "") + '">월 12,900원</button>' +
        '<button type="button" data-vip="vip_lifetime" class="' + (vipChoice === "vip_lifetime" ? "on" : "") + '">평생 89,000원</button>' +
      "</div>" +
      '<div class="plan-price"><b>' + won(plan.price) + '</b><small>' + plan.unit + "</small><em>" + plan.cycle + "</em></div>" +
      '<ul class="plan-feats">' + plan.features.map(function (f) { return "<li>" + f + "</li>"; }).join("") + "</ul>" +
      '<button type="button" class="btn btn-gold" data-buy="' + plan.id + '">' +
        (isNow ? (plan.months && !forever ? "이용 기간 연장하기" : "이용 중 (평생)") : "황금 사주 패스 시작하기") + "</button>" +
      "</div>";
  }

  function renderPlans() {
    var box = $("#planList");
    if (!box) return;
    if (PLAY_FREE) { box.innerHTML = ""; return; } /* 전 기능 무료 모드: 요금표를 그리지 않음 */
    if (PLAY) { renderPlayPlans(box); return; }
    var t = tier();
    var free = {
      id: "free", tier: "free", name: "무료 회원", hanja: "無",
      price: 0, unit: "원", cycle: "평생 무료 · 광고 포함", badge: "",
      features: [
        "오늘의 재물운 요약 · 행운 숫자",
        "사주 추천 1조합",
        "3초 복채 후 황금 5조합",
        "내 번호 저장 5개"
      ]
    };
    box.innerHTML =
      planCard(free, { now: !!currentUser() && t === "free" }) +
      planCard(PLANS.monthly, { now: rawSub() && rawSub().plan === "monthly" }) +
      planCard(PLANS.annual, { now: rawSub() && rawSub().plan === "annual" }) +
      vipCard();

    var tierNow = $("#tierNow");
    if (tierNow) tierNow.textContent = TIER_NAME[t] + (t === "free" ? "" : " · 이용 중");

    $$("[data-vip]", box).forEach(function (b) {
      b.addEventListener("click", function () {
        vipChoice = b.getAttribute("data-vip");
        renderPlans();
      });
    });
    $$("[data-buy]", box).forEach(function (b) {
      b.addEventListener("click", function () { openPay(b.getAttribute("data-buy")); });
    });
    var fb = $("[data-free]", box);
    if (fb) fb.addEventListener("click", function () {
      if (!currentUser()) { openAuth("signup"); return; }
      toast("이미 무료 회원입니다. 마음에 드는 요금제를 골라 주세요");
    });
  }

  /* ───────── 플레이스토어 요금제(Google Play 결제) ─────────
     웹과 같은 등급제지만 결제는 계좌이체 대신 Google Play 인앱결제로 합니다. */
  /* 무료 체험 안내 문구 — 웹(계좌이체) 화면에는 쓰지 않고 Google Play 화면에서만 씁니다 */
  function playTrialText(sku, d) {
    if (sku !== PLAY_TRIAL_SKU) return "";
    var trial = playTrial(d);
    if (!trial.days) return "";
    var after = (d && d.price && d.price.currency && d.price.value != null)
      ? "월 " + (moneyText(d.price.currency, d.price.value) || String(PLAY_SKUS[sku].period).replace(/^월\s*/, ""))
      : PLAY_SKUS[sku].period;
    return "🎁 " + trial.days + "일 무료 체험 후 " + after + " · 체험 중 해지하면 청구되지 않습니다";
  }

  function playPlanCard(sku, priceMap) {
    var meta = PLAY_SKUS[sku];
    var plan = PLANS[meta.plan];
    var cur = rawSub();
    var isNow = !!(cur && cur.mode === "play" && cur.sku === sku && tier() !== "free");
    var d = priceMap && priceMap[sku];
    var price = (d && d.price) ? (moneyText(d.price.currency, d.price.value) || meta.period) : meta.period;
    var feats = plan ? plan.features : [
      "3일 동안 소원을 빌어 주는 부적 카드 1장",
      "고해상도 1080×1440 PNG 원본 저장",
      "카카오톡·인스타그램으로 바로 공유"
    ];
    var kind = plan ? plan.tier : "wish";
    var hanja = plan ? plan.hanja : "符";
    return '<div class="plan plan-' + kind + (isNow ? " now" : "") + '" data-sku="' + sku + '">' +
      '<div class="plan-top">' +
        '<span class="plan-name"><i aria-hidden="true">' + hanja + "</i>" + meta.name + "</span>" +
        (kind === "vip" ? '<span class="plan-badge badge-vip">VIP</span>' : (plan && plan.badge ? '<span class="plan-badge badge-popular">' + plan.badge + "</span>" : "")) +
        (isNow ? '<span class="plan-now">이용 중</span>' : "") +
      "</div>" +
      '<div class="plan-price"><b>' + esc(price) + "</b><em>" + meta.cycle + " · Google Play</em></div>" +
      (sku === PLAY_TRIAL_SKU ? '<p class="plan-trial" data-trial="' + sku + '"></p>' : "") +
      '<ul class="plan-feats">' + feats.map(function (f) { return "<li>" + f + "</li>"; }).join("") + "</ul>" +
      '<button type="button" class="btn ' + (kind === "vip" ? "btn-gold" : "btn-primary") + '" data-play-buy="' + sku + '">' +
        (isNow ? (plan && plan.months ? "이용 기간 연장" : "이용 중 (평생)") : meta.name + " 구매") +
      "</button>" +
      "</div>";
  }

  function renderPlayPlans(box) {
    var t = tier();
    var free = {
      id: "free", tier: "free", name: "무료 회원", hanja: "無",
      price: 0, unit: "원", cycle: "평생 무료 · 광고 포함", badge: "",
      features: [
        "오늘의 재물운 요약 · 행운 숫자",
        "사주 추천 1조합",
        "3초 광고 후 오늘의 황금 5조합",
        "내 번호 저장 5개"
      ]
    };
    var supported = PlayBilling.supported();
    var head =
      '<div class="card-head" style="margin:0 0 8px"><span class="hanja">金</span><h2 style="font-size:15px">멤버십</h2><span class="rule"></span></div>' +
      '<p class="tiny" style="text-align:left;margin:0 0 10px">무료 회원도 기본 풀이는 그대로 쓸 수 있어요. 결제하면 잠긴 풀이가 열리고 광고·대기가 없어집니다. ' +
        "결제와 구매 복원은 <b>Google Play</b> 계정으로 이루어집니다.</p>";
    var notice = supported
      ? playTermsHtml()
      : '<p class="tiny" style="text-align:left;margin:12px 0 0">지금 환경에서는 스토어 결제를 열 수 없습니다. <b>플레이스토어에서 설치한 앱</b>에서 결제할 수 있어요. (일반 브라우저에서는 홈페이지의 계좌이체·이용권 코드로 이용하실 수 있습니다)</p>';

    box.innerHTML = head +
      planCard(free, { now: t === "free" }) +
      playPlanCard("bokchae_pass_monthly") +
      playPlanCard("bokchae_pass_yearly") +
      playPlanCard("bokchae_vip_monthly") +
      playPlanCard("bokchae_vip_lifetime") +
      playPlanCard("bokchae_wish_talisman") +
      (supported ? '<button type="button" class="btn btn-ghost" id="playRestore" style="margin-top:6px">구매 복원</button>' : "") +
      notice;

    var tierNow = $("#tierNow");
    if (tierNow) tierNow.textContent = TIER_NAME[t] + (t === "free" ? "" : " · 이용 중");

    $$("[data-play-buy]", box).forEach(function (b) {
      b.addEventListener("click", function () { playBuy(b.getAttribute("data-play-buy"), function () { renderPlans(); }); });
    });
    var rb = $("#playRestore", box);
    if (rb) rb.addEventListener("click", function () { playRestore(rb); });
    var fb = $("[data-free]", box);
    if (fb) fb.addEventListener("click", function () {
      if (!currentUser()) { openAuth("signup"); return; }
      toast("이미 무료 회원입니다. 마음에 드는 요금제를 골라 주세요");
    });

    /* Google Play가 주는 현지 가격과 무료 체험 여부로 카드 내용을 바꿔 끼웁니다 */
    if (supported) {
      PlayBilling.details().then(function (map) {
        PLAY_ORDER.forEach(function (sku) {
          var d = map[sku];
          if (!d) return;
          var card = $('[data-sku="' + sku + '"]', box);
          if (!card) return;
          if (d.price) {
            var b = card.querySelector(".plan-price b");
            if (b) b.textContent = moneyText(d.price.currency, d.price.value) || b.textContent;
          }
          var trialEl = card.querySelector(".plan-trial");
          if (trialEl) trialEl.textContent = playTrialText(sku, d);
        });
      });
    }
  }

  /* Google Play 결제 기준 약관·환불 안내 */
  function playTermsHtml() {
    return '<details class="terms" id="playTerms" style="margin-top:12px">' +
      "<summary>결제 · 구독 관리 · 환불 조건 (Google Play)</summary><ul>" +
      "<li><b>요금</b> — 복채 패스 월 6,900원 / 1년 패스 59,000원(12개월) / 황금 사주 패스 월 12,900원 또는 평생 89,000원 / 3일 소원 부적 10,000원(1건). 화면에 보이는 금액은 Google Play가 표시하는 현지 통화 가격과 같고 부가세를 포함합니다.</li>" +
      "<li><b>무료 체험</b> — 복채 패스(월)에 7일 무료 체험 오퍼가 적용되는 계정은 체험 기간에는 요금이 청구되지 않고, 체험 기간이 끝나면 표시된 월 요금으로 자동 결제·갱신되며 체험 중에 해지하면 청구되지 않습니다. 해지는 <b>Google Play 스토어 앱 > 결제 및 정기 결제</b>에서 할 수 있습니다(체험 중 해지해도 남은 기간은 이용).</li>" +
      "<li><b>정기 결제</b> — 복채 패스·황금 사주 패스(월)는 <b>매월 자동 갱신</b>됩니다. <b>Google Play 스토어 앱 > 결제 및 정기 결제</b>에서 언제든지 해지할 수 있고, 해지하면 다음 결제일부터 청구되지 않으며 이미 결제한 기간이 끝날 때까지는 그대로 이용됩니다.</li>" +
      "<li><b>1회 결제</b> — 1년 패스·황금 사주 패스 평생·3일 소원 부적은 자동 갱신이 없는 단건 상품입니다.</li>" +
      "<li><b>환불</b> — 결제·환불은 <b>Google Play 고객센터의 환불 정책</b>(구매 후 일정 시간 이내 등)에 따릅니다. 앱 안에서 문의하시면 확인해 드립니다.</li>" +
      "<li><b>청약철회</b> — 황금 5조합·심층 리포트·부적 카드처럼 <b>디지털 콘텐츠 열람을 시작한 뒤</b>에는 청약철회가 제한될 수 있습니다(전자상거래법 제17조 제2항, Google Play 정책).</li>" +
      "<li><b>기기 변경·재설치</b> — 같은 Google 계정이면 아래 <b>구매 복원</b>으로 이용권이 되살아나고, 복원해도 기간이 중복 계산되지 않습니다.</li>" +
      "<li><b>가격 변경</b> — 요금이 바뀌면 최소 30일 전에 앱과 스토어에서 알립니다.</li>" +
      "</ul></details>";
  }

  function toggleRow(id, label, desc, checked, disabled) {
    return '<label class="set-row' + (disabled ? " off" : "") + '">' +
      '<span class="set-txt"><b>' + label + "</b><small>" + desc + "</small></span>" +
      '<span class="switch"><input type="checkbox" id="' + id + '"' + (checked ? " checked" : "") + (disabled ? " disabled" : "") + ' /><i></i></span>' +
      "</label>";
  }

  /* 이번 주 복채 5조합 발급 상태 (app.js의 window.Weekly) */
  function weekLine() {
    if (!has("weekly5")) return "복채 패스부터 자동 발급";
    var W = global.Weekly;
    if (!W || !W.current) return "발급 준비";
    var w = W.current();
    if (w) return w.round + "회 · 5조합 발급 완료";
    var info = W.info ? W.info() : null;
    return info && info.round ? info.round + "회 · 사주 입력 후 발급" : "발급 대기";
  }

  function renderMy() {
    var body = $("#myBody");
    if (!body) return;
    var u = currentUser();

    /* 전 기능 무료·광고형: 계정·알림만 보여 주고 요금제·이용권 문구는 쓰지 않습니다 */
    if (PLAY_FREE) {
      var savedP = load(K.saved, []) || [];
      var limitP = saveLimit();
      if (!u) {
        body.innerHTML =
          '<div class="my-guest">' +
            '<p>로그인하면 이 기기 안에서 내 사주·저장한 번호를 이어서 볼 수 있습니다.<br />모든 기능은 <b>무료</b>로 이용 중입니다.</p>' +
            '<button type="button" class="btn btn-primary" data-my="signup">회원가입</button>' +
            '<button type="button" class="btn btn-ghost" data-my="login" style="margin-top:8px">로그인</button>' +
          "</div>" +
          '<p class="tiny center">계정 정보는 이 기기에만 저장됩니다 · 결제 기능 없음</p>' +
          '<div class="btn-row" style="margin-top:10px"><button type="button" class="btn btn-ghost" data-my="plans">심층 리포트 보기</button></div>';
        bindMy();
        return;
      }
      var pP = prefs();
      body.innerHTML =
        '<div class="who">' +
          '<span class="who-avatar">' + esc((displayName() || "?").slice(0, 1)) + "</span>" +
          '<span class="who-txt"><b>' + esc(displayName()) + "</b><small>" + esc(u.email) + " · 가입 " + fmtDate(u.createdAt) + "</small></span>" +
          '<span class="tier-pill tier-free">무료 이용</span>' +
        "</div>" +
        '<div class="kv-list">' +
          '<div class="kv"><span>이용 상태</span><b>무료 · 모든 기능 열림</b></div>' +
          '<div class="kv"><span>내 번호 저장</span><b>' + savedP.length + " / " + (limitP ? limitP + "개" : "무제한") + "</b></div>" +
          '<div class="kv"><span>이번 주 복채 5조합</span><b>' + weekLine() + "</b></div>" +
        "</div>" +
        '<p class="tiny center" style="margin:10px 0 0">광고를 포함한 무료 앱입니다 · 결제·구독 기능이 없습니다.</p>' +
        '<div class="card-head" style="margin:16px 0 6px"><span class="hanja">告</span><h2 style="font-size:14px">알림 설정</h2><span class="rule"></span></div>' +
        toggleRow("prefWeekly", "매주 토요일 당첨 알림", "토요일 추첨 후 내 번호 결과를 알려 드립니다 (앱 출시 후 푸시)", !!pP.weekly, false) +
        toggleRow("prefLucky", "명당 기운 길일 알림", "재물운이 높은 날을 미리 알려 드립니다", !!pP.luckyDay, false) +
        '<div class="btn-row" style="margin-top:8px">' +
          '<button type="button" class="btn btn-ghost" data-my="signout">로그아웃</button>' +
          '<button type="button" class="btn btn-ghost" data-my="delete">회원 탈퇴</button>' +
        "</div>";
      bindMy();
      return;
    }

    /* 플레이스토어 등급제: 결제한 이용권과 Google Play 결제 안내를 보여 줍니다 */
    if (PLAY) {
      var subP = rawSub(), tP = tier();
      var savedP2 = load(K.saved, []) || [];
      var pP2 = prefs();
      var stateLineP = "";
      if (subP && tP !== "free") {
        stateLineP = (subP.expiresAt
          ? '<div class="kv"><span>이용 만료일</span><b>' + fmtDate(subP.expiresAt) + (subP.autoRenew ? " · 자동 갱신" : " · 자동 갱신 없음") + "</b></div>"
          : '<div class="kv"><span>이용 기간</span><b>평생 이용 · 추가 결제 없음</b></div>') +
          '<div class="kv"><span>결제 정보</span><b>Google Play' + (subP.orderId ? " · " + esc(subP.orderId) : "") + "</b></div>";
      } else {
        stateLineP = '<div class="kv"><span>구독 상태</span><b>무료 회원 (잠긴 풀이 있음)</b></div>';
      }
      body.innerHTML =
        (u
          ? '<div class="who">' +
              '<span class="who-avatar">' + esc((displayName() || "?").slice(0, 1)) + "</span>" +
              '<span class="who-txt"><b>' + esc(displayName()) + "</b><small>" + esc(u.email) + " · 가입 " + fmtDate(u.createdAt) + "</small></span>" +
              '<span class="tier-pill tier-' + tP + '">' + TIER_NAME[tP] + "</span>" +
            "</div>"
          : '<div class="my-guest">' +
              '<p>로그인하면 이 기기 안에서 내 사주·저장한 번호를 이어서 볼 수 있습니다. 결제는 로그인 없이도 Google Play 계정으로 할 수 있어요.</p>' +
              '<button type="button" class="btn btn-primary" data-my="signup">회원가입</button>' +
              '<button type="button" class="btn btn-ghost" data-my="login" style="margin-top:8px">로그인</button>' +
            "</div>") +
        '<div class="kv-list">' + stateLineP +
          '<div class="kv"><span>내 번호 저장</span><b>' + savedP2.length + " / " + limitText() + "</b></div>" +
          '<div class="kv"><span>이번 주 복채 5조합</span><b>' + weekLine() + "</b></div>" +
        "</div>" +
        (tP === "free"
          ? '<button type="button" class="btn btn-primary" data-my="plans" style="margin:12px 0 4px">멤버십 보고 잠긴 풀이 열기</button>'
          : '<button type="button" class="btn btn-ghost" data-my="plans" style="margin:12px 0 4px">요금제 변경 · 연장</button>') +
        (has("weekly5") ? '<button type="button" class="btn btn-primary" data-my="weekly" style="margin:0 0 4px">이번 주 복채 5조합 보기</button>' : "") +
        '<button type="button" class="btn btn-ghost" id="myRestore" style="margin:0 0 4px">구매 복원 (기기 변경·재설치)</button>' +
        '<div class="card-head" style="margin:16px 0 6px"><span class="hanja">告</span><h2 style="font-size:14px">알림 설정</h2><span class="rule"></span></div>' +
        toggleRow("prefWeekly", "매주 토요일 당첨 알림", has("weeklyAlert") ? "토요일 추첨 후 내 번호 결과를 알려 드립니다 (앱 출시 후 푸시)" : "복채 패스부터 사용할 수 있습니다", !!pP2.weekly, !has("weeklyAlert")) +
        toggleRow("prefLucky", "명당 기운 길일 알림", has("luckyDay") ? "재물운이 높은 날을 미리 알려 드립니다 (VIP)" : "VIP 회원 전용입니다", !!pP2.luckyDay, !has("luckyDay")) +
        (u ? '<div class="btn-row" style="margin-top:8px">' +
          '<button type="button" class="btn btn-ghost" data-my="signout">로그아웃</button>' +
          '<button type="button" class="btn btn-ghost" data-my="delete">회원 탈퇴</button>' +
        "</div>" : "") +
        '<p class="tiny center" style="margin-top:12px">결제·환불·정기 결제 해지는 Google Play 정책을 따릅니다. 정기 결제는 Play 스토어 앱 > 결제 및 정기 결제에서 언제든지 해지할 수 있고, 해지해도 결제한 기간까지는 이용됩니다.</p>';
      bindMy();
      var mrb = $("#myRestore");
      if (mrb) mrb.addEventListener("click", function () { playRestore(mrb); });
      return;
    }

    if (!u) {
      body.innerHTML =
        '<div class="my-guest">' +
          '<p>로그인하면 요금제를 고르고 <b>이용권 코드</b>를 등록할 수 있습니다.<br />이메일로 30초면 가입됩니다.</p>' +
          '<button type="button" class="btn btn-primary" data-my="signup">회원가입</button>' +
          '<button type="button" class="btn btn-ghost" data-my="login" style="margin-top:8px">로그인</button>' +
        "</div>" +
        '<p class="tiny center">계정과 구독 정보는 이 기기에만 저장됩니다.</p>' +
        '<div class="btn-row" style="margin-top:10px"><button type="button" class="btn btn-ghost" data-my="plans">요금제 보기</button></div>';
      bindMy();
      return;
    }

    var sub = rawSub(), t = tier();
    var saved = load(K.saved, []) || [];
    var limit = saveLimit();
    var p = prefs();

    var stateLine = "";
    if (sub && t !== "free") {
      if (!sub.expiresAt) {
        stateLine = '<div class="kv"><span>이용 기간</span><b>평생 이용 · 추가 결제 없음</b></div>';
      } else {
        stateLine = '<div class="kv"><span>이용 만료일</span><b>' + fmtDate(sub.expiresAt) + " · 자동갱신 없음</b></div>";
      }
      stateLine += '<div class="kv"><span>등록 방식</span><b>' + (sub.mode === "free" ? "무료 이용권" : "계좌이체 이용권") + ' (' + (sub.voucher || "-") + ")</b></div>";
    } else {
      stateLine = '<div class="kv"><span>구독 상태</span><b>구독 없음 (무료 회원)</b></div>';
    }

    /* 계좌이체 이용권은 자동갱신이 없어 해지·철회 버튼이 필요 없습니다 */
    var actions = "";

    /* 등록한 이용권 코드를 그대로 보여주고 복사·보관을 안내합니다
       (기기 변경·캐시 삭제 시 이 코드로 복구) */
    var voucherBlock = "";
    if (sub && sub.voucher) {
      voucherBlock =
        '<div class="voucher-box my-code-box">' +
          '<div class="voucher-title">내 이용권 코드</div>' +
          '<div class="voucher-row">' +
            '<b class="my-code">' + esc(sub.voucher) + '</b>' +
            '<button type="button" class="bank-copy" data-copy-code="' + esc(sub.voucher) + '">코드 복사</button>' +
          '</div>' +
          '<p class="voucher-msg ok" style="margin-top:7px">이 코드를 꼭 보관해 주세요. 폰을 바꾸거나 브라우저 기록을 지우면 이용권이 사라지는데, 새 기기에서 같은 코드를 다시 입력하면 그대로 복구됩니다. 카카오톡 나에게 보내기나 메모장에 저장해 두세요.</p>' +
        '</div>';
    }

    body.innerHTML =
      '<div class="who">' +
        '<span class="who-avatar">' + esc((displayName() || "?").slice(0, 1)) + "</span>" +
        '<span class="who-txt"><b>' + esc(displayName()) + "</b><small>" + esc(u.email) + " · 가입 " + fmtDate(u.createdAt) + "</small></span>" +
        '<span class="tier-pill tier-' + t + '">' + TIER_NAME[t] + "</span>" +
      "</div>" +
      '<div class="kv-list">' + stateLine +
        '<div class="kv"><span>내 번호 저장</span><b>' + saved.length + " / " + (limit ? limit + "개" : "무제한") + "</b></div>" +
        '<div class="kv"><span>이번 주 복채 5조합</span><b>' + weekLine() + "</b></div>" +
      "</div>" +
      voucherBlock +
      (t === "free"
        ? '<button type="button" class="btn btn-primary" data-my="plans" style="margin:12px 0 4px">멤버십 보고 광고 없이 쓰기</button>'
        : '<button type="button" class="btn btn-ghost" data-my="plans" style="margin:12px 0 4px">요금제 변경 · 연장</button>') +
      (has("weekly5") ? '<button type="button" class="btn btn-primary" data-my="weekly" style="margin:0 0 4px">이번 주 복채 5조합 보기</button>' : "") +
      '<div class="card-head" style="margin:16px 0 6px"><span class="hanja">告</span><h2 style="font-size:14px">알림 설정</h2><span class="rule"></span></div>' +
      toggleRow("prefWeekly", "매주 토요일 당첨 알림", has("weeklyAlert") ? "토요일 추첨 후 내 번호 결과를 알려 드립니다 (앱 출시 후 푸시)" : "복채 패스부터 사용할 수 있습니다", !!p.weekly, !has("weeklyAlert")) +
      toggleRow("prefLucky", "명당 기운 길일 알림", has("luckyDay") ? "재물운이 높은 날을 미리 알려 드립니다 (VIP)" : "VIP 회원 전용입니다", !!p.luckyDay, !has("luckyDay")) +
      (actions ? '<div class="btn-row" style="margin-top:12px">' + actions + "</div>" : "") +
      '<div class="btn-row" style="margin-top:8px">' +
        '<button type="button" class="btn btn-ghost" data-my="signout">로그아웃</button>' +
        '<button type="button" class="btn btn-ghost" data-my="delete">회원 탈퇴</button>' +
      "</div>" +
      '<p class="tiny center" style="margin-top:12px">이용권은 등록한 기기(브라우저)에서만 유효합니다. 이용 기간이 끝나면 자동으로 무료 회원이 되고, 추가 결제는 없습니다.</p>';

    bindMy();
    bindCodeCopy(body);
  }

  function bindMy() {
    $$("[data-my]").forEach(function (b) {
      b.addEventListener("click", function () {
        var act = b.getAttribute("data-my");
        if (act === "signup") { closeModal("myModal"); openAuth("signup"); }
        else if (act === "login") { closeModal("myModal"); openAuth("login"); }
        else if (act === "plans") { closeModal("myModal"); openPlans(); }
        else if (act === "weekly") {
          closeModal("myModal");
          if (global.Weekly && global.Weekly.render) global.Weekly.render();
          var wk = document.getElementById("weekly");
          if (wk) wk.scrollIntoView({ behavior: "smooth", block: "start" });
        }
        else if (act === "cancel") {
          if (!confirm("자동갱신을 해지합니다.\n지금 결제한 기간의 만료일까지는 그대로 이용할 수 있고, 다음 결제는 청구되지 않습니다. 계속할까요?")) return;
          Billing.cancel();
          renderMy(); emit();
          toast("자동갱신을 해지했습니다 · 만료일까지 이용 가능");
        } else if (act === "resume") {
          Billing.resume();
          renderMy(); emit();
          toast("자동갱신을 다시 켰습니다");
        } else if (act === "signout") {
          save(K.session, null);
          closeModal("myModal");
          emit();
          toast("로그아웃했습니다");
        } else if (act === "delete") {
          if (!confirm("이 기기의 계정·구독 정보와 알림 설정을 지웁니다.\n사주와 저장한 번호는 그대로 남습니다. 계속할까요?")) return;
          var s = session();
          if (s) {
            var all = users(); delete all[s.email]; save(K.users, all);
            Billing.reset();
            var pa = prefsAll(); delete pa[s.email]; save(K.prefs, pa);
          }
          save(K.session, null);
          closeModal("myModal");
          emit();
          toast("계정을 삭제했습니다");
        }
      });
    });
    var pw = $("#prefWeekly"), pl = $("#prefLucky");
    if (pw && !pw.disabled) pw.addEventListener("change", function () { setPref("weekly", pw.checked); toast(pw.checked ? "토요일 당첨 알림을 켰습니다" : "토요일 당첨 알림을 껐습니다"); });
    if (pl && !pl.disabled) pl.addEventListener("change", function () { setPref("luckyDay", pl.checked); toast(pl.checked ? "길일 알림을 켰습니다" : "길일 알림을 껐습니다"); });
  }

  /* ───────── 결제창 (계좌이체 + 이용권 코드) ───────── */
  function openPay(planId) {
    var plan0 = PLANS[planId];
    /* 전 기능 무료 모드: 결제창을 열지 않습니다 */
    if (PLAY_FREE) { toast("지금은 모든 기능을 무료로 이용 중입니다"); return; }
    /* 플레이스토어 등급제: 계좌이체 대신 Google Play 결제창을 엽니다 */
    if (PLAY) {
      var sku0 = null;
      PLAY_ORDER.forEach(function (id) { if (!sku0 && PLAY_SKUS[id].plan === planId) sku0 = id; });
      if (!sku0) { toast("상품 정보를 찾을 수 없습니다"); return; }
      if (rawSub() && tier() !== "free" && rawSub().plan !== planId) {
        var curName = (PLANS[rawSub().plan] && PLANS[rawSub().plan].name) || TIER_NAME[tier()];
        if (!confirm("지금 이용 중인 등급은 " + curName + "입니다.\n" + PLAY_SKUS[sku0].name + "을(를) 결제하면 새 이용권으로 바뀝니다. 계속할까요?")) return;
      }
      playBuy(sku0, function () { renderPlans(); renderMy(); });
      return;
    }
    var plan = PLANS[planId];
    if (!plan) return;
    if (!currentUser()) {
      pendingPlan = plan.id;
      toast("로그인하면 입금 안내와 이용권 코드 등록을 할 수 있습니다");
      openAuth("signup");
      return;
    }
    var u = currentUser();
    var now = new Date();
    var prev = rawSub();
    var base = now;
    if (prev && prev.tier !== "free" && prev.plan === plan.id && prev.expiresAt && new Date(prev.expiresAt).getTime() > now.getTime()) {
      base = new Date(prev.expiresAt);
    }
    var end = plan.months ? addMonths(base, plan.months) : null;
    var applyLabel = base.getTime() > now.getTime() ? "연장 시 적용" : "등록 시 적용";
    var body = $("#payBody");
    body.innerHTML =
      '<div class="pay-head"><span class="pay-name">' + plan.name + "</span>" +
        '<span class="pay-price"><b>' + won(plan.price) + "</b>원" + (plan.months === 12 ? " / 년" : plan.months === 1 ? " / 월" : " / 1회") + "</span></div>" +
      '<div class="kv-list">' +
        '<div class="kv"><span>이용 기간</span><b>' + plan.cycle + "</b></div>" +
        (end ? '<div class="kv"><span>' + applyLabel + '</span><b>' + fmtDate(base.toISOString()) + " ~ " + fmtDate(end.toISOString()) + "</b></div>"
             : '<div class="kv"><span>등록 시 적용</span><b>평생 (추가 결제 없음)</b></div>') +
        '<div class="kv"><span>계정</span><b>' + esc(displayName()) + " · " + esc(u.email) + "</b></div>" +
      "</div>" +
      bankBoxHtml(plan.price, plan.name) +
      voucherBoxHtml("pay", "입금 확인 후 받은 이용권 코드") +
      '<p class="tiny" style="text-align:left;margin-top:10px">청약철회: 결제 후 7일 이내 콘텐츠를 이용하지 않았다면 전액 환불됩니다. 열람을 시작한 뒤에는 디지털 콘텐츠 특성상 환불이 제한될 수 있습니다. 이용권은 등록한 기기에서만 유효하며, 이용 기간이 끝나면 자동으로 무료 회원이 됩니다.</p>' +
      '<button type="button" class="btn btn-ghost" id="payCancel" style="margin-top:10px">닫기</button>';
    openModal("payModal");

    $("#payCancel").addEventListener("click", function () { closeModal("payModal"); });
    bindPayBox(body, "pay", function (r) {
      closeModal("payModal");
      toast(r.plan.name + " 이용권이 등록되었습니다" + (r.sub.expiresAt ? " · " + fmtDate(r.sub.expiresAt) + "까지" : " · 평생 이용"));
    });
  }

  /* ───────── 회원가입 · 로그인 ───────── */
  function setAuthTab(mode) {
    $$("#authTabs button").forEach(function (b) { b.classList.toggle("on", b.getAttribute("data-auth-tab") === mode); });
    var lf = $("#loginForm"), sf = $("#signupForm");
    if (lf) lf.hidden = mode !== "login";
    if (sf) sf.hidden = mode !== "signup";
    var err1 = $("#loginErr"), err2 = $("#signupErr");
    if (err1) err1.hidden = true;
    if (err2) err2.hidden = true;
  }
  function openAuth(mode) {
    setAuthTab(mode || "login");
    openModal("authModal");
    setTimeout(function () {
      var f = mode === "signup" ? $("#suNick") : $("#loginEmail");
      if (f) f.focus();
    }, 60);
  }
  function formErr(el, msg) {
    if (!el) { toast(msg); return; }
    el.textContent = msg;
    el.hidden = false;
  }
  function validEmail(v) { return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v); }

  function afterLogin(birth) {
    migrateDeviceSub();
    emit();
    renderMy();
    var u = currentUser();
    toast((displayName() || "회원") + "님, 환영합니다");
    if (birth) linkBirth(birth);
    else if (!u || !u.birth) { /* 사주는 기존 입력값 유지 */ }

    /* 가입·로그인을 마치면 고르고 있던 요금제 결제창으로 되돌아갑니다 */
    if (pendingPlan) {
      var want = pendingPlan;
      pendingPlan = null;
      setTimeout(function () { openPay(want); }, 80);
    }
  }

  /* 가입 시 받은 생년월일을 사주 입력 폼에 연결하고 계산까지 실행 */
  function linkBirth(dateStr) {
    var input = $("#birthDate");
    var form = $("#sajuForm");
    if (!input || !form || !dateStr) return;
    input.value = dateStr;
    $$(".seg button").forEach(function (b) { b.classList.toggle("on", b.getAttribute("data-cal") === "solar"); });
    var leap = $("#leapRow"); if (leap) leap.hidden = true;
    var btn = $("#sajuSubmit");
    if (form.requestSubmit) form.requestSubmit();
    else if (btn) btn.click();
    setTimeout(function () {
      var el = $("#saju");
      if (el) el.scrollIntoView({ behavior: "smooth", block: "center" });
    }, 380);
  }

  function signUp(e) {
    e.preventDefault();
    var nick = $("#suNick").value.trim();
    var email = $("#suEmail").value.trim().toLowerCase();
    var pass = $("#suPass").value;
    var birth = $("#suBirth").value;
    var link = $("#suLink").checked && !!birth;
    var agree = $("#suAgree").checked;
    var err = $("#signupErr");
    if (nick.length < 2) return formErr(err, "닉네임을 2자 이상 입력해 주세요.");
    if (!validEmail(email)) return formErr(err, "이메일 형식을 확인해 주세요.");
    if (pass.length < 6) return formErr(err, "비밀번호는 6자 이상이어야 합니다.");
    if (!agree) return formErr(err, "이용약관·개인정보 동의가 필요합니다.");
    var all = users();
    if (all[email]) return formErr(err, "이미 가입된 이메일입니다. 로그인 탭에서 로그인해 주세요.");

    var salt = randId(16);
    hashPass(pass, salt).then(function (hash) {
      all = users();
      all[email] = {
        email: email, nick: nick, salt: salt, pass: hash, provider: "email",
        birth: birth || "", createdAt: new Date().toISOString()
      };
      save(K.users, all);
      save(K.session, { email: email, at: new Date().toISOString() });
      closeModal("authModal");
      $("#signupForm").reset();
      afterLogin(link ? birth : null);
    });
  }

  function signIn(e) {
    e.preventDefault();
    var email = $("#loginEmail").value.trim().toLowerCase();
    var pass = $("#loginPass").value;
    var err = $("#loginErr");
    var all = users();
    var u = all[email];
    if (!u) return formErr(err, "가입된 이메일이 없습니다. 회원가입 탭을 이용해 주세요.");
    if (u.provider && u.provider !== "email") return formErr(err, "이 계정은 이메일 로그인을 쓸 수 없습니다. 새로 가입해 주세요.");
    hashPass(pass, u.salt || "").then(function (hash) {
      if (hash !== u.pass) return formErr(err, "비밀번호가 맞지 않습니다.");
      save(K.session, { email: email, at: new Date().toISOString() });
      closeModal("authModal");
      $("#loginForm").reset();
      afterLogin(u.birth || null);
    });
  }

  /* ───────── 렌더 총괄 ───────── */
  function renderAll() {
    renderChip();
    renderMemberBar();
    renderPlans();
    var hint = $("#savedLimitHint");
    if (hint) hint.textContent = "내 번호 저장 " + limitText() + (saveLimit() ? " · 멤버십에서 늘릴 수 있어요" : "");
  }

  function emit() {
    renderAll();
    document.dispatchEvent(new CustomEvent("unmyeong:tier", { detail: { tier: tier(), plan: rawSub() && rawSub().plan } }));
  }

  function openPlans() {
    var el = $("#membership");
    if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  /* ───────── 초기화 ───────── */
  function init() {
    rollRenewals();
    emit();
    renderMy();

    var acct = $("#acctBtn");
    if (acct) acct.addEventListener("click", function () { renderMy(); openModal("myModal"); });
    var myBtn = $("#myPageBtn");
    if (myBtn) myBtn.addEventListener("click", function () { renderMy(); openModal("myModal"); });

    $$("#authTabs button").forEach(function (b) {
      b.addEventListener("click", function () { setAuthTab(b.getAttribute("data-auth-tab")); });
    });
    var lf = $("#loginForm"), sf = $("#signupForm");
    if (lf) lf.addEventListener("submit", signIn);
    if (sf) sf.addEventListener("submit", signUp);

    /* 멤버십·내 정보 탭 상단의 이용권 코드 상자 (웹 전용) */
    var topBox = $("#voucherTop");
    if (topBox && !PLAY) {
      topBox.innerHTML = voucherBoxHtml("top", "이용권 코드 등록");
      bindPayBox(topBox, "top", function (r) {
        if (r.kind === "wish") { toast("3일 소원 부적 이용권이 등록되었습니다"); return; }
        toast(r.plan.name + " 이용권이 등록되었습니다" + (r.sub.expiresAt ? " · " + fmtDate(r.sub.expiresAt) + "까지" : " · 평생 이용"));
      });
    }
    bindCopy(document);

    $$("[data-close]").forEach(function (b) {
      b.addEventListener("click", function () { closeModal(b.getAttribute("data-close")); });
    });
    $$(".modal-back").forEach(function (m) {
      m.addEventListener("click", function (e) { if (e.target === m) m.classList.remove("show"); });
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape") closeAll();
    });

    /* 잠금 화면의 ‘열기’ 버튼 → 멤버십으로 */
    document.addEventListener("click", function (e) {
      var t = e.target.closest ? e.target.closest("[data-open-plans]") : null;
      if (t) { e.preventDefault(); openPlans(); }
    });
  }

  /* 공개 API */
  global.Membership = {
    PLANS: PLANS,
    FEATURES: FEATURES,
    TIER_NAME: TIER_NAME,
    TIER_GATE: TIER_GATE,
    BANK: BANK,
    Billing: Billing,
    tier: tier,
    has: has,
    saveLimit: saveLimit,
    limitText: limitText,
    user: currentUser,
    displayName: displayName,
    sub: rawSub,
    activeSub: activeSub,
    prefs: prefs,
    pref: function (k) { return prefs()[k]; },
    setPref: setPref,
    openAuth: openAuth,
    openMy: function () { renderMy(); openModal("myModal"); },
    openPlans: openPlans,
    openPay: openPay,
    refresh: emit,
    renderMy: renderMy,
    /* 계좌이체·이용권 코드 (wish.js 등 다른 화면과 공유) */
    bankBox: bankBoxHtml,
    voucherBox: voucherBoxHtml,
    bindPayBox: bindPayBox,
    bindCopy: bindCopy,
    redeem: redeemVoucher,
    parseVoucher: parseVoucher,
    usedCodes: usedCodes,
    modal: { open: openModal, close: closeModal },
    won: won,
    fmtDate: fmtDate,
    esc: esc,
    /* Google Play 인앱결제 (플레이 앱 전용) */
    Play: {
      skus: PLAY_SKUS,
      order: PLAY_ORDER,
      gate: PLAY_PAID_GATE,
      supported: function () { return !!(PLAY && PlayBilling.supported()); },
      details: PlayBilling.details,
      purchase: playBuy,
      restore: playRestore,
      grant: grantPlayPurchase,
      price: moneyText,
      trial: playTrial
    }
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})(window);
