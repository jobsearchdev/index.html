// Сторінка кейсу: case.html?id=<назва>. Дані — cases/<назва>/case.json (редагуються в editor.html → «Кейси»).
(function () {
  const LANG_KEY = 'site-language';
  const UI = {
    uk: { name: 'Євгеній Кофан', back: '← До портфоліо', loading: 'Завантаження…', notFound: 'Кейс не знайдено.', photo: 'Натисніть на фото, щоб збільшити', local: 'Сторінка кейсу не відкривається з файлу на диску: браузер блокує читання даних. Відкрийте її на сайті (після push) або через локальний сервер.' },
    en: { name: 'Evhenii Kofan', back: '← Back to portfolio', loading: 'Loading…', notFound: 'Case not found.', photo: 'Click a photo to enlarge', local: 'The case page cannot be opened from a file on disk: the browser blocks reading the data. Open it on the website (after pushing) or via a local server.' }
  };
  const params = new URLSearchParams(location.search);
  const id = (params.get('id') || '').toLowerCase();
  const preview = params.has('preview') && window.opener && window.opener.CASE_PREVIEW;
  let data = null;
  let lang = 'uk';
  const uploads = (preview && preview.uploads) || {};
  const src = path => uploads[path] || path;

  // Проста розмітка тексту: порожній рядок — новий абзац; рядки «- » — список; «1. » — нумерований список;
  // рядки, що починаються з «|», — таблиця (перший рядок — заголовки); «> » — виділений блок; **жирний**, `код`, [текст](посилання).
  const inline = s => s
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/`([^`]+)`/g, '<code>$1</code>')
    .replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, '<a href="$2" target="_blank" rel="noopener">$1</a>');
  function markup(text) {
    return String(text || '').replace(/\r/g, '').split(/\n\s*\n/).map(block => {
      const lines = block.split('\n').map(l => l.trim()).filter(Boolean);
      if (!lines.length) return '';
      if (lines.every(l => l.startsWith('|'))) {
        const rows = lines.filter(l => !/^\|[\s:|-]+\|?$/.test(l)).map(l => l.replace(/^\||\|$/g, '').split('|').map(c => inline(c.trim())));
        const [head, ...body] = rows;
        return `<div class="case-table"><table><thead><tr>${head.map(c => `<th>${c}</th>`).join('')}</tr></thead><tbody>${body.map(r => `<tr>${r.map(c => `<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
      }
      if (lines.every(l => /^[-•] /.test(l))) return `<ul>${lines.map(l => `<li>${inline(l.slice(2))}</li>`).join('')}</ul>`;
      if (lines.every(l => /^\d+[.)] /.test(l))) return `<ol>${lines.map(l => `<li>${inline(l.replace(/^\d+[.)] /, ''))}</li>`).join('')}</ol>`;
      if (lines.every(l => l.startsWith('>'))) return `<div class="case-callout">${lines.map(l => inline(l.replace(/^>\s?/, ''))).join('<br>')}</div>`;
      return `<p>${lines.map(inline).join('<br>')}</p>`;
    }).join('');
  }
  const esc = s => String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');

  function render() {
    const main = document.getElementById('case');
    const t = UI[lang];
    document.documentElement.lang = lang;
    document.querySelectorAll('[data-ui]').forEach(n => { n.textContent = t[n.dataset.ui]; });
    document.querySelectorAll('[data-lang]').forEach(b => { const a = b.dataset.lang === lang; b.classList.toggle('active', a); b.setAttribute('aria-pressed', String(a)); });
    document.getElementById('year').textContent = new Date().getFullYear();
    if (!data) { main.innerHTML = `<p class="case-loading">${location.protocol === 'file:' ? t.local : t.notFound}</p>`; return; }
    const c = data[lang] || data.uk;
    document.title = `${(c.title || '').replace(/<[^>]+>/g, '')} — ${t.name}`;
    const badges = String(c.badges || '').split('\n').map(l => l.trim()).filter(Boolean).map(l => {
      const i = l.indexOf(':');
      return i > 0 ? `<li><span>${l.slice(0, i)}</span>${inline(l.slice(i + 1).trim())}</li>` : `<li>${inline(l)}</li>`;
    }).join('');
    const hero = data.hero ? `<figure class="case-hero-img"><img src="${esc(src(data.hero))}" alt="${esc(c.heroCaption || c.title)}" data-zoom>${c.heroCaption ? `<figcaption>${c.heroCaption}</figcaption>` : ''}</figure>` : '';
    const sections = (data.sections || []).map((s, i) => {
      const st = s[lang] || s.uk || {};
      const imgs = (s.images || []).filter(im => im.src).map(im => `<figure><img src="${esc(src(im.src))}" alt="${esc(im[lang] || im.uk)}" loading="lazy" data-zoom><figcaption>${im[lang] || im.uk || ''}</figcaption></figure>`).join('');
      return `<section class="case-section"><span class="case-num">${String(i + 1).padStart(2, '0')}</span><div><h2>${st.title || ''}</h2>${markup(st.body)}${imgs ? `<div class="case-gallery">${imgs}</div>` : ''}</div></section>`;
    }).join('');
    main.innerHTML = `<div class="case-hero reveal"><div><p class="section-kicker">${c.tag || ''}</p><h1 class="case-title">${c.title || ''}</h1><div class="case-summary">${markup(c.summary)}</div>${badges ? `<ul class="case-badges">${badges}</ul>` : ''}</div>${hero}</div>
      ${(data.hero || (data.sections || []).some(x => (x.images || []).some(im => im.src))) ? `<p class="case-hint">${t.photo}</p>` : ''}${sections}`;
  }

  // Збільшення фото.
  const box = document.querySelector('.lightbox');
  document.addEventListener('click', e => {
    const img = e.target.closest('img[data-zoom]');
    if (img) { box.querySelector('img').src = img.src; box.querySelector('p').textContent = img.alt; box.hidden = false; return; }
    if (!box.hidden && (e.target === box || e.target.closest('.lightbox-close'))) box.hidden = true;
  });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') box.hidden = true; });

  document.querySelectorAll('[data-lang]').forEach(b => b.addEventListener('click', () => {
    lang = b.dataset.lang;
    try { localStorage.setItem(LANG_KEY, lang); } catch {}
    render();
  }));

  try { lang = (preview && preview.lang) || localStorage.getItem(LANG_KEY) || 'uk'; } catch {}
  if (!UI[lang]) lang = 'uk';

  (async () => {
    if (preview) data = preview.data;
    else if (/^[a-z0-9-]+$/.test(id)) {
      try { const r = await fetch(`cases/${id}/case.json`, { cache: 'no-cache' }); if (r.ok) data = await r.json(); } catch {}
    }
    render();
    if (preview) {
      const bar = document.createElement('div');
      bar.textContent = 'ПОПЕРЕДНІЙ ПЕРЕГЛЯД · ще не опубліковано';
      bar.style.cssText = 'position:fixed;bottom:0;left:0;right:0;z-index:99;padding:8px;text-align:center;background:#45e0c0;color:#04130f;font:800 12px/1.4 sans-serif;letter-spacing:.1em';
      document.body.append(bar);
    }
  })();
})();
