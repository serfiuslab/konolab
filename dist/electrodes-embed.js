/* KonoLab — blue line: four bilingual scientific cases connected to the research overview. */
(() => {
  "use strict";
  const section = document.getElementById("electrodes-cases");
  if (!section) return;
  const origin = location.origin;
  const names = ["carbon","nanoscale","surfaces","dalton"];
  const items = Object.fromEntries(names.map(name => [name,{
    tab:document.getElementById("electrode-"+name+"-tab"),
    panel:document.getElementById("electrode-"+name+"-panel"),
    frame:document.getElementById("electrode-"+name+"-frame"),
    target:null
  }]));
  const tags = [...document.querySelectorAll("[data-electrode-case][data-electrode-step]")];
  let active = "carbon";
  const language = () => document.documentElement.lang.toLowerCase().startsWith("pt") ? "pt" : "en";
  const reducedMotion = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

  function send(name,payload) {
    const frame=items[name].frame;
    if(frame.hasAttribute("src")) frame.contentWindow?.postMessage(payload,origin);
  }

  function sync(name) {
    send(name,{type:"konolab:language",language:language()});
    if(items[name].target!==null)send(name,{type:"konolab:electrode:select",index:items[name].target});
  }

  function activate(name,step=null,scroll=false) {
    if(!items[name])return;
    active=name;
    if(Number.isInteger(step)&&step>=0&&step<4)items[name].target=step;
    names.forEach(key=>{
      const item=items[key],selected=key===name;
      item.panel.hidden=!selected;
      item.tab.setAttribute("aria-selected",String(selected));
      item.tab.tabIndex=selected?0:-1;
    });
    const item=items[name];
    if(!item.frame.hasAttribute("src")&&item.frame.dataset.src)item.frame.src=item.frame.dataset.src;
    sync(name);
    if(scroll)section.querySelector('.electrodes-tabs').scrollIntoView({behavior:reducedMotion()?"auto":"smooth",block:"start"});
  }

  names.forEach(name=>{
    items[name].tab.addEventListener("click",()=>activate(name));
    items[name].frame.addEventListener("load",()=>sync(name));
  });
  tags.forEach(tag=>{
    tag.setAttribute("aria-pressed","false");
    tag.setAttribute("aria-controls","electrodes-cases");
    tag.addEventListener("click",()=>{
      tags.forEach(other=>other.setAttribute("aria-pressed",String(other===tag)));
      activate(tag.dataset.electrodeCase,Number(tag.dataset.electrodeStep),true);
    });
  });
  section.querySelector(".electrodes-tabs").addEventListener("keydown",event=>{
    if(!["ArrowLeft","ArrowRight","Home","End"].includes(event.key))return;
    event.preventDefault();
    const idx=names.indexOf(active);
    const next=event.key==="Home"?0:event.key==="End"?names.length-1:(idx+(event.key==="ArrowRight"?1:-1)+names.length)%names.length;
    activate(names[next]);
    items[names[next]].tab.focus();
  });
  window.addEventListener("konolab:language",()=>names.forEach(sync));
  window.addEventListener("message",event=>{
    if(event.origin!==origin||!event.data||typeof event.data!=="object")return;
    const entry=names.find(name=>event.source===items[name].frame.contentWindow);
    if(!entry)return;
    if(event.data.type==="konolab:electrode:ready")sync(entry);
    if(event.data.type==="konolab:electrode:height"){
      const height=Number(event.data.height);
      if(Number.isFinite(height)&&height>0)items[entry].frame.style.height=Math.min(3100,Math.max(600,Math.ceil(height)))+"px";
    }
  });
  activate(active);
})();
