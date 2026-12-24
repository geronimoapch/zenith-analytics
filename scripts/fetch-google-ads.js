// Забирает из Google Ads расход, клики, показы и конверсии по дням и по
// кампаниям с даты firstDate (config/settings.json) по сегодня.
// Результат: data/raw/google-ads.json
//
// Секреты (GitHub → Settings → Secrets → Actions):
//   GOOGLE_ADS_DEVELOPER_TOKEN, GOOGLE_ADS_CLIENT_ID, GOOGLE_ADS_CLIENT_SECRET,
//   GOOGLE_ADS_REFRESH_TOKEN, GOOGLE_ADS_CUSTOMER_ID (без дефисов),
//   GOOGLE_ADS_LOGIN_CUSTOMER_ID (id менеджерского аккаунта, можно пустым, если заходишь напрямую)

const { readJson, writeRaw, need } = require('./lib');
const { getAccessToken, runQuery } = require('./google-api');

async function main() {
  need(['GOOGLE_ADS_DEVELOPER_TOKEN', 'GOOGLE_ADS_CLIENT_ID', 'GOOGLE_ADS_CLIENT_SECRET', 'GOOGLE_ADS_REFRESH_TOKEN', 'GOOGLE_ADS_CUSTOMER_ID']);
  const settings = readJson('config/settings.json', {});
  const from = settings.firstDate || '2026-06-01';
  const to = new Date().toISOString().slice(0, 10);

  const token = await getAccessToken();
  const q = `
    SELECT campaign.id, campaign.name, campaign.status,
           metrics.cost_micros, metrics.clicks, metrics.impressions, metrics.conversions,
           segments.date
    FROM campaign
    WHERE segments.date BETWEEN '${from}' AND '${to}'
      AND campaign.status != 'REMOVED'`;
  const res = await runQuery(token, q);

  const rows = res.map((x) => ({
    date: x.segments.date,
    campaignId: String(x.campaign.id),
    campaignName: x.campaign.name,
    costUsd: Number(x.metrics.costMicros || 0) / 1e6,
    clicks: Number(x.metrics.clicks || 0),
    impressions: Number(x.metrics.impressions || 0),
    conversions: Number(x.metrics.conversions || 0),
  })).filter((r) => r.costUsd > 0 || r.clicks > 0 || r.impressions > 0);

  // Расход по группам объявлений (поиск, КМС) и группам объектов (Performance Max).
  // Если этот шаг не удался, расход по кампаниям всё равно сохраняем.
  let groups = [];
  try {
    const since = settings.statsFrom || '2026-11-01';
    const part = async (entity, key) => (await runQuery(token, `
      SELECT campaign.id, campaign.name, ${entity}.id, ${entity}.name,
             metrics.cost_micros, metrics.clicks, metrics.impressions, metrics.conversions, segments.date
      FROM ${entity}
      WHERE segments.date BETWEEN '${since}' AND '${to}'`)).map((x) => ({
      date: x.segments.date,
      campaignId: String(x.campaign.id),
      campaignName: x.campaign.name,
      groupId: String(x[key].id),
      groupName: x[key].name,
      costUsd: Number(x.metrics.costMicros || 0) / 1e6,
      clicks: Number(x.metrics.clicks || 0),
      impressions: Number(x.metrics.impressions || 0),
      conversions: Number(x.metrics.conversions || 0),
    })).filter((r) => r.costUsd > 0 || r.clicks > 0 || r.impressions > 0);
    groups = [...await part('ad_group', 'adGroup'), ...await part('asset_group', 'assetGroup')];
  } catch (e) { console.log('Google: разбивка по группам не получена: ' + e.message); }

  writeRaw('google-ads.json', { fetchedAt: new Date().toISOString(), from, to, rows, groups });
  console.log(`Google Ads: ${rows.length} строк, ${new Set(rows.map((r) => r.campaignId)).size} кампаний, ${from}..${to}`);
}

main().catch((e) => { console.error(e.message); process.exit(1); });
