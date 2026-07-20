// content.js
// Main entry point and orchestrator for the Dark Mode extension

// Run initialization
init();

async function init() {
  // Listen for direct runtime messages from the extension popup
  if (typeof chrome !== 'undefined' && chrome.runtime && chrome.runtime.onMessage) {
    chrome.runtime.onMessage.addListener(handleMessage);
  }

  // Check tab persistence state from the background service worker on load/navigation
  safeSendMessage({ type: 'GET_TAB_STATE' }, (response) => {
    const isRuneScapeWiki = window.location.hostname.includes('runescape.wiki');
    const isWikipedia = window.location.hostname.includes('wikipedia.org') || window.location.hostname.includes('wikimedia.org');
    
    if (response) {
      const enabled = response.enabled;
      const wasReloaded = response.wasReloaded; // Circuit breaker to prevent reload loops

      if (enabled) {
        // Tab is enabled. Ensure Wiki theme matches or apply normal dark mode
        if (isRuneScapeWiki && !isMediaWikiDark() && !wasReloaded) {
          reloadForMediaWiki('dark');
        } else if (isWikipedia && !isWikipediaDark() && !wasReloaded) {
          reloadForWikipedia('dark');
        } else {
          applyDarkMode();
        }
      } else {
        // Tab is disabled. Ensure Wiki resets theme back to light if it was overridden
        if (isRuneScapeWiki && isMediaWikiDark() && !wasReloaded) {
          reloadForMediaWiki('light');
        } else if (isWikipedia && isWikipediaDark() && !wasReloaded) {
          reloadForWikipedia('light');
        }
      }
    }
  });
}

// Direct message listener to react to popup toggle instantly
function handleMessage(message, sender, sendResponse) {
  if (message.action === 'setDarkMode') {
    isEnabled = message.enabled === true;
    const isRuneScapeWiki = window.location.hostname.includes('runescape.wiki');
    const isWikipedia = window.location.hostname.includes('wikipedia.org') || window.location.hostname.includes('wikimedia.org');

    if (isEnabled) {
      if (isRuneScapeWiki && !isMediaWikiDark()) {
        reloadForMediaWiki('dark');
      } else if (isWikipedia && !isWikipediaDark()) {
        reloadForWikipedia('dark');
      } else {
        applyDarkMode();
      }
    } else {
      if (isRuneScapeWiki && isMediaWikiDark()) {
        reloadForMediaWiki('light');
      } else if (isWikipedia && isWikipediaDark()) {
        reloadForWikipedia('light');
      } else {
        removeDarkMode();
      }
    }
  }
}

// Enable dark mode, inject baseline CSS, and start element processor
function applyDarkMode() {
  isEnabled = true;
  isUsingNativeDark = false;
  lastToggleTime = Date.now();
  processedElements = new WeakSet(); // Clear cache for a fresh scan

  // 1. Inject baseline dark style sheet IMMEDIATELY for 0ms instant visual darkening
  injectDefaultStyle();

  const isRuneScapeWiki = window.location.hostname.includes('runescape.wiki');
  const isWikipedia = window.location.hostname.includes('wikipedia.org') || window.location.hostname.includes('wikimedia.org');

  if (isRuneScapeWiki || isWikipedia) {
    syncLocalStorageTheme(true);
    syncCookiesTheme(true);
    safeSendMessage({ type: 'SYNC_THEME_COOKIE', theme: 'dark' });
  }

  // 2. Check if the site supports a native dark theme
  activateNativeDarkTheme();

  // 3. Sync local storage and cookie preferences in background
  syncLocalStorageTheme(true);
  syncCookiesTheme(true);
  safeSendMessage({ type: 'SYNC_THEME_COOKIE', theme: 'dark' });

  // 4. Override active CSS custom variables globally
  overrideCssVariables();

  // 5. Override prefers-color-scheme media queries across loaded stylesheets
  overrideMediaQueries(true);

  // 6. Start MutationObserver to capture dynamically injected nodes immediately
  startObserver();

  // 7. Initial DOM scan pass
  const existingElements = getElementsRecursive([document.documentElement]);
  processElements(existingElements);
  triggerScan();

  // 8. Schedule safety re-scans to handle late dynamic framework hydration (React, Vue, Next.js)
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', triggerScan);
  } else {
    triggerScan();
  }

  window.addEventListener('load', triggerScan);
  
  setTimeout(triggerScan, 500);
  setTimeout(triggerScan, 1500);
  setTimeout(triggerScan, 3000);

  // Safety correction passes to guarantee button/tab light text contrast
  setTimeout(runCorrectionPass, 150);
  setTimeout(runCorrectionPass, 300);
  setTimeout(runCorrectionPass, 600);
  setTimeout(runCorrectionPass, 1200);
  setTimeout(runCorrectionPass, 2500);
}

// Scans full body for un-processed elements
function triggerScan() {
  if (!isEnabled || isUsingNativeDark) return;

  // Clear cache for late dynamic framework hydrations within 4s of page load or manual toggle
  const timeSinceStart = Date.now() - startTime;
  const timeSinceToggle = lastToggleTime > 0 ? (Date.now() - lastToggleTime) : 99999;
  if (timeSinceStart < 4000 || timeSinceToggle < 4000) {
    processedElements = new WeakSet();
  }

  const body = document.body;
  if (body) {
    processElements(getElementsRecursive([body]));
  }
}

// Check if website has built-in dark classes or data attributes and activate them natively
function activateNativeDarkTheme() {
  const root = document.documentElement;
  const body = document.body;
  let activated = false;

  const isRuneScapeWiki = window.location.hostname.includes('runescape.wiki');
  if (isRuneScapeWiki && isMediaWikiDark()) {
    return true;
  }

  const isWikipedia = window.location.hostname.includes('wikipedia.org') || window.location.hostname.includes('wikimedia.org');
  if (isWikipedia && isWikipediaDark()) {
    return true;
  }

  const themeNames = ['light', 'default', 'day', 'white', 'auto', 'system', 'standard'];

  if (root) {
    // Set color-scheme CSS property
    root.style.setProperty('color-scheme', 'dark', 'important');

    // Popular UI frameworks explicit data attributes
    const themeAttr = root.getAttribute('data-theme');
    if (themeAttr && themeNames.includes(themeAttr.toLowerCase())) {
      if (!root.hasAttribute('data-orig-theme')) root.setAttribute('data-orig-theme', themeAttr);
      root.setAttribute('data-theme', 'dark');
      activated = true;
    }

    const colorModeAttr = root.getAttribute('data-color-mode');
    if (colorModeAttr && themeNames.includes(colorModeAttr.toLowerCase())) {
      if (!root.hasAttribute('data-orig-color-mode')) root.setAttribute('data-orig-color-mode', colorModeAttr);
      root.setAttribute('data-color-mode', 'dark');
      activated = true;
    }

    const bsThemeAttr = root.getAttribute('data-bs-theme');
    if (bsThemeAttr && themeNames.includes(bsThemeAttr.toLowerCase())) {
      if (!root.hasAttribute('data-orig-bs-theme')) root.setAttribute('data-orig-bs-theme', bsThemeAttr);
      root.setAttribute('data-bs-theme', 'dark');
      activated = true;
    }
  }

  if (body) {
    body.style.setProperty('color-scheme', 'dark', 'important');

    const themeAttr = body.getAttribute('data-theme');
    if (themeAttr && themeNames.includes(themeAttr.toLowerCase())) {
      if (!body.hasAttribute('data-orig-theme')) body.setAttribute('data-orig-theme', themeAttr);
      body.setAttribute('data-theme', 'dark');
      activated = true;
    }

    const colorModeAttr = body.getAttribute('data-color-mode');
    if (colorModeAttr && themeNames.includes(colorModeAttr.toLowerCase())) {
      if (!body.hasAttribute('data-orig-color-mode')) body.setAttribute('data-orig-color-mode', colorModeAttr);
      body.setAttribute('data-color-mode', 'dark');
      activated = true;
    }

    const bsThemeAttr = body.getAttribute('data-bs-theme');
    if (bsThemeAttr && themeNames.includes(bsThemeAttr.toLowerCase())) {
      if (!body.hasAttribute('data-orig-bs-theme')) body.setAttribute('data-orig-bs-theme', bsThemeAttr);
      body.setAttribute('data-bs-theme', 'dark');
      activated = true;
    }
  }

  return activated;
}

// Remove all dark mode styles and revert elements back to normal
function removeDarkMode() {
  isEnabled = false;
  
  // Stop MutationObserver
  if (observer) {
    observer.disconnect();
    observer = null;
  }

  deactivateNativeDarkTheme();
  removeEngineOverrides();
  
  processedElements = new WeakSet();
  pendingNodes = [];
  pendingAttributeNodes = [];
  if (pendingTimeout) {
    cancelAnimationFrame(pendingTimeout);
    pendingTimeout = null;
  }
  isUsingNativeDark = false;
}

// Revert native dark mode classes and attributes back to original values
function deactivateNativeDarkTheme() {
  const root = document.documentElement;
  const body = document.body;

  syncLocalStorageTheme(false);
  syncCookiesTheme(false);
  safeSendMessage({ type: 'SYNC_THEME_COOKIE', theme: 'light' });

  if (root) {
    const origClass = root.getAttribute('data-orig-class');
    if (origClass !== null) {
      root.className = origClass;
      root.removeAttribute('data-orig-class');
    } else {
      root.classList.remove('dark', 'theme-dark', 'dark-theme', 'dark-mode', 'wgl-theme-dark', 'wgl-theme-dark', 'skin-theme-clientpref-night');
    }

    const origTheme = root.getAttribute('data-orig-theme');
    if (origTheme) {
      root.setAttribute('data-theme', origTheme);
      root.removeAttribute('data-orig-theme');
    } else {
      root.removeAttribute('data-theme');
    }

    const origColorMode = root.getAttribute('data-orig-color-mode');
    if (origColorMode) {
      root.setAttribute('data-color-mode', origColorMode);
      root.removeAttribute('data-orig-color-mode');
    } else {
      root.removeAttribute('data-color-mode');
    }

    const origBsTheme = root.getAttribute('data-orig-bs-theme');
    if (origBsTheme) {
      root.setAttribute('data-bs-theme', origBsTheme);
      root.removeAttribute('data-orig-bs-theme');
    } else {
      root.removeAttribute('data-bs-theme');
    }

    root.style.removeProperty('color-scheme');
  }

  if (body) {
    const origClass = body.getAttribute('data-orig-class');
    if (origClass !== null) {
      body.className = origClass;
      body.removeAttribute('data-orig-class');
    } else {
      body.classList.remove('dark', 'theme-dark', 'dark-theme', 'dark-mode', 'wgl-theme-dark', 'wgl-theme-dark', 'skin-theme-clientpref-night');
    }

    const origTheme = body.getAttribute('data-orig-theme');
    if (origTheme) {
      body.setAttribute('data-theme', origTheme);
      body.removeAttribute('data-orig-theme');
    } else {
      body.removeAttribute('data-theme');
    }

    const origColorMode = body.getAttribute('data-color-mode');
    if (origColorMode) {
      body.setAttribute('data-color-mode', origColorMode);
      body.removeAttribute('data-orig-color-mode');
    } else {
      body.removeAttribute('data-color-mode');
    }

    const origBsTheme = body.getAttribute('data-orig-bs-theme');
    if (origBsTheme) {
      body.setAttribute('data-bs-theme', origBsTheme);
      body.removeAttribute('data-orig-bs-theme');
    } else {
      body.removeAttribute('data-bs-theme');
    }

    body.style.removeProperty('color-scheme');
  }
}

// Revert all dark mode engine changes (inline styles, variables, baseline stylesheet)
function removeEngineOverrides() {
  const defaultStyle = document.getElementById(DEFAULT_STYLE_ID);
  if (defaultStyle) {
    defaultStyle.remove();
  }

  // Restore prefers-color-scheme media queries
  overrideMediaQueries(false);

  // Restore modified CSS custom variables
  const allElements = getElementsRecursive([document.documentElement]);
  for (const el of allElements) {
    if (!el || el.nodeType !== Node.ELEMENT_NODE) continue;

    revertStyles(el);

    // Restore CSS variables
    if (el.attributes) {
      const attrsToRemove = [];
      for (let i = 0; i < el.attributes.length; i++) {
        const attr = el.attributes[i];
        if (attr.name.startsWith('data-dark-var-')) {
          const varName = `--${attr.name.replace('data-dark-var-', '')}`;
          const origVal = attr.value;
          el.style.setProperty(varName, origVal);
          attrsToRemove.push(attr.name);
        }
      }
      for (const name of attrsToRemove) {
        el.removeAttribute(name);
      }
    }
  }
}

// Captured load event listener: instantly re-evaluates text contrast when images/pictures finish loading
document.addEventListener('load', (event) => {
  if (!isEnabled) return;
  if (event.target && event.target.tagName && ['IMG', 'PICTURE'].includes(event.target.tagName.toLowerCase())) {
    const cardParent = clearCardCache(event.target);
    if (cardParent) {
      processElements([cardParent]);
    }
  }
}, true);
