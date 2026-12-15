// Скрипты загружаются с defer. Данные выбираются по вкладке автомобиля.
function initWorkshop(model, car) {
  const groups = partsFor(model);
  const jobs = repairsFor(model);
  const records = [];
  const jobResults = [];
  const search = document.getElementById('parts-search');
  const select = document.getElementById('parts-group');
  const count = document.getElementById('parts-count');
  const more = document.getElementById('parts-more');
  const reset = document.getElementById('parts-reset');
  const list = document.getElementById('parts-list');
  const repairList = document.getElementById('repair-list');
  const make = car.make || 'Honda';
  const modelName = make + ' ' + car.name + ' ' + car.body + (model === 'rapid' ? ' · 2014–2015' : model === 'freed' ? ' · 2017' : model === 'qashqai' ? ' · 2011' : '');
  document.querySelectorAll('[data-workshop-model]').forEach(label => {
    label.textContent = modelName.toUpperCase();
  });

  function el(tag, text, className) {
    const element = document.createElement(tag);
    if (text) element.textContent = text;
    if (className) element.className = className;
    return element;
  }

  function link(label, url) {
    const anchor = el('a', label);
    anchor.href = url;
    return anchor;
  }

  function linkList(links) {
    const ul = el('ul', '', 'workshop-links');
    for (const [label, url] of links) {
      const li = el('li');
      li.append(link(label, url));
      ul.append(li);
    }
    return ul;
  }

  function normalizeText(value) {
    return value.normalize('NFKC').toLowerCase().replaceAll('ё', 'е').replace(/[‐‑‒–—−]/g, '-').trim();
  }

  function words(value) {
    return normalizeText(value).split(/[\s/+-]+/).filter(Boolean);
  }

  const nissan = model === 'qashqai';
  const access = model === 'freed' ? 'freed/2019/' : 'stepwgn/2017/';
  const factory = document.getElementById('catalog-sources');
  const info = el('details', '', 'fit-help');
  info.append(el('summary', 'Каталоги, руководства и происхождение номеров'));
  const sourceLinks = model === 'rapid' ? rapidCatalogLinks : nissan ? [
    ['Руководство Nissan J10 на русском, PDF у дилера', qManual],
    ['7zap · независимый каталог схем и оригинальных деталей J10', qCatalogue]
  ] : [
    partSources[model === 'freed' ? 'gbManual' : 'rpManual'],
    ['Honda Access · заводской каталог аксессуаров и диапазоны кузовов', 'https://www.honda.co.jp/ACCESS/auto-archive/' + access],
    ['Honda · официальный раздел запасных частей и расходников', 'https://www.honda.co.jp/auto-parts/']
  ];
  const scope = model === 'rapid' ? rapidCatalogScope : nissan ? 'Вкладка относится к J10 2011 года с HR16DE, 5МТ и передним приводом. 7zap показывает схемы семейства, а карточки поставщиков дают номера для предварительного подбора.'
    : 'Honda публикует руководства с характеристиками и отдельные каталоги аксессуаров. Для ремонтных деталей здесь указан источник каждого номера. Открытый полный заводской каталог ремонтных деталей по номеру кузова для этой модели подтвердить не удалось.';
  const fitRange = model === 'freed' ? 'Архив Honda Access охватывает в том числе GB5-100 и GB5-600. Выпуск каталога — май 2019 года.'
    : 'Выпуск Honda Access за февраль 2017 года охватывает RP1-110. Диапазоны других выпусков проверяйте отдельно.';
  info.append(el('p', scope));
  if (make === 'Honda') info.append(el('p', fitRange));
  info.append(linkList(sourceLinks));
  factory.append(info);

  function provenance(key) {
    if (partSources[key][2]) return partSources[key][2];
    if (['rpAccess','gbAccess'].includes(key)) return 'Заводской каталог Honda Access';
    if (['qManual','gbManual','rpManual','gbKey','gbHead'].includes(key)) return 'Руководство автопроизводителя';
    if (['gbWiper','gbBattery','rpBattery'].includes(key)) return 'Каталог производителя компонента';
    if (key === 'gbLog' || partSources[key][1].includes('stepwgn-rp.ru')) return 'Справочник владельцев';
    return 'Подбор сервиса или продавца';
  }

  function makeCard(item, group) {
    const card = el('details', '', 'part-card');
    card.id = 'part-' + item.number.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/-$/, '');
    const summary = el('summary');
    summary.append(el('small', group), el('strong', item.name), el('code', item.number));
    const panel = el('div', '', 'part-body');
    const facts = el('dl', '', 'part-facts');
    facts.append(el('dt', item.kind || 'Номер ' + make + ' в подборе'), el('dd', (item.brand || make) + ' · ' + item.number),
      el('dt', 'Источник номера'), el('dd', provenance(item.source)),
      el('dt', 'Количество / поставка'), el('dd', item.quantity));
    if (item.alternatives?.length) facts.append(el('dt', 'Аналоги и варианты'), el('dd', item.alternatives.join(' · ')));
    panel.append(facts, el('p', item.note), el('h3', 'Где сверить'));
    const sourceKeys = new Set([item.source, item.extraSource].filter(Boolean));
    panel.append(linkList(Array.from(sourceKeys, key => partSources[key])));
    if (item.job) {
      const job = jobs.find(entry => entry.id === item.job);
      panel.append(link('Инструкция · ' + job.name, '#diy-' + job.id));
    }
    const permalink = link('Ссылка на деталь', '#' + card.id);
    permalink.className = 'part-permalink';
    panel.append(permalink);
    card.append(summary, panel);
    return card;
  }

  for (const [group, items] of Object.entries(groups)) {
    select.add(new Option(group, group));
    for (const item of items) {
      const card = makeCard(item, group);
      list.append(card);
      const codes = [item.number, ...(item.alternatives || [])];
      const revisions = item.note.match(/\b[A-Z0-9]+(?:-[A-Z0-9]+)+\b/g) || [];
      const haystack = [item.name, group, item.note, item.brand || make, ...codes].join(' ');
      records.push({
        item, group, card, id: card.id, title: item.name + ' · ' + item.number,
        description: modelName + ' / ' + group, text: normalizeText(haystack),
        compact: [...codes, ...revisions].map(code => words(code).join('').replaceAll('.', '')).join(' ')
      });
    }
  }

  for (const job of jobs) {
    const details = el('details');
    details.id = 'diy-' + job.id;
    const summary = el('summary', job.name);
    const article = el('div', '', 'article');
    article.append(el('h3', 'Когда пригодится'), el('p', job.reason),
      el('h3', 'Что подготовить'), el('p', job.tools));
    const parts = records.filter(record => record.item.job === job.id);
    if (parts.length) article.append(el('h3', 'Детали для этой работы'),
      linkList(parts.map(record => [record.title, '#' + record.id])));
    article.append(el('h3', 'Порядок работы'));
    const steps = el('ol', '', 'job-steps');
    for (const step of job.steps) steps.append(el('li', step));
    article.append(steps, el('h3', 'Как проверить результат'), el('p', job.check),
      el('h3', 'Источники и иллюстрации'), linkList(job.sources));
    details.append(summary, article);
    repairList.append(details);
    jobResults.push({ id: details.id, title: job.name, description: 'Самостоятельный ремонт / ' + job.area,
      text: normalizeText([job.name, job.area, job.reason, job.tools, ...job.steps, job.check].join(' ')) });
  }

  function findParts(query) {
    const terms = words(query);
    return records.filter(record => terms.every(term => record.text.includes(term) || record.compact.includes(term.replaceAll('.', '') || term)));
  }

  let expanded = false;
  function render() {
    const found = findParts(search.value).filter(record => !select.value || record.group === select.value);
    const visible = new Set(expanded ? found : found.slice(0, 8));
    for (const record of records) record.card.hidden = !visible.has(record);
    count.textContent = found.length
      ? 'Показано ' + visible.size + ' из ' + found.length + ' · ' + car.body
      : 'Совпадений нет. Проверьте артикул или выберите другой узел.';
    more.hidden = found.length <= 8;
    more.textContent = expanded ? 'Свернуть список ↑' : 'Показать все детали (' + found.length + ') ↓';
    reset.hidden = !search.value && !select.value;
  }
  function refilter() {
    expanded = false;
    render();
  }
  select.addEventListener('change', refilter);
  search.addEventListener('input', refilter);
  reset.addEventListener('click', () => {
    search.value = '';
    select.value = '';
    refilter();
    search.focus();
  });
  more.addEventListener('click', () => {
    expanded = !expanded;
    render();
    if (!expanded) count.scrollIntoView({block: 'nearest'});
  });
  render();

  return {
    search(query) {
      const terms = words(query);
      return [...findParts(query), ...jobResults.filter(job => terms.every(term => job.text.includes(term)))];
    },
    reveal(id) {
      const record = records.find(entry => entry.id === id);
      if (record?.card.hidden) {
        search.value = '';
        select.value = record.group;
        expanded = true;
        render();
      }
    }
  };
}
