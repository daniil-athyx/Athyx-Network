// Calculate the dynamic base path for the Service Worker.
const swPath = self.location.pathname;
const basePath = swPath.substring(0, swPath.lastIndexOf('/') + 1);

// Fallback for basePath to ensure it's always defined
self.basePath = self.basePath || basePath;

self.$scramjet = {
    files: {
        wasm: '/scramjet/JS/scramjet.wasm.wasm',
        sync: '/scramjet/JS/scramjet.sync.js',
    }
};

// Load ALL required scripts at the top level.
importScripts('/scramjet/JS/scramjet.all.js?v=17');
importScripts('/scramjet/B/index.js');

const { ScramjetServiceWorker } = $scramjetLoadWorker();

const defaultScramjetConfig = {
    prefix: '/scramjet/JS/scramjet/',
    globals: {
        wrapfn: "$scramjet$wrap",
        wrappropertybase: "$scramjet__",
        wrappropertyfn: "$scramjet$prop",
        cleanrestfn: "$scramjet$clean",
        importfn: "$scramjet$import",
        rewritefn: "$scramjet$rewrite",
        metafn: "$scramjet$meta",
        setrealmfn: "$scramjet$setrealm",
        pushsourcemapfn: "$scramjet$pushsourcemap",
        trysetfn: "$scramjet$tryset",
        templocid: "$scramjet$temploc",
        tempunusedid: "$scramjet$tempunused"
    },
    files: {
        wasm: '/scramjet/JS/scramjet.wasm.wasm',
        all: '/scramjet/JS/scramjet.all.js?v=17',
        sync: '/scramjet/JS/scramjet.sync.js'
    },
    flags: {
        serviceworkers: true,
        syncxhr: true,
        strictRewrites: false,
        rewriterLogs: false,
        captureErrors: false,
        cleanErrors: false,
        scramitize: false,
        sourcemaps: false,
        destructureRewrites: false,
        interceptDownloads: false,
        allowInvalidJs: true,
        allowFailedIntercepts: true
    },
    siteFlags: {},
    codec: {
        encode: (e => e ? encodeURIComponent(e) : e).toString(),
        decode: (e => e ? decodeURIComponent(e) : e).toString()
    }
};

const scramjet = new ScramjetServiceWorker({
    prefix: '/scramjet/JS/scramjet/',
    flags: {
        serviceworkers: true,
        syncxhr: true,
        allowInvalidJs: true,
        allowFailedIntercepts: true
    }
});
scramjet.config = defaultScramjetConfig;

self.addEventListener('install', (event) => {
    self.skipWaiting();
});

self.addEventListener('activate', (event) => {
    event.waitUntil(
        caches.keys().then(cacheNames => {
            return Promise.all(
                cacheNames.map(cacheName => caches.delete(cacheName))
            );
        }).then(() => self.clients.claim())
    );
});

const INTERNAL_PREFIXES = [
    '/pages/',
    '/js/',
    '/assets/',
    '/images/',
    '/raldi/',
    '/scramjet/JS/',
    '/scramjet/B/',
    '/scramjet/Ep/'
];

const INTERNAL_EXACT = new Set([
    '/',
    '/index.html',
    '/themes.css',
    '/auth.css',
    '/quotes.txt',
    '/update_log.json',
    '/ads.txt',
    '/wisp.txt',
    '/sw.js',
    '/scramjet/',
    '/scramjet/index.html',
    '/scramjet/NT.html',
    '/scramjet/compat-error.html',
    '/scramjet/settings.html',
    '/scramjet/script.js',
    '/scramjet/style.css',
    '/scramjet/prxxry.config.js',
    '/scramjet/libcurl.mjs',
    '/scramjet/sw.js'
]);

function isInternalSiteAsset(pathname) {
    if (INTERNAL_EXACT.has(pathname)) return true;
    for (let i = 0; i < INTERNAL_PREFIXES.length; i++) {
        if (pathname.startsWith(INTERNAL_PREFIXES[i])) return true;
    }
    return false;
}

const FALLBACK_WISPS = [
    "wss://girlspreples.org/wi/",
    "wss://wisp.plutoniumnet.work/",
    "wss://wisp-us-east-backup.plutoniumnet.work/",
    "wss://wisp-us-west-backup.plutoniumnet.work/",
    "wss://tokyo.new-updates.info/wisp/",
    "wss://wisp.mercurywork.shop/",
    "wss://studynestlab.org/sb/w/",
    "wss://akmalsunriseschool.com/wisp/",
    "wss://kidsmathnest.org/wisp/"
];
let wispFallbackIndex = 0;

function withIframeSafeHeaders(headersObj = {}) {
    const h = new Headers(headersObj);
    h.delete('x-frame-options');
    h.delete('content-security-policy');
    h.delete('content-security-policy-report-only');
    h.delete('cross-origin-opener-policy');
    h.delete('cross-origin-embedder-policy');
    h.delete('cross-origin-resource-policy');
    h.set('Cross-Origin-Embedder-Policy', 'credentialless');
    h.set('Cross-Origin-Resource-Policy', 'cross-origin');
    return h;
}

let clientInitPromise = null;
async function ensureBareClient(forceReconnect = false) {
    if (scramjet.client && !forceReconnect) return scramjet.client;
    if (clientInitPromise) return await clientInitPromise;

    clientInitPromise = (async () => {
        try {
            await configReadyPromise;
            const wisp = wispConfig.wispurl || FALLBACK_WISPS[0];
            const connection = new BareMux.BareMuxConnection(`/scramjet/B/worker.js`);
            if (forceReconnect) {
                await connection.setTransport(`/scramjet/Ep/index.mjs`, [{ wisp }]);
            } else {
                try {
                    const transport = await connection.getTransport();
                    if (!transport) {
                        await connection.setTransport(`/scramjet/Ep/index.mjs`, [{ wisp }]);
                    }
                } catch (_) {
                    await connection.setTransport(`/scramjet/Ep/index.mjs`, [{ wisp }]);
                }
            }
            scramjet.client = new BareMux.BareClient(`/scramjet/B/worker.js`);
            return scramjet.client;
        } finally {
            clientInitPromise = null;
        }
    })();

    return await clientInitPromise;
}

async function rotateFallbackWisp() {
    const current = wispConfig.wispurl || FALLBACK_WISPS[0];
    const curIdx = FALLBACK_WISPS.indexOf(current);
    wispFallbackIndex = curIdx !== -1 ? (curIdx + 1) % FALLBACK_WISPS.length : (wispFallbackIndex + 1) % FALLBACK_WISPS.length;
    const nextWisp = FALLBACK_WISPS[wispFallbackIndex];
    wispConfig.wispurl = nextWisp;
    scramjet.client = null;
    await ensureBareClient(true);
    return nextWisp;
}

self.addEventListener("fetch", (event) => {
    const prefix = `${self.location.origin}/scramjet/JS/scramjet/`;
    const wasmUrl = `${self.location.origin}/scramjet/JS/scramjet.wasm.wasm`;
    const reqUrlStr = event.request.url;
    const refStr = event.request.referrer || '';

    const isDirectProxyReq = reqUrlStr.startsWith(prefix) || reqUrlStr.startsWith(wasmUrl);
    const isFromProxiedPage = refStr.startsWith(prefix);

    // Do not intercept unrelated requests from non-proxy pages (games, homepage, settings)
    // Also let internal Scramjet/site assets (like scramjet.sync.js, BareMux worker.js) bypass SW directly
    if (!isDirectProxyReq) {
        if (!isFromProxiedPage) return;
        try {
            const u = new URL(reqUrlStr);
            if (u.origin === self.location.origin && isInternalSiteAsset(u.pathname)) {
                return;
            }
        } catch (_) {}
    }

    event.respondWith((async () => {
        const requestUrl = new URL(reqUrlStr);
        const compatibilityEnabled = wispConfig.compatCheck === true;
        const requestFallbackEnabled = wispConfig.requestFallback === true;
        const reducedFeatureMode = wispConfig.reducedFeature === true;

        try {
            if (compatibilityEnabled && requestUrl.protocol === 'http:' && self.location.protocol === 'https:') {
                return fetch(event.request, { mode: 'cors', redirect: 'manual' });
            }

            if (reducedFeatureMode && !reqUrlStr.startsWith(self.location.origin)) {
                return fetch(event.request);
            }

            await scramjet.loadConfig();
            if (!scramjet.config) {
                scramjet.config = defaultScramjetConfig;
            }
            if (scramjet.route(event)) {
                if (reqUrlStr.startsWith(prefix)) {
                    try {
                        let inner = decodeURIComponent(reqUrlStr.slice(prefix.length));
                        if (inner.startsWith(prefix)) {
                            while (inner.startsWith(prefix)) {
                                inner = decodeURIComponent(inner.slice(prefix.length));
                            }
                            return Response.redirect(`${prefix}${encodeURIComponent(inner)}`, 302);
                        }
                    } catch (e) { }
                }
                try {
                    const proxiedResp = await scramjet.fetch(event);
                    if (proxiedResp && proxiedResp.status !== 0 && proxiedResp.type !== 'opaque') {
                        const h = withIframeSafeHeaders(proxiedResp.headers);
                        // Prevent Firefox NS_ERROR_INVALID_CONTENT_ENCODING on already-decoded streams (e.g. Twitch .m3u8)
                        h.delete('content-encoding');
                        h.delete('transfer-encoding');
                        const isNullBodyStatus = proxiedResp.status === 101 || proxiedResp.status === 204 || proxiedResp.status === 205 || proxiedResp.status === 304;
                        return new Response(isNullBodyStatus ? null : proxiedResp.body, {
                            status: proxiedResp.status,
                            statusText: proxiedResp.statusText,
                            headers: h
                        });
                    }
                    return proxiedResp;
                } catch (err) {
                    console.error('[Scramjet SW] Proxy request failed:', err);
                    if (!requestFallbackEnabled) {
                        const errHtml = '<!doctype html><html><body style="margin:0;background:#09090b;color:#e4e4e7;font-family:system-ui,sans-serif;display:flex;align-items:center;justify-content:center;height:100vh;text-align:center;padding:24px;"><div><h2 style="margin:0 0 8px;color:#fff;">Proxy Connection Failed</h2><p style="margin:0;color:#a1a1aa;font-size:14px;">The current WISP server may be blocked on this network. Open the gear icon (Proxy Settings) to try another server, or reload.</p></div></body></html>';
                        return new Response(errHtml, {
                            status: 502,
                            statusText: 'Bad Gateway',
                            headers: withIframeSafeHeaders({ 'content-type': 'text/html; charset=utf-8' })
                        });
                    }
                    return fetch(event.request, { mode: 'cors', redirect: 'manual' });
                }
            }

            // CroxyProxy-style Referrer Origin Recovery:
            // Catch root-relative or subfolder-escaped requests originating from a proxied page
            if (
                isFromProxiedPage &&
                requestUrl.origin === self.location.origin &&
                !isInternalSiteAsset(requestUrl.pathname)
            ) {
                try {
                    const encodedRef = refStr.slice(prefix.length).split('?')[0].split('#')[0];
                    const targetRefUrl = new URL(decodeURIComponent(encodedRef));
                    let relPath = requestUrl.pathname;
                    if (basePath !== '/' && relPath.startsWith(basePath)) {
                        relPath = '/' + relPath.slice(basePath.length);
                    }
                    const recoveredTarget = new URL(relPath + requestUrl.search, targetRefUrl.origin).href;
                    return Response.redirect(`${prefix}${encodeURIComponent(recoveredTarget)}`, 307);
                } catch (_) {}
            }

            return await fetch(event.request);
        } catch (err) {
            if (requestFallbackEnabled) {
                try {
                    return await fetch(event.request);
                } catch (fallbackError) {
                    return new Response('The page could not be loaded.', {
                        status: 502,
                        statusText: 'Bad Gateway',
                        headers: withIframeSafeHeaders({ 'content-type': 'text/plain; charset=utf-8' })
                    });
                }
            }
            return new Response(null, { status: 204, headers: withIframeSafeHeaders() });
        }
    })());
});

let wispConfig = {};

const AD_DOMAINS = [
    'doubleclick.net', 'google-analytics.com', 'googlesyndication.com',
    'adservice.google.com', 'amazon-adsystem.com', 'criteo.com',
    'outbrain.com', 'taboola.com', 'adtech.de', 'advertising.com',
    'scorecardresearch.com', 'quantserve.com', 'zedo.com', 'yieldmanager.com',
    'adnxs.com', 'rubiconproject.com', 'openx.net', 'casalemedia.com',
    'pubmatic.com', 'smartadserver.com', 'exponential.com',
    'serving-sys.com', 'adblade.com', 'adroll.com', 'media.net',
    'moatads.com', 'adsrvr.org', 'spotxchange.com', 'turn.com',
    'mathtag.com', 'adnexus.net', 'fastclick.net'
];

function isAdDomain(hostname) {
    return AD_DOMAINS.some(adDomain => hostname === adDomain || hostname.endsWith('.' + adDomain));
}

// Prevent Race Condition: Create a promise that resolves when the config message is received.
let resolveConfigReady;
const configReadyPromise = new Promise(resolve => {
    resolveConfigReady = resolve;
    // Safety fallback so requests never hang if config message is delayed
    setTimeout(() => {
        if (!wispConfig.wispurl) {
            wispConfig.wispurl = "wss://girlspreples.org/wi/";
        }
        resolve();
    }, 3000);
});

self.addEventListener("message", ({ data }) => {
    if (data && data.type === "config") {
        if (data.wispurl) {
            const oldWisp = wispConfig.wispurl;
            wispConfig.wispurl = data.wispurl;
            if (resolveConfigReady) {
                resolveConfigReady();
                resolveConfigReady = null; // Ensure it only resolves once
            }
            if (scramjet.client && oldWisp && oldWisp !== data.wispurl) {
                scramjet.client = null; // Force recreation on next request to avoid transport errors
            }
        }
        if (data.hasOwnProperty('adblock')) {
            wispConfig.adblock = data.adblock;
        }
        if (data.hasOwnProperty('compatCheck')) {
            wispConfig.compatCheck = data.compatCheck;
        }
        if (data.hasOwnProperty('transportFallback')) {
            wispConfig.transportFallback = data.transportFallback;
        }
        if (data.hasOwnProperty('requestFallback')) {
            wispConfig.requestFallback = data.requestFallback;
        }
        if (data.hasOwnProperty('offlinePage')) {
            wispConfig.offlinePage = data.offlinePage;
        }
        if (data.hasOwnProperty('reducedFeature')) {
            wispConfig.reducedFeature = data.reducedFeature;
        }
    }
});

// The main Scramjet listener where the proxying logic happens.
scramjet.addEventListener("request", async (e) => {
    if (wispConfig.adblock) {
        try {
            const urlObj = new URL(e.url);
            if (isAdDomain(urlObj.hostname)) {
                e.response = new Response("Blocked by Adblocker", { status: 403 });
                return;
            }
        } catch (err) { }
    }

    e.response = (async () => {
        // Serve official HTML5Test ES6 module test script when /assets/modules.js is requested
        try {
            const targetUrl = new URL(e.url);
            if (targetUrl.pathname === '/assets/modules.js') {
                const modCode = 'var scoped = true;\nexport default scoped;\nif (typeof callback_es6_modules === "function") { callback_es6_modules(!("scoped" in window)); }\n';
                const modRes = new Response(modCode, {
                    status: 200,
                    statusText: 'OK',
                    headers: { 'content-type': 'application/javascript; charset=utf-8' }
                });
                modRes.rawHeaders = { 'content-type': 'application/javascript; charset=utf-8' };
                return modRes;
            }
        } catch (_) {}

        // Ensure BareClient singleton with connection deduplication
        await ensureBareClient();

        // Buffer stream body to prevent disturbed stream errors on retry
        let bodyPayload = e.body;
        if (bodyPayload && typeof bodyPayload.getReader === 'function') {
            try {
                const res = new Response(bodyPayload);
                bodyPayload = await res.arrayBuffer();
            } catch (_) {}
        }

        const reqHeaders = Object.assign({}, e.requestHeaders || {});
        try {
            const targetUrlObj = new URL(e.url);
            const scramPrefix = `${self.location.origin}/scramjet/JS/scramjet/`;
            const decodeProxiedUrl = (raw) => {
                if (!raw || typeof raw !== 'string') return '';
                const idx = raw.indexOf('/scramjet/JS/scramjet/');
                if (idx !== -1) {
                    try {
                        let decoded = decodeURIComponent(raw.slice(idx + '/scramjet/JS/scramjet/'.length));
                        while (decoded.includes('/scramjet/JS/scramjet/')) {
                            decoded = decodeURIComponent(decoded.slice(decoded.indexOf('/scramjet/JS/scramjet/') + '/scramjet/JS/scramjet/'.length));
                        }
                        return decoded;
                    } catch (_) {}
                }
                return raw.startsWith(self.location.origin) ? '' : raw;
            };

            // Resolve true Referer & Page Origin (preserving cross-subdomain origins like www.twitch.tv -> gql.twitch.tv / usher.ttvnw.net)
            const existingRef = reqHeaders['referer'] || reqHeaders['Referer'] || '';
            const decodedRef = decodeProxiedUrl(existingRef) || decodeProxiedUrl(e.rawClientUrl || e.referrer || '');
            let pageOrigin = targetUrlObj.origin;
            delete reqHeaders['referer'];
            if (decodedRef && decodedRef.startsWith('http')) {
                reqHeaders['Referer'] = decodedRef;
                try {
                    pageOrigin = new URL(decodedRef).origin;
                } catch (_) {}
            } else {
                reqHeaders['Referer'] = targetUrlObj.origin + '/';
            }

            // Rewrite proxy Origin to the proxied page's true Origin (not target subdomain origin)
            const existingOrigin = reqHeaders['origin'] || reqHeaders['Origin'] || '';
            delete reqHeaders['origin'];
            if (existingOrigin) {
                if (existingOrigin === self.location.origin) {
                    reqHeaders['Origin'] = pageOrigin;
                } else {
                    reqHeaders['Origin'] = existingOrigin;
                }
            } else if (e.method && e.method.toUpperCase() !== 'GET' && e.method.toUpperCase() !== 'HEAD') {
                reqHeaders['Origin'] = pageOrigin;
            }
        } catch (_) {}

        const fetchOpts = {
            method: e.method,
            body: bodyPayload,
            headers: reqHeaders,
            credentials: "include",
            mode: e.mode === "cors" ? e.mode : "same-origin",
            cache: e.cache,
            redirect: "manual",
            duplex: "half",
        };
        try {
            return await scramjet.client.fetch(e.url, fetchOpts);
        } catch (err) {
            if (err && /no bare clients/i.test(err.message)) {
                await ensureBareClient(true);
                return await scramjet.client.fetch(e.url, fetchOpts);
            }
            // Auto-failover to next WISP server if current WISP is blocked on school/enterprise network
            for (let attempt = 0; attempt < 2; attempt++) {
                try {
                    await rotateFallbackWisp();
                    return await scramjet.client.fetch(e.url, fetchOpts);
                } catch (_) {}
            }
            throw err;
        }
    })();
});
