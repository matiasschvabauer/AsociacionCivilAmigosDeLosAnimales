/* ==========================================================================
   ASOCIACIÓN CIVIL AMIGOS DE LOS ANIMALES - ADOPCIONES (FIRESTORE + WEBP/CLOUDINARY)
   ========================================================================== */

const WHATSAPP_SVG_SM = `<svg class="brand-svg-icon" viewBox="0 0 24 24" width="16" height="16" fill="currentColor" aria-hidden="true"><path d="M12.031 2C6.506 2 2.01 6.494 2.01 12.02c0 1.763.46 3.485 1.334 5.004L2 22l5.107-1.339a9.98 9.98 0 0 0 4.924 1.298h.004c5.524 0 10.02-4.494 10.02-10.02 0-2.677-1.042-5.193-2.936-7.086A9.956 9.956 0 0 0 12.031 2zm5.826 14.287c-.248.698-1.44 1.336-2.012 1.42-.517.077-1.188.109-1.918-.122-.442-.14-1.01-.328-1.737-.642-3.058-1.32-5.054-4.404-5.206-4.607-.152-.203-1.242-1.652-1.242-3.152s.786-2.238 1.065-2.543c.279-.304.609-.38.812-.38.203 0 .406.002.583.01.187.01.438-.071.685.522.254.61.862 2.103.938 2.256.076.152.127.33.025.533-.101.203-.152.33-.304.508-.152.177-.32.396-.457.532-.152.152-.31.317-.133.621.178.304.789 1.302 1.694 2.109 1.164 1.038 2.146 1.36 2.451 1.512.304.152.482.127.66-.076.178-.203.761-.888.964-1.192.203-.304.406-.254.685-.152.279.101 1.776.837 2.08.99.305.152.508.228.584.355.076.127.076.736-.172 1.434z"/></svg>`;

function _esc(str) {
    if (typeof escapeHTML === 'function') return escapeHTML(str);
    if (str === null || str === undefined) return '';
    return String(str).replace(/[&<>'"]/g, tag => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;' }[tag] || tag));
}

function _optImg(url, width = 900) {
    if (typeof optimizeAssetUrl === 'function') return optimizeAssetUrl(url, width);
    return url || 'assets/img/cropped_circle_image.png';
}

const INITIAL_DOGS = [
    {
        id: "dog_1",
        name: "Leopoldo",
        species: "perro",
        genderSymbol: "♂",
        genderType: "macho",
        age: "Adulto (3 años)",
        size: "Mediano / Grande",
        status: "Urgente",
        image: "assets/img/Animales de la reserva real/Leopoldo1.webp",
        images: [
            "assets/img/Animales de la reserva real/Leopoldo1.webp",
            "assets/img/Animales de la reserva real/Leopoldo2.webp",
            "assets/img/Animales de la reserva real/Leopoldo3.webp",
            "assets/img/Animales de la reserva real/Leopoldo4.webp",
            "assets/img/Animales de la reserva real/Leopoldo5.webp"
        ],
        description: "Leopoldo es un perro noble, cariñoso y de mirada extremadamente tierna. Le encanta salir a pasear y acompañar.",
        health: "Vacunado, Castrado y Desparasitado",
        story: "Rescatado por los voluntarios en Gálvez. Tras recuperarse con la Asociación, demostró ser un compañero de vida ejemplar que sueña con una familia amorosa."
    },
    {
        id: "dog_2",
        name: "Lupin",
        species: "perro",
        genderSymbol: "♂",
        genderType: "macho",
        age: "Joven (1.5 años)",
        size: "Mediano",
        status: "Disponible",
        image: "assets/img/Animales de la reserva real/Lupin.webp",
        images: [
            "assets/img/Animales de la reserva real/Lupin.webp"
        ],
        description: "Lupin es súper sociable, curioso y juguetón. Se lleva excelente con otros animales.",
        health: "Vacunado, Castrado y Desparasitado",
        story: "Fue encontrado buscando refugio en un barrio de Gálvez. Hoy está sano, fuerte y ansioso por formar parte de un hogar definitivo."
    },
    {
        id: "dog_3",
        name: "Pumba",
        species: "perro",
        genderSymbol: "♂",
        genderType: "macho",
        age: "Adulto (4 años)",
        size: "Pequeño / Mediano",
        status: "Disponible",
        image: "assets/img/Animales de la reserva real/Pumba1.webp",
        images: [
            "assets/img/Animales de la reserva real/Pumba1.webp",
            "assets/img/Animales de la reserva real/Pumba2.webp",
            "assets/img/Animales de la reserva real/Pumba3.webp"
        ],
        description: "Pumba es pura simpatía, ternura y buen carácter. De tamaño práctico y muy dulce.",
        health: "Vacunado, Castrado, Controles al día",
        story: "Rescatado hace un tiempo, Pumba es de los mimados del refugio por su andar compasivo y su mirada dulce."
    },
    {
        id: "dog_4",
        name: "Wilson",
        species: "perro",
        genderSymbol: "♂",
        genderType: "macho",
        age: "Adulto (5 años)",
        size: "Grande",
        status: "Disponible",
        image: "assets/img/Animales de la reserva real/Wilson1.webp",
        images: [
            "assets/img/Animales de la reserva real/Wilson1.webp",
            "assets/img/Animales de la reserva real/Wilson2.webp"
        ],
        description: "Wilson es un gigante bonachón, guardián leal y de temple sereno.",
        health: "Vacunado, Castrado y Desparasitado",
        story: "Wilson fue rescatado tras pasar necesidades en la vía pública. Se recuperó maravillosamente y busca su familia definitiva."
    },
    {
        id: "cat_1",
        name: "Oliver",
        species: "gato",
        genderSymbol: "♂",
        genderType: "macho",
        age: "Joven (1 año)",
        size: "Pequeño",
        status: "Disponible",
        image: "assets/img/cropped_circle_image.png",
        images: [
            "assets/img/cropped_circle_image.png"
        ],
        description: "Oliver es un gatito ronroneador, dócil y muy cariñoso. Acostumbrado a usar piedritas sanitarias y convivir en espacios interiores.",
        health: "Vacunado, Castrado y Desparasitado",
        story: "Rescatado en Gálvez a través de la red de protección felina. Busca una familia con hogar seguro (ventanas y patios protegidos)."
    },
    {
        id: "cat_2",
        name: "Mía",
        species: "gato",
        genderSymbol: "♀",
        genderType: "hembra",
        age: "Adulta (2 años)",
        size: "Pequeño",
        status: "Disponible",
        image: "assets/img/cropped_circle_image.png",
        images: [
            "assets/img/cropped_circle_image.png"
        ],
        description: "Mía es dulce, tranquila y adora los mimos. Ideal para departamento o casa tranquila.",
        health: "Castrada, Vacunada y Desparasitada",
        story: "Recuperada en tránsito por voluntarias de Gálvez. Lista para brindar amor incondicional a quien le dé una oportunidad."
    }
];

const INITIAL_DOG_IDS = new Set(INITIAL_DOGS.map(d => String(d.id)));
let allDogsList = [];

document.addEventListener('DOMContentLoaded', () => {
    initAdoptions();
});

function initAdoptions() {
    loadAdoptionsFromCloud(false);
    initDogFilters();
}

function normalizeDogDoc(docId, data) {
    const inferredSpecies = data.species || (String(docId).toLowerCase().startsWith('cat') ? 'gato' : 'perro');
    const rawImages = (data.images && data.images.length > 0)
        ? data.images
        : [data.image || 'assets/img/cropped_circle_image.png'];
    const optImages = rawImages.map(src => _optImg(src, 900));
    const mainImage = _optImg(data.image || optImages[0], 700);
    return {
        id: docId,
        ...data,
        species: inferredSpecies.toLowerCase(),
        image: mainImage,
        images: optImages
    };
}

async function loadAdoptionsFromCloud(forceRefresh = false) {
    const grid = document.getElementById('dogs-grid');

    // 1. Caché corta en sessionStorage (3 min) para acelerar navegación y ahorrar lecturas Firestore
    if (!forceRefresh && window.firestoreCache) {
        const cached = window.firestoreCache.get('adoptions_v2', 180000);
        if (cached && Array.isArray(cached) && cached.length > 0) {
            allDogsList = cached;
            applyCurrentDogFilters();
            return;
        }
    }

    if (grid && allDogsList.length === 0) {
        if (typeof getLogoLoaderHTML === 'function') {
            grid.innerHTML = getLogoLoaderHTML('Cargando rescatados en adopción...');
        }
    }

    try {
        if (typeof ensureFirestore === 'function') {
            await ensureFirestore();
        }
        if (typeof firebase !== 'undefined' && isFirebaseConfigured && db) {
            const snapshot = await db.collection('adoptions').get();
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
                list.push(normalizeDogDoc(doc.id, data));
            });

            // Fusionar animales iniciales solo si no existen aún en Firestore y no fueron eliminados
            INITIAL_DOGS.forEach(initPet => {
                const idStr = String(initPet.id);
                if (!seenIds.has(idStr) && !deletedIds.has(idStr)) {
                    list.push(normalizeDogDoc(initPet.id, initPet));
                }
            });

            allDogsList = list;
            if (window.firestoreCache) window.firestoreCache.set('adoptions_v2', allDogsList);
            saveLocalDogs(allDogsList);
            applyCurrentDogFilters();
            return;
        }
    } catch (err) {
        console.warn("Firestore adoptions error. Usando catálogo local:", err);
    }

    allDogsList = getLocalDogs().map(d => normalizeDogDoc(d.id, d));
    applyCurrentDogFilters();
}

function getLocalDogs() {
    const saved = localStorage.getItem('reserva_adoptions_dogs');
    if (!saved) return INITIAL_DOGS;
    try {
        const list = JSON.parse(saved);
        return (list && list.length > 0) ? list : INITIAL_DOGS;
    } catch (e) { return INITIAL_DOGS; }
}

function saveLocalDogs(dogs) {
    try {
        localStorage.setItem('reserva_adoptions_dogs', JSON.stringify(dogs));
    } catch (e) {}
}

function applyCurrentDogFilters() {
    const speciesFilter = document.getElementById('filter-species');
    const sizeFilter = document.getElementById('filter-size');
    const ageFilter = document.getElementById('filter-age');
    const genderFilter = document.getElementById('filter-gender');

    const speciesVal = speciesFilter ? speciesFilter.value : 'all';
    const sizeVal = sizeFilter ? sizeFilter.value : 'all';
    const ageVal = ageFilter ? ageFilter.value : 'all';
    const genderVal = genderFilter ? genderFilter.value : 'all';

    const filtered = allDogsList.filter(dog => {
        const dogSpecies = (dog.species || 'perro').toLowerCase();
        const matchesSpecies = speciesVal === 'all' || dogSpecies === speciesVal.toLowerCase();
        const matchesSize = sizeVal === 'all' || (dog.size && dog.size.toLowerCase().includes(sizeVal.toLowerCase()));
        const matchesAge = ageVal === 'all' || (dog.age && dog.age.toLowerCase().includes(ageVal.toLowerCase()));
        const matchesGender = genderVal === 'all' || dog.genderType === genderVal;
        return matchesSpecies && matchesSize && matchesAge && matchesGender;
    });

    renderDogsCatalog(filtered);
}

function renderDogsCatalog(dogs) {
    const grid = document.getElementById('dogs-grid');
    const adminHeaderBtnContainer = document.getElementById('admin-adoptions-header-actions');

    if (adminHeaderBtnContainer) {
        if (typeof currentUser !== 'undefined' && currentUser && currentUser.isAdmin) {
            adminHeaderBtnContainer.innerHTML = `
                <button class="btn btn-primary" onclick="openDogEditModal()" style="background: #2e7d32; border-color: #2e7d32;">
                    <i class="fas fa-plus-circle"></i> + Agregar Mascota en Adopción
                </button>
            `;
        } else {
            adminHeaderBtnContainer.innerHTML = '';
        }
    }

    if (!grid) return;

    if (dogs.length === 0) {
        grid.innerHTML = `
            <div style="grid-column: 1 / -1; text-align: center; padding: 50px 20px;">
                <i class="fas fa-paw" style="font-size: 2.8rem; color: var(--accent); margin-bottom: 12px;"></i>
                <h3>No se encontraron animales con esos filtros</h3>
                <p style="color: var(--text-muted);">Probá cambiando las opciones de búsqueda o categoría.</p>
            </div>
        `;
        return;
    }

    const isAdmin = typeof currentUser !== 'undefined' && currentUser && currentUser.isAdmin;

    grid.innerHTML = dogs.map((dog, idx) => {
        const mainImage = _optImg(dog.image || (dog.images && dog.images[0]), 700);
        const photoCount = dog.images ? dog.images.length : 1;
        const isCat = (dog.species || '').toLowerCase() === 'gato';
        const isLogoFallback = mainImage.includes('cropped_circle_image');
        const lazyAttr = idx < 2 ? 'decoding="async" fetchpriority="high"' : 'loading="lazy" decoding="async"';

        return `
            <div class="dog-card">
                <div class="dog-card-img-wrapper">
                    <img src="${mainImage}" alt="${_esc(dog.name)}" class="dog-card-img" ${lazyAttr} style="${isLogoFallback ? 'object-fit: contain; padding: 24px; background: #f1ede3;' : ''}" onerror="this.src='assets/img/cropped_circle_image.png'">
                    <span class="badge ${dog.status === 'Urgente' ? 'badge-urgent' : 'badge-primary'} dog-status-tag">
                        ${_esc(dog.status || 'Disponible')}
                    </span>
                    <span class="badge" style="position: absolute; top: 12px; left: 12px; background: rgba(23,74,74,0.85); color: #fff; font-size: 0.72rem;">
                        <i class="fas ${isCat ? 'fa-cat' : 'fa-dog'}"></i> ${isCat ? 'Gato' : 'Perro'}
                    </span>
                    ${photoCount > 1 ? `
                        <span class="badge badge-secondary" style="position: absolute; bottom: 12px; left: 12px; background: rgba(0,0,0,0.65); color: #fff; border: none; font-size: 0.75rem;">
                            <i class="fas fa-camera"></i> ${photoCount} fotos
                        </span>
                    ` : ''}
                    ${isAdmin ? `
                        <div style="position: absolute; top: 12px; right: 12px; display: flex; gap: 6px; z-index: 5;">
                            <button onclick="openDogEditModal('${_esc(dog.id)}')" class="btn btn-sm btn-light" style="padding: 4px 8px; font-size: 0.78rem; background: rgba(255,255,255,0.95);" title="Editar">
                                <i class="fas fa-edit" style="color: #2e7d32;"></i>
                            </button>
                            <button onclick="deleteDog('${_esc(dog.id)}')" class="btn btn-sm btn-light" style="padding: 4px 8px; font-size: 0.78rem; background: rgba(255,255,255,0.95);" title="Eliminar">
                                <i class="fas fa-trash-alt" style="color: #c62828;"></i>
                            </button>
                        </div>
                    ` : ''}
                </div>
                <div class="dog-card-body">
                    <div class="dog-card-header">
                        <h3 class="dog-name">${_esc(dog.name)}</h3>
                        <span class="dog-gender-symbol"><b>${_esc(dog.genderSymbol || '♂')}</b></span>
                    </div>
                    <div class="dog-tags">
                        <span class="dog-tag-item"><i class="fas fa-ruler-vertical"></i> ${_esc(dog.size)}</span>
                        <span class="dog-tag-item"><i class="fas fa-birthday-cake"></i> ${_esc(dog.age)}</span>
                    </div>
                    <p class="dog-description">${_esc(dog.description)}</p>
                    <button class="btn btn-primary btn-sm" onclick="openDogDetailModal('${_esc(dog.id)}')" style="width: 100%;">
                        <i class="fas fa-heart"></i> Conocer a ${_esc(dog.name)}
                    </button>
                </div>
            </div>
        `;
    }).join('');
}

function initDogFilters() {
    ['filter-species', 'filter-size', 'filter-age', 'filter-gender'].forEach(id => {
        const el = document.getElementById(id);
        if (el) el.addEventListener('change', applyCurrentDogFilters);
    });
}

function openDogDetailModal(id) {
    const dog = allDogsList.find(d => String(d.id) === String(id));
    if (!dog) return;

    const modalBody = document.getElementById('dog-modal-content');
    if (!modalBody) return;

    const imagesList = (dog.images && dog.images.length > 0 ? dog.images : [dog.image || 'assets/img/cropped_circle_image.png'])
        .map(src => _optImg(src, 900));

    modalBody.innerHTML = `
        <div class="dog-detail-layout">
            <div class="dog-detail-media">
                <img id="modal-main-dog-img" src="${imagesList[0]}" alt="${_esc(dog.name)}" decoding="async" style="width: 100%; height: 280px; object-fit: cover; border-radius: var(--radius-md); box-shadow: var(--shadow-sm);" onerror="this.src='assets/img/cropped_circle_image.png'">
                ${imagesList.length > 1 ? `
                    <div style="display: flex; gap: 8px; margin-top: 10px; overflow-x: auto; padding-bottom: 4px;">
                        ${imagesList.map((imgSrc, idx) => `
                            <img src="${_optImg(imgSrc, 200)}" data-full="${imgSrc}" alt="${_esc(dog.name)} foto ${idx + 1}" loading="lazy" decoding="async"
                                onclick="changeModalDogImage('${imgSrc}', this)"
                                class="modal-thumb-img"
                                style="width: 60px; height: 60px; object-fit: cover; border-radius: var(--radius-sm); cursor: pointer; border: 2px solid ${idx === 0 ? 'var(--primary)' : 'var(--border-color)'}; flex-shrink: 0;">
                        `).join('')}
                    </div>
                ` : ''}
            </div>
            <div class="dog-detail-info">
                <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 8px; padding-right: 32px;">
                    <h2 style="margin: 0; color: var(--primary);">${_esc(dog.name)}</h2>
                    <span class="dog-gender-symbol" style="font-size: 1.4rem;"><b>${_esc(dog.genderSymbol || '♂')}</b></span>
                </div>
                <p style="color: var(--text-muted); margin-bottom: 12px; font-size: 0.92rem;"><strong>Tamaño:</strong> ${_esc(dog.size)} &nbsp;|&nbsp; <strong>Edad:</strong> ${_esc(dog.age)}</p>
                <h4 style="margin-bottom: 4px; color: var(--primary); font-size: 0.95rem;"><i class="fas fa-heartbeat"></i> Estado de Salud:</h4>
                <p style="margin-bottom: 12px; font-size: 0.9rem;">${_esc(dog.health || 'Vacunado/a, castrado/a y desparasitado/a')}</p>
                <h4 style="margin-bottom: 4px; color: var(--primary); font-size: 0.95rem;"><i class="fas fa-book-open"></i> Su Historia:</h4>
                <p style="margin-bottom: 18px; color: var(--text-muted); font-size: 0.9rem; line-height: 1.5;">${_esc(dog.story || dog.description)}</p>
                <button class="btn btn-secondary" onclick="sendAdoptionRequest('${_esc(dog.name)}')" style="width: 100%; display: inline-flex; align-items: center; justify-content: center; gap: 8px;">
                    ${WHATSAPP_SVG_SM} Solicitar Adopción de ${_esc(dog.name)} vía WhatsApp
                </button>
            </div>
        </div>
    `;

    openModal('dog-detail-modal');
}
window.openDogDetailModal = openDogDetailModal;

function changeModalDogImage(src, clickedEl) {
    const mainImg = document.getElementById('modal-main-dog-img');
    if (mainImg) mainImg.src = src;

    document.querySelectorAll('.modal-thumb-img').forEach(thumb => {
        const isCurrent = clickedEl ? (thumb === clickedEl) : (thumb.dataset.full === src || thumb.getAttribute('src') === src);
        thumb.style.borderColor = isCurrent ? 'var(--primary)' : 'var(--border-color)';
    });
}
window.changeModalDogImage = changeModalDogImage;

function sendAdoptionRequest(dogName) {
    const message = encodeURIComponent(`¡Hola! Quisiera recibir información y hacer la postulación para adoptar a ${dogName} de la Asociación Civil Amigos de los Animales No Humanos.`);
    // TODO: Actualizar al número oficial de WhatsApp cuando esté confirmado
    const whatsappNum = "5493404000000";
    window.open(`https://wa.me/${whatsappNum}?text=${message}`, '_blank', 'noopener,noreferrer');
}
window.sendAdoptionRequest = sendAdoptionRequest;

// Admin Modal: Create / Edit Dog
function openDogEditModal(dogId = null) {
    if (!currentUser || !currentUser.isAdmin) {
        showToast('Acceso denegado. Solo administradores pueden gestionar mascotas.', 'error');
        return;
    }

    const modalTitle = document.getElementById('dog-edit-modal-title');
    const inputId = document.getElementById('dog-edit-id');
    const inputName = document.getElementById('dog-edit-name');
    const inputAge = document.getElementById('dog-edit-age');
    const selectSize = document.getElementById('dog-edit-size');
    const selectGender = document.getElementById('dog-edit-gender');
    const selectStatus = document.getElementById('dog-edit-status');
    const inputHealth = document.getElementById('dog-edit-health');
    const inputStory = document.getElementById('dog-edit-story');
    const inputDesc = document.getElementById('dog-edit-desc');
    const inputImgUrl = document.getElementById('dog-edit-image-url');
    const selectSpecies = document.getElementById('dog-edit-species');
    const fileInput = document.getElementById('dog-edit-file-input');

    if (fileInput) fileInput.value = '';

    if (dogId) {
        const dog = allDogsList.find(d => String(d.id) === String(dogId));
        if (dog) {
            if (modalTitle) modalTitle.innerText = `Editar Ficha de ${dog.name}`;
            if (inputId) inputId.value = dog.id;
            if (inputName) inputName.value = dog.name || '';
            if (selectSpecies) selectSpecies.value = (dog.species || (String(dog.id).startsWith('cat') ? 'gato' : 'perro')).toLowerCase();
            if (inputAge) inputAge.value = dog.age || '';
            if (selectSize) selectSize.value = dog.size || 'Mediano';
            if (selectGender) selectGender.value = dog.genderType || 'macho';
            if (selectStatus) selectStatus.value = dog.status || 'Disponible';
            if (inputHealth) inputHealth.value = dog.health || '';
            if (inputStory) inputStory.value = dog.story || '';
            if (inputDesc) inputDesc.value = dog.description || '';
            if (inputImgUrl) inputImgUrl.value = dog.image || '';
        }
    } else {
        if (modalTitle) modalTitle.innerText = "Agregar Nueva Mascota en Adopción";
        if (inputId) inputId.value = "";
        if (inputName) inputName.value = "";
        if (selectSpecies) selectSpecies.value = "perro";
        if (inputAge) inputAge.value = "";
        if (inputHealth) inputHealth.value = "Vacunado/a, castrado/a y desparasitado/a";
        if (inputStory) inputStory.value = "";
        if (inputDesc) inputDesc.value = "";
        if (inputImgUrl) inputImgUrl.value = "";
    }

    openModal('dog-edit-modal');
}
window.openDogEditModal = openDogEditModal;

async function handleDogFormSubmit(event) {
    event.preventDefault();
    if (!currentUser || !currentUser.isAdmin) return;

    const dogId = document.getElementById('dog-edit-id').value;
    const name = document.getElementById('dog-edit-name').value.trim();
    const species = (document.getElementById('dog-edit-species') ? document.getElementById('dog-edit-species').value : 'perro').toLowerCase();
    const age = document.getElementById('dog-edit-age').value.trim();
    const size = document.getElementById('dog-edit-size').value;
    const genderType = document.getElementById('dog-edit-gender').value;
    const status = document.getElementById('dog-edit-status').value;
    const health = document.getElementById('dog-edit-health').value.trim();
    const story = document.getElementById('dog-edit-story').value.trim();
    const description = document.getElementById('dog-edit-desc').value.trim();
    let imageUrl = document.getElementById('dog-edit-image-url').value.trim();

    const fileInput = document.getElementById('dog-edit-file-input');
    const file = fileInput && fileInput.files ? fileInput.files[0] : null;

    if (file) {
        if (window.showUploadProgress) {
            window.showUploadProgress('Optimizando y Subiendo Foto', `Comprimiendo y subiendo foto de ${name}...`, 40);
        }
        try {
            const uploaded = await uploadImageToCloudinary(file, { maxDim: 1100, deliveryWidth: 900 });
            imageUrl = uploaded.url;
            if (window.showUploadProgress) {
                window.showUploadProgress('Guardando en la Nube', 'Sincronizando ficha en Firestore...', 80);
            }
        } catch (err) {
            if (window.hideUploadProgress) window.hideUploadProgress();
            showToast(`No se pudo subir la foto a Cloudinary: ${err.message}`, 'error');
            return;
        }
    } else if (window.showUploadProgress) {
        window.showUploadProgress('Guardando Ficha', 'Sincronizando cambios en la nube...', 60);
    }

    const existingDog = allDogsList.find(d => String(d.id) === String(dogId));
    let imagesList = (existingDog && existingDog.images) ? [...existingDog.images] : [];
    if (imageUrl) {
        const cleanUrl = _optImg(imageUrl, 900);
        imagesList = [cleanUrl, ...imagesList.filter(u => u !== cleanUrl)];
        imageUrl = cleanUrl;
    }
    if (imagesList.length === 0) {
        imagesList = ['assets/img/cropped_circle_image.png'];
    }

    const dogData = {
        id: dogId || (species === 'gato' ? 'cat_' : 'dog_') + Date.now(),
        name,
        species,
        age,
        size,
        genderType,
        genderSymbol: genderType === 'macho' ? '♂' : '♀',
        status,
        health,
        story,
        description,
        image: imageUrl || imagesList[0],
        images: imagesList,
        deleted: false,
        updatedAt: Date.now()
    };

    try {
        if (typeof ensureFirestore === 'function') await ensureFirestore();
        if (typeof firebase !== 'undefined' && isFirebaseConfigured && db) {
            await db.collection('adoptions').doc(dogData.id).set(dogData);
        }
        const idx = allDogsList.findIndex(d => String(d.id) === String(dogData.id));
        if (idx > -1) allDogsList[idx] = dogData;
        else allDogsList.unshift(dogData);

        if (window.firestoreCache) window.firestoreCache.invalidate('adoptions_v2');
        saveLocalDogs(allDogsList);
        if (window.showUploadProgress) {
            window.showUploadProgress('Finalizado', '¡Mascota guardada con éxito!', 100);
            setTimeout(window.hideUploadProgress, 450);
        }
        closeModal('dog-edit-modal');
        applyCurrentDogFilters();
        showToast(`¡Ficha de ${dogData.name} guardada en la nube!`, 'success');
    } catch (err) {
        if (window.hideUploadProgress) window.hideUploadProgress();
        showToast(`Error al guardar en Firestore: ${err.message}`, 'error');
    }
}
window.handleDogFormSubmit = handleDogFormSubmit;

async function deleteDog(dogId) {
    if (!currentUser || !currentUser.isAdmin) return;
    if (!confirm('¿Estás seguro/a de eliminar esta mascota del catálogo de adopciones?')) return;

    const idStr = String(dogId);
    try {
        if (typeof ensureFirestore === 'function') await ensureFirestore();
        if (typeof firebase !== 'undefined' && isFirebaseConfigured && db) {
            if (INITIAL_DOG_IDS.has(idStr)) {
                await db.collection('adoptions').doc(idStr).set({ deleted: true, updatedAt: Date.now() }, { merge: true });
            } else {
                await db.collection('adoptions').doc(idStr).delete();
            }
        }
        allDogsList = allDogsList.filter(d => String(d.id) !== idStr);
        if (window.firestoreCache) window.firestoreCache.invalidate('adoptions_v2');
        saveLocalDogs(allDogsList);
        applyCurrentDogFilters();
        showToast('Mascota eliminada del catálogo.', 'info');
    } catch (err) {
        showToast(`Error al eliminar en Firestore: ${err.message}`, 'error');
    }
}
window.deleteDog = deleteDog;
