// ElaraRise website interactions (plain JavaScript, no libraries)
// The "js" class tells the stylesheet that scripts are running.
document.documentElement.classList.add("js");

document.addEventListener("DOMContentLoaded", () => {
  const header = document.querySelector(".site-header");
  const nav = document.querySelector(".nav");
  const toggle = document.querySelector(".nav-toggle");

  // Mark the current page in the menu, footer and policy tabs
  const here = location.pathname.replace(/\.html$/, "").replace(/\/index$/, "/").replace(/\/$/, "") || "/";
  document.querySelectorAll(".nav a, .policy-nav a").forEach((a) => {
    const path = new URL(a.href).pathname.replace(/\/$/, "") || "/";
    if (path === here && !a.classList.contains("btn")) a.setAttribute("aria-current", "page");
  });

  // Header shadow on scroll + back-to-top button
  const toTop = document.createElement("button");
  toTop.className = "to-top";
  toTop.setAttribute("aria-label", "Back to top");
  toTop.textContent = "\u2191";
  document.body.appendChild(toTop);
  const onScroll = () => {
    header.classList.toggle("scrolled", window.scrollY > 10);
    toTop.classList.toggle("show", window.scrollY > 600);
  };
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();
  toTop.addEventListener("click", () => window.scrollTo({ top: 0, behavior: "smooth" }));

  // Mobile menu
  toggle.addEventListener("click", () => {
    const open = nav.classList.toggle("open");
    toggle.setAttribute("aria-expanded", String(open));
    toggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
  });

  // Demo form (Contact page): check the fields, then open the visitor's email app
  const form = document.getElementById("demo");
  if (form) {
    const note = form.querySelector(".form-note");
    // Pre-select "Interested in" from links such as /contact?interest=online#demo
    const wanted = new URLSearchParams(location.search).get("interest");
    const interest = form.querySelector('select[name="interest"]');
    if (wanted && interest && interest.querySelector(`option[value="${CSS.escape(wanted)}"]`)) interest.value = wanted;
    form.addEventListener("submit", (ev) => {
      ev.preventDefault();
      let ok = true;
      form.querySelectorAll("[required]").forEach((f) => {
        const v = f.value.trim();
        const valid = v !== "" && (f.type !== "email" || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v));
        f.classList.toggle("invalid", !valid);
        if (!valid) ok = false;
      });
      if (!ok) {
        note.className = "form-note err";
        note.textContent = "Please fill in your name, a valid email and a short note.";
        return;
      }
      const d = new FormData(form);
      const interestLabel = interest ? interest.options[interest.selectedIndex].text : "";
      const subject = `${interestLabel || "Demo request"}: ${d.get("business")}`;
      const body = `Name: ${d.get("name")}\nPhone: ${d.get("phone")}\nEmail: ${d.get("email")}\nInterested in: ${interestLabel}\nBusiness type: ${d.get("business")}\nNews and offers: ${d.get("offers") === "yes" ? "Yes, I agree" : "No"}\n\n${d.get("message")}`;
      const emailLink = document.createElement("a");
      emailLink.href = `mailto:${form.dataset.email}`;
      emailLink.textContent = form.dataset.email;
      note.className = "form-note";
      note.textContent = "Send the draft from your email app. If no draft opens, email ";
      note.append(emailLink, " directly.");
      window.location.href = `${emailLink.getAttribute("href")}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    });
    form.hidden = false;
  }
});

// Theme: Automatic (follows the device setting), Light or Dark. The choice is kept in this browser only.
(() => {
  const root = document.documentElement;
  const button = document.querySelector(".theme-toggle");
  if (!button) return;
  const KEY = "er-theme";
  const ORDER = ["auto", "light", "dark"];
  const NAME = { auto: "automatic", light: "light", dark: "dark" };
  const BROWSER_BAR = { light: "#0C4F3E", dark: "#0F1A17" };
  const metas = Array.from(document.querySelectorAll('meta[name="theme-color"]'));
  const originals = metas.map((m) => m.content);
  const status = document.getElementById("theme-status");

  const saved = () => {
    try { const v = localStorage.getItem(KEY); return v === "light" || v === "dark" ? v : "auto"; } catch { return "auto"; }
  };
  const save = (mode) => {
    try { if (mode === "auto") localStorage.removeItem(KEY); else localStorage.setItem(KEY, mode); } catch { /* storage blocked */ }
  };
  const apply = (mode, announce) => {
    if (mode === "auto") root.removeAttribute("data-theme"); else root.setAttribute("data-theme", mode);
    metas.forEach((m, i) => { m.content = mode === "auto" ? originals[i] : BROWSER_BAR[mode]; });
    const next = ORDER[(ORDER.indexOf(mode) + 1) % ORDER.length];
    const label = `Theme: ${NAME[mode]}. Switch to ${NAME[next]}.`;
    button.dataset.mode = mode;
    button.setAttribute("aria-label", label);
    button.title = label;
    if (announce && status) status.textContent = `Theme: ${NAME[mode]}`;
  };

  apply(saved(), false);
  button.addEventListener("click", () => {
    const next = ORDER[(ORDER.indexOf(button.dataset.mode) + 1) % ORDER.length];
    save(next);
    apply(next, true);
  });
  // Keep other open tabs in step.
  window.addEventListener("storage", (e) => { if (e.key === KEY || e.key === null) apply(saved(), false); });
})();
