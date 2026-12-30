(function () {
  "use strict";

  /* ---- Simulador de puntaje: misma cuenta que roundScore() y multOf() de lib/core.dart ---- */
  var $ = function (id) { return document.getElementById(id); };
  var real = $("sim-real"), guess = $("sim-guess"), streak = $("sim-streak");

  function fmt(n) { return Math.round(n).toLocaleString("es-AR"); }

  function calc() {
    var r = parseFloat(real.value), g = parseFloat(guess.value);
    if (!(r > 0) || !(g > 0)) {
      ["o-err", "o-base", "o-bonus", "o-total"].forEach(function (id) { $(id).textContent = "–"; });
      return;
    }
    var base = Math.round(1000 * Math.exp(-2.2 * Math.abs(Math.log(g / r))));
    var rel = g / r - 1;
    var bonus = Math.abs(rel) <= 0.03 + 1e-9 ? 200 : 0;
    var mult = 1 + 0.1 * Math.min(parseInt(streak.value, 10) || 0, 5);
    $("o-err").textContent = (Math.abs(rel) * 100).toLocaleString("es-AR", { maximumFractionDigits: 1 }) + " %";
    $("o-base").textContent = fmt(base);
    $("o-bonus").textContent = bonus ? "+" + bonus : "0";
    $("o-total").textContent = fmt((base + bonus) * mult);
  }
  if (real && guess && streak) {
    [real, guess, streak].forEach(function (el) { el.addEventListener("input", calc); });
    calc();
  }

  /* ---- Última versión publicada. Si falla, los botones siguen apuntando a /releases/latest/download/. ---- */
  var meta = $("dl-meta");
  if (!meta || !window.fetch) return;
  fetch("https://api.github.com/repos/B3njaminGC/Pegale-al-Precio/releases/latest", { headers: { Accept: "application/vnd.github+json" } })
    .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
    .then(function (rel) {
      var apk = (rel.assets || []).filter(function (a) { return /\.apk$/i.test(a.name); })[0];
      if (!apk) return;
      ["dl", "dl2"].forEach(function (id) { var a = $(id); if (a) a.href = apk.browser_download_url; });
      var fecha = rel.published_at ? " · " + new Date(rel.published_at).toLocaleDateString("es-AR", {
        day: "numeric", month: "short", year: "numeric", timeZone: "America/Argentina/Buenos_Aires" }) : "";
      meta.textContent = "Última versión: " + rel.tag_name + " · " + Math.round(apk.size / 1e6) + " MB" + fecha;
    })
    .catch(function () { /* se queda el texto por defecto */ });
})();
