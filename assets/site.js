/* Keep the download buttons pointing at whatever is actually published.
 *
 * The per-platform manifests in corylus-releases carry the live version; the
 * installer filenames follow from it. The HTML ships a working fallback link,
 * so the page is correct with JavaScript disabled and merely becomes current
 * with it enabled. */
(function () {
  "use strict";
  var RAW = "https://raw.githubusercontent.com/LudoBermejoES/corylus-releases/main";
  var TARGETS = [
    // The beta's manifest is the one called "experimental": installed copies read that name.
    { id: "dl-mac", beta: "dl-mac-beta", manifest: "latest-darwin-aarch64.json", betaManifest: "latest-experimental-darwin-aarch64.json", file: function (v) { return "Corylus_" + v + "_aarch64.dmg"; } },
    { id: "dl-win", beta: "dl-win-beta", manifest: "latest-windows-x86_64.json", betaManifest: "latest-experimental-windows-x86_64.json", file: function (v) { return "Corylus_" + v + "_x64-setup.exe"; } }
  ];

  function plain(m) { return !!m && typeof m.version === "string" && /^\d+\.\d+\.\d+$/.test(m.version); }
  function beta(m) { return !!m && typeof m.version === "string" && /^\d+\.\d+\.\d+(-beta\.\d+)?$/.test(m.version); }
  // Compares X.Y.Z only: 2.0.0-beta.4 is not newer than 2.0.0.
  function newer(a, b) {
    var x = a.split("-")[0].split(".").map(Number), y = b.split("-")[0].split(".").map(Number);
    for (var i = 0; i < 3; i++) if (x[i] !== y[i]) return x[i] > y[i];
    return false;
  }
  function get(name) {
    return fetch(RAW + "/" + name, { cache: "no-cache" })
      .then(function (r) { return r.ok ? r.json() : Promise.reject(r.status); });
  }

  TARGETS.forEach(function (t) {
    var el = document.getElementById(t.id);
    if (!el) return;
    var stable = get(t.manifest);
    // The beta link shows only when that build is X.Y.Z or X.Y.Z-beta.N and ahead
    // of stable; an error or a missing manifest leaves it hidden.
    var link = document.getElementById(t.beta), box = document.getElementById("dl-beta");
    if (link && box) {
      Promise.all([stable, get(t.betaManifest)]).then(function (r) {
        if (!plain(r[0]) || !beta(r[1]) || !newer(r[1].version, r[0].version)) return;
        link.href = RAW + "/" + t.file(r[1].version);
        link.textContent = link.getAttribute("data-platform") + ": " +
          link.getAttribute("data-label").replace("{version}", r[1].version);
        link.hidden = false;
        box.hidden = false;
      }).catch(function () { /* stays hidden */ });
    }
    stable
      .then(function (m) {
        if (!plain(m)) return;
        el.href = RAW + "/" + t.file(m.version);
        var ver = el.querySelector(".ver");
        if (ver) ver.textContent = ver.getAttribute("data-ver-label") + " " + m.version;
      })
      .catch(function () { /* the fallback link in the HTML stands */ });
  });
})();

/* Lightbox: a screenshot opens large over the page. Each one is already a link
 * to the full image, so without JavaScript (or with a modifier key) the browser
 * just opens it; <dialog> gives Escape, focus handling and a backdrop for free. */
(function () {
  "use strict";
  if (typeof HTMLDialogElement !== "function") return;
  var es = document.documentElement.lang === "es";
  var dlg = document.createElement("dialog");
  dlg.className = "lightbox";
  dlg.innerHTML =
    '<button type="button" class="lightbox-close" aria-label="' + (es ? "Cerrar" : "Close") + '">✕</button>' +
    '<figure><img alt=""><figcaption></figcaption></figure>';
  document.body.appendChild(dlg);
  var img = dlg.querySelector("img"), cap = dlg.querySelector("figcaption");

  document.addEventListener("click", function (e) {
    var a = e.target.closest && e.target.closest("a.zoom");
    if (!a || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    var thumb = a.querySelector("img");
    img.src = a.getAttribute("href");
    img.alt = thumb ? thumb.alt : "";
    cap.textContent = img.alt;
    dlg.showModal();
  });
  // Any click closes it: on the image, the backdrop or the button.
  dlg.addEventListener("click", function () { dlg.close(); });
  dlg.addEventListener("close", function () { img.removeAttribute("src"); });
})();

/* Click-to-play videos. Until a poster is clicked the page makes no request to
 * YouTube: the poster is a local image inside a plain link to the video. A plain
 * left click, or Space (links only answer Enter), swaps it for a youtube-nocookie
 * player. With a modifier key, or without JavaScript, the link opens YouTube. */
(function () {
  "use strict";
  function play(a) {
    var frame = a.parentNode, id = frame.getAttribute("data-video");
    if (!/^[\w-]{11}$/.test(id)) return;
    var f = document.createElement("iframe");
    f.src = "https://www.youtube-nocookie.com/embed/" + id + "?autoplay=1&rel=0&playsinline=1";
    f.title = frame.getAttribute("data-title") || "";
    f.allow = "autoplay; encrypted-media; picture-in-picture; fullscreen";
    f.allowFullscreen = true;
    f.referrerPolicy = "strict-origin-when-cross-origin";
    frame.replaceChild(f, a);
    f.focus();
  }
  document.addEventListener("click", function (e) {
    var a = e.target.closest && e.target.closest("a.video-play");
    if (!a || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    play(a);
  });
  document.addEventListener("keydown", function (e) {
    var a = e.target.closest && e.target.closest("a.video-play");
    if (a && e.key === " " && !e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) {
      e.preventDefault();
      play(a);
    }
  });
})();
