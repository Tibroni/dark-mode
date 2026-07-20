// src/styleEngine.js
// Style injection, CSS variables overriding, contrast evaluation, and DOM element styling engine

// Inject a baseline styling layout instantly
function injectDefaultStyle() {
  if (document.getElementById(DEFAULT_STYLE_ID)) return;

  const style = document.createElement('style');
  style.id = DEFAULT_STYLE_ID;
  style.textContent = `
    /* Instant baseline html/body darkening */
    html, body {
      background-color: #121212 !important;
      color: #e2e8f0 !important;
    }

    /* Instant baseline form inputs, textareas, selects, and controls darkening */
    input, textarea, select, button, [contenteditable="true"] {
      background-color: #1c1c24 !important;
      color: #e2e8f0 !important;
      border-color: #3a3a4e !important;
    }
    input::placeholder, textarea::placeholder {
      color: #a0aec0 !important;
    }

    /* Preserve transparency for full-card overlay buttons and stretched links */
    button[class*="overlay"],
    button[class*="trigger"],
    button[class*="BlockLink"],
    button[class*="blockLink"],
    button[class*="block-link"],
    button[class*="cardTrigger"],
    button[class*="card-trigger"],
    button[class*="modal-trigger"],
    button[class*="stretched-link"],
    button[class*="cover-link"],
    a[class*="stretched-link"],
    a[class*="cover-link"] {
      background-color: transparent !important;
      background-image: none !important;
      border: none !important;
    }

    /* Universal baseline typography, headlines, subheadlines, and intro text darkening */
    [class*="typography-headline"],
    [class*="typography-intro"],
    [class*="typography-body"],
    [class*="typography-eyebrow"],
    [class*="typography-label"],
    [class*="typography-copy"],
    [class*="typography-title"],
    [class*="typography-header"],
    [class*="headline"],
    [class*="subheadline"],
    [class*="subhead"],
    [class*="waystobuy"],
    [class*="ways-to-buy"],
    [class*="pay-over-time"],
    [class*="payment"],
    [class*="installments"],
    [class*="applecard"],
    [class*="apple-card"],
    [class*="tradein"],
    [class*="trade-in"],
    [class*="footnote"],
    as-footnote,
    sup.as-footnote {
      color: #e2e8f0 !important;
    }

    /* Universal baseline navigation, header, card titles, and menu links darkening */
    nav a,
    header a,
    [role="navigation"] a,
    [class*="nav"] a,
    [id*="nav"] a,
    [class*="menu"] a,
    [id*="menu"] a,
    [class*="productnav"] a,
    [class*="card"] a,
    [class*="tile"] a,
    [class*="item"] a,
    [class*="cell"] a,
    [class*="shelf"] a,
    [class*="grid"] a,
    [class*="cardTrigger"],
    [class*="blockLinkModal"],
    [class*="CardControl"],
    [class*="IconControl"],
    [class*="card-trigger"],
    [class*="modal-trigger"] {
      color: #e2e8f0 !important;
    }

    [class*="cardTrigger"] svg,
    [class*="blockLinkModal"] svg,
    [class*="CardControl"] svg,
    [class*="IconControl"] svg,
    [class*="CardControl"] path,
    [class*="IconControl"] path,
    [class*="cardTrigger"] path,
    [class*="blockLinkModal"] path {
      fill: #e2e8f0 !important;
      stroke: #e2e8f0 !important;
      color: #e2e8f0 !important;
    }

    /* Universal baseline footer & quick links section darkening */
    footer,
    [role="contentinfo"],
    [class*="footer"],
    [id*="footer"],
    [class*="quicklink"],
    [id*="quicklink"] {
      background-color: #121212 !important;
      color: #e2e8f0 !important;
    }

    /* Universal baseline footer links & quick links buttons text darkening */
    footer a,
    footer a:link,
    footer a:visited,
    [role="contentinfo"] a,
    [class*="footer"] a,
    [id*="footer"] a,
    [class*="quicklink"] a,
    [id*="quicklink"] a,
    [class*="quicklink"] button {
      background-color: #1c1c24 !important;
      color: #e2e8f0 !important;
      border-color: #3a3a4e !important;
    }

    /* Universal baseline code blocks, syntax highlighters, and tables darkening */
    pre, code, blockquote, table, th, td, tr,
    [class*="highlight"], [class*="code"], [class*="editor"], [class*="markdown"],
    [class*="token"], [class*="syntax"] {
      background-color: #1c1c24 !important;
      color: #e2e8f0 !important;
      border-color: #3a3a4e !important;
    }

    /* Universal ARIA custom widgets, dialogs, tooltips, and popups darkening */
    [role="dialog"], [role="tooltip"], [role="menu"], [role="listbox"], [role="popover"],
    [role="combobox"], [role="searchbox"], [role="checkbox"], [role="radio"], [role="switch"] {
      background-color: #1c1c24 !important;
      color: #e2e8f0 !important;
      border-color: #3a3a4e !important;
    }

    /* Dim bright imagery to prevent light glare while keeping media sharp */
    img {
      filter: brightness(0.9) contrast(1.05) !important;
      transition: filter 0.2s ease !important;
    }
    img:hover {
      filter: none !important;
    }
    
    /* Standard scrollbars overrides */
    ::-webkit-scrollbar {
      width: 10px !important;
      height: 10px !important;
    }
    ::-webkit-scrollbar-track {
      background: #121212 !important;
    }
    ::-webkit-scrollbar-thumb {
      background: #333333 !important;
      border-radius: 5px !important;
    }
    ::-webkit-scrollbar-thumb:hover {
      background: #444444 !important;
    }

  `;
  document.documentElement.appendChild(style);
}

// Scans and overrides active CSS variables on :root (html), body, section, theme, and component levels in < 1ms
function overrideCssVariables() {
  const root = document.documentElement;
  const body = document.body;

  if (root) processVars(root);
  if (body) processVars(body);

  // Scan section, component, theme, and container levels across the page
  try {
    const sectionContainers = document.querySelectorAll('section, main, article, header, footer, nav, [class*="section"], [class*="card"], [class*="theme"], [class*="container"], [class*="wrapper"]');
    for (let i = 0; i < sectionContainers.length; i++) {
      processVars(sectionContainers[i]);
    }
  } catch (e) {}

  function processVars(el) {
    let style;
    try {
      style = window.getComputedStyle(el);
    } catch (e) {
      return;
    }
    if (!style) return;

    for (let i = 0; i < style.length; i++) {
      const varName = style[i];
      if (!varName || !varName.startsWith('--')) continue;

      const val = style.getPropertyValue(varName).trim();
      if (!val) continue;

      // 1. Process Background Variables
      const isBgVar = varName.includes('background') || varName.includes('bg') || varName.includes('surface') || varName.includes('scrim');
      const isBgImageVar = varName.includes('image') || varName.includes('gradient') || varName.includes('position') || varName.includes('repeat');
      
      if (isBgVar && !isBgImageVar) {
        const isOverridden = el.style.getPropertyValue(varName) === '#121212' || el.style.getPropertyValue(varName) === '#1c1c24';
        if (isOverridden) continue;

        const [r, g, b, alpha] = parseColorToRgb(val);
        if (alpha > 0.1) {
          const brightness = (r * 299 + g * 587 + b * 114) / 1000;
          if (brightness > 130) {
            const darkVal = (varName.includes('surface') || varName.includes('alt')) ? '#1c1c24' : '#121212';
            const cleanAttr = `data-dark-var-${varName.replace('--', '')}`;
            if (!el.hasAttribute(cleanAttr)) {
              el.setAttribute(cleanAttr, val);
            }
            el.style.setProperty(varName, darkVal);
          }
        }
        continue;
      }

      // 2. Process Text Color Variables
      const isTextVar = varName.includes('color') || varName.includes('text') || varName.includes('link') || varName.includes('foreground') || varName.includes('fg');
      const isExcludeTextVar = varName.includes('background') || varName.includes('bg') || varName.includes('border') || varName.includes('shadow') || varName.includes('outline') || varName.includes('stroke') || varName.includes('fill');

      if (isTextVar && !isExcludeTextVar) {
        const isOverridden = el.style.getPropertyValue(varName) === '#e2e8f0';
        if (isOverridden) continue;

        const [r, g, b, alpha] = parseColorToRgb(val);
        if (alpha > 0.1) {
          const brightness = (r * 299 + g * 587 + b * 114) / 1000;
          if (brightness < 160) {
            const lightVal = '#e2e8f0';
            const cleanAttr = `data-dark-var-${varName.replace('--', '')}`;
            if (!el.hasAttribute(cleanAttr)) {
              el.setAttribute(cleanAttr, val);
            }
            el.style.setProperty(varName, lightVal);
          }
        }
        continue;
      }

      // 3. Process Border Color Variables
      const isBorderVar = varName.includes('border') || varName.includes('keyline') || varName.includes('separator');
      if (isBorderVar) {
        const isOverridden = el.style.getPropertyValue(varName) === '#2d2d3e';
        if (isOverridden) continue;

        const [r, g, b, alpha] = parseColorToRgb(val);
        if (alpha > 0.1) {
          const brightness = (r * 299 + g * 587 + b * 114) / 1000;
          if (brightness > 100) {
            const cleanAttr = `data-dark-var-${varName.replace('--', '')}`;
            if (!el.hasAttribute(cleanAttr)) {
              el.setAttribute(cleanAttr, val);
            }
            el.style.setProperty(varName, '#2d2d3e');
          }
        }
      }
    }
  }
}

// Check if a background gradient is light-themed
function isLightGradient(bgImg) {
  if (!bgImg || bgImg === 'none' || !bgImg.includes('gradient')) return false;

  // Extract rgb/rgba values
  const rgbMatches = bgImg.match(/rgba?\(.*?\)/g) || [];
  // Extract hex values
  const hexMatches = bgImg.match(/#[0-9a-fA-F]{3,8}/g) || [];

  let totalBrightness = 0;
  let count = 0;

  for (const match of rgbMatches) {
    const rgb = match.match(/\d+/g);
    if (rgb && rgb.length >= 3) {
      const r = parseInt(rgb[0]);
      const g = parseInt(rgb[1]);
      const b = parseInt(rgb[2]);
      totalBrightness += (r * 299 + g * 587 + b * 114) / 1000;
      count++;
    }
  }

  for (const match of hexMatches) {
    let hex = match.substring(1);
    if (hex.length === 3) {
      hex = hex[0] + hex[0] + hex[1] + hex[1] + hex[2] + hex[2];
    }
    if (hex.length === 6 || hex.length === 8) {
      const r = parseInt(hex.substring(0, 2), 16);
      const g = parseInt(hex.substring(2, 4), 16);
      const b = parseInt(hex.substring(4, 6), 16);
      totalBrightness += (r * 299 + g * 587 + b * 114) / 1000;
      count++;
    }
  }

  if (count > 0) {
    return (totalBrightness / count) > 130;
  }

  // Fallback checks for common white/light triggers
  const lower = bgImg.toLowerCase();
  if (lower.includes('white') || lower.includes('#fff') || lower.includes('rgb(255') || lower.includes('rgba(255')) {
    return true;
  }

  return false;
}

// Check if an element is rendering on a light background (utilizing a WeakMap path cache for speed)
function isRenderedOnLightBackground(el, bgCache = new Map()) {
  if (!el || el.nodeType !== Node.ELEMENT_NODE) return false;

  // Universal Nav, Menu, Header, Footer, and Structural Links across all websites render on dark containers
  try {
    const clsName = el.getAttribute('class') ? String(el.getAttribute('class')).toLowerCase() : '';
    const idName = el.getAttribute('id') ? String(el.getAttribute('id')).toLowerCase() : '';
    const roleName = el.getAttribute('role') ? String(el.getAttribute('role')).toLowerCase() : '';
    
    const isUniversalNavOrStructure = clsName.includes('nav') || idName.includes('nav') || roleName.includes('nav') ||
                                      clsName.includes('menu') || idName.includes('menu') ||
                                      clsName.includes('footer') || idName.includes('footer') || roleName.includes('contentinfo') ||
                                      clsName.includes('scroller') || idName.includes('scroller') ||
                                      clsName.includes('quicklink') || idName.includes('quicklink');
    if (isUniversalNavOrStructure) {
      return false;
    }
    if (el.closest && el.closest('[data-dark-bg="true"]')) {
      return false;
    }
  } catch (e) {}

  let current = el;
  const path = [];
  let result = false;
  let crossedLayoutBoundary = false;

  while (current) {
    // Check cached decision
    if (bgCache.has(current)) {
      result = bgCache.get(current);
      break;
    }

    // If we hit a preserved button/tab widget that we did not darken, check if it actually has a light background
    if (current.dataset && current.dataset.isButtonOrTab === 'true' && !current.dataset.darkBg) {
      try {
        const comp = window.getComputedStyle(current);
        if (comp) {
          const bgImg = comp.backgroundImage;
          if (bgImg && bgImg !== 'none' && bgImg.includes('url(')) {
            result = true;
            break;
          }
          const bg = comp.backgroundColor;
          const [r, g, b, alpha] = parseColorToRgb(bg);
          if (alpha > 0.3) {
            const brightness = (r * 299 + g * 587 + b * 114) / 1000;
            if (brightness > 120) {
              result = true;
              break;
            }
          }
        }
      } catch (e) {}
    }

    // If we darkened this container, it is dark, so it cannot be light!
    if (current.dataset && current.dataset.darkBg === 'true') {
      result = false;
      break;
    }
    
    if (current === document.body || current === document.documentElement) {
      result = false;
      break;
    }

    const tagName = current.tagName.toLowerCase();
    
    // Skip checking background on inline text formatting tags (they inherit directly)
    if (['span', 'a', 'strong', 'em', 'b', 'i', 'code'].includes(tagName)) {
      // If it is a link or span that actually has its own inline/CSS background color, do NOT skip it!
      let hasBg = false;
      try {
        const currentStyle = window.getComputedStyle(current);
        const bg = currentStyle.backgroundColor;
        if (bg && bg !== 'transparent' && bg !== 'rgba(0, 0, 0, 0)') {
          hasBg = true;
        }
      } catch (e) {}

      if (!hasBg) {
        path.push(current);
        current = current.parentElement || (current.getRootNode && current.getRootNode().host ? current.getRootNode().host : null);
        continue;
      }
    }

    // Check if the element behaves like an interactive badge/button that we explicitly skipped
    const className = current.getAttribute('class') ? String(current.getAttribute('class')).toLowerCase() : '';
    const role = current.getAttribute('role');
    const isInteractive = ['button', 'input', 'select', 'textarea'].includes(tagName) || 
                          role === 'button' || 
                          role === 'tab' || 
                          className.includes('btn') || 
                          className.includes('button') || 
                          className.includes('badge');

    let style;
    try {
      style = window.getComputedStyle(current);
    } catch (err) {
      break;
    }

    if (style) {
      const bgImg = style.backgroundImage;
      if (bgImg && bgImg !== 'none' && bgImg.includes('url(')) {
        const w = current.getBoundingClientRect().width || current.width || 0;
        const h = current.getBoundingClientRect().height || current.height || 0;
        if (w > 240 && h > 240) {
          result = true;
          break;
        }
      }
    }

    // Determine if the current element matches layout boundary keywords to restrict querying to the current layout item
    const CONTAINER_KEYWORDS = ['card', 'tile', 'cell', 'item', 'grid', 'shelf', 'box', 'panel', 'module', 'block', 'slide', 'carousel', 'hero'];
    const EXCLUDE_KEYWORDS = ['image', 'content', 'bg', 'picture', 'text', 'title', 'desc', 'link', 'badge', 'btn', 'button'];
    const cls = current.getAttribute('class') ? String(current.getAttribute('class')).toLowerCase() : '';
    const id = current.getAttribute('id') ? String(current.getAttribute('id')).toLowerCase() : '';
    const isContainer = CONTAINER_KEYWORDS.some(kw => cls.includes(kw) || id.includes(kw));
    const isExcluded = EXCLUDE_KEYWORDS.some(kw => cls.includes(kw) || id.includes(kw));
    if (isContainer && !isExcluded) {
      crossedLayoutBoundary = true;
    }

    // Check if the current element's parent container has a large image or CSS background-image
    if (current && current.parentElement && !crossedLayoutBoundary) {
      try {
        const parent = current.parentElement;
        
        // Skip querying at root levels or multi-card layout containers (sliders, scrollers, platters, grids) to prevent retrieving sibling cards
        if (parent !== document.body && parent !== document.documentElement) {
          // If the parent container was already darkened by our engine, its background is dark! Child text must be light.
          if (parent.dataset && parent.dataset.darkBg === 'true') {
            result = false;
            break;
          }

          const pCls = parent.getAttribute('class') ? String(parent.getAttribute('class')).toLowerCase() : '';
          const pId = parent.getAttribute('id') ? String(parent.getAttribute('id')).toLowerCase() : '';
          const isMultiCardParent = pCls.includes('scroller') || pCls.includes('platter') || pCls.includes('slider') || pCls.includes('carousel') || pCls.includes('grid') || pId.includes('scroller') || pId.includes('platter') || pId.includes('slider') || pId.includes('carousel');

          if (!isMultiCardParent) {
            const mediaContainers = parent.querySelectorAll('img, picture, [class*="image"], [class*="bg"], [class*="picture"], [class*="media"], [class*="photo"], [class*="banner"], [class*="hero"], [class*="promo"], [class*="billboard"], [class*="spotlight"]');
            for (let j = 0; j < mediaContainers.length; j++) {
              const mc = mediaContainers[j];
              const tag = mc.tagName.toLowerCase();
              if (tag === 'img' || tag === 'picture') {
                const w = mc.getBoundingClientRect().width || mc.width || 0;
                const h = mc.getBoundingClientRect().height || mc.height || 0;
                if (w > 200 && h > 200) {
                  result = true;
                  break;
                }
              } else {
                if (mc.dataset && mc.dataset.darkBg === 'true') {
                  continue;
                }
                const w = mc.getBoundingClientRect().width || mc.width || 0;
                const h = mc.getBoundingClientRect().height || mc.height || 0;
                if (w > 240 && h > 240) {
                  const mcStyle = window.getComputedStyle(mc);
                  const mcBgImg = mcStyle ? mcStyle.backgroundImage : '';
                  if (mcBgImg && mcBgImg !== 'none' && mcBgImg.includes('url(')) {
                    result = true;
                    break;
                  }
                }
              }
            }
          }
        }
      } catch (e) {}
      if (result) break;
    }

    path.push(current);
    current = current.parentElement || (current.getRootNode && current.getRootNode().host ? current.getRootNode().host : null);
  }

  // Cache results for all elements traversed in the search path
  for (const node of path) {
    bgCache.set(node, result);
  }

  return result;
}

// Safety Reversion Helper: Restores exact original inline background and filter values
function revertBackgroundStyles(el) {
  if (!el || !el.dataset) return;

  if (el.dataset.darkBg) {
    if (el.dataset.origInlineBg && el.dataset.origInlineBg !== 'none') {
      el.style.backgroundColor = el.dataset.origInlineBg;
    } else {
      el.style.removeProperty('background-color');
    }

    if (el.dataset.origInlineBorder && el.dataset.origInlineBorder !== 'none') {
      el.style.borderColor = el.dataset.origInlineBorder;
    } else {
      el.style.removeProperty('border-color');
    }

    if (el.dataset.darkBgImg) {
      el.style.backgroundImage = el.dataset.darkBgImg;
    } else {
      el.style.removeProperty('background-image');
    }

    delete el.dataset.darkBg;
    delete el.dataset.darkBgImg;
    delete el.dataset.origInlineBg;
    delete el.dataset.origInlineBorder;
  }

  if (el.dataset.darkFilter) {
    el.style.removeProperty('filter');
    
    if (el.tagName.toLowerCase() === 'svg') {
      const shapes = el.querySelectorAll('path, rect, circle, ellipse, polygon, polyline, text');
      for (const shape of shapes) {
        if (shape.dataset) {
          if (shape.dataset.origFill) {
            if (shape.dataset.origFill === 'none') {
              shape.style.removeProperty('fill');
            } else {
              shape.style.setProperty('fill', shape.dataset.origFill);
            }
            delete shape.dataset.origFill;
          }
          if (shape.dataset.origStroke) {
            if (shape.dataset.origStroke === 'none') {
              shape.style.removeProperty('stroke');
            } else {
              shape.style.setProperty('stroke', shape.dataset.origStroke);
            }
            delete shape.dataset.origStroke;
          }
        }
      }
    }
    
    delete el.dataset.darkFilter;
  }

  if (el.dataset && el.dataset.isButtonOrTab) {
    delete el.dataset.isButtonOrTab;
  }
}

// Safety Reversion Helper: Restores exact original inline text color values
function revertTextColorStyles(el) {
  if (!el || !el.dataset) return;

  if (el.dataset.darkColor) {
    if (el.dataset.origInlineColor && el.dataset.origInlineColor !== 'none') {
      el.style.color = el.dataset.origInlineColor;
    } else {
      el.style.removeProperty('color');
    }
    delete el.dataset.darkColor;
    delete el.dataset.origInlineColor;
  }
}

// Global Reversion Helper
function revertStyles(el) {
  revertBackgroundStyles(el);
  revertTextColorStyles(el);
}

// Process elements to adjust backgrounds and text colors safely
function processElements(elements) {
  if (!isEnabled || elements.length === 0) return;

  // Override active CSS color variables first across all sections and theme wrappers in < 1ms
  overrideCssVariables();

  // Sort elements by DOM depth to guarantee parent styles are updated before checking child environments
  const sortedElements = sortElementsByDepth(elements);

  // Cache to store layout background results to speed up contrast processing (Memoized DFS)
  const bgCache = new Map();

  for (let i = 0; i < sortedElements.length; i++) {
    const el = sortedElements[i];
    if (!el || el.nodeType !== Node.ELEMENT_NODE) continue;
    
    const tagName = el.tagName.toLowerCase();

    // --- SKIP NON-RENDERING TAGS IMMEDIATELY ---
    if (['script', 'style', 'meta', 'link', 'head', 'title', 'noscript', 'template'].includes(tagName)) {
      continue;
    }

    const isMediaTag = ['svg', 'img', 'picture'].includes(tagName);
    
    if (!isMediaTag) {
      // Fast layout check using offset properties to prevent getBoundingClientRect reflow thrashing
      const hasSize = (el.offsetWidth > 0 || el.offsetHeight > 0 || el.isConnected);
      if (hasSize) {
        if (processedElements && typeof processedElements.add === 'function') {
          processedElements.add(el);
        }
      }
    }

    // --- PROCESS LOGOS & ICONS (INTELLIGENT INVERSION WITH NESTING PREVENTOR) ---
    if (isLogoElement(el) && !hasInvertedAncestor(el)) {
      const width = el.offsetWidth || el.width || parseInt(el.getAttribute('width')) || 0;
      const height = el.offsetHeight || el.height || parseInt(el.getAttribute('height')) || 0;

      // Size check (allow 0 for unrendered dynamic wrappers/Lottie templates)
      const hasValidSize = (width > 0 && height > 0) ? (width <= 320 && height <= 120) : true;

      if (hasValidSize) {
        if (['div', 'a', 'span'].includes(tagName)) {
          let hasBgImg = false;
          try {
            const comp = window.getComputedStyle(el);
            hasBgImg = comp && comp.backgroundImage !== 'none';
          } catch (e) {}
          if (!hasBgImg) {
            continue;
          }
        }

        const [bgR, bgG, bgB, bgAlpha] = getLogoBackground(el);
        const bgBrightness = (bgR * 299 + bgG * 587 + bgB * 114) / 1000;
        
        if (bgBrightness < 125) {
          if (tagName === 'svg') {
            adjustLogoSvgColors(el);
            el.dataset.darkFilter = 'true';
          } else {
            el.style.setProperty('filter', 'invert(0.9) hue-rotate(180deg)', 'important');
            el.dataset.darkFilter = 'true';
          }
          continue; // Skip standard changes for this element to prevent overlapping rules
        }
      }
    }

    // --- SKIP MEDIA ASSETS & IFRAMES ---
    if (['video', 'canvas', 'iframe'].includes(tagName)) {
      continue;
    }

    // Safe computed style extraction (handles detached elements or hidden frames)
    let style;
    try {
      style = window.getComputedStyle(el);
    } catch (err) {
      continue;
    }
    if (!style) continue;

    // --- 1. HANDLE BACKGROUND COLOR & GRADIENT OVERRIDES ---
    const bgColor = style.backgroundColor;
    const bgImg = style.backgroundImage;
    
    let shouldDarkenBg = false;
    let hasLightGradient = false;

    // Determine if this behaves like a custom button, tab, or interactive pill
    let isCustomInteractive = false;
    try {
      if ((style.cursor === 'pointer' || isInteractiveWidget(el)) && !isStructuralCard(el)) {
        const h = el.getBoundingClientRect().height || el.height || 0;
        if (h === 0 || h <= 75) {
          const hasBg = style.backgroundColor && parseColorToRgb(style.backgroundColor)[3] > 0.1;
          const hasBgImg = style.backgroundImage && style.backgroundImage !== 'none';
          const className = el.getAttribute('class') ? String(el.getAttribute('class')).toLowerCase() : '';
          const role = el.getAttribute('role') || '';
          const hasButtonClass = className.includes('btn') || className.includes('button') || className.includes('tab') || className.includes('pill') || className.includes('cta') || className.includes('action');
          
          if (hasBg || hasBgImg || hasButtonClass || hasButtonOrBgChild(el) || tagName === 'button' || role === 'button' || role === 'tab') {
            isCustomInteractive = true;
          }
        }
      }
    } catch (e) {}

    if (isCustomInteractive) {
      el.dataset.isButtonOrTab = 'true';
    }

    if (bgColor) {
      const [r, g, b, alpha] = parseColorToRgb(bgColor);
      if (alpha > 0.2) {
        const brightness = (r * 299 + g * 587 + b * 114) / 1000;
        
        if (brightness > 130) {
          // Check if the background is a saturated accent/brand color (non-neutral)
          const maxDiff = Math.max(r, g, b) - Math.min(r, g, b);
          
          if (maxDiff >= 20 || isCustomInteractive) {
            // Saturated/colored background or interactive button/tab -> Preserve it!
            shouldDarkenBg = false;
          } else {
            // Neutral light background -> Darken it
            shouldDarkenBg = true;
          }
        }
      }
    }

    // Check background-image gradient brightness (safeguarding custom buttons/tabs)
    if (bgImg && bgImg !== 'none' && bgImg.includes('gradient')) {
      if (isLightGradient(bgImg) && !isCustomInteractive) {
        shouldDarkenBg = true;
        hasLightGradient = true;
      }
    }

    // Overlay buttons and stretched links must stay transparent so they do not cover card images and text!
    const className = el.getAttribute('class') ? String(el.getAttribute('class')).toLowerCase() : '';
    const isOverlayButton = className.includes('overlay') || className.includes('blocklink') || className.includes('cardtrigger') || className.includes('card-trigger') || className.includes('stretched-link') || className.includes('cover-link');
    if (isOverlayButton) {
      shouldDarkenBg = false;
    }

    if (shouldDarkenBg) {
      const darkBgColor = (tagName === 'body' || tagName === 'html') ? '#121212' : '#1c1c24';
      
      // Save original inline background values if they were not already overwritten
      if (!el.dataset.darkBg) {
        el.dataset.origInlineBg = el.style.backgroundColor || 'none';
        el.dataset.origInlineBorder = el.style.borderColor || 'none';
      }

      el.style.setProperty('background-color', darkBgColor, 'important');
      el.style.setProperty('border-color', '#2d2d3e', 'important');
      el.dataset.darkBg = 'true';

      if (hasLightGradient) {
        el.style.setProperty('background-image', 'none', 'important');
        el.dataset.darkBgImg = bgImg; // Store gradient to restore later
      }
    }

    // --- 2. HANDLE TEXT COLOR OVERRIDES ---
    let isInsidePreservedWidget = false;
    let temp = el;
    while (temp && temp !== document.body) {
      if (temp.dataset && temp.dataset.isButtonOrTab === 'true') {
        try {
          const comp = window.getComputedStyle(temp);
          if (comp && !temp.dataset.darkBg) {
            const bgImg = comp.backgroundImage;
            if (bgImg && bgImg !== 'none' && bgImg.includes('url(')) {
              const w = temp.getBoundingClientRect().width || temp.width || 0;
              const h = temp.getBoundingClientRect().height || temp.height || 0;
              if (w > 240 && h > 240) {
                isInsidePreservedWidget = true;
                break;
              }
            }
            const bg = comp.backgroundColor;
            const [r, g, b, alpha] = parseColorToRgb(bg);
            if (alpha > 0.3) {
              const brightness = (r * 299 + g * 587 + b * 114) / 1000;
              if (brightness > 120) {
                isInsidePreservedWidget = true;
                break;
              }
            }
          }
        } catch (e) {}
      }
      temp = temp.parentElement;
    }

    if (!isInsidePreservedWidget) {
      const textColor = style.color;
      if (textColor) {
        const [r, g, b, alpha] = parseColorToRgb(textColor);
        if (alpha > 0.1) {
          const textBrightness = (r * 299 + g * 587 + b * 114) / 1000;

          // If text is dark (brightness < 180), turn it to crisp high-contrast white
          if (textBrightness < 180) {
            if (!el.dataset.darkColor) {
              el.dataset.origInlineColor = el.style.color || 'none';
            }
            el.style.setProperty('color', '#e2e8f0', 'important');
            el.dataset.darkColor = 'true';
          }
        }
      }
    }
  }
}

// Safety Correction Pass: Disabled to prevent unwanted reversion of darkened containers, cards, and links
function runCorrectionPass() {
  return;
}
