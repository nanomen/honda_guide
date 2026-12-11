const model = new URLSearchParams(location.search).get('car') === 'freed' ? 'freed' : 'stepwgn';
const car = cars[model];
document.body.dataset.car = model;
document.querySelector(`[data-model="${model}"]`).setAttribute('aria-current', 'page');
document.title = `Honda ${car.name} ${car.body} — справочник владельца`;
document.querySelector('.hero h1').innerHTML = `Honda<br>${car.name} <em>${car.body}</em>`;
document.querySelector('.hero-copy p').textContent = car.intro;
document.querySelector('.eyebrow').innerHTML = '<span></span>' + car.edition.toUpperCase();
const hero = document.querySelector('.hero-image img');
hero.src = car.image;
hero.alt = car.alt;
document.querySelector('.hero-image figcaption').innerHTML = `${car.name.toUpperCase()} / ${car.body} <span>JAPAN · JDM</span>`;
const specValues = document.querySelectorAll('.specs strong');
specValues[0].textContent = car.body;
specValues[1].textContent = car.engine;
specValues[1].nextElementSibling.textContent = car.power;
specValues[3].textContent = car.tyres;

const baseGuides = model === 'freed'
  ? [...freedGuides, ...stepGuides.filter(([id]) => id === 'audio' || id === 'driving')]
  : stepGuides;
const guides = [
  ...baseGuides.filter(([id]) => id !== 'sources'),
  ['seats', 'Компоновка салона и багажник', cabinGuide(car)],
  ['accessories', 'Аксессуары для ' + car.name, accessoryGuide(car)],
  ['services', 'Клубные и профильные сервисы Москвы и области', serviceGuide],
  ['owners', 'Практика владельцев ' + car.name, ownerNotes[model] +
    '<p class="source-note">Для этих записей DRIVE2 были доступны индексированные фрагменты. Ссылки ведут к полным бортжурналам.</p>'],
  baseGuides.find(([id]) => id === 'sources')
];

const icons = {
  search: '<circle cx="10.5" cy="10.5" r="5.5"/><path d="m15 15 4 4"/>',
  diagonal: '<path d="M6 18 18 6M8 6h10v10"/>',
  file: '<path d="M6 3h8l4 4v14H6zM14 3v5h4M9 12h6M9 16h6"/>',
  wheel: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="3"/><path d="M12 3v6m0 6v6M3 12h6m6 0h6"/>',
  battery: '<path d="M3 7h18v12H3zM7 7V4h3m4 0h3v3M7 13h4m-2-2v4m5-2h4"/>',
  drop: '<path d="M12 3C10 7 5 11 5 15a7 7 0 0 0 14 0c0-4-5-8-7-12ZM8 15a4 4 0 0 0 4 4"/>',
  seat: '<path d="m5 4 2 10h10a3 3 0 0 1 3 3v2H7a2 2 0 0 1-2-2L3 5z"/>',
  bag: '<path d="M4 8h16v12H4zM8 8V6a4 4 0 0 1 8 0v2"/>',
  pin: '<path d="M19 10c0 6-7 11-7 11S5 16 5 10a7 7 0 1 1 14 0z"/><circle cx="12" cy="10" r="2"/>',
  parts: '<path d="m12 2 9 5v10l-9 5-9-5V7zM3 7l9 5 9-5m-9 5v10M7 5l9 5"/>',
  wrench: '<path d="M20 4a6 6 0 0 1-7.6 7.5L6 18a2.1 2.1 0 0 1-3-3l6.5-6.4A6 6 0 0 1 17 1l-4 4 3 3z"/>',
  road: '<path d="m8 3-4 18M16 3l4 18M12 3v3m0 4v4m0 4v3"/>'
};
document.querySelectorAll('[data-icon]').forEach(element => {
  element.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + icons[element.dataset.icon] + '</svg>';
});

const articles = document.querySelector('#guide-list');
for (const [id, title, content] of guides) {
  const section = document.createElement('details');
  section.id = id;
  const summary = document.createElement('summary');
  summary.textContent = title;
  const body = document.createElement('div');
  body.className = 'article';
  body.innerHTML = content;
  section.append(summary, body);
  articles.append(section);
}
const workshop = initWorkshop(model, car);
function showLinkedArticle() {
  const id = location.hash.slice(1);
  workshop.reveal(id);
  const section = document.getElementById(id);
  if (section?.tagName === 'DETAILS') section.open = true;
  const workshopSection = id === 'parts' || id.startsWith('part-') ? 'parts'
    : id === 'repairs' || id.startsWith('diy-') ? 'repairs' : '';
  document.querySelectorAll('[data-model]').forEach(link => {
    const sharedJob = id.startsWith('diy-') && repairsFor(link.dataset.model).some(job => 'diy-' + job.id === id);
    const destination = sharedJob ? id : workshopSection;
    link.href = '?car=' + link.dataset.model + (destination ? '#' + destination : '');
  });
  document.querySelectorAll('.bar nav a').forEach(link => {
    const activeSection = id === 'dictionary' ? id : workshopSection === 'parts' ? 'parts'
      : !id || id === 'top' ? 'top' : 'topics';
    const active = link.hash === '#' + activeSection;
    link.classList.toggle('active', active);
    if (active) link.setAttribute('aria-current', 'location');
    else link.removeAttribute('aria-current');
  });
}
document.addEventListener('click', event => {
  const link = event.target.closest('a[href^="#"]');
  if (!link) return;
  workshop.reveal(link.hash.slice(1));
  const section = document.getElementById(link.hash.slice(1));
  if (section?.tagName === 'DETAILS') section.open = true;
});
window.addEventListener('hashchange', showLinkedArticle);
showLinkedArticle();

const termInput = document.querySelector('#term-search');
const termBody = document.querySelector('#terms');
const termCount = document.querySelector('#term-count');
const more = document.querySelector('#more');
const filters = document.querySelector('#filters');
const entries = Object.entries(glossary).flatMap(([category, lines]) =>
  lines.split('\n').map(line => ({category, values: line.split('|')}))
);
let category = 'Все';
let expanded = false;
const normalize = value => value.toLowerCase().replaceAll('ё', 'е').normalize('NFKC').trim();
const matches = (text, query) => normalize(query).split(/\s+/).every(word => normalize(text).includes(word));

function renderDictionary() {
  const found = entries.filter(entry => (category === 'Все' || entry.category === category) &&
    matches(entry.values.join(' ') + ' ' + entry.category, termInput.value));
  const visible = expanded ? found : found.slice(0, 8);
  termBody.replaceChildren(...visible.map(entry => {
    const row = document.createElement('tr');
    for (const [index, value] of entry.values.entries()) {
      const cell = row.insertCell();
      if (index === 0) cell.lang = 'ja';
      cell.textContent = value;
    }
    return row;
  }));
  termCount.textContent = found.length ? 'Показано ' + visible.length + ' из ' + found.length : 'Совпадений нет. Попробуйте часть надписи.';
  more.hidden = found.length <= 8;
  more.textContent = expanded ? 'Свернуть список ↑' : 'Показать все термины ↓';
  filters.querySelectorAll('button').forEach(button => {
    button.setAttribute('aria-pressed', String(button.textContent === category));
  });
}
for (const name of ['Все', ...Object.keys(glossary)]) {
  const button = document.createElement('button');
  button.type = 'button';
  button.textContent = name;
  button.addEventListener('click', () => {
    category = name;
    expanded = false;
    renderDictionary();
  });
  filters.append(button);
}
termInput.addEventListener('input', () => {
  expanded = false;
  renderDictionary();
});
more.addEventListener('click', () => {
  expanded = !expanded;
  renderDictionary();
  if (!expanded) termCount.scrollIntoView({block:'nearest'});
});
renderDictionary();

const dialog = document.querySelector('#search-dialog');
const globalInput = document.querySelector('#global-search');
const results = document.querySelector('#results');
const articleResults = guides.map(([id, title]) => ({
  id, title, description: 'Раздел энциклопедии',
  search: title + ' ' + document.querySelector('#' + id + ' .article').textContent
}));
const termResults = entries.map(({category, values}) => ({
  id: 'dictionary', title: values[0] + ' — ' + values[1], description: category,
  search: values.join(' ') + ' ' + category, term: values[0]
}));

function renderSearch() {
  const query = globalInput.value.trim();
  const titleMatches = termResults.filter(item => matches(item.title, query));
  const articleMatches = articleResults.filter(item => matches(item.search, query));
  const descriptionMatches = termResults.filter(item =>
    !matches(item.title, query) && matches(item.search, query)
  );
  const found = query ? [...titleMatches, ...workshop.search(query), ...articleMatches, ...descriptionMatches] : articleResults;
  results.replaceChildren(...found.map(item => {
    const link = document.createElement('a');
    link.href = '#' + item.id;
    link.textContent = item.title;
    const subtitle = document.createElement('small');
    subtitle.textContent = item.description;
    link.append(subtitle);
    link.addEventListener('click', () => {
      if (item.term) {
        category = 'Все';
        termInput.value = item.term;
        expanded = false;
        renderDictionary();
      }
      dialog.close();
    });
    return link;
  }));
  if (!found.length) results.textContent = 'Совпадений нет. Попробуйте другой запрос.';
}
function openSearch() {
  if (dialog.open) return;
  globalInput.value = '';
  renderSearch();
  dialog.showModal();
  globalInput.focus();
}
document.querySelector('#search-open').addEventListener('click', openSearch);
globalInput.addEventListener('input', renderSearch);
document.addEventListener('keydown', event => {
  if (event.key === '/' && !event.ctrlKey && !event.metaKey &&
      !event.altKey && !event.target.closest('input, textarea, [contenteditable]') && !dialog.open) {
    event.preventDefault();
    openSearch();
  }
});
