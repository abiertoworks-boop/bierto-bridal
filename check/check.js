/* =========================================================
   婚活診断 — ABIERTO WORKS
   ・サーバーなしで動く。回答はこの端末の localStorage にだけ保存する
   ・周りの人の評価は使わない（自己採点のみ）
   ・結果はユーザーが押したときだけ、コピー → LINE へ送る
   ========================================================= */
(function () {
  'use strict';

  /* ✎ 問い合わせ先（LINE公式アカウント） */
  var LINE_URL = 'https://lin.ee/ulkqFsA';
  var STORE_KEY = 'aw-bridal-check-v1';
  var STABLE = 60;                 // 「安定ライン」。診断を見やすくするための目安（統計的な基準ではない）
  var MAX_TRAITS = 3;

  var SCALE = ['あてはまらない', 'あまりあてはまらない', 'どちらともいえない', 'ややあてはまる', 'あてはまる'];

  /* ---------- 設問 ---------- */
  // 婚活への意識度（5問）
  var MIND = {
    name: '婚活への意識',
    lead: '婚活にどう向き合っているかを、5つの項目で見ます。',
    items: [
      { short: 'ゴール設定', q: '「いつまでに・どんな結婚生活を送りたいか」を、自分の言葉で言える。' },
      { short: '条件の整理', q: '結婚相手に求めることを「譲れないもの」と「あれば嬉しいもの」に分けて、数を絞れている。' },
      { short: '行動量', q: 'この1か月で、出会いにつながる行動（アプリ・紹介・相談所・イベント・誘いに応じる など）を、月2回以上している。' },
      { short: '振り返り', q: 'うまくいかなかったとき、原因を振り返って、次のやり方を実際に変えている。' },
      { short: '時間・お金の確保', q: '婚活のための時間・お金・休日の予定を、実際に確保している。' }
    ]
  };

  // 恋愛力（6つの視点 × 3問）
  var AXES = [
    { key: 'manner', name: '所作', short: '所作', en: 'Manner',
      lead: '立ち居振る舞い・食事のマナー・聞く姿勢',
      why: '会話より先に目に入る部分です。小さな所作の積み重ねが、「一緒にいて安心できるか」の印象に関わります。',
      strong: '食事や場面ごとの振る舞いが整っていて、相手に安心感を伝えやすい土台があります。',
      items: [
        '食事の場で、姿勢・箸やカトラリーの使い方・食べ方を、相手が不快にならないよう意識している。',
        '入店・席への案内・会計・見送りなど、場面ごとの振る舞いを落ち着いて行える。',
        '相手が話している間は、スマホを触らず、うなずき・視線・表情で「聞いている」と伝えられている。'
      ] },
    { key: 'talk', name: '話し方', short: '話し方', en: 'Talk',
      lead: '質問の仕方・話す長さ・言葉選び',
      why: '同じ内容でも、聞き方・返し方で相手の受け取り方が変わります。',
      strong: '相手に話を返しながら会話を進められる力があります。会話の心地よさにつながる強みです。',
      items: [
        '初対面で、「はい／いいえ」で終わらない、相手が答えやすい質問ができる。',
        '自分の話は1回1分ほどで区切り、相手に話を返せている。',
        '否定・上から目線・愚痴・過去の恋愛の話を避け、前向きな言葉を選べている。'
      ] },
    { key: 'date', name: 'デートの進め方', short: 'デートの\n進め方', en: 'Date steps',
      lead: '誘い方・当日の組み立て・連絡のタイミング',
      why: '出会いから交際までの流れが見えていると、迷いや間延びが減り、相手にも安心感が伝わります。',
      strong: 'デートの組み立てと連絡のリズムを意識できています。相手の負担を減らす配慮が、形になっています。',
      items: [
        '初回デートの時間・場所・所要時間（例：お茶やランチで1〜2時間）を、相手の負担が少ない形で提案できる。',
        '会う前後の連絡（お礼・次回の提案など）を、タイミングと頻度を考えて行っている。',
        '2回目以降、交際に進むまでの流れ（いつ・どう気持ちを伝え、確認するか）をイメージできている。'
      ] },
    { key: 'fashion', name: 'ファッション', short: 'ファッ\nション', en: 'Fashion',
      lead: 'サイズ感・清潔感・場面に合った服選び',
      why: '高価な服より、サイズ感・清潔感・場面との相性が、印象を大きく左右します。',
      strong: 'TPOに合わせて服を選べています。清潔感と好印象をつくる基本が整っています。',
      items: [
        'サイズが合った清潔感のある服を、季節や場面（TPO）に合わせて選べている。',
        '初対面・ランチ・ディナーなど、場面別に着ていく服がすぐ決められる。',
        '靴・バッグ・時計・髪型まで、鏡や写真で全身をチェックする習慣がある。'
      ] },
    { key: 'skin', name: '清潔感', short: '清潔感', en: 'Cleanliness',
      lead: '肌・髪・口元・においなど、見た目の土台',
      why: '清潔感は、肌・髪・口元・においなどの積み重ねで伝わります。毎日の習慣がそのまま表れる部分です。',
      strong: '日々のケアが習慣になっています。表情や雰囲気に表れる、積み重ねの強みです。',
      items: [
        '洗顔・保湿・日焼け止めなど、毎日のスキンケアを習慣にしている。',
        '髪・眉・ひげやムダ毛・爪・口元・においなどの身だしなみを、人に会う前に必ず確認している。',
        '睡眠・食事・運動など、肌や表情に出る生活習慣を整えようとしている。'
      ] },
    { key: 'self', name: 'らしさ・強み', short: 'らしさ・\n強み', en: 'Your nature',
      lead: '自己理解・理想の暮らし・誠実さ',
      why: '自分を言葉にできると、相手にも伝わり、価値観の合う人を選びやすくなります。',
      strong: '自分の強みや望む暮らしを言葉にできています。自己紹介や価値観のすり合わせで、ぶれない軸になります。',
      items: [
        '自分の強みや大切にしている価値観を、具体的な出来事とセットで言葉にできる。',
        '理想の結婚生活やパートナー像を、「どんな毎日を送りたいか」で語れる。',
        '自分の苦手や弱みも把握していて、必要な場面では誠実に伝えられる。'
      ] }
  ];

  var TRAITS = ['誠実', '聞き上手', '穏やか', 'ユーモア', '行動力', '気配り上手', '責任感', '好奇心',
    '前向き', '素直', 'しっかり者', 'マイペース', '優しい', '頼りがい', '家庭的', 'おおらか',
    '芯がある', '清潔感', '計画的', '感謝できる', '話し好き', '慎重', 'アクティブ', '癒し系'];

  var WORDS = [
    '自然体でいられるのは、どんな時間・場面ですか？',
    '結婚したら、どんな毎日を過ごしたいですか？',
    '「ここは大切にしたい」と思う、自分の価値観は何ですか？'
  ];

  var AGE_MIN = 30, AGE_MAX = 49;
  function validAge(v) { return /^\d{2}$/.test(v) && +v >= AGE_MIN && +v <= AGE_MAX; }
  var STATUSES = [['start', 'これから始める'], ['active', '活動中'], ['rest', '少しお休み中']];
  var STATUS_LABEL = { start: 'これから始める', active: '活動中', rest: '少しお休み中' };

  var AGE_NOTE = {
    '30': '30代は、選べる幅が広いからこそ、先に「譲れない条件」を絞ると、動き方が定まります。',
    '40': '40代は、経験と自己理解が強みになります。条件の優先順位を絞り、動く頻度と見せ方を整えることが、次の一歩の軸になります。'
  };

  /* ---------- 結果の文言 ---------- */
  var LEVELS = [
    { min: 0,  name: '準備前夜', desc: '婚活の準備を始める手前の段階です。まず、整える項目を1つ決めましょう。' },
    { min: 30, name: '土台づくり', desc: '整えるところが見えてきた段階です。優先順位をつけて、順番に取り組みましょう。' },
    { min: 50, name: '動き出し', desc: '土台と行動が噛み合い始めた段階です。点数の低い視点を整えると、安定します。' },
    { min: 65, name: '加速期', desc: '意識も印象づくりも、かなり整っています。細部の精度を高める段階です。' },
    { min: 80, name: '仕上げ期', desc: 'ほとんどの項目が高水準です。第三者の目で、自己評価とのズレを確かめる段階です。' }
  ];

  var QUADS = {
    tr: { name: '好循環タイプ', label: '好循環',
      text: '意識と印象づくりの両方に土台があります。次は、出会いの「数」より「合う人に届く精度」を高める段階です。' },
    tl: { name: 'ポテンシャル温存タイプ', label: 'ポテンシャル温存',
      text: '印象づくりの土台はあります。目的や条件の整理、行動の頻度を整えると、その魅力が相手に届きやすくなります。' },
    br: { name: '頑張り先行タイプ', label: '頑張り先行',
      text: '行動する意識は高い一方、印象面（点数の低い視点）に整える余地があります。動き方はそのままに、見え方を整える段階です。' },
    bl: { name: '土台づくりタイプ', label: '土台づくり',
      text: 'いまは「整えるものを絞る」ことが大切です。全部を一度に変えず、最も点数の低い1つから始めるのが現実的です。' }
  };

  var GUIDE = [
    ['point', 'まずは簡単なプロフィールから。お名前や連絡先の入力は不要です。'],
    ['ok', '婚活への向き合い方から見ていきます。5問です。'],
    ['present', 'ここからは恋愛力の6つの視点です。直近1か月の自分を思い浮かべて答えてください。'],
    ['fist', 'いい調子です。思い浮かんだ数字を、そのまま選んでください。'],
    ['peace', '半分まで来ました。この調子で進めましょう。'],
    ['joy', 'ここからは「見た目の印象」の視点です。'],
    ['cheer', 'あと2つ。清潔感のベースを見ていきます。'],
    ['ok', 'ラストの視点です。「らしさ・強み」を見ていきます。'],
    ['present', 'おつかれさまでした！最後の1画面は任意です。書けるところだけで大丈夫です。']
  ];

  var STEPS = [{ id: 'basics', name: 'はじめに' }, { id: 'mind', name: MIND.name }]
    .concat(AXES.map(function (a, i) { return { id: 'axis', idx: i, name: a.name }; }))
    .concat([{ id: 'words', name: 'らしさを言葉に（任意）' }]);

  /* ---------- 小道具 ---------- */
  var $ = function (sel, root) { return (root || document).querySelector(sel); };
  var $$ = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };
  var reduceMotion = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);

  function h(tag, attrs, kids) {
    var e = document.createElement(tag);
    if (attrs) Object.keys(attrs).forEach(function (k) {
      var v = attrs[k];
      if (v == null || v === false) return;
      if (k === 'class') e.className = v;
      else if (k === 'text') e.textContent = v;
      else e.setAttribute(k, v === true ? '' : v);
    });
    [].concat(kids == null ? [] : kids).forEach(function (c) {
      if (c == null) return;
      e.appendChild(typeof c === 'string' ? document.createTextNode(c) : c);
    });
    return e;
  }
  function lines(str) {
    var f = document.createDocumentFragment();
    str.split('\n').forEach(function (s, i) {
      if (i) f.appendChild(document.createElement('br'));
      f.appendChild(document.createTextNode(s));
    });
    return f;
  }
  function flat(str) { return str.replace(/\n/g, ''); }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function mean(arr) { return arr.reduce(function (s, x) { return s + x; }, 0) / arr.length; }
  function to100(m) { return Math.round((m - 1) / 4 * 100); }
  function ease(t) { return 1 - Math.pow(1 - t, 3); }

  function toast(msg) {
    var t = $('#toast'); t.textContent = msg; t.classList.add('is-on');
    clearTimeout(toast._t); toast._t = setTimeout(function () { t.classList.remove('is-on'); }, 3600);
  }
  function copyText(text) {
    function fallback() {
      var ta = h('textarea', { 'aria-hidden': 'true', tabindex: '-1' });
      ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0'; ta.style.left = '-9999px';
      document.body.appendChild(ta); ta.select();
      var ok = false;
      try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
      ta.remove();
      return ok;
    }
    if (navigator.clipboard && window.isSecureContext) {
      return navigator.clipboard.writeText(text).then(function () { return true; }, function () { return fallback(); });
    }
    return Promise.resolve(fallback());
  }

  /* ---------- 状態 ---------- */
  function blank() {
    var s = { v: 1, age: '', status: '', nick: '', m: [0, 0, 0, 0, 0], a: {}, traits: [], words: ['', '', ''], step: 0, done: false };
    AXES.forEach(function (ax) { s.a[ax.key] = [0, 0, 0]; });
    return s;
  }
  var state = blank();
  var restored = false;

  function load() {
    try {
      var raw = localStorage.getItem(STORE_KEY);
      if (!raw) return;
      var s = JSON.parse(raw);
      var b = blank();
      if (!s || s.v !== 1) return;
      b.age = (typeof s.age === 'string' && validAge(s.age)) ? s.age : '';
      b.status = typeof s.status === 'string' ? s.status : '';
      b.nick = typeof s.nick === 'string' ? s.nick.slice(0, 20) : '';
      var okArr = function (arr, n) { return Array.isArray(arr) && arr.length === n && arr.every(function (x) { return x === 0 || (x >= 1 && x <= 5 && x % 1 === 0); }); };
      if (okArr(s.m, 5)) b.m = s.m;
      AXES.forEach(function (ax) { if (s.a && okArr(s.a[ax.key], 3)) b.a[ax.key] = s.a[ax.key]; });
      if (Array.isArray(s.traits)) b.traits = s.traits.filter(function (t) { return TRAITS.indexOf(t) >= 0; }).slice(0, MAX_TRAITS);
      if (Array.isArray(s.words)) b.words = [0, 1, 2].map(function (i) { return String(s.words[i] || '').slice(0, 400); });
      b.step = clamp(Number(s.step) || 0, 0, STEPS.length - 1);
      b.done = !!s.done && isComplete(b);
      state = b;
      restored = b.step > 0 || b.done;
    } catch (e) { /* 保存できない環境でも動く */ }
  }
  function save() { try { localStorage.setItem(STORE_KEY, JSON.stringify(state)); } catch (e) {} }
  function clearSaved() { try { localStorage.removeItem(STORE_KEY); } catch (e) {} }

  function isComplete(s) {
    if (!s.age || !s.status) return false;
    if (s.m.some(function (x) { return !x; })) return false;
    return AXES.every(function (ax) { return s.a[ax.key].every(function (x) { return !!x; }); });
  }

  /* ---------- 採点 ---------- */
  function band(s) {
    if (s >= 80) return { k: 's', t: '強み' };
    if (s >= STABLE) return { k: 'a', t: '安定' };
    if (s >= 40) return { k: 'b', t: '伸びしろ' };
    return { k: 'c', t: 'これから整える' };
  }
  function compute() {
    var axes = AXES.map(function (ax) { return { ax: ax, score: to100(mean(state.a[ax.key])) }; });
    var love = Math.round(mean(axes.map(function (x) { return x.score; })));
    var mind = to100(mean(state.m));
    var total = Math.round((love + mind) / 2);
    var li = 0;
    LEVELS.forEach(function (l, i) { if (total >= l.min) li = i; });
    var q = (mind >= STABLE ? (love >= STABLE ? 'tr' : 'br') : (love >= STABLE ? 'tl' : 'bl'));
    return { axes: axes, love: love, mind: mind, total: total, level: li, quad: q };
  }

  /* =========================================================
     レーダーチャート（SVG + HTMLラベル）
     ========================================================= */
  function drawRadar(host, items, opts) {
    opts = opts || {};
    host.textContent = '';
    var N = items.length, VB = 200, C = 100, R = 58, NS = 'http://www.w3.org/2000/svg';
    function s(tag, a) { var e = document.createElementNS(NS, tag); Object.keys(a || {}).forEach(function (k) { e.setAttribute(k, a[k]); }); return e; }
    function pt(i, r) { var ang = -Math.PI / 2 + i * 2 * Math.PI / N; return [C + Math.cos(ang) * r, C + Math.sin(ang) * r]; }
    function poly(r) { return items.map(function (_, i) { var p = pt(i, r); return p[0].toFixed(2) + ',' + p[1].toFixed(2); }).join(' '); }

    var svg = s('svg', { viewBox: '0 0 ' + VB + ' ' + VB, 'class': 'radar__svg', role: 'img',
      'aria-label': 'レーダーチャート：' + items.map(function (it) { return flat(it.short) + ' ' + it.score + '点'; }).join('、') });
    [20, 40, 80, 100].forEach(function (v) {
      svg.appendChild(s('polygon', { points: poly(R * v / 100), 'class': 'radar__ring' + (v === 100 ? ' is-outer' : '') }));
    });
    items.forEach(function (_, i) {
      var p = pt(i, R);
      svg.appendChild(s('line', { x1: C, y1: C, x2: p[0].toFixed(2), y2: p[1].toFixed(2), 'class': 'radar__spoke' }));
    });
    svg.appendChild(s('polygon', { points: poly(R * STABLE / 100), 'class': 'radar__target' }));
    var shape = s('polygon', { 'class': 'radar__shape', points: poly(0) });
    svg.appendChild(shape);
    var dots = items.map(function () { var c = s('circle', { r: 2.6, 'class': 'radar__dot', cx: C, cy: C }); svg.appendChild(c); return c; });
    host.appendChild(svg);

    var lab = h('div', { 'class': 'radar__labels', 'aria-hidden': 'true' });
    items.forEach(function (it, i) {
      var ang = -Math.PI / 2 + i * 2 * Math.PI / N, cs = Math.cos(ang), sn = Math.sin(ang), rr = R + 8;
      var side = cs > 0.3 ? 'r' : (cs < -0.3 ? 'l' : (sn < 0 ? 't' : 'b'));
      var d = h('div', { 'class': 'radar__lab radar__lab--' + side }, [
        h('span', { 'class': 'radar__name' }, [lines(side === 't' || side === 'b' ? flat(it.short) : it.short)]),
        h('b', { 'class': 'radar__num', text: String(it.score) })
      ]);
      d.style.left = ((C + cs * rr) / VB * 100).toFixed(2) + '%';
      d.style.top = ((C + sn * rr) / VB * 100).toFixed(2) + '%';
      lab.appendChild(d);
    });
    host.appendChild(lab);

    function paint(t) {
      var pts = items.map(function (it, i) {
        var p = pt(i, R * it.score / 100 * t);
        dots[i].setAttribute('cx', p[0].toFixed(2)); dots[i].setAttribute('cy', p[1].toFixed(2));
        return p[0].toFixed(2) + ',' + p[1].toFixed(2);
      });
      shape.setAttribute('points', pts.join(' '));
    }
    if (reduceMotion || opts.animate === false) { paint(1); return; }
    var t0 = null;
    function frame(ts) {
      if (t0 == null) t0 = ts;
      var t = clamp((ts - t0) / 1100, 0, 1);
      paint(ease(t));
      if (t < 1) requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  }

  function countUp(el, to) {
    if (reduceMotion || to === 0) { el.textContent = String(to); return; }
    var t0 = null;
    function frame(ts) {
      if (t0 == null) t0 = ts;
      var t = clamp((ts - t0) / 1000, 0, 1);
      el.textContent = String(Math.round(to * ease(t)));
      if (t < 1) requestAnimationFrame(frame); else el.textContent = String(to);
    }
    requestAnimationFrame(frame);
  }

  /* =========================================================
     ウィザード
     ========================================================= */
  var body = $('#wizBody'), form = $('#wizForm'), msg = $('#wizMsg');

  function rateField(id, no, text, val) {
    var fs = h('fieldset', { 'class': 'q', 'data-q': id });
    fs.appendChild(h('legend', null, [h('span', { 'class': 'q__no', text: String(no) }), h('span', { 'class': 'q__txt', text: text })]));
    var rate = h('div', { 'class': 'rate' });
    for (var i = 1; i <= 5; i++) {
      var inp = h('input', { type: 'radio', name: id, value: String(i), 'aria-label': i + '：' + SCALE[i - 1] });
      if (val === i) inp.checked = true;
      rate.appendChild(h('label', null, [inp, h('span', { 'aria-hidden': 'true', text: String(i) })]));
    }
    fs.appendChild(rate);
    fs.appendChild(h('div', { 'class': 'rate__ends', 'aria-hidden': 'true' }, [h('span', { text: SCALE[0] }), h('span', { text: SCALE[4] })]));
    return fs;
  }
  function ageField(val) {
    var fs = h('fieldset', { 'class': 'q q--select', 'data-q': 'age' });
    fs.appendChild(h('legend', null, [h('span', { 'class': 'q__txt', text: '年齢' })]));
    var sel = h('select', { name: 'age', 'aria-label': '年齢（30〜49歳）' });
    sel.appendChild(h('option', { value: '', text: '選択してください' }));
    for (var a = AGE_MIN; a <= AGE_MAX; a++) {
      var o = h('option', { value: String(a), text: a + '歳' });
      if (val === String(a)) o.selected = true;
      sel.appendChild(o);
    }
    fs.appendChild(h('div', { 'class': 'sel' }, [sel]));
    return fs;
  }
  function chipField(name, legend, pairs, val) {
    var fs = h('fieldset', { 'class': 'q q--chips', 'data-q': name });
    fs.appendChild(h('legend', null, [h('span', { 'class': 'q__txt', text: legend })]));
    var box = h('div', { 'class': 'chips' });
    pairs.forEach(function (p) {
      var inp = h('input', { type: 'radio', name: name, value: p[0] });
      if (val === p[0]) inp.checked = true;
      box.appendChild(h('label', { 'class': 'chip' }, [inp, h('span', { text: p[1] })]));
    });
    fs.appendChild(box);
    return fs;
  }
  function guideBubble(i) {
    var g = GUIDE[Math.min(i, GUIDE.length - 1)];
    return h('div', { 'class': 'guide' }, [
      h('img', { 'class': 'guide__face', src: 'images/guide/' + g[0] + '.png', alt: '', width: '240', height: '240' }),
      h('p', { 'class': 'guide__msg', text: g[1] })
    ]);
  }
  function stepHead(en, title, lead) {
    var hd = h('h3', { 'class': 'step__title', tabindex: '-1', id: 'stepTitle', text: title });
    return h('div', { 'class': 'step__head' }, [h('p', { 'class': 'step__en', text: en }), hd, lead ? h('p', { 'class': 'step__lead', text: lead }) : null]);
  }

  function render(scroll) {
    var st = STEPS[state.step], n = STEPS.length;
    body.textContent = '';
    msg.textContent = ''; msg.classList.remove('is-error');
    $('#wizStep').textContent = 'STEP ' + (state.step + 1) + ' / ' + n;
    $('#wizName').textContent = st.name;
    $('#wizFill').style.width = ((state.step + 1) / n * 100) + '%';
    $('#btnBack').hidden = state.step === 0;
    $('#btnNext').textContent = state.step === n - 1 ? '結果を見る' : '次へ';

    var gi = state.step;
    var step = h('div', { 'class': 'step' });

    if (st.id === 'basics') {
      step.appendChild(stepHead('START', 'はじめに', '診断結果の見せ方に使います。お名前や連絡先は不要です。'));
      step.appendChild(guideBubble(gi));
      step.appendChild(ageField(state.age));
      step.appendChild(chipField('status', '婚活の状況', STATUSES, state.status));
      var lb = h('label', { 'class': 'field' }, [
        h('span', { 'class': 'field__label' }, ['ニックネーム', h('small', { text: '（任意・結果の表示に使います）' })]),
        h('input', { type: 'text', name: 'nick', maxlength: '20', placeholder: '例：さくら', autocomplete: 'off' })
      ]);
      lb.querySelector('input').value = state.nick;
      step.appendChild(lb);
    } else if (st.id === 'mind') {
      step.appendChild(stepHead('MINDSET — 1 / 7', MIND.name, MIND.lead));
      step.appendChild(guideBubble(gi));
      MIND.items.forEach(function (it, i) { step.appendChild(rateField('m_' + i, i + 1, it.q, state.m[i])); });
    } else if (st.id === 'axis') {
      var ax = AXES[st.idx], base = 6 + st.idx * 3;
      step.appendChild(stepHead('LOVE SCORE — ' + (st.idx + 2) + ' / 7　' + ax.en.toUpperCase(), ax.name, ax.lead));
      step.appendChild(guideBubble(gi));
      ax.items.forEach(function (t, i) { step.appendChild(rateField('a_' + ax.key + '_' + i, base + i, t, state.a[ax.key][i])); });
    } else {
      step.appendChild(stepHead('YOUR NATURE', 'あなたらしさを、言葉にする', 'どちらも任意です。点数にはなりません。結果ページに、あなたの言葉として表示します。'));
      step.appendChild(guideBubble(gi));
      var tf = h('fieldset', { 'class': 'q q--chips q--traits' });
      tf.appendChild(h('legend', null, [h('span', { 'class': 'q__txt' }, ['自分に当てはまる言葉を、' + MAX_TRAITS + 'つまで選んでください。'])]));
      var box = h('div', { 'class': 'chips' });
      TRAITS.forEach(function (t) {
        var inp = h('input', { type: 'checkbox', name: 'trait', value: t });
        if (state.traits.indexOf(t) >= 0) inp.checked = true;
        box.appendChild(h('label', { 'class': 'chip' }, [inp, h('span', { text: t })]));
      });
      tf.appendChild(box);
      tf.appendChild(h('p', { 'class': 'chips__count', id: 'traitCount', 'aria-live': 'polite', text: state.traits.length + ' / ' + MAX_TRAITS }));
      step.appendChild(tf);
      WORDS.forEach(function (t, i) {
        var ta = h('textarea', { name: 'w' + i, rows: '3', maxlength: '400' });
        ta.value = state.words[i];
        step.appendChild(h('label', { 'class': 'wq' }, [h('span', { text: t }), ta]));
      });
    }
    body.appendChild(step);
    $('#wizLive').textContent = 'STEP ' + (state.step + 1) + ' / ' + n + '：' + st.name;

    if (scroll) {
      var tt = $('#stepTitle');
      $('#wiz').scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' });
      if (tt) tt.focus({ preventScroll: true });
    }
  }

  function unanswered() {
    return $$('.q', body).filter(function (fs) { var sel = fs.querySelector('select'); return !fs.querySelector('input:checked') && !(sel && sel.value) && !fs.classList.contains('q--traits'); });
  }

  form.addEventListener('change', function (e) {
    var t = e.target, n = t.name, mm;
    if (t.type === 'radio' || (t.tagName === 'SELECT' && n === 'age')) {
      if ((mm = /^m_(\d)$/.exec(n))) state.m[+mm[1]] = +t.value;
      else if ((mm = /^a_([a-z]+)_(\d)$/.exec(n))) state.a[mm[1]][+mm[2]] = +t.value;
      else if (n === 'age') state.age = t.value;
      else if (n === 'status') state.status = t.value;
      var fs = t.closest('.q');
      if (fs) {
        fs.classList.remove('is-missing');
        // 順番に答えているときだけ、次の問いへ静かに送る
        var all = $$('.q', body), idx = all.indexOf(fs), un = unanswered();
        if (un.length) {
          if (un[0] === all[idx + 1]) un[0].scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'center' });
        } else if (idx === all.length - 1) {
          $('#btnNext').scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'center' });
        }
        if (!un.length) { msg.textContent = ''; msg.classList.remove('is-error'); }
      }
    } else if (t.type === 'checkbox' && n === 'trait') {
      var cur = $$('input[name="trait"]:checked', body);
      if (cur.length > MAX_TRAITS) { t.checked = false; toast(MAX_TRAITS + 'つまで選べます'); cur = $$('input[name="trait"]:checked', body); }
      state.traits = cur.map(function (x) { return x.value; });
      var c = $('#traitCount'); if (c) c.textContent = state.traits.length + ' / ' + MAX_TRAITS;
    }
    save();
  });
  form.addEventListener('input', function (e) {
    var t = e.target, mm;
    if (t.name === 'nick') state.nick = t.value.trim().slice(0, 20);
    else if ((mm = /^w(\d)$/.exec(t.name))) state.words[+mm[1]] = t.value.slice(0, 400);
    else return;
    save();
  });

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var miss = unanswered();
    if (miss.length) {
      miss.forEach(function (fs) { fs.classList.add('is-missing'); });
      msg.textContent = '未回答が' + miss.length + '問あります。すべて選んでから、次へ進んでください。';
      msg.classList.add('is-error');
      miss[0].scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'center' });
      return;
    }
    if (state.step < STEPS.length - 1) { state.step++; save(); render(true); }
    else { state.done = true; save(); showResult(true); }
  });
  $('#btnBack').addEventListener('click', function () {
    if (state.step > 0) { state.step--; save(); render(true); }
  });

  /* =========================================================
     結果
     ========================================================= */
  function posMap(r) {
    var wrap = h('div', { 'class': 'pos' });
    wrap.appendChild(h('div', { 'class': 'pos__y', 'aria-hidden': 'true', text: '↑ 縦軸：恋愛力（6つの視点の平均）' }));
    var plane = h('div', { 'class': 'pos__plane', role: 'img',
      'aria-label': '2軸マップ：婚活への意識度 ' + r.mind + '点、恋愛力 ' + r.love + '点。' + QUADS[r.quad].name });
    ['tl', 'tr', 'bl', 'br'].forEach(function (k) {
      plane.appendChild(h('div', { 'class': 'pos__q pos__q--' + k + (r.quad === k ? ' is-me' : '') }, [h('span', { text: QUADS[k].label })]));
    });
    plane.appendChild(h('i', { 'class': 'pos__line pos__line--v' }));
    plane.appendChild(h('i', { 'class': 'pos__line pos__line--h' }));
    var me = h('span', { 'class': 'pos__me' + (r.mind > 72 ? ' is-left' : '') + (r.love > 86 ? ' is-below' : '') }, [h('i'), h('em', { text: 'あなた' })]);
    me.style.left = clamp(r.mind, 4, 96) + '%';
    me.style.top = (100 - clamp(r.love, 4, 96)) + '%';
    plane.appendChild(me);
    wrap.appendChild(plane);
    wrap.appendChild(h('div', { 'class': 'pos__x', 'aria-hidden': 'true', text: '横軸：婚活への意識度 →' }));
    return wrap;
  }

  function buildText(r) {
    var weak = r.axes.filter(function (x) { return x.score < STABLE; }).sort(function (a, b) { return a.score - b.score; });
    var top = r.axes.slice().sort(function (a, b) { return b.score - a.score; }).slice(0, 2);
    var ln = ['【婚活診断の結果】'];
    ln.push((state.nick ? state.nick + '／' : '') + (state.age ? state.age + '歳' : '') + '／' + (STATUS_LABEL[state.status] || ''));
    ln.push('恋愛力 ' + r.love + '点／意識度 ' + r.mind + '点／総合 ' + r.total + '点（Lv.' + (r.level + 1) + ' ' + LEVELS[r.level].name + '）');
    ln.push('立ち位置：' + QUADS[r.quad].name);
    ln.push(r.axes.map(function (x) { return flat(x.ax.name) + ' ' + x.score; }).join('／'));
    ln.push('強み：' + top.map(function (x) { return x.ax.name; }).join('、'));
    ln.push('整えたい視点：' + (weak.length ? weak.map(function (x) { return x.ax.name; }).join('、') : '（安定ライン60点以上）'));
    if (state.traits.length) ln.push('らしさ：' + state.traits.join('、'));
    ln.push('');
    ln.push(weak.length ? '点数の低い項目の対策を、無料相談で知りたいです。' : '強み・らしさの活かし方を、無料相談で知りたいです。');
    return ln.join('\n');
  }

  function barRow(label, sub, score, cls) {
    var b = band(score);
    var fill = h('i', { 'class': 'bar__fill bar__fill--' + b.k });
    fill.dataset.w = String(score);
    return h('li', { 'class': 'bar' + (cls ? ' ' + cls : '') }, [
      h('div', { 'class': 'bar__label' }, [h('b', { text: label }), sub ? h('small', { text: sub }) : null]),
      h('div', { 'class': 'bar__track' }, [fill, h('i', { 'class': 'bar__mark' })]),
      h('div', { 'class': 'bar__val' }, [h('b', { text: String(score) }), h('span', { 'class': 'chip-band chip-band--' + b.k, text: b.t })])
    ]);
  }
  function animateBars(root) {
    requestAnimationFrame(function () { requestAnimationFrame(function () {
      $$('.bar__fill', root).forEach(function (f) { f.style.width = f.dataset.w + '%'; });
    }); });
  }

  function mindReading(s) {
    if (s >= 80) return '目的も行動も、しっかり定まっています。ここからは、動きの「精度」を高める段階です。';
    if (s >= STABLE) return '婚活への土台はできています。下の内訳で低い項目を整えると、動きがさらに安定します。';
    if (s >= 40) return '気持ちはあっても、整理や行動が追いついていない部分があります。内訳の低い項目から、1つだけ整えてみましょう。';
    return 'まだ入口に立ったところです。いきなり全部を始める必要はありません。「何のために・いつまでに」を言葉にすることから、十分です。';
  }

  function showResult(scrollTop) {
    var r = compute();
    document.body.classList.add('is-result');
    var rs = $('#result'); rs.hidden = false;

    $('#rsHead').textContent = (state.nick ? state.nick + 'さんの' : '') + '婚活診断の結果';
    $('#rsLead').textContent = 'あなた自身の回答にもとづく、自己採点の結果です。点数は優劣ではなく、整える順番を決める材料として見てください。';

    /* 3つの数値 */
    var stats = $('#stats'); stats.textContent = '';
    function tile(cls, en, label, n, sub) {
      var num = h('b', { 'class': 'tile__n', text: '0' });
      var t = h('div', { 'class': 'tile ' + cls }, [
        h('p', { 'class': 'tile__en', text: en }), h('p', { 'class': 'tile__label', text: label }),
        h('p', { 'class': 'tile__score' }, [num, h('span', { text: '/100' })]),
        h('p', { 'class': 'tile__sub', text: sub })
      ]);
      stats.appendChild(t); countUp(num, n);
    }
    tile('tile--main', 'LOVE SCORE', '恋愛力', r.love, band(r.love).t + '（6つの視点の平均）');
    tile('', 'MINDSET', '婚活への意識度', r.mind, band(r.mind).t);
    tile('', 'TOTAL', '総合（Lv.' + (r.level + 1) + '）', r.total, LEVELS[r.level].name);

    /* レーダー + 内訳 */
    drawRadar($('#radarMain'), r.axes.map(function (x) { return { short: x.ax.short, score: x.score }; }));
    var bars = $('#axisBars'); bars.textContent = '';
    r.axes.forEach(function (x) { bars.appendChild(barRow(x.ax.name, x.ax.lead, x.score)); });
    animateBars(bars);

    /* 意識度 */
    var mb = $('#mindBody'); mb.textContent = '';
    mb.appendChild(h('p', { 'class': 'read', text: mindReading(r.mind) }));
    var mul = h('ul', { 'class': 'bars bars--mind' });
    MIND.items.forEach(function (it, i) { mul.appendChild(barRow(it.short, '', Math.round((state.m[i] - 1) / 4 * 100))); });
    mb.appendChild(mul); animateBars(mul);
    var lowMind = MIND.items.map(function (it, i) { return { it: it, v: state.m[i] }; }).filter(function (x) { return x.v <= 2; });
    if (lowMind.length) {
      mb.appendChild(h('p', { 'class': 'sublabel', text: '「あてはまらない寄り」と答えた項目' }));
      mb.appendChild(h('ul', { 'class': 'plain' }, lowMind.map(function (x) { return h('li', null, [h('b', { text: x.it.short }), h('small', { text: x.it.q })]); })));
    }

    mb.appendChild(h('div', { 'class': 'refdata' }, [
      h('b', { text: '参考データ' }),
      h('ul', null, [
        h('li', { text: 'IBJの成婚白書2024では、成婚者は退会者（成婚せず退会）に比べ、お見合い数が男性で約4倍・女性で約2.5倍でした（中央値）。' }),
        h('li', { text: '同白書では、初婚の成婚者の中央値は、在籍約9か月・交際約4か月でした。' })
      ]),
      h('small', null, ['結婚相談所の会員データで、一般の婚活者の傾向ではなく、因果を示すものでもありません。出典と注意は',
        h('a', { href: '#evidence', text: '「参考データ」' }), 'をご覧ください。'])
    ]));

    /* 立ち位置 */
    var pb = $('#posBody'); pb.textContent = '';
    var lv = LEVELS[r.level];
    var ladder = h('ol', { 'class': 'lv', 'aria-label': '5段階のレベル' });
    LEVELS.forEach(function (l, i) {
      ladder.appendChild(h('li', { 'class': i === r.level ? 'is-on' : (i < r.level ? 'is-past' : '') }, [h('span', { text: 'Lv.' + (i + 1) }), h('em', { text: l.name })]));
    });
    pb.appendChild(h('div', { 'class': 'pos-head' }, [
      h('p', { 'class': 'pos-head__lv' }, [h('span', { text: 'Lv.' + (r.level + 1) }), h('b', { text: lv.name })]),
      h('p', { 'class': 'read', text: lv.desc })
    ]));
    pb.appendChild(ladder);
    pb.appendChild(h('div', { 'class': 'pos-grid' }, [
      posMap(r),
      h('div', { 'class': 'pos-type' }, [
        h('p', { 'class': 'sublabel', text: 'あなたのタイプ' }),
        h('h4', { text: QUADS[r.quad].name }),
        h('p', { text: QUADS[r.quad].text }),
        h('p', { 'class': 'age-note', text: AGE_NOTE[+state.age < 40 ? '30' : '40'] || '' })
      ])
    ]));
    pb.appendChild(h('p', { 'class': 'ck-note', text: '※これは「意識度」と「恋愛力」というあなた自身の2つの得点を地図にしたものです。他の受診者や婚活市場全体との順位・偏差値ではありません。点線は安定ライン（60点）です。' }));

    /* 強み・らしさ */
    var sb = $('#selfBody'); sb.textContent = '';
    var sorted = r.axes.slice().sort(function (a, b) { return b.score - a.score; });
    var strong = sorted.filter(function (x) { return x.score >= 67; }).slice(0, 2);
    var strongTitle = '得点の高い視点';
    if (!strong.length) { strong = sorted.slice(0, 1); strongTitle = '相対的に、得点が高い視点'; }
    sb.appendChild(h('p', { 'class': 'sublabel', text: strongTitle }));
    sb.appendChild(h('ul', { 'class': 'strengths' }, strong.map(function (x) {
      return h('li', null, [
        h('div', { 'class': 'strengths__top' }, [h('b', { text: x.ax.name }), h('span', { text: x.score + '点' })]),
        h('p', { text: x.ax.strong })
      ]);
    })));
    if (state.traits.length) {
      sb.appendChild(h('p', { 'class': 'sublabel', text: 'あなたが選んだ「らしさ」の言葉' }));
      sb.appendChild(h('ul', { 'class': 'tags' }, state.traits.map(function (t) { return h('li', { text: t }); })));
    }
    var answered = WORDS.map(function (q, i) { return { q: q, a: state.words[i].trim() }; }).filter(function (x) { return x.a; });
    if (answered.length) {
      sb.appendChild(h('p', { 'class': 'sublabel', text: 'あなたの言葉' }));
      sb.appendChild(h('ul', { 'class': 'words' }, answered.map(function (x) {
        return h('li', null, [h('small', { text: x.q }), h('p', { text: x.a })]);
      })));
    }

    /* 整えたいところ → 無料相談 */
    var gb = $('#gapBody'); gb.textContent = '';
    var weak = sorted.slice().reverse().filter(function (x) { return x.score < STABLE; });
    var cta = $('#ctaText'); cta.textContent = '';
    if (weak.length) {
      $('#gapHead').textContent = '点数が低かった視点と、無料相談';
      gb.appendChild(h('p', { 'class': 'read', text: '安定ライン（60点）に届いていない視点です。具体的な対策は、LINE公式アカウントの無料相談でお伝えします。' }));
      gb.appendChild(h('p', { 'class': 'ck-note', text: '※視点ごとの設問は、婚活支援の現場でよく扱われる論点をもとにした自己チェックです。各視点と成婚の関係を直接示す公的統計は、確認できた範囲ではありません。' }));
      weak.forEach(function (x) {
        var vals = state.a[x.ax.key];
        var lowItems = x.ax.items.filter(function (_, i) { return vals[i] <= 2; });
        var lowLabel = '「あてはまらない寄り」と答えた行動';
        if (!lowItems.length) { lowItems = x.ax.items.filter(function (_, i) { return vals[i] === 3; }); lowLabel = '「どちらともいえない」と答えた行動'; }
        var b = band(x.score);
        var card = h('div', { 'class': 'gap' }, [
          h('div', { 'class': 'gap__top' }, [h('h4', { text: x.ax.name }), h('span', { 'class': 'gap__score', text: x.score + '点' }), h('span', { 'class': 'chip-band chip-band--' + b.k, text: b.t })]),
          h('p', { 'class': 'gap__why', text: x.ax.why }),
          lowItems.length ? h('p', { 'class': 'sublabel', text: lowLabel }) : null,
          lowItems.length ? h('ul', { 'class': 'plain' }, lowItems.map(function (t) { return h('li', { text: t }); })) : null,
          h('a', { 'class': 'btn btn--line btn--sm', href: LINE_URL, target: '_blank', rel: 'noopener', 'data-line': '' }, [flat(x.ax.name) + 'の対策を、無料相談で聞く'])
        ]);
        gb.appendChild(card);
      });
      cta.appendChild(document.createTextNode('点数が低かった'));
      weak.slice(0, 3).forEach(function (x, i) { if (i) cta.appendChild(document.createTextNode('・')); cta.appendChild(h('b', { text: '「' + x.ax.name + '」' })); });
      cta.appendChild(document.createTextNode('の具体的な対策は、LINE公式アカウントの'));
      cta.appendChild(h('b', { text: '無料相談' }));
      cta.appendChild(document.createTextNode('でお伝えします。'));
    } else {
      $('#gapHead').textContent = 'さらに磨くなら';
      var low1 = sorted[sorted.length - 1];
      gb.appendChild(h('p', { 'class': 'read', text: 'すべての視点が安定ライン（60点）以上です。自己採点は実際の印象とズレることがあるため、第三者の目で確かめると、さらに精度が上がります。いちばん点数が低かったのは「' + flat(low1.ax.name) + '」（' + low1.score + '点）です。' }));
      cta.appendChild(document.createTextNode('あなたの'));
      cta.appendChild(h('b', { text: '強み・らしさの活かし方' }));
      cta.appendChild(document.createTextNode('は、LINE公式アカウントの'));
      cta.appendChild(h('b', { text: '無料相談' }));
      cta.appendChild(document.createTextNode('でお伝えします。'));
    }

    rs.dataset.text = buildText(r);
    if (scrollTop) { window.scrollTo({ top: 0 }); }
    rs.focus({ preventScroll: true });
  }

  /* ---------- LINE・コピー・印刷・やり直し ---------- */
  function resultText() { return $('#result').dataset.text || ''; }
  document.addEventListener('click', function (e) {
    var a = e.target.closest ? e.target.closest('[data-line], #lineBtn') : null;
    if (!a) return;
    // 画面遷移は止めず、結果のテキストだけコピーする（送信はユーザーがLINEで行う）
    copyText(resultText()).then(function (ok) {
      toast(ok ? '結果をコピーしました。LINEのトーク画面に貼り付けて送信してください' : 'コピーできませんでした。「結果のテキストだけコピー」をお試しください');
    });
  });
  $('#copyBtn').addEventListener('click', function () {
    copyText(resultText()).then(function (ok) { toast(ok ? '結果をコピーしました' : 'コピーできませんでした。手動で選択してください'); });
  });
  $('#printBtn').addEventListener('click', function () { window.print(); });
  $('#resetBtn').addEventListener('click', function () {
    if (!window.confirm('回答をすべて消して、最初からやり直しますか？')) return;
    clearSaved(); state = blank();
    $('#result').hidden = true; document.body.classList.remove('is-result');
    render(false);
    window.scrollTo({ top: 0 });
  });

  /* ---------- 起動 ---------- */
  drawRadar($('#sampleRadar'), [
    { short: '所作', score: 78 }, { short: '話し方', score: 64 }, { short: 'デートの\n進め方', score: 52 },
    { short: 'ファッ\nション', score: 70 }, { short: '清潔感', score: 42 }, { short: 'らしさ・\n強み', score: 74 }
  ]);

  load();
  render(false);
  if (state.done) showResult(false);
  else if (restored) toast('前回の続き（STEP ' + (state.step + 1) + '）から再開しました');
})();
