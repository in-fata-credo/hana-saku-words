// 花咲く言葉 — キーボードの図と「打ってみる」（2026-12）。
// かなは IME と同じ表（data/romantable.txt、v4.3）で作る。表は「打ちかけ（pending）＋キー → 出す字・次の打ちかけ」の形で、
// どの見出しもほかの見出しの頭にならないので、そのまま引けばよい。
(function () {
  "use strict";

  // ── キーボードの図 ──
  // 行は JIS の並び（キーの場所は US でも同じ。: は US の '、@ は US の [）
  var ROWS = [
    { off: 0, keys: ["q", "w", "e", "r", "t", "y", "u", "i", "o", "p", "@"] },
    { off: 0.3, keys: ["a", "s", "d", "f", "g", "h", "j", "k", "l", ";", ":"] },
    { off: 0.8, keys: ["z", "x", "c", "v", "b", "n", "m", ",", ".", "/"] },
    { off: 3, keys: ["Space"] }
  ];
  // デモのキーボードだけ、A の左に Caps Lock（Backspace として働く）を置く。そのぶん上下の段を右へ
  var ROWS_DEMO = [
    { off: 0.9, g: 1, keys: ROWS[0].keys },
    { off: 0, g: 0, keys: ["caps"].concat(ROWS[1].keys) },
    { off: 1.7, g: 1, keys: ROWS[2].keys },
    { off: 3.9, g: 1, keys: ["Space"] }
  ];
  var CODE = { ";": "Semicolon", ":": "Quote", "@": "BracketLeft", ",": "Comma", ".": "Period", "/": "Slash", "Space": "Space", caps: "CapsLock" };
  function codeOf(k) { return CODE[k] || ("Key" + k.toUpperCase()); }

  // [表に出す字, 下の小さい説明, 種類]
  var INPUT = {
    q: ["ァ", "小さい字", "seed"], w: ["ハ", "", "seed"], e: ["ナ", "+F でマ", "seed"], r: ["ラ", "ハ+R で半濁", "seed"],
    a: ["サ", "", "seed"], s: ["カ", "", "seed"], d: ["タ", "", "seed"], f: ["ア", "+濁点", "seed"],
    g: ["数", "数字", "tool"], v: ["記", "記号", "tool"],
    i: ["あ", "", "water"], o: ["え", "", "water"], j: ["い", "", "water"], k: ["お", "", "water"], l: ["う", "", "water"],
    p: ["", "", "dim"], ";": ["ん", "", "bloom"], ":": ["っ", "US は '", "bloom"],
    z: ["", "半角", "dim"], x: ["", "カタカナ", "dim"], c: ["", "ひらがな", "dim"], m: ["", "確定", "dim"], ",": ["", "英語", "dim"],
    Space: ["区切り・変換", "", "dim"], caps: ["消す", "", "conv"]
  };
  var CONVERT = {
    // Y・P も確定として働くが、打ち間違いで変な字が入らないようにしているだけなので、図には出さない（2026-12-05 利用者）
    u: ["前頁", "", "conv"], i: ["↑ 前", "候補", "conv"], o: ["次頁", "", "conv"],
    h: ["縮める", "", "conv"], j: ["← ", "文節", "conv"], k: ["↓ 次", "候補", "conv"], l: [" →", "文節", "conv"], ";": ["伸ばす", "", "conv"],
    n: ["読み", "直す", "conv"], m: ["確定", "", "conv"],
    z: ["ｱ", "半角", "conv"], x: ["ア", "カタカナ", "conv"], c: ["あ", "ひらがな", "conv"],
    Space: ["次の候補", "", "conv"], caps: ["戻す", "", "conv"]
  };

  // 何も打っていない時（製品の keymap2.txt の Precomposition）: 右手の U I O J K L N M は PageUp ↑ PageDown ← ↓ → Esc Enter。
  // 左手の行の種はそのまま（打てば入力が始まる）。Space は全角の空白
  var IDLE = {};
  Object.keys(INPUT).forEach(function (k) { IDLE[k] = INPUT[k]; });
  ["z", "x", "c"].forEach(function (k) { IDLE[k] = ["", "", "dim"]; });
  IDLE.u = ["PgUp", "", "conv"]; IDLE.i = ["↑", "", "conv"]; IDLE.o = ["PgDn", "", "conv"];
  IDLE.j = ["←", "", "conv"]; IDLE.k = ["↓", "", "conv"]; IDLE.l = ["→", "", "conv"];
  IDLE.n = ["Esc", "", "conv"]; IDLE.m = ["Enter", "改行", "conv"];
  IDLE.Space = ["空白", "", "dim"];
  var KB_MAPS = { input: INPUT, convert: CONVERT, idle: IDLE };

  function renderKb(el) {
    var map = KB_MAPS[el.getAttribute("data-kb")] || INPUT;
    var html = "", rows = el.classList.contains("kb-demo") ? ROWS_DEMO : ROWS;
    rows.forEach(function (row) {
      html += '<div class="kb-row" style="margin-left:calc(var(--u) * ' + row.off + (row.g ? " + var(--kg) * " + row.g : "") + ')">';
      row.keys.forEach(function (k) {
        var d = map[k] || ["", "", "dim"];
        var cls = "key " + (d[2] || "dim") + (k === "Space" ? " space" : "") + (k === "caps" ? " caps" : "");
        var cap = k === "Space" ? "Space" : k === "caps" ? "Caps" : k.toUpperCase();
        html += '<div class="' + cls + '" data-code="' + codeOf(k) + '"><span class="cap">' + cap + '</span>' +
          '<span class="ja">' + d[0] + "</span>" + (d[1] ? '<span class="sub">' + d[1] + "</span>" : "") + "</div>";
      });
      html += "</div>";
    });
    el.innerHTML = html;
  }
  Array.prototype.forEach.call(document.querySelectorAll(".kb[data-kb]"), renderKb);

  // ── 右手の小さい図（数字・記号の種類）。表 v4.3 の、G・V（とその入口）のあとのキー ──
  // 値: 出る字。先頭が * のキーは、記号の種類の入口（色を付ける）
  var MINI = {
    num:       { u: "6", i: "7", o: "8", p: "9", "@": "①", h: "0", j: "1", k: "2", l: "3", ";": "4", ":": "5" },
    sym:       { u: "*＆", i: "*（", o: "*％", p: "*・", "@": "@", h: "*￥", j: "、", k: "。", l: "！", ";": "？", ":": "：" },
    kakko:     { u: "『", i: "）", o: "＜", p: "【", h: "｛", j: "「", k: "〔", l: "〈", ";": "［", ":": "《" },
    keisan:    { u: "＜", i: "＞", o: "‰", h: "＝", j: "＋", k: "－", l: "＊", ";": "／", ":": "＾" },
    iroiro:    { u: "※", i: "’", o: "”", p: "～", h: "｀", j: "＃", k: "＼", l: "｜", ";": "＿" },
    zukei:     { u: "★", i: "■", o: "▶", p: "●", h: "✓", j: "☆", k: "◻", l: "▷", ";": "○", ":": "⁃" },
    yajirushi: { u: "^カーブ", i: "↑", o: "^ナナメ", h: "＄", j: "←", k: "↓", l: "→" }
  };
  var MINI_ROWS = [["u", "i", "o", "p", "@"], ["h", "j", "k", "l", ";", ":"]];
  function renderMini(el) {
    var map = MINI[el.getAttribute("data-mini")] || {};
    var hit = el.getAttribute("data-hit"); // いま押したキー（V I の I など）。押したキーの色にする
    var html = "";
    MINI_ROWS.forEach(function (row, r) {
      html += '<div class="mini-row' + (r === 0 ? " top" : "") + '">';
      row.forEach(function (k) {
        var v = map[k] || "", head = v.charAt(0) === "*", word = v.charAt(0) === "^"; // ^ は字ではなく働き（カーブ など）
        if (head || word) v = v.slice(1);
        html += '<div class="mkey' + (v ? (head ? " head" : "") : " off") + (k === hit ? " hit" : "") + '"><span class="cap">' + k.toUpperCase() +
          '</span><span class="sym' + (word ? " word" : "") + '">' + v + "</span></div>";
      });
      html += "</div>";
    });
    el.innerHTML = html;
  }
  Array.prototype.forEach.call(document.querySelectorAll(".mini[data-mini]"), renderMini);

  // デモのキーボードの、G・V のあとの段（2026-12-05 利用者: GV を押した後に数字記号が見えるように変える）。
  // 右手は上の MINI と同じ。左手（行の種）はそのまま（打てば かな に戻る）。* の付いた記号の種類の入口は 数・記 と同じ色
  function miniLayer(name) {
    var mini = MINI[name], m = {};
    Object.keys(INPUT).forEach(function (k) { m[k] = INPUT[k]; });
    MINI_ROWS.forEach(function (row) {
      row.forEach(function (k) {
        var v = mini[k] || "", head = v.charAt(0) === "*", word = v.charAt(0) === "^";
        if (head || word) v = v.slice(1);
        m[k] = v ? [v, "", head ? "tool" : word ? "conv" : "symk"] : ["", "", "dim"];
      });
    });
    return m;
  }
  KB_MAPS.num = miniLayer("num");
  KB_MAPS.sym = miniLayer("sym");
  KB_MAPS.kakko = miniLayer("kakko");
  KB_MAPS.keisan = miniLayer("keisan");
  KB_MAPS.zukei = miniLayer("zukei");
  KB_MAPS.yajirushi = miniLayer("yajirushi");
  KB_MAPS.iroiro = miniLayer("iroiro");

  // ── はじめの画面のデモ: 5 文を打って変換する様子 ──
  // 画面は assets/demo-data.js（本物の変換エンジンに同じ打ち方を通して作った、1 キーごとの画面）をそのまま映す。
  // 見えている間だけ動かす。動きを減らす設定の人には、打ち終えた画面を見せて止めておく。?demo=番号 でその画面だけ（PDF 用）
  (function () {
    var root = document.getElementById("demo");
    if (!root || !window.HSW_DEMO) return;
    var F = [], prev = {};
    window.HSW_DEMO.forEach(function (d) {
      var f = {}, k;
      for (k in prev) f[k] = prev[k];
      for (k in d) f[k] = d[k];
      f.f = d.f || 0; // f: 前のキーから速く打つ（同じ手のかなが続く所。濁音の F など）。引き継がない
      f.x = d.x || 0; // x: 数字・記号のキー（G・V と、そのあと右手で選ぶキー）。時間を倍に。引き継がない
      f.kh = d.kh || 0; // kh: その枠の間ずっとキーを押したままに見せる（C でひらがなにする所）。引き継がない
      F.push(f);
      prev = f;
    });
    var starts = [];
    F.forEach(function (f, i) { if (starts[f.s] === undefined) starts[f.s] = i; });
    var scr = root.querySelector(".dm-screen"), txt = root.querySelector(".dm-text"), kb = root.querySelector(".kb-demo");
    var noteEl = root.querySelector(".dm-note");
    var playBtn = root.querySelector(".dm-play"), restartBtn = root.querySelector(".dm-restart");
    var dots = root.querySelectorAll(".dm-dots button"), speedBtns = root.querySelectorAll(".dm-speed button");
    // n: Space で自動で漢字に変わった所（一瞬光らせる）
    var CLS = { i: "ime-in", n: "ime-in dm-fresh", p: "ime-pend", s: "ime-seg", f: "ime-focus", c: "ime-focus dm-fresh-f", g: "ime-gap" };
    var pos = 0, timer = null, playing = false, userPaused = false, visible = false, speed = 1, mode = -1, lit = null;

    function placeCand(w) {
      var fs = txt.querySelector(".ime-focus");
      if (!fs) return;
      var sr = scr.getBoundingClientRect(), fr = fs.getBoundingClientRect();
      var left = Math.max(4, Math.min(fr.left - sr.left - 8, sr.width - w.offsetWidth - 4));
      // 画面の下の行で変換するので、窓は文節の上に出す（上の帯にかかってもよい。それでも入らなければ下）
      var top = fr.top - sr.top - w.offsetHeight - 6;
      if (top < -30) top = fr.bottom - sr.top + 6;
      w.style.left = left + "px";
      w.style.top = top + "px";
    }
    function show(i, blank) {
      var f = F[i], h = "";
      if (blank) {
        txt.innerHTML = '<div class="dm-line"><span class="dm-caret"></span></div>';
        f = { L: [], p: [], w: null, m: 2, c: "", n: "", s: -1 }; // 何も打っていない時の段
      } else {
        f.L.forEach(function (l) { h += '<div class="dm-line dm-old">' + esc(l) + "</div>"; });
        h += '<div class="dm-line">' + esc(f.t);
        f.p.forEach(function (r) { h += '<span class="' + CLS[r[1]] + '">' + esc(r[0]) + "</span>"; });
        txt.innerHTML = h + '<span class="dm-caret"></span></div>';
      }
      var old = scr.querySelector(".dm-cand");
      if (old) scr.removeChild(old);
      if (f.w) {
        var w = document.createElement("div");
        w.className = "dm-cand";
        w.innerHTML = f.w.l.map(function (c, j) { return "<div" + (j === f.w.s ? ' class="sel"' : "") + ">" + esc(c) + "</div>"; }).join("") +
          (f.w.pg ? '<div class="pg">' + f.w.pg + "</div>" : "");
        scr.appendChild(w);
        placeCand(w);
      }
      if (mode !== f.m) {
        kb.setAttribute("data-kb", ["input", "convert", "idle", "num", "sym", "kakko"][f.m] || "input");
        renderKb(kb);
        mode = f.m;
        lit = null;
      }
      if (lit) lit.classList.remove("pressed");
      lit = f.c ? kb.querySelector('[data-code="' + f.c + '"]') : null;
      if (lit) {
        lit.classList.add("pressed");
        var me = lit;
        if (!f.kh) setTimeout(function () { if (lit === me && playing) me.classList.remove("pressed"); }, LIT * speed);
      }
      noteEl.textContent = f.n || "";
      Array.prototype.forEach.call(dots, function (b, j) { b.classList.toggle("on", j === f.s); });
    }
    // 次のキーまでの間。同じ手でかなを続けて打つ所（濁音の S F、拗音の J K など）は 3 倍の速さ
    // （2026-12-05 利用者: 濁音とか片手連続は 3 倍でも良い。かな限定で）
    // 数字・記号のキーは倍（2026-12-05 利用者: 一瞬すぎて GV を押した後のレイアウトがわかりづらい）
    function gap(i) {
      var n = F[i + 1];
      if (n && n.f) return 70;
      var g = F[i].k === "Space" ? 340 : 210;
      return F[i].x ? g * 2 : g;
    }
    // キーボードの段が変わる所（2026-12-05 利用者: 状態が変わった直後に切り替える形にするが、0.75 秒ディレイを入れる。
    // キーボードが変わった 0.75 秒後にキーを打つ。合計 1.5 秒）: 台本では、段が変わる所にキーを押さない枠（k ""）がある。
    // キーの枠を 0.75 秒見せてから段を変え、その 0.75 秒後に次のキー
    // かなの段（m 0）へ戻る所は待たない（2026-12-05 利用者: カナは 2 秒待たない。ほとんどカナが表示されているから。
    // カナ入力も待たないかな）: キーを光らせたらすぐ段を変え、いつもの間で次のキー
    var SWITCH = 750, LIT = 170;
    function dur(i) {
      var f = F[i], n = F[i + 1];
      if (n && n.k === "") return n.m === 0 ? LIT : SWITCH;
      if (f.k === "") return f.m === 0 ? Math.max(gap(i - 1) - LIT, 40) + (f.h || 0) : SWITCH + (f.h || 0);
      return gap(i) + (f.h || 0);
    }
    function tick() {
      show(pos);
      timer = setTimeout(function () {
        if (pos + 1 < F.length) { pos++; tick(); return; }
        // 一回り: 少し白紙を見せてから、はじめから
        pos = 0;
        show(0, true);
        timer = setTimeout(tick, 900 * speed);
      }, dur(pos) * speed);
    }
    function setBtn() { playBtn.textContent = playing ? "止める" : "動かす"; }
    function play() {
      if (playing) return;
      playing = true;
      setBtn();
      tick();
    }
    function pause() {
      playing = false;
      if (timer) { clearTimeout(timer); timer = null; }
      setBtn();
    }
    function jump(i) {
      pos = i;
      if (playing) { clearTimeout(timer); tick(); } else show(pos);
    }
    playBtn.addEventListener("click", function () {
      if (playing) { userPaused = true; pause(); }
      else { userPaused = false; play(); }
    });
    restartBtn.addEventListener("click", function () { jump(0); });
    Array.prototype.forEach.call(dots, function (b, j) { b.addEventListener("click", function () { jump(starts[j] || 0); }); });
    Array.prototype.forEach.call(speedBtns, function (b) {
      b.addEventListener("click", function () {
        speed = parseFloat(b.getAttribute("data-speed")) || 1;
        Array.prototype.forEach.call(speedBtns, function (x) { x.setAttribute("aria-pressed", x === b ? "true" : "false"); });
      });
    });

    var m = /[?&]demo=(\d+)/.exec(location.search);
    var calm = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (m) {
      userPaused = true;
      pos = Math.min(parseInt(m[1], 10), F.length - 1);
      show(pos);
    } else if (calm) {
      userPaused = true;
      show(F.length - 1);
      pos = 0;
    } else {
      show(0, true);
    }
    setBtn();
    if (!m && "IntersectionObserver" in window) {
      new IntersectionObserver(function (es) {
        visible = es[0].isIntersecting;
        if (visible && !userPaused && !document.hidden) play();
        else if (!visible) pause();
      }, { threshold: 0.35 }).observe(root);
      document.addEventListener("visibilitychange", function () {
        if (document.hidden) pause();
        else if (visible && !userPaused) play();
      });
    } else if (!m && !calm) {
      play();
    }
    window.addEventListener("resize", function () { var w = scr.querySelector(".dm-cand"); if (w) placeCand(w); });
  })();

  // ── 打ってみる ──
  var box = document.getElementById("tryBox");
  if (!box) return;
  var textEl = document.getElementById("tryText");
  var keysEl = document.getElementById("tryKeys");
  var kbEl = document.getElementById("tryKb");
  var table = null;
  var out = "", pend = "", typed = [], started = false, hint = "";
  var MARK = /^[ァアカガキサザスタダナハバパマラヴ]$/; // 子音だけの打ちかけ（かなになっていない）

  var live = new Set(); // 続きのある打ちかけ（表の見出しの、最後の 1 キーを除いた頭）
  function useTable(t) {
    table = new Map();
    t.split(/\r?\n/).forEach(function (line) {
      var c = line.split("\t");
      if (!c[0]) return;
      table.set(c[0], [c[1] || "", c[2] || ""]);
      var head = /Space$/.test(c[0]) ? c[0].slice(0, -5) : Array.from(c[0]).slice(0, -1).join("");
      if (head) live.add(head);
    });
  }
  // 表は assets/romantable.js（<script> で読むので、ページをファイルから直接開いても読める）。無いときだけ fetch
  if (window.HSW_ROMANTABLE) useTable(window.HSW_ROMANTABLE);
  else fetch("data/romantable.txt").then(function (r) { return r.text(); }).then(useTable)
    .catch(function () { hint = "表を読み込めませんでした"; draw(); });

  function flush() {
    if (pend && !MARK.test(pend)) out += pend;
    pend = "";
  }
  function press(k) {
    if (!table) return;
    var hit = table.get(pend + k);
    if (hit) { out += hit[0]; pend = hit[1]; return; }
    flush();
    hit = table.get(k);
    if (hit && !(hit[0] === "" && hit[1] === " ")) { out += hit[0]; pend = hit[1]; }
  }
  function esc(s) { return s.replace(/[&<>]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;" }[c]; }); }
  function draw() {
    if (!started && !hint) return;
    // 本物の IME と同じに見せる: 数字は全角、数字の後の 、。は ，．（表は 、。のまま引く）。字数は変わらないので打ちかけの境目はそのまま
    var all = (out + pend).replace(/[0-9]/g, function (d) { return String.fromCharCode(d.charCodeAt(0) + 0xFEE0); })
      .replace(/([０-９])、/g, "$1，").replace(/([０-９])。/g, "$1．");
    var o = all.slice(0, out.length), pd = all.slice(out.length);
    textEl.innerHTML = esc(o) + (pd ? '<span class="pend">' + esc(pd) + "</span>" : "") + '<span class="caret"></span>';
    keysEl.textContent = hint || typed.slice(-40).join(" ");
  }
  function light(code) {
    if (!kbEl) return;
    var k = kbEl.querySelector('[data-code="' + code + '"]');
    if (!k) return;
    k.classList.add("pressed");
    setTimeout(function () { k.classList.remove("pressed"); }, 170);
  }
  // 下のキーボードの段を、打ちかけに合わせて替える（2026-12-05 利用者: キ の時などが下のキーボードに出ていない）。
  // デモと同じく、押したキーは押した時の段で光らせ、光が消えたところで新しい段に替える
  var CAT = { num: "ス", kakko: "（", keisan: "％", zukei: "・", yajirushi: "￥", iroiro: "＆" };
  function layerOf(p) {
    if (!p) return "input";
    if (p === "キ") return "sym";
    if (p === "ス" || /^[0-9]+$/.test(p)) return "num";
    if (!live.has(p)) return "input"; // その字で終わり（次のキーは かな に戻る）
    for (var c in CAT) {
      if (p === CAT[c]) return c;
      var m = MINI[c];
      for (var k in m) if (m[k].replace(/^[*^]/, "") === p) return c;
    }
    if (/[\u2190-\u21ff\u2900-\u297f\u2b00-\u2bff]/.test(p)) return "yajirushi"; // ↱ など 2 つの向きのあと（O・U が続く）
    return "input";
  }
  var kbLayer = "input", kbNext = "input", kbTimer = null;
  function setLayer(name) {
    if (!kbEl || name === kbLayer) return;
    kbLayer = name;
    kbEl.setAttribute("data-kb", name);
    renderKb(kbEl);
  }
  function key(k, code) {
    if (kbTimer) { clearTimeout(kbTimer); kbTimer = null; setLayer(kbNext); }
    started = true; hint = "";
    if (k === "Space") { flush(); out += "　"; typed.push("␣"); }
    else if (k === "Backspace") {
      if (pend) pend = ""; else out = Array.from(out).slice(0, -1).join("");
      typed.push("⌫");
    } else if (k === "Escape") { out = ""; pend = ""; typed = []; }
    else if (/^[A-Z]$/.test(k)) { flush(); out += k; typed.push("⇧" + k); }
    else { press(k); typed.push(k === ";" || k === ":" || k === "@" ? k : k.toUpperCase()); }
    if (code) light(code);
    draw();
    kbNext = layerOf(pend);
    if (kbNext !== kbLayer) kbTimer = setTimeout(function () { kbTimer = null; setLayer(kbNext); }, code ? 170 : 0);
  }

  var FROM_CODE = { Semicolon: ";", Quote: ":", BracketLeft: "@", Space: "Space", Backspace: "Backspace", Escape: "Escape" };
  var HANDLED = "qwerasdfgvijklophu;:@";
  box.addEventListener("keydown", function (e) {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key === "Process" || e.isComposing) {
      hint = "IME がオンになっています。半角英数にしてから打ってください";
      started = true; draw(); return;
    }
    stopDemo();
    var k = FROM_CODE[e.code];
    if (!k && /^Key[A-Z]$/.test(e.code)) {
      var c = e.code.slice(3).toLowerCase();
      if (e.shiftKey) k = c.toUpperCase();
      else if (HANDLED.indexOf(c) >= 0) k = c;
    }
    if (!k) return;
    e.preventDefault();
    key(k, e.code);
  });
  box.addEventListener("focus", function () { started = true; draw(); });

  // 見本を打つ
  var timer = null;
  function stopDemo() { if (timer) { clearTimeout(timer); timer = null; } }
  Array.prototype.forEach.call(document.querySelectorAll("[data-demo]"), function (b) {
    b.addEventListener("click", function () {
      stopDemo();
      var seq = b.getAttribute("data-demo").split(" ");
      key("Escape");
      var i = 0;
      (function step() {
        if (i >= seq.length) { timer = null; return; }
        var k = seq[i++];
        key(k, codeOf(k));
        timer = setTimeout(step, k === "Space" ? 420 : 300);
      })();
    });
  });
})();
