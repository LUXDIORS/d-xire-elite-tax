// GET /api/vip-count -> {"total":100,"claimed":N,"left":M}
export async function onRequestGet({ env }) {
  const total = parseInt(env.VIP_TOTAL || '100', 10);
  let claimed = 0;
  try { claimed = parseInt((await env.VIP_KV.get('claimed')) || '0', 10) || 0; } catch (e) {}
  const left = Math.max(0, total - claimed);
  return new Response(JSON.stringify({ total, claimed, left }), {
    headers: { 'content-type': 'application/json', 'cache-control': 'public, max-age=60' },
  });
}
