/* D-XIRE A/B test: 50/50 split on elements marked data-ab-b. H1 and page facts stay the same for Google.
   Starts on data-ab-start (YYYY-MM-DD, Central time not required). Owner visits (dxire_owner) are skipped.
   Sends dataLayer events: ab_view {ab_test, ab_variant} and ab_click {ab_test, ab_variant, ab_cta}. */
(function(){
  var root=document.querySelector('[data-ab-test]'); if(!root) return;
  var test=root.getAttribute('data-ab-test'), start=root.getAttribute('data-ab-start')||'';
  if(start && new Date().toISOString().slice(0,10) < start) return;
  try{ if(localStorage.getItem('dxire_owner')==='1') return; }catch(e){}
  var key='dxab_'+test, v=null;
  try{ v=localStorage.getItem(key); }catch(e){}
  if(v!=='A' && v!=='B'){ v=Math.random()<0.5?'A':'B'; try{ localStorage.setItem(key,v); }catch(e){} }
  if(v==='B'){ document.querySelectorAll('[data-ab-b]').forEach(function(el){ el.innerHTML=el.getAttribute('data-ab-b'); }); }
  window.dataLayer=window.dataLayer||[];
  window.dataLayer.push({event:'ab_view',ab_test:test,ab_variant:v});
  document.querySelectorAll('[data-ab-cta]').forEach(function(a){
    a.addEventListener('click',function(){ window.dataLayer.push({event:'ab_click',ab_test:test,ab_variant:v,ab_cta:a.getAttribute('data-ab-cta')}); });
  });
})();
