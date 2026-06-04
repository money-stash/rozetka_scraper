const I18N = {
  uk: {
    headerSub:           'Моніторинг парсингу в реальному часі',
    newJobTitle:         'Новий парсинг',
    maxPagesPlaceholder: 'Макс. сторінок (∞)',
    btnStart:            '▶ Запустити',
    statTotal:           'Всього товарів',
    statJobs:            'Завдань',
    statRunning:         'Активних',
    statDone:            'Завершених',
    sectionJobs:         'Завдання',
    emptyJobs:           'Поки немає завдань. Вставте посилання вище і натисніть «Запустити».',
    labelPages:          'Сторінок:',
    labelProducts:       'Товарів:',
    sectionLog:          'Лог',
    sectionProducts:     'Товари',
    btnJSON:             '⬇ JSON',
    btnCSV:              '⬇ CSV',
    btnCancel:           '✕ Скасувати',
    alertUrl:            'Введіть посилання',
    statusRunning:       '▶ Працює',
    statusDone:          '✓ Готово',
    statusPending:       '⏳ Очікує',
    statusError:         '✕ Помилка',
    statusCancelled:     '✕ Скасовано',
  },
  en: {
    headerSub:           'Real-time scraping monitor',
    newJobTitle:         'New Scraping Job',
    maxPagesPlaceholder: 'Max pages (∞)',
    btnStart:            '▶ Start',
    statTotal:           'Total products',
    statJobs:            'Jobs',
    statRunning:         'Running',
    statDone:            'Completed',
    sectionJobs:         'Jobs',
    emptyJobs:           'No jobs yet. Paste a link above and click Start.',
    labelPages:          'Pages:',
    labelProducts:       'Products:',
    sectionLog:          'Log',
    sectionProducts:     'Products',
    btnJSON:             '⬇ JSON',
    btnCSV:              '⬇ CSV',
    btnCancel:           '✕ Cancel',
    alertUrl:            'Please enter a URL',
    statusRunning:       '▶ Running',
    statusDone:          '✓ Done',
    statusPending:       '⏳ Pending',
    statusError:         '✕ Error',
    statusCancelled:     '✕ Cancelled',
  },
};

let lang = localStorage.getItem('lang') || 'uk';

const t = key => (I18N[lang] ?? I18N.uk)[key] ?? key;

function setLang(l) {
  lang = l;
  localStorage.setItem('lang', l);
  document.getElementById('lang-uk').classList.toggle('active', l === 'uk');
  document.getElementById('lang-en').classList.toggle('active', l === 'en');
  applyI18n();
}

function applyI18n() {
  document.querySelectorAll('[data-i18n]').forEach(el => {
    el.textContent = t(el.dataset.i18n);
  });
  document.querySelectorAll('[data-i18n-placeholder]').forEach(el => {
    el.placeholder = t(el.dataset.i18nPlaceholder);
  });

  const selectors = {
    '[data-i18n-label-pages]':    'labelPages',
    '[data-i18n-label-products]': 'labelProducts',
    '[data-i18n-section-log]':    'sectionLog',
    '[data-i18n-section-prods]':  'sectionProducts',
    '[data-i18n-btn-json]':       'btnJSON',
    '[data-i18n-btn-csv]':        'btnCSV',
    '[data-i18n-btn-cancel]':     'btnCancel',
  };
  for (const [sel, key] of Object.entries(selectors)) {
    document.querySelectorAll(sel).forEach(el => { el.textContent = t(key); });
  }

  document.querySelectorAll('.badge').forEach(el => {
    const status = [...el.classList].find(c =>
      ['running', 'done', 'pending', 'error', 'cancelled'].includes(c)
    );
    if (status) el.textContent = statusLabel(status);
  });
}

function statusLabel(s) {
  const keys = {
    running: 'statusRunning', done: 'statusDone',
    pending: 'statusPending', error: 'statusError', cancelled: 'statusCancelled',
  };
  return keys[s] ? t(keys[s]) : s;
}


const state = {};

async function startJob() {
  const url = document.getElementById('url').value.trim();
  const maxPages = document.getElementById('maxPages').value;
  if (!url) { alert(t('alertUrl')); return; }

  const res = await fetch('/api/jobs', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ url, max_pages: maxPages || null }),
  });
  const { job_id } = await res.json();

  document.getElementById('url').value = '';
  document.getElementById('maxPages').value = '';
  subscribeJob(job_id);
}

function subscribeJob(jobId) {
  if (!state[jobId]) {
    state[jobId] = {
      meta: { id: jobId, url: '...', status: 'pending', pages_done: 0, total_products: 0 },
      products: [],
      log: [],
    };
  }
  renderJobCard(jobId);

  const ws = new WebSocket(`ws://${location.host}/ws/${jobId}`);
  state[jobId].ws = ws;

  ws.onmessage = ({ data }) => {
    const msg = JSON.parse(data);
    const job = state[jobId];

    if (msg.type === 'init') {
      job.meta = msg.job;
      job.log  = msg.log ?? [];
      renderJobCard(jobId);
      rebuildLog(jobId);
    }
    if (msg.type === 'log') {
      job.log.push(msg.text);
      appendLogLine(jobId, msg.text);
    }
    if (msg.type === 'status') {
      job.meta.status = msg.status;
      if (msg.total != null) job.meta.total_products = msg.total;
      refreshCard(jobId);
    }
    if (msg.type === 'page_done') {
      job.meta.pages_done   = msg.page;
      job.meta.total_products = msg.total;
      msg.products.forEach(p => job.products.push(p));
      refreshCard(jobId);
      appendProductCards(jobId, msg.products);
    }
    updateStats();
  };
}

function renderJobCard(jobId) {
  if (document.getElementById('card-' + jobId)) { refreshCard(jobId); return; }

  const job = state[jobId];
  const el  = document.createElement('div');
  el.className = 'job-card';
  el.id = 'card-' + jobId;

  el.innerHTML = `
    <div class="job-header" onclick="toggleDetail('${jobId}')">
      <div class="status-dot ${job.meta.status}" id="dot-${jobId}"></div>
      <div class="job-url" title="${job.meta.url}">${job.meta.url}</div>
      <div class="job-meta">
        <span class="stat">
          <span data-i18n-label-pages>${t('labelPages')}</span>
          <span id="pages-${jobId}">${job.meta.pages_done}</span>
        </span>
        <span class="stat">
          <span data-i18n-label-products>${t('labelProducts')}</span>
          <span id="count-${jobId}">${job.meta.total_products}</span>
        </span>
        <span class="badge ${job.meta.status}" id="badge-${jobId}">${statusLabel(job.meta.status)}</span>
      </div>
    </div>
    <div class="job-detail" id="detail-${jobId}">
      <div class="detail-grid">
        <div>
          <div class="section-title" style="margin-top:0" data-i18n-section-log>${t('sectionLog')}</div>
          <div class="log-box" id="log-${jobId}"></div>
        </div>
        <div>
          <div class="section-title" style="margin-top:0" data-i18n-section-prods>${t('sectionProducts')}</div>
          <div class="products-grid" id="grid-${jobId}"></div>
        </div>
      </div>
      <div class="actions">
        <button class="btn secondary" onclick="downloadJSON('${jobId}')" data-i18n-btn-json>${t('btnJSON')}</button>
        <button class="btn secondary" onclick="downloadCSV('${jobId}')"  data-i18n-btn-csv>${t('btnCSV')}</button>
        <button class="btn danger"    onclick="cancelJob('${jobId}')"    data-i18n-btn-cancel
                id="cancel-${jobId}">${t('btnCancel')}</button>
      </div>
    </div>`;

  const list  = document.getElementById('jobsList');
  const empty = list.querySelector('.empty');
  if (empty) empty.remove();
  list.prepend(el);

  job.log.forEach(line => appendLogLine(jobId, line));
  appendProductCards(jobId, job.products);
}

function refreshCard(jobId) {
  const job = state[jobId];
  if (!job) return;

  const dot       = document.getElementById('dot-'    + jobId);
  const badge     = document.getElementById('badge-'  + jobId);
  const pages     = document.getElementById('pages-'  + jobId);
  const count     = document.getElementById('count-'  + jobId);
  const card      = document.getElementById('card-'   + jobId);
  const cancelBtn = document.getElementById('cancel-' + jobId);

  if (dot)   dot.className = 'status-dot ' + job.meta.status;
  if (badge) { badge.className = 'badge ' + job.meta.status; badge.textContent = statusLabel(job.meta.status); }
  if (pages) pages.textContent = job.meta.pages_done;
  if (count) count.textContent = job.meta.total_products;
  if (card)  card.classList.toggle('active', job.meta.status === 'running');
  if (cancelBtn) cancelBtn.style.display =
    ['running', 'pending'].includes(job.meta.status) ? '' : 'none';
}

function rebuildLog(jobId) {
  const box = document.getElementById('log-' + jobId);
  if (!box) return;
  box.innerHTML = '';
  state[jobId].log.forEach(line => appendLogLine(jobId, line));
}

function appendLogLine(jobId, line) {
  const box = document.getElementById('log-' + jobId);
  if (!box) return;
  const div = document.createElement('div');
  div.textContent = line;
  if      (line.includes('✅') || line.includes('products')) div.className = 'line-ok';
  else if (line.includes('⚠️') || line.includes('Sleeping')) div.className = 'line-warn';
  else if (line.includes('❌') || line.includes('Error'))    div.className = 'line-err';
  box.appendChild(div);
  box.scrollTop = box.scrollHeight;
}

function appendProductCards(jobId, products) {
  const grid = document.getElementById('grid-' + jobId);
  if (!grid) return;
  products.forEach(p => {
    const a = document.createElement('a');
    a.href      = p.url;
    a.target    = '_blank';
    a.className = 'product-card';
    const price = (p.price || '').split('\n')[0].trim();
    a.innerHTML = `
      <img src="${p.thumbnail}" alt="" loading="lazy" onerror="this.style.display='none'">
      <div class="pname">${p.name}</div>
      <div class="pprice">${price}</div>`;
    grid.appendChild(a);
  });
}

function toggleDetail(jobId) {
  document.getElementById('detail-' + jobId)?.classList.toggle('open');
}

async function cancelJob(jobId) {
  await fetch(`/api/jobs/${jobId}/cancel`, { method: 'POST' });
}

function downloadJSON(jobId) {
  const blob = new Blob(
    [JSON.stringify(state[jobId].products, null, 2)],
    { type: 'application/json' }
  );
  trigger(`rozetka_${jobId.slice(0, 8)}.json`, blob);
}

function downloadCSV(jobId) {
  const rows = [['#', 'Name', 'Price', 'Thumbnail', 'URL']];
  state[jobId].products.forEach((p, i) => {
    const price = (p.price || '').split('\n')[0].trim().replace(',', ';');
    rows.push([i + 1, `"${p.name.replace(/"/g, '""')}"`, `"${price}"`, p.thumbnail, p.url]);
  });
  const csv  = rows.map(r => r.join(',')).join(String.fromCharCode(13, 10));
  const blob = new Blob(['﻿' + csv], { type: 'text/csv' });
  trigger(`rozetka_${jobId.slice(0, 8)}.csv`, blob);
}

function trigger(filename, blob) {
  const a = Object.assign(document.createElement('a'), {
    href: URL.createObjectURL(blob),
    download: filename,
  });
  a.click();
}

function updateStats() {
  let total = 0, running = 0, done = 0;
  Object.values(state).forEach(j => {
    total += j.meta.total_products ?? 0;
    if (j.meta.status === 'running')  running++;
    if (j.meta.status === 'done')     done++;
  });
  document.getElementById('statTotal').textContent   = total.toLocaleString();
  document.getElementById('statJobs').textContent    = Object.keys(state).length;
  document.getElementById('statRunning').textContent = running;
  document.getElementById('statDone').textContent    = done;
}

(async () => {
  setLang(lang);
  const jobs = await fetch('/api/jobs').then(r => r.json());
  for (const job of jobs) {
    state[job.id] = { meta: job, products: [], log: [] };
    renderJobCard(job.id);
    subscribeJob(job.id);
  }
  updateStats();
})();
