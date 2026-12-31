(() => {
  'use strict';
  const dialog = document.getElementById('ticket');
  const find = selector => dialog.querySelector(selector);
  const panels = [...dialog.querySelectorAll('.ticket-panel')];
  const steps = [...dialog.querySelectorAll('.ticket-steps span')];
  const form = find('form');
  const { game, discord, brief } = form.elements;
  const status = find('#ticket-status');
  const send = find('#send-ticket');
  const error = find('#ticket-error');
  const heading = find('#ticket-title');
  const labels = ['What do you need?', 'Tell me about your game.', 'Check your ticket.', 'Ticket sent.'];
  const endpoint = location.hostname === 'dindodude.github.io'
    ? 'https://kingbetter.idreesrah0.chatgpt.site/api/tickets'
    : './api/tickets';
  const local = location.protocol === 'file:' || ['127.0.0.1', 'localhost'].includes(location.hostname);
  const icons = [
    'M3 11a9 9 0 1 1 2 7M3 4v7h7m1 4 5-6',
    'M9 5H5a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-4M9 3h6v4H9zM8 14l3 3 5-6',
    'M20 9V7H5a2 2 0 0 1 0-4h12v4M3 5v14a2 2 0 0 0 2 2h15v-5m1-5h-5a2.5 2.5 0 0 0 0 5h5z',
    'M3 3v18h18M8 16v-4m5 4V5m5 11V9',
    'M3 17l7-7 4 4 7-9m-6 0h6v6',
    'M4 4h16a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1H9l-6 4V5a1 1 0 0 1 1-1ZM8 11h.1m3.9 0h.1m3.9 0h.1'
  ];
  let service = '', activeStep = 0, mode = 'offline', busy = false, origin, sequence = 0;
  const offers = [...document.querySelectorAll('.offers details')];
  function button(label, cls, parent, onClick) {
    const el = document.createElement('button');
    el.type = 'button';
    el.className = cls;
    el.textContent = label;
    el.addEventListener('click', onClick);
    parent.append(el);
    return el;
  }
  const names = offers.map(offer => {
    const label = offer.querySelector('summary span').textContent;
    const choice = button('Request this service', 'request-service', offer, () => open(choice, label));
    choice.setAttribute('aria-label', 'Request this service: ' + label);
    choice.setAttribute('aria-haspopup', 'dialog');
    return label;
  });
  names.push('Something else');
  names.forEach((name, i) => {
    const choice = button(name, 'ticket-choice', find('.ticket-choices'), () => {
      service = name;
      show(1);
    });
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('aria-hidden', 'true');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('class', 'icon');
    const path = document.createElementNS(svg.namespaceURI, 'path');
    path.setAttribute('d', icons[i]);
    svg.append(path);
    choice.prepend(svg);
  });

  function setMode(next) {
    mode = next;
    status.textContent = {
      checking:'Checking Discord…', live:'Private Discord ticket', preview:'Preview only. Nothing will be sent.',
      offline:'Direct delivery is offline.'
    }[mode];
    status.dataset.mode = mode;
    find('#review-intro').textContent = {
      checking:'Checking whether I can receive tickets right now.',
      live:'I’ll receive these details in a private Discord channel and use your username to reply.',
      preview:'This is how your ticket would look in Discord. This preview won’t send a message.',
      offline:'I can’t receive tickets here right now. Copy your details and contact me on Discord.'
    }[mode];
    send.disabled = mode === 'checking';
    send.textContent = {checking:'Checking…', live:'Send ticket', preview:'Finish preview', offline:'Copy ticket'}[mode];
  }
  async function checkDelivery() {
    const id = ++sequence;
    if (local) { setMode('preview'); return; }
    setMode('checking');
    try {
      const response = await fetch(endpoint, {cache:'no-store', credentials:'omit', redirect:'error', signal:AbortSignal.timeout(6500)});
      const data = response.ok && await response.json();
      if (sequence === id) setMode(data?.mode === 'live' ? 'live' : 'offline');
    } catch { if (sequence === id) setMode('offline'); }
  }
  function values() {
    return {service, game:game.value.trim(), discord:discord.value.trim().replace(/^@/, '').toLowerCase(),
      brief:brief.value.trim(), website:form.elements.website.value};
  }
  function show(step) {
    activeStep = step;
    steps.forEach((item, i) => item.classList.toggle('active', i <= step));
    heading.textContent = labels[step];
    panels.forEach((panel, i) => panel.hidden = i !== step);
    find('.ticket-selected strong').textContent = service;
    error.textContent = '';
    if (step === 2) {
      const v = values();
      find('#review-game').textContent = v.game;
      find('#review-service').textContent = service;
      find('#review-discord').textContent = '@' + v.discord;
      find('#review-brief').textContent = v.brief;
    }
    dialog.scrollTop = 0;
    if (dialog.open) heading.focus({preventScroll:true});
  }
  function open(trigger, selected) {
    if (dialog.open || busy) return;
    origin = trigger;
    service = selected || '';
    checkDelivery();
    show(selected ? 1 : 0);
    dialog.showModal();
    heading.focus({preventScroll:true});
  }
  document.querySelectorAll('[data-ticket]').forEach(link => {
    link.setAttribute('aria-haspopup', 'dialog');
    link.addEventListener('click', e => {
      if (e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
      e.preventDefault();
      open(link);
    });
  });
  function fromLink() { if (location.hash === '#ticket') open(null); }
  window.addEventListener('hashchange', fromLink);
  fromLink();
  const close = () => { if (!busy) dialog.close(); };
  find('.ticket-close').addEventListener('click', close);
  find('.ticket-done').addEventListener('click', close);
  dialog.addEventListener('cancel', e => { if (busy) e.preventDefault(); });
  dialog.addEventListener('click', e => { if (e.target === dialog) close(); });
  dialog.addEventListener('close', () => {
    ++sequence;
    if (location.hash === '#ticket') history.replaceState(null, '', location.href.split('#')[0]);
    (origin || document.querySelector('.hero [data-ticket]')).focus({preventScroll:true});
  });
  find('.change-service').addEventListener('click', () => show(0));
  dialog.querySelectorAll('.ticket-back').forEach(b => b.addEventListener('click', () => show(activeStep - 1)));
  function count() { find('.brief-count').textContent = brief.value.length.toLocaleString('en-US') + ' / 1,200'; }
  form.addEventListener('input', e => { e.target.setCustomValidity(''); count(); });
  form.addEventListener('submit', e => {
    e.preventDefault();
    const v = values();
    game.setCustomValidity(v.game ? '' : 'Enter a game or project name.');
    discord.setCustomValidity(/^[a-z0-9._]{2,32}$/.test(v.discord) && !v.discord.includes('..')
      ? '' : 'Enter a Discord username with 2 to 32 letters, numbers, periods or underscores.');
    brief.setCustomValidity(v.brief.length >= 20 ? '' : 'Tell me a bit more. Please use at least 20 characters.');
    if (form.reportValidity()) show(2);
  });
  function done(reference) {
    labels[3] = reference ? 'Ticket sent.' : 'Preview complete.';
    show(3);
    find('.ticket-receipt').textContent = reference || 'Test ticket';
    find('#ticket-result').textContent = reference
      ? 'Your ticket reached my Discord. Keep this number handy and check your Discord friend requests and messages for my reply.'
      : 'Nothing was sent to Discord. Close this window to return to the portfolio.';
    form.reset(); count();
    for (const sel of ['#review-game','#review-discord','#review-service','#review-brief']) find(sel).textContent = '';
  }
  send.addEventListener('click', async () => {
    if (busy || activeStep !== 2 || mode === 'checking') return;
    const v = values();
    if (mode === 'preview') { done(); return; }
    if (mode === 'offline') {
      try {
        await navigator.clipboard.writeText([v.game, v.service, '@' + v.discord, v.brief].join('\n'));
        send.textContent = 'Ticket copied';
      } catch {
        window.getSelection().selectAllChildren(find('.ticket-card'));
        error.textContent = 'Copy the selected text and contact me on Discord.';
      }
      return;
    }
    busy = true;
    const lock = [send, find('.ticket-close'), panels[2].querySelector('.ticket-back')];
    lock.forEach(b => b.disabled = true);
    send.textContent = 'Sending…';
    error.textContent = '';
    try {
      const response = await fetch(endpoint, {method:'POST', credentials:'omit', redirect:'error',
        headers:{'Content-Type':'application/json'}, body:JSON.stringify(v), signal:AbortSignal.timeout(14000)});
      const body = await response.json();
      if (response.ok && body.sent === true && /^KB-[A-Z0-9]{8}$/.test(body.reference)) {
        done(body.reference);
      } else if (response.status === 503) {
        setMode('offline');
      } else {
        error.textContent = ({
          429:'Too many requests. Please wait a minute before trying again.',
          409:'This ticket was recently submitted. Check Discord before sending another.',
          400:'Check your username and project details, then try again.'
        })[response.status] || 'I couldn’t confirm delivery. Check Discord before trying again.';
      }
    } catch {
      error.textContent = 'I couldn’t confirm delivery. Check Discord before trying again.';
    } finally {
      busy = false;
      lock.forEach(b => b.disabled = false);
      if (mode === 'live') send.textContent = 'Send ticket';
    }
  });
})();
