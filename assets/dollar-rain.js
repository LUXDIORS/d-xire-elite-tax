/* Falling money bills on page open: once per visit, about 9 seconds, skipped for reduced-motion users.
   Bills are drawn on a canvas and tumble, flutter and sway like paper. */
(function () {
  try {
    if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (sessionStorage.getItem("dxireDollarRain:" + location.pathname)) return;
    sessionStorage.setItem("dxireDollarRain:" + location.pathname, "1");
  } catch (e) {}

  // Draw one stylized bill (front and back) to an offscreen canvas.
  function makeBill(w, h, back) {
    var c = document.createElement("canvas");
    c.width = w; c.height = h;
    var g = c.getContext("2d");
    var paper = g.createLinearGradient(0, 0, w, h);
    paper.addColorStop(0, back ? "#b9d3b0" : "#d9e8cf");
    paper.addColorStop(0.5, back ? "#a9c7a0" : "#c9ddbd");
    paper.addColorStop(1, back ? "#b3cfa9" : "#d3e4c8");
    g.fillStyle = paper;
    g.fillRect(0, 0, w, h);
    var ink = back ? "#2f5d3a" : "#2c4a35";
    g.strokeStyle = ink; g.lineWidth = Math.max(1, w * 0.012);
    g.strokeRect(w * 0.04, h * 0.08, w * 0.92, h * 0.84);
    g.lineWidth = Math.max(0.6, w * 0.005);
    g.strokeRect(w * 0.07, h * 0.15, w * 0.86, h * 0.7);
    // fine guilloche lines
    g.globalAlpha = 0.25;
    for (var i = 0; i < 14; i++) {
      g.beginPath();
      for (var x = 0; x <= w; x += 4) {
        var y = h * 0.5 + Math.sin(x / (w * 0.08) + i) * h * 0.32;
        if (x === 0) g.moveTo(x, y); else g.lineTo(x, y);
      }
      g.stroke();
    }
    g.globalAlpha = 1;
    // center oval
    g.fillStyle = back ? "#9fbf95" : "#c2d8b4";
    g.beginPath(); g.ellipse(w / 2, h / 2, w * 0.17, h * 0.33, 0, 0, Math.PI * 2); g.fill();
    g.strokeStyle = ink; g.stroke();
    g.fillStyle = ink;
    g.textAlign = "center"; g.textBaseline = "middle";
    g.font = "700 " + Math.round(h * 0.42) + "px Georgia, 'Times New Roman', serif";
    g.fillText("$", w / 2, h * 0.53);
    g.font = "700 " + Math.round(h * 0.2) + "px Georgia, 'Times New Roman', serif";
    g.fillText("100", w * 0.17, h * 0.3);
    g.fillText("100", w * 0.83, h * 0.72);
    return c;
  }

  function start() {
    var canvas = document.createElement("canvas");
    canvas.setAttribute("aria-hidden", "true");
    canvas.style.cssText = "position:fixed;inset:0;width:100vw;height:100vh;pointer-events:none;z-index:9999";
    document.body.appendChild(canvas);
    var ctx = canvas.getContext("2d");
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var W = window.innerWidth, H = window.innerHeight;
    canvas.width = W * dpr; canvas.height = H * dpr;
    ctx.scale(dpr, dpr);

    var bw = W < 600 ? 84 : 120, bh = Math.round(bw * 0.43);
    var front = makeBill(bw * 2, bh * 2, false), back = makeBill(bw * 2, bh * 2, true);
    var photo = new Image(), photoOk = false;
    photo.onload = function () { photoOk = true; };
    photo.src = "/assets/bill-100.jpg?v=1";

    var count = W < 600 ? 34 : 56, bills = [];
    for (var i = 0; i < count; i++) {
      var s = 0.75 + Math.random() * 0.5;
      bills.push({
        x: Math.random() * W, y: -bh * 2 - Math.random() * H * 1.9,
        s: s,
        vy: 170 + Math.random() * 110,         // px per second, slow like paper
        sway: 25 + Math.random() * 45,           // side-to-side drift
        swayF: 0.6 + Math.random() * 0.9,
        phase: Math.random() * Math.PI * 2,
        rot: Math.random() * Math.PI * 2,
        rotV: (Math.random() - 0.5) * 1.6,       // slow spin
        flipF: 1.2 + Math.random() * 2.2,        // tumbling speed
        tilt: Math.random() * Math.PI
      });
    }

    var t0 = null, END = 9600;
    function frame(ts) {
      if (t0 === null) t0 = ts;
      var t = (ts - t0) / 1000, dt = 1 / 60;
      ctx.clearRect(0, 0, W, H);
      var fade = t > 8.6 ? Math.max(0, 1 - (t - 8.6) / 1) : 1;
      for (var i = 0; i < bills.length; i++) {
        var b = bills[i];
        // paper falls faster when edge-on, slower when flat
        var flip = Math.cos(t * b.flipF * Math.PI + b.tilt);
        b.y += b.vy * dt * (0.75 + 0.5 * (1 - Math.abs(flip)));
        b.rot += b.rotV * dt;
        var x = b.x + Math.sin(t * b.swayF * Math.PI + b.phase) * b.sway;
        ctx.save();
        ctx.globalAlpha = fade;
        ctx.translate(x, b.y);
        ctx.rotate(b.rot + Math.sin(t * b.swayF * Math.PI + b.phase) * 0.35);
        ctx.scale(b.s, b.s * Math.max(0.06, Math.abs(flip)));
        ctx.shadowColor = "rgba(23,45,43,0.22)";
        ctx.shadowBlur = 6; ctx.shadowOffsetY = 3;
        // slight skew so the bill looks bent while it flutters
        ctx.transform(1, 0, Math.sin(t * b.flipF * 2 + b.phase) * 0.18, 1, 0, 0);
        if (photoOk) {
          ctx.drawImage(photo, -bw / 2, -bh / 2, bw, bh);
          ctx.shadowColor = "transparent";
          // light and shade as the bill turns
          var shade = (1 - Math.abs(flip)) * 0.35 + (flip < 0 ? 0.18 : 0);
          var lg = ctx.createLinearGradient(-bw / 2, -bh / 2, bw / 2, bh / 2);
          lg.addColorStop(0, "rgba(255,255,255," + (0.18 * Math.abs(flip)).toFixed(3) + ")");
          lg.addColorStop(1, "rgba(0,0,0," + shade.toFixed(3) + ")");
          ctx.fillStyle = lg;
          ctx.fillRect(-bw / 2, -bh / 2, bw, bh);
        } else {
          ctx.drawImage(flip >= 0 ? front : back, -bw / 2, -bh / 2, bw, bh);
        }
        ctx.restore();
      }
      if (ts - t0 < END) requestAnimationFrame(frame);
      else if (canvas.parentNode) canvas.parentNode.removeChild(canvas);
    }
    requestAnimationFrame(frame);
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
  else start();
})();
