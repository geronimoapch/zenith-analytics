// Загружает квалы из Битрикс24 в Google Ads как офлайн-конверсии (импорт по кликам).
// Квал = сделка воронки «Общая» перешла в «КВАЛИФИКАЦИЯ ПРОЙДЕНА» (успешная стадия).
// Берём квалы за последние 88 дней, у которых в комментарии сделки (или её лида) есть gclid.
// Номер сделки = order_id, поэтому повторная загрузка того же квала Google не засчитывает
// (такие ответы считаем нормой). Персональные данные в Google не уходят — только gclid и время.
//
// Секреты: BITRIX_WEBHOOK_URL и GOOGLE_ADS_* (те же, что для выгрузки расхода).
// Необязательно: GOOGLE_QUAL_CONVERSION_ID — id действия-конверсии (по умолчанию «офлайн (загрузка)»).
// Запуск без секретов Google: печатает, что загрузил бы (проверка).
//
// Google Ads API отвечает этому аккаунту CUSTOMER_NOT_ALLOWLISTED_FOR_THIS_FEATURE (новым аккаунтам
// загрузка через API закрыта), поэтому основной путь — файл data/google-quals.csv: он публикуется
// на GitHub Pages, и Google Ads сам забирает его по расписанию (Цели → Конверсии → Загрузки → HTTPS).


const fs = require('fs');
const path = require('path');
const { sleep, root } = require('./lib');

const API_VERSION = 'v24';
const E = process.env;
const CONVERSION_ID = E.GOOGLE_QUAL_CONVERSION_ID || '7934920456';
const DAYS = 88;
const CONVERSION_NAME = E.GOOGLE_QUAL_CONVERSION_NAME || 'офлайн (загрузка)';

let BASE, lastCall = 0;
async function bx(method, params = {}) {
  const wait = 550 - (Date.now() - lastCall);
  if (wait > 0) await sleep(wait);
  lastCall = Date.now();
  for (let attempt = 1; attempt <= 4; attempt++) {
    const r = await fetch(BASE + method + '.json', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(params) });
    const d = JSON.parse(await r.text());
    if (d.error === 'QUERY_LIMIT_EXCEEDED' && attempt < 4) { await sleep(2000 * attempt); continue; }
    if (d.error) throw new Error(`Bitrix ${method}: ${d.error} — ${d.error_description || ''}`);
    return d;
  }
}

async function qualsFromBitrix() {
  const since = new Date(Date.now() - DAYS * 864e5).toISOString().slice(0, 19);
  const qualAt = {};
  let start = 0;
  while (true) {
    const d = await bx('crm.stagehistory.list', {
      entityTypeId: 2, order: { ID: 'ASC' }, start,
      filter: { CATEGORY_ID: 0, STAGE_SEMANTIC_ID: 'S', '>=CREATED_TIME': since },
      select: ['OWNER_ID', 'CREATED_TIME'],
    });
    ((d.result && d.result.items) || []).forEach((h) => { if (!qualAt[h.OWNER_ID]) qualAt[h.OWNER_ID] = h.CREATED_TIME; });
    if (d.next === undefined || d.next === null) break;
    start = d.next;
  }
  const ids = Object.keys(qualAt);
  const deals = [];
  for (let i = 0; i < ids.length; i += 50) {
    const d = await bx('crm.deal.list', { filter: { '@ID': ids.slice(i, i + 50) }, select: ['ID', 'TITLE', 'COMMENTS', 'LEAD_ID', 'DATE_CREATE', 'UTM_TERM'] });
    (d.result || []).forEach((x) => deals.push(x));
  }
  const rx = /gclid:\s*([\w-]{10,})/;
  const leadIds = deals.filter((x) => !rx.test(x.COMMENTS || '') && x.LEAD_ID).map((x) => x.LEAD_ID);
  const leadComments = {};
  for (let i = 0; i < leadIds.length; i += 50) {
    const d = await bx('crm.lead.list', { filter: { '@ID': leadIds.slice(i, i + 50) }, select: ['ID', 'COMMENTS'] });
    (d.result || []).forEach((x) => { leadComments[x.ID] = x.COMMENTS || ''; });
  }
  const out = [];
  for (const x of deals) {
    if (/тест/i.test(x.TITLE || '')) continue;
    // gclid: из комментария сделки, из комментария её лида или из utm_term (шаблон отслеживания Google: utm_term={gclid},
    // так он доходит и до звонков из коллтрекинга, и до WhatsApp)
    const term = String(x.UTM_TERM || '').trim();
    const m = (x.COMMENTS || '').match(rx) || (leadComments[x.LEAD_ID] || '').match(rx) || (/^[\w-]{20,}$/.test(term) ? [term, term] : null);
    if (!m) continue;
    let t = qualAt[x.ID];
    if (x.DATE_CREATE && t < x.DATE_CREATE) t = x.DATE_CREATE;
    out.push({ id: x.ID, gclid: m[1], time: t.replace('T', ' ') });
  }
  console.log(`Квалы за ${DAYS} дн.: ${ids.length}, с gclid: ${out.length}`);
  return out;
}

// Время для Google: ISO с часовым поясом +03:00 (как в портале Битрикса), например 2026-12-07T09:47:12+03:00
function msk(t) {
  const d = new Date(t.replace(' ', 'T'));
  return new Date(d.getTime() + 3 * 36e5).toISOString().slice(0, 19) + '+03:00';
}
// Простой CSV с одной строкой заголовков: так его читает Менеджер данных Google Ads (HTTPS по расписанию)
function writeCsv(quals) {
  const lines = ['Google Click ID,Conversion Name,Conversion Time,Conversion Value,Conversion Currency,Order ID'];
  quals.forEach((q) => lines.push([q.gclid, CONVERSION_NAME, msk(q.time), 1, 'USD', 'deal-' + q.id].join(',')));
  fs.writeFileSync(path.join(root, 'data', 'google-quals.csv'), lines.join('\n') + '\n');
  console.log('Файл data/google-quals.csv: строк ' + quals.length);
}

async function getAccessToken() {
  const r = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ client_id: E.GOOGLE_ADS_CLIENT_ID, client_secret: E.GOOGLE_ADS_CLIENT_SECRET, refresh_token: E.GOOGLE_ADS_REFRESH_TOKEN, grant_type: 'refresh_token' }),
  });
  const d = await r.json();
  if (!r.ok) throw new Error('Google OAuth error: ' + JSON.stringify(d));
  return d.access_token;
}

async function main() {
  if (!E.BITRIX_WEBHOOK_URL) { console.log('ПРОПУСК: нет BITRIX_WEBHOOK_URL'); return; }
  BASE = E.BITRIX_WEBHOOK_URL.trim().match(/^(https?:\/\/[^\/]+\/rest\/\d+\/[^\/]+\/)/)[1];
  const quals = await qualsFromBitrix();
  writeCsv(quals);
  const g = ['GOOGLE_ADS_DEVELOPER_TOKEN', 'GOOGLE_ADS_CLIENT_ID', 'GOOGLE_ADS_CLIENT_SECRET', 'GOOGLE_ADS_REFRESH_TOKEN', 'GOOGLE_ADS_CUSTOMER_ID'];
  if (g.some((k) => !E[k])) { console.log('ПРОВЕРКА (нет секретов Google), загрузил бы:', quals.map((q) => `${q.id} ${q.time}`).join(', ')); return; }
  if (!quals.length) return;

  const cid = E.GOOGLE_ADS_CUSTOMER_ID.replace(/-/g, '');
  const conversions = quals.map((q) => ({
    gclid: q.gclid,
    conversionAction: `customers/${cid}/conversionActions/${CONVERSION_ID}`,
    conversionDateTime: q.time,
    conversionValue: 1,
    currencyCode: 'USD',
    orderId: 'deal-' + q.id,
  }));
  const headers = { 'Content-Type': 'application/json', Authorization: 'Bearer ' + (await getAccessToken()), 'developer-token': E.GOOGLE_ADS_DEVELOPER_TOKEN };
  if (E.GOOGLE_ADS_LOGIN_CUSTOMER_ID) headers['login-customer-id'] = E.GOOGLE_ADS_LOGIN_CUSTOMER_ID;
  const r = await fetch(`https://googleads.googleapis.com/${API_VERSION}/customers/${cid}:uploadClickConversions`, {
    method: 'POST', headers, body: JSON.stringify({ conversions, partialFailure: true }),
  });
  const d = await r.json();
  if (!r.ok) throw new Error('Google Ads upload error: ' + JSON.stringify(d).slice(0, 1500));
  const errs = ((d.partialFailureError && d.partialFailureError.details) || []).flatMap((x) => x.errors || []);
  const byCode = {};
  errs.forEach((e) => { const k = Object.values(e.errorCode || {}).join('/') || e.message; byCode[k] = (byCode[k] || 0) + 1; });
  const ok = (d.results || []).filter((x) => x && x.gclid).length;
  console.log(`Google: отправлено ${conversions.length}, принято новых ${ok}, отклонено ${errs.length}`, JSON.stringify(byCode));
}

main().catch((e) => { console.error(e.message); process.exit(1); });
