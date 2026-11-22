const htmlEl = document.documentElement;
const themeToggle = document.getElementById('theme-toggle');

function applyTheme(theme) {
    htmlEl.setAttribute('data-theme', theme);
    localStorage.setItem('fcp-theme', theme);
}

(function () {
    const saved = localStorage.getItem('fcp-theme');
    if (saved === 'light' || saved === 'dark') {
        htmlEl.setAttribute('data-theme', saved);
    }
})();

if (themeToggle) {
    themeToggle.addEventListener('click', () => {
        const current = htmlEl.getAttribute('data-theme') || 'dark';
        applyTheme(current === 'dark' ? 'light' : 'dark');
    });
}

const header = document.getElementById('site-header');
window.addEventListener('scroll', () => {
    if (header) header.classList.toggle('scrolled', window.scrollY > 20);
}, { passive: true });

const btt = document.getElementById('back-to-top');
if (btt) {
    window.addEventListener('scroll', () => btt.classList.toggle('visible', window.scrollY > 400), { passive: true });
    btt.addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));
}

const toggle = document.getElementById('mobile-toggle');
const nav    = document.getElementById('main-nav');
if (toggle && nav) {
    toggle.setAttribute('aria-expanded', nav.classList.contains('open') ? 'true' : 'false');
    toggle.addEventListener('click', () => {
        nav.classList.toggle('open');
        toggle.setAttribute('aria-expanded', nav.classList.contains('open'));
    });
    document.addEventListener('click', e => {
        if (header && !header.contains(e.target)) {
            nav.classList.remove('open');
            toggle.setAttribute('aria-expanded', 'false');
        }
    });
}

document.querySelectorAll('.tab-btn').forEach(btn => {
    btn.addEventListener('click', () => {
        const group = btn.closest('.formats-section') || document;
        group.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
        group.querySelectorAll('.tab-content').forEach(c => c.classList.remove('active'));
        btn.classList.add('active');
        const target = document.getElementById(btn.dataset.tab);
        if (target) target.classList.add('active');
    });
});

document.querySelectorAll('.copy-btn').forEach(btn => {
    btn.addEventListener('click', () => {
        const block = btn.closest('.code-block');
        const code  = block ? block.querySelector('code')?.textContent : '';
        if (code) {
            navigator.clipboard.writeText(code).then(() => {
                btn.textContent = 'Copied!';
                btn.classList.add('copied');
                setTimeout(() => { btn.textContent = 'Copy'; btn.classList.remove('copied'); }, 2000);
            });
        }
    });
});

const docHeadings = document.querySelectorAll('.docs-content h2[id], .docs-content h3[id]');
const docLinks    = document.querySelectorAll('.docs-nav a');
if (docHeadings.length && docLinks.length) {
    const observer = new IntersectionObserver(entries => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                docLinks.forEach(l => l.classList.remove('active'));
                const link = document.querySelector(`.docs-nav a[href="#${entry.target.id}"]`);
                if (link) link.classList.add('active');
            }
        });
    }, { rootMargin: '-20% 0px -70% 0px' });
    docHeadings.forEach(h => observer.observe(h));
}

const modal        = document.getElementById('donation-modal');
const modalClose   = document.getElementById('modal-close');
const modalSkip    = document.getElementById('modal-skip');
const modalAgain   = document.getElementById('modal-redownload');
let lastDownloadTrigger = null;

function setBackgroundInert(isInert) {
    Array.from(document.body.children).forEach(el => {
        if (el === modal || el.tagName === 'SCRIPT') return;
        if (isInert) el.setAttribute('inert', '');
        else el.removeAttribute('inert');
    });
}

function openModal(href, trigger) {
    if (!modal) return;
    lastDownloadTrigger = trigger || null;
    if (modalAgain) {
        if (href) {
            modalAgain.href = href;
            modalAgain.hidden = false;
        } else {
            modalAgain.hidden = true;
        }
    }
    modal.classList.add('open');
    modal.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
    setBackgroundInert(true);
    // Wait for the overlay's visibility to apply before moving focus.
    setTimeout(() => {
        if (modalClose && modal.classList.contains('open')) modalClose.focus();
    }, 0);
}

function closeModal() {
    if (!modal) return;
    modal.classList.remove('open');
    modal.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
    setBackgroundInert(false);
    if (lastDownloadTrigger) {
        lastDownloadTrigger.focus();
        lastDownloadTrigger = null;
    }
}

document.querySelectorAll('.download-trigger').forEach(btn => {
    btn.addEventListener('click', e => {
        // Let modified clicks open the asset in a new tab instead of showing the prompt.
        if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;

        const href = btn.getAttribute('href');
        if (!href || href === '#') {
            e.preventDefault();
            return;
        }

        // The anchor's default action starts the download; no synthetic click needed.
        openModal(href, btn);
    });
});

if (modalClose) modalClose.addEventListener('click', closeModal);
if (modalSkip)  modalSkip.addEventListener('click',  closeModal);

if (modal) {
    modal.addEventListener('click', e => {
        if (e.target === modal) closeModal();
    });

    document.addEventListener('keydown', e => {
        if (e.key === 'Escape' && modal.classList.contains('open')) closeModal();
    });

    // Fallback focus trap for browsers without inert support.
    modal.addEventListener('keydown', e => {
        if (e.key !== 'Tab') return;
        const focusables = Array.from(
            modal.querySelectorAll('a[href], button:not([disabled])')
        ).filter(el => !el.hidden);
        if (!focusables.length) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (e.shiftKey && document.activeElement === first) {
            e.preventDefault();
            last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
            e.preventDefault();
            first.focus();
        }
    });
}

const kofiBtn = document.getElementById('modal-kofi-btn');
if (kofiBtn) {
    kofiBtn.addEventListener('click', (e) => {
        e.preventDefault();
        window.open(kofiBtn.href, '_blank', 'noopener');
        closeModal();
    });
}

const githubModalBtn = document.getElementById('modal-github-btn');
if (githubModalBtn) {
    githubModalBtn.addEventListener('click', (e) => {
        e.preventDefault();
        window.open(githubModalBtn.href, '_blank', 'noopener');
        closeModal();
    });
}

function animateCount(el, from, target, duration) {
    const startTime = performance.now();
    function step(now) {
        const progress = Math.min((now - startTime) / duration, 1);
        const eased = 1 - Math.pow(1 - progress, 3);
        el.textContent = Math.round(from + (target - from) * eased).toLocaleString('en-US');
        if (progress < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
}

const countEls = document.querySelectorAll('#dl-count');
if (countEls.length) {
    const CACHE_KEY = 'fcp-download-total';
    const CACHE_TTL = 60 * 60 * 1000;

    const showCount = total => {
        countEls.forEach(el => {
            if (el.dataset.counted === 'true') return;
            const from = parseInt(el.textContent.replace(/[^\d]/g, ''), 10) || 0;

            if (!('IntersectionObserver' in window)) {
                el.dataset.counted = 'true';
                el.textContent = total.toLocaleString('en-US');
                return;
            }

            const observer = new IntersectionObserver(entries => {
                if (!entries[0].isIntersecting) return;
                observer.disconnect();
                el.dataset.counted = 'true';
                animateCount(el, from, total, 900);
            }, { threshold: 0.5 });
            observer.observe(el);
        });
    };

    let cachedTotal = 0;
    try {
        const cached = JSON.parse(sessionStorage.getItem(CACHE_KEY) || 'null');
        if (cached && cached.total > 0 && Date.now() - cached.ts < CACHE_TTL) {
            cachedTotal = cached.total;
        }
    } catch (e) {
        // Storage can be unavailable in private modes; fall through to the API.
    }

    if (cachedTotal > 0) {
        showCount(cachedTotal);
    } else {
        fetch('https://api.github.com/repos/Hyacinthe-primus/File-Converter-Pro/releases?per_page=100', {
            headers: { 'Accept': 'application/vnd.github+json' }
        })
        .then(r => (r.ok ? r.json() : null))
        .then(releases => {
            if (!Array.isArray(releases)) return;
            const total = releases.reduce((sum, release) => {
                return sum + (release.assets || []).reduce((s, a) => s + (a.download_count || 0), 0);
            }, 0);
            if (total <= 0) return;
            try {
                sessionStorage.setItem(CACHE_KEY, JSON.stringify({ total, ts: Date.now() }));
            } catch (e) {
                // Caching is optional.
            }
            showCount(total);
        })
        .catch(() => {
            // Keep the static fallback already present in the markup.
        });
    }
}

const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
const autoplayVideos = document.querySelectorAll('video[data-autoplay]');
if (autoplayVideos.length) {
    const syncVideoPlayback = () => {
        autoplayVideos.forEach(video => {
            if (reduceMotion.matches) video.pause();
            else video.play().catch(() => {});
        });
    };
    syncVideoPlayback();
    if (reduceMotion.addEventListener) reduceMotion.addEventListener('change', syncVideoPlayback);
    else if (reduceMotion.addListener) reduceMotion.addListener(syncVideoPlayback);
}
