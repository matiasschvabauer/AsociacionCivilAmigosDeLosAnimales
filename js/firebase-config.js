/* ==========================================================================
   ASOCIACIÓN CIVIL AMIGOS DE LOS ANIMALES - FIREBASE, CLOUDINARY & OPTIMIZER
   ========================================================================== */

const firebaseConfig = {
    apiKey: "AIzaSyA-eyf7HElXeEq8Yf7CgaMAMCxX3aBewQM",
    authDomain: "reserva-canina-galvez.firebaseapp.com",
    projectId: "reserva-canina-galvez",
    storageBucket: "reserva-canina-galvez.firebasestorage.app",
    messagingSenderId: "594593063473",
    appId: "1:594593063473:web:7c598c55dc689c2cc6eb10"
};

const ADMIN_EMAILS = [
    "matiasschvbauer@gmail.com",
    "matiasschvabauer@gmail.com"
];

// Configuración compartida de Cloudinary (Unsigned Preset)
window.CLOUDINARY_CONFIG = window.CLOUDINARY_CONFIG || {
    cloudName: 'doissrwhj',
    uploadPreset: 'reserva_preset'
};

function isAdminEmail(email) {
    if (!email) return false;
    return ADMIN_EMAILS.includes(email.toLowerCase().trim());
}
window.isAdminEmail = isAdminEmail;

let isFirebaseConfigured = false;
let auth = null;
let db = null;

const FIREBASE_SDK_BASE = "https://www.gstatic.com/firebasejs/9.23.0/";
const _loadedScripts = {};

function loadExternalScript(url) {
    if (_loadedScripts[url]) return _loadedScripts[url];
    const existing = document.querySelector(`script[src="${url}"]`);
    if (existing) {
        if (existing.dataset.loaded === '1' || typeof firebase !== 'undefined') {
            _loadedScripts[url] = Promise.resolve();
            return _loadedScripts[url];
        }
    }
    _loadedScripts[url] = new Promise((resolve, reject) => {
        const s = document.createElement('script');
        s.src = url;
        s.async = false;
        s.onload = () => { s.dataset.loaded = '1'; resolve(); };
        s.onerror = (err) => { delete _loadedScripts[url]; reject(err); };
        document.head.appendChild(s);
    });
    return _loadedScripts[url];
}
window.loadExternalScript = loadExternalScript;

function initFirebaseApp() {
    if (typeof firebase !== 'undefined' && firebaseConfig.apiKey && firebaseConfig.apiKey !== "TU_API_KEY_AQUI") {
        try {
            if (!firebase.apps || firebase.apps.length === 0) {
                firebase.initializeApp(firebaseConfig);
            }
            if (typeof firebase.auth === 'function' && !auth) {
                auth = firebase.auth();
            }
            if (typeof firebase.firestore === 'function' && !db) {
                db = firebase.firestore();
            }
            isFirebaseConfigured = true;
        } catch (e) {
            console.warn("⚠️ Error al inicializar Firebase:", e);
        }
    }
}

async function ensureFirebaseCore() {
    if (typeof firebase === 'undefined') {
        await loadExternalScript(FIREBASE_SDK_BASE + "firebase-app-compat.js");
    }
    initFirebaseApp();
    return isFirebaseConfigured;
}
window.ensureFirebaseCore = ensureFirebaseCore;

async function ensureFirestore() {
    await ensureFirebaseCore();
    if (typeof firebase !== 'undefined' && typeof firebase.firestore !== 'function') {
        await loadExternalScript(FIREBASE_SDK_BASE + "firebase-firestore-compat.js");
    }
    initFirebaseApp();
    return db;
}
window.ensureFirestore = ensureFirestore;

let _authLoadPromise = null;
async function ensureFirebaseAuth() {
    if (auth) return auth;
    if (_authLoadPromise) return _authLoadPromise;
    _authLoadPromise = (async () => {
        try {
            await ensureFirebaseCore();
            if (typeof firebase !== 'undefined' && typeof firebase.auth !== 'function') {
                await loadExternalScript(FIREBASE_SDK_BASE + "firebase-auth-compat.js");
            }
            initFirebaseApp();
            if (auth && typeof window.bindFirebaseAuthListener === 'function') {
                window.bindFirebaseAuthListener();
            }
            return auth;
        } catch (e) {
            _authLoadPromise = null;
            console.warn("⚠️ No se pudo cargar Firebase Auth:", e);
            return null;
        }
    })();
    return _authLoadPromise;
}
window.ensureFirebaseAuth = ensureFirebaseAuth;

/* ==========================================================================
   OPTIMIZACIÓN AUTOMÁTICA DE IMÁGENES (LOCAL WEBP + CLOUDINARY + COMPRESIÓN)
   ========================================================================== */
function optimizeAssetUrl(url, width = 900) {
    if (!url || typeof url !== 'string') return 'assets/img/cropped_circle_image.png';
    const trimmed = url.trim();
    if (!trimmed) return 'assets/img/cropped_circle_image.png';

    // 1. Transformaciones automáticas en URLs de Cloudinary (WebP/AVIF + calidad auto + ancho)
    if (trimmed.includes('res.cloudinary.com') && trimmed.includes('/image/upload/')) {
        if (!trimmed.includes('f_auto') && !trimmed.includes('q_auto')) {
            return trimmed.replace('/image/upload/', `/image/upload/f_auto,q_auto,w_${width},c_limit/`);
        }
        return trimmed;
    }

    // 2. Migrar rutas locales antiguas (.jpg/.jpeg/.png) guardadas en Firestore a .webp
    if (trimmed.startsWith('assets/img/')) {
        const lower = trimmed.toLowerCase();
        if (lower.endsWith('cropped_circle_image.png') || lower.endsWith('logo_simbolo.png')) {
            return trimmed;
        }
        if (/\.(jpg|jpeg|png)$/i.test(trimmed)) {
            return trimmed.replace(/\.(jpg|jpeg|png)$/i, '.webp');
        }
    }

    return trimmed;
}
window.optimizeAssetUrl = optimizeAssetUrl;

function compressImageFile(file, maxDim = 1200, quality = 0.82) {
    return new Promise((resolve) => {
        if (!file || !file.type || !file.type.startsWith('image/') || file.type === 'image/gif') {
            resolve(file);
            return;
        }
        const reader = new FileReader();
        reader.onload = (e) => {
            const img = new Image();
            img.onload = () => {
                let w = img.width;
                let h = img.height;
                if (w <= maxDim && h <= maxDim && file.size < 350 * 1024) {
                    resolve(file);
                    return;
                }
                if (w > h && w > maxDim) {
                    h = Math.round(h * (maxDim / w));
                    w = maxDim;
                } else if (h >= w && h > maxDim) {
                    w = Math.round(w * (maxDim / h));
                    h = maxDim;
                }
                const canvas = document.createElement('canvas');
                canvas.width = w;
                canvas.height = h;
                const ctx = canvas.getContext('2d');
                ctx.drawImage(img, 0, 0, w, h);

                const outType = 'image/webp';
                canvas.toBlob((blob) => {
                    if (blob && blob.size > 0 && blob.size < file.size) {
                        const baseName = (file.name || 'imagen').replace(/\.[^.]+$/, '');
                        resolve(new File([blob], baseName + '.webp', { type: outType }));
                    } else {
                        canvas.toBlob((jpgBlob) => {
                            if (jpgBlob && jpgBlob.size > 0 && jpgBlob.size < file.size) {
                                const baseName = (file.name || 'imagen').replace(/\.[^.]+$/, '');
                                resolve(new File([jpgBlob], baseName + '.jpg', { type: 'image/jpeg' }));
                            } else {
                                resolve(file);
                            }
                        }, 'image/jpeg', quality);
                    }
                }, outType, quality);
            };
            img.onerror = () => resolve(file);
            img.src = e.target.result;
        };
        reader.onerror = () => resolve(file);
        reader.readAsDataURL(file);
    });
}
window.compressImageFile = compressImageFile;

async function uploadImageToCloudinary(file, options = {}) {
    const maxDim = options.maxDim || 1200;
    const quality = options.quality || 0.82;
    const optimizedFile = await compressImageFile(file, maxDim, quality);

    const cloudName = window.CLOUDINARY_CONFIG.cloudName || 'doissrwhj';
    const uploadPreset = window.CLOUDINARY_CONFIG.uploadPreset || 'reserva_preset';

    const formData = new FormData();
    formData.append('file', optimizedFile);
    formData.append('upload_preset', uploadPreset);

    const res = await fetch(`https://api.cloudinary.com/v1_1/${cloudName}/image/upload`, {
        method: 'POST',
        body: formData
    });
    const data = await res.json();
    if (!data || !data.secure_url) {
        throw new Error((data && data.error && data.error.message) ? data.error.message : 'Error al subir la imagen a Cloudinary');
    }
    return {
        url: optimizeAssetUrl(data.secure_url, options.deliveryWidth || 1000),
        rawUrl: data.secure_url,
        moderation: data.moderation || []
    };
}
window.uploadImageToCloudinary = uploadImageToCloudinary;

/* Caché ligera en sessionStorage para reducir lecturas repetidas de Firestore */
window.firestoreCache = {
    get(key, ttlMs = 180000) {
        try {
            const raw = sessionStorage.getItem('rcg_cache_' + key);
            if (!raw) return null;
            const parsed = JSON.parse(raw);
            if (!parsed || (Date.now() - parsed.ts) > ttlMs) return null;
            return parsed.data;
        } catch (e) {
            return null;
        }
    },
    set(key, data) {
        try {
            sessionStorage.setItem('rcg_cache_' + key, JSON.stringify({ ts: Date.now(), data }));
        } catch (e) {}
    },
    invalidate(key) {
        try {
            sessionStorage.removeItem('rcg_cache_' + key);
        } catch (e) {}
    }
};

// Inicializar inmediatamente si Firebase ya está cargado en la página
initFirebaseApp();
document.addEventListener('DOMContentLoaded', () => {
    initFirebaseApp();
});
