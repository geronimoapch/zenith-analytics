// Сводит расход из рекламных кабинетов и сделки из Битрикс24 в один файл
// data/data.json, который читает дашборд (index.html).
//
// В data.json лежат ТОЛЬКО агрегаты по дням/кампаниям: без телефонов, имён
// и id клиентов. Сырые выгрузки (data/raw) в репозиторий не попадают.
//
// Правила разметки лидов (согласованы 27.11.2026, подробно — в README и на странице дашборда).
// У каждого лида 4 поля:
//   Источник  — кто привёл (Google Ads, Meta Ads, SEO, Instagram, Без источника …)
//   Сайт      — где оставили заявку (zenith-invest / zenith-i / лендинг / неизвестно), только по фактам
//   Способ    — форма, калькулятор, звонок, WhatsApp, email
//   Направление — огнезащита, антикор, гидроизоляция, полы, ЛКМ …

const fs = require('fs');
const path = require('path');
const { root, rawDir, readJson } = require('./lib');

const settings = readJson('config/settings.json', {});
const maps = readJson('config/campaign-map.json', {});

const rawFile = (n, fb) => {
  const p = path.join(rawDir, n);
  return fs.existsSync(p) ? JSON.parse(fs.readFileSync(p, 'utf8')) : fb;
};

const google = rawFile('google-ads.json', { rows: [] });
// Если Google не выгрузился (например, истёк токен), расход Google берём из прошлого data.json
const googleMissing = !fs.existsSync(path.join(rawDir, 'google-ads.json'));
const metaMissing = !fs.existsSync(path.join(rawDir, 'meta-ads.json'));
const prevData = (() => { try { return JSON.parse(fs.readFileSync(path.join(root, 'data', 'data.json'), 'utf8')); } catch (e) { return null; } })();
const meta = rawFile('meta-ads.json', { rows: [] });
const yandex = rawFile('yandex-direct.json', { rows: [] });
const bxLeads = rawFile('bitrix-leads.json', { rows: [] });
const bxSales = rawFile('bitrix-sales.json', { rows: [] });
const bxContacts = rawFile('bitrix-contacts.json', { rows: [] });
const bxHistory = rawFile('bitrix-history.json', { rows: [] });
// Менеджеры (ответственный в сделке продажи): имена из Битрикса, запасной вариант — config/managers.json
const MGR = { ...readJson('config/managers.json', {}), ...(rawFile('bitrix-users.json', { users: {} }).users || {}) };
const mgrName = (id) => (id ? MGR[String(id)] || ('сотрудник #' + id) : 'не указан');

const FIRST = settings.firstDate || '2026-06-01';
const ST = settings.stages || {};
const up = (s) => String(s || '').trim().toUpperCase();
const QUAL = up(ST.qualified || 'КВАЛИФИКАЦИЯ ПРОЙДЕНА');
const PAID = up(ST.paid || 'ОПЛАТА ПОЛУЧЕНА');
const NOT_CLEAN = (ST.notClean || ['СПАМ', 'ДУБЛЬ']).map(up);

const day = (s) => String(s || '').slice(0, 10);
const month = (s) => day(s).slice(0, 7);

// ================= ИСТОЧНИКИ =================
const S = {
  GOOGLE: 'Google Ads', META: 'Meta Ads', CHATGPT: 'ChatGPT Ads', YANDEX: 'Яндекс Директ',
  SEO: 'SEO', AI: 'ИИ-ассистенты', IG: 'Instagram', SATU: 'Satu',
  SITEUNK: 'Сайт, источник неизвестен', NONE: 'Без источника', REPEAT: 'Повторный клиент',
};
// источники, которые считаются «настоящими» (ими можно разметить клиента по истории)
const REAL = new Set([S.GOOGLE, S.META, S.CHATGPT, S.YANDEX, S.SEO, S.AI, S.IG, S.SATU]);
const API = { [S.GOOGLE]: 'google', [S.META]: 'meta' }; // ключи в campaign-map.json
const HAS_API = new Set(Object.keys(API));
// ключи комиссий и ручного расхода в settings.json -> источник
const COMM_KEY = { [S.GOOGLE]: 'Google', [S.META]: 'Meta', [S.YANDEX]: 'Яндекс', [S.SATU]: 'Satu', [S.CHATGPT]: 'ChatGPT' };
const MANUAL_SRC = { 'Яндекс': S.YANDEX, Satu: S.SATU, SEO: S.SEO, ChatGPT: S.CHATGPT, Google: S.GOOGLE, Meta: S.META };
const NO_CAMPAIGN = '(всё вместе)';

const unknownSources = {}; // utm_source, которые не подошли ни под одно правило: значение -> { n, ids }
const noteUnknown = (k, id) => { const o = (unknownSources[k] = unknownSources[k] || { n: 0, ids: [] }); o.n++; if (o.ids.length < 8 && id) o.ids.push(String(id)); };

// Источник по UTM. Возвращает { src, rule } или null, если меток нет.
function sourceOf(u, id) {
  const s = String((u && u.source) || '').trim().toLowerCase();
  if (!s || s === 'source not set' || s === '(not set)') return null;
  if (/^(test\d*|claude_test.*)$/.test(s)) return { src: S.SITEUNK, rule: 'тестовая метка' };
  if (s === 'landing' || s === 'lp') return { src: S.SITEUNK, rule: 'метка: лендинг без источника' };
  const med = String((u && u.medium) || '').trim().toLowerCase();
  const camp = String((u && u.campaign) || '').trim().toLowerCase();
  const cont = String((u && u.content) || '').trim().toLowerCase();
  const paid = /cpc|ppc|paid|ads|cpm/.test(med);
  if (/chatgpt_ads|openai_ads/.test(s) || (/chatgpt|openai/.test(s) && paid)) return { src: S.CHATGPT, rule: 'метка: реклама ChatGPT' };
  if (med === 'organic') return { src: S.SEO, rule: 'метка: органический поиск' };
  if (/(^|\.)(google|yandex|bing|duckduckgo|yahoo|mail)\.(com|kz|ru)$/.test(s) && !med && !camp && !cont) return { src: S.SEO, rule: 'метка: поисковик без кампании' };
  if (/(chatgpt|perplexity|gemini|copilot|claude\.ai|deepseek|openai)/.test(s)) return { src: S.AI, rule: 'метка: ИИ-ассистент' };
  if (/(^|[^a-z])(ig|instagram|facebook|fb|meta)([^a-z]|$)/.test(s) && (med === 'social' || cont === 'link_in_bio' || camp === 'bio')) return { src: S.IG, rule: 'метка: соцсети без рекламы' };
  if (/(^|[^a-z])(meta|facebook|instagram|fb|ig)([^a-z]|$)/.test(s) || s === 'landing_meta') return { src: S.META, rule: s === 'landing_meta' ? 'коллтрекинг: номер лендинга Meta' : 'метка: Meta' };
  if (/(^|[^a-z])(google|gads|adwords)/.test(s) || s === 'landing_google') return { src: S.GOOGLE, rule: s === 'landing_google' ? 'коллтрекинг: номер лендинга Google' : 'метка: Google' };
  if (/yandex|(^|[^a-z])ya([^a-z]|$)/.test(s)) return { src: S.YANDEX, rule: 'метка: Яндекс' };
  if (s.includes('satu')) return { src: S.SATU, rule: 'метка: Satu' };
  // метки коллтрекинга-«рефералы» и прочие адреса сайтов: источник неизвестен, сайт известен
  if (/zenith|invest|все звонки|site|сайт|\./.test(s)) return { src: S.SITEUNK, rule: 'метка: переход с сайта / коллтрекинг без сессии' };
  noteUnknown(s, id);
  return { src: S.SITEUNK, rule: 'метка не распознана' };
}

// Источник, выбранный менеджером в Битриксе вручную (когда меток нет)
function sourceByBitrix(name) {
  const n = String(name || '').toLowerCase();
  if (/satu/.test(n)) return S.SATU;
  if (/(google|yandex|bing) seo/.test(n)) return S.SEO;
  if (/google ppc/.test(n)) return S.GOOGLE;
  if (/yandex ppc/.test(n)) return S.YANDEX;
  return null;
}

// ================= НАПРАВЛЕНИЯ =================
// порядок важен: сначала узкие признаки, потом общие (эмаль/грунт/краска — в конце, это ЛКМ)
const DIRS = [
  [/ognez|огнез|огз|kedr|кедр|огнестойк|по дереву/, 'Огнезащита'],
  [/antikor|антикор|ржавч|грунт-эмал|zinc|цинк|оцинк|бэп|мет-аф|анткиор|уретан/, 'Антикор'],
  [/gidroiz|гидро|obmazoch|rulonn|мастик|рулонн|ризолин|kazrez|krbk|rizolin|битум|праймер|жидк\w* резин|кровл|(^|[^а-я])рул|тилит|биполь|техноэласт|унифлекс/, 'Гидроизоляция'],
  [/napoln|nalivn|polimern|poly|topping|наполь|наливн|полимерн|топпинг|упрочн|(^|[^а-я])пол(ы|ов|а)?([^а-я]|$)/, 'Полы'],
  [/rastvor|раствор|ксилол|сольвент|толуол|ацетон|(^|[^0-9])646([^0-9]|$)|уайт|(^|[^а-я])р-?(4|5|647|648|650)([^0-9]|$)/, 'Растворители'],
  [/lkm|lakokras|laki-kraski|лкм|лакокрас|эмал|грунт|краск|kraska|(^|[^а-я])лак|(^|[^а-я])(ак|нц|хп|мл|пф|гф|хв|эп|ур|ко|кч)-?\d|вд-ва|элкон|церта/, 'ЛКМ'],
];
const dirOf = (t) => { const s = String(t || '').toLowerCase(); if (/кмс|kms|ремаркет|remarket/.test(s)) return 'Все направления'; for (const [re, d] of DIRS) if (re.test(s)) return d; return ''; };
const NO_DIR = 'не определено';

// «Тип покрытия» из сделки продажи (заполняют менеджеры) -> направление.
// Если отмечено несколько типов, берём первый по порядку ниже (узкое направление важнее общего ЛКМ).
const COVER_DIRS = [
  [/огнез/, 'Огнезащита'],
  [/антикор/, 'Антикор'],
  [/пол/, 'Полы'],
  [/гидроиз/, 'Гидроизоляция'],
  [/краск|эмал|лак|грунт|термост|теплоизол|разметк|смывк|ржавч|шпакл/, 'ЛКМ'],
  [/растворит/, 'Растворители'],
  [/пена|герметик/, 'Пена и герметики'],
  [/эмульс|друг/, 'Прочее'],
];
const dirOfCover = (arr) => {
  const ts = (arr || []).map((v) => String(v).toLowerCase());
  for (const [re, d] of COVER_DIRS) if (ts.some((v) => re.test(v))) return d;
  return ts.length ? 'Прочее' : '';
};

// ================= САЙТ =================
const pageOf = (x) => { const m = String(x.sdesc || '').match(/https?:\/\/[^\s,|]+/); return m ? m[0] : ''; };
function siteOfUrl(p) {
  let u; try { u = new URL(p); } catch (e) { return ''; }
  const h = u.hostname.toLowerCase();
  // страницы zenith-invest.kz/lp/... — это сам zenith-invest; лендинги — только поддомен lp.zenith-i.kz
  if (/(^|\.)zenith-invest\.kz$/.test(h)) return 'invest';
  if (/^lp\./.test(h)) return 'lp';
  if (/(^|\.)zenith-i\.kz$/.test(h)) return 'site';
  return '';
}
// по названию кампании (для расхода) или тексту метки: invest / lp / site
const siteOfText = (txt) => {
  const s = String(txt || '').toLowerCase();
  if (/инвест|invest/.test(s)) return 'invest';
  if (/лендинг|ленд|land|(^|[^a-z])lp([^a-z]|$)/.test(s)) return 'lp';
  if (/сайт|site|zenith-i/.test(s)) return 'site';
  return '';
};
// каналы WhatsApp (Wazzup) -> сайт виджета YourGood
const WA_SITE = { WZ669bb52f: 'invest', WZ27c77c31: 'invest', WZ08a43356: 'site' };
const waSite = (sourceId) => { const k = String(sourceId || '').slice(0, 10); return WA_SITE[k] || ''; };

// ================= СПОСОБ СВЯЗИ =================
function methodOf(x) {
  const sd = String(x.sdesc || '').toLowerCase();
  const id = String(x.source || ''), n = String(x.sourceName || '').toLowerCase();
  if (/способ: калькулятор/.test(sd)) return 'Калькулятор';
  if (/способ: форма/.test(sd)) return 'Форма';
  // Источник Битрикса «Quiz-воронка» (id 22) ставится непонятно как, отдельным способом не считаем (владелец 15.12): это заявка с сайта.
  if (/quiz|квиз/.test(n) || id === '22') return 'Форма';
  if (/^WZ|whatsapp|wazzup|wapi|ватсап|вацап|wa_connector/i.test(id + ' ' + n)) return 'WhatsApp';
  if (id === 'CALL' || id === 'CALLBACK' || /звонок|call|телефон/.test(n)) return 'Звонок';
  if (id === 'EMAIL' || /почт|mail/.test(n)) return 'Email';
  if (id === 'WEB' || id === 'WEBFORM' || /сайт|веб/.test(n)) return 'Форма';
  return 'Другое';
}

// подпись канала для лидов без источника: WhatsApp — номер, звонок — линия
const PHONE_LINES = { 'ТОО Zenith invest': '+7 708 540-41-40', '7018004626': '+7 701 800-46-26', 'Входящий звонок 2': 'линия 2' };
const channelOf = (name, desc) => {
  const n = String(name || '').toLowerCase();
  if (!n) return 'Источник в Битриксе не указан';
  if (/wapi|whatsapp|wazzup|ватсап|вацап/.test(n)) {
    const num = (String(name).match(/7\d{10}/) || [])[0];
    return num ? 'WhatsApp ' + num : 'WhatsApp';
  }
  if (/звонок|call|телефон/.test(n)) {
    const m = /номер: (.+?)\.?$/m.exec(String(desc || '').trim());
    const own = (String(name).match(/\+?7\d{10}/) || [])[0];
    if (own) return 'Звонок · ' + own;
    if (!m) return 'Звонок';
    const line = m[1].trim();
    return 'Звонок · ' + (PHONE_LINES[line] || line);
  }
  if (/почт|mail/.test(n)) return 'Email';
  return name;
};

// ================= КАМПАНИИ (Google / Meta) =================
function matchFamily(apiKey, text) {
  const t = String(text || '').toLowerCase();
  for (const rule of maps[apiKey] || []) {
    if (rule.match.some((group) => group.every((w) => t.includes(w.toLowerCase())))) return rule.family;
  }
  return null;
}
const cabinetIndex = { [S.GOOGLE]: { id: {}, name: {}, site: {} }, [S.META]: { id: {}, name: {}, site: {} } };
const unmatchedCabinet = {};
function cabinetFamily(src, id, name) {
  const key = API[src];
  const byRule = matchFamily(key, name);
  const fam = byRule || name || '(кампания ' + id + ')';
  if (!byRule) unmatchedCabinet[src + ' | ' + name] = (unmatchedCabinet[src + ' | ' + name] || 0) + 1;
  const idx = cabinetIndex[src];
  idx.id[String(id)] = fam; idx.name[String(name || '').toLowerCase()] = fam;
  const st = siteOfText(name);
  idx.site[String(id)] = st; idx.site[String(name || '').toLowerCase()] = st;
  return fam;
}
const unmatchedUtm = {};
function utmFamily(src, utmCampaign) {
  if (!HAS_API.has(src)) return NO_CAMPAIGN;
  const raw = String(utmCampaign || '').trim();
  if (!raw) return '(без названия кампании)';
  const idx = cabinetIndex[src];
  const low = raw.toLowerCase();
  if (idx.id[raw]) return idx.id[raw];
  if (idx.name[low]) return idx.name[low];
  const byRule = matchFamily(API[src], raw);
  if (byRule) return byRule;
  const k = src + ' | ' + raw;
  unmatchedUtm[k] = (unmatchedUtm[k] || 0) + 1;
  return /^\d+$/.test(raw) ? '(метка-id, не найден в кабинете)' : '(метка не распознана)';
}

// ================= БАННЕРЫ (Meta) И ГРУППЫ (Google) =================
// В метках сделки Meta: utm_content = id объявления или имя баннера, utm_term = id группы объявлений.
// По группе точно известна кампания, даже если utm_campaign у двух кампаний одинаковый (Полы основная и QL-тест).
// Google: utm_content = id группы (Performance Max — группы объектов) и через «_» id объявления;
// у старых сделок группа найдена по gclid (fetch-google-clicks.js).
// Справочник хранится в data.json, чтобы привязка не терялась, если кабинет в этот раз не выгрузился.
const adIndex = (() => {
  const p = (prevData && prevData.adIndex) || {};
  return { adsets: { ...p.adsets }, ads: { ...p.ads }, groups: { ...p.groups } };
})();
(meta.ads || []).forEach((r) => {
  adIndex.adsets[r.adsetId] = { c: r.campaignId, n: r.campaignName };
  adIndex.ads[r.adId] = { a: r.adsetId, n: r.adName, ...((meta.labels || {})[r.adId] ? { l: meta.labels[r.adId] } : {}) };
});
(google.groups || []).forEach((r) => { adIndex.groups[r.groupId] = { c: r.campaignId, n: r.groupName, cn: r.campaignName }; });
const clickGroups = rawFile('google-clicks.json', { groups: (prevData && prevData.clickGroups) || {} }).groups;

// -> { fam, b }: fam — кампания по id группы ('' если неизвестна), b — баннер или группа
function adOf(src, utm, dealId) {
  const u = utm || {};
  const content = String(u.content || '').trim(), term = String(u.term || '').trim();
  if (src === S.META) {
    let ad = adIndex.ads[content];
    if (!ad && content) {
      // имя баннера вместо id: ищем объявление с такой меткой в этой же группе
      const hit = Object.values(adIndex.ads).filter((x) => x.l === content && x.a === term);
      if (hit.length === 1) ad = hit[0];
    }
    const set = adIndex.adsets[term] || (ad && adIndex.adsets[ad.a]);
    return { fam: set ? cabinetFamily(src, set.c, set.n) : '', b: ad ? ad.n : '' };
  }
  if (src === S.GOOGLE) {
    const g = adIndex.groups[(content.match(/^(\d+)(_\d*)?$/) || [])[1]] || adIndex.groups[clickGroups[String(dealId)]];
    return { fam: g ? cabinetFamily(src, g.c, g.cn) : '', b: g ? g.n : '' };
  }
  return { fam: '', b: '' };
}

// Делит расход кампании за день на баннеры или группы. Остаток (удалённые объявления) остаётся без баннера,
// поэтому сумма по кампании всегда равна расходу из кабинета.
function splitSpend(list, usdOf, convOf, nameOf) {
  const m = new Map();
  (list || []).forEach((r) => {
    const k = r.date + '|' + r.campaignId;
    if (!m.has(k)) m.set(k, []);
    m.get(k).push({ b: nameOf(r), usd: usdOf(r), clicks: r.clicks, impressions: r.impressions, conv: convOf(r) });
  });
  return (r) => {
    const total = { b: '', usd: usdOf(r), clicks: r.clicks, impressions: r.impressions, conv: convOf(r) };
    const parts = m.get(r.date + '|' + r.campaignId) || [];
    const rest = parts.reduce((a, p) => ({ ...a, usd: a.usd - p.usd, clicks: a.clicks - p.clicks, impressions: a.impressions - p.impressions, conv: a.conv - p.conv }), total);
    return Math.abs(rest.usd) > 0.005 || rest.clicks || rest.impressions || Math.abs(rest.conv) > 0.005 ? [...parts, rest] : parts;
  };
}

// ================= КОПИЛКА СТРОК =================
// d день, p источник, c кампания/подпись, s сайт, m способ, n направление, b баннер (Meta) или группа (Google)
const rows = new Map();
// С 1 декабря 2026 реклама и SEO идут на zenith-invest.kz, но лендинги lp.zenith-i.kz остаются лендингами,
// а zenith-i.kz — zenith-i (владелец 15.12: сайт по полному адресу в «Дополнительно об источнике»).
const LP_END = '2026-12-01';
function bucket(d, p, c, s = '', m = '', n = '', b = '') {
  const k = [d, p, c, s, m, n, b].join('|');
  let r = rows.get(k);
  if (!r) { r = { d, p, c, s, m, n, ...(b ? { b } : {}), sp: 0, spn: 0, usd: 0, cl: 0, im: 0, cv: 0, l: 0, cn: 0, q: 0, pay: 0, rev: 0 }; rows.set(k, r); }
  return r;
}

// ---------- курс и комиссии ----------
const rates = settings.usdToKzt || {};
const rateFor = (d) => Number(rates[month(d)] || rates.default || 500);
// В кабинете расход без комиссии и НДС. sp = с комиссиями, spn = как в кабинете.
const comm = settings.commission || {};
const factor = (src) => { const c = comm[COMM_KEY[src] || src]; return c ? (1 + (c.fee || 0)) * (1 + (c.vat || 0)) : 1; };

// ================= РАСХОД =================
google.rows.forEach((r) => cabinetFamily(S.GOOGLE, r.campaignId, r.campaignName));
meta.rows.forEach((r) => cabinetFamily(S.META, r.campaignId, r.campaignName));
const exclude = (settings.excludeCampaignKeywords || []).map((k) => k.toLowerCase());
const excluded = (name) => exclude.some((k) => String(name || '').toLowerCase().includes(k));
const famDir = (fam, name) => dirOf(fam) || dirOf(name) || NO_DIR;

const googleParts = splitSpend(google.groups, (r) => r.costUsd, (r) => r.conversions, (r) => r.groupName);
google.rows.forEach((r) => {
  if (r.date < FIRST || excluded(r.campaignName)) return;
  const fam = cabinetFamily(S.GOOGLE, r.campaignId, r.campaignName);
  googleParts(r).forEach((x) => {
    const b = bucket(r.date, S.GOOGLE, fam, siteOfText(r.campaignName), '', famDir(fam, r.campaignName), x.b);
    const net = x.usd * rateFor(r.date);
    b.usd += x.usd; b.spn += net; b.sp += net * factor(S.GOOGLE);
    b.cl += x.clicks; b.im += x.impressions; b.cv += x.conv;
  });
});
let googleStale = false;
if (googleMissing && prevData) {
  googleStale = true;
  prevData.rows.filter((r) => (r.p === 'Google' || r.p === S.GOOGLE) && (r.sp || r.usd)).forEach((r) => {
    const b = bucket(r.d, S.GOOGLE, r.c, r.s !== undefined ? r.s : siteOfText(r.c), '', r.n || famDir(r.c, ''), r.b);
    b.sp += r.sp; b.spn += r.spn || 0; b.usd += r.usd || 0; b.cl += r.cl; b.im += r.im; b.cv += r.cv;
  });
}
// Если Meta не выгрузилась (например, истёк токен), расход Meta берём из прошлого data.json
let metaStale = false;
if (metaMissing && prevData) {
  metaStale = true;
  prevData.rows.filter((r) => (r.p === 'Meta' || r.p === S.META) && (r.sp || r.usd)).forEach((r) => {
    const b = bucket(r.d, S.META, r.c, r.s !== undefined ? r.s : siteOfText(r.c), '', r.n || famDir(r.c, ''), r.b);
    b.sp += r.sp; b.spn += r.spn || 0; b.usd += r.usd || 0; b.cl += r.cl; b.im += r.im; b.cv += r.cv;
  });
}
const metaParts = splitSpend(meta.ads, (r) => r.spendUsd, (r) => r.leads, (r) => r.adName);
meta.rows.forEach((r) => {
  if (r.date < FIRST || excluded(r.campaignName)) return;
  const fam = cabinetFamily(S.META, r.campaignId, r.campaignName);
  metaParts(r).forEach((x) => {
    const b = bucket(r.date, S.META, fam, siteOfText(r.campaignName), '', famDir(fam, r.campaignName), x.b);
    const net = x.usd * rateFor(r.date);
    b.usd += x.usd; b.spn += net; b.sp += net * factor(S.META);
    b.cl += x.clicks; b.im += x.impressions; b.cv += x.conv;
  });
});
// Яндекс.Директ из API (в тенге). Если за месяц есть API, ручной ввод за месяц не используется.
const yandexMonths = new Set();
yandex.rows.forEach((r) => {
  if (r.date < FIRST || excluded(r.campaignName)) return;
  const b = bucket(r.date, S.YANDEX, NO_CAMPAIGN, siteOfText(r.campaignName) || 'site', '', dirOf(r.campaignName) || NO_DIR);
  b.spn += r.cost; b.sp += r.cost * factor(S.YANDEX);
  b.cl += r.clicks; b.im += r.impressions;
  yandexMonths.add(month(r.date));
});
// кампании кабинета без признака сайта в названии (для диагностики)
const noSite = {};
[[S.GOOGLE, google.rows, (r) => r.costUsd], [S.META, meta.rows, (r) => r.spendUsd]].forEach(([p, arr, usd]) => arr.forEach((r) => {
  if (r.date < FIRST || siteOfText(r.campaignName)) return;
  const k = p + ' | ' + r.campaignName;
  noSite[k] = (noSite[k] || 0) + usd(r) * rateFor(r.date) * factor(p);
}));
// ручной расход (Satu, Яндекс, SEO, ChatGPT …): ключ ГГГГ-ММ — равномерно по дням месяца до сегодняшнего дня,
// ключ ГГГГ-ММ-ДД — вся сумма в этот день
// сайт для ручного расхода: SEO — zenith-invest (бюджет SEO на новый сайт), Яндекс — zenith-i, прочее — неизвестно
const MANUAL_SITE = { [S.SEO]: 'invest', [S.YANDEX]: 'site', [S.CHATGPT]: 'invest' };
const today = new Date().toISOString().slice(0, 10);
const manualAll = JSON.parse(JSON.stringify(settings.manualSpendKzt || {}));
Object.entries(settings.recurringSpendKzt || {}).forEach(([p, amt]) => {
  manualAll[p] = manualAll[p] || {};
  const [fy, fm] = FIRST.slice(0, 7).split('-').map(Number);
  const [ty, tm] = today.slice(0, 7).split('-').map(Number);
  for (let y = fy, m = fm; y < ty || (y === ty && m <= tm); m === 12 ? (y++, m = 1) : m++) {
    const ym = y + '-' + String(m).padStart(2, '0');
    // recurringSpendUntil: последний месяц, за который платим (дальше 0)
    const until = (settings.recurringSpendUntil || {})[p];
    if (until && ym > until) continue;
    if (manualAll[p][ym] === undefined) manualAll[p][ym] = amt;
  }
});
Object.entries(manualAll).forEach(([key, byMonth]) => {
  const src = MANUAL_SRC[key] || key;
  Object.entries(byMonth).forEach(([ym, total]) => {
    // ключ-дата (ГГГГ-ММ-ДД): вся сумма в этот день, без размазывания по месяцу
    if (/^\d{4}-\d{2}-\d{2}$/.test(ym)) {
      if (ym < FIRST || ym > today || (src === S.YANDEX && yandexMonths.has(ym.slice(0, 7)))) return;
      const db = bucket(ym, src, NO_CAMPAIGN, MANUAL_SITE[src] || '', '', 'Все направления');
      db.spn += total; db.sp += total * factor(src);
      return;
    }
    if (src === S.YANDEX && yandexMonths.has(ym)) return;
    const [y, m] = ym.split('-').map(Number);
    const daysInMonth = new Date(Date.UTC(y, m, 0)).getUTCDate();
    const perDay = total / daysInMonth;
    for (let i = 1; i <= daysInMonth; i++) {
      const d = ym + '-' + String(i).padStart(2, '0');
      if (d < FIRST || d > today) continue;
      const mb = bucket(d, src, NO_CAMPAIGN, MANUAL_SITE[src] || '', '', 'Все направления');
      mb.spn += perDay; mb.sp += perDay * factor(src);
    }
  });
});

// ================= ЛИДЫ =================
const okId = (v) => (v && String(v) !== '0' ? String(v) : null);
const ctCard = new Map(bxContacts.rows.map((c) => [String(c.id), c]));
const own = (e) => { const r = sourceOf(e.utm, e.id); return r && REAL.has(r.src) ? r.src : null; };
const leads = bxLeads.rows.map((x) => ({ ...x, day: day(x.created), own: sourceOf(x.utm, x.id) }));

const addDays0 = (dd, k) => { const d = new Date(dd + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() + k); return d.toISOString().slice(0, 10); };
// Сделки с рекламной меткой, которые завели (или перенесли) сразу в воронку продаж, а в «Общей» по этому клиенту
// заявки нет: считаем их лидом и квалом (клиент дошёл до продаж). С 1 ноября 2026, тестовые метки не берём.
const fromSalesIds = [];
{
  const leadKeys = new Map();
  bxLeads.rows.forEach((x) => [x.contact && 'c' + x.contact, x.company && 'k' + x.company].filter(Boolean)
    .forEach((k) => { const d = day(x.created); if (!leadKeys.has(k) || d < leadKeys.get(k)) leadKeys.set(k, d); }));
  const from = settings.statsFrom || '2026-11-01';
  bxSales.rows.forEach((s) => {
    const d = day(s.created);
    if (d < from || /test/i.test(String((s.utm || {}).campaign || ''))) return;
    const o = sourceOf(s.utm, s.id);
    if (!o || !REAL.has(o.src)) return;
    const hasLead = [s.contact && 'c' + s.contact, s.company && 'k' + s.company].filter(Boolean)
      .some((k) => leadKeys.has(k) && leadKeys.get(k) <= addDays0(d, 1));
    if (hasLead) return;
    leads.push({ ...s, stage: QUAL, day: d, own: o, fromSales: true });
    fromSalesIds.push(String(s.id));
  });
}

// Продажи с заполненным «Типом покрытия» по контакту и компании — чтобы взять направление для заявки
const coverIdx = new Map();
bxSales.rows.forEach((s) => {
  const d = dirOfCover(s.ptype); if (!d) return;
  const it = { day: day(s.created), dir: d };
  [s.contact && 'c' + s.contact, s.company && 'k' + s.company].filter(Boolean).forEach((k) => { if (!coverIdx.has(k)) coverIdx.set(k, []); coverIdx.get(k).push(it); });
});
coverIdx.forEach((arr) => arr.sort((a, b) => (a.day < b.day ? -1 : 1)));
const addDays = (dd, k) => { const d = new Date(dd + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() + k); return d.toISOString().slice(0, 10); };
// Направление заявки из ближайшей продажи этого клиента (создана в день заявки или в течение 90 дней после)
const coverOfLead = (x) => {
  const own = dirOfCover(x.ptype); if (own) return own;
  const to = addDays(x.day, 90);
  const cands = [x.contact && 'c' + x.contact, x.company && 'k' + x.company].filter(Boolean)
    .flatMap((k) => coverIdx.get(k) || []).filter((it) => it.day >= x.day && it.day <= to)
    .sort((a, b) => (a.day < b.day ? -1 : 1));
  return cands.length ? cands[0].dir : '';
};
const coverStats = { quals: 0, qualsTyped: 0, pays: 0, paysTyped: 0 };
const coverMatrix = {};   // реклама: направление кампании -> направление по «Типу покрытия» (квалы с 1 ноября)

// клиент: история по контакту, телефону и компании
const keysOf = (e) => {
  const ks = [];
  const cid = okId(e.contact);
  if (cid) { ks.push('c' + cid); const c = ctCard.get(cid); if (c) { (c.phones || []).forEach((p) => ks.push('p' + p)); if (c.company) ks.push('k' + c.company); } }
  const co = okId(e.company); if (co) ks.push('k' + co);
  return [...new Set(ks)];
};
const clientIdx = new Map();
const seenIds = new Set();
[...leads.filter((e) => !e.fromSales).map((e) => [e, 'лид']), ...bxSales.rows.map((e) => [e, 'продажа']), ...bxHistory.rows.map((e) => [e, 'история'])].forEach(([e, kind]) => {
  const id = String(e.id); if (seenIds.has(id)) return; seenIds.add(id);
  const it = { id, created: e.created, own: own(e), utm: e.utm, kind, ref: e, paid: up(e.stage) === PAID && (kind === 'продажа' || String(e.category) === String((settings.funnels || {}).sales)) };
  keysOf(e).forEach((k) => { if (!clientIdx.has(k)) clientIdx.set(k, []); clientIdx.get(k).push(it); });
});
const itemsOf = (e) => {
  const m = new Map();
  keysOf(e).forEach((k) => (clientIdx.get(k) || []).forEach((it) => m.set(it.id, it)));
  return [...m.values()].filter((it) => it.id !== String(e.id));
};
const isRepeat = (e) => {
  if (/повтор/i.test(e.type || '')) return true;
  if (/существующ|повторн/i.test(e.sourceName || '')) return true;
  const c = ctCard.get(okId(e.contact) || '');
  if (c && /существующ|повторн/i.test(c.sourceName || '')) return true;
  const eDay = day(e.created);
  return itemsOf(e).some((it) => it.paid && day(it.ref.closed || it.ref.modified) < eDay);
};

// Повторный клиент: откуда он пришёл на прошлые покупки.
// Берём прошлые оплаченные продажи (от ранней к поздней); у первой, где есть метка у самой покупки
// или у заявки клиента до неё, — этот источник. Нет меток — «Повторный клиент».
const repeatOrigin = (e) => {
  const eDay = day(e.created);
  const all = itemsOf(e);
  const buys = all.filter((it) => it.paid && day(it.ref.closed || it.ref.modified || it.created) < eDay)
    .sort((a, b) => (a.created < b.created ? -1 : 1));
  for (const P of buys) {
    if (P.own) return { src: P.own, utm: P.utm, buy: P.id, via: 'метка покупки', ref: P.ref };
    const lead = all.filter((it) => it.own && it.created <= P.created).sort((a, b) => (a.created < b.created ? 1 : -1))[0];
    if (lead) return { src: lead.own, utm: lead.utm, buy: P.id, via: 'заявка №' + lead.id, ref: lead.ref };
  }
  return { buy: buys.length ? buys[buys.length - 1].id : null };
};
const repeatRule = (o) => o.src ? 'повторный клиент, прошлая покупка №' + o.buy + ' (' + o.via + ')' : 'клиент уже покупал' + (o.buy ? ' (покупка №' + o.buy + ')' : '') + ', меток у прошлых покупок нет';

// Источник лида по правилам (первое совпадение) -> { src, utm, rule }
function attribute(x) {
  const ov = (settings.leadOverrides || {})[String(x.id)];
  if (ov && ov.platform) return { src: MANUAL_SRC[ov.platform] || (ov.platform === 'Google' ? S.GOOGLE : ov.platform === 'Meta' ? S.META : ov.platform), utm: x.utm, rule: 'ручная правка сделки' };
  if (x.own && x.own.src !== S.SITEUNK) return { src: x.own.src, utm: x.utm, rule: x.own.rule };
  // Клиент уже покупал, а у заявки нет своей рекламной метки: повторный, старую историю не берём
  if (isRepeat(x)) { const o = repeatOrigin(x); return o.src ? { src: o.src, utm: o.utm, rule: repeatRule(o) } : { src: S.REPEAT, utm: null, rule: repeatRule(o) }; }
  const prior = itemsOf(x).filter((it) => it.own && it.created <= x.created).sort((p, q) => (p.created < q.created ? 1 : -1))[0];
  if (prior) return { src: prior.own, utm: prior.utm, rule: 'история клиента: ранее была метка' };
  const c = ctCard.get(okId(x.contact) || '');
  const cs = c && sourceOf(c.utm, x.id);
  if (cs && REAL.has(cs.src)) return { src: cs.src, utm: c.utm, rule: 'метки в карточке контакта' };
  const bx = sourceByBitrix(x.sourceName);
  if (bx) return { src: bx, utm: null, rule: 'источник выбран в Битриксе' };
  if (x.own) return { src: S.SITEUNK, utm: x.utm, rule: x.own.rule };
  return { src: S.NONE, utm: null, rule: 'меток нет нигде' };
}

// Сайт лида — только по фактам
function siteOfLead(x, a) {
  const p = pageOf(x);
  const ps = p ? siteOfUrl(p) : '';
  if (x.day >= LP_END) {
    // С декабря: zenith-i — только если в «Описании источника» ссылка на zenith-i.kz (или WhatsApp zenith-i), иначе реклама и SEO — zenith-invest
    if (ps) return { s: ps, how: 'страница заявки' };
    // WhatsApp-канал бывшего zenith-i (WZ08a43356, номер 5440) с декабря стоит в виджете YourGood на zenith-invest,
    // поэтому сам по себе сайт не определяет (владелец 11.12). Каналы zenith-invest по-прежнему -> zenith-invest.
    const w = waSite(x.source);
    if (w && w !== 'site') return { s: w === 'lp' ? 'site' : w, how: 'номер WhatsApp (виджет YourGood)' };
    if ([S.GOOGLE, S.META, S.SEO, S.CHATGPT].includes(a.src)) return { s: 'invest', how: 'с декабря реклама и SEO — только zenith-invest' };
    if (w === 'site') return { s: '', how: 'WhatsApp 5440 без меток: сайт неизвестен' };
  }
  if (ps) return { s: ps, how: 'страница заявки' };
  const ws = waSite(x.source);
  if (ws) {
    const u = x.utm || {};
    if (ws === 'site' && /(^|_)lp($|_)|landing/.test(String(u.campaign || '') + ' ' + String(u.source || ''))) return { s: 'lp', how: 'WhatsApp YourGood zenith-i, метка лендинга' };
    return { s: ws, how: 'номер WhatsApp (виджет YourGood)' };
  }
  const u = x.utm || {};
  const us = String(u.source || '').toLowerCase();
  if (x.source === 'CALL' && us) {
    if (/satu/.test(us)) return { s: '', how: 'коллтрекинг: номер Satu' };
    if (/landing_/.test(us)) return { s: 'lp', how: 'коллтрекинг: номер лендинга' };
    return { s: 'invest', how: 'коллтрекинг: подменный номер zenith-invest' };
  }
  if (us === 'landing' || us === 'lp') return { s: 'lp', how: 'метка лендинга' };
  const bySrcText = siteOfText([u.campaign, u.content].join(' '));
  if (bySrcText) return { s: bySrcText, how: 'название кампании в метке' };
  if (a.utm && a.utm !== x.utm) { const t = siteOfText([a.utm.campaign, a.utm.content].join(' ')); if (t) return { s: t, how: 'метка из истории клиента' }; }
  return { s: '', how: 'неизвестно' };
}

const ruleStats = {};       // правило источника -> число лидов (с 1 ноября)
const siteStats = {};       // правило сайта -> число лидов (с 1 ноября)
const noDirIds = [];
const stagesLeads = {};
const utmSources = {};
const utmShare = {};
const qualList = [];
let leadsCounted = 0, leadsWithUtm = 0, cleanTotal = 0, qualTotal = 0;
const STAT_FROM = settings.statsFrom || '2026-11-01';

leads.forEach((x) => {
  stagesLeads[x.stage] = (stagesLeads[x.stage] || 0) + 1;
  if (x.day < FIRST) return;
  const st = up(x.stage);
  const clean = !NOT_CLEAN.includes(st);
  const qual = st === QUAL;
  const ov = (settings.leadOverrides || {})[String(x.id)] || {};
  const a = attribute(x);
  if (x.fromSales) a.rule = 'сделку завели сразу в продажах, заявки нет · ' + a.rule;
  x.eff = a.src;
  const ad = adOf(a.src, a.utm, a.utm === x.utm ? x.id : '');
  const fam = HAS_API.has(a.src) ? (ov.family || ad.fam || utmFamily(a.src, (a.utm || {}).campaign)) : '';
  // ручная правка кампании сильнее меток: баннер другой кампании к ней не приписываем
  const bn = ov.family && ov.family !== ad.fam ? '' : ad.b;
  const site = ov.site !== undefined ? { s: ov.site, how: 'ручная правка сделки' } : siteOfLead(x, a);
  const m = methodOf(x);
  const page = pageOf(x);
  let path = ''; try { path = page ? new URL(page).pathname : ''; } catch (e) { path = ''; }
  const nGuess = dirOf(fam) || dirOf((a.utm || {}).campaign) || dirOf(path) || dirOf(x.title) || NO_DIR;
  const nCover = qual ? coverOfLead(x) : '';
  const n = nCover || nGuess;
  // откуда взято направление — для расшифровки по сделке
  const nh = nCover ? 'тип покрытия в продаже' : dirOf(fam) ? 'кампания' : dirOf((a.utm || {}).campaign) ? 'метка кампании' : dirOf(path) ? 'страница заявки' : dirOf(x.title) ? 'название сделки' : 'не определено';
  if (qual && x.day >= STAT_FROM) {
    coverStats.quals++; if (nCover) coverStats.qualsTyped++;
    if (nCover && HAS_API.has(a.src)) { const k = a.src + ' | ' + nGuess + ' → ' + nCover; coverMatrix[k] = (coverMatrix[k] || 0) + 1; }
  }
  let c;
  if (HAS_API.has(a.src)) c = fam;
  else if (a.src === S.NONE || a.src === S.REPEAT || a.src === S.SITEUNK) c = channelOf(x.sourceName || x.source, x.sdesc);
  else c = n;
  x.family = c; x.site = site.s; x.m = m; x.n = n; x.b = bn; x.rule = a.rule; x.sh = site.how; x.nh = nh;
  const b = bucket(x.day, a.src, c, site.s, m, n, bn);
  b.l += 1;
  if (clean) b.cn += 1;
  if (qual) { b.q += 1; qualList.push({ id: x.id, d: x.day, s: site.s, p: a.src, c, ...(bn ? { b: bn } : {}), m, n, r: a.rule, sh: site.how, nh }); }
  if (x.day >= STAT_FROM && clean) {
    ruleStats[a.rule] = (ruleStats[a.rule] || 0) + 1;
    siteStats[site.how] = (siteStats[site.how] || 0) + 1;
    if (n === NO_DIR && noDirIds.length < 40) noDirIds.push(String(x.id));
  }
  leadsCounted++; if (x.own) leadsWithUtm++;
  if (clean) cleanTotal++; if (qual) qualTotal++;
  const mo = month(x.day);
  utmShare[mo] = utmShare[mo] || { leads: 0, withUtm: 0 };
  utmShare[mo].leads++; if (x.own) utmShare[mo].withUtm++;
  const sk = (x.utm.source || '(пусто)').toLowerCase();
  utmSources[sk] = utmSources[sk] || { n: 0, platform: x.own ? x.own.src : '—' };
  utmSources[sk].n++;
});

// ================= ОПЛАТЫ =================
const byContact = new Map();
leads.forEach((x) => {
  if (!x.contact || !x.eff || !REAL.has(x.eff)) return;
  if (!byContact.has(x.contact)) byContact.set(x.contact, []);
  byContact.get(x.contact).push(x);
});
byContact.forEach((arr) => arr.sort((p, q) => (p.created < q.created ? -1 : 1)));
const minusDays = (iso, k) => { const d = new Date(day(iso) + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() - k); return d.toISOString().slice(0, 10); };
const plusOneDay = (iso) => { const d = new Date(day(iso) + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() + 1); return d.toISOString().slice(0, 10); };
const stagesSales = {};
const payList = [];
const unknownPays = [];
const histSrc = new Map();
bxHistory.rows.forEach((x) => { if (x.contact && x.sourceName && !histSrc.has(String(x.contact))) histSrc.set(String(x.contact), x.sourceName); });
const allByContact = new Map();
leads.forEach((x) => { if (!x.contact) return; if (!allByContact.has(x.contact)) allByContact.set(x.contact, []); allByContact.get(x.contact).push(x); });
const pay = { total: 0, viaContact: 0, viaOwnUtm: 0, viaHistory: 0, viaContactUtm: 0, repeat: 0, unknown: 0, noContact: 0 };

bxSales.rows.forEach((s) => {
  stagesSales[s.stage] = (stagesSales[s.stage] || 0) + 1;
  if (up(s.stage) !== PAID) return;
  const payDay = day(s.closed) || day(s.modified);
  if (!payDay || payDay < FIRST) return;
  pay.total++;
  let platform = null, camp = NO_CAMPAIGN, site = '', m = '', n = '', r = '', nh = '', bn = '';
  const cands = s.contact ? byContact.get(s.contact) : null;
  if (!s.contact) pay.noContact++;
  // Повторная продажа (клиент уже покупал): берём только свежую заявку с меткой (за 60 дней до сделки), иначе «Повторный клиент»
  const rep = isRepeat(s);
  if (cands && cands.length) {
    const limit = plusOneDay(s.created);
    const from = minusDays(s.created, 60);
    const first = rep
      ? cands.filter((x) => x.day <= limit && x.day >= from).slice(-1)[0] || null
      : cands.find((x) => x.day <= limit) || null;
    if (first) { platform = first.eff; camp = first.family; bn = first.b || ''; site = first.site || ''; m = first.m; n = first.n; nh = first.nh || ''; r = 'заявка клиента №' + first.id + ': ' + (first.rule || ''); pay.viaContact++; }
  }
  if (!platform) {
    const o = own(s);
    if (o) { const ad = adOf(o, s.utm, s.id); bn = ad.b; platform = o; camp = HAS_API.has(o) ? ad.fam || utmFamily(o, s.utm.campaign) : dirOf(s.utm.campaign) || NO_DIR; site = siteOfText([s.utm.campaign, s.utm.content].join(' ')); r = 'своя метка продажи'; pay.viaOwnUtm++; }
  }
  if (!platform && rep) {
    const c = ctCard.get(okId(s.contact) || '');
    const ls = allByContact.get(s.contact) || [];
    const srcName = s.sourceName || (ls.find((x) => x.sourceName) || {}).sourceName || (c && c.sourceName) || histSrc.get(String(s.contact)) || '';
    const o = repeatOrigin(s);
    if (o.src) { const ad = adOf(o.src, o.utm, ''); bn = ad.b; platform = o.src; camp = HAS_API.has(o.src) ? ad.fam || utmFamily(o.src, (o.utm || {}).campaign) : NO_DIR; site = siteOfLead({ ...o.ref, day: day(o.ref.created), utm: o.ref.utm || {} }, { src: o.src, utm: o.utm }).s; m = methodOf(o.ref) || ''; }
    else { platform = S.REPEAT; camp = channelOf(srcName); }
    n = dirOf(s.title) || ''; nh = n ? 'название сделки' : ''; r = repeatRule(o); pay.repeat++;
  }
  if (!platform) {
    const pool = itemsOf(s).filter((it) => it.own && day(it.created) <= payDay).sort((a, b) => (a.created < b.created ? -1 : 1));
    if (pool.length) {
      const h = pool[0];
      const ad = adOf(h.own, h.utm, h.id);
      bn = h.ref.family ? h.ref.b || '' : ad.b;
      platform = h.own; camp = h.ref.family || (HAS_API.has(h.own) ? ad.fam || utmFamily(h.own, h.utm.campaign) : NO_DIR);
      // сделка из истории могла не быть заявкой (её завели сразу в продажах) — тогда сайт и способ считаем по ней самой
      const hs = h.ref.site !== undefined ? { s: h.ref.site } : siteOfLead({ ...h.ref, day: day(h.ref.created), utm: h.ref.utm || {} }, { src: h.own, utm: h.utm });
      site = hs.s; m = h.ref.m || methodOf(h.ref) || ''; n = h.ref.n || ''; r = 'история клиента: сделка №' + h.id; pay.viaHistory++;
    }
  }
  if (!platform) {
    const c = ctCard.get(okId(s.contact) || '');
    const cs = c && sourceOf(c.utm, s.id);
    if (cs && REAL.has(cs.src)) { const ad = adOf(cs.src, c.utm, ''); bn = ad.b; platform = cs.src; camp = HAS_API.has(cs.src) ? ad.fam || utmFamily(cs.src, c.utm.campaign) : NO_DIR; r = 'метки в карточке контакта'; pay.viaContactUtm++; }
  }
  if (!platform && /satu/i.test(String(s.sourceName || ''))) { platform = S.SATU; r = 'источник Satu в Битриксе'; }
  if (!platform) {
    const c = ctCard.get(okId(s.contact) || '');
    const ls = allByContact.get(s.contact) || [];
    const srcName = s.sourceName || (ls.find((x) => x.sourceName) || {}).sourceName || (c && c.sourceName) || histSrc.get(String(s.contact)) || '';
    platform = isRepeat(s) ? S.REPEAT : S.NONE; camp = channelOf(srcName); r = 'заявки с источником не нашлось'; pay.unknown++;
    if (payDay >= '2026-10-15') unknownPays.push({ id: s.id, created: s.created, paid: payDay, amount: Math.round(s.amount), platform, contact: s.contact, utm: s.utm });
  }
  const nCover = dirOfCover(s.ptype);
  if (nCover) { n = nCover; nh = 'тип покрытия'; }
  else if (!n || n === NO_DIR) { const t = dirOf(s.title); if (t) { n = t; nh = 'название сделки'; } }
  if (payDay >= STAT_FROM) { coverStats.pays++; if (nCover) coverStats.paysTyped++; }
  const b = bucket(payDay, platform, camp, site, m, n || NO_DIR, bn);
  b.pay += 1; b.rev += s.amount;
  payList.push({ id: s.id, d: payDay, s: b.s, p: platform, c: camp, ...(bn ? { b: bn } : {}), m: b.m, n: b.n, a: Math.round(s.amount), r, nh: nh || 'не определено', mg: mgrName(s.mgr) });
});

// ================= ИТОГ =================
const round = (v) => Math.round(v * 100) / 100;
const outRows = [...rows.values()]
  .map((r) => ({ ...r, sp: round(r.sp), spn: round(r.spn), usd: round(r.usd), cv: round(r.cv), rev: round(r.rev) }))
  .sort((a, b) => (a.d < b.d ? -1 : a.d > b.d ? 1 : a.p < b.p ? -1 : 1));
const top = (obj, k) => Object.entries(obj).sort((a, b) => b[1] - a[1]).slice(0, k).map(([key, v]) => ({ k: key, n: v }));

const output = {
  generatedAt: new Date().toISOString(),
  firstDate: FIRST,
  statsFrom: STAT_FROM,
  schema: 2,
  rates,
  commission: comm,
  adIndex,
  clickGroups,
  portal: settings.bitrixPortal || 'macron.bitrix24.kz',
  rows: outRows,
  pays: payList.sort((a, b) => (a.d < b.d ? 1 : a.d > b.d ? -1 : Number(b.id) - Number(a.id))),
  quals: qualList.sort((a, b) => (a.d < b.d ? 1 : a.d > b.d ? -1 : Number(b.id) - Number(a.id))),
  diagnostics: {
    googleStale,
    metaStale,
    rules: top(ruleStats, 30),
    siteRules: top(siteStats, 20),
    cover: coverStats,
    fromSalesIds,
    coverMatrix: Object.entries(coverMatrix).sort((a, b) => b[1] - a[1]).map(([k, n]) => ({ k, n })),
    unknownSources: Object.entries(unknownSources).sort((a, b) => b[1].n - a[1].n).slice(0, 30).map(([k, v]) => ({ k, n: v.n, ids: v.ids })),
    noDirIds,
    unknownPays,
    noSiteCampaigns: Object.entries(noSite).map(([k, v]) => ({ k, sp: Math.round(v) })).sort((a, b) => b.sp - a.sp).slice(0, 40),
    leads: { total: leadsCounted, withUtm: leadsWithUtm, clean: cleanTotal, qualified: qualTotal },
    utmShareByMonth: utmShare,
    payments: pay,
    stagesLeads,
    stagesSales,
    utmSources,
    unmatchedUtm: top(unmatchedUtm, 30),
    unmatchedCabinet: top(unmatchedCabinet, 30),
    fetchedAt: { google: google.fetchedAt || null, meta: meta.fetchedAt || null, yandex: yandex.fetchedAt || null, bitrix: bxLeads.fetchedAt || null },
  },
};

fs.writeFileSync(path.join(root, 'data', 'data.json'), JSON.stringify(output));
console.log('data.json: ' + outRows.length + ' строк | лидов ' + leadsCounted + ' (с меткой ' + leadsWithUtm + '), квалов ' + qualTotal + ', оплат ' + pay.total +
  ' (через контакт ' + pay.viaContact + ', по своей метке ' + pay.viaOwnUtm + ', не определено ' + pay.unknown + ')');
