(function () {
  "use strict";
  var FLY_EVERY = 1.5;
  var BOUNCE_FOR = 7;
  var MAX_SWARMS = 6;
  var mode = new URLSearchParams(location.search).get("cats");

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

  function onHome() {
    var key = location.hash.slice(1);
    return typeof TABS === "undefined" || !TABS[key] || key === Object.keys(TABS)[0];
  }

  function start(images) {
    var rainbow = images[0], frames = images.slice(1), fliers = [], swarms = [];
    var canvas, ctx, now = 0, last = null, pending = 0, wait = 0;

    function view() {
      var w = document.documentElement.clientWidth, h = innerHeight;
      return { left: scrollX, top: scrollY, right: scrollX + w, bottom: scrollY + h, w: w, h: h };
    }

    function cat(list, scale, life, fadeAt, endAlpha) {
      var c = { x: 0, y: 0, vx: 0, vy: 0, angle: 0, flip: false, mass: 0, scale: scale,
                life: life, fadeAt: fadeAt, endAlpha: endAlpha, trail: [] };
      list.push(c);
      return c;
    }

    function begin() {
      if (canvas) return;
      canvas = document.createElement("canvas");
      canvas.style.cssText = "position:absolute;left:0;top:0;pointer-events:none;z-index:2147483647";
      document.body.appendChild(canvas);
      ctx = canvas.getContext("2d");
      requestAnimationFrame(frame);
    }

    function spawnSwarm() {
      var box = view(), group = [], reach = Math.min(box.w, box.h) * 0.5;
      var sun = cat(group, 1, 1.5, 0.75, 0.2);
      sun.x = box.left + box.w * (0.3 + 0.4 * Math.random());
      sun.y = box.top + box.h * (0.3 + 0.4 * Math.random());
      sun.mass = 2e17;
      var orbit = function (parent, soi) {
        var c = cat(group, parent.scale * 0.6, 1.5, 0.7, 0);
        var r = Math.sqrt(Math.random()), a = Math.random() * 2 * Math.PI;
        if (r < 0.2) r = 0.3;
        c.x = parent.x + Math.cos(a) * r * soi;
        c.y = parent.y + Math.sin(a) * r * soi;
        c.mass = parent.mass * 0.025;
        var dx = parent.x - c.x, dy = parent.y - c.y, d = Math.hypot(dx, dy);
        var v = Math.sqrt(G * (c.mass + parent.mass) / d);
        if (parent === sun) v *= 0.9 + Math.random() * 0.2;
        var s = Math.random() >= 0.3 ? 1 : -1;
        c.vx = parent.vx + s * dy / d * v;
        c.vy = parent.vy - s * dx / d * v;
        return c;
      };
      for (var p = 6 + Math.floor(Math.random() * 4); p > 0; p--) {
        var planet = orbit(sun, reach);
        for (var n = Math.floor(Math.random() * 4); n > 0; n--) orbit(planet, reach * 0.12);
      }
      group.forEach(function (c) {
        c.box = box;
        c.r = frames[0].width * 0.7 * k * c.scale / 2;
        c.x = Math.max(box.left + c.r, Math.min(box.right - c.r, c.x));
        c.y = Math.max(box.top + c.r, Math.min(box.bottom - c.r, c.y));
      });
      swarms.push(group);
      if (swarms.length > MAX_SWARMS) swarms.shift();
      begin();
    }

    function toEdge(box, x, y, dx, dy) {
      return Math.min((dx > 0 ? box.right - x : x - box.left) / Math.abs(dx),
                      (dy > 0 ? box.bottom - y : y - box.top) / Math.abs(dy));
    }

    function launch() {
      var box = view(), c = cat(fliers, 1, 1.25, 0.75, 0.2);
      var heading = Math.random() * 2 * Math.PI, dx = Math.cos(heading), dy = Math.sin(heading);
      var x = box.left + box.w * (0.2 + 0.6 * Math.random());
      var y = box.top + box.h * (0.2 + 0.6 * Math.random());
      c.r = frames[0].width * 0.7 * k / 2;
      var outer = { left: box.left - c.r, right: box.right + c.r, top: box.top - c.r, bottom: box.bottom + c.r };
      var back = toEdge(outer, x, y, -dx, -dy);
      c.x = x - dx * back; c.y = y - dy * back;
      c.dx = dx; c.dy = dy; c.turn = 1; c.box = box;
      c.speed = Math.max(box.w, box.h) / 5;
      c.age = 0; c.travelled = 0;
    }

    function fly(c, dt) {
      var b = c.box;
      c.age += dt;
      c.travelled += c.speed * dt;
      var a = c.turn * Math.PI / 4 * Math.cos(4 * Math.PI * c.travelled / b.w);
      var vx = c.dx * Math.cos(a) - c.dy * Math.sin(a);
      var vy = c.dx * Math.sin(a) + c.dy * Math.cos(a);
      if (c.age < BOUNCE_FOR) {
        if ((c.x < b.left + c.r && vx < 0) || (c.x > b.right - c.r && vx > 0)) {
          c.dx = -c.dx; c.turn = -c.turn; vx = -vx;
        }
        if ((c.y < b.top + c.r && vy < 0) || (c.y > b.bottom - c.r && vy > 0)) {
          c.dy = -c.dy; c.turn = -c.turn; vy = -vy;
        }
      }
      c.x += vx * c.speed * dt;
      c.y += vy * c.speed * dt;
      c.angle = Math.atan2(vy, vx);
      c.flip = c.dx < 0;
    }

    function alive(c) {
      var b = c.box, m = c.r + c.speed * c.life;
      return c.age < BOUNCE_FOR ||
             (c.x > b.left - m && c.x < b.right + m && c.y > b.top - m && c.y < b.bottom + m);
    }

    function physics(group) {
      group.forEach(function (a) {
        a.fx = a.fy = 0;
        group.forEach(function (b) {
          var dx = b.x - a.x, dy = b.y - a.y, r2 = dx * dx + dy * dy;
          if (a === b || !r2) return;
          var f = G * a.mass * b.mass / (r2 + 10) / Math.sqrt(r2);
          a.fx += f * dx; a.fy += f * dy;
        });
      });
      group.forEach(function (c) {
        c.vx += STEP * c.fx / c.mass; c.vy += STEP * c.fy / c.mass;
        c.x += STEP * c.vx; c.y += STEP * c.vy;
        var b = c.box, hit = false;
        if (c.x < b.left + c.r) { c.x = b.left + c.r; c.vx = Math.abs(c.vx); hit = true; }
        if (c.x > b.right - c.r) { c.x = b.right - c.r; c.vx = -Math.abs(c.vx); hit = true; }
        if (c.y < b.top + c.r) { c.y = b.top + c.r; c.vy = Math.abs(c.vy); hit = true; }
        if (c.y > b.bottom - c.r) { c.y = b.bottom - c.r; c.vy = -Math.abs(c.vy); hit = true; }
        var max = Math.max(b.w, b.h) / 4, speed = Math.hypot(c.vx, c.vy);
        if (hit && speed > max) { c.vx *= max / speed; c.vy *= max / speed; }
        c.angle = Math.atan2(c.vy, c.vx);
      });
    }

    function drawTrail(c) {
      var pts = c.trail, head = { x: c.x, y: c.y, t: now, flip: c.flip }, prev = pts[pts.length - 2];
      if (prev && Math.hypot(head.x - prev.x, head.y - prev.y) < 8) pts[pts.length - 1] = head;
      else pts.push(head);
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
        if (b.flip) ctx.scale(1, -1);
        ctx.drawImage(rainbow, Math.floor(u * (rainbow.width - 1)), 0, 1, rainbow.height, 0, -w / 2, len + 0.5, w);
        ctx.restore();
      }
    }

    function drawCat(c) {
      var img = frames[(1 + Math.floor(now / 0.07)) % frames.length], s = 0.7 * k * c.scale;
      ctx.save();
      ctx.translate(c.x, c.y);
      ctx.rotate(c.angle);
      if (c.flip) ctx.scale(1, -1);
      ctx.drawImage(img, -img.width * s / 2, -img.height * s / 2, img.width * s, img.height * s);
      ctx.restore();
    }

    function frame(t) {
      requestAnimationFrame(frame);
      var dt = last === null ? 0 : Math.min((t - last) / 1000, 0.1);
      last = t;
      canvas.hidden = !onHome();
      if (canvas.hidden) return;
      now += dt;
      var W = document.body.offsetWidth, H = document.body.offsetHeight;
      var dpr = Math.min(devicePixelRatio || 1, Math.sqrt(8e6 / (W * H)));
      if (canvas.width !== Math.round(W * dpr) || canvas.height !== Math.round(H * dpr)) {
        canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
        canvas.style.width = W + "px"; canvas.style.height = H + "px";
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, W, H);
      ctx.imageSmoothingEnabled = false;
      if (mode === "fly") {
        if ((wait -= dt) <= 0) { launch(); wait = FLY_EVERY; }
        fliers.forEach(function (c) { fly(c, dt); });
        fliers = fliers.filter(alive);
      }
      for (pending += dt; pending >= STEP; pending -= STEP) swarms.forEach(physics);
      var cats = fliers.concat.apply(fliers, swarms);
      cats.forEach(drawTrail);
      cats.forEach(drawCat);
    }

    function addButton() {
      var button = document.createElement("button"), face = new Image(), timer;
      button.type = "button";
      button.setAttribute("aria-label", "Spawn Nyan cats");
      button.style.cssText = "display:block;margin:16px auto 0;padding:8px;border:0;background:none;cursor:pointer;touch-action:manipulation;user-select:none";
      face.src = frames[0].src;
      face.alt = "";
      face.draggable = false;
      face.style.cssText = "display:block;width:140px;height:84px;image-rendering:pixelated";
      button.appendChild(face);

      button.addEventListener("pointerenter", function () {
        var n = 0;
        clearInterval(timer);
        timer = setInterval(function () { face.src = frames[++n % frames.length].src; }, 70);
      });
      button.addEventListener("pointerleave", function () {
        clearInterval(timer);
        face.src = frames[0].src;
      });
      button.addEventListener("click", spawnSwarm);

      function showOnHome() { button.style.display = onHome() ? "block" : "none"; }
      addEventListener("hashchange", showOnHome);
      showOnHome();
      (document.querySelector("main") || document.body).appendChild(button);
    }

    addButton();
    if (mode === "orbit") spawnSwarm();
    if (mode === "fly") begin();
  }
})();
