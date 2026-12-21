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
function sculpt(parent,mat,rings,n=12){
  const positions=[],indices=[];
  rings.forEach(([y,w,d,z=0,x=0],j)=>{
    for(let i=0;i<n;i++){
      const a=i*Math.PI*2/n;
      positions.push(x+w*Math.sin(a),y,z+d*Math.cos(a));
      if(j){
        const k=(j-1)*n+i,l=(j-1)*n+(i+1)%n;
        indices.push(k,l,k+n,l,l+n,k+n);
      }
    }
  });
  const end=(rings.length-1)*n;
  for(let i=1;i<n-1;i++)indices.push(0,i+1,i,end,end+i,end+i+1);
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  g.setIndex(indices);g.computeVertexNormals();
  return piece(parent,g,mat);
}
function pivot(parent,x,y,z){
  const joint=new THREE.Group();joint.position.set(x,y,z);parent.add(joint);return joint;
}
export function makeOperative(index=0,id=['volt','mist','ember'][index%3]){
  const mist=id==='mist',heavy=id==='ember',volt=id==='volt';
  const group=new THREE.Group(),chest=pivot(group,0,.93,0),body=pivot(chest,0,-.93,0);
  const neck=pivot(chest,0,.60,0),head=pivot(neck,0,-1.53,0);
  const armor=finish(0x36677c,.32,.5),visor=finish(0x69faff,.32,.24);
  visor.emissive.copy(visor.color);visor.emissiveIntensity=.72;
  const suit=finish(mist?0x302743:0x26334a,.02,.94),black=finish(0x101927,.12,.72);
  const trim=finish(heavy?0xd26932:mist?0x7964b0:0xc1d4df,.32,.48),steel=finish(0x62778c,.54,.38);
  const light=finish(heavy?0xff902a:mist?0xbb8cff:0x72ebff);
  light.emissive.copy(light.color);light.emissiveIntensity=.58;
  const skin=finish(0xbb795d,.01,.83);
  sculpt(body,suit,[[.79,.16,.11],[.88,.20,.135],[1,.16,.105],[1.26,.225,.14],[1.39,.25,.129],[1.47,.14,.10],[1.56,.08,.08]]);
  sculpt(body,armor,[[1.04,.146,.124],[1.11,.185,.143],[1.32,.243,.17],[1.41,.226,.139],[1.45,.14,.113]],10);
  sculpt(body,black,[[.89,.204,.14],[.96,.199,.14],[.98,.175,.12]]);
  bevel(body,.093,.056,.023,steel,0,.933,.147,.008);
  bevel(body,.045,.013,.026,visor,0,.933,.15,.004);
  sculpt(body,mist?trim:suit,[[1.407,.208,.135],[1.48,.177,.154],[1.55,.15,.132,-.014],[1.57,.14,.12,-.025]]);
  // Sculpted head, respirator, swept optics and ear protection.
  sculpt(head,volt?skin:black,[[1.536,.055,.068,.045],[1.59,.102,.105,.025],[1.70,.13,.134,.013],[1.797,.122,.117],[1.85,.062,.063]]);
  sculpt(head,black,[[1.533,.048,.072,.055],[1.57,.09,.103,.054],[1.637,.123,.117,.043],[1.665,.079,.112,.044],[1.68,.02,.045,.116]],8);
  sculpt(head,steel,[[1.55,.036,.017,.14],[1.602,.061,.021,.161],[1.674,.01,.016,.157]],6);
  for(let i=0;i<3;i++)bevel(head,.043+i*.009,.008,.008,black,0,1.58+i*.014,.18,.002);
  if(volt){
    const silver=finish(0xe4edf7,.1,.59);
    sculpt(head,trim,[[1.65,.10,.093,-.052],[1.749,.143,.14,-.014],[1.83,.125,.126],[1.865,.072,.06]]);
    for(let i=-3;i<=3;i++){
      const x=i*.034,y=1.875-.006*i*i;
      sculpt(head,i%2?silver:trim,[[1.733+.007*Math.abs(i),.018,.02,.13-i*i*.005,x-.019],
        [1.798,.05,.09,.076,x],[y,.042,.089,.013,x+.032],[y+.041,.002,.003,-.106,x+.096]],7);
      sculpt(head,trim,[[1.721,.031,.06,-.08,x],[1.82,.049,.075,-.055,x],[y,.001,.002,-.19,x+.043]],6);
    }
  }else if(mist){
    sculpt(head,suit,[[1.477,.215,.163,-.068],[1.594,.169,.15,-.038],[1.766,.168,.18,-.012],[1.872,.125,.138],[1.913,.046,.056,-.02]]);
    sculpt(head,black,[[1.53,.061,.05,.107],[1.642,.128,.082,.096],[1.754,.138,.065,.121],[1.818,.072,.062,.113]]);
    sculpt(head,trim,[[1.76,.174,.209,.016],[1.792,.173,.205,.013],[1.853,.128,.148,.016]]);
    sculpt(body,suit,[[.621,.225,.064,-.2],[.83,.212,.081,-.165],[1.39,.256,.101,-.143],[1.49,.166,.079,-.11]]);
  }else{
    sculpt(head,armor,[[1.61,.142,.139,-.028],[1.79,.164,.18],[1.86,.123,.143],[1.889,.074,.079]],10);
    bevel(head,.09,.055,.304,trim,0,1.847,.014,.016);
    bevel(head,.285,.04,.107,steel,0,1.777,.133,.011);
  }
  const legs=[];
  for(const s of [-1,1]){
    const front=mist?.186:.15;
    for(const [mat,w,h,z] of [[black,.146,.068,front],[visor,heavy?.127:.11,heavy?.034:.023,front+.021]]){
      const lens=bevel(head,w,h,.034,mat,s*.063,1.708,z,.009);
      lens.rotation.set(0,s*.31,s*(heavy?.024:mist?.255:.135));
    }
    if(mist){
      limb(head,[s*.133,1.772,.144],[s*.11,1.495,.125],.038,.047,trim);
      limb(head,[s*.102,1.67,.167],[s*.046,1.57,.158],.007,.005,light);
    }else{
      cylinder(head,.059,.059,.045,black,s*.137,1.677,0).rotation.z=Math.PI/2;
      cylinder(head,.039,.039,.049,armor,s*.139,1.677,0).rotation.z=Math.PI/2;
      if(heavy)for(const [r,z,mat] of [[.057,.139,black],[.043,.165,trim],[.029,.176,steel]])
        cylinder(head,r,r,.036,mat,s*.089,1.601,z).rotation.x=Math.PI/2;
    }
    // Harness, shoulder shells, high visibility team stripes and utility belt.
    limb(body,[s*.112,1.067,.114],[s*.189,1.43,.094],.026,.038,black);
    limb(body,[s*.018,1.301,.17],[s*.137,1.352,.144],.011,.015,visor);
    bevel(body,.078,.13,.066,suit,s*.088,1.1,.156,.013);
    bevel(body,.079,.037,.069,steel,s*.088,1.144,.159,.005);
    bevel(body,.092,.141,.109,suit,s*.2,.892,.035,.014);
    bevel(body,.096,.043,.112,armor,s*.2,.928,.039,.008);
    const cap=pivot(body,s*.261,1.38,0);cap.rotation.z=s*.32;
    if(heavy)cap.scale.setScalar(1.24);
    sculpt(cap,armor,[[-.121,.103,.114],[-.04,.118,.141],[.043,.109,.129],[.087,.061,.071]],9);
    sculpt(cap,trim,[[-.094,.118,.134],[-.048,.124,.145],[-.037,.119,.14]],9);
    bevel(cap,.011,.016,.108,visor,s*.108,.003,0,.003);
    const elbow=[s*.314,1.115,s<0?.281:.137];
    limb(body,[s*.26,1.385,0],elbow,.092,.072,suit);
    sphere(body,.078,black,...elbow);
    const wrist=s<0?[.076,1.214,.571]:[.093,1.202,.272];
    const arm=pivot(body,...elbow),direction=new THREE.Vector3(...wrist).sub(arm.position);
    arm.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),direction.clone().normalize());
    arm.scale.y=direction.length();
    sculpt(arm,black,[[0,.072,.072],[.45,.079,.079],[1,.051,.051]]);
    sculpt(arm,volt?trim:armor,[[.09,.081,.081],[.22,.094,.094],[.76,.072,.072],[.82,.061,.061]],8);
    for(const t of [.28,.46,.64])cylinder(arm,.098-(t-.28)*.042,.099-(t-.28)*.042,.051,t===.46?light:black,0,t,0,8);
    sphere(body,.064,black,...wrist);
    for(let i=0;i<4;i++)bevel(body,.029,.063,.017,suit,wrist[0]+s*.041,wrist[1]+.018,wrist[2]-.035+i*.022,.005);
    // Hip and knee pivots stay independent of the merged fabric and buckles.
    const leg=pivot(group,s*.108,.875,0);legs.push(leg);
    const thigh=pivot(leg,0,0,0),knee=pivot(leg,0,-.399,.026);leg.userData.knee=knee;
    sculpt(thigh,suit,[[-.427,.079,.074,.021],[-.323,.094,.094,.018],[-.298,.087,.089],[-.261,.103,.1],[-.099,.119,.117],[.021,.092,.088]]);
    cylinder(thigh,.119,.115,.044,black,0,-.165,0);
    bevel(thigh,.066,.163,.136,armor,s*.103,-.205,0,.017);
    bevel(thigh,.069,.04,.14,black,s*.104,-.158,0,.006);
    sculpt(knee,suit,[[-.39,.066,.068,-.055],[-.241,.081,.085,-.048],[-.14,.089,.085,-.034],[.01,.077,.078]]);
    bevel(knee,.141,.157,.067,armor,0,-.012,.073,.021);
    bevel(knee,.101,.092,.033,steel,0,-.018,.108,.012);
    sculpt(knee,black,[[-.422,.079,.102,-.043],[-.306,.087,.085,-.054],[-.178,.088,.103,-.043]]);
    bevel(knee,.165,.122,.276,black,0,-.394,.003,.037);
    bevel(knee,.17,.037,.288,steel,0,-.45,.003,.011);
    for(let i=0;i<3;i++)bevel(knee,.102,.013,.022,trim,0,-.305+i*.032,.035,.004);
    mergeStatic(thigh);mergeStatic(knee);
  }
  bevel(body,.295,.36,.135,black,0,1.23,-.184,.034);
  bevel(body,.251,.27,.074,armor,0,1.25,-.235,.022);
  for(let i=0;i<3;i++)bevel(body,.137-i*.025,.016,.014,visor,0,1.31-i*.048,-.274,.004);
  if(heavy)for(const x of [-.153,.153]){
    cylinder(body,.059,.059,.379,steel,x,1.25,-.211);
    for(const y of [1.13,1.34])cylinder(body,.062,.062,.037,trim,x,y,-.211);
  }
  mergeStatic(head);mergeStatic(body);
  const gun=makeRifle({accent:light.color.getHex()});gun.scale.setScalar(.68);gun.rotation.y=Math.PI;
  gun.position.set(.093,.359,.351);chest.add(gun);mergeStatic(gun);
  return {group,armor,visor,legs,gun,chest,neck,previous:null,phase:0};
}

export function poseOperative(model,time,distance,channel,seed=0){
  const {legs,chest,neck}=model;
  model.phase+=Math.min(distance,.32)*4.35;
  const walking=distance>.0005&&!channel,cycle=walking?Math.sin(model.phase):0;
  const breath=Math.sin(time*2.3+seed);
  chest.position.y=.93+breath*.005+Math.abs(cycle)*.019;
  chest.rotation.set(channel?.21:.045+breath*.009,cycle*.063,cycle*.029);
  neck.rotation.set(channel?.24:-.046-breath*.012,-chest.rotation.y*.8+Math.sin(time*1.43+seed)*.035,0);
  legs.forEach((leg,i)=>{
    const swing=i?cycle:-cycle;
    leg.rotation.set(channel?-.85:swing*.43,0,(i?1:-1)*.106);
    leg.userData.knee.rotation.x=channel?1.6:.067+Math.max(0,-swing)*.57;
  });
}
// Static decoration is instanced by geometry/material; repeated detail costs one draw call.
export function instanceStatic(root){
  root.updateMatrixWorld(true);const batches=new Map();root.traverse(o=>{if(!o.isMesh||Array.isArray(o.material))return;const key=o.geometry.uuid+o.material.uuid;const batch=batches.get(key)||[];batch.push(o);batches.set(key,batch);});
  for(const meshes of batches.values()){if(meshes.length<3)continue;const first=meshes[0],instanced=new THREE.InstancedMesh(first.geometry,first.material,meshes.length);meshes.forEach((m,i)=>{instanced.setMatrixAt(i,m.matrixWorld);m.removeFromParent();});instanced.castShadow=first.castShadow;instanced.receiveShadow=first.receiveShadow;root.add(instanced);}
}

// Merge stationary parts by material while keeping articulated groups independent.
export function mergeStatic(root){
  root.updateWorldMatrix(true,true);const inverse=root.matrixWorld.clone().invert(),batches=new Map();
  root.traverse(o=>{if(!o.isMesh||o.isInstancedMesh||Array.isArray(o.material))return;const batch=batches.get(o.material)||[];batch.push(o);batches.set(o.material,batch);});
  for(const [mat,meshes] of batches){if(meshes.length<2)continue;const data={position:[],normal:[],uv:[]};
    for(const mesh of meshes){const g=mesh.geometry.index?mesh.geometry.toNonIndexed():mesh.geometry.clone();g.applyMatrix4(new THREE.Matrix4().multiplyMatrices(inverse,mesh.matrixWorld));for(const key of Object.keys(data))data[key].push(g.getAttribute(key)?.array);g.dispose();}
    const geometry=new THREE.BufferGeometry();for(const [key,arrays] of Object.entries(data)){if(arrays.some(a=>!a))continue;const buffer=new Float32Array(arrays.reduce((n,a)=>n+a.length,0));let offset=0;for(const a of arrays){buffer.set(a,offset);offset+=a.length;}geometry.setAttribute(key,new THREE.BufferAttribute(buffer,key==='uv'?2:3));}geometry.computeBoundingSphere();
    for(const mesh of meshes)mesh.removeFromParent();const merged=new THREE.Mesh(geometry,mat);merged.castShadow=true;merged.receiveShadow=true;root.add(merged);
  }
}
export function makeObjectiveDevice({hands=true}={}){
  const group=new THREE.Group(),body=finish(0x253b45,.65,.4),rubber=finish(0x101e26,.1,.85),metal=finish(0x91a3a6,.8,.3),glow=finish(0x62f3ce,.3,.25);glow.emissive.set(0x37dca8);glow.emissiveIntensity=.6;
  bevel(group,.32,.22,.17,body,0,0,0,.035);bevel(group,.28,.18,.025,rubber,0,0,.095,.015);
  bevel(group,.19,.06,.012,glow,0,.052,.113,.006);const progress=bevel(group,.17,.011,.008,metal,0,.04,.123,.003);
  for(let row=0;row<3;row++)for(let col=0;col<3;col++)bevel(group,.036,.021,.012,row===2&&col===2?glow:metal,(col-1)*.055,-.006-row*.032,.115,.004);
  for(const x of [-.151,.151]){bevel(group,.018,.16,.024,metal,x,0,.094,.005);cylinder(group,.018,.018,.10,glow,x,.15,0);}
  const left=makeGlove(group,-.19,-.025,.05,glow,-.25),right=makeGlove(group,.16,-.015,.12,glow,.3);right.rotation.z=-.9;left.rotation.z=.35;left.visible=hands;right.visible=hands;
  const probe=cylinder(group,.012,.012,.17,metal,.20,.02,-.04);probe.rotation.x=.45;
  group.userData={left,right,progress,glow,probe};return group;
}
export function animateObjectiveDevice(device,channel,time){
  const {left,right,progress,glow,probe}=device.userData,t=channel.progress/(channel.kind==='plant'?4:7);
  right.position.set(.12+Math.sin(time*5)*.018,-.02+Math.sin(time*10)*.016,.14+Math.cos(time*10)*.014);
  left.position.y=-.025+Math.sin(time*2)*.006;progress.scale.x=Math.max(.02,Math.min(1,t));progress.position.x=-(1-Math.min(1,t))*.085;
  glow.color.setHex(channel.kind==='plant'?0x62f3ce:0x71baff);glow.emissive.copy(glow.color);probe.visible=channel.kind==='defuse';
}
export function makePlantedCore(){
  const group=new THREE.Group(),dark=finish(0x20333c,.65,.4),steel=finish(0x8fa5ac,.8,.28),glow=finish(0xff935c,.35,.3);glow.emissive.set(0xff642c);glow.emissiveIntensity=1;
  bevel(group,.37,.25,.34,dark,0,.18,0,.03);bevel(group,.25,.10,.018,glow,0,.20,.18,.008);
  for(const side of [-1,1]){limb(group,[side*.12,.18,0],[side*.30,.03,.13],.026,.04,steel);limb(group,[side*.12,.18,0],[side*.30,.03,-.13],.026,.04,steel);}
  cylinder(group,.055,.055,.20,glow,0,.40,0);cylinder(group,.025,.025,.16,steel,0,.55,0);
  const ring=new THREE.Mesh(new THREE.RingGeometry(.50,.53,48),new THREE.MeshBasicMaterial({color:0xff9d68,transparent:true,opacity:.6,side:THREE.DoubleSide,depthWrite:false}));ring.rotation.x=-Math.PI/2;ring.position.y=.015;group.add(ring);group.userData={glow,ring};return group;
}




