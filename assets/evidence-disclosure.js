(() => {
  'use strict';

  const catalog = document.getElementById('evidenceCatalog');
  if (!catalog) return;

  function foldHeading(heading, className) {
    const disclosure = document.createElement('details');
    disclosure.className = className;
    const summary = document.createElement('summary');
    heading.before(disclosure);
    summary.append(heading);
    disclosure.append(summary);
    return disclosure;
  }

  const footerNote = catalog.lastElementChild;
  for (const heading of catalog.querySelectorAll(':scope > h3')) {
    const topic = foldHeading(heading, 'evidence-topic-fold');
    for (let next = topic.nextElementSibling; next && next !== footerNote && next.tagName !== 'H3'; next = topic.nextElementSibling) {
      topic.append(next);
    }
  }

  const main = foldHeading(catalog.querySelector(':scope > h2'), 'evidence-main-fold');
  main.append(...Array.from(catalog.children).slice(1));

  function reveal(fragment) {
    if (!fragment.startsWith('#')) return null;
    const target = document.getElementById(fragment.slice(1));
    if (!target || !catalog.contains(target)) return null;

    main.open = true;
    for (let ancestor = target; ancestor !== catalog; ancestor = ancestor.parentElement) {
      if (ancestor.tagName === 'DETAILS') ancestor.open = true;
    }
    const studyDetails = target.matches('.source-list > li') && target.querySelector(':scope > details');
    if (studyDetails) studyDetails.open = true;
    return target;
  }

  // Expand the destination before the existing citation handler scrolls and focuses it.
  document.addEventListener('click', event => {
    const href = event.target.closest('a[href^="#"]')?.getAttribute('href');
    if (href) reveal(href);
  }, { capture: true });

  function revealLocation() {
    const target = reveal(window.location.hash);
    if (target) target.scrollIntoView({ block: 'start' });
  }
  window.addEventListener('hashchange', revealLocation);
  if (window.location.hash) requestAnimationFrame(revealLocation);
})();
