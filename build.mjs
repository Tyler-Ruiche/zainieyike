import {existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync} from 'node:fs';
const read=f=>readFileSync('web/'+f,'utf8');
const recordings={},durations={},files=new Map();
for(const name of readdirSync('audio').filter(f=>f.endsWith('.wav')).sort()){
 const data=readFileSync('audio/'+name),id=name.slice(0,-4);
 if(data.toString('ascii',0,4)!=='RIFF'||data.toString('ascii',36,40)!=='data'||
    data.readUInt16LE(20)!==1||data.readUInt16LE(22)!==1||data.readUInt32LE(24)!==22050||
    data.readUInt16LE(34)!==16||data.readUInt32LE(40)!==data.length-44)throw Error(name);
 files.set(name,data);
 recordings[id]=data.subarray(44).toString('base64');
 durations[id]=Math.ceil((data.length-44)*1000/44100)
}
const extraKeys=['catalogExtra1.js','catalogExtra2.js','catalogExtra3.js'].flatMap(f=>
 Array.from(read(f).matchAll(/(?:hit|rub)\s*:\s*['"](\w+)['"]/g),m=>m[1])
);
for(const key of new Set(['down','up',...Array.from(read('materials.js').matchAll(/\['\w+','(\w+)','(\w+)',\d+,/g),m=>m.slice(1)).flat(),...extraKeys])){
 if(!recordings[key]||!recordings[key+'1'])throw Error('Missing sound '+key)
}
function assemble(names){
 return 'const soundLength='+JSON.stringify(durations)+';\n'+names.map(f=>read(f+'.js')).join('\n')
  .replace('/* recordings */ {}',()=>JSON.stringify(recordings))
}
const shared=['art','diyMedia','food','materials','extraArtLib','catalogExtra1','catalogExtra2','catalogExtra3','liquid','toppings'];
const web=assemble(['browser',...shared,'samples','feedback','physics','analytics','game']);
const html=read('page.html').replace('/* styles */',()=>read('ui.css')).replace('/* game */',()=>"'use strict';\n"+web);
mkdirSync('GitHub Pages',{recursive:true});
writeFileSync('index.html',html);
writeFileSync('捏捏乐.html',html);
writeFileSync('GitHub Pages/index.html',html);
for(let dir of ['wechat','douyin']){
 let tt=dir==='douyin';
 mkdirSync(dir+'/sound',{recursive:true});
 for(let [name,data] of files)writeFileSync(dir+'/sound/'+name,data);
 let js=assemble(['native',...shared,'feedback','physics','platform']);
 writeFileSync(dir+'/game.js',"'use strict';\n(function(){\nconst douyin="+tt+";\n"+js+"\n})();\n");
 writeFileSync(dir+'/game.json',JSON.stringify({deviceOrientation:'portrait'},null,2));
 if(!existsSync(dir+'/project.config.json'))writeFileSync(dir+'/project.config.json',JSON.stringify({appid:'',projectname:'捏捏乐',compileType:'game',setting:{es6:true,minified:true,urlCheck:true}},null,2))
}
