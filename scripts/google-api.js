// Вход и запросы к Google Ads API: общее для выгрузки расхода и поиска кликов.
const API_VERSION = 'v24';
const E = process.env;

async function getAccessToken() {
  const r = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      client_id: E.GOOGLE_ADS_CLIENT_ID,
      client_secret: E.GOOGLE_ADS_CLIENT_SECRET,
      refresh_token: E.GOOGLE_ADS_REFRESH_TOKEN,
      grant_type: 'refresh_token',
    }),
  });
  const text = await r.text();
  let d;
  try { d = JSON.parse(text); } catch { throw new Error(`Google OAuth: не JSON (HTTP ${r.status}): ${text.slice(0, 300)}`); }
  if (!r.ok) {
    const hint = d.error === 'invalid_grant'
      ? ' Скорее всего, refresh token протух: проверь, что OAuth consent screen в статусе "In production", и получи токен заново.'
      : '';
    throw new Error('Google OAuth error: ' + JSON.stringify(d) + hint);
  }
  return d.access_token;
}

async function runQuery(token, query) {
  const url = `https://googleads.googleapis.com/${API_VERSION}/customers/${E.GOOGLE_ADS_CUSTOMER_ID}/googleAds:search`;
  const headers = {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${token}`,
    'developer-token': E.GOOGLE_ADS_DEVELOPER_TOKEN,
  };
  if (E.GOOGLE_ADS_LOGIN_CUSTOMER_ID) headers['login-customer-id'] = E.GOOGLE_ADS_LOGIN_CUSTOMER_ID;

  const out = [];
  let pageToken;
  do {
    const body = { query, ...(pageToken ? { pageToken } : {}) };
    const r = await fetch(url, { method: 'POST', headers, body: JSON.stringify(body) });
    const text = await r.text();
    let d;
    try { d = JSON.parse(text); } catch { throw new Error(`Google Ads: не JSON (HTTP ${r.status}): ${text.slice(0, 300)}`); }
    if (!r.ok) throw new Error('Google Ads API error: ' + JSON.stringify(d).slice(0, 1200));
    (d.results || []).forEach((x) => out.push(x));
    pageToken = d.nextPageToken;
  } while (pageToken);
  return out;
}

module.exports = { getAccessToken, runQuery };
