'use strict';
(() => {
  const keys = {audit:'mesples-pilot-audit-index',suivi:'mesples-pilot-suivi-sessions-v1',compte:'mesples-pilot-ecoconduite-v1'};
  const byId = id => document.getElementById(id);
  const el = (id,text) => {const node=byId(id);if(node)node.textContent=text;};
  const getCount = key => {try{const value=JSON.parse(localStorage.getItem(key)||'[]');return Array.isArray(value)?value.length:0;}catch{return 0;}};
  const labels = {audit:['audit enregistré','audits enregistrés'],suivi:['session enregistrée','sessions enregistrées'],compte:['compte rendu enregistré','comptes rendus enregistrés']};
  function renderCounts() {
    document.querySelectorAll('[data-count]').forEach(node=>{const type=node.dataset.count,n=getCount(keys[type]);node.textContent=n+' '+labels[type][n===1?0:1];});
  }
  function renderConnection() {
    el('connectionText',navigator.onLine?'En ligne':'Sans connexion');
    byId('connection')?.classList.toggle('offline',!navigator.onLine);
  }
  const now=new Date();
  el('dayName',new Intl.DateTimeFormat('fr-FR',{weekday:'long'}).format(now));
  el('dateText',new Intl.DateTimeFormat('fr-FR',{day:'numeric',month:'long',year:'numeric'}).format(now));
  renderCounts();renderConnection();
  window.addEventListener('pageshow',renderCounts);
  window.addEventListener('storage',renderCounts);
  window.addEventListener('online',renderConnection);
  window.addEventListener('offline',renderConnection);
  const panel=byId('installPanel'),toggle=byId('installToggle');
  if(panel&&toggle){
    const show = value => {panel.hidden=!value;toggle.setAttribute('aria-expanded',String(value));};
    toggle.addEventListener('click',()=>show(panel.hidden));
    byId('installClose').addEventListener('click',()=>{show(false);toggle.focus();});
    if(window.matchMedia('(display-mode: standalone)').matches||navigator.standalone===true)toggle.hidden=true;
    let deferred=null;
    window.addEventListener('beforeinstallprompt',event=>{event.preventDefault();deferred=event;byId('nativeInstall').hidden=false;});
    byId('nativeInstall').addEventListener('click',async()=>{if(!deferred)return;await deferred.prompt();deferred=null;byId('nativeInstall').hidden=true;});
    window.addEventListener('appinstalled',()=>{show(false);toggle.hidden=true;});
  }
  if('serviceWorker' in navigator&&window.isSecureContext){
    navigator.serviceWorker.register('./sw.js',{scope:'./'}).then(()=>navigator.serviceWorker.ready).then(()=>{el('offlineStatus','Hors connexion prêt');}).catch(()=>el('offlineStatus','Mode hors connexion indisponible'));
    setTimeout(()=>{if(byId('offlineStatus')?.textContent.includes('Préparation'))el('offlineStatus','Hors connexion non confirmé · réessayez en ligne');},12000);
  } else el('offlineStatus','Mode hors connexion indisponible');
  if(document.body.dataset.module==='audit'){
    document.querySelectorAll('.mp-nav a:not([aria-current])').forEach(link=>link.addEventListener('click',event=>{if(!confirm('Vérifiez que votre audit a été enregistré avant de quitter cette page. Continuer ?'))event.preventDefault();}));
  }
})();
