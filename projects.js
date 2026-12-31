(() => {
  'use strict';
  const section = document.getElementById('projects');
  if (!section) return;
  const list = section.querySelector('.work-list');
  const links = [...list.querySelectorAll('[data-project]')];
  const controls = section.querySelector('.work-controls');
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const title = link => link.querySelector('strong').textContent;
  const behavior = () => motion.matches ? 'instant' : 'smooth';

  // Use measured card edges so keyboard, arrow buttons, and touch share snap positions.
  function stepGallery(direction) {
    const max = list.scrollWidth - list.clientWidth;
    const first = links[0].getBoundingClientRect().left;
    const stops = links.map(link => Math.min(link.getBoundingClientRect().left - first, max));
    const left = direction > 0
      ? stops.find(x => x > list.scrollLeft + 3) ?? 0
      : stops.reverse().find(x => x < list.scrollLeft - 3) ?? max;
    list.scrollTo({ left, behavior: behavior() });
  }
  controls.hidden = false;
  list.dataset.enhanced = '';
  controls.querySelectorAll('button').forEach(button => {
    button.addEventListener('click', () => stepGallery(Number(button.dataset.step)));
  });
  list.addEventListener('keydown', event => {
    const index = links.indexOf(event.target);
    if (index < 0 || !['ArrowLeft', 'ArrowRight'].includes(event.key)) return;
    event.preventDefault();
    const next = (index + (event.key === 'ArrowRight' ? 1 : -1) + links.length) % links.length;
    links[next].focus({preventScroll: true});
    links[next].scrollIntoView({block: 'nearest', inline: 'nearest', behavior: behavior()});
  });
  let timer;
  list.addEventListener('scroll', () => {
    clearTimeout(timer);
    timer = setTimeout(() => {
      const bounds = list.getBoundingClientRect();
      const visible = links.filter(link => {
        const rect = link.getBoundingClientRect();
        const center = (rect.left + rect.right) / 2;
        return center > bounds.left && center < bounds.right;
      });
      section.querySelector('.work-announcement').textContent = visible.map(title).join(', ');
    }, 150);
  }, {passive: true});

  const story = section.querySelector('.work-story');
  if (!story.showModal) return; // Normal links still work in older browsers.
  const art = {
    jurassic: [
      ['jurassic', 'Two dinosaurs facing off in a forest'],
    ],
    blocky: [
      ['blocky', 'Kaiju Blocky artwork of a fire-breathing monster'],
      ['blocky-world', 'An armored monster on a rocky beach in Kaiju Blocky']
    ],
    tad: [['tad', 'TAD Studios emblem between two illustrated opponents']],
    unleashed: [['unleashed', 'Kaiju Unleashed aircraft silhouetted against a bright sky']]
  };
  const cover = story.querySelector('.work-cover');
  const views = story.querySelector('.work-views');
  const external = story.querySelector('.work-actions a');
  const result = story.querySelector('.work-result');
  const panel = story.querySelector('.work-panel');
  const close = story.querySelector('.work-close');
  const navigation = document.createElement('div');
  navigation.className = 'work-browse';
  const position = document.createElement('span');
  position.setAttribute('role', 'status');
  position.setAttribute('aria-atomic', 'true');
  controls.querySelectorAll('button').forEach(control => {
    const button = control.cloneNode(true);
    const direction = Number(button.dataset.step);
    button.title = direction < 0 ? 'Previous project' : 'Next project';
    button.setAttribute('aria-label', button.title);
    button.setAttribute('aria-controls', 'work-name');
    button.setAttribute('aria-keyshortcuts', direction < 0 ? 'ArrowLeft' : 'ArrowRight');
    button.addEventListener('click', () => stepStory(direction));
    navigation.append(button);
  });
  navigation.firstElementChild.after(position);
  close.after(navigation);
  let photos, index, origin, current;
  function viewPhoto(change) {
    index = (index + change + photos.length) % photos.length;
    const [id, description] = photos[index];
    cover.dataset.art = id;
    cover.src = 'assets/' + id + '.webp';
    cover.alt = description;
    views.querySelector('span').textContent = (index + 1) + ' / ' + photos.length;
  }
  function displayStory(link) {
    const id = link.dataset.project;
    current = links.indexOf(link);
    photos = art[id];
    index = 0;
    views.hidden = photos.length < 2;
    viewPhoto(0);
    story.querySelector('.work-role').textContent = link.querySelector('.work-caption span').textContent;
    story.querySelector('#work-name').textContent = title(link);
    story.querySelector('.work-desc').replaceChildren(link.nextElementSibling.content.cloneNode(true));
    external.href = link.href;
    external.querySelector('span').textContent =
      id === 'tad' ? 'View studio' : id === 'unleashed' ? 'Visit community' : 'View on Roblox';
    result.hidden = id !== 'jurassic';
    position.textContent = 'Project ' + (current + 1) + ' / ' + links.length;
    const name = document.createElement('span');
    name.className = 'work-announcement';
    name.textContent = ' ' + title(link);
    position.append(name);
    story.scrollTop = 0;
  }
  function stepStory(direction) {
    // Focus must stay inside the dialog when a project-specific link disappears.
    if (document.activeElement === result || views.contains(document.activeElement)) {
      navigation.querySelector('[data-step="' + direction + '"]').focus({preventScroll: true});
    }
    displayStory(links[(current + direction + links.length) % links.length]);
    if (motion.matches || !panel.animate) return;
    for (const item of panel.querySelectorAll('.work-cover, .work-details')) {
      item.animate([
        {opacity: .4, transform: 'translateX(' + direction * 14 + 'px)'},
        {opacity: 1, transform: 'translateX(0)'}
      ], {duration: 220, easing: 'ease-out'});
    }
  }
  [...links, ...document.querySelectorAll('[data-open-project]')].forEach(trigger => {
    const link = trigger.dataset.project ? trigger
      : links.find(card => card.dataset.project === trigger.dataset.openProject);
    if (!link) return;
    trigger.setAttribute('aria-haspopup', 'dialog');
    trigger.addEventListener('click', event => {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      origin = trigger;
      displayStory(link);
      story.showModal();
    });
  });
  views.querySelectorAll('button').forEach(button => {
    button.addEventListener('click', () => viewPhoto(Number(button.dataset.step)));
  });
  story.addEventListener('keydown', event => {
    if (event.metaKey || event.ctrlKey || event.altKey || event.shiftKey ||
        !['ArrowLeft', 'ArrowRight'].includes(event.key)) return;
    event.preventDefault();
    const direction = event.key === 'ArrowRight' ? 1 : -1;
    if (views.contains(event.target)) viewPhoto(direction);
    else stepStory(direction);
  });
  let swipe;
  panel.addEventListener('pointerdown', event => {
    swipe = null;
    if (event.pointerType !== 'touch' || !event.isPrimary || event.target.closest('button,a')) return;
    swipe = {id: event.pointerId, x: event.clientX, y: event.clientY};
  });
  panel.addEventListener('pointercancel', () => { swipe = null; });
  panel.addEventListener('pointerup', event => {
    if (!swipe || event.pointerId !== swipe.id) return;
    const dx = event.clientX - swipe.x;
    const dy = event.clientY - swipe.y;
    swipe = null;
    if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.7) stepStory(dx < 0 ? 1 : -1);
  });
  story.addEventListener('click', event => {
    if (event.target === story) story.close();
  });
  story.addEventListener('close', () => {
    origin?.focus({preventScroll: true});
    origin = null;
  });
  result.addEventListener('click', () => {
    origin = null;
    story.close();
    document.querySelector('#genesis-tab[aria-selected="false"]')?.click();
  });
})();
