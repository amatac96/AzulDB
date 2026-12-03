// AzulDB website: language and theme, scroll reveals, and Azul the mascot.
(function () {
  "use strict";

  var root = document.documentElement;
  var reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var lang = function () { return root.getAttribute("data-lang"); };

  // Language and theme.
  document.getElementById("lang-btn").addEventListener("click", function () {
    var next = lang() === "es" ? "en" : "es";
    root.setAttribute("data-lang", next);
    root.lang = next;
    localStorage.setItem("azuldb-lang", next);
  });
  document.getElementById("theme-btn").addEventListener("click", function () {
    var dark = root.getAttribute("data-theme") === "dark" ||
      (!root.getAttribute("data-theme") && matchMedia("(prefers-color-scheme: dark)").matches);
    var next = dark ? "light" : "dark";
    root.setAttribute("data-theme", next);
    localStorage.setItem("azuldb-theme", next);
    window.dispatchEvent(new Event("azuldb-theme"));
  });

  // The bar under the navigation gets a shadow once the page scrolls.
  var nav = document.querySelector(".nav");
  window.addEventListener("scroll", function () {
    nav.classList.toggle("scrolled", window.scrollY > 8);
  }, { passive: true });

  // Elements slide in once, as they scroll into view.
  if ("IntersectionObserver" in window && !reduced) {
    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        entry.target.classList.add("visible");
        observer.unobserve(entry.target);
      });
    }, { threshold: 0.15 });
    var groups = new Map();
    document.querySelectorAll(".reveal").forEach(function (el) {
      // Stagger siblings that share a parent.
      var n = groups.get(el.parentNode) || 0;
      groups.set(el.parentNode, n + 1);
      el.style.setProperty("--rd", (n % 6) * 70 + "ms");
      observer.observe(el);
    });
    root.classList.add("reveal-ready");
  }

  // The editor: lines appear one by one, then the result of azul_diff.
  var win = document.querySelector(".window");
  var lines = win.querySelectorAll(".ln");
  if (reduced) {
    win.classList.add("typed-done");
  } else {
    lines.forEach(function (line, i) { line.style.setProperty("--ld", 700 + i * 260 + "ms"); });
    setTimeout(function () { win.classList.add("typed-done"); }, 700 + lines.length * 260 + 350);
  }

  // Azul: assembles on load, blinks, moves the ears; a click makes it jump.
  var mascot = document.getElementById("mascot");
  var bubble = document.getElementById("bubble");
  var lines_es = ["¡Guau!", "azul_commit('guau');", "¿Un hueso? SELECT * FROM premios;", "Sin pérdida de datos. Lo prometo.", "Tus datos, versionados."];
  var lines_en = ["Woof!", "azul_commit('woof');", "A bone? SELECT * FROM treats;", "No data lost. I promise.", "Your data, versioned."];
  var said = 0;
  var bubbleTimer = 0;

  function say(text) {
    bubble.textContent = text;
    bubble.hidden = false;
    bubble.classList.remove("pop");
    void bubble.offsetWidth;
    bubble.classList.add("pop");
    clearTimeout(bubbleTimer);
    bubbleTimer = setTimeout(function () { bubble.hidden = true; }, 2200);
  }

  mascot.addEventListener("click", function () {
    var list = lang() === "es" ? lines_es : lines_en;
    say(list[said++ % list.length]);
    if (reduced) return;
    mascot.classList.remove("jump");
    void mascot.offsetWidth;
    mascot.classList.add("jump");
  });

  // The pupils follow the pointer a little.
  if (!reduced) {
    var eyes = mascot.querySelector(".m-look");
    window.addEventListener("pointermove", function (e) {
      var r = mascot.getBoundingClientRect();
      var dx = e.clientX - (r.left + r.width / 2);
      var dy = e.clientY - (r.top + r.height / 2);
      var len = Math.hypot(dx, dy) || 1;
      var k = Math.min(1, len / 400) * 3;
      eyes.style.transform = "translate(" + (dx / len * k).toFixed(2) + "px," + (dy / len * k).toFixed(2) + "px)";
    }, { passive: true });
  }
}());

// Discord has no public link by username: the button copies it.
(function () {
  var btn = document.getElementById("discord-btn");
  if (!btn) return;
  btn.addEventListener("click", function () {
    var done = function () {
      btn.classList.add("copied");
      setTimeout(function () { btn.classList.remove("copied"); }, 1800);
    };
    if (navigator.clipboard) navigator.clipboard.writeText(btn.dataset.user).then(done, done);
    else done();
  });
}());
