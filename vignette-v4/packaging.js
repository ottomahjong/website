// Packaging geometry is a provisional fit study, in millimetres.
// The approved tile mesh and original logo are supplied by the existing scene.
export const fit={tileW:22.225,tileH:31.75,tileT:14,cols:7,rows:6,gap:.35,clearance:.8,wall:3,marginX:15,marginY:24,divider:16,notchRadius:12.5,foamTop:32.5,wallTop:39};
fit.wellW=fit.cols*fit.tileW+(fit.cols-1)*fit.gap+2*fit.clearance;
fit.wellH=fit.rows*fit.tileH+(fit.rows-1)*fit.gap+2*fit.clearance;
fit.innerW=2*fit.wellW+2*fit.marginX+fit.divider;
fit.innerH=fit.wellH+2*fit.marginY;
fit.width=fit.innerW+2*fit.wall;fit.height=fit.innerH+2*fit.wall;
fit.capacity=2*fit.cols*fit.rows*2;
fit.notchDiameter=2*fit.notchRadius;
fit.remainingFoam=fit.marginY-fit.notchRadius;
if(fit.remainingFoam<10||fit.notchDiameter>=fit.wellW)throw Error('Insufficient foam around finger-access cuts');
Object.freeze(fit);
export async function makePackaging({THREE,studio,hero,face,geos,getFan,markImage,shot}){
 const {width:w,height:h,wall:t,wallTop:z,foamTop:f,innerW:iw,innerH:ih,wellW:ww,wellH:wh}=fit;
 const rig=new THREE.Group();studio.add(rig);
 const owned=[],materials=[];
 const noiseCanvas=document.createElement('canvas');noiseCanvas.width=noiseCanvas.height=128;
 const nc=noiseCanvas.getContext('2d'),data=nc.createImageData(128,128);
 let seed=241;for(let i=0;i<data.data.length;i+=4){seed=(1664525*seed+1013904223)>>>0;const value=120+(seed>>>27);data.data[i]=data.data[i+1]=data.data[i+2]=value;data.data[i+3]=255}nc.putImageData(data,0,0);
 const grain=new THREE.CanvasTexture(noiseCanvas);grain.wrapS=grain.wrapT=THREE.RepeatWrapping;grain.repeat.set(12,8);owned.push(grain);
 const paper=new THREE.MeshStandardMaterial({color:'#1a2137',roughness:.88,metalness:0,bumpMap:grain,bumpScale:.09});
 const foam=new THREE.MeshStandardMaterial({color:'#25262a',roughness:.97,bumpMap:grain,bumpScale:.18});
 const inside=new THREE.MeshStandardMaterial({color:'#20283c',roughness:.91});
 materials.push(paper,foam,inside);
 const board=(parent,width,height,depth,x,y,zz,mat)=>{
  const g=new THREE.BoxGeometry(width,height,depth);owned.push(g);const m=new THREE.Mesh(g,mat);m.position.set(x,y,zz);m.castShadow=true;m.receiveShadow=true;parent.add(m);return m
 };
 // Base, wrapped sidewalls and a continuous base floor.
 board(rig,w,h,t,0,0,t/2,paper);
 for(const sign of [-1,1]){board(rig,w,t,z-t,0,sign*(h-t)/2,(z+t)/2,paper);board(rig,t,ih,z-t,sign*(w-t)/2,0,(z+t)/2,paper)}
 // Two foam wells with finger-pull notches. Actual cavity geometry, not painted openings.
 const shape=new THREE.Shape();shape.moveTo(-iw/2,-ih/2);shape.lineTo(iw/2,-ih/2);shape.lineTo(iw/2,ih/2);shape.lineTo(-iw/2,ih/2);shape.closePath();
 const centers=[-(ww+fit.divider)/2,(ww+fit.divider)/2];
 for(const x of centers){
  const a=x-ww/2,b=x+ww/2,y=-wh/2,k=wh/2,r=fit.notchRadius;
  const hole=new THREE.Path();hole.moveTo(a,y);hole.lineTo(x-r,y);hole.absarc(x,y,r,Math.PI,2*Math.PI,false);hole.lineTo(b,y);hole.lineTo(b,k);hole.lineTo(x+r,k);hole.absarc(x,k,r,0,Math.PI,false);hole.lineTo(a,k);hole.closePath();shape.holes.push(hole);
 }
 const fg=new THREE.ExtrudeGeometry(shape,{depth:f-t,bevelEnabled:false,curveSegments:16});owned.push(fg);const fm=new THREE.Mesh(fg,foam);fm.position.z=t;fm.castShadow=fm.receiveShadow=true;rig.add(fm);
 // Thin base liner supports the bottom layer. The lid is hinged at the rear.
 board(rig,iw,ih,.35,0,0,t+.175,inside);
 const lid=new THREE.Group();lid.position.set(0,h/2,z);rig.add(lid);
 const lidThickness=3;
 const lidBoard=board(lid,w,h,lidThickness,0,-h/2,lidThickness/2,paper);
 const closed=shot==='package-closed',covered=shot==='package-covered';lid.rotation.x=closed?0:-Math.PI*0.57;
 // Use original logo luminance solely as a negative relief mask; no pigment or foil.
 const img=await markImage;const mask=document.createElement('canvas');mask.width=1024;mask.height=Math.round(1024*h/w);const mx=mask.getContext('2d',{willReadFrequently:true});
 mx.fillStyle='black';mx.fillRect(0,0,mask.width,mask.height);
 const lw=mask.width*.25,lh=lw*img.naturalHeight/img.naturalWidth;
 mx.drawImage(img,(mask.width-lw)/2,(mask.height-lh)/2,lw,lh);
 const px=mx.getImageData(0,0,mask.width,mask.height);
 for(let i=0;i<px.data.length;i+=4){const a=px.data[i+3]/255,l=Math.max(px.data[i],px.data[i+1],px.data[i+2]);const v=255-Math.round(235*a*Math.min(1,l/150));px.data[i]=px.data[i+1]=px.data[i+2]=v;px.data[i+3]=255}mx.putImageData(px,0,0);
 const relief=new THREE.CanvasTexture(mask);owned.push(relief);
 const deboss=paper.clone();deboss.bumpMap=relief;deboss.bumpScale=.65;materials.push(deboss);
 // Integrate the finish into the board face, avoiding overlapping coplanar planes.
 const printCanvas=document.createElement('canvas');printCanvas.width=1024;printCanvas.height=mask.height;
 const pc=printCanvas.getContext('2d');pc.fillStyle='#1a2137';pc.fillRect(0,0,printCanvas.width,printCanvas.height);
 pc.save();pc.translate(printCanvas.width/2,printCanvas.height/2);pc.rotate(Math.PI);pc.textAlign='center';pc.textBaseline='middle';pc.fillStyle='#f5eddf';pc.font='italic 36px Georgia';pc.fillText('The art of gathering.',0,0);pc.restore();
 const printMap=new THREE.CanvasTexture(printCanvas);printMap.colorSpace=THREE.SRGBColorSpace;owned.push(printMap);
 const printedLid=paper.clone();printedLid.color.set('#ffffff');printedLid.map=printMap;materials.push(printedLid);
 lidBoard.material=[paper,paper,paper,paper,deboss,printedLid];
 // At the packaging scale, reuse the exact exterior geometry and original artwork material.
 // Low-detail cap surfaces are used here only; macro images keep the full recessed mesh.
 if(!closed){
  const fan=getFan();if(fan.length!==8)throw Error('Packaging requires the original tile family assets');
  const names=['Joker1','Flower1','NorthWind','1Crak','1Bam','1Dot','RedDragon','SoapDragon'];
  const faces=await Promise.all(names.map(n=>face(n,512)));
  const base=hero.layers;
  const frontMat=faces.map(a=>a.material);
  const shellMats=base.map(l=>l.children[0].material);
  for(let well=0;well<2;well++)for(let row=0;row<fit.rows;row++)for(let col=0;col<fit.cols;col++){
   const n=(well*5+Math.floor((row*fit.cols+col)/4))%names.length;
   const x=centers[well]+(col-(fit.cols-1)/2)*(fit.tileW+fit.gap),y=(row-(fit.rows-1)/2)*(fit.tileH+fit.gap);
   // The hidden lower layer is represented by solid shared exterior meshes.
   for(let layer=0;layer<2;layer++){
    const tile=new THREE.Group();tile.position.set(x,y,t+.35+fit.tileT*(layer+.5));rig.add(tile);
    for(let j=0;j<3;j++){
     const mats=j===0?[shellMats[0][0],shellMats[0][1],layer===1?frontMat[n]:shellMats[0][2]]:shellMats[j];
     const mesh=new THREE.Mesh(geos[j],mats);mesh.castShadow=j!==2;mesh.receiveShadow=true;tile.add(mesh);
    }
    if(layer===1){const coat=base[2].children[1].clone();tile.add(coat)}
   }
  }
  if(covered){
   const c=document.createElement('canvas');c.width=768;c.height=896;const cc=c.getContext('2d');cc.fillStyle='#f5eddf';cc.fillRect(0,0,c.width,c.height);cc.fillStyle='#1a2137';cc.textAlign='center';cc.font='72px Georgia';cc.fillText('Vignette.',384,350);cc.font='italic 38px Georgia';cc.fillText('The art of gathering.',384,420);const markSize=96;cc.drawImage(img,336,650,markSize,markSize);const markData=cc.getImageData(336,650,markSize,markSize);for(let i=0;i<markData.data.length;i+=4){const l=Math.min(1,Math.max(markData.data[i],markData.data[i+1],markData.data[i+2])/150);markData.data[i]=Math.round(245*(1-l)+26*l);markData.data[i+1]=Math.round(237*(1-l)+33*l);markData.data[i+2]=Math.round(223*(1-l)+55*l)}cc.putImageData(markData,336,650);
   const map=new THREE.CanvasTexture(c);map.colorSpace=THREE.SRGBColorSpace;owned.push(map);const card=new THREE.MeshStandardMaterial({map,roughness:.92});materials.push(card);
   // The card spans the well, with both edges resting on the foam.
   const cw=ww+8,ch=wh+8,cd=.65;
   const cardstock=new THREE.MeshStandardMaterial({color:'#f5eddf',roughness:.94});materials.push(cardstock);
   board(rig,cw,ch,cd,centers[0],0,f+cd/2,[cardstock,cardstock,cardstock,cardstock,card,cardstock]);
  }
 }
 return {rig,closed,fit,dispose:()=>{owned.forEach(x=>x.dispose());materials.forEach(x=>x.dispose())}};
}
