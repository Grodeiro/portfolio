(function () {
  "use strict";

  function initBackground() {
    var canvas = document.getElementById("bg-canvas");
    if (!canvas || !canvas.getContext) return;

    var ctx = canvas.getContext("2d");
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var w = 0;
    var h = 0;
    var mx = 0.5;
    var my = 0.5;
    var targetMx = 0.5;
    var targetMy = 0.5;
    var lastTime = 0;

    var particles = [];
    var PARTICLE_COUNT = 55;
    var PARTICLE_MARGIN = 120;

    function resize() {
      w = window.innerWidth;
      h = window.innerHeight;
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
      canvas.style.width = w + "px";
      canvas.style.height = h + "px";
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    function seedParticles() {
      particles.length = 0;
      for (var i = 0; i < PARTICLE_COUNT; i++) {
        particles.push({
          x: Math.random() * (w + PARTICLE_MARGIN * 2) - PARTICLE_MARGIN,
          y: Math.random() * (h + PARTICLE_MARGIN * 2) - PARTICLE_MARGIN,
          r: Math.random() * 1.8 + 0.4,
          vx: (Math.random() - 0.5) * 0.08,
          vy: (Math.random() - 0.5) * 0.08,
          a: Math.random() * 0.35 + 0.08,
          sway: Math.random() * Math.PI * 2,
          swaySpeed: Math.random() * 0.0007 + 0.00025,
          swayAmount: Math.random() * 18 + 10,
        });
      }
    }

    function onMove(e) {
      targetMx = e.clientX / w;
      targetMy = e.clientY / h;
    }

    function onLeave() {
      targetMx = 0.5;
      targetMy = 0.5;
    }

    function drawGrid(parallaxX, parallaxY, now) {
      var spacing = 48;
      var skewX = (parallaxX - 0.5) * 32;
      var skewY = (parallaxY - 0.5) * 32;
      var driftX = Math.sin(now * 0.00018) * 14;
      var driftY = Math.cos(now * 0.00014) * 12;
      ctx.save();
      ctx.strokeStyle = "rgba(34, 211, 238, 0.06)";
      ctx.lineWidth = 1;
      var offsetX = skewX + driftX;
      var offsetY = skewY + driftY;
      for (var x = -spacing; x < w + spacing; x += spacing) {
        ctx.beginPath();
        ctx.moveTo(x + offsetX * 0.3, 0);
        ctx.lineTo(x + offsetX, h);
        ctx.stroke();
      }
      for (var y = -spacing; y < h + spacing; y += spacing) {
        ctx.beginPath();
        ctx.moveTo(0, y + offsetY * 0.3);
        ctx.lineTo(w, y + offsetY);
        ctx.stroke();
      }
      ctx.strokeStyle = "rgba(139, 92, 246, 0.05)";
      for (var gx = -spacing; gx < w + spacing; gx += spacing * 2) {
        ctx.beginPath();
        ctx.moveTo(gx + skewX, 0);
        ctx.lineTo(gx + skewX * 1.2, h);
        ctx.stroke();
      }
      ctx.restore();
    }

    function edgeFade(x, y) {
      var left = Math.min(1, Math.max(0, (x + PARTICLE_MARGIN) / PARTICLE_MARGIN));
      var right = Math.min(1, Math.max(0, (w + PARTICLE_MARGIN - x) / PARTICLE_MARGIN));
      var top = Math.min(1, Math.max(0, (y + PARTICLE_MARGIN) / PARTICLE_MARGIN));
      var bottom = Math.min(1, Math.max(0, (h + PARTICLE_MARGIN - y) / PARTICLE_MARGIN));
      return Math.min(left, right, top, bottom);
    }

    function respawnParticle(p) {
      var side = Math.floor(Math.random() * 4);
      if (side === 0) {
        p.x = -PARTICLE_MARGIN;
        p.y = Math.random() * (h + PARTICLE_MARGIN * 2) - PARTICLE_MARGIN;
      } else if (side === 1) {
        p.x = w + PARTICLE_MARGIN;
        p.y = Math.random() * (h + PARTICLE_MARGIN * 2) - PARTICLE_MARGIN;
      } else if (side === 2) {
        p.x = Math.random() * (w + PARTICLE_MARGIN * 2) - PARTICLE_MARGIN;
        p.y = -PARTICLE_MARGIN;
      } else {
        p.x = Math.random() * (w + PARTICLE_MARGIN * 2) - PARTICLE_MARGIN;
        p.y = h + PARTICLE_MARGIN;
      }
      p.sway = Math.random() * Math.PI * 2;
    }

    function tick(now) {
      if (!lastTime) lastTime = now;
      var dt = Math.min((now - lastTime) / 16.6667, 2);
      lastTime = now;

      mx += (targetMx - mx) * 0.04;
      my += (targetMy - my) * 0.04;

      ctx.clearRect(0, 0, w, h);

      var gx = mx * 54 - 27;
      var gy = my * 54 - 27;
      drawGrid(mx, my, now);

      for (var i = 0; i < particles.length; i++) {
        var p = particles[i];
        var swayX = Math.sin(now * p.swaySpeed + p.sway) * p.swayAmount;
        var swayY = Math.cos(now * p.swaySpeed * 0.85 + p.sway) * p.swayAmount * 0.45;
        p.x += (p.vx + gx * 0.0017) * dt;
        p.y += (p.vy + gy * 0.0017) * dt;

        if (
          p.x < -PARTICLE_MARGIN * 1.35 ||
          p.x > w + PARTICLE_MARGIN * 1.35 ||
          p.y < -PARTICLE_MARGIN * 1.35 ||
          p.y > h + PARTICLE_MARGIN * 1.35
        ) {
          respawnParticle(p);
        }

        var drawX = p.x + swayX;
        var drawY = p.y + swayY;
        var alpha = p.a * edgeFade(drawX, drawY);
        if (alpha <= 0.01) continue;

        var grad = ctx.createRadialGradient(drawX, drawY, 0, drawX, drawY, p.r * 8);
        grad.addColorStop(0, "rgba(34, 211, 238, " + alpha + ")");
        grad.addColorStop(1, "rgba(34, 211, 238, 0)");
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(drawX, drawY, p.r * 8, 0, Math.PI * 2);
        ctx.fill();
      }

      requestAnimationFrame(tick);
    }

    resize();
    seedParticles();
    window.addEventListener("resize", function () {
      resize();
      seedParticles();
    });
    window.addEventListener("mousemove", onMove);
    document.body.addEventListener("mouseleave", onLeave);
    requestAnimationFrame(tick);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initBackground);
  } else {
    initBackground();
  }
})();
