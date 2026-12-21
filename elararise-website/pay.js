// ElaraRise "Pay a quote" pages (/pay and /pay/status). Plain JavaScript, no libraries.
//
// The browser never talks to the payment provider's API and never sees keys. It calls the
// ElaraRise backend (site.json "paymentsApi"), which looks up the quote, creates the payment
// and checks its status. Server data is written with textContent only, never as HTML.
//
// Backend contract (JSON):
//   POST {api}/website-payments/lookup  {quoteNumber, email} -> {quoteNumber, description, amountPaise}
//   POST {api}/website-payments/start   {quoteNumber, email} -> {merchantOrderId, redirectUrl}
//   GET  {api}/website-payments/{merchantOrderId}/status    -> {merchantOrderId, state, quoteNumber, amountPaise}
//   state: PENDING | COMPLETED | FAILED. Errors: {error: CODE}, see MESSAGES.
(() => {
  "use strict";

  const QUOTE_RE = /^[A-Za-z0-9][A-Za-z0-9_\-/]{2,39}$/;
  const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  const ORDER_RE = /^[A-Za-z0-9_-]{1,63}$/;
  // The provider's payment page. Anything else from the backend is refused.
  const PAYPAGE_HOSTS = [/(^|\.)phonepe\.com$/];

  const MESSAGES = {
    __proto__: null,
    INVALID_REQUEST: "Check the details on your quote and try again.",
    PAYMENT_NOT_FOUND: "We could not find this payment. Contact us with your quote number if you need help.",
    QUOTE_NOT_FOUND: "We could not find that quote for this email address. Check both, or write to us.",
    QUOTE_ALREADY_PAID: "This quote has already been paid. Thank you.",
    QUOTE_EXPIRED: "This quote has expired. Write to us and we will send a new one.",
    QUOTE_NOT_PAYABLE: "This quote cannot be paid online. Write to us and we will help.",
    TOO_MANY_REQUESTS: "Too many tries. Please wait a minute and try again.",
    PAYMENTS_UNAVAILABLE: "Online payment is not available right now. Please try again later, or write to us.",
    NETWORK: "We could not reach our server. Check your connection and try again.",
    DEFAULT: "Something went wrong. Please try again, or write to us with your quote number.",
  };

  const rupees = (paise) =>
    new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR" }).format(paise / 100);

  const apiBase = (el) => (el && el.dataset.api ? el.dataset.api.trim().replace(/\/+$/, "") : "");

  async function call(base, path, options = {}) {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 15000);
    try {
      const res = await fetch(base + path, {
        method: options.body ? "POST" : "GET",
        headers: options.body ? { "Content-Type": "application/json" } : {},
        body: options.body ? JSON.stringify(options.body) : undefined,
        credentials: "omit",
        cache: "no-store",
        signal: ctrl.signal,
      });
      let data = {};
      try { data = await res.json(); } catch { /* empty or not JSON */ }
      if (!res.ok) {
        const code = res.status === 429 ? "TOO_MANY_REQUESTS" : (data && typeof data.error === "string" ? data.error : "DEFAULT");
        throw Object.assign(new Error(code), { code });
      }
      return data;
    } catch (e) {
      if (e && e.code) throw e;
      throw Object.assign(new Error("NETWORK"), { code: "NETWORK" });
    } finally {
      clearTimeout(timer);
    }
  }

  const say = (note, kind, code) => {
    note.className = "form-note " + kind;
    note.textContent = MESSAGES[code] || MESSAGES.DEFAULT;
  };

  const set = (root, field, value) => {
    const el = root.querySelector(`[data-field="${field}"]`);
    if (el) el.textContent = value;
  };

  // ---------- /pay ----------
  function initPay() {
    const lookup = document.getElementById("pay-lookup");
    if (!lookup) return;
    const summary = document.getElementById("pay-summary");
    const closed = document.getElementById("pay-closed");
    const base = apiBase(lookup);

    if (!base) {
      closed.hidden = false;
      return;
    }

    lookup.hidden = false;
    const note = lookup.querySelector(".form-note");
    const payNote = summary.querySelector(".form-note");
    const payBtn = summary.querySelector('[data-action="pay"]');
    const agree = summary.querySelector('input[name="agree"]');
    let current = null;

    const wanted = new URLSearchParams(location.search).get("quote");
    if (wanted && QUOTE_RE.test(wanted)) lookup.elements.quoteNumber.value = wanted;

    lookup.addEventListener("submit", async (ev) => {
      ev.preventDefault();
      const quoteNumber = lookup.elements.quoteNumber.value.trim();
      const email = lookup.elements.email.value.trim();
      const okQuote = QUOTE_RE.test(quoteNumber);
      const okEmail = EMAIL_RE.test(email);
      lookup.elements.quoteNumber.classList.toggle("invalid", !okQuote);
      lookup.elements.email.classList.toggle("invalid", !okEmail);
      if (!okQuote || !okEmail) {
        note.className = "form-note err";
        note.textContent = "Enter the quote number as printed on your quote, and a valid email address.";
        return;
      }
      const btn = lookup.querySelector('button[type="submit"]');
      btn.disabled = true;
      note.className = "form-note";
      note.textContent = "Looking up your quote\u2026";
      try {
        const q = await call(base, "/website-payments/lookup", { body: { quoteNumber, email } });
        if (!Number.isInteger(q.amountPaise) || q.amountPaise < 100) throw Object.assign(new Error(), { code: "QUOTE_NOT_PAYABLE" });
        current = { quoteNumber, email };
        set(summary, "quoteNumber", String(q.quoteNumber || quoteNumber));
        set(summary, "description", String(q.description || "ElaraRise services"));
        set(summary, "amount", rupees(q.amountPaise));
        payBtn.textContent = "Pay " + rupees(q.amountPaise) + " securely";
        agree.checked = false;
        payNote.textContent = "";
        lookup.hidden = true;
        summary.hidden = false;
        const heading = summary.querySelector("h2");
        if (heading) { heading.setAttribute("tabindex", "-1"); heading.focus(); }
      } catch (e) {
        say(note, "err", e.code);
      } finally {
        btn.disabled = false;
      }
    });

    summary.querySelector('[data-action="back"]').addEventListener("click", () => {
      summary.hidden = true;
      lookup.hidden = false;
      note.textContent = "";
    });

    payBtn.addEventListener("click", async () => {
      if (!current) return;
      if (!agree.checked) {
        payNote.className = "form-note err";
        payNote.textContent = "Please agree to the Terms of Service and the Cancellation and Refund Policy.";
        return;
      }
      payBtn.disabled = true;
      payNote.className = "form-note";
      payNote.textContent = "Opening the secure payment page\u2026";
      try {
        const r = await call(base, "/website-payments/start", { body: current });
        if (r.redirectUrl === null && typeof r.merchantOrderId === "string" && ORDER_RE.test(r.merchantOrderId)) {
          window.location.assign("/pay/status?order=" + encodeURIComponent(r.merchantOrderId));
          return;
        }
        let url;
        try { url = new URL(r.redirectUrl); } catch { url = null; }
        if (!url || url.protocol !== "https:" || !PAYPAGE_HOSTS.some((re) => re.test(url.hostname))) {
          throw Object.assign(new Error(), { code: "PAYMENTS_UNAVAILABLE" });
        }
        window.location.assign(r.redirectUrl);
      } catch (e) {
        say(payNote, "err", e.code);
        payBtn.disabled = false;
      }
    });
  }

  // ---------- /pay/status ----------
  function initStatus() {
    const box = document.getElementById("pay-status");
    if (!box) return;
    const base = apiBase(box);
    const order = new URLSearchParams(location.search).get("order") || "";
    const recheck = box.querySelector('[data-action="recheck"]');
    const retry = box.querySelector('[data-action="retry"]');
    const details = box.querySelector('[data-field="details"]');
    let tries = 0;
    let timer = null;

    const show = (state, title, message) => {
      box.dataset.state = state;
      set(box, "title", title);
      set(box, "message", message);
    };

    if (!base) {
      show("unavailable", "Online payment opens soon", "Contact us with your quote number for current payment options.");
      return;
    }

    if (!ORDER_RE.test(order)) {
      show("failed", "We could not find this payment", "Open this page from the payment page, or write to us with your quote number.");
      retry.hidden = false;
      return;
    }

    const check = async () => {
      tries += 1;
      recheck.hidden = true;
      try {
        const s = await call(base, `/website-payments/${encodeURIComponent(order)}/status`);
        if (s.quoteNumber) {
          set(box, "quoteNumber", String(s.quoteNumber));
          set(box, "amount", Number.isInteger(s.amountPaise) ? rupees(s.amountPaise) : "");
          set(box, "reference", order);
          details.hidden = false;
          if (QUOTE_RE.test(String(s.quoteNumber))) retry.href = "/pay?quote=" + encodeURIComponent(String(s.quoteNumber));
        }
        if (s.state === "COMPLETED") {
          show("paid", "Payment received. Thank you.", "We give you access, or confirm the next steps, by email within 1 working day. Keep the reference below for your records.");
          retry.hidden = true;
          return;
        }
        if (s.state === "REVIEW") {
          show("pending", "Payment under review", "Contact us with the reference below if you need help. Please do not pay again while we check it.");
          recheck.hidden = false;
          return;
        }
        if (s.state === "FAILED") {
          show("failed", "The payment did not go through", "You can try again. If your account was debited, contact us with the payment reference.");
          retry.hidden = false;
          return;
        }
        if (tries < 20) {
          show("checking", "Confirming your payment\u2026", "We will keep checking if you leave this page. Save the reference so you can check again later.");
          timer = setTimeout(check, 3000);
        } else {
          show("pending", "Still confirming", "Your bank has not confirmed the payment yet. Check again in a few minutes. Do not pay twice.");
          recheck.hidden = false;
        }
      } catch (e) {
        show("pending", "We could not check the payment right now", MESSAGES[e.code] || MESSAGES.DEFAULT);
        recheck.hidden = false;
      }
    };

    recheck.addEventListener("click", () => { tries = 0; clearTimeout(timer); check(); });
    check();
  }

  document.addEventListener("DOMContentLoaded", () => {
    initPay();
    initStatus();
  });
})();
