/* Общие функции интерфейса. Обычные скрипты без сборки: React 18 (UMD) лежит в /static/vendor. */
const h=React.createElement,F=React.Fragment;

// 'font-size:14px;color:var(--ink)' → {fontSize:'14px',color:'var(--ink)'}
const cssCache=new Map();
function css(text){
  let style=cssCache.get(text);
  if(style)return style;
  style={};
  for(const rule of text.split(';')){
    const at=rule.indexOf(':');
    if(at<0)continue;
    const name=rule.slice(0,at).trim(),value=rule.slice(at+1).trim();
    if(name&&value)style[name.replace(/-([a-z])/g,(_,c)=>c.toUpperCase())]=value;
  }
  if(cssCache.size>3000)cssCache.clear();  // строки с числами (плеер, шкалы) не должны копиться бесконечно
  cssCache.set(text,style);
  return style;
}

// значение <select> из списка вариантов вида {v,l,sel}
const picked=options=>{const o=options.find(x=>x.sel);return o?o.v:'';};

const mount=Root=>ReactDOM.createRoot(document.getElementById('root')).render(h(Root));
