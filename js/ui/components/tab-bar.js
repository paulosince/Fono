export function mountTabBar(nav, order, onSelect) {
  const tabs=Object.fromEntries(order.map(id=>[id,document.getElementById('nav-'+id)]));
  const labels=Object.fromEntries(order.map(id=>[id,tabs[id].querySelector('.nav-text')]));
  const controller=new AbortController();
  for(const id of order) tabs[id].addEventListener('click',()=>onSelect(id),{signal:controller.signal});
  return Object.freeze({
    profileTab:tabs.profile,
    update({onTabs,pending,section}){
      nav.hidden=!(onTabs||pending);
      nav.inert=!onTabs;
      nav.toggleAttribute('aria-busy',pending);
      nav.style.setProperty('--dock-index',String(order.indexOf(section)));
      for(const id of order){
        if(onTabs&&id===section)tabs[id].setAttribute('aria-current','page');
        else tabs[id].removeAttribute('aria-current');
      }
    },
    updateLabels(label,copy){
      nav.setAttribute('aria-label',label);
      for(const id of order)if(labels[id].textContent!==copy[id])labels[id].textContent=copy[id];
    },
    dispose(){controller.abort();}
  });
}
