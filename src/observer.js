// src/observer.js
// IntersectionObserver and MutationObserver lifecycle management for lazy loading and dynamic DOM updates

// Helper: Climbs from a media node to find its outer card container, evicting all descendants from cache
function clearCardCache(node) {
  if (!node) return null;
  let cardParent = node.parentElement;
  
  const CONTAINER_KEYWORDS = ['card', 'tile', 'wrapper', 'section', 'cell', 'item', 'grid', 'shelf', 'box', 'panel', 'module', 'block', 'slide', 'carousel', 'hero'];
  const EXCLUDE_KEYWORDS = ['image', 'content', 'bg', 'picture', 'text', 'title', 'desc', 'link', 'badge', 'btn', 'button'];

  while (cardParent && cardParent !== document.body) {
    const cls = cardParent.getAttribute('class') ? String(cardParent.getAttribute('class')).toLowerCase() : '';
    const id = cardParent.getAttribute('id') ? String(cardParent.getAttribute('id')).toLowerCase() : '';
    
    const isContainer = CONTAINER_KEYWORDS.some(kw => cls.includes(kw) || id.includes(kw));
    const isExcluded = EXCLUDE_KEYWORDS.some(kw => cls.includes(kw) || id.includes(kw));
    
    if (isContainer && !isExcluded) {
      break;
    }
    cardParent = cardParent.parentElement;
  }
  if (!cardParent) {
    cardParent = node.parentElement;
  }
  if (cardParent) {
    const subElements = cardParent.querySelectorAll('*');
    for (let j = 0; j < subElements.length; j++) {
      if (processedElements && typeof processedElements.delete === 'function' && subElements[j] && typeof subElements[j] === 'object') {
        processedElements.delete(subElements[j]);
      }
    }
    return cardParent;
  }
  return null;
}

// Initialize IntersectionObserver to efficiently monitor card elements entering the viewport
function initViewportObserver() {
  if (viewportObserver) return;
  viewportObserver = new IntersectionObserver((entries) => {
    if (!isEnabled) return;
    const elementsToRecheck = [];
    for (const entry of entries) {
      if (entry.isIntersecting) {
        const el = entry.target;
        // Evict from cache to allow recheck of dynamic background images
        if (processedElements && typeof processedElements.delete === 'function') {
          processedElements.delete(el);
          const sub = el.querySelectorAll('*');
          for (let j = 0; j < sub.length; j++) {
            processedElements.delete(sub[j]);
          }
        }
        elementsToRecheck.push(el);
      }
    }
    if (elementsToRecheck.length > 0) {
      processElements(getElementsRecursive(elementsToRecheck));
    }
  }, { rootMargin: '150px' });
}

// Start MutationObserver to monitor dynamically loaded elements and attribute changes
function startObserver() {
  initViewportObserver();
  if (observer) return;

  const target = document.documentElement;
  if (!target) {
    setTimeout(startObserver, 10);
    return;
  }

  observer = new MutationObserver((mutations) => {
    if (!isEnabled) return;
    
    // If using the website's native dark mode theme, ensure our injected classes/attributes stay locked in
    if (isUsingNativeDark) {
      let needsReapply = false;
      for (const mutation of mutations) {
        if (mutation.type === 'attributes') {
          const name = mutation.attributeName;
          if (name === 'class' || name === 'data-theme' || name === 'data-color-mode' || name === 'data-bs-theme') {
            const el = mutation.target;
            if (el === document.documentElement || el === document.body) {
              if (!el.classList.contains('theme-dark') && 
                  !el.classList.contains('wgl-theme-dark') && 
                  !el.classList.contains('skin-theme-clientpref-night') && 
                  el.getAttribute('data-theme') !== 'dark' &&
                  el.getAttribute('data-bs-theme') !== 'dark') {
                needsReapply = true;
                break;
              }
            }
          }
        } else if (mutation.type === 'childList') {
          // If child stylesheet/link elements are injected dynamically, rewrite their prefers-color-scheme media rules
          for (const node of mutation.addedNodes) {
            if (node.nodeType === Node.ELEMENT_NODE && (node.tagName.toLowerCase() === 'style' || node.tagName.toLowerCase() === 'link')) {
              needsReapply = true;
              break;
            }
          }
        }
      }
      if (needsReapply) {
        activateNativeDarkTheme();
      }
      return;
    }

    const elementsToProcess = [];
    let hasNewStyleElements = false;
    
    for (const mutation of mutations) {
      if (mutation.type === 'childList') {
        for (const node of mutation.addedNodes) {
          if (node.nodeType === Node.ELEMENT_NODE) {
            pendingNodes.push(node);
            const tag = node.tagName.toLowerCase();
            if (tag === 'style' || tag === 'link') {
              hasNewStyleElements = true;
            }
            if (tag === 'img' || tag === 'picture') {
              const cardParent = clearCardCache(node);
              if (cardParent) {
                pendingNodes.push(cardParent);
              }
            }
          }
        }
      } else if (mutation.type === 'attributes') {
        const node = mutation.target;
        if (node && node.nodeType === Node.ELEMENT_NODE) {
          const tag = node.tagName.toLowerCase();
          if (tag === 'img' || tag === 'picture') {
            if (mutation.attributeName === 'src' || mutation.attributeName === 'srcset' || mutation.attributeName === 'style' || mutation.attributeName === 'class') {
              const cardParent = clearCardCache(node);
              if (cardParent) {
                pendingNodes.push(cardParent);
              }
            }
          }
          const attrName = mutation.attributeName;
          if (attrName === 'style' || attrName === 'class') {
            if (node === document.documentElement || node === document.body) {
              overrideCssVariables();
            } else {
              const cls = node.getAttribute('class') ? String(node.getAttribute('class')).toLowerCase() : '';
              const id = node.getAttribute('id') ? String(node.getAttribute('id')).toLowerCase() : '';
              
              const CONTAINER_KEYWORDS = ['card', 'tile', 'wrapper', 'section', 'cell', 'item', 'grid', 'shelf', 'box', 'panel', 'module', 'block', 'slide', 'carousel', 'hero'];
              const EXCLUDE_KEYWORDS = ['image', 'content', 'bg', 'picture', 'text', 'title', 'desc', 'link', 'badge', 'btn', 'button'];
              
              const isContainer = CONTAINER_KEYWORDS.some(kw => cls.includes(kw) || id.includes(kw));
              const isExcluded = EXCLUDE_KEYWORDS.some(kw => cls.includes(kw) || id.includes(kw));
              
              if (isContainer) {
                let cardParent = node;
                if (isExcluded) {
                  let temp = node.parentElement;
                  while (temp && temp !== document.body) {
                    const pCls = temp.getAttribute('class') ? String(temp.getAttribute('class')).toLowerCase() : '';
                    const pId = temp.getAttribute('id') ? String(temp.getAttribute('id')).toLowerCase() : '';
                    
                    const pContainer = CONTAINER_KEYWORDS.some(kw => pCls.includes(kw) || pId.includes(kw));
                    const pExcluded = EXCLUDE_KEYWORDS.some(kw => pCls.includes(kw) || pId.includes(kw));
                    
                    if (pContainer && !pExcluded) {
                      cardParent = temp;
                      break;
                    }
                    temp = temp.parentElement;
                  }
                }
                const sub = cardParent.querySelectorAll('*');
                for (let j = 0; j < sub.length; j++) {
                  if (processedElements && typeof processedElements.delete === 'function' && sub[j]) {
                    processedElements.delete(sub[j]);
                  }
                }
                pendingNodes.push(cardParent);
              }
            }
          }
          
          // Ignore our own attribute changes to avoid loops
          if (mutation.attributeName.startsWith('data-dark-') || mutation.attributeName.startsWith('data-is-button-')) {
            continue;
          }
          
          const hasBgOverride = node.dataset.darkBg === 'true';
          const hasColorOverride = node.dataset.darkColor === 'true';
          
          const inlineBg = node.style.backgroundColor;
          const inlineBgImg = node.style.backgroundImage;
          const inlineColor = node.style.color;
          
          const bgMatches = inlineBg === '#121212' || inlineBg === '#1c1c24';
          const bgImgMatches = !hasBgOverride || (node.dataset.darkBgImg ? inlineBgImg === 'none' : true);
          const colorMatches = inlineColor === '#e2e8f0';
          
          const bgOverwritten = hasBgOverride && (!bgMatches || !bgImgMatches);
          const colorOverwritten = hasColorOverride && !colorMatches;

          if (!hasBgOverride && !hasColorOverride) {
            if (processedElements && typeof processedElements.delete === 'function') {
              processedElements.delete(node);
            }
            pendingAttributeNodes.push(node);
          } else if (bgOverwritten || colorOverwritten) {
            if (processedElements && typeof processedElements.delete === 'function') {
              processedElements.delete(node);
            }
            pendingAttributeNodes.push(node);
          }
        }
      }
    }
    
    if (hasNewStyleElements) {
      overrideMediaQueries(true);
    }

    if (pendingNodes.length > 0 || pendingAttributeNodes.length > 0) {
      if (pendingTimeout) cancelAnimationFrame(pendingTimeout);
      pendingTimeout = requestAnimationFrame(() => {
        const nodesToScan = [];
        
        // 1. Expand added children recursively
        if (pendingNodes.length > 0) {
          const recNodes = getElementsRecursive(pendingNodes);
          for (let j = 0; j < recNodes.length; j++) {
            nodesToScan.push(recNodes[j]);
          }
          pendingNodes = [];
        }
        
        // 2. Expand modified attributes elements (without full recursion if already checked)
        if (pendingAttributeNodes.length > 0) {
          for (const node of pendingAttributeNodes) {
            if (node && typeof node === 'object' && processedElements && typeof processedElements.has === 'function' && !processedElements.has(node)) {
              nodesToScan.push(node);
            }
          }
          pendingAttributeNodes = [];
        }
        
        if (nodesToScan.length > 0) {
          processElements(nodesToScan);
          setTimeout(runCorrectionPass, 100);
        }
      });
    }
  });

  // Observe child additions AND attribute modifications (classes/styles/src changes by scripts)
  observer.observe(target, {
    childList: true,
    subtree: true,
    attributes: true
  });
}
