/* =========================================================
   Yankee Electrical Contractor INC.
   Cookie consent banner + preference storage

   The saved choice is exposed for future optional scripts:

   if (window.YankeeConsent.allowsOptionalCookies()) {
     // Load optional analytics or other cookie-based tools here.
   }

   document.addEventListener("yankee:consentchange", function (event) {
     // event.detail.choice is "accepted" or "declined".
   });
   ========================================================= */

(function () {
  "use strict";

  const STORAGE_KEY = "yankee_cookie_consent";
  const CONSENT_VERSION = 1;
  const VALID_CHOICES = ["accepted", "declined"];
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  let currentConsent = readConsent();
  let banner = null;
  let hideTimer = null;
  let statusRegion = null;

  function clearGoogleAdsCookies() {
    var host = window.location.hostname.replace(/^www\./, "");
    var domains = ["", "; domain=." + host];

    document.cookie.split(";").forEach(function (cookie) {
      var name = cookie.split("=")[0].trim();
      if (name.indexOf("_gcl_") !== 0 && name.indexOf("_gac_") !== 0) {
        return;
      }

      domains.forEach(function (domain) {
        try {
          document.cookie = name + "=; Max-Age=0; path=/" + domain + "; SameSite=Lax";
        } catch (error) {
          /* Ignore cookies that cannot be cleared from this domain. */
        }
      });
    });
  }

  function updateGoogleConsent(granted) {
    if (typeof window.gtag !== "function") {
      return;
    }

    window.gtag("consent", "update", {
      ad_storage: granted ? "granted" : "denied",
      ad_user_data: granted ? "granted" : "denied",
      ad_personalization: granted ? "granted" : "denied",
      analytics_storage: granted ? "granted" : "denied"
    });
  }

  function runConsentState(choice) {
    var granted = choice === "accepted";
    updateGoogleConsent(granted);
    if (!granted) {
      clearGoogleAdsCookies();
    }
  }

  function readConsent() {
    try {
      const stored = window.localStorage.getItem(STORAGE_KEY);
      if (!stored) {
        return null;
      }

      const parsed = JSON.parse(stored);
      if (
        parsed &&
        parsed.version === CONSENT_VERSION &&
        VALID_CHOICES.includes(parsed.choice) &&
        typeof parsed.savedAt === "string"
      ) {
        return parsed;
      }
    } catch (error) {
      return null;
    }

    return null;
  }

  function writeConsent(choice) {
    const consent = {
      version: CONSENT_VERSION,
      choice: choice,
      savedAt: new Date().toISOString()
    };

    currentConsent = consent;

    runConsentState(choice);

    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(consent));
    } catch (error) {
      /* Storage can be unavailable in strict privacy modes. The choice still
         applies for the current page view. */
    }

    document.documentElement.setAttribute("data-cookie-consent", choice);
    document.dispatchEvent(
      new CustomEvent("yankee:consentchange", {
        detail: consent
      })
    );

    if (statusRegion) {
      statusRegion.textContent =
        "Your cookie preference has been saved. You can change it anytime using Cookie Settings in the footer.";
    }

    hideBanner();
  }

  function showBanner(options) {
    const settings = options || {};

    if (!banner) {
      return;
    }

    if (hideTimer) {
      window.clearTimeout(hideTimer);
      hideTimer = null;
    }

    banner.classList.remove("is-closing");
    banner.hidden = false;

    if (settings.focus) {
      const acceptButton = banner.querySelector("[data-cookie-accept]");
      if (acceptButton) {
        acceptButton.focus({ preventScroll: true });
      }
    }
  }

  function hideBanner() {
    if (!banner) {
      return;
    }

    banner.classList.add("is-closing");
    hideTimer = window.setTimeout(function () {
      banner.hidden = true;
      banner.classList.remove("is-closing");
      hideTimer = null;
    }, reduceMotion ? 0 : 240);
  }

  function createBanner() {
    if (banner) {
      return;
    }

    const wrapper = document.createElement("div");
    wrapper.innerHTML = `
      <section class="cookie-banner" data-cookie-banner hidden aria-labelledby="cookie-banner-title" aria-describedby="cookie-banner-copy">
        <div class="cookie-banner__inner">
          <span class="cookie-banner__icon" aria-hidden="true">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M12 3 4.5 6v5.3c0 4.5 3.1 8.1 7.5 9.7 4.4-1.6 7.5-5.2 7.5-9.7V6L12 3Z" stroke-linejoin="round"/><path d="m8.8 12 2.1 2.1 4.3-4.3" stroke-linecap="round" stroke-linejoin="round"/></svg>
          </span>
          <div class="cookie-banner__content">
            <h2 id="cookie-banner-title">Your cookie choices.</h2>
            <p class="cookie-banner__copy" id="cookie-banner-copy">This site uses essential storage to work. We use Google Ads to measure advertising; advertising and analytics cookies stay off until you accept optional cookies. Read our <a href="privacy.html#cookies">Privacy Policy</a>. You can change your choice anytime using Cookie Settings in the footer.</p>
          </div>
          <div class="cookie-banner__actions">
            <button class="btn btn--light" type="button" data-cookie-decline aria-label="Decline optional cookies">Decline</button>
            <button class="btn btn--orange" type="button" data-cookie-accept aria-label="Accept optional cookies">Accept</button>
          </div>
        </div>
      </section>
      <p class="sr-only" role="status" aria-live="polite" data-cookie-status></p>
    `.trim();

    const fragment = document.createDocumentFragment();
    while (wrapper.firstChild) {
      fragment.appendChild(wrapper.firstChild);
    }

    const skipLink = document.querySelector(".skip-link");
    if (skipLink) {
      skipLink.parentNode.insertBefore(fragment, skipLink.nextSibling);
    } else {
      document.body.prepend(fragment);
    }

    banner = document.querySelector("[data-cookie-banner]");
    statusRegion = document.querySelector("[data-cookie-status]");

    const acceptButton = banner.querySelector("[data-cookie-accept]");
    const declineButton = banner.querySelector("[data-cookie-decline]");

    if (acceptButton) {
      acceptButton.addEventListener("click", function () {
        writeConsent("accepted");
      });
    }

    if (declineButton) {
      declineButton.addEventListener("click", function () {
        writeConsent("declined");
      });
    }
  }

  function initialise() {
    createBanner();

    document.documentElement.setAttribute(
      "data-cookie-consent",
      currentConsent ? currentConsent.choice : "unset"
    );

    if (currentConsent) {
      runConsentState(currentConsent.choice);
    }

    document.addEventListener("click", function (event) {
      const trigger = event.target.closest("[data-cookie-settings]");
      if (!trigger) {
        return;
      }
      event.preventDefault();
      showBanner({ focus: true });
    });

    if (!currentConsent) {
      window.setTimeout(function () {
        showBanner();
      }, 250);
    }
  }

  window.YankeeConsent = Object.freeze({
    getConsent: function () {
      return currentConsent ? Object.assign({}, currentConsent) : null;
    },
    allowsOptionalCookies: function () {
      return Boolean(currentConsent && currentConsent.choice === "accepted");
    },
    openPreferences: function () {
      showBanner({ focus: true });
    },
    reset: function () {
      try {
        window.localStorage.removeItem(STORAGE_KEY);
      } catch (error) {
        /* Ignore storage errors. */
      }
      currentConsent = null;
      document.documentElement.setAttribute("data-cookie-consent", "unset");
      runConsentState("declined");
      showBanner({ focus: true });
    }
  });

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initialise);
  } else {
    initialise();
  }
})();
