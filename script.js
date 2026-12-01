// LSMART language manager. Catalogs contain reviewed static site text only.
(function () {
  'use strict';
  const names = {
    en: 'English', fr: 'Français', es: 'Español', de: 'Deutsch', it: 'Italiano',
    'pt-PT': 'Português (Portugal)', nl: 'Nederlands', 'zh-Hant': '繁體中文',
    ar: 'العربية', tr: 'Türkçe', id: 'Bahasa Indonesia', th: 'ไทย', ko: '한국어', hi: 'हिन्दी', he: 'עברית'
  };
  const pages = ['index', 'about', 'contact', 'privacy', 'terms', 'community-standards', 'delete-account'];
  const catalogs = window.WT_SITE_LOCALES || {};
  const leaf = window.location.pathname.split('/').pop().replace(/\.html$/, '') || 'index';
  const page = pages.includes(leaf) ? leaf : 'index';
  const enBlocks = Array.from(document.querySelectorAll('[data-en]:not([data-fr])'));
  const originalBlocks = enBlocks.map(el => el.innerHTML);
  const select = document.getElementById('lang');
  const year = document.getElementById('year');
  if (year) year.textContent = new Date().getFullYear();

  function canonical(value) {
    const parts = String(value || '').trim().replace(/_/g, '-').toLowerCase().split('-');
    const language = parts[0];
    if (language === 'zh') {
      if (parts.includes('hans')) return null;
      return parts.some(p => ['hant', 'tw', 'hk', 'mo'].includes(p)) ? 'zh-Hant' : null;
    }
    if (language === 'iw') return 'he';
    if (language === 'in') return 'id';
    if (language === 'pt') return 'pt-PT';
    return Object.prototype.hasOwnProperty.call(names, language) ? language : null;
  }
  function complete(code) {
    if (code === 'en' || code === 'fr') return true;
    const catalog = catalogs[code];
    return !!(catalog && catalog.reviewed === true && catalog.pages &&
      pages.every(p => {
        const item = catalog.pages[p];
        return item && typeof item.title === 'string' && item.title.length &&
          item.strings && Array.isArray(item.blocks);
      }));
  }
  const supported = Object.keys(names).filter(complete);
  function usable(value) {
    const code = canonical(value);
    return supported.includes(code) ? code : null;
  }
  function readPreference() {
    try { return localStorage.getItem('lang'); } catch (_) { return null; }
  }
  function storePreference(code) {
    try { localStorage.setItem('lang', code); } catch (_) { /* Storage can be denied. */ }
  }
  function initialLanguage() {
    const explicit = usable(new URL(window.location.href).searchParams.get('lang'));
    if (explicit) return explicit;
    const stored = usable(readPreference());
    if (stored) return stored;
    for (const candidate of (navigator.languages || [navigator.language])) {
      const detected = usable(candidate);
      if (detected) return detected;
    }
    return 'en';
  }
  function relink(code) {
    document.querySelectorAll('a[href]').forEach(anchor => {
      const url = new URL(anchor.getAttribute('href'), window.location.href);
      if (url.origin !== window.location.origin) return;
      // Content routes only. OAuth, deep links, downloads, mail and vendor links stay intact.
      if (!/^\/(?:index|about|contact|privacy|terms|community-standards|delete-account)?(?:\.html)?$/.test(url.pathname) && url.pathname !== '/') return;
      url.searchParams.set('lang', code);
      anchor.setAttribute('href', url.pathname + url.search + url.hash);
    });
  }
  function applyLang(requested) {
    let code = usable(requested) || 'en';
    const candidate = code !== 'en' && code !== 'fr' ? catalogs[code].pages[page] : null;
    // Never show a partly translated legal page.
    if (candidate && (candidate.blocks.length !== enBlocks.length ||
      Array.from(document.querySelectorAll('[data-fr][data-en]')).some(el =>
        typeof candidate.strings[el.getAttribute('data-en')] !== 'string'))) {
      code = 'en';
    }
    const translated = code !== 'en' && code !== 'fr';
    const content = translated ? catalogs[code].pages[page] : null;
    enBlocks.forEach((el, index) => {
      el.innerHTML = content ? content.blocks[index] : originalBlocks[index];
      el.style.display = code === 'fr' ? 'none' : '';
    });
    document.querySelectorAll('[data-fr]:not([data-en])').forEach(el => {
      el.style.display = code === 'fr' ? '' : 'none';
    });
    document.querySelectorAll('[data-fr][data-en]').forEach(el => {
      el.textContent = content ? content.strings[el.getAttribute('data-en')] :
        el.getAttribute(code === 'fr' ? 'data-fr' : 'data-en');
    });
    const title = content ? content.title : document.body.getAttribute('data-title-' + code);
    if (title) document.title = title;
    document.documentElement.lang = code;
    document.documentElement.dir = (code === 'ar' || code === 'he') ? 'rtl' : 'ltr';
    if (select) {
      select.value = code;
      select.setAttribute('aria-label', names[code]);
    }
    storePreference(code);
    relink(code);
    // Retain the selected language on refresh, including after opening from the game.
    try {
      const url = new URL(window.location.href);
      url.searchParams.set('lang', code);
      history.replaceState(history.state, '', url.href);
    } catch (_) { /* File previews or restricted history can be unavailable. */ }
  }
  if (select) {
    select.replaceChildren();
    supported.forEach(code => select.add(new Option(names[code], code)));
    select.addEventListener('change', event => applyLang(event.target.value));
  }
  applyLang(initialLanguage());
})();
