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
          ? `<div class="hero"><div><div class="eyebrow">${ic("clapperboard")}${status(v).toUpperCase()}</div><h2>${v.title === "R$ 5 mil com Bitcoin sem comprar uma moeda" ? 'R$ 5 mil com Bitcoin <span class="gold">sem comprar uma moeda</span>' : (v.id==="bilhao" ? 'Cadê os <span class="gold">R$ 50 milhões?</span>' : esc(v.title))}</h2><div class="meta">${ic("clock-3")}${dur(v)} &nbsp;·&nbsp; 9:16 &nbsp;·&nbsp; ${v.fps} fps</div><div class="actions">${btn("Assistir", "play('" + v.id + "')", "play", "primary")}${btn("Revisar vídeo", "edit('" + v.id + "')", "pencil")}</div></div></div>`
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
      results();channelStats();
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
const videoNames={br:'Brasil-EUA',hr:'O-Aumento',milionario:'Milionario',btc:'Bitcoin',fat:'Fatura',bilhao:'Bilhao'}
let cachedVideo,requestNumber=0
async function preparedVideo(v,silent){
 const ref=silent?v.noMusic:v.file
 if(!ref)throw Error('Versão indisponível')
 if(cachedVideo?.ref===ref)return cachedVideo
 const bytes=await asset(ref)
 if(bytes.byteLength<12||textDec.decode(bytes.slice(4,8))!=='ftyp')throw Error('MP4 inválido')
 const name='Max-'+(videoNames[v.id]||v.id)+(v.noMusic?(silent?'-sem-musica':'-com-musica'):'')+'.mp4'
 const file=new File([bytes],name,{type:'video/mp4'})
 return {ref,file,url:URL.createObjectURL(file)}
}
function saveControl(item,target){
 const file=item.file
 const anchor=document.createElement('a')
 anchor.className='primary'
 anchor.download=file.name
 anchor.href=item.url
 anchor.innerHTML=ic('download')+'Baixar MP4'
 const note=document.createElement('small')
 note.textContent=file.name+' · '+(file.size/1048576).toFixed(1).replace('.',',')+' MB'
 target.append(note)
 let share=false
 try{share=!!navigator.share&&!!navigator.canShare?.({files:[file]})}catch{}
 if(share){
  const b=document.createElement('button')
  b.className='primary'
  b.innerHTML=ic('share-2')+'Salvar vídeo'
  b.onclick=async()=>{
   try{await navigator.share({files:[file]})}
   catch(e){
    if(e.name==='AbortError')return
    toast('Use a opção Baixar MP4.')
    b.replaceWith(anchor)
   }
  }
  target.append(b)
  const hint=document.createElement('small')
  hint.textContent='No iPhone, escolha “Salvar Vídeo” para enviar ao Fotos ou “Salvar em Arquivos”.'
  target.append(hint)
  anchor.className='gold'
  anchor.textContent='Baixar MP4 diretamente'
  target.append(anchor)
 }else target.append(anchor)
}
async function play(id,back=false,silent=false,downloadOnly=false){
 const v=state.videos.find(x=>x.id===id)
 const seq=++requestNumber
 const choices=v.noMusic?['Com música','Sem música']:['Original']
 const coverTab=btn('Capa',"showCover('"+id+"',"+back+")",'','chip')
 const nav=choices.map((label,i)=>btn(label,"play('"+id+"',"+back+","+Boolean(i)+","+downloadOnly+")",'','chip '+(i===Number(silent)?'active':''))).join('')
 modal(downloadOnly?'Baixar vídeo':v.title,`<div class="mix-options">${nav}${coverTab}</div>
 <div id="movie"></div><div id="saveVideo"><small>Preparando MP4…</small><progress></progress></div>
 <div class="toolbar">${btn(back?'Voltar à revisão':'Revisar',back?'editor()':"edit('"+id+"')",'pencil')}</div>`)
 const target=$('#saveVideo')
 try{
  const item=await preparedVideo(v,silent)
  if(seq!==requestNumber||!target.isConnected||!dialog.open){
   if(item!==cachedVideo)URL.revokeObjectURL(item.url)
   return
  }
  if(cachedVideo&&cachedVideo!==item)URL.revokeObjectURL(cachedVideo.url)
  cachedVideo=item
  if(!downloadOnly)$('#movie').innerHTML=`<video playsinline autoplay controls src="${item.url}" poster="${v.poster}"></video>`
  target.replaceChildren()
  if(id==='bilhao')target.innerHTML='<small>Prévia sem narração</small>'
  saveControl(item,target)
 }catch{
  if(target.isConnected)target.innerHTML='<p>Não foi possível preparar o MP4. Confira a conexão e toque na versão para tentar de novo.</p>'
 }
}
async function fileFromEpisode(field){
 const v=draft
 const data=await asset(v[field])
 const a=document.createElement('a')
 a.download='Max-'+v.id+(field==='script'?'.txt':'.srt')
 a.href=URL.createObjectURL(new Blob([data],{type:'application/octet-stream'}))
 dialog.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),60000)
}
function materials(v){
 const extras=(v.subtitles?btn('Legenda SRT',"fileFromEpisode('subtitles')"):'')+(v.script?btn('Roteiro',"fileFromEpisode('script')"):'')
 const local=v.file.startsWith('local-')?`<button class="secondary" onclick="document.getElementById('replaceVideo').click()">Atualizar vídeo</button><input hidden type="file" accept="video/*" id="replaceVideo" onchange="replaceLocal(this)">`:''
 return '<div class="toolbar">'+extras+local+'</div>'
}
async function openPage(){
 await load()
 const id=canonical(location.hash.slice(7))
 if(location.hash.startsWith('#video-')&&videos.some(x=>x.id===id))edit(id)
}

function showCover(id,back=false){
 const v=videos.find(item=>item.id===id)
 const name='Capa-'+(videoNames[id]||id)+'.jpg'
 const more=back?'editor()':"edit('"+id+"')"
 modal('Capa do vídeo',`<div class="cover-view">
 <img src="${v.cover}" alt="Capa de ${esc(v.title)}">
 <small>JPG · 1080 × 1920</small>
 <a class="primary" href="${v.cover}" download="${name}">${ic("download")}Baixar capa</a>
 <div class="toolbar"><button class="secondary" onclick="document.getElementById('imagePicker').click()">Trocar capa</button>
 ${btn('Voltar',more)}</div>
 <input type="file" hidden id="imagePicker" accept="image/*">
 <small>A troca de capa fica salva neste aparelho. A imagem será recortada em 9:16.</small></div>`)
 const target=$('.cover-view')
 $('#imagePicker').onchange=async e=>{
  const file=e.target.files[0]
  if(!file)return
  const img=new Image()
  img.src=URL.createObjectURL(file)
  try{
   await img.decode()
   const refs=await makeCover(img,img.naturalWidth,img.naturalHeight)
   const next=await populate({...v,...refs})
   const idx=videos.indexOf(v)
   if(idx===-1||!target.isConnected)return
   videos[idx]=next
   try{await saveList()}catch(err){videos[idx]=v;throw err}
   if(draft?.id===id)for(const k of ['poster','cover','posterRef','coverRef'])draft[k]=next[k]
   await load()
   coverFiles.delete(v.cover);URL.revokeObjectURL(v.cover);URL.revokeObjectURL(v.poster)
   showCover(id,back);toast('Capa salva neste aparelho.')
  }catch{toast('Não consegui salvar. Tente uma foto JPG ou PNG.')}
  finally{URL.revokeObjectURL(img.src)}
 }
 if(!navigator.share||!navigator.canShare)return
 try{
  const blob=coverFiles.get(v.cover)
  if(!blob)return
  const file=new File([blob],name,{type:'image/jpeg'})
  if(!navigator.canShare({files:[file]}))return
  const a=target.querySelector('a')
  const b=document.createElement('button')
  b.className='primary';b.innerHTML=ic('share-2')+'Salvar capa'
  b.onclick=async()=>{
   try{await navigator.share({files:[file]})}
   catch(e){if(e.name!=='AbortError')toast('Use a opção Baixar capa.')}
  }
  a.className='gold';a.before(b)
 }catch{}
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
    `<div class="row"><img class="smallpic" src="${v.poster}"><div><h3>${dur(v)} · ${v.fps} fps</h3>${btn('Ver capa',"showCover('"+v.id+"',true)",'','gold')}</div>${btn("Assistir", "play('" + v.id + "',true)", "play")}</div>
 ${materials(v)}<label>Título do vídeo</label><input maxlength="100" value="${esc(v.title)}" oninput="draft.title=this.value">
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
    `<textarea aria-label="Legenda para ${n}" rows="5" oninput="draft.copy[net]=this.value">${esc(v.copy[n])}</textarea>${n === "YouTube" ? '<label>Tags separadas por vírgulas</label><input value="' + esc(v.tags) + '" oninput="draft.tags=this.value">' : ""}<div class="toolbar">${btn("Copiar legenda", "copyText()", "copy")}${btn("Baixar vídeo","play('"+v.id+"',true,false,true)",'download')}</div>`;
  let job = v.jobs[n];
  $("#publish").innerHTML = job
    ? `<p>${n} · ${job.state} · ${new Date(job.at * 1000).toLocaleString("pt-BR")}</p>${job.state === "fila" ? btn("Cancelar envio", "queue(true)") : ""}`
    : n === "TikTok"
      ? '<p>Copie a legenda, salve o vídeo e conclua a postagem no TikTok.</p><a target="_blank" href="https://www.tiktok.com/upload" class="gold">Abrir TikTok</a>'
      : links[n==="YouTube"?"google":"meta"]?.profile ? "<p>Perfil vinculado para leitura. A postagem continua manual.</p>" : !state.accounts[n]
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
// Only device edits override the catalog. Always take the entire new media bundle.
const episodeAliases={"milionarionoir": "milionario", "aumento60": "hr"}
const canonical=id=>episodeAliases[id]||id
const fieldsOf=v=>({title:v.title,notes:v.notes,tags:v.tags,copy:{...v.copy}})
function reconcile(initial,saved){
 const locals=saved.filter(v=>v.file.startsWith('local-'))
 const current=initial.map(src=>{
  const {priorDefaults={},...item}=src
  item.base=fieldsOf(src)
  item.copy={...src.copy}
  const matches=saved.filter(v=>!v.file.startsWith('local-')&&canonical(v.id)===src.id)
  // Prefer an explicit edit on the newest cut if both copies were edited.
  matches.sort((a,b)=>Number(a.file===src.file)-Number(b.file===src.file))
  for(const v of matches){
   const base=v.base||priorDefaults[v.id]||src
   for(const k of ['title','notes','tags']){
    if(v[k]!=null&&v[k]!==base[k])item[k]=v[k]
   }
   for(const [net,value] of Object.entries(v.copy||{})){
    if(value!==base.copy?.[net])item.copy[net]=value
   }
   if(v.plan)item.plan=v.plan
   item.jobs={...item.jobs,...v.jobs}
   if(v.file===src.file){
    item.approved=v.approved
    if(v.cover?.startsWith('local-')&&v.sourceCover===src.cover){
     item.cover=v.cover;item.poster=v.poster
    }
   }
  }
  item.sourceCover=src.cover
  return item
 })
 const matches=new Set(current.flatMap(v=>v.fingerprints||[]))
 return [...locals.filter(v=>!v.fingerprints?.some(h=>matches.has(h))),...current]
}
async function makeCover(source,w,h){
 const canvas=document.createElement('canvas')
 const scale=Math.max(1080/w,1920/h)
 canvas.width=1080;canvas.height=1920
 const ctx=canvas.getContext('2d')
 ctx.drawImage(source,(1080-w*scale)/2,(1920-h*scale)/2,w*scale,h*scale)
 const blob=()=>new Promise((ok,no)=>canvas.toBlob(b=>b?ok(b):no(Error('Erro ao criar a capa.')),'image/jpeg',.94))
 const full=await blob()
 const thumb=document.createElement('canvas')
 thumb.width=540;thumb.height=960
 thumb.getContext('2d').drawImage(canvas,0,0,540,960)
 const small=await new Promise((ok,no)=>thumb.toBlob(b=>b?ok(b):no(Error('Erro ao criar miniatura.')),'image/jpeg',.9))
 const cover='local-'+crypto.randomUUID()+'.jpg',poster=cover+'.thumb'
 for(const [ref,b] of [[cover,full],[poster,small]])await record(ref,await seal(ref,await b.arrayBuffer()))
 return {cover,poster}
}
async function importFile(f,replacing=null){
 const bytes=await f.arrayBuffer()
 const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),b=>b.toString(16).padStart(2,'0')).join('')
 const same=videos.find(v=>v.fingerprints?.includes(hash))
 if(same)return same
 const video=document.createElement('video')
 video.muted=true;video.playsInline=true;video.preload='auto'
 video.src=URL.createObjectURL(f)
 try{
  await new Promise((ok,no)=>{video.onloadedmetadata=ok;video.onerror=no;video.load()})
  if(video.videoWidth>=video.videoHeight||!Number.isFinite(video.duration)||video.duration<=0)throw Error('Escolha um vídeo vertical.')
  await new Promise((ok,no)=>{
   video.onseeked=ok;video.onerror=no;video.currentTime=Math.min(.65,video.duration/3)
  })
  const images=await makeCover(video,video.videoWidth,video.videoHeight)
  const id=replacing?.id||crypto.randomUUID(),file='local-'+crypto.randomUUID()
  await record(file,await seal(file,bytes))
  const meta=replacing||{title:f.name.replace(/\.mp4$/i,'').slice(0,100),plan:'',jobs:{},notes:'',tags:'',copy:Object.fromEntries(networks.map(n=>[n,'']))}
  const item=await populate({...meta,id,seconds:Math.round(video.duration),fps:await rate(f),file,...images,fingerprints:[hash],approved:false})
  const before=videos
  videos=[item,...videos.filter(v=>v.id!==id)]
  try{await saveList()}catch(e){videos=before;throw e}
  if(replacing){coverFiles.delete(replacing.cover);URL.revokeObjectURL(replacing.cover);URL.revokeObjectURL(replacing.poster)}
  return item
 }finally{URL.revokeObjectURL(video.src)}
}
async function replaceLocal(input){
 const f=input.files[0],v=draft
 if(!f||!v.file.startsWith('local-'))return
 if(f.size>250*1024**2)return toast('O limite é 250 MB.')
 modal('Atualizando vídeo','<progress></progress>')
 try{
  const item=await importFile(f,v)
  await load();edit(item.id)
 }catch(e){editor();toast(e.message||'Erro ao atualizar vídeo.')}
}
const textEnc=new TextEncoder(), textDec=new TextDecoder()
let db,key,videos=[]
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
 let r=await fetch(name==='catalog.bin'?name+'?v=1742d64dfa1e':name)
 if(!r.ok)throw Error('Arquivo indisponível. Confira sua conexão.')
 return openBox(name,await r.arrayBuffer())
}
async function saveList(){
 const list=videos.map(v=>({...v,cover:v.coverRef,poster:v.posterRef}))
 await record('edits',await seal('edits',textEnc.encode(JSON.stringify(list))))
}
const coverFiles=new Map()
async function populate(v){
 v.posterRef=v.poster; v.coverRef=v.cover
 const image=async ref=>new Blob([await asset(ref)],{type:'image/jpeg'})
 const full=await image(v.coverRef)
 v.cover=URL.createObjectURL(full)
 coverFiles.set(v.cover,full)
 v.poster=URL.createObjectURL(await image(v.posterRef))
 return v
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
 await record('linked-profiles',null);await record('key',null);location.replace('./')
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
 const local=edits?JSON.parse(textDec.decode(await openBox('edits',await edits.arrayBuffer()))):[]
 const list=reconcile(initial,local)
 videos=await Promise.all(list.map(populate))
 await record('key',key)
 await readLinks()
 document.body.classList.remove('lock')
 window.onhashchange=()=>{closeModal();window.scrollTo(0,0);openPage()}
 await openPage()
 await finishLink()
}
async function boot(){
 if(location.pathname.endsWith('/contas.html')&&!location.hash)history.replaceState(null,'','#contas')
 if('serviceWorker' in navigator){
  navigator.serviceWorker.register('./sw.js',{updateViaCache:'none'}).then(reg=>{
   if(!reg)return
   const refresh=()=>{if(!document.hidden)reg.update().catch(()=>{})}
   document.addEventListener('visibilitychange',refresh)
   window.addEventListener('pageshow',refresh)
  }).catch(()=>{})
 }
 try{
 db=await database();key=await record('key')
 if(key)await unlock();else locked()
 }catch{locked('Confira a conexão e permita o armazenamento no navegador.')}
}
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

const cfg={
 google:{name:'YouTube',field:'ID do cliente Web',valid:/^[0-9]+-[a-z0-9_-]+\.apps\.googleusercontent\.com$/i,
 endpoint:'https://accounts.google.com/o/oauth2/v2/auth',scope:'https://www.googleapis.com/auth/youtube.readonly',
 settings:'https://myaccount.google.com/connections'},
 meta:{name:'Facebook e Instagram',field:'ID do aplicativo da Meta',valid:/^\d{6,25}$/,
 endpoint:'https://www.facebook.com/v25.0/dialog/oauth',scope:'pages_show_list,pages_read_engagement,instagram_basic',
 settings:'https://www.facebook.com/settings?tab=business_tools'}
}
const callbackURL=new URL('callback.html',location.href).href
let links={},connecting=''
async function saveLinks(){
 await record('linked-profiles',await seal('linked-profiles',textEnc.encode(JSON.stringify(links))))
}
async function readLinks(){
 const encrypted=await record('linked-profiles')
 if(encrypted) links=JSON.parse(textDec.decode(await openBox('linked-profiles',await encrypted.arrayBuffer())))
 if(!links.google?.id)links.google={id:'159592249416-e9u25oh83m24b6nnbpfvf0vv4kc1bbhe.apps.googleusercontent.com'}
}
function accounts(){
 content.innerHTML=Object.keys(cfg).map(p=>{
 const c=cfg[p],l=links[p]||{},a=l.profile,live=a&&l.until>Date.now()&&l.token
 return `<div class="box connection"><div class="between"><h3>${c.name}</h3><span class="gold">${connecting===p?'Verificando…':live?'Conectado':a?'Renovar acesso':l.id?'Pronto para conectar':'Configurar'}</span></div>
 <p>${a?esc(a.name)+(p==='meta'?(a.ig?' · @'+esc(a.ig):' · Instagram não vinculado ou sem permissão'):''):p==='google'?'Confirme o canal do Max e consulte as estatísticas.':'Escolha a Página do Max vinculada ao Instagram profissional.'}</p>
 ${live?'<small>Sessão até '+new Date(l.until).toLocaleString('pt-BR')+'</small>':''}
 <div class="toolbar">${l.id?btn(live?'Atualizar dados':'Conectar',live?"verifyLink('"+p+"')":"authorize('"+p+"')",'link-2','primary'):''}
 ${btn(l.id?'Editar ID':'Configurar',"configureLink('"+p+"')",'settings-2',l.id?'secondary':'primary')}
 ${a?btn('Desconectar',"disconnect('"+p+"')") :''}</div></div>`
 }).join('')+'<div class="box"><h3>TikTok</h3><p>Publicação manual. Escolha o vídeo para salvar e copiar a legenda.</p><a href="#biblioteca" class="gold">Abrir biblioteca</a></div><div class="box"><h3>Privacidade</h3><p>O acesso é de leitura e precisa ser renovado quando expirar. As credenciais temporárias ficam criptografadas neste aparelho. Nenhum vídeo será enviado.</p>'+btn('Acesso neste aparelho','accountsDialog()','settings-2')+'</div>'
}
function copyField(name,value){return `<label>${name}</label><div class="row"><input aria-label="${name}" readonly value="${esc(value)}" onclick="this.select()"><button class="round" aria-label="Copiar" onclick="copyAddress(this)">${ic('copy')}</button></div>`}
async function copyAddress(b){
 const field=b.previousElementSibling
 try{await navigator.clipboard.writeText(field.value);toast('Copiado')}catch{field.select();toast('Selecione Copiar')}
}
function configureLink(p){
 const c=cfg[p],google=p==='google'
 modal(c.name,`<p>Use o aplicativo da sua própria conta de desenvolvedor. Cole apenas o ID público.</p>
 <form id="client"><label for="clientid">${c.field}</label><input id="clientid" required value="${esc(links[p]?.id||'')}" autocapitalize="off" autocomplete="off" spellcheck="false" placeholder="${google?'…apps.googleusercontent.com':'Somente números'}"><div class="toolbar"><button class="primary">Salvar ID</button></div></form>
 <br><h3>Como obter o ID</h3>
 ${google?`<p>1. No Google Cloud, escolha ou crie o projeto Max Studio e ative a YouTube Data API v3.</p><a class="gold" target="_blank" rel="noopener noreferrer" href="https://console.cloud.google.com/apis/library/youtube.googleapis.com">Abrir YouTube Data API v3</a>
 <p>2. No Google Auth Platform, configure a marca e o público. Em modo de teste, adicione o e-mail que administra o canal como usuário de teste. Em Acesso a dados, adicione youtube.readonly.</p>
 <p>3. Em Clientes, crie um cliente OAuth do tipo Aplicativo da Web. Cadastre os dois endereços abaixo e copie o ID do cliente.</p>
 <a class="gold" target="_blank" rel="noopener noreferrer" href="https://console.cloud.google.com/auth/clients">Abrir Clientes OAuth</a>
 ${copyField('Origem JavaScript autorizada',location.origin)}`:`<p>1. Vincule o Instagram profissional à Página que você administra.</p>
 <p>2. Em Meta for Developers, crie o app do Max e configure o Login do Facebook para a Web. Use uma conta com função no app durante os testes.</p>
 <p>3. Habilite o login OAuth na Web, cadastre o retorno abaixo e confira as permissões pages_show_list, pages_read_engagement e instagram_basic. Copie o ID do aplicativo.</p>
 <a class="gold" target="_blank" rel="noopener noreferrer" href="https://developers.facebook.com/apps/">Abrir Meta for Developers</a>
 ${copyField('URL do site',new URL('./',location.href).href)}`}
 ${copyField('URI de redirecionamento autorizada',callbackURL)}<p>Se o iPhone abrir o login em outra janela e perder a sessão, faça a conexão no Safari. O Safari e o app instalado podem usar dados separados.</p>`)
 $('#client').onsubmit=async e=>{
 e.preventDefault()
 const id=$('#clientid').value.trim()
 if(!c.valid.test(id))return toast('Confira o ID público. Não cole um segredo.')
 if(links[p]?.id!==id)links[p]={id}
 await saveLinks();closeModal();accounts()
 }
}
function authorize(p){
 const c=cfg[p],id=links[p]?.id
 if(!c.valid.test(id))return configureLink(p)
 const nonce=crypto.randomUUID()
 sessionStorage.setItem('max.pending',JSON.stringify({id:nonce,provider:p,client:id,time:Date.now()}))
 const params=new URLSearchParams({client_id:id,redirect_uri:callbackURL,response_type:'token',scope:c.scope,state:nonce,...(p==='google'?{prompt:'select_account consent'}:{})})
 location.assign(c.endpoint+'?'+params)
}
async function finishLink(){
 const value=sessionStorage.getItem('max.return')
 sessionStorage.removeItem('max.return')
 if(!value)return
 const r=JSON.parse(value),p=r.provider
 if(!Object.hasOwn(cfg,p)||links[p]?.id!==r.client||Date.now()-r.time>600000||!r.token)return toast('Autorização cancelada ou expirada.')
 const duration=r.seconds>0?Math.min(r.seconds,86400):1800
 await verifyLink(p,{id:r.client,token:r.token,until:Date.now()+duration*1000})
}
async function profileList(p,token){
 const url=p==='google'?'https://www.googleapis.com/youtube/v3/channels?mine=true&part=snippet,statistics':'https://graph.facebook.com/v25.0/me/accounts?limit=100&fields=id,name,instagram_business_account%7Bid,username%7D'
 const resp=await fetch(url,{headers:{Authorization:'Bearer '+token},cache:'no-store',redirect:'error',referrerPolicy:'no-referrer',credentials:'omit'})
 const d=await resp.json()
 if(!resp.ok)throw Error(resp.status===401||d.error?.code===190?'Sessão expirada. Desconecte e autorize novamente.':'Confira se a API foi ativada e as permissões foram concedidas.')
 return p==='google'?d.items.map(x=>({id:x.id,name:x.snippet.title,stats:x.statistics})):d.data.map(x=>({id:x.id,name:x.name,ig:x.instagram_business_account?.username,igId:x.instagram_business_account?.id}))
}
async function verifyLink(p,entry=links[p]){
 if(connecting)return
 connecting=p;accounts()
 try{
 const list=await profileList(p,entry.token)
 if(!list.length)throw Error(p==='google'?'Nenhum canal encontrado. Confira a conta do YouTube.':'Nenhuma Página disponível. Confira seu acesso no Facebook.')
 modal('Confirmar perfil',`<p>Escolha o perfil do Max para vincular a este aparelho.</p><div id="profiles"></div>`)
 list.forEach(x=>{
 const el=document.createElement('button');el.className='secondary'
 el.textContent=x.name+(x.ig?' · @'+x.ig:'')+' · '+x.id
 el.onclick=async()=>{links[p]={...entry,profile:x};await saveLinks();closeModal();accounts();toast('Perfil confirmado')}
 $('#profiles').append(el)
 })
 }catch(e){toast(e instanceof TypeError?'Não foi possível consultar a rede. Confira a conexão.':e.message)}
 finally{connecting='';if(location.hash==='#contas')accounts()}
}
async function disconnect(p){
 if(!confirm('Remover do aparelho a sessão e o perfil de '+cfg[p].name+'?'))return
 links[p]={id:links[p].id};await saveLinks();accounts()
 modal('Acesso local removido','<p>Para revogar também a permissão no provedor, acesse as configurações da conta.</p><a class="gold" rel="noreferrer" target="_blank" href="'+cfg[p].settings+'">Gerenciar permissões</a>')
}
function channelStats(){
 const profile=links.google?.profile,s=profile?.stats
 if(!s)return
 content.innerHTML='<div class="box"><h3>'+esc(profile.name)+'</h3><p>Última consulta ao YouTube</p>'+[['Visualizações',s.viewCount],['Inscritos',s.hiddenSubscriberCount?null:s.subscriberCount],['Vídeos públicos',s.videoCount]].map(([n,v])=>'<p class="between">'+n+'<strong class="gold">'+(v==null?'—':Number(v).toLocaleString('pt-BR'))+'</strong></p>').join('')+'<a class="secondary" href="#contas">Gerenciar conexão</a></div>'
}

boot()
