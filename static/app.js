const $ = (s) => document.querySelector(s),
  dialog = $("dialog"),
  content = $("#content"),
  picker = $("#picker");
const menu = [
  ["inicio", "Visão geral", "layout-dashboard", "Início"],
  ["biblioteca", "Biblioteca", "clapperboard", "Vídeos"],
  ["agenda", "Calendário", "calendar-days", "Agenda"],
  ["resultados", "Desempenho", "chart-no-axes-column", "Dados"],
  ["contas", "Contas", "users", "Contas"],
];
const networks = ["Instagram", "TikTok", "YouTube", "Facebook"];
const ic = (n) => icons[n] || "",
  esc = (x) =>
    String(x)
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;");
let state,
  page,
  filter = "Todos",
  day = new Date(),
  draft,
  net,
  timer;
const dur = (v) =>
  Math.floor(v.seconds / 60) + ":" + String(v.seconds % 60).padStart(2, "0");
const dt = (d) => d.toLocaleDateString("sv-SE"),
  status = (v) =>
    Object.values(v.jobs).some((j) => j.state === "publicado")
      ? "Publicado"
      : v.fps !== 60
        ? "Arquivo"
        : v.approved
          ? "Aprovado"
          : "Em revisão";
function toast(t) {
  clearTimeout(timer);
  let e = $("#toast");
  (dialog.open ? dialog : document.body).append(e);
  e.textContent = t;
  timer = setTimeout(() => (e.textContent = ""), 3500);
}
window.onunhandledrejection = (e) => toast(e.reason.message);
function btn(label, action, icon = "", cls = "secondary") {
  return (
    '<button class="' +
    cls +
    '" onclick="' +
    action +
    '">' +
    ic(icon) +
    label +
    "</button>"
  );
}
function closeModal() {
  document.body.append($("#toast"));
  dialog.close();
  dialog.innerHTML = "";
}
dialog.oncancel = (e) => {
  e.preventDefault();
  closeModal();
};
function modal(title, html) {
  document.body.append($("#toast"));
  dialog.innerHTML =
    '<div class="between"><h2>' +
    esc(title) +
    '</h2><button class="round" aria-label="Fechar" onclick="closeModal()">' +
    ic("x") +
    "</button></div><br>" +
    html;
  if (!dialog.open) dialog.showModal();
  dialog.scrollTop = 0;
}
function card(v) {
  return `<button class="card" onclick="edit('${v.id}')"><span class="shot"><img src="${v.poster}" alt=""><span class="badge">${status(v)}</span><span class="time">${dur(v)}</span></span><strong>${esc(v.title)}</strong><small>9:16 · ${v.fps} fps${v.plan ? " · " + new Date(v.plan).toLocaleDateString("pt-BR") : ""}</small></button>`;
}
const grid = (vs) =>
  vs.length
    ? '<div class="grid">' + vs.map(card).join("") + "</div>"
    : '<p class="blank">Nenhum vídeo encontrado.</p>';
async function load() {
  state = await api("state");
  page = menu.find((m) => m[0] === location.hash.slice(1)) || menu[0];
  $("nav").innerHTML = menu
    .map(
      (m) =>
        `<a href="#${m[0]}" class="${page === m ? "active" : ""}">${ic(m[2])}<span class="desktop">${m[1]}</span><span class="mobile">${m[3]}</span></a>`,
    )
    .join("");
  $("header").innerHTML =
    `<div><h1>${page[1]}</h1><div class="dates">${new Date().toLocaleDateString("pt-BR", { weekday: "long", day: "numeric", month: "long" })}</div></div>${btn("Novo vídeo", "picker.click()", "plus", "primary")}`;
  const vs = state.videos,
    v = vs.find((x) => status(x) === "Em revisão") || vs[0];
  switch (page[0]) {
    case "inicio":
      content.innerHTML =
        (v
          ? `<div class="hero"><div><div class="eyebrow">${ic("clapperboard")}${status(v).toUpperCase()}</div><h2>${v.title === "R$ 5 mil com Bitcoin sem comprar uma moeda" ? 'R$ 5 mil com Bitcoin <span class="gold">sem comprar uma moeda</span>' : esc(v.title)}</h2><div class="meta">${ic("clock-3")}${dur(v)} &nbsp;·&nbsp; 9:16 &nbsp;·&nbsp; ${v.fps} fps</div><div class="actions">${btn("Assistir", "play('" + v.id + "')", "play", "primary")}${btn("Revisar vídeo", "edit('" + v.id + "')", "pencil")}</div></div></div>`
          : "") +
        '<div class="between section"><h2>Vídeos recentes</h2><a class="gold" href="#biblioteca">Ver todos</a></div>' +
        grid(vs.slice(0, 4)) +
        '<div class="toolbar">'+btn('Acesso neste aparelho','accountsDialog()','settings-2')+'</div>';
      break;
    case "biblioteca":
      content.innerHTML =
        '<input type="search" placeholder="Buscar por título ou tag" oninput="library()"><div class="tabs"></div><div id="list"></div>';
      library();
      break;
    case "agenda":
      calendar();
      break;
    case "contas":
      accounts();
      break;
    case "resultados":
      results();
  }
}
function library() {
  const q = $("input[type=search]").value.toLowerCase();
  $(".tabs").innerHTML = [
    "Todos",
    "Em revisão",
    "Aprovado",
    "Publicado",
    "Arquivo",
  ]
    .map((x) =>
      btn(
        x,
        "filter='" + x + "';library()",
        "",
        "chip " + (x === filter ? "active" : ""),
      ),
    )
    .join("");
  $("#list").innerHTML = grid(
    state.videos.filter(
      (v) =>
        (v.title + v.tags).toLowerCase().includes(q) &&
        (filter === "Todos" || filter === status(v)),
    ),
  );
}
async function play(id, back = false) {
  let v = state.videos.find((x) => x.id === id);
  let url=await videoURL(v); if(!url)return;
  modal(
    v.title,
    `<video playsinline autoplay controls src="${url}" poster="${v.poster}"></video><div class="toolbar"><a class="secondary" download="Max-${v.id}.mp4" href="${url}">${ic("download")}Baixar MP4</a>${btn("Revisar", back ? "editor()" : "edit('" + id + "')", "pencil", "primary")}</div>`,
  );
}
function edit(id, n = "Instagram") {
  draft = structuredClone(state.videos.find((x) => x.id === id));
  net = n;
  editor();
}
function editor() {
  let v = draft;
  modal(
    "Revisar vídeo",
    `<div class="row"><img class="smallpic" src="${v.poster}"><div><h3>${dur(v)} · ${v.fps} fps</h3><a class="gold" download="Max-${v.id}.jpg" href="${v.cover}">Baixar capa</a></div>${btn("Assistir", "play('" + v.id + "',true)", "play")}</div>
 <label>Título do vídeo</label><input maxlength="100" value="${esc(v.title)}" oninput="draft.title=this.value">
 <div id="network"></div>
 <label>Data no calendário · horário local</label><input type="datetime-local" value="${esc(v.plan)}" oninput="draft.plan=this.value"><small>Planejar uma data não publica o vídeo.</small>
 <label>Notas de revisão</label><textarea rows="2" placeholder="O que precisa mudar?" oninput="draft.notes=this.value">${esc(v.notes)}</textarea>
 ${v.fps !== 60 ? "<p>Arquivo sem confirmação de 60 fps. Para aprovar, envie uma nova versão em 60 fps.</p>" : ""}
 <div class="toolbar">${btn("Salvar rascunho", "save(false)", "save")}${v.fps === 60 ? btn(v.approved ? "Salvar aprovado" : "Aprovar vídeo", "save(true)", "check", "primary") : ""}</div>
 <div id="publish"></div>`,
  );
  channel(net);
}
function channel(n) {
  net = n;
  let v = draft;
  $("#network").innerHTML =
    '<div class="tabs">' +
    networks
      .map((x) =>
        btn(x, "channel('" + x + "')", "", "chip " + (x === n ? "active" : "")),
      )
      .join("") +
    "</div>" +
    `<textarea aria-label="Legenda para ${n}" rows="5" oninput="draft.copy[net]=this.value">${esc(v.copy[n])}</textarea>${n === "YouTube" ? '<label>Tags separadas por vírgulas</label><input value="' + esc(v.tags) + '" oninput="draft.tags=this.value">' : ""}<div class="toolbar">${btn("Copiar legenda", "copyText()", "copy")}${btn('Abrir vídeo',"play('"+v.id+"',true)",'video')}</div>`;
  let job = v.jobs[n];
  $("#publish").innerHTML = job
    ? `<p>${n} · ${job.state} · ${new Date(job.at * 1000).toLocaleString("pt-BR")}</p>${job.state === "fila" ? btn("Cancelar envio", "queue(true)") : ""}`
    : n === "TikTok"
      ? '<p>Copie a legenda, salve o vídeo e conclua a postagem no TikTok.</p><a target="_blank" href="https://www.tiktok.com/upload" class="gold">Abrir TikTok</a>'
      : !state.accounts[n]
        ? "<p>" +
          n +
          ' ainda não conectado.</p><a href="#contas" onclick="closeModal()" class="gold">Configurar contas</a>'
        : v.approved
          ? '<div class="toolbar">' +
            btn("Confirmar envio · " + n, "queue(false)", "calendar-clock") +
            "</div>"
          : "";
}
async function copyText() {
  try {
    await navigator.clipboard.writeText(draft.copy[net]);
    toast("Legenda copiada");
  } catch {
    $("#network textarea").select();
    toast("Selecione Copiar no celular");
  }
}
async function save(approved) {
  await api("edit/" + draft.id, { ...draft, approved });
  closeModal();
  await load();
  toast(
    approved ? "Vídeo aprovado. Nenhuma publicação enviada." : "Rascunho salvo",
  );
}
function month(n) {
  day = new Date(day.getFullYear(), day.getMonth() + n, 1);
  calendar();
}
function calendar() {
  let y = day.getFullYear(),
    m = day.getMonth(),
    vs = state.videos;
  let days =
    '<div class="calendar">' +
    ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"]
      .map((x) => "<small>" + x + "</small>")
      .join("") +
    "<span></span>".repeat(new Date(y, m, 1).getDay());
  for (let i = 1; i <= new Date(y, m + 1, 0).getDate(); i++) {
    let d = new Date(y, m, i);
    days += btn(
      i + (vs.some((v) => v.plan.startsWith(dt(d))) ? "<b>•</b>" : ""),
      "day.setDate(" + i + ");calendar()",
      "",
      day.getDate() === i ? "active" : "",
    );
  }
  let list = vs
    .filter((v) => v.plan.startsWith(dt(day)))
    .sort((a, b) => a.plan.localeCompare(b.plan));
  content.innerHTML =
    `<div class="box"><div class="between">${btn("", "month(-1)", "chevron-left", "round")}<h3>${day.toLocaleDateString("pt-BR", { month: "long", year: "numeric" })}</h3>${btn("", "month(1)", "chevron-right", "round")}</div>${days}</div></div><div class="between section"><h2>${day.toLocaleDateString("pt-BR", { day: "numeric", month: "long" })}</h2>${btn("Planejar", "plan()", "plus")}</div>` +
    list
      .map(
        (v) =>
          `<button class="box row" style="width:100%;justify-content:start;text-align:left" onclick="edit('${v.id}')"><img src="${v.poster}"><span>${esc(v.title)}<small>${v.plan.slice(11)} · ${
            Object.keys(v.jobs).length
              ? Object.entries(v.jobs)
                  .map(([n, j]) => n + " " + j.state)
                  .join(", ")
              : "Só no calendário"
          }</small></span></button>`,
      )
      .join("") +
    (!list.length ? "<p>Nenhum vídeo planejado para este dia.</p>" : "");
}
function plan() {
  modal(
    "Escolha um vídeo",
    grid(state.videos).replaceAll('onclick="edit(', 'onclick="setDay('),
  );
}
function setDay(id) {
  edit(id);
  draft.plan = dt(day) + "T19:00";
  editor();
}
function results() {
  let rows = state.videos.flatMap((v) =>
    Object.entries(v.jobs).map(
      ([n, j]) =>
        `<div class="box"><h3>${esc(v.title)}</h3><p>${n} · ${j.state}</p>${Object.entries(
          j.stats || {},
        )
          .map(([k, x]) => esc(k) + " " + esc(x))
          .join(
            " · ",
          )}${n === "YouTube" && j.remote ? '<a class="gold" href="https://youtu.be/' + encodeURIComponent(j.remote) + '">Ver no YouTube</a>' : ""}</div>`,
    ),
  );
  content.innerHTML = rows.length
    ? rows.join("") + btn("Atualizar métricas", "api('metrics',{}).then(load)")
    : '<div class="box blank">' +
      ic("chart-no-axes-column") +
      '<h2>Ainda sem publicações pelo Studio</h2><p>Depois do primeiro envio, consulte aqui as métricas fornecidas por cada rede.</p><a class="primary" href="#contas">Ver contas</a></div>';
}
picker.onchange = async () => {
  let file = picker.files[0];
  if (!file) return;
  picker.value = "";
  if (file.size > 250 * 1024 ** 2) return toast("O limite é 250 MB.");
  let data = new FormData();
  data.append("video", file);
  modal(
    "Importando vídeo",
    "<p>Conferindo formato e taxa de quadros…</p><progress></progress>",
  );
  try {
    let r = await api("upload", data);
    await load();
    edit(r.id);
  } catch (e) {
    closeModal();
    toast(e.message);
  }
};
const textEnc=new TextEncoder(), textDec=new TextDecoder()
let db,key,videos=[],activeURL,activeId
const database=()=>new Promise((ok,no)=>{
 const r=indexedDB.open('max-studio-mobile',1)
 r.onupgradeneeded=()=>r.result.createObjectStore('records')
 r.onsuccess=()=>ok(r.result)
 r.onerror=()=>no(r.error)
})
function record(id,value){
 return new Promise((ok,no)=>{
 const tx=db.transaction('records',value===undefined?'readonly':'readwrite'),s=tx.objectStore('records')
 const op=value===undefined?s.get(id):value===null?s.delete(id):s.put(value,id)
 tx.oncomplete=()=>ok(op.result)
 tx.onabort=()=>no(tx.error)
 })
}
async function seal(id,b){
 const iv=crypto.getRandomValues(new Uint8Array(12))
 const ciphertext=await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:textEnc.encode(id)},key,b)
 return new Blob([iv,ciphertext])
}
async function openBox(name,bytes){
 return crypto.subtle.decrypt({name:'AES-GCM',iv:bytes.slice(0,12),additionalData:textEnc.encode(name)},key,bytes.slice(12))
}
async function asset(name){
 if(name.startsWith('local-'))return openBox(name,await (await record(name)).arrayBuffer())
 let r=await fetch(name)
 if(!r.ok)throw Error('Arquivo indisponível. Confira sua conexão.')
 return openBox(name,await r.arrayBuffer())
}
async function saveList(){
 const list=videos.map(v=>({...v,cover:v.coverRef,poster:v.posterRef}))
 await record('edits',await seal('edits',textEnc.encode(JSON.stringify(list))))
}
async function populate(v){
 v.posterRef=v.poster; v.coverRef=v.cover
 for(const name of ['poster','cover'])v[name]=URL.createObjectURL(new Blob([await asset(v[name])],{type:'image/jpeg'}))
 return v
}
async function videoURL(v){
 if(activeId===v.id)return activeURL
 modal('Abrindo vídeo','<p>Preparando a reprodução no aparelho…</p><progress></progress>')
 try{
 const data=await asset(v.file)
 if(!dialog.open)return
 if(activeURL)URL.revokeObjectURL(activeURL)
 activeURL=URL.createObjectURL(new Blob([data],{type:'video/mp4'}));activeId=v.id
 return activeURL
 }catch{closeModal();toast('Não foi possível abrir o vídeo. Confira a conexão.')}
}
async function importFile(f){
 const video=document.createElement('video')
 video.src=URL.createObjectURL(f);video.muted=true;video.playsInline=true
 try{
 await new Promise((ok,no)=>{video.onloadeddata=ok;video.onerror=no;video.load()})
 if(video.videoWidth>=video.videoHeight||!Number.isFinite(video.duration))throw Error('Escolha um vídeo vertical.')
 const canvas=document.createElement('canvas')
 canvas.width=480;canvas.height=Math.round(480*video.videoHeight/video.videoWidth)
 canvas.getContext('2d').drawImage(video,0,0,canvas.width,canvas.height)
 const img=await new Promise(ok=>canvas.toBlob(ok,'image/jpeg',.88))
 const id=crypto.randomUUID(),file='local-'+id,poster=file+'.jpg'
 await record(file,await seal(file,await f.arrayBuffer()))
 await record(poster,await seal(poster,await img.arrayBuffer()))
 const item=await populate({id,title:f.name.replace(/\.mp4$/i,'').slice(0,100),seconds:Math.round(video.duration),fps:await rate(f),file,cover:poster,poster,notes:'',plan:'',approved:false,jobs:{},copy:Object.fromEntries(networks.map(n=>[n,''])),tags:''})
 videos.unshift(item);await saveList();return item
 }finally{URL.revokeObjectURL(video.src)}
}
async function api(path,data){
 if(path==='state')return {videos,accounts:{},ready:[]}
 if(path==='upload')return importFile(data.get('video'))
 if(path.startsWith('edit/')){
 const v=videos.find(x=>x.id===data.id)
 if(!data.title.trim())throw Error('Preencha o título.')
 Object.assign(v,data);await saveList();return {}
 }
 throw Error('Recurso indisponível no modo local.')
}
function accountsDialog(){
 modal('Acesso neste aparelho','<p>Seu acervo é aberto com a chave guardada neste aparelho. Para pedir a chave novamente, remova o acesso salvo.</p><p>Se você apagar os dados do navegador ou remover o app, pode perder as alterações e os vídeos importados localmente.</p>'+btn('Remover acesso salvo','forgetKey()','x'))
}
async function forgetKey(){
 if(!confirm('Guarde a chave antes de sair. Você precisará dela para voltar.'))return
 await record('key',null);location.replace('./')
}
function accounts(){
 content.innerHTML='<div class="box"><h3>Max Studio no celular</h3><p>Suas alterações ficam neste aparelho. As conexões sociais e o envio automático ainda não estão ativos.</p>'+btn('Acesso neste aparelho','accountsDialog()','settings-2')+'</div>'+networks.map(n=>'<div class="box"><h3>'+n+'</h3><p>Copie a legenda e salve o vídeo para postar manualmente.</p><a class="gold" href="#biblioteca">Escolher vídeo</a></div>').join('')
}
function locked(msg=''){
 content.innerHTML=`<div class="unlock"><img src="icon180.png"><h1>Max <span class="gold">Studio</span></h1><div class="install">${navigator.standalone?'':'<p>Para instalar no iPhone, abra no Safari, toque em <b>Compartilhar</b> e escolha <b>Adicionar à Tela de Início</b>. Abra pelo ícone antes de ativar.</p>'}</div><form id="login"><label for="code">Chave de ativação</label><input id="code" required type="password" autocapitalize="off" autocorrect="off" autocomplete="off" spellcheck="false" placeholder="Cole a chave do Max Studio"><button class="primary">Ativar neste aparelho</button><small>Use apenas no seu aparelho pessoal.</small><p id="fail">${msg}</p></form></div>`
 $('#login').onsubmit=async e=>{
 e.preventDefault()
 const s=$('#code').value.trim()
 try{
 if(!/^[a-zA-Z0-9_-]{22}$/.test(s))throw Error()
 const raw=Uint8Array.from(atob(s.replaceAll('-','+').replaceAll('_','/')+'=='),c=>c.charCodeAt(0))
 key=await crypto.subtle.importKey('raw',raw,'AES-GCM',false,['encrypt','decrypt'])
 $('#login button').disabled=true;$('#login button').textContent='Abrindo…'
 await unlock()
 }catch{locked('Não foi possível ativar. Confira a chave e a conexão.')}
 }
}
async function unlock(){
 const initial=JSON.parse(textDec.decode(await asset('catalog.bin')))
 const edits=await record('edits')
 let list=edits?JSON.parse(textDec.decode(await openBox('edits',await edits.arrayBuffer()))):initial
 videos=await Promise.all(list.map(populate))
 await record('key',key)
 document.body.classList.remove('lock')
 window.onhashchange=()=>{closeModal();window.scrollTo(0,0);load()}
 await load()
}
async function boot(){
 if('serviceWorker' in navigator)navigator.serviceWorker.register('sw.js').catch(()=>{})
 try{
 db=await database();key=await record('key')
 if(key)await unlock();else locked()
 }catch{locked('Confira a conexão e permita o armazenamento no navegador.')}
}
boot()
// Inspect movie metadata without decoding the complete file.
async function rate(file){
 try{
 const view=new DataView(await file.arrayBuffer())
 function child(start,end,type){
  const res=[]
  for(let i=start;i+8<=end;){
   let len=view.getUint32(i),offset=8
   if(len===1){len=Number(view.getBigUint64(i+8));offset=16}
   if(len<offset||i+len>end)break
   if(view.getUint32(i+4)===type)res.push([i+offset,i+len])
   i+=len
  }
  return res
 }
 const movie=child(0,view.byteLength,0x6d6f6f76)[0]
 for(const tr of child(...movie,0x7472616b)){
  const md=child(...tr,0x6d646961)[0]
  const [hd]=child(...md,0x68646c72)[0]
  if(view.getUint32(hd+8)!==0x76696465)continue
  const [h]=child(...md,0x6d646864)[0],long=view.getUint8(h)===1
  const scale=view.getUint32(h+(long?20:12)),duration=long?Number(view.getBigUint64(h+24)):view.getUint32(h+16)
  const info=child(...md,0x6d696e66)[0],table=child(...info,0x7374626c)[0]
  const [samples]=child(...table,0x7374737a)[0]
  const fps=view.getUint32(samples+8)*scale/duration
  if(fps>0&&fps<500)return Math.abs(fps-60)<0.1?60:Math.round(fps*100)/100
 }
 }catch{}
 return '?'
}
