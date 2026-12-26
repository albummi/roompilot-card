(()=>{"use strict";
const nav=document.getElementById("manual-nav"), main=document.querySelector("main"), toggle=document.querySelector(".menu-toggle"), backdrop=document.querySelector(".menu-backdrop"), search=document.getElementById("nav-search"), close=document.querySelector(".nav-close"), wrap=document.querySelector(".wrap"), mobile=matchMedia("(max-width:900px)");
if(!nav||!main||!toggle||!search)return;
const make=(tag,cls,text)=>{const el=document.createElement(tag);if(cls)el.className=cls;if(text)el.textContent=text;return el;};
const chapters=[], byId=new Map();let current=null,parent=null;
const donation=main.querySelector(".donate-box");
for(const node of [...main.children]){
 if(/^H[123]$/.test(node.tagName)&&node.id){
  const level=Number(node.tagName[1]), section=make("section","chapter"), item={id:node.id,title:node.textContent,level,section,heading:node,parent:level===3?parent:null};
  section.dataset.chapter=item.id;node.before(section);section.append(node);chapters.push(item);byId.set(item.id,item);current=item;if(level===2)parent=item;
 }else if(current&&node!==donation){current.section.append(node);}
}
if(!chapters.length)return;
const home=chapters[0], crumb=make("div","breadcrumb"), pager=make("div","pager");crumb.setAttribute("aria-label","Breadcrumb");main.prepend(crumb);main.append(pager);if(donation)main.append(donation);
const link=(item,cls)=>{const a=make("a",cls,item.title);a.href="#"+item.id;return a;};
const children=item=>chapters.filter(c=>c.parent===item);
const cards=(item,items,label)=>{if(!items.length)return;const title=make("div","chapter-label",label), grid=make("div","chapter-links");for(const c of items){const a=link(c);a.append(make("span","","›"));grid.append(a);}item.section.append(title,grid);};
cards(home,chapters.filter(c=>c.level===2),"Browse the manual");
for(const item of chapters.filter(c=>c.level===2))cards(item,children(item),"In this chapter");
const related={};
for(const [id,ids] of Object.entries(related)){const item=byId.get(id);if(item)cards(item,ids.map(x=>byId.get(x)).filter(Boolean),"YAML examples");}
const fallback=nav.querySelector(".toc"), menu=make("div","chapter-menu"), results=make("div","search-results");results.hidden=true;results.setAttribute("aria-live","polite");fallback?.replaceWith(menu);nav.append(results);
const label=t=>menu.append(make("div","group-label",t));
const groups=[["Getting started",["installation","quick-start"]],["All elements",["elements"]],["Configuration",["how-the-card-is-laid-out","the-light-bar","choosing-the-entities","display-text-and-visibility","alarms","dialogs","actions-and-popups","appearance","languages"]],["Examples",["examples","function-by-function-yaml-cookbook"]],["Help",["troubleshooting","compatibility-and-known-limitations","support","credits"]]];
const cookbookGroups=[["Room and lighting",["room-name-and-icon","light-group-and-light-bar","automatic-entity-selection"]],["Sensors and devices",["temperature","humidity","co2","windows-and-doors","locks","switches","covers-and-shutters","low-batteries","offline-devices","presence","media-player","now-playing","vacuum-summary-and-controls","vacuum-direct-action"]],["Controls and shortcuts",["onoff-group","power-confirmation-dialog","power-confirmation-slide","power-confirmation-code","power-confirmation-hold","custom-buttons_1","submenu-with-live-sensor-readings","submenu-with-scenes-and-active-state","custom-button-submenu-and-climate-presets"]],["Alarms",["alarm-below-threshold","alarm-above-threshold-and-text","alarm-outside-range","boolean-alarms-and-attributes"]],["Layout and integration",["display-and-text-modes","visibility-and-width","order-rows-and-responsive-layout","appearance-and-sizing","gestures-and-navigation","browser-mod-popup","dialog-timeout-and-sorting","languages-and-migration"]]];
function addGroup(item){const kids=children(item);if(!kids.length){menu.append(link(item));return;}const d=make("details"), summary=make("summary","",item.title);d.append(summary);const overview=link(item);overview.textContent="Overview";d.append(overview);if(item.id==="function-by-function-yaml-cookbook"){const used=new Set();for(const [title,ids] of cookbookGroups){const sub=make("details"), list=ids.map(id=>byId.get(id)).filter(Boolean);if(!list.length)continue;sub.append(make("summary","",title));for(const c of list){sub.append(link(c));used.add(c.id);}d.append(sub);}for(const c of kids.filter(c=>!used.has(c.id)))d.append(link(c));}else for(const c of kids)d.append(link(c));menu.append(d);}
menu.append(link(home));const used=new Set();for(const [title,ids] of groups){const items=ids.map(id=>byId.get(id)).filter(Boolean);if(!items.length)continue;label(title);for(const item of items){addGroup(item);used.add(item.id);}}for(const item of chapters.filter(c=>c.level===2&&!used.has(c.id)))addGroup(item);
const index=chapters.map(item=>({item,hay:(item.title+" "+item.section.textContent).toLowerCase()}));
function setMenu(open){nav.hidden=!open;wrap.classList.toggle("nav-hidden",!open&&!mobile.matches);backdrop.classList.toggle("open",open&&mobile.matches);document.body.classList.toggle("menu-open",open&&mobile.matches);toggle.setAttribute("aria-expanded",String(open));}
function dismiss(){setMenu(false);toggle.focus();}
toggle.addEventListener("click",()=>{const open=nav.hidden;setMenu(open);if(open&&mobile.matches)close.focus();});
close.addEventListener("click",dismiss);backdrop.addEventListener("click",dismiss);mobile.addEventListener("change",()=>setMenu(!mobile.matches));
document.addEventListener("keydown",e=>{if(e.key==="Escape"&&mobile.matches&&!nav.hidden)dismiss();if(e.key==="Tab"&&mobile.matches&&!nav.hidden){const focusable=[...nav.querySelectorAll("button,input,a,summary")].filter(x=>x.getClientRects().length);const first=focusable[0],last=focusable.at(-1);if(e.shiftKey&&document.activeElement===first){e.preventDefault();last?.focus();}else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first?.focus();}}});
function updateSearch(){const q=search.value.toLowerCase().trim();menu.hidden=!!q;results.hidden=!q;results.replaceChildren();if(!q)return;const words=q.split(/\s+/);const matches=index.filter(x=>words.every(w=>x.hay.includes(w))).sort((a,b)=>Number(b.item.title.toLowerCase().includes(q))-Number(a.item.title.toLowerCase().includes(q)));results.append(make("p","",matches.length+" result"+(matches.length===1?"":"s")));for(const {item} of matches){const a=link(item);if(item.parent)a.append(make("small","",item.parent.title));results.append(a);}}
search.addEventListener("input",updateSearch);
function route(focus=false){let id;try{id=decodeURIComponent(location.hash.slice(1));}catch{id="";}const item=byId.get(id)||home;for(const c of chapters)c.section.hidden=c!==item;crumb.replaceChildren(link(home));if(item!==home){if(item.parent){crumb.append(make("span","","/"),link(item.parent));}crumb.append(make("span","","/"),make("span","",item.title));}else crumb.hidden=true;crumb.hidden=item===home;
 const i=chapters.indexOf(item);pager.replaceChildren();for(const [n,cls,t] of [[i-1,"prev","Previous"],[i+1,"next","Next"]]){if(!chapters[n])continue;const a=link(chapters[n],cls);a.prepend(make("small","",t));pager.append(a);}
 if(donation)donation.hidden=item!==home;
 for(const a of nav.querySelectorAll("a")){const active=a.hash==="#"+item.id;a.classList.toggle("active",active);if(active){a.setAttribute("aria-current","page");for(let p=a.parentElement;p&&p!==nav;p=p.parentElement)if(p.tagName==="DETAILS")p.open=true;}else a.removeAttribute("aria-current");}
 document.title=item===home?"RoomPilot manual":item.title+" · RoomPilot manual";window.scrollTo(0,0);if(focus){item.heading.tabIndex=-1;item.heading.focus({preventScroll:true});}
}
nav.addEventListener("click",e=>{const a=e.target.closest("a[href^='#']");if(!a)return;if(mobile.matches)setMenu(false);if(a.hash===location.hash)route(true);});
window.addEventListener("hashchange",()=>route(true));
for(const pre of main.querySelectorAll("pre")){const code=pre.querySelector("code");if(!code)continue;const yaml=code.classList.contains("language-yaml");const b=make("button","copy-code",yaml?"Copy YAML":"Copy code");b.type="button";pre.append(make("span","code-label",yaml?"YAML":"CODE"),b);b.addEventListener("click",async()=>{try{await navigator.clipboard.writeText(code.textContent);b.textContent="Copied";}catch{const r=document.createRange();r.selectNodeContents(code);getSelection().removeAllRanges();getSelection().addRange(r);b.textContent="Selected";}setTimeout(()=>b.textContent=yaml?"Copy YAML":"Copy code",1500);});}
for(const img of main.querySelectorAll("img")){img.style.cursor="zoom-in";img.addEventListener("click",()=>window.open(img.src,"_blank","noopener"));}
document.documentElement.classList.add("js");setMenu(!mobile.matches);route();
})();