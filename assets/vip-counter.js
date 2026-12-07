(function(){
  var els=document.querySelectorAll('[data-vip-counter]');
  if(!els.length)return;
  fetch('/api/vip-count',{cache:'no-store'}).then(function(r){return r.ok?r.json():null}).then(function(d){
    if(!d||typeof d.left!=='number')return;
    els.forEach(function(el){
      var pct=Math.min(100,Math.round(d.claimed/d.total*100));
      var es=/^es/i.test(document.documentElement.lang||'');el.querySelector('[data-vip-left]').textContent=es?(d.left===0?'Los '+d.total+' lugares VIP están llenos':'Quedan '+d.left+' de '+d.total+' lugares VIP'):(d.left===0?'All '+d.total+' VIP spots are claimed':d.left+' of '+d.total+' VIP spots left');
      var bar=el.querySelector('[data-vip-bar]'); if(bar){bar.style.width=Math.max(pct,2)+'%';bar.parentElement.hidden=false;bar.parentElement.setAttribute('aria-valuenow',d.claimed);}
    });
  }).catch(function(){});
})();
