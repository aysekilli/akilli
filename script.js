(() => {
  const langToggle = document.getElementById('langToggle');
  const menuToggle = document.getElementById('menuToggle');
  const mobileDrawer = document.getElementById('mobileDrawer');
  const copyEmailBtn = document.getElementById('copyEmailBtn');
  const filterButtons = Array.from(document.querySelectorAll('.filter-btn'));
  const projectRows = Array.from(document.querySelectorAll('.project-row'));
  const navLinks = Array.from(document.querySelectorAll('.nav-links a'));
  const trackedSections = Array.from(document.querySelectorAll('main section[id]'));

  let currentLang = localStorage.getItem('akilli_lang') === 'en' ? 'en' : 'tr';

  function applyLanguage(lang) {
    currentLang = lang;
    localStorage.setItem('akilli_lang', lang);
    document.documentElement.lang = lang;
    if (langToggle) {
      langToggle.textContent = lang === 'tr' ? 'EN' : 'TR';
    }
    document.querySelectorAll('[data-tr][data-en]').forEach((el) => {
      const val = el.dataset[lang];
      if (!val) return;
      if (val.includes('<')) {
        el.innerHTML = val;
      } else {
        el.textContent = val;
      }
    });
  }

  applyLanguage(currentLang);

  if (langToggle) {
    langToggle.addEventListener('click', () => {
      applyLanguage(currentLang === 'tr' ? 'en' : 'tr');
    });
  }

  // Mobile menu drawer
  function setDrawerOpen(open) {
    if (!menuToggle || !mobileDrawer) return;
    menuToggle.setAttribute('aria-expanded', String(open));
    if (open) {
      mobileDrawer.removeAttribute('hidden');
    } else {
      mobileDrawer.setAttribute('hidden', '');
    }
  }

  if (menuToggle && mobileDrawer) {
    menuToggle.addEventListener('click', () => {
      const isOpen = menuToggle.getAttribute('aria-expanded') === 'true';
      setDrawerOpen(!isOpen);
    });

    mobileDrawer.querySelectorAll('a').forEach((link) => {
      link.addEventListener('click', () => setDrawerOpen(false));
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') setDrawerOpen(false);
    });
  }

  // Project category filter
  filterButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      const filter = btn.dataset.filter || 'all';
      filterButtons.forEach((b) => {
        const active = b === btn;
        b.classList.toggle('active', active);
        b.setAttribute('aria-pressed', String(active));
      });

      projectRows.forEach((row) => {
        const cats = (row.dataset.cat || '').split(/\s+/);
        const match = filter === 'all' || cats.includes(filter);
        row.classList.toggle('is-hidden', !match);
      });
    });
  });

  // Copy email button
  if (copyEmailBtn) {
    copyEmailBtn.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText('kll.aye.07@gmail.com');
        copyEmailBtn.textContent = currentLang === 'tr' ? 'Kopyalandı' : 'Copied';
        setTimeout(() => {
          copyEmailBtn.textContent = currentLang === 'tr' ? 'Kopyala' : 'Copy';
        }, 1800);
      } catch {
        window.location.href = 'mailto:kll.aye.07@gmail.com';
      }
    });
  }

  // Highlight active nav link on scroll
  if ('IntersectionObserver' in window && trackedSections.length > 0) {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          const id = entry.target.getAttribute('id');
          navLinks.forEach((link) => {
            const href = link.getAttribute('href');
            link.classList.toggle('active', href === `#${id}`);
          });
        });
      },
      { rootMargin: '-35% 0px -55% 0px' }
    );
    trackedSections.forEach((sec) => observer.observe(sec));
  }
})();
