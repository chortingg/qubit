// Rebuild the offline static HTML from readable source and vendored assets.
const fs=require('node:fs'), path=require('node:path');
const root=path.resolve(__dirname,'..'), src=path.join(root,'src');
const read=p=>fs.readFileSync(path.join(src,p),'utf8');
const app=read('app.js').replace(/\/\* @inline ((?:vendor|data)\/[a-z.]+) \*\//g,(_,name)=>read(name));
const output=read('index.template.html').replace('/* @inline app.js */',()=>app);
if(output.includes('/* @inline '))throw Error('Unresolved source marker');
if(process.argv.includes('--check')){
 if(fs.readFileSync(path.join(root,'index.html'),'utf8')!==output)throw Error('index.html is out of date; run npm run build.');
 console.log('Standalone build matches index.html.');
}else{fs.writeFileSync(path.join(root,'index.html'),output);console.log('Built index.html');}
