// ElaraRise motion layer. Adds drawings (hidden from screen readers, no words in them) and plays each one once.
document.addEventListener("DOMContentLoaded", () => {
  const root = document.documentElement;
  const calm = matchMedia("(prefers-reduced-motion: reduce)");
  const dark = matchMedia("(prefers-color-scheme: dark)");
  const theme = () => { const t = root.dataset.theme; root.classList.toggle("er-dark", t ? t === "dark" : dark.matches); };
  theme(); if (dark.addEventListener) dark.addEventListener("change", theme);
  new MutationObserver(theme).observe(root, { attributes: true, attributeFilter: ["data-theme"] });

  const svg = (cls, box, inner, extra = "") => {
    const t = document.createElement("template");
    t.innerHTML = `<svg class="${cls}" viewBox="${box}" aria-hidden="true" focusable="false" ${extra}>${inner}</svg>`;
    // Timings are set from script, not with style attributes, so a strict Content-Security-Policy can stay on.
    t.content.querySelectorAll("[data-s]").forEach((el) => { el.dataset.s.split(";").forEach((d) => { const [k, v] = d.split(":"); if (v) el.style.setProperty(k, v); }); el.removeAttribute("data-s"); });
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
  const into = (href, make) => { const c = document.querySelector(`.product-card[href="${href}"]`); if (c) { c.prepend(make()); c.classList.add("has-art"); } };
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

  // Inner page headers: the sun rises on each one, and each product stands in front of it with its own drawing.
  const row = (x, y, w, c = "s-soft", s = "") => rect(x, y, w, 6, 3, c, s);
  const tick = (x, y, w) => `<circle cx="${x}" cy="${y}" r="20" class="s-ink a pop" data-s="--w:${w}s"/><path d="M${x - 9} ${y}l6 7 12-13" pathLength="1" class="s-tick a draw" data-s="--w:${w + .25}s"/>`;
  const products = {
    // A till that keeps billing under a cloud that is not connected
    pos: () => `${rect(206, 222, 28, 38, 0, "s-deep")}${rect(160, 250, 120, 10, 4, "s-deep")}${rect(98, 76, 244, 152, 14, "s-deep")}${rect(108, 86, 224, 132, 7, "s-paper")}
      ${[70, 92, 60].map((w, k) => rect(122, 102 + k * 22, 12, 12, 3, "s-gold a pop", `--w:${1.1 + k * .2}s`) + row(142, 105 + k * 22, w, "s-soft a wide", `--w:${1.1 + k * .2}s`)).join("")}${rect(122, 182, 112, 12, 5, "s-ink a wide", "--w:1.8s")}${tick(290, 150, 2.1)}
      <path d="M362 52h40a17 17 0 0 0 2-34 24 24 0 0 0-46-6 20 20 0 0 0 4 40z" class="s-cloud"/>`,
    // A camera points at a receipt, never at a person
    vision: () => `<polygon points="98,52 112,40 292,112 176,238" class="s-beam a show" data-s="--w:1s"/><path d="M62 -16V26" class="s-pale"/>${rect(28, 24, 74, 36, 9, "s-paper")}<circle cx="94" cy="42" r="11" class="s-ink"/><circle cx="94" cy="42" r="5" class="s-goldl a pop" data-s="--w:.9s"/>
      <path d="M182 122l9-8 9 8 9-8 9 8 9-8 9 8 9-8 9 8 9-8 9 8v138H182z" class="s-paper"/>${[60, 42, 54, 36].map((w, k) => row(196, 142 + k * 18, w)).join("")}${rect(196, 222, 58, 10, 5, "s-gold a show", "--w:1.5s")}
      <path d="M166 120V98h22M276 98h22v22M298 226v22h-22M188 248h-22v-22" pathLength="1" class="s-frame a draw" data-s="--w:1.4s"/>${tick(312, 214, 2.1)}`,
    // One code on a phone, one card, one bill
    payments: () => `${rect(128, 44, 122, 230, 18, "s-deep")}${rect(136, 54, 106, 220, 10, "s-paper")}
      ${[[150, 72], [204, 72], [150, 126]].map(([x, y]) => rect(x, y, 26, 26, 5, "s-ink") + rect(x + 8, y + 8, 10, 10, 2, "s-paper")).join("")}${[[184, 74], [184, 90], [150, 108], [168, 108], [186, 108], [206, 106], [222, 114], [186, 128], [204, 134], [220, 142], [188, 146]].map(([x, y], k) => rect(x, y, 9, 9, 2, "s-ink a pop", `--w:${(.8 + k * .06).toFixed(2)}s`)).join("")}${row(150, 172, 78)}${rect(150, 188, 56, 12, 5, "s-gold")}
      <g class="a up" data-s="--w:1.2s">${rect(222, 158, 150, 94, 12, "s-ink s-edge")}${rect(224, 176, 146, 16, 0, "s-deep")}${rect(238, 208, 28, 20, 4, "s-goldl")}${row(284, 220, 60)}</g>${tick(350, 150, 2)}`,
    // Papers in one place, and a clock that reminds
    documents: () => `<g transform="rotate(-9 170 260)">${rect(118, 92, 124, 180, 8, "s-soft")}</g><g transform="rotate(7 270 260)">${rect(198, 88, 124, 184, 8, "s-goldsoft")}</g>${rect(152, 70, 136, 204, 9, "s-paper")}
      ${rect(170, 90, 62, 10, 5, "s-ink")}${[96, 84, 98, 70].map((w, k) => row(170, 118 + k * 18, w, "s-soft a wide", `--w:${.9 + k * .15}s`)).join("")}<circle cx="190" cy="222" r="17" class="s-gold a pop" data-s="--w:1.6s"/>${row(218, 218, 46)}
      <circle cx="298" cy="88" r="31" class="s-ink a pop" data-s="--w:1.9s"/><path d="M298 70v19l12 8" pathLength="1" class="s-tick a draw" data-s="--w:2.2s"/>`,
    // A shop front inside a browser window
    online: () => `${rect(84, 48, 272, 226, 14, "s-deep")}<circle cx="104" cy="64" r="4" class="s-gold"/><circle cx="118" cy="64" r="4" class="s-goldl"/>${rect(140, 59, 130, 10, 5, "s-ink")}${rect(92, 80, 256, 194, 6, "s-paper")}
      ${rect(116, 150, 208, 124, 4, "s-soft")}${rect(132, 164, 92, 66, 5, "s-paper")}${rect(244, 164, 58, 110, 5, "s-ink")}${[0, 1, 2].map((k) => rect(142 + k * 27, 206 - k * 6, 18, 24 + k * 6, 3, "s-gold a tall", `--w:${1.3 + k * .15}s`)).join("")}
      ${[0, 1, 2, 3, 4, 5].map((k) => `<path d="M${108 + k * 37.4} 104h37.4v44a18.7 18.7 0 0 1-37.4 0z" class="${k % 2 ? "s-goldsoft" : "s-gold"} a drop" data-s="--w:${(.6 + k * .08).toFixed(2)}s"/>`).join("")}<circle cx="290" cy="222" r="4" class="s-goldl"/>`,
    // A month of attendance, then a payslip
    hrm: () => `${rect(84, 68, 190, 206, 12, "s-paper")}${rect(84, 68, 190, 36, 12, "s-deep")}${rect(84, 90, 190, 14, 0, "s-deep")}${rect(118, 56, 8, 24, 4, "s-goldl")}${rect(232, 56, 8, 24, 4, "s-goldl")}
      ${Array.from({ length: 20 }, (_, k) => rect(101 + (k % 5) * 33, 120 + Math.floor(k / 5) * 34, 23, 23, 5, [7, 13].includes(k) ? "s-goldsoft" : "s-mint a pop", [7, 13].includes(k) ? "" : `--w:${(.7 + k * .05).toFixed(2)}s`)).join("")}
      <g class="a up" data-s="--w:1.7s">${rect(244, 138, 120, 136, 9, "s-goldsoft")}${rect(260, 156, 54, 9, 4, "s-ink")}${row(260, 180, 84, "s-gold")}${row(260, 196, 66, "s-gold")}${rect(260, 222, 88, 14, 6, "s-ink")}</g>${tick(352, 134, 2.3)}`,
    // Leaks stop, and the line climbs
    cfo: () => `${rect(80, 60, 280, 214, 14, "s-deep")}${rect(90, 70, 260, 204, 7, "s-paper")}${[90, 130, 170, 210].map((y) => rect(106, y + 10, 228, 2, 1, "s-soft")).join("")}
      ${[44, 60, 52, 86, 108, 134].map((h, k) => rect(112 + k * 38, 262 - h, 24, h, 4, k === 5 ? "s-gold a tall" : "s-ink a tall", `--w:${(.6 + k * .12).toFixed(2)}s`)).join("")}
      <path d="M124 196l38-18 38 10 38-36 38-18 38-34" pathLength="1" class="s-frame a draw" data-s="--w:1.4s;--d:1.1s"/><circle cx="314" cy="100" r="9" class="s-goldl a pop" data-s="--w:2.3s"/>`,
    // A certificate with a seal
    academy: () => `${rect(82, 78, 276, 196, 10, "s-paper")}${rect(94, 90, 252, 184, 5, "s-goldsoft")}${rect(100, 96, 240, 178, 3, "s-paper")}
      ${rect(150, 118, 140, 12, 6, "s-ink a wide", "--w:.8s")}${row(166, 144, 108, "s-soft a wide", "--w:1s")}${row(120, 172, 92, "s-soft a wide", "--w:1.1s")}${row(120, 190, 74, "s-soft a wide", "--w:1.2s")}
      <g class="a pop" data-s="--w:1.4s"><path d="M262 214v60l20-13 20 13v-60z" class="s-gold"/><circle cx="282" cy="200" r="36" class="s-gold"/><circle cx="282" cy="200" r="27" class="s-ink"/></g><path d="M270 200l9 9 16-18" pathLength="1" class="s-tick a draw" data-s="--w:1.9s"/>`,
  };
  document.querySelectorAll(".page-head").forEach((s, n) => {
    const make = products[s.dataset.art];
    s.append(svg("er-rise er-play", make ? "0 0 440 262" : "0 0 440 230", make
      ? `${sunFill("er-r" + n)}${rays(220, 262, 182, 226, .5)}<circle cx="220" cy="262" r="164" fill="url(#er-r${n})" class="a sunup"/>${make()}`
      : `${sunFill("er-r" + n)}${rays(220, 230, 146, 196, .7)}<circle cx="220" cy="230" r="128" fill="url(#er-r${n})" class="a sunup"/>`));
  });

  root.classList.add("er-drawn");

  // Play once when seen; play again when someone points at the picture or its card
  if (calm.matches) return;
  if (!("IntersectionObserver" in window)) { document.querySelectorAll(".er-play").forEach((el) => el.classList.add("in")); return; }
  const ready = new Map();      // when each drawing may play again
  const see = new IntersectionObserver((list) => list.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("in"); ready.set(e.target, Date.now() + 5000); see.unobserve(e.target); } }), { threshold: .3 });
  document.querySelectorAll(".er-play").forEach((el) => {
    see.observe(el);
    (el.closest(".product-card") || el).addEventListener("pointerenter", (ev) => {
      if (ev.pointerType !== "mouse" || !el.classList.contains("in") || Date.now() < ready.get(el) || !el.getAnimations) return;
      ready.set(el, Date.now() + 5000); el.classList.remove("in");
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
