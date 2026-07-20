// src/utils.js
// Utility helpers for messaging, theme syncing, MediaWiki/Wikipedia detection, color parsing, and media queries

// Safe extension runtime message dispatcher (silently catches context invalidation errors)
function safeSendMessage(msg, callback) {
  try {
    if (typeof chrome !== 'undefined' && chrome.runtime && typeof chrome.runtime.sendMessage === 'function') {
      chrome.runtime.sendMessage(msg, (response) => {
        if (chrome.runtime.lastError) {
          // Ignore context invalidations
        }
        if (typeof callback === 'function') {
          callback(response);
        }
      });
    }
  } catch (e) {
    // Ignore context invalidations
  }
}

// MediaWiki Helper: check if built-in dark theme preference cookie is set to dark
function isMediaWikiDark() {
  const match = document.cookie.match(/(?:^|; )theme=([^;]+)/);
  if (match) {
    return match[1] === 'dark';
  }
  return false;
}

// MediaWiki Helper: sets theme cookie in background worker, informs it of reload, and reloads
function reloadForMediaWiki(theme) {
  safeSendMessage({ type: 'SET_WIKI_COOKIE', theme }, () => {
    safeSendMessage({ type: 'PREPARE_RELOAD' }, () => {
      location.reload();
    });
  });
}

// Wikipedia Helper: get subdomain-specific clientpref cookie name
function getWikipediaCookieName() {
  const host = window.location.hostname;
  const parts = host.split('.');
  const subdomain = parts[0];
  return `${subdomain}wikimwclientpreferences`;
}

// Wikipedia Helper: check if Wikipedia native theme is dark
function isWikipediaDark() {
  if (document.documentElement && document.documentElement.classList.contains('skin-theme-clientpref-night')) {
    return true;
  }
  const cookieName = getWikipediaCookieName();
  const match = document.cookie.match(new RegExp('(?:^|; )' + cookieName + '=([^;]+)'));
  if (match) {
    const parts = decodeURIComponent(match[1]).split(',');
    return parts.includes('skin-theme-clientpref-night');
  }
  return false;
}

// Wikipedia Helper: sets preference cookie, coordinates reload and reloads
function reloadForWikipedia(theme) {
  safeSendMessage({ type: 'SET_WIKI_COOKIE', theme, isWikipedia: true }, () => {
    safeSendMessage({ type: 'PREPARE_RELOAD' }, () => {
      location.reload();
    });
  });
}

// Global Preference Helper: Syncs common localStorage theme keys on standard websites
function syncLocalStorageTheme(enabled) {
  try {
    const themeKeys = [
      'theme', 'theme-mode', 'color-theme', 'color-scheme', 
      'darkMode', 'dark-mode', 'preferred-theme', 'selected-theme', 
      'site-theme', 'ui-theme', 'bs-theme'
    ];

    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (!key) continue;
      
      const lowerKey = key.toLowerCase();
      const isThemeKey = themeKeys.includes(key) || 
                         lowerKey.includes('theme') || 
                         lowerKey.includes('darkmode') || 
                         lowerKey.includes('colorscheme') ||
                         lowerKey.includes('dark-mode');

      if (isThemeKey) {
        const val = localStorage.getItem(key);
        if (val !== null) {
          if (enabled) {
            if (val === 'light') localStorage.setItem(key, 'dark');
            else if (val === 'false') localStorage.setItem(key, 'true');
            else if (val === 'day') localStorage.setItem(key, 'night');
            else if (val === 'white') localStorage.setItem(key, 'black');
          } else {
            if (val === 'dark') localStorage.setItem(key, 'light');
            else if (val === 'true') localStorage.setItem(key, 'false');
            else if (val === 'night') localStorage.setItem(key, 'day');
            else if (val === 'black') localStorage.setItem(key, 'white');
          }
        }
      }
    }
  } catch (e) {
    // Ignore sandbox errors
  }
}

// Global Preference Helper: Syncs common browser cookies for themes on the client side
function syncCookiesTheme(enabled) {
  try {
    const cookies = document.cookie.split(';');
    for (let cookie of cookies) {
      const parts = cookie.split('=');
      const name = parts[0].trim();
      const val = parts[1] ? decodeURIComponent(parts[1].trim()) : '';
      
      const lowerName = name.toLowerCase();
      const isThemeCookie = lowerName === 'theme' || 
                            lowerName === 'darkmode' || 
                            lowerName === 'color-scheme' ||
                            lowerName.includes('theme') ||
                            lowerName.includes('darkmode');

      if (isThemeCookie) {
        let newVal = '';
        if (enabled) {
          if (val === 'light') newVal = 'dark';
          else if (val === 'false') newVal = 'true';
          else if (val === 'day') newVal = 'night';
          else if (val === 'white') newVal = 'black';
        } else {
          if (val === 'dark') newVal = 'light';
          else if (val === 'true') newVal = 'false';
          else if (val === 'night') newVal = 'day';
          else if (val === 'black') newVal = 'white';
        }
        
        if (newVal) {
          document.cookie = `${name}=${encodeURIComponent(newVal)}; path=/; max-age=31536000; Secure; SameSite=Lax`;
        }
      }
    }
  } catch (e) {
    // Ignore cookie write blocks
  }
}

// Helper: Sets crossorigin='anonymous' on cross-origin link stylesheets to allow CSSOM rules access
function enableStylesheetCors() {
  const links = document.querySelectorAll('link[rel="stylesheet"]');
  for (const link of links) {
    if (link.href && !link.hasAttribute('crossorigin')) {
      try {
        const url = new URL(link.href);
        if (url.origin !== window.location.origin) {
          link.setAttribute('crossorigin', 'anonymous');
          const href = link.href;
          link.href = '';
          link.href = href;
        }
      } catch (e) {}
    }
  }
}

// Global Media Query Helper: Rewrites prefers-color-scheme media queries dynamically
function overrideMediaQueries(enabled) {
  if (enabled) {
    try {
      enableStylesheetCors();
    } catch (e) {}
  }

  try {
    for (const sheet of document.styleSheets) {
      try {
        const rules = sheet.cssRules || sheet.rules;
        if (!rules) continue;
        
        for (let i = 0; i < rules.length; i++) {
          const rule = rules[i];
          if (rule.type === CSSRule.MEDIA_RULE) {
            const mediaText = rule.media.mediaText;
            const lowerMedia = mediaText.toLowerCase();
            
            if (enabled) {
              if (lowerMedia.includes('prefers-color-scheme: dark') || lowerMedia.includes('prefers-color-scheme:dark')) {
                if (!mediaQueryCache.has(rule)) {
                  mediaQueryCache.set(rule, mediaText);
                }
                rule.media.mediaText = 'all';
              } else if (lowerMedia.includes('prefers-color-scheme: light') || lowerMedia.includes('prefers-color-scheme:light')) {
                if (!mediaQueryCache.has(rule)) {
                  mediaQueryCache.set(rule, mediaText);
                }
                rule.media.mediaText = 'not all';
              }
            } else {
              if (mediaQueryCache.has(rule)) {
                rule.media.mediaText = mediaQueryCache.get(rule);
              }
            }
          }
        }
      } catch (e) {
        // Safe to ignore cross-origin security blocks
      }
    }
  } catch (e) {
    // Global styleSheets reading blocks
  }
}

// Parses a CSS color string into sRGB components [R, G, B, Alpha] using a fast path or a canvas fallback
function parseColorToRgb(colorStr) {
  if (!colorStr || colorStr === 'transparent' || colorStr === 'rgba(0, 0, 0, 0)') {
    return [0, 0, 0, 0];
  }

  // Fast-path 1: rgb / rgba (handles standard strings)
  if (colorStr.startsWith('rgb')) {
    const match = colorStr.match(/\d+(\.\d+)?/g);
    if (match && match.length >= 3) {
      const r = parseInt(match[0]);
      const g = parseInt(match[1]);
      const b = parseInt(match[2]);
      const a = match[3] ? parseFloat(match[3]) : 1;
      return [r, g, b, a];
    }
  }

  // Fast-path 2: hex colors
  if (colorStr.startsWith('#')) {
    let hex = colorStr.substring(1);
    if (hex.length === 3) {
      hex = hex[0] + hex[0] + hex[1] + hex[1] + hex[2] + hex[2];
    }
    if (hex.length === 6 || hex.length === 8) {
      const r = parseInt(hex.substring(0, 2), 16);
      const g = parseInt(hex.substring(2, 4), 16);
      const b = parseInt(hex.substring(4, 6), 16);
      const a = hex.length === 8 ? parseInt(hex.substring(6, 8), 16) / 255 : 1;
      return [r, g, b, a];
    }
  }

  // Fallback: Canvas-based parser. Can parse OKLCH, Oklab, display-p3, system-colors, and color-mix()
  try {
    if (!colorParserCanvas) {
      colorParserCanvas = document.createElement('canvas');
      colorParserCanvas.width = 1;
      colorParserCanvas.height = 1;
      colorParserCtx = colorParserCanvas.getContext('2d', { willReadFrequently: true });
    }
    colorParserCtx.clearRect(0, 0, 1, 1);
    colorParserCtx.fillStyle = colorStr;
    colorParserCtx.fillRect(0, 0, 1, 1);
    const data = colorParserCtx.getImageData(0, 0, 1, 1).data;
    return [data[0], data[1], data[2], data[3] / 255];
  } catch (e) {
    return [0, 0, 0, 0];
  }
}
