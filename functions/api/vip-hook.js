// POST /api/vip-hook?t=TOKEN  (Jotform webhook for the 2027 VIP List form)
// 1) counts the sign-up on the VIP counter, 2) sends it to Kuzzi CRM > Leads.
// Kuzzi needs the KUZZI_KEY secret (Cloudflare Pages > Settings > Variables and secrets).
// Until that secret exists the counter works as before and nothing is sent.
const KUZZI_URL = 'https://api.taxshield.app/api/v1/marketing/website-leads/wl_EJVCXDE9aT6e3IgsWkszOrWQ/';
const SPANISH_FORM = '263559343191058';
const FORM_IDS = ['262875756033061', '263559343191058']; // English VIP form, Spanish VIP form
const text = (v) => (Array.isArray(v) ? v.join(', ') : v == null ? '' : String(v)).trim().slice(0, 300);

export function toLead(raw, formID, submissionID) {
  const name = raw.q2_q2_fullname0 || {};
  const phone = raw.q5_q5_phone3;
  const spanish = formID === SPANISH_FORM;
  return {
    first_name: text(name.first),
    last_name: text(name.last),
    phone: text(phone && typeof phone === 'object' ? phone.full : phone),
    email: text(raw.q4_q4_email2),
    message: '2027 VIP list sign-up',
    form_name: spanish ? '2027 VIP List (Spanish)' : '2027 VIP List',
    agreed_to_texts: text(raw.q8_q8_checkbox6) ? 'Yes' : 'No',
    best_way_to_reach: text(raw.q6_q6_radio4),
    income_type: text(raw.q7_q7_radio5),
    language: spanish ? 'Spanish' : 'English',
    utm_source: text(raw.q14_utmSource),
    jotform_id: submissionID,
  };
}

async function sendToKuzzi(env, rawRequest, formID, submissionID) {
  if (!env.KUZZI_KEY) return;
  let status = 'error';
  try {
    const res = await fetch(KUZZI_URL, {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'X-Kuzzi-Key': env.KUZZI_KEY },
      body: JSON.stringify(toLead(JSON.parse(rawRequest), formID, submissionID)),
    });
    status = String(res.status);
  } catch (e) {}
  // Status only, never the person's details.
  await env.VIP_KV.put('kuzzi:' + submissionID, status);
}

export async function onRequestPost({ request, env, waitUntil }) {
  const url = new URL(request.url);
  if (!env.VIP_HOOK_TOKEN || url.searchParams.get('t') !== env.VIP_HOOK_TOKEN) {
    return new Response('forbidden', { status: 403 });
  }
  let formID = '', submissionID = '', rawRequest = '';
  try {
    const fd = await request.formData();
    formID = String(fd.get('formID') || '');
    submissionID = String(fd.get('submissionID') || '');
    rawRequest = String(fd.get('rawRequest') || '');
  } catch (e) {
    return new Response('bad request', { status: 400 });
  }
  if (!FORM_IDS.includes(formID) || !/^\d{6,}$/.test(submissionID)) return new Response('ignored', { status: 200 });
  const seenKey = 'sub:' + submissionID;
  if (await env.VIP_KV.get(seenKey)) return new Response('duplicate', { status: 200 });
  await env.VIP_KV.put(seenKey, '1');
  const claimed = (parseInt((await env.VIP_KV.get('claimed')) || '0', 10) || 0) + 1;
  await env.VIP_KV.put('claimed', String(claimed));
  waitUntil(sendToKuzzi(env, rawRequest, formID, submissionID));
  return new Response('ok', { status: 200 });
}
export async function onRequest() { return new Response('method not allowed', { status: 405 }); }
