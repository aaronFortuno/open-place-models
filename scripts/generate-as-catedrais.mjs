// Generate the two bounded views of the same low-tide reconstruction.
// Local +X follows the coast. +Y points to sea. Height is orthometric.

import {triTable,edgeTable} from 'three/examples/jsm/objects/MarchingCubes.js';
import {MeshoptSimplifier} from 'meshoptimizer';
import {rawMeshRayCast} from './clean-print-mesh.mjs';
import fs from 'node:fs';
import assert from 'node:assert/strict';
const wide=process.argv.includes('--wide');
const folder=new URL('../models/praia-das-catedrais/'+(wide?'r3/':'r2/'),import.meta.url);
const {column,rotation,E0,N0,lowTide}=await import(new URL('coast.mjs',folder));
const file=name=>new URL(name,folder);
const angle=wide?12:20.79391712,cos=Math.cos(angle*Math.PI/180),sin=Math.sin(angle*Math.PI/180);
const local=(u,v)=>[u*cos-v*sin,-u*sin-v*cos];
const inverse=process.argv.includes('--cutter');
const step=wide?.625:.5,dz=.24,base=2.56,K=116,shift=wide?0:5;
const N=wide?(inverse?1072:1040):(inverse?664:640),M=wide?(inverse?404:384):(inverse?260:240),J=K*(M+1);
const dx=step,DZ=dz;
const val=new Float32Array(2*J),cache=new Int32Array(8*J).fill(-1);
let P=new Float32Array(3*620000),F=new Uint32Array(6*(P.length/3+12000)),nv=0,nf=0;

function vertex(x,y,z){
 if(3*nv>=P.length){const p=new Float32Array(P.length*1.35|0);p.set(P);P=p}
 P[3*nv]=x;P[3*nv+1]=y;P[3*nv+2]=z;return nv++;
}
function face(a,b,c,flip=false){
 if(3*nf+2>=F.length){const f=new Uint32Array(F.length*1.35|0);f.set(F);F=f}
 F[3*nf]=a;F[3*nf+1]=flip?c:b;F[3*nf+2]=flip?b:c;nf++;
}
function id(i,j,k){return (i&1)*J+j*K+k}
function corner(i,j,k){let u=id(i,j,k)*4+3;return cache[u]===-1?cache[u]=vertex(i*dx,j*dx,k*DZ):cache[u]}
function edge(i,j,k,axis){
 let ix=id(i,j,k),u=ix*4+axis;
 if(cache[u]!==-1)return cache[u];
 let a=val[ix],b=val[axis===0?id(i+1,j,k):ix+(axis===1?K:1)],f=a/(a-b);
 return cache[u]=vertex((i+(axis===0?f:0))*dx,(j+(axis===1?f:0))*dx,(k+(axis===2?f:0))*DZ);
}
const ca=new Int32Array(8),cb=ca.slice(),cv=ca.slice(),cp=ca.slice();
function wall(i,j,axis,flip){
 let x=i+(axis===0),y=j+(axis===1),a=id(i,j,0),b=id(x,y,0);
 for(let k=0;k<K-1;k++){
   cv[0]=val[a+k]>0;cv[1]=val[b+k]>0;cv[2]=val[b+k+1]>0;cv[3]=val[a+k+1]>0;
   let m=cv[0]+cv[1]*2+cv[2]*4+cv[3]*8;if(!m)continue;
   if(cv[0])ca[0]=corner(i,j,k);if(cv[1])ca[1]=corner(x,y,k);if(cv[2])ca[2]=corner(x,y,k+1);if(cv[3])ca[3]=corner(i,j,k+1);
   if(m===15){face(ca[0],ca[1],ca[2],flip);face(ca[0],ca[2],ca[3],flip);continue}
   if(cv[0]!=cv[1])cb[0]=edge(i,j,k,axis);if(cv[1]!=cv[2])cb[1]=edge(x,y,k,2);
   if(cv[2]!=cv[3])cb[2]=edge(i,j,k+1,axis);if(cv[3]!=cv[0])cb[3]=edge(i,j,k,2);
   if(m===5||m===10){for(let h=0;h<4;h++)if(cv[h])face(ca[h],cb[h],cb[(h+3)%4],flip);continue}
   let q=0;for(let h=0;h<4;h++){if(cv[h])cp[q++]=ca[h];if(cv[h]!=cv[(h+1)%4])cp[q++]=cb[h]}
   for(let h=2;h<q;h++)face(cp[0],cp[h-1],cp[h],flip);
 }
}
const middle=vertex(N*dx/2,M*dx/2,0),ee=new Int32Array(12);
const off=[[0,0,0,0],[1,0,0,1],[0,1,0,0],[0,0,0,1],[0,0,1,0],[1,0,1,1],[0,1,1,0],[0,0,1,1],[0,0,0,2],[1,0,0,2],[1,1,0,2],[0,1,0,2]];

// Separable filtering at print scale. Generate the same halo either side of the joint.
const w=new Float32Array(J),tmp=new Float32Array(J),planes=Array.from({length:5},()=>new Float32Array(J));
function slice(i){
  const pl=planes[(i+5)%5];
  for(let j=0;j<=M;j++)column(i*step-N*step/2,j*step-M*step/2-shift,w,j*K,K,dz,base);
  for(let j=0;j<=M;j++){
    const start=j*K;
    for(let k=0;k<K;k++){
     const l=start+k;
     tmp[l]=k<2||k>=K-2?w[l]:k<4||k>=K-4?w[l]:(70*w[l]+56*(w[l-1]+w[l+1])+28*(w[l-2]+w[l+2])+8*(w[l-3]+w[l+3])+w[l-4]+w[l+4])/256;
    }
  }
  for(let l=0;l<J;l++)pl[l]=l<2*K||l>=J-2*K?tmp[l]:.38*tmp[l]+.245*(tmp[l-K]+tmp[l+K])+.065*(tmp[l-K*2]+tmp[l+K*2]);
}
for(let i=-2;i<2;i++)slice(i);
function fill(i){
  let x=(i&1)*J;cache.fill(-1,x*4,(x+J)*4);
  slice(i+2);
  let a=planes[(i+3)%5],b=planes[(i+4)%5],cc=planes[i%5],dd=planes[(i+1)%5],f=planes[(i+2)%5];
  for(let l=0;l<J;l++){
   let V=.38*cc[l]+.245*(b[l]+dd[l])+.065*(a[l]+f[l]);
   if(inverse)V=-V;
   val[x+(inverse?l+K-1-2*(l%K):l)]=V>=0?Math.max(.0014,V):Math.min(-.0014,V);
  }
  for(let j=0;j<=M;j++)if(!(val[x+j*K]>0&&val[x+j*K+K-1]<0))throw Error('Bounds '+[i,j]);
}
function strip(i){
 let a=id(i,0,0),b=id(i+1,0,0);
 for(let j=0;j<M;j++,a+=K,b+=K){
  let r=(val[a]>0)|((val[b]>0)<<1)|((val[b+K]>0)<<2)|((val[a+K]>0)<<3);
  for(let k=0;k<K-1;k++){
   let l=k+1,w=(val[a+l]>0)|((val[b+l]>0)<<1)|((val[b+K+l]>0)<<2)|((val[a+K+l]>0)<<3);
   let state=r|(w<<4);r=w;if(!state||state===255)continue;
   let mask=edgeTable[state];
   for(let h=0;mask;h++,mask>>=1)if(mask&1){
     let o=off[h];ee[h]=edge(i+o[0],j+o[1],k+o[2],o[3]);
   }
   for(let h=state*16;triTable[h]!==-1;h+=3)face(ee[triTable[h]],ee[triTable[h+2]],ee[triTable[h+1]]);
  }
 }
}
function end(i){
 for(let j=0;j<M;j++){wall(i,j,1,!i);face(middle,corner(i,j,0),corner(i,j+1,0),!!i)}
}
fill(0);end(0);
for(let i=0;i<N;i++){
 fill(i+1);strip(i);wall(i,0,0,false);wall(i,M,0,true);
 face(middle,corner(i+1,0,0),corner(i,0,0));face(middle,corner(i,M,0),corner(i+1,M,0));
}
end(N);

// Keep only material continuously connected to the base. Detect closed internal bubbles separately.
const par=new Int32Array(nv).fill(-1);
function root(i){let j=i;while(par[j]>=0)j=par[j];while(i!==j){let k=par[i];par[i]=j;i=k}return j}
function join(a,b){a=root(a);b=root(b);if(a===b)return;if(par[a]>par[b]){let t=a;a=b;b=t}par[a]+=par[b];par[b]=a}
for(let t=0;t<3*nf;t+=3){join(F[t],F[t+1]);join(F[t],F[t+2])}
const main=root(middle),map=new Int32Array(nv),omitted=[];let n=0,f=0;
for(let i=0;i<nv;i++){
 if(root(i)===main){map[i]=n;for(let j=0;j<3;j++)P[n*3+j]=P[i*3+j];n++}
 else{map[i]=-1;if(par[i]<0)omitted.push([-par[i],...P.slice(i*3,i*3+3)])}
}
for(let i=0;i<nf*3;i+=3)if(map[F[i]]!==-1){
 F[f++]=map[F[i]];F[f++]=map[F[i+1]];F[f++]=map[F[i+2]];
}
nv=n;nf=f/3;P=P.subarray(0,n*3);F=F.subarray(0,f);
const stats={nv,nf,genus:1-(nv-nf/2)/2,removed:omitted.length,largest:omitted.sort((a,b)=>b[0]-a[0]).slice(0,4)};
console.log(stats);
function audit(){
 const first=new Int32Array(nv).fill(-1),next=new Int32Array(nf*3);
 for(let i=0;i<F.length;i++){let k=F[i];next[i]=first[k];first[k]=i}
 const head=i=>F[i%3===2?i-2:i+1];
 let errors=0;
 for(let i=0;i<F.length;i++){
   let a=F[i],b=head(i),match=0;for(let t=first[b];t!==-1;t=next[t])if(head(t)===a)match++;
   if(match!==1){if(errors<3)console.log('Edge mismatch',i,a,b,match,P.slice(3*a,3*a+3),P.slice(3*b,3*b+3));errors++}
 }
 assert.equal(errors,0);stats.edgeErrors=errors;
}
audit();

await MeshoptSimplifier.ready;
// A metric-only collapse can join opposite fans across a thin local ridge.
// Lock a one-ring neighbourhood there and rerun from the untouched source.
MeshoptSimplifier.useExperimentalFeatures=true;
const locks=new Uint8Array(nv);
let simple,error;
for(let pass=0;pass<12;pass++){
  [simple,error]=MeshoptSimplifier.simplifyWithAttributes(F,P,3,new Float32Array(nv),1,[],locks,3*(wide?(inverse?164000:182000):(inverse?82000:116000)),.005);
  const seen=new Set(),pin=new Set();
  for(let i=0;i<simple.length;i++){
    const a=simple[i],b=simple[i%3===2?i-2:i+1],key=a*nv+b;
    if(seen.has(key)){pin.add(a);pin.add(b)}
    seen.add(key);
  }
  if(!pin.size)break;
  for(let i=0;i<F.length;i+=3){
    if(pin.has(F[i])||pin.has(F[i+1])||pin.has(F[i+2]))locks[F[i]]=locks[F[i+1]]=locks[F[i+2]]=1;
  }
  console.log('Protected vertices on pass',pass,pin.size);
}
const [mapping,count]=MeshoptSimplifier.compactMesh(simple);
const points=new Float32Array(3*count);
for(let i=0;i<nv;i++){
  const t=mapping[i];if(t>=count)continue;
  const [x,z]=local(P[3*i]-N*step/2,P[3*i+1]-M*step/2);
  const h=inverse?(K-1)*dz-base-P[3*i+2]:P[3*i+2];
  points[t*3]=x;
  points[t*3+1]=inverse&&h<.6?.6+(h-.6)*.5:h;
  points[t*3+2]=z;
}
if(inverse)for(let i=0;i<simple.length;i+=3){const j=simple[i];simple[i]=simple[i+1];simple[i+1]=j;}
P=points;F=simple;nv=count;nf=F.length/3;
// Rotating the end walls to Float32 can leave a zero-area triangle.
// Exchange its long diagonal with the neighbouring face without moving a point.
function area(a,b,c){
  const u=P[3*b]-P[3*a],v=P[3*b+1]-P[3*a+1],w=P[3*b+2]-P[3*a+2];
  const r=P[3*c]-P[3*a],s=P[3*c+1]-P[3*a+1],t=P[3*c+2]-P[3*a+2];
  return Math.hypot(v*t-w*s,w*r-u*t,u*s-v*r);
}
const length=(a,b)=>Math.hypot(...[0,1,2].map(j=>P[3*a+j]-P[3*b+j]));
for(let i=0;i<F.length;i+=3){
  if(area(F[i],F[i+1],F[i+2]))continue;
  const [a,b,m]=[0,1,2].map(k=>[F[i+k],F[i+(k+1)%3],F[i+(k+2)%3]])
    .sort(([x,y],[z,w])=>length(z,w)-length(x,y))[0];
  const j=F.findIndex((v,k)=>v===b&&F[k%3===2?k-2:k+1]===a);
  assert(j>=0);
  const t=j-j%3,d=F[t+(j+2)%3];
  assert(area(b,m,d)>0&&area(m,a,d)>0&&Math.abs(area(b,a,d)-area(b,m,d)-area(m,a,d))<1e-8);
  F.set([b,m,d],i);F.set([m,a,d],t);
}

console.log({nv,nf,genus:1-(nv-nf/2)/2,error});
audit();
assert(nv<=100000&&1-(nv-nf/2)/2===3);
const positions=P,indices=F;
const attribution="Open Place Models contributors. Derived from PNOA orthophotography © IGN/CNIG and MDT2 PNOA 2009–10 © Xunta de Galicia, Instituto de Estudos do Territorio. CC BY 4.0.";
const coordinates=[0,1,2].map(axis=>positions.filter((_,i)=>i%3===axis));
const min=coordinates.map(axis=>Math.min(...axis)),max=coordinates.map(axis=>Math.max(...axis));
const indexBuffer=nv<65536?Uint16Array.from(indices):Uint32Array.from(indices);
const binary=Buffer.concat([Buffer.from(positions.buffer),Buffer.from(indexBuffer.buffer)]);
const document={
  asset:{version:'2.0',generator:'Open Place Models',copyright:attribution,extras:{baseElevation:inverse?0:-base,verticalDatum:'Alicante (orthometric)',previewDirection:[-.65,.53,-.89]}},
  scene:0,scenes:[{nodes:[0]}],nodes:[{mesh:0}],meshes:[{primitives:[{attributes:{POSITION:0},indices:1}]}],
  buffers:[{byteLength:binary.length}],bufferViews:[
    {buffer:0,byteLength:positions.byteLength,target:34962},
    {buffer:0,byteOffset:positions.byteLength,byteLength:indexBuffer.byteLength,target:34963}
  ],
  accessors:[{bufferView:0,componentType:5126,count:positions.length/3,type:'VEC3',min,max},
    {bufferView:1,componentType:nv<65536?5123:5125,count:indices.length,type:'SCALAR'}]
};
const json=Buffer.from(JSON.stringify(document)),jsonSize=Math.ceil(json.length/4)*4,binSize=Math.ceil(binary.length/4)*4;
const glb=Buffer.alloc(28+jsonSize+binSize);
glb.write('glTF');glb.writeUInt32LE(2,4);glb.writeUInt32LE(glb.length,8);glb.writeUInt32LE(jsonSize,12);
glb.write('JSON',16);glb.fill(0x20,20,20+jsonSize);json.copy(glb,20);
glb.writeUInt32LE(binSize,20+jsonSize);glb.write('BIN\0',24+jsonSize);binary.copy(glb,28+jsonSize);



assert(glb.length<=4*1024*1024);
let volume=0,minimumArea=Infinity;
for(let i=0;i<F.length;i+=3){
 const a=3*F[i],b=3*F[i+1],q=3*F[i+2];
 const x=P[a],y=P[a+1],z=P[a+2],u=P[b]-x,v=P[b+1]-y,w=P[b+2]-z,r=P[q]-x,s=P[q+1]-y,t=P[q+2]-z;
 const A=v*t-w*s,B=w*r-u*t,C=u*s-v*r;

 minimumArea=Math.min(minimumArea,Math.hypot(A,B,C)/2);
 volume+=(x*A+y*B+z*C)/6;
}
assert(volume>0&&minimumArea>0);
const info={vertices:nv,triangles:nf,min,max,volume,minimumArea,genus:3,glbBytes:glb.length};
const plus=(name,data)=>fs.writeFileSync(file(name),JSON.stringify(data,null,2)+'\n');
console.log(info);
fs.writeFileSync(file(inverse?'cutter.glb':'print.glb'),glb);
if(inverse){
 // Keep a narrow envelope of material on the cliff side. The binary
 // negative removes everything down to the actual air/rock interface.
 // Far from the edge the unmodified inland surface retains the cartography.
 const columns=wide?201:177,rows=wide?81:77,pitch=wide?3.5:2,elevations=[];
 for(let j=0;j<rows;j++)for(let i=0;i<columns;i++){
   const u=pitch*(i-(columns-1)/2),v=pitch*((rows-1)/2-j);
   const {D,top,sand}=column(u,v-shift,null,0,0);
   const stock=Math.min(1,Math.max(0,Math.min((wide?334:165)-Math.abs(u),(wide?125:64)-Math.abs(v))/4));
   const ground=D>=0?top:Math.max(.01,sand);
   const allowance=D>=(wide?-9:-5.3)?Math.max(wide?16.8:13.5,top-.06):Math.max(.01,sand+.38);
   const weight=Math.min(1,Math.max(0,(.8-D)/.8))*stock;
   const value=ground+(Math.max(ground,allowance)-ground)*weight;
   elevations.push(Math.round(value*100)/100);
 }
 // Illustrative low tide. The interior edge stays behind the cliff line,
 // so only the sea polygon is trimmed and the approach paths are retained.
 const shore=wide?[...lowTide,[336,-128],[-336,-128]]:[[-165,29],[-156,43],[-147,46],[-138,43],[-124,45],[-112,41],[-103,34],
   [-93,31],[-76,29],[-62,30],[-48,28],[-32,30],[-17,32],[-3,30],[10,33],[24,34],
   [33,36],[44,35],[62,34],[79,31],[91,35],[103,38],[117,41],[124,48],[140,52],
   [151,51],[163,49],[166,40],[166,-30],[105,-32],[50,-36],[-30,-33],[-88,-28],[-165,-32]];
 const exposedShore=shore.map(([u,v])=>local(u,v).map(x=>+x.toFixed(5)));
 const terrain=JSON.stringify({grid:{step:pitch,columns,rows,rotation:angle,elevations},exposedShore})+'\n';
 assert(Buffer.byteLength(terrain)<256*1024);
 fs.writeFileSync(file('terrain.json'),terrain);
 plus('cutter-audit.json',{...info,sidecarBytes:Buffer.byteLength(terrain)});
}else{
 const rot=(rotation??22)*Math.PI/180;
 function metres(e,n,h){
   const [x,z]=local((e-E0)*Math.cos(rot)+(n-N0)*Math.sin(rot),shift+(n-N0)*Math.cos(rot)-(e-E0)*Math.sin(rot));
   return [x,h,z];
 }
 function probe(a,b){
   const p=metres(a[0],a[1],a[2]+base),q=metres(b[0],b[1],b[2]+base);
   const ids=[];
   outer:for(let i=0;i<indices.length;i+=3){
     for(let k=0;k<3;k++){
       const u=P[3*indices[i]+k],v=P[3*indices[i+1]+k],w=P[3*indices[i+2]+k];
       if(Math.max(u,v,w)<Math.min(p[k],q[k])||Math.min(u,v,w)>Math.max(p[k],q[k]))continue outer;
     }
     ids.push(indices[i],indices[i+1],indices[i+2]);
   }
   return rawMeshRayCast(P,ids,p,q).map(hit=>+(hit.position[1]-base).toFixed(3));
 }
 const rays=[];
const portals=[
  [[178,39],[204,53],[191,46.1],[188.6,55]],
  [[216,57],[234.5,70.6],[226,64.7],[227,72]],
  [[240,75.6],[259,83.35],[250,79],[250.3,84.5]]
];
for(const [a,b,roof,pier] of portals){
  const profiles=probe([...roof,23],[...roof,-1]),foot=probe([...pier,23],[...pier,-1]);
  const sightlines=[];
  for(const z of [1.85,3.8,5.6])for(const offset of [-.62,0,.62]){
    const from=[a[0],a[1]+offset,z],to=[b[0],b[1]+offset,z];
    const hits=probe(from,to).length;
    sightlines.push({from,to,hits});
  }
  rays.push({roof,profiles,pier,foot,sightlines});
  console.log(roof,profiles,pier,foot,sightlines.map(s=>s.hits));
}

for(const {profiles,foot,sightlines} of rays){
  assert(profiles.length===3&&profiles[0]-profiles[1]>1.5&&profiles[1]-profiles[2]>6);
  assert(foot.length===1&&foot[0]>10);
  assert(sightlines.every(s=>s.hits===0),'Unobstructed passage');
}
const westernChecks=[];
if(wide){
  for(const [e,n,lo,hi] of [
    [-190,10,9,16],[-191,36,7,15],[-46,71,7,16],[-59,14,9,18],
    [-190,22,0,1.5],[-44,29,0,1.5],[-103,-10,0,1.5],[13,-16,0,1.5],
    [-23,-41,0,1.5],[60,-35,0,1.5]
  ]){
    const hits=probe([e,n,24],[e,n,-1]);
    console.log('West',e,n,hits);
    assert(hits.length===1&&hits[0]>lo&&hits[0]<hi,'Western terrain check '+[e,n]);
    westernChecks.push({e,n,lo,hi,height:hits[0]});
  }
}
plus('audit.json',{...info,rays,...(wide?{westernChecks}:{})});
}
