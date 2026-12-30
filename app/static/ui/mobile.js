/* Мобильная версия (/m). ?mock=1 — демо на фикстурах /static/mock/. */
const MONTHS=['янв','фев','мар','апр','мая','июн','июл','авг','сен','окт','ноя','дек'];
const MONTHS_G=['января','февраля','марта','апреля','мая','июня','июля','августа','сентября','октября','ноября','декабря'];
const WDAYS=['Воскресенье','Понедельник','Вторник','Среда','Четверг','Пятница','Суббота'];
const MOCK=new URLSearchParams(location.search).get('mock')==='1';
const pad=n=>String(n).padStart(2,'0');
const parse=s=>{const [y,m,d]=String(s).slice(0,10).split('-').map(Number);return new Date(y,m-1,d);};
const isoOf=d=>`${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`;
const plural=n=>{const a=n%10,b=n%100;if(a===1&&b!==11)return 'день';if(a>=2&&a<=4&&(b<12||b>14))return 'дня';return 'дней';};
const mmss=s=>`${pad(Math.floor(s/60))}:${pad(s%60)}`;
const hueCol=h=>`oklch(0.6 0.12 ${h==null?250:h})`;
const initials=n=>{const p=String(n||'').trim().split(/\s+/).filter(Boolean);if(!p.length)return '?';return (p.length>1?p[0][0]+p[1][0]:p[0][0]).toUpperCase();};
const durFmt=(s,lbl)=>{if(s==null||isNaN(s))return lbl||'';const m=Math.round(s/60);if(m<1)return `${Math.round(s)} с`;if(m<60)return `${m} мин`;return `${Math.floor(m/60)} ч ${m%60} мин`;};
const LS={get(k){try{return localStorage.getItem(k);}catch(e){return null;}},set(k,v){try{localStorage.setItem(k,v);}catch(e){}}};
async function api(method,url,body){
  const o={method,headers:{}};
  if(body instanceof FormData)o.body=body;else if(body!==undefined){o.headers['Content-Type']='application/json';o.body=JSON.stringify(body);}
  const r=await fetch(url,o);
  if(!r.ok)throw new Error(method+' '+url+' -> '+r.status);
  const ct=r.headers.get('content-type')||'';
  return ct.includes('json')?r.json():r.text();
}
function pickMime(){
  if(!window.MediaRecorder||!MediaRecorder.isTypeSupported)return '';
  for(const m of ['audio/webm;codecs=opus','audio/webm','audio/mp4','audio/ogg;codecs=opus'])if(MediaRecorder.isTypeSupported(m))return m;
  return '';
}
const MOCK_SEGS=[
 {l:'RU+KZ',x:'Коллеги, начинаем. Бүгін жылу беру маусымына дайындықты қарастырамыз.'},
 {l:'RU+KZ',x:'Котельные дайын, но по двум районам ещё идёт опрессовка.'},
 {l:'RU',x:'Ержан, завершите опрессовку до 1 октября и доложите.',task:'Сапаров Е. · до 1 окт'},
 {l:'RU',x:'Финансирование на ремонт сетей выделено полностью.'},
 {l:'KZ',x:'Динара, есепті жұмаға дейін дайындаңыз.',task:'Ахметова Д. · до 25 сен'}
];
// Текст уведомления о записи: показывается, если своего файла /static/consent.mp3 нет
const NOTICE='«Назар аударыңыздар! Кеңес жазылып, жасанды интеллект арқылы мәтінге айналдырылады. Внимание! Совещание записывается и расшифровывается с помощью ИИ.»';
const EMPTY={today:null,meetings:[],tasks:[],notifications:[],settings:{}};

class HatshyMobile extends React.Component {
  state={screen:'home',prev:'tasks',data:null,taskId:null,f:'work',toast:null,theme:LS.get('hx-theme'),
    live:false,starting:false,played:false,paused:false,sec:0,liveTitle:'',segs:[],now:new Date()};
  componentDidMount(){
    this.applyTheme(this.state.theme||this.props.theme||'light');
    this.load();
    if(!MOCK)this.poll=setInterval(()=>this.load(),5000);
    this.iv=setInterval(()=>{const s=this.state;const patch={now:new Date()};if(s.live&&!s.paused)patch.sec=s.sec+1;this.setState(patch);},1000);
    this.onUnload=e=>{if(this.state.live){e.preventDefault();e.returnValue='';}};
    window.addEventListener('beforeunload',this.onUnload);
  }
  componentWillUnmount(){clearInterval(this.poll);clearInterval(this.iv);clearInterval(this.mockIv);clearTimeout(this.tt);window.removeEventListener('beforeunload',this.onUnload);}
  applyTheme(t){try{document.documentElement.setAttribute('data-theme',t);const m=document.querySelector('meta[name=theme-color]');if(m)m.setAttribute('content',t==='dark'?'#16181b':'#fbfbfc');}catch(e){}}
  toast(m){this.setState({toast:m});clearTimeout(this.tt);this.tt=setTimeout(()=>this.setState({toast:null}),2600);}
  async load(){
    try{
      let d;
      if(MOCK){
        if(this.state.data)return;
        try{d=await api('GET','/static/mock/state.json');}catch(e){d=await api('GET','/static/mock/state_m.json');}
      }else d=await api('GET','/api/state');
      if(!d||typeof d!=='object')throw new Error('bad state');
      if(this.offline){this.offline=false;}
      this.setState({data:{...EMPTY,...d}});
    }catch(e){
      console.warn('[mobile] state load failed',e);
      if(!this.offline){this.offline=true;this.toast('Нет связи с сервером — показываю последние данные');}
    }
  }
  todayDate(){const d=this.state.data;const t=(d&&(d.today||(d.settings&&d.settings.today)))||isoOf(new Date());return parse(t);}
  patchTask(id,patch){this.setState(s=>({data:{...s.data,tasks:(s.data.tasks||[]).map(x=>x.id===id?{...x,...patch}:x)}}));}
  go(patch){const top=()=>{try{const el=document.querySelector('.hx-scroll');if(el)el.scrollTop=0;}catch(e){}};this.setState(patch,top);}
  openTask(id,from){this.go({screen:'task',taskId:id,prev:from||'tasks'});}
  dec(t,T,from){
    const done=t.status==='done',d=t.due?parse(t.due):null,diff=d?Math.round((d-T)/864e5):null;
    const over=!done&&d!==null&&diff<0,key=done?'done':over?'overdue':'work';
    const S={work:['В работе','var(--soft)','var(--ink)'],overdue:['Просрочено','var(--accentSoft)','var(--accent)'],done:['Выполнено','var(--okSoft)','var(--ok)']}[key];
    const rel=d===null?'':diff<0?`просрочено на ${-diff} ${plural(-diff)}`:diff===0?'сегодня':`через ${diff} ${plural(diff)}`;
    const dueDetail=done?'Выполнено':rel;
    const owner=t.owner_short||t.owner||'Не назначен';
    return {...t,key,diff,owner,
      ownerFull:[t.owner||'Не назначен'].concat(t.co_owners||[]).join(', '),
      ini:t.ini||initials(t.owner),color:hueCol(t.hue),meeting:t.meeting_title||'',
      meetingLine:[t.meeting_title,t.meeting_date?(()=>{const md=parse(t.meeting_date);return `${md.getDate()} ${MONTHS[md.getMonth()]}`;})():''].filter(Boolean).join(' · ')||'—',
      curator:t.issued_by||'—',dir:t.direction||'Другое',isHigh:t.priority==='high',
      hasQuote:!!t.quote,t:t.t||'',
      dueFmt:d?`${d.getDate()} ${MONTHS[d.getMonth()]}`:(t.deadline_raw||'без срока'),
      dueSep:dueDetail?' · ':'',dueDetail,
      dueLabel:done?'Выполнено':d===null?(t.deadline_raw||'без срока'):rel,
      dueColor:done?'var(--ok)':over?'var(--accent)':(d!==null&&diff<=3)?'var(--warn)':'var(--ink2)',
      sLabel:S[0],sBg:S[1],sFg:S[2],onClick:()=>this.openTask(t.id,from)};
  }
  async toggleDone(){
    const id=this.state.taskId,t=((this.state.data||EMPTY).tasks||[]).find(x=>x.id===id);if(!t)return;
    const status=t.status==='done'?'work':'done',old=t.status;
    this.patchTask(id,{status});
    this.toast(status==='done'?'Поручение отмечено выполненным':'Поручение возвращено в работу');
    if(MOCK)return;
    try{const r=await api('PATCH',`/api/tasks/${id}`,{status});if(r&&typeof r==='object'&&r.id!=null)this.patchTask(id,r);}
    catch(e){console.warn(e);this.patchTask(id,{status:old});this.toast('Не удалось сохранить изменение');}
  }
  liveTitleFor(){const T=this.todayDate(),n=new Date();return `Совещание ${pad(T.getDate())}.${pad(T.getMonth()+1)}.${T.getFullYear()}, ${pad(n.getHours())}:${pad(n.getMinutes())}`;}
  async consent(){
    if(!((this.state.data||EMPTY).settings||{}).consent_audio)return false;
    try{await new Audio('/static/consent.mp3').play();return true;}catch(e){return false;}
  }
  async startLive(){
    const s=this.state;
    if(s.live||s.starting){this.setState({screen:'live'});return;}
    const title=this.liveTitleFor();
    this.setState({starting:true,screen:'live',segs:[],sec:0,paused:false,liveTitle:title});
    if(MOCK){this.beginMock();return;}
    let stream;
    try{
      if(!navigator.mediaDevices||!navigator.mediaDevices.getUserMedia)throw new Error('insecure');
      stream=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true}});
    }catch(e){
      console.warn('[mobile] mic',e);
      this.setState({starting:false,screen:'home'});
      this.toast(e&&e.message==='insecure'?'Микрофон доступен только по HTTPS или localhost':'Нет доступа к микрофону');
      return;
    }
    let id;
    try{const r=await api('POST','/api/live/start',{title,notify:true,source:'mic'});id=r&&r.id;if(id==null)throw new Error('no id');}
    catch(e){
      console.warn('[mobile] live/start',e);stream.getTracks().forEach(t=>t.stop());
      this.setState({starting:false,screen:'home'});this.toast('Не удалось начать запись: сервер недоступен');return;
    }
    this.stream=stream;this.liveId=id;this.q=Promise.resolve();this.chunkN=0;this.chunkErr=false;
    const mime=pickMime();this.ext=mime.includes('mp4')?'mp4':mime.includes('ogg')?'ogg':'webm';
    let rec;
    try{rec=new MediaRecorder(stream,mime?{mimeType:mime}:undefined);}
    catch(e){console.warn(e);stream.getTracks().forEach(t=>t.stop());this.setState({starting:false,screen:'home'});this.toast('Браузер не поддерживает запись звука');return;}
    rec.ondataavailable=e=>{if(e.data&&e.data.size)this.enqueue(e.data);};
    this.rec=rec;
    const played=await this.consent();
    rec.start(4000);
    this.setState({starting:false,live:true,played});
    this.toast(played?'Участники уведомлены о записи':'Прочитайте участникам уведомление о записи');
  }
  enqueue(blob){
    const id=this.liveId,n=++this.chunkN,ext=this.ext;
    this.q=this.q.then(async()=>{
      for(let attempt=0;attempt<3;attempt++){
        try{
          const fd=new FormData();fd.append('chunk',blob,`chunk_${String(n).padStart(4,'0')}.${ext}`);
          const r=await api('POST',`/api/live/${id}/chunk`,fd);
          const segs=(r&&r.segments)||[];
          if(segs.length&&this.liveId===id)this.setState(s=>({segs:s.segs.concat(segs)}));
          return;
        }catch(e){console.warn('[mobile] chunk',n,e);await new Promise(r=>setTimeout(r,800));}
      }
      if(!this.chunkErr){this.chunkErr=true;this.toast('Часть записи не отправлена — проверьте связь');}
    });
  }
  beginMock(){
    this.setState({starting:false,live:true,played:false});this.toast('Прочитайте участникам уведомление о записи');
    let i=0;clearInterval(this.mockIv);
    this.mockIv=setInterval(()=>{
      if(!this.state.live){clearInterval(this.mockIv);return;}
      if(this.state.paused)return;
      if(i>=MOCK_SEGS.length){clearInterval(this.mockIv);return;}
      const x=MOCK_SEGS[i++];this.setState(s=>({segs:s.segs.concat([{...x,t:'00:'+mmss(s.sec)}])}));
    },4000);
  }
  togglePause(){
    const s=this.state;if(!s.live)return;
    const rec=this.rec;
    try{if(rec){if(s.paused&&rec.state==='paused')rec.resume();else if(!s.paused&&rec.state==='recording')rec.pause();}}catch(e){console.warn(e);}
    this.setState({paused:!s.paused});
  }
  async stopLive(){
    const s=this.state;
    if(!s.live){this.setState({screen:'home',starting:false});return;}
    const title=s.liveTitle,sec=s.sec;
    this.setState({live:false,paused:false,screen:'home',segs:[]});
    this.toast('Протокол формируется… Пришлём уведомление');
    if(MOCK){
      clearInterval(this.mockIv);
      const T=this.todayDate();
      this.setState(st=>({data:{...st.data,meetings:[{id:Date.now(),title,date:isoOf(T),date_label:`${T.getDate()} ${MONTHS[T.getMonth()]}`,duration_s:sec,source:'mic',source_label:'Микрофон',status:'processing',step:0,pct:5,step_label:'Сохранение и декодирование аудио',tasks_count:0}].concat(st.data.meetings||[])}}));
      return;
    }
    const id=this.liveId,rec=this.rec;this.rec=null;
    if(rec&&rec.state!=='inactive'){
      await new Promise(res=>{rec.addEventListener('stop',()=>res(),{once:true});try{rec.stop();}catch(e){res();}setTimeout(res,3000);});
    }
    if(this.stream){this.stream.getTracks().forEach(t=>t.stop());this.stream=null;}
    try{await this.q;}catch(e){}
    this.liveId=null;
    try{await api('POST',`/api/live/${id}/stop`);}catch(e){console.warn(e);this.toast('Не удалось завершить запись на сервере');}
    this.load();
  }
  segEl(x,i){
    const E=React.createElement;
    return E('div',{key:'seg'+i,style:{padding:'12px 14px',borderRadius:14,background:'var(--surface)',border:'1px solid var(--line)',display:'flex',flexDirection:'column',gap:4,animation:'hin .4s ease'}},
      E('div',{style:{display:'flex',alignItems:'center',gap:8,fontSize:12}},
        E('span',{style:{width:8,height:8,borderRadius:'50%',background:x.hue!=null?hueCol(x.hue):'var(--accent)'}}),
        E('span',{style:{fontWeight:500}},x.name||'Речь'),
        E('span',{style:{fontFamily:"'IBM Plex Mono',monospace",color:'var(--ink3)'}},[x.t,x.l].filter(Boolean).join(' · '))),
      E('div',{style:{fontSize:14,textWrap:'pretty'}},x.x||''),
      x.task?E('div',{style:{alignSelf:'flex-start',padding:'3px 8px',borderRadius:6,background:'var(--warnSoft)',fontSize:12}},'Поручение · '+x.task):null);
  }
  // всё, что нужно экранам: значения и обработчики
  view(){
    const s=this.state,theme=s.theme||this.props.theme||'light';
    const D=s.data||EMPTY,T=this.todayDate(),todayIso=isoOf(T);
    const from=s.screen==='task'?s.prev:s.screen;
    const tasks=(D.tasks||[]).map(t=>this.dec(t,T,from==='task'?'tasks':from));
    const cnt=k=>tasks.filter(t=>t.key===k).length;
    const task=tasks.find(t=>t.id===s.taskId)||{};
    const byDue=(a,b)=>(a.due||'9999')<(b.due||'9999')?-1:(a.due||'9999')>(b.due||'9999')?1:0;
    const pulseDot=React.createElement('span',{style:{width:10,height:10,borderRadius:'50%',background:'var(--accent)',flexShrink:0,display:'inline-block',animation:s.paused||!s.live?'none':'hpulse 1.4s infinite'}});
    const wave=React.createElement('div',{style:{display:'flex',alignItems:'center',gap:4,height:40}},Array.from({length:22},(_,i)=>React.createElement('span',{key:i,style:{width:3,height:40,borderRadius:2,background:'var(--accent)',transform:'scaleY(.25)',animation:s.paused||!s.live?'none':`hwave ${0.7+(i*37%9)/10}s ${(i*13%7)/10}s infinite ease-in-out`}})));
    const tab=k=>s.screen===k||(k==='tasks'&&s.screen==='task'&&s.prev==='tasks')||(k==='notif'&&s.screen==='task'&&s.prev==='notif')||(k==='home'&&s.screen==='task'&&s.prev==='home')?'var(--ink)':'var(--ink3)';
    const settings=D.settings||{};
    const name=settings.user_name||settings.name||'Секретарь';
    const hr=s.now.getHours();
    const greet=hr<5?'Доброй ночи':hr<12?'Доброе утро':hr<18?'Добрый день':'Добрый вечер';
    const urgent=tasks.filter(t=>t.key==='overdue'||(t.key==='work'&&t.diff!==null&&t.diff<=4)).sort((a,b)=>a.diff-b.diff).slice(0,3);
    const meetings=(D.meetings||[]).slice().sort((a,b)=>(b.date||'').localeCompare(a.date||'')||(b.id>a.id?1:-1)).slice(0,5).map(m=>{
      const proc=m.status==='processing'||m.status==='queued',err=m.status==='error';
      const md=m.date?parse(m.date):null;
      const dl=m.date===todayIso?'Сегодня':(m.date_label||(md?`${md.getDate()} ${MONTHS[md.getMonth()]}`:''));
      const meta=proc?[dl,m.step_label||(m.status==='queued'?'В очереди':'Обработка')].filter(Boolean).join(' · '):err?[dl,'Ошибка обработки'].filter(Boolean).join(' · '):[dl,durFmt(m.duration_s,m.dur_label),m.source_label].filter(Boolean).join(' · ');
      const right=proc?`${Math.round(m.pct||0)}%`:err?'ошибка':`${m.tasks_count||0} поруч.`;
      return {title:m.title||'Совещание',meta,right,rightColor:proc?'var(--warn)':err?'var(--accent)':'var(--ink3)'};
    });
    const listed=tasks.filter(t=>t.key===s.f).sort(byDue);
    const notifs=(D.notifications||[]).slice().sort((a,b)=>String(b.created||'').localeCompare(String(a.created||''))||(b.id-a.id)).map(n=>{
      const cd=n.created?String(n.created).slice(0,10):'';
      const when=cd&&cd!==todayIso&&/^\d{1,2}:\d{2}$/.test(String(n.time||''))?`${parse(cd).getDate()} ${MONTHS[parse(cd).getMonth()]} · ${n.time||''}`:(n.time||'');
      return {...n,when,dot:n.type==='over'?'var(--accent)':(n.type==='soon'||n.type==='today')?'var(--warn)':'var(--ink3)',
        onClick:()=>{if(n.task_id!=null&&tasks.some(t=>t.id===n.task_id))this.openTask(n.task_id,'notif');}};
    });
    const unread=(D.notifications||[]).filter(n=>!n.read).length;
    const fLabels={work:'В работе',overdue:'Просрочено',done:'Выполнено'};
    return {
      theme,toggleTheme:()=>{const t=theme==='dark'?'light':'dark';LS.set('hx-theme',t);this.applyTheme(t);this.setState({theme:t});},
      clock:`${s.now.getHours()}:${pad(s.now.getMinutes())}`,
      avatar:initials(name),greeting:`${greet}, ${name}`,dateLine:`${WDAYS[T.getDay()]}, ${T.getDate()} ${MONTHS_G[T.getMonth()]}`,
      mockNote:MOCK?' · демо-данные (mock=1)':'',
      isHome:s.screen==='home',isLive:s.screen==='live',isTasks:s.screen==='tasks',isTask:s.screen==='task',isNotif:s.screen==='notif',showTabs:s.screen!=='live',
      homeFg:tab('home'),tasksFg:tab('tasks'),notifFg:tab('notif'),hasUnread:unread>0,
      goHome:()=>this.go({screen:'home'}),goTasks:()=>this.go({screen:'tasks'}),goNotif:()=>this.go({screen:'notif'}),goLive:()=>this.go({screen:'live'}),
      backFromTask:()=>this.go({screen:s.prev||'tasks'}),backLabel:s.prev==='notif'?'← Уведомления':s.prev==='home'?'← Главная':'← Поручения',
      startLive:()=>this.startLive(),recLabel:s.live?'Открыть запись':'Начать запись',recRadius:s.live?'4px':'50%',
      togglePause:()=>this.togglePause(),pauseLabel:s.paused?'Продолжить':'Пауза',
      stopLive:()=>this.stopLive(),
      live:s.live||s.starting,pillLabel:s.starting?'Подключение…':s.paused?'Запись на паузе':'Идёт запись',timer:mmss(s.sec),pulseDot,wave,
      liveTitle:s.starting?'Подключение микрофона…':(s.liveTitle||'Совещание'),
      readAloud:s.live&&!s.played,consentLine:!s.live?'':s.played?'Участники уведомлены о записи · '+((settings.llm||{}).provider==='openai'?'текст уходит во внешний API':'обработка локальная'):'Прочитайте участникам вслух: '+NOTICE,
      noSegs:s.segs.length===0,noSegsText:s.starting?'Ожидаем доступ к микрофону…':'Говорите — расшифровка появится через несколько секунд',
      liveList:s.segs.map((x,i)=>this.segEl(x,i)).reverse(),
      stats:[['overdue','Просрочено','var(--accent)'],['work','В работе','var(--ink)'],['done','Выполнено','var(--ok)']].map(([k,label,color])=>({n:cnt(k),label,color,onClick:()=>this.go({screen:'tasks',f:k})})),
      urgent,noUrgent:urgent.length===0,noUrgentText:s.data?'Срочных поручений нет':'Загрузка…',
      meetings,noMeetings:!!s.data&&meetings.length===0,
      filters:[['work','В работе'],['overdue','Просрочено'],['done','Выполнено']].map(([k,label])=>({label,bg:s.f===k?'var(--surface)':'transparent',fg:s.f===k?'var(--ink)':'var(--ink3)',onClick:()=>this.setState({f:k})})),
      tasks:listed,noTasks:listed.length===0,noTasksText:`Нет поручений в статусе «${fLabels[s.f]}»`,task,
      doneLabel:task.status==='done'?'Вернуть в работу':'Отметить выполненным',
      toggleDone:()=>this.toggleDone(),
      notifs,noNotifs:notifs.length===0,
      hasToast:!!s.toast,toast:s.toast||''
    };
  }
  render(){return h(App,{v:this.view()});}
}

// Главная
function HomeScreen({v}){
  return h('div',{style:css('padding:12px 20px 24px;display:flex;flex-direction:column;gap:20px')},
      h('div',{style:css('display:flex;justify-content:space-between;align-items:center')},
        h('div',{style:css('display:flex;align-items:center;gap:8px')},
          h('div',{style:css('width:24px;height:24px;border-radius:7px;background:var(--inv);display:flex;align-items:center;justify-content:center')},
            h('div',{style:css('width:7px;height:7px;border-radius:50%;background:var(--accent)')})),
          h('span',{style:css('font-weight:600')},'AI Hatshy')),
        h('button',{onClick:v.toggleTheme,title:'Сменить тему',style:css('width:36px;height:36px;border-radius:50%;border:none;background:var(--inv);color:var(--invInk);font-size:12px;font-weight:500')},
          v.avatar)),
      h('div',null,
        h('div',{style:css('font-size:26px;font-weight:600;letter-spacing:-0.02em')},v.greeting),
        h('div',{style:css('color:var(--ink2)')},v.dateLine)),
      v.live?h('button',{onClick:v.goLive,style:css('display:flex;align-items:center;gap:12px;padding:14px 16px;border-radius:16px;border:none;background:var(--accentSoft);color:var(--ink);text-align:left')},
          v.pulseDot,
          h('span',{style:css('flex:1;font-weight:500')},v.pillLabel),
          h('span',{style:css("font-family:'IBM Plex Mono',monospace")},v.timer)):null,
      h('div',{style:css('display:grid;grid-template-columns:1fr 1fr 1fr;gap:8px')},
        v.stats.map((st,i)=>h('button',{key:i,onClick:st.onClick,style:css('padding:14px 12px;border-radius:14px;border:1px solid var(--line);background:var(--surface);color:var(--ink);text-align:left;display:flex;flex-direction:column;gap:2px')},
          h('span',{style:css(`font-size:24px;font-weight:600;color:${st.color}`)},st.n),
          h('span',{style:css('font-size:12px;color:var(--ink2)')},st.label)))),
      h('div',{style:css('display:flex;flex-direction:column;gap:10px')},
        h('div',{style:css('font-size:13px;color:var(--ink3);text-transform:uppercase;letter-spacing:0.06em')},'Требуют внимания'),
        v.urgent.map((k,i)=>h('button',{key:i,onClick:k.onClick,style:css('padding:14px 16px;border-radius:14px;border:1px solid var(--line);background:var(--surface);color:var(--ink);text-align:left;display:flex;flex-direction:column;gap:6px')},
          h('span',{style:css('font-weight:500;text-wrap:pretty')},k.title),
          h('span',{style:css('display:flex;justify-content:space-between;gap:10px;width:100%;font-size:13px')},
            h('span',{style:css('color:var(--ink2)')},k.owner),
            h('span',{style:css(`color:${k.dueColor};text-align:right`)},k.dueLabel)))),
        v.noUrgent?h('div',{style:css('font-size:14px;color:var(--ink3)')},v.noUrgentText):null),
      h('div',{style:css('display:flex;flex-direction:column;gap:10px')},
        h('div',{style:css('font-size:13px;color:var(--ink3);text-transform:uppercase;letter-spacing:0.06em')},'Последние совещания'),
        v.meetings.map((m,i)=>h('div',{key:i,style:css('padding:12px 0;border-bottom:1px solid var(--line);display:flex;justify-content:space-between;gap:12px')},
          h('div',null,h('div',{style:css('font-weight:500')},m.title),h('div',{style:css('font-size:13px;color:var(--ink2)')},m.meta)),
          h('span',{style:css(`font-size:13px;color:${m.rightColor};white-space:nowrap`)},m.right))),
        v.noMeetings?h('div',{style:css('font-size:14px;color:var(--ink3)')},'Совещаний пока нет — нажмите красную кнопку, чтобы начать запись'):null));
}

// Идёт запись
function LiveScreen({v}){
  return h('div',{style:css('padding:12px 20px 24px;display:flex;flex-direction:column;gap:16px;flex:1')},
      h('button',{onClick:v.goHome,style:css('align-self:flex-start;border:none;background:none;padding:0;color:var(--ink2);font-size:14px')},
        '← Назад'),
      h('div',{style:css('display:flex;flex-direction:column;align-items:center;gap:12px;padding:12px 0')},
        h('div',{style:css('display:flex;align-items:center;gap:8px;font-size:13px;color:var(--ink2);text-align:center')},v.pulseDot,v.liveTitle),
        h('div',{style:css("font-family:'IBM Plex Mono',monospace;font-size:48px;font-weight:500")},v.timer),
        v.wave,
        h('div',{style:css(v.readAloud?'font-size:15px;font-weight:500;color:var(--ink);text-align:center;text-wrap:pretty':'font-size:12px;color:var(--ink3);text-align:center')},v.consentLine)),
      h('div',{style:css('flex:1;display:flex;flex-direction:column;gap:10px')},
        v.noSegs?h('div',{style:css('font-size:13px;color:var(--ink3);text-align:center;padding:8px 0')},v.noSegsText):null,
        v.liveList),
      h('div',{style:css('display:flex;gap:10px')},
        h('button',{onClick:v.togglePause,style:css('flex:1;height:52px;border-radius:14px;border:1px solid var(--line);background:var(--surface);color:var(--ink);font-weight:500;font-size:15px')},
          v.pauseLabel),
        h('button',{onClick:v.stopLive,style:css('flex:1.4;height:52px;border-radius:14px;border:none;background:var(--accent);color:#fff;font-weight:500;font-size:15px')},
          'Завершить')));
}

// Поручения
function TasksScreen({v}){
  return h('div',{style:css('padding:12px 20px 24px;display:flex;flex-direction:column;gap:16px')},
      h('div',{style:css('font-size:26px;font-weight:600;letter-spacing:-0.02em')},'Поручения'),
      h('div',{style:css('display:flex;padding:3px;border-radius:12px;background:var(--soft);gap:2px')},
        v.filters.map((f,i)=>h('button',{key:i,onClick:f.onClick,style:css(`flex:1;height:36px;border:none;border-radius:9px;background:${f.bg};color:${f.fg};font-size:13px;font-weight:500`)},
          f.label))),
      v.tasks.map((k,i)=>h('button',{key:i,onClick:k.onClick,style:css('padding:14px 16px;border-radius:14px;border:1px solid var(--line);background:var(--surface);color:var(--ink);text-align:left;display:flex;flex-direction:column;gap:8px')},
        h('span',{style:css('font-weight:500;text-wrap:pretty')},k.title),
        h('span',{style:css('display:flex;justify-content:space-between;gap:10px;width:100%;font-size:13px;align-items:center')},
          h('span',{style:css('display:flex;align-items:center;gap:6px;color:var(--ink2)')},
            h('span',{style:css(`width:22px;height:22px;flex-shrink:0;border-radius:50%;background:${k.color};color:#fff;font-size:9px;display:flex;align-items:center;justify-content:center`)},
              k.ini),
            k.owner),
          h('span',{style:css(`color:${k.dueColor};text-align:right`)},k.dueLabel)))),
      v.noTasks?h('div',{style:css('font-size:14px;color:var(--ink3);text-align:center;padding:24px 0')},v.noTasksText):null);
}

// Поручение
function TaskScreen({v}){
  return h('div',{style:css('padding:12px 20px 24px;display:flex;flex-direction:column;gap:18px')},
      h('button',{onClick:v.backFromTask,style:css('align-self:flex-start;border:none;background:none;padding:0;color:var(--ink2);font-size:14px')},
        v.backLabel),
      h('div',{style:css('display:flex;gap:6px;font-size:12px;flex-wrap:wrap')},
        h('span',{style:css(`padding:3px 8px;border-radius:5px;background:${v.task.sBg};color:${v.task.sFg};font-weight:500`)},v.task.sLabel),
        h('span',{style:css('padding:3px 8px;border-radius:5px;background:var(--soft);color:var(--ink2)')},v.task.dir),
        v.task.isHigh?h('span',{style:css('padding:3px 8px;border-radius:5px;background:var(--warnSoft);color:var(--ink)')},'Высокий приоритет'):null),
      h('div',{style:css('font-size:22px;font-weight:600;letter-spacing:-0.01em;text-wrap:pretty')},v.task.title),
      h('div',{style:css('display:flex;flex-direction:column;border-top:1px solid var(--line)')},
        h('div',{style:css('display:flex;justify-content:space-between;gap:16px;padding:12px 0;border-bottom:1px solid var(--line)')},
          h('span',{style:css('color:var(--ink2)')},'Ответственный'),
          h('span',{style:css('text-align:right')},v.task.ownerFull)),
        h('div',{style:css('display:flex;justify-content:space-between;gap:16px;padding:12px 0;border-bottom:1px solid var(--line)')},
          h('span',{style:css('color:var(--ink2)')},'Срок'),
          h('span',{style:css('text-align:right')},v.task.dueFmt,v.task.dueSep,h('span',{style:css(`color:${v.task.dueColor}`)},v.task.dueDetail))),
        h('div',{style:css('display:flex;justify-content:space-between;gap:16px;padding:12px 0;border-bottom:1px solid var(--line)')},
          h('span',{style:css('color:var(--ink2)')},'Куратор'),
          h('span',{style:css('text-align:right')},v.task.curator)),
        h('div',{style:css('display:flex;justify-content:space-between;gap:16px;padding:12px 0;border-bottom:1px solid var(--line)')},
          h('span',{style:css('color:var(--ink2)')},'Совещание'),
          h('span',{style:css('text-align:right')},v.task.meetingLine))),
      v.task.hasQuote?h('div',{style:css('padding:14px 16px;border-radius:14px;background:var(--soft);display:flex;flex-direction:column;gap:6px')},
          h('span',{style:css("font-size:12px;color:var(--ink3);font-family:'IBM Plex Mono',monospace")},v.task.t,' · ',v.task.meeting),
          h('span',{style:css('text-wrap:pretty')},'«',v.task.quote,'»')):null,
      h('button',{onClick:v.toggleDone,style:css('height:52px;border-radius:14px;border:none;background:var(--inv);color:var(--invInk);font-weight:500;font-size:15px')},
        v.doneLabel));
}

// Уведомления и правила напоминаний
function NotificationsScreen({v}){
  return h('div',{style:css('padding:12px 20px 24px;display:flex;flex-direction:column;gap:6px')},
      h('div',{style:css('font-size:26px;font-weight:600;letter-spacing:-0.02em;margin-bottom:10px')},'Уведомления'),
      v.notifs.map((n,i)=>h('button',{key:i,onClick:n.onClick,style:css('display:grid;grid-template-columns:10px minmax(0,1fr);gap:12px;padding:14px 0;border:none;border-bottom:1px solid var(--line);background:none;color:var(--ink);text-align:left')},
        h('span',{style:css(`width:8px;height:8px;margin-top:7px;border-radius:50%;background:${n.dot}`)}),
        h('span',{style:css('display:flex;flex-direction:column;gap:2px')},
          h('span',{style:css('font-weight:500;text-wrap:pretty')},n.title),
          h('span',{style:css('font-size:13px;color:var(--ink2)')},n.text),
          h('span',{style:css('font-size:12px;color:var(--ink3)')},n.when)))),
      v.noNotifs?h('div',{style:css('font-size:14px;color:var(--ink3);padding:12px 0')},'Уведомлений пока нет'):null);
}

// Нижняя панель
function TabBar({v}){
  return h('div',{className:'hx-tabs',style:css('height:84px;flex-shrink:0;border-top:1px solid var(--line);background:var(--surface);display:grid;grid-template-columns:1fr 1fr 76px 1fr 1fr;align-items:start;padding:8px 8px 0')},
      h('button',{onClick:v.goHome,style:css(`height:48px;border:none;background:none;font-size:12px;font-weight:500;color:${v.homeFg}`)},'Главная'),
      h('button',{onClick:v.goTasks,style:css(`height:48px;border:none;background:none;font-size:12px;font-weight:500;color:${v.tasksFg}`)},
        'Поручения'),
      h('button',{onClick:v.startLive,'aria-label':v.recLabel,title:v.recLabel,style:css('width:60px;height:60px;margin:-18px auto 0;border-radius:50%;border:5px solid var(--surface);background:var(--accent);display:flex;align-items:center;justify-content:center')},
        h('span',{style:css(`width:18px;height:18px;border-radius:${v.recRadius};background:#fff`)})),
      h('button',{onClick:v.goNotif,style:css(`position:relative;height:48px;border:none;background:none;font-size:12px;font-weight:500;color:${v.notifFg}`)},
        'Уведомления',
        v.hasUnread?h('span',{style:css('position:absolute;top:9px;right:4px;width:7px;height:7px;border-radius:50%;background:var(--accent)')}):null),
      h('a',{href:'/',style:css('height:48px;display:flex;align-items:center;justify-content:center;font-size:12px;font-weight:500;color:var(--ink3)')},
        'Веб'));
}

// Каркас: боковое меню, верхняя панель, экраны и окна
function App({v}){
  return h('div',{className:'hx-desk','data-theme':v.theme,style:css("min-height:100vh;background:var(--desk);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:16px;padding:32px 16px;font-family:'IBM Plex Sans',system-ui,sans-serif;color:var(--ink)")},
      h('div',{className:'hx-frame',style:css('width:390px;height:844px;border-radius:48px;background:var(--bg);border:10px solid oklch(0.2 0.005 250);overflow:hidden;position:relative;display:flex;flex-direction:column;font-size:15px;line-height:1.45;box-shadow:0 20px 60px oklch(0.2 0.01 250 / 0.2)')},
        h('div',{className:'hx-status',style:css('height:44px;flex-shrink:0;display:flex;align-items:center;justify-content:space-between;padding:0 28px;font-size:14px;font-weight:600')},
          h('span',null,v.clock),
          h('span',{style:css('width:110px;height:28px;border-radius:14px;background:oklch(0.2 0.005 250)')}),
          h('span',{style:css('font-size:12px')},'100%')),
        h('div',{className:'hx-scroll',style:css('flex:1;overflow-y:auto;display:flex;flex-direction:column')},
          v.isHome?h(HomeScreen,{v}):null,
          v.isLive?h(LiveScreen,{v}):null,
          v.isTasks?h(TasksScreen,{v}):null,
          v.isTask?h(TaskScreen,{v}):null,
          v.isNotif?h(NotificationsScreen,{v}):null),
        v.showTabs?h(TabBar,{v}):null,
        v.hasToast?h('div',{style:css('position:absolute;left:20px;right:20px;bottom:100px;padding:12px 16px;border-radius:12px;background:var(--inv);color:var(--invInk);font-size:14px;animation:hin .25s ease;z-index:5;box-shadow:0 10px 30px oklch(0.2 0.01 250 / 0.3)')},
            v.toast):null),
      h('div',{className:'hx-hint',style:css('font-size:12px;color:var(--ink3)')},'Нажмите на аватар, чтобы сменить тему',v.mockNote));
}

mount(HatshyMobile);
