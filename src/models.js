import * as THREE from '../vendor/three.module.js';

// Shared geometry keeps the detailed models affordable on integrated GPUs.
const geometries=new Map();
export function bevelGeometry(w,h,d,r=.035){
  r=Math.min(r,w/3,h/3,d/3);const key=`b:${w}:${h}:${d}:${r}`;
  if(geometries.has(key))return geometries.get(key);
  const x=-w/2+r,y=-h/2+r,cw=w-2*r,ch=h-2*r,s=new THREE.Shape();
  s.moveTo(x,y);s.lineTo(x+cw,y);s.lineTo(x+cw,y+ch);s.lineTo(x,y+ch);s.closePath();
  const g=new THREE.ExtrudeGeometry(s,{depth:d-2*r,bevelEnabled:true,bevelSegments:2,steps:1,bevelSize:r,bevelThickness:r});g.translate(0,0,-d/2+r);g.computeVertexNormals();geometries.set(key,g);return g;
}
export function finish(color,metalness=.2,roughness=.6){return new THREE.MeshStandardMaterial({color,metalness,roughness});}
export function piece(parent,geometry,mat,x=0,y=0,z=0){const m=new THREE.Mesh(geometry,mat);m.position.set(x,y,z);m.castShadow=true;m.receiveShadow=true;parent.add(m);return m;}
export function bevel(parent,w,h,d,mat,x=0,y=0,z=0,r=.025){return piece(parent,bevelGeometry(w,h,d,r),mat,x,y,z);}
export function cylinder(parent,rt,rb,h,mat,x=0,y=0,z=0,segments=12){const key=`c:${rt}:${rb}:${h}:${segments}`;if(!geometries.has(key))geometries.set(key,new THREE.CylinderGeometry(rt,rb,h,segments));return piece(parent,geometries.get(key),mat,x,y,z);}
export function sphere(parent,r,mat,x=0,y=0,z=0){const key=`s:${r}`;if(!geometries.has(key))geometries.set(key,new THREE.SphereGeometry(r,16,12));return piece(parent,geometries.get(key),mat,x,y,z);}
export function limb(parent,a,b,r1,r2,mat){const p=new THREE.Vector3(...a),q=new THREE.Vector3(...b),dir=q.clone().sub(p);const m=cylinder(parent,r2,r1,dir.length(),mat,...p.clone().add(q).multiplyScalar(.5).toArray());m.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),dir.normalize());return m;}
export function labelTexture(title,subtitle='',background='#17303b',accent='#5ef2cd'){
  const c=document.createElement('canvas');c.width=1024;c.height=256;const g=c.getContext('2d');
  g.fillStyle=background;g.fillRect(0,0,c.width,c.height);g.fillStyle=accent;g.fillRect(0,0,12,256);g.fillStyle='#eef3e9';g.font='bold 78px "Segoe UI", sans-serif';g.fillText(title,45,118);g.fillStyle=accent;g.font='24px monospace';g.fillText(subtitle,50,181);g.fillRect(50,216,160,4);
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return t;
}
function tag(parent,title,subtitle,w,h,x,y,z,ry=0){const m=piece(parent,new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({map:labelTexture(title,subtitle),side:THREE.DoubleSide}),x,y,z);m.rotation.y=ry;return m;}

export function makeRifle({view=false,accent=0x54e6c6,type='rifle'}={}){
  const group=new THREE.Group(),steel=finish(0x667783,.85,.3),body=finish(0x263743,.7,.35),black=finish(0x121c24,.2,.73),rubber=finish(0x1a2227,.05,.95),edge=finish(0xa0b5ba,.85,.24),glow=finish(accent,.5,.27),lens=new THREE.MeshPhysicalMaterial({color:0x56dad2,metalness:.7,roughness:.1,transparent:true,opacity:.72});glow.emissive.set(accent);glow.emissiveIntensity=.3;
  bevel(group,.145,.155,.46,body,0,0,-.06,.018);bevel(group,.151,.065,.37,steel,0,.075,-.08,.012);
  bevel(group,.135,.115,.35,body,0,.01,-.43,.018);bevel(group,.075,.065,.30,black,0,.018,-.74,.012);
  const barrel=cylinder(group,.025,.025,.37,steel,0,.018,-.72);barrel.rotation.x=Math.PI/2;
  const muzzle=cylinder(group,.041,.041,.105,body,0,.018,-.91);muzzle.rotation.x=Math.PI/2;
  const bore=cylinder(group,.026,.026,.108,black,0,.018,-.914);bore.rotation.x=Math.PI/2;
  for(const side of [-1,1]){
    bevel(group,.009,.04,.23,glow,side*.074,.007,-.40,.003);
    for(let i=0;i<6;i++){bevel(group,.008,.025,.025,black,side*.079,.038,-.29-i*.044,.003);bevel(group,.009,.036,.018,edge,side*.044,.018,-.88-i*.03,.003);}
    bevel(group,.009,.025,.15,steel,side*.076,-.025,-.03,.003);
    for(const z of [-.19,.12]){const pin=cylinder(group,.011,.011,.152,edge,0,.03,z,8);pin.rotation.z=Math.PI/2;}
  }
  // Picatinny rail, optic with clear sight window, charging handle and ejection port.
  for(let i=0;i<15;i++)bevel(group,.105,.013,.011,black,0,.117,.105-i*.044,.003);
  bevel(group,.065,.018,.12,black,0,.128,-.12,.005);
  // Open reflex sight: four thin edges, with no solid box or tinted plate over the target.
  if(type!=="sniper"){for(const x of [-.048,.048])bevel(group,.010,.075,.020,body,x,.190,-.13,.003);
  for(const y of [.157,.223])bevel(group,.086,.009,.020,body,0,y,-.13,.003);
  }if(!view){lens.opacity=.08;lens.depthWrite=false;bevel(group,.080,.053,.003,lens,0,.19,-.14,.001);}

  bevel(group,.008,.043,.12,black,.078,.037,-.02,.003);bevel(group,.016,.015,.085,steel,.088,.064,.005,.004);
  bevel(group,.022,.021,.045,black,-.091,.035,.08,.004);
  const mag=new THREE.Group();group.add(mag);mag.position.set(0,-.10,-.08);mag.rotation.x=-.16;
  bevel(mag,.094,.245,.135,body,0,-.105,0,.012);bevel(mag,.103,.027,.146,rubber,0,-.226,0,.006);
  for(const side of [-1,1])for(let i=0;i<3;i++)bevel(mag,.005,.15,.012,black,side*.049,-.098,-.038+i*.038,.002);
  const grip=bevel(group,.077,.20,.102,rubber,0,-.156,.125,.014);grip.rotation.x=-.24;
  for(let i=0;i<5;i++)bevel(group,.080,.007,.08,black,0,-.095-i*.026,.13,.002);
  bevel(group,.075,.025,.14,black,0,-.116,.035,.005);bevel(group,.075,.08,.022,black,0,-.075,.01,.004);
  const trigger=bevel(group,.012,.054,.018,edge,0,-.09,.045,.004);trigger.rotation.x=-.28;
  bevel(group,.095,.082,.22,steel,0,.015,.27,.012);const stock=bevel(group,.113,.172,.14,body,0,-.013,.412,.018);stock.rotation.x=-.06;
  bevel(group,.121,.184,.025,rubber,0,-.013,.493,.008);bevel(group,.12,.028,.22,black,0,.087,.32,.006);
  const paint=finish(({sniper:0xc7d2d6,smg:0x27697a,lmg:0xa2834d,marksman:0x974742})[type]??0x263743,.45,.35);
  function tube(radius,length,y,z,mat){
    cylinder(group,radius,radius,length,mat,0,y,z,20).rotation.x=Math.PI/2;
  }
  if(type!=='rifle'){
    for(const s of [-1,1]){
      bevel(group,.014,.098,.404,paint,s*.077,0,-.054,.006);
      for(let i=0;i<4;i++)bevel(group,.012,.056,.017,black,s*.085,.003,-.23+i*.034,.003).rotation.x=-.32;
    }
  }
  if(type==='sniper'){
    tube(.028,.49,.018,-1.09,steel);tube(.055,.18,.018,-1.32,black);
    for(const z of [-.32,.02])bevel(group,.083,.108,.056,black,0,.154,z,.01);
    tube(.073,.59,.223,-.153,paint);
    for(const z of [.115,-.415]){
      tube(.097,.135,.223,z,black);
      for(let i=0;i<3;i++)tube(.1,.012,.223,z-.041+.04*i,i===1?glow:steel);
    }
    tube(.078,.012,.223,.182,finish(0x1d4758,.8,.13));
    cylinder(group,.05,.05,.075,black,0,.311,-.16);
    limb(group,[.06,.025,.095],[.171,.061,.164],.016,.013,steel);sphere(group,.032,black,.171,.061,.164);
    mag.scale.y=.59;
  }else if(type==='lmg'){
    mag.scale.set(.96,.38,.96);
    bevel(mag,.29,.46,.49,paint,0,-.40,-.01,.045);
    for(let i=0;i<7;i++)cylinder(group,.017,.017,.138,finish(0xd8a14e,.63,.42),-.115,.016,-.23+i*.04);
    bevel(group,.20,.122,.37,paint,0,.04,-.433,.018);
    for(let i=0;i<6;i++)tube(.056,.021,.018,-.64-.043*i,steel);
  }else if(type==='smg'){
    mag.scale.set(.76,1.26,.77);mag.rotation.x=-.32;
    bevel(group,.169,.119,.34,paint,0,.021,-.431,.019);
    bevel(group,.074,.18,.109,black,0,-.126,-.449,.014);

  }else if(type==='marksman'){
    tube(.032,.26,.018,-1.011,steel);tube(.048,.178,.018,-1.153,black);
    mag.scale.y=.74;
    for(let i=0;i<5;i++)tube(.049,.021,.018,-.66-.045*i,paint);
  }
  tag(group,({sniper:'ORION—5',smg:'FLUX—32',lmg:'ATLAS—75',marksman:'LYNX—14'})[type]??'VXR—25','NEON / ARMORY',.17,.043,type==='rifle'?.078:.089,.018,.045,Math.PI/2);
  group.userData={magazine:mag,accent:glow,view};return group;
}
export function makePistol(){
  const g=new THREE.Group(),steel=finish(0x798c94,.8,.32),dark=finish(0x26323b,.45,.5),rubber=finish(0x151f26,.04,.95),glow=finish(0x62e4cc,.4,.25);
  bevel(g,.116,.098,.36,steel,0,.018,-.075,.014);bevel(g,.112,.065,.28,dark,0,-.052,-.05,.01);
  const barrel=cylinder(g,.026,.026,.07,rubber,0,.025,-.26);barrel.rotation.x=Math.PI/2;
  const grip=bevel(g,.089,.218,.122,rubber,0,-.177,.055,.016);grip.rotation.x=-.24;
  bevel(g,.11,.028,.14,dark,0,-.276,.075,.006);bevel(g,.078,.024,.13,dark,0,-.15,-.046,.005);bevel(g,.078,.076,.02,dark,0,-.113,-.1,.004);
  for(const side of [-1,1])for(let i=0;i<6;i++)bevel(g,.006,.053,.009,rubber,side*.06,.015,.025+i*.013,.002);
  bevel(g,.028,.028,.018,rubber,0,.078,-.215,.003);bevel(g,.018,.011,.009,glow,0,.09,-.22,.002);
  for(const side of [-1,1])bevel(g,.02,.026,.025,rubber,side*.041,.079,.073,.004);
  g.userData={accent:glow};return g;
}
export function makeKnife(){
  const group=new THREE.Group();
  const gold=finish(0xf5ad42,.78,.24),pale=finish(0xffe2a3,.65,.2);
  const obsidian=finish(0x211531,.5,.32),violet=finish(0x632db9,.58,.24);
  const accent=finish(0xb591ff,.28,.2);
  accent.emissive.set(0x883aff);accent.emissiveIntensity=.85;
  // Profile coordinates are millimetres in the broad plane of the blade.
  function plate(mat,z,depth,draw,r=1.2){
    const shape=new THREE.Shape();
    draw(shape);shape.closePath();
    const geo=new THREE.ExtrudeGeometry(shape,{depth,bevelSize:r,bevelThickness:r,bevelSegments:2,curveSegments:24});
    geo.scale(.001,.001,.001);
    return piece(group,geo,mat,0,0,z*.001);
  }
  function facet(mat,z,points){
    return plate(mat,z,1,s=>points.forEach(([x,y],i)=>i?s.lineTo(x,y):s.moveTo(x,y)),.35);
  }
  // A continuous hooked spine, with a tapering gold cutting edge.
  plate(gold,-7,14,s=>{
    s.moveTo(-52,32);s.bezierCurveTo(-177,98,-324,60,-359,-142);
    s.bezierCurveTo(-276,-8,-222,4,-110,-36);
    s.lineTo(-82,-54);s.lineTo(-53,-19);
  },1);
  plate(violet,8,2,s=>{
    s.moveTo(-75,31);s.bezierCurveTo(-216,89,-315,12,-352,-124);
    s.bezierCurveTo(-278,10,-218,21,-113,-25);s.lineTo(-77,-15);
  });
  plate(obsidian,11,1,s=>{
    s.moveTo(-102,26);s.bezierCurveTo(-192,61,-281,36,-330,-63);
    s.quadraticCurveTo(-250,30,-155,4);s.lineTo(-126,-7);
  },.5);
  plate(accent,13,1,s=>{
    s.moveTo(-138,19);s.quadraticCurveTo(-231,56,-304,-25);
    s.quadraticCurveTo(-229,44,-158,11);
  },.35);
  facet(pale,12,[[-352,-126],[-298,-42],[-255,-11],[-296,-35]]);
  facet(gold,14,[[-192,9],[-130,39],[-74,25],[-89,-26],[-125,11]]);
  facet(violet,16,[[-149,26],[-103,45],[-78,15],[-104,-22]]);
  facet(accent,18,[[-132,25],[-103,35],[-91,17],[-106,3]]);
  facet(pale,20,[[-132,25],[-103,35],[-106,20]]);
  // Full tang and a double-rimmed finger loop.
  plate(obsidian,-14,28,s=>{
    s.moveTo(-101,35);s.lineTo(-71,48);s.quadraticCurveTo(13,24,105,44);
    s.lineTo(121,-5);s.quadraticCurveTo(10,-35,-84,-39);
  },3);
  for(let i=0;i<8;i++){
    const band=bevel(group,.012,.065,.036,i%3===0?gold:violet,-.063+i*.02,.006,0,.003);
    band.rotation.z=-.22;
  }
  facet(gold,20,[[-106,46],[-69,61],[-81,9],[-69,-48],[-102,-27],[-94,10]]);
  const ring=(radius,width,mat,z)=>piece(group,new THREE.TorusGeometry(radius,width,12,56),mat,.141,.026,z);
  ring(.049,.014,gold,0);ring(.049,.009,obsidian,.01);ring(.049,.003,accent,.018);
  for(let i=0;i<8;i++){
    const a=i*Math.PI/4;
    const stud=bevel(group,.013,.009,.006,pale,.141+.049*Math.cos(a),.026+.049*Math.sin(a),.021,.002);
    stud.rotation.z=a;
  }
  group.userData={accent};return group;
}
function makeGlove(parent,x,y,z,accent,rotation=0){
  const g=new THREE.Group();g.position.set(x,y,z);g.rotation.x=rotation;parent.add(g);
  const cloth=finish(0x27383d,.05,.95),pad=finish(0x46565b,.18,.8);
  bevel(g,.106,.10,.15,cloth,0,0,0,.026);bevel(g,.084,.035,.095,pad,0,.051,-.01,.009);
  for(let i=0;i<4;i++){const finger=bevel(g,.022,.06,.055,cloth,-.036+i*.025,-.042,-.055,.009);finger.rotation.x=.5;}
  const thumb=bevel(g,.033,.075,.04,pad,-.062,-.025,.02,.012);thumb.rotation.z=-.5;
  cylinder(g,.054,.048,.10,cloth,0,.005,.11).rotation.x=Math.PI/2;
    const cuff=pivot(g,0,0,.13);cuff.rotation.x=Math.PI/2+.38;
  sculpt(cuff,cloth,[[0,.057,.057],[.11,.074,.073],[.32,.082,.082]]);
  sculpt(cuff,pad,[[.012,.064,.064],[.058,.078,.078],[.207,.082,.082],[.23,.076,.076]],10);
  for(const t of [.041,.075,.18])cylinder(cuff,.082,.081,.012,t===.075?accent:cloth,0,t,0,10);
  bevel(cuff,.082,.112,.019,cloth,0,.142,-.077,.007);
  for(let i=0;i<3;i++)bevel(cuff,.048-i*.009,.009,.008,accent,0,.113+i*.023,-.089,.002);
  for(let i=0;i<4;i++)bevel(g,.021,.019,.042,pad,-.036+i*.025,.043,-.061,.006);
  return g;
}
export function makeViewWeapon(type){const primary=!['pistol','knife'].includes(type);const g=primary?makeRifle({view:true,type}):type==='knife'?makeKnife():makePistol();const accent=g.userData.accent;
  if(type==='knife'){
    const glove=makeGlove(g,0,-.014,.025,accent,.56);
    glove.rotation.y=.42;
    g.rotation.set(-.12,-.19,-.36);
  }else makeGlove(g,.01,-.17,.145,accent,-.25);if(primary)makeGlove(g,-.085,-.10,-.47,accent,.35);
  const body=new THREE.Group();g.add(body);for(const child of [...g.children])if(child!==body&&child!==g.userData.magazine)body.add(child);mergeStatic(body);if(g.userData.magazine)mergeStatic(g.userData.magazine);g.traverse(o=>{if(o.isMesh){o.castShadow=false;o.receiveShadow=false;}});return g;
}
// Cross sections are [height, half width, half depth, forward offset, lateral offset].
// Offset rings give cloth, hair and armour their own tapered silhouettes.
