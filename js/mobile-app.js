// ═══════════════════════════════════════════════════════════════════
// mobile-app.js — Lógica y Funcionalidades para Páginas Móviles (m_*.html)
// Asociación Civil Amigos de los Animales No Humanos - Gálvez
// ═══════════════════════════════════════════════════════════════════

document.addEventListener('DOMContentLoaded', () => {
    initMobileApp();
});

function initMobileApp() {
    setupMobileDrawer();
    setupFloatingDockScrollBehavior();
    setupAdminMobileCompatibility();
}

// Drawer Menú Lateral
window.toggleMobileDrawer = function(forceOpen) {
    const drawer = document.getElementById('m-drawer');
    const overlay = document.getElementById('m-overlay');
    if (!drawer || !overlay) return;

    const isOpen = drawer.classList.contains('open');
    if (forceOpen === true || (!isOpen && forceOpen !== false)) {
        drawer.classList.add('open');
        overlay.classList.add('open');
        document.body.style.overflow = 'hidden';
    } else {
        drawer.classList.remove('open');
        overlay.classList.remove('open');
        document.body.style.overflow = '';
    }
};

function setupMobileDrawer() {
    const overlay = document.getElementById('m-overlay');
    if (overlay) {
        overlay.addEventListener('click', () => {
            toggleMobileDrawer(false);
        });
    }

    // Cerrar drawer al hacer clic en cualquier enlace principal O subsección
    const drawerLinks = document.querySelectorAll('.m-drawer-link, .m-drawer-sublink');
    drawerLinks.forEach(link => {
        link.addEventListener('click', () => {
            toggleMobileDrawer(false);
        });
    });

    // Cerrar con tecla Escape
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
            const drawer = document.getElementById('m-drawer');
            if (drawer && drawer.classList.contains('open')) {
                toggleMobileDrawer(false);
            }
        }
    });
}

// Destacar la subsección activa en el dock flotante y suavizar superposición al scrollear
function setupFloatingDockScrollBehavior() {
    const dockButtons = document.querySelectorAll('.m-subnav-circle-btn[href^="#"]');
    if (!dockButtons.length) return;

    const targets = Array.from(dockButtons)
        .map(btn => {
            const id = btn.getAttribute('href').slice(1);
            const el = document.getElementById(id);
            return el ? { btn, el } : null;
        })
        .filter(Boolean);

    if (!targets.length || typeof IntersectionObserver === 'undefined') return;

    const obs = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                dockButtons.forEach(b => b.classList.remove('active'));
                const match = targets.find(t => t.el === entry.target);
                if (match) match.btn.classList.add('active');
            }
        });
    }, { rootMargin: '-25% 0px -60% 0px', threshold: 0 });

    targets.forEach(t => obs.observe(t.el));
}

// Compatibilidad con la barra de administración en móvil
function setupAdminMobileCompatibility() {
    const checkAdmin = () => {
        const topbar = document.getElementById('reserva-admin-topbar');
        const mHeader = document.querySelector('.m-header');
        if (topbar && mHeader) {
            mHeader.style.top = '42px';
        } else if (mHeader) {
            mHeader.style.top = '0px';
        }
    };
    checkAdmin();
    setTimeout(checkAdmin, 400);
}
