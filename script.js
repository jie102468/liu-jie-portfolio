const lightbox = document.querySelector('.lightbox');
const lightboxImage = lightbox?.querySelector('img');
const lightboxCaption = lightbox?.querySelector('#lightbox-caption');
const lightboxClose = lightbox?.querySelector('.lightbox-close');
const lightboxTriggers = [...document.querySelectorAll('[data-lightbox]')];
let lastFocusedElement = null;
let lightboxCloseTimer = null;

const prefersReducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
const motionDuration = prefersReducedMotion ? 0 : 180;

function openLightbox(trigger) {
  if (!lightbox || !lightboxImage || !lightboxCaption || !lightboxClose) return;

  const imagePath = trigger.dataset.full;
  const caption = trigger.dataset.caption || '作品截图';
  if (!imagePath) return;

  lastFocusedElement = trigger;
  window.clearTimeout(lightboxCloseTimer);
  lightboxImage.src = imagePath;
  lightboxImage.alt = caption;
  lightboxCaption.textContent = caption;
  lightbox.hidden = false;
  document.body.classList.add('lightbox-open');
  requestAnimationFrame(() => {
    lightbox.classList.add('is-open');
    lightboxClose.focus();
  });
}

function closeLightbox() {
  if (!lightbox || lightbox.hidden) return;

  lightbox.classList.remove('is-open');
  document.body.classList.remove('lightbox-open');
  lightboxCloseTimer = window.setTimeout(() => {
    lightbox.hidden = true;
    if (lightboxImage) {
      lightboxImage.src = '';
      lightboxImage.alt = '';
    }
    lastFocusedElement?.focus();
  }, motionDuration);
}

for (const trigger of lightboxTriggers) {
  trigger.addEventListener('click', () => openLightbox(trigger));
}

lightboxClose?.addEventListener('click', closeLightbox);
lightbox?.addEventListener('click', (event) => {
  if (event.target === lightbox) closeLightbox();
});

const caseTabs = [...document.querySelectorAll('[data-case-tab]')];
const casePanels = [...document.querySelectorAll('[data-case-panel]')];

function activateCase(caseKey, shouldFocus = false) {
  for (const tab of caseTabs) {
    const isActive = tab.dataset.caseTab === caseKey;
    tab.setAttribute('aria-selected', String(isActive));
    tab.tabIndex = isActive ? 0 : -1;
    if (isActive && shouldFocus) tab.focus();
  }

  for (const panel of casePanels) {
    const isActive = panel.dataset.casePanel === caseKey;
    panel.hidden = !isActive;
    panel.classList.remove('is-entering');

    if (isActive && !prefersReducedMotion) {
      panel.classList.add('is-entering');
      requestAnimationFrame(() => panel.classList.remove('is-entering'));
    }
  }
}

for (const [index, tab] of caseTabs.entries()) {
  tab.addEventListener('click', () => activateCase(tab.dataset.caseTab));
  tab.addEventListener('keydown', (event) => {
    let nextIndex = index;

    if (event.key === 'ArrowRight') nextIndex = (index + 1) % caseTabs.length;
    if (event.key === 'ArrowLeft') nextIndex = (index - 1 + caseTabs.length) % caseTabs.length;
    if (event.key === 'Home') nextIndex = 0;
    if (event.key === 'End') nextIndex = caseTabs.length - 1;
    if (nextIndex === index) return;

    event.preventDefault();
    activateCase(caseTabs[nextIndex].dataset.caseTab, true);
  });
}

activateCase(caseTabs.find((tab) => tab.getAttribute('aria-selected') === 'true')?.dataset.caseTab || 'region');

function setupSectionNavigation() {
  const links = [...document.querySelectorAll('[data-section-link]')];
  const sectionIds = [...new Set(links.map((link) => link.dataset.sectionLink).filter(Boolean))];
  const sections = sectionIds.map((id) => document.getElementById(id)).filter(Boolean);

  function setActiveSection(sectionId) {
    for (const link of links) {
      const isActive = link.dataset.sectionLink === sectionId;
      link.classList.toggle('is-active', isActive);
      if (isActive) link.setAttribute('aria-current', 'page');
      else link.removeAttribute('aria-current');
    }
  }

  if (!('IntersectionObserver' in window) || sections.length === 0) return;

  const visibleSections = new Map();
  const observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) visibleSections.set(entry.target.id, entry.intersectionRatio);
        else visibleSections.delete(entry.target.id);
      }

      const activeEntry = [...visibleSections.entries()].sort((a, b) => b[1] - a[1])[0];
      if (activeEntry) setActiveSection(activeEntry[0]);
    },
    { rootMargin: '-18% 0px -56% 0px', threshold: [0, 0.1, 0.25, 0.5] },
  );

  for (const section of sections) observer.observe(section);
}

function setupRevealMotion() {
  const targets = [...document.querySelectorAll('.section-heading, .subsection-heading, .contact-grid > div:first-child')];

  for (const target of targets) {
    target.classList.add('reveal-target');
    if (target.getBoundingClientRect().top < window.innerHeight * 0.9) target.classList.add('is-visible');
  }

  document.body.classList.add('motion-ready');
  if (prefersReducedMotion || !('IntersectionObserver' in window)) {
    for (const target of targets) target.classList.add('is-visible');
    return;
  }

  const observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        entry.target.classList.add('is-visible');
        observer.unobserve(entry.target);
      }
    },
    { rootMargin: '0px 0px -12% 0px', threshold: 0.08 },
  );

  for (const target of targets) {
    if (!target.classList.contains('is-visible')) observer.observe(target);
  }
}

setupSectionNavigation();
setupRevealMotion();

document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && lightbox && !lightbox.hidden) closeLightbox();
});
