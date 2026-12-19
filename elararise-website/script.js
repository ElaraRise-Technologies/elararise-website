// ElaraRise website interactions (plain JavaScript, no libraries)
document.addEventListener("DOMContentLoaded", () => {
  const nav = document.querySelector(".nav");
  const toggle = document.querySelector(".nav-toggle");

  const setMenuOpen = (open) => {
    nav.classList.toggle("open", open);
    toggle.setAttribute("aria-expanded", String(open));
    toggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
  };
  toggle.addEventListener("click", () => setMenuOpen(!nav.classList.contains("open")));
  nav.addEventListener("click", (event) => {
    if (event.target.closest("a")) setMenuOpen(false);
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
  const wanted = new URLSearchParams(location.search).get("interest");
  const interest = form.elements.interest;
  if (Array.from(interest.options).some((option) => option.value === wanted)) interest.value = wanted;

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    let firstInvalid;
    form.querySelectorAll("[required]").forEach((field) => {
      field.value = field.value.trim();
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
    window.location.href = `mailto:${form.dataset.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    const emailLink = document.createElement("a");
    emailLink.href = `mailto:${form.dataset.email}`;
    emailLink.textContent = form.dataset.email;
    note.className = "form-note";
    note.textContent = "Send the draft from your email app. If no draft opens, email ";
    note.append(emailLink, " directly.");
  });
  form.hidden = false;
});
