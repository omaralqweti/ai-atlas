'use strict';
(() => {
  const menus={lab:()=>AtlasExperiments.open('lab'),arena:()=>AtlasExperiments.open('arena'),
    dashboard:AtlasCommunity.dashboard,alerts:()=>AtlasCommunity.radar(true),suggest:()=>AtlasCommunity.request('tool')};
  for(const name of ['audiences','workflows','academy','arabic','deals','privacy','help'])menus[name]=()=>AtlasGuides.open(name);
  for(const [name,open] of Object.entries(menus))$('atlas-'+name).onclick=open;
  $('nav-radar').onclick=()=>AtlasCommunity.radar();
  $('footer-support').onclick=()=>AtlasGuides.open('help','support');
  $('mobile-home').onclick=()=>window.scrollTo({top:0});
  $('mobile-find').onclick=()=>{$('search').scrollIntoView({block:'center'});$('search').focus({preventScroll:true});};
  $('mobile-ai').onclick=()=>$('recommend').click();
  $('mobile-fav').onclick=()=>{if(!onlyFav)$('fav').click();$('directory').scrollIntoView({block:'start'});};
  $('mobile-me').onclick=()=>user?AtlasCommunity.dashboard():$('account').click();
  document.addEventListener('pointerdown',e=>{if(!$('site-menu').contains(e.target))$('site-menu').open=false;});
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&$('site-menu').open){$('site-menu').open=false;$('site-menu').querySelector('summary').focus();}});
  const suggestions=$('atlas-suggestions');
  $('search').addEventListener('input',()=>{
    const text=$('search').value.trim();suggestions.replaceChildren();
    const options=text?AtlasDiscovery.rank(tools,text).slice(0,6).map(x=>x.name):atlasTasks.slice(0,6).map(x=>t(x[0],x[1]));
    for(const value of options){const item=el('option');item.value=value;suggestions.append(item);}
  });
  if('serviceWorker' in navigator && window.isSecureContext){
    window.addEventListener('load',()=>navigator.serviceWorker.register('./sw.js',{scope:'./'}).catch(()=>{}));
  }
})();
