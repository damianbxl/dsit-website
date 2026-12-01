'use strict';

const menu = document.querySelector('.mobile-nav');
if (menu) {
  function closeMenu() { menu.open = false; }

  menu.querySelectorAll('nav a').forEach((link) => link.addEventListener('click', closeMenu));
  document.addEventListener('pointerdown', (event) => {
    if (menu.open && !menu.contains(event.target)) closeMenu();
  });
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && menu.open) {
      closeMenu();
      menu.querySelector('summary').focus();
    }
  });
  window.matchMedia('(min-width: 60.01rem)').addEventListener('change', (event) => {
    if (event.matches) closeMenu();
  });
}

const guide = document.querySelector('.technology-guide');
const languageLinks = [...document.querySelectorAll('.languages a')];
function syncLanguageLinks(params, hash) {
  for (const link of languageLinks) {
    const destination = new URL(link.href);
    destination.search = params.toString();
    destination.hash = hash;
    link.href = destination.href;
  }
}

if (guide) {
  const query = document.getElementById('tech-query');
  const category = document.getElementById('tech-category');
  const count = document.getElementById('tech-count');
  const reset = document.getElementById('tech-reset');
  const empty = guide.querySelector('.no-results');

  function normalize(value) {
    return value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  }

  const groups = [...guide.querySelectorAll('.tech-group')].map((section) => ({
    section,
    entries: [...section.querySelectorAll('.tech-entry')].map((row) => {
      const content = [...row.querySelectorAll('h3, p')].map((piece) => piece.textContent);
      const searchable = [section.querySelector('h2').textContent, row.dataset.keywords, ...content];
      return { row, text: normalize(searchable.join(' ')) };
    })
  }));

  const controls = guide.querySelector('.explorer-controls');
  controls.hidden = false;
  count.hidden = false;

  function filterParams() {
    const params = new URLSearchParams();
    if (category.value) params.set('category', category.value);
    if (query.value.trim()) params.set('q', query.value.trim());
    return params;
  }

  function applyFilters() {
    const terms = normalize(query.value.trim()).split(/\s+/).filter(Boolean);
    let total = 0;
    for (const {section, entries} of groups) {
      const includeGroup = !category.value || section.dataset.category === category.value;
      let visible = 0;
      for (const {row, text} of entries) {
        row.hidden = !(includeGroup && terms.every((term) => text.includes(term)));
        if (!row.hidden) visible++;
      }
      section.hidden = visible === 0;
      total += visible;
    }
    count.textContent = total === 1 ? count.dataset.one : count.dataset.many.replace('{n}', total);
    empty.hidden = total !== 0;
    reset.disabled = !query.value && !category.value;
  }

  function followFragment() {
    const target = document.getElementById(window.location.hash.slice(1));
    if (target?.classList.contains('tech-entry') && !target.hidden) {
      target.querySelector('details').open = true;
      requestAnimationFrame(() => target.scrollIntoView({block: 'start', behavior: 'instant'}));
    }
  }

  function restoreFilters() {
    const params = new URLSearchParams(window.location.search);
    const requested = params.get('category');
    category.value = [...category.options].some((option) => option.value === requested) ? requested : '';
    query.value = (params.get('q') || '').slice(0, query.maxLength);
    applyFilters();
    syncLanguageLinks(filterParams(), window.location.hash);
    followFragment();
  }

  function filtersChanged() {
    applyFilters();
    const params = filterParams();
    const hash = window.location.hash.startsWith('#tool-') ? '' : window.location.hash;
    if (window.location.protocol === 'https:' || window.location.protocol === 'http:') {
      const destination = new URL(window.location.href);
      destination.search = params.toString();
      destination.hash = hash;
      window.history.replaceState(null, '', destination);
    }
    syncLanguageLinks(params, hash);
  }

  function showAll() {
    query.value = '';
    category.value = '';
    filtersChanged();
    query.focus();
  }

  query.addEventListener('input', filtersChanged);
  category.addEventListener('change', filtersChanged);
  reset.addEventListener('click', showAll);
  document.getElementById('tech-show-all').addEventListener('click', showAll);
  window.addEventListener('popstate', restoreFilters);
  window.addEventListener('hashchange', () => {
    syncLanguageLinks(filterParams(), window.location.hash);
    followFragment();
  });
  restoreFilters();
} else {
  const keepSection = () => syncLanguageLinks(new URLSearchParams(), window.location.hash);
  keepSection();
  window.addEventListener('hashchange', keepSection);
}

const emailLink = document.querySelector('.mail-link');
if (emailLink) {
  const address = emailLink.querySelector('span');
  const copyEmail = document.querySelector('[data-copy-email]');
  const copyStatus = document.querySelector('.copy-status');
  copyEmail.hidden = false;
  copyEmail.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(address.textContent.trim());
      copyStatus.textContent = copyStatus.dataset.copied;
    } catch {
      const selection = window.getSelection();
      if (selection) {
        const range = document.createRange();
        range.selectNodeContents(address);
        selection.removeAllRanges();
        selection.addRange(range);
      }
      copyStatus.textContent = copyStatus.dataset.manual;
    }
  });

  const enquiry = document.querySelector('.enquiry');
  const form = enquiry.querySelector('form');
  const message = form.elements.namedItem('brief');
  const areaSelect = form.elements.namedItem('area');
  const notice = form.querySelector('.form-status');
  const fallback = form.querySelector('.draft-fallback');
  const labels = form.dataset;
  enquiry.hidden = false;

  for (const link of document.querySelectorAll('.service-enquiry')) {
    link.addEventListener('click', () => {
      areaSelect.value = link.dataset.service;
      enquiry.open = true;
      areaSelect.dispatchEvent(new Event('input', { bubbles: true }));
    });
  }


  function makeDraft() {
    const brief = message.value.trim();
    const required = document.documentElement.lang === 'fr'
      ? 'Décrivez votre besoin en quelques mots.'
      : 'Please describe what you need in a few words.';
    message.setCustomValidity(brief ? '' : required);
    if (!form.reportValidity()) return null;

    const area = areaSelect.selectedOptions[0].textContent;
    const subject = labels.subject + ' — ' + area;
    const fr = document.documentElement.lang === 'fr';
    const names = [['name',fr?'Nom':'Name'],['company',fr?'Entreprise':'Company'],['email','Email'],['phone',fr?'Téléphone':'Phone']];
    const contact = names.map(([key,label]) => label + ': ' + (form.elements.namedItem(key)?.value.trim() || '—'));
    const body = [labels.greeting, '', ...contact, labels.area + ' — ' + area, '', brief.replace(/\r?\n/g, '\r\n')].join('\r\n');
    return { subject, body };
  }

  form.addEventListener('input', () => {
    message.setCustomValidity('');
    notice.textContent = '';
    fallback.hidden = true;
  });
  const send = form.querySelector('[type=submit]');
  const fr = document.documentElement.lang === 'fr';
  const captcha = document.createElement('div');
  captcha.className = 'captcha-container';
  form.querySelector('.form-actions').before(captcha);
  let captchaId = null, captchaToken = '', configured = false;
  function openDraft() {
    const draft = makeDraft();
    if (!draft) return;
    notice.textContent = labels.draftReady;
    const target = emailLink.getAttribute('href').split('?')[0];
    window.location.href = target + '?subject=' + encodeURIComponent(draft.subject) + '&body=' + encodeURIComponent(draft.body);
  }
  form.querySelector('[data-email-draft]')?.addEventListener('click', openDraft);
  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    const draft = makeDraft();
    if (!draft) return;
    send.disabled = true;
    try {
      if (!configured) {
        const response = await fetch('/api/contact', {headers:{Accept:'application/json'},cache:'no-store'});
        if (!response.ok) throw Error('Unavailable');
        const config = await response.json();
        if (!config.siteKey) throw Error('Unavailable');
        if (!window.turnstile) {
          await new Promise((resolve,reject) => {
            const script = document.createElement('script');
            script.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
            script.onload = resolve; script.onerror = reject;
            document.head.append(script);
          });
        }
        await new Promise((resolve) => window.turnstile.ready(resolve));
        captchaId = window.turnstile.render(captcha, {
          sitekey: config.siteKey,
          action:'contact',
          callback: (token) => { captchaToken = token; notice.textContent = fr ? 'Vérification terminée. Cliquez sur Envoyer la demande.' : 'Verification complete. Click Send enquiry.'; },
          'expired-callback': () => { captchaToken = ''; },
          'error-callback': () => { captchaToken = ''; notice.textContent = labels.failed; }
        });
        configured = true;
        notice.textContent = fr ? 'Veuillez terminer la vérification anti-spam.' : 'Please complete the anti-spam verification.';
        return;
      }
      if (!captchaToken) {
        notice.textContent = fr ? 'Veuillez terminer la vérification anti-spam.' : 'Please complete the anti-spam verification.';
        return;
      }
      notice.textContent = labels.sending;
      const data = Object.fromEntries(new FormData(form));
      data.token = captchaToken;
      data.language = fr ? 'fr' : 'en';
      const response = await fetch('/api/contact', {method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)});
      if (!response.ok) throw Error('Unavailable');
      form.reset();
      notice.textContent = labels.sent;
    } catch {
      notice.textContent = labels.failed;
    } finally {
      if (configured && captchaToken) { window.turnstile.reset(captchaId); captchaToken = ''; }
      send.disabled = false;
    }
  });

  form.querySelector('[data-copy-brief]').addEventListener('click', async () => {
    const draft = makeDraft();
    if (!draft) return;
    const content = draft.subject + '\r\n\r\n' + draft.body;
    try {
      await navigator.clipboard.writeText(content);
      fallback.hidden = true;
      notice.textContent = labels.copySuccess;
    } catch {
      fallback.value = content;
      fallback.hidden = false;
      fallback.focus();
      fallback.select();
      notice.textContent = labels.copyManual;
    }
  });
}
