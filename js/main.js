/* ==========================================================================
   Making A Difference — site script
   ========================================================================== */

/* --------------------------------------------------------------------------
   BUSINESS DETAILS — fill these in once and every page updates.
   Anything left as an empty string keeps its [placeholder] on the page.
   -------------------------------------------------------------------------- */
const BUSINESS = {
  phone: "",        // e.g. "(555) 123-4567"
  email: "",        // e.g. "hello@yourdomain.com"
  area: "",         // e.g. "Chicago, IL & surrounding areas"
  hours: "",        // e.g. "Mon–Sat, 7am – 7pm"

  // Optional: a form service URL (e.g. https://formspree.io/f/xxxxxx).
  // If empty, the quote form opens the visitor's email app addressed to `email`.
  formEndpoint: ""
};

document.documentElement.classList.add("js");

document.addEventListener("DOMContentLoaded", () => {
  fillBusinessDetails();
  setupNav();
  setupReveal();
  setupQuoteForm();

  document.querySelectorAll("[data-year]").forEach((el) => {
    el.textContent = new Date().getFullYear();
  });
});

/* ---------- Business details ---------- */

function fillBusinessDetails() {
  document.querySelectorAll("[data-biz]").forEach((el) => {
    const key = el.dataset.biz;
    const value = BUSINESS[key];
    if (!value) return;

    el.textContent = value;
    if (el.tagName === "A") {
      if (key === "phone") el.href = "tel:" + value.replace(/[^\d+]/g, "");
      if (key === "email") el.href = "mailto:" + value;
    }
  });
}

/* ---------- Mobile navigation ---------- */

function setupNav() {
  const toggle = document.querySelector(".nav-toggle");
  const nav = document.querySelector(".site-nav");
  if (!toggle || !nav) return;

  const setOpen = (open) => {
    nav.classList.toggle("open", open);
    toggle.setAttribute("aria-expanded", String(open));
  };

  toggle.addEventListener("click", () => setOpen(!nav.classList.contains("open")));
  nav.addEventListener("click", (e) => { if (e.target.closest("a")) setOpen(false); });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") setOpen(false); });
  window.addEventListener("resize", () => { if (window.innerWidth > 900) setOpen(false); });
}

/* ---------- Reveal on scroll ---------- */

function setupReveal() {
  const items = document.querySelectorAll(".reveal");
  if (!items.length) return;

  if (!("IntersectionObserver" in window)) {
    items.forEach((el) => el.classList.add("in"));
    return;
  }

  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add("in");
      observer.unobserve(entry.target);
    });
  }, { threshold: 0.12, rootMargin: "0px 0px -40px 0px" });

  items.forEach((el) => observer.observe(el));
}

/* ---------- Quote form ---------- */

function setupQuoteForm() {
  const form = document.querySelector("#quote-form");
  if (!form) return;

  const status = form.querySelector(".form-status");
  const showStatus = (message) => {
    status.textContent = message;
    status.classList.add("show");
    status.scrollIntoView({ behavior: "smooth", block: "nearest" });
  };

  const validate = () => {
    let firstInvalid = null;
    form.querySelectorAll("[required]").forEach((input) => {
      const field = input.closest(".field");
      const ok = input.checkValidity();
      field.classList.toggle("invalid", !ok);
      input.setAttribute("aria-invalid", String(!ok));
      if (!ok && !firstInvalid) firstInvalid = input;
    });
    if (firstInvalid) firstInvalid.focus();
    return !firstInvalid;
  };

  form.addEventListener("input", (e) => {
    const field = e.target.closest(".field.invalid");
    if (field && e.target.checkValidity()) {
      field.classList.remove("invalid");
      e.target.setAttribute("aria-invalid", "false");
    }
  });

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (!validate()) return;

    const data = new FormData(form);

    if (BUSINESS.formEndpoint) {
      const button = form.querySelector("button[type=submit]");
      button.disabled = true;
      try {
        const res = await fetch(BUSINESS.formEndpoint, {
          method: "POST",
          headers: { Accept: "application/json" },
          body: data
        });
        if (!res.ok) throw new Error("Request failed: " + res.status);
        form.reset();
        showStatus("Thank you — your request is in. We will be in touch shortly with your quote.");
      } catch (err) {
        showStatus("Sorry, something went wrong sending your request. Please call or email us directly.");
      } finally {
        button.disabled = false;
      }
      return;
    }

    if (BUSINESS.email) {
      const lines = [];
      form.querySelectorAll("[name]").forEach((input) => {
        if (!input.value) return;
        const label = form.querySelector('label[for="' + input.id + '"]');
        const name = label ? label.textContent.replace("*", "").trim() : input.name;
        lines.push(name + ": " + input.value);
      });
      window.location.href =
        "mailto:" + BUSINESS.email +
        "?subject=" + encodeURIComponent("Quote request — " + data.get("name")) +
        "&body=" + encodeURIComponent(lines.join("\n"));
      showStatus("Your email app should now be open with your request ready to send.");
      return;
    }

    showStatus("This form is not connected yet. Add an email address or form endpoint in js/main.js.");
  });
}
