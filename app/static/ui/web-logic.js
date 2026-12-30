/* AI Hatshy — веб-интерфейс, работающий с локальным API (см. CONTRACT.md). ?mock=1 — демо на фикстурах /static/mock/. */
const MONTHS=['янв','фев','мар','апр','мая','июн','июл','авг','сен','окт','ноя','дек'];
const MONTHS_G=['января','февраля','марта','апреля','мая','июня','июля','августа','сентября','октября','ноября','декабря'];
const MONTHS_N=['Январь','Февраль','Март','Апрель','Май','Июнь','Июль','Август','Сентябрь','Октябрь','Ноябрь','Декабрь'];
const WD=['вс','пн','вт','ср','чт','пт','сб'];
const MOCK=/[?&]mock=1\b/.test(location.search);
const STEPS0=['Подготовка аудио','Разделение говорящих','Распознавание речи: RU · KZ · смешанная','Выделение поручений, ответственных и сроков','Формирование сводки и протокола'];
const AI_T={
 ru:{fab:'Спросить ИИ',title:'ИИ-помощник',clear:'Очистить',ctxM:t=>`По совещанию: «${t}»`,ctxAll:'По всем совещаниям',toAll:'искать во всех',toMeet:'вернуть контекст встречи',
  helloM:'Спросите что угодно об этой встрече: кто что обещал, какие цифры звучали, о чём договорились.',
  helloAll:'Спросите о любых совещаниях: я найду нужную встречу по смыслу, отвечу кратко и дам ссылку на протокол и момент записи.',
  suggM:['Кратко: о чём была встреча?','Какие решения приняли и кто за что отвечает?','Какие риски и открытые вопросы остались?'],
  suggAll:['Какие поручения со сроком на этой неделе?','Где обсуждали бюджет и что решили?','Что поручили Жулдыз Маратовне?'],
  ph:'Спросите о совещаниях, поручениях, проектах…',busy:'Ищу в протоколах…',err:'Не получилось ответить: ',none:'Нет ответа'},
 kk:{fab:'ЖИ-ге сұрақ',title:'ЖИ-көмекші',clear:'Тазалау',ctxM:t=>`Кеңес бойынша: «${t}»`,ctxAll:'Барлық кеңестер бойынша',toAll:'барлығынан іздеу',toMeet:'кеңес контекстіне оралу',
  helloM:'Осы кеңес туралы кез келген сұрақ қойыңыз: кім не уәде берді, қандай сандар айтылды, не туралы келісті.',
  helloAll:'Кез келген кеңес туралы сұраңыз: қажетті кеңесті мағынасы бойынша тауып, қысқа жауап беремін және хаттамаға, жазбадағы сәтке сілтеме беремін.',
  suggM:['Қысқаша: кеңес не туралы болды?','Қандай шешімдер қабылданды және кім неге жауапты?','Қандай тәуекелдер мен ашық сұрақтар қалды?'],
  suggAll:['Осы аптада мерзімі бар тапсырмалар қандай?','Бюджет қай кеңесте талқыланды және не шешілді?','Жулдыз Маратовнаға не тапсырылды?'],
  ph:'Кеңестер, тапсырмалар, жобалар туралы сұраңыз…',busy:'Хаттамалардан іздеп жатырмын…',err:'Жауап бере алмадым: ',none:'Жауап жоқ'},
 en:{fab:'Ask AI',title:'AI assistant',clear:'Clear',ctxM:t=>`Meeting: «${t}»`,ctxAll:'All meetings',toAll:'search all meetings',toMeet:'back to this meeting',
  helloM:'Ask anything about this meeting: who promised what, which numbers came up, what was agreed.',
  helloAll:'Ask about any meeting: I will find the right one by meaning, answer briefly and link to the minutes and the exact moment in the recording.',
  suggM:['Briefly: what was the meeting about?','What was decided and who is responsible for what?','What risks and open questions remain?'],
  suggAll:['Which action items are due this week?','Where was the budget discussed and what was decided?','What was assigned to Zhuldyz Maratovna?'],
  ph:'Ask about meetings, action items, projects…',busy:'Searching the minutes…',err:'Could not answer: ',none:'No answer'}
};
const I18N={
 ru:{meetings:'Совещания',tasks:'Поручения',myTasks:'Мои поручения',people:'Участники',notif:'Уведомления',settings:'Настройки',newMeeting:'Новое совещание'},
 kk:{meetings:'Кеңестер',tasks:'Тапсырмалар',myTasks:'Менің тапсырмаларым',people:'Қатысушылар',notif:'Хабарламалар',settings:'Баптаулар',newMeeting:'Жаңа кеңес'},
 en:{meetings:'Meetings',tasks:'Action items',myTasks:'My action items',people:'Participants',notif:'Notifications',settings:'Settings',newMeeting:'New meeting'}
};
const ROLE_LABEL={secretary:'Секретарь',head:'Руководитель',executor:'Исполнитель'};
const PRIO={high:['Высокая','var(--accentSoft)','var(--accent)'],mid:['Средняя','var(--warnSoft)','var(--warn)'],low:['Низкая','var(--soft)','var(--ink2)']};
const col=h=>h==null?'var(--ink3)':`oklch(0.6 0.12 ${h})`;
const pad=n=>String(n).padStart(2,'0');
const isoOf=d=>`${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`;
const parse=s=>{if(!s)return null;const p=String(s).slice(0,10).split('-').map(Number);if(p.length<3||p.some(isNaN))return null;return new Date(p[0],p[1]-1,p[2]);};
const fmtD=d=>`${d.getDate()} ${MONTHS[d.getMonth()]}`;
const fmtG=d=>`${d.getDate()} ${MONTHS_G[d.getMonth()]}`;
const pl=(n,f)=>{const a=n%10,b=n%100;if(a===1&&b!==11)return f[0];if(a>=2&&a<=4&&(b<12||b>14))return f[1];return f[2];};
const plural=n=>pl(n,['день','дня','дней']);
const tog=on=>({bg:on?'var(--ink)':'var(--line)',jc:on?'flex-end':'flex-start'});
const KFOLD={'қ':'к','ғ':'г','ү':'у','ұ':'у','ә':'а','ө':'о','і':'и','ң':'н','һ':'х','ё':'е'};
const first4=n=>String(n||'').toLowerCase().replace(/[қғүұәөіңһё]/g,c=>KFOLD[c]).trim().slice(0,4);
const secToStr=v=>{const s=Math.max(0,Math.floor(v||0)),h=Math.floor(s/3600),m=Math.floor(s%3600/60),x=s%60;return h?`${h}:${pad(m)}:${pad(x)}`:`${pad(m)}:${pad(x)}`;};
const tcToSec=t=>{if(!t)return 0;return String(t).split(':').map(Number).reduce((a,b)=>a*60+(b||0),0);};
const tcShort=t=>t&&String(t).startsWith('00:')?String(t).slice(3):(t||'');
const ORG_RE=/департамент|отдел|служб|управлени|комитет|бухгалтер|дирекц/i;
const shortName=n=>{const w=String(n||'').trim().split(/\s+/);if(!n)return '—';if(w.length<2||ORG_RE.test(n)||/\d/.test(w[1]))return n;return `${w[0]} ${w[1][0]}.`;};
const langsLabel=s=>String(s||'').split(/\s+/).filter(Boolean).map(x=>x==='MIX'?'смешанная речь':x).join(' / ');
const mostCommon=a=>{const c={};let best=null,bn=0;a.forEach(x=>{if(!x)return;c[x]=(c[x]||0)+1;if(c[x]>bn){bn=c[x];best=x;}});return best;};
// Текст уведомления о записи: показывается, если своего файла /static/consent.mp3 нет
const NOTICE='«Назар аударыңыздар! Кеңес жазылып, жасанды интеллект арқылы мәтінге айналдырылады. Внимание! Совещание записывается и расшифровывается с помощью ИИ.»';
const EMPTY={today:null,meetings:[],tasks:[],people:[],notifications:[],settings:{rules:{},channels:{},infra:[],models:[],privacy:{}}};
const lsGet=k=>{try{return localStorage.getItem(k);}catch(e){return null;}};
const lsSet=(k,v)=>{try{localStorage.setItem(k,v);}catch(e){}};

async function api(method,path,body){
  if(MOCK){
    if(method==='GET'){
      if(path==='/api/state'){const r=await fetch('/static/mock/state.json');return r.json();}
      if(/^\/api\/meetings\/\d+$/.test(path)){const r=await fetch('/static/mock/meeting_1.json');const j=await r.json();return {...j,id:Number(path.split('/').pop())};}
      if(/\/progress$/.test(path))return {status:'done',step:5,pct:100,step_label:'Готово',steps:STEPS0,error:null};
      return {};
    }
    return {ok:true,mock:true,id:1,sent:0,created:0,segments:[]};
  }
  const opt={method,headers:{}};
  if(body instanceof FormData)opt.body=body;
  else if(body!==undefined){opt.headers['Content-Type']='application/json';opt.body=JSON.stringify(body);}
  const r=await fetch(path,opt);
  if(!r.ok){let msg='HTTP '+r.status;try{const j=await r.json();if(j&&j.detail)msg=typeof j.detail==='string'?j.detail:JSON.stringify(j.detail);}catch(e){}throw new Error(msg);}
  const ct=r.headers.get('content-type')||'';
  return ct.includes('json')?r.json():{};
}

class HatshyWeb extends React.Component {
  state={screen:'meetings',meetingId:null,tab:'summary',modal:null,newTab:'conf',mtitle:'',mpart:'',notify:true,file:null,upload:0,uploading:false,dragOver:false,
    devices:[],deviceId:'',procId:null,procTitle:'',prog:null,
    live:false,paused:false,sec:0,liveId:null,liveTitle:'',liveSource:'mic',liveDevice:'',liveSegs:[],liveErr:null,liveSent:0,liveNotify:true,livePlayed:false,stopping:false,
    taskId:null,taskView:'dash',tf:{dir:'all',owner:'all',prio:'all',due:'all',m:'all'},tq:'',toast:null,fmt:'pdf',
    secs:{summary:true,tasks:true,transcript:true,people:true,sign:true},anon:false,q:'',mf:'all',hl:null,
    theme:lsGet('hatshy.theme'),lang:lsGet('hatshy.lang'),role:lsGet('hatshy.role'),
    data:null,apiErr:null,detail:null,playing:false,acur:0,adur:0,demoDate:'',llmInfo:null,llmForm:null,llmModels:[],llmMsg:null,setup:null,wz:false,wstep:0,dlg:null,repBusy:false,voiceRec:null,voiceLeft:0,voiceBusy:null,vm:null,vmDet:null,vmSel:null,vmCur:0,vmPlaying:false,vmSaving:false,im:null,imRes:null,imBusy:false,sendPick:null,sendBusy:false,aiOpen:false,aiMsgs:[],aiBusy:false,aiDraft:'',aiAll:false,setTab:lsGet('hatshy.setTab')||'ai'};
  trRef=React.createRef();
  fileRef=React.createRef();
  componentDidMount(){
    this.refresh();
    this.iv=setInterval(()=>this.tick(),1000);
    this.sv=setInterval(()=>this.refresh(),5000);
    this.loadSetup(true);
    setTimeout(()=>{if(window.__hsSetLang)window.__hsSetLang(this._lang);},0);
    this.su=setInterval(()=>{if(this.state.wz)this.loadSetup(false);},1500);
    this.onKey=e=>{if(e.key==='Escape'){if(this.state.dlg)this.setState({dlg:null});else if(this.state.im)this.setState({im:null});else if(this.state.vm)this.closeVm();else if(this.state.taskId!=null)this.setState({taskId:null});else if(this.state.modal&&!this.state.uploading)this.setState({modal:null});}};
    window.addEventListener('keydown',this.onKey);
  }
  componentWillUnmount(){clearInterval(this.iv);clearInterval(this.sv);clearInterval(this.su);clearInterval(this.pp);clearTimeout(this.tt);window.removeEventListener('keydown',this.onKey);if(this.audio)this.audio.pause();}
  componentDidUpdate(){
    if(window.__hsSetLang)window.__hsSetLang(this._lang);
    const s=this.state;
    if(this.lastAi!==s.aiMsgs.length+(s.aiBusy?1:0)){this.lastAi=s.aiMsgs.length+(s.aiBusy?1:0);const el=this.aiRef&&this.aiRef.current;if(el)el.scrollTop=el.scrollHeight;}
    if(this.lastSegs!==s.liveSegs){this.lastSegs=s.liveSegs;if(this.trRef.current){const el=this.trRef.current;el.scrollTop=el.scrollHeight;}}
    if(this.scrollSeg!=null){const el=document.getElementById('seg-'+this.scrollSeg);if(el){el.scrollIntoView({behavior:'smooth',block:'center'});this.scrollSeg=null;}}
  }
  tick(){const s=this.state;if(s.live&&!s.paused)this.setState({sec:s.sec+1});}
  toast(msg){this.setState({toast:msg});clearTimeout(this.tt);this.tt=setTimeout(()=>this.setState({toast:null}),3200);}
  go(screen){if(this.audio&&!this.audio.paused)this.audio.pause();this.setState({screen,taskId:null});if(screen==='settings')this.loadLlm();}
  async loadSetup(first){
    if(MOCK)return;
    try{const r=await api('GET','/api/setup');this.setState({setup:r});
      if(first&&!r.onboarded){this.setState({wz:true,wstep:0});this.loadLlm();}}
    catch(e){}
  }
  openWizard(){this.setState({wz:true,wstep:0});this.loadSetup(false);this.loadLlm();}
  async setupAct(path,body){try{const r=await api('POST',path,body);this.setState({setup:r});}catch(e){this.toast('Ошибка: '+e.message);}}
  async wizNext(){
    const s=this.state,st=s.wstep||0;
    if(st===2){const f=s.llmForm||{};if(f.provider==='openai'&&!f.openai_key&&!(s.llmInfo&&s.llmInfo.key_set)){this.toast('Введите API-ключ или выберите локальную модель');return;}
      await this.saveLlm();await this.loadSetup(false);}
    if(st>=3){await this.setupAct('/api/setup/complete',{done:true});this.setState({wz:false});this.toast('Готово! Можно начинать совещание');return;}
    this.setState({wstep:st+1});
  }
  async loadLlm(){
    try{const r=await api('GET','/api/llm');this.setState({llmInfo:r,llmForm:{provider:r.provider,ollama_model:r.ollama_model,openai_base_url:r.openai_base_url,openai_model:r.openai_model,openai_key:''},llmMsg:null});}
    catch(e){this.setState({llmMsg:{t:'Не удалось загрузить настройки ИИ: '+e.message,err:true}});}
  }
  setLlm(patch){this.setState(st=>({llmForm:{...(st.llmForm||{}),...patch},llmMsg:null}));}
  async testLlm(){
    const f=this.state.llmForm||{};this.setState({llmMsg:{t:'Проверяю подключение…'}});
    try{const r=await api('POST','/api/llm/test',f);
      this.setState(st=>({llmModels:f.provider==='openai'?(r.models||[]):st.llmModels,
        llmInfo:f.provider==='ollama'&&r.models&&r.models.length?{...st.llmInfo,ollama_models:r.models}:st.llmInfo,
        llmMsg:r.ok?{t:`Подключение работает${r.models&&r.models.length?` · моделей доступно: ${r.models.length}`:''}`,ok:true}:{t:r.error||'Ошибка подключения',err:true}}));}
    catch(e){this.setState({llmMsg:{t:'Ошибка: '+e.message,err:true}});}
  }
  async saveLlm(){
    const f=this.state.llmForm||{};
    try{const r=await api('POST','/api/llm',f);this.setState(st=>({llmInfo:{...st.llmInfo,...r},llmForm:{...f,openai_key:''},llmMsg:{t:'Сохранено. Новые совещания будут обрабатываться: '+(r.provider==='openai'?`${r.openai_model} (OpenAI API)`:`${r.ollama_model} (Ollama, локально)`),ok:true}}));this.refresh();}
    catch(e){this.setState({llmMsg:{t:'Ошибка сохранения: '+e.message,err:true}});}
  }

  async refresh(){
    try{const d=await api('GET','/api/state');this.fails=0;this.setState(st=>({data:d,apiErr:null,demoDate:st.demoDate||d.today||''}));}
    catch(e){this.fails=(this.fails||0)+1;if(this.fails>=2||!this.state.data)this.setState({apiErr:e.message||String(e)});}
  }
  async loadDetail(id){
    try{const d=await api('GET',`/api/meetings/${id}`);if(this.state.meetingId===id){this.setState({detail:d});
      if(this.pendingSeek!=null){const sec=this.pendingSeek;this.pendingSeek=null;const g=(d.segments||[]).filter(x=>x.start<=sec+0.5).pop();if(g)this.scrollSeg=g.idx;setTimeout(()=>this.seekTo(sec,false),400);}}}
    catch(e){this.toast('Не удалось загрузить протокол: '+e.message);}
  }
  openMeeting(m){
    if(m.status==='recording'||(m.status==='processing'&&m.step_label==='Идёт запись')){
      if(this.state.live&&this.state.liveId===m.id)this.setState({screen:'live'});
      else this.toast('Идёт запись в другой вкладке или на другом устройстве. Протокол появится после «Завершить».');
      return;}
    if(['processing','queued','error'].includes(m.status))this.startProc(m.id,m.title,m);
    else this.openProtocol(m.id);
  }
  openProtocol(id,tab,hl){
    const keep=this.state.detail&&this.state.detail.id===id;
    this.setState({screen:'protocol',meetingId:id,tab:tab||'summary',hl:hl==null?null:hl,taskId:null,modal:null,detail:keep?this.state.detail:null});
    if(hl!=null)this.scrollSeg=hl;
    this.loadDetail(id);this.setupAudio(id);
  }
  setupAudio(id){
    if(this.audioId===id&&this.audio)return;
    if(this.audio){this.audio.pause();this.audio.removeAttribute('src');}
    const a=new Audio();a.preload='metadata';
    a.addEventListener('timeupdate',()=>this.setState({acur:a.currentTime}));
    a.addEventListener('loadedmetadata',()=>this.setState({adur:isFinite(a.duration)?a.duration:0}));
    a.addEventListener('play',()=>this.setState({playing:true}));
    a.addEventListener('pause',()=>this.setState({playing:false}));
    a.addEventListener('ended',()=>this.setState({playing:false}));
    a.addEventListener('error',()=>{if(a.getAttribute('src'))this.audioErr=true;});
    this.audioErr=false;
    if(!MOCK)a.src=`/api/meetings/${id}/audio`;
    this.audio=a;this.audioId=id;this.setState({acur:0,adur:0,playing:false});
  }
  togglePlay(){
    const a=this.audio;if(!a||MOCK||this.audioErr){this.toast('Аудиозапись недоступна');return;}
    if(a.paused)a.play().catch(()=>this.toast('Не удалось воспроизвести аудио'));else a.pause();
  }
  seekTo(sec,play){
    const a=this.audio;if(!a||MOCK||this.audioErr)return;
    try{a.currentTime=Math.max(0,sec||0);}catch(e){}
    this.setState({acur:Math.max(0,sec||0)});
    if(play!==false&&a.paused)a.play().catch(()=>{});
  }
  startProc(id,title,m){
    clearInterval(this.pp);
    this.setState({screen:'processing',procId:id,procTitle:title||'Совещание',prog:m?{status:m.status,step:m.step,pct:m.pct,step_label:m.step_label,error:m.error}:null,taskId:null,modal:null},()=>{  // опрос — когда состояние уже применено
      if(m&&m.status==='error')return;
      clearInterval(this.pp);this.pollProg();this.pp=setInterval(()=>this.pollProg(),1500);
    });
  }
  async pollProg(){
    const id=this.state.procId;
    if(this.state.screen!=='processing'){clearInterval(this.pp);return;}
    try{
      const p=await api('GET',`/api/meetings/${id}/progress`);
      if(this.state.procId!==id)return;
      this.setState({prog:p});
      if(p.status==='done'||p.status==='review'){clearInterval(this.pp);this.refresh();if(this.state.screen==='processing')this.openProtocol(id);}
      else if(p.status==='error'){clearInterval(this.pp);}
    }catch(e){this.setState({prog:{...(this.state.prog||{}),status:'error',error:e.message}});clearInterval(this.pp);}
  }
  // --- локальные изменения данных ---
  applyTask(id,patch){
    this.setState(st=>{
      const f=t=>t.id===id?{...t,...patch}:t;
      const data=st.data?{...st.data,tasks:st.data.tasks.map(f)}:st.data;
      const detail=st.detail&&st.detail.tasks?{...st.detail,tasks:st.detail.tasks.map(f)}:st.detail;
      return {data,detail};
    });
  }
  async patchTask(id,body,msg){
    this.applyTask(id,body);
    try{const r=await api('PATCH',`/api/tasks/${id}`,body);if(r&&r.id===id)this.applyTask(id,r);if(msg)this.toast(msg);this.refresh();}
    catch(e){this.toast('Ошибка сохранения: '+e.message);this.refresh();}
  }
  async confirmAll(){
    const id=this.state.meetingId;
    this.setState(st=>{const f=t=>t.meeting_id===id?{...t,confirmed:true}:t;return {data:st.data?{...st.data,tasks:st.data.tasks.map(f)}:st.data,detail:st.detail&&st.detail.tasks?{...st.detail,tasks:st.detail.tasks.map(f)}:st.detail};});
    try{await api('POST',`/api/meetings/${id}/confirm_all`);this.toast('Все поручения подтверждены');this.refresh();}
    catch(e){this.toast('Ошибка: '+e.message);this.refresh();}
  }
  async remind(t){
    try{await api('POST',`/api/tasks/${t.id}/remind`);this.toast(`Напоминание отправлено: ${t.ownerShort}`);this.refresh();}
    catch(e){this.toast('Ошибка: '+e.message);}
  }
  async sendExtracts(){
    try{const r=await api('POST',`/api/meetings/${this.state.meetingId}/send_extracts`);const n=r.sent||0;
      this.toast(MOCK?'Демо-режим: рассылка не выполняется':`Выдержки отправлены ${n} ${pl(n,['ответственному','ответственным','ответственным'])} · локальный outbox`);this.refresh();}
    catch(e){this.toast('Ошибка рассылки: '+e.message);}
  }
  ask(o){this.setState({dlg:{value:'',...o}});}
  deleteMeeting(id,title){
    this.ask({title:'Удалить совещание?',text:`«${title||''}» — аудио, транскрипт, сводки и поручения будут удалены без возможности восстановления.`,okLabel:'Удалить',danger:true,onOk:()=>this.doDelete(id)});
  }
  reprocessMeeting(id,title){
    this.ask({title:'Переобработать запись?',text:'Распознавание, разделение говорящих, поручения и сводки будут сформированы заново. Подтверждения и статусы поручений этого совещания сбросятся.',okLabel:'Переобработать',
      onOk:async()=>{try{await api('POST',`/api/meetings/${id}/reprocess`);this.startProc(id,title);this.refresh();}catch(e){this.toast('Не удалось запустить: '+e.message);}}});
  }
  // --- ИИ-помощник ---
  aiCtx(){const s=this.state;return s.screen==='protocol'&&s.meetingId&&!s.aiAll?s.meetingId:null;}
  async aiAsk(q){
    q=(q||'').trim();if(!q||this.state.aiBusy)return;
    const mid=this.aiCtx(),hist=this.state.aiMsgs.map(m=>({role:m.role,text:m.text}));
    this.setState(st=>({aiMsgs:[...st.aiMsgs,{role:'user',text:q}],aiDraft:'',aiBusy:true}));
    const lang=this.state.lang||this.props.lang||'ru',AT=AI_T[lang]||AI_T.ru;
    try{const r=await api('POST','/api/assistant',{question:q,meeting_id:mid,history:hist,lang});
      this.setState(st=>({aiMsgs:[...st.aiMsgs,{role:'ai',text:r.answer||AT.none,refs:r.refs||[]}]}));}
    catch(e){this.setState(st=>({aiMsgs:[...st.aiMsgs,{role:'ai',text:AT.err+e.message,refs:[],err:true}]}));}
    this.setState({aiBusy:false});
  }
  aiGo(r){
    const sec=r.t?tcToSec(r.t):null;
    if(sec!=null)this.pendingSeek=sec;
    if(this.state.screen==='protocol'&&this.state.meetingId===r.meeting_id&&this.state.detail){
      this.pendingSeek=null;this.setState({tab:r.t?'transcript':'summary'});
      if(sec!=null){const g=(this.state.detail.segments||[]).filter(x=>x.start<=sec+0.5).pop();if(g)this.scrollSeg=g.idx;this.seekTo(sec,false);}}
    else this.openProtocol(r.meeting_id,r.t?'transcript':'summary');
  }
  // --- интеграции ---
  openIntegration(r){
    this.setState({imRes:null,im:r?{id:r.id,name:r.name,url:r.url,method:r.method,auth:r.auth,header_name:r.header_name,token:'',token_set:r.token_set,token_hint:r.token_hint,fmt:r.fmt,template:r.template,auto:r.auto}
      :{id:null,name:'',url:'',method:'POST',auth:'none',header_name:'',token:'',fmt:'standard',template:'',auto:false}});
  }
  setIm(patch){this.setState(st=>({im:{...st.im,...patch},imRes:null}));}
  imBody(){const f=this.state.im||{};const b={name:f.name,url:f.url,method:f.method,auth:f.auth,header_name:f.header_name,fmt:f.fmt,template:f.template,auto:f.auto};if(f.token)b.token=f.token;return b;}
  async imTest(){
    if(this.state.imBusy)return;this.setState({imBusy:true,imRes:null});
    try{const r=await api('POST','/api/integrations/test',{id:this.state.im.id,...this.imBody()});this.setState({imRes:r});}
    catch(e){this.setState({imRes:{ok:false,status:0,response:e.message}});}
    this.setState({imBusy:false});
  }
  async imSave(){
    const f=this.state.im||{};
    try{if(f.id)await api('PATCH',`/api/integrations/${f.id}`,this.imBody());else await api('POST','/api/integrations',this.imBody());
      this.setState({im:null});this.toast('Интеграция сохранена');this.refresh();}
    catch(e){this.setState({imRes:{ok:false,status:0,response:e.message}});}
  }
  async testIntegration(r){
    try{const x=await api('POST','/api/integrations/test',{id:r.id});this.toast(x.ok?`«${r.name}»: подключение работает (HTTP ${x.status})`:`«${r.name}»: ошибка ${x.status?'HTTP '+x.status:'соединения'}`);this.refresh();}
    catch(e){this.toast('Ошибка: '+e.message);}
  }
  deleteIntegration(r){this.ask({title:'Удалить интеграцию?',text:`«${r.name}» — поручения больше не будут туда отправляться.`,okLabel:'Удалить',danger:true,
    onOk:async()=>{try{await api('DELETE',`/api/integrations/${r.id}`);this.toast('Интеграция удалена');this.refresh();}catch(e){this.toast('Ошибка: '+e.message);}}});}
  async sendTask(task,integ){
    if(this.state.sendBusy)return;this.setState({sendBusy:true});
    try{const r=await api('POST',`/api/tasks/${task.id}/send`,{integration_id:integ.id});
      this.toast(r.ok?`Отправлено в «${integ.name}» (HTTP ${r.status})`:`«${integ.name}»: ошибка ${r.status?'HTTP '+r.status:'соединения'}`);await this.refresh();}
    catch(e){this.toast(e.message);}
    this.setState({sendBusy:false});
  }
  // --- голосовой профиль по выделенному фрагменту записи ---
  openVoiceModal(name){
    const D=this.state.data||EMPTY,k=first4(name);
    const done=(D.meetings||[]).filter(m=>m.status==='done'||m.status==='review');
    if(!done.length){this.toast('Нет обработанных совещаний');return;}
    const withP=done.find(m=>(m.people||[]).some(p=>first4(p.name)===k));
    const mid=(withP||done[0]).id;
    this.setState({vm:{name,mid},vmDet:null,vmSel:null,vmCur:0,vmPlaying:false});
    this.loadVm(mid);
  }
  async loadVm(mid){
    this.stopVmAudio();
    this.setState(st=>({vm:{...st.vm,mid},vmDet:null,vmSel:null,vmCur:0}));
    try{const d=await api('GET',`/api/meetings/${mid}`);
      const k=first4(this.state.vm.name),lab=((d.speakers||[]).find(sp=>first4(sp.name)===k)||{}).label;
      let sel=null;
      if(lab){const mine=(d.segments||[]).filter(g=>g.speaker===lab).sort((a,b)=>(b.end-b.start)-(a.end-a.start));
        if(mine.length)sel=[mine[0].start,Math.min(mine[0].end,mine[0].start+30)];}
      this.setState({vmDet:{...d,_lab:lab},vmSel:sel});}
    catch(e){this.toast('Не удалось загрузить совещание: '+e.message);}
  }
  stopVmAudio(){if(this.vaud){this.vaud.pause();this.vaud=null;}this.setState({vmPlaying:false});}
  closeVm(){this.stopVmAudio();this.setState({vm:null,vmDet:null,vmSel:null});}
  vmDown(e){
    const d=this.state.vmDet;if(!d)return;
    const el=e.currentTarget,rect=el.getBoundingClientRect(),dur=d.duration_s||1;
    const tAt=x=>Math.max(0,Math.min(dur,(x-rect.left)/rect.width*dur));
    const t0=tAt(e.clientX);let moved=false;
    const mv=ev=>{const t=tAt(ev.clientX);if(Math.abs(t-t0)>0.3){moved=true;this.setState({vmSel:[Math.min(t0,t),Math.max(t0,t)]});}};
    const up=ev=>{window.removeEventListener('mousemove',mv);window.removeEventListener('mouseup',up);
      if(!moved){const g=(d.segments||[]).find(x=>x.start<=t0&&x.end>=t0);if(g)this.setState({vmSel:[g.start,g.end]});}};
    window.addEventListener('mousemove',mv);window.addEventListener('mouseup',up);
  }
  vmPlay(){
    const s=this.state,d=s.vmDet,sel=s.vmSel;if(!d||!sel)return;
    if(s.vmPlaying){this.stopVmAudio();return;}
    const a=new Audio(`/api/meetings/${d.id}/audio`);this.vaud=a;
    a.addEventListener('loadedmetadata',()=>{a.currentTime=sel[0];a.play().catch(()=>{});});
    a.addEventListener('timeupdate',()=>{const cur=this.state.vmSel;this.setState({vmCur:a.currentTime});if(cur&&a.currentTime>=cur[1])this.stopVmAudio();});
    a.addEventListener('ended',()=>this.stopVmAudio());
    this.setState({vmPlaying:true,vmCur:sel[0]});
  }
  async vmSave(){
    const s=this.state,sel=s.vmSel;if(!sel||s.vmSaving||sel[1]-sel[0]<5)return;
    this.setState({vmSaving:true});
    try{const r=await api('POST','/api/voices/from_range',{name:s.vm.name,meeting_id:s.vm.mid,start:sel[0],end:sel[1]});
      this.toast(`Голосовой профиль «${r.name}» сохранён · ${Math.round(r.seconds)} с речи`);this.closeVm();await this.refresh();}
    catch(e){this.toast('Профиль не создан: '+e.message);}
    this.setState({vmSaving:false});
  }
  async voiceFromMeeting(name){
    this.setState({voiceBusy:name});
    try{const r=await api('POST','/api/voices/from_meeting',{name});this.toast(`Голосовой профиль «${r.name}» сохранён · ${Math.round(r.seconds)} с речи`);await this.refresh();}
    catch(e){this.toast('Профиль не создан: '+e.message);}
    this.setState({voiceBusy:null});
  }
  async voiceRecord(name){
    if(this.rec&&this.rec.state!=='inactive'){this.toast('Идёт запись совещания — сначала завершите её');return;}
    if(this.state.voiceRec)return;
    let stream;
    try{stream=await navigator.mediaDevices.getUserMedia({audio:true});}catch(e){this.toast('Нет доступа к микрофону: '+(e.message||e.name));return;}
    const chunks=[],vr=new MediaRecorder(stream);
    vr.ondataavailable=e=>{if(e.data&&e.data.size)chunks.push(e.data);};
    vr.onstop=async()=>{stream.getTracks().forEach(t=>t.stop());clearInterval(this.vt);
      this.setState({voiceRec:null,voiceBusy:name});
      const fd=new FormData();fd.append('name',name);fd.append('file',new Blob(chunks,{type:vr.mimeType||'audio/webm'}),'sample.webm');
      try{const r=await api('POST','/api/voices/record',fd);this.toast(`Голосовой профиль «${r.name}» сохранён · ${Math.round(r.seconds)} с речи`);await this.refresh();}
      catch(e){this.toast('Профиль не создан: '+e.message);}
      this.setState({voiceBusy:null});};
    vr.start();this.setState({voiceRec:name,voiceLeft:20});this.toast(`Говорите 20 секунд: ${name}`);
    this.vt=setInterval(()=>{const l=this.state.voiceLeft-1;if(l<=0){clearInterval(this.vt);try{vr.stop();}catch(e){}}this.setState({voiceLeft:Math.max(0,l)});},1000);
  }
  voiceDelete(id,name){
    this.ask({title:'Удалить голосовой профиль?',text:`«${name}» больше не будет узнаваться по голосу в новых совещаниях.`,okLabel:'Удалить',danger:true,
      onOk:async()=>{try{await api('DELETE',`/api/voices/${id}`);this.toast('Профиль удалён');this.refresh();}catch(e){this.toast('Ошибка: '+e.message);}}});
  }
  async makeReport(id){
    if(this.state.repBusy)return;
    this.setState({repBusy:true});
    try{await api('POST',`/api/meetings/${id}/report`);await this.loadDetail(id);this.toast('Подробная сводка готова');}
    catch(e){this.toast(e.message);}
    this.setState({repBusy:false});
  }
  async doDelete(id){
    try{await api('DELETE',`/api/meetings/${id}`);if(this.audio&&this.audioId===id){this.audio.pause();this.audio=null;this.audioId=null;}
      clearInterval(this.pp);this.setState({screen:'meetings',detail:null,meetingId:null,procId:null});this.toast('Совещание удалено');this.refresh();}
    catch(e){this.toast('Ошибка удаления: '+e.message);}
  }
  async renameSpeaker(sp){
    if(!sp||sp.id==null){this.toast('Говорящий не найден');return;}
    this.ask({title:'Имя говорящего',text:'Как подписывать этого участника в транскрипте, поручениях и протоколе.',hasInput:true,value:sp.name||'',okLabel:'Сохранить',
      onOk:v=>this.doRename(sp,v)});
  }
  async doRename(sp,name){
    if(name==null||!name.trim()||name.trim()===sp.name)return;
    try{await api('PATCH',`/api/speakers/${sp.id}`,{name:name.trim()});this.toast('Имя говорящего обновлено');this.loadDetail(this.state.meetingId);this.refresh();}
    catch(e){this.toast('Ошибка: '+e.message);}
  }
  async saveSettings(patch,msg){
    this.setState(st=>st.data?{data:{...st.data,settings:{...st.data.settings,...patch}}}:{});
    try{const r=await api('POST','/api/settings',patch);if(r&&r.rules)this.setState(st=>({data:{...st.data,settings:r}}));if(msg)this.toast(msg);}
    catch(e){this.toast('Ошибка сохранения настроек: '+e.message);this.refresh();}
  }
  async runDemo(){
    const d=this.state.demoDate;if(!d){this.toast('Выберите дату');return;}
    try{await api('POST','/api/settings',{today:d});const r=await api('POST','/api/reminders/run');const n=r.created||0;
      this.toast(`Текущая дата: ${fmtG(parse(d))}. Создано напоминаний: ${n}`);await this.refresh();}
    catch(e){this.toast('Ошибка: '+e.message);}
  }
  async markRead(){
    this.setState(st=>st.data?{data:{...st.data,notifications:st.data.notifications.map(n=>({...n,read:true}))}}:{});
    try{await api('POST','/api/notifications/read_all');}catch(e){this.toast('Ошибка: '+e.message);}
  }
  doExport(){
    const s=this.state,id=s.meetingId;
    const secs=Object.keys(s.secs).filter(k=>s.secs[k]).join(',');
    if(!secs){this.toast('Выберите хотя бы один раздел');return;}
    if(MOCK){this.setState({modal:null});this.toast('Демо-режим: экспорт доступен при работе с сервером');return;}
    const url=`/api/meetings/${id}/export?fmt=${s.fmt}&sections=${encodeURIComponent(secs)}&anon=${s.anon?1:0}`;
    const a=document.createElement('a');a.href=url;a.download=`protocol_${id}.${s.fmt}`;document.body.appendChild(a);a.click();a.remove();
    this.setState({modal:null});this.toast(`Формируется protocol_${id}.${s.fmt}…`);
  }
  // --- новое совещание ---
  openNew(){
    if(this.rec&&this.rec.state!=='inactive'){this.setState({screen:'live'});this.toast('Идёт запись «'+(this.state.liveTitle||'')+'». Завершите её, чтобы начать новую.');return;}
    this.setState({modal:'new',upload:0,uploading:false,file:null,mtitle:'',mpart:'',dragOver:false});
    this.loadDevices(false);
  }
  async loadDevices(ask){
    const md=navigator.mediaDevices;
    if(!md||!md.enumerateDevices){return;}
    try{
      if(ask){const st=await md.getUserMedia({audio:true});st.getTracks().forEach(t=>t.stop());}
      const list=(await md.enumerateDevices()).filter(d=>d.kind==='audioinput').map((d,i)=>({id:d.deviceId,label:d.label||`Аудиовход ${i+1}`,named:!!d.label}));
      this.setState(st=>({devices:list,deviceId:this.pickDevice(list,st.newTab,st.deviceId)}));
    }catch(e){this.toast('Нет доступа к аудиоустройствам: '+(e.message||e.name));}
  }
  pickDevice(list,tab,cur){
    if(cur&&list.some(d=>d.id===cur)&&!(tab==='conf'&&!/blackhole|loopback|soundflower|stereo mix|vb-audio|cable/i.test((list.find(d=>d.id===cur)||{}).label||'')))return cur;
    if(tab==='conf'){const b=list.find(d=>/blackhole|loopback|soundflower|stereo mix|vb-audio|cable/i.test(d.label));if(b)return b.id;}
    const def=list.find(d=>d.id==='default');return def?def.id:(list[0]?list[0].id:'');
  }
  async startRec(source){
    const s=this.state;
    if(this.rec&&this.rec.state!=='inactive'){this.setState({modal:null,screen:'live'});this.toast('Сначала завершите текущую запись «'+(s.liveTitle||'')+'»');return;}
    if(!navigator.mediaDevices||!window.MediaRecorder){this.toast('Браузер не поддерживает запись звука');return;}
    const title=s.mtitle.trim()||(source==='conf'?'Онлайн-совещание':'Совещание в зале');
    let stream;
    try{stream=await navigator.mediaDevices.getUserMedia({audio:s.deviceId?{deviceId:{exact:s.deviceId},echoCancellation:false,noiseSuppression:false,autoGainControl:false}:true});}
    catch(e){this.toast('Нет доступа к аудиоустройству: '+(e.message||e.name));return;}
    let id;
    try{const body={title,notify:s.notify,source};if(s.mpart.trim())body.participants=s.mpart.trim();const r=await api('POST','/api/live/start',body);id=r.id;}
    catch(e){stream.getTracks().forEach(t=>t.stop());this.toast('Сервер не принял запись: '+e.message);return;}
    const hasConsent=!!((s.data||EMPTY).settings||{}).consent_audio;let played=false;
    if(s.notify&&hasConsent){try{await new Audio('/static/consent.mp3').play();played=true;}catch(e){}}
    let mime='';for(const m of ['audio/webm;codecs=opus','audio/webm','audio/ogg;codecs=opus']){if(MediaRecorder.isTypeSupported&&MediaRecorder.isTypeSupported(m)){mime=m;break;}}
    const rec=mime?new MediaRecorder(stream,{mimeType:mime}):new MediaRecorder(stream);
    this.rec=rec;this.stream=stream;this.chain=Promise.resolve();
    rec.ondataavailable=e=>{if(!e.data||!e.data.size)return;const blob=e.data;this.chain=this.chain.then(()=>this.sendChunk(id,blob,rec,stream));};
    rec.start(4000);
    const dev=s.devices.find(d=>d.id===s.deviceId);
    this.setState({modal:null,screen:'live',live:true,paused:false,sec:0,liveId:id,liveTitle:title,liveSource:source,liveDevice:dev?dev.label:'устройство по умолчанию',liveSegs:[],liveErr:null,liveSent:0,liveNotify:s.notify,livePlayed:played,stopping:false,taskId:null});
    if(s.notify)this.toast(played?'Участники уведомлены о записи':'Прочитайте участникам уведомление о записи');
  }
  async sendChunk(id,blob,rec,stream){
    const fd=new FormData();fd.append('chunk',blob,'chunk.webm');
    try{const r=await api('POST',`/api/live/${id}/chunk`,fd);const segs=(r&&r.segments)||[];
      if(r&&r.stop){  // сервер считает запись завершённой — останавливаем этот рекордер и освобождаем микрофон
        try{if(rec&&rec.state!=='inactive'){rec.ondataavailable=null;rec.stop();}}catch(e){}
        try{if(stream)stream.getTracks().forEach(t=>t.stop());}catch(e){}
        if(this.rec===rec){this.rec=null;this.stream=null;this.setState({live:false,paused:false,stopping:false,screen:this.state.screen==='live'?'meetings':this.state.screen});this.toast('Запись остановлена сервером');}
        return;}
      this.setState(st=>({liveSent:st.liveSent+blob.size,liveErr:null,liveSegs:segs.length?[...st.liveSegs,...segs]:st.liveSegs}));}
    catch(e){this.setState({liveErr:e.message});}
  }
  togglePause(){
    const r=this.rec,s=this.state;
    try{if(r){if(s.paused&&r.state==='paused')r.resume();else if(!s.paused&&r.state==='recording')r.pause();}}catch(e){}
    this.setState({paused:!s.paused});
  }
  stopLive(){
    const s=this.state;if(s.stopping)return;
    const rec=this.rec,id=s.liveId,title=s.liveTitle;
    this.setState({stopping:true});
    const finish=()=>{(this.chain||Promise.resolve()).then(async()=>{
      try{await api('POST',`/api/live/${id}/stop`);}catch(e){this.toast('Ошибка завершения записи: '+e.message);}
      if(this.stream)this.stream.getTracks().forEach(t=>t.stop());
      this.rec=null;this.stream=null;
      this.setState({live:false,paused:false,stopping:false});
      this.startProc(id,title);this.refresh();
    });};
    if(rec&&rec.state!=='inactive'){rec.addEventListener('stop',()=>setTimeout(finish,0),{once:true});try{rec.stop();}catch(e){finish();}}
    else finish();
  }
  setFile(f){
    if(!f)return;
    const ok=/^(audio|video)\//.test(f.type)||/\.(mp3|wav|m4a|mp4|ogg|oga|opus|webm|flac|aac|mkv|mov)$/i.test(f.name);
    if(!ok){this.toast('Нужен аудио- или видеофайл');return;}
    this.setState(st=>({file:f,upload:0,dragOver:false,mtitle:st.mtitle||f.name.replace(/\.[^.]+$/,'').replace(/[_-]+/g,' ')}));
  }
  uploadFile(){
    const s=this.state;if(!s.file||s.uploading)return;
    const D=s.data||EMPTY,title=s.mtitle.trim()||s.file.name.replace(/\.[^.]+$/,'');
    if(MOCK){this.toast('Демо-режим: загрузка доступна при работе с сервером');return;}
    const fd=new FormData();
    fd.append('file',s.file,s.file.name);fd.append('title',title);fd.append('date',D.today||isoOf(new Date()));
    if(s.mpart.trim())fd.append('participants',s.mpart.trim());
    fd.append('notify',s.notify?'1':'0');fd.append('source','file');
    const xhr=new XMLHttpRequest();
    xhr.open('POST','/api/meetings');
    xhr.upload.onprogress=e=>{if(e.lengthComputable)this.setState({upload:Math.min(100,Math.round(e.loaded/e.total*100))});};
    xhr.onload=()=>{
      let r={};try{r=JSON.parse(xhr.responseText||'{}');}catch(e){}
      if(xhr.status>=200&&xhr.status<300&&r.id!=null){this.setState({uploading:false,upload:100,file:null,modal:null});this.startProc(r.id,title);this.refresh();}
      else{this.setState({uploading:false,upload:0});this.toast('Ошибка загрузки: '+(r.detail?(typeof r.detail==='string'?r.detail:JSON.stringify(r.detail)):'HTTP '+xhr.status));}
    };
    xhr.onerror=()=>{this.setState({uploading:false,upload:0});this.toast('Ошибка сети при загрузке файла');};
    xhr.send(fd);
    this.setState({uploading:true,upload:0});
  }
  decorate(t,TODAY){
    const d=parse(t.due),done=t.status==='done',diff=d?Math.round((d-TODAY)/864e5):null,over=!done&&d&&diff<0;
    const key=done?'done':over?'overdue':'work';
    let dueLabel;
    if(done)dueLabel='Выполнено';
    else if(!d)dueLabel=t.deadline_raw||'срок не указан';
    else dueLabel=diff<0?`просрочено на ${-diff} ${plural(-diff)}`:diff===0?'сегодня':diff===1?'завтра':`через ${diff} ${plural(diff)}`;
    const dueColor=done?'var(--ok)':over?'var(--accent)':(d&&diff<=3)?'var(--warn)':'var(--ink2)';
    const S={work:['В работе','var(--soft)','var(--ink)'],overdue:['Просрочено','var(--accentSoft)','var(--accent)'],done:['Выполнено','var(--okSoft)','var(--ok)']}[key];
    const pr=PRIO[t.priority]||PRIO.mid,md=parse(t.meeting_date);
    const co=Array.isArray(t.co_owners)?t.co_owners.filter(Boolean):[];
    return {...t,key,dueLabel,dueColor,dueDate:d,dueFmt:d?fmtD(d):'без срока',dueFull:d?`${fmtG(d)} ${d.getFullYear()}`:(t.deadline_raw||'не указан'),
      sLabel:S[0],sBg:S[1],sFg:S[2],prioKey:t.priority||'mid',prio:pr[0],prioBg:pr[1],prioFg:pr[2],color:col(t.hue),ini:t.ini||'—',
      ownerShort:t.owner_short||shortName(t.owner),ownerName:t.owner||'—',dir:t.direction||'Другое',
      meeting:`${t.meeting_title||'Совещание'}${md?', '+fmtD(md):''}`,num:t.num||t.id,conf:t.conf==null?'—':t.conf,t:t.t||'—',quote:t.quote||'—',
      issuedBy:t.issued_by||'—',hasCo:co.length>0,coLabel:co.join(', '),hasFragment:t.seg_idx!=null&&t.meeting_id!=null,
      unconfirmed:!t.confirmed,confirmed:!!t.confirmed,history:Array.isArray(t.history)?t.history:[],
      onClick:()=>this.setState({taskId:t.id}),confirm:()=>this.patchTask(t.id,{confirmed:true},'Поручение подтверждено')};
  }
  // всё, что нужно экранам: значения и обработчики
  view(){
    const s=this.state,theme=s.theme||this.props.theme||'light',lang=s.lang||this.props.lang||'ru',role=s.role||this.props.role||'secretary';
    this._lang=lang;
    const t=I18N[lang]||I18N.ru,D=s.data||EMPTY,ST=D.settings||EMPTY.settings;
    const TODAY=parse(D.today)||(()=>{const n=new Date();return new Date(n.getFullYear(),n.getMonth(),n.getDate());})();
    const tasks=(D.tasks||[]).map(x=>this.decorate(x,TODAY));
    const findP=n=>(D.people||[]).find(p=>p.name===n);
    const chair=mostCommon(tasks.map(x=>x.issued_by)),execName=mostCommon(tasks.filter(x=>x.owner_kind!=='department').map(x=>x.owner));
    const mk=(name,fb)=>{const p=findP(name);return name?{name,ini:(p&&p.ini)||name.split(/\s+/).map(w=>w[0]).join('').slice(0,2).toUpperCase(),color:col(p?p.hue:230)}:fb;};
    const me=role==='head'?mk(chair,{name:'Руководитель',ini:'РК',color:col(255)}):role==='executor'?mk(execName,{name:'Исполнитель',ini:'ИС',color:col(160)}):{name:'Секретарь совещаний',ini:'СС',color:col(205)};
    const scoped=role==='executor'?tasks.filter(x=>x.owner===execName):tasks;
    const overdueAll=scoped.filter(x=>x.key==='overdue').length;
    const unread=(D.notifications||[]).filter(n=>!n.read).length;
    const navScreen=['live','processing','protocol'].includes(s.screen)?'meetings':s.screen;
    const settingsNav={label:t.settings,bg:navScreen==='settings'?'var(--soft)':'transparent',fg:navScreen==='settings'?'var(--ink)':'var(--ink2)',fw:navScreen==='settings'?500:400,onClick:()=>this.go('settings')};
    const nav=[['meetings',t.meetings],['tasks',role==='executor'?t.myTasks:t.tasks,overdueAll],['people',t.people],['notif',t.notif,unread]].map(([k,label,badge])=>{const a=navScreen===k;return {label,bg:a?'var(--soft)':'transparent',fg:a?'var(--ink)':'var(--ink2)',fw:a?500:400,hasBadge:!!badge,badge,badgeBg:k==='tasks'?'var(--accent)':'var(--inv)',badgeFg:k==='tasks'?'#fff':'var(--invInk)',onClick:()=>this.go(k)};});
    const langs=[['ru','RU'],['kk','KZ'],['en','EN']].map(([k,label])=>({label,bg:lang===k?'var(--surface)':'transparent',fg:lang===k?'var(--ink)':'var(--ink3)',onClick:()=>{lsSet('hatshy.lang',k);this.setState({lang:k});}}));
    const pulseDot=React.createElement('span',{style:{width:10,height:10,borderRadius:'50%',background:'var(--accent)',flexShrink:0,animation:s.paused?'none':'hpulse 1.4s infinite',display:'inline-block'}});
    const wave=React.createElement('div',{style:{display:'flex',alignItems:'center',gap:3,height:32}},Array.from({length:18},(_,i)=>React.createElement('span',{key:i,style:{width:3,height:32,borderRadius:2,background:'var(--accent)',opacity:0.8,transformOrigin:'center',transform:'scaleY(.25)',animation:s.paused?'none':`hwave ${0.7+(i*37%9)/10}s ${(i*13%7)/10}s infinite ease-in-out`}})));
    // совещания
    const mfilters=[['all','Все'],['tasks','С поручениями'],['review','Требуют проверки']].map(([k,label])=>{const a=s.mf===k;return {label,border:a?'var(--ink)':'var(--line)',bg:a?'var(--inv)':'var(--surface)',fg:a?'var(--invInk)':'var(--ink2)',onClick:()=>this.setState({mf:k})};});
    const q=s.q.trim().toLowerCase();
    const allM=D.meetings||[];
    const meetings=allM.filter(m=>(s.mf==='all'||(s.mf==='tasks'&&m.tasks_count>0)||(s.mf==='review'&&(m.status==='review'||m.unconfirmed>0)))&&(!q||String(m.title||'').toLowerCase().includes(q)||(m.people||[]).some(p=>String(p.name||'').toLowerCase().includes(q)))).map(m=>{
      const isRec=m.status==='recording'||(m.status==='processing'&&m.step_label==='Идёт запись');
      const SM=isRec?['● Идёт запись','var(--accentSoft)','var(--accent)']:{done:['Обработано','var(--okSoft)','var(--ok)'],review:['На проверке','var(--warnSoft)','var(--warn)'],processing:[`Обработка ${Math.round(m.pct||0)}%`,'var(--soft)','var(--ink2)'],queued:['В очереди','var(--soft)','var(--ink2)'],error:['Ошибка','var(--accentSoft)','var(--accent)']}[m.status]||[m.status||'—','var(--soft)','var(--ink2)'];
      const ppl=m.people||[],md=parse(m.date);
      return {title:m.title||'Без названия',source:m.source_label||'',date:m.date_label||(md?fmtD(md):'—'),dur:m.dur_label||(m.duration_s?secToStr(m.duration_s):'—'),langs:m.langs||'—',tasks:m.tasks_count||'—',
        status:SM[0],sBg:SM[1],sFg:SM[2],err:m.error||'',av:ppl.slice(0,4).map(p=>({ini:p.ini||'?',color:col(p.hue),name:p.name})),hasMore:ppl.length>4,more:ppl.length-4,noPeople:ppl.length===0,
        onClick:()=>this.openMeeting(m)};});
    const tasksTotal=(D.tasks||[]).length;
    const mSub=`${MONTHS_N[TODAY.getMonth()]} ${TODAY.getFullYear()} · ${allM.length} ${pl(allM.length,['совещание','совещания','совещаний'])} · ${tasksTotal} ${pl(tasksTotal,['поручение','поручения','поручений'])}`;
    // live
    const liveSegs=s.liveSegs.map(x=>({t:x.t||'',x:x.x||'',l:x.l||'RU',name:'Участник',color:'var(--ink3)'}));
    const platform=s.liveSource==='conf'?'Звук конференции':'Микрофон зала';
    // processing
    const P=s.prog||{},psteps=(Array.isArray(P.steps)&&P.steps.length?P.steps:STEPS0);
    const pFin=P.status==='done'||P.status==='review',pErr=P.status==='error';
    const pStep=pFin?psteps.length:(P.step==null?0:P.step);
    const procSteps=psteps.map((label,i)=>{const done=i<pStep,cur=i===pStep&&!pErr;return {label,mark:done?'✓':cur?'•':pErr&&i===pStep?'!':'',bg:done?'var(--inv)':'transparent',fg:done?'var(--invInk)':'var(--accent)',border:done?'var(--inv)':(cur||(pErr&&i===pStep))?'var(--accent)':'var(--line)',text:done||cur?'var(--ink)':'var(--ink3)'};});
    const procPct=Math.round(pFin?100:(P.pct||0));
    const procLabel=pErr?'Обработка остановлена':P.status==='queued'?'В очереди на обработку':(P.step_label||(s.prog?psteps[Math.min(pStep,psteps.length-1)]:'Подключение к серверу…'));
    // протокол
    const det=s.detail&&s.detail.id===s.meetingId?s.detail:null;
    const mBase=det||allM.find(m=>m.id===s.meetingId)||{};
    const mdt=parse(mBase.date);
    const spk=(det&&det.speakers)||[];
    const nPeople=spk.length||(mBase.people||[]).length;
    const meeting={title:mBase.title||'Загрузка…',dateL:mdt?`${fmtG(mdt)} ${mdt.getFullYear()}`:'—',dur:mBase.dur_label||secToStr(mBase.duration_s),source:mBase.source_label||'—',
      nPeople:`${nPeople} ${pl(nPeople,['участник','участника','участников'])}`,langs:langsLabel(mBase.langs),hasLangs:!!mBase.langs};
    const stT=tasks.filter(x=>x.meeting_id===s.meetingId);
    const mtasks=stT.length?stT:((det&&det.tasks)||[]).map(x=>this.decorate(x,TODAY));
    const allConf=mtasks.length>0&&mtasks.every(x=>x.confirmed);
    const ptabs=[['summary','Краткая сводка'],['report','Подробная сводка'],['transcript','Транскрипт']].map(([k,label])=>({label,border:s.tab===k?'var(--ink)':'transparent',fg:s.tab===k?'var(--ink)':'var(--ink3)',onClick:()=>this.setState({tab:k})}));
    const sum=(det&&det.summary)||{};
    const R0=(det&&det.report)||null;
    const repBlocks=sec=>[['facts','Факты и цифры','var(--ink2)'],['decisions','Решения','var(--ok)'],['tasks','Поручения','var(--warn)'],['risks','Риски и проблемы','var(--accent)'],['open_questions','Открытые вопросы','var(--ink3)']]
      .map(([k,label,color])=>({label,color,items:(sec[k]||[]).filter(Boolean)})).filter(b=>b.items.length);
    const rep={has:!!R0,none:!R0,overview:R0?R0.overview:'',conclusion:R0?R0.conclusion:'',generated:R0&&R0.generated?R0.generated.replace(/^(\d{4})-(\d\d)-(\d\d)/,'$3.$2.$1'):'',
      sections:(R0&&R0.sections||[]).map((sec,i)=>({num:String(i+1).padStart(2,'0'),title:sec.title,t:tcShort(sec.t||'00:00:00'),discussion:sec.discussion,blocks:repBlocks(sec),
        jump:()=>{const sc=tcToSec(sec.t||'0'),g=nearestSeg(sc);if(g)this.scrollSeg=g.idx;this.setState({tab:'transcript'});this.seekTo(sc,false);}})),
      people:(R0&&R0.participants||[]),next:(R0&&R0.next_steps||[]).map((x,i)=>({i:String(i+1)+'.',x})),
      make:()=>this.makeReport(s.meetingId),btnLabel:s.repBusy?'Формируется… (до минуты)':'Сформировать подробную сводку',btnOp:s.repBusy?0.6:1,
      refreshLabel:s.repBusy?'Обновляется…':'Сформировать заново'};
    const segList=(det&&det.segments)||[];
    const nearestSeg=sec=>{let best=null;segList.forEach(g=>{if(g.start<=sec+0.5)best=g;});return best||segList[0];};
    const topics=(sum.topics||[]).map(tp=>({label:tp.label,t:tcShort(tp.t),onClick:()=>{const sec=tcToSec(tp.t),g=nearestSeg(sec);if(g)this.scrollSeg=g.idx;this.setState({tab:'transcript'});this.seekTo(sec,false);}}));
    const decisions=(sum.decisions||[]).map(x=>({x:typeof x==='string'?x:(x.text||x.x||JSON.stringify(x))}));
    const numbers=(sum.numbers||[]).map(n=>({value:n.value,meaning:n.meaning}));
    const speakers=spk.map(p=>({short:shortName(p.name||p.label),full:p.name||p.label,color:col(p.hue),pct:p.pct==null?0:p.pct,rename:()=>this.renameSpeaker(p)}));
    const aDur=s.adur||mBase.duration_s||0;
    const segs=segList.map(g=>{const k=g.task_id!=null?(tasks.find(x=>x.id===g.task_id)||mtasks.find(x=>x.id===g.task_id)):null;const sp=spk.find(p=>p.label===g.speaker);
      const active=s.playing&&s.acur>=g.start&&s.acur<g.end;
      return {elId:'seg-'+g.idx,t:g.t,name:g.name||g.speaker||'Говорящий',color:col(g.hue),l:g.l||'RU',x:g.x,hasTask:!!k,taskHint:k?`${k.ownerShort} · ${k.dueDate?'до '+k.dueFmt:k.dueLabel}`:'',
        bg:s.hl!=null&&s.hl===g.idx?'var(--warnSoft)':active?'var(--soft)':'transparent',
        seek:()=>this.seekTo(g.start),openTask:()=>k&&this.setState({taskId:k.id}),rename:()=>this.renameSpeaker(sp)};});
    // поручения
    const tf=s.tf,opts=a=>a.map(([v,l])=>({v:String(v),l}));
    const DIRS=[...new Set(tasks.map(x=>x.dir))].sort();
    const OWN=[...new Map(tasks.map(x=>[x.owner,x.ownerShort])).entries()].filter(([k])=>k);
    const MT=allM.filter(m=>m.tasks_count>0||tasks.some(x=>x.meeting_id===m.id));
    const fsel=[
      {key:'dir',label:'Направление',options:opts([['all','Все'],...DIRS.map(d=>[d,d])])},
      {key:'owner',label:'Ответственный',options:opts([['all','Все'],...OWN])},
      {key:'prio',label:'Срочность',options:opts([['all','Любая'],['high','Высокая'],['mid','Средняя'],['low','Низкая']])},
      {key:'due',label:'Срок',options:opts([['all','Любой'],['overdue','Просрочены'],['week','Ближайшие 7 дней'],['month','Ближайшие 30 дней'],['nodue','Без срока'],['done','Выполненные']])},
      {key:'m',label:'Совещание',options:opts([['all','Все'],...MT.map(m=>[m.id,m.title])])}
    ].map(f=>({...f,value:tf[f.key],border:tf[f.key]==='all'?'var(--line)':'var(--ink)',onChange:e=>{const v=e.target.value;this.setState(st=>({tf:{...st.tf,[f.key]:v}}));}}));
    const tq=s.tq.trim().toLowerCase(),dd=x=>x.dueDate?(x.dueDate-TODAY)/864e5:Infinity;
    const filtered=scoped.filter(x=>(tf.dir==='all'||x.dir===tf.dir)&&(tf.owner==='all'||x.owner===tf.owner)&&(tf.prio==='all'||x.prioKey===tf.prio)&&(tf.m==='all'||String(x.meeting_id)===tf.m)&&(!tq||String(x.title).toLowerCase().includes(tq)||String(x.ownerShort).toLowerCase().includes(tq)||String(x.owner||'').toLowerCase().includes(tq))
      &&(tf.due==='all'||(tf.due==='overdue'&&x.key==='overdue')||(tf.due==='done'&&x.key==='done')||(tf.due==='nodue'&&!x.dueDate)||(tf.due==='week'&&x.key==='work'&&dd(x)<=7)||(tf.due==='month'&&x.key!=='done'&&dd(x)<=30)));
    const activeN=Object.values(tf).filter(v=>v!=='all').length+(tq?1:0);
    const cntK=k=>filtered.filter(x=>x.key===k).length,workN=cntK('work'),overN=cntK('overdue'),doneN=cntK('done'),totN=filtered.length||1;
    const disc=doneN+overN?Math.round(doneN/(doneN+overN)*100):100;
    const statusBar=[['В работе',workN,'var(--ink3)'],['Просрочено',overN,'var(--accent)'],['Выполнено',doneN,'var(--ok)']].map(([label,n,color])=>({label,n,color,pct:n/totN*100}));
    const PC={high:'var(--accent)',mid:'var(--warn)',low:'var(--ink3)'};
    const days=Array.from({length:14},(_,i)=>{const d=new Date(TODAY.getFullYear(),TODAY.getMonth(),TODAY.getDate()+i);return {n:d.getDate(),wd:WD[d.getDay()],fw:i===0?600:400,fg:i===0?'var(--accent)':'var(--ink)',bg:i===0?'var(--soft)':'transparent',items:filtered.filter(x=>x.key==='work'&&x.dueDate&&+x.dueDate===+d).slice(0,5).map(x=>({title:`${x.title} · ${x.ownerShort}`,bg:PC[x.prioKey]||PC.mid,onClick:x.onClick}))};});
    const owners=[...new Set(filtered.map(x=>x.owner))].map(k=>({k,my:filtered.filter(x=>x.owner===k)}));
    const maxO=Math.max(1,...owners.map(o=>o.my.length));
    const load=owners.map(({k,my})=>{const c=key=>my.filter(x=>x.key===key).length;return {name:my[0].ownerShort,ini:my[0].ini,color:my[0].color,total:my.length,w:my.length/maxO*100,over:c('overdue'),overColor:c('overdue')?'var(--accent)':'var(--ink3)',segs:[['work','var(--ink3)'],['overdue','var(--accent)'],['done','var(--ok)']].map(([key,color])=>({n:c(key),color})).filter(g=>g.n),onClick:()=>this.setState(st=>({tf:{...st.tf,owner:k}}))};}).sort((a,b)=>b.total-a.total);
    const LOAD_N=7,loadTop=load.slice(0,LOAD_N),loadNote=load.length>LOAD_N?`Показаны ${LOAD_N} из ${load.length} ответственных · остальные — через фильтр «Ответственный»`:'Нажмите на строку, чтобы отфильтровать поручения';
    const dAll=DIRS.map(d=>({label:d,my:filtered.filter(x=>x.dir===d)})).filter(r=>r.my.length),maxD=Math.max(1,...dAll.map(r=>r.my.length));
    const dirStats=dAll.map(r=>({label:r.label,total:r.my.length,open:r.my.filter(x=>x.key!=='done').length,w:r.my.length/maxD*100,onClick:()=>this.setState(st=>({tf:{...st.tf,dir:r.label}}))})).sort((a,b)=>b.total-a.total);
    const overdueList=filtered.filter(x=>x.key==='overdue').map(x=>({...x,remind:e=>{e.stopPropagation();this.remind(x);}}));
    const order={overdue:0,work:1,done:2};
    const flatTasks=[...filtered].sort((a,b)=>order[a.key]-order[b.key]||dd(a)-dd(b));
    const columns=[['work','В работе','var(--ink3)'],['overdue','Просрочено','var(--accent)'],['done','Выполнено','var(--ok)']].map(([k,title,color])=>({title,color,items:flatTasks.filter(x=>x.key===k),count:flatTasks.filter(x=>x.key===k).length}));
    const week=filtered.filter(x=>x.key==='work'&&dd(x)<=7).length;
    const stats=[[workN,'В работе','var(--ink)'],[overN,'Просрочено','var(--accent)'],[week,'Срок в ближайшие 7 дней','var(--warn)'],[doneN,'Выполнено','var(--ok)']].map(([n,label,color])=>({n,label,color}));
    const views=[['dash','Дашборд'],['board','Доска'],['list','Список']].map(([k,label])=>({label,bg:s.taskView===k?'var(--surface)':'transparent',fg:s.taskView===k?'var(--ink)':'var(--ink3)',onClick:()=>this.setState({taskView:k})}));
    // карточка поручения
    const task=s.taskId!=null?(tasks.find(x=>x.id===s.taskId)||mtasks.find(x=>x.id===s.taskId)):null;
    const statusOpts=task?[['work','В работе'],['done','Выполнено']].map(([k,label])=>{const a=task.status===k;return {label,bg:a?'var(--surface)':'transparent',fg:a?'var(--ink)':'var(--ink3)',onClick:()=>{if(!a)this.patchTask(task.id,{status:k},k==='done'?'Отмечено как выполненное':'Возвращено в работу');}};}):[];
    // участники, уведомления, настройки
    const hasProcessed=(D.meetings||[]).some(m=>m.status==='done'||m.status==='review');
    const people=(D.people||[]).map(p=>{const rec=s.voiceRec===p.name,busy=s.voiceBusy===p.name,vi=p.voice_info||{};
      return {...p,color:col(p.hue),pos:p.pos||'',langs:p.langs||'—',meetings:p.meetings==null?'—':p.meetings,open:p.open==null?'—':p.open,
        ready:!!p.voice&&!rec&&!busy,missing:!p.voice&&!rec&&!busy,recording:rec,busy,can_sample:hasProcessed,
        vinfo:`${Math.round(vi.seconds||0)} с речи · ${vi.source==='mic'?'запись':'из совещания'}`,
        fromMeeting:()=>this.openVoiceModal(p.name),record:()=>this.voiceRecord(p.name),vdel:()=>this.voiceDelete(vi.id,p.name)};});
    const notifs=(D.notifications||[]).map(n=>({title:n.title,text:n.text,channel:n.channel,time:n.time,dot:n.type==='over'?'var(--accent)':(n.type==='soon'||n.type==='today')?'var(--warn)':'var(--ink3)',fw:n.read?400:500,
      onClick:()=>{if(n.task_id!=null&&tasks.some(x=>x.id===n.task_id))this.setState({taskId:n.task_id});else if(n.meeting_id!=null)this.openProtocol(n.meeting_id);}}));
    const R=ST.rules||{},C=ST.channels||{};
    const rules=[['d3','За 3 дня до срока'],['d0','В день срока'],['daily','Ежедневно при просрочке'],['esc','Эскалация поручившему через 2 дня просрочки'],['extracts','Выдержки ответственным сразу после протокола']].map(([k,label])=>({label,...tog(!!R[k]),onClick:()=>this.saveSettings({rules:{...R,[k]:!R[k]}})}));
    const channels=[['inapp','В приложении'],['email','Email · локальный outbox'],['sed','Задача в СЭД · в разработке']].map(([k,label])=>({label,...tog(!!C[k]),onClick:()=>{if(k==='sed'){this.toast('СЭД: интеграция в разработке');return;}this.saveSettings({channels:{...C,[k]:!C[k]}});}}));
    const PV=ST.privacy||{};
    const privacy=[['anon','Анонимизация ФИО в экспорте по умолчанию','Замена ФИО на «Участник N» в PDF и DOCX']].map(([k,label,d])=>({label,d,...tog(!!PV[k]),onClick:()=>this.saveSettings({privacy:{...PV,[k]:!PV[k]}},!PV[k]?'Анонимизация включена':'Анонимизация выключена')}));
    const LI=s.llmInfo||ST.llm||{},LF=s.llmForm||{provider:LI.provider||'ollama',ollama_model:LI.ollama_model||'',openai_base_url:LI.openai_base_url||'https://api.openai.com/v1',openai_model:LI.openai_model||'',openai_key:''};
    const saved=ST.llm||LI,ext=saved.provider==='openai';
    const where=ext?'Текст уходит во внешний API.':'Обработка локальная.';
    const llmTabs=[['ollama','Локально · Ollama'],['openai','OpenAI API']].map(([k,label])=>({label,bg:LF.provider===k?'var(--surface)':'transparent',fg:LF.provider===k?'var(--ink)':'var(--ink3)',onClick:()=>this.setLlm({provider:k})}));
    const om=(LI.ollama_models&&LI.ollama_models.length?LI.ollama_models:[LF.ollama_model]).filter(Boolean);
    const llmV={isOllama:LF.provider!=='openai',isOpenai:LF.provider==='openai',
      badge:ext?`Сейчас: ${saved.openai_model} · внешний API`:`Сейчас: ${saved.ollama_model||'—'} · локально`,badgeBg:ext?'var(--warnSoft)':'var(--okSoft)',badgeFg:ext?'var(--warn)':'var(--ok)',
      ollamaUrl:LI.ollama_url||'http://localhost:11434',selKey:'om-'+LF.ollama_model+'-'+om.length,
      ollamaOpts:om.map(v=>({v,l:v,sel:v===LF.ollama_model})),onOllamaModel:e=>this.setLlm({ollama_model:e.target.value}),
      baseUrl:LF.openai_base_url,onBase:e=>this.setLlm({openai_base_url:e.target.value}),
      key:LF.openai_key,onKey:e=>this.setLlm({openai_key:e.target.value}),keyPh:LI.key_set?`ключ сохранён (${LI.key_hint}) — введите новый, чтобы заменить`:'sk-…',
      oaModel:LF.openai_model,onOaModel:e=>this.setLlm({openai_model:e.target.value}),oaOpts:s.llmModels||[],
      test:()=>this.testLlm(),save:()=>this.saveLlm(),
      msg:s.llmMsg?s.llmMsg.t:'',msgColor:s.llmMsg&&s.llmMsg.err?'var(--accent)':s.llmMsg&&s.llmMsg.ok?'var(--ok)':'var(--ink2)'};
    const extApi=ext?{label:'Разрешено: только текст',d:`Поручения и саммари — через ${saved.openai_model} (${(saved.openai_base_url||'').replace(/^https?:\/\//,'')})`,color:'var(--warn)'}
      :{label:'Запрещено',d:'LLM работает локально (Ollama), аудио и текст не покидают сервер',color:'var(--ink2)'};
    const SU=s.setup||{components:[],ollama:{models:[],suggest:[],pull:{}},llm:{}},WS=s.wstep||0,PL=(SU.ollama&&SU.ollama.pull)||{};
    const olInstalled=(SU.ollama&&SU.ollama.models)||[];
    const olNames=[...new Set([...olInstalled,...((SU.ollama&&SU.ollama.suggest)||[]).map(x=>x.model)])];
    const VD=s.vmDet,VS=s.vmSel,vdur=(VD&&VD.duration_s)||1,pct=t=>Math.max(0,Math.min(100,t/vdur*100));
    const vLab=VD&&VD._lab,vSp=VD&&(VD.speakers||[]).find(sp=>sp.label===vLab),vColor=vSp?col(vSp.hue):'var(--accent)';
    const selDur=VS?VS[1]-VS[0]:0;
    const vmV={open:!!s.vm,name:s.vm?s.vm.name:'',loading:!!s.vm&&!VD,ready:!!VD,close:()=>this.closeVm(),
      meetings:((D.meetings||[]).filter(m=>m.status==='done'||m.status==='review')).map(m=>({v:String(m.id),l:`${m.title} · ${m.date_label} · ${m.dur_label}`,sel:!!s.vm&&m.id===s.vm.mid})),
      selKey:'vm-'+(s.vm?s.vm.mid:''),onMeeting:e=>this.loadVm(Number(e.target.value)),
      blocks:(VD&&VD.segments||[]).map(g=>({l:pct(g.start),w:Math.max(0.15,pct(g.end)-pct(g.start)),top:g.speaker===vLab?8:20,bg:g.speaker===vLab?vColor:'var(--line)'})),
      down:e=>this.vmDown(e),hasSel:!!VS,selL:VS?pct(VS[0]):0,selW:VS?pct(VS[1])-pct(VS[0]):0,
      playL:pct(s.vmCur||0),playOp:s.vmPlaying?1:0,durL:secToStr(Math.round(vdur)),
      color:vColor,spkName:vSp?vSp.name:'',spkLabel:vSp?`${vSp.name} — по диаризации`:'участник не найден в этом совещании — выделите вручную',
      play:()=>this.vmPlay(),playIcon:s.vmPlaying?'❚❚':'▶',btnOp:VS?1:0.4,
      selLabel:VS?`Выделено ${secToStr(Math.round(VS[0]))} – ${secToStr(Math.round(VS[1]))} · ${selDur.toFixed(1).replace('.',',')} с`:'Ничего не выделено',
      hint:!VS?'Протяните мышью по шкале или выберите реплику ниже':selDur<5?'Слишком коротко: нужно не меньше 5 секунд речи':selDur>60?'Длинный фрагмент: убедитесь, что в нём говорит только этот участник':'Прослушайте фрагмент и сохраните профиль',
      hintColor:VS&&selDur>=5&&selDur<=60?'var(--ok)':VS?'var(--warn)':'var(--ink3)',
      preview:VS&&VD?(VD.segments||[]).filter(g=>g.end>VS[0]&&g.start<VS[1]).slice(0,4).map(g=>({name:g.name,x:g.x.length>160?g.x.slice(0,160)+'…':g.x,c:col(g.hue)})):[],
      segs:(VD&&VD.segments||[]).filter(g=>g.speaker===vLab).map(g=>({t:`${g.t.slice(3)} · ${Math.round(g.end-g.start)} с`,x:g.x,bg:VS&&Math.abs(VS[0]-g.start)<0.01?'var(--soft)':'transparent',pick:()=>this.setState({vmSel:[g.start,g.end]})})),
      save:()=>this.vmSave(),saveLabel:s.vmSaving?'Сохраняю…':'Сохранить профиль',saveOp:VS&&selDur>=5&&!s.vmSaving?1:0.4};
    vmV.hasPreview=vmV.preview.length>0;vmV.hasSegs=vmV.segs.length>0;
    const INTG=(ST.integrations||[]);
    const intg={none:INTG.length===0,add:()=>this.openIntegration(null),items:INTG.map(r=>({...r,
      dot:!r.last?'var(--line)':r.last.ok?'var(--ok)':'var(--accent)',
      lastText:!r.last?'Ещё не отправлялось':(r.last.ok?`Последняя отправка: HTTP ${r.last.status} · ${String(r.last.created).slice(11,16)}`:`Ошибка: ${r.last.status?'HTTP '+r.last.status:'нет соединения'} · ${String(r.last.created).slice(11,16)}`),
      lastColor:!r.last?'var(--ink3)':r.last.ok?'var(--ok)':'var(--accent)',
      test:()=>this.testIntegration(r),edit:()=>this.openIntegration(r),del:()=>this.deleteIntegration(r)}))};
    const IF=s.im||{},IR=s.imRes;
    const PHS=['title','owner','due','deadline_raw','priority','direction','status','issued_by','quote','timecode','meeting_title','meeting_date','co_owners','num'];
    const im={open:!!s.im,title:IF.id?`Интеграция · ${IF.name||''}`:'Новая интеграция',f:IF,close:()=>this.setState({im:null}),
      on:{name:e=>this.setIm({name:e.target.value}),url:e=>this.setIm({url:e.target.value}),method:e=>this.setIm({method:e.target.value}),auth:e=>this.setIm({auth:e.target.value}),
        header_name:e=>this.setIm({header_name:e.target.value}),token:e=>this.setIm({token:e.target.value}),template:e=>this.setIm({template:e.target.value}),auto:()=>this.setIm({auto:!IF.auto})},
      kMethod:'m-'+IF.method,kAuth:'a-'+IF.auth,methods:['POST','PUT','PATCH'].map(v=>({v,sel:v===IF.method})),
      auths:[['none','Без авторизации'],['bearer','Bearer-токен'],['header','Свой заголовок']].map(([v,l])=>({v,l,sel:v===IF.auth})),
      needToken:IF.auth&&IF.auth!=='none',needHeader:IF.auth==='header',tokCols:IF.auth==='header'?'minmax(0,1fr) minmax(0,1fr)':'minmax(0,1fr)',
      tokPh:IF.token_set?`сохранён (${IF.token_hint}) — введите новый, чтобы заменить`:'токен',
      fmts:[['standard','Стандартный JSON'],['template','Свой шаблон']].map(([k,label])=>({label,bg:IF.fmt===k?'var(--surface)':'transparent',fg:IF.fmt===k?'var(--ink)':'var(--ink3)',onClick:()=>this.setIm({fmt:k})})),
      isStd:IF.fmt!=='template',isTpl:IF.fmt==='template',
      stdExample:'{"event": "task", "source": "AI Hatshy",\n "task": {"title", "owner", "co_owners", "due", "deadline_raw",\n          "priority", "direction", "status", "quote", "timecode"},\n "meeting": {"id", "title", "date"}}',
      phs:PHS.map(k=>({l:`{{${k}}}`,ins:()=>this.setIm({template:(IF.template||'')+`{{${k}}}`})})),
      example:()=>this.setIm({fmt:'template',template:'{"chat_id": "123456789", "text": "Поручение: {{title}}\\nОтветственный: {{owner}}\\nСрок: {{due}} ({{deadline_raw}})\\nСовещание: {{meeting_title}}"}'}),
      autoBg:IF.auto?'var(--ink)':'var(--line)',autoJc:IF.auto?'flex-end':'flex-start',
      hasRes:!!IR,resBg:IR&&IR.ok?'var(--okSoft)':'var(--accentSoft)',resColor:IR&&IR.ok?'var(--ok)':'var(--accent)',
      resTitle:IR?(IR.ok?`Подключение работает · HTTP ${IR.status}`:`Ошибка · ${IR.status?'HTTP '+IR.status:'нет соединения'}`):'',
      resBody:IR?String(IR.response||'').slice(0,300):'',
      test:()=>this.imTest(),testLabel:s.imBusy?'Проверяю…':'Проверить подключение',save:()=>this.imSave()};
    const curTask=task;
    const pickId=s.sendPick&&INTG.some(r=>r.id===s.sendPick)?s.sendPick:(INTG[0]&&INTG[0].id);
    const pickI=INTG.find(r=>r.id===pickId);
    const sendTo={many:INTG.length>1,key:'st-'+pickId,opts:INTG.map(r=>({v:String(r.id),l:r.name,sel:r.id===pickId})),onPick:e=>this.setState({sendPick:Number(e.target.value)}),
      label:!INTG.length?'Добавить интеграцию':s.sendBusy?'Отправляю…':INTG.length>1?'Отправить':`Отправить в «${pickI.name}»`,
      title:INTG.length?'Отправить поручение во внешнюю систему':'Настроить подключение к СЭД, трекеру или боту',op:s.sendBusy?0.6:1,
      go:()=>{if(!INTG.length){this.setState({taskId:null,screen:'settings'});this.openIntegration(null);return;}if(curTask&&pickI)this.sendTask(curTask,pickI);}};
    const aiMid=this.aiCtx(),aiMeet=aiMid&&((D.meetings||[]).find(m=>m.id===aiMid)||{});
    const AT=AI_T[lang]||AI_T.ru;
    const ai={T:AT,fab:!s.aiOpen,open:!!s.aiOpen,toggle:()=>this.setState({aiOpen:!s.aiOpen}),clear:()=>this.setState({aiMsgs:[]}),ref:this.aiRef||(this.aiRef=React.createRef()),
      ctxLabel:aiMid?AT.ctxM((aiMeet&&aiMeet.title)||''):AT.ctxAll,ctxBg:aiMid?'var(--warnSoft)':'var(--soft)',ctxFg:aiMid?'var(--ink)':'var(--ink2)',
      canSwitch:s.screen==='protocol'&&!!s.meetingId,switchLabel:s.aiAll?AT.toMeet:AT.toAll,switchCtx:()=>this.setState({aiAll:!s.aiAll}),
      empty:s.aiMsgs.length===0,hello:aiMid?AT.helloM:AT.helloAll,
      sugg:(aiMid?AT.suggM:AT.suggAll).map(t=>({t,ask:()=>this.aiAsk(t)})),
      msgs:s.aiMsgs.map(m=>({isUser:m.role==='user',isAi:m.role!=='user',text:m.text,color:m.err?'var(--accent)':'var(--ink)',
        refs:(m.refs||[]).map(r=>({title:r.title,meta:[fmtD(parse(r.date)||new Date()),r.t?tcShort(r.t):'',r.label].filter(Boolean).join(' · '),go:()=>this.aiGo(r)}))})),
      busy:s.aiBusy,draft:s.aiDraft,onDraft:e=>this.setState({aiDraft:e.target.value}),
      onKey:e=>{if(e.key==='Enter'&&!e.shiftKey){e.preventDefault();this.aiAsk(this.state.aiDraft);}},
      send:()=>this.aiAsk(s.aiDraft),sendOp:s.aiDraft.trim()&&!s.aiBusy?1:0.4};
    const mcp={cmd:(ST.mcp&&ST.mcp.cmd)||'claude mcp add ai-hatshy -- <путь к проекту>/scripts/mcp.sh',tools:(ST.mcp&&ST.mcp.tools)||[],
      copy:()=>{try{navigator.clipboard.writeText((ST.mcp&&ST.mcp.cmd)||'');this.toast('Команда скопирована');}catch(e){this.toast('Скопируйте команду вручную');}}};
    const STAB=['ai','int','mcp','priv','sys'].includes(s.setTab)?s.setTab:'ai';
    const LLMs=ST.llm||{},nInt=(ST.integrations||[]).length;
    const setNav=[['ai','ИИ и модели',LLMs.provider==='openai'?`${LLMs.openai_model||'OpenAI'} · внешний API`:`${LLMs.ollama_model||'Ollama'} · локально`],
      ['int','Интеграции',nInt?`${nInt} ${pl(nInt,['подключение','подключения','подключений'])}`:'нет подключений'],
      ['mcp','MCP для ИИ-агентов','stdio · только localhost'],
      ['priv','Приватность',LLMs.provider==='openai'?'внешние API: только текст':'всё обрабатывается локально'],
      ['sys','Система','On-premise · версия 0.1.0']].map(([k,label,hint])=>({label,hint,bg:STAB===k?'var(--soft)':'transparent',bar:STAB===k?'var(--ink)':'transparent',fw:STAB===k?600:500,
        onClick:()=>{lsSet('hatshy.setTab',k);this.setState({setTab:k});}}));
    const setIs={ai:STAB==='ai',int:STAB==='int',mcp:STAB==='mcp',priv:STAB==='priv',sys:STAB==='sys'};
    const D0=s.dlg;
    const dlgV={open:!!D0,title:D0?D0.title:'',text:D0?D0.text||'':'',hasInput:!!(D0&&D0.hasInput),value:D0?D0.value:'',okLabel:D0?D0.okLabel||'OK':'',
      okBg:D0&&D0.danger?'var(--accent)':'var(--inv)',okFg:D0&&D0.danger?'#fff':'var(--invInk)',
      onInput:e=>{const v=e.target.value;this.setState(st=>({dlg:{...st.dlg,value:v}}));},
      onKey:e=>{if(e.key==='Enter'){const d=this.state.dlg;this.setState({dlg:null});if(d&&d.onOk)d.onOk(d.value);}},
      cancel:()=>this.setState({dlg:null}),ok:()=>{const d=this.state.dlg;this.setState({dlg:null});if(d&&d.onOk)d.onOk(d.value);}};
    const wzV={open:!!s.wz,n:WS+1,s0:WS===0,s1:WS===1,s2:WS===2,s3:WS===3,canBack:WS>0,
      dots:[0,1,2,3].map(i=>({bg:i<=WS?'var(--inv)':'var(--soft)'})),disk:SU.disk_free_gb==null?'—':SU.disk_free_gb,
      features:[{t:'Распознавание RU · KZ · шала-казахский',d:'GigaAM-Multilingual на процессоре, теги языка у каждой реплики',c:'var(--accent)'},
        {t:'Кто говорит и кому поручено',d:'Диаризация по голосу, имена по обращениям, поручения с ответственным и сроком',c:'var(--warn)'},
        {t:'Закрытый контур',d:'Аудио и текст не покидают сервер; облачный ИИ — только если вы включите его сами',c:'var(--ok)'}],
      comps:(SU.components||[]).map(c=>({...c,ok:c.installed,busy:!c.installed&&c.state==='downloading',canGet:!c.installed&&c.state!=='downloading',err:!!c.error&&!c.installed,
        size:c.size_mb>=100?`${(c.size_mb/1000).toFixed(1).replace('.',',')} ГБ`:`${c.size_mb} МБ`,get:()=>this.setupAct('/api/setup/download',{id:c.id})})),
      needModels:(SU.components||[]).some(c=>!c.installed&&c.state!=='downloading'),getAll:()=>this.setupAct('/api/setup/download',{id:'all'}),
      olStatus:SU.ollama&&SU.ollama.running?`Ollama запущена · установлено моделей: ${olInstalled.length}. Выберите модель:`:'Ollama не запущена. Установите с ollama.com и запустите, либо выберите OpenAI API.',
      olColor:SU.ollama&&SU.ollama.running?'var(--ink2)':'var(--accent)',
      olModels:olNames.map(name=>{const sg=((SU.ollama&&SU.ollama.suggest)||[]).find(x=>x.model===name)||{};const ok=olInstalled.includes(name);const busy=PL.state==='downloading'&&PL.model===name;
        return {name,note:sg.note?`${sg.note} · ${String(sg.size_gb).replace('.',',')} ГБ`:'установлена локально',ok,busy,pct:busy?PL.pct||0:0,canPull:!ok&&!busy&&!!(SU.ollama&&SU.ollama.running),size:sg.size_gb?`${String(sg.size_gb).replace('.',',')} ГБ`:'',
          border:LF.ollama_model===name&&LF.provider!=='openai'?'var(--ink)':'var(--line)',pick:()=>{if(ok)this.setLlm({provider:'ollama',ollama_model:name});},
          pull:e=>{e.stopPropagation();this.setupAct('/api/setup/ollama_pull',{model:name});}};}),
      pullErr:PL.state==='error',pullError:PL.error||'',
      doneTitle:SU.ready?'Всё готово к работе':'Почти готово',
      checks:[{t:'Модели распознавания и диаризации',v:SU.models_ready?'✓ установлены':'не установлены',c:SU.models_ready?'var(--ok)':'var(--accent)'},
        {t:'ИИ для поручений',v:SU.llm_ready?(SU.llm&&SU.llm.provider==='openai'?`✓ ${SU.llm.openai_model} (OpenAI API)`:`✓ ${SU.llm&&SU.llm.ollama_model} (локально)`):'не настроен',c:SU.llm_ready?'var(--ok)':'var(--accent)'},
        {t:'Обработка данных',v:SU.llm&&SU.llm.provider==='openai'?'текст — во внешний API':'полностью локально',c:SU.llm&&SU.llm.provider==='openai'?'var(--warn)':'var(--ok)'}],
      nextLabel:WS===3?'Начать работу':'Далее',next:()=>this.wizNext(),back:()=>this.setState({wstep:Math.max(0,WS-1)}),
      skip:()=>{this.setupAct('/api/setup/complete',{done:true});this.setState({wz:false});},openIt:()=>this.openWizard()};
    const integrations=[
      {k:'Звук Zoom · Teams · Google Meet',d:'Через системное аудиоустройство (BlackHole), без бота',btn:'Доступно',on:true},
      {k:'Email-рассылка выдержек',d:'Письма пишутся в локальный outbox (data/outbox)',btn:'Подключено',on:true},
      {k:'Telegram-бот',d:'Напоминания исполнителям',btn:'В разработке',on:false},
      {k:'СЭД',d:'Выгрузка поручений как задач',btn:'В разработке',on:false}
    ].map(r=>({...r,bg:'var(--soft)',fg:r.on?'var(--ink2)':'var(--ink3)',onClick:()=>this.toast(r.on?`${r.k}: работает локально`:`${r.k}: интеграция в разработке`)}));
    // новое совещание
    const newTabs=[['conf','Звук конференции'],['mic','Запись в зале'],['file','Загрузить файл']].map(([k,label])=>({label,bg:s.newTab===k?'var(--surface)':'transparent',fg:s.newTab===k?'var(--ink)':'var(--ink3)',onClick:()=>this.setState(st=>({newTab:k,deviceId:k==='file'?st.deviceId:this.pickDevice(st.devices,k,k===st.newTab?st.deviceId:'')}))}));
    const devOpts=s.devices.length?s.devices.map(d=>({v:d.id,l:d.label})):[{v:'',l:'Устройство по умолчанию'}];
    const curDev=s.devices.find(d=>d.id===s.deviceId);
    let startLabel,startAction,startOpacity=1;
    if(s.newTab==='conf'){startLabel='Начать запись звука';startAction=()=>this.startRec('conf');}
    else if(s.newTab==='mic'){startLabel='Начать запись';startAction=()=>this.startRec('mic');}
    else{startLabel=s.uploading?`Загрузка ${s.upload}%…`:s.file?'Обработать запись':'Выберите файл';startOpacity=s.file&&!s.uploading?1:0.4;startAction=()=>this.uploadFile();}
    const f=s.file;
    // экспорт
    const fmts=[['pdf','PDF','Для печати и подписи'],['docx','DOCX','Для редактирования']].map(([k,label,d])=>({label,d,border:s.fmt===k?'var(--ink)':'var(--line)',onClick:()=>this.setState({fmt:k})}));
    const sections=[['summary','Краткое содержание и решения'],['tasks','Таблица поручений'],['transcript','Полная стенограмма с таймкодами'],['people','Список участников'],['sign','Поля для подписей']].map(([k,label])=>{const on=s.secs[k];return {label,mark:on?'✓':'',bg:on?'var(--inv)':'transparent',border:on?'var(--inv)':'var(--line)',onClick:()=>this.setState(st=>({secs:{...st.secs,[k]:!st.secs[k]}}))};});
    const anonRow={mark:s.anon?'✓':'',bg:s.anon?'var(--inv)':'transparent',border:s.anon?'var(--inv)':'var(--line)',onClick:()=>this.setState({anon:!s.anon})};
    const anonMap={};let anonN=0;const anonName=n=>{if(!s.anon||!n)return n;if(!anonMap[n])anonMap[n]=`Участник ${++anonN}`;return anonMap[n];};
    spk.forEach(p=>anonName(p.name));
    const pv={num:s.meetingId==null?'—':s.meetingId,title:mBase.title||'—',date:mdt?`${pad(mdt.getDate())}.${pad(mdt.getMonth()+1)}.${mdt.getFullYear()}`:'—',
      summary:s.secs.summary,tasks:s.secs.tasks,transcript:s.secs.transcript,people:s.secs.people,sign:s.secs.sign,
      rows:mtasks.slice(0,3).map((k,i)=>({n:i+1,title:k.title,owner:s.anon?anonName(k.owner):k.ownerShort,due:k.dueDate?`${pad(k.dueDate.getDate())}.${pad(k.dueDate.getMonth()+1)}`:'—'}))};
    return {
      theme,t,nav,settingsNav,langs,me,roleLabel:ROLE_LABEL[role]||'Секретарь',canRecord:role!=='executor',
      // ext: выбран внешний OpenAI-совместимый API, текст встреч уходит с сервера
      contourTitle:ext?'Подключён внешний API':'Закрытый контур',contourDot:s.apiErr?'var(--accent)':ext?'var(--warn)':'var(--ok)',contourText:MOCK?'Демо-данные (mock) · без сервера':s.apiErr?'Нет связи с локальным сервером':ext?'Аудио остаётся на сервере, текст уходит во внешний API':'Аудио и текст не покидают сервер',
      hasApiErr:!!s.apiErr&&!MOCK,apiErr:s.apiErr,
      toggleTheme:()=>{const v=theme==='dark'?'light':'dark';lsSet('hatshy.theme',v);this.setState({theme:v});},
      cycleRole:()=>{const r=['secretary','head','executor'];const v=r[(r.indexOf(role)+1)%3];lsSet('hatshy.role',v);this.setState({role:v});},
      openNew:()=>this.openNew(),closeModal:()=>{if(!s.uploading)this.setState({modal:null});},
      isMeetings:s.screen==='meetings',isLive:s.screen==='live',isProcessing:s.screen==='processing',isProtocol:s.screen==='protocol',isTasks:s.screen==='tasks',isPeople:s.screen==='people',isNotif:s.screen==='notif',isSettings:s.screen==='settings',
      goMeetings:()=>{clearInterval(this.pp);this.go('meetings');},goLive:()=>this.go('live'),
      pulseDot,wave,timer:secToStr(s.sec),platform,liveTitle:s.liveTitle,liveDevice:s.liveDevice,showLiveMini:s.live&&s.screen!=='live',showLiveBanner:s.live&&s.screen==='meetings',
      liveState:s.stopping?'завершаем…':s.paused?'Пауза':`запись идёт · фрагменты каждые 4 с`,pauseLabel:s.paused?'Продолжить':'Пауза',
      togglePause:()=>this.togglePause(),stopLive:()=>this.stopLive(),stopLabel:s.stopping?'Отправляем последний фрагмент…':'Завершить и сформировать протокол',stopOpacity:s.stopping?0.6:1,
      consentDot:!s.liveNotify?'var(--ink3)':s.livePlayed?'var(--ok)':'var(--warn)',showNotice:s.liveNotify&&!s.livePlayed,noticeText:NOTICE,
      consentText:s.liveNotify&&!s.livePlayed?'Прочитайте участникам вслух:':s.liveNotify?'Участники уведомлены: прозвучало предупреждение о записи и ИИ-транскрибации (RU/KZ). '+where:'Уведомление участников о записи отключено. '+where,
      liveNotify:s.liveNotify&&s.livePlayed,liveSegs,listening:s.live&&!s.paused,trRef:this.trRef,hasLiveErr:!!s.liveErr,liveErr:s.liveErr,liveCount:s.liveSegs.length,liveSent:`${(s.liveSent/1048576).toFixed(1)} МБ`,
      procSteps,procPct,procLabel,procTitle:s.procTitle,hasProcErr:pErr,procErr:P.error||'неизвестная ошибка',procRunning:!pErr,
      deleteProc:()=>this.deleteMeeting(s.procId,s.procTitle),
      q:s.q,onQ:e=>this.setState({q:e.target.value}),mfilters,meetings,mSub,noMeetings:meetings.length===0,noMeetingsText:allM.length?'Ничего не найдено.':(s.data?'Совещаний пока нет — нажмите «Новое совещание», чтобы записать или загрузить аудио.':'Загрузка…'),
      meeting,ptabs,isSummary:s.tab==='summary',isReport:s.tab==='report',rep,isTranscript:s.tab==='transcript',topics,noTopics:!!det&&topics.length===0,speakers,segs,noSegs:segs.length===0,noSegsText:det?'Транскрипт пуст.':'Загрузка…',
      sumShort:det?(sum.short||'Саммари не сформировано.'):'Загрузка…',decisions,noDecisions:!!det&&decisions.length===0,numbers,hasNumbers:numbers.length>0,
      mtasks,mtaskCount:mtasks.length,noMtasks:!!det&&mtasks.length===0,
      confirmAllLabel:allConf?'Все подтверждены':'Подтвердить все',confirmAll:()=>{if(!allConf)this.confirmAll();},
      togglePlay:()=>this.togglePlay(),playIcon:s.playing?'❚❚':'▶',playPct:aDur?Math.min(100,s.acur/aDur*100):0,playTime:secToStr(s.acur),playDur:secToStr(aDur),
      onBar:e=>{const r=e.currentTarget.getBoundingClientRect();if(aDur&&r.width)this.seekTo((e.clientX-r.left)/r.width*aDur,false);},
      sendExtracts:()=>this.sendExtracts(),openExport:()=>this.setState({modal:'export',anon:!!PV.anon}),deleteMeeting:()=>this.deleteMeeting(s.meetingId,mBase.title),reprocessMeeting:()=>this.reprocessMeeting(s.meetingId,mBase.title),
      tasksTitle:role==='executor'?t.myTasks:t.tasks,todayLabel:fmtG(TODAY),views,isBoard:s.taskView==='board',isList:s.taskView==='list',stats,columns,flatTasks,noFlat:flatTasks.length===0,isDash:s.taskView==='dash',fsel,tq:s.tq,onTq:e=>this.setState({tq:e.target.value}),hasFilters:activeN>0,activeN,resetFilters:()=>this.setState({tq:'',tf:{dir:'all',owner:'all',prio:'all',due:'all',m:'all'}}),disc,statusBar,days,load,loadTop,loadNote,dirStats,overdueList,overN,noOverdue:overN===0,
      hasTask:!!task,task:task||{history:[]},statusOpts,closeTask:()=>this.setState({taskId:null}),
      openFragment:()=>{if(task)this.openProtocol(task.meeting_id,'transcript',task.seg_idx);},
      remindNow:()=>{if(task)this.remind(task);},sendSed:()=>this.toast('СЭД: интеграция в разработке'),
      people,voiceLeft:s.voiceLeft,noPeople:people.length===0,
      notifs,noNotifs:notifs.length===0,rules,channels,markRead:()=>this.markRead(),dateType:'date',demoDate:s.demoDate,onDemoDate:e=>this.setState({demoDate:e.target.value}),runDemo:()=>this.runDemo(),
      infra:ST.infra||[],models:ST.models||[],privacy,integrations,llm:llmV,llmTabs,extApi,wz:wzV,dlg:dlgV,vm:vmV,intg,im,sendTo,ai,mcp,setNav,setIs,setGoNotif:()=>this.go('notif'),
      isNew:s.modal==='new',newTabs,tabConf:s.newTab==='conf',tabMic:s.newTab==='mic',tabFile:s.newTab==='file',tabRec:s.newTab!=='file',
      mtitle:s.mtitle,onTitle:e=>this.setState({mtitle:e.target.value}),titlePh:s.newTab==='conf'?'Например: Онлайн-планёрка по бюджету':s.newTab==='mic'?'Например: Штаб по отопительному сезону':'По умолчанию — имя файла',
      mpart:s.mpart,onPart:e=>this.setState({mpart:e.target.value}),
      devOpts,deviceId:s.deviceId,onDevice:e=>this.setState({deviceId:e.target.value}),deviceLabel:curDev?curDev.label:'Устройство по умолчанию',needDevAccess:!s.devices.some(d=>d.named),askDevices:()=>this.loadDevices(true),
      fileRef:this.fileRef,onFile:e=>{this.setFile(e.target.files&&e.target.files[0]);e.target.value='';},pickFile:()=>{if(this.fileRef.current)this.fileRef.current.click();},
      onDragOver:e=>{e.preventDefault();if(!s.dragOver)this.setState({dragOver:true});},onDragLeave:()=>this.setState({dragOver:false}),onDrop:e=>{e.preventDefault();this.setFile(e.dataTransfer&&e.dataTransfer.files&&e.dataTransfer.files[0]);},dropBorder:s.dragOver?'var(--ink)':'var(--line)',
      noFile:!f,hasFile:!!f,fileName:f?f.name:'',fileSize:f?(f.size>=1048576?`${(f.size/1048576).toFixed(1)} МБ`:`${Math.max(1,Math.round(f.size/1024))} КБ`):'',upload:s.upload,canChangeFile:!s.uploading,clearFile:()=>this.setState({file:null,upload:0}),
      notifyBg:tog(s.notify).bg,notifyJc:tog(s.notify).jc,toggleNotify:()=>this.setState({notify:!s.notify}),
      notifyHint:s.newTab==='file'?'Отметка о согласии участников сохраняется в протоколе':ST.consent_audio?'Перед записью прозвучит предупреждение на русском и казахском':'После старта на экране появится текст уведомления — прочитайте его участникам',
      startLabel,startAction,startOpacity,
      isExport:s.modal==='export',fmts,sections,anonRow,pv,exportName:`protocol_${s.meetingId}.${s.fmt}`,doExport:()=>this.doExport(),
      hasToast:!!s.toast,toast:s.toast
    };
  }
  render(){return h(App,{v:this.view()});}
}
