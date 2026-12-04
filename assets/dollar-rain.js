/* Falling dollars on page open: once per visit, about 4 seconds, skipped for reduced-motion users. */
(function () {
  try {
    if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (sessionStorage.getItem("dxireDollarRain")) return;
    sessionStorage.setItem("dxireDollarRain", "1");
  } catch (e) {}

  function start() {
    var colors = ["#F0B323", "#0E5A46", "#F0B323", "#1E4E8C"];
    var layer = document.createElement("div");
    layer.setAttribute("aria-hidden", "true");
    layer.style.cssText = "position:fixed;inset:0;pointer-events:none;overflow:hidden;z-index:9999";
    var style = document.createElement("style");
    style.textContent =
      "@keyframes dxireFall{0%{transform:translate3d(0,-12vh,0) rotate(0deg);opacity:0}" +
      "10%{opacity:1}85%{opacity:1}100%{transform:translate3d(var(--dx),112vh,0) rotate(var(--rot));opacity:0}}" +
      ".dxire-dollar{position:absolute;top:0;font-family:Georgia,'Times New Roman',serif;font-weight:700;" +
      "line-height:1;text-shadow:0 2px 6px rgba(23,45,43,.18);animation:dxireFall var(--dur) cubic-bezier(.3,.1,.6,1) var(--delay) forwards;opacity:0}";
    layer.appendChild(style);

    var count = window.innerWidth < 600 ? 26 : 44;
    for (var i = 0; i < count; i++) {
      var d = document.createElement("span");
      d.className = "dxire-dollar";
      d.textContent = "$";
      var size = 18 + Math.random() * 30;
      d.style.left = Math.random() * 100 + "vw";
      d.style.fontSize = size + "px";
      d.style.color = colors[i % colors.length];
      d.style.setProperty("--dur", (2.2 + Math.random() * 1.6).toFixed(2) + "s");
      d.style.setProperty("--delay", (Math.random() * 1.4).toFixed(2) + "s");
      d.style.setProperty("--dx", (Math.random() * 80 - 40).toFixed(0) + "px");
      d.style.setProperty("--rot", (Math.random() * 540 - 270).toFixed(0) + "deg");
      layer.appendChild(d);
    }
    document.body.appendChild(layer);
    setTimeout(function () { if (layer.parentNode) layer.parentNode.removeChild(layer); }, 4800);
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
  else start();
})();
