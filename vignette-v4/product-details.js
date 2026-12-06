// Product photography uses the approved live tile meshes, not generated imagery.
export function installProductDetails(ctx){
 const {THREE,renderer,scene,cam,hero,face,prepareSet,getFan,cutLightDirection,cutSpotPosition,cutSpotMix,setWashMix,markDirty}=ctx;
 const shots=[...document.querySelectorAll('.product-shot')];
 let queue=Promise.resolve();
 function cloneTile(original,front){
  const root=original.root.clone(true);
  root.visible=true;root.position.set(0,0,0);root.scale.setScalar(1);root.quaternion.identity();
  const spin=root.children[0];spin.quaternion.identity();
  spin.children.forEach(layer=>layer.position.set(0,0,0));
  if(front){spin.children[0].children[1].geometry=front.cap;spin.children[0].children[1].material=front.material}
  return root;
 }
 async function capture(canvas){
  const name=canvas.dataset.shot;
  if(name==='family')await prepareSet();
  const joker=await face('Joker1');
  const studio=new THREE.Scene();studio.environment=scene.environment;
  const wood=name==='family',reverse=name==='reverse';
  const surface=wood?'#594334':'#cbb89c';
  studio.background=new THREE.Color(surface);
  const camera=new THREE.PerspectiveCamera(35,canvas.width/canvas.height,.1,450);
  const rig=new THREE.Group();studio.add(rig);
  const add=(original,x=0,y=0,z=0,rotation=0,front=null)=>{const tile=cloneTile(original,front);tile.position.set(x,y,z);tile.rotation.z=rotation;rig.add(tile);return tile};
  let floorZ=-7.2;
  if(name==='engraving'){
   add(hero,0,0,0,-.12,joker);
   camera.position.set(13,-9,35);camera.lookAt(-1,1,6.4);camera.fov=34;
  }else if(name==='profile'){
   add(hero,-4,1,-14.1,-.04,joker);add(hero,0,0,0,0,joker);add(hero,4,-1,14.1,.04,joker);
   floorZ=-21.4;camera.position.set(49,-35,53);camera.lookAt(0,0,0);camera.fov=42;
  }else if(reverse){
   add(hero,0,0,0,-.12,joker);floorZ=7.2;camera.position.set(19,-12,-40);camera.lookAt(0,0,-6);camera.fov=35;
  }else{
   const fan=getFan();if(fan.length!==8)throw Error('Eight tile families are not available');
   fan.forEach((tile,i)=>add(tile,(i%4-1.5)*23.6,(.5-Math.floor(i/4))*33.1,0,0,i===0?joker:null));
   camera.position.set(8,-20,139);camera.lookAt(0,0,0);camera.fov=35;
  }
  camera.updateProjectionMatrix();
  const ground=new THREE.Mesh(new THREE.PlaneGeometry(480,480),new THREE.MeshStandardMaterial({color:surface,roughness:.89,metalness:0}));
  ground.position.z=floorZ;ground.rotation.y=reverse?Math.PI:0;ground.receiveShadow=true;studio.add(ground);
  const key=new THREE.DirectionalLight('#fff1df',2.4);key.position.set(40,48,reverse?-34:38);
  key.castShadow=true;key.shadow.mapSize.set(1024,1024);
  const extent=wood?75:40;
  Object.assign(key.shadow.camera,{left:-extent,right:extent,top:extent,bottom:-extent,near:1,far:230});key.shadow.camera.updateProjectionMatrix();
  key.shadow.bias=-.00008;key.shadow.normalBias=.012;
  studio.add(key,key.target);
  const rim=new THREE.DirectionalLight('#ffbf83',1.8);rim.position.set(-35,14,reverse?42:-38);studio.add(rim);
  const fill=new THREE.DirectionalLight('#c8d7f5',.35);fill.position.set(-30,-15,reverse?-30:30);studio.add(fill);
  studio.add(new THREE.AmbientLight('#c5b7a6',.12));
  const savedDirection=cutLightDirection.clone(),savedSpot=cutSpotPosition.clone(),savedMix=cutSpotMix.value,savedWash=setWashMix.value;
  const oldSize=renderer.getSize(new THREE.Vector2()),oldDpr=renderer.getPixelRatio();
  try{
   cutLightDirection.copy(key.position).normalize();cutSpotPosition.copy(key.position);cutSpotMix.value=0;setWashMix.value=0;
   renderer.setPixelRatio(1);renderer.setSize(canvas.width,canvas.height,false);
   renderer.render(studio,camera);
   const context=canvas.getContext('2d');context.drawImage(renderer.domElement,0,0,canvas.width,canvas.height);
   // A readback check records actual image contrast, not only a successful function call.
   const pixels=context.getImageData(0,0,canvas.width,canvas.height).data;let lo=255,hi=0;
   for(let i=0;i<pixels.length;i+=4*113){const l=(pixels[i]+pixels[i+1]+pixels[i+2])/3;lo=Math.min(lo,l);hi=Math.max(hi,l)}
   if(hi-lo<12)throw Error('Product image lacks usable contrast');
   canvas.dataset.contrast=String(Math.round(hi-lo));canvas.dataset.rendered='true';
  }finally{
   cutLightDirection.copy(savedDirection);cutSpotPosition.copy(savedSpot);cutSpotMix.value=savedMix;setWashMix.value=savedWash;
   renderer.setPixelRatio(oldDpr);renderer.setSize(oldSize.x,oldSize.y,false);
   renderer.render(scene,cam);markDirty();
   ground.geometry.dispose();ground.material.dispose();key.shadow.map?.dispose();
  }
 }
 const enqueue=canvas=>{
  if(canvas.dataset.rendered)return;
  canvas.dataset.rendered='loading';
  queue=queue.then(()=>new Promise(resolve=>requestAnimationFrame(resolve))).then(()=>capture(canvas)).catch(e=>{
   canvas.dataset.rendered='error';console.error('Product detail:',e);
   const message=document.createElement('p');message.textContent='This product view could not be rendered on your device.';canvas.replaceWith(message);
  });
 };
 if('IntersectionObserver' in window){
  const observer=new IntersectionObserver(entries=>{for(const entry of entries)if(entry.isIntersecting){observer.unobserve(entry.target);enqueue(entry.target)}},{rootMargin:'240px 0px'});
  shots.forEach(canvas=>observer.observe(canvas));
 }else shots.forEach(enqueue);
}
