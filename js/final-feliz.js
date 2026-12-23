/* ==========================================================================
   ASOCIACIÓN CIVIL AMIGOS DE LOS ANIMALES - FINAL FELIZ & COLLAGE (FIRESTORE + CLOUDINARY)
   Persistencia real en la nube (Crear, Editar, Eliminar) + optimización de imágenes
   ========================================================================== */

const FINAL_FELIZ_STORAGE_KEY = 'reserva_final_feliz_items';
const COLLAGE_STORAGE_KEY = 'reserva_final_feliz_collage';

function _escFF(str) {
    if (typeof escapeHTML === 'function') return escapeHTML(str);
    if (str === null || str === undefined) return '';
    return String(str).replace(/[&<>'"]/g, tag => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;' }[tag] || tag));
}

function _optFFImg(url, width = 900) {
    if (typeof optimizeAssetUrl === 'function') return optimizeAssetUrl(url, width);
    return url || 'assets/img/cropped_circle_image.png';
}

const DEFAULT_FINAL_FELIZ = [
    {
        id: 'ff_1',
        name: 'Lupin',
        species: 'perro',
        statusType: 'Adoptado/a con Familia Definitiva',
        date: 'Noviembre 2024',
        family: 'Familia Pereyra',
        photo: 'assets/img/Animales de la reserva real/Lupin.webp',
        excerpt: 'Lupin llegó al refugio con mucho miedo y timidez. Hoy es el rey de la casa y comparte sus días jugando en un patio grande.',
        story: 'Lupin fue rescatado de la vía pública en condiciones difíciles. Con el cariño y dedicación constante de los voluntarios, recuperó su peso ideal y confianza en los humanos. En noviembre de 2024, la familia Pereyra vino a conocerlo y la conexión fue inmediata. Hoy duerme adentro, disfruta de paseos diarios y es un miembro indispensable de su nueva familia.'
    },
    {
        id: 'ff_2',
        name: 'Luna',
        species: 'perro',
        statusType: 'Adoptado/a con Familia Definitiva',
        date: 'Agosto 2024',
        family: 'Sofía y Familia',
        photo: 'assets/img/dog_luna.webp',
        excerpt: 'Superó un cuadro de salud delicado y hoy corre con alegría junto a Sofía. Un gran testimonio de superación y amor.',
        story: 'Luna necesitó atención veterinaria intensiva y cuidados especiales durante varias semanas tras ser rescatada. Gracias a los aportes de la comunidad y la ayuda veterinaria en Gálvez, salió adelante con una alegría contagiosa. Sofía decidió adoptarla formalmente y darle el hogar cálido y seguro que siempre mereció.'
    },
    {
        id: 'ff_3',
        name: 'Pumba',
        species: 'perro',
        statusType: 'Recuperado/a y en Hogar Definitivo',
        date: 'Octubre 2024',
        family: 'Familia Martínez',
        photo: 'assets/img/Animales de la reserva real/Pumba1.webp',
        excerpt: 'Pumba demostró una ternura inigualable. Pasó del abandono a tener su propia cucha, juguetes y cuidados de por vida.',
        story: 'Pumba fue encontrado desorientado y con bajo peso. En la asociación recibió sus vacunas, plan sanitario y mucho amor. Hoy vive en una hermosa casa donde lo miman día y noche. ¡Gracias a toda la comunidad que hace posible que más animales tengan su final feliz!'
    }
];

const DEFAULT_COLLAGE_ITEMS = [
    {
        id: 'col_1',
        src: 'assets/img/WhatsApp Image 2026-10-28 at 08.37.10.webp',
        tag: 'Nuevo Hogar',
        tagIcon: 'fa-heart',
        caption: 'Amor incondicional y nuevas caricias',
        layoutClass: 'collage-item-large',
        imgPosition: 'center 12%'
    },
    {
        id: 'col_2',
        src: 'assets/img/WhatsApp Image 2026-10-28 at 08.37.26.webp',
        tag: 'Protegidos',
        tagIcon: 'fa-paw',
        caption: 'Descanso feliz y en familia',
        layoutClass: '',
        imgPosition: 'center 25%'
    },
    {
        id: 'col_3',
        src: 'assets/img/WhatsApp Image 2026-10-28 at 08.38.45.webp',
        tag: 'Nueva Vida',
        tagIcon: 'fa-sun',
        caption: 'Miradas que agradecen una segunda oportunidad',
        layoutClass: '',
        imgPosition: 'center 20%'
    },
    {
        id: 'col_4',
        src: 'assets/img/WhatsApp Image 2026-10-28 at 08.42.34.webp',
        tag: 'Hogar Definitivo',
        tagIcon: 'fa-house-chimney-heart',
        caption: 'Juegos y alegría en su patio propio',
        layoutClass: 'collage-item-wide',
        imgPosition: 'center 15%'
    }
];

const DEFAULT_FF_IDS = new Set(DEFAULT_FINAL_FELIZ.map(x => String(x.id)));
const DEFAULT_COLLAGE_IDS = new Set(DEFAULT_COLLAGE_ITEMS.map(x => String(x.id)));

let finalFelizList = [];
let collageList = [];
let currentSpeciesFilter = 'all';
let currentSearchQuery = '';
let _pendingFFUploadFile = null;
let _pendingCollageUploadFile = null;

document.addEventListener('DOMContentLoaded', () => {
    initFinalFeliz();
});

function initFinalFeliz() {
    setupFinalFelizFilters();
    setupFinalFelizModals();
    loadFinalFelizFromCloud(false);
    loadCollageFromCloud(false);
}

async function loadFinalFelizFromCloud(forceRefresh = false) {
    const grid = document.getElementById('final-feliz-grid');

    if (!forceRefresh && window.firestoreCache) {
        const cached = window.firestoreCache.get('final_feliz_v2', 180000);
        if (cached && Array.isArray(cached)) {
            finalFelizList = cached;
            renderFinalFelizList();
            return;
        }
    }

    if (grid && finalFelizList.length === 0 && typeof getLogoLoaderHTML === 'function') {
        grid.innerHTML = getLogoLoaderHTML('Cargando adopciones con final feliz...');
    }

    try {
        if (typeof ensureFirestore === 'function') await ensureFirestore();
        if (typeof firebase !== 'undefined' && isFirebaseConfigured && db) {
            const snapshot = await db.collection('final_feliz').get();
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
                list.push({
                    id: doc.id,
                    ...data,
                    photo: _optFFImg(data.photo, 900)
                });
            });

            DEFAULT_FINAL_FELIZ.forEach(item => {
                const idStr = String(item.id);
                if (!seenIds.has(idStr) && !deletedIds.has(idStr)) {
                    list.push({ ...item, photo: _optFFImg(item.photo, 900) });
                }
            });

            list.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
            finalFelizList = list;
            if (window.firestoreCache) window.firestoreCache.set('final_feliz_v2', finalFelizList);
            saveLocalFinalFeliz();
            renderFinalFelizList();
            return;
        }
    } catch (err) {
        console.warn("Firestore final_feliz fallback local:", err);
    }

    loadLocalFinalFeliz();
    renderFinalFelizList();
}

function loadLocalFinalFeliz() {
    const saved = localStorage.getItem(FINAL_FELIZ_STORAGE_KEY);
    if (saved) {
        try {
            finalFelizList = JSON.parse(saved).map(x => ({ ...x, photo: _optFFImg(x.photo, 900) }));
            return;
        } catch (e) { }
    }
    finalFelizList = DEFAULT_FINAL_FELIZ.map(x => ({ ...x }));
}

function saveLocalFinalFeliz() {
    try { localStorage.setItem(FINAL_FELIZ_STORAGE_KEY, JSON.stringify(finalFelizList)); } catch (e) { }
}

/* ==========================================================================
   GALERÍA / COLLAGE EN LA NUBE (FIRESTORE)
   ========================================================================== */
async function loadCollageFromCloud(forceRefresh = false) {
    const grid = document.querySelector('.collage-grid');
    if (!grid) return;

    if (!forceRefresh && window.firestoreCache) {
        const cached = window.firestoreCache.get('final_feliz_collage_v2', 180000);
        if (cached && Array.isArray(cached)) {
            collageList = cached;
            renderCollageGrid();
            return;
        }
    }

    try {
        if (typeof ensureFirestore === 'function') await ensureFirestore();
        if (typeof firebase !== 'undefined' && isFirebaseConfigured && db) {
            const snapshot = await db.collection('final_feliz_collage').get();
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
                list.push({
                    id: doc.id,
                    ...data,
                    src: _optFFImg(data.src, 1000)
                });
            });

            DEFAULT_COLLAGE_ITEMS.forEach(item => {
                const idStr = String(item.id);
                if (!seenIds.has(idStr) && !deletedIds.has(idStr)) {
                    list.push({ ...item, src: _optFFImg(item.src, 1000) });
                }
            });

            collageList = list;
            if (window.firestoreCache) window.firestoreCache.set('final_feliz_collage_v2', collageList);
            try { localStorage.setItem(COLLAGE_STORAGE_KEY, JSON.stringify(collageList)); } catch (e) { }
            renderCollageGrid();
            return;
        }
    } catch (err) {
        console.warn("Firestore collage fallback local:", err);
    }

    collageList = DEFAULT_COLLAGE_ITEMS.map(x => ({ ...x }));
    renderCollageGrid();
}

function renderCollageGrid() {
    const grid = document.querySelector('.collage-grid');
    if (!grid) return;

    const isAdmin = typeof currentUser !== 'undefined' && currentUser && currentUser.isAdmin;

    // Botón admin encima del collage
    let adminBar = document.getElementById('collage-admin-actions');
    if (!adminBar) {
        adminBar = document.createElement('div');
        adminBar.id = 'collage-admin-actions';
        adminBar.style.cssText = 'text-align: center; margin-bottom: 20px;';
        grid.parentNode.insertBefore(adminBar, grid);
    }
    adminBar.innerHTML = isAdmin ? `
        <button class="btn btn-primary btn-sm" onclick="openCollageAddModal()" style="background: #2e7d32; border-color: #2e7d32; border-radius: 20px; padding: 8px 16px;">
            <i class="fas fa-plus-circle"></i> + Agregar Foto al Collage
        </button>
    ` : '';

    if (collageList.length === 0) {
        grid.innerHTML = `<p style="grid-column: 1 / -1; text-align: center; color: var(--text-muted);">No hay fotos en la galería todavía.</p>`;
        return;
    }

    grid.innerHTML = collageList.map((item, idx) => {
        const cls = item.layoutClass || (idx === 0 ? 'collage-item-large' : (idx === 3 ? 'collage-item-wide' : ''));
        const pos = item.imgPosition || 'center 20%';
        const src = _optFFImg(item.src, 1000);
        const safeCap = _escFF(item.caption || 'Momento de Final Feliz');
        const safeTag = _escFF(item.tag || 'Final Feliz');

        return `
            <div class="collage-item ${cls}" onclick="openCollageImage('${src.replace(/'/g, "\\'")}', '${safeCap.replace(/'/g, "\\'")}')" title="Ver foto completa">
                <img src="${src}" alt="${safeCap}" loading="lazy" decoding="async" style="object-position: ${pos};" onerror="this.src='assets/img/cropped_circle_image.png'">
                <div class="collage-overlay">
                    <span class="collage-tag"><i class="fas ${_escFF(item.tagIcon || 'fa-heart')}"></i> ${safeTag}</span>
                    <p class="collage-caption">${safeCap}</p>
                </div>
                ${isAdmin ? `
                    <button type="button" onclick="event.stopPropagation(); deleteCollageItem('${_escFF(item.id)}')" title="Eliminar foto del collage"
                        style="position: absolute; top: 10px; right: 10px; z-index: 6; background: rgba(255,255,255,0.95); color: #dc2626; width: 32px; height: 32px; border-radius: 50%; border: none; cursor: pointer; display: flex; align-items: center; justify-content: center; box-shadow: 0 2px 8px rgba(0,0,0,0.3);">
                        <i class="fas fa-trash-alt" style="font-size: 0.82rem;"></i>
                    </button>
                ` : ''}
            </div>
        `;
    }).join('');
}
window.renderCollageGrid = renderCollageGrid;

function setupFinalFelizFilters() {
    const filterButtons = document.querySelectorAll('.ff-filter-btn');
    filterButtons.forEach(btn => {
        btn.addEventListener('click', () => {
            filterButtons.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            currentSpeciesFilter = btn.dataset.filter || 'all';
            renderFinalFelizList();
        });
    });

    const searchInput = document.getElementById('ff-search-input');
    if (searchInput) {
        searchInput.addEventListener('input', (e) => {
            currentSearchQuery = e.target.value.toLowerCase().trim();
            renderFinalFelizList();
        });
    }
}

function renderFinalFelizList() {
    const grid = document.getElementById('final-feliz-grid');
    const countEl = document.getElementById('ff-count-display');
    const addBtn = document.getElementById('add-final-feliz-btn');

    const isAdmin = typeof currentUser !== 'undefined' && currentUser && currentUser.isAdmin;

    if (addBtn) {
        addBtn.style.display = isAdmin ? 'inline-flex' : 'none';
    }

    if (!grid) return;

    const filtered = finalFelizList.filter(item => {
        const matchesSpecies = (currentSpeciesFilter === 'all') ||
            (currentSpeciesFilter === 'perro' && item.species === 'perro') ||
            (currentSpeciesFilter === 'gato' && item.species === 'gato') ||
            (currentSpeciesFilter === 'recuperado' && item.statusType && item.statusType.toLowerCase().includes('recuperad'));

        const matchesQuery = !currentSearchQuery ||
            (item.name && item.name.toLowerCase().includes(currentSearchQuery)) ||
            (item.family && item.family.toLowerCase().includes(currentSearchQuery)) ||
            (item.excerpt && item.excerpt.toLowerCase().includes(currentSearchQuery)) ||
            (item.story && item.story.toLowerCase().includes(currentSearchQuery));

        return matchesSpecies && matchesQuery;
    });

    if (countEl) {
        countEl.innerText = `${filtered.length} historia${filtered.length === 1 ? '' : 's'} de final feliz`;
    }

    if (filtered.length === 0) {
        grid.innerHTML = `
            <div style="grid-column: 1 / -1; text-align: center; padding: 50px 20px; background: white; border-radius: var(--radius-md); border: 1px dashed var(--border-color); box-shadow: var(--shadow-sm);">
                <i class="fas fa-heart-crack" style="font-size: 3rem; color: #8FA58A; margin-bottom: 14px;"></i>
                <h3 style="color: var(--primary); font-size: 1.3rem; margin-bottom: 8px;">No se encontraron historias con ese filtro</h3>
                <p style="color: var(--text-muted); font-size: 0.95rem; max-width: 450px; margin: 0 auto 16px auto;">Probá seleccionando otra categoría o limpiando la búsqueda.</p>
                ${isAdmin ? `<button class="btn btn-secondary" onclick="openFinalFelizEditModal()"><i class="fas fa-plus"></i> Agregar la primera historia</button>` : ''}
            </div>
        `;
        return;
    }

    grid.innerHTML = filtered.map((item, idx) => {
        const isCat = item.species === 'gato';
        const speciesLabel = isCat ? 'Gato' : 'Perro';
        const speciesIcon = isCat ? 'fa-cat' : 'fa-dog';
        const photoUrl = _optFFImg(item.photo, 800);
        const lazyAttr = idx < 2 ? 'decoding="async"' : 'loading="lazy" decoding="async"';

        return `
            <article class="final-feliz-card" id="ff-card-${_escFF(item.id)}">
                <div class="ff-photo-wrapper" onclick="openFinalFelizDetailModal('${_escFF(item.id)}')" title="Ver historia y foto completa de ${_escFF(item.name)}">
                    <img src="${photoUrl}" alt="Final feliz de ${_escFF(item.name)}" ${lazyAttr} onerror="this.src='assets/img/cropped_circle_image.png'">

                    <div style="position: absolute; top: 12px; left: 12px; display: flex; gap: 6px; flex-wrap: wrap; z-index: 2;">
                        <span class="badge" style="background: rgba(23, 74, 74, 0.92); color: #fff; backdrop-filter: blur(4px); font-size: 0.75rem; padding: 4px 10px; border-radius: 20px; font-weight: 700;">
                            <i class="fas ${speciesIcon}"></i> ${speciesLabel}
                        </span>
                        <span class="badge" style="background: rgba(201, 101, 69, 0.94); color: #fff; backdrop-filter: blur(4px); font-size: 0.75rem; padding: 4px 10px; border-radius: 20px; font-weight: 700;">
                            <i class="fas fa-heart"></i> ¡Adoptado!
                        </span>
                    </div>

                    <span class="ff-zoom-badge"><i class="fas fa-expand"></i> Ver foto completa</span>

                    ${isAdmin ? `
                        <div style="position: absolute; top: 12px; right: 12px; display: flex; gap: 6px; z-index: 3;" onclick="event.stopPropagation()">
                            <button class="btn btn-sm" onclick="openFinalFelizEditModal('${_escFF(item.id)}')" title="Editar" style="background: white; color: var(--primary); width: 34px; height: 34px; padding: 0; display: inline-flex; align-items: center; justify-content: center; border-radius: 50%; box-shadow: 0 2px 8px rgba(0,0,0,0.3); border: none; cursor: pointer;">
                                <i class="fas fa-pen" style="font-size: 0.85rem;"></i>
                            </button>
                            <button class="btn btn-sm" onclick="deleteFinalFeliz('${_escFF(item.id)}')" title="Eliminar" style="background: white; color: #dc2626; width: 34px; height: 34px; padding: 0; display: inline-flex; align-items: center; justify-content: center; border-radius: 50%; box-shadow: 0 2px 8px rgba(0,0,0,0.3); border: none; cursor: pointer;">
                                <i class="fas fa-trash-alt" style="font-size: 0.85rem;"></i>
                            </button>
                        </div>
                    ` : ''}
                </div>

                <div style="padding: 22px; display: flex; flex-direction: column; flex-grow: 1;">
                    <div style="margin-bottom: 10px;">
                        <h3 style="font-size: 1.35rem; color: var(--primary); margin-bottom: 4px; font-weight: 800;">${_escFF(item.name)}</h3>
                        <p style="font-size: 0.84rem; color: var(--text-muted); display: flex; align-items: center; gap: 6px; margin: 0;">
                            <i class="fas fa-calendar-alt" style="color: var(--secondary);"></i> ${_escFF(item.date || 'Adoptado recientemente')}
                            ${item.family ? `• <i class="fas fa-home" style="color: #8FA58A;"></i> ${_escFF(item.family)}` : ''}
                        </p>
                    </div>

                    <p style="font-size: 0.92rem; color: var(--text-main); line-height: 1.55; margin-bottom: 18px; flex-grow: 1;">
                        ${_escFF(item.excerpt || (item.story ? item.story.substring(0, 130) + '...' : ''))}
                    </p>

                    <div style="display: flex; align-items: center; justify-content: space-between; border-top: 1px solid var(--border-color); padding-top: 14px; margin-top: auto;">
                        <button class="btn btn-outline btn-sm" onclick="openFinalFelizDetailModal('${_escFF(item.id)}')" style="width: 100%; justify-content: center; font-weight: 700;">
                            <i class="fas fa-book-open"></i> Conocer su historia completa
                        </button>
                    </div>
                </div>
            </article>
        `;
    }).join('');
}
window.renderFinalFelizList = renderFinalFelizList;

function setupFinalFelizModals() {
    if (!document.getElementById('final-feliz-modal')) {
        const modal = document.createElement('div');
        modal.id = 'final-feliz-modal';
        modal.className = 'modal-overlay';
        modal.innerHTML = `
            <div class="modal-container" style="max-width: 580px; max-height: 90vh; overflow-y: auto;">
                <button class="modal-close-btn" onclick="closeModal('final-feliz-modal')" aria-label="Cerrar"><i class="fas fa-times"></i></button>
                <div style="margin-bottom: 20px;">
                    <span class="badge badge-secondary" style="margin-bottom: 6px;">Gestión en la Nube</span>
                    <h2 id="ff-modal-title" style="color: var(--primary); font-size: 1.45rem; margin: 0;">Agregar Final Feliz</h2>
                    <p style="color: var(--text-muted); font-size: 0.88rem; margin: 4px 0 0 0;">Publicá o editá la historia del rescatado (se guarda para todos los visitantes).</p>
                </div>

                <form id="final-feliz-form" onsubmit="handleFinalFelizSubmit(event)">
                    <input type="hidden" id="ff-item-id">

                    <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 14px; margin-bottom: 14px;">
                        <div>
                            <label style="display: block; font-weight: 700; font-size: 0.88rem; margin-bottom: 6px; color: var(--text-main);">Nombre de la Mascota *</label>
                            <input type="text" id="ff-name" required placeholder="Ej: Milo, Luna, Rocco" style="width: 100%; padding: 10px 12px; border: 1px solid var(--border-color); border-radius: var(--radius-sm); font-size: 0.95rem;">
                        </div>
                        <div>
                            <label style="display: block; font-weight: 700; font-size: 0.88rem; margin-bottom: 6px; color: var(--text-main);">Especie *</label>
                            <select id="ff-species" required style="width: 100%; padding: 10px 12px; border: 1px solid var(--border-color); border-radius: var(--radius-sm); font-size: 0.95rem;">
                                <option value="perro">Perro / Canino</option>
                                <option value="gato">Gato / Felino</option>
                            </select>
                        </div>
                    </div>

                    <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 14px; margin-bottom: 14px;">
                        <div>
                            <label style="display: block; font-weight: 700; font-size: 0.88rem; margin-bottom: 6px; color: var(--text-main);">Fecha de Adopción / Rescate *</label>
                            <input type="text" id="ff-date" required placeholder="Ej: Octubre 2024" style="width: 100%; padding: 10px 12px; border: 1px solid var(--border-color); border-radius: var(--radius-sm); font-size: 0.95rem;">
                        </div>
                        <div>
                            <label style="display: block; font-weight: 700; font-size: 0.88rem; margin-bottom: 6px; color: var(--text-main);">Familia / Adoptante</label>
                            <input type="text" id="ff-family" placeholder="Ej: Familia Gómez, Mariana" style="width: 100%; padding: 10px 12px; border: 1px solid var(--border-color); border-radius: var(--radius-sm); font-size: 0.95rem;">
                        </div>
                    </div>

                    <div style="margin-bottom: 14px;">
                        <label style="display: block; font-weight: 700; font-size: 0.88rem; margin-bottom: 6px; color: var(--text-main);">Tipo de Logro</label>
                        <select id="ff-status-type" style="width: 100%; padding: 10px 12px; border: 1px solid var(--border-color); border-radius: var(--radius-sm); font-size: 0.95rem;">
                            <option value="Adoptado/a con Familia Definitiva">Adoptado/a con Familia Definitiva</option>
                            <option value="Recuperado/a y en Hogar Definitivo">Recuperado/a y en Hogar Definitivo</option>
                            <option value="Reencontrado/a con su Familia">Reencontrado/a con su Familia</option>
                        </select>
                    </div>

                    <div style="margin-bottom: 14px;">
                        <label style="display: block; font-weight: 700; font-size: 0.88rem; margin-bottom: 6px; color: var(--text-main);">Foto del Final Feliz (Se sube optimizada a la nube)</label>
                        <input type="file" id="ff-photo-file" accept="image/*" onchange="previewFinalFelizFile(event)" style="width: 100%; padding: 8px; border: 1px dashed var(--border-color); border-radius: var(--radius-sm); margin-bottom: 8px;">
                        <input type="text" id="ff-photo-url" placeholder="O pegá una URL de imagen (opcional)" style="width: 100%; padding: 9px 12px; border: 1px solid var(--border-color); border-radius: var(--radius-sm); font-size: 0.88rem;">
                        <div id="ff-photo-preview-box" style="display: none; margin-top: 10px;">
                            <img id="ff-photo-preview" alt="Vista previa" style="max-height: 160px; border-radius: var(--radius-sm); border: 1px solid var(--border-color);">
                        </div>
                    </div>

                    <div style="margin-bottom: 14px;">
                        <label style="display: block; font-weight: 700; font-size: 0.88rem; margin-bottom: 6px; color: var(--text-main);">Resumen breve *</label>
                        <textarea id="ff-excerpt" rows="2" required placeholder="Un resumen emotivo para la tarjeta..." style="width: 100%; padding: 10px 12px; border: 1px solid var(--border-color); border-radius: var(--radius-sm); font-size: 0.92rem;"></textarea>
                    </div>

                    <div style="margin-bottom: 18px;">
                        <label style="display: block; font-weight: 700; font-size: 0.88rem; margin-bottom: 6px; color: var(--text-main);">Historia Completa *</label>
                        <textarea id="ff-story" rows="4" required placeholder="Contá cómo fue rescatado y cómo vive hoy..." style="width: 100%; padding: 10px 12px; border: 1px solid var(--border-color); border-radius: var(--radius-sm); font-size: 0.92rem;"></textarea>
                    </div>

                    <button type="submit" class="btn btn-primary" style="width: 100%; padding: 12px; font-weight: 700;">
                        <i class="fas fa-cloud-upload-alt"></i> Guardar y Publicar en la Nube
                    </button>
                </form>
            </div>
        `;
        document.body.appendChild(modal);
    }

    if (!document.getElementById('final-feliz-detail-modal')) {
        const dModal = document.createElement('div');
        dModal.id = 'final-feliz-detail-modal';
        dModal.className = 'modal-overlay';
        dModal.innerHTML = `
            <div class="modal-container" style="max-width: 680px; max-height: 92vh; overflow-y: auto; padding: 0;">
                <button class="modal-close-btn" onclick="closeModal('final-feliz-detail-modal')" aria-label="Cerrar" style="background: rgba(255,255,255,0.92); color: var(--primary); top: 12px; right: 12px; z-index: 5;"><i class="fas fa-times"></i></button>
                <div style="width: 100%; max-height: 360px; overflow: hidden; background: #103636;">
                    <img id="ff-detail-img" alt="Foto de final feliz" style="width: 100%; max-height: 360px; object-fit: cover; display: block;">
                </div>
                <div style="padding: 24px;">
                    <div style="display: flex; gap: 8px; flex-wrap: wrap; margin-bottom: 10px;">
                        <span id="ff-detail-species" class="badge badge-primary"></span>
                        <span id="ff-detail-type" class="badge badge-secondary"></span>
                    </div>
                    <h2 id="ff-detail-name" style="color: var(--primary); font-size: 1.7rem; margin: 0 0 8px 0;"></h2>
                    <div style="display: flex; gap: 14px; flex-wrap: wrap; font-size: 0.88rem; color: var(--text-muted); margin-bottom: 14px;">
                        <span id="ff-detail-date"></span>
                        <span id="ff-detail-family"></span>
                    </div>
                    <blockquote id="ff-detail-excerpt" style="background: var(--bg-body); border-left: 4px solid var(--secondary); padding: 12px 16px; border-radius: var(--radius-sm); font-style: italic; color: var(--text-main); margin: 0 0 16px 0;"></blockquote>
                    <p id="ff-detail-story" style="color: var(--text-muted); line-height: 1.7; white-space: pre-line; margin: 0;"></p>
                </div>
            </div>
        `;
        document.body.appendChild(dModal);
    }

    if (!document.getElementById('collage-add-modal')) {
        const cModal = document.createElement('div');
        cModal.id = 'collage-add-modal';
        cModal.className = 'modal-overlay';
        cModal.innerHTML = `
            <div class="modal-container" style="max-width: 480px;">
                <button class="modal-close-btn" onclick="closeModal('collage-add-modal')" aria-label="Cerrar"><i class="fas fa-times"></i></button>
                <h2 style="color: var(--primary); font-size: 1.35rem; margin-bottom: 6px;">Agregar Foto al Collage</h2>
                <p style="color: var(--text-muted); font-size: 0.88rem; margin-bottom: 16px;">Se comprime automáticamente y se publica en la nube para todos.</p>
                <form id="collage-add-form" onsubmit="handleCollageAddSubmit(event)">
                    <div class="form-group">
                        <label class="form-label">Imagen *</label>
                        <input type="file" id="collage-file-input" accept="image/*" required onchange="previewCollageFile(event)" class="form-control">
                        <div id="collage-preview-box" style="display: none; margin-top: 10px;">
                            <img id="collage-preview-img" alt="Vista previa" style="max-height: 150px; border-radius: 8px;">
                        </div>
                    </div>
                    <div class="form-group">
                        <label class="form-label">Etiqueta corta *</label>
                        <input type="text" id="collage-tag-input" class="form-control" placeholder="Ej: Nuevo Hogar, Rescatados" required value="Nuevo Hogar">
                    </div>
                    <div class="form-group">
                        <label class="form-label">Descripción breve *</label>
                        <input type="text" id="collage-caption-input" class="form-control" placeholder="Ej: Felices en su nueva familia" required>
                    </div>
                    <button type="submit" class="btn btn-primary" style="width: 100%;">
                        <i class="fas fa-cloud-upload-alt"></i> Subir y Publicar Foto
                    </button>
                </form>
            </div>
        `;
        document.body.appendChild(cModal);
    }
}

function previewFinalFelizFile(event) {
    const file = event.target.files && event.target.files[0];
    _pendingFFUploadFile = file || null;
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (e) => {
        const preview = document.getElementById('ff-photo-preview');
        const box = document.getElementById('ff-photo-preview-box');
        if (preview && box) {
            preview.src = e.target.result;
            box.style.display = 'block';
        }
    };
    reader.readAsDataURL(file);
}
window.previewFinalFelizFile = previewFinalFelizFile;

function previewCollageFile(event) {
    const file = event.target.files && event.target.files[0];
    _pendingCollageUploadFile = file || null;
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (e) => {
        const preview = document.getElementById('collage-preview-img');
        const box = document.getElementById('collage-preview-box');
        if (preview && box) {
            preview.src = e.target.result;
            box.style.display = 'block';
        }
    };
    reader.readAsDataURL(file);
}
window.previewCollageFile = previewCollageFile;

function openFinalFelizEditModal(id = null) {
    if (!currentUser || !currentUser.isAdmin) {
        showToast('Solo administradores pueden gestionar Final Feliz.', 'error');
        return;
    }
    setupFinalFelizModals();
    _pendingFFUploadFile = null;

    const modalTitle = document.getElementById('ff-modal-title');
    const form = document.getElementById('final-feliz-form');
    const previewBox = document.getElementById('ff-photo-preview-box');
    const previewImg = document.getElementById('ff-photo-preview');

    form.reset();
    if (previewBox) previewBox.style.display = 'none';
    if (previewImg) previewImg.removeAttribute('src');

    if (id) {
        const item = finalFelizList.find(x => String(x.id) === String(id));
        if (!item) return;

        modalTitle.innerText = 'Editar Final Feliz: ' + item.name;
        document.getElementById('ff-item-id').value = item.id;
        document.getElementById('ff-name').value = item.name || '';
        document.getElementById('ff-species').value = item.species || 'perro';
        document.getElementById('ff-date').value = item.date || '';
        document.getElementById('ff-family').value = item.family || '';
        document.getElementById('ff-status-type').value = item.statusType || 'Adoptado/a con Familia Definitiva';
        document.getElementById('ff-photo-url').value = item.photo && !item.photo.startsWith('data:') ? item.photo : '';
        document.getElementById('ff-excerpt').value = item.excerpt || '';
        document.getElementById('ff-story').value = item.story || '';

        if (item.photo && previewBox && previewImg) {
            previewImg.src = _optFFImg(item.photo, 600);
            previewBox.style.display = 'block';
        }
    } else {
        modalTitle.innerText = 'Agregar Nuevo Final Feliz';
        document.getElementById('ff-item-id').value = '';
        document.getElementById('ff-date').value = new Intl.DateTimeFormat('es-AR', { month: 'long', year: 'numeric' }).format(new Date());
    }

    openModal('final-feliz-modal');
}
window.openFinalFelizEditModal = openFinalFelizEditModal;

async function handleFinalFelizSubmit(event) {
    event.preventDefault();
    if (!currentUser || !currentUser.isAdmin) return;

    const id = document.getElementById('ff-item-id').value;
    const name = document.getElementById('ff-name').value.trim();
    const species = document.getElementById('ff-species').value;
    const date = document.getElementById('ff-date').value.trim();
    const family = document.getElementById('ff-family').value.trim();
    const statusType = document.getElementById('ff-status-type').value;
    const photoUrlInput = document.getElementById('ff-photo-url').value.trim();
    const excerpt = document.getElementById('ff-excerpt').value.trim();
    const story = document.getElementById('ff-story').value.trim();

    let finalPhoto = 'assets/img/cropped_circle_image.png';
    if (photoUrlInput) {
        finalPhoto = _optFFImg(photoUrlInput, 900);
    } else if (id) {
        const existing = finalFelizList.find(x => String(x.id) === String(id));
        if (existing && existing.photo) finalPhoto = existing.photo;
    }

    if (_pendingFFUploadFile) {
        if (window.showUploadProgress) {
            window.showUploadProgress('Optimizando y Subiendo Foto', `Subiendo foto de ${name} a la nube...`, 40);
        }
        try {
            const uploaded = await uploadImageToCloudinary(_pendingFFUploadFile, { maxDim: 1100, deliveryWidth: 900 });
            finalPhoto = uploaded.url;
        } catch (err) {
            if (window.hideUploadProgress) window.hideUploadProgress();
            showToast(`Error al subir foto a Cloudinary: ${err.message}`, 'error');
            return;
        }
    } else if (window.showUploadProgress) {
        window.showUploadProgress('Guardando Historia', 'Publicando en Firestore...', 70);
    }

    const existingObj = id ? finalFelizList.find(x => String(x.id) === String(id)) : null;
    const itemData = {
        id: id || ('ff_' + Date.now()),
        name,
        species,
        date,
        family,
        statusType,
        photo: finalPhoto,
        excerpt,
        story,
        deleted: false,
        createdAt: existingObj && existingObj.createdAt ? existingObj.createdAt : Date.now(),
        updatedAt: Date.now()
    };

    try {
        if (typeof ensureFirestore === 'function') await ensureFirestore();
        if (typeof firebase !== 'undefined' && isFirebaseConfigured && db) {
            await db.collection('final_feliz').doc(itemData.id).set(itemData);
        }

        const index = finalFelizList.findIndex(x => String(x.id) === String(itemData.id));
        if (index !== -1) finalFelizList[index] = itemData;
        else finalFelizList.unshift(itemData);

        if (window.firestoreCache) window.firestoreCache.invalidate('final_feliz_v2');
        saveLocalFinalFeliz();
        renderFinalFelizList();

        if (window.showUploadProgress) {
            window.showUploadProgress('Finalizado', '¡Final feliz guardado en la nube!', 100);
            setTimeout(window.hideUploadProgress, 450);
        }
        _pendingFFUploadFile = null;
        closeModal('final-feliz-modal');
        showToast(`¡Final feliz de ${name} publicado para todos!`, 'success');
    } catch (err) {
        if (window.hideUploadProgress) window.hideUploadProgress();
        showToast(`Error al guardar en Firestore: ${err.message}`, 'error');
    }
}
window.handleFinalFelizSubmit = handleFinalFelizSubmit;

async function deleteFinalFeliz(id) {
    if (!currentUser || !currentUser.isAdmin) return;
    const item = finalFelizList.find(x => String(x.id) === String(id));
    if (!item) return;

    if (!confirm(`¿Estás seguro/a de que querés eliminar el final feliz de ${item.name}? Se eliminará para todos los visitantes.`)) return;

    const idStr = String(id);
    try {
        if (typeof ensureFirestore === 'function') await ensureFirestore();
        if (typeof firebase !== 'undefined' && isFirebaseConfigured && db) {
            if (DEFAULT_FF_IDS.has(idStr)) {
                await db.collection('final_feliz').doc(idStr).set({ deleted: true, updatedAt: Date.now() }, { merge: true });
            } else {
                await db.collection('final_feliz').doc(idStr).delete();
            }
        }
        finalFelizList = finalFelizList.filter(x => String(x.id) !== idStr);
        if (window.firestoreCache) window.firestoreCache.invalidate('final_feliz_v2');
        saveLocalFinalFeliz();
        renderFinalFelizList();
        showToast(`Historia de ${item.name} eliminada.`, 'info');
    } catch (err) {
        showToast(`Error al eliminar en Firestore: ${err.message}`, 'error');
    }
}
window.deleteFinalFeliz = deleteFinalFeliz;

function openCollageAddModal() {
    if (!currentUser || !currentUser.isAdmin) return;
    setupFinalFelizModals();
    _pendingCollageUploadFile = null;
    const form = document.getElementById('collage-add-form');
    if (form) form.reset();
    const box = document.getElementById('collage-preview-box');
    const img = document.getElementById('collage-preview-img');
    if (box) box.style.display = 'none';
    if (img) img.removeAttribute('src');
    openModal('collage-add-modal');
}
window.openCollageAddModal = openCollageAddModal;

async function handleCollageAddSubmit(event) {
    event.preventDefault();
    if (!currentUser || !currentUser.isAdmin || !_pendingCollageUploadFile) return;

    const tag = document.getElementById('collage-tag-input').value.trim() || 'Nuevo Hogar';
    const caption = document.getElementById('collage-caption-input').value.trim();

    if (window.showUploadProgress) {
        window.showUploadProgress('Subiendo Foto al Collage', 'Comprimiendo y subiendo imagen...', 40);
    }

    try {
        const uploaded = await uploadImageToCloudinary(_pendingCollageUploadFile, { maxDim: 1100, deliveryWidth: 1000 });
        const newItem = {
            id: 'col_' + Date.now(),
            src: uploaded.url,
            tag,
            tagIcon: 'fa-heart',
            caption,
            imgPosition: 'center 20%',
            deleted: false,
            createdAt: Date.now()
        };

        if (typeof ensureFirestore === 'function') await ensureFirestore();
        if (typeof firebase !== 'undefined' && isFirebaseConfigured && db) {
            await db.collection('final_feliz_collage').doc(newItem.id).set(newItem);
        }

        collageList.push(newItem);
        if (window.firestoreCache) window.firestoreCache.invalidate('final_feliz_collage_v2');
        renderCollageGrid();

        if (window.showUploadProgress) {
            window.showUploadProgress('Finalizado', '¡Foto agregada al collage!', 100);
            setTimeout(window.hideUploadProgress, 450);
        }
        _pendingCollageUploadFile = null;
        closeModal('collage-add-modal');
        showToast('¡Foto agregada al collage en la nube!', 'success');
    } catch (err) {
        if (window.hideUploadProgress) window.hideUploadProgress();
        showToast(`Error al subir foto: ${err.message}`, 'error');
    }
}
window.handleCollageAddSubmit = handleCollageAddSubmit;

async function deleteCollageItem(id) {
    if (!currentUser || !currentUser.isAdmin) return;
    if (!confirm('¿Eliminar esta foto de la galería collage?')) return;

    const idStr = String(id);
    try {
        if (typeof ensureFirestore === 'function') await ensureFirestore();
        if (typeof firebase !== 'undefined' && isFirebaseConfigured && db) {
            if (DEFAULT_COLLAGE_IDS.has(idStr)) {
                await db.collection('final_feliz_collage').doc(idStr).set({ deleted: true, updatedAt: Date.now() }, { merge: true });
            } else {
                await db.collection('final_feliz_collage').doc(idStr).delete();
            }
        }
        collageList = collageList.filter(x => String(x.id) !== idStr);
        if (window.firestoreCache) window.firestoreCache.invalidate('final_feliz_collage_v2');
        renderCollageGrid();
        showToast('Foto eliminada del collage.', 'info');
    } catch (err) {
        showToast(`Error al eliminar foto: ${err.message}`, 'error');
    }
}
window.deleteCollageItem = deleteCollageItem;

function openFinalFelizDetailModal(id) {
    const item = finalFelizList.find(x => String(x.id) === String(id));
    if (!item) return;

    setupFinalFelizModals();

    const img = document.getElementById('ff-detail-img');
    const species = document.getElementById('ff-detail-species');
    const type = document.getElementById('ff-detail-type');
    const name = document.getElementById('ff-detail-name');
    const date = document.getElementById('ff-detail-date');
    const family = document.getElementById('ff-detail-family');
    const excerpt = document.getElementById('ff-detail-excerpt');
    const story = document.getElementById('ff-detail-story');

    if (img) img.src = _optFFImg(item.photo, 1000);
    if (species) species.innerHTML = `<i class="fas ${item.species === 'gato' ? 'fa-cat' : 'fa-dog'}"></i> ${item.species === 'gato' ? 'Gato' : 'Perro'}`;
    if (type) type.innerHTML = `<i class="fas fa-heart"></i> ${_escFF(item.statusType || 'Adoptado')}`;
    if (name) name.innerText = item.name;
    if (date) date.innerHTML = `<i class="fas fa-calendar-check" style="color: var(--secondary);"></i> ${_escFF(item.date || 'Adoptado recientemente')}`;
    if (family) {
        family.innerHTML = item.family ? `<i class="fas fa-home" style="color: #8FA58A;"></i> Adoptado por: ${_escFF(item.family)}` : '';
        family.style.display = item.family ? 'inline-block' : 'none';
    }
    if (excerpt) excerpt.innerText = `"${item.excerpt || ''}"`;
    if (story) story.innerText = item.story || item.excerpt || 'Historia en preparación.';

    openModal('final-feliz-detail-modal');
}
window.openFinalFelizDetailModal = openFinalFelizDetailModal;

/* Lightbox modal para la Galería y Collage de Final Feliz */
window.openCollageImage = function (src, caption) {
    let modal = document.getElementById('collage-lightbox-modal');
    if (!modal) {
        modal = document.createElement('div');
        modal.id = 'collage-lightbox-modal';
        modal.className = 'modal-overlay';
        modal.style.zIndex = '9999';
        modal.innerHTML = `
            <div class="modal-container" style="max-width: 820px; padding: 0; background: #0f172a; border-radius: var(--radius-md); overflow: hidden; position: relative; box-shadow: 0 20px 50px rgba(0,0,0,0.5);">
                <button class="modal-close-btn" id="collage-lightbox-close-btn" aria-label="Cerrar imagen" onclick="closeCollageLightbox()" style="position: absolute; top: 14px; right: 14px; background: rgba(0,0,0,0.65); color: white; width: 38px; height: 38px; border-radius: 50%; border: none; cursor: pointer; z-index: 20; display: flex; align-items: center; justify-content: center; font-size: 1.1rem;">
                    <i class="fas fa-times"></i>
                </button>
                <div style="max-height: 75vh; overflow: hidden; display: flex; align-items: center; justify-content: center; background: #000; cursor: pointer;" onclick="closeCollageLightbox()" title="Click para cerrar">
                    <img id="collage-lightbox-img" style="width: 100%; height: 100%; object-fit: contain; max-height: 75vh;" alt="Collage Final Feliz" onclick="event.stopPropagation()">
                </div>
                <div style="padding: 16px 22px; background: #174A4A; color: white; display: flex; align-items: center; justify-content: space-between; gap: 10px;">
                    <div style="display: flex; align-items: center; gap: 10px;">
                        <i class="fas fa-heart" style="color: #C96545; font-size: 1.2rem;"></i>
                        <p id="collage-lightbox-caption" style="margin: 0; font-size: 0.95rem; font-weight: 700;"></p>
                    </div>
                    <span style="font-size: 0.78rem; opacity: 0.85;">Asociación Civil Amigos de los Animales</span>
                </div>
            </div>
        `;
        document.body.appendChild(modal);

        modal.addEventListener('click', function (e) {
            if (e.target === modal) closeCollageLightbox();
        });
    }

    const imgEl = document.getElementById('collage-lightbox-img');
    const capEl = document.getElementById('collage-lightbox-caption');
    if (imgEl) imgEl.src = _optFFImg(src, 1200);
    if (capEl) capEl.innerText = caption || 'Momento de Final Feliz';

    openModal('collage-lightbox-modal');
};

window.closeCollageLightbox = function () {
    const modal = document.getElementById('collage-lightbox-modal');
    if (modal) {
        modal.classList.remove('active');
        modal.style.display = '';
    }
    document.body.style.overflow = '';
    if (typeof closeModal === 'function') closeModal('collage-lightbox-modal');
};

document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') {
        const modal = document.getElementById('collage-lightbox-modal');
        if (modal && (modal.classList.contains('active') || modal.style.display === 'flex')) {
            closeCollageLightbox();
        }
    }
});
