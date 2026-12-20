
(()=>{
"use strict";
/* @inline vendor/chess.js *//* @inline data/pieces.js */
// SHA-256 fallback for local HTTP / file contexts without SubtleCrypto.
function sha256Fallback(data){
 const K=[0x428a2f98,0x71374491,0xb5c0fbcf,0xe9b5dba5,0x3956c25b,0x59f111f1,0x923f82a4,0xab1c5ed5,0xd807aa98,0x12835b01,0x243185be,0x550c7dc3,0x72be5d74,0x80deb1fe,0x9bdc06a7,0xc19bf174,0xe49b69c1,0xefbe4786,0x0fc19dc6,0x240ca1cc,0x2de92c6f,0x4a7484aa,0x5cb0a9dc,0x76f988da,0x983e5152,0xa831c66d,0xb00327c8,0xbf597fc7,0xc6e00bf3,0xd5a79147,0x06ca6351,0x14292967,0x27b70a85,0x2e1b2138,0x4d2c6dfc,0x53380d13,0x650a7354,0x766a0abb,0x81c2c92e,0x92722c85,0xa2bfe8a1,0xa81a664b,0xc24b8b70,0xc76c51a3,0xd192e819,0xd6990624,0xf40e3585,0x106aa070,0x19a4c116,0x1e376c08,0x2748774c,0x34b0bcb5,0x391c0cb3,0x4ed8aa4a,0x5b9cca4f,0x682e6ff3,0x748f82ee,0x78a5636f,0x84c87814,0x8cc70208,0x90befffa,0xa4506ceb,0xbef9a3f7,0xc67178f2];
 const H=new Uint32Array([0x6a09e667,0xbb67ae85,0x3c6ef372,0xa54ff53a,0x510e527f,0x9b05688c,0x1f83d9ab,0x5be0cd19]);
 const bytes=new Uint8Array(Math.ceil((data.length+9)/64)*64);bytes.set(data);bytes[data.length]=128;const dv=new DataView(bytes.buffer);dv.setBigUint64(bytes.length-8,BigInt(data.length)*8n);const W=new Uint32Array(64),ror=(x,n)=>(x>>>n)|(x<<(32-n));
 for(let off=0;off<bytes.length;off+=64){for(let i=0;i<16;i++)W[i]=dv.getUint32(off+4*i);for(let i=16;i<64;i++){const x=W[i-15],y=W[i-2],s0=ror(x,7)^ror(x,18)^(x>>>3),s1=ror(y,17)^ror(y,19)^(y>>>10);W[i]=(W[i-16]+s0+W[i-7]+s1)>>>0}
 let [a,b,c,d,e,f,g,h]=H;
 for(let i=0;i<64;i++){const S1=ror(e,6)^ror(e,11)^ror(e,25),ch=(e&f)^(~e&g),t1=(h+S1+ch+K[i]+W[i])>>>0,S0=ror(a,2)^ror(a,13)^ror(a,22),maj=(a&b)^(a&c)^(b&c),t2=(S0+maj)>>>0;h=g;g=f;f=e;e=(d+t1)>>>0;d=c;c=b;b=a;a=(t1+t2)>>>0}
 [a,b,c,d,e,f,g,h].forEach((x,i)=>H[i]=(H[i]+x)>>>0)}
 const out=new Uint8Array(32),view=new DataView(out.buffer);H.forEach((x,i)=>view.setUint32(i*4,x));return out;
}


const B = 65536n;
const CUBE_MOVES = ['U',"U'",'U2','R',"R'",'R2','F',"F'",'F2','D',"D'",'D2','L',"L'",'L2','B',"B'",'B2'];
const MUSIC_MIN=21, MUSIC_MAX=108, MUSIC_KEYS=88, MUSIC_MAX_CHORD=4;
const MUSIC_RADIX=2445542n; // sum C(88,k), k=1..4
const MUSIC_MAX_EVENTS=2000;
const NOTE_NAMES=['C','C#','D','D#','E','F','F#','G','G#','A','A#','B'];
const MAX_PLIES = 5000;
const enc = new TextEncoder();
const $ = id => document.getElementById(id);
let activeCreds, textEscaped=false;
let game = null, sans = [], ucis = [], breaks = [], selected = null;
let cubeTokens = [], cubePlayer = null, cubeBusy = false, cubeProgrammatic = '';
let musicEvents=[], chordDraft=new Set(), chordMode=false, computerOctaveShift=0, audioCtx=null, musicPlaySerial=0;
let source = 'equation', syncEpoch = 0, syncBusy = false, chessAnimSerial = 0;
let universeMode = 'math', currentN = 0n;
let modifierIndex = 0;
const modifiers = ['', "'", '2'];
const unusedGlyph = {w:{p:'♟︎',n:'♞︎',b:'♝︎',r:'♜︎',q:'♛︎',k:'♚︎'},b:{p:'♟︎',n:'♞︎',b:'♝︎',r:'♜︎',q:'♛︎',k:'♚︎'}};

function status(msg, kind='') { const e=$('status'); e.textContent=msg; e.className='status'+(kind?' '+kind:''); }
function randomNonce(){ const a=new Uint32Array(4); crypto.getRandomValues(a); return [...a].map(x=>x.toString(16).padStart(8,'0')).join(''); }
function uci(m){ return m.from+m.to+(m.promotion||''); }
function normalizeSpaces(s){ return String(s||'').trim().split(/\s+/).filter(Boolean).join(' '); }
function joinChess(sanList, brks){ const b=new Set(brks||[]), out=[]; for(let i=0;i<sanList.length;i++){ if(b.has(i)) out.push('||'); out.push(sanList[i]); } return out.join(' '); }
function flash(el){ el.classList.remove('flash'); void el.offsetWidth; el.classList.add('flash'); }

async function copyText(text,btn){
 text=String(text??'');let ok=false;
 try{if(navigator.clipboard&&window.isSecureContext){await navigator.clipboard.writeText(text);ok=true}}catch{}
 if(!ok){const ta=document.createElement('textarea');ta.value=text;ta.style.position='fixed';ta.style.opacity='0';document.body.append(ta);ta.focus();ta.select();try{ok=document.execCommand('copy')}catch{}ta.remove()}
 if(!ok){status('Clipboard access unavailable. Select and copy the notation from the converter field.','bad');return}
 if(btn){const old=btn.dataset.label||btn.textContent;btn.dataset.label=old;btn.textContent='Copied ✓';clearTimeout(btn._copyTimer);btn._copyTimer=setTimeout(()=>btn.textContent=old,900)}
}

function textToN(s){
  const L=s.length; let offset=0n, block=1n;
  for(let i=0;i<L;i++){ offset+=block; block*=B; }
  let rank=0n; for(let i=0;i<L;i++) rank=rank*B+BigInt(s.charCodeAt(i));
  return offset+rank;
}
function nToText(n){
  n=BigInt(n); if(n<0n) throw new Error('Natural number must be non-negative.');
  let rem=n, block=1n, L=0; while(rem>=block){ rem-=block; block*=B; L++; }
  const units=new Array(L); for(let i=L-1;i>=0;i--){ units[i]=Number(rem%B); rem/=B; }
  let out=''; for(let i=0;i<units.length;i+=8192) out+=String.fromCharCode(...units.slice(i,i+8192));
  return out;
}

// --- Canonical Math Universe: a true bijection N <-> finite canonical equations ---
const MATH_ATOMS=['x','t','ψ','φ','i','ħ','0','1','Ĥ','m','c','k'];
const MATH_TAGS=9n;
function bigIntSqrt(n){
  n=BigInt(n); if(n<0n) throw new Error('sqrt of negative integer'); if(n<2n) return n;
  let x0=1n<<BigInt((n.toString(2).length+1)>>1), x1=(x0+n/x0)>>1n;
  while(x1<x0){ x0=x1; x1=(x0+n/x0)>>1n; } return x0;
}
function cantorPair(a,b){ a=BigInt(a); b=BigInt(b); const s=a+b; return s*(s+1n)/2n+b; }
function cantorUnpair(z){ z=BigInt(z); const w=(bigIntSqrt(8n*z+1n)-1n)/2n, t=w*(w+1n)/2n, b=z-t, a=w-b; return [a,b]; }
function mathExprFromN(n){
  n=BigInt(n); const A=BigInt(MATH_ATOMS.length); if(n<A) return MATH_ATOMS[Number(n)];
  const m=n-A, tag=Number(m%MATH_TAGS), q=m/MATH_TAGS, [a,b]=cantorUnpair(q), Aexpr=mathExprFromN(a), Bexpr=mathExprFromN(b);
  switch(tag){
    case 0:return '('+Aexpr+'+'+Bexpr+')'; case 1:return '('+Aexpr+'−'+Bexpr+')'; case 2:return '('+Aexpr+'·'+Bexpr+')';
    case 3:return '('+Aexpr+'/'+Bexpr+')'; case 4:return '('+Aexpr+'^'+Bexpr+')'; case 5:return '∂('+Aexpr+')/∂('+Bexpr+')';
    case 6:return '⟨'+Aexpr+'|'+Bexpr+'⟩'; case 7:return '['+Aexpr+','+Bexpr+']'; case 8:return '('+Aexpr+'⊗'+Bexpr+')';
  } throw new Error('Unknown math constructor.');
}
function mathNToEquation(N){ const [a,b]=cantorUnpair(BigInt(N)); return mathExprFromN(a)+'='+mathExprFromN(b); }
function parseMathExpression(input){
  const s=String(input).replace(/\s+/g,''); let pos=0; const A=BigInt(MATH_ATOMS.length);
  function parseExpr(){
    for(let i=0;i<MATH_ATOMS.length;i++){ const atom=MATH_ATOMS[i]; if(s.startsWith(atom,pos)){ pos+=atom.length; return BigInt(i); } }
    if(s.startsWith('∂(',pos)){ pos+=2; const a=parseExpr(); if(!s.startsWith(')/∂(',pos)) throw new Error('Expected )/∂( at character '+(pos+1)); pos+=4; const b=parseExpr(); if(s[pos]!==')') throw new Error('Expected ) at character '+(pos+1)); pos++; return A+5n+MATH_TAGS*cantorPair(a,b); }
    if(s.startsWith('⟨',pos)){ pos++; const a=parseExpr(); if(s[pos]!=='|') throw new Error('Expected | in inner product'); pos++; const b=parseExpr(); if(s[pos]!=='⟩') throw new Error('Expected ⟩ in inner product'); pos++; return A+6n+MATH_TAGS*cantorPair(a,b); }
    if(s.startsWith('[',pos)){ pos++; const a=parseExpr(); if(s[pos]!==',') throw new Error('Expected , in commutator'); pos++; const b=parseExpr(); if(s[pos]!==']') throw new Error('Expected ] in commutator'); pos++; return A+7n+MATH_TAGS*cantorPair(a,b); }
    if(s[pos]==='('){ pos++; const a=parseExpr(); const op=s[pos++], tag={'+':0,'−':1,'·':2,'/':3,'^':4,'⊗':8}[op]; if(tag===undefined) throw new Error('Expected a canonical operator at character '+pos); const b=parseExpr(); if(s[pos]!==')') throw new Error('Expected ) at character '+(pos+1)); pos++; return A+BigInt(tag)+MATH_TAGS*cantorPair(a,b); }
    throw new Error('Expected a canonical math expression at character '+(pos+1));
  }
  const left=parseExpr(); if(s[pos]!=='=') throw new Error('Math Universe equations need one top-level = sign.'); pos++; const right=parseExpr(); if(pos!==s.length) throw new Error('Unexpected trailing math syntax at character '+(pos+1));
  return cantorPair(left,right);
}
// Physics v1: a fixed enumeration of canonical laws and parameterized, dimensionally coherent models.
// Never reorder these tables after release. Cosmetic aliases are normalized before ranking.
const PHYSICS_LAWS=[
 ['Planck relation','E = ħω','Photon energy; ω is angular frequency.','cosmic'],
 ['Schrödinger equation','iħ ∂ψ/∂t = Ĥψ','Time-dependent Schrödinger equation. Ĥ has units of energy.','cosmic'],
 ['Energy–mass relation','E = mc²','Rest energy.','gallant'],
 ['Newton’s second law','F = ma','Constant mass; F and a denote corresponding components.','gallant'],
 ['Continuity equation','∂ρ/∂t + ∇·J = 0','Local conservation; J is the flux associated with ρ.','pastoral'],
 ['Stationary Schrödinger equation','Ĥψ = Eψ','Energy eigenvalue equation.','cosmic'],
 ['Wave equation','∂²u/∂t² = c²∇²u','Linear wave equation with constant speed c.','solemn'],
 ['Heat equation','∂T/∂t = α∇²T','Thermal diffusivity α, constant in space and time.','mechanical'],
 ['Diffusion equation','∂ρ/∂t = D∇²ρ','Constant diffusion coefficient D.','mechanical'],
 ['Gauss’s law','∇·E = ρ/ε₀','Electric field and charge density.','cosmic'],
 ['Poisson equation','∇²φ = −ρ/ε₀','Electrostatic potential and charge density.','cosmic'],
 ['Laplace equation','∇²φ = 0','Source-free electrostatic potential.','pastoral'],
 ['Canonical commutator','[x̂,p̂] = iħ','Canonical position and momentum operators.','fugue'],
 ['Classical Hamiltonian','H = p²/(2m) + V(x)','Nonrelativistic particle in one dimension.','cosmic'],
 ['Boltzmann entropy','S = k_B ln Ω','Equal-probability microstates; Ω is a positive count.','solemn'],
 ['Harmonic oscillator','d²x/dt² + ω²x = 0','Undriven oscillator of angular frequency ω.','baroque'],
 ['Euler–Lagrange equation','d/dt(∂ℒ/∂q̇) = ∂ℒ/∂q','Stationary action for a generalized coordinate q.','fugue'],
 ['de Broglie relation','p = h/λ','Momentum magnitude and wavelength.','cosmic'],
 ['Faraday’s law','∇×E = −∂B/∂t','Electromagnetic induction.','mechanical'],
 ['Euler identity','e^(iπ) + 1 = 0','Complex exponential identity.','pastoral']
];
const PHYSICS_MODELS=[
 ['Quantum potential','V(x) = V₀ ∑ₙ aₙ cos(nπx/L)','V₀ is an energy scale; L > 0 is a length.','cosmic'],
 ['Wavefunction','ψ(x,0) = A [sin(πx/L) + ∑ₙ aₙ sin((n+1)πx/L)]','Initial state on 0 < x < L; A normalizes the state. The fixed first mode ensures a nonzero norm.','cosmic'],
 ['Heat flow','δT(x,t) = ΔT ∑ₙ aₙ exp(−α(nπ/L)²t) sin(nπx/L)','Temperature perturbation with fixed-end boundary conditions; α > 0, t ≥ 0.','mechanical'],
 ['Standing wave','u(x,t) = u₀ ∑ₙ aₙ cos(nπct/L) sin(nπx/L)','Wave on a fixed string; c is wave speed.','solemn'],
 ['Electrostatic potential','φ(x,y) = Φ₀ ∑ₙ aₙ exp(−nπy/L) sin(nπx/L)','Harmonic potential in y ≥ 0, 0 < x < L; Φ₀ has units of voltage.','pastoral'],
 ['Magnetic vector potential','Aᵧ(x) = A₀ ∑ₙ aₙ sin(nπx/L)','Vector potential in the y direction; A₀ has units of magnetic field times length.','mechanical'],
 ['Classical potential','U(x) = U₀ ∑ₙ aₙ (x/L)^(n−1)','Local polynomial potential; U₀ has units of energy and x/L is dimensionless.','gallant'],
 ['Charge density','ρ(x) = ρ₀ ∑ₙ aₙ cos(nπx/L)','Real signed charge-density modes.','fugue'],
 ['Low-energy phase shift','δ(k) = ∑ₙ aₙ (kL)^(2n−1)','Local odd-power phase-shift model; k is a wavenumber. Validity depends on the system.','cosmic'],
 ['Periodic forcing','F(t) = F₀ ∑ₙ aₙ cos(nωt)','Fourier forcing; F₀ is a force and ω is an angular frequency.','gallant'],
 ['Driven Hamiltonian','Ĥ(t) = Ĥ₀ + V̂ ∑ₙ aₙ cos(nωt)','Ĥ₀ and V̂ are Hermitian energy operators; coefficients are real.','cosmic'],
 ['Plane electromagnetic wave','Eᵧ(x,t) = E₀ ∑ₙ aₙ cos(n(kx−ωt))','Plane-wave electric field; ω = ck in vacuum.','mechanical'],
 ['Transverse current','Jᵧ(x) = J₀ ∑ₙ aₙ cos(nπx/L)','Transverse current density; its divergence is zero when it is independent of y and z.','fugue'],
 ['Fluid stream function','Ψ(x,y) = U₀L ∑ₙ aₙ sin(nπx/L) sin(πy/L)','2D incompressible velocity from a stream function; U₀ is a speed.','pastoral'],
 ['Heat capacity','C(T) = C₀ exp(∑ₙ aₙ (T/T₀)^n)','Positive phenomenological heat capacity on a finite temperature range; C₀ and T₀ are positive scales.','solemn'],
 ['Diffusion modes','δρ(x,t) = ρ₀ ∑ₙ aₙ exp(−D(nπ/L)²t) sin(nπx/L)','Density perturbation with fixed-end boundaries; D > 0 and t ≥ 0.','mechanical']
];
const PHYSICS_B=1000n, PHYSICS_L=BigInt(PHYSICS_LAWS.length), PHYSICS_F=BigInt(PHYSICS_MODELS.length);
const PHYSICS_SCHRODINGER_RAW='((i·ħ)·∂(ψ)/∂(t))=(Ĥ·ψ)';
const PHYSICS_SEED_N=parseMathExpression(PHYSICS_SCHRODINGER_RAW);
// Swap two ranks so the existing Schrödinger seed represents the same N in both equation modes.
function physicsSwap(N){N=BigInt(N);return N===1n?PHYSICS_SEED_N:N===PHYSICS_SEED_N?1n:N;}
const physicsNormalize=s=>String(s).replace(/\s+/gu,'').replace(/−/g,'-').replace(/ℏ/g,'ħ');
const PHYSICS_LAW_INDEX=new Map(PHYSICS_LAWS.map((x,i)=>[physicsNormalize(x[1]),i]));
const PHYSICS_MODEL_INDEX=new Map(PHYSICS_MODELS.map((x,i)=>[physicsNormalize(x[1]),i]));
// Common spellings for a few complete laws, always canonicalized on output.
for(const [s,i] of [['iħ∂(ψ)/∂(t)=Ĥ·ψ',1],['((i·ħ)·∂(ψ)/∂(t))=(Ĥ·ψ)',1],['E=mc^2',2],['F=m·a',3],['E=hbar*omega',0],['E=ℏω',0],['e^(iπ)+1=0',19]])PHYSICS_LAW_INDEX.set(physicsNormalize(s),i);
function physicsDigitText(d){
 const n=d-500, abs=Math.abs(n), whole=Math.floor(abs/100), rem=abs%100;
 return (n<0?'−':'')+whole+(rem?'.'+String(rem).padStart(2,'0').replace(/0$/,''):'');
}
function physicsTextDigit(s){
 if(!/^-?(?:0|[1-5])(?:\.\d{1,2})?$/.test(s))throw Error('Use coefficients from −5 to 4.99, with up to two decimal places.');
 const neg=s[0]==='-',parts=(neg?s.slice(1):s).split('.'),n=(Number(parts[0])*100+Number((parts[1]||'').padEnd(2,'0')))*(neg?-1:1);
 if(n< -500||n>499)throw Error('Coefficients must be between −5 and 4.99.');
 return n+500;
}
function physicsModelText(i,digits){
 return PHYSICS_MODELS[i][1]+'\na = ('+digits.map(physicsDigitText).join(', ')+')';
}
function physicsData(N){
 const r=physicsSwap(N);if(r<0n)throw Error('Physics code must be nonnegative.');
 if(r<PHYSICS_L){const law=PHYSICS_LAWS[Number(r)];return {kind:'law',index:Number(r),name:law[0],text:law[1],note:law[2],profile:law[3]}}
 const m=r-PHYSICS_L,i=Number(m%PHYSICS_F),digits=[];let z=m/PHYSICS_F+1n;
 while(z>0n){digits.push(Number((z-1n)%PHYSICS_B));z=(z-1n)/PHYSICS_B}
 const model=PHYSICS_MODELS[i];return {kind:'model',index:i,digits,name:model[0],text:physicsModelText(i,digits),note:model[2],profile:model[3]};
}
function physicsNToEquation(N){return physicsData(N).text;}
function physicsParse(input){
 const s=physicsNormalize(input);
 const law=PHYSICS_LAW_INDEX.get(s);if(law!==undefined)return physicsSwap(BigInt(law));
 const m=/^(.+)a=\(([^()]*)\)$/.exec(s);
 if(!m)throw Error('Choose a Physics example and edit its coefficients, or use Raw / Text for other equations.');
 const i=PHYSICS_MODEL_INDEX.get(m[1]);if(i===undefined)throw Error('Physics supports the listed equations and models. Choose an example, or use Raw / Text.');
 if(!m[2])throw Error('Give the model at least one coefficient.');
 const digits=m[2].split(',').map(physicsTextDigit);
 let z=0n;for(let j=digits.length-1;j>=0;j--)z=PHYSICS_B*z+BigInt(digits[j]+1);
 return physicsSwap(PHYSICS_L+PHYSICS_F*(z-1n)+BigInt(i));
}
function bindPhysics(){
 const select=$('physicsPreset'),load=$('physicsLoadBtn');
 for(const [kind,table,label] of [['law',PHYSICS_LAWS,'Equations'],['model',PHYSICS_MODELS,'Models']]){
   const g=document.createElement('optgroup');g.label=label;for(let i=0;i<table.length;i++){const opt=document.createElement('option');opt.value=kind+':'+i;opt.textContent=table[i][0];g.append(opt)}select.append(g);
 }
 load.disabled=true;select.addEventListener('change',()=>{load.disabled=!select.value});
 load.onclick=()=>{if(!select.value)return;const [kind,iRaw]=select.value.split(':'),i=Number(iRaw);enqueue(async()=>{
   const N=kind==='law'?physicsSwap(BigInt(i)):physicsParse(physicsModelText(i,[580,465,512,505]));
   universeMode='physics';refreshModeUI();await syncN(N,'physics example');
 })};
}

function representationToN(s){ if(universeMode==='math')return parseMathExpression(s);if(universeMode==='physics')return physicsParse(s);if(!textEscaped)return textToN(s);let v;try{v=JSON.parse(s)}catch{throw new Error('JSON mode expects a quoted JSON string, e.g. "hello\nworld".')}if(typeof v!=='string')throw new Error('JSON mode expects a quoted string.');return textToN(v); }
function nToRepresentation(N){ if(universeMode==='math')return mathNToEquation(N);if(universeMode==='physics')return physicsNToEquation(N);const t=nToText(N);return textEscaped?JSON.stringify(t):t; }
function modeName(){ return universeMode==='math'?'equation':universeMode==='physics'?'physics':'text'; }
function prepareTextDisplay(N){if(universeMode==='text'&&!textEscaped&&nToText(N).includes('\r')){textEscaped=true;refreshModeUI()}}
function refreshModeUI(){
 const math=universeMode==='math',physics=universeMode==='physics',text=universeMode==='text';
 $('escapeModeBtn').hidden=!text;$('escapeModeBtn').textContent=textEscaped?'JSON escapes on':'JSON escapes off';$('escapeModeBtn').classList.toggle('active',textEscaped);
 $('mathModeBtn').classList.toggle('active',math);$('physicsModeBtn').classList.toggle('active',physics);$('textModeBtn').classList.toggle('active',text);
 $('mathLive').classList.toggle('physicsEquation',physics);
 $('equationTitle').textContent=text?'Text':'Math';
 $('equationSub').textContent=physics?'Edit a formula or choose an example.':math?'Edit an equation, then translate.':'Write anything, then translate.';
 $('grammarNote').style.display=math?'block':'none';$('physicsPanel').hidden=!physics;$('escaped').hidden=!text;
 if(text)$('escaped').textContent=JSON.stringify($('mathLive').value);
 $('convTextLabel').textContent=physics?'Physics equation':math?'Equation':'Text';$('fromTextBtn').textContent=physics?'Translate physics':math?'Translate equation':'Translate text';
}
function setUniverseMode(mode){universeMode=['math','physics','text'].includes(mode)?mode:'math';refreshModeUI();prepareTextDisplay(currentN);const rep=nToRepresentation(currentN);updateText(rep,currentN,'mode switch');status((universeMode==='math'?'Raw':universeMode==='physics'?'Physics':'Text')+' mode · same code','good');}

async function seed64(key, nonce, context){
  const data=enc.encode(key+'\u0000'+nonce+'\u0000'+context); const d=globalThis.crypto?.subtle?new Uint8Array(await crypto.subtle.digest('SHA-256',data)):sha256Fallback(data);
  let x=0n; for(let i=0;i<8;i++) x=(x<<8n)|BigInt(d[i]); return x || 0x9e3779b97f4a7c15n;
}
function next64(state){
  let x=state & 0xffffffffffffffffn; x^=(x<<13n)&0xffffffffffffffffn; x^=x>>7n; x^=(x<<17n)&0xffffffffffffffffn; return x&0xffffffffffffffffn;
}
async function permute(arr,key,nonce,context){
  const out=[...arr]; let s=await seed64(key,nonce,context);
  for(let i=out.length-1;i>0;i--){ s=next64(s); const j=Number(s%BigInt(i+1)); [out[i],out[j]]=[out[j],out[i]]; }
  return out;
}
function creds(){const {key,nonce}=activeCreds;if(!key)throw new Error('Enter a secret key.');if(!nonce)throw new Error('Nonce is empty.');return {key,nonce};}

async function encodeChessN(N){
  if(!Chess) throw new Error('Chess engine is still loading.');
  const {key,nonce}=creds(); let x=BigInt(N), g=new Chess(), outSans=[], outUcis=[], outBreaks=[];
  while(x>0n){
    if(outSans.length>=MAX_PLIES) throw new Error('Chess stream exceeded '+MAX_PLIES+' plies. Shorten the input.');
    if(g.isGameOver()){ outBreaks.push(outSans.length); g=new Chess(); }
    const legal=g.moves({verbose:true}); if(!legal.length) throw new Error('No legal moves available.');
    const p=await permute(legal,key,nonce,'chess|'+g.fen()+'|'+outSans.length);
    const r=BigInt(p.length), d=Number((x-1n)%r); x=(x-1n)/r;
    const m=p[d], played=g.move({from:m.from,to:m.to,promotion:m.promotion||'q'});
    outSans.push(played.san); outUcis.push(uci(played));
  }
  return {sans:outSans,ucis:outUcis,breaks:outBreaks};
}
async function decodeChessN(text){
  if(!Chess) throw new Error('Chess engine is still loading.');
  const {key,nonce}=creds(); const raw=String(text||'').replace(/\|\|/g,' || ').trim();
  if(!raw) return {N:0n,sans:[],ucis:[],breaks:[]};
  const toks=raw.split(/\s+/).filter(Boolean).filter(t=>!/^\d+\.{1,3}$/.test(t)); let g=new Chess(), outSans=[], outUcis=[], outBreaks=[], digits=[], radices=[];
  let explicitBoundary=false;
  for(const tok of toks){
    if(tok==='||'){
      if(!g.isGameOver()) throw new Error('Game separator || is only valid after a terminal chess position.');
      if(outBreaks[outBreaks.length-1]!==outSans.length) outBreaks.push(outSans.length);
      g=new Chess(); explicitBoundary=true; continue;
    }
    if(g.isGameOver()){
      if(outBreaks[outBreaks.length-1]!==outSans.length) outBreaks.push(outSans.length);
      g=new Chess();
    }
    if(outSans.length>=MAX_PLIES)throw new Error('Chess stream exceeded '+MAX_PLIES+' plies.');
    const legal=g.moves({verbose:true});
    const p=await permute(legal,key,nonce,'chess|'+g.fen()+'|'+outSans.length);
    let idx=p.findIndex(m=>m.san===tok || uci(m)===tok.toLowerCase());
    if(idx<0){
      try{ const trial=new Chess(g.fen()); const t=trial.move(tok); const tu=uci(t); idx=p.findIndex(m=>uci(m)===tu); }catch{}
    }
    if(idx<0) throw new Error('Illegal or unmatched chess move at ply '+(outSans.length+1)+': '+tok);
    const chosen=p[idx], played=g.move({from:chosen.from,to:chosen.to,promotion:chosen.promotion||'q'});
    digits.push(BigInt(idx)); radices.push(BigInt(p.length)); outSans.push(played.san); outUcis.push(uci(played)); explicitBoundary=false;
  }
  if(explicitBoundary) throw new Error('Chess stream ends with an empty game after ||.');
  let N=0n; for(let i=digits.length-1;i>=0;i--) N=1n+digits[i]+radices[i]*N;
  return {N,sans:outSans,ucis:outUcis,breaks:outBreaks};
}

async function encodeCubeN(N){
  const {key,nonce}=creds(); let x=BigInt(N), out=[];
  while(x>0n){
    if(out.length>=MAX_PLIES) throw new Error('Cube stream exceeded '+MAX_PLIES+' turns.');
    const p=await permute(CUBE_MOVES,key,nonce,'cube|'+out.join(' ')+'|'+out.length);
    const r=18n, d=Number((x-1n)%r); x=(x-1n)/r; out.push(p[d]);
  }
  return out;
}
async function decodeCubeN(textOrTokens){
  const {key,nonce}=creds(); const toks=Array.isArray(textOrTokens)?[...textOrTokens]:normalizeSpaces(textOrTokens).split(' ').filter(Boolean);
  if(toks.length>MAX_PLIES)throw new Error('Cube stream exceeded '+MAX_PLIES+' turns.');
  let prefix=[], digits=[];
  for(let i=0;i<toks.length;i++){
    const t=toks[i]; if(!CUBE_MOVES.includes(t)) throw new Error('Unsupported cube move at turn '+(i+1)+': '+t);
    const p=await permute(CUBE_MOVES,key,nonce,'cube|'+prefix.join(' ')+'|'+prefix.length); const d=p.indexOf(t);
    if(d<0) throw new Error('Cube permutation mismatch.'); digits.push(BigInt(d)); prefix.push(t);
  }
  let N=0n; for(let i=digits.length-1;i>=0;i--) N=1n+digits[i]+18n*N; return N;
}


// --- Music Universe: 88 piano notes, canonical 1–4 note chords, finite sequences ---
function combBig(n,k){ n=BigInt(n); k=BigInt(k); if(k<0n||k>n)return 0n; if(k>n-k)k=n-k; let r=1n; for(let i=1n;i<=k;i++) r=r*(n-k+i)/i; return r; }
const MUSIC_OFFSETS=[0n,0n,combBig(88,1),combBig(88,1)+combBig(88,2),combBig(88,1)+combBig(88,2)+combBig(88,3)];
function gcdBig(a,b){a=BigInt(a);b=BigInt(b);while(b){const t=a%b;a=b;b=t}return a<0n?-a:a}
function egcd(a,b){a=BigInt(a);b=BigInt(b);if(b===0n)return [a,1n,0n];const [g,x1,y1]=egcd(b,a%b);return [g,y1,x1-(a/b)*y1]}
function modNorm(a,m){a%=m;return a<0n?a+m:a}
function modInv(a,m){const [g,x]=egcd(modNorm(a,m),m);if(g!==1n)throw new Error('Music permutation inverse failed.');return modNorm(x,m)}
function noteName(midi){midi=Number(midi);return NOTE_NAMES[midi%12]+(Math.floor(midi/12)-1)}
function noteToMidi(name){const m=/^([A-G])(#?)(-?\d+)$/.exec(String(name).trim());if(!m)throw new Error('Invalid piano note: '+name);const pc={C:0,D:2,E:4,F:5,G:7,A:9,B:11}[m[1]]+(m[2]?1:0), midi=(Number(m[3])+1)*12+pc;if(midi<MUSIC_MIN||midi>MUSIC_MAX)throw new Error('Note '+name+' is outside the 88-key range A0–C8.');if(noteName(midi)!==name)throw new Error('Use canonical sharp-note names, e.g. C#4.');return midi}
function rankCombination(indices,n,k){let rank=0n,prev=-1;for(let i=0;i<k;i++){for(let v=prev+1;v<indices[i];v++)rank+=combBig(n-v-1,k-i-1);prev=indices[i]}return rank}
function unrankCombination(rank,n,k){rank=BigInt(rank);const out=[];let prev=-1;for(let i=0;i<k;i++){for(let v=prev+1;v<n;v++){const c=combBig(n-v-1,k-i-1);if(rank<c){out.push(v);prev=v;break}rank-=c}}return out}
function rankMusicEvent(event){const chord=[...event].map(Number).sort((a,b)=>a-b);if(chord.length<1||chord.length>MUSIC_MAX_CHORD)throw new Error('Music events must contain 1–4 notes.');if(new Set(chord).size!==chord.length)throw new Error('A chord cannot repeat the same note.');for(const m of chord)if(m<MUSIC_MIN||m>MUSIC_MAX)throw new Error('Music note outside A0–C8.');const k=chord.length,idx=chord.map(m=>m-MUSIC_MIN);return MUSIC_OFFSETS[k]+rankCombination(idx,MUSIC_KEYS,k)}
function unrankMusicEvent(rank){rank=BigInt(rank);if(rank<0n||rank>=MUSIC_RADIX)throw new Error('Music symbol rank out of range.');let k=1;for(;k<=MUSIC_MAX_CHORD;k++){const next=k===MUSIC_MAX_CHORD?MUSIC_RADIX:MUSIC_OFFSETS[k+1];if(rank<next)break}const local=rank-MUSIC_OFFSETS[k];return unrankCombination(local,MUSIC_KEYS,k).map(i=>i+MUSIC_MIN)}
async function musicAffine(position){const {key,nonce}=creds();let s=await seed64(key,nonce,'music|'+position),a=s%MUSIC_RADIX;if(a===0n)a=1n;while(gcdBig(a,MUSIC_RADIX)!==1n)a=(a+1n)%MUSIC_RADIX||1n;s=next64(s);const b=s%MUSIC_RADIX;return {a,b,inv:modInv(a,MUSIC_RADIX)}}
async function encodeMusicN(N){let x=BigInt(N),out=[],i=0;while(x>0n){if(out.length>=MUSIC_MAX_EVENTS)throw new Error('Music stream exceeded '+MUSIC_MAX_EVENTS+' events.');const d=(x-1n)%MUSIC_RADIX;x=(x-1n)/MUSIC_RADIX;const {a,b}=await musicAffine(i++),p=modNorm(a*d+b,MUSIC_RADIX);out.push(unrankMusicEvent(p))}return out}
async function decodeMusicN(events){if(events.length>MUSIC_MAX_EVENTS)throw new Error('Music stream exceeded '+MUSIC_MAX_EVENTS+' events.');const evs=events.map(e=>[...e].map(Number).sort((a,b)=>a-b));let digits=[];for(let i=0;i<evs.length;i++){const p=rankMusicEvent(evs[i]),{b,inv}=await musicAffine(i);digits.push(modNorm(inv*(p-b),MUSIC_RADIX))}let N=0n;for(let i=digits.length-1;i>=0;i--)N=1n+digits[i]+MUSIC_RADIX*N;return N}
function musicEventToken(event){const names=[...event].sort((a,b)=>a-b).map(noteName);return names.length===1?names[0]:'{'+names.join(',')+'}'}
function musicToText(events){return events.map(musicEventToken).join(' ')}
function parseMusicText(raw){const s=String(raw||'').trim().replace(/\s*,\s*/g,',').replace(/\{\s+/g,'{').replace(/\s+\}/g,'}');if(!s)return[];const toks=s.split(/\s+/).filter(Boolean),out=[];for(let i=0;i<toks.length;i++){const tok=toks[i];let names;if(tok.startsWith('{')){if(!tok.endsWith('}'))throw new Error('Unclosed chord at music event '+(i+1)+'.');names=tok.slice(1,-1).split(',')}else names=[tok];if(names.length<1||names.length>MUSIC_MAX_CHORD)throw new Error('Music event '+(i+1)+' must contain 1–4 notes.');const chord=names.map(noteToMidi).sort((a,b)=>a-b);if(new Set(chord).size!==chord.length)throw new Error('Music event '+(i+1)+' repeats a note.');rankMusicEvent(chord);out.push(chord)}return out}


// Self-contained 3-D sticker renderer. World axes: +X R, +Y U, +Z F.
// A clockwise face turn is -90 degrees about its outward normal.
class CubeView {
  constructor(host, onMove) {
    this.host=host; this.onMove=onMove; this.yaw=-0.70; this.pitch=0.49;
    this.canvas=document.createElement('canvas'); this.canvas.setAttribute('aria-label','3D Rubik cube. Drag a face to turn it; drag the background to orbit.'); this.canvas.tabIndex=0;
    host.replaceChildren(this.canvas); this.ctx=this.canvas.getContext('2d');
    this.tokens=[]; this.stickers=this.solved(); this.serial=0; this.hit=[];
    this.resizeObserver=new ResizeObserver(()=>this.draw()); this.resizeObserver.observe(host);
    this.canvas.addEventListener('pointerdown',e=>this.down(e));
    this.canvas.addEventListener('pointermove',e=>this.move(e));
    this.canvas.addEventListener('pointerup',e=>this.up(e));
    this.canvas.addEventListener('pointercancel',()=>this.pointer=null);
    this.draw();
  }
  static faces={U:[0,1,0],R:[1,0,0],F:[0,0,1],D:[0,-1,0],L:[-1,0,0],B:[0,0,-1]};
  static colors={U:'#f4f4ef',R:'#de4147',F:'#20b66e',D:'#f6cd34',L:'#ff9036',B:'#3982e7'};
  dot(a,b){return a.reduce((s,x,i)=>s+x*b[i],0)}
  cross(a,b){return [a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]}
  basis(n){const u=Math.abs(n[1])===1?[1,0,0]:this.cross([0,1,0],n);return [u,this.cross(n,u)]}
  solved(){const out=[];for(const [f,n] of Object.entries(CubeView.faces)){const [u,v]=this.basis(n);for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++)out.push({p:n.map((x,k)=>x+i*u[k]+j*v[k]),n:[...n],color:CubeView.colors[f]})}return out}
  rotate(v,a,t){const c=Math.cos(t),s=Math.sin(t),d=this.dot(v,a),cross=this.cross(a,v);return v.map((x,i)=>x*c+cross[i]*s+a[i]*d*(1-c))}
  turnSpec(token){return {axis:CubeView.faces[token[0]],theta:token.endsWith('2')?-Math.PI:token.endsWith("'")?Math.PI/2:-Math.PI/2}}
  apply(token){const {axis,theta}=this.turnSpec(token);for(const s of this.stickers)if(this.dot(s.p,axis)>.5){s.p=this.rotate(s.p,axis,theta).map(Math.round);s.n=this.rotate(s.n,axis,theta).map(Math.round)}}
  inverse(token){return token.endsWith('2')?token:token.endsWith("'")?token[0]:token+"'";}
  view(v){const c=Math.cos(this.yaw),s=Math.sin(this.yaw),x=c*v[0]+s*v[2],z=-s*v[0]+c*v[2],p=Math.cos(this.pitch),q=Math.sin(this.pitch);return [x,p*v[1]-q*z,q*v[1]+p*z]}
  project(v,w,h){const [x,y,z]=this.view(v),scale=Math.min(w,h)*.166*8/(8-z);return [w/2+x*scale,h*.48-y*scale,z]}
  draw(axis=null,theta=0){
    if(!this.ctx)return;const w=this.host.clientWidth,h=this.host.clientHeight;if(!w||!h)return;const dpr=Math.min(devicePixelRatio||1,2),cw=Math.round(w*dpr),ch=Math.round(h*dpr);
    if(this.canvas.width!==cw||this.canvas.height!==ch){this.canvas.width=cw;this.canvas.height=ch;}
    const c=this.ctx;c.setTransform(dpr,0,0,dpr,0,0);c.clearRect(0,0,w,h);
    const polys=[];
    if(axis){
      for(let x=-1;x<=1;x++)for(let y=-1;y<=1;y++)for(let z=-1;z<=1;z++){
        if(!x&&!y&&!z)continue;const p=[x,y,z],moving=this.dot(p,axis)>.5;
        for(const n0 of Object.values(CubeView.faces)){
          // External stickered faces are rendered below; inner planes fill the layer gaps.
          if(this.dot(p,n0)>.5)continue;
          const [u,v]=this.basis(n0);let n=moving?this.rotate(n0,axis,theta):n0;if(this.view(n)[2]<=.01)continue;
          const center=p.map((a,i)=>a+n0[i]*.49);
          const outer=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([i,j])=>{let q=center.map((a,k)=>a+.49*(i*u[k]+j*v[k]));if(moving)q=this.rotate(q,axis,theta);return this.project(q,w,h)});
          polys.push({outer,z:outer.reduce((a,q)=>a+q[2],0)/4,n,p,color:'#0a1016',internal:true});
        }
      }
    }
    for(const st of this.stickers){
      const moving=axis&&this.dot(st.p,axis)>.5;
      let n=st.n,p=st.p;const [u,v]=this.basis(n);
      const center=p.map((x,i)=>x+n[i]*.498);
      const make=(r)=>[[-1,-1],[1,-1],[1,1],[-1,1]].map(([i,j])=>{let a=center.map((x,k)=>x+r*(i*u[k]+j*v[k]));if(moving)a=this.rotate(a,axis,theta);return this.project(a,w,h)});
      if(moving){n=this.rotate(n,axis,theta);p=this.rotate(p,axis,theta)}
      const vn=this.view(n);if(vn[2]<=.01)continue;
      const outer=make(.5),inner=make(.445);polys.push({outer,inner,z:outer.reduce((s,a)=>s+a[2],0)/4,n,p,color:st.color});
    }
    polys.sort((a,b)=>a.z-b.z);this.hit=polys.filter(p=>!p.internal);
    const poly=(points,fill,stroke=null,width=1)=>{c.beginPath();points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();c.fillStyle=fill;c.fill();if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke()}};
    for(const p of polys){poly(p.outer,'#080c10','#020405',1.1);if(!p.internal)poly(p.inner,p.color,'rgba(255,255,255,.17)',.65)}
  }
  async set(tokens,animate=true){
    const target=[...tokens],serial=++this.serial;
    let prefix=0;while(prefix<this.tokens.length&&prefix<target.length&&this.tokens[prefix]===target[prefix])prefix++;
    let steps=[...this.tokens.slice(prefix).reverse().map(t=>this.inverse(t)),...target.slice(prefix)];
    // During interruption reconstruct the last committed state, then animate the new target.
    this.stickers=this.solved();for(const t of this.tokens)this.apply(t);
    if(!animate||steps.length>22){this.stickers=this.solved();for(const t of target)this.apply(t);this.tokens=target;this.draw();return}
    // The committed target is updated per completed frame. In-flight cancellation starts from the last completed move.
    const initial=this.tokens.slice();let remainingUndo=initial.length-prefix;
    for(const t of steps){
      if(serial!==this.serial)return;
      const {axis,theta}=this.turnSpec(t),start=performance.now(),duration=steps.length>8?65:steps.length>3?110:185;
      const done=await new Promise(resolve=>{const frame=now=>{if(serial!==this.serial){resolve(false);return}const x=Math.min(1,(now-start)/duration),ease=x*x*(3-2*x);this.draw(axis,theta*ease);if(x===1)resolve(true);else requestAnimationFrame(frame)};requestAnimationFrame(frame)});
      if(!done||serial!==this.serial)return;
      this.apply(t);if(remainingUndo>0){this.tokens.pop();remainingUndo--}else this.tokens.push(t);
    }
    this.tokens=target;this.draw();
  }
  contains(poly,x,y){let inside=false;for(let i=0,j=poly.length-1;i<poly.length;j=i++){const [xi,yi]=poly[i],[xj,yj]=poly[j];if((yi>y)!==(yj>y)&&x<(xj-xi)*(y-yi)/(yj-yi)+xi)inside=!inside}return inside}
  down(e){if(e.button!==0&&e.pointerType==='mouse')return;this.canvas.focus({preventScroll:true});this.canvas.setPointerCapture(e.pointerId);const r=this.canvas.getBoundingClientRect(),x=e.clientX-r.left,y=e.clientY-r.top;const face=this.hit.slice().reverse().find(p=>this.contains(p.outer,x,y));this.pointer={id:e.pointerId,x,y,lastX:x,lastY:y,face:e.shiftKey?null:face};e.preventDefault()}
  move(e){if(!this.pointer||e.pointerId!==this.pointer.id)return;const r=this.canvas.getBoundingClientRect(),x=e.clientX-r.left,y=e.clientY-r.top,p=this.pointer;if(!p.face){this.yaw+=(x-p.lastX)*.009;this.pitch=Math.max(-1.45,Math.min(1.45,this.pitch+(y-p.lastY)*.009));this.draw()}p.lastX=x;p.lastY=y;}
  up(e){const p=this.pointer;this.pointer=null;if(!p||!p.face)return;const r=this.canvas.getBoundingClientRect(),dx=e.clientX-r.left-p.x,dy=e.clientY-r.top-p.y;if(Math.hypot(dx,dy)<12)return;
    const n=p.face.n.map(Math.round),f=Object.keys(CubeView.faces).find(k=>CubeView.faces[k].every((v,i)=>v===n[i]));if(!f)return;
    const center=this.project(n.map(x=>x*1.498),r.width,r.height);const rx=p.x-center[0],ry=p.y-center[1];const cross=rx*dy-ry*dx;
    this.onMove(f+(Math.abs(cross)<12?(dx+dy<0?"'":''):(cross<0?"'":'')));
  }
}

// All input routes share an ordered queue. Rendered state changes atomically;
// animations run independently and never block chess, piano or cube input.
let actionTail=Promise.resolve(), pending=0, cubeView=null, lastMove=null, flipped=false, promotion=null;
let copySerial=0, soundEnabled=true;
function enqueue(fn){
  pending++; $('engineBadge').textContent='Syncing…';$('engineBadge').className='badge';
  const run=actionTail.then(fn);actionTail=run.catch(e=>status(e.message||String(e),'bad')).finally(()=>{pending--;if(!pending){$('engineBadge').textContent='Ready · offline';$('engineBadge').className='badge good'}});
  return actionTail;
}
function reportError(e){status(e.message||String(e),'bad')}
function updateText(text,N,src){
  source=src;currentN=BigInt(N);$('mathLive').value=text;$('convText').value=text;
  if(universeMode==='physics'){const m=physicsData(N);$('physicsName').textContent=m.name;$('physicsNote').textContent=m.note;}
  if(universeMode==='text')$('escaped').textContent=textEscaped?'Exact JSON string · carriage returns and code units preserved':JSON.stringify(text);
  $('sourcePill').textContent='From: '+src.replace(/converter /,'').replace(/ meme example/,'').replace('Schrödinger seed','Schrödinger');
  const ns=currentN.toString();$('nPill').textContent='N = '+(ns.length>46?ns.slice(0,22)+'…'+ns.slice(-14)+' ('+ns.length+' digits)':ns);
  $('nPill').title=ns;$('lenPill').textContent=text.length+(universeMode==='text'?' UTF-16 units':' characters');
}
function renderBoard(){
  if(!game)return;const board=$('board');board.replaceChildren();const matrix=game.board(),legal=selected?game.moves({square:selected,verbose:true}):[];
  for(let r=0;r<8;r++)for(let c=0;c<8;c++){
    const row=flipped?7-r:r,col=flipped?7-c:c,sq='abcdefgh'[col]+(8-row),p=matrix[row][col],b=document.createElement('button');
    b.type='button';b.className='sq '+((row+col)%2?'dark':'light');b.dataset.square=sq;
    b.setAttribute('aria-label',sq+(p?' '+(p.color==='w'?'white ':'black ')+pieceNames[p.type]:''));
    if(p){const im=document.createElement('img');im.className='piece';im.src=pieceImages[p.color+p.type.toUpperCase()];im.alt='';im.draggable=false;b.append(im)}
    if(lastMove&&(lastMove.from===sq||lastMove.to===sq))b.classList.add('last');
    if(sq===selected)b.classList.add('selected');
    const m=legal.find(x=>x.to===sq);if(m)b.classList.add(m.captured?'capture':'target');
    if(game.inCheck()&&p?.type==='k'&&p.color===game.turn())b.classList.add('check');
    if(c===0){const label=document.createElement('span');label.className='coord rank';label.textContent=8-row;b.append(label)}
    if(r===7){const label=document.createElement('span');label.className='coord file';label.textContent='abcdefgh'[col];b.append(label)}
    board.append(b);
  }
  let msg=game.isCheckmate()?'Checkmate · '+(game.turn()==='w'?'Black':'White')+' wins':game.isDraw()?'Draw · game complete':(game.turn()==='w'?'White':'Black')+' to move'+(game.inCheck()?' · check':'');
  $('turnLine').textContent=msg+' · '+sans.length+(sans.length===1?' ply':' plies');
  $('nextGameBtn').hidden=!game.isGameOver();
  $('chessRoute').textContent=joinChess(sans,breaks)||'∅';$('convChess').value=joinChess(sans,breaks);
}
const pieceNames={p:'pawn',n:'knight',b:'bishop',r:'rook',q:'queen',k:'king'};
function replay(ch){let g=new Chess(), bset=new Set(ch.breaks);for(let i=0;i<ch.ucis.length;i++){if(bset.has(i))g=new Chess();const u=ch.ucis[i];g.move({from:u.slice(0,2),to:u.slice(2,4),promotion:u[4]||'q'})}return g}
function setChess(ch){
  game=replay(ch);sans=[...ch.sans];ucis=[...ch.ucis];breaks=[...ch.breaks];selected=null;promotion=null;$('promotionBox').hidden=true;
  const u=ucis.at(-1);lastMove=u?{from:u.slice(0,2),to:u.slice(2,4)}:null;renderBoard();
}
function renderCubeRoute(){$('cubeRoute').textContent=cubeTokens.join(' ')||'∅';$('convCube').value=cubeTokens.join(' ')}
function renderMusicRoute(){const txt=musicToText(musicEvents);$('musicRoute').textContent=txt||'∅';$('convMusic').value=txt;$('musicCount').textContent=musicEvents.length+' event'+(musicEvents.length===1?'':'s');renderChordDraft()}
function renderChordDraft(){const arr=[...chordDraft].sort((a,b)=>a-b);$('musicDraft').textContent='Chord: '+(arr.map(noteName).join(' + ')||'∅')+' · '+arr.length+'/4';$('commitChordBtn').disabled=!arr.length;document.querySelectorAll('.pianoKey').forEach(k=>k.classList.toggle('draft',chordDraft.has(Number(k.dataset.midi))))}
function buildPiano(){const piano=$('piano');piano.replaceChildren();let whiteIndex=0;const blackSet=new Set([1,3,6,8,10]);for(let midi=MUSIC_MIN;midi<=MUSIC_MAX;midi++){const pc=midi%12,black=blackSet.has(pc),key=document.createElement('button');key.type='button';key.className='pianoKey '+(black?'black':'white');key.dataset.midi=String(midi);const name=noteName(midi);key.setAttribute('aria-label',name);key.title=name;if(!black&&(pc===0||midi===MUSIC_MIN||midi===MUSIC_MAX))key.textContent=name;if(black)key.style.left=(whiteIndex*28-9)+'px';else{key.style.left=(whiteIndex*28)+'px';whiteIndex++}key.addEventListener('click',()=>pianoNoteInput(midi));piano.append(key)}piano.style.width=whiteIndex*28+'px';requestAnimationFrame(()=>{$('pianoScroll').scrollLeft= Math.max(0,piano.querySelector('[data-midi="60"]').offsetLeft-$('pianoScroll').clientWidth/2)})}
function highlightMusicNotes(notes){const set=new Set(notes);document.querySelectorAll('.pianoKey').forEach(k=>k.classList.toggle('active',set.has(Number(k.dataset.midi))))}
/* @inline data/harpsichord.js */
// FluidR3_GM General MIDI harpsichord render bank (88 notes), embedded below.
// Samples from MIDI.js Soundfonts, Creative Commons Attribution 3.0.
// https://github.com/gleitz/midi-js-soundfonts/tree/master/FluidR3_GM
// https://creativecommons.org/licenses/by/3.0/
let audioBus=null, audioGeneration=0, audioFallbacks=0, audioDecoded=0;
const sampleCache=new Map(), liveVoices=new Set();
const MAX_SAMPLE_CACHE=32, MAX_VOICES=20;
function ringTime(){return Number($('ringLength').value)||1.4}
function beatTime(){return 60/(Number($('musicTempo').value)||95)}
function buildAudioBus(ctx){
  const input=ctx.createGain(), dry=ctx.createGain(), wet=ctx.createGain(), convolver=ctx.createConvolver(),
    tone=ctx.createBiquadFilter(), compressor=ctx.createDynamicsCompressor(), master=ctx.createGain(), analyser=ctx.createAnalyser();
  input.gain.value=1;dry.gain.value=.9;wet.gain.value=.16;
  tone.type='lowpass';tone.frequency.value=4800;tone.Q.value=.2;
  // A small, deterministic stereo room. Early reflections followed by a short diffuse tail.
  const rate=ctx.sampleRate,n=Math.ceil(rate*.86),ir=ctx.createBuffer(2,n,rate);
  let seed=0x5f219acb;
  for(let c=0;c<2;c++){
    const d=ir.getChannelData(c);
    for(let i=0;i<n;i++){
      seed=(Math.imul(seed,1664525)+1013904223)>>>0;
      const t=i/rate,noise=seed/4294967296*2-1;
      d[i]=noise*Math.exp(-t*8.5)*(.55+.45*Math.min(t/.018,1))*.24;
    }
    for(const [t,a] of [[.019+c*.003,.42],[.037+c*.004,.27],[.061+c*.005,.16],[.092+c*.003,.10]])d[Math.floor(t*rate)]+=a;
  }
  convolver.buffer=ir;
  compressor.threshold.value=-12;compressor.knee.value=24;compressor.ratio.value=3;compressor.attack.value=.004;compressor.release.value=.18;
  master.gain.value=.86;analyser.fftSize=2048;
  input.connect(dry).connect(compressor);input.connect(convolver).connect(tone).connect(wet).connect(compressor);
  compressor.connect(master).connect(analyser).connect(ctx.destination);
  return {input,master,analyser};
}
async function ensureAudio(){
  if(!soundEnabled)return null;
  if(!audioCtx){
    const AC=window.AudioContext||window.webkitAudioContext;if(!AC)throw new Error('Web Audio is unavailable.');
    audioCtx=new AC();audioBus=buildAudioBus(audioCtx);
  }
  if(audioCtx.state==='suspended'||audioCtx.state==='interrupted')await audioCtx.resume();
  if(audioCtx.state!=='running')return null;
  if(soundEnabled){$('soundDot').classList.add('on');$('soundLabel').textContent='Sound on'}
  return audioCtx;
}
function peakOf(buffer){let peak=0;for(let c=0;c<buffer.numberOfChannels;c++){const a=buffer.getChannelData(c);for(let i=0;i<a.length;i++)peak=Math.max(peak,Math.abs(a[i]))}return peak}
function fallbackPluck(midi){
  // Rare decode fallback: damped harmonics of a plucked string.
  const sr=22050,buffer=audioCtx.createBuffer(1,Math.ceil(2.7*sr),sr),d=buffer.getChannelData(0),f=440*2**((midi-69)/12);
  const harmonics=Math.min(13,Math.floor(sr*.46/f)),baseDecay=1.6-(midi-21)/87*.95;
  for(let i=0;i<d.length;i++){const t=i/sr;let x=0;
    for(let h=1;h<=harmonics;h++){const a=Math.sin(h*Math.PI*.19)/(h**1.02);x+=a*Math.sin(2*Math.PI*f*h*t+.0008*h*h*t)*Math.exp(-t*(1/baseDecay+.72*(h-1)))}
    d[i]=x*.24*Math.min(1,t/.003);
  }
  return buffer;
}
function trimSampleCache(){
  while(sampleCache.size>MAX_SAMPLE_CACHE){
    const k=[...sampleCache].find(([,entry])=>entry.ready)?.[0];if(k===undefined)break;sampleCache.delete(k);
  }
}
function getHarpsichordSample(midi){
  const existing=sampleCache.get(midi);if(existing){sampleCache.delete(midi);sampleCache.set(midi,existing);return existing.promise}
  const entry={ready:false,promise:null};
  entry.promise=(async()=>{
    let buffer,kind='sample';
    try{
      const encoded=HARPSICHORD_BANK[midi-MUSIC_MIN];if(!encoded)throw Error('Sample missing');
      const data=Uint8Array.from(atob(encoded),c=>c.charCodeAt(0));
      buffer=await audioCtx.decodeAudioData(data.buffer);audioDecoded++;
    }catch(e){audioFallbacks++;kind='fallback';buffer=fallbackPluck(midi)}
    const peak=peakOf(buffer);entry.ready=true;trimSampleCache();return {buffer,peak,kind};
  })();
  sampleCache.set(midi,entry);trimSampleCache();return entry.promise;
}
function releaseVoice(voice,fade=.045){
  if(voice.released)return;voice.released=true;
  const now=audioCtx.currentTime;
  try{
    const g=voice.gain.gain;
    if(typeof g.cancelAndHoldAtTime==='function')g.cancelAndHoldAtTime(now);
    else {g.cancelScheduledValues(now);g.setValueAtTime(Math.max(.0001,g.value),now)}
    g.linearRampToValueAtTime(.0001,now+fade);
    voice.node.stop(now+fade+.012);
  }catch{}
}
function releaseVoices(kind=null){for(const voice of liveVoices)if(kind===null||voice.kind===kind)releaseVoice(voice)}
function scheduleHarpsichord(midi,sample,when,velocity,duration,kind){
  while([...liveVoices].filter(v=>!v.released).length>=MAX_VOICES){
    const oldest=[...liveVoices].find(v=>!v.released);if(!oldest)break;releaseVoice(oldest,.025);
  }
  const ctx=audioCtx,node=ctx.createBufferSource(),gain=ctx.createGain(),pan=ctx.createStereoPanner?ctx.createStereoPanner():null;
  node.buffer=sample.buffer;
  const d=Math.max(.1,Math.min(duration,sample.buffer.duration-.015)),fade=Math.min(.24,d*.22),amplitude=Math.min(3.4,velocity/Math.max(.015,sample.peak));
  gain.gain.setValueAtTime(.0001,when);gain.gain.linearRampToValueAtTime(amplitude,when+.004);
  gain.gain.setValueAtTime(amplitude,when+Math.max(.006,d-fade));gain.gain.linearRampToValueAtTime(.0001,when+d);
  node.connect(gain);
  if(pan){pan.pan.value=(midi-64.5)/87*.38;gain.connect(pan).connect(audioBus.input)}else gain.connect(audioBus.input);
  const voice={node,gain,pan,kind,released:false,midi};liveVoices.add(voice);
  node.onended=()=>{liveVoices.delete(voice);try{node.disconnect();gain.disconnect();pan?.disconnect()}catch{}};
  node.start(when);node.stop(when+d+.015);return voice;
}
async function synthChord(chord,{kind='live',serial=null,duration=ringTime()}={}){
  const generation=audioGeneration;
  if(!soundEnabled||!audioCtx||audioCtx.state!=='running'||!chord.length)return [];
  const samples=await Promise.all(chord.map(getHarpsichordSample));
  if(generation!==audioGeneration||!soundEnabled||audioCtx.state!=='running'||(serial!==null&&serial!==musicPlaySerial))return [];
  const when=audioCtx.currentTime+.009,velocity=.27/Math.sqrt(chord.length);
  return chord.map((m,i)=>scheduleHarpsichord(m,samples[i],when,velocity,duration,kind));
}
function cancelSequence(){musicPlaySerial++;releaseVoices('sequence');highlightMusicNotes([]);document.querySelectorAll('.scoreCell.playing').forEach(e=>e.classList.remove('playing'))}
function stopMusic(){cancelSequence();audioGeneration++;releaseVoices()}
async function playMusicSequence(events=musicEvents,withSound=true){
  cancelSequence();const serial=musicPlaySerial,list=events.map(e=>[...e]);if(!list.length)return;
  if(withSound)try{withSound=!!await ensureAudio()}catch{withSound=false}
  if(serial!==musicPlaySerial)return;
  // Decode one event ahead to minimize inter-chord gaps.
  if(withSound)void Promise.all(list[0].map(getHarpsichordSample)).catch(()=>{});
  for(let i=0;i<list.length;i++){
    if(serial!==musicPlaySerial)return;
    const chord=list[i];highlightMusicNotes(chord);
    if(withSound){
      await synthChord(chord,{kind:'sequence',serial});
      if(i+1<list.length)void Promise.all(list[i+1].map(getHarpsichordSample)).catch(()=>{});
    }
    if(serial!==musicPlaySerial)return;
    await new Promise(r=>setTimeout(r,beatTime()*1000));
  }
  if(serial===musicPlaySerial)highlightMusicNotes([]);
}
function setMusic(events,src){
  cancelSequence();musicEvents=events.map(e=>[...e]);chordDraft.clear();renderMusicRoute();
  if(events.length){
    highlightMusicNotes(events.at(-1));
    if(src!=='music'&&src!=='music undo'&&audioCtx&&$('scoreStyle').value==='raw')void synthChord(events.at(-1)).catch(reportError);
  }else stopMusic();
  try{refreshScore(src);if(events.length&&audioCtx&&soundEnabled&&$('scoreStyle').value!=='raw'&&!src.includes('music')&&!src.includes('MIDI')&&!src.includes('nonce'))void playScore(activeScore,{preview:true}).catch(reportError)}catch(e){activeScore=null;$('scoreMotif').textContent=e.message||String(e);$('scoreRoll').replaceChildren();$('scoreStats').textContent='Score unavailable for this input.'}
}
function muteAudio(){
  soundEnabled=false;stopMusic();$('soundDot').classList.remove('on');$('soundLabel').textContent='Enable sound';
}

/* @inline data/openings.js */
// QUBIT 6: reversible, four-voice tonal score grammar. Original N codecs are unchanged.
const SCORE_PPQ=480,SLOT=240,MAX_SCORE_SYMBOLS=24000;
const PROFILE={
 baroque:{name:'Baroque counterpoint',minor:false,tonics:[0,2,5,7],progress:[0,3,1,4,5,1,4,0]},
 pastoral:{name:'Pastoral major',minor:false,tonics:[0,5,7,9],progress:[0,2,3,0,5,1,4,0]},
 gallant:{name:'Gallant major',minor:false,tonics:[2,4,7,9],progress:[0,4,5,3,1,4,0,4]},
 fugue:{name:'Invention · minor',minor:true,tonics:[2,4,7,9],progress:[0,4,2,5,1,4,0,4]},
 solemn:{name:'Solemn minor',minor:true,tonics:[0,2,5,9],progress:[0,5,3,4,0,1,4,0]},
 cosmic:{name:'Nocturne · harmonic minor',minor:true,tonics:[2,4,7,9],progress:[0,2,5,3,1,4,0,4]},
 mechanical:{name:'Clockwork sequence',minor:false,tonics:[0,2,5,7],progress:[0,4,1,5,2,6,3,4]},
 apocalypse:{name:'Apocalypse · chromatic',minor:true,tonics:[0,1,2,6],progress:[0,6,1,4,0,6,4,0]}
};
// Additional score profiles. Existing 6.0 profiles are deliberately unchanged.
Object.assign(PROFILE,{
 royal:{name:'Royal procession · stately major',minor:false,tonics:[0,2,5,7],progress:[0,4,0,3,0,4,5,4],cadence:[3,1,4,0],rhythm:'royal',speed:.76,preview:4},
 duet:{name:'Royal duet · answering voices',minor:false,tonics:[0,2,5,7],progress:[0,4,0,4,3,1,4,0],cadence:[3,4,4,0],rhythm:'duet',speed:.92,preview:5},
 gothic:{name:'Haunted castle · harmonic minor',minor:true,tonics:[0,2,5,9],progress:[0,6,1,4,0,5,6,4],cadence:[6,1,4,0],diminished:[6,1],rhythm:'gothic',speed:.73,preview:5},
 missile:{name:'Launch sequence · accelerating tension',minor:true,tonics:[0,2,6,9],progress:[0,1,2,3,4,6,4,0],cadence:[1,6,4,0],diminished:[1,6],rhythm:'surge',speed:1.28,preview:6},
 trickster:{name:'Trickster · playful minor',minor:true,tonics:[2,4,7,9],progress:[0,4,5,6,0,3,2,4],cadence:[3,6,4,0],rhythm:'staccato',speed:1.14,preview:4},
 meadow:{name:'Cow pasture · gentle major',minor:false,tonics:[0,5,7,9],progress:[0,3,0,3,5,1,4,0],cadence:[3,0,4,0],rhythm:'pastoral',speed:.66,preview:4},
 requiem:{name:'Funeral march · dark minor',minor:true,tonics:[0,2,3,5],progress:[0,5,3,0,1,6,4,0],cadence:[5,1,4,0],diminished:[6],rhythm:'requiem',speed:.57,preview:6},
 miracle:{name:'Heavenly cadence · luminous major',minor:false,tonics:[0,2,5,7],progress:[0,3,5,4,1,3,4,0],cadence:[3,1,4,0],rhythm:'fanfare',speed:.85,preview:4},
 grotesque:{name:'Grob · crooked chromatic dance',minor:true,tonics:[0,1,3,6],scale:[0,1,3,5,6,8,11],progress:[0,1,6,2,0,4,6,0],diminished:[1,6],cadence:[1,6,4,0],rhythm:'grotesque',speed:1.16,preview:5},
 attack:{name:'Tactical fireworks · rapid minor',minor:true,tonics:[0,2,4,7],progress:[0,4,6,4,2,5,1,4],cadence:[1,6,4,0],rhythm:'surge',speed:1.22,preview:5},
 hammer:{name:'Sledgehammer · percussive ostinato',minor:true,tonics:[0,2,5,7],progress:[0,0,4,0,5,3,4,0],cadence:[0,3,4,0],rhythm:'hammer',speed:1.08,preview:4},
 loop:{name:'Commutator · repeating ostinato',minor:false,tonics:[0,2,5,7],progress:[0,4,0,4,0,4,0,4],cadence:[0,4,4,0],rhythm:'loop',speed:1.11,preview:4},
 sunburst:{name:'Sune · radiant ascending figures',minor:false,tonics:[0,2,5,7],progress:[0,1,2,3,4,5,4,0],cadence:[2,3,4,0],rhythm:'sunburst',speed:1.06,preview:5},
 reverseSun:{name:'Antisune · descending figures',minor:true,tonics:[2,4,7,9],progress:[5,4,3,2,1,0,4,0],cadence:[3,2,4,0],rhythm:'reverse',speed:.92,preview:5},
 permutation:{name:'Permutation · contrapuntal exchange',minor:false,tonics:[2,5,7,9],progress:[0,4,2,5,1,3,4,0],cadence:[1,3,4,0],rhythm:'duet',speed:1.02,preview:4},
 checker:{name:'Checkerboard · alternating symmetry',minor:false,tonics:[0,2,5,7],progress:[0,4,0,4,3,0,3,0],cadence:[0,4,4,0],rhythm:'checker',speed:.91,preview:6},
 superflip:{name:'Superflip · symmetric apocalypse',minor:true,tonics:[0,1,2,6],scale:[0,1,3,5,6,8,11],progress:[0,6,1,4,4,1,6,0],cadence:[6,1,4,0],diminished:[0,1,4,6],rhythm:'superflip',speed:.71,preview:6},
 victory:{name:'Solved · resolving fanfare',minor:false,tonics:[0,2,5,7],progress:[0,3,4,0,1,4,0,4],cadence:[3,1,4,0],rhythm:'fanfare',speed:.88,preview:4}
});
const CUBE_PATTERNS=[
 {tokens:"R2 L2 F2 B2 U2 D2",label:"Checkerboard · mirrored dance",profile:"checker"},
 {tokens:"U R2 F B R B2 R U2 L B2 R U' D' R2 F R' L B2 U2 F2",label:"Superflip · doomsday symmetry",profile:"superflip"}
];
const CHESS_MEME_NAMES=[
 [/bongcloud/i,'royal','Bongcloud · royal procession'],
 [/halloween/i,'gothic','Halloween Gambit · haunted castle'],
 [/stafford/i,'trickster','Stafford Gambit · the trap'],
 [/jerome/i,'attack','Jerome Gambit · reckless fireworks'],
 [/fried liver/i,'attack','Fried Liver · tactical fireworks'],
 [/traxler/i,'attack','Traxler Counterattack · double-edged'],
 [/englund/i,'trickster','Englund Gambit · mischievous trap'],
 [/grob/i,'grotesque','Grob · crooked dance'],
 [/tennison/i,'missile','Tennison Gambit · launch preparation'],
 [/sodium|durkin/i,'grotesque','Sodium Attack · crooked march'],
 [/hammerschlag/i,'hammer','Hammerschlag · hammer time'],
 [/hippopotamus/i,'meadow','Hippopotamus · pastoral procession'],
 [/orangutan|sokolsky|polish opening/i,'trickster','Orangutan · sideways dance'],
 [/latvian gambit/i,'attack','Latvian Gambit · tactical storm'],
 [/blackburne.shilling/i,'trickster','Blackburne Shilling · the trap']
];
const WHITE_COW=['d3','e3','b3','g3'],BLACK_COW=['d6','e6','b6','g6'];
const ICBM_PRIMARY=['e4','d5','Nf3','dxe4','Ng5','Nf6','d3','exd3','Bxd3','h6','Nxf7','Kxf7','Bg6+','Kxg6','Qxd8'];
const ICBM_RETI=['Nf3','d5','e4',...ICBM_PRIMARY.slice(3)];
const MEME_EXAMPLES=[
 ['chess','Bongcloud · royal procession','e4 e5 Ke2'],
 ['chess','Double Bongcloud · royal duet','e4 e5 Ke2 Ke7'],
 ['chess','Cow · pastoral','e3 d5 d3 e5 Nd2 Nf6 Ne2 Nc6 Nb3 Bd6 Ng3'],
 ['chess','Halloween Gambit','e4 e5 Nf3 Nc6 Nc3 Nf6 Nxe5'],
 ['chess','Stafford Gambit','e4 e5 Nf3 Nf6 Nxe5 Nc6'],
 ['chess','Jerome Gambit','e4 e5 Nf3 Nc6 Bc4 Bc5 Bxf7+'],
 ['chess','Fried Liver','e4 e5 Nf3 Nc6 Bc4 Nf6 Ng5 d5 exd5 Nxd5 Nxf7'],
 ['chess','ICBM · launch finale',ICBM_PRIMARY.join(' ')],
 ['chess','Botez-style queen loss','e4 d5 Qh5 Nf6 Qxd5 Nxd5'],
 ['chess','Google en passant','e4 a6 e5 d5 exd6'],
 ['chess','Grob','g4'],
 ['chess','Fool’s mate','f3 e5 g4 Qh4#'],
 ['chess','Scholar’s mate','e4 e5 Qh5 Nc6 Bc4 Nf6 Qxf7#'],
 ['cube','Sexy move',"R U R' U'"],
 ['cube','Sexy move × 6',Array(6).fill("R U R' U'").join(' ')],
 ['cube','Sledgehammer',"R' F R F'"],
 ['cube','Sune',"R U R' U R U2 R'"],
 ['cube','Antisune',"R U2 R' U' R U' R'"],
 ['cube','T permutation',"R U R' U' R' F R2 U' R' U' R U R' F'"],
 ['cube','Jb permutation',"R U R' F' R U R' U' R' F R2 U' R' U'"],
 ['cube','Y permutation',"F R U' R' U' R U R' F' R U R' U' R' F R F'"],
 ['cube','H permutation',"R2 F2 B2 L2 D' R2 F2 B2 L2"],
 ...CUBE_PATTERNS.map(x=>['cube',x.label,x.tokens])
];
function cubeSignature(stickers){return stickers.map(s=>s.p.join(',')+'/'+s.n.join(',')+'/'+s.color).sort().join('|')}
function replayCubeState(tokens){const c=Object.create(CubeView.prototype);c.stickers=c.solved();for(const t of tokens)c.apply(t);return c}
let patternSignatures=null;
function identifyCubeMeme(tokens){
 if(!tokens.length)return {profile:'baroque',label:'Cube · solved'};
 const c=replayCubeState(tokens),joined=tokens.join(' '),sig=cubeSignature(c.stickers);
 if(!patternSignatures)patternSignatures=CUBE_PATTERNS.map(x=>({...x,sig:cubeSignature(replayCubeState(x.tokens.split(' ')).stickers)}));
 const pattern=patternSignatures.find(p=>p.sig===sig);if(pattern)return {profile:pattern.profile,label:pattern.label};
 const ends=x=>joined===x||joined.endsWith(' '+x);
 if(ends(Array(6).fill("R U R' U'").join(' ')))return {profile:'loop',label:'Sexy move × 6 · sixfold identity'};
 if(c.stickers.every(st=>Object.keys(CubeView.faces).some(f=>CubeView.faces[f].every((x,i)=>x===st.n[i])&&CubeView.colors[f]===st.color)))return {profile:'victory',label:'Solved cube · victory cadence'};
 const match=CUBE_MOTIFS.find(([a])=>ends(a));if(match)return {profile:match[2],label:match[1]};
 return {profile:tokens.at(-1)?.endsWith('2')?'solemn':'mechanical',label:'Cube · '+tokens.at(-1)};
}
function currentChessGame(moves){const g=new Chess();try{for(const m of moves){if(g.isGameOver())g.reset();g.move(m)}}catch{return null}return g}
const sanStarts=(san,pattern)=>pattern.every((m,i)=>san[i]===m);
function identifyChessMeme(san,detail,gameHint=null){
 const g=gameHint||currentChessGame(san),hist=g?.history({verbose:true})||[],last=san.at(-1)||'',recent=hist.at(-1)||detail;
 const current=hist.length?hist.map(x=>x.san):san;
 // The precise ICBM trap is recognized even on the queen-capture finale.
 const missile=[ICBM_PRIMARY,ICBM_RETI].find(p=>current.length>=9&&current.length<=p.length&&sanStarts(current,p.slice(0,current.length)));
 if(missile){return {profile:'missile',label:current.length>=missile.length?'ICBM Gambit · launch complete':'ICBM Gambit · launch sequence'};}
 if(last.includes('#')){
  if(sanStarts(current,['f3','e5','g4','Qh4#'])||sanStarts(current,['g4','e5','f3','Qh4#']))return {profile:'superflip',label:'Fool’s mate · instant apocalypse'};
  if(current.length===7&&/^Qxf7#$/.test(last))return {profile:'attack',label:'Scholar’s mate · theatrical finale'};
  return {profile:'apocalypse',label:'Checkmate · final cadence'};
 }
 if(recent?.isEnPassant?.()||recent?.flags?.includes('e'))return {profile:'miracle',label:'Google en passant · holy cadence'};
 if(recent?.captured==='q'){
  if(hist.at(-2)?.captured==='q')return {profile:'duet',label:'Queen trade · balanced duet'};
  return {profile:'requiem',label:'Queen lost · Botez-inspired funeral'};
 }
 // Explicit king walks within the first 3 turns, rather than relying on the ECO name.
 if(sanStarts(current,['f3','e5','Kf2']))return {profile:'hammer',label:'Hammerschlag · hammer time'};
 const early=hist.slice(0,6),walk=(color,from,to)=>early.some(m=>m.color===color&&m.piece==='k'&&m.from===from&&m.to===to);
 const white=walk('w','e1','e2')||walk('w','e1','f2'),black=walk('b','e8','e7')||walk('b','e8','f7');
 if((white&&black)||sanStarts(current,['e4','e5','Ke2','Ke7']))return {profile:'duet',label:'Double Bongcloud · royal duet'};
 if(white||black||sanStarts(current,['e4','e5','Ke2']))return {profile:'royal',label:'Bongcloud · royal procession'};
 if(g&&hist.length<=22){
  const cow=(color,squares)=>squares.every((sq,i)=>{const p=g.get(sq);return p?.color===color&&p?.type===(i<2?'p':'n')});
  if(cow('w',WHITE_COW)||cow('b',BLACK_COW))return {profile:'meadow',label:'The Cow · peaceful pasture'};
 }
 const opening=identifyOpening(current);if(opening){const entry=CHESS_MEME_NAMES.find(([re])=>re.test(opening.name));if(entry)return {profile:entry[1],label:opening.eco+' · '+entry[2]};}
 return null;
}

const CUBE_MOTIFS=[
 ["R U R' U' R' F R2 U' R' U' R U R' F'",'T permutation · exchange fugue','permutation'],
 ["R U R' F' R U R' U' R' F R2 U' R' U'",'Jb permutation · elegant exchange','permutation'],
 ["F R U' R' U' R U R' F' R U R' U' R' F R F'",'Y permutation · angular exchange','grotesque'],
 ["R2 F2 B2 L2 D' R2 F2 B2 L2",'H permutation · symmetric march','checker'],
 ["F R U R' U' F'","OLL cross · bright cadence","miracle"],
 ["R U R' U R U2 R'","Sune · ascending sunburst","sunburst"],
 ["R U2 R' U' R U' R'","Antisune · descending answer","reverseSun"],
 ["R U R' U' R U R' U'","Sexy move × 2 · ostinato","loop"],
 ["R U R' U'","Sexy move · commutator","loop"],
 ["R' F R F'","Sledgehammer · heavy ostinato","hammer"],
 ["F U R U' R' F'","OLL cross (variant)","miracle"],
 ["R2 U2 R2 U2 R2 U2","Half-turn sequence","checker"]
].sort((a,b)=>b[0].split(' ').length-a[0].split(' ').length);
const OPENING_TRIE=new Map();
for(const [eco,name,moves] of OPENING_DATA)OPENING_TRIE.set(moves,{eco,name});
function identifyOpening(moves){let prefix='',best=null;for(const m of moves.slice(0,80)){prefix+=(prefix?' ':'')+m;const hit=OPENING_TRIE.get(prefix);if(hit)best=hit}return best}
function openingProfile(opening){if(!opening)return 'baroque';const n=opening.name.toLowerCase();
 if(/gambit|attack|sicilian|dragon|king.s indian|benoni/.test(n))return 'gallant';
 if(/berlin|petrov|caro-kann|slav|french/.test(n))return 'solemn';
 if(/italian|ruy lopez|spanish|catalan|english/.test(n))return 'pastoral';
 return ['baroque','gallant','pastoral','fugue','solemn'][opening.eco.charCodeAt(0)-65]||'baroque';
}
function identifyMath(text){const t=text.replace(/\s/g,'');
 if(((t.includes('ħ')||t.includes('ℏ')||t.includes('hbar'))&&(t.includes('ψ')||t.includes('psi'))&&(t.includes('Ĥ')||t.includes('∂')||t.includes('H')))||/schr[oö]dinger/i.test(t))return {profile:'cosmic',label:'Schrödinger equation'};
 if(/E=mc(?:\^?2|²)|E=\(m·\(c\^2\)\)/i.test(t))return {profile:'gallant',label:'Mass–energy equivalence'};
 if(/e\^\(?i(?:π|pi)\)?\+1=0|Euler/i.test(t))return {profile:'pastoral',label:'Euler motif'};
 if(/entropy|S=k|S=−k|S=-k/i.test(t))return {profile:'apocalypse',label:'Entropy motif'};
 if(/maxwell|∇[·×]|curl/i.test(t))return {profile:'mechanical',label:'Field equation motif'};
 if(/dirac|γ[μµ]|gamma/i.test(t))return {profile:'fugue',label:'Dirac motif'};
 if(/klein.gordon|□|d.alembert/i.test(t))return {profile:'solemn',label:'Wave equation motif'};
 if(/F=ma|F=\(m·a\)|Newton/i.test(t))return {profile:'gallant',label:'Newton motif'};
 if(/Hamilton|Ĥ|H=/.test(t))return {profile:'cosmic',label:'Hamiltonian motif'};
 if(/Fourier|∫|\int/i.test(t))return {profile:'mechanical',label:'Integral transform motif'};
 if(t.includes('⊗')||t.includes('['))return {profile:'fugue',label:'Tensor / commutator motif'};
 if(t.includes('∂'))return {profile:'cosmic',label:'Differential equation motif'};
 if(t.includes('⟨'))return {profile:'pastoral',label:'Inner-product motif'};
 return {profile:'baroque',label:'Canonical equation'};
}
function cubeIsSolved(tokens){
 if(!tokens.length)return true;
 const c=Object.create(CubeView.prototype);c.stickers=c.solved();for(const t of tokens)c.apply(t);
 return c.stickers.every(st=>Object.keys(CubeView.faces).some(f=>CubeView.faces[f].every((x,i)=>x===st.n[i])&&CubeView.colors[f]===st.color));
}
function selectProfile(mode,src,san,cube,eq,terminal=false,detail=null,gameHint=null){
 if(mode==='bach')return {profile:'baroque',label:'Bach-inspired counterpoint'};
 if(mode==='apocalypse')return {profile:'apocalypse',label:'Apocalypse'};
 if(mode==='raw')return {profile:'baroque',label:'Cipher notes · score available'};
 const via=String(src).toLowerCase();
 if(universeMode==='physics'&&(via.includes('physics')||via.includes('schr')||via==='mode switch'||via.includes('MIDI import'.toLowerCase()))){const m=physicsData(physicsParse(eq));return {profile:m.profile,label:m.name};}
 if(via.includes('schr')||via.includes('equation')||via.includes('text')||via.includes('math')||via==='mode switch')return identifyMath(eq);
 if(via.includes('cube'))return identifyCubeMeme(cube);
 if(via.includes('chess')){
  const last=san.at(-1)||'',meme=identifyChessMeme(san,detail,gameHint);if(meme)return meme;
  if(last.includes('#'))return {profile:'apocalypse',label:'Checkmate · final cadence'};
  if(last.includes('+'))return {profile:'fugue',label:'Check · tension'};
  if(detail?.promotion)return {profile:'gallant',label:'Promotion · triumph'};
  if(last==='O-O'||last==='O-O-O')return {profile:'pastoral',label:'Castling · settled harmony'};
  if(last.includes('x')&&san.length>8)return {profile:detail?.captured==='r'?'apocalypse':'fugue',label:'Capture · tension and resolution'};
  const op=identifyOpening(san);if(op)return {profile:openingProfile(op),label:op.eco+' · '+op.name};
  return {profile:'baroque',label:'Chess · developing position'};
 }
 if(via.includes('music'))return {profile:'pastoral',label:'Keyboard motif'};
 if(via==='reset')return {profile:'baroque',label:'Opening cadence'};
 const op=identifyOpening(san);return op?{profile:openingProfile(op),label:op.eco+' · '+op.name}:identifyMath(eq);
}
function bytesCat(...parts){const n=parts.reduce((s,p)=>s+p.length,0),a=new Uint8Array(n);let i=0;for(const p of parts){a.set(p,i);i+=p.length}return a}
const toHex=b=>[...b].map(x=>x.toString(16).padStart(2,'0')).join('');
function fromHex(s){if(typeof s!=='string'||s.length%2||!/^[0-9a-f]*$/i.test(s))throw Error('Invalid hexadecimal metadata.');return Uint8Array.from(s.match(/../g)||[],x=>parseInt(x,16))}
function hmac256(key,message){let k=enc.encode(key);if(k.length>64)k=sha256Fallback(k);const a=new Uint8Array(64).fill(0x36),b=new Uint8Array(64).fill(0x5c);for(let i=0;i<k.length;i++){a[i]^=k[i];b[i]^=k[i]}return sha256Fallback(bytesCat(b,sha256Fallback(bytesCat(a,enc.encode(message)))))}
function sameString(a,b){if(typeof a!=='string'||typeof b!=='string'||a.length!==b.length)return false;let d=0;for(let i=0;i<a.length;i++)d|=a.charCodeAt(i)^b.charCodeAt(i);return d===0}
function scoreSeed(key,nonce,profile){const h=hmac256(key,JSON.stringify(['QUBIT6 score v1',nonce,profile]));let s=0n;for(let i=0;i<8;i++)s=(s<<8n)|BigInt(h[i]);return s||0x9e3779b97f4a7c15n}
function makeRng(seed){let s=seed;return n=>{s=next64(s);return Number(s%BigInt(n))}}
function octalDigits(N){let x=BigInt(N);if(x<0n)throw Error('Negative score rank.');const a=[];while(x){if(a.length>=MAX_SCORE_SYMBOLS)throw Error('Score exceeds the composition limit.');a.push(Number((x-1n)%8n));x=(x-1n)/8n}return a}
function digitsRank(a){let N=0n;for(let i=a.length-1;i>=0;i--){if(a[i]<0||a[i]>7||!Number.isInteger(a[i]))throw Error('Invalid score symbol.');N=1n+BigInt(a[i])+8n*N}return N}
function pitchPool(pcs,lo,hi){const set=new Set(pcs.map(p=>(p%12+12)%12));return Array.from({length:hi-lo+1},(_,i)=>lo+i).filter(n=>set.has(n%12))}
function closest(pool,center,n=1){return [...pool].sort((a,b)=>Math.abs(a-center)-Math.abs(b-center)||a-b).slice(0,n).sort((a,b)=>a-b)}
function chordPC(profile,tonic,degree){
 const scale=profile.scale||(profile.minor?[0,2,3,5,7,8,11]:[0,2,4,5,7,9,11]),pc=i=>tonic+scale[(i+7)%7];
 if(profile.diminished?.includes(degree))return [pc(degree),pc(degree)+3,pc(degree)+6,pc(degree)+9];
 if(profile===PROFILE.apocalypse&&(degree===6||degree===1))return [pc(degree),pc(degree)+3,pc(degree)+6,pc(degree)+9];
 return [pc(degree),pc(degree+2),pc(degree+4)];
}
function scoreMachine(meta,key,input,decode=false){
 const p=PROFILE[meta.profile];if(!p)throw Error('Unknown composition style.');
 const count=decode?meta.count:input.length;if(!Number.isInteger(count)||count<0||count>MAX_SCORE_SYMBOLS)throw Error('Invalid score length.');
 const rng=makeRng(scoreSeed(key,meta.nonce,meta.profile));const tonic=p.tonics[rng(p.tonics.length)],frames=[],events=[],digits=[];
 let lastS=72+tonic%5,lastT=55,lastA=63,lastB=43;
 const add=(f,ch,n,offset,dur,vel)=>events.push({tick:f*SLOT+offset,dur,channel:ch,midi:n,velocity:vel});
 function frame(i,digit,cadence=false){
  const beat=i%4,bar=Math.floor(i/4),deg=cadence?(p.cadence||[1,4,4,0])[i-count]:p.progress[bar%p.progress.length],pcs=chordPC(p,tonic,deg);
  const scale=(p.scale||(p.minor?[0,2,3,5,7,8,11]:[0,2,4,5,7,9,11])).map(x=>x+tonic);
  // Strong beats use chord tones; weak beats allow stepwise passing tones.
  const sPool=pitchPool(beat%2===0||cadence?pcs:scale,66,89),sNoRepeat=sPool.filter(x=>x!==lastS),
    sChoices=closest(p.minor&&meta.profile==='apocalypse'?sPool:sNoRepeat.length>=4?sNoRepeat:sPool,lastS,4);
  const tPool=pitchPool(pcs,48,59),tNoRepeat=tPool.filter(x=>x!==lastT),tChoices=closest(tNoRepeat.length>=2?tNoRepeat:tPool,lastT,2);
  if(sChoices.length<4||tChoices.length<2)throw Error('Score range invariant failed.');
  const perm=[0,1,2,3,4,5,6,7];for(let j=7;j>0;j--){const k=rng(j+1);[perm[j],perm[k]]=[perm[k],perm[j]]}
  let pair;
  if(cadence){pair=(i-count===3?closest(sChoices,72+tonic,1)[0]:closest(sChoices,lastS,1)[0]);pair=sChoices.indexOf(pair)*2+(Math.abs(tChoices[0]-lastT)<=Math.abs(tChoices[1]-lastT)?0:1)}
  else if(decode){const r=input[i],si=sChoices.indexOf(r.s),ti=tChoices.indexOf(r.t);if(si<0||ti<0)throw Error('MIDI carrier note is outside its harmonic grammar at symbol '+(i+1)+'.');pair=si*2+ti;digits.push(perm.indexOf(pair))}
  else{pair=perm[digit];digits.push(digit)}
  const s=cadence&&i===count+3?closest(pitchPool([tonic],66,85),72+tonic,1)[0]:sChoices[Math.floor(pair/2)],t=tChoices[pair%2],aPool=pitchPool(pcs,60,65);
  const a=closest(aPool.length?aPool:pitchPool(scale,60,65),lastA,1)[0];
  const bassPC=beat===2&&!cadence?pcs[2]:pcs[0];const b=closest(pitchPool([bassPC],34,47),lastB,1)[0];
  const final=cadence&&i===count+3;const dur=final?SLOT*3:beat%2===0?SLOT-8:SLOT-23;
  if(!p.rhythm){
  const ornament=!cadence&&meta.profile!=='apocalypse'&&(beat===1||beat===3)&&i%8!==7;
  if(ornament){
   const neighbors=pitchPool(scale,66,89).filter(n=>n!==s);const direction=(i%8<4?1:-1),step=closest(neighbors.filter(n=>(n-s)*direction>0).length?neighbors.filter(n=>(n-s)*direction>0):neighbors,s,1)[0];
   add(i,0,s,0,SLOT/2-6,beat===1?81:75);add(i,0,step,SLOT/2,SLOT/2-12,64);
  }else add(i,0,s,0,dur,beat===0?83:77);
  add(i,2,t,0,final?SLOT*3:SLOT-9,69);
  // Alto enters on alternate offbeats; bass alternates roots and fifths.
  if(beat%2===0||cadence)add(i,1,a,0,final?SLOT*3:SLOT*2-12,65);
  else if(lastA!==a)add(i,1,a,SLOT/2,SLOT/2-8,58);
  if(beat%2===0||cadence)add(i,3,b,0,final?SLOT*3:cadence?SLOT-12:SLOT*2-14,77);
  }else{
   const style=p.rhythm,accent=beat%2===0,heavy=['gothic','hammer','requiem','superflip'].includes(style),short=['staccato','grotesque','hammer','checker','loop'].includes(style);
   const neigh=(pitch,direction)=>{const ns=pitchPool(scale,66,89).filter(n=>n!==pitch),dir=ns.filter(n=>(n-pitch)*direction>0);return closest(dir.length?dir:ns,pitch,1)[0]};
   const flourish=!final&&(!cadence||['royal','surge','fanfare','sunburst','reverse'].includes(style))&&(
     (style==='royal'&&beat===0)|| (style==='duet'&&beat===1)|| (style==='pastoral'&&beat===3)||
     (style==='surge'&&(!accent||cadence))|| (style==='fanfare'&&beat===2)||
     (style==='sunburst'&&beat%2===1)|| (style==='reverse'&&beat%2===1)|| (style==='grotesque'&&beat===1));
   const vel=style==='requiem'?64:style==='pastoral'?68:style==='surge'?Math.min(104,70+beat*8+(cadence?10:0)):heavy?88+(accent?6:0):accent?85:73;
   if(flourish){
     const direction=style==='reverse'?-1:style==='grotesque'&&beat%2===1?-1:1,offset=style==='royal'?SLOT*3/4:style==='surge'?SLOT/2:SLOT/2;
     add(i,0,s,0,offset-9,vel);add(i,0,neigh(s,direction),offset,SLOT-offset-10,Math.max(48,vel-15));
   }else add(i,0,s,0,final?SLOT*3:short?Math.round(SLOT*.65):dur,vel);
   const tenorDuration=final?SLOT*3:short?SLOT*.65:SLOT-12;
   add(i,2,t,0,Math.round(tenorDuration),style==='duet'?(accent?62:85):style==='requiem'?56:short?74:68);
   // Support different textures in the non-carrier voices.
   const altoVoice=(offset,length,velocity,n=a)=>add(i,1,n,offset,Math.round(length),velocity);
   const bassVoice=(offset,length,velocity,n=b)=>add(i,3,n,offset,Math.round(length),velocity);
   if(final){altoVoice(0,SLOT*3,heavy?75:65);bassVoice(0,SLOT*3,heavy?94:82)}
   else if(style==='royal'){
     if(accent||cadence){altoVoice(0,SLOT*1.85,68);bassVoice(0,SLOT*1.83,88)}
     else altoVoice(SLOT*.75,SLOT*.2,52);
   }else if(style==='duet'){
     altoVoice(accent?SLOT/2:0,SLOT*.45,accent?61:72);if(accent||cadence)bassVoice(0,SLOT*1.9,74);
   }else if(style==='pastoral'){
     if(accent||cadence){bassVoice(0,SLOT*1.85,62);altoVoice(SLOT/2,SLOT*1.25,53)}
     else altoVoice(SLOT/2,SLOT*.45,47);
   }else if(style==='requiem'){
     if(accent||cadence){bassVoice(0,SLOT*1.85,84);altoVoice(0,SLOT*1.85,52)}
   }else if(style==='gothic'||style==='superflip'){
     if(accent||cadence){bassVoice(0,SLOT*1.9,94);altoVoice(0,SLOT*1.8,77)}
     else altoVoice(SLOT/2,SLOT*.44,66);
   }else if(style==='surge'){
     bassVoice(0,SLOT*.76,86+(cadence?8:0));altoVoice(beat%2?SLOT/2:0,SLOT*.42,70+beat*3);
   }else if(style==='hammer'){
     bassVoice(0,SLOT*.42,102);bassVoice(SLOT/2,SLOT*.42,86);altoVoice(0,SLOT*.56,73);
   }else if(style==='checker'||style==='loop'){
     bassVoice(0,SLOT*.64,accent?85:61);altoVoice(accent?0:SLOT/2,SLOT*.43,accent?68:60);
   }else if(style==='staccato'||style==='grotesque'){
     bassVoice(0,SLOT*.5,accent?76:58);altoVoice(SLOT/2,SLOT*.42,67);
   }else{
     if(accent||cadence){bassVoice(0,SLOT*1.86,81);altoVoice(0,SLOT*1.8,65)}
     else altoVoice(SLOT/2,SLOT*.44,58);
   }
  }
  frames.push({s,a,t,b,degree:deg,beat:i,cadence});lastS=s;lastT=t;lastA=a;lastB=b;
 }
 for(let i=0;i<count;i++)frame(i,decode?null:input[i]);
 for(let i=count;i<count+4;i++)frame(i,0,true);
 // Canonicalize same-channel overlaps at cadence / offbeat transitions.
 events.sort((a,b)=>a.tick-b.tick||a.channel-b.channel||a.midi-b.midi);
 const active=new Map();for(const e of events){const prior=active.get(e.channel);if(prior&&prior.tick+prior.dur>e.tick)prior.dur=e.tick-prior.tick;active.set(e.channel,e)}
 return {meta:{...meta,count,tonic},events,frames,digits};
}
function scoreTag(meta,N,key){const {v,profile,nonce,mode,count,private:priv,salt,iv,label}=meta;return toHex(hmac256(key,JSON.stringify([v,profile,nonce,mode,count,!!priv,salt||'',iv||'',label||'',N.toString(16)]))).slice(0,32)}
function buildScore(N,{profile='baroque',label='',mode='math',nonce,key,priv=false,salt='',iv=''}={}){
 const digits=octalDigits(N),meta={v:1,profile,label,mode,nonce,count:digits.length,private:priv,salt,iv};
 meta.tag=scoreTag(meta,N,key);return scoreMachine(meta,key,digits,false);
}
function compareScoreEvents(a,b){const sort=x=>x.map(e=>[e.tick,e.dur,e.channel,e.midi]).sort((a,b)=>a[0]-b[0]||a[2]-b[2]||a[3]-b[3]||a[1]-b[1]);return JSON.stringify(sort(a))===JSON.stringify(sort(b))}
function decodeScore(meta,events,key){
 validateScoreMeta(meta);const carrier=[],lead=new Map(),tenor=new Map();for(const e of events){if(e.channel===0){if(lead.has(e.tick))throw Error('Duplicate soprano event.');lead.set(e.tick,e.midi)}if(e.channel===2){if(tenor.has(e.tick))throw Error('Duplicate tenor event.');tenor.set(e.tick,e.midi)}}
 for(let i=0;i<meta.count;i++){if(!lead.has(i*SLOT)||!tenor.has(i*SLOT))throw Error('Missing carrier note at symbol '+(i+1)+'.');carrier.push({s:lead.get(i*SLOT),t:tenor.get(i*SLOT)})}
 const score=scoreMachine(meta,key,carrier,true),N=digitsRank(score.digits);
 if(!sameString(meta.tag,scoreTag(meta,N,key)))throw Error('Score authentication failed. Check the secret key or file integrity.');
 if(meta.tonic!==score.meta.tonic||!compareScoreEvents(events,score.events))throw Error('The score differs from the canonical MIDI arrangement.');
 return N;
}
function validateScoreMeta(m){
 if(!m||m.v!==1||!PROFILE[m.profile]||!['math','physics','text'].includes(m.mode)||typeof m.nonce!=='string'||!m.nonce||m.nonce.length>256||typeof m.tag!=='string'||!/^[0-9a-f]{32}$/.test(m.tag)||!Number.isInteger(m.count)||m.count<0||m.count>MAX_SCORE_SYMBOLS)throw Error('Invalid or unsupported QUBIT MIDI header.');
 if(m.private&&(!/^[0-9a-f]{32}$/.test(m.salt)||!/^[0-9a-f]{24}$/.test(m.iv)))throw Error('Invalid private MIDI header.');
}
function vlq(n){if(!Number.isInteger(n)||n<0||n>0xfffffff)throw Error('MIDI timing out of range.');const a=[n&127];while(n>>=7)a.unshift((n&127)|128);return a}
const u32=n=>[(n>>>24)&255,(n>>>16)&255,(n>>>8)&255,n&255];
function midiEncode(score,bpm=95){
 const tempo=Math.round(60000000/Math.max(20,Math.min(300,bpm*(PROFILE[score.meta.profile]?.speed||1)))),header=enc.encode('QUBIT6:'+JSON.stringify(score.meta)),track=[];
 track.push(0,255,1,...vlq(header.length),...header,0,255,81,3,(tempo>>>16)&255,(tempo>>>8)&255,tempo&255,0,255,88,4,4,2,24,8);
 for(let c=0;c<4;c++)track.push(0,0xc0+c,6);
 const stream=[];for(const e of score.events){stream.push({tick:e.tick,on:true,ch:e.channel,n:e.midi,v:e.velocity},{tick:e.tick+e.dur,on:false,ch:e.channel,n:e.midi,v:0})}
 stream.sort((a,b)=>a.tick-b.tick||Number(a.on)-Number(b.on)||a.ch-b.ch||a.n-b.n);
 let last=0;for(const e of stream){track.push(...vlq(e.tick-last),(e.on?0x90:0x80)+e.ch,e.n,e.v);last=e.tick}
 track.push(0,255,47,0);return Uint8Array.from([77,84,104,100,0,0,0,6,0,0,0,1,1,224,77,84,114,107,...u32(track.length),...track]);
}
function midiParse(data){
 const b=data instanceof Uint8Array?data:new Uint8Array(data);if(b.length<22||b.length>12e6)throw Error('Invalid or oversized MIDI file.');
 const view=new DataView(b.buffer,b.byteOffset,b.byteLength),str=(p,n)=>String.fromCharCode(...b.slice(p,p+n)),len=view.getUint32(4),fmt=view.getUint16(8),tracks=view.getUint16(10),ppq=view.getUint16(12);
 if(str(0,4)!=='MThd'||len<6||tracks<1||tracks>32||fmt>1||ppq!==SCORE_PPQ)throw Error('Expected a QUBIT MIDI file with 480 PPQ.');
 let pos=8+len,meta=null;const events=[];
 for(let tr=0;tr<tracks;tr++){
  if(pos+8>b.length||str(pos,4)!=='MTrk')throw Error('Invalid MIDI track.');const end=pos+8+view.getUint32(pos+4);pos+=8;if(end>b.length)throw Error('Truncated MIDI track.');
  let time=0,running=0;const notes=new Map();
  const byte=()=>{if(pos>=end)throw Error('Truncated MIDI event.');return b[pos++]};
  const readVLQ=()=>{let n=0;for(let i=0;i<4;i++){const x=byte();n=(n<<7)|(x&127);if(!(x&128))return n}throw Error('Invalid MIDI delta.')};
  while(pos<end){time+=readVLQ();let status=byte(),first=null;if(status<128){if(!running)throw Error('Invalid MIDI running status.');first=status;status=running}
   if(status===255){running=0;const type=byte(),n=readVLQ();if(pos+n>end)throw Error('Truncated MIDI metadata.');if(type===1&&n<16384){const txt=new TextDecoder().decode(b.slice(pos,pos+n));if(txt.startsWith('QUBIT6:')){if(meta)throw Error('Duplicate QUBIT MIDI header.');meta=JSON.parse(txt.slice(7))}}pos+=n;continue}
   if(status===240||status===247){running=0;const n=readVLQ();pos+=n;if(pos>end)throw Error('Truncated MIDI sysex.');continue}
   if(status>=240)throw Error('Unsupported MIDI status.');running=status;const type=status&240,ch=status&15,x=first===null?byte():first,y=(type===192||type===208)?0:byte();if(x>127||y>127)throw Error('Invalid MIDI data.');
   if(type===144&&y>0){const k=ch+':'+x;if(notes.has(k))throw Error('Overlapping identical MIDI notes.');notes.set(k,{tick:time,channel:ch,midi:x,velocity:y})}
   if(type===128||(type===144&&y===0)){const k=ch+':'+x,e=notes.get(k);if(!e||time<=e.tick)throw Error('Unmatched MIDI note-off.');notes.delete(k);e.dur=time-e.tick;events.push(e)}
  }
  if(notes.size)throw Error('Unclosed MIDI note.');
 }
 if(!meta)throw Error('Missing QUBIT score header. Import a MIDI exported by QUBIT 6.');validateScoreMeta(meta);return {meta,events};
}
function naturalBytes(N){let h=BigInt(N).toString(16);if(h.length%2)h='0'+h;return fromHex(h)}
function bytesNatural(b){return BigInt('0x'+(toHex(b)||'00'))}
async function derivePrivateKeys(password,salt){
 if(!globalThis.crypto?.subtle)throw Error('Private MIDI requires a secure Web Crypto browser context.');
 const material=await crypto.subtle.importKey('raw',enc.encode(password),'PBKDF2',false,['deriveBits']);
 const bits=new Uint8Array(await crypto.subtle.deriveBits({name:'PBKDF2',salt,iterations:220000,hash:'SHA-256'},material,512));
 const aes=await crypto.subtle.importKey('raw',bits.slice(0,32),{name:'AES-GCM'},false,['encrypt','decrypt']);return {aes,carrierKey:toHex(bits.slice(32))};
}
const privateAAD=m=>enc.encode(JSON.stringify(['QUBIT6 AES-GCM v1',m.profile,m.nonce,m.mode,m.salt,m.iv]));
async function buildPrivateScore(N,{key,nonce,mode,profile='baroque'}){
 if(!globalThis.crypto?.subtle)throw Error('Private MIDI requires a secure Web Crypto browser context.');
 const salt=crypto.getRandomValues(new Uint8Array(16)),iv=crypto.getRandomValues(new Uint8Array(12)),m={profile,nonce,mode,salt:toHex(salt),iv:toHex(iv)};
 const {aes,carrierKey}=await derivePrivateKeys(key,salt),cipher=new Uint8Array(await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:privateAAD(m)},aes,naturalBytes(N)));
 const rank=bytesNatural(bytesCat(Uint8Array.of(1),cipher));return buildScore(rank,{...m,key:carrierKey,priv:true,label:'Private score · encrypted'});
}
async function unlockMidi(parsed,key){
 const m=parsed.meta;
 if(!m.private){const N=decodeScore(m,parsed.events,key);return {N,score:scoreMachine(m,key,octalDigits(N),false)}}
 const {aes,carrierKey}=await derivePrivateKeys(key,fromHex(m.salt)),rank=decodeScore(m,parsed.events,carrierKey),raw=naturalBytes(rank);
 if(raw[0]!==1||raw.length<18)throw Error('Invalid encrypted score payload.');
 let plain;try{plain=new Uint8Array(await crypto.subtle.decrypt({name:'AES-GCM',iv:fromHex(m.iv),additionalData:privateAAD(m)},aes,raw.slice(1)))}catch{throw Error('Private MIDI authentication failed. Check the secret key.')}
 return {N:bytesNatural(plain),score:scoreMachine(m,carrierKey,octalDigits(rank),false)};
}
async function decodeMidiRank(parsed,key){return (await unlockMidi(parsed,key)).N}
const SCORE_NAMES={baroque:'Baroque',pastoral:'Pastoral',gallant:'Bright',fugue:'Fugue',solemn:'Solemn',cosmic:'Nocturne',mechanical:'Clockwork',apocalypse:'Doomsday',royal:'Royal march',duet:'Duet',gothic:'Gothic',missile:'Countdown',trickster:'Scherzo',meadow:'Pastoral',requiem:'Funeral march',miracle:'Hallelujah',grotesque:'Chromatic',attack:'Frenzy',hammer:'Heavy',loop:'Ostinato',sunburst:'Sunrise',reverseSun:'Sunset',permutation:'Fugue',checker:'March',superflip:'Doomsday',victory:'Fanfare'};
function displayMotif(value){
 const raw=String(value||'').replace(/^[A-E][0-9]{2} · /,'');
 if(raw==='Bach-inspired counterpoint')return 'Baroque';
 if(raw==='Apocalypse')return 'Doomsday';
 if(raw==='Opening cadence')return 'Opening';
 if(raw==='Canonical equation')return 'Equation';
 if(raw==='Chess · developing position')return 'Chess';
 if(raw==='Cube · solved')return 'Solved cube';
 if(raw.startsWith('Cube · '))return raw.replace(' · ',': ');
 if(raw.startsWith('Private score'))return 'Encrypted score';
 if(raw.startsWith('Cipher notes'))return 'Raw notes';
 if(raw.startsWith('Queen lost'))return 'Queen lost';
 if(raw==='Botez-style queen loss')return 'Botez gambit';
 if(raw==='Cow · pastoral')return 'The Cow';
 return raw.split(' · ')[0].replace(/ motif$/,'').replace(/ permutation$/,' perm');
}
let activeScore=null,lastScoreSource='reset';
function renderScore(score){
 const label=$('scoreMotif'),key=$('scoreKey'),stats=$('scoreStats'),grid=$('scoreRoll');
 label.textContent=displayMotif(score.meta.label)||SCORE_NAMES[score.meta.profile]||PROFILE[score.meta.profile].name;
 key.textContent=NOTE_NAMES[score.meta.tonic%12]+' '+(PROFILE[score.meta.profile].minor?'minor':'major')+' · '+(SCORE_NAMES[score.meta.profile]||PROFILE[score.meta.profile].name);
 stats.textContent=Math.round(Number($('musicTempo').value)*(PROFILE[score.meta.profile].speed||1))+' BPM · 4 voices · '+score.frames.length+' steps';
 const start=Math.max(0,score.frames.length-20),frames=score.frames.slice(start),f=document.createDocumentFragment();
 const rows=[['Soprano','s'],['Alto','a'],['Tenor','t'],['Bass','b']];
 for(const [name,prop] of rows){const row=document.createElement('div');row.className='scoreRow';const nameEl=document.createElement('span');nameEl.className='voiceLabel';nameEl.textContent=name;row.append(nameEl);
  frames.forEach((x,j)=>{const cell=document.createElement('span');cell.className='scoreCell '+(x.cadence?'cadence':'')+(prop==='s'||prop==='t'?' carrier':'');cell.dataset.slot=start+j;cell.textContent=noteName(x[prop]);row.append(cell)});
  f.append(row)}
 grid.replaceChildren(f);grid.scrollLeft=grid.scrollWidth;
}
function refreshScore(src=lastScoreSource){
 lastScoreSource=src;const mode=$('scoreStyle').value,{key,nonce}=creds(),sel=selectProfile(mode,src,sans,cubeTokens,nToRepresentation(currentN),game?.isGameOver(),src.includes('chess')?game?.history({verbose:true}).at(-1):null,src.includes('chess')?game:null);
 activeScore=buildScore(currentN,{...sel,key,nonce,mode:universeMode});renderScore(activeScore);
}
async function playScore(score,{preview=false}={}){
 cancelSequence();const serial=musicPlaySerial;let ctx=null;if(!preview){try{ctx=await ensureAudio()}catch(e){reportError(e)}}else if(soundEnabled&&audioCtx?.state==='running')ctx=audioCtx;
 if(!score||serial!==musicPlaySerial||(!ctx&&preview))return;
 const prof=PROFILE[score.meta.profile],minSlot=preview?Math.max(0,score.meta.count-(prof.preview||3)):0,maxSlot=preview?(prof.rhythm?score.frames.length:Math.max(1,score.meta.count)):score.frames.length;
 const grouped=new Map();for(const e of score.events)if(e.tick>=minSlot*SLOT&&e.tick<maxSlot*SLOT){if(!grouped.has(e.tick))grouped.set(e.tick,[]);grouped.get(e.tick).push(e)}
 const groups=[...grouped.entries()].sort((a,b)=>a[0]-b[0]),beat=beatTime()/(prof.speed||1)*(preview?(prof.rhythm?.79:.55):1);
 for(let i=0;i<groups.length;i++){
  if(serial!==musicPlaySerial)return;const [tick,notes]=groups[i],slot=Math.floor(tick/SLOT);
  document.querySelectorAll('.scoreCell.playing').forEach(e=>e.classList.remove('playing'));document.querySelectorAll('.scoreCell[data-slot="'+slot+'"]').forEach(e=>e.classList.add('playing'));
  highlightMusicNotes(notes.map(e=>e.midi));
  if(ctx&&soundEnabled){
   const samples=await Promise.all(notes.map(n=>getHarpsichordSample(n.midi)));if(serial!==musicPlaySerial)return;
   const when=ctx.currentTime+.008;notes.forEach((n,j)=>scheduleHarpsichord(n.midi,samples[j],when,.115*n.velocity/78,Math.max(.15,Math.min(ringTime(),n.dur/SCORE_PPQ*beat+.25)), 'sequence'));
   if(i+1<groups.length)void Promise.all(groups[i+1][1].map(n=>getHarpsichordSample(n.midi))).catch(()=>{});
  }
  const next=groups[i+1]?.[0]??(tick+SLOT);await new Promise(r=>setTimeout(r,(next-tick)/SCORE_PPQ*beat*1000));
 }
 if(serial===musicPlaySerial){highlightMusicNotes([]);document.querySelectorAll('.scoreCell.playing').forEach(e=>e.classList.remove('playing'))}
}
function downloadMidi(bytes,name){const blob=new Blob([bytes],{type:'audio/midi'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),2000)}
async function importMidi(file){
 const parsed=midiParse(await file.arrayBuffer()),key=creds().key,{N,score}=await unlockMidi(parsed,key),prior={...activeCreds},priorMode=universeMode;
 try{activeCreds={key,nonce:parsed.meta.nonce};universeMode=parsed.meta.mode;refreshModeUI();await syncN(N,'MIDI import',false);$('nonceIn').value=activeCreds.nonce;
  activeScore=score;renderScore(activeScore);status('MIDI authenticated and loaded.','good');
 }catch(e){activeCreds=prior;universeMode=priorMode;refreshModeUI();throw e}
}
function bindScore(){
 const preset=$('memePreset'),load=$('memeLoadBtn');
 const groups={};for(const [type,label] of [['chess','Chess'],['cube','Cube']]){const g=document.createElement('optgroup');g.label=label;groups[type]=g;preset.append(g)}
 for(const [i,x] of MEME_EXAMPLES.entries()){const opt=document.createElement('option');opt.value=String(i);opt.textContent=displayMotif(x[1]);groups[x[0]].append(opt)}
 load.disabled=true;preset.addEventListener('change',()=>{load.disabled=preset.value===''});
 $('memeLoadBtn').onclick=()=>{if(preset.value==='')return;if(preset.value==='')return;const choice=MEME_EXAMPLES[Number(preset.value)];if(!choice)return;$('scoreStyle').value='adaptive';void ensureAudio().catch(()=>{});enqueue(()=>choice[0]==='chess'?syncChess(choice[2],'chess meme example'):syncCube(choice[2].split(' '),'cube meme example'))};
 $('musicTempo').addEventListener('change',()=>{if(activeScore)renderScore(activeScore)});
 $('scoreStyle').onchange=()=>{cancelSequence();refreshScore();};
 $('scorePlayBtn').onclick=()=>{if(activeScore)void playScore(activeScore).catch(reportError)};
 $('scoreMidiBtn').onclick=()=>{if(activeScore)downloadMidi(midiEncode(activeScore,Number($('musicTempo').value)),'QUBIT6-score.mid')};
 $('privateMidiBtn').onclick=()=>enqueue(async()=>{const {key,nonce}=creds(),profile=$('scoreStyle').value==='apocalypse'?'apocalypse':'baroque';const score=await buildPrivateScore(currentN,{key,nonce,mode:universeMode,profile});downloadMidi(midiEncode(score,Number($('musicTempo').value)),'QUBIT6-private.mid');status('Encrypted MIDI saved. Share the key separately.','good')});
 $('scoreImportBtn').onclick=()=>$('scoreImportFile').click();
 $('scoreImportFile').onchange=e=>{const file=e.target.files[0];e.target.value='';if(file)enqueue(()=>importMidi(file))};
}

function setChordMode(on){chordMode=!!on;chordDraft.clear();$('musicInputModeBtn').textContent=chordMode?'Chords':'Single notes';$('musicInputModeBtn').classList.toggle('active',chordMode);renderChordDraft()}
function pianoNoteInput(midi){void ensureAudio().then(()=>synthChord([midi])).catch(()=>{});return enqueue(async()=>{if(chordMode){if(chordDraft.has(midi))chordDraft.delete(midi);else{if(chordDraft.size>=4)throw new Error('Chord builder accepts up to four notes.');chordDraft.add(midi)}renderChordDraft()}else await syncMusic([...musicEvents,[midi]],'music')})}
function commitMusicEvent(){const chord=[...chordDraft].sort((a,b)=>a-b);if(!chord.length)return;void ensureAudio().then(()=>synthChord(chord)).catch(()=>{});return enqueue(async()=>{if(!chordDraft.size)return;await syncMusic([...musicEvents,chord],'music')})}
function cancelPromotion(){promotion=null;$('promotionBox').hidden=true}
function choosePromotion(moves){promotion={moves};const opts=$('promotionOptions');opts.replaceChildren();for(const m of moves){const b=document.createElement('button');b.className='btn promotionPiece';b.type='button';b.setAttribute('aria-label','Promote to '+pieceNames[m.promotion]);const im=document.createElement('img');im.src=pieceImages[m.color+m.promotion.toUpperCase()];im.alt=pieceNames[m.promotion];b.append(im);b.onclick=()=>enqueue(async()=>{cancelPromotion();await playChessMove(m)});opts.append(b)}$('promotionBox').hidden=false}
let freshGame=false;
async function selectSquare(sq){
  cancelPromotion();
  if(game.isGameOver()){status('Game over. Start a new game or undo.','good');return}
  const p=game.get(sq);if(!selected||p?.color===game.turn()){selected=selected===sq?null:p?.color===game.turn()?sq:null;renderBoard();return}
  const moves=game.moves({square:selected,verbose:true}).filter(m=>m.to===sq);if(!moves.length){selected=null;renderBoard();return}
  if(moves.length>1){choosePromotion(moves);return}
  await playChessMove(moves[0]);
}
async function playChessMove(m){const ch={sans:[...sans,m.san],ucis:[...ucis,uci(m)],breaks:[...breaks]};if(freshGame){ch.breaks.push(sans.length)}await syncChess(joinChess(ch.sans,ch.breaks),'chess');freshGame=false}
function bindBoard(){
  let drag=null,suppressClick=false;
  $('board').addEventListener('pointerdown',e=>{const cell=e.target.closest('.sq');if(cell)drag={square:cell.dataset.square,x:e.clientX,y:e.clientY}});
  window.addEventListener('pointerup',e=>{if(!drag)return;const d=drag;drag=null;const to=document.elementFromPoint(e.clientX,e.clientY)?.closest('#board .sq')?.dataset.square;if(to&&to!==d.square&&Math.hypot(e.clientX-d.x,e.clientY-d.y)>12){suppressClick=true;setTimeout(()=>suppressClick=false,100);enqueue(async()=>{if(game.isGameOver())return;const p=game.get(d.square);if(!p||p.color!==game.turn())return;selected=d.square;await selectSquare(to)})}});
  $('board').addEventListener('click',e=>{if(suppressClick)return;const cell=e.target.closest('.sq');if(cell)enqueue(()=>selectSquare(cell.dataset.square))});
  $('nextGameBtn').onclick=()=>enqueue(()=>{if(!game.isGameOver())return;game=new Chess();freshGame=true;selected=null;lastMove=null;renderBoard();status('New game ready. Your previous moves are saved in the sequence.','good')});
  $('flipBtn').onclick=()=>{flipped=!flipped;renderBoard()};$('cancelPromotionBtn').onclick=cancelPromotion;
}
async function applyState(N,ch,cube,music,src,animate=true){
  // Compute and validate representations before touching any visible state.
  prepareTextDisplay(N);const text=nToRepresentation(N);if(representationToN(text)!==BigInt(N))throw new Error('Equation round-trip verification failed.');
  updateText(text,N,src);setChess(ch);freshGame=false;cubeTokens=[...cube];renderCubeRoute();void cubeView.set(cubeTokens,animate);setMusic(music,src);
  status('Synced · '+ch.sans.length+' chess moves · '+cube.length+' turns · '+music.length+' music events','good');
}
async function syncN(N,src,animate=true){const [ch,cube,music]=await Promise.all([encodeChessN(N),encodeCubeN(N),encodeMusicN(N)]);await applyState(N,ch,cube,music,src,animate)}
async function syncMath(raw,src=modeName()){const N=representationToN(raw);await syncN(N,src)}
async function syncChess(raw,src='chess'){const ch=await decodeChessN(raw),N=ch.N;const [cube,music]=await Promise.all([encodeCubeN(N),encodeMusicN(N)]);await applyState(N,ch,cube,music,src)}
async function syncCube(tokens,src='cube'){const N=await decodeCubeN(tokens);const [ch,music]=await Promise.all([encodeChessN(N),encodeMusicN(N)]);await applyState(N,ch,tokens,music,src)}
async function syncMusic(events,src='music'){const N=await decodeMusicN(events);const [ch,cube]=await Promise.all([encodeChessN(N),encodeCubeN(N)]);await applyState(N,ch,cube,events,src)}
function appendCube(move){if(!CUBE_MOVES.includes(move))return;return enqueue(()=>syncCube([...cubeTokens,move],'cube'))}
function changeMode(mode){return enqueue(()=>{setUniverseMode(mode);refreshScore('mode switch')})}
function activateInputs(){
 bindBoard();bindScore();bindPhysics();const unlockTone=()=>{if(soundEnabled&&!audioCtx)void ensureAudio().catch(()=>{})};for(const id of ['board','cubeHost','cubeButtons','seedBtn','fromChessBtn','fromCubeBtn','fromTextBtn','translateLiveBtn'])$(id).addEventListener('pointerdown',unlockTone,{passive:true});$('escapeModeBtn').onclick=()=>enqueue(()=>{if(textEscaped&&nToText(currentN).includes('\r'))throw new Error('This value contains carriage returns; keep JSON escapes enabled for an exact round trip.');textEscaped=!textEscaped;refreshModeUI();updateText(nToRepresentation(currentN),currentN,'text format');});$('mathModeBtn').onclick=()=>changeMode('math');$('physicsModeBtn').onclick=()=>changeMode('physics');$('textModeBtn').onclick=()=>changeMode('text');
 $('resetBtn').onclick=()=>enqueue(()=>syncN(0n,'reset',false));
 $('seedBtn').onclick=()=>enqueue(async()=>{if(universeMode!=='physics')universeMode='math';refreshModeUI();await syncN(PHYSICS_SEED_N,'Schrödinger seed')});
 function rekey(){const next={key:$('keyIn').value,nonce:$('nonceIn').value.trim()};return enqueue(async()=>{const prior={...activeCreds};try{activeCreds=next;creds();await syncN(currentN,'key / nonce changed',false)}catch(e){activeCreds=prior;$('keyIn').value=prior.key;$('nonceIn').value=prior.nonce;throw e}})}
 $('keyIn').onchange=rekey;$('nonceIn').onchange=rekey;$('newNonceBtn').onclick=()=>{$('nonceIn').value=randomNonce();rekey()};
 // An explicit Translate button permits arbitrary edits without the app replacing intermediate text.
 $('translateLiveBtn').onclick=()=>{const raw=$('mathLive').value;enqueue(()=>syncMath(raw))};
 $('mathLive').addEventListener('keydown',e=>{if(e.key==='Enter'&&(e.ctrlKey||e.metaKey)){$('translateLiveBtn').click();e.preventDefault()}});
 $('undoChessBtn').onclick=()=>enqueue(()=>{if(!sans.length)return;return syncChess(joinChess(sans.slice(0,-1),breaks.filter(b=>b<sans.length-1)),'chess undo')});
 $('undoCubeBtn').onclick=()=>enqueue(()=>cubeTokens.length?syncCube(cubeTokens.slice(0,-1),'cube undo'):undefined);
 $('modBtn').onclick=()=>{modifierIndex=(modifierIndex+1)%3;$('modBtn').textContent=['90°',"Prime (')",'180°'][modifierIndex]};
 $('cubeButtons').onclick=e=>{const b=e.target.closest('[data-face]');if(b)appendCube(b.dataset.face+modifiers[modifierIndex])};
 $('cubePanel').addEventListener('keydown',e=>{if(e.repeat||e.target.matches('textarea,input,select'))return;const face={KeyU:'U',KeyR:'R',KeyF:'F',KeyD:'D',KeyL:'L',KeyB:'B'}[e.code];if(face){e.preventDefault();appendCube(face+(e.altKey?'2':e.shiftKey?"'":''))}});
 $('musicInputModeBtn').onclick=()=>enqueue(()=>setChordMode(!chordMode));$('commitChordBtn').onclick=commitMusicEvent;$('clearChordBtn').onclick=()=>enqueue(()=>{chordDraft.clear();renderChordDraft()});
 $('undoMusicBtn').onclick=()=>enqueue(()=>musicEvents.length?syncMusic(musicEvents.slice(0,-1),'music undo'):undefined);
 $('playMusicBtn').onclick=()=>playMusicSequence(musicEvents,true);$('stopMusicBtn').onclick=stopMusic;$('soundBtn').onclick=()=>{if(audioCtx&&soundEnabled){muteAudio();return}soundEnabled=true;ensureAudio().catch(reportError)};
 const COMPUTER_NOTES={KeyA:60,KeyW:61,KeyS:62,KeyE:63,KeyD:64,KeyF:65,KeyT:66,KeyG:67,KeyY:68,KeyH:69,KeyU:70,KeyJ:71,KeyK:72,KeyO:73,KeyL:74,KeyP:75,Semicolon:76};
 $('musicPanel').addEventListener('keydown',e=>{if(e.target.matches('textarea,input,select')||e.repeat)return;if(e.code==='BracketLeft'||e.code==='BracketRight'){e.preventDefault();computerOctaveShift=Math.max(-3,Math.min(3,computerOctaveShift+(e.code==='BracketRight'?1:-1)));$('octavePill').textContent='Octave: C'+(4+computerOctaveShift);return}if(chordMode&&e.code==='Enter'&&(!e.target.closest('button')||e.target.classList.contains('pianoKey'))){e.preventDefault();commitMusicEvent();return}const base=COMPUTER_NOTES[e.code];if(base===undefined)return;e.preventDefault();const midi=base+12*computerOctaveShift;if(midi>=MUSIC_MIN&&midi<=MUSIC_MAX)pianoNoteInput(midi)});
 $('copyChessBtn').onclick=e=>copyText(joinChess(sans,breaks),e.currentTarget);$('copyCubeBtn').onclick=e=>copyText(cubeTokens.join(' '),e.currentTarget);$('copyMusicBtn').onclick=e=>copyText(musicToText(musicEvents),e.currentTarget);
 document.querySelectorAll('[data-copy]').forEach(b=>b.onclick=e=>copyText($(b.dataset.copy).value,e.currentTarget));
 $('copyAllBtn').onclick=e=>copyText('QUBIT v6.3 · '+universeMode+(universeMode==='text'&&textEscaped?' (JSON)':'')+'\n'+nToRepresentation(currentN)+'\n\nCHESS SAN:\n'+joinChess(sans,breaks)+'\n\nCUBE:\n'+cubeTokens.join(' ')+'\n\nMUSIC:\n'+musicToText(musicEvents)+'\n\nNONCE:\n'+creds().nonce,e.currentTarget);
 $('fromTextBtn').onclick=()=>{const raw=$('convText').value;enqueue(()=>syncMath(raw,'converter '+modeName()))};
 $('fromChessBtn').onclick=()=>{const raw=$('convChess').value;enqueue(()=>syncChess(raw,'converter chess'))};
 $('fromCubeBtn').onclick=()=>{const raw=$('convCube').value;enqueue(()=>syncCube(normalizeSpaces(raw).split(' ').filter(Boolean),'converter cube'))};
 $('fromMusicBtn').onclick=()=>{const raw=$('convMusic').value;enqueue(()=>syncMusic(parseMusicText(raw),'converter music'))};
}
async function boot(){
 $('nonceIn').value=randomNonce();activeCreds={key:$('keyIn').value,nonce:$('nonceIn').value};game=new Chess();buildPiano();renderBoard();refreshModeUI();
 cubeView=new CubeView($('cubeHost'),appendCube);activateInputs();
 await enqueue(()=>syncN(0n,'reset',false));
}
boot().catch(reportError);
if(location.search.includes('test=1'))window.QUBIT_TEST={Chess,applyState,encodeChessN,decodeChessN,encodeCubeN,decodeCubeN,encodeMusicN,decodeMusicN,rankMusicEvent,unrankMusicEvent,mathNToEquation,parseMathExpression,physicsNToEquation,physicsParse,physicsData,physicsExamples:{laws:PHYSICS_LAWS,models:PHYSICS_MODELS,seed:PHYSICS_SEED_N},textToN,nToText,parseMusicText,musicToText,sha256Fallback,getState:()=>({N:currentN,sans:[...sans],ucis:[...ucis],breaks:[...breaks],cube:[...cubeTokens],music:musicEvents.map(e=>[...e]),fen:game.fen(),mode:universeMode,pending}),idle:()=>actionTail,CubeView,getCube:()=>cubeView,scoreTest:{buildScore,decodeScore,midiEncode,midiParse,decodeMidiRank,buildPrivateScore,identifyOpening,selectProfile,openingCount:OPENING_DATA.length,examples:MEME_EXAMPLES,profiles:Object.keys(PROFILE),identifyCubeMeme,identifyChessMeme,octalDigits,digitsRank,compareScoreEvents,getScore:()=>activeScore},audioTest:{ensureAudio,getHarpsichordSample,synthChord,stopMusic,stats:()=>({decoded:audioDecoded,fallbacks:audioFallbacks,voices:liveVoices.size,playing:[...liveVoices].filter(v=>!v.released).length,state:audioCtx?.state,bank:HARPSICHORD_BANK.length,ring:ringTime(),beat:beatTime(),cache:sampleCache.size}),analyser:()=>audioBus?.analyser}};

})();
