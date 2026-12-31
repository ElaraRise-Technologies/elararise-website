// ElaraRise motion layer. Adds drawings (hidden from screen readers, no words in them) and plays each one once.
document.addEventListener("DOMContentLoaded", () => {
  const root = document.documentElement;
  const calm = matchMedia("(prefers-reduced-motion: reduce)");
  const dark = matchMedia("(prefers-color-scheme: dark)");
  const theme = () => { const t = root.dataset.theme; root.classList.toggle("er-dark", t ? t === "dark" : dark.matches); };
  theme(); dark.addEventListener("change", theme);
  new MutationObserver(theme).observe(root, { attributes: true, attributeFilter: ["data-theme"] });

  const svg = (cls, box, inner, extra = "") => {
    const t = document.createElement("template");
    t.innerHTML = `<svg class="${cls}" viewBox="${box}" aria-hidden="true" focusable="false" ${extra}>${inner}</svg>`;
    // Timings are set from script, not with style attributes, so a strict Content-Security-Policy can stay on.
    t.content.querySelectorAll("[data-s]").forEach((el) => { el.style.cssText = el.dataset.s; el.removeAttribute("data-s"); });
    return t.content.firstChild;
  };
  const rect = (x, y, w, h, r, c, s = "") => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" class="${c}" data-s="${s}"/>`;
  const rays = (cx, cy, r1, r2, wait) => {
    let out = "";
    for (let i = 0; i < 15; i++) {
      const a = Math.PI + (Math.PI * (i + .5)) / 15, w = .045;
      const p = (r, d) => `${(cx + r * Math.cos(a + d)).toFixed(1)},${(cy + r * Math.sin(a + d)).toFixed(1)}`;
      out += `<polygon points="${p(r1, -w)} ${p(r2, -w)} ${p(r2, w)} ${p(r1, w)}" class="s-ray a show" data-s="--w:${(wait + Math.abs(i - 7) * .06).toFixed(2)}s"/>`;
    }
    return out;
  };
  const sunFill = (id) => `<defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e6c78d"/><stop offset=".6" stop-color="#c49a55"/><stop offset="1" stop-color="#8f682f"/></linearGradient></defs>`;

  // Home: a sunrise behind a counter. A bill fills, is paid, prints, and one receipt gets a second look.
  const art = document.querySelector(".hero-art");
  if (art) {
    const rows = [92, 70, 84, 58].map((w, i) => rect(166, 222 + i * 24, 14, 14, 4, "s-goldsoft a pop", `--w:${1 + i * .22}s`) + rect(188, 225 + i * 24, w, 8, 4, "s-soft a wide", `--w:${1 + i * .22}s`)).join("");
    const keys = [0, 1, 2, 3, 4, 5].map((i) => rect(300 + (i % 3) * 19, 220 + Math.floor(i / 3) * 19, 14, 14, 4, "s-soft")).join("");
    const bars = [22, 36, 30, 52].map((h, i) => rect(455 + i * 11, 384 - h, 7, h, 2, i === 3 ? "s-gold a tall" : "s-ink a tall", `--w:${3.1 + i * .12}s`)).join("");
    art.append(svg("er-scene er-play", "0 0 600 430", `${sunFill("er-s1")}
      <defs><clipPath id="er-c1"><rect x="0" y="-60" width="600" height="470"/></clipPath><clipPath id="er-c2"><rect x="40" y="200" width="100" height="160"/></clipPath></defs>
      <g clip-path="url(#er-c1)">${rays(300, 410, 212, 272, 1)}<circle cx="300" cy="410" r="190" fill="url(#er-s1)" class="a sunup"/></g>
      <polygon points="500,92 516,104 130,262 54,238" class="s-beam a show" data-s="--w:3.4s"/>
      <g><path d="M508 -20V66" class="s-line"/><path d="M482 66h52v8a26 26 0 0 1-52 0z" class="s-deep"/><circle cx="504" cy="86" r="8" class="s-goldl a pop" data-s="--w:3.3s"/></g>
      <g><rect x="248" y="352" width="24" height="50" class="s-deep"/>${rect(204, 398, 112, 12, 5, "s-deep")}${rect(140, 192, 240, 170, 16, "s-deep")}${rect(152, 204, 216, 146, 8, "s-paper")}
        ${rows}${rect(166, 326, 112, 10, 5, "s-ink a wide", "--w:1.95s")}${keys}
        <circle cx="325" cy="306" r="25" class="s-ink a pop" data-s="--w:2.2s"/><path d="M314 306l8 8 15-16" pathLength="1" class="s-tick a draw" data-s="--w:2.45s"/></g>
      <g clip-path="url(#er-c2)"><g class="a print" data-s="--w:2.5s"><path d="M64 254l6-6 7 6 6-6 7 6 6-6 7 6 6-6 7 6v110H64z" class="s-paper"/>
        ${[270, 284, 298, 312].map((y, i) => rect(74, y, [30, 22, 28, 18][i], 5, 2.5, "s-soft")).join("")}${rect(74, 328, 32, 7, 3.5, "s-gold")}</g></g>
      ${rect(48, 350, 84, 60, 10, "s-ink")}${rect(60, 354, 60, 5, 2.5, "s-deep")}<circle cx="116" cy="388" r="5" class="s-goldl"/>
      <path d="M50 252v-14h14M116 238h14v14M130 334v12h-14M64 346H50v-12" pathLength="1" class="s-mark a draw" data-s="--w:3.7s"/>
      ${rect(440, 296, 66, 114, 13, "s-deep")}${rect(447, 305, 52, 96, 7, "s-paper")}${rect(455, 314, 24, 6, 3, "s-soft")}${bars}`));
  }

  // Product cards: POS keeps billing while the link is down, then catches up. Vision AI picks out one receipt, and a person decides.
  const into = (href, make) => { const c = document.querySelector(`.product-card[href="${href}"]`); if (c) c.prepend(make()); };
  const frame = (s) => { const f = document.createElement("span"); f.className = "er-art er-play"; f.append(s); return f; };
  into("/pos", () => frame(svg("", "0 0 480 190", `
    <path d="M160 96H318" pathLength="1" class="s-link a draw" data-s="--w:1.5s;--d:.6s"/>
    ${rect(48, 50, 112, 78, 10, "s-deep")}${rect(56, 58, 96, 62, 5, "s-paper")}${rect(66, 70, 48, 6, 3, "s-soft")}${rect(66, 84, 36, 6, 3, "s-soft")}${rect(66, 100, 58, 8, 4, "s-gold")}<path d="M104 128v14M80 144h48" class="s-shape"/>
    <path d="M352 132h62a26 26 0 0 0 4-52 36 36 0 0 0-69-9 31 31 0 0 0 3 61z" class="s-shape"/>
    ${[0, 1, 2].map((i) => `<g class="a sync" data-s="--from:-${176 - i * 14}px;--w:${1.9 + i * .22}s"><g class="a pop" data-s="--w:${.3 + i * .3}s">${rect(352 + i * 22, 86, 17, 26, 3, "s-paper")}${rect(356 + i * 22, 93, 9, 3, 1.5, "s-gold")}${rect(356 + i * 22, 100, 7, 3, 1.5, "s-soft")}</g></g>`).join("")}`)));
  into("/vision-ai", () => frame(svg("", "0 0 480 190", `
    ${[0, 1, 2, 3, 4].map((i) => rect(46 + i * 82, 56, 60, 84, 7, "s-paper") + rect(56 + i * 82, 70, 34, 5, 2.5, "s-soft") + rect(56 + i * 82, 84, 26, 5, 2.5, "s-soft") + rect(56 + i * 82, 98, 38, 5, 2.5, "s-soft") + rect(56 + i * 82, 118, 30, 7, 3.5, i === 3 ? "s-gold a show" : "s-soft", i === 3 ? "--w:2.2s" : "")).join("")}
    <g class="a scan" data-s="--w:.2s"><path d="M282 62V44h18M344 44h18v18M362 134v18h-18M300 152h-18v-18" class="s-mark"/></g>
    <circle cx="358" cy="146" r="19" class="s-ink a pop" data-s="--w:2.7s"/><path d="M349 146l6 7 12-13" pathLength="1" class="s-tick a draw" data-s="--w:3s"/>`)));
  const wide = document.querySelector(".product-card-wide");
  if (wide) wide.append(svg("er-chart er-play", "0 0 480 300", `
    ${[70, 104, 92, 138, 160, 204].map((h, i) => rect(44 + i * 70, 300 - h, 38, h, 5, "s-goldl a tall", `opacity:.22;--w:${i * .1}s`)).join("")}
    <path d="M20 236l70-22 70 14 70-52 70-10 70-52 70-34" pathLength="1" class="s-mark a draw" data-s="--w:.5s;--d:1.6s"/>
    <circle cx="440" cy="80" r="10" class="s-goldl a pop" data-s="--w:1.9s"/>`, 'preserveAspectRatio="xMaxYMax slice"'));

  // A sunrise on inner page headers and closing bands
  document.querySelectorAll(".page-head, .band").forEach((s, n) => s.append(svg("er-rise er-play", "0 0 440 230",
    `${sunFill("er-r" + n)}${rays(220, 230, 146, 196, .7)}<circle cx="220" cy="230" r="128" fill="url(#er-r${n})" class="a sunup"/>`)));

  // Play once when seen; play again when someone points at the picture or its card
  if (calm.matches || !("IntersectionObserver" in window)) return;
  const see = new IntersectionObserver((list) => list.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("in"); see.unobserve(e.target); } }), { threshold: .3 });
  document.querySelectorAll(".er-play").forEach((el) => {
    see.observe(el);
    let done = 0;
    (el.closest(".product-card") || el).addEventListener("pointerenter", (ev) => {
      if (ev.pointerType !== "mouse" || !el.classList.contains("in") || Date.now() < done) return;
      done = Date.now() + 5000; el.classList.remove("in");
      el.getAnimations({ subtree: true }).forEach((a) => { a.currentTime = 0; });
      requestAnimationFrame(() => el.classList.add("in"));
    });
  });
  const lift = new IntersectionObserver((list) => {
    let i = 0;
    list.forEach((e) => {
      if (!e.isIntersecting) return;
      lift.unobserve(e.target);
      if (e.boundingClientRect.top < innerHeight * .5) return;      // already on screen: leave it still
      e.target.style.setProperty("--i", i++);
      e.target.classList.add("er-lift");
      if (e.target.parentElement.classList.contains("why")) e.target.classList.add("why-line");
    });
  }, { rootMargin: "0px 0px -4% 0px" });
  document.querySelectorAll("main .grid > *, main .features > li, main .serve > *, main .member, main .steps > li").forEach((el) => lift.observe(el));
  const flow = new IntersectionObserver((list) => list.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("er-in"); flow.unobserve(e.target); } }), { threshold: .4 });
  document.querySelectorAll(".flow").forEach((f) => { [...f.children].forEach((li, i) => li.style.setProperty("--i", i)); flow.observe(f); });
});
