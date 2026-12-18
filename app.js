(function(){
  var LANGS=['zh-Hant','zh-Hans','en'];
  var $=function(s){return document.querySelector(s)};
  var $$=function(s){return document.querySelectorAll(s)};
  var lang='zh-Hant', failures={lang:false,cookie:false,cookieRead:false};

  function readStorage(key){
    try{return localStorage.getItem(key)}
    catch(e){console.warn('Unable to read browser storage:',key,e);return null}
  }
  function writeStorage(key,value){
    try{localStorage.setItem(key,value);return true}
    catch(e){console.warn('Unable to write browser storage:',key,e);return false}
  }
  function notice(){
    var messages=[];
    var d=window.I18N&&I18N[lang];
    if(failures.lang)messages.push(d?d['storage.lang']:'無法儲存語言選擇；重新載入後可能需要重新選擇。');
    if(failures.cookie)messages.push(d?d['storage.cookie']:'無法儲存 Cookies 選擇；重新載入後可能出現先前選擇。');
    if(failures.cookieRead)messages.push(d?d['storage.cookieRead']:'無法讀取已儲存的 Cookies 選擇；請重新選擇。');
    var el=$('#storage-notice');
    el.textContent=messages.join(' ');
    el.hidden=messages.length===0;
  }
  function setLang(l,save){
    var d=I18N[l];
    if(!d||!POLICY[l]||!TERMS[l])throw new Error('Missing translation: '+l);
    lang=l;
    document.documentElement.lang=l;
    document.title=d['meta.title'];
    $('meta[name=description]').setAttribute('content',d['meta.desc']);
    $$('[data-i18n]').forEach(function(e){e.textContent=d[e.dataset.i18n]});
    $$('[data-i18n-html]').forEach(function(e){e.innerHTML=d[e.dataset.i18nHtml]});
    $('#policy').innerHTML=POLICY[l];
    $('#terms-body').innerHTML=TERMS[l];
    $$('#lang button').forEach(function(b){b.classList.toggle('on',b.dataset.lang===l)});
    if(save)failures.lang=!writeStorage('bbhub_lang',l);
    notice();
  }

  try{
    var stored=readStorage('bbhub_lang');
    if(LANGS.indexOf(stored)>=0)lang=stored;
    else{
      var n=(navigator.language||'').toLowerCase();
      lang=n.indexOf('zh')===0?(/hans|cn|sg/.test(n)?'zh-Hans':'zh-Hant'):(n?'en':'zh-Hant');
    }
    setLang(lang,false);
    $$('#lang button').forEach(function(b){b.addEventListener('click',function(){
      try{setLang(b.dataset.lang,true)}catch(e){console.error('Language change failed:',e)}
    })});
    $('#lang').classList.add('ready');
  }catch(e){console.error('Language initialization failed:',e)}

  try{
    var pages=$$('.page'),links=$$('#nav a');
    function show(){
      var id=location.hash.slice(1);
      if(id==='ai'){
        id='erp';
        try{history.replaceState(null,'','#erp')}catch(e){console.warn('Unable to update legacy link:',e)}
      }
      var el=document.getElementById(id);
      if(!el||!el.classList.contains('page'))id='home';
      pages.forEach(function(p){p.classList.toggle('active',p.id===id)});
      links.forEach(function(a){a.classList.toggle('on',a.getAttribute('href')==='#'+id)});
      window.scrollTo(0,0);
    }
    window.addEventListener('hashchange',show);
    show();
    document.documentElement.classList.add('enhanced');
  }catch(e){console.error('Navigation initialization failed:',e)}

  try{
    var KEY='bbhub_cookie_consent',banner=$('#cookie-banner'),modal=$('#cookie-modal');
    var boxes={perf:$('#ck-perf'),func:$('#ck-func'),tgt:$('#ck-tgt')};
    var choice={necessary:true,perf:false,func:false,tgt:false};
    function parseChoice(raw){
      if(!raw)return null;
      try{
        var c=JSON.parse(raw);
        if(c&&c.version===1&&c.necessary===true&&
           typeof c.perf==='boolean'&&typeof c.func==='boolean'&&typeof c.tgt==='boolean'){
          return {necessary:true,perf:c.perf,func:c.func,tgt:c.tgt};
        }
        console.warn('Ignoring unsupported cookie preferences');
      }catch(e){console.warn('Invalid saved cookie preferences:',e)}
      return null;
    }
    function readChoice(){
      try{
        var raw=localStorage.getItem(KEY);
        failures.cookieRead=false;
        return parseChoice(raw);
      }catch(e){
        console.warn('Unable to read cookie preferences:',e);
        failures.cookieRead=true;
        return null;
      }
    }
    function save(c){
      choice=c;
      failures.cookie=!writeStorage(KEY,JSON.stringify({version:1,necessary:true,perf:c.perf,func:c.func,tgt:c.tgt}));
      if(failures.cookie){
        try{localStorage.removeItem(KEY)}
        catch(e){console.warn('Unable to remove previous cookie preferences:',e)}
      }else{
        readChoice();
      }
      notice();
      banner.hidden=true;
      modal.hidden=true;
    }
    function all(v){return {necessary:true,perf:v,func:v,tgt:v}}
    function openModal(){
      boxes.perf.checked=choice.perf;boxes.func.checked=choice.func;boxes.tgt.checked=choice.tgt;
      modal.hidden=false;
    }
    $('#ck-accept').onclick=$('#ck-acceptall2').onclick=function(){save(all(true))};
    $('#ck-reject').onclick=function(){save(all(false))};
    $('#ck-save').onclick=function(){save({necessary:true,perf:boxes.perf.checked,func:boxes.func.checked,tgt:boxes.tgt.checked})};
    $('#ck-settings').onclick=openModal;
    $('#ck-close').onclick=function(){modal.hidden=true};
    modal.addEventListener('click',function(e){if(e.target===modal)modal.hidden=true});
    $('#open-cookie').onclick=function(e){e.preventDefault();openModal()};
    $('#cookie-link').classList.add('ready');
    var saved=readChoice();
    if(saved)choice=saved;
    banner.hidden=!!saved;
    notice();
    window.addEventListener('storage',function(e){
      if(e.key!==KEY&&e.key!==null)return;
      var saved=readChoice();
      choice=saved||all(false);
      banner.hidden=!!saved;
      if(!modal.hidden)openModal();
      notice();
    });
  }catch(e){console.error('Cookie controls initialization failed:',e)}
})();
