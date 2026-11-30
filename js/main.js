/* =========================================================
   Yankee Electrical Contractor INC.
   Shared site behaviour
   ========================================================= */

(function () {
  "use strict";

  const header = document.querySelector("[data-header]");
  const menuToggle = document.querySelector("[data-menu-toggle]");
  const nav = document.querySelector("[data-nav]");
  const mobileQuery = window.matchMedia("(max-width: 980px)");

  /* Header elevation on scroll */
  if (header) {
    const setHeaderState = function () {
      header.classList.toggle("scrolled", window.scrollY > 8);
    };
    setHeaderState();
    window.addEventListener("scroll", setHeaderState, { passive: true });
  }

  /* Mobile navigation */
  if (menuToggle && nav) {
    const setMenuState = function (open, returnFocus) {
      nav.classList.toggle("is-open", open);
      menuToggle.setAttribute("aria-expanded", String(open));
      menuToggle.setAttribute("aria-label", open ? "Close navigation menu" : "Open navigation menu");
      document.body.classList.toggle("nav-open", open);

      if (!open && returnFocus) {
        menuToggle.focus();
      }
    };

    menuToggle.addEventListener("click", function () {
      const isOpen = menuToggle.getAttribute("aria-expanded") === "true";
      setMenuState(!isOpen, false);
    });

    nav.querySelectorAll("a").forEach(function (link) {
      link.addEventListener("click", function () {
        if (mobileQuery.matches) {
          setMenuState(false, false);
        }
      });
    });

    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape" && menuToggle.getAttribute("aria-expanded") === "true") {
        setMenuState(false, true);
      }
    });

    document.addEventListener("click", function (event) {
      if (
        mobileQuery.matches &&
        menuToggle.getAttribute("aria-expanded") === "true" &&
        !nav.contains(event.target) &&
        !menuToggle.contains(event.target)
      ) {
        setMenuState(false, false);
      }
    });

    const handleBreakpointChange = function (event) {
      if (!event.matches) {
        setMenuState(false, false);
      }
    };

    if (typeof mobileQuery.addEventListener === "function") {
      mobileQuery.addEventListener("change", handleBreakpointChange);
    } else {
      mobileQuery.addListener(handleBreakpointChange);
    }
  }

  /* Current year in footer */
  document.querySelectorAll("[data-year]").forEach(function (element) {
    element.textContent = String(new Date().getFullYear());
  });

  /* Quote form */
  const form = document.querySelector("[data-quote-form]");

  if (form) {
    const status = form.querySelector("[data-form-status]");
    const success = document.querySelector("[data-form-success]");
    const resetButton = document.querySelector("[data-reset-form]");
    const submitButton = form.querySelector("[data-submit]");
    const submitLabel = form.querySelector("[data-submit-label]");
    const emailField = form.querySelector("[data-email]");
    const replyToField = form.querySelector("[data-replyto]");
    const serviceField = form.querySelector("[data-service]");
    const defaultSubmitText = submitLabel ? submitLabel.textContent : "Request my free quote";
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const scrollBehavior = reduceMotion ? "auto" : "smooth";

    const syncReplyTo = function () {
      if (emailField && replyToField) {
        replyToField.value = emailField.value.trim();
      }
    };

    if (emailField && replyToField) {
      emailField.addEventListener("input", syncReplyTo);
      syncReplyTo();
    }

    /* Preselect a service from links such as contact.html?service=Potlights#quote */
    if (serviceField) {
      const requestedService = new URLSearchParams(window.location.search).get("service");
      if (requestedService) {
        const normalizedRequest = requestedService.trim().toLowerCase();
        const matchedOption = Array.from(serviceField.options).find(function (option) {
          return (
            option.value &&
            (option.value.toLowerCase() === normalizedRequest ||
              option.textContent.trim().toLowerCase() === normalizedRequest)
          );
        });

        if (matchedOption) {
          serviceField.value = matchedOption.value;
        }
      }
    }

    const setLoading = function (loading) {
      if (submitButton) {
        submitButton.disabled = loading;
        submitButton.setAttribute("aria-busy", String(loading));
      }
      if (submitLabel) {
        submitLabel.textContent = loading ? "Sending request..." : defaultSubmitText;
      }
    };

    const showStatus = function (message, type) {
      if (!status) {
        return;
      }
      status.className = "form-status form-status--" + type;
      if (type === "error") {
        status.innerHTML =
          'We could not send your request. Please try again, or call <a href="tel:+16475262050">647-526-2050</a>.';
      } else {
        status.textContent = message;
      }
      status.hidden = false;
    };

    form.addEventListener("submit", async function (event) {
      event.preventDefault();

      if (!form.reportValidity()) {
        return;
      }

      if (!window.fetch) {
        form.submit();
        return;
      }

      syncReplyTo();

      const payload = {};
      new FormData(form).forEach(function (value, key) {
        if (key === "_honey") {
          return;
        }
        if (typeof value === "string" && value.trim() === "") {
          return;
        }
        payload[key] = value;
      });

      const action = form.getAttribute("action") || "";
      const ajaxEndpoint = action.replace("https://formsubmit.co/", "https://formsubmit.co/ajax/");

      setLoading(true);
      if (success) {
        success.hidden = true;
      }
      showStatus("Sending your request...", "pending");

      try {
        const response = await fetch(ajaxEndpoint, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Accept: "application/json"
          },
          body: JSON.stringify(payload)
        });

        let result = {};
        try {
          result = await response.json();
        } catch (error) {
          result = {};
        }

        if (!response.ok) {
          throw new Error(result.message || "The request could not be sent.");
        }

        form.hidden = true;
        if (status) {
          status.hidden = true;
        }

        if (success) {
          success.hidden = false;
          success.focus({ preventScroll: true });
          success.scrollIntoView({ behavior: scrollBehavior, block: "center" });
        }
      } catch (error) {
        showStatus("", "error");
      } finally {
        setLoading(false);
      }
    });

    if (resetButton) {
      resetButton.addEventListener("click", function () {
        form.reset();
        syncReplyTo();
        if (success) {
          success.hidden = true;
        }
        if (status) {
          status.hidden = true;
          status.textContent = "";
          status.className = "form-status";
        }
        form.hidden = false;
        const firstField = form.querySelector("input:not([type='hidden']), select, textarea");
        form.scrollIntoView({ behavior: scrollBehavior, block: "center" });
        if (firstField) {
          window.setTimeout(function () {
            firstField.focus({ preventScroll: true });
          }, 0);
        }
      });
    }
  }
})();
