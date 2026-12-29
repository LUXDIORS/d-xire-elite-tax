/* D-XIRE A/B test: 50/50 split on elements marked data-ab-b. H1 and page facts stay the same for Google.
   Starts on data-ab-start (YYYY-MM-DD). Owner visits (dxire_owner) are skipped.
   Measured with no Tag Manager changes: the variant is added to the page URL (?ab=<test>-<A|B>, read by GA4 page_view
   as page_location) and to each button marked data-ab-cta (read by GA4's automatic outbound-click event as link_url).
   Also pushes dataLayer events ab_view / ab_click in case a Tag Manager trigger is added later. */
(function(){
  var root=document.querySelector('[data-ab-test]'); if(!root) return;
  var test=root.getAttribute('data-ab-test'), start=root.getAttribute('data-ab-start')||'';
  if(start && new Date().toISOString().slice(0,10) < start) return;
  try{ if(localStorage.getItem('dxire_owner')==='1') return; }catch(e){}
  var key='dxab_'+test, v=null;
  try{ v=localStorage.getItem(key); }catch(e){}
  if(v!=='A' && v!=='B'){ v=Math.random()<0.5?'A':'B'; try{ localStorage.setItem(key,v); }catch(e){} }
  var tag=test+'-'+v;
  if(v==='B'){ document.querySelectorAll('[data-ab-b]').forEach(function(el){ el.innerHTML=el.getAttribute('data-ab-b'); }); }
  try{ var u=new URL(location.href); if(u.searchParams.get('ab')!==tag){ u.searchParams.set('ab',tag); history.replaceState(history.state,'',u.toString()); } }catch(e){}
  window.dataLayer=window.dataLayer||[];
  window.dataLayer.push({event:'ab_view',ab_test:test,ab_variant:v});
  document.querySelectorAll('[data-ab-cta]').forEach(function(a){
    try{ var h=new URL(a.href); h.searchParams.set('ab',tag); a.href=h.toString(); }catch(e){}
    a.addEventListener('click',function(){ window.dataLayer.push({event:'ab_click',ab_test:test,ab_variant:v,ab_cta:a.getAttribute('data-ab-cta')}); });
  });
})();
