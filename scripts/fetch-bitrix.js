// Выгружает из Битрикс24 все сделки двух воронок (лиды и продажи) через
// входящий вебхук. Результат: data/raw/bitrix-leads.json и bitrix-sales.json
// Персональные данные (телефоны, имена) сюда не попадают, только id контакта.
//
// Секрет: BITRIX_WEBHOOK_URL вида https://xxx.bitrix24.kz/rest/1/abcdef123456/

const { readJson, writeRaw, need, sleep } = require('./lib');

let BASE;
let lastCall = 0;

async function call(method, params = {}) {
  // Битрикс разрешает ~2 запроса в секунду
  const wait = 550 - (Date.now() - lastCall);
  if (wait > 0) await sleep(wait);
  lastCall = Date.now();

  for (let attempt = 1; attempt <= 4; attempt++) {
    const r = await fetch(BASE + method + '.json', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(params),
    });
    const text = await r.text();
    let d;
    try { d = JSON.parse(text); } catch { throw new Error(`Bitrix ${method}: не JSON (HTTP ${r.status}): ${text.slice(0, 300)}`); }
    if (d.error === 'QUERY_LIMIT_EXCEEDED' && attempt < 4) { await sleep(2000 * attempt); continue; }
    if (d.error) throw new Error(`Bitrix ${method}: ${d.error} — ${d.error_description || ''}`);
    return d;
  }
}

// Список воронок: пробуем новый метод, потом старый
async function getCategories() {
  const out = [{ id: 0, name: 'Общая' }];
  try {
    const d = await call('crm.category.list', { entityTypeId: 2 });
    const list = (d.result && d.result.categories) || d.result || [];
    list.forEach((c) => { if (Number(c.id) !== 0) out.push({ id: Number(c.id), name: c.name }); });
    return out;
  } catch (e1) {
    try {
      const d = await call('crm.dealcategory.list', {});
      (d.result || []).forEach((c) => out.push({ id: Number(c.ID), name: c.NAME }));
      return out;
    } catch (e2) {
      throw new Error('Не получилось получить список воронок. ' + e1.message + ' | ' + e2.message +
        '. Проверь, что у вебхука есть право CRM и что в секрете адрес вида https://домен/rest/1/код/');
    }
  }
}

async function getStages() {
  // STATUS_ID -> название этапа (для всех воронок: DEAL_STAGE и DEAL_STAGE_<id>)
  const map = {};
  const d = await call('crm.status.list', {});
  (d.result || []).forEach((s) => {
    if (String(s.ENTITY_ID || '').startsWith('DEAL_STAGE')) map[s.STATUS_ID] = s.NAME;
  });
  return map;
}

// Справочник источников: SOURCE_ID -> название («Звонок», «Wapi …» и т.п.)
// Справочник типов сделки: TYPE_ID -> название («Повторная сделка» и т.п.)
// Поле сделки «Тип покрытия» (множественный список). Менеджеры заполняют его в воронке продаж с ноября 2026.
const COVER_FIELD = 'UF_CRM_1554536813864';
async function getCoverTypes() {
  const map = {};
  try {
    const d = await call('crm.deal.fields', {});
    ((d.result || {})[COVER_FIELD] || {}).items?.forEach((i) => { map[i.ID] = i.VALUE; });
  } catch (e) { console.log('Битрикс: справочник «Тип покрытия» не получен: ' + e.message); }
  return map;
}

// Имена ответственных (кто ведёт сделку). Нужен доступ вебхука к «Пользователи»; если его нет — имена из config/managers.json
async function getUsers(ids) {
  const map = {};
  try {
    for (let i = 0; i < ids.length; i += 50) {
      const d = await call('user.get', { filter: { ID: ids.slice(i, i + 50) } });
      (d.result || []).forEach((u) => { map[u.ID] = [u.NAME, u.LAST_NAME].filter(Boolean).join(' ').trim() || ('#' + u.ID); });
    }
  } catch (e) { console.log('Битрикс: имена менеджеров не получены (' + e.message + '), берём из config/managers.json'); }
  return map;
}

async function getTypes() {
  const map = {};
  try {
    const d = await call('crm.status.list', { filter: { ENTITY_ID: 'DEAL_TYPE' } });
    (d.result || []).forEach((s) => { map[s.STATUS_ID] = s.NAME; });
  } catch (e) { console.log('Битрикс: справочник типов сделки не получен: ' + e.message); }
  return map;
}

// Другие карточки контактов с теми же телефонами (дубли клиента под разными id)
async function findContactsByPhones(phones) {
  const ids = new Set();
  try {
    for (let i = 0; i < phones.length; i += 20) {
      const d = await call('crm.duplicate.findbycomm', { type: 'PHONE', values: phones.slice(i, i + 20).map((p) => '+' + p), entity_type: 'CONTACT' });
      const r = d.result || {};
      (r.CONTACT || []).forEach((x) => ids.add(String(x)));
    }
  } catch (e) { console.log('Битрикс: поиск дублей по телефону не удался: ' + e.message); }
  return [...ids];
}

async function getSources() {
  const map = {};
  try {
    const d = await call('crm.status.list', { filter: { ENTITY_ID: 'SOURCE' } });
    (d.result || []).forEach((s) => { map[s.STATUS_ID] = s.NAME; });
  } catch (e) { console.log('Битрикс: справочник источников не получен: ' + e.message); }
  return map;
}

// Контакты клиентов: свой источник и UTM + компания (для поиска истории у повторных клиентов)
async function getContacts(ids) {
  const out = [];
  try {
    for (let i = 0; i < ids.length; i += 50) {
      const batch = ids.slice(i, i + 50);
      const d = await call('crm.contact.list', {
        filter: { ID: batch },
        select: ['ID', 'COMPANY_ID', 'PHONE', 'SOURCE_ID', 'UTM_SOURCE', 'UTM_MEDIUM', 'UTM_CAMPAIGN', 'UTM_CONTENT', 'UTM_TERM'],
      });
      (d.result || []).forEach((x) => out.push(x));
    }
  } catch (e) { console.log('Битрикс: контакты получены не полностью: ' + e.message); }
  return out;
}

// Вся история сделок указанных клиентов (контакт или компания): любые воронки и любые даты
async function listHistory(field, ids) {
  const select = [
    'ID', 'CATEGORY_ID', 'DATE_CREATE', 'CLOSEDATE', 'OPPORTUNITY', 'STAGE_ID', 'CONTACT_ID', 'COMPANY_ID', 'TYPE_ID', 'SOURCE_ID',
    'UTM_SOURCE', 'UTM_MEDIUM', 'UTM_CAMPAIGN', 'UTM_CONTENT', 'UTM_TERM',
  ];
  const out = [];
  try {
    for (let i = 0; i < ids.length; i += 20) {
      let start = 0;
      while (true) {
        const d = await call('crm.deal.list', { filter: { [field]: ids.slice(i, i + 20) }, select, order: { ID: 'ASC' }, start });
        (d.result || []).forEach((x) => out.push(x));
        if (d.next === undefined || d.next === null) break;
        start = d.next;
      }
    }
  } catch (e) { console.log('Битрикс: история клиентов получена не полностью: ' + e.message); }
  return out;
}

async function listDeals(categoryId, from) {
  const select = [
    'ID', 'TITLE', 'STAGE_ID', 'CATEGORY_ID', 'DATE_CREATE', 'DATE_MODIFY', 'CLOSEDATE', 'OPPORTUNITY',
    'CONTACT_ID', 'COMPANY_ID', 'TYPE_ID', 'SOURCE_ID', 'SOURCE_DESCRIPTION',
    'UTM_SOURCE', 'UTM_MEDIUM', 'UTM_CAMPAIGN', 'UTM_CONTENT', 'UTM_TERM', COVER_FIELD, 'ASSIGNED_BY_ID', 'COMMENTS',
  ];
  const out = [];
  let start = 0;
  while (true) {
    const d = await call('crm.deal.list', {
      filter: { CATEGORY_ID: categoryId, '>=DATE_CREATE': from + 'T00:00:00' },
      select,
      order: { ID: 'ASC' },
      start,
    });
    (d.result || []).forEach((x) => out.push(x));
    if (d.next === undefined || d.next === null) break;
    start = d.next;
  }
  return out;
}

async function main() {
  need(['BITRIX_WEBHOOK_URL']);
  // Берём только https://домен/rest/<id>/<код>/ — даже если в секрет вставили адрес с названием метода на конце
  const m = process.env.BITRIX_WEBHOOK_URL.trim().match(/^(https?:\/\/[^\/]+\/rest\/\d+\/[^\/]+\/)/);
  if (!m) throw new Error('Адрес вебхука в BITRIX_WEBHOOK_URL должен выглядеть как https://домен/rest/1/код/');
  BASE = m[1];
  console.log('Битрикс: домен ' + BASE.split('/')[2]);

  const settings = readJson('config/settings.json', {});
  // Берём историю на полгода раньше: нужно, чтобы находить первый лид у клиента, который купил позже
  const first = new Date(settings.firstDate || '2026-06-01');
  first.setUTCMonth(first.getUTCMonth() - 6);
  const from = first.toISOString().slice(0, 10);

  const cats = await getCategories();
  const stages = await getStages();
  // В settings.json воронку можно указать названием или числом (id воронки)
  const pick = (v) => cats.find((c) => (typeof v === 'number' ? c.id === v : c.name.trim().toLowerCase() === String(v).trim().toLowerCase()));
  const leadCat = pick(settings.funnels.leads);
  const saleCat = pick(settings.funnels.sales);
  if (!leadCat || !saleCat) {
    const stagesOf = (id) => Object.entries(stages)
      .filter(([k]) => (id === 0 ? !k.includes(':') : k.startsWith('C' + id + ':')))
      .map(([, v]) => v).join(' / ');
    throw new Error('Не нашёл воронки в Битрикс. Есть такие:\n' +
      cats.map((c) => `«${c.name}» (id ${c.id}): ${stagesOf(c.id)}`).join('\n') +
      '\nВпиши точные названия в config/settings.json → funnels.');
  }

  const leads = await listDeals(leadCat.id, from);
  const sales = await listDeals(saleCat.id, from);
  const sources = await getSources();
  const types = await getTypes();
  const cover = await getCoverTypes();
  const stageName = (id) => stages[id] || id;
  const shape = (x) => ({
    id: x.ID,
    created: x.DATE_CREATE,
    modified: x.DATE_MODIFY,
    closed: x.CLOSEDATE,
    stage: stageName(x.STAGE_ID),
    amount: Number(x.OPPORTUNITY || 0),
    contact: x.CONTACT_ID && x.CONTACT_ID !== '0' ? x.CONTACT_ID : null,
    title: x.TITLE || '',
    sdesc: x.SOURCE_DESCRIPTION || '',
    source: x.SOURCE_ID || '',
    sourceName: sources[x.SOURCE_ID] || x.SOURCE_ID || '',
    type: types[x.TYPE_ID] || x.TYPE_ID || '',
    ptype: [].concat(x[COVER_FIELD] || []).filter(Boolean).map((v) => cover[v] || String(v)),
    company: x.COMPANY_ID && x.COMPANY_ID !== '0' ? x.COMPANY_ID : null,
    mgr: x.ASSIGNED_BY_ID ? String(x.ASSIGNED_BY_ID) : null,
    // из комментария берём только gclid, сам текст не сохраняем
    gclid: (String(x.COMMENTS || '').match(/gclid:\s*([\w-]{20,})/) || [])[1] || (/google/i.test(x.UTM_SOURCE || '') && /^[\w-]{20,}$/.test(x.UTM_TERM || '') ? x.UTM_TERM : ''),
    utm: { source: x.UTM_SOURCE || '', medium: x.UTM_MEDIUM || '', campaign: x.UTM_CAMPAIGN || '', content: x.UTM_CONTENT || '', term: x.UTM_TERM || '' },
  });

  writeRaw('bitrix-leads.json', { fetchedAt: new Date().toISOString(), funnel: leadCat.name, rows: leads.map(shape) });
  writeRaw('bitrix-sales.json', { fetchedAt: new Date().toISOString(), funnel: saleCat.name, rows: sales.map(shape) });
  const mgrIds = [...new Set(sales.map((x) => x.ASSIGNED_BY_ID).filter(Boolean).map(String))];
  writeRaw('bitrix-users.json', { fetchedAt: new Date().toISOString(), users: await getUsers(mgrIds) });
  const cids = [...new Set([...leads, ...sales].map((x) => x.CONTACT_ID).filter((x) => x && x !== '0'))];
  const contacts = await getContacts(cids);
  const writeContacts = () => writeRaw('bitrix-contacts.json', {
    fetchedAt: new Date().toISOString(),
    rows: contacts.map((x) => ({
      id: x.ID, company: x.COMPANY_ID && x.COMPANY_ID !== '0' ? x.COMPANY_ID : null,
      source: x.SOURCE_ID || '', sourceName: sources[x.SOURCE_ID] || x.SOURCE_ID || '',
      phones: [...new Set((x.PHONE || []).map((p) => String(p.VALUE || '').replace(/\D/g, '').slice(-10)).filter((p) => p.length === 10))],
      utm: { source: x.UTM_SOURCE || '', medium: x.UTM_MEDIUM || '', campaign: x.UTM_CAMPAIGN || '', content: x.UTM_CONTENT || '', term: x.UTM_TERM || '' },
    })),
  });
  writeContacts();
  console.log(`Битрикс: контактов ${contacts.length}`);

  // Недавно оплаченные сделки -> вся история их клиентов (контакты и компании)
  const PAIDNAME = String((settings.stages && settings.stages.paid) || 'ОПЛАТА ПОЛУЧЕНА').trim().toUpperCase();
  const since = String(settings.firstDate || '2026-06-01');
  const recent = sales.filter((x) => String(stageName(x.STAGE_ID)).toUpperCase() === PAIDNAME && String(x.CLOSEDATE || x.DATE_MODIFY || '').slice(0, 10) >= since);
  const rc = [...new Set(recent.map((x) => x.CONTACT_ID).filter((x) => x && x !== '0'))];
  // тот же клиент под другим id карточки: ищем контакты с такими же телефонами
  const rcSet = new Set(rc);
  const phones = [...new Set(contacts.filter((c) => rcSet.has(c.ID)).flatMap((c) => (c.PHONE || []).map((p) => String(p.VALUE || '').replace(/\D/g, '')).filter((p) => p.length >= 10)))];
  const have = new Set(contacts.map((c) => String(c.ID)));
  const dupIds = (await findContactsByPhones(phones)).filter((id) => !have.has(id));
  const dupContacts = await getContacts(dupIds);
  dupContacts.forEach((c) => contacts.push(c));
  if (dupContacts.length) writeContacts();
  console.log(`Битрикс: найдено дублей контактов по телефону: ${dupContacts.length} (телефонов проверено ${phones.length})`);
  const rc2 = [...new Set([...rc, ...dupContacts.map((c) => String(c.ID))])];
  const rc2Set = new Set(rc2);
  const rcomp = [...new Set([
    ...recent.map((x) => x.COMPANY_ID),
    ...contacts.filter((c) => rc2Set.has(String(c.ID))).map((c) => c.COMPANY_ID),
  ].filter((x) => x && x !== '0'))];
  const hist = [...(await listHistory('CONTACT_ID', rc2)), ...(await listHistory('COMPANY_ID', rcomp))];
  const seen = new Set();
  const histRows = hist.filter((x) => (seen.has(x.ID) ? false : seen.add(x.ID)));
  writeRaw('bitrix-history.json', {
    fetchedAt: new Date().toISOString(),
    rows: histRows.map((x) => ({
      id: x.ID, category: x.CATEGORY_ID, created: x.DATE_CREATE, amount: Number(x.OPPORTUNITY || 0),
      contact: x.CONTACT_ID && x.CONTACT_ID !== '0' ? x.CONTACT_ID : null, company: x.COMPANY_ID && x.COMPANY_ID !== '0' ? x.COMPANY_ID : null,
      source: x.SOURCE_ID || '', sourceName: sources[x.SOURCE_ID] || x.SOURCE_ID || '', type: types[x.TYPE_ID] || x.TYPE_ID || '',
      stage: stageName(x.STAGE_ID), closed: x.CLOSEDATE,
      utm: { source: x.UTM_SOURCE || '', medium: x.UTM_MEDIUM || '', campaign: x.UTM_CAMPAIGN || '', content: x.UTM_CONTENT || '', term: x.UTM_TERM || '' },
    })),
  });
  console.log(`Битрикс: история клиентов: сделок ${histRows.length} (клиентов ${rc.length}, компаний ${rcomp.length})`);
  console.log(`Битрикс: лидов ${leads.length} («${leadCat.name}»), продаж ${sales.length} («${saleCat.name}»), с ${from}`);
}

main().catch((e) => { console.error(e.message); process.exit(1); });
