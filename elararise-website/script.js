// ElaraRise website interactions (plain JavaScript, no libraries)
document.addEventListener("DOMContentLoaded", () => {
  const nav = document.querySelector(".nav");
  const toggle = document.querySelector(".nav-toggle");
  if (!nav || !toggle) return;

  const setMenuOpen = (open) => {
    nav.classList.toggle("open", open);
    toggle.setAttribute("aria-expanded", String(open));
    toggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
  };
  toggle.addEventListener("click", () => setMenuOpen(!nav.classList.contains("open")));
  nav.addEventListener("click", (event) => {
    if (event.target.closest("a")) setMenuOpen(false);
  });
  document.addEventListener("click", (event) => {
    if (nav.classList.contains("open") && !nav.contains(event.target) && !toggle.contains(event.target)) {
      setMenuOpen(false);
    }
  });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && nav.classList.contains("open") && toggle.offsetWidth > 0) {
      setMenuOpen(false);
      toggle.focus();
    }
  });
  document.documentElement.classList.add("js");

  const here = location.pathname.replace(/\.html$/, "").replace(/\/index$/, "/").replace(/\/$/, "") || "/";
  document.querySelectorAll(".nav a, .policy-nav a").forEach((link) => {
    if (link.pathname === here && !link.hash) link.setAttribute("aria-current", "page");
  });

  const form = document.getElementById("demo-form");
  if (!form) return;

  const note = form.querySelector(".form-note");
  const draft = document.getElementById("demo-draft");
  const draftText = draft.querySelector("textarea");
  const copyDraft = draft.querySelector("button");
  const wanted = new URLSearchParams(location.search).get("interest");
  const interest = form.elements.interest;
  if (Array.from(interest.options).some((option) => option.value === wanted)) interest.value = wanted;

  copyDraft.addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(draftText.value);
      note.textContent = "Email draft copied.";
    } catch {
      draftText.focus();
      draftText.select();
      note.textContent = "The draft is selected. Copy it using your device’s copy command.";
    }
  });

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    draft.hidden = true;
    form.querySelectorAll('input[type="text"], input[type="email"], input[type="tel"], textarea:not([readonly])').forEach((field) => {
      field.value = field.value.trim();
    });
    let firstInvalid;
    form.querySelectorAll("[required]").forEach((field) => {
      const invalid = !field.validity.valid || (field.type === "email" && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(field.value));
      field.classList.toggle("invalid", invalid);
      field.setAttribute("aria-invalid", String(invalid));
      if (invalid && !firstInvalid) firstInvalid = field;
    });
    if (firstInvalid) {
      note.className = "form-note err";
      note.textContent = "Enter your name, a valid email address and a few words about your business.";
      firstInvalid.focus();
      return;
    }

    const data = new FormData(form);
    const interestLabel = interest.options[interest.selectedIndex].text;
    const subject = `${interestLabel}: ${data.get("business")}`;
    const body = `Name: ${data.get("name")}\nPhone: ${data.get("phone")}\nEmail: ${data.get("email")}\nInterested in: ${interestLabel}\nBusiness type: ${data.get("business")}\nNews and offers: ${data.get("offers") === "yes" ? "Yes, I agree" : "No"}\n\n${data.get("message")}`;
    draftText.value = `Subject: ${subject}\n\n${body}`;
    draft.hidden = false;
    note.className = "form-note";
    note.textContent = "Your email draft is ready. Send it to complete the request.";
    window.location.href = `mailto:${form.dataset.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  });
  form.hidden = false;
});
