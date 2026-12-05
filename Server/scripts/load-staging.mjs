// k6 run -e STAGING_API_URL=https://... Server/scripts/load-staging.mjs
import http from 'k6/http';
import { check, sleep } from 'k6';
const base = (__ENV.STAGING_API_URL || '').replace(/\/$/, '');
if (!base || /circula-api-bmbv\.onrender\.com/i.test(base)) throw new Error('Usar exclusivamente una API de staging aislada.');
export const options = {
  stages: [{ duration: '1m', target: 10 }, { duration: '3m', target: 50 }, { duration: '3m', target: 100 }, { duration: '30s', target: 200 }, { duration: '1m', target: 0 }],
  thresholds: { http_req_failed: ['rate<0.001'], http_req_duration: ['p(95)<1000'], checks: ['rate>0.999'] },
};
export default function () {
  const result = http.get(`${base}/posts`, { timeout: '10s' });
  check(result, { 'catálogo 200': response => response.status === 200 });
  sleep(3 + Math.random() * 4);
}
