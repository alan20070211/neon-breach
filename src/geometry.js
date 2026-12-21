import { SURFACES, OBSTACLES } from './map.js';

export const clamp=(x,min,max)=>Math.max(min,Math.min(max,x));
export const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);

// Parametric ray against an axis-aligned box, returning the first nonnegative distance.
export function rayBox(origin,direction,box,maxDistance=150){
  let near=0,far=maxDistance;
  for(const axis of ['x','y','z']){
    const min=box.min[axis],max=box.max[axis],o=origin[axis],d=direction[axis];
    if(Math.abs(d)<1e-9){if(o<min || o>max)return null;continue;}
    let a=(min-o)/d,b=(max-o)/d;if(a>b)[a,b]=[b,a];near=Math.max(near,a);far=Math.min(far,b);if(near>far)return null;
  }
  return near<=maxDistance?near:null;
}
export function raySphere(origin,direction,center,radius){
  const ox=origin.x-center.x,oy=origin.y-center.y,oz=origin.z-center.z;
  const b=ox*direction.x+oy*direction.y+oz*direction.z,c=ox*ox+oy*oy+oz*oz-radius*radius;
  const discriminant=b*b-c;if(discriminant<0)return null;
  const t=-b-Math.sqrt(discriminant);return t>=0?t:null;
}
export function wallDistance(origin,direction,maxDistance=150,obstacles=OBSTACLES){
  let nearest=maxDistance;
  for(const o of obstacles){const d=rayBox(origin,direction,{min:{x:o.x-o.w/2,y:0,z:o.z-o.d/2},max:{x:o.x+o.w/2,y:o.h,z:o.z+o.d/2}},nearest);if(d!==null)nearest=d;}
  // Clip each sloping solid against its top plane after entering its bounding box.
  if(obstacles===OBSTACLES)for(const t of SURFACES){
    const entry=rayBox(origin,direction,{min:{x:t.x0,y:0,z:t.z0},max:{x:t.x1,y:t.h,z:t.z1}},nearest);
    if(entry===null)continue;
    const above=origin.y-t.y0-(origin.z-t.z0)*t.slope,rate=direction.y-direction.z*t.slope;
    if(above+entry*rate<=0){nearest=entry;continue;}
    if(rate>=0)continue;
    const hit=-above/rate,x=origin.x+hit*direction.x,z=origin.z+hit*direction.z;
    if(hit>=entry&&hit<nearest&&x>=t.x0&&x<=t.x1&&z>=t.z0&&z<=t.z1)nearest=hit;
  }
  return nearest;
}
export function lineOfSight(a,b,obstacles=OBSTACLES){
  const dx=b.x-a.x,dy=(b.y??1.5)-(a.y??1.5),dz=b.z-a.z,length=Math.hypot(dx,dy,dz);
  if(length<1e-6)return true;
  return wallDistance({x:a.x,y:a.y??1.5,z:a.z},{x:dx/length,y:dy/length,z:dz/length},length,obstacles)>=length-.02;
}
