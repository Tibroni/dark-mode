// popup.js

document.addEventListener('DOMContentLoaded', async () => {
  const toggleActive = document.getElementById('toggle-active');
  const domainNameEl = document.getElementById('domain-name');
  const domainStatusEl = document.getElementById('domain-status');
  const btnResetCache = document.getElementById('btn-reset-cache');
  const systemStatus = document.getElementById('system-status');

  let currentDomain = '';
  let tabId = null;
  let tabKey = 'enabled';

  // 1. Identify the active tab and tab-specific storage key
  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (tab) {
      tabId = tab.id;
      tabKey = `enabled_${tabId}`;
      
      if (tab.url) {
        const url = new URL(tab.url);
        // Only run on standard http/https sites
        if (url.protocol.startsWith('http')) {
          currentDomain = url.hostname;
          domainNameEl.textContent = currentDomain;

          // Check if there is cached data for this domain
          const cacheKey = `cache_${currentDomain}`;
          const cacheData = await chrome.storage.local.get(cacheKey);

          if (cacheData[cacheKey]) {
            domainStatusEl.textContent = 'Darkened';
            domainStatusEl.className = 'domain-status cached';
            btnResetCache.disabled = false;
          } else {
            domainStatusEl.textContent = 'Default';
            domainStatusEl.className = 'domain-status';
            btnResetCache.disabled = true;
          }
        } else {
          domainNameEl.textContent = 'System/Browser Page';
          domainStatusEl.textContent = 'Unsupported';
          domainStatusEl.className = 'domain-status';
          btnResetCache.disabled = true;
        }
      } else {
        domainNameEl.textContent = 'Unknown Page';
        domainStatusEl.textContent = 'Unsupported';
        domainStatusEl.className = 'domain-status';
        btnResetCache.disabled = true;
      }
    }
  } catch (err) {
    console.error('Error querying active tab:', err);
    domainNameEl.textContent = 'Error reading page';
    domainStatusEl.textContent = 'Error';
    btnResetCache.disabled = true;
  }

  // 2. Load initial settings
  const storage = await chrome.storage.local.get([tabKey]);
  
  // Set toggle state (default false)
  toggleActive.checked = !!storage[tabKey];
  updateSystemStatus(toggleActive.checked);

  // 3. Listen to toggle modifications
  toggleActive.addEventListener('change', async () => {
    const isEnabled = toggleActive.checked;
    await chrome.storage.local.set({ [tabKey]: isEnabled });
    updateSystemStatus(isEnabled);

    // Notify the active tab content script directly to switch instantly
    if (tabId) {
      chrome.tabs.sendMessage(tabId, { action: 'setDarkMode', enabled: isEnabled })
        .catch((err) => {
          // Cleanly catch and ignore if the content script is not loaded/ready yet on this tab
          console.log('Target tab content script not ready or connection closed.');
        });
    }
  });

  // 4. Reset Cache button listener
  btnResetCache.addEventListener('click', () => {
    if (!currentDomain) return;

    btnResetCache.disabled = true;
    domainStatusEl.textContent = 'Resetting...';

    chrome.runtime.sendMessage({
      type: 'CLEAR_DOMAIN_CACHE',
      domain: currentDomain
    }, (response) => {
      if (chrome.runtime.lastError) {
        domainStatusEl.textContent = 'Error';
        btnResetCache.disabled = false;
        return;
      }
      if (response && response.status === 'success') {
        domainStatusEl.textContent = 'Cleared';
        domainStatusEl.className = 'domain-status';
        systemStatus.textContent = 'Cache cleared. Reload the tab to re-apply.';
        
        setTimeout(() => {
          systemStatus.textContent = toggleActive.checked ? 'Dark Mode is active.' : 'Toggle ON to enable dark mode.';
        }, 3000);
      } else {
        domainStatusEl.textContent = 'Error';
        btnResetCache.disabled = false;
      }
    });
  });

  function updateSystemStatus(isEnabled) {
    if (isEnabled) {
      systemStatus.textContent = 'Dark Mode is active.';
      systemStatus.style.color = 'var(--success)';
    } else {
      systemStatus.textContent = 'Toggle ON to enable dark mode.';
      systemStatus.style.color = 'var(--text-muted)';
    }
  }
});
