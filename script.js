(() => {
  const langToggle = document.getElementById('langToggle');
  const filterButtons = Array.from(document.querySelectorAll('.filter-tab'));
  const projectCards = Array.from(document.querySelectorAll('.project-card'));
  const copyBtns = [
    document.getElementById('copyEmailBtn'),
    document.getElementById('copyEmailBtnFooter'),
  ].filter(Boolean);

  let currentLang = localStorage.getItem('akilli_lang') === 'en' ? 'en' : 'tr';

  function applyLanguage(lang) {
    currentLang = lang;
    localStorage.setItem('akilli_lang', lang);
    document.documentElement.lang = lang;
    if (langToggle) {
      langToggle.textContent = lang === 'tr' ? '[en]' : '[tr]';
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

  filterButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      const filter = btn.dataset.filter || 'all';
      filterButtons.forEach((b) => {
        const active = b === btn;
        b.classList.toggle('active', active);
        b.setAttribute('aria-pressed', String(active));
      });

      projectCards.forEach((card) => {
        const cats = (card.dataset.cat || '').split(/\s+/);
        const match = filter === 'all' || cats.includes(filter);
        card.classList.toggle('is-hidden', !match);
      });
    });
  });

  copyBtns.forEach((btn) => {
    btn.addEventListener('click', async () => {
      const labelEl = btn.querySelector('[data-tr][data-en]') || btn;
      try {
        await navigator.clipboard.writeText('kll.aye.07@gmail.com');
        labelEl.textContent = currentLang === 'tr' ? 'kopyalandı' : 'copied';
        setTimeout(() => {
          labelEl.textContent = currentLang === 'tr' ? 'kopyala' : 'copy';
        }, 1800);
      } catch {
        window.location.href = 'mailto:kll.aye.07@gmail.com';
      }
    });
  });
})();
