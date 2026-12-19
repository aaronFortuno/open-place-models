import assert from 'node:assert/strict';
import {readFile,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {openSolids,printIndexedGlb} from './monument-solids.mjs';
import {cleanPrintMesh,readPrintMesh,auditPrintMesh,rawMeshRayCast} from './clean-print-mesh.mjs';

const id='monumental-barcelona',path=`models/${id}/r1/`,dir=new URL('../'+path,import.meta.url);
const survey=JSON.parse(await readFile(new URL('survey.json',dir),'utf8'));
const {Manifold,CrossSection,mesh,turned}=await openSolids();
const {anchor,ground,parameters:p}=survey,k=111320*Math.cos(anchor[1]*Math.PI/180);
const geo=([e,n])=>[anchor[0]+e/k,anchor[1]+n/111320];
const local=([lon,lat])=>[(lon-anchor[0])*k,(lat-anchor[1])*111320];
const world=([e,n],asl)=>[e,asl-ground,-n];
const ring=(r,count=72)=>Array.from({length:count},(_,i)=>[r*Math.cos(2*Math.PI*i/count),r*Math.sin(2*Math.PI*i/count)]);
const section=rings=>CrossSection.ofPolygons(rings,'EvenOdd');
function extrude(s,bottom,top){return s.extrude(top-bottom).translate([0,0,bottom-ground]).rotate(-90,0,0);}
function combine(operation,solids){const r=Manifold[operation](solids);for(const s of solids)s.delete();assert.equal(r.status(),'NoError');return r;}
// Annular radial profiles retain the open arena and the gap under the canopy.
// Profile vertices describe real broad tiers, rather than individual seats.
function radial(profile,count=72){
 const vertices=profile.flatMap(([r,h])=>ring(r,count).flatMap(q=>world(q,h))),faces=[];
 for(let row=0;row<profile.length;row++)for(let i=0;i<count;i++){
  const a=row*count+i,b=row*count+(i+1)%count,c=((row+1)%profile.length)*count+i,d=((row+1)%profile.length)*count+(i+1)%count;
  faces.push(a,b,d,a,d,c);
 }
 let volume=0;for(let i=0;i<faces.length;i+=3){const[a,b,c]=faces.slice(i,i+3).map(v=>vertices.slice(v*3,v*3+3));volume+=(a[0]*(b[1]*c[2]-b[2]*c[1])+a[1]*(b[2]*c[0]-b[0]*c[2])+a[2]*(b[0]*c[1]-b[1]*c[0]))/6;}
 if(volume<0)for(let i=0;i<faces.length;i+=3)[faces[i+1],faces[i+2]]=[faces[i+2],faces[i+1]];
 const solid=mesh(vertices,faces);assert.equal(solid.status(),'NoError');assert(solid.volume()>0);return solid;
}
function rect(t,half,depth){const [e,n]=t.centre,r=Math.hypot(e,n),u=[e/r,n/r],v=[-u[1],u[0]];return[[-half,-depth],[half,-depth],[half,depth],[-half,depth]].map(([a,b])=>[e+a*v[0]+b*u[0],n+a*v[1]+b*u[1]]);}
const outer=survey.roofOutline.map(local),lip=survey.roofOpening.map(local);
const own=section([outer]),innerWall=own.offset(-p.wallThickness,'Miter'),wall=own.subtract(innerWall),canopy=section([outer,lip]);
const pieces=[extrude(wall,ground,p.wallTop),extrude(canopy,p.canopyBottom,p.canopyTop)];
innerWall.delete();wall.delete();canopy.delete();
const profile=[[p.arenaRadius,ground],[49.1,ground],[49.1,p.upperTierTop],[42.0,p.upperTierBottom],[41.4,p.upperTierBottom]];
for(let i=p.lowerTiers.length-1;i>=0;i--){const[r,h]=p.lowerTiers[i];profile.push([r,h]);if(i>0)profile.push([r,p.lowerTiers[i-1][1]]);}
pieces.push(radial(profile));
const projected=[own],towerControls=[];
for(const t of survey.towers){
 const plan=section([rect(t,t.halfWidth,t.halfDepth)]);projected.push(plan);
 pieces.push(extrude(plan,ground,t.bodyTop));
 const [e,n]=t.centre;
 if(t.kind==='dome'){
  const b=t.bodyTop-.15,h=t.top-b;
  pieces.push(turned(e,-n,[[b,1.9],[b+.55,2.1],[b+h*.30,2.3],[b+h*.55,2.04],[b+h*.78,1.34],[t.top-.35,.38],[t.top,.12]].map(([asl,r])=>[asl-ground,r]),16));
 }else{
  // Four northern towers have shallow hipped roofs, not onion domes.
  const r=rect(t,t.halfWidth+.12,t.halfDepth+.12),roofProjection=section([r]),vertices=r.flatMap(q=>world(q,t.bodyTop-.12));
  projected.push(roofProjection);
  vertices.push(...world(t.centre,t.top));const faces=[0,2,1,0,3,2,0,1,4,1,2,4,2,3,4,3,0,4];
  let roof=mesh(vertices,faces);if(roof.volume()<0){roof.delete();for(let i=0;i<faces.length;i+=3)[faces[i+1],faces[i+2]]=[faces[i+2],faces[i+1]];roof=mesh(vertices,faces);}assert(roof.volume()>0);pieces.push(roof);
 }
 towerControls.push({name:t.name,xy:t.centre,sourceElevation:t.sourceElevation,toleranceMetres:t.kind==='dome'?1.0:.5});
}
// The main southwest entrance is a stepped masonry screen between the two towers.
const entrance={centre:[-36,-36],halfWidth:8.2,halfDepth:1.6};
const entrancePlan=section([rect(entrance,entrance.halfWidth,entrance.halfDepth)]);projected.push(entrancePlan);
pieces.push(extrude(entrancePlan,ground,40.5));
const middlePlan=section([rect(entrance,3.8,1.65)]);projected.push(middlePlan);pieces.push(extrude(middlePlan,39.9,42.4));

let solid=combine('union',pieces);
// Broad pointed façade recesses read in monochrome; decorative tiles are omitted.
const cuts=[],openingControls=[];
function radiusAt(angle){
 const u=[Math.cos(angle),Math.sin(angle)];let radius=0;
 for(let i=0;i<outer.length;i++){const a=outer[i],b=outer[(i+1)%outer.length],d=[b[0]-a[0],b[1]-a[1]],cross=u[0]*d[1]-u[1]*d[0];if(Math.abs(cross)<1e-8)continue;const t=(a[0]*d[1]-a[1]*d[0])/cross,s=(a[0]*u[1]-a[1]*u[0])/cross;if(t>0&&s>=0&&s<=1)radius=Math.max(radius,t);}return radius;
}
function recess(name,q,u,halfWidth,bottom,spring,crown,depth){
 const v=[-u[1],u[0]],profile=[[-halfWidth,bottom-ground],[halfWidth,bottom-ground],[halfWidth,spring-ground],[0,crown-ground],[-halfWidth,spring-ground]],s=section([profile]);
 const cut=s.extrude(depth+.4).transform([v[0],0,-v[1],0,0,1,0,0,-u[0],0,u[1],0,q[0]+u[0]*.4,0,-q[1]-u[1]*.4,1]);
 s.delete();cuts.push(cut);openingControls.push({name,q,u,elevation:(bottom+spring)/2,depth});
}
for(let i=0;i<40;i++){
 const angle=2*Math.PI*(i+.33)/40,u=[Math.cos(angle),Math.sin(angle)],r=radiusAt(angle),q=u.map(x=>x*r);
 if(survey.towers.some(t=>Math.hypot(t.centre[0]-q[0],t.centre[1]-q[1])<5.2)||Math.hypot(q[0]+36,q[1]+36)<10)continue;
 const h=survey.facadeRecess;recess('upper-bay-'+i,q,u,h.halfWidth,h.bottom,h.spring,h.crown,h.depth);
 if(i%2===0)recess('lower-bay-'+i,q,u,1.25,18,23.2,25.6,.7);
}
const entranceNormal=[-Math.SQRT1_2,-Math.SQRT1_2],entranceTangent=[Math.SQRT1_2,-Math.SQRT1_2];
for(const a of [-5,0,5]){const q=entrance.centre.map((x,i)=>x+entranceTangent[i]*a+entranceNormal[i]*entrance.halfDepth);recess('entrance-'+a,q,entranceNormal,1.55,16.8,24.5,28.1,.85);recess('entrance-upper-'+a,q,entranceNormal,1.05,30,34,36.3,.7);}
if(cuts.length)solid=combine('difference',[solid,...cuts]);
const sourceMesh=solid.getMesh();
const clean=cleanPrintMesh(sourceMesh.vertProperties,sourceMesh.triVerts);
const attribution='Open Place Models contributors · Institut Cartogràfic i Geològic de Catalunya (CC BY 4.0)';
const output=printIndexedGlb(clean.positions,clean.indices,attribution,[-1,.85,1]);
const raw=readPrintMesh(output.glb),audit=auditPrintMesh(raw.positions,raw.indices);assert(audit.passed);assert.equal(audit.components,1,'The entire stadium is connected');
const ray=(q,bottom=ground-1,top=55)=>rawMeshRayCast(raw.positions,raw.indices,world(q,top),world(q,bottom));
const controls={contacts:[],surfaceControls:[],airControls:[],sourceComparisons:[],facadeControls:[]};
for(const o of openingControls.filter((o,i)=>o.name.startsWith('entrance-')||i%6===0)){
 const from=o.q.map((x,i)=>x+o.u[i]*1.3),to=o.q.map((x,i)=>x-o.u[i]*2),hits=rawMeshRayCast(raw.positions,raw.indices,world(from,o.elevation),world(to,o.elevation));assert(hits.length,o.name);const hit=hits[0].position,depth=(o.q[0]-hit[0])*o.u[0]+(o.q[1]+hit[2])*o.u[1];assert(depth>o.depth-.12,o.name+' actual recess depth');controls.facadeControls.push({name:o.name,from:geo(from),to:geo(to),elevation:o.elevation,expectedLocation:geo([hit[0],-hit[2]]),depthMetres:depth});
}
for(let i=0;i<8;i++){const a=(i+.13)*Math.PI/4,q=[49.3*Math.cos(a),49.3*Math.sin(a)];if(ray(q).length)controls.contacts.push({name:'wall-foot-'+i,location:geo(q),elevation:ground});}
for(const q of survey.samples.filter(q=>['roof','grade'].includes(q.kind))){const hits=ray(q.xy);assert(hits.length,q.id);const elevation=hits[0].position[1]+ground;controls.surfaceControls.push({name:q.id,location:geo(q.xy),expectedElevation:elevation,toleranceMetres:.025});controls.sourceComparisons.push({name:q.id,sourceElevation:q.dsm,meshElevation:elevation,differenceMetres:elevation-q.dsm});}
for(const t of towerControls){const hits=ray(t.xy);assert(hits.length);const elevation=hits[0].position[1]+ground;assert(Math.abs(elevation-t.sourceElevation)<=t.toleranceMetres,t.name+' height');controls.surfaceControls.push({name:t.name,location:geo(t.xy),expectedElevation:elevation,toleranceMetres:.025});controls.sourceComparisons.push({...t,meshElevation:elevation,differenceMetres:elevation-t.sourceElevation});}
for(const q of [[0,0],[12,0],[-12,0],[0,12],[0,-12]]){assert.equal(ray(q,17,55).length,0,'The arena stays open');controls.airControls.push({name:'arena-'+q.join('-'),location:geo(q),minElevation:17,maxElevation:55});}
// Check the open band below the canopy at a real radial section.
const canopyAir=[44*Math.cos(.15),44*Math.sin(.15)];assert.equal(ray(canopyAir,29,36).length,0);controls.airControls.push({name:'below-canopy',location:geo(canopyAir),minElevation:29,maxElevation:36});
const footprint=CrossSection.union(projected),rings=footprint.toPolygons();
const insideRing=(p,r)=>{let inside=false;for(let i=0,j=r.length-1;i<r.length;j=i++){const a=r[i],b=r[j];if((a[1]>p[1])!==(b[1]>p[1])&&p[0]<(b[0]-a[0])*(p[1]-a[1])/(b[1]-a[1])+a[0])inside=!inside;}return inside;};
const edgeDistance=(p,a,b)=>{const d=[b[0]-a[0],b[1]-a[1]],l=d[0]**2+d[1]**2,t=l?Math.max(0,Math.min(1,((p[0]-a[0])*d[0]+(p[1]-a[1])*d[1])/l)):0;return Math.hypot(p[0]-a[0]-d[0]*t,p[1]-a[1]-d[1]*t);};
let outside=0;for(let i=0;i<raw.positions.length;i+=3){const q=[raw.positions[i],-raw.positions[i+2]];if(!rings.some(r=>insideRing(q,r)))outside=Math.max(outside,Math.min(...rings.flatMap(r=>r.map((a,i)=>edgeDistance(q,a,r[(i+1)%r.length])))));}assert(outside<.002,'Footprint must cover every exported vertex');
const polygons=rings.map(r=>{const points=r.map(geo);points.push(points[0]);return[points];});
const all=polygons.flat(2),bbox=[Math.min(...all.map(q=>q[0])),Math.min(...all.map(q=>q[1])),Math.max(...all.map(q=>q[0])),Math.max(...all.map(q=>q[1]))];
const feature={type:'Feature',id,bbox,geometry:{type:'MultiPolygon',coordinates:polygons},properties:{name:'La Monumental — plaça de toros de Barcelona',place:'Barcelona, Spain',country:'Spain',city:'Barcelona',geometryType:'building',aliases:['Plaça de braus Monumental','Plaza de toros Monumental','La Monumental','Monumental bullring'],revision:'r1',anchor,anchorElevation:ground,height:+output.max[1].toFixed(3),mesh:path+'print.glb',thumbnail:path+'thumbnail.webp',byteLength:output.glb.length,license:'CC-BY-4.0',spatialDataLicense:'CC-BY-4.0',attribution,sources:survey.sources,replacement:{mode:'footprint',featureIds:['icgc-883143','ES.SDGC.BU.1637801DF3813F_part7','ES.SDGC.BU.1637801DF3813F_part18','40914453']}}};
await writeFile(new URL('print.glb',dir),output.glb);
await writeFile(new URL('controls.json',dir),JSON.stringify(controls,null,2)+'\n');
await writeFile(new URL('audit.json',dir),JSON.stringify({...audit,sha256:createHash('sha256').update(output.glb).digest('hex'),byteLength:output.glb.length,anchor,anchorElevation:ground,maximumProjectionOutsideFootprintMetres:outside,cleanup:clean.cleanup},null,2)+'\n');
if(process.argv[2])await writeFile(process.argv[2],JSON.stringify(feature,null,2)+'\n');
console.log({bytes:output.glb.length,vertices:output.vertices,triangles:output.triangles,components:audit.components,height:feature.properties.height});
solid.delete();footprint.delete();for(const s of projected)s.delete();
