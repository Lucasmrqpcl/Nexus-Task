const STORAGE = 'nexusAcademic.v1';
const PENDING = 'nexusAcademic.pending';
const blank = () => ({version:1,tasks:[],lessons:[],projects:[],evidence:[]});
const areas = {routine:'Rotina',teaching:'Ensino',project:'Projetos',application:'Bolsa'};
const statuses = {todo:'A fazer',doing:'Em andamento',done:'Concluído'};
const titles = {overview:'Visão geral',agenda:'Agenda',board:'Tarefas',teaching:'Ensino',projects:'Projetos',application:'Bolsa e evidências'};
const collections = {task:'tasks',lesson:'lessons',project:'projects',evidence:'evidence'};
const $ = selector => document.querySelector(selector);
const id = () => crypto.randomUUID?.() || `${Date.now()}-${Math.random().toString(36).slice(2)}`;
const validDate = value => /^\d{4}-\d{2}-\d{2}$/.test(value || '') && !Number.isNaN(Date.parse(`${value}T12:00:00`));
const fmtDate = value => validDate(value) ? new Date(`${value}T12:00:00`).toLocaleDateString(window.NexusI18n?.language||'pt-BR',{day:'2-digit',month:'short',year:'numeric'}) : 'Sem data';
const todayKey = () => {const d=new Date();return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`};
const elt = (tag,cls,text) => {const e=document.createElement(tag);if(cls)e.className=cls;if(text!==undefined)e.textContent=text;return e};
function validState(s){
  if(!s||s.version!==1||!['tasks','lessons','projects','evidence'].every(k=>Array.isArray(s[k])))return false;
  const item=x=>x&&typeof x==='object'&&typeof x.id==='string'&&typeof x.title==='string';
  return s.tasks.every(x=>item(x)&&Object.hasOwn(statuses,x.status)&&Object.hasOwn(areas,x.area))
    &&s.lessons.every(item)&&s.projects.every(item)&&s.evidence.every(item);
}
function load(){try{const s=JSON.parse(localStorage.getItem(STORAGE));if(validState(s))return s;const old=JSON.parse(localStorage.getItem('kanbanProData'));if(old&&['todo','doing','done'].every(k=>Array.isArray(old[k]))){const migrated=blank();for(const status of ['todo','doing','done'])for(const task of old[status])if(task&&typeof task.text==='string'&&task.text.trim())migrated.tasks.push({id:id(),title:task.text.trim(),area:'routine',priority:['high','medium','low'].includes(task.priority)?task.priority:'medium',date:'',projectId:'',notes:'',status});return migrated}}catch{}return blank()}
let state=load();
const serverMode = location.protocol === 'http:' || location.protocol === 'https:';
let syncQueue = Promise.resolve();
let saveSequence = 0;
function syncStatus(message){const el=document.querySelector('.sidebar-foot');if(el){el.lastChild.textContent=' '+message;window.NexusI18n?.apply(el)}}
function save(){
  localStorage.setItem(STORAGE,JSON.stringify(state));
  render();
  if(!serverMode)return;
  localStorage.setItem(PENDING,'1');
  const sequence=++saveSequence;
  const snapshot=JSON.parse(JSON.stringify(state));
  syncStatus('Salvando no servidor...');
  syncQueue=syncQueue.then(async()=>{
    snapshot.revision=state.revision ?? 0;
    const response=await fetch('api.php',{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify(snapshot)});
    if(!response.ok)throw new Error('HTTP '+response.status);
    const result=await response.json();
    state.revision=result.revision;
    localStorage.setItem(STORAGE,JSON.stringify(state));
    if(sequence===saveSequence)localStorage.removeItem(PENDING);
    syncStatus('Salvo no servidor');
  }).catch(error=>{syncStatus('Erro ao salvar; exporte um backup');toast('Não foi possível salvar no servidor: '+error.message)});
}
async function initializeServer(){
  if(!serverMode)return;
  syncStatus('Conectando ao servidor...');
  try{
    const response=await fetch('api.php');
    if(!response.ok)throw new Error('HTTP '+response.status);
    const remote=await response.json();
    if(!validState(remote))throw new Error('Resposta inválida');
    const localHasData=['tasks','lessons','projects','evidence'].some(k=>state[k].length);
    const remoteHasData=['tasks','lessons','projects','evidence'].some(k=>remote[k].length);
    const pending=localStorage.getItem(PENDING)==='1';
    if(pending&&confirm('Há alterações locais que podem não ter sido salvas no servidor. Deseja recuperá-las?')){
      state.revision=remote.revision;
      save();
      await syncQueue;
    }else if(!pending&&localHasData&&!remoteHasData&&confirm('Foram encontrados dados locais. Deseja copiá-los para o banco de dados do Nexus?')){
      state.revision=remote.revision;
      save();
      await syncQueue;
    }else{
      state=remote;
      localStorage.setItem(STORAGE,JSON.stringify(state));
      localStorage.removeItem(PENDING);
      render();
      syncStatus('Salvo no servidor');
    }
  }catch(error){syncStatus('Servidor indisponível; dados locais ativos');toast('Servidor indisponível: '+error.message)}
}
function toast(message){const t=$('#toast');t.textContent=message;t.classList.add('show');window.NexusI18n?.apply(t);clearTimeout(toast.timer);toast.timer=setTimeout(()=>t.classList.remove('show'),3000)}
function empty(target,message){target.replaceChildren(elt('div','empty',message))}
function syncSidebarControls(){
  const expanded=$('.sidebar').classList.contains('is-expanded');
  const label=window.NexusI18n?.language==='en'?(expanded?'Collapse menu':'Expand menu'):(expanded?'Recolher menu':'Expandir menu');
  const toggle=$('#sidebar-toggle');
  toggle.setAttribute('aria-expanded',String(expanded));
  toggle.setAttribute('aria-label',label);
  toggle.title=label;
  document.querySelectorAll('#nav button').forEach(button=>{button.title=button.querySelector('.nav-label').textContent.trim()});
}
function setSidebarExpanded(expanded){$('.sidebar').classList.toggle('is-expanded',expanded);syncSidebarControls()}
function go(view){if(!titles[view])return;document.querySelectorAll('.view').forEach(v=>v.classList.toggle('active',v.id===view));document.querySelectorAll('#nav button').forEach(b=>b.classList.toggle('active',b.dataset.view===view));$('#page-title').textContent=titles[view];if(matchMedia('(max-width: 750px)').matches)setSidebarExpanded(false);window.scrollTo(0,0);render()}
function row(title,meta,date){const r=elt('div','item-row');const info=elt('div');info.append(elt('strong','',title),elt('small','',meta));r.append(info,elt('time','',date));return r}
function renderOverview(){const open=state.tasks.filter(t=>t.status!=='done');const due=open.filter(t=>validDate(t.date)&&t.date<todayKey());const stats=[['Tarefas abertas',open.length,'Planejamento ativo'],['Aulas planejadas',state.lessons.filter(l=>!l.done).length,'Aulas ainda não realizadas'],['Projetos',state.projects.length,'Entregas e pesquisa'],['Resultados',state.evidence.length,'Evidências registradas']];$('#stats').replaceChildren(...stats.map(([label,value,sub])=>{const c=elt('div','stat');c.append(elt('span','',label),elt('strong','',String(value)),elt('small','',sub));return c}));const next=[...open.filter(t=>validDate(t.date)).map(t=>({title:t.title,meta:`Tarefa · ${areas[t.area]||'Rotina'}`,date:t.date})),...state.lessons.filter(l=>!l.done&&validDate(l.date)).map(l=>({title:l.title,meta:`Aula · ${l.group||'Turma a definir'}`,date:l.date}))].filter(x=>x.date>=todayKey()).sort((a,b)=>a.date.localeCompare(b.date)).slice(0,5);const up=$('#upcoming');next.length?up.replaceChildren(...next.map(x=>row(x.title,x.meta,fmtDate(x.date)))):empty(up,'Adicione uma tarefa com prazo ou planeje uma aula.');const focus=$('#project-focus');state.projects.length?focus.replaceChildren(...state.projects.slice(0,4).map(p=>row(p.title,p.goal||'Projeto sem objetivo definido',`${state.tasks.filter(t=>t.projectId===p.id&&t.status==='done').length}/${state.tasks.filter(t=>t.projectId===p.id).length} tarefas`))):empty(focus,'Crie um projeto e vincule tarefas para acompanhar entregas.');if(due.length)$('#stats .stat:first-child small').textContent=`${due.length} prazo(s) vencido(s)`}
function renderAgenda(){const now=todayKey();const horizon=new Date(`${now}T12:00:00`);horizon.setDate(horizon.getDate()+7);const h=`${horizon.getFullYear()}-${String(horizon.getMonth()+1).padStart(2,'0')}-${String(horizon.getDate()).padStart(2,'0')}`;const items=[...state.tasks.filter(t=>t.status!=='done'&&validDate(t.date)).map(t=>({date:t.date,title:t.title,meta:`Tarefa · ${areas[t.area]||'Rotina'}`})),...state.lessons.filter(l=>!l.done&&validDate(l.date)).map(l=>({date:l.date,title:l.title,meta:`Aula · ${l.group||'Turma a definir'}`}))].sort((a,b)=>a.date.localeCompare(b.date));const week=items.filter(x=>x.date>=now&&x.date<h),later=items.filter(x=>x.date>=h),overdue=items.filter(x=>x.date<now);const a=$('#week-agenda'),b=$('#later-agenda'),c=$('#overdue-agenda');week.length?a.replaceChildren(...week.map(x=>row(x.title,x.meta,fmtDate(x.date)))):empty(a,'Nenhum compromisso para os próximos 7 dias.');later.length?b.replaceChildren(...later.map(x=>row(x.title,x.meta,fmtDate(x.date)))):empty(b,'Nenhum compromisso futuro registrado.');overdue.length?c.replaceChildren(...overdue.map(x=>row(x.title,x.meta,fmtDate(x.date)))):empty(c,'Nenhuma pendência vencida.')}
function renderBoard(){const filter=$('#area-filter').value;const board=$('#kanban');board.replaceChildren(...Object.entries(statuses).map(([status,label])=>{const col=elt('section','board-col');col.dataset.status=status;const tasks=state.tasks.filter(t=>t.status===status&&(filter==='all'||t.area===filter));const heading=elt('h3','',label);heading.append(elt('span','',String(tasks.length)));col.append(heading);tasks.forEach(t=>{const c=elt('article','task-card');c.draggable=true;c.dataset.id=t.id;c.addEventListener('dragstart',e=>e.dataTransfer.setData('text/plain',t.id));c.append(elt('span',`tag ${t.area}`,areas[t.area]||'Rotina'));if(t.priority==='high')c.append(elt('span','tag high','Prioridade alta'));c.append(elt('h4','',t.title));const project=state.projects.find(p=>p.id===t.projectId);c.append(elt('small','',`${fmtDate(t.date)}${project?' · '+project.title:''}`));const actions=elt('div','card-actions');for(const [value,text] of Object.entries(statuses)){if(value!==status){const b=elt('button','',text);b.addEventListener('click',()=>{t.status=value;save()});actions.append(b)}}const edit=elt('button','','Editar');edit.addEventListener('click',()=>openForm('task',t.id));actions.append(edit);c.append(actions);col.append(c)});col.addEventListener('dragover',e=>e.preventDefault());col.addEventListener('drop',e=>{e.preventDefault();const t=state.tasks.find(x=>x.id===e.dataTransfer.getData('text/plain'));if(t){t.status=status;save()}});return col}))}
function projectName(projectId){return state.projects.find(p=>p.id===projectId)?.title||''}
function renderLessons(){
  const host=$('#lessons');
  if(!state.lessons.length){empty(host,'Planeje uma aula com tema, turma e data.');return}
  host.replaceChildren(...[...state.lessons].sort((a,b)=>(a.date||'9999').localeCompare(b.date||'9999')).map(l=>{
    const c=elt('article','lesson-card');
    c.append(elt('span','tag teaching',fmtDate(l.date)),elt('h3','',l.title),elt('p','',`${l.group||'Turma não informada'}${l.objective?' · '+l.objective:''}`));
    if(l.projectId)c.append(elt('small','card-meta',`Projeto: ${projectName(l.projectId)}`));
    if(l.materials)c.append(elt('p','', 'Materiais: '+l.materials));
    if(l.notes)c.append(elt('p','',l.notes));
    if(l.done&&l.attendees)c.append(elt('small','card-meta',l.attendees+' participações registradas'));
    if(l.done&&l.feedback)c.append(elt('p','', 'Feedback: '+l.feedback));
    const footer=elt('footer');footer.append(elt('small','card-meta',l.done?'Realizada':'Planejada'));
    const actions=elt('div','card-actions');
    const toggle=elt('button','',l.done?'Marcar planejada':'Marcar realizada');toggle.addEventListener('click',()=>{l.done=!l.done;save()});
    const edit=elt('button','','Editar');edit.addEventListener('click',()=>openForm('lesson',l.id));
    actions.append(toggle,edit);footer.append(actions);c.append(footer);return c
  }))
}
function renderProjects(){
  const host=$('#projects-list');
  if(!state.projects.length){empty(host,'Crie um projeto de ensino, pesquisa ou desenvolvimento.');return}
  host.replaceChildren(...state.projects.map(p=>{
    const linked=state.tasks.filter(t=>t.projectId===p.id),done=linked.filter(t=>t.status==='done').length;
    const lessonCount=state.lessons.filter(l=>l.projectId===p.id).length;
    const resultCount=state.evidence.filter(e=>e.projectId===p.id).length;
    const c=elt('article','project-card');
    c.append(elt('span','tag project',p.area||'Projeto'),elt('h3','',p.title),elt('p','',p.goal||'Defina o objetivo e as entregas deste projeto.'));
    if(p.researchQuestion)c.append(elt('p','', 'Pergunta de pesquisa: '+p.researchQuestion));
    if(p.methodology)c.append(elt('p','', 'Método: '+p.methodology));
    if(p.references)c.append(elt('p','', 'Referências: '+p.references));
    const progress=elt('div','progress'),fill=elt('span');fill.style.width=`${linked.length?Math.round(100*done/linked.length):0}%`;progress.append(fill);
    c.append(progress,elt('div','card-meta',`${done} de ${linked.length} tarefas concluídas · ${lessonCount} aulas · ${resultCount} resultados`));
    const actions=elt('div','card-actions');const task=elt('button','','+ Vincular tarefa');task.addEventListener('click',()=>openForm('task',null,p.id));
    const edit=elt('button','','Editar');edit.addEventListener('click',()=>openForm('project',p.id));actions.append(task,edit);c.append(actions);return c
  }))
}
function renderApplication(){
  const host=$('#evidence-list');
  if(!state.evidence.length)empty(host,'Registre uma apresentação, produto concluído, feedback ou prêmio com data e contexto.');
  else host.replaceChildren(...[...state.evidence].sort((a,b)=>(b.date||'').localeCompare(a.date||'')).map(e=>{
    const project=projectName(e.projectId);const c=row(e.title,`${e.detail||'Sem descrição'}${project?' · Projeto: '+project:''}`,fmtDate(e.date));
    const safeUrl=sourceUrl(e.sourceUrl);
    if(safeUrl){const a=elt('a','proof-link','Comprovação ↗');a.href=safeUrl;a.target='_blank';a.rel='noopener noreferrer';c.firstChild.append(a)}
    const btn=elt('button','tiny','Editar');btn.addEventListener('click',()=>openForm('evidence',e.id));c.append(btn);return c
  }));
  const completedLessons=state.lessons.filter(l=>l.done);
  const attendance=completedLessons.reduce((sum,l)=>sum+(Number(l.attendees)||0),0);
  const lines=[
    ...(completedLessons.length ? [`Aulas realizadas: ${completedLessons.length}.`] : []),
    ...(attendance ? [`Participações registradas nas aulas: ${attendance} (não representa estudantes únicos).`] : []),
    ...state.evidence.map(e=>`• ${e.title}${projectName(e.projectId)?' — '+projectName(e.projectId):''}${e.detail?': '+e.detail:''}${e.date?' ('+fmtDate(e.date)+')':''}`)
  ];
  $('#application-summary').textContent=lines.length?lines.join('\n'):'Seu resumo aparecerá aqui quando você registrar resultados concretos.'
}
function render(){renderOverview();renderAgenda();renderBoard();renderLessons();renderProjects();renderApplication();window.NexusI18n?.apply();syncSidebarControls()}
window.NexusRefresh=render;
const defs={task:{title:'Tarefa',fields:[['title','Título','text',true],['area','Área','select:area',true],['priority','Prioridade','select:priority',true],['date','Prazo','date'],['projectId','Projeto relacionado','select:project'],['notes','Detalhes','textarea']]},lesson:{title:'Aula',fields:[['title','Tema da aula','text',true],['group','Turma','text'],['date','Data','date'],['projectId','Projeto relacionado','select:project'],['objective','Objetivo de aprendizagem','text'],['materials','Materiais ou recursos','textarea'],['attendees','Participações (não estudantes únicos)','number'],['feedback','Feedback e observações após a aula','textarea'],['notes','Notas de planejamento','textarea']]},project:{title:'Projeto',fields:[['title','Nome','text',true],['area','Área de atuação','text'],['goal','Objetivo ou entrega esperada','textarea'],['researchQuestion','Pergunta de pesquisa (opcional)','textarea'],['methodology','Método de avaliação (opcional)','textarea'],['references','Referências (opcional)','textarea']]},evidence:{title:'Resultado',fields:[['title','Resultado ou conquista','text',true],['date','Data','date'],['projectId','Projeto relacionado','select:project'],['detail','Contexto e impacto verificável','textarea'],['sourceUrl','Link de comprovação (opcional)','url']]}};
function sourceUrl(value){try{const url=new URL(value);return ['http:','https:'].includes(url.protocol)?url.href:null}catch{return null}}
let editing={type:null,itemId:null};
function fieldNode([name,label,type,required],value){const wrap=elt('label','field',label);let control;if(type==='textarea')control=elt('textarea');else if(type.startsWith('select:')){control=elt('select');let options=[];if(type==='select:area')options=Object.entries(areas);if(type==='select:priority')options=[['medium','Média'],['high','Alta'],['low','Baixa']];if(type==='select:project')options=[['','Nenhum'],...state.projects.map(p=>[p.id,p.title])];for(const [key,text] of options){const option=elt('option','',text);option.value=key;control.append(option)}}else{control=elt('input');control.type=type;if(type==='number'){control.min='0';control.step='1'}}control.name=name;control.required=!!required;control.value=value??'';wrap.append(control);return wrap}
function openForm(type,itemId=null,projectId=null){const def=defs[type];if(!def)return;editing={type,itemId};const existing=state[collections[type]]?.find(x=>x.id===itemId)||{};const values={...(type==='task'?{area:'routine',priority:'medium'}:{}),...existing,...(projectId?{projectId}:{})};$('#dialog-title').textContent=`${itemId?'Editar':'Novo'} ${def.title.toLowerCase()}`;$('#delete-item').hidden=!itemId;$('#form-fields').replaceChildren(...def.fields.map(f=>fieldNode(f,values[f[0]])));window.NexusI18n?.apply($('#item-dialog'));$('#item-dialog').showModal();$('#item-form').querySelector('[name=title]').focus()}
$('#item-form').addEventListener('submit',e=>{e.preventDefault();const {type,itemId}=editing;const data=Object.fromEntries(new FormData(e.target));data.title=data.title?.trim();if(!data.title)return;const collection=state[collections[type]];if(itemId){const item=collection.find(x=>x.id===itemId);if(item)Object.assign(item,data)}else collection.push({id:id(),...data,...(type==='task'?{status:'todo'}:{}),...(type==='lesson'?{done:false}:{})});$('#item-dialog').close();save();toast(itemId?'Item atualizado.':'Item adicionado.')});
$('#close-dialog').onclick=$('#cancel-dialog').onclick=()=>$('#item-dialog').close();
$('#delete-item').onclick=()=>{const {type,itemId}=editing;if(!itemId||!confirm('Excluir este item?'))return;state[collections[type]]=state[collections[type]].filter(x=>x.id!==itemId);if(type==='project')for(const items of [state.tasks,state.lessons,state.evidence])items.forEach(x=>{if(x.projectId===itemId)x.projectId=''});$('#item-dialog').close();save();toast('Item excluído.')};
$('#nav').addEventListener('click',e=>{const button=e.target.closest('[data-view]');if(button)go(button.dataset.view)});
$('#sidebar-toggle').addEventListener('click',()=>setSidebarExpanded(!$('.sidebar').classList.contains('is-expanded')));
document.addEventListener('click',e=>{const goButton=e.target.closest('[data-go]');if(goButton)go(goButton.dataset.go);const newButton=e.target.closest('[data-new]');if(newButton)openForm(newButton.dataset.new)});
$('#area-filter').onchange=renderBoard;
$('#copy-summary').onclick=async()=>{try{await navigator.clipboard.writeText($('#application-summary').textContent);toast('Resumo copiado.')}catch{toast('Não foi possível copiar automaticamente.')}};
$('#export-data').onclick=()=>{const blob=new Blob([JSON.stringify(state,null,2)],{type:'application/json'});const url=URL.createObjectURL(blob);const a=elt('a');a.href=url;a.download=`nexus-academic-${todayKey()}.json`;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)};
$('#import-data').onchange=async e=>{const file=e.target.files?.[0];if(!file)return;try{const incoming=JSON.parse(await file.text());if(!validState(incoming))throw Error('Formato inválido');if(!confirm('Substituir os dados atuais pelos dados deste arquivo? Exporte uma cópia antes, se necessário.'))return;state=incoming;save();toast('Dados importados.')}catch{toast('Arquivo inválido ou incompatível.')}finally{e.target.value=''}};
$('#today').textContent=new Date().toLocaleDateString(window.NexusI18n?.language||'pt-BR',{weekday:'long',day:'numeric',month:'long'});
go('overview');
initializeServer();
