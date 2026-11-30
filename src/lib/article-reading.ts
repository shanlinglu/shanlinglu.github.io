type Section = {
  element: HTMLElement;
  content: HTMLElement;
  toggle: HTMLButtonElement;
  title: string;
};

export function initializeArticleReading() {
  const article = document.querySelector<HTMLElement>('.reading-body');
  if (!article || article.hasAttribute('data-reading-ready')) return;
  article.setAttribute('data-reading-ready', '');

  const selector = '.reading-chapter, .reading-method, .article-section';
  const sections = new Map<HTMLElement, Section>();
  for (const element of article.querySelectorAll<HTMLElement>(selector)) {
    const heading = element.firstElementChild as HTMLElement | null;
    const content = element.querySelector<HTMLElement>(':scope > .section-content');
    if (!heading?.id || !content || !/^H[1-6]$/.test(heading.tagName)) continue;
    const title = heading.textContent?.trim() || '';
    if (!heading.querySelector('a')) {
      const anchor = document.createElement('a');
      anchor.className = 'heading-link';
      anchor.href = '#' + encodeURIComponent(heading.id);
      anchor.append(...Array.from(heading.childNodes));
      heading.append(anchor);
    }
    heading.tabIndex = -1;
    const toggle = document.createElement('button');
    toggle.type = 'button';
    toggle.className = 'section-toggle';
    content.id = 'reading-section-' + sections.size + '-body';
    toggle.setAttribute('aria-controls', content.id);
    heading.prepend(toggle);
    sections.set(element, {element, content, toggle, title});
  }
  const all = article.querySelector<HTMLButtonElement>('[data-reading-all]');
  const nav = article.querySelector<HTMLDetailsElement>('.reading-index');
  const preference = 'shanlinglu.pi-notebook.continuous';
  let continuous = false;
  try { continuous = Boolean(all) && localStorage.getItem(preference) === 'true'; } catch { /* storage may be disabled */ }

  function setOpen(section: Section, open: boolean) {
    section.content.hidden = !open;
    section.toggle.setAttribute('aria-expanded', String(open));
    section.toggle.setAttribute('aria-label', (open ? '收起' : '展开') + section.title);
  }

  function openChapter(section: Section) {
    setOpen(section, true);
    for (const child of section.content.querySelectorAll<HTMLElement>(selector)) {
      const part = sections.get(child);
      if (part) setOpen(part, true);
    }
  }

  function applyMode() {
    const firstChapter = article!.querySelector('.reading-chapter');
    const firstMethod = article!.querySelector('.reading-method');
    for (const section of sections.values()) {
      let open = true;
      if (all && !continuous && section.element.classList.contains('reading-chapter')) open = section.element === firstChapter;
      if (all && !continuous && section.element.classList.contains('reading-method')) open = section.element === firstMethod;
      setOpen(section, open);
    }
    if (all) {
      all.textContent = continuous ? '按章阅读' : '展开全文';
      all.closest<HTMLElement>('.reading-actions')!.hidden = false;
    }
  }

  for (const section of sections.values()) {
    section.toggle.addEventListener('click', () => {
      const opening = section.content.hidden;
      if (opening && section.element.classList.contains('reading-chapter')) openChapter(section);
      else setOpen(section, opening);
    });
  }
  all?.addEventListener('click', () => {
    continuous = !continuous;
    try { localStorage.setItem(preference, String(continuous)); } catch { /* current visit still works */ }
    applyMode();
  });
  applyMode();

  function reveal(hash: string) {
    let id: string;
    try { id = decodeURIComponent(hash.slice(1)); } catch { return; }
    const target = document.getElementById(id);
    if (!target || !article!.contains(target)) return;
    let parent: HTMLElement | null = target;
    while (parent && parent !== article) {
      const section = sections.get(parent);
      if (section) setOpen(section, true);
      if (parent instanceof HTMLDetailsElement) parent.open = true;
      parent = parent.parentElement;
    }
    const chapter = target.parentElement && sections.get(target.parentElement);
    if (chapter?.element.classList.contains('reading-chapter')) openChapter(chapter);
    return target;
  }

  article.addEventListener('click', event => {
    if (event.button !== 0 || event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return;
    const link = event.target instanceof Element && event.target.closest<HTMLAnchorElement>('a[href^="#"]');
    if (!link) return;
    const target = reveal(link.hash);
    if (target && nav?.contains(link)) nav.open = false;
  });
  function followFragment() {
    const target = reveal(location.hash);
    if (target) requestAnimationFrame(() => target.scrollIntoView({block: 'start', behavior: 'instant'}));
  }
  window.addEventListener('hashchange', followFragment);
  followFragment();

  let printSections: Section[] | null = null;
  let printDetails: HTMLDetailsElement[] = [];
  window.addEventListener('beforeprint', () => {
    if (printSections) return;
    printSections = Array.from(sections.values()).filter(section => section.content.hidden);
    printSections.forEach(section => setOpen(section, true));
    printDetails = Array.from(article.querySelectorAll<HTMLDetailsElement>('details:not([open])')).filter(detail => detail !== nav);
    printDetails.forEach(detail => { detail.open = true; });
  });
  window.addEventListener('afterprint', () => {
    printSections?.forEach(section => setOpen(section, false));
    printSections = null;
    printDetails.forEach(detail => { detail.open = false; });
    printDetails = [];
  });
}
