import {open,readFile,writeFile} from 'node:fs/promises';
import {createRequire} from 'node:module';
import {join,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';

const root='C:/Users/testuser/Dojo-Tea-Review';
const {Matrix4,Quaternion,Triangle,Vector3} = createRequire(join(root,'package.json'))('three');
const evidence = join(dirname(fileURLToPath(import.meta.url)),'Evidence');
const capture = JSON.parse(await readFile(join(evidence,'fidelity-metrics.json'),'utf8'));
const bake = JSON.parse(await readFile(join(evidence,'material-bake.json'),'utf8'));
const file=await open(join(root,'public/previews/roji-fidelity/Roji-Wide-v3-Fidelity.glb'),'r');
async function read(offset,bytes) {
  const buffer=Buffer.allocUnsafe(bytes);
  let pos=0;
  while(pos<bytes){const r=await file.read(buffer,pos,bytes-pos,offset+pos);if(!r.bytesRead)throw new Error('Short GLB');pos+=r.bytesRead;}
  return buffer;
}
const header=await read(0,20),length=header.readUInt32LE(12), dataOffset=28+length;
const doc=JSON.parse((await read(20,length)).toString('utf8'));
if((await file.stat()).size!==bake.glbBytes||capture.environment.assetBodyBytes!==bake.glbBytes)throw new Error('Browser and cloud export sizes differ');
const camera=doc.cameras[0].perspective;
if(camera.aspectRatio!==1.5||Math.abs(camera.yfov*180/Math.PI-46.397181)>.00001)throw new Error('Unexpected camera');
async function accessor(index) {
  const a=doc.accessors[index],view=doc.bufferViews[a.bufferView];
  const dim={VEC3:3,SCALAR:1}[a.type];
  const ctor={5123:Uint16Array,5125:Uint32Array,5126:Float32Array}[a.componentType];
  const size=ctor.BYTES_PER_ELEMENT;
  if(view.byteStride&&view.byteStride!==size*dim)throw new Error('Unexpected interleaving');
  const b=await read(dataOffset+(view.byteOffset??0)+(a.byteOffset??0),a.count*dim*size);
  return new ctor(b.buffer,b.byteOffset,a.count*dim);
}
const transforms=new Map();
function visit(id,parent) {
  const n=doc.nodes[id];
  const matrix=n.matrix?new Matrix4().fromArray(n.matrix):new Matrix4().compose(
    new Vector3().fromArray(n.translation??[0,0,0]),new Quaternion().fromArray(n.rotation??[0,0,0,1]),
    new Vector3().fromArray(n.scale??[1,1,1]));
  matrix.premultiply(parent);transforms.set(n,matrix);
  for(const child of n.children??[])visit(child,matrix);
}
for(const id of doc.scenes[doc.scene].nodes)visit(id,new Matrix4());
// Sample the actual captured walk. The body column starts 10 cm above the contact surface.
const route=capture.route;
if(!capture.walk.reachedBend||route.length<2)throw new Error('Incomplete walk');
const stations=[];
for(let i=1;i<route.length;i++){
  const a=route[i-1],b=route[i];
  const n=Math.ceil(Math.max(Math.hypot(...b.eye.map((v,j)=>v-a.eye[j])),Math.abs(b.floor-a.floor))/.04);
  for(let k=0;k<n;k++)stations.push({eye:new Vector3().fromArray(a.eye).lerp(new Vector3().fromArray(b.eye),k/n),floor:a.floor+(b.floor-a.floor)*k/n});
}
stations.push({eye:new Vector3().fromArray(route.at(-1).eye),floor:route.at(-1).floor});
const cell=.4,radius=.75,groups={};
const bounds={loX:Math.min(...stations.map(v=>v.eye.x))-radius,hiX:Math.max(...stations.map(v=>v.eye.x))+radius,
  loZ:Math.min(...stations.map(v=>v.eye.z))-radius,hiZ:Math.max(...stations.map(v=>v.eye.z))+radius,
  hiY:Math.max(...stations.map(v=>v.eye.y))+radius,loY:Math.min(...stations.map(v=>v.floor))-radius};
const names=['Shrub_Wood','Planting_bamboo_culms_Wood','Canopy_olive_grey_bough_bark_Wood','Undergrowth_woodland_sedge_Wood','Pine_Bark'];
for(const name of names){
  const node=doc.nodes.find(n=>n.name===name),grid=new Map();let candidates=0;
  for(const p of doc.meshes[node.mesh].primitives){
    const pos=await accessor(p.attributes.POSITION),ix=await accessor(p.indices),mat=transforms.get(node);
    const pts=Array.from({length:pos.length/3},(_,i)=>new Vector3().fromArray(pos,i*3).applyMatrix4(mat));
    for(let i=0;i<ix.length;i+=3){
      const a=pts[ix[i]],b=pts[ix[i+1]],c=pts[ix[i+2]];
      const minX=Math.min(a.x,b.x,c.x),maxX=Math.max(a.x,b.x,c.x),minZ=Math.min(a.z,b.z,c.z),maxZ=Math.max(a.z,b.z,c.z);
      if(maxX<bounds.loX||minX>bounds.hiX||maxZ<bounds.loZ||minZ>bounds.hiZ||
        Math.max(a.y,b.y,c.y)<bounds.loY||Math.min(a.y,b.y,c.y)>bounds.hiY)continue;
      const tri=new Triangle(a,b,c);candidates++;
      for(let x=Math.floor((minX-radius)/cell);x<=Math.floor((maxX+radius)/cell);x++)
        for(let z=Math.floor((minZ-radius)/cell);z<=Math.floor((maxZ+radius)/cell);z++){
          const key=x+','+z;if(!grid.has(key))grid.set(key,[]);grid.get(key).push(tri);
        }
    }
  }
  const closest=new Vector3(),sample=new Vector3();
  let eyeMin=radius,bodyMin=radius,at=null;
  for(const {eye,floor} of stations){
    const tris=grid.get(Math.floor(eye.x/cell)+','+Math.floor(eye.z/cell))??[];
    const base=floor+.10,intervals=Math.ceil((eye.y-base)/.06);
    for(let j=0;j<=intervals;j++){
      sample.set(eye.x,base+(eye.y-base)*j/intervals,eye.z);
      for(const t of tris){
        t.closestPointToPoint(sample,closest);const d=sample.distanceTo(closest);
        if(j===intervals&&d<eyeMin)eyeMin=d;
        if(d<bodyMin){bodyMin=d;at=sample.toArray();}
      }
    }
  }
  groups[name]={candidates,minEyeMeters:eyeMin,minBodyColumnMeters:bodyMin,nearestBodyPoint:at};
}
await file.close();
const min=Math.min(...Object.values(groups).map(x=>x.minBodyColumnMeters));
// At most 2 cm along the logged path plus 3 cm vertically from a sample.
const summary={source:'Cache-disabled first-person keyboard walk, interpolated between captured frames.',
  glbSha256:bake.glbSha256,glbBytes:bake.glbBytes,browserBodyBytes:capture.environment.assetBodyBytes,
  camera,start:route[0],end:route.at(-1),positionsChecked:stations.length,maximumPathStepM:.04,maximumVerticalStepM:.06,
  searchRadiusM:radius,aboveFloorM:.1,groups,minSampledBodyClearanceM:min,conservativeBodyColumnClearanceM:min-.05};
await writeFile(join(evidence,'walk-clearance.json'),JSON.stringify(summary,null,2));
console.log(JSON.stringify(summary));
