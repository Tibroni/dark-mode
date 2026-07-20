// src/constants.js
// Global constants and state variables shared across the Dark Mode extension engine
// Note: Uses var for top-level declarations to ensure cross-file sharing in MV3 content script scope

var DEFAULT_STYLE_ID = 'dark-mode-default-style';
var startTime = Date.now();
var lastToggleTime = 0;
var observer = null;
var viewportObserver = null;
var isEnabled = false;
var isUsingNativeDark = false;
var processedElements = new WeakSet();
var pendingNodes = [];
var pendingAttributeNodes = [];
var pendingTimeout = null;

// Shared canvas color parser for modern color spaces like OKLCH
var colorParserCanvas = null;
var colorParserCtx = null;

// Common CSS custom property (variables) names for layout styling
var COMMON_BG_VARS = [
  '--background', '--bg', '--surface', '--main-bg', '--body-bg', 
  '--app-bg', '--theme-bg', '--color-bg', '--background-color',
  '--surface-alt', '--bg-color', '--surface-color'
];

var COMMON_TEXT_VARS = [
  '--foreground', '--text', '--primary-text', '--body-text', 
  '--main-text', '--color-text', '--text-color', '--foreground-color'
];

var COMMON_BORDER_VARS = [
  '--border', '--border-color', '--border-subtle'
];

// Cache to store original prefers-color-scheme media queries text to support reverting
var mediaQueryCache = new Map();
