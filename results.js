(() => {
  const group = document.querySelector('#results .result-tabs');
  if (!group) return;
  const tabs = [...group.querySelectorAll('a')];
  const panels = tabs.map(tab => document.getElementById(tab.hash.slice(1)));
  if (!tabs.length || panels.some(panel => !panel)) return;

  function show(index) {
    tabs.forEach((tab, i) => {
      const selected = index === i;
      tab.setAttribute('aria-selected', String(selected));
      tab.tabIndex = selected ? 0 : -1;
      panels[i].hidden = !selected;
    });
  }

  group.setAttribute('role', 'tablist');
  tabs.forEach((tab, index) => {
    tab.setAttribute('role', 'tab');
    tab.setAttribute('aria-controls', panels[index].id);
    panels[index].setAttribute('role', 'tabpanel');
    panels[index].tabIndex = 0;
    tab.addEventListener('click', event => {
      event.preventDefault();
      show(index);
    });
    tab.addEventListener('keydown', event => {
      let next;
      switch (event.key) {
        case 'ArrowRight': next = (index + 1) % tabs.length; break;
        case 'ArrowLeft': next = (index - 1 + tabs.length) % tabs.length; break;
        case 'Home': next = 0; break;
        case 'End': next = tabs.length - 1; break;
        case ' ': next = index; break;
        default: return;
      }
      event.preventDefault();
      show(next);
      tabs[next].focus({ preventScroll: true });
    });
  });

  function followAnchor() {
    const target = tabs.findIndex(tab => tab.hash === location.hash);
    if (target >= 0) show(target);
  }

  // The snapshot has one reading per metric. Explain the selected value in context.
  const snapshot = document.querySelector('#genesis-report .result-stats');
  const explain = [
    value => `${value} different players visited Jurassic Genesis that day.`,
    value => `${value} players were in the game at the same time.`,
    value => `Players spent an average of ${value} in the game.`,
    value => `${value} of new players returned the day after their first visit.`
  ];
  if (snapshot && snapshot.children.length === explain.length) {
    const detail = document.createElement('p');
    detail.id = 'metric-detail';
    detail.setAttribute('role', 'status');
    snapshot.after(detail);
    const controls = [...snapshot.querySelectorAll('dt')].map((term, i) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.setAttribute('aria-controls', detail.id);
      button.append(...term.childNodes);
      term.append(button);
      button.addEventListener('click', () => select(i));
      return button;
    });
    function select(index) {
      controls.forEach((button, i) => {
        button.setAttribute('aria-pressed', String(i === index));
        button.closest('div').classList.toggle('metric-selected', i === index);
      });
      detail.textContent = explain[index](snapshot.children[index].querySelector('dd').textContent.trim());
    }
    snapshot.classList.add('interactive-stats');
    select(0);
  }

  const table = document.querySelector('#roster-report table');
  if (table) {
    const wrapper = document.createElement('div');
    const bar = document.createElement('div');
    bar.className = 'metric-controls';
    bar.innerHTML = `<strong>Player metrics</strong>
      <div role="group" aria-label="View player metrics">
        <button type="button" aria-pressed="true"><svg aria-hidden="true" viewBox="0 0 20 20"><rect x="2" y="3" width="16" height="14" rx="2"/><path d="M2 8h16M2 12.5h16M8 8v9"/></svg>Table</button>
        <button type="button" aria-pressed="false"><svg aria-hidden="true" viewBox="0 0 20 20"><path d="M3 3v14h15M6 5h8M6 9h11M6 13h5"/></svg>Chart</button>
      </div>`;
    table.before(wrapper);
    wrapper.append(bar, table);
    // Keep a single data source and a common zero baseline per unit.
    const metrics = [...table.tBodies[0].rows].map(row => {
      const values = [...row.cells].slice(1).map(cell => parseFloat(cell.textContent.replace(/[↑↓]/g, '')));
      return { row, values, percent: row.cells[1].textContent.includes('%') };
    });
    for (const { row, values, percent } of metrics) {
      const max = Math.ceil(Math.max(1, ...metrics.filter(m => m.percent === percent).flatMap(m => m.values)));
      const chart = document.createElement('tr');
      chart.className = 'metric-bars';
      chart.setAttribute('aria-hidden', 'true');
      const cell = chart.insertCell();
      cell.colSpan = 3;
      for (const value of values) {
        const line = document.createElement('div');
        line.style.width = `${value / max * 100}%`;
        cell.append(line);
      }
      row.after(chart);
    }
    const buttons = bar.querySelectorAll('button');
    buttons.forEach((button, index) => button.addEventListener('click', () => {
      buttons.forEach((item, i) => item.setAttribute('aria-pressed', String(i === index)));
      table.classList.toggle('chart-mode', index === 1);
    }));
  }

  show(0);
  followAnchor();
  window.addEventListener('hashchange', followAnchor);
})();
