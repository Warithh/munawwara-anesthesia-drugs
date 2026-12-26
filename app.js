/* Index on one side, one drug page on the other. The address (#fentanyl) names the open drug. */
(function () {
  "use strict";
  var $ = function (id) { return document.getElementById(id); };
  var q = $("q"), list = $("list"), page = $("page"), count = $("count"), desk = $("desk"), root = document.documentElement;
  var HOME = document.title;
  var wide = window.matchMedia("(min-width: 900px)");

  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function slug(name) { return name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, ""); }
  var bySlug = {};
  D.forEach(function (d) { bySlug[slug(d[0])] = d; });

  function term() { return q.value.trim().toLowerCase(); }
  function marked(text) {
    var s = term(), raw = String(text || "");
    if (s.length < 2) return esc(raw);
    var low = raw.toLowerCase(), out = "", at = 0, hit;
    while ((hit = low.indexOf(s, at)) >= 0) {
      out += esc(raw.slice(at, hit)) + "<mark>" + esc(raw.slice(hit, hit + s.length)) + "</mark>";
      at = hit + s.length;
    }
    return out + esc(raw.slice(at));
  }

  /* Index */
  function matches(d, s) {
    if (!s) return "name";
    if (d[0].toLowerCase().indexOf(s) >= 0) return "name";
    var text = [d.slice(3).join(" "), DOSE[d[0]], C[d[1]].title, C[d[1]].ar].join(" ").toLowerCase();
    return text.indexOf(s) >= 0 ? "text" : "";
  }
  function drawList() {
    var s = term(), total = 0, open = current();
    function item(d, note) {
      return '<li><a href="#' + slug(d[0]) + '"' + (d === open ? ' aria-current="page"' : "") + '><span dir="ltr" lang="en">' +
        marked(d[0]) + "</span>" + (note ? "<small>" + note + "</small>" : "") + "</a></li>";
    }
    /* A drug found by its name comes before the drugs that only mention it. */
    var named = s ? D.filter(function (d) { return matches(d, s) === "name"; }) : [];
    total = named.length;
    var html = named.length ? "<section><h2><span>الاسم</span></h2><ul>" + named.map(function (d) { return item(d, esc(C[d[1]].ar)); }).join("") + "</ul></section>" : "";
    html += Object.keys(C).map(function (k) {
      var rows = D.filter(function (d) { return String(d[1]) === k && named.indexOf(d) < 0 && matches(d, s); }).map(function (d) {
        total++;
        return item(d, s ? "في الشرح" : "");
      }).join("");
      return rows ? '<section><h2 id="ch-' + k + '"><b>' + k + "</b><span>" + marked(C[k].ar) + '<small dir="ltr" lang="en">' +
        marked(C[k].title) + "</small></span></h2><ul>" + rows + "</ul></section>" : "";
    }).join("");
    list.innerHTML = html || '<p class="none">لا نتيجة لهذا البحث. جرّب الاسم العلمي بالإنجليزية.</p>';
    count.textContent = s ? total + " من " + D.length + " دواءً" : D.length + " دواءً في " + Object.keys(C).length + " فصول";
  }

  /* Page */
  function section(en, ar, text, extra) {
    return '<section class="' + (extra || "") + '"><h2>' + esc(en) + (ar ? ' <span dir="rtl" lang="ar">' + esc(ar) + "</span>" : "") +
      '</h2><button type="button" class="copy" data-copy="section" aria-label="نسخ قسم ' + esc(ar || en) + '">نسخ</button><p>' + marked(text).replace(/([a-z]{5,}\/)(?=[a-z]{5,})/gi, "$1<wbr>") + "</p></section>";
  }
  function step(d, label, side) {
    return d ? '<a href="#' + slug(d[0]) + '" class="' + side + '"><span dir="rtl" lang="ar">' + label + "</span>" + esc(d[0]) + "</a>" : "<span></span>";
  }
  function drawDrug(d) {
    var i = D.indexOf(d), ch = C[d[1]];
    page.innerHTML = '<a class="back" href="#">كل الأدوية</a><article dir="ltr" lang="en">' +
      '<header><p class="where"><span>Chapter ' + d[1] + ", " + esc(ch.title) + '</span><span dir="rtl" lang="ar">' + esc(ch.ar) + "</span></p><h1>" + esc(d[0]) +
      '</h1><button type="button" class="copy whole" data-copy="all">نسخ الموضوع كاملاً</button></header>' +
      '<div class="cols"><div class="dose">' + section("Dosage", "الجرعة", DOSE[d[0]] || "—") + '</div><div class="text">' +
      section("Mechanism", "الآلية", d[3]) + section("Clinical use", "الاستخدام", d[4]) + section("Cautions", "التأثيرات والتحذيرات", d[5], "caution") +
      (d[6] || []).map(function (e) { return section(e[0], "", e[1]); }).join("") + "</div></div>" +
      '<nav class="steps" aria-label="دواء آخر">' + step(D[i - 1], "السابق", "prev") + step(D[i + 1], "التالي", "next") + "</nav></article>";
    document.title = d[0] + " | " + HOME;
  }
  function drawHome() {
    page.innerHTML = '<div class="home"><h1>مرجع أدوية التخدير والعناية الحرجة</h1><p class="lead">اختر دواءً من الفهرس، أو ابدأ من فصل.</p><ol>' +
      Object.keys(C).map(function (k) {
        var own = D.filter(function (d) { return String(d[1]) === k; });
        return '<li><button type="button" data-chapter="' + k + '"><b>' + k + "</b><span><strong>" + esc(C[k].ar) + '</strong><span dir="ltr" lang="en">' + esc(C[k].title) +
          "</span></span><em>" + own.length + "</em></button></li>";
      }).join("") + "</ol></div>";
    document.title = HOME;
  }

  function current() {
    var key = "";
    try { key = decodeURIComponent(location.hash.slice(1)); } catch (e) {}
    return bySlug[key] || null;
  }
  var lastScroll = 0;
  function route(first) {
    if (location.hash === "#maker" || location.hash === "#q") return;
    var d = current(), was = desk.classList.contains("reading");
    if (d && !was) lastScroll = window.scrollY;
    desk.classList.toggle("reading", !!d);
    if (d) drawDrug(d); else drawHome();
    drawList();
    if (!wide.matches) window.scrollTo(0, d ? 0 : lastScroll);
    else if (d) {
      window.scrollTo(0, 0);
      var on = list.querySelector("[aria-current]");
      if (on) {
        var a = on.getBoundingClientRect(), b = list.getBoundingClientRect();
        if (a.top < b.top + 60 || a.bottom > b.bottom) list.scrollTop += a.top - b.top - b.height / 3;
      }
    }
    if (d && first !== true) page.focus({ preventScroll: true });
  }

  /* Copy */
  var timer;
  function say(msg) {
    var box = $("toast");
    box.textContent = msg; box.classList.add("show");
    clearTimeout(timer); timer = setTimeout(function () { box.classList.remove("show"); }, 1600);
  }
  function copy(text) {
    function old() {
      var ta = document.createElement("textarea"), done = false;
      ta.value = text; ta.style.cssText = "position:fixed;top:0;opacity:0";
      document.body.appendChild(ta); ta.select();
      try { done = document.execCommand("copy"); } catch (e) {}
      ta.remove(); say(done ? "تم النسخ" : "تعذّر النسخ. حدّد النص وانسخه يدوياً.");
    }
    if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(text).then(function () { say("تم النسخ"); }, old);
    else old();
  }
  function plain(d) {
    var out = [d[0], "الفصل " + d[1] + "، " + C[d[1]].ar + " / " + C[d[1]].title, "", "الآلية: " + d[3], "", "الاستخدام: " + d[4], "",
      "Dosage: " + (DOSE[d[0]] || "—"), "", "التأثيرات والتحذيرات: " + d[5]];
    (d[6] || []).forEach(function (e) { out.push("", e[0] + ": " + e[1]); });
    out.push("", "د. منوّرة محمد جواد");
    return out.join("\n");
  }

  page.addEventListener("click", function (e) {
    var b = e.target.closest("[data-copy]");
    if (b) { copy(b.dataset.copy === "all" ? plain(current()) : b.parentNode.querySelector("p").textContent); return; }
    var ch = e.target.closest("[data-chapter]");
    if (!ch) return;
    if (q.value) { q.value = ""; drawList(); }
    var head = $("ch-" + ch.dataset.chapter);
    if (wide.matches) list.scrollTop = head.parentNode.offsetTop - list.offsetTop;
    else head.scrollIntoView();
    head.parentNode.querySelector("a").focus({ preventScroll: true });
  });
  q.addEventListener("input", function () {
    drawList();
    list.scrollTop = 0;
    if (!wide.matches && window.scrollY > desk.offsetTop) window.scrollTo(0, desk.offsetTop);
    var d = current();
    if (d) drawDrug(d);
  });
  q.addEventListener("keydown", function (e) {
    if (e.key !== "Enter") return;
    var first = list.querySelector("a");
    if (first) { location.hash = first.getAttribute("href"); q.blur(); }
  });
  document.addEventListener("keydown", function (e) {
    if (e.key === "/" && !/^(INPUT|TEXTAREA)$/.test(document.activeElement.tagName)) { e.preventDefault(); q.focus(); }
  });

  var theme = $("theme"), dark = window.matchMedia("(prefers-color-scheme: dark)");
  function isDark() { return root.dataset.theme ? root.dataset.theme === "dark" : dark.matches; }
  function showTheme() { theme.setAttribute("aria-pressed", String(isDark())); }
  theme.addEventListener("click", function () {
    root.dataset.theme = isDark() ? "light" : "dark";
    try { localStorage.setItem("drugs-theme", root.dataset.theme); } catch (e) {}
    showTheme();
  });
  showTheme();

  window.addEventListener("hashchange", route);
  route(true);
})();
