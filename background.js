// background.js

// Handle messages from content script or popup
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.type === 'CLEAR_DOMAIN_CACHE') {
    const cacheKey = `cache_${message.domain}`;
    chrome.storage.local.remove(cacheKey, () => {
      console.log(`Cleared legacy cache for domain: ${message.domain}`);
      sendResponse({ status: 'success' });
    });
    return true; // Keep messaging channel open for async response
  } else if (message.type === 'GET_TAB_STATE') {
    const tabId = sender.tab ? sender.tab.id : null;
    if (tabId) {
      const tabKey = `enabled_${tabId}`;
      const reloadKey = `reloading_${tabId}`;
      chrome.storage.local.get([tabKey, reloadKey], (data) => {
        const enabled = !!data[tabKey];
        const wasReloaded = !!data[reloadKey];
        
        if (wasReloaded) {
          chrome.storage.local.remove(reloadKey);
        }
        
        sendResponse({ enabled, wasReloaded });
      });
      return true; // Keep channel open for async response
    } else {
      sendResponse({ enabled: false, wasReloaded: false });
    }
  } else if (message.type === 'PREPARE_RELOAD') {
    const tabId = sender.tab ? sender.tab.id : null;
    if (tabId) {
      const reloadKey = `reloading_${tabId}`;
      chrome.storage.local.set({ [reloadKey]: true }, () => {
        sendResponse({ status: 'success' });
      });
      return true; // Keep channel open for async response
    }
  } else if (message.type === 'SET_WIKI_COOKIE') {
    const url = sender.tab ? sender.tab.url : null;
    if (url) {
      setWikiCookie(message.theme, url, message.isWikipedia === true).then((result) => {
        sendResponse({ status: 'success', result });
      });
      return true; // Keep channel open for async response
    } else {
      sendResponse({ status: 'error', error: 'No tab URL found' });
    }
  }
});

// Extracts parent root domain to support domain-scoped cookies
function getParentDomain(urlStr) {
  try {
    const host = new URL(urlStr).hostname;
    const parts = host.split('.');
    if (parts.length >= 3) {
      return '.' + parts.slice(-2).join('.');
    }
    return host;
  } catch (e) {
    return '';
  }
}

// Sets theme, darkmode, and clientpref cookies on wikis to force native theme rendering
async function setWikiCookie(theme, url, isWikipedia = false) {
  if (!url || (!url.startsWith('http://') && !url.startsWith('https://'))) {
    return false;
  }

  let host, domain;
  try {
    host = new URL(url).hostname;
    domain = getParentDomain(url);
  } catch (e) {
    return false;
  }
  
  let cookieName, value, activeValue, inactiveValue;
  
  if (isWikipedia) {
    const subdomain = host.split('.')[0];
    cookieName = `${subdomain}wikimwclientpreferences`;
    value = `skin-theme-clientpref-${theme === 'dark' ? 'night' : 'day'}`;
    activeValue = 'skin-theme-clientpref-night';
    inactiveValue = 'skin-theme-clientpref-day';
  } else {
    // RuneScape Wiki
    cookieName = 'wgmwclientpreferences';
    value = `wgl-theme-clientpref-${theme}`;
    activeValue = 'wgl-theme-clientpref-dark';
    inactiveValue = 'wgl-theme-clientpref-light';
  }

  // Read existing cookie from anywhere to preserve other user preferences
  const existing = await new Promise((resolve) => {
    try {
      chrome.cookies.get({ url, name: cookieName }, (res) => {
        if (chrome.runtime.lastError) resolve(null);
        else resolve(res);
      });
    } catch (e) {
      resolve(null);
    }
  });
  
  let newValue = value;
  if (existing && existing.value) {
    const parts = decodeURIComponent(existing.value).split(',');
    // Filter out both active and inactive theme tokens to prevent duplicates
    const filteredParts = parts.filter(p => p !== activeValue && p !== inactiveValue);
    filteredParts.push(value);
    newValue = encodeURIComponent(filteredParts.join(','));
  }
  
  // Clear any existing host-specific cookies to prevent subdomain cookie collisions
  await new Promise((resolve) => {
    try {
      chrome.cookies.remove({ url, name: cookieName }, () => resolve());
    } catch (e) {
      resolve();
    }
  });
  
  if (!isWikipedia) {
    // RuneScape Wiki legacy cookies cleanup
    await new Promise((resolve) => {
      try {
        chrome.cookies.remove({ url, name: 'theme' }, () => resolve());
      } catch (e) {
        resolve();
      }
    });
    await new Promise((resolve) => {
      try {
        chrome.cookies.remove({ url, name: 'darkmode' }, () => resolve());
      } catch (e) {
        resolve();
      }
    });
  }
  
  // Set updated domain cookies securely
  const expirationDate = Math.round(Date.now() / 1000) + 31536000;
  
  const p1 = new Promise((resolve) => {
    try {
      chrome.cookies.set({
        url,
        name: cookieName,
        value: newValue,
        domain,
        path: '/',
        expirationDate,
        sameSite: 'lax',
        secure: true
      }, () => {
        if (chrome.runtime.lastError) resolve(false);
        else resolve(true);
      });
    } catch (e) {
      resolve(false);
    }
  });

  if (!isWikipedia) {
    // RuneScape Wiki extra cookies
    const p2 = new Promise((resolve) => {
      try {
        chrome.cookies.set({
          url,
          name: 'theme',
          value: theme,
          domain,
          path: '/',
          expirationDate,
          sameSite: 'lax',
          secure: true
        }, () => resolve());
      } catch (e) {
        resolve();
      }
    });

    const p3 = new Promise((resolve) => {
      try {
        chrome.cookies.set({
          url,
          name: 'darkmode',
          value: theme === 'dark' ? 'true' : 'false',
          domain,
          path: '/',
          expirationDate,
          sameSite: 'lax',
          secure: true
        }, () => resolve());
      } catch (e) {
        resolve();
      }
    });

    return Promise.all([p1, p2, p3]);
  }

  return p1;
}

// Listen for tab navigation or refresh
chrome.tabs.onUpdated.addListener(async (tabId, changeInfo, tab) => {
  const tabKey = `enabled_${tabId}`;
  const urlKey = `url_${tabId}`;
  const reloadKey = `reloading_${tabId}`;

  if (changeInfo.status === 'loading') {
    // Check if this reload was script-initiated
    const data = await chrome.storage.local.get([tabKey, urlKey, reloadKey]);
    const isEnabled = !!data[tabKey];
    const lastUrl = data[urlKey];
    const isReloading = !!data[reloadKey];
    const currentUrl = tab.url;

    if (!isReloading && isEnabled && lastUrl && currentUrl) {
      if (lastUrl === currentUrl) {
        // This is a user-initiated refresh -> Reset dark mode to OFF
        await chrome.storage.local.remove([tabKey]);
      }
    }
  } else if (changeInfo.status === 'complete') {
    // Navigation completed -> Save current URL as the confirmed last URL
    if (tab.url) {
      await chrome.storage.local.set({ [urlKey]: tab.url });
    }
  }
});

// Clean up tab state when tab is closed
chrome.tabs.onRemoved.addListener(async (tabId) => {
  const tabKey = `enabled_${tabId}`;
  const urlKey = `url_${tabId}`;
  const reloadKey = `reloading_${tabId}`;
  await chrome.storage.local.remove([tabKey, urlKey, reloadKey]);
});
