/* ==========================================================================
   ASOCIACIÓN CIVIL AMIGOS DE LOS ANIMALES - HISTORIAS (FIRESTORE + CLOUDINARY)
   Relatos de rescates, superación y comunidad con persistencia real en la nube
   ========================================================================== */

const HISTORIAS_STORAGE_KEY = 'reserva_historias_items';

function _escHist(str) {
    if (typeof escapeHTML === 'function') return escapeHTML(str);
    if (str === null || str === undefined) return '';
    return String(str).replace(/[&<>'"]/g, tag => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;' }[tag] || tag));
}

function _optHistImg(url, width = 900) {
    if (typeof optimizeAssetUrl === 'function') return optimizeAssetUrl(url, width);
    return url || 'assets/img/cropped_circle_image.png';
}

const DEFAULT_HISTORIAS = [
    {
        id: 'hist_1',
        title: 'El rescate de Wilson en los caminos rurales de Gálvez',
        category: 'Rescate Urgente',
        protagonist: 'Wilson',
        date: 'Septiembre 2024',
        author: 'Equipo de Rescate Asociación Civil',
        photo: 'assets/img/Animales de la reserva real/Wilson1.webp',
        excerpt: 'Wilson fue encontrado desorientado y debilitado en la zona rural. Hoy está totalmente recuperado y esperando a su familia ideal.',
        story: `Una tarde lluviosa de septiembre recibimos el llamado de un vecino alertando sobre un perro que no podía levantarse a la vera de un camino rural en las afueras de Gálvez.\n\nEl equipo de voluntarios se trasladó rápidamente al lugar y encontró a Wilson: un animal noble, asustado y con claros signos de desnutrición. Lo trasladamos de urgencia para su primera atención veterinaria, donde se le realizaron análisis, hidratación y plan de curaciones.\n\nCon semanas de paciencia, cuidados y una alimentación adecuada, Wilson demostró una fortaleza conmovedora. Hoy corre contento, mueve la cola con alegría ante cada visitante del refugio y representa el espíritu de perseverancia que nos impulsa a seguir trabajando día a día.`,
        createdAt: 1726000000000
    },
    {
        id: 'hist_2',
        title: 'La recuperación de Leopoldo: Cuando la comunidad no se rinde',
        category: 'Superación y Salud',
        protagonist: 'Leopoldo',
        date: 'Octubre 2024',
        author: 'Voluntarios Gálvez',
        photo: 'assets/img/Animales de la reserva real/Leopoldo1.webp',
        excerpt: 'Leopoldo requirió curaciones complejas y cuidados diarios. Su mirada cambió por completo gracias a la dedicación recibida.',
        story: `El caso de Leopoldo nos marcó profundamente a todos los integrantes de la asociación. Llegó con heridas complejas que demandaban limpieza dos veces al día y vendajes especiales.\n\nGracias a la colaboración de vecinos que donaron insumos médicos y a la constancia de los voluntarios que nunca faltaron a sus turnos de curaciones, las heridas comenzaron a cicatrizar. Poco a poco volvió a mover su cola y a esperar con ansias su comida favorita.\n\nHistorias como la de Leopoldo nos recuerdan que cada vida vale la pena y que la empatía ciudadana es el motor indispensable para transformar la realidad de los animales no humanos.`,
        createdAt: 1728500000000
    },
    {
        id: 'hist_3',
        title: 'Jornadas comunitarias: La castración masiva salva vidas',
        category: 'Castración y Prevención',
        protagonist: 'Comunidad de Gálvez',
        date: 'Julio 2024',
        author: 'Asociación Civil Amigos de los Animales',
        photo: 'assets/img/Portada inicio.webp',
        excerpt: 'Nuestra labor diaria no solo es rescatar, sino prevenir la superpoblación y el abandono mediante castraciones y concientización.',
        story: `La castración masiva, temprana y sistemática es el único método ético y eficaz para terminar con la sobrepoblación y el sufrimiento en las calles.\n\nDurante este último año hemos articulado esfuerzos para asistir a familias con dificultades para trasladar a sus animales, promoviendo turnos de castración y vacunación antirrábica en distintos barrios de nuestra ciudad.\n\nDetrás de cada intervención hay voluntarios que gestionan turnos, transportan animales y contienen a los vecinos. Cada castración evita miles de nacimientos no planificados y futuros abandonos.`,
        createdAt: 1720500000000
    }
];

const DEFAULT_HIST_IDS = new Set(DEFAULT_HISTORIAS.map(h => String(h.id)));

let historiasList = [];
let currentCategoryFilter = 'all';
let currentSearchQuery = '';
let currentSortOrder = 'newest';
let _pendingHistUploadFile = null;

document.addEventListener('DOMContentLoaded', () => {
    initHistorias();
});

function initHistorias() {
    setupHistoriasFilters();
    setupHistoriasModals();
    loadHistoriasFromCloud(false);
}

async function loadHistoriasFromCloud(forceRefresh = false) {
    const grid = document.getElementById('historias-grid');

    if (!forceRefresh && window.firestoreCache) {
        const cached = window.firestoreCache.get('historias_v2', 180000);
        if (cached && Array.isArray(cached)) {
            historiasList = cached;
            renderHistoriasList();
            return;
        }
    }

    if (grid && historiasList.length === 0 && typeof getLogoLoaderHTML === 'function') {
        grid.innerHTML = getLogoLoaderHTML('Cargando historias de rescate...');
    }

    try {
        if (typeof ensureFirestore === 'function') await ensureFirestore();
        if (typeof firebase !== 'undefined' && isFirebaseConfigured && db) {
            const snapshot = await db.collection('historias').get();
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
                    photo: _optHistImg(data.photo, 900)
                });
            });

            DEFAULT_HISTORIAS.forEach(item => {
                const idStr = String(item.id);
                if (!seenIds.has(idStr) && !deletedIds.has(idStr)) {
                    list.push({ ...item, photo: _optHistImg(item.photo, 900) });
                }
            });

            list.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
            historiasList = list;
            if (window.firestoreCache) window.firestoreCache.set('historias_v2', historiasList);
            saveLocalHistorias();
            renderHistoriasList();
            return;
        }
    } catch (err) {
        console.warn("Firestore historias fallback local:", err);
    }

    loadLocalHistorias();
    renderHistoriasList();
}

function loadLocalHistorias() {
    const saved = localStorage.getItem(HISTORIAS_STORAGE_KEY);
    if (saved) {
        try {
            historiasList = JSON.parse(saved).map(x => ({ ...x, photo: _optHistImg(x.photo, 900) }));
            return;
        } catch (e) {}
    }
    historiasList = DEFAULT_HISTORIAS.map(x => ({ ...x }));
}

function saveLocalHistorias() {
    try { localStorage.setItem(HISTORIAS_STORAGE_KEY, JSON.stringify(historiasList)); } catch (e) {}
}

function setupHistoriasFilters() {
    const filterButtons = document.querySelectorAll('.hist-filter-btn');
    filterButtons.forEach(btn => {
        btn.addEventListener('click', () => {
            filterButtons.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            currentCategoryFilter = btn.dataset.filter || 'all';
            renderHistoriasList();
        });
    });

    const searchInput = document.getElementById('hist-search-input');
    if (searchInput) {
        searchInput.addEventListener('input', (e) => {
            currentSearchQuery = e.target.value.toLowerCase().trim();
            renderHistoriasList();
        });
    }

    const sortSelect = document.getElementById('hist-sort-select');
    if (sortSelect) {
        sortSelect.addEventListener('change', (e) => {
            currentSortOrder = e.target.value;
            renderHistoriasList();
        });
    }
}

const CAT_PAW_SVG = `<svg class="cat-paw-svg" viewBox="0 0 24 24" width="20" height="20" fill="currentColor" style="display: block;"><ellipse cx="6" cy="8.5" rx="1.8" ry="2.5" transform="rotate(-25 6 8.5)"/><ellipse cx="9.8" cy="5.8" rx="1.8" ry="2.6" transform="rotate(-8 9.8 5.8)"/><ellipse cx="14.2" cy="5.8" rx="1.8" ry="2.6" transform="rotate(8 14.2 5.8)"/><ellipse cx="18" cy="8.5" rx="1.8" ry="2.5" transform="rotate(25 18 8.5)"/><path d="M12 11 C9 11, 6.8 13.5, 7.2 16.5 C7.5 19, 9.5 20.5, 12 20.5 C14.5 20.5, 16.5 19, 16.8 16.5 C17.2 13.5, 15 11, 12 11 Z"/></svg>`;

function renderHistoriasList() {
    const grid = document.getElementById('historias-grid');
    const countEl = document.getElementById('hist-count-display');
    const addBtn = document.getElementById('add-historia-btn');

    const isAdmin = typeof currentUser !== 'undefined' && currentUser && currentUser.isAdmin;

    if (addBtn) {
        addBtn.style.display = isAdmin ? 'inline-flex' : 'none';
    }

    if (!grid) return;

    const filtered = historiasList.filter(item => {
        const matchesCategory = (currentCategoryFilter === 'all') ||
            (currentCategoryFilter === 'rescate' && item.category && item.category.toLowerCase().includes('rescate')) ||
            (currentCategoryFilter === 'superacion' && item.category && item.category.toLowerCase().includes('superaci')) ||
            (currentCategoryFilter === 'castracion' && item.category && item.category.toLowerCase().includes('castra')) ||
            (currentCategoryFilter === 'comunidad' && item.category && item.category.toLowerCase().includes('comunidad'));

        const matchesQuery = !currentSearchQuery ||
            (item.title && item.title.toLowerCase().includes(currentSearchQuery)) ||
            (item.protagonist && item.protagonist.toLowerCase().includes(currentSearchQuery)) ||
            (item.excerpt && item.excerpt.toLowerCase().includes(currentSearchQuery)) ||
            (item.story && item.story.toLowerCase().includes(currentSearchQuery));

        return matchesCategory && matchesQuery;
    });

    if (countEl) {
        countEl.innerText = `${filtered.length} historia${filtered.length === 1 ? '' : 's'} publicada${filtered.length === 1 ? '' : 's'}`;
    }

    if (filtered.length === 0) {
        grid.innerHTML = `
            <div style="grid-column: 1 / -1; text-align: center; padding: 50px 20px; background: white; border-radius: var(--radius-md); border: 1px dashed var(--border-color); box-shadow: var(--shadow-sm);">
                <i class="fas fa-book-open" style="font-size: 3rem; color: #8FA58A; margin-bottom: 14px;"></i>
                <h3 style="color: var(--primary); font-size: 1.3rem; margin-bottom: 8px;">No se encontraron historias</h3>
                <p style="color: var(--text-muted); font-size: 0.95rem; max-width: 450px; margin: 0 auto 16px auto;">Probá seleccionando otra categoría o cambiando las palabras de búsqueda.</p>
                ${isAdmin ? `<button class="btn btn-secondary" onclick="openHistoriaEditModal()"><i class="fas fa-plus"></i> Publicar la primera historia</button>` : ''}
            </div>
        `;
        return;
    }

    const displayList = [...filtered];
    if (currentSortOrder === 'oldest') {
        displayList.reverse();
    }

    const cardsHTML = [];
    for (let i = 0; i < displayList.length; i++) {
        const item = displayList[i];
        const isOdd = (i % 2 !== 0);
        const photoUrl = _optHistImg(item.photo, 900);
        const lazyAttr = i === 0 ? 'decoding="async" fetchpriority="high"' : 'loading="lazy" decoding="async"';

        cardsHTML.push(`
            <article class="historia-row-card ${isOdd ? 'reverse' : ''}" id="hist-card-${_escHist(item.id)}">
                <div class="historia-row-media" onclick="openHistoriaDetailModal('${_escHist(item.id)}')" title="Leer historia completa">
                    <img src="${photoUrl}" alt="${_escHist(item.title)}" ${lazyAttr} onerror="this.src='assets/img/cropped_circle_image.png'">

                    <div style="position: absolute; top: 14px; left: 14px; display: flex; gap: 6px; flex-wrap: wrap; z-index: 2;">
                        <span class="badge" style="background: rgba(23, 74, 74, 0.94); color: #fff; backdrop-filter: blur(4px); font-size: 0.76rem; padding: 5px 12px; border-radius: 20px; font-weight: 700;">
                            <i class="fas fa-tag"></i> ${_escHist(item.category || 'Historia')}
                        </span>
                        ${item.protagonist ? `
                            <span class="badge" style="background: rgba(201, 101, 69, 0.94); color: #fff; backdrop-filter: blur(4px); font-size: 0.76rem; padding: 5px 12px; border-radius: 20px; font-weight: 700;">
                                <i class="fas fa-paw"></i> ${_escHist(item.protagonist)}
                            </span>
                        ` : ''}
                    </div>

                    ${isAdmin ? `
                        <div style="position: absolute; top: 14px; right: 14px; display: flex; gap: 6px; z-index: 3;" onclick="event.stopPropagation()">
                            <button class="btn btn-sm" onclick="openHistoriaEditModal('${_escHist(item.id)}')" title="Editar" style="background: white; color: var(--primary); width: 34px; height: 34px; padding: 0; display: inline-flex; align-items: center; justify-content: center; border-radius: 50%; box-shadow: 0 2px 8px rgba(0,0,0,0.3); border: none; cursor: pointer;">
                                <i class="fas fa-pen" style="font-size: 0.85rem;"></i>
                            </button>
                            <button class="btn btn-sm" onclick="deleteHistoria('${_escHist(item.id)}')" title="Eliminar" style="background: white; color: #dc2626; width: 34px; height: 34px; padding: 0; display: inline-flex; align-items: center; justify-content: center; border-radius: 50%; box-shadow: 0 2px 8px rgba(0,0,0,0.3); border: none; cursor: pointer;">
                                <i class="fas fa-trash-alt" style="font-size: 0.85rem;"></i>
                            </button>
                        </div>
                    ` : ''}
                </div>

                <div class="historia-row-body">
                    <div class="historia-row-meta">
                        <span><i class="fas fa-calendar-alt" style="color: var(--secondary);"></i> ${_escHist(item.date || 'Reciente')}</span>
                        ${item.author ? `• <span><i class="fas fa-user-edit" style="color: #8FA58A;"></i> ${_escHist(item.author)}</span>` : ''}
                    </div>
                    <h3 class="historia-row-title">${_escHist(item.title)}</h3>
                    <p class="historia-row-excerpt">
                        ${_escHist(item.excerpt || (item.story ? item.story.substring(0, 160) + '...' : ''))}
                    </p>
                    <div>
                        <button class="btn btn-outline btn-sm" onclick="openHistoriaDetailModal('${_escHist(item.id)}')" style="font-weight: 700;">
                            <i class="fas fa-book-open"></i> Leer historia completa
                        </button>
                    </div>
                </div>
            </article>
        `);

        if (i < displayList.length - 1) {
            cardsHTML.push(`
                <div class="paw-path-divider">
                    <div class="paw-track" aria-hidden="true">
                        <span class="paw-step dog-paw step-1" title="Huella canina"><i class="fas fa-paw"></i></span>
                        <span class="paw-step cat-paw step-2" title="Huella felina">${CAT_PAW_SVG}</span>
                        <span class="paw-step dog-paw step-3" title="Huella canina"><i class="fas fa-paw"></i></span>
                        <span class="paw-step cat-paw step-4" title="Huella felina">${CAT_PAW_SVG}</span>
                        <span class="paw-step dog-paw step-5" title="Huella canina"><i class="fas fa-paw"></i></span>
                    </div>
                </div>
            `);
        }
    }

    grid.innerHTML = cardsHTML.join('');
}
window.renderHistoriasList = renderHistoriasList;

function setupHistoriasModals() {
    if (!document.getElementById('historia-edit-modal')) {
        const modal = document.createElement('div');
        modal.id = 'historia-edit-modal';
        modal.className = 'modal-overlay';
        modal.innerHTML = `
            <div class="modal-container" style="max-width: 620px; max-height: 90vh; overflow-y: auto;">
                <button class="modal-close-btn" onclick="closeModal('historia-edit-modal')" aria-label="Cerrar"><i class="fas fa-times"></i></button>
                <div style="margin-bottom: 20px;">
                    <span class="badge badge-secondary" style="margin-bottom: 6px;">Gestión en la Nube</span>
                    <h2 id="hist-modal-title" style="color: var(--primary); font-size: 1.45rem; margin: 0;">Publicar Nueva Historia</h2>
                    <p style="color: var(--text-muted); font-size: 0.88rem; margin: 4px 0 0 0;">Compartí relatos de rescates y recuperación (se guarda en Firestore para todos los visitantes).</p>
                </div>

                <form id="historia-form" onsubmit="handleHistoriaSubmit(event)">
                    <input type="hidden" id="hist-item-id">

                    <div style="margin-bottom: 14px;">
                        <label style="display: block; font-weight: 700; font-size: 0.88rem; margin-bottom: 6px; color: var(--text-main);">Título de la Historia *</label>
                        <input type="text" id="hist-title" required placeholder="Ej: El rescate de Toby en el barrio..." style="width: 100%; padding: 10px 12px; border: 1px solid var(--border-color); border-radius: var(--radius-sm); font-size: 0.95rem;">
                    </div>

                    <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 14px; margin-bottom: 14px;">
                        <div>
                            <label style="display: block; font-weight: 700; font-size: 0.88rem; margin-bottom: 6px; color: var(--text-main);">Categoría *</label>
                            <select id="hist-category" required style="width: 100%; padding: 10px 12px; border: 1px solid var(--border-color); border-radius: var(--radius-sm); font-size: 0.95rem;">
                                <option value="Rescate Urgente">Rescate Urgente</option>
                                <option value="Superación y Salud">Superación y Salud</option>
                                <option value="Castración y Prevención">Castración y Prevención</option>
                                <option value="Comunidad y Voluntariado">Comunidad y Voluntariado</option>
                            </select>
                        </div>
                        <div>
                            <label style="display: block; font-weight: 700; font-size: 0.88rem; margin-bottom: 6px; color: var(--text-main);">Protagonista</label>
                            <input type="text" id="hist-protagonist" placeholder="Ej: Wilson, Comunidad" style="width: 100%; padding: 10px 12px; border: 1px solid var(--border-color); border-radius: var(--radius-sm); font-size: 0.95rem;">
                        </div>
                    </div>

                    <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 14px; margin-bottom: 14px;">
                        <div>
                            <label style="display: block; font-weight: 700; font-size: 0.88rem; margin-bottom: 6px; color: var(--text-main);">Fecha *</label>
                            <input type="text" id="hist-date" required placeholder="Ej: Noviembre 2026" style="width: 100%; padding: 10px 12px; border: 1px solid var(--border-color); border-radius: var(--radius-sm); font-size: 0.95rem;">
                        </div>
                        <div>
                            <label style="display: block; font-weight: 700; font-size: 0.88rem; margin-bottom: 6px; color: var(--text-main);">Autor / Equipo</label>
                            <input type="text" id="hist-author" placeholder="Ej: Equipo Voluntario Gálvez" style="width: 100%; padding: 10px 12px; border: 1px solid var(--border-color); border-radius: var(--radius-sm); font-size: 0.95rem;">
                        </div>
                    </div>

                    <div style="margin-bottom: 14px;">
                        <label style="display: block; font-weight: 700; font-size: 0.88rem; margin-bottom: 6px; color: var(--text-main);">Foto de Portada (Se optimiza y sube a la nube)</label>
                        <input type="file" id="hist-photo-file" accept="image/*" onchange="previewHistoriaFile(event)" style="width: 100%; padding: 8px; border: 1px dashed var(--border-color); border-radius: var(--radius-sm); margin-bottom: 8px;">
                        <input type="text" id="hist-photo-url" placeholder="O pegá una URL de imagen (opcional)" style="width: 100%; padding: 9px 12px; border: 1px solid var(--border-color); border-radius: var(--radius-sm); font-size: 0.88rem;">
                        <div id="hist-photo-preview-box" style="display: none; margin-top: 10px;">
                            <img id="hist-photo-preview" alt="Vista previa" style="max-height: 160px; border-radius: var(--radius-sm); border: 1px solid var(--border-color);">
                        </div>
                    </div>

                    <div style="margin-bottom: 14px;">
                        <label style="display: block; font-weight: 700; font-size: 0.88rem; margin-bottom: 6px; color: var(--text-main);">Resumen breve *</label>
                        <textarea id="hist-excerpt" rows="2" required placeholder="Un adelanto atractivo del relato..." style="width: 100%; padding: 10px 12px; border: 1px solid var(--border-color); border-radius: var(--radius-sm); font-size: 0.92rem;"></textarea>
                    </div>

                    <div style="margin-bottom: 18px;">
                        <label style="display: block; font-weight: 700; font-size: 0.88rem; margin-bottom: 6px; color: var(--text-main);">Relato Completo *</label>
                        <textarea id="hist-story" rows="5" required placeholder="Escribí aquí la historia completa..." style="width: 100%; padding: 10px 12px; border: 1px solid var(--border-color); border-radius: var(--radius-sm); font-size: 0.92rem;"></textarea>
                    </div>

                    <button type="submit" class="btn btn-primary" style="width: 100%; padding: 12px; font-weight: 700;">
                        <i class="fas fa-cloud-upload-alt"></i> Guardar y Publicar en la Nube
                    </button>
                </form>
            </div>
        `;
        document.body.appendChild(modal);
    }

    if (!document.getElementById('historia-detail-modal')) {
        const dModal = document.createElement('div');
        dModal.id = 'historia-detail-modal';
        dModal.className = 'modal-overlay';
        dModal.innerHTML = `
            <div class="modal-container" style="max-width: 700px; max-height: 92vh; overflow-y: auto; padding: 0;">
                <button class="modal-close-btn" onclick="closeModal('historia-detail-modal')" aria-label="Cerrar" style="background: rgba(255,255,255,0.92); color: var(--primary); top: 12px; right: 12px; z-index: 5;"><i class="fas fa-times"></i></button>
                <div style="width: 100%; max-height: 360px; overflow: hidden; background: #103636;">
                    <img id="hist-detail-img" alt="Imagen de la historia" style="width: 100%; max-height: 360px; object-fit: cover; display: block;">
                </div>
                <div style="padding: 24px;">
                    <div style="display: flex; gap: 8px; flex-wrap: wrap; margin-bottom: 10px;">
                        <span id="hist-detail-category" class="badge badge-primary"></span>
                        <span id="hist-detail-protagonist" class="badge badge-secondary"></span>
                    </div>
                    <h2 id="hist-detail-title" style="color: var(--primary); font-size: 1.6rem; margin: 0 0 8px 0;"></h2>
                    <div style="display: flex; gap: 14px; flex-wrap: wrap; font-size: 0.88rem; color: var(--text-muted); margin-bottom: 14px;">
                        <span id="hist-detail-date"></span>
                        <span id="hist-detail-author"></span>
                    </div>
                    <blockquote id="hist-detail-excerpt" style="background: var(--bg-body); border-left: 4px solid var(--secondary); padding: 12px 16px; border-radius: var(--radius-sm); font-style: italic; color: var(--text-main); margin: 0 0 16px 0;"></blockquote>
                    <p id="hist-detail-story" style="color: var(--text-muted); line-height: 1.75; white-space: pre-line; margin: 0;"></p>
                </div>
            </div>
        `;
        document.body.appendChild(dModal);
    }
}

function previewHistoriaFile(event) {
    const file = event.target.files && event.target.files[0];
    _pendingHistUploadFile = file || null;
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (evt) => {
        const preview = document.getElementById('hist-photo-preview');
        const box = document.getElementById('hist-photo-preview-box');
        if (preview && box) {
            preview.src = evt.target.result;
            box.style.display = 'block';
        }
    };
    reader.readAsDataURL(file);
}
window.previewHistoriaFile = previewHistoriaFile;

function openHistoriaEditModal(id = null) {
    if (!currentUser || !currentUser.isAdmin) {
        showToast('Solo administradores pueden gestionar Historias.', 'error');
        return;
    }
    setupHistoriasModals();
    _pendingHistUploadFile = null;

    const modalTitle = document.getElementById('hist-modal-title');
    const form = document.getElementById('historia-form');
    const previewBox = document.getElementById('hist-photo-preview-box');
    const previewImg = document.getElementById('hist-photo-preview');

    form.reset();
    if (previewBox) previewBox.style.display = 'none';
    if (previewImg) previewImg.removeAttribute('src');

    if (id) {
        const item = historiasList.find(x => String(x.id) === String(id));
        if (!item) return;

        modalTitle.innerText = 'Editar Historia: ' + item.title;
        document.getElementById('hist-item-id').value = item.id;
        document.getElementById('hist-title').value = item.title || '';
        document.getElementById('hist-category').value = item.category || 'Rescate Urgente';
        document.getElementById('hist-protagonist').value = item.protagonist || '';
        document.getElementById('hist-date').value = item.date || '';
        document.getElementById('hist-author').value = item.author || '';
        document.getElementById('hist-photo-url').value = item.photo && !item.photo.startsWith('data:') ? item.photo : '';
        document.getElementById('hist-excerpt').value = item.excerpt || '';
        document.getElementById('hist-story').value = item.story || '';

        if (item.photo && previewBox && previewImg) {
            previewImg.src = _optHistImg(item.photo, 600);
            previewBox.style.display = 'block';
        }
    } else {
        modalTitle.innerText = 'Publicar Nueva Historia';
        document.getElementById('hist-item-id').value = '';
        document.getElementById('hist-date').value = new Intl.DateTimeFormat('es-AR', { month: 'long', year: 'numeric' }).format(new Date());
        document.getElementById('hist-author').value = 'Equipo Voluntario Gálvez';
    }

    openModal('historia-edit-modal');
}
window.openHistoriaEditModal = openHistoriaEditModal;

async function handleHistoriaSubmit(event) {
    event.preventDefault();
    if (!currentUser || !currentUser.isAdmin) return;

    const id = document.getElementById('hist-item-id').value;
    const title = document.getElementById('hist-title').value.trim();
    const category = document.getElementById('hist-category').value;
    const protagonist = document.getElementById('hist-protagonist').value.trim();
    const date = document.getElementById('hist-date').value.trim();
    const author = document.getElementById('hist-author').value.trim();
    const photoUrlInput = document.getElementById('hist-photo-url').value.trim();
    const excerpt = document.getElementById('hist-excerpt').value.trim();
    const story = document.getElementById('hist-story').value.trim();

    let finalPhoto = 'assets/img/cropped_circle_image.png';
    if (photoUrlInput) {
        finalPhoto = _optHistImg(photoUrlInput, 900);
    } else if (id) {
        const existing = historiasList.find(x => String(x.id) === String(id));
        if (existing && existing.photo) finalPhoto = existing.photo;
    }

    if (_pendingHistUploadFile) {
        if (window.showUploadProgress) {
            window.showUploadProgress('Optimizando y Subiendo Foto', 'Comprimiendo y subiendo imagen a la nube...', 40);
        }
        try {
            const uploaded = await uploadImageToCloudinary(_pendingHistUploadFile, { maxDim: 1100, deliveryWidth: 900 });
            finalPhoto = uploaded.url;
        } catch (err) {
            if (window.hideUploadProgress) window.hideUploadProgress();
            showToast(`Error al subir foto a Cloudinary: ${err.message}`, 'error');
            return;
        }
    } else if (window.showUploadProgress) {
        window.showUploadProgress('Guardando Historia', 'Publicando en Firestore...', 70);
    }

    const existingObj = id ? historiasList.find(x => String(x.id) === String(id)) : null;
    const itemData = {
        id: id || ('hist_' + Date.now()),
        title,
        category,
        protagonist,
        date,
        author,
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
            await db.collection('historias').doc(itemData.id).set(itemData);
        }

        const index = historiasList.findIndex(x => String(x.id) === String(itemData.id));
        if (index !== -1) historiasList[index] = itemData;
        else historiasList.unshift(itemData);

        if (window.firestoreCache) window.firestoreCache.invalidate('historias_v2');
        saveLocalHistorias();
        renderHistoriasList();

        if (window.showUploadProgress) {
            window.showUploadProgress('Finalizado', '¡Historia guardada en la nube!', 100);
            setTimeout(window.hideUploadProgress, 450);
        }
        _pendingHistUploadFile = null;
        closeModal('historia-edit-modal');
        showToast(`¡Historia "${title}" publicada para todos!`, 'success');
    } catch (err) {
        if (window.hideUploadProgress) window.hideUploadProgress();
        showToast(`Error al guardar en Firestore: ${err.message}`, 'error');
    }
}
window.handleHistoriaSubmit = handleHistoriaSubmit;

async function deleteHistoria(id) {
    if (!currentUser || !currentUser.isAdmin) return;
    const item = historiasList.find(x => String(x.id) === String(id));
    if (!item) return;

    if (!confirm(`¿Estás seguro/a de que querés eliminar la historia "${item.title}"? Se eliminará para todos los visitantes.`)) return;

    const idStr = String(id);
    try {
        if (typeof ensureFirestore === 'function') await ensureFirestore();
        if (typeof firebase !== 'undefined' && isFirebaseConfigured && db) {
            if (DEFAULT_HIST_IDS.has(idStr)) {
                await db.collection('historias').doc(idStr).set({ deleted: true, updatedAt: Date.now() }, { merge: true });
            } else {
                await db.collection('historias').doc(idStr).delete();
            }
        }
        historiasList = historiasList.filter(x => String(x.id) !== idStr);
        if (window.firestoreCache) window.firestoreCache.invalidate('historias_v2');
        saveLocalHistorias();
        renderHistoriasList();
        showToast('Historia eliminada.', 'info');
    } catch (err) {
        showToast(`Error al eliminar en Firestore: ${err.message}`, 'error');
    }
}
window.deleteHistoria = deleteHistoria;

function openHistoriaDetailModal(id) {
    const item = historiasList.find(x => String(x.id) === String(id));
    if (!item) return;

    setupHistoriasModals();

    const img = document.getElementById('hist-detail-img');
    const category = document.getElementById('hist-detail-category');
    const protagonist = document.getElementById('hist-detail-protagonist');
    const title = document.getElementById('hist-detail-title');
    const date = document.getElementById('hist-detail-date');
    const author = document.getElementById('hist-detail-author');
    const excerpt = document.getElementById('hist-detail-excerpt');
    const story = document.getElementById('hist-detail-story');

    if (img) img.src = _optHistImg(item.photo, 1000);
    if (category) category.innerHTML = `<i class="fas fa-tag"></i> ${_escHist(item.category || 'Historia')}`;
    if (protagonist) {
        protagonist.innerHTML = item.protagonist ? `<i class="fas fa-paw"></i> ${_escHist(item.protagonist)}` : '';
        protagonist.style.display = item.protagonist ? 'inline-block' : 'none';
    }
    if (title) title.innerText = item.title;
    if (date) date.innerHTML = `<i class="fas fa-calendar-alt" style="color: var(--secondary);"></i> ${_escHist(item.date || 'Reciente')}`;
    if (author) {
        author.innerHTML = item.author ? `<i class="fas fa-user-edit" style="color: #8FA58A;"></i> ${_escHist(item.author)}` : '';
        author.style.display = item.author ? 'inline-block' : 'none';
    }
    if (excerpt) excerpt.innerText = `"${item.excerpt || ''}"`;
    if (story) story.innerText = item.story || item.excerpt || 'Relato en preparación.';

    openModal('historia-detail-modal');
}
window.openHistoriaDetailModal = openHistoriaDetailModal;
