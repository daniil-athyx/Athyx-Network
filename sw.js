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
importScripts('/scramjet/B/index.js?v=2');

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
        serviceworkers: false,
        syncxhr: false,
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
    prefix: '/scramjet/JS/scramjet/'
});
scramjet.config = defaultScramjetConfig;

self.addEventListener('install', (event) => {
    self.skipWaiting();
});

self.addEventListener('activate', (event) => {
    event.waitUntil(
        caches.keys().then(cacheNames => {
            return Promise.all(
                cacheNames
                    .filter(cacheName => cacheName !== 'athyx-sw-config-v1' && cacheName !== 'athyx-gif-cache-v1')
                    .map(cacheName => caches.delete(cacheName))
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

const ADULT_BLOCKED_DOMAINS = new Set([
    'pornhub.com', 'pornhubpremium.com', 'xvideos.com', 'xvideos2.com', 'xvideos3.com',
    'xnxx.com', 'xnxx2.com', 'xnxx3.com', 'xhamster.com', 'xhamster2.com', 'xhamster3.com',
    'xhamster42.desi', 'redtube.com', 'youporn.com', 'tube8.com', 'spankbang.com',
    'eporner.com', 'hqporner.com', 'beeg.com', 'tnaflix.com', 'txxx.com', 'drtuber.com',
    'sunporno.com', 'porntrex.com', 'pornone.com', 'pornhat.com', 'porn300.com',
    'pornhd.com', 'porndig.com', 'pornzog.com', 'pornktube.com', 'daftsex.com',
    'youjizz.com', 'jizzbunker.com', 'motherless.com', 'heavy-r.com', 'efukt.com',
    'erome.com', 'redgifs.com', 'scrolller.com', 'brazzers.com', 'bangbros.com',
    'naughtyamerica.com', 'realitykings.com', 'mofos.com', 'vixen.com', 'blacked.com',
    'tushy.com', 'deeper.com', 'teamskeet.com', 'evilangel.com', 'kink.com',
    'chaturbate.com', 'stripchat.com', 'bongacams.com', 'livejasmin.com', 'myfreecams.com',
    'cam4.com', 'camsoda.com', 'flirt4free.com', 'imlive.com', 'streamate.com',
    'onlyfans.com', 'fansly.com', 'manyvids.com', 'clips4sale.com', 'iwantclips.com',
    'loyalfans.com', 'justfor.fans', 'fapello.com', 'coomer.su', 'coomer.party',
    'kemono.su', 'kemono.party', 'simpcity.su', 'rule34.xxx', 'rule34.paheal.net',
    'rule34video.com', 'e621.net', 'gelbooru.com', 'danbooru.donmai.us', 'nhentai.net',
    'nhentai.to', 'hentaihaven.xxx', 'hentaihaven.red', 'hanime.tv', 'hentaigasm.com',
    'hentaifoundry.com', 'fakku.net', 'tsumino.com', 'hitomi.la', 'e-hentai.org',
    'exhentai.org', 'multporn.net', 'luscious.net', '8muses.com', 'literotica.com',
    'nifty.org', 'f95zone.to', 'nutaku.net', 'stripchatgirls.com', 'xclub.com',
    'javhd.com', 'javguru.com', 'jav.guru', 'missav.com', 'missav.ws', 'jable.tv',
    'supjav.com', 'avgle.com', 'thisvid.com', 'boyfriendtv.com', 'gaymaletube.com',
    'porndude.com', 'theporndude.com', 'ixxx.com', 'fuq.com', 'gotporn.com',
    'ok.xxx', 'hclips.com', 'vjav.com', 'upornia.com', 'hdzog.com', 'voyeurhit.com',
    'thumbzilla.com', 'extremetube.com', 'keezmovies.com', 'mofosex.com', 'slutload.com',
    'nuvid.com', '4tube.com', 'fapvid.com', 'sexvid.xxx', 'sxyprn.com', 'yespornplease.com'
]);

const ADULT_BLOCKED_TLDS = ['.xxx', '.porn', '.adult', '.sex'];

const ADULT_HOST_REGEX = /(?:^|[.-])(porn|porno|pornhub|xvideos|xnxx|xhamster|redtube|youporn|spankbang|eporner|hqporner|hentai|nhentai|hanime|rule34|chaturbate|stripchat|bongacams|myfreecams|camsoda|livejasmin|onlyfans|fansly|brazzers|bangbros|fapello|erome|redgifs|youjizz|tube8|tnaflix|sxyprn|missav|javhd|sexvid|xxx)(?:$|[.-])/i;

function isAdultBlockedUrl(targetUrlStr) {
    try {
        const u = new URL(targetUrlStr);
        const host = u.hostname.toLowerCase().replace(/^www\./, '');
        if (!host) return false;

        for (let i = 0; i < ADULT_BLOCKED_TLDS.length; i++) {
            if (host.endsWith(ADULT_BLOCKED_TLDS[i])) return true;
        }

        // Exact match or subdomain match (e.g. m.pornhub.com -> pornhub.com)
        const parts = host.split('.');
        for (let i = 0; i < parts.length - 1; i++) {
            const candidate = parts.slice(i).join('.');
            if (ADULT_BLOCKED_DOMAINS.has(candidate)) return true;
        }

        if (ADULT_HOST_REGEX.test(host)) return true;
    } catch (_) { }
    return false;
}

function buildBlockedResponse(targetUrlStr, isNavigation) {
    if (!isNavigation) {
        return new Response('', {
            status: 403,
            statusText: 'Forbidden',
            headers: withIframeSafeHeaders({ 'content-type': 'text/plain; charset=utf-8' })
        });
    }
    let hostLabel = 'This site';
    try { hostLabel = new URL(targetUrlStr).hostname; } catch (_) { }
    const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Site Blocked — Athyx Network</title>
<style>
  *{box-sizing:border-box;margin:0;padding:0}
  body{min-height:100vh;background:#000;background-image:radial-gradient(rgba(255,255,255,.08) 1.25px,transparent 1.25px);background-size:24px 24px;color:#fff;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;display:flex;align-items:center;justify-content:center;padding:24px}
  .card{max-width:440px;width:100%;background:rgba(12,12,16,.88);backdrop-filter:blur(20px);border:1px solid rgba(255,255,255,.12);border-radius:18px;padding:32px 28px;text-align:center;box-shadow:0 20px 50px rgba(0,0,0,.75)}
  .icon{width:54px;height:54px;margin:0 auto 16px;border-radius:14px;background:rgba(248,113,113,.12);border:1px solid rgba(248,113,113,.3);display:flex;align-items:center;justify-content:center;color:#f87171;font-size:24px}
  h1{font-size:22px;font-weight:700;margin-bottom:8px;letter-spacing:-.02em}
  p{font-size:14px;color:#a1a1aa;line-height:1.55;margin-bottom:22px}
  .host{color:#e4e4e7;font-family:ui-monospace,monospace;font-size:12.5px;background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.1);padding:4px 10px;border-radius:8px;display:inline-block;margin-bottom:18px}
  button{background:rgba(255,255,255,.1);color:#fff;border:1px solid rgba(255,255,255,.18);border-radius:10px;padding:10px 20px;font-size:13.5px;font-weight:600;cursor:pointer;transition:all .18s ease}
  button:hover{background:rgba(255,255,255,.18)}
</style>
</head>
<body>
  <div class="card">
    <div class="icon">&#9940;</div>
    <h1>Site Blocked</h1>
    <div class="host">${hostLabel.replace(/[<>&"']/g, '')}</div>
    <p>Adult and NSFW websites are blocked on Athyx Network.</p>
    <button onclick="history.length>1?history.back():window.top.postMessage({action:'navigate',tab:'home'},'*')">Go Back</button>
  </div>
</body>
</html>`;
    return new Response(html, {
        status: 403,
        statusText: 'Forbidden',
        headers: withIframeSafeHeaders({ 'content-type': 'text/html; charset=utf-8' })
    });
}

function isInternalSiteAsset(pathname) {
    if (INTERNAL_EXACT.has(pathname)) return true;
    for (let i = 0; i < INTERNAL_PREFIXES.length; i++) {
        if (pathname.startsWith(INTERNAL_PREFIXES[i])) return true;
    }
    return false;
}

const FALLBACK_WISPS = [
    "wss://wisp-us-east-backup.plutoniumnet.work/",
    "wss://wisp-us-west-backup.plutoniumnet.work/",
    "wss://tokyo.new-updates.info/wisp/",
    "wss://kidsmathnest.org/wisp/",
    "wss://studynestlab.org/sb/w/",
    "wss://wisp.plutoniumnet.work/"
];
const BROKEN_TLS_WISPS = ["girlspreples.org", "wisp.mercurywork.shop", "akmalsunriseschool.com"];
function sanitizeWispUrl(url) {
    if (!url || typeof url !== 'string') return '';
    return BROKEN_TLS_WISPS.some(bad => url.includes(bad)) ? FALLBACK_WISPS[0] : url;
}
let wispFallbackIndex = 0;

function withIframeSafeHeaders(headersObj = {}) {
    const h = new Headers(headersObj);
    h.delete('x-frame-options');
    h.delete('content-security-policy');
    h.delete('content-security-policy-report-only');
    h.delete('cross-origin-opener-policy');
    h.delete('cross-origin-embedder-policy');
    h.delete('cross-origin-resource-policy');
    h.set('Cross-Origin-Resource-Policy', 'cross-origin');
    return h;
}

function withTimeout(promise, ms, label = 'Operation timed out') {
    return Promise.race([
        promise,
        new Promise((_, reject) => setTimeout(() => reject(new Error(label)), ms))
    ]);
}

let sharedBareConn = null;
let clientInitPromise = null;
async function ensureBareClient(forceReconnect = false) {
    if (scramjet.client && !forceReconnect) return scramjet.client;
    if (clientInitPromise) return await clientInitPromise;

    clientInitPromise = (async () => {
        try {
            await configReadyPromise;
            const wisp = wispConfig.wispurl || FALLBACK_WISPS[0];
            if (forceReconnect) {
                if (!sharedBareConn) {
                    sharedBareConn = new BareMux.BareMuxConnection(`/scramjet/B/worker.js`);
                }
                await withTimeout(sharedBareConn.setTransport(`/scramjet/Ep/index.mjs?v=2`, [{ wisp }]), 6000, 'setTransport timeout');
            }
            if (!scramjet.client) {
                scramjet.client = new BareMux.BareClient(`/scramjet/B/worker.js`);
            }
            return scramjet.client;
        } finally {
            clientInitPromise = null;
        }
    })();

    return await clientInitPromise;
}

let wispRotatePromise = null;
async function rotateFallbackWisp(failedWisp) {
    // If another concurrent request already rotated away from failedWisp, reuse the new WISP
    if (failedWisp && wispConfig.wispurl && wispConfig.wispurl !== failedWisp) {
        await ensureBareClient(false);
        return wispConfig.wispurl;
    }
    if (wispRotatePromise) return await wispRotatePromise;

    wispRotatePromise = (async () => {
        try {
            const current = wispConfig.wispurl || FALLBACK_WISPS[0];
            const curIdx = FALLBACK_WISPS.indexOf(current);
            wispFallbackIndex = curIdx !== -1 ? (curIdx + 1) % FALLBACK_WISPS.length : (wispFallbackIndex + 1) % FALLBACK_WISPS.length;
            const nextWisp = FALLBACK_WISPS[wispFallbackIndex];
            wispConfig.wispurl = nextWisp;
            await ensureBareClient(true);
            savePersistedSwConfig();
            try {
                const allClients = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
                for (const c of allClients) {
                    c.postMessage({ type: 'wispAutoRotated', wispurl: nextWisp });
                }
            } catch (_) {}
            return nextWisp;
        } finally {
            wispRotatePromise = null;
        }
    })();

    return await wispRotatePromise;
}

let scramjetConfigPromise = null;
function ensureScramjetConfig() {
    if (!scramjetConfigPromise) {
        scramjetConfigPromise = (async () => {
            try {
                await scramjet.loadConfig();
            } catch (_) {}
            if (!scramjet.config) {
                scramjet.config = defaultScramjetConfig;
            }
        })();
    }
    return scramjetConfigPromise;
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

            await ensureScramjetConfig();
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
                        if (inner.startsWith(self.location.origin + '/pages/ad-slot.html')) {
                            return await fetch(self.location.origin + '/pages/ad-slot.html');
                        }
                        if (isAdultBlockedUrl(inner)) {
                            const isNav = event.request.mode === 'navigate' || event.request.destination === 'document' || event.request.destination === 'iframe';
                            return buildBlockedResponse(inner, isNav);
                        }
                    } catch (e) { }
                }
                try {
                    const proxyRes = await scramjet.fetch(event);
                    if (proxyRes && proxyRes.headers) {
                        const ct = (proxyRes.headers.get('content-type') || '').toLowerCase();
                        if (ct.includes('text/html')) {
                            let innerHref = '';
                            try {
                                if (reqUrlStr.startsWith(prefix)) {
                                    innerHref = decodeURIComponent(reqUrlStr.slice(prefix.length));
                                }
                            } catch (_) {}
                            const isAdSlotOrAuth = /bauval\.org|highperformanceformat\.com|topcreativeformat\.com|profitabledisplaynetwork\.com|displaynetworkcontent\.com|recaptcha|hcaptcha|turnstile|accounts\.google\.com/i.test(innerHref);
                            const isTopDoc = event.request.mode === 'navigate' || event.request.destination === 'document' || event.request.destination === 'iframe';
                            const shouldInjectUa = Boolean(wispConfig.userAgent);
                            const shouldInjectAdSwap = isTopDoc && !isAdSlotOrAuth;

                            if (shouldInjectUa || shouldInjectAdSwap) {
                                try {
                                    const html = await proxyRes.text();
                                    let headInject = '';
                                    if (shouldInjectUa) {
                                        const uaJson = JSON.stringify(wispConfig.userAgent);
                                        const plat = /iPhone|iPad/i.test(wispConfig.userAgent) ? 'iPhone'
                                            : (/Android/i.test(wispConfig.userAgent) ? 'Linux armv8l'
                                            : (/Macintosh|Mac OS X/i.test(wispConfig.userAgent) ? 'MacIntel' : 'Win32'));
                                        const platJson = JSON.stringify(plat);
                                        headInject += `<script>(function(){var u=${uaJson},p=${platJson};try{Object.defineProperty(Navigator.prototype,'userAgent',{get:function(){return u;},configurable:true});Object.defineProperty(Navigator.prototype,'appVersion',{get:function(){return u.replace(/^Mozilla\\//,'');},configurable:true});Object.defineProperty(Navigator.prototype,'platform',{get:function(){return p;},configurable:true});}catch(e){}try{Object.defineProperty(navigator,'userAgent',{get:function(){return u;},configurable:true});Object.defineProperty(navigator,'platform',{get:function(){return p;},configurable:true});}catch(e){}})();</script>`;
                                    }
                                    if (shouldInjectAdSwap) {
                                        const adSlotUrl = JSON.stringify(self.location.origin + '/pages/ad-slot.html');
                                        headInject += `<script>(function(){ if(window.__athyxAdSwapInit)return; window.__athyxAdSwapInit=true; if(window.innerWidth<500||window.innerHeight<350)return; var SLOT_URL=${adSlotUrl}; var MAX_INPAGE=2; var inPageCount=0; var hiddenCount=0; var floatShown=false; var IAB_SIZES=[[300,250],[300,600],[728,90],[970,250],[970,90],[320,50],[160,600],[336,280],[468,60],[300,50],[320,100],[250,250],[120,600],[300,1050],[970,66]]; var EXPLICIT_SEL='ins.adsbygoogle,iframe[id^="google_ads_iframe"],iframe[name^="google_ads_iframe"],[id^="google_ads_iframe"],[id^="div-gpt-ad"],[data-ad-slot],[data-google-query-id],[data-ad-unit],iframe[src*="doubleclick.net"],iframe[src*="googlesyndication.com"],iframe[src*="adnxs.com"],iframe[src*="criteo.com"],iframe[src*="taboola.com"],iframe[src*="outbrain.com"],iframe[src*="amazon-adsystem.com"],iframe[src*="pubmatic.com"],iframe[src*="rubiconproject.com"],iframe[src*="openx.net"],iframe[src*="adservice.google"],iframe[src*="2mdn.net"],.adsbygoogle'; var GENERIC_SEL='[class*="ad-slot"],[class*="ad-banner"],[class*="ad-unit"],[class*="ad-container"],[class*="ad-wrapper"],[class*="advert"],[id*="ad-slot"],[id*="ad-banner"],[id*="ad-container"],[id*="taboola"],[id*="outbrain"]'; var st=document.createElement('style'); st.textContent=EXPLICIT_SEL+'{display:none!important;visibility:hidden!important;height:0!important;min-height:0!important;max-height:0!important;margin:0!important;padding:0!important;border:0!important;}'; (document.head||document.documentElement).appendChild(st); function insideVideoOrMedia(el){ var cur=el; for(var d=0;d<6&&cur&&cur!==document.body;d++){ var idCls=((cur.id||'')+' '+(typeof cur.className==='string'?cur.className:'')).toLowerCase(); if(/video|player|ac-lre|lre-|ima-ad|jw-|vjs-|ytp-/.test(idCls))return true; if(cur.querySelector&&cur.querySelector('video,audio'))return true; cur=cur.parentElement; } return false; } function emptyish(p){ var t=(p.innerText||'').replace(/\\s+/g,' ').trim(); return t===''||/^(advertisement|advertisements|sponsored|ad|ads|ad choices|report this ad|ads by google)$/i.test(t); } function hasRealContent(el){ if(!emptyish(el))return true; if(el.querySelector('img,video,audio,canvas,input,button,svg,picture,h1,h2,h3,h4,p,a'))return true; return false; } function isIabBox(el){ var r=el.getBoundingClientRect?el.getBoundingClientRect():{width:0,height:0}; if(r.width===0||r.height===0)return null; for(var i=0;i<IAB_SIZES.length;i++){ if(Math.abs(r.width-IAB_SIZES[i][0])<=4&&Math.abs(r.height-IAB_SIZES[i][1])<=4)return {w:r.width,h:r.height}; } return null; } function makeFrame(){ var f=document.createElement('iframe'); f.setAttribute('data-athyx-ad-frame','1'); f.width='300'; f.height='250'; f.frameBorder='0'; f.scrolling='no'; f.style.cssText='border:0!important;width:300px!important;height:250px!important;display:block!important;margin:0 auto!important;overflow:hidden!important;background:transparent!important;'; f.src=SLOT_URL; return f; } function hideEl(el){ el.setAttribute('data-athyx-ad-hidden','1'); el.style.setProperty('display','none','important'); el.style.setProperty('height','0','important'); el.style.setProperty('min-height','0','important'); } function collapseWrappers(el){ var p=el.parentElement; for(var lvl=0;lvl<4&&p&&p!==document.body&&p!==document.documentElement;lvl++){ var tag=p.tagName; if(tag==='MAIN'||tag==='ARTICLE'||tag==='SECTION'||tag==='HEADER'||tag==='FOOTER'||tag==='NAV')break; if(p.getAttribute('data-athyx-float')||p.getAttribute('data-athyx-ad-swapped')||p.querySelector('[data-athyx-ad-frame]'))break; if(insideVideoOrMedia(p))break; if(hasRealContent(p))break; hideEl(p); p=p.parentElement; } } function overlapsExisting(r){ var frames=document.querySelectorAll('[data-athyx-ad-frame]'); for(var i=0;i<frames.length;i++){ var fr=frames[i].getBoundingClientRect(); if(fr.width>0&&fr.height>0&&!(r.right<fr.left+10||r.left>fr.right-10||r.bottom<fr.top+10||r.top>fr.bottom-10))return true; } return false; } function placeInPage(el,r){ var target=el; var p=el.parentElement; if(p&&p!==document.body&&!hasRealContent(p)&&p.childElementCount===1){ var pr=p.getBoundingClientRect(); if(pr.width>=295&&pr.height>=245)target=p; } target.setAttribute('data-athyx-ad-swapped','1'); target.style.setProperty('display','flex','important'); target.style.setProperty('align-items','center','important'); target.style.setProperty('justify-content','center','important'); target.style.setProperty('width',Math.max(300,Math.min(Math.round(r.width),360))+'px','important'); target.style.setProperty('height','250px','important'); target.style.setProperty('min-height','250px','important'); target.style.setProperty('max-height','250px','important'); target.style.setProperty('margin','8px auto','important'); target.style.setProperty('padding','0','important'); target.style.setProperty('overflow','hidden','important'); target.style.setProperty('background','transparent','important'); target.innerHTML=''; target.appendChild(makeFrame()); inPageCount++; } function isSafeCandidate(el,requireEmpty){ if(!el||el.getAttribute('data-athyx-ad-hidden')||el.getAttribute('data-athyx-ad-swapped')||el.getAttribute('data-athyx-ad-frame')||el.closest('[data-athyx-float],[data-athyx-ad-swapped]')||el.querySelector('[data-athyx-ad-frame],[data-athyx-ad-swapped]'))return false; var tag=el.tagName; if(tag==='HTML'||tag==='BODY'||tag==='HEAD'||tag==='MAIN'||tag==='NAV'||tag==='HEADER'||tag==='FOOTER'||tag==='ARTICLE'||tag==='SECTION')return false; if(insideVideoOrMedia(el))return false; if(requireEmpty&&hasRealContent(el))return false; return true; } function handleAdNode(el,isExplicit,isIab){ var cs=window.getComputedStyle?getComputedStyle(el):null; var r=el.getBoundingClientRect?el.getBoundingClientRect():{width:0,height:0,top:0,left:0,right:0,bottom:0}; if(!isExplicit&&!isIab){ if(el.querySelector('h1,h2,h3,p,input,form,nav,video'))return; if(r.width<120||r.height<30||r.width>1100||r.height>700)return; } var canFitInPage=cs&&cs.display!=='none'&&cs.visibility!=='hidden'&&el.offsetParent!==null&&r.width>=295&&r.height>=245&&inPageCount<MAX_INPAGE&&!overlapsExisting(r)&&el.tagName!=='IFRAME'&&el.tagName!=='INS'; if(canFitInPage){ placeInPage(el,r); var fb=document.getElementById('athyx-ad-float'); if(fb)fb.style.setProperty('display','none','important'); return; } hideEl(el); collapseWrappers(el); hiddenCount++; } function showFloat(){ if(floatShown||inPageCount>0||!document.body)return; floatShown=true; var box=document.createElement('div'); box.id='athyx-ad-float'; box.setAttribute('data-athyx-float','1'); box.style.cssText='position:fixed!important;right:14px!important;bottom:14px!important;width:300px!important;height:250px!important;z-index:2147483000!important;background:transparent!important;box-shadow:0 10px 30px rgba(0,0,0,.45)!important;border-radius:6px!important;overflow:visible!important;'; var x=document.createElement('button'); x.type='button'; x.textContent='\\u00d7'; x.setAttribute('aria-label','Close ad'); x.style.cssText='position:absolute!important;top:-10px!important;right:-10px!important;width:22px!important;height:22px!important;border-radius:50%!important;border:0!important;background:#111!important;color:#fff!important;font:700 15px/22px Arial,sans-serif!important;cursor:pointer!important;padding:0!important;z-index:2!important;box-shadow:0 2px 8px rgba(0,0,0,.5)!important;'; x.onclick=function(){box.style.setProperty('display','none','important');}; box.appendChild(makeFrame()); box.appendChild(x); document.body.appendChild(box); } function scan(){ if(!document.body)return; try{ var swapped=document.querySelectorAll('[data-athyx-ad-swapped="1"]'); for(var s=0;s<swapped.length;s++){ if(!swapped[s].querySelector('[data-athyx-ad-frame]')){swapped[s].appendChild(makeFrame());} } }catch(e){} try{ var ex=document.querySelectorAll(EXPLICIT_SEL); for(var i=0;i<ex.length;i++){if(isSafeCandidate(ex[i],false))handleAdNode(ex[i],true,false);} }catch(e){} try{ var gen=document.querySelectorAll(GENERIC_SEL); for(var j=0;j<gen.length;j++){if(isSafeCandidate(gen[j],false))handleAdNode(gen[j],false,false);} }catch(e){} try{ var boxes=document.querySelectorAll('div,aside,span'); for(var k=0;k<boxes.length;k++){ var el=boxes[k]; if(!isSafeCandidate(el,true))continue; var iab=isIabBox(el); if(iab)handleAdNode(el,false,true); } }catch(e){} if(inPageCount===0&&hiddenCount>0)showFloat(); } var t=null; function schedule(){clearTimeout(t);t=setTimeout(scan,350);} if(document.readyState==='loading'){document.addEventListener('DOMContentLoaded',scan,{once:true});}else{scan();} window.addEventListener('load',scan,{once:true}); var iv=setInterval(scan,1500); setTimeout(function(){clearInterval(iv);},30000); try{new MutationObserver(schedule).observe(document.documentElement,{childList:true,subtree:true});}catch(e){} })();</script>`;
                                    }
                                    const patched = /<head[^>]*>/i.test(html)
                                        ? html.replace(/<head[^>]*>/i, (m) => m + headInject)
                                        : headInject + html;
                                    const newHeaders = new Headers(proxyRes.headers);
                                    newHeaders.delete('content-length');
                                    newHeaders.delete('content-encoding');
                                    return new Response(patched, {
                                        status: proxyRes.status,
                                        statusText: proxyRes.statusText,
                                        headers: newHeaders
                                    });
                                } catch (_) {}
                            }
                        }
                    }
                    return proxyRes;
                } catch (err) {
                    console.error('[Scramjet SW] Proxy request failed:', err);
                    if (!requestFallbackEnabled) {
                        const errHtml = '<!doctype html><html><body style="margin:0;background:#09090b;color:#e4e4e7;font-family:system-ui,sans-serif;display:flex;align-items:center;justify-content:center;height:100vh;text-align:center;padding:24px;"><div><h2 style="margin:0 0 8px;color:#fff;">Proxy Connection Failed</h2><p style="margin:0;color:#a1a1aa;font-size:14px;">The current WISP server may be blocked on this network. Open Settings &rarr; Proxy to try another server, or reload.</p></div></body></html>';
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

async function loadPersistedSwConfig() {
    try {
        const cache = await caches.open('athyx-sw-config-v1');
        const res = await cache.match('/__athyx_sw_config__');
        if (res) {
            const saved = await res.json();
            if (saved && typeof saved === 'object') {
                if (saved.wispurl && !wispConfig.wispurl) wispConfig.wispurl = sanitizeWispUrl(saved.wispurl);
                if (typeof saved.adblock === 'boolean' && typeof wispConfig.adblock !== 'boolean') wispConfig.adblock = saved.adblock;
                if (typeof saved.userAgent === 'string' && !wispConfig.userAgent) wispConfig.userAgent = saved.userAgent;
                if (typeof saved.dnsUrl === 'string' && !wispConfig.dnsUrl) wispConfig.dnsUrl = saved.dnsUrl;
            }
        }
    } catch (_) {}
}

async function savePersistedSwConfig() {
    try {
        const cache = await caches.open('athyx-sw-config-v1');
        await cache.put('/__athyx_sw_config__', new Response(JSON.stringify({
            wispurl: wispConfig.wispurl || '',
            adblock: !!wispConfig.adblock,
            userAgent: wispConfig.userAgent || '',
            dnsUrl: wispConfig.dnsUrl || ''
        }), { headers: { 'content-type': 'application/json' } }));
    } catch (_) {}
}

const dohCache = new Map();
const DOH_CACHE_TTL_MS = 5 * 60 * 1000;

async function checkDohBlocked(hostname) {
    const dohUrl = (wispConfig.dnsUrl || '').trim();
    if (!dohUrl || !hostname) return false;
    try {
        const dohHost = new URL(dohUrl).hostname;
        if (hostname === dohHost) return false;
    } catch (_) {
        return false;
    }
    const cacheKey = `${dohUrl}|${hostname}`;
    const cached = dohCache.get(cacheKey);
    if (cached && (Date.now() - cached.ts < DOH_CACHE_TTL_MS)) {
        return cached.blocked;
    }
    try {
        const client = await ensureBareClient();
        const sep = dohUrl.includes('?') ? '&' : '?';
        const queryUrl = `${dohUrl}${sep}name=${encodeURIComponent(hostname)}&type=A`;
        const res = await client.fetch(queryUrl, {
            method: 'GET',
            headers: { 'accept': 'application/dns-json' }
        });
        if (!res || !res.ok) return false;
        const json = await res.json();
        const answers = Array.isArray(json.Answer) ? json.Answer : [];
        const isSinkhole = answers.some(a => a && (a.data === '0.0.0.0' || a.data === '::' || a.data === '127.0.0.1'));
        const isNx = json.Status === 3;
        const blocked = isSinkhole || isNx;
        dohCache.set(cacheKey, { blocked, ts: Date.now() });
        return blocked;
    } catch (_) {
        return false;
    }
}

loadPersistedSwConfig();

const AD_DOMAINS = [
    'doubleclick.net', 'google-analytics.com', 'googlesyndication.com',
    'adservice.google.com', 'amazon-adsystem.com', 'criteo.com',
    'outbrain.com', 'taboola.com', 'adtech.de', 'advertising.com',
    'scorecardresearch.com', 'quantserve.com', 'zedo.com', 'yieldmanager.com',
    'adnxs.com', 'rubiconproject.com', 'openx.net', 'casalemedia.com',
    'pubmatic.com', 'smartadserver.com', 'exponential.com',
    'serving-sys.com', 'adblade.com', 'adroll.com', 'media.net',
    'moatads.com', 'adsrvr.org', 'spotxchange.com', 'turn.com',
    'mathtag.com', 'adnexus.net', 'fastclick.net', 'popads.net',
    'popcash.net', 'propellerads.com', 'exoclick.com', 'juicyads.com',
    'trafficjunky.net', 'revcontent.com', 'mgid.com', 'adcolony.com',
    'applovin.com', 'unityads.unity3d.com', 'vungle.com', 'chartboost.com',
    'monetag.com', 'hilltopads.net', 'bidvertiser.com',
    'sharethrough.com', 'triplelift.com', '33across.com', 'indexww.com',
    'lijit.com', 'sonobi.com', 'gumgum.com', 'teads.tv', 'adsafeprotected.com',
    'doubleverify.com', 'branch.io', 'hotjar.com', 'mixpanel.com'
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
            wispConfig.wispurl = FALLBACK_WISPS[0];
        }
        resolve();
    }, 3000);
});

self.addEventListener("message", ({ data }) => {
    if (data && data.type === "config") {
        if (data.wispurl) {
            const oldWisp = wispConfig.wispurl;
            wispConfig.wispurl = sanitizeWispUrl(data.wispurl);
            if (resolveConfigReady) {
                resolveConfigReady();
                resolveConfigReady = null; // Ensure it only resolves once
            }
            if (oldWisp && oldWisp !== data.wispurl) {
                ensureBareClient(true).catch(() => {});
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
        if (data.hasOwnProperty('userAgent')) {
            wispConfig.userAgent = typeof data.userAgent === 'string' ? data.userAgent.trim() : '';
        }
        if (data.hasOwnProperty('dnsUrl')) {
            const nextDns = typeof data.dnsUrl === 'string' ? data.dnsUrl.trim() : '';
            if (nextDns !== wispConfig.dnsUrl) dohCache.clear();
            wispConfig.dnsUrl = nextDns;
        }
        savePersistedSwConfig();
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

        if (wispConfig.dnsUrl) {
            try {
                const targetHost = new URL(e.url).hostname;
                if (await checkDohBlocked(targetHost)) {
                    return new Response('Blocked by DNS-over-HTTPS resolver', { status: 403 });
                }
            } catch (_) {}
        }

        // Only rewrite Referer/Origin for neal.fun (Infinite Craft) or if proxy origin leaked;
        // leave Scramjet's native requestHeaders and body untouched for Google/reCAPTCHA/Twitch/etc.
        const reqHeaders = Object.assign({}, e.requestHeaders || {});
        if (wispConfig.userAgent) {
            delete reqHeaders['user-agent'];
            delete reqHeaders['User-Agent'];
            delete reqHeaders['sec-ch-ua'];
            delete reqHeaders['sec-ch-ua-mobile'];
            delete reqHeaders['sec-ch-ua-platform'];
            delete reqHeaders['Sec-CH-UA'];
            delete reqHeaders['Sec-CH-UA-Mobile'];
            delete reqHeaders['Sec-CH-UA-Platform'];
            reqHeaders['User-Agent'] = wispConfig.userAgent;
        }
        try {
            const targetUrlObj = new URL(e.url);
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

            const existingRef = reqHeaders['referer'] || reqHeaders['Referer'] || '';
            if (targetUrlObj.hostname.endsWith('neal.fun') || existingRef.startsWith(self.location.origin)) {
                const decodedRef = decodeProxiedUrl(existingRef) || decodeProxiedUrl(e.rawClientUrl || e.referrer || '');
                delete reqHeaders['referer'];
                reqHeaders['Referer'] = (decodedRef && decodedRef.startsWith('http')) ? decodedRef : (targetUrlObj.origin + '/');
            }

            const existingOrigin = reqHeaders['origin'] || reqHeaders['Origin'] || '';
            if (existingOrigin === self.location.origin) {
                const decodedRef = decodeProxiedUrl(existingRef) || decodeProxiedUrl(e.rawClientUrl || e.referrer || '');
                let pageOrigin = targetUrlObj.origin;
                if (decodedRef && decodedRef.startsWith('http')) {
                    try { pageOrigin = new URL(decodedRef).origin; } catch (_) {}
                }
                delete reqHeaders['origin'];
                reqHeaders['Origin'] = pageOrigin;
            }
        } catch (_) {}

        const fetchOpts = {
            method: e.method,
            body: e.body,
            headers: reqHeaders,
            credentials: "include",
            mode: e.mode === "cors" ? e.mode : "same-origin",
            cache: e.cache,
            redirect: "manual",
            duplex: "half",
        };
        try {
            return await withTimeout(scramjet.client.fetch(e.url, fetchOpts), 8000, 'WISP header timeout');
        } catch (err) {
            if (err && /no bare clients|transport|index out of bounds|unreachable|memory access/i.test(err.message || String(err))) {
                try {
                    await ensureBareClient(true);
                    return await withTimeout(scramjet.client.fetch(e.url, fetchOpts), 8000, 'WISP header timeout');
                } catch (_) {}
            }
            // Auto-failover to next WISP server if current WISP fails TLS handshake, times out, or is blocked
            for (let attempt = 0; attempt < 3; attempt++) {
                const failedWisp = wispConfig.wispurl;
                try {
                    await rotateFallbackWisp(failedWisp);
                    return await withTimeout(scramjet.client.fetch(e.url, fetchOpts), 7000, 'WISP header timeout');
                } catch (_) {}
            }
            throw err;
        }
    })();
});
