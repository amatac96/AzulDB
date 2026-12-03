// AzulDB website: a quiet commit graph drifting behind the page (a nod to Git
// for data). Lanes of commits flow to the left; now and then a branch leaves a
// lane and merges back later, and a signal runs along the lines. Still when the
// visitor prefers reduced motion, and paused while the tab is hidden.
(function () {
  "use strict";

  var canvas = document.createElement("canvas");
  canvas.className = "bg-graph";
  canvas.setAttribute("aria-hidden", "true");
  document.body.prepend(canvas);
  var ctx = canvas.getContext("2d");
  if (!ctx) return;

  var reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var SPEED = 0.22;        // pixels per frame
  var STEP = 70;           // distance between commits
  var width = 0, height = 0, laneGap = 0;
  var lanes = [];          // y of each lane
  var items = [];          // commits and branches, in world x
  var signals = [];
  var offset = 0;          // how far the world has moved
  var nextX = 0;           // world x where the next column is generated
  var color = "37, 99, 235";

  function readColor() {
    var dark = document.documentElement.getAttribute("data-theme") === "dark" ||
      (!document.documentElement.getAttribute("data-theme") && matchMedia("(prefers-color-scheme: dark)").matches);
    color = dark ? "96, 165, 250" : "37, 99, 235";
  }

  function resize() {
    var ratio = Math.min(window.devicePixelRatio || 1, 2);
    width = window.innerWidth;
    height = window.innerHeight;
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    var count = Math.max(4, Math.round(height / 150));
    laneGap = height / count;
    lanes = [];
    for (var i = 0; i < count; i++) lanes.push(laneGap * (i + 0.5));
    // Fill the screen from scratch.
    items = [];
    offset = 0;
    nextX = -STEP;
    generate();
  }

  // Columns of commits are created ahead of the right edge as the world moves.
  var busyLanes = {};      // lane index -> world x where its branch ends
  function generate() {
    while (nextX < offset + width + STEP * 4) {
      for (var l = 0; l < lanes.length; l++) {
        if (Math.random() < 0.55) items.push({ kind: "commit", lane: l, x: nextX + (Math.random() - 0.5) * 20 });
      }
      // Sometimes a branch: leaves lane l, runs on the half-lane below, merges back.
      if (Math.random() < 0.35) {
        var lane = Math.floor(Math.random() * lanes.length);
        if (!busyLanes[lane] || busyLanes[lane] < nextX) {
          var len = STEP * (3 + Math.floor(Math.random() * 4));
          items.push({ kind: "branch", lane: lane, x: nextX, len: len, dir: Math.random() < 0.5 ? -1 : 1 });
          busyLanes[lane] = nextX + len + STEP;
        }
      }
      nextX += STEP;
    }
    // Forget what has left the screen.
    items = items.filter(function (it) { return it.x + (it.len || 0) + STEP > offset - 40; });
  }

  function draw() {
    ctx.clearRect(0, 0, width, height);
    ctx.lineWidth = 1.4;
    // Lanes.
    ctx.strokeStyle = "rgba(" + color + ", 0.07)";
    lanes.forEach(function (y) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(width, y); ctx.stroke();
    });
    // Branches.
    var curve = STEP * 0.8;
    items.forEach(function (it) {
      if (it.kind !== "branch") return;
      var x = it.x - offset, y = lanes[it.lane], y2 = y + it.dir * laneGap * 0.42;
      ctx.strokeStyle = "rgba(" + color + ", 0.10)";
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.bezierCurveTo(x + curve / 2, y, x + curve / 2, y2, x + curve, y2);
      ctx.lineTo(x + it.len - curve, y2);
      ctx.bezierCurveTo(x + it.len - curve / 2, y2, x + it.len - curve / 2, y, x + it.len, y);
      ctx.stroke();
      ctx.fillStyle = "rgba(" + color + ", 0.18)";
      for (var cx = x + curve + STEP / 2; cx < x + it.len - curve; cx += STEP) {
        ctx.beginPath(); ctx.arc(cx, y2, 2.6, 0, Math.PI * 2); ctx.fill();
      }
    });
    // Commits.
    items.forEach(function (it) {
      if (it.kind !== "commit") return;
      var x = it.x - offset;
      if (x < -10 || x > width + 10) return;
      ctx.fillStyle = "rgba(" + color + ", 0.16)";
      ctx.beginPath(); ctx.arc(x, lanes[it.lane], 3, 0, Math.PI * 2); ctx.fill();
    });
    // Signals running to the left along a lane.
    signals.forEach(function (s) {
      var grad = ctx.createLinearGradient(s.x, 0, s.x + 90, 0);
      grad.addColorStop(0, "rgba(" + color + ", 0.45)");
      grad.addColorStop(1, "rgba(" + color + ", 0)");
      ctx.strokeStyle = grad;
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(s.x, lanes[s.lane]); ctx.lineTo(s.x + 90, lanes[s.lane]); ctx.stroke();
      ctx.fillStyle = "rgba(" + color + ", 0.6)";
      ctx.beginPath(); ctx.arc(s.x, lanes[s.lane], 2.4, 0, Math.PI * 2); ctx.fill();
    });
    ctx.lineWidth = 1.4;
  }

  function step() {
    offset += SPEED;
    generate();
    if (signals.length < 3 && Math.random() < 0.012) {
      signals.push({ lane: Math.floor(Math.random() * lanes.length), x: width + 20, v: 2.2 + Math.random() * 1.5 });
    }
    for (var i = signals.length - 1; i >= 0; i--) {
      signals[i].x -= signals[i].v;
      if (signals[i].x < -120) signals.splice(i, 1);
    }
  }

  var frame = 0;
  function loop() {
    step();
    draw();
    frame = requestAnimationFrame(loop);
  }

  readColor();
  resize();
  window.addEventListener("resize", function () { resize(); if (reduced) draw(); });
  window.addEventListener("azuldb-theme", function () { readColor(); if (reduced) draw(); });
  matchMedia("(prefers-color-scheme: dark)").addEventListener("change", function () { readColor(); if (reduced) draw(); });

  if (reduced) { draw(); return; }
  document.addEventListener("visibilitychange", function () {
    cancelAnimationFrame(frame);
    if (!document.hidden) frame = requestAnimationFrame(loop);
  });
  frame = requestAnimationFrame(loop);
}());
