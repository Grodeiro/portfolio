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

    var particles = [];
    var PARTICLE_COUNT = 55;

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
          x: Math.random() * w,
          y: Math.random() * h,
          r: Math.random() * 1.8 + 0.4,
          vx: (Math.random() - 0.5) * 0.15,
          vy: (Math.random() - 0.5) * 0.15,
          a: Math.random() * 0.35 + 0.08,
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

    function drawGrid(parallaxX, parallaxY) {
      var spacing = 48;
      var skewX = (parallaxX - 0.5) * 24;
      var skewY = (parallaxY - 0.5) * 24;
      ctx.save();
      ctx.strokeStyle = "rgba(34, 211, 238, 0.06)";
      ctx.lineWidth = 1;
      var offsetX = skewX + (Date.now() * 0.008) % spacing;
      var offsetY = skewY + (Date.now() * 0.005) % spacing;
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

    function tick() {
      mx += (targetMx - mx) * 0.04;
      my += (targetMy - my) * 0.04;

      ctx.clearRect(0, 0, w, h);

      var gx = mx * 40 - 20;
      var gy = my * 40 - 20;
      drawGrid(mx, my);

      for (var i = 0; i < particles.length; i++) {
        var p = particles[i];
        p.x += p.vx + gx * 0.002;
        p.y += p.vy + gy * 0.002;
        if (p.x < -10) p.x = w + 10;
        if (p.x > w + 10) p.x = -10;
        if (p.y < -10) p.y = h + 10;
        if (p.y > h + 10) p.y = -10;

        var grad = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r * 8);
        grad.addColorStop(0, "rgba(34, 211, 238, " + p.a + ")");
        grad.addColorStop(1, "rgba(34, 211, 238, 0)");
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r * 8, 0, Math.PI * 2);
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
