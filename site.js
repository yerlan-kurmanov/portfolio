(() => {
  const pages = Array.from(document.querySelectorAll('.page'));
  const navigation = document.querySelectorAll('nav a');
  const homepage = document.getElementById('home');
  const englishTitle = document.title;
  const languageButtons = document.querySelectorAll('[data-lang]');
  const translations = [...document.querySelectorAll('[data-ru]')].map(element => ({
    element, en: [...element.childNodes], ru: element.dataset.ru.split('\n').flatMap(
      (line, i) => i ? [document.createElement('br'), line] : [line])
  }));
  const translatedAttributes = ['alt', 'title', 'aria-label', 'content'].flatMap(name =>
    [...document.querySelectorAll('[data-ru-' + name + ']')].map(element => ({
      element, name, en: element.getAttribute(name), ru: element.getAttribute('data-ru-' + name)
    }))
  );
  function setLanguage(lang) {
    document.documentElement.lang = lang;
    for (const item of translations) item.element.replaceChildren(...item[lang]);
    for (const item of translatedAttributes) item.element.setAttribute(item.name, item[lang]);
    for (const button of languageButtons) {
      button.setAttribute('aria-pressed', String(button.dataset.lang === lang));
    }
  }
  function updateTitle() {
    const ru = document.documentElement.lang === 'ru';
    const page = pages.find(item => !item.hidden);
    const tab = page.querySelector('[aria-selected="true"]');
    const author = ru ? 'Ерлан Курманов' : 'Kurmanov Yerlan';
    document.title = page === homepage
      ? (ru ? 'Ерлан Курманов — UX/UI-дизайнер' : englishTitle)
      : (tab ? tab.textContent + ' · ' : '') + page.querySelector('h1').textContent + ' — ' + author;
  }
  const languageKey = 'kurmanov-portfolio.language';
  let initialLanguage = 'en';
  try { if (localStorage.getItem(languageKey) === 'ru') initialLanguage = 'ru'; } catch {}
  if (initialLanguage !== 'en') setLanguage(initialLanguage);
  for (const button of languageButtons) {
    button.addEventListener('click', () => {
      const lang = button.dataset.lang;
      if (lang === document.documentElement.lang) return;
      homepage.classList.remove('playing');
      setLanguage(lang);
      updateTitle();
      try { localStorage.setItem(languageKey, lang); } catch {}
    });
  }
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  const work = document.getElementById('work');
  const tabs = [...work.querySelectorAll('[role="tab"]')];
  const toTop = work.querySelector('.work-top');
  function topOfWork() {
    window.scrollTo({top: 0, behavior: 'instant'});
    work.querySelector('[aria-selected="true"]').focus({preventScroll: true});
  }
  toTop.addEventListener('click', topOfWork);
  work.querySelector('.work-tabs').addEventListener('keydown', event => {
    const i = tabs.indexOf(event.target);
    const target = {ArrowLeft: i-1, ArrowRight: i+1, Home: 0, End: tabs.length-1}[event.key];
    if (i === -1 || target === undefined) return;
    event.preventDefault();
    const next = tabs[(target + tabs.length) % tabs.length];
    next.focus({preventScroll: true});
    next.click();
  });
  function render(initial) {
    const tab = tabs.find(link => link.hash === location.hash);
    const page = tab ? work : pages.find(item => '#' + item.id === location.hash) || homepage;
    const changingTab = !initial && page === work && !work.hidden;
    for (const item of pages) item.hidden = item !== page;
    for (const link of navigation) {
      if (link.hash === '#' + page.id) link.setAttribute('aria-current', 'page');
      else link.removeAttribute('aria-current');
    }
    for (const link of tabs) {
      const active = link === (tab || tabs[0]);
      link.setAttribute('aria-selected', String(active));
      link.tabIndex = active ? 0 : -1;
      document.getElementById(link.getAttribute('aria-controls')).hidden = !active;
    }
    const heading = page.querySelector('h1');
    updateTitle();
    if (!initial) {
      homepage.classList.remove('playing');
      heading.tabIndex = -1;
      (changingTab ? tab : heading).focus({preventScroll: true});
    }
    if (!initial || location.hash) window.scrollTo(0, 0);
  }
  window.addEventListener('scroll', () => {
    toTop.classList.toggle('scrolled', window.scrollY > 260);
  }, {passive: true});
  render(true);
  window.addEventListener('hashchange', () => render(false));
  document.querySelectorAll('a[href^="#"]').forEach(link => {
    link.addEventListener('click', event => {
      if (link.hash === location.hash) {
        event.preventDefault();
        window.scrollTo({top: 0, behavior: reduced.matches ? 'instant' : 'smooth'});
      }
    });
  });

  // Play the Figma introduction once. A tap, keyboard input or scrolling skips it.
  if (homepage.hidden || reduced.matches || location.hash) return;
  // Reveal the single, fully shaped line without replacing the heading or changing its width.
  const name = document.getElementById('name');
  const nameText = name.firstChild;
  const nameReveal = name.animate([
    {clipPath: 'inset(-25% 100% -25% -10%)'},
    {clipPath: 'inset(-25% -10% -25% -10%)'}
  ], {delay: 1494, duration: nameText.length * 66.955, fill: 'backwards'});
  document.fonts.ready.then(() => {
    if (!homepage.classList.contains('playing') || name.firstChild !== nameText) return;
    const bounds = name.getBoundingClientRect();
    if (!bounds.width) return;
    const range = document.createRange();
    range.setStart(nameText, 0);
    const frames = [{clipPath: 'inset(-25% 100% -25% -10%)', easing: 'step-end'}];
    for (let i = 1; i <= nameText.length; i++) {
      range.setEnd(nameText, i);
      const right = 100 * (bounds.right - range.getBoundingClientRect().right) / bounds.width;
      frames.push({clipPath: 'inset(-25% ' + right + '% -25% -10%)', easing: 'step-end'});
    }
    nameReveal.effect.setKeyframes(frames);
  });
  for (const label of homepage.querySelectorAll('[data-reveal]')) {
    const copy = label.textContent;
    const characters = document.createDocumentFragment();
    let n = 0;
    for (const word of copy.split(' ')) {
      if (n) { characters.append(' '); n++; }
      const group = document.createElement('span');
      group.className = 'word';
      for (const char of word) {
        const letter = document.createElement('span');
        letter.style.setProperty('--i', n++);
        letter.textContent = char;
        group.append(letter);
      }
      characters.append(group);
    }
    const accessible = document.createElement('span');
    accessible.className = 'reader';
    accessible.textContent = copy;
    const visible = document.createElement('span');
    visible.setAttribute('aria-hidden', 'true');
    visible.append(characters);
    label.replaceChildren(accessible, visible);
  }
  const events = ['pointerdown','keydown','wheel','touchmove'];
  const finish = () => {
    nameReveal.cancel();
    homepage.classList.remove('playing');
    for (const el of homepage.querySelectorAll('[data-reveal]')) {
      const text = el.querySelector('.reader');
      if (text) el.textContent = text.textContent;
    }
    for (const event of events) window.removeEventListener(event, finish);
  };
  homepage.classList.add('playing');
  for (const event of events) window.addEventListener(event, finish, {passive: true});
  setTimeout(finish, 5844);
})();

// Reveal each part of the homepage as it reaches the viewport.
(() => {
  if (!('IntersectionObserver' in window) || !Element.prototype.animate) return;
  const home = document.getElementById('home');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const stacked = matchMedia('(max-width: 760px)');
  const blocks = [...home.querySelectorAll('.metrics p, #expertise, .audience, .grid article')];
  const running = new Set();
  let introTimer;

  function rise(element, delay, distance = 16, duration = 550) {
    const animation = element.animate([
      {opacity: 0, transform: 'translateY(' + distance + 'px)'},
      {opacity: 1, transform: 'translateY(0)'}
    ], {duration, delay, easing: 'cubic-bezier(.2,.75,.25,1)', fill: 'backwards'});
    running.add(animation);
    animation.onfinish = () => running.delete(animation);
  }

  function countUp(element, delay) {
    const end = Number(element.textContent);
    const digits = document.createElement('span');
    digits.className = 'digits';
    digits.setAttribute('aria-hidden', 'true');
    digits.textContent = '0';
    element.classList.add('counting');
    element.append(digits);
    const start = performance.now() + delay;
    function tick(now) {
      if (!digits.isConnected) return;
      const t = Math.max(0, (now - start) / 950);
      if (t >= 1) {
        digits.remove();
        element.classList.remove('counting');
        return;
      }
      const value = String(Math.round(end * (1 - (1 - t) ** 2)));
      if (digits.textContent !== value) digits.textContent = value;
      requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
  }

  function reveal(block) {
    block.classList.remove('awaiting-entry');
    const index = [...block.parentElement.children].indexOf(block);
    if (block.matches('.metrics p')) {
      const delay = (stacked.matches && index === 2 ? 0 : index * 115);
      rise(block.querySelector('strong'), delay, 20);
      rise(block.lastElementChild, delay + 165, 10);
      const number = block.querySelector('.count');
      if (number) countUp(number, delay);
    } else if (block.matches('article')) {
      const delay = stacked.matches ? 0 : index * 120;
      rise(block, delay, 24, 600);
      rise(block.querySelector('h3'), delay + 80, 12);
      block.querySelectorAll('li').forEach((item, i) => rise(item, delay + 150 + i * 55, 10, 410));
    } else if (block.matches('.audience')) {
      rise(block.firstElementChild, 60);
      rise(block.lastElementChild, 195);
    } else {
      rise(block, 0, 22, 650);
    }
  }

  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting || entry.intersectionRatio < .15 || home.hidden || reduced.matches) continue;
      observer.unobserve(entry.target);
      reveal(entry.target);
    }
  }, {threshold: .15, rootMargin: '0px 0px -24px 0px'});

  function observe() {
    clearTimeout(introTimer);
    window.removeEventListener('scroll', observe);
    if (home.hidden || reduced.matches) return;
    for (const block of blocks) {
      if (block.classList.contains('awaiting-entry')) observer.observe(block);
    }
  }
  function reset() {
    clearTimeout(introTimer);
    window.removeEventListener('scroll', observe);
    observer.disconnect();
    for (const animation of running) animation.cancel();
    running.clear();
    for (const digits of home.querySelectorAll('.count .digits')) {
      digits.parentElement.classList.remove('counting');
      digits.remove();
    }
    const enabled = !home.hidden && !reduced.matches;
    for (const block of blocks) block.classList.toggle('awaiting-entry', enabled);
    if (!enabled) return;
    // If metrics are already visible, let the hero name appear first unless the visitor scrolls.
    if (home.classList.contains('playing')) {
      introTimer = setTimeout(observe, 2600);
      window.addEventListener('scroll', observe, {passive: true});
    } else {
      observe();
    }
  }
  window.addEventListener('hashchange', reset);
  reduced.addEventListener('change', reset);
  reset();
})();

// Contact options are shared by all portfolio pages.
(() => {
  const contacts = document.getElementById('contacts');
  document.querySelector('.contact').addEventListener('click', () => contacts.showModal());
  contacts.querySelector('.contact-heading button').addEventListener('click', () => contacts.close());
  const copy = document.getElementById('copy-email');
  const email = document.getElementById('email-address');
  const status = document.getElementById('copy-status');
  let timer;

  function clearStatus() {
    clearTimeout(timer);
    copy.classList.remove('copied');
    status.textContent = '';
  }

  copy.addEventListener('click', async () => {
    clearStatus();
    let copied = false;
    try {
      await navigator.clipboard.writeText(email.textContent);
      copied = true;
    } catch {
      if (!contacts.open) return;
      // Local files and restricted browsers may only support selection-based copying.
      const selection = window.getSelection();
      selection.selectAllChildren(email);
      try { copied = document.execCommand('copy'); } catch { /* Leave it selected for manual copying. */ }
      if (copied) selection.removeAllRanges();
    }
    if (!contacts.open) return;
    copy.classList.toggle('copied', copied);
    status.textContent = document.documentElement.lang === 'ru'
      ? (copied ? 'Почта скопирована' : 'Скопируйте адрес вручную')
      : (copied ? 'Email copied' : 'Select and copy the email manually');
    timer = setTimeout(clearStatus, copied ? 2200 : 5000);
  });
  contacts.addEventListener('close', clearStatus);
  contacts.addEventListener('click', event => {
    if (event.target === contacts) contacts.close();
  });
  window.addEventListener('hashchange', () => { if (contacts.open) contacts.close(); });
})();

// Open the original images without navigating away from the portfolio.
(() => {
  const viewer = document.getElementById('viewer');
  const area = viewer.querySelector('.viewer-body');
  const preview = area.querySelector('img');
  let originals = [];
  let current = 0;

  // Use the same proofread captions at both magnifications. Some originals
  // have older English titles baked into the artwork.
  function displayImage(source) {
    const project = source.closest('#work-ui figure');
    if (!project || !CSS.supports('width', '1cqh')) {
      area.replaceChildren(preview);
      return;
    }
    const frame = document.createElement('figure');
    frame.className = 'viewer-project';
    frame.dataset.project = current + 1;
    frame.style.setProperty('--ratio', source.getAttribute('width') / source.getAttribute('height'));
    frame.append(preview);
    for (const label of project.querySelectorAll('.case-label, .role-label')) {
      const copy = label.cloneNode(true);
      copy.classList.remove('pending-project');
      frame.append(copy);
    }
    area.replaceChildren(frame);
  }

  function show(index) {
    current = (index + originals.length) % originals.length;
    const source = originals[current];
    area.classList.remove('zoomed');
    preview.src = source.src;
    preview.alt = source.alt;
    displayImage(source);
    viewer.querySelector('.viewer-description').textContent = document.documentElement.lang === 'ru' ? source.alt : '';
    viewer.querySelector('.viewer-count').textContent = (current + 1) + ' / ' + originals.length;
    if (!viewer.open) viewer.showModal();
    area.scrollTo(0, 0);
  }
  for (const gallery of document.querySelectorAll('.cert-list, #work [role=tabpanel]')) {
    const images = [...gallery.querySelectorAll('button > img')];
    gallery.addEventListener('click', event => {
      const button = event.target.closest('button');
      if (!button) return;
      const index = images.indexOf(button.querySelector('img'));
      if (index < 0) return;
      originals = images;
      show(index);
    });
  }
  viewer.querySelector('[data-action="close"]').onclick = () => viewer.close();
  viewer.querySelector('[data-action="prev"]').onclick = () => show(current - 1);
  viewer.querySelector('[data-action="next"]').onclick = () => show(current + 1);
  viewer.addEventListener('keydown', event => {
    if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
      event.preventDefault();
      show(current + (event.key === 'ArrowRight' ? 1 : -1));
    }
  });
  area.addEventListener('click', event => {
    if (event.target !== preview) return viewer.close();
    const bounds = preview.getBoundingClientRect();
    const height = Math.min(bounds.height, bounds.width * preview.naturalHeight / preview.naturalWidth);
    const width = height * preview.naturalWidth / preview.naturalHeight;
    const x = (event.clientX - bounds.left - bounds.width / 2) / width + .5;
    const y = (event.clientY - bounds.top - bounds.height / 2) / height + .5;
    if (x < 0 || x > 1 || y < 0 || y > 1) return viewer.close();
    if (area.classList.toggle('zoomed')) {
      area.scrollTo(x * preview.offsetWidth - area.clientWidth / 2, y * preview.offsetHeight - area.clientHeight / 2);
    }
  });
  let gesture;
  area.addEventListener('touchstart', event => {
    gesture = !area.classList.contains('zoomed') && event.touches.length === 1 ? event.touches[0] : null;
  }, {passive:true});
  area.addEventListener('touchend', event => {
    if (!gesture || event.touches.length) return;
    const dx = event.changedTouches[0].clientX - gesture.clientX;
    const dy = event.changedTouches[0].clientY - gesture.clientY;
    if (Math.abs(dx) > 54 && Math.abs(dx) > 1.5 * Math.abs(dy)) show(current + (dx < 0 ? 1 : -1));
    gesture = null;
  }, {passive:true});
  window.addEventListener('hashchange', () => { if (viewer.open) viewer.close(); });
})();

// Animate each UX/UI project once per visit. Captions enter separately, so a
// title low in a tall mockup doesn't finish typing before it can be read.
(() => {
  if (!window.IntersectionObserver || !Element.prototype.animate) return;
  const panel = document.getElementById('work-ui');
  const work = document.getElementById('work');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const figures = [...panel.querySelectorAll('figure')];
  const active = new Set();
  let generation = 0;

  function animate(el, frames, timing) {
    const a = el.animate(frames, {fill: 'backwards', ...timing});
    active.add(a);
    a.onfinish = a.oncancel = () => active.delete(a);
  }

  // Reveal the existing text at actual glyph boundaries, preserving line
  // breaks, text alignment, accessible names and dimensions throughout.
  function type(el, delay) {
    const box = el.getBoundingClientRect();
    if (!box.width || !box.height) return 0;
    const range = document.createRange();
    const frames = [{clipPath: 'inset(0 100% 0 0)', easing: 'step-end'}];
    const lines = el.querySelectorAll('br').length + 1;
    let row = 0;
    for (const node of el.childNodes) {
      if (node.nodeName === 'BR') { row++; continue; }
      if (node.nodeType !== Node.TEXT_NODE) continue;
      range.setStart(node, 0);
      for (let i = 1; i <= node.length; i++) {
        range.setEnd(node, i);
        const x = (range.getBoundingClientRect().right - box.left) * 100 / box.width;
        const top = 100 * row / lines, bottom = 100 * (row + 1) / lines;
        const clipPath = 'polygon(-2% 0,102% 0,102% ' + top + '%, ' + x + '% ' +
          top + '%, ' + x + '% ' + bottom + '%, -2% ' + bottom + '%)';
        frames.push({clipPath, easing: 'step-end'});
      }
    }
    if (frames.length < 2) return 0;
    const body = el.tagName === 'P';
    const duration = Math.min(body ? 960 : 750, Math.max(280, (frames.length - 1) * (body ? 19 : 36)));
    animate(el, frames, {duration, delay});
    return duration;
  }

  function reveal(el) {
    if (!el.classList.contains('pending-project')) return;
    el.classList.remove('pending-project');
    if (el.matches('figure')) {
      const y = Math.min(24, el.clientWidth * .035);
      animate(el, [{opacity: 0, transform: 'translateY(' + y + 'px)'}, {opacity: 1, transform: 'none'}],
        {duration: 660, easing: 'cubic-bezier(.2,.74,.25,1)'});
    } else {
      let delay = 95;
      for (const line of el.children) delay += type(line, delay) + 45;
    }
  }

  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting || work.hidden || panel.hidden || reduced.matches) continue;
      const el = entry.target;
      observer.unobserve(el);
      const img = el.closest('figure').querySelector('img');
      const visit = generation;
      const ready = img.decode ? img.decode().catch(() => {}) : Promise.resolve();
      Promise.all([ready, document.fonts.ready]).then(() => {
        if (visit === generation) reveal(el);
      });
    }
  }, {rootMargin: '0px 0px -18px 0px'});

  function reset(translateOnly = false) {
    generation++;
    observer.disconnect();
    for (const a of active) a.cancel();
    active.clear();
    const enabled = !work.hidden && !panel.hidden && !reduced.matches;
    for (const figure of figures) {
      for (const el of [figure, ...figure.querySelectorAll('.case-label,.role-label')]) {
        if (translateOnly === true && el === figure && !el.classList.contains('pending-project')) continue;
        el.classList.toggle('pending-project', enabled);
        if (enabled) observer.observe(el);
      }
    }
  }
  window.addEventListener('hashchange', reset);
  reduced.addEventListener('change', reset);
  new MutationObserver(() => reset(true)).observe(document.documentElement, {attributes: true, attributeFilter: ['lang']});
  reset();
})();
