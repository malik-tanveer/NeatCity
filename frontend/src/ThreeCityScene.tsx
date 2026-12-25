import { useEffect, useRef } from 'react';

export function ThreeCityScene(){
  const canvasRef=useRef<HTMLCanvasElement>(null);
  useEffect(()=>{
    const canvas=canvasRef.current;if(!canvas)return;
    let cancelled=false;let cleanup=()=>{};
    void import('three').then(THREE=>{
      if(cancelled)return;
      let renderer:InstanceType<typeof THREE.WebGLRenderer>;
      try{renderer=new THREE.WebGLRenderer({canvas,alpha:true,antialias:true,powerPreference:'low-power'});}catch{return}
      renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.6));
      renderer.setSize(canvas.clientWidth,canvas.clientHeight,false);
      renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.setClearColor(0x000000,0);
      const scene=new THREE.Scene();
      const camera=new THREE.PerspectiveCamera(35,canvas.clientWidth/canvas.clientHeight,.1,100);
      camera.position.set(8,9,11);camera.lookAt(0,.15,0);
      scene.add(new THREE.HemisphereLight(0xf3fff4,0x708675,2.1));
      const key=new THREE.DirectionalLight(0xfff5db,3.1);key.position.set(5,9,7);scene.add(key);
      const fill=new THREE.DirectionalLight(0xa2e8bb,1.5);fill.position.set(-7,4,-5);scene.add(fill);
      const world=new THREE.Group();scene.add(world);
      const ground=new THREE.Mesh(new THREE.BoxGeometry(10,.16,10),new THREE.MeshStandardMaterial({color:0xe5eee5,roughness:.92}));ground.position.y=-.18;world.add(ground);
      const roads=new THREE.MeshStandardMaterial({color:0xf9fbf8,roughness:1});
      for(const x of [-3.15,0,3.15]){const road=new THREE.Mesh(new THREE.BoxGeometry(.43,.035,9.8),roads);road.position.set(x,-.085,0);world.add(road)}
      for(const z of [-3.15,0,3.15]){const road=new THREE.Mesh(new THREE.BoxGeometry(9.8,.035,.43),roads);road.position.set(0,-.08,z);world.add(road)}
      const green=new THREE.MeshStandardMaterial({color:0xb8d7b6,roughness:1});
      for(const [x,z] of [[-1.55,-1.55],[1.55,1.55]]){const park=new THREE.Mesh(new THREE.BoxGeometry(1.7,.07,1.7),green);park.position.set(x,-.045,z);world.add(park)}
      const palette=[0xf3f4ec,0xdce9dd,0xe8eee7,0xf0e7d6,0xd6e5de];
      for(let row=-4;row<=4;row++)for(let col=-4;col<=4;col++){
        if(Math.abs(row%3)===0||Math.abs(col%3)===0||(Math.abs(row)<2&&Math.abs(col)<2))continue;
        const seed=Math.abs(Math.sin((row+9)*12.9898+(col+8)*78.233));
        const w=.48+seed*.36,d=.48+(1-seed)*.32,h=.25+Math.pow(Math.abs(Math.sin(seed*17.4)),1.25)*(seed>.64?1.45:.8);
        const material=new THREE.MeshStandardMaterial({color:palette[Math.floor(seed*palette.length)],roughness:.76,metalness:.02});
        const building=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),material);building.position.set(col*.91,h/2-.07,row*.91);world.add(building);
        const roof=new THREE.Mesh(new THREE.BoxGeometry(w*.52,.035,d*.54),new THREE.MeshStandardMaterial({color:0x91b89a,roughness:.8}));roof.position.set(building.position.x,h-.045,building.position.z);world.add(roof);
      }
      const markerMaterial=new THREE.MeshStandardMaterial({color:0x348653,emissive:0x1d633b,emissiveIntensity:.35});
      for(const [x,z] of [[-2.2,.95],[1.95,-2.1],[2.5,1.4]]){const marker=new THREE.Mesh(new THREE.SphereGeometry(.11,16,12),markerMaterial);marker.position.set(x,.24,z);world.add(marker)}
      const reduced=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      let raf=0;let width=canvas.clientWidth;let height=canvas.clientHeight;
      const resize=new ResizeObserver(entries=>{const rect=entries[0]?.contentRect;if(!rect||rect.width===width&&rect.height===height)return;width=rect.width;height=rect.height;renderer.setSize(width,height,false);camera.aspect=width/height;camera.updateProjectionMatrix()});resize.observe(canvas);
      const render=()=>{if(!reduced)world.rotation.y=Math.sin(performance.now()*.00018)*.08;renderer.render(scene,camera);if(!reduced)raf=requestAnimationFrame(render)};render();
      cleanup=()=>{cancelAnimationFrame(raf);resize.disconnect();scene.traverse(object=>{if(object instanceof THREE.Mesh){object.geometry.dispose();const materials=Array.isArray(object.material)?object.material:[object.material];materials.forEach(material=>material.dispose())}});renderer.dispose()};
    }).catch(()=>{});
    return()=>{cancelled=true;cleanup()};
  },[]);
  return <canvas ref={canvasRef} role="img" aria-label="Animated three-dimensional illustrative city blocks and streets" className="h-full w-full"/>;
}
