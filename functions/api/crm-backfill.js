// POST /api/crm-backfill
// Sends older sign-ups to Kuzzi CRM > Leads. It only sends records the site owner has queued
// in KV as backfill:<id>, deletes each one once Kuzzi accepts it, and returns counts only.
// Calling it with nothing queued does nothing.
const KUZZI_URL = 'https://api.taxshield.app/api/v1/marketing/website-leads/wl_EJVCXDE9aT6e3IgsWkszOrWQ/';
export async function onRequestPost({ env }) {
  if (!env.KUZZI_KEY || !env.VIP_KV) return Response.json({ sent: 0, failed: 0 });
  const { keys } = await env.VIP_KV.list({ prefix: 'backfill:', limit: 20 });
  let sent = 0, failed = 0;
  for (const { name } of keys) {
    const body = await env.VIP_KV.get(name);
    if (!body) continue;
    let status = 'error';
    try {
      status = String((await fetch(KUZZI_URL, {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'X-Kuzzi-Key': env.KUZZI_KEY },
        body,
      })).status);
    } catch (e) {}
    await env.VIP_KV.put('kuzzi:' + name.slice(9), status);
    if (status === '200' || status === '201') { await env.VIP_KV.delete(name); sent++; } else failed++;
  }
  return Response.json({ sent, failed });
}
export async function onRequest() { return new Response('method not allowed', { status: 405 }); }
