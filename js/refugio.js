/* ==========================================================================
   ASOCIACIÓN CIVIL AMIGOS DE LOS ANIMALES - NECESIDADES URGENTES (OPTIMIZADO)
   Solo consulta refugio_needs (sin listeners muertos a secciones removidas)
   ========================================================================== */

function _escRef(str) {
    if (typeof escapeHTML === 'function') return escapeHTML(str);
    if (str === null || str === undefined) return '';
    return String(str).replace(/[&<>'"]/g, tag => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;' }[tag] || tag));
}

const INITIAL_REFUGIO_NEEDS = [
    { id: "need_1", title: "Alimento Balanceado Adulto (Bolsas 15kg/20kg)", urgency: "Alta", icon: "fa-bone" },
    { id: "need_2", title: "Gasas estériles, vendas y Pervinox para curaciones", urgency: "Urgente", icon: "fa-band-aid" },
    { id: "need_3", title: "Mantas, abrigos y colchones en buen estado", urgency: "Alta", icon: "fa-box-open" },
    { id: "need_4", title: "Pipetas antipulgas y garrapaticidas para medianos/grandes", urgency: "Media", icon: "fa-capsules" }
];

const INITIAL_NEED_IDS = new Set(INITIAL_REFUGIO_NEEDS.map(n => String(n.id)));
let refugioNeedsList = [];

document.addEventListener('DOMContentLoaded', () => {
    initRefugioSection();
});

function initRefugioSection() {
    loadRefugioNeedsFromCloud(false);
}

async function loadRefugioNeedsFromCloud(forceRefresh = false) {
    const needsContainer = document.getElementById('refugio-needs-container');
    if (!needsContainer) return;

    if (!forceRefresh && window.firestoreCache) {
        const cached = window.firestoreCache.get('refugio_needs_v2', 180000);
        if (cached && Array.isArray(cached)) {
            refugioNeedsList = cached;
            renderRefugioNeeds(refugioNeedsList);
            return;
        }
    }

    if (refugioNeedsList.length === 0 && typeof getPawLoaderHTML === 'function') {
        needsContainer.innerHTML = getPawLoaderHTML('Cargando necesidades de hoy...');
    }

    try {
        if (typeof ensureFirestore === 'function') await ensureFirestore();
        if (typeof firebase !== 'undefined' && isFirebaseConfigured && db) {
            const snapshot = await db.collection('refugio_needs').get();
            const list = [];
            const seenIds = new Set();
            const deletedIds = new Set();

            snapshot.forEach(doc => {
                const data = doc.data() || {};
                const idStr = String(doc.id);
                seenIds.add(idStr);
                if (data.deleted === true) {
                    deletedIds.add(idStr);
                    return;
                }
                list.push({ id: doc.id, ...data });
            });

            // Si la colección está completamente vacía, mostrar ejemplos iniciales
            if (seenIds.size === 0) {
                INITIAL_REFUGIO_NEEDS.forEach(n => list.push(n));
            } else {
                // Solo ocultar iniciales si fueron borrados o reemplazados
                INITIAL_REFUGIO_NEEDS.forEach(n => {
                    if (!seenIds.has(String(n.id)) && !deletedIds.has(String(n.id)) && list.length === 0) {
                        list.push(n);
                    }
                });
            }

            refugioNeedsList = list;
            if (window.firestoreCache) window.firestoreCache.set('refugio_needs_v2', refugioNeedsList);
            saveLocalNeeds(refugioNeedsList);
            renderRefugioNeeds(refugioNeedsList);
            return;
        }
    } catch (err) {
        console.warn("Firestore needs error. Local fallback:", err);
    }

    refugioNeedsList = getLocalNeeds();
    renderRefugioNeeds(refugioNeedsList);
}

function getLocalNeeds() {
    const saved = localStorage.getItem('reserva_refugio_needs');
    if (!saved) return INITIAL_REFUGIO_NEEDS;
    try { return JSON.parse(saved); } catch (e) { return INITIAL_REFUGIO_NEEDS; }
}

function saveLocalNeeds(list) {
    try { localStorage.setItem('reserva_refugio_needs', JSON.stringify(list)); } catch (e) {}
}

function renderRefugioNeeds(needs) {
    const container = document.getElementById('refugio-needs-container');
    const adminActionContainer = document.getElementById('admin-needs-action-container');
    const isAdmin = typeof currentUser !== 'undefined' && currentUser && currentUser.isAdmin;

    if (adminActionContainer) {
        if (isAdmin) {
            adminActionContainer.innerHTML = `
                <button class="btn btn-sm btn-primary" onclick="openNeedEditModal()" style="background:#2e7d32; border-color:#2e7d32;">
                    <i class="fas fa-plus"></i> + Agregar Necesidad URGENTE de Hoy
                </button>
            `;
        } else {
            adminActionContainer.innerHTML = '';
        }
    }

    if (!container) return;

    if (!needs || needs.length === 0) {
        container.innerHTML = `
            <div style="grid-column: 1/-1; text-align:center; padding: 25px; color: var(--text-muted);">
                <i class="fas fa-check-circle" style="font-size: 2rem; color: #2e7d32; margin-bottom: 8px;"></i>
                <p>¡Por el momento no hay insumos críticos registrados!</p>
            </div>
        `;
        return;
    }

    container.innerHTML = needs.map(item => `
        <div class="refugio-need-card" style="background: var(--bg-card); border-left: 4px solid ${item.urgency === 'Urgente' ? '#c62828' : '#f59e0b'}; border-radius: var(--radius-sm); padding: 14px 16px; display: flex; align-items: center; justify-content: space-between; gap: 12px; box-shadow: var(--shadow-sm); border-top: 1px solid var(--border-color); border-right: 1px solid var(--border-color); border-bottom: 1px solid var(--border-color);">
            <div style="display: flex; align-items: center; gap: 12px; min-width: 0;">
                <i class="fas ${_escRef(item.icon || 'fa-box-open')}" style="font-size: 1.25rem; color: ${item.urgency === 'Urgente' ? '#c62828' : 'var(--primary)'}; flex-shrink: 0;"></i>
                <div style="min-width: 0;">
                    <strong style="font-size: 0.94rem; color: var(--text-main); display: block; line-height: 1.35;">${_escRef(item.title)}</strong>
                    <span style="font-size: 0.78rem; color: var(--text-light); font-weight: 600;">
                        Nivel de Urgencia: <span style="color: ${item.urgency === 'Urgente' ? '#c62828' : '#d97706'}; font-weight: 700;">${_escRef(item.urgency || 'Alta')}</span>
                    </span>
                </div>
            </div>
            ${isAdmin ? `
                <div style="display: flex; gap: 6px; flex-shrink: 0;">
                    <button onclick="openNeedEditModal('${_escRef(item.id)}')" class="btn btn-sm btn-outline" style="padding: 4px 8px;" title="Editar Necesidad">
                        <i class="fas fa-pen"></i>
                    </button>
                    <button onclick="deleteNeed('${_escRef(item.id)}')" class="btn btn-sm btn-outline" style="color: #c62828; border-color: #ef9a9a; padding: 4px 8px;" title="Eliminar Necesidad">
                        <i class="fas fa-trash-alt"></i>
                    </button>
                </div>
            ` : ''}
        </div>
    `).join('');
}
window.renderRefugioNeeds = renderRefugioNeeds;

async function openNeedEditModal(existingId = null) {
    if (!currentUser || !currentUser.isAdmin) return;
    const existing = existingId ? refugioNeedsList.find(n => String(n.id) === String(existingId)) : null;

    const title = prompt(
        existing ? "Editá el insumo o necesidad URGENTE:" : "Ingresá el insumo o necesidad URGENTE de hoy:",
        existing ? existing.title : ""
    );
    if (!title || !title.trim()) return;

    const urgency = prompt(
        "Nivel de urgencia (Urgente / Alta / Media):",
        existing ? (existing.urgency || "Urgente") : "Urgente"
    ) || "Urgente";

    const item = {
        id: existing ? existing.id : ("need_" + Date.now()),
        title: title.trim(),
        urgency: urgency.trim(),
        icon: urgency.toLowerCase().includes('urgente') ? 'fa-exclamation-triangle' : 'fa-box-open',
        deleted: false,
        updatedAt: Date.now()
    };

    try {
        if (typeof ensureFirestore === 'function') await ensureFirestore();
        if (typeof firebase !== 'undefined' && isFirebaseConfigured && db) {
            await db.collection('refugio_needs').doc(item.id).set(item);
        }
        const idx = refugioNeedsList.findIndex(n => String(n.id) === String(item.id));
        if (idx > -1) refugioNeedsList[idx] = item;
        else refugioNeedsList.unshift(item);

        if (window.firestoreCache) window.firestoreCache.invalidate('refugio_needs_v2');
        saveLocalNeeds(refugioNeedsList);
        renderRefugioNeeds(refugioNeedsList);
        showToast(existing ? '¡Necesidad actualizada en la nube!' : '¡Necesidad guardada en la nube!', 'success');
    } catch (err) {
        showToast(`Error al guardar en Firestore: ${err.message}`, 'error');
    }
}
window.openNeedEditModal = openNeedEditModal;

async function deleteNeed(id) {
    if (!currentUser || !currentUser.isAdmin) return;
    if (!confirm('¿Eliminar esta necesidad de la lista?')) return;

    const idStr = String(id);
    try {
        if (typeof ensureFirestore === 'function') await ensureFirestore();
        if (typeof firebase !== 'undefined' && isFirebaseConfigured && db) {
            if (INITIAL_NEED_IDS.has(idStr)) {
                await db.collection('refugio_needs').doc(idStr).set({ deleted: true, updatedAt: Date.now() }, { merge: true });
            } else {
                await db.collection('refugio_needs').doc(idStr).delete();
            }
        }
        refugioNeedsList = refugioNeedsList.filter(n => String(n.id) !== idStr);
        if (window.firestoreCache) window.firestoreCache.invalidate('refugio_needs_v2');
        saveLocalNeeds(refugioNeedsList);
        renderRefugioNeeds(refugioNeedsList);
        showToast('Necesidad eliminada.', 'info');
    } catch (err) {
        showToast(`Error al eliminar en Firestore: ${err.message}`, 'error');
    }
}
window.deleteNeed = deleteNeed;
