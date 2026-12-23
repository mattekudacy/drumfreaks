/** The fairy dust the game's drumstick sheds as it moves, with a burst when it strikes.
 *  The stick itself is a real CSS cursor (see site.css), so it never lags behind the mouse. */
const COLORS = ["#ff78c8", "#6edcff", "#ffd65a", "#be96ff", "#ffffff"];
const PER_PX = 0.16;
type Grain = { x: number; y: number; vx: number; vy: number; age: number; life: number; size: number; color: string };

const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
if (matchMedia("(hover: hover) and (pointer: fine)").matches && !calm) {
  const canvas = document.createElement("canvas");
  canvas.setAttribute("aria-hidden", "true");
  canvas.style.cssText = "position:fixed;inset:0;width:100%;height:100%;z-index:9;pointer-events:none";
  document.body.append(canvas);
  const g = canvas.getContext("2d")!;
  const scale = Math.min(devicePixelRatio, 2);
  const fit = () => {
    canvas.width = innerWidth * scale;
    canvas.height = innerHeight * scale;
  };
  fit();
  addEventListener("resize", fit);

  let grains: Grain[] = [];
  let last: { x: number; y: number } | null = null;
  let owed = 0, frame = 0, then = 0;
  const pick = (a: number, b: number) => a + Math.random() * (b - a);

  function shed(x: number, y: number, spread: number) {
    const angle = pick(0, Math.PI * 2), speed = pick(6, 46) * spread;
    grains.push({
      x: x + pick(-3, 3), y: y + pick(-3, 3),
      vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed - pick(0, 20), // drifts up like glitter
      age: 0, life: pick(0.4, 0.75),
      size: [7, 11, 16][Math.floor(Math.random() * 3)],
      color: COLORS[Math.floor(Math.random() * COLORS.length)],
    });
    if (grains.length > 90) grains.shift();
    if (!frame) (then = performance.now()), (frame = requestAnimationFrame(tick));
  }
  function tick(now: number) {
    const dt = Math.min(0.1, Math.max(0, now - then) / 1000);
    then = now;
    g.setTransform(scale, 0, 0, scale, 0, 0);
    g.clearRect(0, 0, innerWidth, innerHeight);
    grains = grains.filter((d) => (d.age += dt) < d.life);
    for (const d of grains) {
      d.x += d.vx * dt;
      d.y += d.vy * dt;
      d.vx *= 1 - 2 * dt;
      d.vy *= 1 - 2 * dt;
      const r = d.size / 2, w = r * 0.22;
      g.globalAlpha = (1 - d.age / d.life) ** 1.6;
      g.fillStyle = d.color;
      g.beginPath(); // a four-pointed sparkle
      for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI) / 4, reach = i % 2 ? w : r;
        g.lineTo(d.x + Math.cos(a) * reach, d.y + Math.sin(a) * reach);
      }
      g.fill();
    }
    g.globalAlpha = 1;
    frame = grains.length ? requestAnimationFrame(tick) : 0;
  }
  addEventListener("pointermove", (e) => {
    if (e.pointerType !== "mouse") return;
    if (last) {
      owed += Math.hypot(e.clientX - last.x, e.clientY - last.y) * PER_PX;
      const n = Math.min(12, Math.floor(owed));
      owed -= Math.floor(owed);
      for (let i = 0; i < n; i++) {
        const t = Math.random();
        shed(last.x + (e.clientX - last.x) * t, last.y + (e.clientY - last.y) * t, 0.6);
      }
    }
    last = { x: e.clientX, y: e.clientY };
  }, { passive: true });
  addEventListener("pointerdown", (e) => {
    if (e.pointerType === "mouse") for (let i = 0; i < 16; i++) shed(e.clientX, e.clientY, 3.2);
  });
  document.documentElement.addEventListener("pointerleave", () => (last = null));
}
