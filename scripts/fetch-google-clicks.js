// Для сделок Google с gclid находит группу объявлений по отчёту о кликах (click_view).
// Нужно для сделок до 24.12.2026: тогда в метках ещё не было номера группы.
// Google хранит клики 90 дней, поэтому найденное сохраняется в data.json (clickGroups) и повторно не ищется.
// Performance Max группу в этом отчёте не отдаёт — у таких сделок известна только кампания.
// Результат: data/raw/google-clicks.json: { groups: { номер сделки: id группы или '' } }

const fs = require('fs');
const path = require('path');
const { root, rawDir, readJson, writeRaw, need } = require('./lib');
const { getAccessToken, runQuery } = require('./google-api');

const LOOKBACK = 7; // сколько дней до заявки искать клик
const dayMinus = (d, k) => new Date(Date.parse(d + 'T00:00:00Z') - k * 864e5).toISOString().slice(0, 10);

async function main() {
  const groups = { ...((readJson('data/data.json', {}) || {}).clickGroups || {}) };
  const save = () => writeRaw('google-clicks.json', { fetchedAt: new Date().toISOString(), groups });
  save();
  need(['GOOGLE_ADS_DEVELOPER_TOKEN', 'GOOGLE_ADS_CLIENT_ID', 'GOOGLE_ADS_CLIENT_SECRET', 'GOOGLE_ADS_REFRESH_TOKEN', 'GOOGLE_ADS_CUSTOMER_ID']);

  const p = path.join(rawDir, 'bitrix-leads.json');
  if (!fs.existsSync(p)) return;
  const today = new Date().toISOString().slice(0, 10);
  const from = readJson('config/settings.json', {}).statsFrom || '2026-11-01';
  const oldest = dayMinus(today, 88);
  const todo = JSON.parse(fs.readFileSync(p, 'utf8')).rows
    .map((x) => ({ id: String(x.id), day: String(x.created).slice(0, 10), gclid: x.gclid, utm: x.utm || {} }))
    .filter((x) => x.gclid && x.day >= from && x.day >= oldest && groups[x.id] === undefined)
    .filter((x) => !/^\d+(_\d+)?$/.test(x.utm.content || '') && !/pmax/i.test(x.utm.campaign || ''));
  if (!todo.length) { console.log('Google, клики: новых сделок для поиска нет'); return; }

  const token = await getAccessToken();
  const cache = new Map();
  const clicksOf = async (d) => {
    if (!cache.has(d)) {
      const res = await runQuery(token, `SELECT click_view.gclid, ad_group.id FROM click_view WHERE segments.date = '${d}'`);
      cache.set(d, new Map(res.filter((x) => x.clickView && x.adGroup).map((x) => [x.clickView.gclid, String(x.adGroup.id)])));
    }
    return cache.get(d);
  };
  let found = 0;
  for (const x of todo) {
    let g = '';
    for (let k = 0; k <= LOOKBACK && !g; k++) {
      const d = dayMinus(x.day, k);
      if (d < oldest) break;
      g = (await clicksOf(d)).get(x.gclid) || '';
    }
    if (g) { groups[x.id] = g; found++; }
    else if (x.day < dayMinus(today, 2)) groups[x.id] = ''; // свежие клики появляются в отчёте с задержкой, их ищем ещё раз
  }
  save();
  console.log(`Google, клики: сделок ${todo.length}, группа найдена у ${found}`);
}

main().catch((e) => { console.error(e.message); process.exit(1); });
