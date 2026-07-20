// src/domHelpers.js
// DOM tree traversal, logo heuristics, and widget helper functions

// Helper: Checks if an element matches logo tags or common logo wrappers/Lottie container classes
function getDomainBrand() {
  try {
    const hostname = window.location.hostname;
    const parts = hostname.split('.');
    if (parts.length >= 2) {
      const brand = parts[0] === 'www' ? parts[1] : parts[0];
      if (brand && brand.length >= 3) {
        return brand.toLowerCase();
      }
    }
  } catch (e) {}
  return '';
}

function isLogoElement(el) {
  const tagName = el.tagName.toLowerCase();
  const brandName = getDomainBrand();
  
  // 1. Check direct image or vector tags
  if (tagName === 'img' || tagName === 'svg') {
    const className = el.getAttribute('class') ? String(el.getAttribute('class')).toLowerCase() : '';
    const id = el.getAttribute('id') ? String(el.getAttribute('id')).toLowerCase() : '';
    const src = el.getAttribute('src') ? String(el.getAttribute('src')).toLowerCase() : '';
    const alt = el.getAttribute('alt') ? String(el.getAttribute('alt')).toLowerCase() : '';
    const ariaLabel = el.getAttribute('aria-label') ? String(el.getAttribute('aria-label')).toLowerCase() : '';
    const title = el.getAttribute('title') ? String(el.getAttribute('title')).toLowerCase() : '';
    
    // Product photos and large images (> 60px x 60px or with card/product/hero/media classes) must never be treated as vector logos
    const w = el.offsetWidth || el.width || parseInt(el.getAttribute('width')) || 0;
    const h = el.offsetHeight || el.height || parseInt(el.getAttribute('height')) || 0;
    const isProductPhoto = (w > 60 || h > 60) || className.includes('card') || className.includes('hero') || className.includes('product') || className.includes('photo') || className.includes('media') || src.includes('card') || src.includes('product');

    if (isProductPhoto) {
      return false;
    }

    const isBrandOrLogo = className.includes('logo') || className.includes('brand') || 
                          id.includes('logo') || id.includes('brand') || 
                          src.includes('logo') || src.includes('brand') ||
                          (brandName && (className.includes(brandName) || id.includes(brandName)));
    
    if (isBrandOrLogo) {
      return true;
    }
    
    // Check if it sits inside a logo, brand, or ticker container anywhere on the page
    let parent = el.parentElement;
    while (parent && parent !== document.body) {
      const pTag = parent.tagName.toLowerCase();
      const pClass = parent.getAttribute('class') ? String(parent.getAttribute('class')).toLowerCase() : '';
      const pId = parent.getAttribute('id') ? String(parent.getAttribute('id')).toLowerCase() : '';
      const pName = parent.getAttribute('data-framer-name') ? String(parent.getAttribute('data-framer-name')).toLowerCase() : '';
      const pAlt = parent.getAttribute('alt') ? String(parent.getAttribute('alt')).toLowerCase() : '';
      const pAriaLabel = parent.getAttribute('aria-label') ? String(parent.getAttribute('aria-label')).toLowerCase() : '';
      
      if (
        pClass.includes('logo') || pClass.includes('brand') || pClass.includes('ticker') || pClass.includes('marquee') ||
        pId.includes('logo') || pId.includes('brand') || pId.includes('ticker') || pId.includes('marquee') ||
        pName.includes('logo') || pName.includes('brand') || pName.includes('ticker') || pName.includes('marquee') ||
        (brandName && (pClass.includes(brandName) || pId.includes(brandName) || pName.includes(brandName) || pAlt.includes(brandName) || pAriaLabel.includes(brandName)))
      ) {
        return true;
      }
      if (pTag === 'a') {
        const href = parent.getAttribute('href');
        if (href) {
          try {
            const resolvedUrl = new URL(href, window.location.href);
            if (resolvedUrl.origin === window.location.origin && (resolvedUrl.pathname === '/' || resolvedUrl.pathname === '' || resolvedUrl.pathname === '/home')) {
              return true;
            }
          } catch (e) {
            if (href === '/' || href === window.location.origin || href === window.location.origin + '/' || href === './') {
              return true;
            }
          }
        }
      }
      parent = parent.parentElement;
    }
  }
  
  // 2. Check layout wrapper elements (div, a, span) specifically designed for logos/Lottie players
  if (['div', 'a', 'span'].includes(tagName)) {
    const className = el.getAttribute('class') ? String(el.getAttribute('class')).toLowerCase() : '';
    const id = el.getAttribute('id') ? String(el.getAttribute('id')).toLowerCase() : '';
    const ariaLabel = el.getAttribute('aria-label') ? String(el.getAttribute('aria-label')).toLowerCase() : '';
    const title = el.getAttribute('title') ? String(el.getAttribute('title')).toLowerCase() : '';
    
    const isLogoWrapper = className.includes('logo-wrap') || 
                          className.includes('logo_wrap') || 
                          className.includes('logo-container') ||
                          className.includes('logo_lottie') ||
                          className.includes('brand-wrap') ||
                          (className.includes('logo') && !className.includes('nav-links') && !className.includes('menu')) ||
                          (id.includes('logo') && !id.includes('menu')) ||
                          (brandName && (
                            (className.includes(brandName) && (className.includes('logo') || className.includes('icon') || className.includes('nav') || className.includes('header') || className.includes('root') || className.includes('btn') || className.includes('button'))) ||
                            (id.includes(brandName) && (id.includes('logo') || id.includes('icon') || id.includes('nav') || id.includes('header') || id.includes('root') || id.includes('btn') || id.includes('button'))) ||
                            (ariaLabel.includes(brandName) || title.includes(brandName))
                          ));
                          
    if (isLogoWrapper) {
      return true;
    }
  }
  
  return false;
}

// Helper: Checks if any parent in the tree has already been inverted to prevent double-inversions
function hasInvertedAncestor(el) {
  let temp = el.parentElement;
  while (temp && temp !== document.body) {
    if (temp.dataset && temp.dataset.darkFilter === 'true') {
      try {
        const style = window.getComputedStyle(temp);
        if (style && style.display === 'contents') {
          temp = temp.parentElement;
          continue; // Ignore this ancestor because display:contents elements do not render styling
        }
      } catch (e) {}
      return true;
    }
    temp = temp.parentElement;
  }
  return false;
}

// Helper: Unifies interactive elements checking for buttons, tabs, links and container wrappers
function isInteractiveWidget(el) {
  if (!el || el.nodeType !== Node.ELEMENT_NODE) return false;

  const tagName = el.tagName.toLowerCase();
  const className = el.getAttribute('class') ? String(el.getAttribute('class')).toLowerCase() : '';
  const role = el.getAttribute('role') || '';

  // 1. Direct interactive elements
  if (['button', 'input', 'select', 'textarea'].includes(tagName) || role === 'button' || role === 'tab') {
    return true;
  }

  // 2. Class names matching common interactive triggers
  if (
    className.includes('btn') || 
    className.includes('button') || 
    className.includes('badge') ||
    className.includes('tab') || 
    className.includes('pill') ||
    className.includes('cta') ||
    className.includes('action')
  ) {
    return true;
  }

  // 3. Anchor link or descendant of anchor link / button
  if (tagName === 'a') {
    return true;
  }

  let parent = el.parentElement;
  while (parent && parent !== document.body) {
    const pTag = parent.tagName.toLowerCase();
    const pRole = parent.getAttribute('role') || '';
    const pClass = parent.getAttribute('class') ? String(parent.getAttribute('class')).toLowerCase() : '';
    if (
      pTag === 'a' || 
      pTag === 'button' || 
      pRole === 'button' || 
      pRole === 'tab' ||
      pClass.includes('btn') ||
      pClass.includes('button') ||
      pClass.includes('cta')
    ) {
      return true;
    }
    parent = parent.parentElement;
  }

  // 4. Element contains an anchor link directly inside it (link container wrapper)
  if (el.querySelector('a') !== null) {
    return true;
  }

  return false;
}

// Helper: Checks if an element contains structural children (meaning it is a content block/card, not a button/tab)
function isStructuralCard(el) {
  if (!el || el.nodeType !== Node.ELEMENT_NODE) return false;
  
  const tagName = el.tagName.toLowerCase();
  if (['h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'ul', 'ol', 'li', 'article', 'section', 'header', 'footer', 'nav'].includes(tagName)) {
    return true;
  }
  
  if (el.querySelector('h1, h2, h3, h4, h5, h6, ul, ol, li, article, section, header, footer, nav') !== null) {
    return true;
  }
  
  return false;
}

// Helper: Checks if an element has a child with a visible background color, background image, or button class
function hasButtonOrBgChild(el) {
  if (!el || !el.children) return false;
  for (const child of el.children) {
    if (child.nodeType !== Node.ELEMENT_NODE) continue;
    try {
      const cStyle = window.getComputedStyle(child);
      if (!cStyle) continue;
      const cBg = cStyle.backgroundColor && parseColorToRgb(cStyle.backgroundColor)[3] > 0.1;
      const cBgImg = cStyle.backgroundImage && cStyle.backgroundImage !== 'none';
      const cClass = child.getAttribute('class') ? String(child.getAttribute('class')).toLowerCase() : '';
      if (cBg || cBgImg || cClass.includes('btn') || cClass.includes('button') || cClass.includes('tab') || cClass.includes('pill') || cClass.includes('cta') || cClass.includes('action')) {
        return true;
      }
    } catch (e) {}
  }
  return false;
}

// Helper: Climbs parent tree to resolve the actual visible background color environment of a logo
function getLogoBackground(el) {
  let temp = el.parentElement;
  while (temp) {
    if (temp.dataset && temp.dataset.darkBg === 'true') {
      return [18, 18, 18, 1]; // Dark (darkened by our engine)
    }
    
    // Check computed background color
    try {
      const style = window.getComputedStyle(temp);
      if (style) {
        const bg = style.backgroundColor;
        const [r, g, b, alpha] = parseColorToRgb(bg);
        if (alpha > 0.1) {
          return [r, g, b, alpha];
        }
      }
    } catch (e) {}
    
    temp = temp.parentElement;
  }
  return [18, 18, 18, 1]; // Default dark mode background
}

// Helper: Selectively turns dark neutral paths inside SVG logos white, leaving colored brand paths (e.g. Replit orange) unchanged
function adjustLogoSvgColors(svg) {
  const shapes = svg.querySelectorAll('path, rect, circle, ellipse, polygon, polyline, text');
  for (const shape of shapes) {
    try {
      const style = window.getComputedStyle(shape);
      
      // 1. Adjust Fill Color
      let fill = style.fill;
      if (fill === 'currentColor') {
        fill = style.color;
      }
      if (fill && fill !== 'none') {
        const [r, g, b, alpha] = parseColorToRgb(fill);
        if (alpha > 0.1) {
          const brightness = (r * 299 + g * 587 + b * 114) / 1000;
          const maxDiff = Math.max(r, g, b) - Math.min(r, g, b);
          
          // Neutral and dark/gray -> turn white
          if (brightness < 240 && maxDiff < 20) {
            if (!shape.dataset.origFill) {
              shape.dataset.origFill = shape.style.fill || 'none';
            }
            shape.style.setProperty('fill', '#ffffff', 'important');
          }
        }
      }
      
      // 2. Adjust Stroke Color
      let stroke = style.stroke;
      if (stroke === 'currentColor') {
        stroke = style.color;
      }
      if (stroke && stroke !== 'none') {
        const [r, g, b, alpha] = parseColorToRgb(stroke);
        if (alpha > 0.1) {
          const brightness = (r * 299 + g * 587 + b * 114) / 1000;
          const maxDiff = Math.max(r, g, b) - Math.min(r, g, b);
          
          // Neutral and dark/gray -> turn white
          if (brightness < 240 && maxDiff < 20) {
            if (!shape.dataset.origStroke) {
              shape.dataset.origStroke = shape.style.stroke || 'none';
            }
            shape.style.setProperty('stroke', '#ffffff', 'important');
          }
        }
      }
    } catch (e) {}
  }
}

// Sort elements so that parents are processed before their descendants (depth-first processing order)
function sortElementsByDepth(elements) {
  // Elements are already retrieved in depth-first preorder (parents before children) by getElementsRecursive.
  // Direct return is optimal and eliminates layout sorting lag.
  return elements;
}

// Recursively extract all elements from DOM, including those inside Shadow DOMs
function getElementsRecursive(nodes) {
  const result = [];
  function traverse(node) {
    if (!node) return;
    const type = node.nodeType;
    
    if (type === Node.ELEMENT_NODE) {
      result.push(node);
      if (node.shadowRoot) {
        traverse(node.shadowRoot);
      }
      
      // Handle same-origin iframe elements
      if (node.tagName.toLowerCase() === 'iframe') {
        try {
          const doc = node.contentDocument || node.contentWindow.document;
          if (doc && doc.body) {
            traverse(doc.body);
          }
        } catch (e) {}
      }

      const children = node.children;
      if (children) {
        for (let i = 0; i < children.length; i++) {
          traverse(children[i]);
        }
      }
    } else if (type === Node.DOCUMENT_FRAGMENT_NODE || type === Node.DOCUMENT_NODE) {
      const children = node.children;
      if (children) {
        for (let i = 0; i < children.length; i++) {
          traverse(children[i]);
        }
      }
    }
  }
  for (let i = 0; i < nodes.length; i++) {
    traverse(nodes[i]);
  }
  return result;
}
