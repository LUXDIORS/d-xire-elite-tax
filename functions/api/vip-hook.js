// POST /api/vip-hook?t=TOKEN  (Jotform webhook for the 2027 VIP List form)
const FORM_IDS = ['262875756033061', '263559343191058']; // English VIP form, Spanish VIP form
export async function onRequestPost({ request, env }) {
  const url = new URL(request.url);
  if (!env.VIP_HOOK_TOKEN || url.searchParams.get('t') !== env.VIP_HOOK_TOKEN) {
    return new Response('forbidden', { status: 403 });
  }
  let formID = '', submissionID = '';
  try {
    const fd = await request.formData();
    formID = String(fd.get('formID') || '');
    submissionID = String(fd.get('submissionID') || '');
  } catch (e) {
    return new Response('bad request', { status: 400 });
  }
  if (!FORM_IDS.includes(formID) || !/^\d{6,}$/.test(submissionID)) return new Response('ignored', { status: 200 });
  const seenKey = 'sub:' + submissionID;
  if (await env.VIP_KV.get(seenKey)) return new Response('duplicate', { status: 200 });
  await env.VIP_KV.put(seenKey, '1');
  const claimed = (parseInt((await env.VIP_KV.get('claimed')) || '0', 10) || 0) + 1;
  await env.VIP_KV.put('claimed', String(claimed));
  return new Response('ok', { status: 200 });
}
export async function onRequest() { return new Response('method not allowed', { status: 405 }); }
