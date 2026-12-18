// Regenerate the no-JavaScript Traditional Chinese content after changing translations.
const fs=require('fs');
const vm=require('vm');
const context={window:{}};
vm.createContext(context);
for(const file of ['i18n.js','policy.js','terms.js']){
  vm.runInContext(fs.readFileSync(file,'utf8'),context,{filename:file});
}
const translations=context.window.I18N['zh-Hant'];
const original=fs.readFileSync('index.html','utf8');
const escapeText=value=>value.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
let result=original.replace(/(<([a-z][\w-]*)\b[^>]*\bdata-i18n(-html)?="([^"]+)"[^>]*>)[\s\S]*?(<\/\2>)/gi,
  (match,open,tag,html,key,close)=>{
    if(typeof translations[key]!=='string')throw new Error('Missing translation: '+key);
    return open+(html?translations[key]:escapeText(translations[key]))+close;
  });
for(const [id,value] of [['policy',context.window.POLICY['zh-Hant']],['terms-body',context.window.TERMS['zh-Hant']]]){
  const expression=new RegExp('(<article\\b[^>]*\\bid="'+id+'"[^>]*>)[\\s\\S]*?(</article>)');
  if(!expression.test(result))throw new Error('Missing article: '+id);
  result=result.replace(expression,(_,open,close)=>open+value+close);
}
result=result.replace(/<title>[^<]*<\/title>/,'<title>'+escapeText(translations['meta.title'])+'</title>');
result=result.replace(/(<meta name="description" content=")[^"]*(")/,
  (_,start,end)=>start+escapeText(translations['meta.desc']).replace(/"/g,'&quot;')+end);
if(process.argv.includes('--check')){
  if(result!==original){console.error('Static content is out of date; run node sync-static.js');process.exitCode=1}
}else fs.writeFileSync('index.html',result);
