(function () {
  "use strict";
  var CHANCE = 0.1;
  var SWARM_SHARE = 0.5;
  var mode = new URLSearchParams(location.search).get("cats");
  if (mode !== "fly" && mode !== "orbit") {
    if (Math.random() >= CHANCE) return;
    mode = Math.random() < SWARM_SHARE ? "orbit" : "fly";
  }

  var G = 6.67408e-11, STEP = 0.02;
  var k = screen.height > 1440 ? 6 : screen.height >= 1080 ? 2 : 1;

  function load(name) {
    return new Promise(function (ok, fail) {
      var img = new Image();
      img.onload = function () { ok(img); };
      img.onerror = function () { fail(new Error("missing " + img.src)); };
      img.src = "cats/" + name + ".png";
    });
  }
  var names = ["rainbow2"];
  for (var i = 1; i <= 12; i++) names.push("cat-" + i);
  Promise.all(names.map(load)).then(start, function (e) { console.warn("Cats:", e.message); });

  function start(images) {
    var rainbow = images[0], frames = images.slice(1), cats = [];
    var canvas = document.createElement("canvas");
    canvas.style.cssText = "position:fixed;left:0;top:0;pointer-events:none;z-index:2147483647";
    document.body.appendChild(canvas);
    var ctx = canvas.getContext("2d");
    var W = innerWidth, H = innerHeight, now = 0, last = null, pending = 0, update;

    function cat(scale, life, fadeAt, endAlpha) {
      var c = { x: 0, y: 0, vx: 0, vy: 0, angle: 0, mass: 0, scale: scale,
                life: life, fadeAt: fadeAt, endAlpha: endAlpha, trail: [] };
      cats.push(c);
      return c;
    }

    if (mode === "fly") {
      var m = cat(1, 1.25, 0.75, 0.2);
      var travelled = 0, total = Math.floor(W / 5 * 1.5) + 150, base = Math.floor(0.2 * H);
      update = function (dt) {
        travelled += W / 5 * dt;
        if (travelled > W + total) { travelled = -frames[0].width; m.trail.length = 0; }
        var p = 2 * Math.PI * travelled / (W * 0.5);
        m.x = travelled;
        m.y = base + Math.sin(p) * frames[0].height * 2;
        m.angle = Math.cos(p) * Math.PI / 4;
      };
    } else {
      var sun = cat(1, 1.5, 0.75, 0.2);
      sun.x = W / 2; sun.y = H / 2; sun.mass = 2e17;
      var orbit = function (parent, soi) {
        var c = cat(parent.scale * 0.6, 1.5, 0.7, 0);
        var r = Math.sqrt(Math.random()), a = Math.random() * 2 * Math.PI;
        if (r < 0.2) r = 0.3;
        c.x = parent.x + Math.cos(a) * r * soi;
        c.y = parent.y + Math.sin(a) * r * soi;
        c.mass = parent.mass * 0.025;
        var dx = parent.x - c.x, dy = parent.y - c.y, d = Math.hypot(dx, dy);
        var v = Math.sqrt(G * (c.mass + parent.mass) / d);
        if (parent === sun) v *= 0.9 + Math.random() * 0.2;
        var s = Math.random() >= 0.3 ? -1 : 1;
        c.vx = parent.vx + s * dy / d * v;
        c.vy = parent.vy - s * dx / d * v;
        return c;
      };
      for (var p = 6 + Math.floor(Math.random() * 4); p > 0; p--) {
        var planet = orbit(sun, H * 0.5);
        for (var n = Math.floor(Math.random() * 4); n > 0; n--) orbit(planet, H * 0.06);
      }
      update = function (dt) {
        for (pending += dt; pending >= STEP; pending -= STEP) physics();
      };
    }

    function physics() {
      cats.forEach(function (a) {
        a.fx = a.fy = 0;
        cats.forEach(function (b) {
          var dx = b.x - a.x, dy = b.y - a.y, r2 = dx * dx + dy * dy;
          if (a === b || !r2) return;
          var f = G * a.mass * b.mass / (r2 + 10) / Math.sqrt(r2);
          a.fx += f * dx; a.fy += f * dy;
        });
      });
      cats.forEach(function (c) {
        c.vx += STEP * c.fx / c.mass; c.vy += STEP * c.fy / c.mass;
        c.x += STEP * c.vx; c.y += STEP * c.vy;
        c.angle = Math.atan2(c.vy, c.vx);
      });
    }

    function drawTrail(c) {
      var pts = c.trail;
      pts.push({ x: c.x, y: H - c.y, t: now });
      while (pts.length && now - pts[0].t > c.life) pts.shift();
      var width = 0.6 * k * rainbow.height * c.scale;
      for (var i = 1; i < pts.length; i++) {
        var a = pts[i - 1], b = pts[i], len = Math.hypot(b.x - a.x, b.y - a.y);
        if (len < 0.01) continue;
        var u = (now - b.t) / c.life;
        var w = width * (u < 0.7 ? 1 : 1 - (u - 0.7) / 3);
        ctx.save();
        ctx.globalAlpha = u < c.fadeAt ? 1 : 1 - (1 - c.endAlpha) * (u - c.fadeAt) / (1 - c.fadeAt);
        ctx.translate(a.x, a.y);
        ctx.rotate(Math.atan2(b.y - a.y, b.x - a.x));
        ctx.drawImage(rainbow, Math.floor(u * (rainbow.width - 1)), 0, 1, rainbow.height, 0, -w / 2, len + 0.5, w);
        ctx.restore();
      }
    }

    function drawCat(c) {
      var img = frames[(1 + Math.floor(now / 0.07)) % frames.length], s = 0.7 * k * c.scale;
      ctx.save();
      ctx.translate(c.x, H - c.y);
      ctx.rotate(-c.angle);
      ctx.drawImage(img, -img.width * s / 2, -img.height * s / 2, img.width * s, img.height * s);
      ctx.restore();
    }

    function frame(t) {
      requestAnimationFrame(frame);
      var dt = last === null ? 0 : Math.min((t - last) / 1000, 0.1);
      last = t;
      var key = location.hash.slice(1);
      canvas.hidden = typeof TABS !== "undefined" && !!TABS[key] && key !== Object.keys(TABS)[0];
      if (canvas.hidden) return;
      W = innerWidth; H = innerHeight; now += dt;
      var dpr = devicePixelRatio || 1;
      if (canvas.width !== Math.round(W * dpr) || canvas.height !== Math.round(H * dpr)) {
        canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
        canvas.style.width = W + "px"; canvas.style.height = H + "px";
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, W, H);
      ctx.imageSmoothingEnabled = false;
      update(dt);
      cats.forEach(drawTrail);
      cats.forEach(drawCat);
    }
    requestAnimationFrame(frame);
  }
})();
