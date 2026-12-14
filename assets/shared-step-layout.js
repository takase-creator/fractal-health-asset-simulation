(() => {
  'use strict';

  const layout = document.getElementById('layout');
  const navigation = document.getElementById('stepNav');
  const resultHeading = document.getElementById('simulationResults');
  const result = layout.querySelector('#p1 > .pb');
  const saveActions = layout.querySelector('#nextPlan .share-actions');
  if (saveActions) result.append(saveActions);

  function scrollBelowNavigation(heading) {
    const stickyOffset = navigation.offsetHeight + 8;
    const top = window.scrollY + heading.getBoundingClientRect().top - stickyOffset;
    window.scrollTo({ top, behavior: 'instant' });
  }

  const setMode = window.setMode;
  window.setMode = function (mode) {
    setMode(mode);
    if (!document.body.classList.contains('pre-run')) scrollBelowNavigation(resultHeading);
  };
  window.addEventListener('bp:simulation-complete', () => scrollBelowNavigation(resultHeading));

  layout.addEventListener('click', event => {
    if (!event.isTrusted) return;

    // The disclosure's own handler has already opened the step.
    const toggle = event.target.closest('.step-accordion-toggle[aria-expanded="true"]');
    if (!toggle) return;

    const step = toggle.closest('.step-accordion-section');
    requestAnimationFrame(() => {
      if (toggle.getAttribute('aria-expanded') !== 'true') return;

      scrollBelowNavigation(step);
    });
  });
})();
