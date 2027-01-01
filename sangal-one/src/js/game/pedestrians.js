// SANGAL ONE · Passanten: laufen ihre Wege ab und weichen der Spielfigur aus
function walk(now){
for(let p of people){
let {group,limbs,X,Z,U,V,L,offset,speed}=p
let t=(now*.001*speed/L+offset*2)%2,m=t>1?2-t:t,px=X+(U-X)*m,pz=Z+(V-Z)*m,step=t*L*4.8
let D=hypot(px-x,pz-z)
if(D<1.1){px=x+(px-x)*1.1/(D||.01);pz=z+(pz-z)*1.1/(D||.01);D=1.1}
group.visible=D<55&&!(measured&&footprint(px,pz))&&!collisions.some(([u,v,k])=>Math.abs(u-px)<k&&Math.abs(v-pz)<k)&&hypot(px-cx,pz-cz)>1.8&&hypot(px-C.position.x,pz-C.position.z)>.9
if(!group.visible)continue
for(let c of group.children)if(c.userData.detail)c.visible=D<16
group.position.set(px,ground(px,pz)+.026*Math.abs(cos(step)),pz)
group.rotation.set(0,atan2(U-X,V-Z)+(t>1?PI:0),0)
for(let {hip,knee,arm,s} of limbs){
hip.rotation.x=.42*s*sin(step)-.09;knee.rotation.x=.51*Math.max(0,s*cos(step));arm.rotation.x=-.34*s*sin(step)-.12
}}}
