/** Bind controls when a figure is revealed; keyboard interaction also wakes it immediately. */
export function onFigureVisible(selector: string, initialize: (figure: HTMLElement) => void) {
  for (const el of document.querySelectorAll<HTMLElement>(selector)) {
    let ready = false;
    const observer = new IntersectionObserver(entries => {
      if (entries.some(entry => entry.isIntersecting)) activate();
    });
    function activate() {
      if (ready) return;
      ready = true;
      observer.disconnect();
      el.removeEventListener('focusin', activate, true);
      el.removeEventListener('pointerdown', activate, true);
      initialize(el);
    }
    observer.observe(el);
    el.addEventListener('focusin', activate, true);
    el.addEventListener('pointerdown', activate, true);
  }
}
