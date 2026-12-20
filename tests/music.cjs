process.chdir(require('node:path').resolve(__dirname,'..'));
require('node:fs').mkdirSync('tests/output',{recursive:true});
const {chromium}=require('playwright'),path=require('path'),fs=require('fs'),assert=require('assert/strict');
(async()=>{
 const browser=await chromium.launch({...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{}),headless:true,args:['--no-sandbox','--disable-dev-shm-usage']});
 const c=await browser.newContext({offline:true,viewport:{width:1440,height:1000},acceptDownloads:true}),p=await c.newPage(),err=[];p.on('pageerror',e=>err.push(e.message));
 await p.goto(require('node:url').pathToFileURL(path.resolve('index.html')).href+'?test=1');await p.waitForFunction(()=>window.QUBIT_TEST&&document.querySelector('#engineBadge').textContent.toLowerCase().includes('ready'));
 const idle=()=>p.evaluate(()=>QUBIT_TEST.idle()),state=()=>p.evaluate(()=>QUBIT_TEST.getState());
 const check=await p.evaluate(async()=>{
  const q=QUBIT_TEST,st=q.scoreTest,opts={key:'regression-private-key',nonce:'test-nonce',mode:'math',label:'regression'};
  let seed=778165,roundtrips=0;const rnd=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed};
  for(const profile of st.profiles)for(let i=0;i<35;i++){let n=0n;for(let j=0;j<i%19;j++)n=(n<<8n)+BigInt(rnd()&255);
   const score=st.buildScore(n,{...opts,profile});const midi=st.midiEncode(score,95),parsed=st.midiParse(midi),d=await st.decodeMidiRank(parsed,opts.key);if(d!==n)throw new Error('MIDI roundtrip mismatch '+profile+' '+n);
   if(score.events.some(e=>!Number.isInteger(e.tick)||!Number.isInteger(e.dur)||e.dur<=0||e.midi<21||e.midi>108))throw Error('invalid note in '+profile);
   roundtrips++;
  }
  const results=[];
  for(const [type,label,text] of st.examples){
   if(type==='chess'){const ch=await q.decodeChessN(text);const enc=await q.encodeChessN(ch.N);if(enc.sans.join(' ')!==ch.sans.join(' '))throw Error('Chess example not reversible: '+label);
    const hit=st.identifyChessMeme(ch.sans,null);results.push({type,label,profile:hit?.profile,motif:hit?.label});
   }else{const tokens=text.split(' '),N=await q.decodeCubeN(tokens),enc=await q.encodeCubeN(N);if(enc.join(' ')!==text)throw Error('Cube example failed: '+label);const hit=st.identifyCubeMeme(tokens);results.push({type,label,profile:hit?.profile,motif:hit?.label})}
  }
  return {profiles:st.profiles.length,roundtrips,results}
 });
 console.log('PASS',check.profiles,'profiles;',check.roundtrips,'MIDI round trips');for(const x of check.results)console.log(x.type,x.label,'->',x.motif,x.profile);
 assert(check.results.every(x=>x.profile));
 // Expected classification tests independent of labels.
 const expected=['royal','duet','meadow','gothic','trickster','attack','attack','missile','requiem','miracle','grotesque','superflip','attack','loop','loop','hammer','sunburst','reverseSun','permutation','permutation','grotesque','checker','checker','superflip'];
 assert.deepEqual(check.results.map(x=>x.profile),expected);
 // State recognition must match checkerboard even when its commuting face moves are reordered.
 assert.equal(await p.evaluate(()=>QUBIT_TEST.scoreTest.identifyCubeMeme("D2 U2 B2 F2 L2 R2".split(' ')).profile),'checker');
 console.log('PASS equivalent checkerboard state, independent of algorithm ordering');
 // All presets exercised via actual UI, and compare every raw rank to the musical score.
 for(let i=0;i<check.results.length;i++){
  await p.locator('#memePreset').selectOption(String(i));await p.locator('#memeLoadBtn').click();await idle();
  const snap=await p.evaluate(()=>({score:QUBIT_TEST.scoreTest.getScore()?.meta, n:QUBIT_TEST.getState().N,status:document.querySelector('#status').textContent}));assert(snap.status.includes('Synced'),snap.status);assert.equal(snap.score.profile,expected[i],check.results[i].label);assert.equal(snap.score.count,await p.evaluate(()=>QUBIT_TEST.scoreTest.octalDigits(QUBIT_TEST.getState().N).length));
 }
 console.log('PASS all 24 UI examples and live motifs');
 // The public v6.0 score remains readable; encrypted files are generated during tests below.
 await p.locator('#scoreImportFile').setInputFiles(path.resolve('examples/schrodinger.mid'));await idle();assert((await p.locator('#convText').inputValue()).includes('∂(ψ)'));assert((await p.locator('#status').innerText()).includes('authenticated'));
 console.log('PASS v6.0 regular MIDI compatibility');
 // New motif score export and import (including nonce and four representations).
 await p.locator('#memePreset').selectOption('1');await p.locator('#memeLoadBtn').click();await idle();let n=(await state()).N,fields=await p.evaluate(()=>['convText','convChess','convCube','convMusic'].map(i=>document.getElementById(i).value));
 const waiting=p.waitForEvent('download');await p.locator('#scoreMidiBtn').click();const dl=await waiting;await dl.saveAs('tests/output/royal-duet.mid');await p.locator('#resetBtn').click();await idle();await p.locator('#scoreImportFile').setInputFiles(path.resolve('tests/output/royal-duet.mid'));await idle();assert.equal((await state()).N,n);assert.deepEqual(await p.evaluate(()=>['convText','convChess','convCube','convMusic'].map(i=>document.getElementById(i).value)),fields);assert.equal(await p.evaluate(()=>QUBIT_TEST.scoreTest.getScore().meta.profile),'duet');console.log('PASS new motif MIDI export and import');
 // Private exports still work from semantic scores and preserve input N.
 const waitPrivate=p.waitForEvent('download');await p.locator('#privateMidiBtn').click();const priv=await waitPrivate;await priv.saveAs('tests/output/private-test.mid');await idle();await p.locator('#resetBtn').click();await idle();await p.locator('#scoreImportFile').setInputFiles(path.resolve('tests/output/private-test.mid'));await idle();assert.equal((await state()).N,n);assert.deepEqual(await p.evaluate(()=>['convText','convChess','convCube','convMusic'].map(i=>document.getElementById(i).value)),fields);console.log('PASS private encrypted score export and import');
 await p.locator('#memePreset').selectOption('0');await p.locator('#memeLoadBtn').click();await idle();await p.locator('#scorePlayBtn').click();await p.waitForFunction(()=>QUBIT_TEST.audioTest.stats().playing>0);await p.waitForTimeout(300);await p.locator('#scoreRoll').scrollIntoViewIfNeeded();await p.screenshot({path:'tests/output/score.png'});await p.locator('#stopMusicBtn').click();await p.waitForTimeout(160);assert.equal(await p.evaluate(()=>QUBIT_TEST.audioTest.stats().playing),0);console.log('PASS audible royal score and Stop');
 assert.deepEqual(err,[]);await browser.close();
})().catch(e=>{console.error(e);process.exit(1)})
