/* ==========================================================================
   Making A Difference — site script
   ========================================================================== */

/* --------------------------------------------------------------------------
   BUSINESS DETAILS — fill these in once and every page updates.
   Anything left as an empty string keeps its [placeholder] on the page.
   -------------------------------------------------------------------------- */
const BUSINESS = {
  phone: "(219) 304-3211",
  email: "ron@makingadifferencemanagement.com",
  area: "",         // e.g. "Chicago, IL & surrounding areas"
  hours: "",        // e.g. "Mon–Sat, 7am – 7pm"

  // Quote form delivery (Web3Forms). Get a free access key at https://web3forms.com
  // by entering the email above; the key is emailed to that inbox. Paste it here.
  // While the key is empty, the form shows an email link instead of sending.
  formEndpoint: "https://api.web3forms.com/submit",
  formAccessKey: ""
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
  const showStatus = (message, isHtml) => {
    if (isHtml) status.innerHTML = message;
    else status.textContent = message;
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

    const mailtoLink = () => {
      const lines = [];
      form.querySelectorAll("[name]").forEach((input) => {
        if (!input.value || input.type === "hidden" || input.name === "botcheck") return;
        const label = form.querySelector('label[for="' + input.id + '"]');
        const name = label ? label.textContent.replace("*", "").trim() : input.name;
        lines.push(name + ": " + input.value);
      });
      return (
        "mailto:" + BUSINESS.email +
        "?subject=" + encodeURIComponent("Quote request — " + data.get("name")) +
        "&body=" + encodeURIComponent(lines.join("\n"))
      );
    };

    const showFallback = (lead) => {
      const parts = [lead];
      if (BUSINESS.email) {
        parts.push('<a href="' + mailtoLink() + '">Send your request by email</a>');
      }
      if (BUSINESS.phone) {
        parts.push('or call <a href="tel:' + BUSINESS.phone.replace(/[^\d+]/g, "") + '">' + BUSINESS.phone + "</a>");
      }
      showStatus(parts.join(" ") + ".", true);
    };

    if (BUSINESS.formEndpoint && BUSINESS.formAccessKey) {
      const button = form.querySelector("button[type=submit]");
      button.disabled = true;
      data.append("access_key", BUSINESS.formAccessKey);
      try {
        const res = await fetch(BUSINESS.formEndpoint, {
          method: "POST",
          headers: { Accept: "application/json" },
          body: data
        });
        const result = await res.json().catch(() => ({}));
        if (!res.ok || result.success === false || result.success === "false") {
          throw new Error(result.message || "Request failed: " + res.status);
        }
        form.reset();
        showStatus("Thank you — your request is in. We will be in touch shortly with your quote.");
      } catch (err) {
        console.warn("Quote form:", err);
        showFallback("Sorry, our online form could not send your request right now.");
      } finally {
        button.disabled = false;
      }
      return;
    }

    showFallback("Our online form is being set up.");
  });
}
