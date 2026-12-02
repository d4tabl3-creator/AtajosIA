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

  // Fichas destacadas: aparecen primero, en este orden (por número de ficha).
  var FEATURED = [370, 301, 211, 299, 296, 281, 74, 337, 42, 203, 52, 78];

  // Ejemplo de tema para fichas destacadas (número de ficha: [español, inglés]).
  var EXAMPLE_BY_ID = {
    370: ["perros", "dogs"],
    301: ["(adjunta tu foto)", "(attach your photo)"],
    211: ["5 tips para ahorrar", "5 money-saving tips"],
    299: ["una entrevista de trabajo", "a job interview"],
    296: ["(adjunta la foto de un cuarto vacío)", "(attach a photo of an empty room)"],
    281: ["una cafetería llamada Luna", "a coffee shop called Luna"],
    74: ["historia de México", "world history"],
    337: ["(adjunta tu selfie)", "(attach your selfie)"],
    42: ["trabajar desde casa", "working from home"],
    203: ["unos tenis deportivos", "running sneakers"],
    52: ["(pega tu plan de negocio)", "(paste your business plan)"],
    78: ["cómo funciona el dinero", "how money works"],
  };

  // Ejemplo de tema por categoría (clave: categoría en español).
  var EXAMPLE_BY_CAT = {
    "Arte y estilos visuales": ["un gato en la playa", "a cat on the beach"],
    "Composición fotográfica": ["un retrato en la playa", "a portrait on the beach"],
    "Edición fotográfica": ["(adjunta tu foto)", "(attach your photo)"],
    "Escritura y sitios web": ["una cafetería en Vallarta", "a coffee shop in Vallarta"],
    "Escritura, edición y comunicación": ["un correo para pedir un aumento", "an email asking for a raise"],
    "Estilos y formatos de imagen": ["un perro corriendo en el parque", "a dog running in the park"],
    "Explicación, aprendizaje y memoria": ["cómo funcionan los volcanes", "how volcanoes work"],
    "Imágenes creativas": ["(adjunta tu foto)", "(attach your photo)"],
    "Investigación y análisis de datos": ["el mercado del café en México", "the coffee market in Mexico"],
    "Marca y diseño visual": ["una panadería artesanal", "an artisan bakery"],
    "Negocios y marketing": ["una tienda de ropa en línea", "an online clothing store"],
    "Negocios, ventas y marketing": ["una tienda de ropa en línea", "an online clothing store"],
    "Pensamiento visual": ["perros", "dogs"],
    "Pensamiento y utilidad": ["aprender inglés en 3 meses", "learning Spanish in 3 months"],
    "Planificación y comunicación": ["abrir un restaurante", "opening a restaurant"],
    "Productividad, decisiones y organización": ["organizar mi semana", "organizing my week"],
    "Programación y sistemas": ["(pega tu código)", "(paste your code)"],
    "Publicidad, productos y diseño": ["unos tenis deportivos", "running sneakers"],
    "Razonamiento, rigor y verificación": ["¿conviene rentar o comprar casa?", "is it better to rent or buy a home?"],
  };

  var IMAGE_CATS = [
    "Arte y estilos visuales", "Composición fotográfica", "Edición fotográfica", "Estilos y formatos de imagen",
    "Imágenes creativas", "Marca y diseño visual", "Publicidad, productos y diseño",
  ];

  // Dónde funciona cada ficha, en palabras simples.
  function worksOn(item) {
    var g = item.gs;
    if (g === "Comandos nativos de ChatGPT (escritorio)") return L("App de ChatGPT para computadora", "ChatGPT desktop app");
    if (g === "Comandos nativos de Claude Code") return L("Claude Code (para programadores)", "Claude Code (for developers)");
    if (g === "Códigos de Gemini no verificados") return L("Gemini, sin confirmar que funcione", "Gemini, not confirmed to work");
    if (item.l === "unverified") return L("Sin confirmar que funcione en alguna IA", "Not confirmed to work in any AI");
    if (IMAGE_CATS.indexOf(g) !== -1) return L("ChatGPT, Gemini o cualquier IA que haga imágenes", "ChatGPT, Gemini or any AI that makes images");
    return L("ChatGPT, Gemini, Claude, Copilot o cualquier IA de chat", "ChatGPT, Gemini, Claude, Copilot or any AI chat");
  }

  function example(item) {
    var t = EXAMPLE_BY_ID[item.i] || (item.l === "community" ? EXAMPLE_BY_CAT[item.gs] : null);
    return t ? item.c + " " + (EN ? t[1] : t[0]) : item.c;
  }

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

  // Textos fijos de la página en inglés.
  function applyStaticTexts() {
    if (!EN) return;
    document.documentElement.lang = "en";
    document.title = "Escondidillas AI · AI shortcuts catalog";
    var set = function (id, txt) { var el = document.getElementById(id); if (el) el.textContent = txt; };
    set("eyebrow", "AI shortcuts catalog");
    set("brand", "Escondidillas AI");
    set("counts", "Opening the catalog…");
    set("clear", "Clear");
    set("more", "See more");
    set("status", "Loading…");
    set("lbl-q", "Search");
    set("lbl-cat", "Category");
    $("howto").innerHTML =
      "<p class=\"howto-title\">How to use it</p>" +
      "<ol><li>Tap <b>Copy</b> on any shortcut.</li>" +
      "<li>Paste it into ChatGPT, Gemini or the AI you use.</li>" +
      "<li>Next to the shortcut, type your topic and send it.</li></ol>" +
      "<p class=\"howto-ex\">Example: <b>/infographic dogs</b> → you get a visual summary (infographic) about dogs.</p>";
    $("q").setAttribute("placeholder", "Search: explain, image, /plan…");
    $("intents").setAttribute("aria-label", "Filter by topic");
  }

  var state = { items: null, q: "", intent: "", cat: "", shown: PAGE, theme: "auto", copied: "" };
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
  function blob(item) {
    var extra = item.n.map(function (id) { return INTENT_WORDS[id] || id; }).join(" ");
    return norm([item.c, item.g, item.d, extra].join(" "));
  }
  function textMatch(item, query) {
    var nq = norm(query).trim();
    if (!nq) return true;
    var hay = item._b || (item._b = blob(item));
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
      if (state.intent && item.n.indexOf(state.intent) === -1) return false;
      if (state.cat && item.g !== state.cat) return false;
      return textMatch(item, state.q);
    });
  }

  function card(item) {
    var id = item.i;
    var star = FEATURED.indexOf(id) !== -1 ? '<p class="star xs">★ ' + L("Destacado", "Featured") + "</p>" : "";
    var h = '<article class="card" data-i="' + id + '">';
    h += star;
    h += '<div class="row center"><h2>' + esc(item.c) + "</h2>";
    h += '<button type="button" class="btn primary copy" data-copy>' + (state.copied === String(id) ? L("Copiado ✓", "Copied ✓") : L("Copiar", "Copy")) + "</button></div>";
    h += '<p class="mt2 what">' + esc(item.d) + "</p>";
    h += '<p class="mt2 s"><span class="lbl">' + L("Ejemplo:", "Example:") + "</span> <b>" + esc(example(item)) + "</b></p>";
    h += '<p class="mt2 s muted"><span class="lbl">' + L("Funciona en:", "Works on:") + "</span> " + esc(worksOn(item)) + "</p>";
    h += "</article>";
    return h;
  }

  function render() {
    chips($("intents"), INTENTS, "intent");
    var items = state.items || [];
    if (items.length) {
      $("counts").innerHTML = "<b>" + items.length + "</b> " + L("atajos para tus IA", "shortcuts for your AI tools");
    }
    var list = filtered();
    var visible = list.slice(0, state.shown);
    $("status").textContent = state.items ? visible.length + L(" de ", " of ") + list.length : $("error").innerHTML ? "" : L("Cargando…", "Loading…");
    $("cards").innerHTML = visible.map(card).join("");
    $("empty").innerHTML = state.items && list.length === 0
      ? '<div class="box"><p><b>' + L("No encontré ese atajo.", "No matching shortcut.") + '</b></p><p class="mt2 s muted">' + L("Prueba con «imagen» o «explicar».", "Try “image” or “explain”.") + "</p></div>"
      : "";
    $("more").hidden = !(state.shown < list.length);
  }

  function fillCategories() {
    var names = {};
    state.items.forEach(function (x) { names[x.g] = 1; });
    var list = Object.keys(names).sort(function (a, b) { return a.localeCompare(b, EN ? "en" : "es"); });
    $("cat").innerHTML = '<option value="">' + L("Todas las categorías", "All categories") + "</option>" +
      list.map(function (n) { return '<option value="' + esc(n) + '">' + esc(n) + "</option>"; }).join("");
    $("cat").value = list.indexOf(state.cat) !== -1 ? state.cat : "";
    state.cat = $("cat").value;
  }

  function persist() {
    store("atajos.q", state.q); store("atajos.intent", state.intent); store("atajos.cat", state.cat);
  }

  function copy(text, key) {
    try { if (navigator.vibrate) navigator.vibrate(12); } catch (e) {}
    var done = function () {
      state.copied = key;
      render();
      setTimeout(function () { if (state.copied === key) { state.copied = ""; render(); } }, 1500);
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
    state.q = state.intent = state.cat = ""; state.shown = PAGE;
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
  $("cards").addEventListener("click", function (e) {
    var b = e.target.closest("[data-copy]"); if (!b) return;
    var i = Number(b.closest("[data-i]").getAttribute("data-i"));
    var item = findItem(i); if (!item) return;
    copy(item.c, String(i));
  });

  // Inicio
  applyStaticTexts();
  state.q = load("atajos.q"); state.intent = load("atajos.intent"); state.cat = load("atajos.cat");
  state.theme = load("atajos.theme") || "auto";
  $("q").value = state.q;
  applyTheme(state.theme);
  render();

  var esLoad = EN ? fetch("catalog/index.json").then(function (r) { return r.json(); }) : null;
  fetch(EN ? "catalog/index.en.json" : "catalog/index.json")
    .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
    .then(function (data) {
      // gs = categoría en español (para ejemplos y "funciona en"), en ambos idiomas.
      return (esLoad || Promise.resolve(data)).then(function (es) {
        data.forEach(function (x, k) { x.gs = es[k].g; });
        return data;
      });
    })
    .then(function (data) {
      var rank = function (x) {
        var k = FEATURED.indexOf(x.i);
        if (k !== -1) return k;
        return x.l === "unverified" ? FEATURED.length + 1 : FEATURED.length;
      };
      state.items = data
        .map(function (x, pos) { return { x: x, pos: pos }; })
        .sort(function (a, b) { return rank(a.x) - rank(b.x) || a.pos - b.pos; })
        .map(function (o) { return o.x; });
      fillCategories();
      render();
    })
    .catch(function () {
      $("error").innerHTML = '<div class="box"><p><b>' + L("No pude cargar el catálogo. Vuelve a intentar.", "The catalog could not load. Please try again.") + '</b></p><button type="button" class="btn primary mt3" onclick="location.reload()">' + L("Reintentar", "Retry") + "</button></div>";
      $("status").textContent = "";
    });
})();
