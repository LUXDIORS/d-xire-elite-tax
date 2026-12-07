/* D-XIRE "Find your tax service" guided quiz. Fills every [data-service-finder]. */
(function () {
  var VIP = 'https://form.jotform.com/262875756033061';
  var Q = [
    { id: 'income', q: 'How do you make your money?', hint: 'Pick the one that sounds most like you.', a: [
      ['w2', 'I work a W-2 job'],
      ['mixed', 'W-2 job + a side hustle or 1099'],
      ['self', 'I work for myself (1099 / self-employed)'],
      ['unsure', 'I’m not sure']
    ]},
    { id: 'life', q: 'Did anything big change for you this year?', hint: 'Choose the biggest one.', a: [
      ['kids', 'Had a baby or added a dependent'],
      ['married', 'Got married or divorced'],
      ['moved', 'Moved or changed jobs'],
      ['none', 'Nothing major']
    ]},
    { id: 'where', q: 'Where do you live?', hint: 'I work with clients virtually in all 50 states.', a: [
      ['katy', 'Katy or the Houston area'],
      ['texas', 'Somewhere else in Texas'],
      ['other', 'Another state']
    ]}
  ];

  var SERVICES = {
    w2: { title: 'W-2 & Family Tax Prep', url: '/w2-mixed-income-taxes/',
      why: 'You get paid on a W-2. I’ll go over every credit your household may qualify for, like the Child Tax Credit and Earned Income Credit.',
      tool: ['/withholding-estimator/', 'Check your withholding'] },
    mixed: { title: 'W-2 + 1099 Mixed Income Tax Prep', url: '/w2-mixed-income-taxes/',
      why: 'You have a job and side income. I’ll put both on one return and make sure your side-hustle expenses count.',
      tool: ['/1099-tax-calculator/', 'Estimate tax on your side income'] },
    self: { title: '1099 & Self-Employed Tax Prep', url: '/1099-self-employed-taxes/',
      why: 'You work for yourself. I’ll help you report your income and find the write-offs that lower what you owe.',
      tool: ['/1099-tax-calculator/', 'Try the free 1099 Tax Calculator'] },
    selfTx: { title: 'Texas 1099 & Self-Employed Tax Prep', url: '/texas-1099-self-employed-taxes/',
      why: 'You work for yourself in Texas. I’ll help you report your income and find the write-offs that lower what you owe.',
      tool: ['/1099-tax-calculator/', 'Try the free 1099 Tax Calculator'] },
    unsure: { title: 'Free Consultation', url: '/contact/#send-message',
      why: 'No problem. Tell me a little about your situation and I’ll point you to the right service.',
      tool: ['/how-it-works/', 'See how it works'] }
  };

  var LIFE = {
    kids: 'A new dependent can change your credits. I’ll go over that with you.',
    married: 'Marriage or divorce can change your filing status. I’ll walk you through it.',
    moved: 'A move or new job can mean extra forms. Bring them all and I’ll sort it out.'
  };

  function track(name, params) {
    try { (window.dataLayer = window.dataLayer || []).push(Object.assign({ event: name }, params || {})); } catch (e) {}
    try { if (window.gtag) window.gtag('event', name, params || {}); } catch (e) {}
  }

  function el(tag, cls, html) { var e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }

  function build(root) {
    var answers = {}, step = 0;
    root.classList.add('sf');
    root.setAttribute('aria-live', 'polite');

    function render() {
      root.innerHTML = '';
      var head = el('div', 'sf-head');
      head.appendChild(el('span', 'kicker', 'Find your tax service'));
      root.appendChild(head);

      if (step < Q.length) {
        var q = Q[step];
        var prog = el('div', 'sf-progress');
        for (var i = 0; i < Q.length; i++) prog.appendChild(el('span', i <= step ? 'on' : ''));
        prog.setAttribute('aria-label', 'Question ' + (step + 1) + ' of ' + Q.length);
        head.appendChild(prog);
        root.appendChild(el('h2', 'sf-q', q.q));
        root.appendChild(el('p', 'sf-hint', q.hint));
        var opts = el('div', 'sf-opts');
        q.a.forEach(function (o) {
          var b = el('button', 'sf-opt', o[1]);
          b.type = 'button';
          b.addEventListener('click', function () {
            answers[q.id] = o[0];
            if (step === 0) track('service_finder_start');
            step++; render();
            var t = root.querySelector('.sf-q, .sf-result h2'); if (t) { t.setAttribute('tabindex', '-1'); t.focus({ preventScroll: true }); }
          });
          opts.appendChild(b);
        });
        root.appendChild(opts);
        if (step > 0) {
          var back = el('button', 'sf-back', '← Back'); back.type = 'button';
          back.addEventListener('click', function () { step--; render(); });
          root.appendChild(back);
        }
        return;
      }

      var key = answers.income;
      if (key === 'self' && answers.where !== 'other') key = 'selfTx';
      var s = SERVICES[key];
      track('service_finder_complete', { service: s.title, income: answers.income, life: answers.life, location: answers.where });

      var r = el('div', 'sf-result');
      r.appendChild(el('span', 'sf-label', 'Your best fit'));
      r.appendChild(el('h2', null, s.title));
      r.appendChild(el('p', null, s.why));
      if (LIFE[answers.life]) r.appendChild(el('p', 'sf-extra', LIFE[answers.life] + ' <a href="/resources/life-events/">Life changes that affect your taxes →</a>'));
      if (answers.where === 'katy') r.appendChild(el('p', 'sf-extra', 'You’re local! I’m based in Katy. <a href="/katy-houston-tax-preparer/">Tax prep in Katy &amp; Houston →</a>'));
      var acts = el('div', 'sf-actions');
      acts.innerHTML =
        '<a class="action" href="' + VIP + '">Join the 2027 VIP List</a>' +
        '<a class="action ghost" href="' + s.url + '">' + (key === 'unsure' ? 'Book a Free Consultation' : 'See this service') + '</a>' +
        '<a class="sf-tool" href="' + s.tool[0] + '">' + s.tool[1] + ' →</a>';
      r.appendChild(acts);
      var again = el('button', 'sf-back', 'Start over'); again.type = 'button';
      again.addEventListener('click', function () { answers = {}; step = 0; render(); });
      r.appendChild(again);
      root.appendChild(r);
    }
    render();
  }

  function init() { document.querySelectorAll('[data-service-finder]').forEach(build); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
