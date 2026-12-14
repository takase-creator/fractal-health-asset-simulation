(() => {
  'use strict';

  const catalog = document.getElementById('evidenceCatalog');
  if (!catalog) return;

  const main = document.createElement('details');
  main.className = 'evidence-main-fold';
  const summary = document.createElement('summary');
  const title = catalog.querySelector(':scope > h2');
  title.textContent = '引用元・計算の根拠と免責事項';
  summary.append(title);

  const disclaimer = document.querySelector('.disclaimer');
  document.getElementById('discToggle')?.remove();
  document.getElementById('discDetail')?.classList.add('open');
  document.querySelector('.all-source-link')?.remove();
  main.append(summary, disclaimer, ...catalog.children);
  catalog.append(main);

  // Opening the footer reveals all topics, including the individual study notes.
  for (const disclosure of main.querySelectorAll('details')) {
    const section = document.createElement('div');
    section.className = disclosure.className;
    section.classList.add('evidence-subsection');
    if (disclosure.id) section.id = disclosure.id;
    const label = disclosure.querySelector(':scope > summary');
    const heading = document.createElement(disclosure.closest('.source-list') ? 'h5' : 'h4');
    heading.append(...label.childNodes);
    label.remove();
    section.append(heading, ...disclosure.childNodes);
    disclosure.replaceWith(section);
  }

  const studyGuide = catalog.querySelector('#allStudies + .evidence-help');
  studyGuide.textContent = '各論文の対象・研究結果・限界と、このシミュレーションでの扱いを掲載しています。';

  function reveal(fragment) {
    if (!fragment.startsWith('#')) return null;
    const target = document.getElementById(fragment.slice(1));
    if (!target || !catalog.contains(target)) return null;

    main.open = true;
    return target;
  }

  // Open the footer before the existing citation handler scrolls and focuses its destination.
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
