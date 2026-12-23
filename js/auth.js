/* ==========================================================================
   ASOCIACIÓN CIVIL AMIGOS DE LOS ANIMALES - AUTHENTICATION & PROFILE MODULE
   Solo inicio de sesión oficial con Google (Firebase Auth bajo demanda)
   ========================================================================== */

let currentUser = null;
let _firebaseAuthBound = false;
let _lastNotifiedAuthKey = null;

const GOOGLE_SVG_ICON = `<svg class="brand-svg-icon" viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" style="flex-shrink:0;"><path fill="#EA4335" d="M12 5.04c1.94 0 3.51.68 4.75 1.81l3.48-3.48C18.08 1.38 15.27 0 12 0 7.31 0 3.25 2.69 1.28 6.6l4.08 3.16C6.34 6.95 8.95 5.04 12 5.04z"/><path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58l3.73 2.9c2.18-2.01 3.69-4.97 3.69-8.72z"/><path fill="#FBBC05" d="M5.36 14.24A7.12 7.12 0 0 1 4.98 12c0-.78.14-1.54.38-2.24L1.28 6.6A11.96 11.96 0 0 0 0 12c0 1.94.46 3.77 1.28 5.4l4.08-3.16z"/><path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.73-2.9c-1.08.72-2.45 1.16-4.2 1.16-3.05 0-5.66-1.91-6.64-4.63L1.28 17.4C3.25 21.31 7.31 24 12 24z"/></svg>`;

document.addEventListener('DOMContentLoaded', () => {
    ensureAuthModalsExist();
    initAuth();
});

function ensureAuthModalsExist() {
    let loginOverlay = document.getElementById('login-modal');
    if (!loginOverlay) {
        loginOverlay = document.createElement('div');
        loginOverlay.className = 'modal-overlay';
        loginOverlay.id = 'login-modal';
        document.body.appendChild(loginOverlay);
    }
    loginOverlay.innerHTML = `
        <div class="modal-container" style="max-width: 460px;">
            <button class="modal-close-btn" onclick="closeModal('login-modal')" aria-label="Cerrar"><i class="fas fa-times"></i></button>
            <div style="text-align: center; margin-bottom: 22px;">
                <img src="assets/img/cropped_circle_image.png" alt="Logo Asociación Civil" class="logo-img-circle" width="68" height="68" loading="lazy" decoding="async" style="width:68px; height:68px; margin: 0 auto 12px auto;">
                <h2 style="color: var(--primary); font-size: 1.4rem; margin-bottom: 6px;">Acceso de Usuarios y Administración</h2>
                <p style="color: var(--text-muted); font-size: 0.88rem; line-height: 1.45; margin: 0;">Iniciá sesión con tu cuenta de Google (Gmail) para participar en el foro comunitario o gestionar contenido si sos administrador autorizado.</p>
            </div>

            <div style="display: flex; flex-direction: column; gap: 12px; margin-bottom: 18px;">
                <button type="button" id="google-login-btn" class="btn" onclick="loginWithGoogle()" style="width: 100%; background: #ffffff; color: #303333; border: 1px solid var(--border-color); box-shadow: var(--shadow-sm); padding: 13px 16px; font-weight: 700; display: flex; align-items: center; justify-content: center; gap: 10px; font-size: 0.95rem; border-radius: var(--radius-sm); cursor: pointer;">
                    ${GOOGLE_SVG_ICON} Iniciar Sesión con Google (Gmail)
                </button>
            </div>

            <div style="background: var(--primary-light); color: var(--primary); padding: 10px 14px; border-radius: var(--radius-sm); font-size: 0.82rem; text-align: center; line-height: 1.45;">
                <i class="fas fa-shield-alt"></i> Los permisos de administración se habilitan automáticamente únicamente para los correos oficiales autorizados.
            </div>
        </div>
    `;

    if (!document.getElementById('profile-modal')) {
        const profileOverlay = document.createElement('div');
        profileOverlay.className = 'modal-overlay';
        profileOverlay.id = 'profile-modal';
        profileOverlay.innerHTML = `
            <div class="modal-container" style="max-width: 520px;">
                <button class="modal-close-btn" onclick="closeModal('profile-modal')" aria-label="Cerrar"><i class="fas fa-times"></i></button>
                <div style="text-align: center; margin-bottom: 20px;">
                    <div style="width: 80px; height: 80px; border-radius: 50%; overflow: hidden; margin: 0 auto 12px auto; border: 3px solid var(--primary); background: var(--primary-light); display: flex; align-items: center; justify-content: center;">
                        <img id="profile-avatar-img" alt="Avatar" style="width: 100%; height: 100%; object-fit: cover; display: none;">
                    </div>
                    <h2>Mi Perfil en la Asociación</h2>
                    <p id="profile-email-text" style="color: var(--text-muted); font-size: 0.88rem;"></p>
                </div>

                <form onsubmit="saveProfileSettings(event)">
                    <div class="form-group">
                        <label class="form-label">Nombre o Apodo Público:</label>
                        <input type="text" id="profile-display-name" class="form-control" placeholder="Ej: María Fernández" required minlength="2" maxlength="50">
                    </div>
                    <div class="form-group">
                        <label class="form-label">Teléfono de contacto por defecto (Opcional):</label>
                        <input type="tel" id="profile-phone-input" class="form-control" placeholder="Ej: 3404-556677">
                    </div>
                    <button type="submit" class="btn btn-primary" style="width: 100%;">
                        <i class="fas fa-save"></i> Guardar Cambios del Perfil
                    </button>
                </form>
            </div>
        `;
        document.body.appendChild(profileOverlay);
    }
}

function getAuthStateKey() {
    if (!currentUser) return 'guest';
    return `${currentUser.uid}|${currentUser.isAdmin ? '1' : '0'}|${currentUser.name || ''}`;
}

function initAuth() {
    checkAuthState();

    // Purgar cualquier sesión antigua de "Admin Momentáneo" o "Google Demo" que haya quedado guardada
    if (currentUser && (currentUser.provider === 'Admin Momentáneo' || currentUser.provider === 'Google Demo')) {
        currentUser = null;
        localStorage.removeItem('reserva_user_profile');
    }

    _lastNotifiedAuthKey = getAuthStateKey();
    updateAuthUI();
    if (typeof initAdminTopbar === 'function') initAdminTopbar();

    // Solo cargar Firebase Auth en segundo plano si ya existe una sesión guardada (ahorra ~166 KB a visitantes públicos)
    if (currentUser && typeof ensureFirebaseAuth === 'function') {
        ensureFirebaseAuth();
    } else if (typeof auth !== 'undefined' && auth) {
        bindFirebaseAuthListener();
    }
}

function bindFirebaseAuthListener() {
    if (_firebaseAuthBound || !auth) return;
    _firebaseAuthBound = true;

    auth.onAuthStateChanged((user) => {
        if (user) {
            const customProfile = getCustomProfile(user.uid);
            const isAdmin = typeof isAdminEmail === 'function' ? isAdminEmail(user.email) : false;
            currentUser = {
                uid: user.uid,
                name: customProfile.displayName || user.displayName || 'Vecino/a de Gálvez',
                originalName: user.displayName || 'Usuario Google',
                email: user.email || '',
                photo: user.photoURL || '',
                phone: customProfile.phone || '',
                provider: 'Google',
                isAdmin: isAdmin,
                role: isAdmin ? 'Administrador Reserva' : 'Vecino Verificado'
            };
            localStorage.setItem('reserva_user_profile', JSON.stringify(currentUser));
        } else {
            currentUser = null;
            localStorage.removeItem('reserva_user_profile');
        }
        updateAuthUI();
        notifyPageModulesIfChanged();
    });
}
window.bindFirebaseAuthListener = bindFirebaseAuthListener;

function checkAuthState() {
    const savedUser = localStorage.getItem('reserva_user_profile');
    if (savedUser) {
        try {
            currentUser = JSON.parse(savedUser);
        } catch (e) {
            currentUser = null;
        }
    }
}

function getCustomProfile(uid) {
    const saved = localStorage.getItem(`reserva_profile_${uid}`);
    if (saved) {
        try { return JSON.parse(saved); } catch (e) {}
    }
    return {};
}

function saveCustomProfile(uid, profileData) {
    localStorage.setItem(`reserva_profile_${uid}`, JSON.stringify(profileData));
}

function notifyPageModulesIfChanged(force = false) {
    const nextKey = getAuthStateKey();
    if (!force && nextKey === _lastNotifiedAuthKey) {
        if (typeof initAdminTopbar === 'function') initAdminTopbar();
        return;
    }
    _lastNotifiedAuthKey = nextKey;
    notifyPageModules();
}

function notifyPageModules() {
    if (typeof initAdminTopbar === 'function') initAdminTopbar();
    if (typeof renderDogsCatalog === 'function' && typeof allDogsList !== 'undefined' && allDogsList.length > 0) renderDogsCatalog(allDogsList);
    if (typeof renderRefugioNeeds === 'function' && typeof refugioNeedsList !== 'undefined' && refugioNeedsList.length > 0) renderRefugioNeeds(refugioNeedsList);
    if (typeof renderForum === 'function' && typeof currentThreadsList !== 'undefined' && currentThreadsList.length > 0) renderForum(currentThreadsList);
    if (typeof renderFinalFelizList === 'function') renderFinalFelizList();
    if (typeof renderCollageGrid === 'function') renderCollageGrid();
    if (typeof renderHistoriasList === 'function') renderHistoriasList();
}

function openAdminAccessModal() {
    if (typeof ensureFirebaseAuth === 'function') ensureFirebaseAuth();
    openModal('login-modal');
}
window.openAdminAccessModal = openAdminAccessModal;

/* Google (Gmail) Login oficial */
async function loginWithGoogle() {
    const btn = document.getElementById('google-login-btn');
    try {
        if (!auth && typeof ensureFirebaseAuth === 'function') {
            if (btn) {
                btn.disabled = true;
                btn.innerHTML = `<i class="fas fa-spinner fa-spin"></i> Conectando con Google...`;
            }
            await ensureFirebaseAuth();
            if (btn) {
                btn.disabled = false;
                btn.innerHTML = `${GOOGLE_SVG_ICON} Iniciar Sesión con Google (Gmail)`;
            }
        }

        if (typeof firebase === 'undefined' || !isFirebaseConfigured || !auth) {
            if (typeof showToast === 'function') {
                showToast('No se pudo conectar con el servicio de autenticación de Google. Verificá tu conexión.', 'error');
            }
            return;
        }

        const provider = new firebase.auth.GoogleAuthProvider();
        const result = await auth.signInWithPopup(provider);
        const user = result.user;
        const customProfile = getCustomProfile(user.uid);
        const isAdmin = typeof isAdminEmail === 'function' ? isAdminEmail(user.email) : false;

        currentUser = {
            uid: user.uid,
            name: customProfile.displayName || user.displayName || 'Vecino/a de Gálvez',
            originalName: user.displayName || 'Usuario Google',
            email: user.email || '',
            photo: user.photoURL || '',
            phone: customProfile.phone || '',
            provider: 'Google',
            isAdmin: isAdmin,
            role: isAdmin ? 'Administrador Reserva' : 'Vecino Verificado'
        };
        localStorage.setItem('reserva_user_profile', JSON.stringify(currentUser));
        updateAuthUI();
        closeModal('login-modal');
        notifyPageModulesIfChanged(true);
        if (typeof showToast === 'function') {
            showToast(`¡Bienvenido/a ${currentUser.name}!`, 'success');
        }
    } catch (error) {
        if (btn) {
            btn.disabled = false;
            btn.innerHTML = `${GOOGLE_SVG_ICON} Iniciar Sesión con Google (Gmail)`;
        }
        if (error && error.code === 'auth/popup-closed-by-user') return;
        if (typeof showToast === 'function') {
            showToast(`Error al iniciar sesión con Google: ${error.message || 'Intentá nuevamente'}`, 'error');
        }
    }
}
window.loginWithGoogle = loginWithGoogle;

async function logout() {
    try {
        if (!auth && typeof ensureFirebaseAuth === 'function') {
            await ensureFirebaseAuth();
        }
        if (typeof firebase !== 'undefined' && isFirebaseConfigured && auth) {
            await auth.signOut();
        }
    } catch (e) {}

    currentUser = null;
    localStorage.removeItem('reserva_user_profile');
    const topbar = document.getElementById('reserva-admin-topbar');
    if (topbar) topbar.remove();
    document.body.classList.remove('has-admin-topbar');
    updateAuthUI();
    notifyPageModulesIfChanged(true);
    if (typeof showToast === 'function') {
        showToast('Sesión cerrada correctamente.', 'info');
    }
}
window.logout = logout;

/* User Profile Management Modal */
function openProfileModal() {
    if (!currentUser) {
        openModal('login-modal');
        return;
    }

    const nameInput = document.getElementById('profile-display-name');
    const emailEl = document.getElementById('profile-email-text');
    const phoneInput = document.getElementById('profile-phone-input');
    const avatarImg = document.getElementById('profile-avatar-img');

    if (nameInput) nameInput.value = currentUser.name || '';
    if (emailEl) emailEl.innerText = `Google (Gmail) • ${currentUser.email || 'Cuenta Verificada'} ${currentUser.isAdmin ? '👑 ADMIN' : ''}`;
    if (phoneInput) phoneInput.value = currentUser.phone || '';
    if (avatarImg) {
        if (currentUser.photo) {
            avatarImg.src = currentUser.photo;
            avatarImg.style.display = 'block';
        } else {
            avatarImg.removeAttribute('src');
            avatarImg.style.display = 'none';
        }
    }

    openModal('profile-modal');
}
window.openProfileModal = openProfileModal;

function saveProfileSettings(event) {
    if (event) event.preventDefault();
    if (!currentUser) return;

    const newDisplayName = document.getElementById('profile-display-name').value.trim();
    const newPhone = document.getElementById('profile-phone-input').value.trim();

    if (!newDisplayName) {
        showToast('Por favor ingresa tu nombre visible.', 'error');
        return;
    }

    currentUser.name = newDisplayName;
    currentUser.phone = newPhone;

    localStorage.setItem('reserva_user_profile', JSON.stringify(currentUser));
    saveCustomProfile(currentUser.uid, { displayName: newDisplayName, phone: newPhone });

    updateAuthUI();
    closeModal('profile-modal');
    notifyPageModulesIfChanged(true);
    showToast('¡Perfil actualizado con éxito!', 'success');
}
window.saveProfileSettings = saveProfileSettings;

function updateAuthUI() {
    const authStatusContainers = document.querySelectorAll('.auth-status-container');

    authStatusContainers.forEach(container => {
        if (currentUser) {
            const safeName = typeof escapeHTML === 'function' ? escapeHTML(currentUser.name) : currentUser.name;
            container.innerHTML = `
                <div style="display: flex; align-items: center; gap: 8px;">
                    <div class="avatar" onclick="openProfileModal()" style="width:34px; height:34px; cursor:pointer;" title="Configurar Mi Perfil">
                        ${currentUser.photo ? `<img src="${currentUser.photo}" alt="${safeName}" style="width:100%; height:100%; border-radius:50%;">` : safeName.charAt(0)}
                    </div>
                    <span onclick="openProfileModal()" style="font-weight:600; font-size:0.86rem; cursor:pointer; max-width:120px; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; color: var(--text-main);" title="Configurar Mi Perfil">
                        ${safeName} ${currentUser.isAdmin ? '<i class="fas fa-crown" style="color:#e9c46a;"></i>' : ''}
                    </span>
                    <button class="btn btn-sm btn-outline" onclick="logout()" title="Cerrar Sesión" style="padding:4px 8px; font-size:0.78rem; color:#c62828;">
                        <i class="fas fa-sign-out-alt"></i>
                    </button>
                </div>
            `;
        } else {
            container.innerHTML = `
                <button class="btn btn-primary btn-sm" onclick="openModal('login-modal')" style="font-size:0.85rem; padding: 7px 14px; display: inline-flex; align-items: center; gap: 7px;">
                    ${GOOGLE_SVG_ICON} Acceso Usuario / Comunidad
                </button>
            `;
        }
    });

    const footerAdminSlots = document.querySelectorAll('.footer-admin-slot');
    footerAdminSlots.forEach(slot => {
        if (currentUser && currentUser.isAdmin) {
            const safeName = typeof escapeHTML === 'function' ? escapeHTML(currentUser.name) : currentUser.name;
            slot.innerHTML = `
                <span style="display: inline-flex; align-items: center; gap: 8px; font-size: 0.8rem; color: #8FA58A;">
                    <i class="fas fa-user-shield"></i> Admin: ${safeName}
                    <a href="#" onclick="logout(); return false;" style="color: #e57373; margin-left: 6px; text-decoration: underline;">(Salir)</a>
                </span>
            `;
        } else {
            slot.innerHTML = `
                <a href="#" onclick="openModal('login-modal'); return false;" class="footer-admin-link" style="color: #8FA58A; font-size: 0.8rem; text-decoration: none; display: inline-flex; align-items: center; gap: 6px;">
                    <i class="fas fa-lock"></i> Acceso Exclusivo Administración
                </a>
            `;
        }
    });
}
