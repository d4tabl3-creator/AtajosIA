(function () {
  "use strict";

  // Idioma: inglés si el teléfono/navegador está en inglés; español en cualquier otro caso.
  var EN = (function () {
    try {
      var langs = navigator.languages && navigator.languages.length ? navigator.languages : [navigator.language || ""];
      return /^en\b/i.test(String(langs[0] || ""));
    } catch (e) { return false; }
  })();
  function L(es, en) { return EN ? en : es; }

  var PAGE = 12;
  var PRIORITY = EN
    ? ["Native ChatGPT commands (desktop)", "Native Claude Code commands", "Unverified Gemini codes", "Unverified or ambiguous"]
    : ["Comandos nativos de ChatGPT (escritorio)", "Comandos nativos de Claude Code", "Códigos de Gemini no verificados", "No verificado o ambiguo"];
  // Fichas destacadas: aparecen primero, en este orden (por número de ficha).
  var FEATURED = [370, 301, 211, 299, 296, 281, 74, 337, 42, 203, 52, 78];
  var LEVEL_LABEL = {
    native: L("Nativo", "Native"),
    community: L("Atajo comunitario", "Community shortcut"),
    unverified: L("No verificado", "Unverified"),
  };
  var WHY = {
    native: L(
      "Funciona solo si esa aplicación tiene el comando en su menú. Elegirlo ejecuta una acción del programa. No vuelve al modelo más listo.",
      "It only works if that app has the command in its menu. Choosing it runs an action in the program. It does not make the model smarter."),
    community: L(
      "Funciona en cualquier chatbot porque es una instrucción escrita como si fuera un comando. No hay un interruptor oculto detrás de la barra.",
      "It works in any chatbot because it is an instruction written as if it were a command. There is no hidden switch behind the slash."),
    unverified: L(
      "Circula en listas de internet sin una página del fabricante que lo confirme. Si no pasa nada, ese es el resultado esperado.",
      "It circulates in online lists with no page from the maker confirming it. If nothing happens, that is the expected result."),
  };
  var NOT_PROMISE = {
    native: L("No promete mejor razonamiento ni un modo secreto. Si tu app o tu plan no lo incluyen, no hace nada.",
      "It does not promise better reasoning or a secret mode. If your app or plan does not include it, it does nothing."),
    community: L("No promete exactitud. Si pides hechos, pide también fuentes o que marque lo que no pudo comprobar.",
      "It does not promise accuracy. If you ask for facts, also ask for sources or for it to flag what it could not check."),
    unverified: L("No promete ningún efecto. No lo uses para una decisión importante.",
      "It promises no effect. Do not use it for an important decision."),
  };
  var INTENT_WORDS = {
    explicar: "explicar aprender enseñar explain learn teach",
    verificar: "verificar comprobar fuente verdad verify check source truth",
    escribir: "escribir mejorar texto redactar write improve text draft",
    planificar: "planificar plan organizar decidir plan organize decide",
    imagen: "imagen diseño foto visual crear image design photo visual create",
    programar: "programar código depurar sistema code program debug system",
    investigar: "investigar analizar datos research analyze data",
    negociar: "negociar ventas marketing negocio negotiate sales marketing business",
  };
  var INTENTS = [
    ["", L("Todo", "All")], ["explicar", L("Explicar", "Explain")], ["verificar", L("Verificar", "Verify")],
    ["escribir", L("Escribir", "Write")], ["planificar", L("Planificar", "Plan")], ["imagen", L("Imagen", "Image")],
    ["programar", L("Programar", "Code")], ["investigar", L("Investigar", "Research")], ["negociar", L("Negociar", "Business")],
  ];
  var LEVELS = [["", L("Todos", "All")], ["native", L("Nativo", "Native")], ["community", L("Comunitario", "Community")], ["unverified", L("No verificado", "Unverified")]];

  // Textos fijos de la página.
  function applyStaticTexts() {
    if (!EN) return;
    document.documentElement.lang = "en";
    document.title = "Escondidillas AI · AI shortcuts catalog";
    var set = function (id, txt) { var el = document.getElementById(id); if (el) el.textContent = txt; };
    set("eyebrow", "AI shortcuts catalog");
    set("brand", "Escondidillas AI");
    set("counts", "Opening the catalog…");
    set("legend", "Green: a real command in an app. Amber: an instruction for any chatbot. Orange: unverified, may do nothing.");
    set("clear", "Clear");
    set("more", "See more cards");
    set("status", "Loading cards…");
    set("lbl-q", "Search");
    set("lbl-cat", "Category");
    $("q").setAttribute("placeholder", "Search: explain, verify, /plan…");
    $("intents").setAttribute("aria-label", "Filter by intent");
    $("levels").setAttribute("aria-label", "Filter by level");
  }

  var state = { items: null, details: null, q: "", level: "", intent: "", cat: "", shown: PAGE, theme: "auto", copied: "" };
  var openKeys = {};
  var topics = {};
  var $ = function (id) { return document.getElementById(id); };

  function store(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  function load(k) { try { return localStorage.getItem(k) || ""; } catch (e) { return ""; } }

  function esc(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
  }
  function norm(s) {
    return String(s || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
  }
  function lev(a, b) {
    if (a === b) return 0;
    if (Math.abs(a.length - b.length) > 2) return 9;
    var m = a.length, n = b.length;
    if (!m || !n) return Math.max(m, n);
    var prev = [];
    for (var k = 0; k <= n; k++) prev.push(k);
    for (var i = 1; i <= m; i++) {
      var cur = [i], rowMin = i;
      for (var j = 1; j <= n; j++) {
        var cost = a.charCodeAt(i - 1) === b.charCodeAt(j - 1) ? 0 : 1;
        cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + cost);
        if (cur[j] < rowMin) rowMin = cur[j];
      }
      if (rowMin > 2) return 9;
      prev = cur;
    }
    return prev[n];
  }
  function blob(item, d) {
    var extra = item.n.map(function (id) { return INTENT_WORDS[id] || id; }).join(" ");
    return norm([item.c, item.g, item.d, d && d.e, d && d.t, d && d.x, extra].filter(Boolean).join(" "));
  }
  function textMatch(item, query, hay) {
    var nq = norm(query).trim();
    if (!nq) return true;
    if (hay.indexOf(nq) !== -1) return true;
    var words = nq.split(/\s+/).filter(Boolean);
    if (words.length > 1 && words.every(function (w) { return hay.indexOf(w) !== -1; })) return true;
    if (words.length === 1 && words[0].length >= 4) {
      var code = norm(item.c).replace(/^[@/$]+/, "");
      var dist = words[0].length >= 7 ? 2 : 1;
      if (lev(words[0], code) <= dist) return true;
    }
    return false;
  }
  function readyPrompt(item, d) {
    if (d && d.x) return d.x;
    return EN
      ? [item.c, "Interpret this label as the following instruction: " + item.d, "Apply that instruction to this task: [TOPIC]."].join("\n")
      : [item.c, "Interpreta esta etiqueta como la siguiente instrucción: " + item.d, "Aplica esa instrucción a esta tarea: [TEMA]."].join("\n");
  }
  function withTopic(prompt, topic) {
    var tema = String(topic || "").trim();
    if (!tema) return prompt;
    return prompt.split("[TEMA]").join(tema).split("[TOPIC]").join(tema);
  }

  function applyTheme(t) {
    var root = document.documentElement;
    if (t === "light" || t === "dark") root.setAttribute("data-theme", t);
    else root.removeAttribute("data-theme");
    $("theme").textContent = t === "dark" ? L("Oscuro", "Dark") : t === "light" ? L("Claro", "Light") : "Auto";
    $("theme").setAttribute("aria-label", t === "dark" ? L("Tema oscuro", "Dark theme") : t === "light" ? L("Tema claro", "Light theme") : L("Tema automático", "Automatic theme"));
  }

  function chips(el, list, key) {
    el.innerHTML = list.map(function (p) {
      return '<button type="button" class="chip" data-v="' + esc(p[0]) + '" aria-pressed="' + (state[key] === p[0]) + '">' + esc(p[1]) + "</button>";
    }).join("");
  }

  function filtered() {
    if (!state.items) return [];
    return state.items.filter(function (item) {
      if (state.level && item.l !== state.level) return false;
      if (state.intent && item.n.indexOf(state.intent) === -1) return false;
      if (state.cat && item.g !== state.cat) return false;
      return textMatch(item, state.q, blob(item, state.details && state.details[item.i]));
    });
  }

  function copyLabel(key, label) { return state.copied === key ? L("Copiado", "Copied") : label; }

  function card(item, dupes) {
    var d = state.details && state.details[item.i];
    var l = item.l;
    var prompt = readyPrompt(item, d);
    var id = item.i;
    var h = '<article class="card ' + l + '" data-i="' + id + '">';
    h += '<div class="row"><h2>' + esc(item.c) + '</h2><span class="badge ' + l + '">' + esc(LEVEL_LABEL[l]) + "</span></div>";
    h += '<p class="cat mt2">' + (FEATURED.indexOf(item.i) !== -1 ? '<span class="star">★ ' + L("Destacado", "Featured") + '</span> · ' : "") + esc(item.g) + "</p>";
    h += '<p class="mt2">' + esc(item.d) + "</p>";
    if (d) h += '<p class="mt2 s muted">' + esc(d.e) + "</p>";
    if ((dupes[item.c] || 0) > 1) h += '<p class="mt2 s warn">' + L("Este código tiene más de una ficha. No significa lo mismo en todos los entornos.", "This code has more than one card. It does not mean the same in every environment.") + '</p>';
    if (d) h += '<p class="mt2 s muted">' + esc(d.t) + "</p>";
    h += '<div class="actions">';
    h += '<button type="button" class="btn" data-copy="code">' + copyLabel(id + ":code", L("Copiar código", "Copy code")) + "</button>";
    h += '<button type="button" class="btn primary" data-copy="prompt">' + copyLabel(id + ":prompt", L("Copiar instrucción", "Copy instruction")) + "</button>";
    h += "</div>";
    h += "<details" + (openKeys[id] ? " open" : "") + "><summary>" + L("Por qué funciona y qué no promete", "Why it works and what it does not promise") + "</summary>";
    h += '<p class="mt2 s"><b>' + L("Por qué funciona. ", "Why it works. ") + '</b>' + esc(WHY[l]) + "</p>";
    h += '<p class="mt2 s"><b>' + L("Qué no promete. ", "What it does not promise. ") + '</b>' + esc(NOT_PROMISE[l]) + "</p>";
    h += "<pre>" + esc(prompt) + "</pre>";
    h += '<label class="topic">' + L("Probar con tu tema", "Try it with your topic") + '<input data-topic value="' + esc(topics[id] || "") + '" placeholder="' + L("Escribe el tema", "Type your topic") + '" aria-label="' + esc(L("Tema para ", "Topic for ") + item.c) + '"></label>';
    h += '<button type="button" class="btn full" data-copy="topic">' + copyLabel(id + ":topic", L("Copiar con mi tema", "Copy with my topic")) + "</button>";
    h += "</details></article>";
    return h;
  }

  function render() {
    chips($("intents"), INTENTS, "intent");
    chips($("levels"), LEVELS, "level");
    var items = state.items || [];
    if (items.length) {
      var uniq = {}, cats = {};
      items.forEach(function (x) { uniq[x.c] = 1; cats[x.g] = 1; });
      $("counts").innerHTML = "<b>" + items.length + L("</b> registros · <b>", "</b> entries · <b>") + Object.keys(uniq).length + L("</b> códigos · <b>", "</b> codes · <b>") + Object.keys(cats).length + L("</b> categorías", "</b> categories");
    }
    var list = filtered();
    var visible = list.slice(0, state.shown);
    $("status").textContent = state.items ? visible.length + L(" de ", " of ") + list.length : $("error").innerHTML ? "" : L("Cargando fichas…", "Loading cards…");
    var dupes = {};
    items.forEach(function (x) { dupes[x.c] = (dupes[x.c] || 0) + 1; });
    $("cards").innerHTML = visible.map(function (x) { return card(x, dupes); }).join("");
    $("empty").innerHTML = state.items && list.length === 0
      ? '<div class="box"><p><b>' + L("No encontré ese código.", "No matching code.") + '</b></p><p class="mt2 s muted">' + L("Prueba con «explicar» o «verificar».", "Try \u201cexplain\u201d or \u201cverify\u201d.") + '</p></div>'
      : "";
    $("more").hidden = !(state.shown < list.length);
  }

  function fillCategories() {
    var names = {};
    state.items.forEach(function (x) { names[x.g] = 1; });
    var list = Object.keys(names).sort(function (a, b) {
      var ia = PRIORITY.indexOf(a), ib = PRIORITY.indexOf(b);
      if (ia !== -1 || ib !== -1) return (ia === -1 ? 99 : ia) - (ib === -1 ? 99 : ib);
      return a.localeCompare(b, "es");
    });
    $("cat").innerHTML = '<option value="">' + L("Todas las categorías", "All categories") + '</option>' +
      list.map(function (n) { return '<option value="' + esc(n) + '">' + esc(n) + "</option>"; }).join("");
    $("cat").value = list.indexOf(state.cat) !== -1 ? state.cat : "";
    state.cat = $("cat").value;
  }

  function persist() {
    store("atajos.q", state.q); store("atajos.level", state.level);
    store("atajos.intent", state.intent); store("atajos.cat", state.cat);
  }

  function copy(text, key) {
    try { if (navigator.vibrate) navigator.vibrate(12); } catch (e) {}
    var done = function () {
      state.copied = key;
      render();
      setTimeout(function () { if (state.copied === key) { state.copied = ""; render(); } }, 1200);
    };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(done, function () { window.prompt(L("Copia este texto:", "Copy this text:"), text); done(); });
    } else {
      window.prompt(L("Copia este texto:", "Copy this text:"), text);
      done();
    }
  }

  function findItem(i) {
    for (var k = 0; k < state.items.length; k++) if (state.items[k].i === i) return state.items[k];
    return null;
  }

  // Eventos
  $("q").addEventListener("input", function (e) { state.q = e.target.value; state.shown = PAGE; persist(); render(); });
  $("cat").addEventListener("change", function (e) { state.cat = e.target.value; state.shown = PAGE; persist(); render(); });
  $("clear").addEventListener("click", function () {
    state.q = state.level = state.intent = state.cat = ""; state.shown = PAGE;
    $("q").value = ""; $("cat").value = ""; persist(); render();
  });
  $("more").addEventListener("click", function () { state.shown += PAGE; render(); });
  $("theme").addEventListener("click", function () {
    state.theme = state.theme === "auto" ? "light" : state.theme === "light" ? "dark" : "auto";
    applyTheme(state.theme); store("atajos.theme", state.theme);
  });
  $("intents").addEventListener("click", function (e) {
    var b = e.target.closest("[data-v]"); if (!b) return;
    state.intent = b.getAttribute("data-v"); state.shown = PAGE; persist(); render();
  });
  $("levels").addEventListener("click", function (e) {
    var b = e.target.closest("[data-v]"); if (!b) return;
    state.level = b.getAttribute("data-v"); state.shown = PAGE; persist(); render();
  });
  $("cards").addEventListener("toggle", function (e) {
    var art = e.target.closest && e.target.closest("[data-i]");
    if (art) openKeys[art.getAttribute("data-i")] = e.target.open;
  }, true);
  $("cards").addEventListener("input", function (e) {
    if (!e.target.hasAttribute("data-topic")) return;
    var art = e.target.closest("[data-i]");
    topics[art.getAttribute("data-i")] = e.target.value;
  });
  $("cards").addEventListener("click", function (e) {
    var b = e.target.closest("[data-copy]"); if (!b) return;
    var art = b.closest("[data-i]");
    var i = Number(art.getAttribute("data-i"));
    var item = findItem(i); if (!item) return;
    var kind = b.getAttribute("data-copy");
    var prompt = readyPrompt(item, state.details && state.details[i]);
    if (kind === "code") copy(item.c, i + ":code");
    else if (kind === "prompt") copy(prompt, i + ":prompt");
    else copy(withTopic(prompt, topics[i]), i + ":topic");
  });

  // Inicio
  applyStaticTexts();
  state.q = load("atajos.q"); state.level = load("atajos.level");
  state.intent = load("atajos.intent"); state.cat = load("atajos.cat");
  state.theme = load("atajos.theme") || "auto";
  $("q").value = state.q;
  applyTheme(state.theme);
  render();

  fetch(EN ? "catalog/index.en.json" : "catalog/index.json")
    .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
    .then(function (data) {
      var rank = function (x) { var k = FEATURED.indexOf(x.i); return k === -1 ? FEATURED.length : k; };
      state.items = data
        .map(function (x, pos) { return { x: x, pos: pos }; })
        .sort(function (a, b) { return rank(a.x) - rank(b.x) || a.pos - b.pos; })
        .map(function (o) { return o.x; });
      fillCategories();
      render();
      return fetch(EN ? "catalog/details.en.json" : "catalog/details.json")
        .then(function (r) { return r.ok ? r.json() : null; })
        .then(function (d) { if (d) { state.details = d; render(); } })
        .catch(function () {});
    })
    .catch(function () {
      $("error").innerHTML = '<div class="box"><p><b>' + L("No pude cargar el catálogo. Vuelve a intentar.", "The catalog could not load. Please try again.") + '</b></p><button type="button" class="btn primary mt3" onclick="location.reload()">' + L("Reintentar", "Retry") + '</button></div>';
      $("status").textContent = "";
    });
})();
