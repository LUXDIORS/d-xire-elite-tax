// POST /api/vip-hook?t=TOKEN  (Jotform webhook for the 2027 VIP List form)
// 1) counts the sign-up on the VIP counter, 2) sends it to Kuzzi CRM > Leads.
// Kuzzi needs the KUZZI_KEY secret (Cloudflare Pages > Settings > Variables and secrets).
// Until that secret exists the counter works as before and nothing is sent.
const KUZZI_URL = 'https://api.taxshield.app/api/v1/marketing/website-leads/wl_EJVCXDE9aT6e3IgsWkszOrWQ/';
const SPANISH_FORM = '263559343191058';
const FORM_IDS = ['262875756033061', '263559343191058']; // English VIP form, Spanish VIP form
// Other website forms: sent to Kuzzi only, never counted as VIP sign-ups.
const CONTACT_FORM = '263107585683061';
const CHECKLIST_FORM = '262877031582058';
const REFERRAL_FORM = '262984883633069';
const OTHER_FORMS = [CONTACT_FORM, CHECKLIST_FORM, REFERRAL_FORM];
const text = (v) => (Array.isArray(v) ? v.join(', ') : v == null ? '' : String(v)).trim().slice(0, 300);

const incomeCode = (v) => {
  if (!v) return 'Income not given';
  const w2 = /W-2/i.test(v), biz = /1099/.test(v);
  return w2 && biz ? 'W-2+1099' : w2 ? 'W-2' : biz ? '1099' : /other|otros/i.test(v) ? 'Other income' : 'Income unsure';
};
const reachCode = (v) => (/text/i.test(v) ? 'Text' : /call|llamada/i.test(v) ? 'Call' : 'Email');

// The consent widget must clearly say yes; anything unclear counts as no.
const saidYes = (v) => { const t = text(v); return /accept|agree|yes|true|checked/i.test(t) && !/\b(not|no|false)\b|unchecked|declin|disagree/i.test(t); };

export function toOtherLead(rawIn, formID, submissionID) {
  const q = {};
  for (const [k, v] of Object.entries(rawIn)) { const m = /^q(\d+)_/.exec(k); if (m) q[m[1]] = v; }
  const person = (n, e, p) => ({
    first_name: text((q[n] || {}).first), last_name: text((q[n] || {}).last), email: text(q[e]),
    phone: text(q[p] && typeof q[p] === 'object' ? q[p].full : q[p]), language: 'English', jotform_id: submissionID,
  });
  if (formID === CONTACT_FORM) {
    return { ...person(3, 4, 5), message: text(q[7]) || 'Contact form', agreed_to_texts: 'No',
      form_name: ['Contact form', 'NO TEXTS', text(q[6]) || 'No topic'].join(' - ') };
  }
  if (formID === CHECKLIST_FORM) {
    const ok = saidYes(q[9]);
    return { ...person(4, 5, 6), message: 'Free checklist download: ' + text(q[7]), agreed_to_texts: ok ? 'Yes' : 'No',
      form_name: ['Free checklist', ok ? 'Texts OK' : 'NO TEXTS', saidYes(q[8]) ? 'Emails OK' : 'NO MARKETING EMAILS'].join(' - ') };
  }
  return { ...person(3, 4, 5), message: 'Referral partner application', agreed_to_texts: 'No',
    form_name: ['REFERRAL PARTNER', 'NO TEXTS', 'Prefers ' + (text(q[11]) || 'Email')].join(' - ') };
}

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
    const other = OTHER_FORMS.includes(formID);
    const lead = (other ? toOtherLead : toLead)(JSON.parse(rawRequest), formID, submissionID);
    const post = () => fetch(KUZZI_URL, {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'X-Kuzzi-Key': env.KUZZI_KEY },
      body: JSON.stringify(lead),
    });
    let res = await post();
    if (res.status === 400 || res.status === 422) { lead.form_name = other ? 'Website form' : '2027 VIP List'; res = await post(); }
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
  const other = OTHER_FORMS.includes(formID);
  if ((!other && !FORM_IDS.includes(formID)) || !/^\d{6,}$/.test(submissionID)) return new Response('ignored', { status: 200 });
  const seenKey = 'sub:' + submissionID;
  if (await env.VIP_KV.get(seenKey)) return new Response('duplicate', { status: 200 });
  await env.VIP_KV.put(seenKey, '1');
  if (!other) {
    const claimed = (parseInt((await env.VIP_KV.get('claimed')) || '0', 10) || 0) + 1;
    await env.VIP_KV.put('claimed', String(claimed));
  }
  waitUntil(sendToKuzzi(env, rawRequest, formID, submissionID));
  return new Response('ok', { status: 200 });
}
export async function onRequest() { return new Response('method not allowed', { status: 405 }); }
