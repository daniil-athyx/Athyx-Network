// Dynamic WISP URL Configuration
// Default WISP URL: wss://new-server.baylib.top/connection/
// This can be changed via the settings UI which updates localStorage 'proxServer' key

window.basePath = window.basePath || (typeof location !== 'undefined' ? location.pathname.replace(/[^/]*$/, '') : '/');
var basePath = window.basePath;

const DEFAULT_WISP = "wss://wisp-us-east-backup.plutoniumnet.work/";
let savedWisp = localStorage.getItem("proxServer");
const DEAD_WISP_PATTERNS = [
  "worldmicroscope.com",
  "soyescalahumana.cl",
  "gressvikbmx.no",
  "lervs.ro",
  "simplysweetcakesoc.com",
  "tribeoftwo.com",
  "bitds.eu",
  "anymor.org",
  "eminescusm.ro",
  "kidsprepnest.org",
  "kidsprepglade.org",
  "new-server.baylib.top",
  "gointospace.app",
  "girlspreples.org",
  "wisp.mercurywork.shop",
  "akmalsunriseschool.com"
];

if (savedWisp && DEAD_WISP_PATTERNS.some(dead => savedWisp.includes(dead))) {
  savedWisp = null;
  localStorage.removeItem("proxServer");
}

let _CONFIG = {
  wispurl: savedWisp || DEFAULT_WISP,
  bareurl: undefined
};

// Valid URL patterns for WISP servers (or general ws/wss URLs)
function isValidWispUrl(url) {
  try {
    if (!url || typeof url !== 'string') return false;
    const urlObj = new URL(url);
    return urlObj.protocol === 'wss:' || urlObj.protocol === 'ws:';
  } catch (e) {
    console.warn('Invalid WISP URL format:', url);
    return false;
  }
}

console.assert(isValidWispUrl(DEFAULT_WISP), "Default WISP URL should pass validation");

/**
 * Updates the WISP URL in configuration when localStorage changes
 * @param {string} newUrl - The new WISP URL from localStorage
 */
function updateWispUrl(newUrl) {
  try {
    if (!newUrl || newUrl === _CONFIG.wispurl) {
      console.log('WISP URL unchanged or invalid, skipping update');
      return;
    }

    if (!isValidWispUrl(newUrl)) {
      console.warn('Invalid WISP URL format:', newUrl);
      return;
    }

    const oldUrl = _CONFIG.wispurl;
    _CONFIG.wispurl = newUrl;

    console.log(`WISP URL updated from ${oldUrl} to ${newUrl}`);

    // Broadcast message to service worker if available
    if (typeof navigator !== 'undefined' && navigator.serviceWorker && navigator.serviceWorker.controller) {
      navigator.serviceWorker.controller.postMessage({
        type: 'config',
        wispurl: newUrl
      });
    }

    // Dispatch custom event for other parts of the app
    window.dispatchEvent(new CustomEvent('wispUrlUpdated', {
      detail: {
        oldUrl,
        newUrl,
        bareUrl: _CONFIG.bareurl
      }
    }));

  } catch (error) {
    console.error('Error updating WISP URL:', error);
  }
}

// Listen for localStorage changes on the proxServer key
window.addEventListener('storage', (event) => {
  if (event.key === 'proxServer') {
    updateWispUrl(event.newValue);
  }
});

// Also listen for our own localStorage changes (same window)
window.addEventListener('localStorageUpdate', (event) => {
  if (event.key === 'proxServer') {
    updateWispUrl(event.newValue);
  }
});

// Export for module usage if needed
if (typeof module !== 'undefined' && module.exports) {
  module.exports = { _CONFIG, isValidWispUrl, updateWispUrl, basePath };
}
