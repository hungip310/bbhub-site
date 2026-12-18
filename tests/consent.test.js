const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');

const script=fs.readFileSync('app.js','utf8');
const KEY='bbhub_cookie_consent';

function site(storage){
  const nodes=new Map();
  function node(selector){
    if(!nodes.has(selector))nodes.set(selector,{
      hidden:true,checked:false,textContent:'',classList:{add(){},toggle(){}},
      setAttribute(){},addEventListener(){}
    });
    return nodes.get(selector);
  }
  const handlers={};
  const translations={
    'meta.title':'BBHub','meta.desc':'description',
    'storage.lang':'language write failed','storage.cookie':'cookie write failed; old choice may return',
    'storage.cookieRead':'cookie read failed'
  };
  const window={
    I18N:{'zh-Hant':translations},scrollTo(){},
    addEventListener(name,fn){handlers[name]=fn}
  };
  const document={
    querySelector:node,querySelectorAll(){return []},
    getElementById(){return null},documentElement:{classList:{add(){}}}
  };
  const context={
    window,document,localStorage:storage,navigator:{language:'zh-Hant'},
    location:{hash:''},history:{replaceState(){}},
    I18N:window.I18N,POLICY:{'zh-Hant':'policy'},TERMS:{'zh-Hant':'terms'},
    console:{warn(){},error(message,error){throw error||new Error(message)}}
  };
  vm.runInNewContext(script,context);
  return {node,handlers};
}

function storage(){
  const values=new Map();
  return {
    values,denyRead:false,denyWrite:false,denyRemove:false,
    getItem(key){if(this.denyRead)throw Error('read denied');return values.get(key)||null},
    setItem(key,value){if(this.denyWrite)throw Error('write denied');values.set(key,value)},
    removeItem(key){if(this.denyRemove)throw Error('remove denied');values.delete(key)}
  };
}

test('accept, reject and custom choices persist and can be changed',()=>{
  const store=storage();
  let page=site(store);
  assert.equal(page.node('#cookie-banner').hidden,false);
  page.node('#ck-accept').onclick();
  page=site(store);
  assert.equal(page.node('#cookie-banner').hidden,true);
  page.node('#open-cookie').onclick({preventDefault(){}});
  assert.equal(page.node('#ck-perf').checked,true);
  page.node('#ck-reject').onclick();
  page=site(store);
  page.node('#open-cookie').onclick({preventDefault(){}});
  assert.equal(page.node('#ck-perf').checked,false);
  page.node('#ck-func').checked=true;
  page.node('#ck-save').onclick();
  page=site(store);
  assert.equal(page.node('#cookie-banner').hidden,true);
  page.node('#open-cookie').onclick({preventDefault(){}});
  assert.deepEqual(['#ck-perf','#ck-func','#ck-tgt'].map(id=>page.node(id).checked),[false,true,false]);
});

test('legacy, malformed and incomplete preferences do not count as a choice',()=>{
  for(const raw of ['{','null','{}',JSON.stringify({necessary:true,perf:true,func:true,tgt:true}),JSON.stringify({version:1,necessary:true,perf:'true',func:false,tgt:false})]){
    const store=storage();
    store.values.set(KEY,raw);
    const page=site(store);
    assert.equal(page.node('#cookie-banner').hidden,false,raw);
    page.node('#ck-settings').onclick();
    assert.equal(page.node('#ck-perf').checked,false,raw);
  }
});

test('read failures show the banner and a persistent warning',()=>{
  const store=storage();
  store.denyRead=true;
  const page=site(store);
  assert.equal(page.node('#cookie-banner').hidden,false);
  assert.match(page.node('#storage-notice').textContent,/read failed/);
  page.node('#ck-reject').onclick();
  assert.match(page.node('#storage-notice').textContent,/read failed/);
});

test('failed withdrawal attempts to erase stale choices and warns when it cannot',()=>{
  const store=storage();
  let page=site(store);
  page.node('#ck-accept').onclick();
  store.denyWrite=true;
  page.node('#ck-reject').onclick();
  assert.match(page.node('#storage-notice').textContent,/old choice may return/);
  assert.equal(store.values.has(KEY),false);
  assert.equal(site(store).node('#cookie-banner').hidden,false);

  store.denyWrite=false;
  page=site(store);
  page.node('#ck-accept').onclick();
  store.denyWrite=true;
  store.denyRemove=true;
  page.node('#ck-reject').onclick();
  assert.match(page.node('#storage-notice').textContent,/old choice may return/);
  page.node('#open-cookie').onclick({preventDefault(){}});
  assert.equal(page.node('#ck-perf').checked,false);
  page=site(store);
  page.node('#open-cookie').onclick({preventDefault(){}});
  assert.equal(page.node('#ck-perf').checked,true);
});

test('another tab changing or clearing the choice updates the visible preferences',()=>{
  const store=storage(),first=site(store),second=site(store);
  first.node('#ck-accept').onclick();
  second.handlers.storage({key:KEY});
  assert.equal(second.node('#cookie-banner').hidden,true);
  second.node('#open-cookie').onclick({preventDefault(){}});
  assert.equal(second.node('#ck-perf').checked,true);
  first.node('#ck-reject').onclick();
  second.handlers.storage({key:KEY});
  assert.equal(second.node('#ck-perf').checked,false);
  store.removeItem(KEY);
  second.handlers.storage({key:null});
  assert.equal(second.node('#cookie-banner').hidden,false);
});
