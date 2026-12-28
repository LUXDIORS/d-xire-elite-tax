// POST /api/vip-hook?t=TOKEN  (Jotform webhook for the 2027 VIP List form)
// 1) counts the sign-up on the VIP counter, 2) sends it to Kuzzi CRM > Leads.
// Kuzzi needs the KUZZI_KEY secret (Cloudflare Pages > Settings > Variables and secrets).
// Until that secret exists the counter works as before and nothing is sent.
const KUZZI_URL = 'https://api.taxshield.app/api/v1/marketing/website-leads/wl_EJVCXDE9aT6e3IgsWkszOrWQ/';
const SPANISH_FORM = '263559343191058';
const FORM_IDS = ['262875756033061', '263559343191058']; // English VIP form, Spanish VIP form
const text = (v) => (Array.isArray(v) ? v.join(', ') : v == null ? '' : String(v)).trim().slice(0, 300);

const incomeCode = (v) => {
  if (!v) return 'Income not given';
  const w2 = /W-2/i.test(v), biz = /1099/.test(v);
  return w2 && biz ? 'W-2+1099' : w2 ? 'W-2' : biz ? '1099' : /other|otros/i.test(v) ? 'Other income' : 'Income unsure';
};
const reachCode = (v) => (/text/i.test(v) ? 'Text' : /call|llamada/i.test(v) ? 'Call' : 'Email');

export function toLead(rawIn, formID, submissionID) {
  // Match answers by question number (q8_...), so renaming a question in Jotform can't break this.
  const q = {};
  for (const [k, v] of Object.entries(rawIn)) { const m = /^q(\d+)_/.exec(k); if (m) q[m[1]] = v; }
  const name = q[2] || {};
  const phone = q[5];
  const spanish = formID === SPANISH_FORM;
  const textsOk = !!text(q[8]);
  const income = text(q[7]), reach = text(q[6]);
  return {
    first_name: text(name.first),
    last_name: text(name.last),
    phone: text(phone && typeof phone === 'object' ? phone.full : phone),
    email: text(q[4]),
    message: '2027 VIP list sign-up',
    // Kuzzi shows the form name in Lead History but not the extra answers, so the key facts go here.
    form_name: [spanish ? '2027 VIP (Spanish)' : '2027 VIP', textsOk ? 'Texts OK' : 'NO TEXTS', incomeCode(income), reachCode(reach)].join(' - '),
    agreed_to_texts: textsOk ? 'Yes' : 'No',
    best_way_to_reach: reach,
    income_type: income,
    language: spanish ? 'Spanish' : 'English',
    utm_source: text(q[14]),
    jotform_id: submissionID,
  };
}

async function sendToKuzzi(env, rawRequest, formID, submissionID) {
  if (!env.KUZZI_KEY) return;
  let status = 'error';
  try {
    const lead = toLead(JSON.parse(rawRequest), formID, submissionID);
    const post = () => fetch(KUZZI_URL, {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'X-Kuzzi-Key': env.KUZZI_KEY },
      body: JSON.stringify(lead),
    });
    let res = await post();
    if (res.status === 400 || res.status === 422) { lead.form_name = '2027 VIP List'; res = await post(); }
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
