'use strict';

const menu = document.querySelector('.mobile-nav');
if (menu) {
  const closeMenu = () => { menu.open = false; };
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
  window.matchMedia('(min-width: 48rem)').addEventListener('change', (event) => {
    if (event.matches) closeMenu();
  });
}

// Both language versions use the same section identifiers.
const languageLinks = document.querySelectorAll('.languages a');
function setLanguageAnchors() {
  const fragment = window.location.hash;
  for (const link of languageLinks) {
    const destination = new URL(link.href);
    destination.hash = fragment;
    link.href = destination.href;
  }
}
setLanguageAnchors();
window.addEventListener('hashchange', setLanguageAnchors);

const copyButton = document.querySelector('[data-copy-email]');
if (copyButton) {
  const address = document.querySelector('.mail-link span');
  const status = document.querySelector('.copy-status');
  copyButton.hidden = false;
  copyButton.addEventListener('click', async () => {
    const email = address.textContent.trim();
    try {
      await navigator.clipboard.writeText(email);
      status.textContent = copyButton.dataset.copied;
    } catch {
      const selection = window.getSelection();
      if (selection) {
        const range = document.createRange();
        range.selectNodeContents(address);
        selection.removeAllRanges();
        selection.addRange(range);
      }
      status.textContent = copyButton.dataset.manual;
    }
  });
}
