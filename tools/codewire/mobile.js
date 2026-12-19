// Phone layer for CodeWire Education: offline/install support, bottom tab icons, case-flow scrolling.
(function(){
  const icons={
    reference:'<path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v16H6.5A2.5 2.5 0 0 0 4 21.5z"/><path d="M4 21.5V5.5M8 7h8"/>',
    course:'<path d="M2 9l10-5 10 5-10 5z"/><path d="M6 11v5c3 2.5 9 2.5 12 0v-5"/>',
    practice:'<rect x="4" y="3" width="16" height="18" rx="2"/><path d="M8 9l2 2 4-4M8 16h8"/>',
    explore:'<rect x="3" y="4" width="18" height="17" rx="2"/><path d="M3 9h18M8 2v4M16 2v4M7 13h3M7 17h3M14 13h3"/>',
    codes:'<circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5L21 21"/>',
    sources:'<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>'
  };
  const short={reference:'Home',course:'Course',practice:'Cases',explore:'Tools',codes:'ICD-10',sources:'Sources'};
  document.querySelectorAll('.masthead nav a[data-nav]').forEach(a=>{
    const k=a.dataset.nav,full=a.textContent;
    a.setAttribute('aria-label',full);
    a.innerHTML=`<svg class="nav-icon" viewBox="0 0 24 24" aria-hidden="true">${icons[k]||''}</svg><span class="nav-full">${full}</span><span class="nav-short" aria-hidden="true">${short[k]||full}</span>`;
  });
  const phone=matchMedia('(max-width:640px)');
  // On a phone the case list sits above the case; bring the chosen case (and its feedback) into view.
  document.addEventListener('click',e=>{
    if(!phone.matches)return;
    const pick=e.target.closest('[data-case],[data-next-case]'),ans=e.target.closest('[data-answer]');
    if(pick)setTimeout(()=>document.querySelector('#case-panel')?.scrollIntoView({behavior:'smooth',block:'start'}),60);
    if(ans)setTimeout(()=>document.querySelector('.feedback')?.scrollIntoView({behavior:'smooth',block:'nearest'}),60);
  });
  const main=document.getElementById('main');
  // Offline + home-screen install
  if('serviceWorker' in navigator && location.protocol!=='file:'){
    navigator.serviceWorker.register('sw.js').then(reg=>{
      reg.addEventListener('updatefound',()=>{const w=reg.installing;w&&w.addEventListener('statechange',()=>{
        if(w.state==='installed'&&navigator.serviceWorker.controller){
          const bar=document.createElement('div');bar.className='update-bar';bar.setAttribute('role','status');
          bar.innerHTML='<span>A new version of CodeWire is ready.</span><button type="button">Refresh</button>';
          bar.querySelector('button').onclick=()=>location.reload();document.body.append(bar);
        }});});
    }).catch(()=>{});
  }
})();
