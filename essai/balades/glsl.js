// Traduit les morceaux de GLSL du moteur en WGSL, la langue de WebGPU.
// Un seul passage : lecture, types et écriture en même temps. Les noms du moteur prennent le préfixe « u_ ».
const TY={float:'f32',int:'i32',bool:'bool',vec2:'vec2<f32>',vec3:'vec3<f32>',vec4:'vec4<f32>',ivec2:'vec2<i32>',ivec3:'vec3<i32>',ivec4:'vec4<i32>',bvec2:'vec2<bool>',bvec3:'vec3<bool>',mat2:'mat2x2<f32>',mat3:'mat3x3<f32>',mat4:'mat4x4<f32>'};
const TEX={sampler2D:'texture_2d<f32>',samplerCube:'texture_cube<f32>',sampler2DArray:'texture_2d_array<f32>'};
const dim=t=>/^[ib]?vec/.test(t)?+t.slice(-1):1,base=t=>/^i/.test(t)?'int':/^b/.test(t)?'bool':'float',vecT=(b,n)=>n===1?b:(b==='int'?'ivec':b==='bool'?'bvec':'vec')+n;
export const wgslType=t=>TY[t];
// petites fonctions que WGSL n'a pas, ou refuse quand les bornes sont inversées
export const AIDES=[1,2,3,4].map(n=>{const t=TY[vecT('float',n)],v=x=>n===1?x:`${t}(${x})`;return`fn md${n}(x:${t},y:${t})->${t}{return x-y*floor(x/y);}\nfn ss${n}(a:${t},b:${t},x:${t})->${t}{let t=clamp((x-a)/(b-a),${v('0.')},${v('1.')});return t*t*(${v('3.')}-2.*t);}\nfn pw${n}(x:${t},y:${t})->${t}{return pow(max(x,${v('0.')}),y);}`}).join('\n')+'\n';
function preparer(s){const D={},F={},o=[];s=s.replace(/\/\*[\s\S]*?\*\//g,'').replace(/\/\/[^\n]*/g,'');const pile=[];
  for(const l of s.split('\n')){const m=l.match(/^\s*#\s*(\w+)\s*(.*)$/),vu=pile.every(Boolean);if(!m){if(vu)o.push(dev(l));continue}const[,d,r]=m;if(d==='ifdef')pile.push(r.trim()in D);else if(d==='ifndef')pile.push(!(r.trim()in D));else if(d==='else')pile.push(!pile.pop());else if(d==='endif')pile.pop();else if(d==='define'&&vu){const f=r.match(/^(\w+)\(([^)]*)\)\s*(.*)$/),v=r.match(/^(\w+)\s*(.*)$/);if(f)F[f[1]]=[f[2].split(',').map(x=>x.trim()),f[3]];else D[v[1]]=v[2]}}
  function dev(l){for(let k=0;k<6;k++){let ch=false;for(const n in D)l=l.replace(new RegExp('\\b'+n+'\\b','g'),()=>(ch=true,D[n]));for(const n in F){const re=new RegExp('\\b'+n+'\\(');let m;while((m=re.exec(l))){let i=m.index+m[0].length,p=1,a=[''];for(;p;i++){const c=l[i];if(c==='(')p++;if(c===')'&&!--p)break;if(c===','&&p===1)a.push('');else a[a.length-1]+=c}const[P,b]=F[n];l=l.slice(0,m.index)+b.replace(/\b\w+\b/g,w=>P.includes(w)?a[P.indexOf(w)]:w)+l.slice(i+1);ch=true}}if(!ch)break}return l}
  return o.join('\n')}
const RE=/\s*(?:((?:\d+\.\d*|\.\d+|\d+)(?:[eE][+-]?\d+)?)|([A-Za-z_]\w*)|(<<=|>>=|\+\+|--|\+=|-=|\*=|\/=|%=|<=|>=|==|!=|&&|\|\||\^\^|<<|>>|[-+*\/%<>=!?:;,.(){}\[\]&|^~]))/y;
function jetons(s){const L=[];RE.lastIndex=0;for(;;){const d=RE.lastIndex,m=RE.exec(s);if(!m){if(s.slice(d).trim())throw Error('GLSL : '+s.slice(d,d+60));break}L.push(m[1]?{n:m[1]}:m[2]?{i:m[2]}:{o:m[3]})}return L}
const PR={'||':1,'^^':2,'&&':3,'==':5,'!=':5,'<':6,'>':6,'<=':6,'>=':6,'+':8,'-':8,'*':9,'/':9,'%':9};
const MEME='abs sign floor ceil fract sin cos tan asin acos exp log exp2 log2 sqrt radians degrees normalize round trunc'.split(' ');
// glob : variables communes {nom:type} ; tex : textures {nom:genre} ; sommet : vrai pour l'étage des sommets
export function traduire(src,{glob={},tex={},sommet=false}={}){
  const J=jetons(preparer(src));let k=0,tmp=0;const G=new Map(),FN=new Map(),decl=[],fns=[],entrees={attribute:{},varying:{},uniform:{}};
  const T={...tex},portees=[G];for(const n in glob)G.set(n,{t:glob[n],c:'u_'+n});
  const voir=(d=0)=>{const j=J[k+d];return j&&(j.o??j.i)},prendre=x=>{if(voir()!==x)throw Error(`GLSL : « ${x} » attendu, lu « ${J.slice(Math.max(0,k-12),k+6).map(j=>j.o??j.i??j.n).join(' ')} »`);k++},si=x=>voir()===x&&(k++,true);
  const trouver=n=>{for(let i=portees.length-1;i>=0;i--){const v=portees[i].get(n);if(v)return v}return null};
  const conv=(e,t)=>e.t===t?e.c:`${TY[t]}(${e.c})`,large=(e,t)=>e.t===t?e.c:dim(e.t)===1&&dim(t)>1?`${TY[t]}(${e.c})`:conv(e,t);
  const plus=(L)=>L.reduce((a,b)=>dim(b.t)>dim(a)?b.t:a,L[0].t);
  function args(){const L=[];prendre('(');if(!si(')')){do{L.push(expr())}while(si(','));prendre(')')}return L}
  function appel(n){
    if(TY[n]){let A=args();const N=dim(n),b=base(n);if(/^mat/.test(n)){if(A.length===1&&/^mat/.test(A[0].t)){const m=+n.slice(-1),w=['','','xy','xyz','xyzw'][m];return{t:n,c:A[0].t===n?A[0].c:+A[0].t.slice(-1)<m?`${TY[n]}(${[0,1,2,3].map(i=>i<3?`vec4<f32>(${A[0].c}[${i}],0.)`:'vec4<f32>(0.,0.,0.,1.)').join()})`:`${TY[n]}(${[...Array(m)].map((_,i)=>`${A[0].c}[${i}].${w}`).join()})`}}return{t:n,c:`${TY[n]}(${A.map(a=>a.t==='int'?`f32(${a.c})`:a.c).join()})`}}
      if(A.length===1&&dim(A[0].t)>N)return N===1?{t:n,c:conv({t:base(A[0].t)==='float'?'float':'int',c:A[0].c+'.x'},n)}:{t:n,c:`${TY[n]}(${A[0].c}.${'xyzw'.slice(0,N)})`};
      if(N===1)return{t:n,c:conv(A[0],n)};A=A.map(a=>base(a.t)===b?a.c:conv(a,vecT(b,dim(a.t))));return{t:n,c:`${TY[n]}(${A.join()})`}}
    const A=args();
    if(FN.has(n)){const L=FN.get(n),f=L.find(f=>f.p.length===A.length&&f.p.every((p,i)=>p.t===A[i].t))||L.find(f=>f.p.length===A.length);if(!f)throw Error('GLSL : appel de '+n);
      if(f.p.some(p=>p.out)){const av=[],ap=[],c=A.map((a,i)=>{if(!f.p[i].out)return a.c;const v='t_'+tmp++;av.push(`var ${v}:${TY[a.t]}=${a.c};`);ap.push(affecter(a,'=',{t:a.t,c:v}));return'&'+v});if(f.t==='void')return{t:'void',c:'',bloc:`{${av.join('')}${f.c}(${c.join()});${ap.join('')}}`};throw Error('GLSL : sortie dans une expression, '+n)}
      return{t:f.t,c:`${f.c}(${A.map((a,i)=>conv(a,f.p[i].t)).join()})`}}
    const a=A[0],ct=x=>`u_${x.tex}`,sp=x=>`u_${x.tex}_sampler`;
    switch(n){
      case'texture2D':case'texture':case'textureLod':case'texture2DLodEXT':{const lod=n==='textureLod'||sommet,l=n==='textureLod'?A[2].c:'0.';let u=A[1].c,ex='';if(a.t==='sampler2DArray'){const v=A[1].c;return{t:'vec4',c:`${lod?'textureSampleLevel':'textureSample'}(${ct(a)},${sp(a)},(${v}).xy,i32(round((${v}).z))${lod?','+l:''})`}}return{t:'vec4',c:lod?`textureSampleLevel(${ct(a)},${sp(a)},${u},${l})`:A[2]?`textureSampleBias(${ct(a)},${sp(a)},${u},${A[2].c})`:`textureSample(${ct(a)},${sp(a)},${u})`}}
      case'texelFetch':return{t:'vec4',c:`textureLoad(${ct(a)},${A[1].c},${A[2].c})`};
      case'textureSize':return{t:'ivec2',c:`vec2<i32>(textureDimensions(${ct(a)},${A[1].c}))`};
      case'length':return{t:'float',c:dim(a.t)===1?`abs(${a.c})`:`length(${a.c})`};
      case'distance':case'dot':return{t:'float',c:`${n}(${a.c},${A[1].c})`};
      case'cross':case'reflect':return{t:a.t,c:`${n}(${a.c},${A[1].c})`};
      case'transpose':return{t:a.t,c:`transpose(${a.c})`};
      case'any':case'all':return{t:'bool',c:`${n}(${a.c})`};
      case'atan':return A[1]?{t:a.t,c:`atan2(${a.c},${A[1].c})`}:{t:a.t,c:`atan(${a.c})`};
      case'inversesqrt':return{t:a.t,c:`inverseSqrt(${a.c})`};
      case'dFdx':return{t:a.t,c:`dpdx(${a.c})`};case'dFdy':return{t:a.t,c:`(-dpdy(${a.c}))`};case'fwidth':return{t:a.t,c:`fwidth(${a.c})`};
      case'lessThan':case'greaterThan':return{t:vecT('bool',dim(a.t)),c:`(${a.c}${n[0]==='l'?'<':'>'}${A[1].c})`};
      case'mod':{const t=plus(A);return{t,c:`md${dim(t)}(${A.map(x=>large(x,t)).join()})`}}
      case'smoothstep':{const t=plus(A);return{t,c:`ss${dim(t)}(${A.map(x=>large(x,t)).join()})`}}
      case'pow':{const t=plus(A);return{t,c:`pw${dim(t)}(${A.map(x=>large(x,t)).join()})`}}
      case'mix':case'max':case'min':case'clamp':case'step':{const t=plus(A);if(n==='mix'&&base(A[2].t)==='bool')return{t,c:`select(${A[0].c},${A[1].c},${A[2].c})`};return{t,c:`${n}(${A.map(x=>large(x,t)).join()})`}}}
    if(MEME.includes(n))return{t:a.t,c:`${n}(${a.c})`};
    throw Error('GLSL : fonction inconnue '+n)}
  function prim(){const j=J[k];if(!j)throw Error('GLSL : fin inattendue');let e;
    if(j.n!==undefined){k++;const f=/[.eE]/.test(j.n);e={t:f?'float':'int',c:j.n}}
    else if(si('(')){const a=expr();prendre(')');e={t:a.t,c:`(${a.c})`}}
    else if(j.i){if(j.i==='true'||j.i==='false'){k++;e={t:'bool',c:j.i}}else if(voir(1)==='('){k++;e=appel(j.i)}
      else if(TY[j.i]&&voir(1)==='['){const t=j.i;k+=2;if(!si(']')){expr();prendre(']')}const A=args();e={t:t+'[]',el:t,n:A.length,c:`array<${TY[t]},${A.length}>(${A.map(a=>a.c).join()})`}}
      else{k++;const v=trouver(j.i);if(v)e={t:v.t,el:v.el,c:v.p?`(*${v.c})`:v.c,lv:1};else if(T[j.i])e={t:T[j.i],tex:j.i,c:''};else throw Error('GLSL : nom inconnu '+j.i+' près de '+J.slice(Math.max(0,k-8),k+4).map(j=>j.o??j.i??j.n).join(' '))}}
    else throw Error('GLSL : lu « '+(j.o)+' » près de '+J.slice(Math.max(0,k-8),k+4).map(j=>j.o??j.i??j.n).join(' '));
    for(;;){if(si('.')){const s=J[k++].i.replace(/[rstpgba]/g,c=>({r:'x',g:'y',b:'z',a:'w',s:'x',t:'y',p:'z',q:'w'})[c]);if(e.t==='float'){e={t:vecT('float',s.length),c:s.length===1?e.c:`${TY[vecT('float',s.length)]}(${e.c})`};continue}e={t:vecT(base(e.t),s.length),c:`${e.c}.${s}`,sw:e,s,lv:e.lv}}
      else if(si('[')){const i=expr();prendre(']');const t=e.el||(/^mat/.test(e.t)?'vec'+e.t.slice(-1):base(e.t));e={t,c:`${e.c}[${i.c}]`,lv:e.lv}}
      else break}
    return e}
  function un(){if(si('-')){const e=un();return{t:e.t,c:`(-${e.c})`}}if(si('+'))return un();if(si('!')){const e=un();return{t:'bool',c:`(!${e.c})`}}if(voir()==='++'||voir()==='--')throw Error('GLSL : incrément en tête');return prim()}
  function bin(p){let a=un();for(;;){const o=voir(),q=J[k]?.o&&PR[o];if(!q||q<p)return a;k++;const b=bin(q+1);
      if(q<=3){a={t:'bool',c:`(${a.c}${o==='^^'?'!=':o}${b.c})`};continue}if(q===5&&dim(a.t)>1){a={t:'bool',c:o==='=='?`all(${a.c}==${b.c})`:`any(${a.c}!=${b.c})`};continue}if(q<=6){a={t:'bool',c:`(${a.c}${o}${b.c})`};continue}
      const ma=/^mat/.test(a.t),mb=/^mat/.test(b.t);let t;if(ma&&mb)t=a.t;else if(ma)t=dim(b.t)===1?a.t:b.t;else if(mb)t=dim(a.t)===1?b.t:a.t;else t=dim(a.t)>=dim(b.t)?a.t:b.t;
      if(!ma&&!mb&&base(a.t)!==base(b.t)){if(base(a.t)==='int')a={t:vecT('float',dim(a.t)),c:conv(a,vecT('float',dim(a.t)))};else b.c=conv(b,vecT('float',dim(b.t)));t=vecT('float',Math.max(dim(a.t),dim(b.t)))}
      a={t,c:`(${a.c}${o}${b.c})`}}}
  function expr(){const c=bin(1);if(!si('?'))return c;const a=expr();prendre(':');const b=expr();const t=plus([a,b]);return{t,c:`select(${large(b,t)},${large(a,t)},${c.c})`}}
  function affecter(g,o,d){const n=dim(g.t);if(o==='='&&g.t!==d.t&&/^i|float/.test(d.t))d={t:g.t,c:large(d,g.t)};
    if(g.sw&&n>1){const v='t_'+tmp++;return`{let ${v}=${o==='='?d.c:`${g.c}${o[0]}(${d.c})`};${[...g.s].map((c,i)=>`${g.sw.c}.${c}=${v}.${'xyzw'[i]};`).join('')}}`}
    if(o!=='='&&/^mat/.test(d.t)&&o==='*=')return`${g.c}=${g.c}*${d.c};`;return`${g.c}${o}${d.c};`}
  // instruction qui commence par une expression : affectation, incrément ou appel
  function simple(){const L=[];do{const e=prim(),o=voir();if(['=','+=','-=','*=','/='].includes(o)){k++;const d=[expr()];const g=[e];while(voir()==='='){k++;g.push({...d.pop(),lv:1});d.push(expr())}let r=d[0];for(let i=g.length-1;i>=0;i--){L.push(affecter(g[i],i?'=':o,r));r=g[i]}}
      else if(o==='++'||o==='--'){k++;L.push(e.t==='int'?`${e.c}${o}`+';':`${e.c}${o[0]}=1.;`)}else if(e.bloc)L.push(e.bloc);else L.push(e.t==='void'?e.c+';':`_=${e.c};`)}while(si(','));return L.join('')}
  function declaration(cst=false){const t=J[k++].i,L=[];do{const n=J[k++].i;let el=null,tt=t,nb=0;if(si('[')){if(voir()!==']')nb=+expr().c;prendre(']');el=t;tt=t+'[]'}let v=null;if(si('='))v=expr();const c='u_'+n;if(el)nb=v?v.n:nb;const w=el?`array<${TY[t]},${nb}>`:TY[t];
      L.push(`var ${c}:${w}${v?'='+(el?v.c:large(v,t)):''};`);portees.at(-1).set(n,{t:tt,el,c})}while(si(','));return L.join('')}
  const estDecl=()=>TY[voir()]&&J[k].i&&J[k+1]?.i;
  function bloc(){prendre('{');portees.push(new Map());let s='{';while(!si('}'))s+=ins();portees.pop();return s+'}\n'}
  const corps=()=>{if(voir()==='{')return bloc();portees.push(new Map());const s='{'+ins()+'}';portees.pop();return s};
  function ins(){const v=voir();if(v==='{'&&J[k].o)return bloc();if(si(';'))return'';
    if(v==='const'){k++;const s=declaration(true);prendre(';');return s}
    if(v==='if'){k++;prendre('(');const c=expr();prendre(')');let s=`if(${c.c})${corps()}`;if(si('else'))s+=`else ${corps()}`;return s}
    if(v==='for'){k++;prendre('(');portees.push(new Map());const a=voir()===';'?';':estDecl()?declaration():simple();prendre(';');const c=voir()===';'?{c:'true'}:expr();prendre(';');const u=voir()===')'?'':simple();prendre(')');const s=`{${a}loop{if(!(${c.c})){break;}${corps()}continuing{${u}}}}`;portees.pop();return s}
    if(v==='return'){k++;if(si(';'))return'return;';const e=expr();prendre(';');return`return ${ret_?large(e,ret_):e.c};`}
    if(v==='discard'){k++;prendre(';');return'discard;'}if(v==='break'||v==='continue'){k++;prendre(';');return v+';'}
    if(estDecl()){const s=declaration();prendre(';');return s}const s=simple();prendre(';');return s}
  let ret_=null;
  while(k<J.length){const v=voir();if(si(';'))continue;if(v==='precision'){while(!si(';'))k++;continue}
    if(v==='attribute'||v==='varying'||v==='uniform'){k++;while(['highp','mediump','lowp','flat'].includes(voir()))k++;const t=J[k++].i;do{const n=J[k++].i;if(TEX[t]){T[n]=t;entrees.uniform[n]=t}else{entrees[v][n]=t;G.set(n,{t,c:'u_'+n})}}while(si(','));prendre(';');continue}
    if(v==='const')k++;
    if(voir(2)==='('){const t=J[k++].i,n=J[k++].i,p=[];k++;if(!si(')')){do{let out=false;while(['in','out','inout','const','highp'].includes(voir())){if(voir().includes('out'))out=true;k++}const t=J[k++].i;if(t==='void')break;p.push({t,n:J[k++].i,out})}while(si(','));prendre(')')}
      const f={t,p,c:'u_'+n+(FN.has(n)?FN.get(n).length:'')};if(!FN.has(n))FN.set(n,[]);FN.get(n).push(f);const m=new Map();for(const q of p)m.set(q.n,{t:q.t,c:(q.out?'p_':'u_')+q.n,p:q.out});portees.push(m);ret_=t==='void'?null:t;const b=bloc();portees.pop();ret_=null;
      fns.push(`fn ${f.c}(${p.map(q=>q.out?`p_${q.n}:ptr<function,${TY[q.t]}>`:`a_${q.n}:${TY[q.t]}`).join()})${t==='void'?'':'->'+TY[t]}{${p.filter(q=>!q.out).map(q=>`var u_${q.n}=a_${q.n};`).join('')}${b}}\n`.replace(/\}\n\}\n$/,'}}\n'));continue}
    // variables communes au programme
    const t=J[k++].i;do{const n=J[k++].i;let el=null,nb=0;if(si('[')){if(voir()!==']')nb=+expr().c;prendre(']');el=t}let v=null;if(si('='))v=expr();G.set(n,{t:el?t+'[]':t,el,c:'u_'+n});decl.push(`var<private> u_${n}:${el?`array<${TY[t]},${v?.n||nb}>`:TY[t]}${v?'='+(el?v.c:large(v,t)):''};\n`)}while(si(','));prendre(';')}
  for(const n in{...glob,...entrees.attribute,...entrees.varying,...entrees.uniform}){const t=G.get(n)?.t;if(t&&!TEX[t])decl.unshift(`var<private> u_${n}:${TY[t]};\n`)}
  return{code:decl.join('')+AIDES+fns.join(''),entrees,tex:T}}
