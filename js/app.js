
const $ = (s) => document.querySelector(s);
const grid = $("#grid");
const search = $("#search");
const category = $("#category");
const sort = $("#sort");
const btnTop = $("#btnTop");
const btnReset = $("#btnReset");
const btnChannel = $("#btnChannel");
const btnAdd = $("#btnAdd");
const btnExport = $("#btnExport");
const btnImportOpen = $("#btnImportOpen");
const btnImport = $("#btnImport");
const viewSel = $("#view");
const btnEditMode = $("#btnEditMode");
const footerQR = $("#footerQR");

const modal = document.createElement("div");
modal.className = "modal";
modal.innerHTML = `<div class="panel">
  <h3 id="mTitle" style="margin:0 0 6px">Producto</h3>
  <div class="formgrid">
    <input id="f_title" placeholder="Título">
    <select id="f_cat">
      <option>Perros</option><option>Gatos</option><option>Aves</option><option>Peces</option><option>Ropa</option><option>Accesorios</option>
    </select>
    <input id="f_animal" placeholder="Emoji/Animal (🐶 Pastor Alemán)">
    <input id="f_image" placeholder="URL de imagen (https://...)">
    <input id="f_price" type="number" step="0.01" placeholder="Precio (USD)">
    <input id="f_rating" type="number" step="0.1" min="1" max="5" placeholder="Rating (1-5)">
    <input id="f_url" placeholder="URL de Amazon con tu tag">
    <label><input id="f_prime" type="checkbox"> Prime</label>
    <label><input id="f_top" type="checkbox"> Top</label>
  </div>
  <div class="formrow">
    <button id="f_save" class="btn accent">Guardar</button>
    <button id="f_delete" class="btn">Eliminar</button>
    <button id="f_cancel" class="btn">Cancelar</button>
  </div>
</div>`;
document.body.appendChild(modal);

const f_title = modal.querySelector("#f_title");
const f_cat = modal.querySelector("#f_cat");
const f_animal = modal.querySelector("#f_animal");
const f_image = modal.querySelector("#f_image");
const f_price = modal.querySelector("#f_price");
const f_rating = modal.querySelector("#f_rating");
const f_url = modal.querySelector("#f_url");
const f_prime = modal.querySelector("#f_prime");
const f_top = modal.querySelector("#f_top");
const f_save = modal.querySelector("#f_save");
const f_cancel = modal.querySelector("#f_cancel");
const f_delete = modal.querySelector("#f_delete");

btnChannel.addEventListener("click", () => window.open(CHANNEL_URL, "_blank", "noopener"));

let BASE = [], CUSTOM = [], OVERRIDES = {}, HIDDEN = new Set();
let CURRENT_ID = null, EDIT_MODE = false;

function loadLocal(){
  try { CUSTOM = JSON.parse(localStorage.getItem("customProducts")||"[]"); } catch(e){ CUSTOM = []; }
  try { OVERRIDES = JSON.parse(localStorage.getItem("overridesById")||"{}"); } catch(e){ OVERRIDES = {}; }
  try { HIDDEN = new Set(JSON.parse(localStorage.getItem("hiddenIds")||"[]")); } catch(e){ HIDDEN = new Set(); }
  EDIT_MODE = localStorage.getItem("editMode") === "1";
}
function saveLocal(){
  localStorage.setItem("customProducts", JSON.stringify(CUSTOM));
  localStorage.setItem("overridesById", JSON.stringify(OVERRIDES));
  localStorage.setItem("hiddenIds", JSON.stringify([...HIDDEN]));
  localStorage.setItem("editMode", EDIT_MODE ? "1" : "0");
}
function setEditMode(on){
  EDIT_MODE = !!on;
  btnEditMode.textContent = "Edición: " + (EDIT_MODE ? "ON" : "OFF");
  document.querySelectorAll(".adminOnly").forEach(el => el.classList.toggle("hidden", !EDIT_MODE));
  render(); saveLocal();
}

function loadAll(){
  return fetch("data/products.json").then(r => r.json()).then(d => {
    BASE = d; loadLocal(); setEditMode(EDIT_MODE);
    PRODUCTS = mergeAll(); render();
    const q = new QRCode(4, 0); q.addData(CHANNEL_URL); footerQR.innerHTML = q.createImgTag(4);
  });
}
function mergeAll(){
  const map = new Map();
  for(const p of BASE){
    if(HIDDEN.has(p.id)) continue;
    const ov = OVERRIDES[p.id];
    map.set(p.id, ov ? {...ov} : {...p});
  }
  for(const c of CUSTOM){ map.set(c.id, {...c}); }
  return [...map.values()];
}
function starStr(x=0){const full=Math.round(x);return "★".repeat(full)+"☆".repeat(5-full)}
function tag(label){return `<span class="tag">${label}</span>`}
function card(p){
  const prime = p.prime ? tag("Prime") : "";
  const cat = tag(p.category);
  const a = (p.animal||"").split(" ")[0] || "🐾";
  const top = p.top ? `<span class="badge">TOP</span>` : "";
  const img = p.image ? `<img src="${p.image}" alt="${p.title}">` : `<div style="font-size:44px">${a}</div>`;
  const admin = EDIT_MODE ? `<div class="admin">
      <button class="btn" onclick='editItem(${JSON.stringify(p.id)})'>Editar</button>
      <button class="btn" onclick='deleteItem(${JSON.stringify(p.id)})'>Eliminar</button>
    </div>` : "";
  return `<article class="card">
    ${top}
    <div class="imgwrap">${img}</div>
    <div class="title-sm">${p.title}</div>
    <div class="stars" aria-label="Calificación">${starStr(p.rating)} <span style="color:#95a3b8">(${Number(p.rating||0).toFixed(1)})</span></div>
    <div class="price">$${Number(p.price||0).toFixed(2)}</div>
    <div class="tags">${prime}${cat}</div>
    <div class="actions">
      <a class="btn accent" href="${p.affiliate_url}" target="_blank" rel="noopener">Ver en Amazon</a>
      <button class="btn" onclick='copyLink(${JSON.stringify(p.id)})'>Copiar link</button>
    </div>
    ${admin}
  </article>`;
}
function copyLink(id){
  const p = PRODUCTS.find(x => x.id === id); if(!p) return;
  const msg = `${p.title} · ${p.affiliate_url}`;
  if (navigator.clipboard){ navigator.clipboard.writeText(msg); alert("Enlace copiado ✅"); }
  else { prompt("Copia el enlace:", msg); }
}
function applyFilters(list){
  const q = (search.value || "").toLowerCase().trim();
  const cat = category.value;
  let out = list.filter(p => (cat==="Todos" || p.category===cat) && p.title.toLowerCase().includes(q));
  switch (sort.value){
    case "price-asc": out.sort((a,b)=>a.price-b.price); break;
    case "price-desc": out.sort((a,b)=>b.price-a.price); break;
    case "rating-desc": out.sort((a,b)=>b.rating-a.rating); break;
  }
  return out;
}
let PRODUCTS = [];
function render(list = PRODUCTS){ grid.innerHTML = applyFilters(list).map(card).join(""); }
search.addEventListener("input", ()=>render());
category.addEventListener("change", ()=>render());
sort.addEventListener("change", ()=>render());
viewSel.addEventListener("change", ()=>{ if(viewSel.value==="compact") document.body.classList.add("compact"); else document.body.classList.remove("compact"); });
document.body.classList.add("compact");
btnTop.addEventListener("click", ()=>{ render(PRODUCTS.filter(p=>p.top).slice(0,10)); });

btnAdd.addEventListener("click", ()=>{ if(!EDIT_MODE){ alert("Activa el modo edición para agregar."); return; } CURRENT_ID=null; openModal({title:"",category:"Perros",animal:"🐾",image:"",price:"",rating:"",affiliate_url:"",prime:false,top:false}); });
function openModal(p){ f_title.value=p.title||""; f_cat.value=p.category||"Perros"; f_animal.value=p.animal||"🐾"; f_image.value=p.image||""; f_price.value=p.price||""; f_rating.value=p.rating||""; f_url.value=p.affiliate_url||""; f_prime.checked=!!p.prime; f_top.checked=!!p.top; modal.style.display="flex"; }
f_cancel.addEventListener("click", ()=>{ modal.style.display="none"; });
modal.addEventListener("click", (e)=>{ if(e.target===modal){ modal.style.display="none"; } });

let CURRENT_ID=null;
f_save.addEventListener("click", ()=>{
  if(!EDIT_MODE){ alert("Activa el modo edición para guardar cambios."); return; }
  const item={ id: CURRENT_ID ?? Date.now(), title: f_title.value.trim(), category: f_cat.value, animal: f_animal.value.trim()||"🐾", image: f_image.value.trim(), price: Number(f_price.value||0), rating: Number(f_rating.value||0), prime: f_prime.checked, top: f_top.checked, affiliate_url: f_url.value.trim() };
  if(!item.title || !item.affiliate_url){ alert("Título y URL son obligatorios"); return; }
  const inBase = BASE.some(p=>p.id=== (CURRENT_ID??item.id));
  if(CURRENT_ID===null){ CUSTOM.push(item); } else { if(inBase){ OVERRIDES[CURRENT_ID]=item; } else { const i=CUSTOM.findIndex(p=>p.id===CURRENT_ID); if(i>=0) CUSTOM[i]=item; else CUSTOM.push(item);} }
  saveLocal(); PRODUCTS=mergeAll(); render(); modal.style.display="none";
});
function editItem(id){ if(!EDIT_MODE){ alert("Activa el modo edición para editar."); return;} CURRENT_ID=id; const p=PRODUCTS.find(x=>x.id===id); if(!p)return; openModal(p); }
function deleteItem(id){ if(!EDIT_MODE){ alert("Activa el modo edición para eliminar."); return;} const inBase=BASE.some(p=>p.id===id); if(!confirm("¿Eliminar este producto?")) return; if(inBase){ HIDDEN.add(id); delete OVERRIDES[id]; } else { const i=CUSTOM.findIndex(p=>p.id===id); if(i>=0) CUSTOM.splice(i,1);} saveLocal(); PRODUCTS=mergeAll(); render(); }

btnExport.addEventListener("click", ()=>{ const blob=new Blob([JSON.stringify(PRODUCTS,null,2)],{type:"application/json"}); const a=document.createElement("a"); a.href=URL.createObjectURL(blob); a.download="catalogo.json"; a.click(); URL.revokeObjectURL(a.href); });
btnImportOpen.addEventListener("click", ()=>{ if(!EDIT_MODE){ alert("Activa el modo edición para importar."); return;} btnImport.click(); });
btnImport.addEventListener("change",(e)=>{ const file=e.target.files?.[0]; if(!file) return; const reader=new FileReader(); reader.onload=()=>{ try{ const arr=JSON.parse(reader.result); if(!Array.isArray(arr)) throw new Error("Formato inválido"); HIDDEN=new Set(BASE.map(p=>p.id)); OVERRIDES={}; CUSTOM=arr.map((p,i)=>({...p, id: p.id ?? Date.now()+i })); saveLocal(); PRODUCTS=mergeAll(); render(); alert("Catálogo importado."); }catch(err){ alert("No se pudo importar: "+err.message);} }; reader.readAsText(file); });
btnReset.addEventListener("click", ()=>{ if(!EDIT_MODE){ alert("Activa el modo edición para resetear."); return;} if(!confirm("¿Restaurar catálogo de ejemplo?")) return; CUSTOM=[]; OVERRIDES={}; HIDDEN=new Set(); saveLocal(); PRODUCTS=mergeAll(); render(); });
btnEditMode.addEventListener("click", ()=> setEditMode(!(localStorage.getItem("editMode")==="1")));
function setEditMode(on){ localStorage.setItem("editMode", on?'1':'0'); EDIT_MODE=on; btnEditMode.textContent="Edición: "+(on?"ON":"OFF"); document.querySelectorAll(".adminOnly").forEach(el=>el.classList.toggle("hidden", !on)); render(); }
loadAll();
