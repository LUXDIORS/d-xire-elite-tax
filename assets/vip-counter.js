(function(){
  var els=document.querySelectorAll('[data-vip-counter]');
  if(!els.length)return;
  fetch('/api/vip-count',{cache:'no-store'}).then(function(r){return r.ok?r.json():null}).then(function(d){
    if(!d||typeof d.left!=='number')return;
    els.forEach(function(el){
      var pct=Math.min(100,Math.round(d.claimed/d.total*100));
      el.querySelector('[data-vip-left]').textContent=d.left===0?'All '+d.total+' VIP spots are claimed':d.left+' of '+d.total+' VIP spots left';
      var bar=el.querySelector('[data-vip-bar]'); if(bar){bar.style.width=Math.max(pct,2)+'%';bar.parentElement.hidden=false;bar.parentElement.setAttribute('aria-valuenow',d.claimed);}
    });
  }).catch(function(){});
})();
