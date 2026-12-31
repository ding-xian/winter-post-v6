import * as THREE from 'three';
/* 试验版:town.js 建模适配 three r188 ES module,正式版 town.js 不动 */
/* 冬日邮局 · 春节小镇共享建模模块
   主场景 spring.html 与单品管理台 studio.html 共用同一套物体：
   改这里的建模函数，两边同步生效。依赖全局 THREE (three.min.js)。 */
var Town=(function(){
"use strict";
function canvasTex(w,h,fn,rx,ry){var c=document.createElement("canvas");c.width=w;c.height=h;fn(c.getContext("2d"),w,h);var t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(rx||1,ry||1);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;return t}
var stoneTex=canvasTex(256,256,function(g,w,h){g.fillStyle="#7d828c";g.fillRect(0,0,w,h);for(var y=0;y<4;y++)for(var x=0;x<4;x++){var o=(y%2)*32;g.fillStyle=["#868c96","#767c86","#8d939d"][(x+y)%3];g.fillRect(x*64+o-32+2,y*64+2,60,60);g.fillStyle="rgba(255,255,255,.25)";g.fillRect(x*64+o-32+2,y*64+2,60,7)}},6,2);
var slabTex=canvasTex(256,256,function(g,w,h){g.fillStyle="#9aa0a8";g.fillRect(0,0,w,h);for(var y=0;y<4;y++)for(var x=0;x<4;x++){g.fillStyle=["#a4aab2","#9399a1","#aeb4bc"][(x*2+y)%3];g.fillRect(x*64+3,y*64+3,58,58);g.fillStyle="rgba(255,255,255,.35)";g.fillRect(x*64+3,y*64+3,58,6)}},5,5);
var woodTex=canvasTex(256,256,function(g,w,h){g.fillStyle="#6d4525";g.fillRect(0,0,w,h);for(var i=0;i<40;i++){g.strokeStyle="rgba(40,20,8,"+(.15+Math.random()*.25)+")";g.beginPath();var y=Math.random()*h;g.moveTo(0,y);g.bezierCurveTo(w*.3,y+6,w*.6,y-6,w,y+3);g.stroke()}},2,1);
var fuTex=canvasTex(128,128,function(g,w,h){g.fillStyle="#c0392b";g.fillRect(0,0,w,h);g.strokeStyle="#f6dfae";g.lineWidth=6;g.strokeRect(7,7,w-14,h-14);g.fillStyle="#f6dfae";g.font="bold 76px serif";g.textAlign="center";g.textBaseline="middle";g.fillText("福",w/2,h/2+4)});
var bannerTex=canvasTex(64,256,function(g,w,h){g.fillStyle="#b01e30";g.fillRect(0,0,w,h);g.strokeStyle="#f6dfae";g.lineWidth=4;g.strokeRect(5,5,w-10,h-10);g.fillStyle="#f6dfae";g.font="bold 38px serif";g.textAlign="center";"新春大吉".split("").forEach(function(ch,i){g.fillText(ch,w/2,52+i*56)})});
/* 水面:深青底 + 横向波纹 + 几道亮闪,替代纯色水面;河面不再是平涂色块 */
function _waterDraw(g,w,h){
  g.fillStyle="#194f63";g.fillRect(0,0,w,h);
  for(var i=0;i<80;i++){var y=Math.random()*h,x=Math.random()*w,len=24+Math.random()*86;
   g.strokeStyle="rgba(120,178,205,"+(.05+Math.random()*.1)+")";g.lineWidth=.8+Math.random()*1.6;
   g.beginPath();g.moveTo(x,y);g.quadraticCurveTo(x+len*.5,y+(Math.random()-.5)*9,x+len,y);g.stroke();}
  for(var j=0;j<26;j++){var y2=Math.random()*h,x2=Math.random()*w,len2=18+Math.random()*50;
   g.strokeStyle="rgba(226,242,250,"+(.07+Math.random()*.12)+")";g.lineWidth=1+Math.random()*1.4;
   g.beginPath();g.moveTo(x2,y2);g.quadraticCurveTo(x2+len2*.5,y2-4,x2+len2,y2+1);g.stroke();}
  /* 靠岸一圈略暗,让水面有边 */
  var lg=g.createLinearGradient(0,0,0,h);
  lg.addColorStop(0,"rgba(6,26,38,.35)");lg.addColorStop(.2,"rgba(6,26,38,0)");
  lg.addColorStop(.8,"rgba(6,26,38,0)");lg.addColorStop(1,"rgba(6,26,38,.35)");
  g.fillStyle=lg;g.fillRect(0,0,w,h);
}
var waterTex=canvasTex(256,256,_waterDraw,3,2);
var waterTex2=canvasTex(256,256,_waterDraw,2.6,1.7);
/* 雪地法线:大颗粒柔雪起伏 + 缓坡雪堆,月光下雪面有细腻的明暗流动,不再死平一块 */
var snowNormal=heightToNormal(function(g,s){g.fillStyle="#808080";g.fillRect(0,0,s,s);
 for(var i=0;i<520;i++){var v=112+Math.random()*44|0;g.fillStyle="rgb("+v+","+v+","+v+")";
  g.beginPath();g.arc(Math.random()*s,Math.random()*s,1.5+Math.random()*4.5,0,6.283);g.fill();}
 for(var j2=0;j2<26;j2++){var cx2=Math.random()*s,cy2=Math.random()*s,r2=9+Math.random()*17;
  var rg2=g.createRadialGradient(cx2,cy2,1,cx2,cy2,r2);
  rg2.addColorStop(0,"rgba(152,152,152,.5)");rg2.addColorStop(1,"rgba(128,128,128,0)");
  g.fillStyle=rg2;g.beginPath();g.arc(cx2,cy2,r2,0,6.283);g.fill();}},256,.5);
snowNormal.repeat.set(4,3);
function M(color,opt){var o={color:color,roughness:.85,metalness:.02};if(opt)for(var k in opt)o[k]=opt[k];return new THREE.MeshStandardMaterial(o)}
var MAT={
 snow:M(0xf4f8ff,{roughness:.92,normalMap:snowNormal,normalScale:new THREE.Vector2(.28,.28)}),stone:M(0xffffff,{map:stoneTex}),slab:M(0xffffff,{map:slabTex}),
 wood:M(0xffffff,{map:woodTex}),darkWood:M(0x4a2c16),red:M(0xa32438),deepRed:M(0x7d1424),
 gold:M(0xd9a94f,{roughness:.35,metalness:.45}),roof:M(0x4c5566,{roughness:.9}),
 wall:M(0xe8dcc4),pillar:M(0xb01e30),trunk:M(0x4a3220,{roughness:1}),
 pine:M(0x1e4d36),blossom:M(0xe8324a,{roughness:.7}),blossom2:M(0xff6b81,{roughness:.7}),
 win:M(0xffc46b,{emissive:0xff9a2e,emissiveIntensity:1.5,roughness:.4}),
 lantern:M(0xff5a2e,{emissive:0xff4a14,emissiveIntensity:1.35,roughness:.5}),
 lampGlow:M(0xffd98a,{emissive:0xffb84d,emissiveIntensity:1.7,roughness:.4}),
 /* 原来 roughness .12 / metalness .55:两盏暖点光在水面上各反出一块过曝白斑(像两枚白币)。
    改成带波纹贴图的半哑光水面,高光铺成一片柔光 */
 water:M(0xffffff,{map:waterTex,roughness:.34,metalness:.18,emissive:0x12425a,emissiveIntensity:.62,emissiveMap:waterTex2}),
 lionWhite:M(0xfff4e0),lionRed:M(0xd92b2b),black:M(0x1a1a22)
};
function add(p,geo,mat,x,y,z,rx,ry,rz){var m=new THREE.Mesh(geo,mat);m.position.set(x||0,y||0,z||0);if(rx)m.rotation.x=rx;if(ry)m.rotation.y=ry;if(rz)m.rotation.z=rz;m.castShadow=true;m.receiveShadow=true;p.add(m);return m}

var _rboxCache={};
function roundedBoxGeo(w,h,d){
 var key=w.toFixed(3)+','+h.toFixed(3)+','+d.toFixed(3);
 if(_rboxCache[key])return _rboxCache[key];
 var r=Math.min(.016,Math.min(w,h,d)*.22);
 var geo=new THREE.BoxGeometry(w,h,d,2,2,2);
 var pos=geo.attributes.position,v=new THREE.Vector3(),inner=new THREE.Vector3(w/2-r,h/2-r,d/2-r);
 for(var i=0;i<pos.count;i++){
  v.fromBufferAttribute(pos,i);
  var cx=Math.max(-inner.x,Math.min(inner.x,v.x)),cy=Math.max(-inner.y,Math.min(inner.y,v.y)),cz=Math.max(-inner.z,Math.min(inner.z,v.z));
  var dx=v.x-cx,dy=v.y-cy,dz=v.z-cz,len=Math.sqrt(dx*dx+dy*dy+dz*dz);
  if(len>0.0001){var k=r/len;pos.setXYZ(i,cx+dx*k,cy+dy*k,cz+dz*k);}
 }
 geo.computeVertexNormals();
 _rboxCache[key]=geo;return geo;
}
var _boxCache={};function box(p,w,h,d,mat,x,y,z,ry){var geo;if(Math.min(w,h,d)>=.07&&Math.max(w,h,d)>=.25)geo=roundedBoxGeo(w,h,d);else{var k=w.toFixed(3)+','+h.toFixed(3)+','+d.toFixed(3);geo=_boxCache[k]||(_boxCache[k]=new THREE.BoxGeometry(w,h,d));}return add(p,geo,mat,x,y,z,0,ry||0,0)}
var _cylCache={};function cyl(p,rt,rb,h,mat,x,y,z,seg,rx,rz){seg=seg||16;var k=rt.toFixed(3)+','+rb.toFixed(3)+','+h.toFixed(3)+','+seg;var geo=_cylCache[k]||(_cylCache[k]=new THREE.CylinderGeometry(rt,rb,h,seg));return add(p,geo,mat,x,y,z,rx||0,0,rz||0)}
function cone(p,r,h,mat,x,y,z,seg){return add(p,new THREE.ConeGeometry(r,h,seg||18),mat,x,y,z)}
function sph(p,r,mat,x,y,z,sy){var m=add(p,new THREE.SphereGeometry(r,16,11),mat,x,y,z);if(sy)m.scale.y=sy;return m}
var RND=(function(s){return function(){s=(s*16807)%2147483647;return s/2147483647}})(20260217);
/* ---------- chinese roof with upturned eaves ---------- */
function cnRoof(p,w,d,h,x,y,z,ry){
 var g=new THREE.Group();g.position.set(x,y,z);g.rotation.y=ry||0;p.add(g);
 var s=new THREE.Shape();s.moveTo(-w/2,0);s.quadraticCurveTo(-w/4,h*.72,0,h);s.quadraticCurveTo(w/4,h*.72,w/2,0);s.lineTo(w/2-.18,-.12);s.quadraticCurveTo(0,h*.55,-w/2+.18,-.12);s.closePath();
 var geo=new THREE.ExtrudeGeometry(s,{depth:d,bevelEnabled:false});geo.translate(0,0,-d/2);
 add(g,geo,MAT.roof,0,0,0);
 var ss=new THREE.Shape();ss.moveTo(-w/2+.06,.1);ss.quadraticCurveTo(-w/4,h*.78,0,h+.07);ss.quadraticCurveTo(w/4,h*.78,w/2-.06,.1);ss.lineTo(w/2-.3,.02);ss.quadraticCurveTo(0,h*.62,-w/2+.3,.02);ss.closePath();
 var sg=new THREE.ExtrudeGeometry(ss,{depth:d-.12,bevelEnabled:false});sg.translate(0,0,-(d-.12)/2);
 add(g,sg,MAT.snow,0,.03,0);
 box(g,.34,.16,d+.15,MAT.roof,0,h+.05,0);box(g,.4,.09,d+.2,MAT.snow,0,h+.16,0);
 [-1,1].forEach(function(sx){[-1,1].forEach(function(sz){
   var tip=box(g,.62,.09,.34,MAT.roof,sx*(w/2-.05),.16,sz*(d/2-.08));tip.rotation.z=sx*.62;tip.rotation.x=-sz*.18;
   box(g,.5,.06,.26,MAT.snow,sx*(w/2-.02),.24,sz*(d/2-.08)).rotation.z=sx*.62;
   sph(g,.09,MAT.gold,sx*(w/2+.22),.42,sz*(d/2-.08));
 })});
 [-1,1].forEach(function(sz){box(g,w+.06,.1,.12,MAT.darkWood,0,-.1,sz*(d/2-.02))});
 return g;
}
function lantern(p,x,y,z,s){
 var g=new THREE.Group();g.position.set(x,y,z);g.scale.setScalar(s||1);p.add(g);
 cyl(g,.012,.012,.3,MAT.black,0,.32,0,6);
 sph(g,.21,MAT.lantern,0,0,0,.82);
 cyl(g,.09,.09,.06,MAT.gold,0,.18,0,12);cyl(g,.09,.09,.06,MAT.gold,0,-.18,0,12);
 cyl(g,.02,.05,.26,MAT.red,0,-.34,0,8);
 return g;
}
function winUnit(p,x,y,z,ry,w,h){
 var g=new THREE.Group();g.position.set(x,y,z);g.rotation.y=ry||0;p.add(g);
 box(g,w+.1,h+.1,.07,MAT.darkWood,0,0,0);box(g,w,h,.09,MAT.win,0,0,.01);
 box(g,.045,h,.1,MAT.darkWood,0,0,.02);box(g,w,.045,.1,MAT.darkWood,0,0,.02);
 box(g,w+.18,.07,.16,MAT.snow,0,h/2+.08,.03);
}
function banner(p,x,y,z,ry){
 var g=new THREE.Group();g.position.set(x,y,z);g.rotation.y=ry||0;p.add(g);
 box(g,.34,1.25,.04,M(0xffffff,{map:bannerTex}),0,0,0);
 box(g,.4,.06,.06,MAT.gold,0,.66,0);cyl(g,.015,.04,.2,MAT.red,0,-.74,0,8);
}
function giftBox(p,x,y,z,s,ry){
 var g=new THREE.Group();g.position.set(x,y,z);g.rotation.y=ry||0;p.add(g);
 box(g,s,s*.78,s,MAT.red,0,s*.39,0);
 box(g,s+.03,s*.8,s*.2,MAT.gold,0,s*.4,0);box(g,s*.2,s*.8,s+.03,MAT.gold,0,s*.4,0);
 box(g,s*.34,s*.1,s*.34,MAT.gold,0,s*.84,0);
}
function pine(x,z,s){
 var g=new THREE.Group();g.position.set(x||0,0,z||0);g.scale.setScalar(s||1);
 cyl(g,.09,.13,.7,MAT.trunk,0,.35,0,10);
 [[.85,1.15,.95],[.65,.95,1.55],[.44,.8,2.1]].forEach(function(t){
   cone(g,t[0],t[1],MAT.pine,0,t[2],0,16);
   cone(g,t[0]*.82,t[1]*.5,MAT.snow,0,t[2]+t[1]*.22,0,16);
 });
 for(var i=0;i<10;i++){var a=RND()*6.28,r=.55-RND()*.3;sph(g,.045,i%2?MAT.lantern:MAT.gold,Math.cos(a)*r,1+RND()*1.3,Math.sin(a)*r)}
 return g;
}
function palaceLamp(x,z,s){
 var g=new THREE.Group();g.position.set(x||0,0,z||0);g.scale.setScalar(s||1);
 cyl(g,.16,.2,.18,MAT.stone,0,.09,0,12);cyl(g,.045,.045,1.5,MAT.deepRed,0,.9,0,10);
 box(g,.42,.52,.42,MAT.darkWood,0,1.92,0);box(g,.34,.44,.34,MAT.lampGlow,0,1.92,0);
 cnRoof(g,.66,.66,.3,0,2.2,0,0);
 return g;
}
function fence(p,x1,z1,x2,z2){
 var dx=x2-x1,dz=z2-z1,len=Math.sqrt(dx*dx+dz*dz),n=Math.max(2,Math.round(len/.85));
 var g=new THREE.Group();p.add(g);
 for(var i=0;i<=n;i++){var t=i/n;box(g,.11,.62,.11,MAT.darkWood,x1+dx*t,.31,z1+dz*t);sph(g,.075,MAT.snow,x1+dx*t,.66,z1+dz*t)}
 [.52,.26].forEach(function(h){var r=box(g,len,.07,.06,MAT.wood,(x1+x2)/2,h,(z1+z2)/2);r.rotation.y=-Math.atan2(dz,dx)});
 return g;
}

/* ---------- buildings ---------- */
function building(w,d,floors){
 var g=new THREE.Group();var fh=1.25;
 box(g,w+.3,.28,d+.3,MAT.stone,0,.14,0);
 for(var f=0;f<floors;f++){
   var y=.28+f*fh,ww=w-f*.35,dd=d-f*.3;
   box(g,ww,fh,dd,MAT.wall,0,y+fh/2,0);
   [-1,1].forEach(function(sx){[-1,1].forEach(function(sz){cyl(g,.09,.09,fh,MAT.pillar,sx*(ww/2-.05),y+fh/2,sz*(dd/2-.05),10)})});
   var nw=Math.max(2,Math.round(ww/1.1));
   for(var i=0;i<nw;i++){var wx=(i-(nw-1)/2)*(ww/nw);winUnit(g,wx,y+fh*.55,dd/2+.02,0,.52,.62);winUnit(g,wx,y+fh*.55,-dd/2-.02,Math.PI,.52,.62)}
   winUnit(g,ww/2+.02,y+fh*.55,0,Math.PI/2,.52,.62);winUnit(g,-ww/2-.02,y+fh*.55,0,-Math.PI/2,.52,.62);
   if(f<floors-1)cnRoof(g,ww+1.05,dd+1.05,.62,0,y+fh,0,0);
 }
 var topY=.28+floors*fh;
 cnRoof(g,w-(floors-1)*.35+1.25,d-(floors-1)*.3+1.25,.95,0,topY,0,0);
 box(g,1.15,.34,.08,MAT.deepRed,0,topY-.32,d/2+.06);
 lantern(g,-w/2+.25,topY-.55,d/2+.35,.9);lantern(g,w/2-.25,topY-.55,d/2+.35,.9);
 banner(g,-w/2-.28,1.05,d/2+.1,0);banner(g,w/2+.28,1.05,d/2+.1,0);
 box(g,.78,1.05,.1,MAT.deepRed,0,.8,d/2+.03);
 sph(g,.06,MAT.gold,-.14,.82,d/2+.1);sph(g,.06,MAT.gold,.14,.82,d/2+.1);
 return g;
}

/* ---------- 精修：两层楼阁（只改这一件，其他单品不动） ---------- */
var tileTex=canvasTex(256,256,function(g,w,h){g.fillStyle="#767f8c";g.fillRect(0,0,w,h);
 for(var x=0;x<16;x++){var gr=g.createLinearGradient(x*16,0,x*16+16,0);
  gr.addColorStop(0,"rgba(52,60,72,.20)");gr.addColorStop(.5,"rgba(255,255,255,.07)");gr.addColorStop(1,"rgba(52,60,72,.20)");
  g.fillStyle=gr;g.fillRect(x*16,0,16,h)}
 for(var i=0;i<2600;i++){g.fillStyle="rgba("+(90+Math.random()*70|0)+","+(100+Math.random()*70|0)+","+(115+Math.random()*70|0)+","+(.05+Math.random()*.10)+")";
  g.fillRect(Math.random()*w,Math.random()*h,2,2)}
 for(var y=0;y<8;y++){g.fillStyle="rgba(52,60,72,.10)";g.fillRect(0,y*32+30,w,2)}},6,4);
var wadangTex=canvasTex(128,128,function(g,w,h){g.clearRect(0,0,w,h);
 g.fillStyle="#8b929c";g.beginPath();g.arc(64,64,60,0,6.29);g.fill();
 g.strokeStyle="#5d646e";g.lineWidth=7;g.beginPath();g.arc(64,64,55,0,6.29);g.stroke();
 g.strokeStyle="#b08a4a";g.lineWidth=3;g.beginPath();g.arc(64,64,47,0,6.29);g.stroke();
 g.strokeStyle="#6d747e";g.lineWidth=4;
 for(var i=0;i<8;i++){var a=i/8*6.283;g.beginPath();
  g.arc(64+Math.cos(a)*30,64+Math.sin(a)*30,11,0,6.29);g.stroke()}
 g.fillStyle="#9aa1a9";g.beginPath();g.arc(64,64,15,0,6.29);g.fill();
 g.strokeStyle="#b08a4a";g.lineWidth=3;g.beginPath();g.arc(64,64,15,0,6.29);g.stroke();
 g.fillStyle="#7c838d";g.font="bold 20px serif";g.textAlign="center";g.textBaseline="middle";g.fillText("福",64,65)});
var snowTex=canvasTex(256,256,function(g,w,h){g.fillStyle="#f2f7ff";g.fillRect(0,0,w,h);
 for(var i=0;i<900;i++){g.fillStyle="rgba("+(200+Math.random()*55|0)+","+(218+Math.random()*37|0)+",255,"+(.25+Math.random()*.5)+")";
  g.beginPath();g.arc(Math.random()*w,Math.random()*h,1+Math.random()*3.2,0,6.29);g.fill()}
 for(var j=0;j<26;j++){g.fillStyle="rgba(190,208,235,.28)";g.beginPath();
  g.ellipse(Math.random()*w,Math.random()*h,14+Math.random()*30,5+Math.random()*9,Math.random(),0,6.29);g.fill()}},3,3);
/* 雪地贴图:大块冷色起伏 + 细碎雪晶,给所有雪面加一层微质感(原来雪是纯色,近看是一块白) */
var snowGroundTex=canvasTex(512,512,function(g,w,h){
  g.fillStyle="#f6f9ff";g.fillRect(0,0,w,h);
  for(var i=0;i<46;i++){var x=Math.random()*w,y=Math.random()*h,r=40+Math.random()*90;
   var gr=g.createRadialGradient(x,y,0,x,y,r);
   gr.addColorStop(0,"rgba(196,214,240,.22)");gr.addColorStop(.6,"rgba(206,220,244,.10)");gr.addColorStop(1,"rgba(246,249,255,0)");
   g.fillStyle=gr;g.beginPath();g.ellipse(x,y,r,r*.62,Math.random()*3,0,6.29);g.fill();}
  for(var j=0;j<2400;j++){g.fillStyle=Math.random()<.5?"rgba(255,255,255,.85)":"rgba(188,206,232,.5)";
   var r2=.6+Math.random()*1.7;g.beginPath();g.arc(Math.random()*w,Math.random()*h,r2,0,6.29);g.fill();}
},2.2,2.2);
MAT.snow.map=snowGroundTex;MAT.snow.color.set(0xffffff);MAT.snow.roughness=.94;MAT.snow.needsUpdate=true;
var wallTex=canvasTex(256,256,function(g,w,h){g.fillStyle="#eadfc6";g.fillRect(0,0,w,h);
 for(var i=0;i<500;i++){g.fillStyle="rgba(180,158,118,"+(.03+Math.random()*.06)+")";
  g.fillRect(Math.random()*w,Math.random()*h,2+Math.random()*8,1+Math.random()*3)}},2,1);
var stoneLightTex=canvasTex(256,256,function(g,w,h){g.fillStyle="#8f959e";g.fillRect(0,0,w,h);
 for(var y=0;y<4;y++)for(var x=0;x<4;x++){var o=(y%2)*32;g.fillStyle=["#9aa0a8","#878e97","#a3a9b1"][(x+y)%3];
  g.fillRect(x*64+o-32+2,y*64+2,60,60);
  for(var i=0;i<28;i++){g.fillStyle="rgba(70,76,86,"+(.08+Math.random()*.18)+")";
   g.fillRect(x*64+o-32+4+Math.random()*54,y*64+4+Math.random()*54,2,2)}
  g.fillStyle="rgba(255,255,255,.3)";g.fillRect(x*64+o-32+2,y*64+2,60,6)}},3,1);
var plaqueTex=canvasTex(512,160,function(g,w,h){g.fillStyle="#5e0f1e";g.fillRect(0,0,w,h);
 g.strokeStyle="#c9a254";g.lineWidth=8;g.strokeRect(10,10,w-20,h-20);
 g.lineWidth=2;g.strokeRect(26,26,w-52,h-52);
 g.fillStyle="#e8c877";g.font="bold 84px serif";g.textAlign="center";g.textBaseline="middle";
 g.fillText("冬 日 邮 局",w/2,h/2+4)});
var snowAlphaTex=canvasTex(256,256,function(g,w,h){g.fillStyle="#000";g.fillRect(0,0,w,h);
 for(var i=0;i<260;i++){var a=Math.random()*6.283,r=Math.pow(Math.random(),.6)*92;
  var x=128+Math.cos(a)*r*1.15,y=128+Math.sin(a)*r*.8,rad=10+Math.random()*30*(1-r/130);
  var gr=g.createRadialGradient(x,y,0,x,y,rad);
  gr.addColorStop(0,"rgba(255,255,255,.38)");gr.addColorStop(1,"rgba(255,255,255,0)");
  g.fillStyle=gr;g.beginPath();g.arc(x,y,rad,0,6.29);g.fill()}});
snowAlphaTex.wrapS=snowAlphaTex.wrapT=THREE.ClampToEdgeWrapping;

/* PBR:高度图->法线图(Sobel),程序化生成 */
function heightToNormal(draw,size,strength){
 var hc=document.createElement('canvas');hc.width=hc.height=size;var hx=hc.getContext('2d');
 draw(hx,size);
 var src=hx.getImageData(0,0,size,size).data;
 var nc=document.createElement('canvas');nc.width=nc.height=size;var nx=nc.getContext('2d');
 var out=nx.createImageData(size,size);
 function hv(x,y){x=(x+size)%size;y=(y+size)%size;return src[(y*size+x)*4]/255;}
 for(var y=0;y<size;y++)for(var x=0;x<size;x++){
  var dx=(hv(x-1,y)-hv(x+1,y))*strength,dy=(hv(x,y-1)-hv(x,y+1))*strength;
  var inv=1/Math.sqrt(dx*dx+dy*dy+1),i=(y*size+x)*4;
  out.data[i]=(dx*inv*.5+.5)*255;out.data[i+1]=(dy*inv*.5+.5)*255;out.data[i+2]=(inv*.5+.5)*255;out.data[i+3]=255;}
 nx.putImageData(out,0,0);
 var tex=new THREE.CanvasTexture(nc);tex.wrapS=tex.wrapT=THREE.RepeatWrapping;tex.anisotropy=16;return tex;
}
var tileNormal=heightToNormal(function(g,s){g.fillStyle="#808080";g.fillRect(0,0,s,s);
 for(var x=0;x<16;x++){var gr=g.createLinearGradient(x*16,0,x*16+16,0);
  gr.addColorStop(0,"#3a3a3a");gr.addColorStop(.5,"#c8c8c8");gr.addColorStop(1,"#3a3a3a");
  g.fillStyle=gr;g.fillRect(x*16,0,16,s)}
 for(var y=0;y<8;y++){g.fillStyle="rgba(40,40,40,.55)";g.fillRect(0,y*32+29,s,3)}
 for(var i=0;i<260;i++){var v=90+Math.random()*80|0;g.fillStyle="rgb("+v+","+v+","+v+")";g.fillRect(Math.random()*s,Math.random()*s,2,2)}},256,1.6);
tileNormal.repeat.set(6,4);
var woodNormal=heightToNormal(function(g,s){g.fillStyle="#808080";g.fillRect(0,0,s,s);
 for(var i=0;i<46;i++){var y=Math.random()*s;g.strokeStyle="rgba("+(60+Math.random()*40|0)+",60,60,.7)";g.lineWidth=1+Math.random()*2;
  g.beginPath();g.moveTo(0,y);for(var x=0;x<=s;x+=16)g.lineTo(x,y+Math.sin(x*.05+i)*2.5);g.stroke()}
 for(var j=0;j<180;j++){var v=100+Math.random()*60|0;g.fillStyle="rgb("+v+","+v+","+v+")";g.fillRect(Math.random()*s,Math.random()*s,2,1)}},256,1.1);
var wallNormal=heightToNormal(function(g,s){g.fillStyle="#808080";g.fillRect(0,0,s,s);
 for(var i=0;i<700;i++){var v=95+Math.random()*70|0;g.fillStyle="rgb("+v+","+v+","+v+")";
  g.fillRect(Math.random()*s,Math.random()*s,2+Math.random()*3,1+Math.random()*2)}},256,.7);
var tileRough=canvasTex(256,256,function(g,w,h){g.fillStyle="#e8e8e8";g.fillRect(0,0,w,h);
 for(var i=0;i<2200;i++){var v=185+Math.random()*65|0;g.fillStyle="rgb("+v+","+v+","+v+")";g.fillRect(Math.random()*w,Math.random()*h,3,3)}},6,4);
var DMAT={
 tile:M(0xb8bfc9,{map:tileTex,normalMap:tileNormal,normalScale:new THREE.Vector2(.35,.35),roughnessMap:tileRough,roughness:1,envMapIntensity:.5}),
 tileDark:M(0x424b57,{roughness:.9}),
 wadang:M(0xffffff,{map:wadangTex,roughness:.85,transparent:true}),
 aoDark:M(0x2a1c10,{roughness:1,transparent:true,opacity:.38}),
 snowD:M(0xe9eff7,{map:snowTex,normalMap:snowNormal,normalScale:new THREE.Vector2(.22,.22),roughness:.93,side:THREE.DoubleSide}),
 snowPatch:M(0xf2f6fc,{map:snowTex,alphaMap:snowAlphaTex,transparent:true,depthWrite:false,roughness:.88,envMapIntensity:.45,normalMap:wallNormal,normalScale:new THREE.Vector2(.18,.18),side:THREE.DoubleSide,polygonOffset:true,polygonOffsetFactor:-2}),
 lacquer:M(0x8e2233,{roughness:.6,metalness:.02}),
 woodWarm:M(0xf5e8d8,{map:woodTex,normalMap:woodNormal,normalScale:new THREE.Vector2(.22,.22),roughness:.8,envMapIntensity:.35}),
 woodVert:M(0xf5e8d8,{map:(function(){var t=woodTex.clone();t.center.set(.5,.5);t.rotation=Math.PI/2;t.needsUpdate=true;return t;})(),roughness:.8,envMapIntensity:.35}),
 floorWood:M(0x96683f,{roughness:.82}),
 woodDark2:M(0x5d3a21,{roughness:.8}),
 wallWarm:M(0xffffff,{map:wallTex,normalMap:wallNormal,normalScale:new THREE.Vector2(.15,.15),roughness:.92,envMapIntensity:.25}),
 stoneLight:M(0xffffff,{map:stoneLightTex,normalMap:wallNormal,normalScale:new THREE.Vector2(.25,.25),roughness:.92,envMapIntensity:.3}),
 bronze:M(0x97753f,{roughness:.5,metalness:.6,envMapIntensity:.8}),
 goldD:M(0xc9a254,{roughness:.42,metalness:.65,envMapIntensity:.9}),
 glass:M(0xffd9a0,{emissive:0xffa63e,emissiveIntensity:1.85,roughness:.18,metalness:.1,transparent:true,opacity:.92}),
 glassClear:new THREE.MeshPhysicalMaterial({color:0xffd9a0,emissive:0xffa63e,emissiveIntensity:.55,roughness:.12,metalness:0,clearcoat:.7,clearcoatRoughness:.25,transparent:true,opacity:.28,depthWrite:false,side:THREE.DoubleSide}),
 silk:M(0xc81e1e,{emissive:0xa8160e,emissiveIntensity:.85,roughness:.5}),
 doorRed:M(0x8e2233,{roughness:.6}),
 deepRed:M(0x7a1d2c,{roughness:.6}),
 soffit:M(0x3a2716,{roughness:.95}),
 /* 拱腹/拱肋:拱洞里照不到月光,靠一层冷色自发光模拟雪地水面的反光,免得整条拱洞读成一块黑 */
 vault:M(0xb4bac4,{map:stoneLightTex,roughness:.94,side:THREE.DoubleSide,emissive:0x2b3444,emissiveIntensity:.75})
};
var animLanterns=[],animWindows=[],animLions=[],animBanners=[];
/* 构件空间约束规则：瓦片起始/搭接/弧高、雪层抬升、瓦当内收，统一由此生成，避免各构件独立漂移
   阶段3步3：椽子/檐梁/AO 参数入表（数值取自原生成公式，仅整理来源，不改变几何）：
   rafterStartInset/rafterEndInset 椽列 x 起止距屋顶占地边缘的内收；rafterSpacing 椽距；
   rafterTilt 椽子固定倾角(rad，不跟随曲面，步6决策点)；rafterY 椽中心高(相对屋顶基准面)；
   rafterInsetZ 椽中心距檐口占地边缘内收；rafterW/rafterH/rafterLen 椽截面宽/高/长；
   eaveBeam* 檐梁长缩减/截面高深/中心高/距檐口内收；ao* 檐下遮蔽板长缩减/高/厚/中心高/距檐口内收 */
var ROOF_RULE={tileStart:.12,tileSpan:.85,tileLenF:1.32,tileWidF:1.02,tileArcScale:.55,tileLift:.02,snowLift:.105,wadangInset:.9,
 rafterStartInset:.28,rafterEndInset:.2,rafterSpacing:.22,rafterTilt:.2,rafterY:-.11,rafterInsetZ:.32,
 rafterW:.06,rafterH:.055,rafterLen:.68,
 eaveBeamLenTrim:.15,eaveBeamH:.1,eaveBeamD:.1,eaveBeamY:-.17,eaveBeamInsetZ:.42,
 aoLenTrim:.5,aoH:.16,aoT:.03,aoY:-.22,aoInsetZ:.34};
function named(m,n){if(m&&m.traverse)m.traverse(function(o){if(o.isMesh)o.name=n});else if(m)m.name=n;return m}
function beamBetween(p,a,b,thick,mat,name){
 var dir=new THREE.Vector3().subVectors(b,a),len=dir.length();
 var m=add(p,new THREE.BoxGeometry(thick,len,thick),mat,(a.x+b.x)/2,(a.y+b.y)/2,(a.z+b.z)/2);
 m.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),dir.normalize());
 m.name=name||'support';return m;
}
function roofCurveY(w,h,x){var t=Math.min(1,Math.abs(x)/(w/2));return h*(1-.98*t*t)+.02}
function cnRoofDetailed(p,w,d,h,x,y,z){
 var g=new THREE.Group();g.position.set(x,y,z);p.add(g);
 var s=new THREE.Shape();s.moveTo(-w/2,0);s.quadraticCurveTo(-w/4,h*.72,0,h);s.quadraticCurveTo(w/4,h*.72,w/2,0);
 s.lineTo(w/2-.18,-.12);s.quadraticCurveTo(0,h*.55,-w/2+.18,-.12);s.closePath();
 var geo=new THREE.ExtrudeGeometry(s,{depth:d,bevelEnabled:false});geo.translate(0,0,-d/2);
 add(g,geo,DMAT.tile,0,0,0);
 /* 积雪层：略小、带厚度，局部露出灰陶瓦 */
 var ss=new THREE.Shape();ss.moveTo(-w/2+.5,.2);ss.quadraticCurveTo(-w/4,h*.82,0,h+.03);
 ss.quadraticCurveTo(w/4,h*.82,w/2-.5,.2);ss.lineTo(w/2-.68,.12);ss.quadraticCurveTo(0,h*.66,-w/2+.68,.12);ss.closePath();
 var sg=new THREE.ExtrudeGeometry(ss,{depth:d-.7,bevelEnabled:true,bevelSize:.03,bevelThickness:.03});
 sg.translate(0,0,-(d-.7)/2);add(g,sg,DMAT.snowD,0,.02,0);
 /* 瓦垄：沿坡面排列的半圆脊瓦，贴合曲面 */
 for(var i=-10;i<=10;i++){var tx=i*(w/2-.24)/10,ty=roofCurveY(w,h,tx);
   cyl(g,.026,.026,d-.08,Math.abs(i)%2?DMAT.tileDark:DMAT.tile,tx,ty-.004,0,7,Math.PI/2,0);
   if(Math.abs(i)<=6&&(i%3===0)){var pz=(i%2?-.42:.38);
     var patch=sph(g,.17,DMAT.snowD,tx,ty+.012,pz,.16);patch.scale.x=.85;patch.scale.z=2.1}}
 /* 屋脊 + 脊瓦 + 两端脊兽近似 */
 box(g,.28,.12,d+.06,DMAT.tileDark,0,h+.04,0);
 for(var rz=-d/2+.1;rz<d/2;rz+=.2){cyl(g,.058,.058,.17,DMAT.tile,0,h+.105,rz,9,Math.PI/2,0)}
 box(g,.3,.045,d+.08,DMAT.snowD,0,h+.145,0);
 [-1,1].forEach(function(sz){
   box(g,.3,.2,.12,DMAT.tileDark,0,h+.08,sz*(d/2+.01));
   var beast=sph(g,.07,DMAT.bronze,0,h+.13,sz*(d/2+.03));beast.scale.y=.8;
 });
 /* 瓦当：前后檐口一排圆瓦当 + 檐口收边 */
 [-1,1].forEach(function(sz){
   box(g,w-.1,.09,.1,DMAT.woodDark2,0,-.06,sz*(d/2-.01));
   for(var vx=-w/2+.32;vx<w/2-.2;vx+=.3){
     cyl(g,.07,.07,.045,DMAT.tileDark,vx,roofCurveY(w,h,vx)*.32+.02,sz*(d/2+.012),14,Math.PI/2,0);
     var face=add(g,new THREE.CircleGeometry(.068,20),DMAT.wadang,vx,roofCurveY(w,h,vx)*.32+.02,sz*(d/2+.037),0,sz>0?0:Math.PI,0);
     face.castShadow=false;
   }
 });
 /* 飞檐翘角（保持原轮廓）+ 金球 */
 [-1,1].forEach(function(sx){[-1,1].forEach(function(sz){
   var tip=box(g,.62,.09,.34,DMAT.tile,sx*(w/2-.05),.16,sz*(d/2-.08));tip.rotation.z=sx*.62;tip.rotation.x=-sz*.18;
   box(g,.5,.06,.26,DMAT.snowD,sx*(w/2-.02),.24,sz*(d/2-.08)).rotation.z=sx*.62;
   sph(g,.07,DMAT.goldD,sx*(w/2+.2),.38,sz*(d/2-.08));
 })});
 [-1,1].forEach(function(sz){var ao=box(g,w-.5,.16,.03,DMAT.aoDark,0,-.2,sz*(d/2-.3));ao.castShadow=false;ao.receiveShadow=false});
 /* 檐椽：檐下平行椽子 */
 [-1,1].forEach(function(sz){
   for(var ex=-w/2+.35;ex<w/2-.25;ex+=.34){
     var rafter=box(g,.07,.06,.5,DMAT.woodWarm,ex,-.14,sz*(d/2-.22));rafter.rotation.x=sz*.22;
   }
 });
 return g;
}
/* ================= 参数化双向曲面屋顶系统 =================
   阶段2 坐标统一：屋顶曲面直接使用建筑基准坐标（X=宽度/正脊向，
   Y=高度，Z=进深/坡向，正面 +Z），不再交换宽深或旋转补偿。
   曲面参数 u∈[-1,1] 沿 Z 坡向（-1 后檐→+1 前檐），
   v∈[-1,1] 沿 X 脊向（-1 左端→+1 右端）。
   尺寸参数一律世界语义：footW 沿 X、footD 沿 Z、wallW 沿 X、wallD 沿 Z。
   曲面数学（举折/檐口上翘/屋角起翘/脊端微落）与 v7 完全一致。 */
var USE_PARAM_ROOF=true;
var TILE_MAT=M(0x4c4f57,{roughness:.95,metalness:.02});
var TILE_MAT2=M(0x44474e,{roughness:.96,metalness:.02});
function smoothstep(a,b,x){var t=Math.min(1,Math.max(0,(x-a)/(b-a)));return t*t*(3-2*t)}
/* 曲面函数：输出点直接为建筑基准坐标（屋顶组原点为檐口基准面中心） */
function roofPoint(footW,footD,h,u,v,out){
 var t=Math.abs(u);
 var y=h*Math.pow(1-t,1.42);   /* 举折/反宇:脊陡檐缓(原 1-t^1.85 是脊平檐陡的枕头形) */
 y+=h*.16*Math.pow(smoothstep(.72,1,t),2);                 /* 檐口上翘 */
 y+=h*.34*Math.pow(t,5)*Math.pow(Math.abs(v),3.5);          /* 屋角起翘 */
 y-=h*.05*Math.pow(Math.abs(v),6)*(1-t);                    /* 脊端微落 */
 out.set(v*footW/2,y,u*footD/2);return out;
}
/* 屋顶内球体：几何预转 Y 轴，使世界顶点朝向与 v7 一致 */
function roofSphere(g,r,mat,x,y,z,sy){
 var geo=new THREE.SphereGeometry(r,18,14);geo.rotateY(Math.PI/2);
 var m=add(g,geo,mat,x,y,z);if(sy)m.scale.y=sy;return m;
}
function roofFrame(footW,footD,h,u,v){
 var e=.012,p=new THREE.Vector3(),pu=new THREE.Vector3(),pv=new THREE.Vector3();
 roofPoint(footW,footD,h,u,v,p);roofPoint(footW,footD,h,u-e,v,pu);roofPoint(footW,footD,h,u,v+e,pv);
 var tu=p.clone().sub(pu).normalize(),tv=pv.sub(p).normalize();
 var n=new THREE.Vector3().crossVectors(tv,tu).normalize();
 if(n.y<0)n.negate();
 return {p:p,tu:tu,tv:tv,n:n};
}
/* 带厚度的参数化曲面：上表面+下表面+四边封闭，法线由computeVertexNormals。
   nu=坡向(Z)分段，nv=脊向(X)分段；hole.hw 沿 X、hole.hd 沿 Z。 */
function paramRoofSurface(footW,footD,h,nu,nv,thick,hole){
 nu=nu||36;nv=nv||24;thick=thick||.09;
 var pos=[],uv=[],idx=[],p=new THREE.Vector3();
 for(var layer=0;layer<2;layer++){
  for(var j=0;j<=nv;j++)for(var i=0;i<=nu;i++){
   var u=i/nu*2-1,v=j/nv*2-1;roofPoint(footW,footD,h,u,v,p);
   pos.push(p.x,p.y-layer*thick,p.z);uv.push(i/nu*6,j/nv*4);
  }
 }
 var W=nu+1,off=W*(nv+1);
 /* i 沿 Z、j 沿 X，绕序与旧局部坐标镜像，故三角绕序反转以保持法向朝外 */
 function quad(a,b,c,dd){idx.push(a,c,b,c,dd,b)}
 for(var j2=0;j2<nv;j2++)for(var i2=0;i2<nu;i2++){
  if(hole){var cu=(i2+.5)/nu*2-1,cv=(j2+.5)/nv*2-1;
   if(Math.abs(cv*footW/2)<hole.hw&&Math.abs(cu*footD/2)<hole.hd)continue}
  var a=j2*W+i2;quad(a,a+W,a+1,a+W+1);                       /* 上表面 */
  var b=off+a;quad(b,b+1,b+W,b+W+1);                         /* 下表面(反向) */
 }
 for(var i3=0;i3<nu;i3++){quad(i3,i3+1,off+i3,off+i3+1);
   var a2=nv*W+i3;quad(a2,off+a2,a2+1,off+a2+1)}
 for(var j3=0;j3<nv;j3++){var a3=j3*W;quad(a3,off+a3,a3+W,off+a3+W);
   var a4=j3*W+nu;quad(a4,a4+W,off+a4,off+a4+W)}
 var g=new THREE.BufferGeometry();
 g.setAttribute("position",new THREE.Float32BufferAttribute(pos,3));
 g.setAttribute("uv",new THREE.Float32BufferAttribute(uv,2));
 g.setIndex(idx);g.computeVertexNormals();g.computeBoundingSphere();
 return g;
}
/* 独立弧形瓦原型：局部 x=顺坡长度，z=瓦宽，y=弧高；带厚度、边缘圆角过渡 */
var _arcTileGeo=null;
function arcTileGeometry(){
 if(_arcTileGeo)return _arcTileGeo;
 var L=1,Wd=1,arc=.16,th=.045,nx=3,nz=5,pos=[],idx=[];
 for(var layer=0;layer<2;layer++){
  for(var j=0;j<=nz;j++)for(var i=0;i<=nx;i++){
   var fx=i/nx,fz=j/nz;
   var edge=Math.sin(Math.PI*Math.min(1,Math.max(0,fz)));    /* 两侧收圆 */
   var y=arc*Math.pow(edge,.75)*(1-.18*fx)-layer*th;          /* 瓦头略低 */
   pos.push((fx-.5)*L,y,(fz-.5)*Wd);
  }
 }
 var W2=nx+1,off=W2*(nz+1);
 function quad(a,b,c,dd){idx.push(a,b,c,b,dd,c)}
 for(var j2=0;j2<nz;j2++)for(var i2=0;i2<nx;i2++){var a=j2*W2+i2;
  quad(a,a+1,a+W2,a+W2+1);var b=off+a;quad(b,b+W2,b+1,b+W2+1)}
 for(var i3=0;i3<nx;i3++){quad(i3,off+i3,i3+1,off+i3+1);
  var a2=nz*W2+i3;quad(a2,a2+1,off+a2,off+a2+1)}
 for(var j3=0;j3<nz;j3++){var a3=j3*W2;quad(a3,a3+W2,off+a3,off+a3+W2);
  var a4=j3*W2+nx;quad(a4,off+a4,a4+W2,off+a4+W2)}
 var g=new THREE.BufferGeometry();
 g.setAttribute("position",new THREE.Float32BufferAttribute(pos,3));
 g.setIndex(idx);g.computeVertexNormals();g.computeBoundingSphere();
 _arcTileGeo=g;return g;
}
/* 曲面采样排列：逐行顺坡(Z)、逐列沿脊(X)，叠压（行距<瓦长），方向贴合法线。
   坡面遍历顺序 +Z(前) 后 -Z(后)，与 v7 世界位置逐瓦对应。 */
function roofTileCols(footW){return Math.max(14,Math.round(footW/.19))}
function sampleRoofTiles(footW,footD,h){
 var rows=9,cols=roofTileCols(footW),list=[];
 [1,-1].forEach(function(sz){
  for(var r=0;r<rows;r++){
   var t=ROOF_RULE.tileStart+(r/(rows-1))*ROOF_RULE.tileSpan;                                /* 脊→檐 */
   for(var c=0;c<cols;c++){
    var v=-1+(c+.5)/cols*2;
    var f=roofFrame(footW,footD,h,sz*t,v);
    list.push({f:f,sz:sz,t:t,v:v,row:r});
   }
  }
 });
 return {list:list,rows:rows,cols:cols};
}
function buildInstancedTiles(g,footW,footD,h,hole){
 var s=sampleRoofTiles(footW,footD,h);
 if(hole)s.list=s.list.filter(function(it){
  return !(Math.abs(it.f.p.x)<hole.hw&&Math.abs(it.f.p.z)<hole.hd)});
 var tileLen=(footD/2)/s.rows*ROOF_RULE.tileLenF,tileWid=footW/s.cols*ROOF_RULE.tileWidF;
 var mesh=new THREE.InstancedMesh(arcTileGeometry(),TILE_MAT,s.list.length);
 mesh.castShadow=true;mesh.receiveShadow=true;mesh.name="roofTiles";
 var m4=new THREE.Matrix4(),basis=new THREE.Matrix4(),sc=new THREE.Vector3();
 var col=new THREE.Color();
 s.list.forEach(function(it,i){
  var f=it.f;
  var down=f.tu.clone().multiplyScalar(it.sz).normalize();   /* 顺坡向下 */
  var across=new THREE.Vector3().crossVectors(f.n,down).normalize();
  var up=new THREE.Vector3().crossVectors(across,down).normalize();
  basis.makeBasis(down,up,across);
  var pos=f.p.clone().addScaledVector(f.n,ROOF_RULE.tileLift);
  m4.copy(basis);m4.setPosition(pos);
  m4.scale(sc.set(tileLen,ROOF_RULE.tileArcScale,tileWid));
  mesh.setMatrixAt(i,m4);
  var v=.90+.14*(0.5+0.5*Math.sin(it.f.p.x*7.3+it.f.p.z*11.7)*Math.sin(it.f.p.x*3.1-it.f.p.z*5.3)); /* 陶瓦色差:位置平滑噪声 */
  mesh.setColorAt(i,col.setRGB(v,v*.99,v*1.03));
 });
 mesh.instanceMatrix.needsUpdate=true;
 if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true;
 mesh.computeBoundingSphere&&mesh.computeBoundingSphere();
 g.add(mesh);return mesh;
}
/* 屋脊（体积构件）+ 瓦当 + 滴水 + 檐口收边。
   正脊沿 X，瓦当行沿 X 排在前后檐口(Z 两侧)，博风板在左右端(X 两侧)。
   gableHalfD=山墙半宽(沿 Z)，博风板裙板仅补山墙未填充段。 */
/* 阶段3步5A 屋顶边缘接口：纯函数，只描述边缘不创建几何。
   outerGableEnd=博风板所在外端剖面（v=±.995，真依附曲面），与山墙墙面剖面是两条不同边缘，不合并。
   datum=檐下水平基准（平板封板中心面 -.015）。
   步5C-a 新增 soffitPlates=平板封板独立描述组：依附檐下水平基准面与占地/墙体矩形，
   不依附曲面，与博风板/山墙两条曲面剖面不合并；四块板尺寸与中心按原表达式计算，
   顺序为左右端板（sx=-1→+1，通长闭合四角）→前后板（sz=+1→-1）。
   步5C-b 新增 purlins=挑檐檩独立描述组：跨接墙面剖面与外端剖面，高度依附曲面，
   不使用 soffitPlates 水平基准；z 阵列为原手动定位原序保留，不改比例定位。
   步5C-c 新增 ridgeEnds=垂脊/戗脊/角兽独立描述组：依附屋面曲面点与法向，
   不使用 soffitPlates 水平基准，也不借 purlins 跨接关系；珠串与角兽循环顺序分别保留。 */
function deriveRoofEdge(roof){
 var footW=roof.footW,footD=roof.footD;
 var gableWallW=roof.wallW||footW*.68; /* 山墙墙面平面宽（回退比例与原 roofGable 一致） */
 var gableLegacyHalf=footD/2;           /* 原山墙半宽（回退/微调参数，见 roofGable 注释） */
 var gableHalf=roof.wallD?Math.min(gableLegacyHalf,roof.wallD/2):gableLegacyHalf;
 var soffitWallW=roof.wallW||footW*.72; /* 封板墙宽（回退比例与原封板段一致，与山墙回退 .68 不同，不合并） */
 var soffitWallD=roof.wallD||footD*.68; /* 封板墙深（回退比例与原封板段一致） */
 var soffitPlates=[];
 [-1,1].forEach(function(sx){
  var dep=(footW-soffitWallW)/2;
  soffitPlates.push({size:[dep,.03,footD],center:[sx*(soffitWallW/2+dep/2),-.015,0]});
 });
 [1,-1].forEach(function(sz){
  var wid=(footD-soffitWallD)/2;
  soffitPlates.push({size:[soffitWallW,.03,wid],center:[0,-.015,sz*(soffitWallD/2+wid/2)]});
 });
 return {
  bounds:{footW:footW,footD:footD,h:roof.h,wallW:roof.wallW,wallD:roof.wallD,mode:roof.mode,
   xMin:-footW/2,xMax:footW/2,zMin:-footD/2,zMax:footD/2},
  datum:{roofBaseY:0,soffitCenterY:-.015,soffitTopY:0,soffitBottomY:-.03,soffitThickness:.03},
  outerGableEnd:{
   sampleV:.995,              /* 外端剖面采样 v */
   bofengSegments:18,         /* 每端博风板段数 */
   bofengXOffset:.015,        /* 板中心横向外移 */
   bofengDrop:.08,            /* 板中心低于曲面点 */
   bofengThickness:.055,bofengHeight:.13,
   segmentOverlap:.03,        /* 段宽附加量，段宽=footD/段数+此值 */
   trimDrop:.175,             /* 金边中心低于曲面点 */
   trimThickness:.06,trimHeight:.035,
   fish:{rodXOffset:.09,rodDrop:.10,rodW:.045,rodH:.14,
    bodyXOffset:.09,bodyDrop:.24,bodyT:.05,bodyH:.22,bodyW:.13,
    ballXOffset:.13,ballDrop:.24,ballR:.04}
  },
  /* 山墙墙面剖面（v=±vWall，真依附曲面），与博风板外端剖面是两条不同边缘，不合并 */
  wallGable:{
   enabled:roof.mode!=='soffit',   /* 腰檐不设山墙 */
   wallW:gableWallW,               /* 墙面平面宽（沿 X） */
   vWall:Math.min(.98,gableWallW/footW), /* 墙面剖面采样 v */
   legacyHalf:gableLegacyHalf,     /* 原半宽 footD/2，回退参数 */
   half:gableHalf,                 /* 山墙半宽（沿 Z，按墙体进深定宽） */
   uHalf:gableHalf/(footD/2),      /* 轮廓采样 u 范围 */
   profileSegments:24,             /* 轮廓采样段数 */
   profileDrop:.04,                /* 轮廓低于曲面 */
   extrudeDepth:.07,               /* 挤出厚度（X 向） */
   placeOffsetPos:.012,            /* 右侧放置偏移（挤出方向所致，原样保留） */
   placeOffsetNeg:.082,            /* 左侧放置偏移（不对称，原样保留） */
   frame:{xOffset:.105,            /* 边框平面外移 */
    postW:.075,postD:.09,postMinH:.1,postDrop:.06,postInset:.045,
    sillH:.09,sillY:.045},
   trim:{centerPostW:.06,centerPostD:.11,centerPostHRatio:.86,centerPostYRatio:.43,
    railW:.06,railH:.09,railLenRatio:.41,railYRatio:.3,
    braceSampleU:.62,braceLowYRatio:.14,braceLowZRatio:.05,braceTopDrop:.16,braceT:.05,
    rodR:.018,rodH:.14,rodYRatio:.82,ballR:.06,ballYRatio:.9}
  },
  /* 平板封板（檐下水平基准面，不依附曲面，不得曲面化）：四块板尺寸与中心，
     thickness/centerY 与 datum 登记一致，生成端以 plates 为准 */
  soffitPlates:{
   wallW:soffitWallW,wallD:soffitWallD,
   thickness:.03,centerY:-.015,
   plates:soffitPlates
  },
  /* 挑檐檩（跨接墙面剖面与外端剖面，高度由曲面点约束）：
     内端墙宽按原封板段回退比例 .72 独立计算，不复用 wallGable.vWall（回退 .68） */
  purlins:{
   wallW:soffitWallW,              /* 内端墙面平面宽（沿 X） */
   zList:[1.02,.68,-.68,-1.02],    /* 每端檩条 z 阵列（原手动定位，原序保留） */
   innerSampleVMax:.98,            /* 内端采样 v 上限：v=sx*min(此值,wallW/footW) */
   outerSampleV:.995,              /* 外端采样 v（外端剖面） */
   innerDrop:.18,                  /* 内端低于曲面点 */
   outerDrop:.22,                  /* 外端低于曲面点 */
   innerXOffset:.02,               /* 内端 x 嵌入偏移：x=sx*(wallW/2+此值) */
   outerXInset:.03,                /* 外端 x 内收：x=sx*(footW/2-此值) */
   thickness:.07                   /* 檩条截面厚 */
  },
  /* 垂脊/戗脊/角兽（屋面收边，依附曲面点与法向）：
     采样值与博风板外端 .995、挑檐檩外端 .995 语义不同，不合并 */
  ridgeEnds:{
   chuijiCount:12,                 /* 每象限垂脊珠数 */
   chuijiUStart:.06,               /* 垂脊 u 起点：u=sz*(此值+i/(珠数-1)*跨度) */
   chuijiUSpan:.92,                /* 垂脊 u 跨度 */
   chuijiSampleV:.985,             /* 垂脊采样 v（近外端剖面） */
   chuijiR:.058,                   /* 垂脊珠半径 */
   qiaojiSteps:8,                  /* 戗脊分步：j=1..此值-1，t=j/此值 */
   qiaojiStart:.99,                /* 戗脊 u/v 起点：sz/sx*(此值-t*跨度) */
   qiaojiSpan:.44,                 /* 戗脊 u/v 跨度 */
   qiaojiR:.046,                   /* 戗脊珠半径 */
   normalLift:.045,                /* 珠心沿曲面法向抬升 */
   beadScaleY:.82,                 /* 珠纵向缩放：scale=(r,r*此值,r) */
   beadWidthSeg:10,beadHeightSeg:8,/* 珠球体分段 */
   beastSample:.99,                /* 角兽四角采样 u/v */
   beastR:.065,beastH:.17,beastSeg:10, /* 角兽锥体半径/高/分段 */
   beastLiftY:.1,                  /* 角兽中心高于曲面点 */
   beastTilt:.35,                  /* 角兽倾角：Euler(sz*此值,0,-sx*此值,'ZXY') */
   headR:.042,                      /* 角兽金头半径 */
   headOffset:.05,                 /* 金头横向偏移：x+sx*此值、z+sz*此值 */
   headLiftY:.19                   /* 金头中心高于曲面点 */
  },
  /* 椽子（顺坡弦向依附，阶段3步6A）：每根椽子在自身 v 上取根部/梢部
     两个曲面采样点，顶面线为两点弦线，贴壳体下表面；不使用封板水平
     基准，也不使用挑檐檩跨接关系。根部 u 由原椽列覆盖范围导出
     （原中心内收与半长水平投影），梢部 u=1 齐屋面边缘不外推 */
  rafters:{
   countPerSlope:19,               /* 每坡椽子数，前后坡各一列 */
   spacing:ROOF_RULE.rafterSpacing,/* 椽距，x=(i-9)*此值，左右对称跨度 3.96 */
   uInner:(footD/2-ROOF_RULE.rafterInsetZ-ROOF_RULE.rafterLen/2*Math.cos(ROOF_RULE.rafterTilt))/(footD/2),
                                   /* 根部采样 u（原覆盖内端换算，不另造范围） */
   uOuter:1,                       /* 梢部采样 u（齐屋面边缘，不向曲面外推） */
   shellDrop:.105,                 /* 壳体下表面低于曲面点（壳偏移 .015+壳厚 .09） */
   sectionW:ROOF_RULE.rafterW,     /* 椽截面宽（原规格保留） */
   sectionH:ROOF_RULE.rafterH      /* 椽截面高（原规格保留） */
  }
 };
}
function roofRidgeAndEaves(g,footW,footD,h,mode,gableHalfD){
 /* 屋脊：脊座 + 半圆脊瓦列 + 脊端兽（腰檐模式屋脊位于上层墙内，整体省略） */
 var m4=new THREE.Matrix4();
 if(mode!=='soffit'){
 named(box(g,footW+.02,.1,.26,DMAT.tileDark,0,h+.02,0),'ridge');
 var ridgeGeo=new THREE.CylinderGeometry(.085,.085,.19,12,1,false,0,Math.PI);
 var nR=Math.floor(footW/.2);
 var ridge=new THREE.InstancedMesh(ridgeGeo,TILE_MAT2,nR);
 ridge.castShadow=true;ridge.receiveShadow=true;ridge.name="ridgeTiles";
 /* 脊瓦朝向与 v7 世界朝向一致：局部 X→世界 Y、Y→Z、Z→X */
 var q=new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(
  new THREE.Vector3(0,1,0),new THREE.Vector3(0,0,1),new THREE.Vector3(1,0,0)));
 for(var i=0;i<nR;i++){
  var v=-1+(i+.5)/nR*2,p=new THREE.Vector3();roofPoint(footW,footD,h,0,v,p);
  m4.compose(new THREE.Vector3(p.x,p.y+.1,0),q,new THREE.Vector3(1,1,1));
  ridge.setMatrixAt(i,m4);
 }
 ridge.instanceMatrix.needsUpdate=true;g.add(ridge);
 for(var si=0;si<5;si++){var sv=-.7+si*.35,sp2=new THREE.Vector3();roofPoint(footW,footD,h,0,sv,sp2);
  var rpatch=roofSphere(g,.1,DMAT.snowD,sp2.x,sp2.y+.145,(si%2?-.05:.05),.2);rpatch.name='snowPatch';rpatch.scale.x=1.9;rpatch.scale.z=.8;rpatch.castShadow=false} /* 脊上少量积雪 */
 [-1,1].forEach(function(sx){ /* 鸱吻：脊端上翘尾鳍 */
  named(box(g,.12,.16,.24,DMAT.tileDark,sx*(footW/2-.02),h+.06,0),'ridge');
  var finGeo=new THREE.ConeGeometry(.1,.24,10);finGeo.rotateY(Math.PI/2);
  var fin=add(g,finGeo,DMAT.tileDark,sx*(footW/2-.05),h+.11,0);
  fin.scale.z=.55;fin.rotation.z=-sx*.5;fin.name='ridge';
  var eye=roofSphere(g,.04,DMAT.bronze,sx*(footW/2+.02),h+.08,0);eye.name='ridge';
 });
 }
 /* 瓦当：前后檐口每列一片，实例化（滴水已删除） */
 var cols=roofTileCols(footW);
 var wadGeo=new THREE.CylinderGeometry(.075,.075,.05,16);
 var wad=new THREE.InstancedMesh(wadGeo,DMAT.tileDark,cols*2);
 var faceGeo=new THREE.CircleGeometry(.072,20);faceGeo.rotateY(Math.PI/2);
 var face=new THREE.InstancedMesh(faceGeo,DMAT.wadang,cols*2);
 wad.castShadow=face.castShadow=true;
 wad.name="wadang";face.name="wadangFace";
 var idx=0;
 [1,-1].forEach(function(sz){
  for(var c=0;c<cols;c++){
   var v=-ROOF_RULE.wadangInset+(c+.5)/cols*2*ROOF_RULE.wadangInset,f=roofFrame(footW,footD,h,sz*.985,v);
   var down=f.tu.clone().multiplyScalar(sz).normalize();
   var quat=new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),down);
   var pos=f.p.clone().addScaledVector(down,.05).addScaledVector(f.n,.02);
   m4.compose(pos,quat,new THREE.Vector3(1,1,1));wad.setMatrixAt(idx,m4);
   var qf=new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(1,0,0),down);
   m4.compose(pos.clone().addScaledVector(down,.028),qf,new THREE.Vector3(1,1,1));
   face.setMatrixAt(idx,m4);
   idx++;
  }
 });
 [wad,face].forEach(function(m){m.instanceMatrix.needsUpdate=true;g.add(m)});
 /* 博风板：左右两端沿曲面轮廓的封檐木板 + 悬鱼（参数读边缘接口 outerGableEnd） */
 var edge=deriveRoofEdge({footW:footW,footD:footD,h:h,mode:mode}),oge=edge.outerGableEnd;
 var bof=new THREE.InstancedMesh(new THREE.BoxGeometry(1,1,1),DMAT.woodDark2,oge.bofengSegments*2);
 bof.castShadow=true;bof.name='bofeng';
 var bi=0;
 [-1,1].forEach(function(sx){
  for(var i=0;i<oge.bofengSegments;i++){
   var u=1-(i+.5)/oge.bofengSegments*2,f=roofFrame(footW,footD,h,u,sx*oge.sampleV);
   var ang=Math.atan2(-f.tu.y,f.tu.z);
   var qq=new THREE.Quaternion().setFromEuler(new THREE.Euler(ang,0,0));
   m4.compose(new THREE.Vector3(sx*(footW/2+oge.bofengXOffset),f.p.y-oge.bofengDrop,f.p.z),qq,new THREE.Vector3(oge.bofengThickness,oge.bofengHeight,footD/oge.bofengSegments+oge.segmentOverlap));
   bof.setMatrixAt(bi,m4);
   bi++;
  }
  var fp=new THREE.Vector3();roofPoint(footW,footD,h,0,sx*oge.sampleV,fp);
  lanternDetailed(g,sx*(footW/2+oge.fish.ballXOffset),fp.y-.05,0,.82,sx>0?1.3:.4);
 });
 bof.instanceMatrix.needsUpdate=true;
 g.add(bof);
}
/* 山墙封堵：沿屋顶曲面轮廓的实体山墙面，落在 x=±wallW/2 墙面平面，
   山墙宽沿 Z 为 wallD，屋檐悬挑在外（悬山式）。 */
function roofGable(g,footW,footD,h,wallW,wallD,mode){
 /* 阶段3步5B: 山墙参数读边缘接口 wallGable（墙面剖面，真依附曲面）。
    P0 山墙宽度: 原参数 legacyHalf=footD/2（上层 1.825，山墙宽 3.65，远超墙体进深 2.4，
    两侧悬空在封板上）。现按实际墙体进深 wallD 定宽（上层半宽 1.2）；
    如需回退/微调，把 wallD 传回 footD 即恢复原宽度。 */
 var wg=deriveRoofEdge({footW:footW,footD:footD,h:h,wallW:wallW,wallD:wallD}).wallGable;
 var vWall=wg.vWall,half=wg.half,uHalf=wg.uHalf;
 [-1,1].forEach(function(sx){
  /* 轮廓在 (Z,Y) 平面绘制后挤出至 X 向厚度，落在墙面平面 */
  var shape=new THREE.Shape(),p=new THREE.Vector3();
  roofPoint(footW,footD,h,-uHalf,sx*vWall,p);shape.moveTo(-half,0);shape.lineTo(-half,p.y-wg.profileDrop);
  for(var i=1;i<=wg.profileSegments;i++){var u=-uHalf+i/wg.profileSegments*2*uHalf;roofPoint(footW,footD,h,u,sx*vWall,p);shape.lineTo(p.z,p.y-wg.profileDrop)}
  roofPoint(footW,footD,h,uHalf,sx*vWall,p);shape.lineTo(half,p.y-wg.profileDrop);shape.lineTo(half,0);shape.closePath();
  var geo=new THREE.ExtrudeGeometry(shape,{depth:wg.extrudeDepth,bevelEnabled:false});
  var wall=add(g,geo,DMAT.wallWarm,sx>0?wg.wallW/2+wg.placeOffsetPos:-(wg.wallW/2+wg.placeOffsetNeg),0,0);
  wall.rotation.y=Math.PI/2;wall.name="gableWall";
  /* 山墙收分边框: 两侧边柱+底槛与墙体衔接，避免截断后轮廓单薄生硬 */
  var fcx=sx*(wg.wallW/2+wg.frame.xOffset),ep=new THREE.Vector3();
  roofPoint(footW,footD,h,uHalf,sx*vWall,ep);
  [-1,1].forEach(function(sz){
   named(box(g,wg.frame.postW,Math.max(wg.frame.postMinH,ep.y-wg.frame.postDrop),wg.frame.postD,DMAT.woodDark2,fcx,(ep.y-wg.frame.postDrop)/2,sz*(half-wg.frame.postInset)),'gableFrame');});
  named(box(g,wg.frame.postW,wg.frame.sillH,half*2,DMAT.woodDark2,fcx,wg.frame.sillY,0),'gableFrame');
  if(mode!=='single'){ /* 山墙木构：中柱 + 斜撑 + 横枋 */
  named(box(g,wg.trim.centerPostW,h*wg.trim.centerPostHRatio,wg.trim.centerPostD,DMAT.lacquer,fcx,h*wg.trim.centerPostYRatio,0),'gableTrim');
  named(box(g,wg.trim.railW,wg.trim.railH,footD*wg.trim.railLenRatio,DMAT.woodWarm,fcx,h*wg.trim.railYRatio,0),'gableTrim');
  [-1,1].forEach(function(sz){
   var bp=new THREE.Vector3();roofPoint(footW,footD,h,sz*wg.trim.braceSampleU,sx*vWall,bp);
   beamBetween(g,new THREE.Vector3(fcx,h*wg.trim.railYRatio,sz*footD*wg.trim.railLenRatio/2),
     new THREE.Vector3(fcx,h*.72,0),wg.trim.braceT,DMAT.woodDark2,'gableTrim'); /* 三角木构:横枋端->中柱上部 */
  });
  named(cyl(g,wg.trim.rodR,wg.trim.rodR,wg.trim.rodH,DMAT.bronze,fcx,h*wg.trim.rodYRatio,0,8),'support');
  var gb=roofSphere(g,wg.trim.ballR,DMAT.goldD,fcx,h*wg.trim.ballYRatio,0);gb.name='goldBall';}
 });
}
/* 贴合曲面的积雪斑：参数化小曲面片，沿瓦面分布、边缘收薄。
   uc 沿 Z 坡向、vc 沿 X 脊向，ru 坡向半径、rv 脊向半径。 */
function roofSnowPatch(g,footW,footD,h,uc,vc,ru,rv){
 var nu=10,nv=10,pos=[],uvA=[],idx=[],p=new THREE.Vector3();
 for(var j=0;j<=nv;j++)for(var i=0;i<=nu;i++){
  var fu=i/nu*2-1,fv=j/nv*2-1;
  var fall=Math.max(0,1-(fu*fu+fv*fv));
  var f=roofFrame(footW,footD,h,uc+fu*ru,vc+fv*rv);
  p.copy(f.p).addScaledVector(f.n,.04+Math.pow(fall,1.4)*.05);
  pos.push(p.x,p.y,p.z);uvA.push(i/nu,j/nv);
 }
 var W=nu+1;
 for(var j2=0;j2<nv;j2++)for(var i2=0;i2<nu;i2++){
  var a=j2*W+i2;idx.push(a,a+1,a+W,a+1,a+W+1,a+W);
 }
 var geo=new THREE.BufferGeometry();
 geo.setAttribute("position",new THREE.Float32BufferAttribute(pos,3));
 geo.setAttribute("uv",new THREE.Float32BufferAttribute(uvA,2));
 geo.setIndex(idx);geo.computeVertexNormals();
 var m=add(g,geo,DMAT.snowPatch,0,0,0);m.castShadow=false;m.receiveShadow=false;m.name="snowPatch";return m;
}
/* 屋顶入口（建筑基准坐标）：footW 沿 X、footD 沿 Z、wallW 沿 X、wallD 沿 Z。
   mode='soffit' 为腰檐（屋面按上层墙开洞、无山墙），'full' 为顶层全套。 */
function cnRoofParam(p,footW,footD,h,x,y,z,wallW,wallD,mode){
 var g=new THREE.Group();g.position.set(x,y,z);g.name="paramRoof";p.add(g);
 var open=(mode==='open');   /* 敞顶:四面通透的独立屋顶(摊亭等),不设山墙,其余同 single */
 if(open)mode='single';
 var hole=(mode==='soffit')?{hw:(wallW||footW*.72)/2+.03,hd:(wallD||footD*.68)/2+.03}:null;
 var shell=add(g,paramRoofSurface(footW,footD,h,40,26,.09,hole),DMAT.tileDark,0,-.015,0);
 shell.name="roofShell";
 buildInstancedTiles(g,footW,footD,h,hole);
 roofRidgeAndEaves(g,footW,footD,h,mode,(wallD||footD*.68)/2);
 /* 檐下封板：墙面→檐口连续封闭，消除檐下镂空与构件悬空；下层腰檐不设山墙，避免遮挡上层门窗 */
 /* P0 封板四角闭合: 端部封板通长至屋面边缘，坡面封板与之对接，
    尺寸取精确差值消除原四角缺口与同高重叠条。
    步5C-a: 四块板尺寸与中心改读 deriveRoofEdge 的 soffitPlates 接口
    （原表达式与创建顺序保留，平板封板仍依附檐下水平基准面） */
 if(mode!=='single')deriveRoofEdge({footW:footW,footD:footD,h:h,wallW:wallW,wallD:wallD,mode:mode})
  .soffitPlates.plates.forEach(function(pl){
  named(box(g,pl.size[0],pl.size[1],pl.size[2],DMAT.soffit,
   pl.center[0],pl.center[1],pl.center[2]),'soffit');
 });
 if(mode!=='soffit'&&!open)roofGable(g,footW,footD,h,wallW,wallD,mode);
 /* P0 挑檐檩: 凹腔内沿脊向(X)从山墙/上层墙面伸至博风板，承托悬山出梢，
    高度由曲面函数约束贴壳下表面；避开中央悬鱼/金球位置。
    步5C-b: 参数改读 deriveRoofEdge 的 purlins 接口（原表达式与创建顺序保留，
    跨接两剖面、高度依附曲面，不使用 soffitPlates 水平基准） */
 var pu=deriveRoofEdge({footW:footW,footD:footD,h:h,wallW:wallW,wallD:wallD,mode:mode}).purlins;
 if(mode!=='single')[-1,1].forEach(function(sx){
  pu.zList.forEach(function(pz){
   var u=pz/(footD/2),pa=new THREE.Vector3(),pb=new THREE.Vector3();
   roofPoint(footW,footD,h,u,sx*Math.min(pu.innerSampleVMax,pu.wallW/footW),pa);
   roofPoint(footW,footD,h,u,sx*pu.outerSampleV,pb);
   beamBetween(g,new THREE.Vector3(sx*(pu.wallW/2+pu.innerXOffset),pa.y-pu.innerDrop,pz),
    new THREE.Vector3(sx*(footW/2-pu.outerXInset),pb.y-pu.outerDrop,pz),pu.thickness,DMAT.woodWarm,'purlin');
  });
 });
 /* 垂脊+戗脊：沿山墙坡边与对角的脊瓦珠串收边，角端小兽；起翘由屋面曲面形成
    步5C-c: 参数改读 deriveRoofEdge 的 ridgeEnds 接口（原表达式、珠串与角兽各自
    循环顺序保留，依附曲面点与法向，不使用水平基准或跨接关系） */
 (function(){
  var re=deriveRoofEdge({footW:footW,footD:footD,h:h,wallW:wallW,wallD:wallD,mode:mode}).ridgeEnds;
  var pts=[];
  [-1,1].forEach(function(sx){[-1,1].forEach(function(sz){
   for(var i=0;i<re.chuijiCount;i++){var u=sz*(re.chuijiUStart+i/(re.chuijiCount-1)*re.chuijiUSpan);pts.push([u,sx*re.chuijiSampleV,re.chuijiR])}      /* 垂脊 */
   for(var j=1;j<re.qiaojiSteps;j++){var t=j/re.qiaojiSteps;pts.push([sz*(re.qiaojiStart-t*re.qiaojiSpan),sx*(re.qiaojiStart-t*re.qiaojiSpan),re.qiaojiR])} /* 戗脊 */
  })});
  var beadGeo=new THREE.SphereGeometry(1,re.beadWidthSeg,re.beadHeightSeg);beadGeo.rotateY(Math.PI/2);
  var beads=new THREE.InstancedMesh(beadGeo,DMAT.tileDark,pts.length);
  beads.castShadow=true;beads.name='chuiji';
  var bm=new THREE.Matrix4();
  pts.forEach(function(pt,i){var f=roofFrame(footW,footD,h,pt[0],pt[1]);
   var pp=f.p.clone().addScaledVector(f.n,re.normalLift);
   bm.compose(pp,new THREE.Quaternion(),new THREE.Vector3(pt[2],pt[2]*re.beadScaleY,pt[2]));
   beads.setMatrixAt(i,bm)});
  beads.instanceMatrix.needsUpdate=true;g.add(beads);
  var beastGeo=new THREE.ConeGeometry(re.beastR,re.beastH,re.beastSeg);beastGeo.rotateY(Math.PI/2);
  [-1,1].forEach(function(sz){[-1,1].forEach(function(sx){
   var f=roofFrame(footW,footD,h,sz*re.beastSample,sx*re.beastSample);
   var beast=add(g,beastGeo,DMAT.bronze,f.p.x,f.p.y+re.beastLiftY,f.p.z);
   beast.quaternion.setFromEuler(new THREE.Euler(sz*re.beastTilt,0,-sx*re.beastTilt,'ZXY'));beast.name='cornerBeast';
   var head=roofSphere(g,re.headR,DMAT.goldD,f.p.x+sx*re.headOffset,f.p.y+re.headLiftY,f.p.z+sz*re.headOffset);head.name='cornerBeast';
  })});
 })();
 /* 薄雪：贴合曲面的参数化雪斑，沿瓦面分布、局部露瓦（uc 沿 Z、vc 沿 X） */
 var snowSpots=[[.12,-.35,.16,.55],[-.14,.28,.15,.5],[.82,-.2,.12,.45],[-.84,.25,.12,.42],[.45,.62,.12,.34],[-.5,-.66,.12,.32]];
 snowSpots.forEach(function(sp){
  if(hole&&Math.abs(sp[1]*footW/2)<hole.hw&&Math.abs(sp[0]*footD/2)<hole.hd)return;
  roofSnowPatch(g,footW,footD,h,sp[0],sp[1],sp[2],sp[3])});
 /* 檐椽：位于前后坡面檐下（与坡向 Z 一致），实例化
    阶段3步6A：参数改读 deriveRoofEdge 的 rafters 接口。每根椽子按自身
    v 取根部/梢部曲面采样点，顶面线为两点弦线贴壳体下表面，长度与
    方向由端点导出；椽列左右对称，实例顺序前坡 x 升序、后坡 x 升序 */
 var rf=deriveRoofEdge({footW:footW,footD:footD,h:h,wallW:wallW,wallD:wallD,mode:mode}).rafters;
 var rpos=[];
 [1,-1].forEach(function(sz){for(var ri=0;ri<rf.countPerSlope;ri++)rpos.push([sz,(ri-(rf.countPerSlope-1)/2)*rf.spacing])});
 var rafters=new THREE.InstancedMesh(new THREE.BoxGeometry(1,1,1),DMAT.woodWarm,rpos.length);
 rafters.castShadow=true;rafters.name='rafter';
 var rm=new THREE.Matrix4();
 rpos.forEach(function(rp,i){
  var sz=rp[0],v=rp[1]/(footW/2);
  var pa=new THREE.Vector3(),pb=new THREE.Vector3();
  roofPoint(footW,footD,h,sz*rf.uInner,v,pa);pa.y-=rf.shellDrop;
  roofPoint(footW,footD,h,sz*rf.uOuter,v,pb);pb.y-=rf.shellDrop;
  var dir=pb.clone().sub(pa),len=dir.length();dir.normalize();
  var yAx=new THREE.Vector3(0,dir.z,-dir.y).normalize();
  if(yAx.y<0)yAx.negate();
  var xAx=new THREE.Vector3().crossVectors(yAx,dir).normalize();
  var center=pa.clone().add(pb).multiplyScalar(.5).addScaledVector(yAx,-rf.sectionH/2);
  var q=new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(xAx,yAx,dir));
  rm.compose(center,q,new THREE.Vector3(rf.sectionW,rf.sectionH,len));
  rafters.setMatrixAt(i,rm);
 });
 rafters.instanceMatrix.needsUpdate=true;if(mode!=='single')g.add(rafters);
 if(mode!=='single')[1,-1].forEach(function(sz){
  named(box(g,footW-ROOF_RULE.eaveBeamLenTrim,ROOF_RULE.eaveBeamH,ROOF_RULE.eaveBeamD,DMAT.woodDark2,0,ROOF_RULE.eaveBeamY,sz*(footD/2-ROOF_RULE.eaveBeamInsetZ)),'eaveBeam');
 });
 if(mode!=='single')[1,-1].forEach(function(sx){ /* 侧面檐梁 */
  named(box(g,ROOF_RULE.eaveBeamD,ROOF_RULE.eaveBeamH,footD-ROOF_RULE.eaveBeamLenTrim,DMAT.woodDark2,sx*(footW/2-ROOF_RULE.eaveBeamInsetZ),ROOF_RULE.eaveBeamY,0),'eaveBeam');
 });
 return g;
}
/* [木构件] 斗拱（阶段3步2：由骨架斗拱锚点定位，实际位置与锚点化前一致，
   不纠正与柱头的既有错位；内部几何/尺寸/材质不变） */
function dougong(p,anchor){
 var g=new THREE.Group();g.position.set(anchor.x,anchor.y,anchor.z);
 g.rotation.y=anchor.ry||0;p.add(g);
 box(g,.3,.09,.24,DMAT.woodWarm,0,0,0);
 box(g,.42,.08,.2,DMAT.woodDark2,0,.09,.02);
 box(g,.2,.1,.3,DMAT.woodWarm,0,.18,.05);
 box(g,.5,.08,.22,DMAT.woodDark2,0,.27,.08);
 box(g,.24,.09,.34,DMAT.woodWarm,0,.36,.12);
 box(g,.14,.16,.14,DMAT.woodDark2,0,-.06,-.06); /* 垂柱缩短内收:下端收到本体下缘,背面嵌入墙面消除悬空 */
 box(g,.34,.07,.26,DMAT.woodWarm,0,.43,.14);
 box(g,.12,.08,.6,DMAT.woodWarm,0,.3,-.2);          /* 挑梁：斗拱与墙体/柱头连接 */
 beamBetween(g,new THREE.Vector3(0,-.26,-.02),new THREE.Vector3(0,.24,-.42),.06,DMAT.woodDark2,'dougong');
 named(g,'dougong');
 return g;
}

/* 精细版斗拱试验:栌斗四棱台+拱臂卷杀轮廓挤出+昂斜切 */
function archArm(len,hgt,thick,mat){
 var s=new THREE.Shape(),L=len/2;
 s.moveTo(-L,hgt*1.0);
 s.quadraticCurveTo(-L*.75,hgt*.02,-L*.34,-hgt*.25);
 
 s.quadraticCurveTo(L*.75,hgt*.02,L*.34,-hgt*.25);
 s.lineTo(L,hgt*1.55);
 s.quadraticCurveTo(L*.6,hgt*.95,0,hgt*.95);
 s.quadraticCurveTo(-L*.6,hgt*.95,-L,hgt*1.55);
 s.closePath();
 var geo=new THREE.ExtrudeGeometry(s,{depth:thick,bevelEnabled:true,bevelThickness:.006,bevelSize:.006,bevelSegments:1,curveSegments:10});
 geo.translate(0,0,-thick/2);
 var m=new THREE.Mesh(geo,mat);m.castShadow=true;m.receiveShadow=true;return m;
}
function douBlock(w,h,d,mat){
 var geo=new THREE.CylinderGeometry(w*.28,w*.52,h,4,1);
 geo.rotateY(Math.PI/4);geo.scale(1,1,d/w);
 var m=new THREE.Mesh(geo,mat);m.castShadow=true;m.receiveShadow=true;return m;
}
function dougongFine(p,anchor){
 var g=new THREE.Group();g.position.set(anchor.x,anchor.y,anchor.z);g.rotation.y=anchor.ry||0;p.add(g);
 var ludou=douBlock(.30,.11,.24,DMAT.woodWarm);ludou.position.y=.02;g.add(ludou);
 var a1=archArm(.46,.09,.13,DMAT.woodDark2);a1.position.set(0,.075,.02);g.add(a1);
 [-.17,.17].forEach(function(x){var d=douBlock(.13,.08,.13,DMAT.woodWarm);d.position.set(x,.17,.02);g.add(d);});
 var a2=archArm(.56,.09,.13,DMAT.woodDark2);a2.position.set(0,.20,.06);g.add(a2);
 var mid=douBlock(.16,.09,.16,DMAT.woodWarm);mid.position.set(0,.31,.06);g.add(mid);
 var angShape=new THREE.Shape();
 angShape.moveTo(-.05,0);angShape.lineTo(.42,.22);angShape.lineTo(.48,.13);angShape.lineTo(.02,-.08);angShape.closePath();
 var angGeo=new THREE.ExtrudeGeometry(angShape,{depth:.11,bevelEnabled:true,bevelThickness:.005,bevelSize:.005,bevelSegments:1});
 angGeo.translate(0,0,-.055);
 var ang=new THREE.Mesh(angGeo,DMAT.woodWarm);
 ang.rotation.y=-Math.PI/2;ang.position.set(0,.30,.02);ang.castShadow=true;g.add(ang);
 var a3=archArm(.48,.08,.12,DMAT.woodWarm);a3.position.set(0,.38,.10);g.add(a3);
 var top=archArm(.40,.08,.14,DMAT.woodDark2);top.position.set(0,.47,.14);g.add(top);
 box(g,.12,.08,.6,DMAT.woodWarm,0,.3,-.2);
 beamBetween(g,new THREE.Vector3(0,-.26,-.02),new THREE.Vector3(0,.24,-.42),.06,DMAT.woodDark2,'dougong');
 named(g,'dougongFine');
 return g;
}
function dougongTestItem(){
 var g=new THREE.Group();
 g.scale.setScalar(3);
 dougong(g,{x:-.85,y:0,z:0,ry:0});
 dougongFine(g,{x:.85,y:0,z:0,ry:0});
 return g;
}
/* [墙面] 精修窗 */
function winDetailed(p,x,y,z,ry,w,h){
 var g=new THREE.Group();g.position.set(x,y,z);g.rotation.y=ry||0;p.add(g);
 var isCircle=(y>2&&Math.abs(x)>1.5&&Math.abs(z)<.01);
 if(isCircle){
  var R=.22,cy=.06;
  add(g,new THREE.TorusGeometry(R+.025,.035,10,40),DMAT.woodWarm,0,cy,.02);
  add(g,new THREE.TorusGeometry(R+.065,.028,10,40),DMAT.woodDark2,0,cy,0);
  var sash=new THREE.Group();sash.position.set(0,cy+R,.055);g.add(sash);
  var cg=add(sash,new THREE.CylinderGeometry(R-.015,R-.015,.012,36),DMAT.glassClear,0,-R,0,Math.PI/2,0,0);
  cg.renderOrder=5;
  add(sash,new THREE.TorusGeometry(R-.01,.028,10,40),DMAT.woodWarm,0,-R,.012);
  sash.rotation.x=(x>0?-110:0)*Math.PI/180;
  named(g,'window');return;
 }
 [[w+.16,h+.16,.06,DMAT.woodDark2,-.015,.06],[w+.08,h+.08,.08,DMAT.woodWarm,.005,.02]].forEach(function(L){
  var W=L[0],H=L[1],D=L[2],mt=L[3],zz=L[4],bw=L[5];
  box(g,W,bw,D,mt,0,H/2-bw/2,zz);box(g,W,bw,D,mt,0,-H/2+bw/2,zz);
  box(g,bw,H-2*bw,D,mt,-W/2+bw/2,0,zz);box(g,bw,H-2*bw,D,mt,W/2-bw/2,0,zz);
 });
 box(g,w+.2,.06,.14,DMAT.woodWarm,0,-h/2-.09,.03);
 box(g,w+.2,.04,.15,DMAT.snowD,0,h/2+.09,.03);
 var angles=[45,0,120,45,120,120,45,0,45,0,120,45,120];
 var idx=(winDetailed._i=(winDetailed._i||0)+1)-1;
 var baseAng=angles[idx%angles.length];
 var breathM=null;
 if(idx%4===1){breathM=DMAT.glassClear.clone();breathM.userData.anim=true;
  animWindows.push({mat:breathM,base:breathM.emissiveIntensity,phase:idx*1.73});}
 [-1,1].forEach(function(sx){
  var pivot=new THREE.Group();pivot.position.set(sx*.275,0,.03);
  pivot.rotation.y=sx*baseAng*Math.PI/180;g.add(pivot);
  var sw=.27,sh=.65;
  var gl=box(pivot,sw,sh-.04,.012,breathM||DMAT.glassClear,-sx*sw/2,0,0);gl.renderOrder=5;
  if(breathM)gl.userData.anim=true;
  box(pivot,.045,sh,.045,DMAT.woodWarm,-sx*.022,0,.008);
  box(pivot,.045,sh,.045,DMAT.woodWarm,-sx*(sw-.022),0,.008);
  box(pivot,sw,.045,.045,DMAT.woodWarm,-sx*sw/2,sh/2-.022,.008);
  box(pivot,sw,.045,.045,DMAT.woodWarm,-sx*sw/2,-sh/2+.022,.008);
 });
 named(g,'window');
}
/* [装饰系统] 精修灯笼
   点光预算:小镇整体场景里精修灯笼有几十盏,全部挂 PointLight 会让片元着色成本成倍上升。
   buildTown 里按 every/max 抽稀(其余灯笼仍有自发光+辉光),单品管理台不限制。 */
var LANTERN_LIGHT={every:1,max:1e9,n:0,used:0};
function lanternDetailed(p,x,y,z,s,phase){
 var pivot=new THREE.Group();pivot.position.set(x,y,z);p.add(pivot);
 var g=new THREE.Group();g.scale.setScalar(s||1);pivot.add(g);
 cyl(g,.012,.012,.34,DMAT.woodDark2,0,-.17,0,6);
 cone(g,.17,.12,DMAT.bronze,0,-.4,0,14);
 cyl(g,.13,.15,.06,DMAT.goldD,0,-.48,0,14);
 var body=add(g,new THREE.SphereGeometry(.23,24,16),DMAT.silk,0,-.72,0);body.scale.y=.84;
 [-.14,0,.14].forEach(function(off){
   var ring=add(g,new THREE.TorusGeometry(Math.sqrt(Math.max(.01,.23*.23-off*off/.7)),.012,6,20),DMAT.goldD,0,-.72+off,0,Math.PI/2,0,0);
 });
 for(var i=0;i<12;i++){var a=i/12*6.283;
   var rib=add(g,new THREE.TorusGeometry(.225,.007,4,18,Math.PI),DMAT.bronze,0,-.72,0,0,a,0);
   rib.scale.y=.84;rib.rotation.z=0;
 }
 cyl(g,.15,.12,.06,DMAT.goldD,0,-.96,0,20);
 cyl(g,.05,.02,.08,DMAT.bronze,0,-1.02,0,14);
 /* 顶饰金珠 + 流苏上端红结 */
 sph(g,.036,DMAT.goldD,0,-.36,0,1);
 var knot=sph(g,.05,DMAT.doorRed,0,-1.09,0,.85);knot.castShadow=false;
 /* 流苏:九股,中间长两边短 */
 for(var tI=-4;tI<=4;tI++)cyl(g,.007,.013,.3-Math.abs(tI)*.03,DMAT.doorRed,tI*.026,-1.2+Math.abs(tI)*.015,0,6);
 var light=null;
 if(LANTERN_LIGHT.n++%LANTERN_LIGHT.every===0&&LANTERN_LIGHT.used<LANTERN_LIGHT.max){
  light=new THREE.PointLight(0xffb35c,3,2.6,1.8);light.position.set(0,-.72,0);g.add(light);LANTERN_LIGHT.used++;
 }
 mergeStaticIn(g);   /* 灯笼内部几十个小件合成五六个,灯笼是全场景最多的重复件 */
 named(g,'lantern');
 pivot.userData.anim=true;animLanterns.push({pivot:pivot,light:light,phase:phase||0,base:.55});
 return pivot;
}
function bannerDetailed(p,x,y,z,ry){
 var g=new THREE.Group();g.position.set(x,y,z);g.rotation.y=ry||0;p.add(g);
 box(g,.38,1.3,.055,DMAT.doorRed,0,0,-.01);
 box(g,.34,1.25,.04,M(0xffffff,{map:bannerTex,roughness:.85}),0,0,.025);
 [-1,1].forEach(function(sx){box(g,.035,1.34,.07,DMAT.goldD,sx*.2,0,0);
   box(g,.02,1.26,.075,DMAT.bronze,sx*.165,0,0)});
 [-1,1].forEach(function(sy){box(g,.44,.04,.07,DMAT.goldD,0,sy*.67,0)});
 [-1,1].forEach(function(sx){[-1,1].forEach(function(sy){sph(g,.04,DMAT.goldD,sx*.2,sy*.67,.02)})});
 cyl(g,.02,.045,.22,DMAT.doorRed,0,-.8,0,8);
 sph(g,.045,DMAT.goldD,0,-.68,0);
 named(g,'banner');
 g.userData.anim=true;
 animBanners.push({node:g,phase:(animBanners.length*.93)%6.283});
 return g;
}
/* ================================================================
   阶段1 等价重构 · 模块划分（只整理组织，不改坐标体系与参数含义）
   [主体结构] PAVILION_SPEC / derivePavilionSkeleton / buildingDetailed
   [木构件]   dougong / beamBetween
   [屋顶系统] roofPoint / roofFrame / paramRoofSurface / arcTileGeometry /
              sampleRoofTiles / buildInstancedTiles / roofRidgeAndEaves /
              cnRoofParam（阶段2 已统一建筑基准坐标，核心算法完整保留）
   [墙面山墙] roofGable / winDetailed
   [装饰系统] lanternDetailed / bannerDetailed / 牌匾 / 门
   接口预留：后续阶段统一坐标与参数联动从 BuildingSpec/Skeleton 接入，
   本阶段不实现坐标转换、新柱网、斗拱锚点与比例重算。
   ================================================================ */
/* 建筑规格（纯数据）：数值与 v7 写死参数逐一相同 */
var PAVILION_SPEC={w:3.6,d:2.7,floors:2,fh:1.25,baseY:.28,shrinkW:.35,shrinkD:.3,
 waistRoofH:.62,waistOverhangW:1.21,waistOverhangD:1.05,topRoofH:.95,topOverhangW:1.09,topOverhangD:1.25,
 /* 阶段3步1 锚点参数：柱内收 .05、斗拱下沉 .5/外挑 .08、封板中心
    低于屋顶基准 .015。步4 斗拱 x 不再写死阵列：外侧回归柱心、
    内侧补间按开间（两柱心之间）三等分，由骨架柱位导出 */
 columnInset:.05,
 dougongDrop:.5,dougongOut:.08,soffitDrop:.015};
/* 阶段2 统一建筑坐标体系声明（步1：只声明，不改任何数值与放置）：
   建筑基准坐标 BuildingSpace：原点=建筑中心底面，X=宽度/正脊向，
   Y=高度（底面 y=0），Z=进深/坡向，正面 +Z。
   构件局部坐标 ComponentSpace：构件以自身原点建模，调用方以建筑基准
   坐标放置（平移+绕Y旋转，正面0/背面π/右面π/2/左面-π/2）。
   屋顶曲面坐标 RoofSpace：与建筑基准同轴（步2起 roofPoint 直接输出
   建筑基准坐标，u 沿 Z 坡向、v 沿 X 脊向）。
   世界坐标 WorldSpace：仅外层组变换（buildTown place / studio holder），
   建筑内部不写世界坐标。
   尺寸参数一律世界语义命名：W 沿 X、D 沿 Z，禁止交换传参。 */
var BUILDING_COORDS={space:'BuildingSpace',origin:'building-center-floor',
 axes:{x:'width-ridge',y:'height',z:'depth-slope'},front:'+z',floorY:0,
 componentSpace:'local-origin, placed by building-space position + rotation.y',
 roofSpace:'same axes as BuildingSpace; u along Z (slope), v along X (ridge)',
 worldSpace:'outer group transform only'};
/* 锚点数据结构（阶段3步1填充，步2斗拱已接入锚点放置） */
function emptyAnchors(){return {columns:[],columnHead:[],intercolumnar:[],
 dougong:[],eave:[],soffit:[],doorway:null,plaque:null,lantern:[],banner:[]}}
/* 结构骨架导出（纯函数，无几何）：层基准面/各层墙体尺寸/屋顶占地，
   公式与 v7 buildingDetailed 内联计算完全一致。
   阶段3步1：由层尺寸与规格参数按结构关系导出锚点——角柱位
   ±(ww/2-columnInset)/±(dd/2-columnInset)，檐口矩形与封板面
   y=屋顶基准-soffitDrop。步4：斗拱锚点 x 由柱位导出——外侧
   =柱心 x（回归柱头结构定位中心），内侧补间按开间三等分
   （±柱心x/3）；y=层顶-dougongDrop、z=±(dd/2+dougongOut)
   不变，保留 z 向出挑构造。 */
function derivePavilionSkeleton(spec){
 var floors=[];
 for(var f=0;f<spec.floors;f++){
  var y=spec.baseY+f*spec.fh,ww=spec.w-f*spec.shrinkW,dd=spec.d-f*spec.shrinkD;
  floors.push({index:f,y:y,ww:ww,dd:dd,
   roof:(f<spec.floors-1)?{footW:ww+spec.waistOverhangW,footD:dd+spec.waistOverhangD,
    h:spec.waistRoofH,wallW:ww-spec.shrinkW,wallD:dd-spec.shrinkD,mode:'soffit'}:null});
 }
 var top=floors[spec.floors-1],topY=spec.baseY+spec.floors*spec.fh;
 var topRoof={footW:top.ww+spec.topOverhangW,footD:top.dd+spec.topOverhangD,
   h:spec.topRoofH,wallW:top.ww,wallD:top.dd,mode:'full'};
 var anchors=emptyAnchors();
 floors.forEach(function(fl){
  [-1,1].forEach(function(sx){[-1,1].forEach(function(sz){
   var cx=sx*(fl.ww/2-spec.columnInset),cz=sz*(fl.dd/2-spec.columnInset);
   anchors.columns.push({floor:fl.index,x:cx,z:cz,baseY:fl.y,headY:fl.y+spec.fh});
   anchors.columnHead.push({floor:fl.index,x:cx,y:fl.y+spec.fh,z:cz});
  })});
  var colX=fl.ww/2-spec.columnInset; /* 同层角柱柱心 x（开间边界） */
  [-1,1].forEach(function(sz){
   [-colX,-colX/3,colX/3,colX].forEach(function(kx){
    anchors.dougong.push({floor:fl.index,x:kx,
     y:fl.y+spec.fh-spec.dougongDrop,z:sz*(fl.dd/2+spec.dougongOut),
     ry:sz>0?0:Math.PI});
   });
  });
  [-1,1].forEach(function(sx){[-fl.dd/3,fl.dd/3].forEach(function(kz){ /* 侧面斗拱锚点:靠角布置,朝外 */
   anchors.dougong.push({floor:fl.index,x:sx*(fl.ww/2+spec.dougongOut),
    y:fl.y+spec.fh-spec.dougongDrop,z:kz,ry:sx>0?Math.PI/2:-Math.PI/2});
  })});
  var roof=(fl.index<spec.floors-1)?fl.roof:topRoof,roofBaseY=fl.y+spec.fh;
  anchors.eave.push({floor:fl.index,mode:roof.mode,baseY:roofBaseY,
   footW:roof.footW,footD:roof.footD,
   xMin:-roof.footW/2,xMax:roof.footW/2,zMin:-roof.footD/2,zMax:roof.footD/2});
  anchors.soffit.push({floor:fl.index,mode:roof.mode,baseY:roofBaseY,
   y:roofBaseY-spec.soffitDrop,topY:roofBaseY,bottomY:roofBaseY-2*spec.soffitDrop});
 });
 return {spec:spec,coordinateSystem:BUILDING_COORDS,anchors:anchors,
  floors:floors,topY:topY,topRoof:topRoof};
}
/* [主体结构] 青石底座（自 buildingDetailed 等价抽取，构件与坐标不变） */
function pavilionBase(g,w,d){
 /* 青石底座：分段石块拼接 + 倒角边 + 局部积雪 */
 named(box(g,w+.34,.2,d+.34,DMAT.stoneLight,0,.1,0),'base');
 named(box(g,w+.44,.09,d+.44,DMAT.stoneLight,0,.235,0),'base');
 for(var bx=-w/2+.1;bx<w/2-.2;bx+=.72){
   named(box(g,.66,.15,.025,DMAT.stoneLight,bx+.33,.1,d/2+.175),'base');
   named(box(g,.66,.15,.025,DMAT.stoneLight,bx+.33,.1,-d/2-.175),'base');
 }
 [[-1.35,1.28],[.35,1.34],[1.4,-1.24],[-.75,-1.34]].forEach(function(c){
   var sn=sph(g,.3,DMAT.snowD,c[0],.275,c[1],.14);sn.scale.x=1.35;sn.scale.z=.8;sn.name='base';
 });
}
/* [装饰系统] 牌匾（等价抽取） */
function pavilionPlaque(g,S){
 /* 悬匾：牌匾中心(0,2.32,1.60)，下移0.14前悬0.34至斗拱之前，双吊杆连封板下表面 */
 var topY=S.topY,wallD=S.topRoof.wallD;
 named(box(g,1.23,.4,.06,DMAT.goldD,0,topY-.46,wallD/2+.38),'plaque');
 named(box(g,1.15,.34,.08,M(0xffffff,{map:plaqueTex,roughness:.55}),0,topY-.46,wallD/2+.40),'plaque');
 [-1,1].forEach(function(sx){
   named(box(g,.04,.27,.04,DMAT.woodDark2,sx*.45,topY-.165,wallD/2+.40),'plaque');
   named(box(g,.07,.04,.07,DMAT.woodDark2,sx*.45,topY-.05,wallD/2+.40),'plaque');
 });
}
/* [装饰系统] 中央红门（等价抽取） */
function pavilionDoor(g,d){
 /* 中央红门：门框、双扇门板分块、门钉、门环、门槛 */
 var door=new THREE.Group();door.position.set(0,.28,d/2+.02);g.add(door);
 box(door,.98,1.14,.07,DMAT.woodDark2,0,.55,0);
 box(door,.9,1.06,.06,DMAT.goldD,0,.55,.02);
 [-1,1].forEach(function(sx){
   box(door,.4,1.0,.07,DMAT.doorRed,sx*.21,.53,.045);
   box(door,.32,.4,.03,DMAT.lacquer,sx*.21,.78,.085);
   box(door,.32,.34,.03,DMAT.lacquer,sx*.21,.3,.085);
   for(var r=0;r<3;r++)for(var c=0;c<2;c++){
     var stud=sph(door,.032,DMAT.goldD,sx*.21+(c-.5)*.17,.88-r*.3,.1);stud.scale.z=.55;
   }
   cyl(door,.055,.055,.04,DMAT.bronze,sx*.1,.55,.1,12,Math.PI/2,0);
   var ring=add(door,new THREE.TorusGeometry(.075,.014,8,20),DMAT.bronze,sx*.1,.45,.12,0,0,0);
 });
 box(door,1.05,.09,.22,DMAT.stoneLight,0,.02,.06);
 var dSnow=sph(door,.28,DMAT.snowD,-.3,.055,.13,.14);dSnow.scale.x=1.3;dSnow.scale.z=.75;
 named(door,'door');
}
/* [装饰系统] 两侧灯笼挑臂与挂幅檐柱架（等价抽取） */
function pavilionSideDecor(g,S){
 var w=S.spec.w,d=S.spec.d,topY=S.topY,wallD=S.topRoof.wallD;
 [-1,1].forEach(function(sx){
   var lx=sx*(w/2+.12),lz=d/2+.69;
   /* 檐口短吊杆：垫块贴封板下表面（z=1.80不变），吊杆下接挂钩连灯笼悬挂点（流苏避腰檐瓦当，前移0.14） */
   named(box(g,.07,.02,.07,DMAT.woodDark2,lx,topY-.04,d/2+.45),'support');
   named(box(g,.04,.10,.04,DMAT.woodDark2,lx,topY-.08,d/2+.45),'support');
   beamBetween(g,new THREE.Vector3(lx,topY-.10,d/2+.45),
     new THREE.Vector3(lx,topY-.12,lz),.04,DMAT.woodDark2,'support');
   lanternDetailed(g,lx,topY-.12,lz,.82,sx>0?2.1:0);
   /* 挂幅檐柱架：外移前移脱离角部斗拱，石座落地，立柱连石座与横杆 */
   var bx=sx*(w/2+.40),bz=d/2+.28;
   named(cyl(g,.09,.11,.12,DMAT.stoneLight,bx,.06,bz,12),'support');
   named(cyl(g,.035,.04,1.35,DMAT.lacquer,bx,.795,bz,10),'support');
   named(box(g,.44,.05,.05,DMAT.woodDark2,bx,1.44,bz),'support');
   [-1,1].forEach(function(hx){
     named(cyl(g,.012,.012,.1,DMAT.bronze,bx+hx*.16,1.38,bz,6),'support')});
   var bn=bannerDetailed(g,bx,.82,bz,0);bn.scale.setScalar(.85);
 });
}
/* [主体结构+木构件+墙面] 单层生成：墙体/立柱/横梁/窗/腰檐/斗拱
   （自 buildingDetailed 逐层循环等价抽取，调用顺序与坐标不变） */
function wallFacadeRect(p,width,height,t,openings){
 var cy=height*.55,ow=.56,oh=.66;
 var y0=cy-oh/2,y1=cy+oh/2;
 named(box(p,width,y0,t,DMAT.wallWarm,0,y0/2,0),'wall');
 named(box(p,width,height-y1,t,DMAT.wallWarm,0,(height+y1)/2,0),'wall');
 var edges=[-width/2];
 openings.slice().sort(function(a,b){return a-b}).forEach(function(u){edges.push(u-ow/2,u+ow/2)});
 edges.push(width/2);
 for(var i=0;i<edges.length;i+=2){
  var a=edges[i],b=edges[i+1];
  if(b-a>.001)named(box(p,b-a,oh,t,DMAT.wallWarm,(a+b)/2,cy,0),'wall');
 }
}
function wallFacadeCircle(p,width,height,t){
 var shape=new THREE.Shape();
 shape.moveTo(-width/2,0);shape.lineTo(width/2,0);shape.lineTo(width/2,height);shape.lineTo(-width/2,height);shape.closePath();
 var hole=new THREE.Path();hole.absarc(0,height*.55+.06,.235,0,Math.PI*2,true);shape.holes.push(hole);
 var geo=new THREE.ExtrudeGeometry(shape,{depth:t,bevelEnabled:false,curveSegments:48});
 var m=new THREE.Mesh(geo,DMAT.wallWarm);m.position.z=-t/2;m.castShadow=true;m.receiveShadow=true;p.add(m);named(m,'wall');
}
function pavilionWalls(g,fl,f,fh){
 var ww=fl.ww,dd=fl.dd,y=fl.y,t=.12;
 var nw=Math.max(2,Math.round(ww/1.1)),front=[],back=[];
 for(var i=0;i<nw;i++){var wx=(i-(nw-1)/2)*(ww/nw);
  if(!(f===0&&Math.abs(wx)<.55))front.push(wx);
  back.push(wx);
 }
 [[front,dd/2-t/2,0],[back,-dd/2+t/2,Math.PI]].forEach(function(cfg){
  var fg=new THREE.Group();fg.position.set(0,y,cfg[1]);fg.rotation.y=cfg[2];g.add(fg);
  wallFacadeRect(fg,ww,fh,t,cfg[0]);
 });
 [-1,1].forEach(function(sx){
  var sg=new THREE.Group();sg.position.set(sx*(ww/2-t/2),y,0);sg.rotation.y=sx*Math.PI/2;g.add(sg);
  if(f===1)wallFacadeCircle(sg,dd-2*t,fh,t);
  else wallFacadeRect(sg,dd-2*t,fh,t,[0]);
 });
}
function plinthClipped(g,px,y,pz,sx,sz){
 [[.12,0],[.11,.07]].forEach(function(L){
  var r=L[0],pts=[];
  for(var i=0;i<48;i++){var a=i/48*Math.PI*2;pts.push([Math.cos(a)*r,Math.sin(a)*r])}
  [[sx,0],[0,sz]].forEach(function(n){
   var out=[];
   for(var i=0;i<pts.length;i++){
    var cur=pts[i],prv=pts[(i+pts.length-1)%pts.length];
    var dc=cur[0]*n[0]+cur[1]*n[1]+.07,dp=prv[0]*n[0]+prv[1]*n[1]+.07;
    if(dc>=0){if(dp<0){var t=dp/(dp-dc);out.push([prv[0]+(cur[0]-prv[0])*t,prv[1]+(cur[1]-prv[1])*t])}out.push(cur)}
    else if(dp>=0){var t2=dp/(dp-dc);out.push([prv[0]+(cur[0]-prv[0])*t2,prv[1]+(cur[1]-prv[1])*t2])}
   }
   pts=out;
  });
  var shape=new THREE.Shape();
  pts.forEach(function(p,i){if(i===0)shape.moveTo(p[0],p[1]);else shape.lineTo(p[0],p[1])});
  shape.closePath();
  var geo=new THREE.ExtrudeGeometry(shape,{depth:.07,bevelEnabled:false});
  var m=new THREE.Mesh(geo,DMAT.stoneLight);
  m.rotation.x=Math.PI/2;m.position.set(px,y+L[1]+.07,pz);
  m.castShadow=true;m.receiveShadow=true;g.add(m);named(m,'column');
 });
}
function pavilionFurniture2(g){
 var cx=1.18,cz=0,fy=1.53;
 named(box(g,.38,.04,.55,DMAT.floorWood,cx,fy+.36,cz),'furniture');
 named(box(g,.32,.05,.49,DMAT.floorWood,cx,fy+.315,cz),'furniture');
 [-1,1].forEach(function(sx){[-1,1].forEach(function(sz){
  named(box(g,.04,.34,.04,DMAT.floorWood,cx+sx*.15,fy+.17,cz+sz*.235),'furniture');
 })});
 var px=1.18,pz=.48;
 var potMat=M(0xa85f3d,{roughness:.85}),leafMat=M(0x4a7c43,{roughness:.8}),leafMat2=M(0x5d9450,{roughness:.8});
 named(cyl(g,.09,.07,.14,potMat,px,fy+.07,pz,16),'furniture');
 named(add(g,new THREE.TorusGeometry(.088,.014,8,24),potMat,px,fy+.14,pz,Math.PI/2,0,0),'furniture');
 named(cyl(g,.082,.082,.015,M(0x4a3520,{roughness:1}),px,fy+.135,pz,16),'furniture');
 for(var i=0;i<9;i++){
  var a=i/9*Math.PI*2,tilt=.55+(i%3)*.18,len=.30+(i%4)*.035;
  var leaf=add(g,new THREE.ConeGeometry(.045,len,6),i%2?leafMat:leafMat2,
   px+Math.cos(a)*.055,fy+.14+len*.36,pz+Math.sin(a)*.055,
   Math.sin(a)*tilt,0,-Math.cos(a)*tilt);
  leaf.scale.z=.45;named(leaf,'furniture');
 }
 named(cyl(g,.012,.016,.16,leafMat,px,fy+.20,pz,6),'furniture');
 /* 木凳：书桌西侧 */
 named(box(g,.34,.04,.30,DMAT.floorWood,.78,fy+.26,0),'furniture');
 [-1,1].forEach(function(sx){[-1,1].forEach(function(sz){
  named(box(g,.035,.24,.035,DMAT.floorWood,.78+sx*.135,fy+.12,sz*.115),'furniture');
 })});
 /* 矮木收纳柜：靠背面墙 */
 var cabX=-.55,cabZ=-.90;
 named(box(g,.92,.42,.32,DMAT.floorWood,cabX,fy+.21,cabZ),'furniture');
 named(box(g,.96,.035,.35,DMAT.floorWood,cabX,fy+.437,cabZ),'furniture');
 [-1,1].forEach(function(sx){
  named(box(g,.40,.32,.02,DMAT.woodDark2,cabX+sx*.225,fy+.21,cabZ+.165),'furniture');
  named(add(g,new THREE.SphereGeometry(.018,10,8),DMAT.bronze,cabX+sx*.05,fy+.21,cabZ+.185),'furniture');
 });
 /* 桌面信件 */
 var paper=M(0xf3e6cf,{roughness:.9}),paper2=M(0xe8d5b5,{roughness:.9}),stamp=M(0xc0392b,{roughness:.8});
 var e1=box(g,.20,.008,.13,paper,1.14,fy+.384,-.12);e1.rotation.y=.25;named(e1,'furniture');
 var e2=box(g,.20,.008,.13,paper2,1.16,fy+.392,-.11);e2.rotation.y=-.12;named(e2,'furniture');
 var st=box(g,.035,.004,.045,stamp,1.20,fy+.398,-.15);st.rotation.y=-.12;named(st,'furniture');
 named(box(g,.16,.05,.11,paper2,1.20,fy+.405,.14),'furniture');
 named(box(g,.165,.012,.02,M(0x8a5a33,{roughness:.9}),1.20,fy+.405,.14),'furniture');
 named(box(g,.02,.012,.115,M(0x8a5a33,{roughness:.9}),1.20,fy+.405,.14),'furniture');
}

function pavilionFurniture1(g){
 var fy=.34,paper=M(0xf3e6cf,{roughness:.9}),paper2=M(0xe8d5b5,{roughness:.9}),stamp=M(0xc0392b,{roughness:.8});
 /* 邮局柜台:中后部横置,进门视觉主体 */
 named(box(g,1.7,.48,.42,DMAT.floorWood,-.35,fy+.24,-.55),'furniture');
 named(box(g,1.78,.04,.48,DMAT.woodWarm,-.35,fy+.50,-.55),'furniture');
 [-.55,0,.55].forEach(function(dx){named(box(g,.46,.34,.02,DMAT.woodDark2,-.35+dx,fy+.24,-.33),'furniture');});
 var ce=box(g,.22,.01,.14,paper,-.75,fy+.525,-.55);ce.rotation.y=.2;named(ce,'furniture');
 named(box(g,.035,.005,.045,stamp,-.70,fy+.532,-.58),'furniture');
 named(box(g,.30,.16,.22,M(0xb08a5a,{roughness:.9}),.05,fy+.60,-.55),'furniture'); /* 包裹 */
 named(box(g,.305,.02,.05,M(0x8a5a33,{roughness:.9}),.05,fy+.60,-.55),'furniture');
 /* 信件架:靠背面墙右侧,三层格架(避开背面中窗,顶低于窗扇轨迹) */
 var shX=1.05,shZ=-1.02;
 [-1,1].forEach(function(sx){named(box(g,.04,.85,.24,DMAT.floorWood,shX+sx*.43,fy+.425,shZ),'furniture');});
 [0,.28,.56,.85].forEach(function(dy){named(box(g,.90,.03,.24,DMAT.floorWood,shX,fy+dy+.015,shZ),'furniture');});
 [-.22,.22].forEach(function(dx){named(box(g,.03,.82,.22,DMAT.floorWood,shX+dx,fy+.425,shZ),'furniture');});
 [.14,.42,.70].forEach(function(dy){[-.33,0,.33].forEach(function(dx,i){
  named(box(g,.20,.16,.05,i%2?paper:paper2,shX+dx,fy+dy,shZ+.04),'furniture');});});
 /* 小桌椅:正面右窗内侧写信区 */
 named(box(g,.55,.04,.45,DMAT.floorWood,1.15,fy+.36,.75),'furniture');
 [-1,1].forEach(function(sx){[-1,1].forEach(function(sz){
  named(box(g,.04,.34,.04,DMAT.floorWood,1.15+sx*.23,fy+.17,.75+sz*.18),'furniture');});});
 var te=box(g,.20,.008,.13,paper,1.12,fy+.384,.72);te.rotation.y=-.15;named(te,'furniture');
 [[.72,.75],[1.15,1.12]].forEach(function(p){
  named(box(g,.32,.04,.30,DMAT.floorWood,p[0],fy+.26,p[1]),'furniture');
  [-1,1].forEach(function(sx){[-1,1].forEach(function(sz){
   named(box(g,.035,.24,.035,DMAT.floorWood,p[0]+sx*.125,fy+.12,p[1]+sz*.115),'furniture');});});
 });
}
function pavilionFloor(g,S,f){
 var fh=S.spec.fh,floors=S.spec.floors;
   var fl=S.floors[f],y=fl.y,ww=fl.ww,dd=fl.dd;
   pavilionWalls(g,fl,f,fh);
   named(box(g,ww-.25,.06,dd-.25,DMAT.floorWood,0,f===0?y+.03:y-.03,0),'floor');
   if(f===1)pavilionFurniture2(g);
   if(f===0)pavilionFurniture1(g);
   /* 朱红立柱 + 柱础 + 上下收口 */
   [-1,1].forEach(function(sx){[-1,1].forEach(function(sz){
     var px=sx*(ww/2-.05),pz=sz*(dd/2-.05);
     plinthClipped(g,px,y,pz,sx,sz);
     named(cyl(g,.1,.11,.07,DMAT.bronze,px,y+.17,pz,12),'column');
     named(cyl(g,.09,.09,fh-.24,DMAT.lacquer,px,y+fh/2,pz,14),'column');
     named(cyl(g,.115,.095,.08,DMAT.lacquer,px,y+fh-.1,pz,14),'column');
     named(cyl(g,.13,.13,.05,DMAT.bronze,px,y+fh-.03,pz,12),'column');
   })});
   /* 横梁：暖棕木纹 + 榫卯块 */
   [-1,1].forEach(function(sz){
     named(box(g,ww+.06,.15,.13,DMAT.woodWarm,0,y+fh-.12,sz*(dd/2-.02)),'beam');
     named(box(g,ww+.02,.08,.1,DMAT.woodDark2,0,y+.1,sz*(dd/2-.02)),'beam');
     [-1,1].forEach(function(sx){named(box(g,.17,.19,.17,DMAT.woodDark2,sx*(ww/2-.05),y+fh-.12,sz*(dd/2-.05)),'beam')});
   });
   [-1,1].forEach(function(sx){
     named(box(g,.13,.15,dd+.06,DMAT.woodWarm,sx*(ww/2-.02),y+fh-.12,0),'beam');
   });
   var nw=Math.max(2,Math.round(ww/1.1));
   for(var i=0;i<nw;i++){var wx=(i-(nw-1)/2)*(ww/nw);
     if(!(f===0&&Math.abs(wx)<.55)){
       winDetailed(g,wx,y+fh*.55,dd/2+.02,0,.52,.62);
     }
     winDetailed(g,wx,y+fh*.55,-dd/2-.02,Math.PI,.52,.62);
   }
   winDetailed(g,ww/2+.02,y+fh*.55,0,Math.PI/2,.52,.62);
   winDetailed(g,-ww/2-.02,y+fh*.55,0,-Math.PI/2,.52,.62);
   /* 横向木腰线（方案A）：侧面与背面每层一道，与窗台下沿对齐，正面不设 */
   [-1,1].forEach(function(sx){
     named(box(g,.04,.05,dd-.3,DMAT.woodWarm,sx*(ww/2+.02),y+.28,0),'waistTrim');
   });
   named(box(g,ww-.3,.05,.04,DMAT.woodWarm,0,y+.28,-(dd/2+.02)),'waistTrim');
   if(f<floors-1){
     cnRoofParam(g,fl.roof.footW,fl.roof.footD,fl.roof.h,0,y+fh,0,fl.roof.wallW,fl.roof.wallD,fl.roof.mode);
     /* 腰檐与上层墙交接压条（前后坡面入墙处） */
     [-1,1].forEach(function(sz){
       named(box(g,ww-.31,.09,.05,DMAT.woodDark2,0,y+fh+.3,sz*(S.floors[f+1].dd/2+.025)),'flashing');
     });
     /* 斗拱：由骨架本层斗拱锚点定位（锚点顺序与原放置一致） */
     S.anchors.dougong.forEach(function(a){
       if(a.floor===f)dougong(g,a)});
   }
}

function buildingSingle(){
 var g=new THREE.Group();g.name="buildingSingle";
 var W=3.0,D=2.2,H=1.45,base=.28;var redMat=M(0x9e2b1e,{roughness:.62});
 box(g,W+.24,base,D+.24,DMAT.stoneLight,0,base/2,0);
 box(g,W,H,D,DMAT.wallWarm,0,base+H/2,0);
 [-1,1].forEach(function(sx){[-1,1].forEach(function(sz){
   cyl(g,.13,.15,.16,DMAT.stoneLight,sx*(W/2+.02),base+.08,sz*(D/2+.02),14);
   cyl(g,.105,.115,H,redMat,sx*(W/2+.02),base+H/2,sz*(D/2+.02),16);
 });});
 [-.62,.62].forEach(function(px){
   cyl(g,.13,.15,.16,DMAT.stoneLight,px,base+.08,D/2+.02,14);
   cyl(g,.105,.115,H,redMat,px,base+H/2,D/2+.02,16);
 });
 cnRoofParam(g,W+.8,D+.8,.85,0,base+H-.06,0,W,D,'single');
 /* 双扇红门金环 */
 box(g,.78,1.02,.07,redMat,0,base+.51,D/2+.02);
 box(g,.03,1.02,.09,DMAT.woodDark2,0,base+.51,D/2+.03);
 [-.13,.13].forEach(function(px){var t=add(g,new THREE.TorusGeometry(.055,.016,10,20),DMAT.goldD,px,base+.52,D/2+.09);});
 box(g,.95,.09,.1,DMAT.woodDark2,0,base+1.06,D/2+.03);
 /* 格子窗:暖光+木格 */
 function gridWin(x,y,z,ry,anim){
   var w=new THREE.Group();w.position.set(x,y,z);w.rotation.y=ry;g.add(w);
   var gm=DMAT.glassWarm||DMAT.glassClear;
   if(anim){gm=gm.clone();gm.userData.anim=true;
    animWindows.push({mat:gm,base:gm.emissiveIntensity||1,phase:x*3.1});}
   box(w,.62,.62,.05,gm,0,0,0);
   for(var i=-1;i<=1;i++){box(w,.035,.62,.06,DMAT.woodDark2,i*.2,0,.01);box(w,.62,.035,.06,DMAT.woodDark2,0,i*.2,.01);}
   box(w,.7,.06,.08,DMAT.woodDark2,0,.34,.01);box(w,.7,.06,.08,DMAT.woodDark2,0,-.34,.01);
   box(w,.06,.7,.08,DMAT.woodDark2,-.34,0,.01);box(w,.06,.7,.08,DMAT.woodDark2,.34,0,.01);
 }
 gridWin(-1.05,base+.78,D/2+.02,0,true);gridWin(1.05,base+.78,D/2+.02,0);
 gridWin(W/2+.02,base+.78,0,Math.PI/2);gridWin(-W/2-.02,base+.78,0,-Math.PI/2);
 gridWin(-.8,base+.78,-D/2-.02,Math.PI);gridWin(.8,base+.78,-D/2-.02,Math.PI);
 /* 屋角小烟囱(炊烟:烟点由 spring 页生成粒子) */
 box(g,.24,.52,.24,DMAT.stoneLight,.92,2.36,-.42);
 box(g,.3,.06,.3,DMAT.snowD,.92,2.64,-.42);
 sph(g,.1,DMAT.snowD,.92,2.69,-.42,1.25,.5,1.25,8,6);
 var _sp1=new THREE.Object3D();_sp1.name='smokePoint';_sp1.position.set(.92,2.8,-.42);g.add(_sp1);
 /* 石阶 */
 box(g,1.1,.1,.34,DMAT.stoneLight,0,.15,D/2+.28);
 box(g,1.3,.09,.4,DMAT.stoneLight,0,.045,D/2+.42);
 /* 檐下鞭炮挂点(spring 页挂串) */
 [[-1.15,1.58,1.14],[1.15,1.58,1.14]].forEach(function(cp){
  var _cp=new THREE.Object3D();_cp.name='crackerPoint';_cp.position.set(cp[0],cp[1],cp[2]);g.add(_cp);});
 return g;
}
function buildingDetailed(){
 var S=derivePavilionSkeleton(PAVILION_SPEC);
 var w=S.spec.w,d=S.spec.d,floors=S.spec.floors,fh=S.spec.fh;
 var g=new THREE.Group();
 pavilionBase(g,w,d);
 for(var f=0;f<floors;f++)pavilionFloor(g,S,f);
 var topY=S.topY;
 cnRoofParam(g,S.topRoof.footW,S.topRoof.footD,S.topRoof.h,0,topY,0,S.topRoof.wallW,S.topRoof.wallD,S.topRoof.mode);
 /* 顶层斗拱：由骨架顶层斗拱锚点定位（锚点顺序与原放置一致） */
 S.anchors.dougong.forEach(function(a){
   if(a.floor===floors-1)dougong(g,a)});
 pavilionPlaque(g,S);
 pavilionDoor(g,d);
 pavilionSideDecor(g,S);
 /* 一层檐下鞭炮挂点(spring 页挂串) */
 [[-1.42,1.40,1.10],[1.42,1.40,1.10]].forEach(function(cp){
  var _cp=new THREE.Object3D();_cp.name='crackerPoint';_cp.position.set(cp[0],cp[1],cp[2]);g.add(_cp);});
 return g;
}
function updateTown(t){
 /* 河面活水: 主波纹顺流滚, 自发光波纹层逆流滚, 两层干涉出粼粼波光 */
 waterTex.offset.x=(t*.055)%1;waterTex.offset.y=(t*.016)%1;
 waterTex2.offset.x=(-t*.036)%1;waterTex2.offset.y=(t*.011)%1;
 /* 灯笼串: 相邻相位差, 整串波浪式摆动 */
 for(var i=0;i<animLanterns.length;i++){var L=animLanterns[i];
   if(!L.pivot.parent)continue;
   var ph=L.phase+i*.37;
   L.pivot.rotation.z=Math.sin(t*1.15+ph)*.045;
   L.pivot.rotation.x=Math.sin(t*.83+ph*1.7)*.028;
   L.light&&(L.light.intensity=L.base*(1+Math.sin(t*2.3+ph)*.1+Math.sin(t*5.7+ph)*.04));
 }
 /* 窗灯呼吸: 抽样窗独立材质, 暖光慢呼吸 + 偶发轻闪 */
 for(var w=0;w<animWindows.length;w++){var W=animWindows[w];
   W.mat.emissiveIntensity=W.base*(.72+.28*(Math.sin(t*1.05+W.phase)*.5+.5))+.08*Math.max(0,Math.sin(t*6.7+W.phase*4.7)-.86)*4;
 }
 /* 舞狮: 头部点头/摆头/轻微起伏, 像在采青 */
 for(var a=0;a<animLions.length;a++){var A=animLions[a];
   A.head.rotation.z=Math.sin(t*2.05+A.phase)*.13;
   A.head.rotation.x=Math.sin(t*1.3+A.phase*1.7)*.085;
   A.head.position.y=A.baseY+Math.sin(t*2.6+A.phase)*.055;
 }
 /* 幌子/竖幅: 挂着随风轻晃 */
 for(var b=0;b<animBanners.length;b++){var B=animBanners[b];
   B.node.rotation.z=Math.sin(t*1.5+B.phase)*.05;
   B.node.rotation.x=Math.sin(t*1.05+B.phase*1.3)*.03;
 }
}

function paifang(){
 var g=new THREE.Group();
 [-1.7,-.58,.58,1.7].forEach(function(x){cyl(g,.13,.15,3.1,MAT.pillar,x,1.55,0,12);box(g,.44,.4,.44,MAT.stone,x,.2,0)});
 box(g,4.3,.3,.34,MAT.deepRed,0,2.62,0);box(g,3.1,.26,.3,MAT.deepRed,0,3.28,0);
 box(g,1.5,.5,.1,M(0xffffff,{map:fuTex}),0,2.95,.2);
 cnRoof(g,4.9,1.15,.72,0,3.62,0,0);
 cnRoof(g,1.7,1.0,.5,-1.85,2.86,0,0);cnRoof(g,1.7,1.0,.5,1.85,2.86,0,0);
 [-1.7,-.58,.58,1.7].forEach(function(x){lantern(g,x,2.28,.42,.85)});
 banner(g,-.58,1.45,.3,0);banner(g,.58,1.45,.3,0);
 return g;
}
function stall(){
 var g=new THREE.Group();
 box(g,2.5,.16,1.5,MAT.stone,0,.08,0);
 [[-1.1,-.6],[1.1,-.6],[-1.1,.6],[1.1,.6]].forEach(function(c){cyl(g,.07,.07,1.7,MAT.pillar,c[0],.95,c[1],10)});
 cnRoof(g,3.1,2.1,.72,0,1.86,0,0);
 box(g,2.3,.5,1.05,MAT.wood,0,.62,.05);
 for(var i=0;i<7;i++){var x=-.9+i*.3;sph(g,.13,[MAT.lantern,MAT.gold,MAT.blossom2][i%3],x,1.0,.25-RND()*.4,.8)}
 for(var j=0;j<4;j++)lantern(g,-.95+j*.63,1.5,.85,.62);
 banner(g,-1.45,1.0,.55,0);
 return g;
}
function bridge(){
 var g=new THREE.Group();
 var s=new THREE.Shape();s.moveTo(-2.1,0);s.quadraticCurveTo(0,1.5,2.1,0);s.lineTo(2.1,-.55);s.quadraticCurveTo(0,.55,-2.1,-.55);s.closePath();
 var hole=new THREE.Path();hole.moveTo(-.95,-.55);hole.quadraticCurveTo(0,.85,.95,-.55);hole.closePath();s.holes.push(hole);
 var geo=new THREE.ExtrudeGeometry(s,{depth:1.35,bevelEnabled:false});geo.translate(0,0,-.675);
 add(g,geo,MAT.stone,0,.55,0);
 for(var i=0;i<=8;i++){var t=i/8,x=-2.05+t*4.1,y=.62+Math.sin(t*Math.PI)*.78;
   box(g,.55,.09,1.42,MAT.slab,x,y,0).rotation.z=Math.cos(t*Math.PI)*.42;
   [-.62,.62].forEach(function(z){box(g,.1,.52,.1,MAT.stone,x,y+.3,z);sph(g,.08,MAT.snow,x,y+.6,z)});
 }
 [-.62,.62].forEach(function(z){for(var k=0;k<8;k++){var t1=k/8,t2=(k+1)/8;
   var x1=-2.05+t1*4.1,y1=1.18+Math.sin(t1*Math.PI)*.78,x2=-2.05+t2*4.1,y2=1.18+Math.sin(t2*Math.PI)*.78;
   var r=box(g,.58,.07,.07,MAT.stone,(x1+x2)/2,(y1+y2)/2,z);r.rotation.z=Math.atan2(y2-y1,x2-x1)}});
 lantern(g,0,.32,0,1);
 return g;
}
function plumTree(){
 var g=new THREE.Group();
 cyl(g,.34,.55,1.7,MAT.trunk,0,.85,0,12);
 var branches=[];
 for(var i=0;i<7;i++){var a=i/7*6.28+.4,tilt=.55+RND()*.4;
   var b=cyl(g,.07,.16,1.9,MAT.trunk,Math.cos(a)*.55,2.15,Math.sin(a)*.55,8);
   b.rotation.z=Math.cos(a)*tilt;b.rotation.x=-Math.sin(a)*tilt;
   branches.push([Math.cos(a)*1.35,3.0+RND()*.5,Math.sin(a)*1.35]);
 }
 branches.push([0,3.85,0]);
 var blossomGeo=new THREE.SphereGeometry(.13,8,6),snowGeoS=new THREE.SphereGeometry(.09,8,6);
 branches.forEach(function(c){
   for(var i=0;i<46;i++){
     var th=RND()*6.28,ph=Math.acos(2*RND()-1),r=.35+RND()*.85;
     var x=c[0]+r*Math.sin(ph)*Math.cos(th),y=c[1]+r*Math.cos(ph)*.72,z=c[2]+r*Math.sin(ph)*Math.sin(th);
     var m=new THREE.Mesh(blossomGeo,RND()<.6?MAT.blossom:MAT.blossom2);m.position.set(x,y,z);m.scale.setScalar(.7+RND()*.9);m.castShadow=true;g.add(m);
     if(RND()<.4){var sm=new THREE.Mesh(snowGeoS,MAT.snow);sm.position.set(x,y+.1,z);sm.scale.set(1,.55,1);g.add(sm)}
   }
 });
 for(var k=0;k<8;k++){var a2=k/8*6.28+.2;lantern(g,Math.cos(a2)*1.55,2.35+RND()*.5,Math.sin(a2)*1.55,1.05)}
 var fu=box(g,.78,.78,.07,M(0xffffff,{map:fuTex}),.95,1.55,.95);fu.rotation.z=Math.PI/4;fu.rotation.y=.6;
 giftBox(g,-1.15,0,.75,.62,.3);giftBox(g,-.55,0,1.15,.5,-.2);giftBox(g,-1.0,.5,.85,.45,.7);
 giftBox(g,.35,0,1.35,.55,.1);giftBox(g,1.35,0,-.5,.5,.9);
 return g;
}
function lion(){
 var g=new THREE.Group();
 var body=sph(g,.62,MAT.lionRed,0,.72,-.35,1);body.scale.set(.95,.9,1.35);
 for(var i=0;i<5;i++){var t=add(g,new THREE.TorusGeometry(.5-i*.03,.1,8,20),i%2?MAT.lionWhite:MAT.gold,0,.78,-.75+i*.34);t.rotation.x=.25}
 [[-.34,.32],[.34,.32],[-.36,-.85],[.36,-.85]].forEach(function(c){
   cyl(g,.17,.19,.62,MAT.lionRed,c[0],.31,c[1],12);
   cyl(g,.2,.2,.16,MAT.lionWhite,c[0],.1,c[1],12);
 });
 var head=new THREE.Group();head.position.set(0,1.42,.62);g.add(head);
 sph(head,.56,MAT.lionWhite,0,0,0,1);
 sph(head,.5,MAT.lionRed,0,.22,-.14,.85);
 sph(head,.3,MAT.lionWhite,0,-.2,.34,.75);
 sph(head,.13,MAT.lionRed,0,-.02,.55,.8);
 box(head,.42,.16,.2,M(0x7d1424),0,-.38,.38);
 for(var t2=0;t2<5;t2++)box(head,.07,.12,.05,MAT.lionWhite,-.16+t2*.08,-.33,.49);
 [-1,1].forEach(function(sx){
   sph(head,.17,MAT.lionWhite,sx*.27,.24,.42,1);
   sph(head,.1,MAT.gold,sx*.27,.24,.54,1);
   sph(head,.055,MAT.black,sx*.27,.24,.62,1);
   sph(head,.16,MAT.lionRed,sx*.5,.42,-.05,1);
   sph(head,.09,MAT.lionWhite,sx*.5,.42,.1,1);
 });
 sph(head,.14,MAT.gold,0,.58,.18,1);cone(head,.1,.3,MAT.gold,0,.78,.1,10);
 sph(head,.1,M(0x1e8c6e),0,.44,.5,1);
 for(var f=0;f<12;f++){var a=f/12*6.28;sph(head,.11,f%2?MAT.lionWhite:MAT.lionRed,Math.cos(a)*.52,Math.sin(a)*.5,-.12,1)}
 return g;
}

/* ---------- single items (studio) ---------- */
function giftStack(){var g=new THREE.Group();
 giftBox(g,-.55,0,.2,.72,.3);giftBox(g,.35,0,.55,.58,-.2);giftBox(g,-.25,.56,.3,.5,.7);giftBox(g,.75,0,-.35,.5,.9);giftBox(g,-.9,0,-.45,.48,-.5);
 return g}
function lanternItem(){var g=new THREE.Group();lantern(g,0,0,0,1.6);return g}
function bannerItem(){var g=new THREE.Group();banner(g,0,0,0,0);return g}
function roofItem(){var g=new THREE.Group();cnRoof(g,3.4,2.6,.95,0,0,0,0);return g}
function fenceItem(){var g=new THREE.Group();fence(g,-1.7,0,1.7,0);return g}
function makeBase(){
 var g=new THREE.Group();
 var w=9.2,h=6.1,r=2.4,s=new THREE.Shape();
 s.moveTo(-w+r,-h);s.lineTo(w-r,-h);s.quadraticCurveTo(w,-h,w,-h+r);s.lineTo(w,h-r);s.quadraticCurveTo(w,h,w-r,h);s.lineTo(-w+r,h);s.quadraticCurveTo(-w,h,-w,h-r);s.lineTo(-w,-h+r);s.quadraticCurveTo(-w,-h,-w+r,-h);
 /* 挤出带 bevel,实际厚度比 depth 多 2×bevelThickness:石板顶面 -0.02、雪面顶面 0,
    这样雪层盖在石板上、地面落在 y=0,小河/石板路/广场与所有摆件都站在地面上 */
 var stoneGeo=new THREE.ExtrudeGeometry(s,{depth:1.0,bevelEnabled:true,bevelSize:.14,bevelThickness:.14});
 var stone=new THREE.Mesh(stoneGeo,MAT.stone);stone.rotation.x=-Math.PI/2;stone.position.y=-1.16;stone.receiveShadow=true;g.add(stone);
 var snowGeo=new THREE.ExtrudeGeometry(s,{depth:.3,bevelEnabled:true,bevelSize:.12,bevelThickness:.12});
 var snow=new THREE.Mesh(snowGeo,MAT.snow);snow.rotation.x=-Math.PI/2;snow.position.y=-.414;snow.scale.set(.99,1,.985);snow.receiveShadow=true;g.add(snow);
 var plaza=cyl(g,3.05,3.2,.22,MAT.slab,0,.1,.35,36);plaza.castShadow=false;
 cyl(g,2.15,2.3,.2,MAT.slab,0,.28,.35,36).castShadow=false;
 var river=box(g,4.6,.07,2.5,MAT.water,5.6,.04,3.1,-.32);river.castShadow=false;
 box(g,3.4,.05,1.5,MAT.slab,-3.4,.03,2.6,.5).castShadow=false;
 /* 河道判定:把点转到河面局部坐标,落在河宽/河长内就跳过(雪丘和石头都不许落进水里) */
 function inRiver(x,z){var dx=x-5.6,dz=z-3.1,lx=dx*Math.cos(.32)+dz*Math.sin(.32),lz=-dx*Math.sin(.32)+dz*Math.cos(.32);return Math.abs(lx)<2.42&&Math.abs(lz)<1.38}
 for(var i=0;i<26;i++){var a=RND()*6.28,rr=3.6+RND()*4.6;
   var sx=Math.cos(a)*rr,sz=Math.sin(a)*rr*.62;
   if(Math.abs(sx)<8.6&&Math.abs(sz)<5.5&&!inRiver(sx,sz)&&(sx*sx+(sz-.35)*(sz-.35))>3.2*3.2)sph(g,.22+RND()*.4,MAT.snow,sx,.02,sz,.45)}
 for(var j=0;j<12;j++){var rx=-8+RND()*16,rz=3.8+RND()*1.4;
   if(inRiver(rx,rz))continue;
   var rock=add(g,new THREE.DodecahedronGeometry(.22+RND()*.25),MAT.stone,rx,.12,rz,RND(),RND()*3,0);
   sph(g,.2,MAT.snow,rx,.32,rz,.5)}
 return g;
}
function makeMoon(){
 var g=new THREE.Group();
 var moonM=sph(g,1.9,new THREE.MeshBasicMaterial({color:0xfff3d0}),17,13.5,-30);moonM.castShadow=false;
 var glow=sph(g,3.1,new THREE.MeshBasicMaterial({color:0xffe9b0,transparent:true,opacity:.16}),17,13.5,-30.5);glow.castShadow=false;
 return g;
}
function makeStars(){
 var n=420,pos=new Float32Array(n*3);
 for(var j=0;j<n;j++){pos[j*3]=(RND()-.5)*90;pos[j*3+1]=6+RND()*26;pos[j*3+2]=-34+RND()*10}
 var sg=new THREE.BufferGeometry();sg.setAttribute("position",new THREE.BufferAttribute(pos,3));
 return new THREE.Points(sg,new THREE.PointsMaterial({color:0xfff6dd,size:.15,transparent:true,opacity:.9}));
}

/* ---------- assemble whole town (main scene) ---------- */
/* 小镇场景灯笼点光预算:每 every 盏取 1 盏挂点光,总数不超过 max */
var TOWN_LIGHT={every:2,max:14};
function buildTown(scene){
 var world=new THREE.Group();scene.add(world);
 var risers=[];
 LANTERN_LIGHT.every=TOWN_LIGHT.every;LANTERN_LIGHT.max=TOWN_LIGHT.max;LANTERN_LIGHT.n=0;LANTERN_LIGHT.used=0;
 function place(obj,x,z,ry,delay,scale){obj.position.set(x,-2.6,z);obj.rotation.y=ry||0;if(scale)obj.scale.setScalar(scale);obj.userData.anim=true;obj.userData.riser=true;world.add(obj);risers.push({o:obj,y:0,d:delay||0});return obj}
 function deco(obj,x,z,ry,scale){obj.position.set(x,0,z);obj.rotation.y=ry||0;if(scale)obj.scale.setScalar(scale);world.add(obj);return obj}
 world.add(baseFine());
 /* 后排:两层楼阁(左) · 牌坊(中) · 单层小楼(右) */
 place(buildingDetailed(),-5.5,-2.6,.30,.15,1.02);
 place(paifangFine(),2.0,-4.3,0,.4,.85);
 place(buildingSingle(),6.3,-2.2,-.42,.55,.95);
 /* 前排:小吃摊亭(左) · 梅花树(中心广场) · 舞狮(中右) · 石拱桥(右,横跨小河) */
 place(stallFine(),-4.8,1.6,.55,.7,1);
 place(plumFine(),0,.35,0,.3,1.12);
 place(lionFine(),2.9,2.7,-.42,1.0,1);   /* 面向 +z 略偏广场:主场景相机在 +z 侧,原来 .92 朝向 +x 正对小河 */
 place(bridgeFine(),5.45,2.95,1.2496,.85,.8);
 (function extras(){
  /* 松树:四角与后侧 */
  world.add(pineFine(-8.8,.9,1.1));world.add(pineFine(-7.9,3.9,.8));world.add(pineFine(8.8,1.2,1.1));world.add(pineFine(7.5,-4.8,.8));world.add(pineFine(-2.4,-5.0,.75));world.add(pineFine(5.6,-5.2,.7));
  /* 宫灯 */
  world.add(palaceLampFine(-2.9,3.3,1));world.add(palaceLampFine(3.2,-2.5,.9));world.add(palaceLampFine(-8.4,-4.9,.9));world.add(palaceLampFine(-6.0,5.0,1));
  /* 前沿木栅栏 */
  var g=new THREE.Group();world.add(g);
  fenceFine(g,-6.9,3.7,-3.1,4.25);fenceFine(g,-3.1,4.25,.4,4.85);fenceFine(g,.4,4.85,3.2,4.45);
  /* 竖幅立架 */
  deco(bannerFine(),-1.2,5.05,.1,1);deco(bannerFine(),2.7,5.1,-.15,1);
  /* 礼盒:一堆在广场右侧,两只散放在摊亭前 */
  deco(giftStackFine(),4.2,0,.35,.9);
  var gg=new THREE.Group();world.add(gg);
  giftFine(gg,-2.2,.215,1.2,.5,.3,MAT.red);giftFine(gg,-1.55,.215,2.2,.4,-.4,M(0x274b8f,{roughness:.6}));
 })();
 /* 合并静态几何:每个升起物各自合(保留升起动画),底座与装饰件单独合 */
 world.children.forEach(function(c){mergeStaticIn(c);});
 /* 月亮: sprite 化(远处平板月面 + 双层光晕), 视角转到背面不再穿帮 */
 scene.add((function(){
   var g=new THREE.Group();
   var mc=document.createElement('canvas');mc.width=mc.height=256;var mx2=mc.getContext('2d');
   /* 圆形月面:arc 径向渐变+边缘透明渐隐(原来 fillRect 方形填充,月亮是一块方片) */
   var mg=mx2.createRadialGradient(112,104,4,128,128,120);
   mg.addColorStop(0,'#f7f4ea');mg.addColorStop(.5,'#efe9d6');mg.addColorStop(.78,'#ddd4b8');
   mg.addColorStop(.9,'rgba(206,197,168,.5)');mg.addColorStop(1,'rgba(184,174,144,0)');
   mx2.fillStyle=mg;mx2.beginPath();mx2.arc(128,128,120,0,6.283);mx2.fill();
   mx2.fillStyle='rgba(150,142,116,.4)';
   [[92,96,22],[148,140,17],[122,168,13],[164,96,10],[86,150,9]].forEach(function(d){
     mx2.beginPath();mx2.arc(d[0],d[1],d[2],0,6.283);mx2.fill();});
   mx2.fillStyle='rgba(130,120,96,.3)';
   [[110,120,9],[152,110,7]].forEach(function(d){mx2.beginPath();mx2.arc(d[0],d[1],d[2],0,6.283);mx2.fill();});
   var mt=new THREE.CanvasTexture(mc);mt.colorSpace=THREE.SRGBColorSpace;
   var ms=new THREE.Sprite(new THREE.SpriteMaterial({map:mt,transparent:true,depthWrite:false,fog:false}));
   ms.position.set(17,13.5,-30);ms.scale.setScalar(5.2);g.add(ms);
   [[7.2,.55],[11,.32]].forEach(function(t2){
     var sp=new THREE.Sprite(new THREE.SpriteMaterial({map:haloTex,transparent:true,opacity:t2[1],depthWrite:false,fog:false,blending:THREE.AdditiveBlending}));
     sp.scale.setScalar(t2[0]);sp.position.set(17,13.5,-30.8);g.add(sp);});
   return g;
 })());
 scene.add(makeStars());
 return {world:world,risers:risers};
}


function roofNice(p,w,d,h,x,y,z){var g=cnRoof(p,w,d,h,x,y,z,0);
 for(var i=-4;i<=4;i++){var t=i/4;box(g,.07,.05,d*.92,DMAT.tileDark,t*w*.42,h*(1-.55*t*t)+.06,0).rotation.z=-t*.7;}
 [-1,1].forEach(function(sz){for(var i=0;i<Math.round(w/.28);i++){var px=-w/2+.2+i*.28;cyl(g,.07,.07,.05,DMAT.wadang,px,.02,sz*(d/2+.02),12,Math.PI/2);}});
 return g;}
function paifangFine(){var g=new THREE.Group();
 [-1.7,-.58,.58,1.7].forEach(function(x){
  box(g,.52,.22,.52,DMAT.stoneLight,x,.11,0);cyl(g,.2,.24,.22,DMAT.stoneLight,x,.33,0,14);
  cyl(g,.13,.15,2.7,DMAT.lacquer,x,1.75,0,16);
  cyl(g,.17,.17,.1,DMAT.goldD,x,.55,0,16);cyl(g,.17,.17,.1,DMAT.goldD,x,2.95,0,16);
  box(g,.34,.18,.34,DMAT.woodDark2,x,3.12,0);});
 box(g,4.35,.3,.36,DMAT.deepRed,0,2.72,0);box(g,4.35,.09,.42,DMAT.goldD,0,2.9,0);
 box(g,3.15,.26,.32,DMAT.deepRed,0,3.38,0);
 [-1.14,0,1.14].forEach(function(x){box(g,.16,.42,.2,DMAT.woodDark2,x,3.05,0);});
 box(g,1.55,.55,.1,M(0xffffff,{map:fuTex}),0,3.02,.22);
 box(g,1.65,.65,.05,DMAT.goldD,0,3.02,.16);
 cnRoofParam(g,4.9,1.2,.72,0,3.58,0,4.35,1.0,'single');
 cnRoofParam(g,1.75,1.05,.5,-1.85,2.95,0,1.2,.75,'single');cnRoofParam(g,1.75,1.05,.5,1.85,2.95,0,1.2,.75,'single');
 [-1.7,-.58,.58,1.7].forEach(function(x){lanternDetailed(g,x,2.45,.45,.62,x);});
 bannerDetailed(g,-.58,1.5,.32,0);bannerDetailed(g,.58,1.5,.32,0);
 /* 明间横梁下鞭炮挂点(spring 页挂串) */
 [[-1.7,2.52,.22],[1.7,2.52,.22]].forEach(function(cp){
  var _cp=new THREE.Object3D();_cp.name='crackerPoint';_cp.position.set(cp[0],cp[1],cp[2]);g.add(_cp);});
 return g;}

function stallFine(){var g=new THREE.Group();
 box(g,2.6,.16,1.6,DMAT.stoneLight,0,.08,0);box(g,2.75,.08,1.75,DMAT.snowD,0,.18,0);
 [[-1.1,-.6],[1.1,-.6],[-1.1,.6],[1.1,.6]].forEach(function(c){
  cyl(g,.13,.15,.18,DMAT.stoneLight,c[0],.28,c[1],12);
  cyl(g,.07,.08,1.55,DMAT.lacquer,c[0],1.05,c[1],12);});
 box(g,2.35,.12,.12,DMAT.woodDark2,0,1.82,.6);box(g,2.35,.12,.12,DMAT.woodDark2,0,1.82,-.6);
 cnRoofParam(g,3.15,2.15,.72,0,1.9,0,2.35,1.2,'open');
 box(g,2.3,.55,1.05,DMAT.woodWarm,0,.62,.05);box(g,2.45,.08,1.2,DMAT.woodDark2,0,.93,.05);
 [-.75,0,.75].forEach(function(x){box(g,.6,.38,.04,DMAT.deepRed,x,.62,.6);sph(g,.04,DMAT.goldD,x,.62,.64);});
 for(var i=0;i<9;i++){var x=-.95+i*.24;
  cyl(g,.09,.07,.1,DMAT.stoneLight,x,1.02,.32,10);
  sph(g,.1,[MAT.lantern,MAT.gold,MAT.blossom2][i%3],x,1.12,.32,.75);}
 for(var j=0;j<5;j++){var bx=-.85+j*.42;cyl(g,.035,.035,.5,DMAT.woodDark2,bx,1.2,-.3,6);
  sph(g,.09,MAT.blossom2,bx,1.48,-.3,.9);}
 box(g,.7,.45,.06,M(0xffffff,{map:fuTex}),0,1.45,.68);
 for(var k=0;k<4;k++)lanternDetailed(g,-.95+k*.63,1.62,.88,.5,k*1.3);
 bannerDetailed(g,-1.42,1.05,.55,0);
 var _sp2=new THREE.Object3D();_sp2.name='steamPoint';_sp2.position.set(.5,1.22,.3);g.add(_sp2);
 /* 前檐角鞭炮挂点(spring 页挂串) */
 var _cp2=new THREE.Object3D();_cp2.name='crackerPoint';_cp2.position.set(1.26,1.66,.48);g.add(_cp2);
 return g;}

function bridgeFine(){var g=new THREE.Group();
 /* 尺寸(局部单位,摆进小镇时缩放 .8):半跨 L、桥面端高 YE、拱顶 YP、桥身底面 YB(压到地面以下)、
    拱洞椭圆半宽 AW / 矢高 AH。洞宽 2*AW*.8=2.48 ≈ 河道宽 2.5,拱洞正好跨满整条河。 */
 var L=2.6,YE=.35,YP=1.8,YB=-.62,AW=1.55,AH=1.22,DEP=1.42;
 function dy(x){return YE+(YP-YE)*Math.cos(x/L*Math.PI/2)}
 function dyd(x){return -(YP-YE)*Math.sin(x/L*Math.PI/2)*(Math.PI/2)/L}
 /* 桥身:侧墙 + 拱洞。原来底部轮廓用二次曲线向上兜起,和拱洞相交产生破面,
    这里底面直接压平到 YB,埋在雪地与水面以下,拱脚是实的 */
 var sh=new THREE.Shape();
 sh.moveTo(-L,YB);sh.lineTo(-L,dy(-L));
 for(var i=1;i<=24;i++){var sx=-L+2*L*i/24;sh.lineTo(sx,dy(sx));}
 sh.lineTo(L,YB);sh.closePath();
 var hole=new THREE.Path();
 hole.moveTo(-AW,YB);hole.lineTo(-AW,0);
 hole.absellipse(0,0,AW,AH,Math.PI,0,true);
 hole.lineTo(AW,YB);hole.closePath();sh.holes.push(hole);
 var geo=new THREE.ExtrudeGeometry(sh,{depth:DEP,bevelEnabled:true,bevelSize:.03,bevelThickness:.03,curveSegments:24});
 geo.translate(0,0,-DEP/2);
 add(g,geo,DMAT.stoneLight,0,0,0);
 /* 拱腹内壁:椭圆半筒,拱洞里不再是挤出体的黑洞 */
 var vault=new THREE.CylinderGeometry(1,1,DEP-.02,28,1,true,Math.PI/2,Math.PI);
 vault.rotateX(Math.PI/2);vault.scale(AW*.985,AH*.985,1);
 var vm=add(g,vault,DMAT.vault,0,0,0);vm.castShadow=false;vm.receiveShadow=true;
 /* 拱腹横向石肋:沿洞深四道半环,给拱洞一个进深 */
 [-.46,-.15,.15,.46].forEach(function(z){
  var rib=new THREE.TorusGeometry(1,.026,8,26,Math.PI);rib.scale(AW*.94,AH*.94,1);
  var rm=add(g,rib,DMAT.vault,0,0,z);rm.castShadow=false;});
 /* 拱券石:两侧桥脸各 15 块楔形石,沿椭圆法线排布;顶部龙门石 + 雪帽 */
 var NZ=DEP/2+.03;
 for(var k=0;k<15;k++){
  var t=Math.PI*(k+.5)/15,px=AW*Math.cos(t),py=AH*Math.sin(t);
  var nx=Math.cos(t)/AW,ny=Math.sin(t)/AH,nl=Math.sqrt(nx*nx+ny*ny);nx/=nl;ny/=nl;
  var t2=Math.PI*(k+1.5)/15,qx=AW*Math.cos(t2),qy=AH*Math.sin(t2);
  var w=Math.min(.42,Math.hypot(qx-px,qy-py)*.92);
  [-1,1].forEach(function(sz){
   var v=box(g,w,.24,.08,DMAT.stoneLight,px+nx*.115,py+ny*.115,sz*NZ);
   v.rotation.z=Math.atan2(ny,nx)-Math.PI/2;});}
 [-1,1].forEach(function(sz){
  box(g,.28,.38,.1,DMAT.stoneLight,0,AH+.11,sz*(NZ+.02));
  box(g,.17,.055,.11,DMAT.snowD,0,AH+.315,sz*(NZ+.02));});
 /* 桥面石板:沿起拱曲线铺 22 段,略宽出桥身;隔三段压一条雪 */
 var N=22;
 for(var d=0;d<N;d++){
  var cx0=-L+2*L*(d+.5)/N,dxs=2*L/N,cy0=dy(cx0)+.02,ang=Math.atan(dyd(cx0));
  var pt=box(g,dxs*1.04,.09,DEP+.1,DMAT.stoneLight,cx0,cy0,0);pt.rotation.z=ang;
  if(d%3===1){var sn=box(g,dxs*.86,.045,1.26,DMAT.snowD,cx0,cy0+.065,0);sn.rotation.z=ang;}}
 /* 两端踏步:每端三级,底部埋到 YB,不悬空 */
 [-1,1].forEach(function(sx){for(var i=0;i<3;i++){
  var top=.28-i*.09,xc=sx*(L+.18+i*.36);
  box(g,.36,top-YB,1.66,DMAT.stoneLight,xc,(top+YB)/2,0);
  box(g,.38,.045,1.70,DMAT.snowD,xc,top+.02,0);}});
 /* 抱鼓石:栏杆四角端头的石鼓 + 鼓座 + 雪帽 */
 [-1,1].forEach(function(sx){[-.64,.64].forEach(function(z){
  var bx=sx*(L-.08),by=dy(L)+.05;
  box(g,.36,.24,.28,DMAT.stoneLight,bx,by+.12,z);
  cyl(g,.185,.185,.16,DMAT.stoneLight,bx,by+.4,z,20,0,Math.PI/2);
  sph(g,.085,MAT.snow,bx,by+.58,z,.5);});});
 /* 栏杆:11 根望柱(莲苞柱头带雪顶) + 上下两道横栏(上栏压雪) */
 var nP=10;
 for(var q=0;q<=nP;q++){
  var px0=-2.3+q*.46;
  [-.64,.64].forEach(function(z){
   var by=dy(px0)+.05;
   cyl(g,.065,.09,.6,DMAT.stoneLight,px0,by+.3,z,16);
   cone(g,.085,.19,DMAT.stoneLight,px0,by+.6+.095,z,14);
   sph(g,.078,DMAT.stoneLight,px0,by+.6+.2,z,1);
   sph(g,.062,MAT.snow,px0,by+.6+.27,z,.55);});}
 [.52,.27].forEach(function(hh){
  for(var q2=0;q2<nP;q2++){
   var x1=-2.3+q2*.46,x2=x1+.46;
   var y1=dy(x1)+.05+hh,y2=dy(x2)+.05+hh,ln=Math.hypot(x2-x1,y2-y1),ra=Math.atan2(y2-y1,x2-x1);
   [-.64,.64].forEach(function(z){
    var r=box(g,ln*1.03,.085,.09,DMAT.stoneLight,(x1+x2)/2,(y1+y2)/2,z);r.rotation.z=ra;
    if(hh>.4){var s3=box(g,ln*.92,.035,.1,DMAT.snowD,(x1+x2)/2,(y1+y2)/2+.055,z);s3.rotation.z=ra;}});}});
 return g;}

function roofFine(){var g=new THREE.Group();
 cnRoofParam(g,3.6,2.8,1.0,0,.55,0,3.2,2.4,'single');
 box(g,3.2,.14,2.4,DMAT.woodDark2,0,.42,0);
 for(var i=0;i<11;i++){var x=-1.5+i*.3;
  box(g,.07,.07,2.55,DMAT.woodWarm,x,.32,0);}
 [-1,1].forEach(function(sz){for(var i=0;i<7;i++)lanternDetailed(g,-1.35+i*.45,.18,sz*1.35,.42,i);});
 return g;}

/* 合并若干 BufferGeometry(只支持带 index 的) */
function mergeGeos(list){
 var pos=[],nor=[],uv=[],col=[],idx=[],off=0;
 list.forEach(function(g){
  var p=g.attributes.position,n=g.attributes.normal,u=g.attributes.uv,ix=g.index,c=g.userData.vc||[1,1,1];
  for(var i=0;i<p.count;i++){pos.push(p.getX(i),p.getY(i),p.getZ(i));nor.push(n.getX(i),n.getY(i),n.getZ(i));
   uv.push(u?u.getX(i):0,u?u.getY(i):0);col.push(c[0],c[1],c[2]);}
  if(ix)for(var j=0;j<ix.count;j++)idx.push(ix.getX(j)+off);
  off+=p.count;
 });
 var out=new THREE.BufferGeometry();
 out.setAttribute("position",new THREE.Float32BufferAttribute(pos,3));
 out.setAttribute("normal",new THREE.Float32BufferAttribute(nor,3));
 out.setAttribute("uv",new THREE.Float32BufferAttribute(uv,2));
 out.setAttribute("color",new THREE.Float32BufferAttribute(col,3));
 out.setIndex(idx);return out;
}
/* 静态几何合并:同材质同阴影标记的网格合成一个,draw call 从上千降到几十。
   只保留 position/normal/uv,其余属性丢弃;无 index 的几何补一个顺序 index。 */
function mergeStaticGeos(list){
 var pos=[],nor=[],uv=[],idx=[],off=0;
 list.forEach(function(g){
  var p=g.attributes.position,n=g.attributes.normal,u=g.attributes.uv;
  for(var i=0;i<p.count;i++){
   pos.push(p.getX(i),p.getY(i),p.getZ(i));
   if(n)nor.push(n.getX(i),n.getY(i),n.getZ(i));else nor.push(0,1,0);
   if(u)uv.push(u.getX(i),u.getY(i));else uv.push(0,0);}
  if(g.index){for(var j=0;j<g.index.count;j++)idx.push(g.index.getX(j)+off);}
  else{for(var j2=0;j2<p.count;j2++)idx.push(j2+off);}
  off+=p.count;});
 var out=new THREE.BufferGeometry();
 out.setAttribute("position",new THREE.Float32BufferAttribute(pos,3));
 out.setAttribute("normal",new THREE.Float32BufferAttribute(nor,3));
 out.setAttribute("uv",new THREE.Float32BufferAttribute(uv,2));
 out.setIndex(idx);return out;
}
/* 在 root 子树内合并静态网格;灯笼等带 userData.anim 的子树不动 */
function mergeStaticIn(root){
 root.updateMatrixWorld(true);
 var inv=new THREE.Matrix4().copy(root.matrixWorld).invert(),groups={},mm=new THREE.Matrix4();
 (function walk(o,anim){
  var a=anim||(o.userData.anim&&!o.userData.riser);
  if(o.isMesh&&!o.isInstancedMesh&&!a){
   var key=o.material.uuid+"|"+(o.castShadow?1:0)+(o.receiveShadow?1:0);
   (groups[key]=groups[key]||[]).push(o);}
  for(var i=0;i<o.children.length;i++)walk(o.children[i],a);})(root,false);
 Object.keys(groups).forEach(function(k){
  var arr=groups[k];if(arr.length<2)return;
  var geos=arr.map(function(m){var g=m.geometry.clone();g.applyMatrix4(mm.multiplyMatrices(inv,m.matrixWorld));return g;});
  var mesh=new THREE.Mesh(mergeStaticGeos(geos),arr[0].material);
  mesh.castShadow=arr[0].castShadow;mesh.receiveShadow=arr[0].receiveShadow;
  root.add(mesh);
  arr.forEach(function(m){if(m.parent)m.parent.remove(m);});});
}
/* 五瓣梅花:五片压扁的花瓣绕花心,花瓣与花蕊用顶点色区分(一个几何体、一个 draw call) */
var _plumGeo=null;
function plumFlowerGeo(){
 if(_plumGeo)return _plumGeo;
 var parts=[];
 for(var i=0;i<5;i++){
  var g=new THREE.SphereGeometry(.5,5,3);
  g.scale(.36,.13,.5);g.translate(0,0,.4);g.rotateY(i/5*6.283);
  g.userData.vc=[.74,.1,.19];parts.push(g);
 }
 var c=new THREE.SphereGeometry(.17,6,4);c.scale(1,.75,1);c.userData.vc=[1,.86,.36];parts.push(c);
 _plumGeo=mergeGeos(parts);return _plumGeo;
}
/* 锥形枝干:比 beamBetween 的方截面更适合做树干 */
function limb(p,a,b,r0,r1,mat,seg){
 var dir=new THREE.Vector3().subVectors(b,a),len=dir.length();
 var m=add(p,new THREE.CylinderGeometry(r1,r0,len,seg||12),mat,(a.x+b.x)/2,(a.y+b.y)/2,(a.z+b.z)/2);
 m.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),dir.normalize());return m;
}
function plumFine(){var g=new THREE.Group();
 cyl(g,.55,.75,.25,DMAT.stoneLight,0,.12,0,24);cyl(g,.48,.6,.12,DMAT.snowD,0,.28,0,24);
 function V(x,y,z){return new THREE.Vector3(x,y,z)}
 /* 主干:三段微曲、逐段收细(原 tr 只有三个值,循环取 tr[i+1] 越界成 undefined,顶段半径 NaN,树干脆成一坨) */
 var tp=[V(0,.22,0),V(.07,.88,.05),V(-.07,1.5,-.04),V(.04,1.98,0)];
 var tr=[.26,.2,.145,.09];
 for(var i=0;i<3;i++)limb(g,tp[i],tp[i+1],tr[i],tr[i+1],MAT.trunk,18);
 /* 主枝:六根从树干不同高度斜出,每根两段并带两根侧枝;枝梢挂灯笼用 */
 var twigs=[],tips=[];
 for(var b=0;b<6;b++){
  var a=b/6*6.28+.32,y0=1.2+(b%3)*.24;
  var out=.92+((b*7)%5)*.075,up=.68+((b*3)%4)*.1;
  var start=V(Math.cos(a)*.07,y0,Math.sin(a)*.07);
  var mid=V(Math.cos(a)*out*.52,y0+up*.5,Math.sin(a)*out*.52);
  var tip=V(Math.cos(a)*out,y0+up*1.12,Math.sin(a)*out);
  limb(g,start,mid,.1,.065,MAT.trunk,12);
  limb(g,mid,tip,.065,.028,MAT.trunk,10);
  twigs.push([start,mid]);twigs.push([mid,tip]);tips.push(tip);
  [-1,1].forEach(function(s){
   var a2=a+s*.6;
   var sub=V(mid.x+Math.cos(a2)*out*.42,mid.y+up*.3,mid.z+Math.sin(a2)*out*.42);
   limb(g,mid,sub,.045,.02,MAT.trunk,8);
   twigs.push([mid,sub]);tips.push(sub);});
 }
 /* 顶梢 */
 var top=V(.04,3.12,0);
 limb(g,tp[3],top,.09,.035,MAT.trunk,10);twigs.push([tp[3],top]);tips.push(top);
 /* 花:沿小枝成簇,只在外半段铺花,留出内侧枝干 */
 var N=980,inst=new THREE.InstancedMesh(plumFlowerGeo(),new THREE.MeshStandardMaterial({vertexColors:true,roughness:.72}),N);
 var m4=new THREE.Matrix4(),q=new THREE.Quaternion(),e=new THREE.Euler(),col=new THREE.Color(),p=new THREE.Vector3();
 for(var f=0;f<N;f++){
  var sgm=twigs[f%twigs.length],t=.42+RND()*.58;
  p.lerpVectors(sgm[0],sgm[1],t);
  var th=RND()*6.28,ph=Math.acos(2*RND()-1),r=.03+RND()*.15;
  p.x+=r*Math.sin(ph)*Math.cos(th);p.y+=r*Math.cos(ph)*.8;p.z+=r*Math.sin(ph)*Math.sin(th);
  e.set(RND()*6.28,RND()*6.28,RND()*6.28);q.setFromEuler(e);
  var sc=.11+RND()*.1;m4.compose(p,q,new THREE.Vector3(sc,sc,sc));inst.setMatrixAt(f,m4);
  var v=.8+RND()*.38;col.setRGB(v,v*(.84+RND()*.2),v*(.88+RND()*.16));inst.setColorAt(f,col);}
 inst.instanceMatrix.needsUpdate=true;if(inst.instanceColor)inst.instanceColor.needsUpdate=true;
 inst.castShadow=true;g.add(inst);
 /* 枝上积雪:只落在外半段、偏上侧 */
 var SN=180,snowI=new THREE.InstancedMesh(new THREE.SphereGeometry(1,6,4),MAT.snow,SN);
 for(var s2=0;s2<SN;s2++){
  var sg=twigs[s2%twigs.length],st=.45+RND()*.55;
  p.lerpVectors(sg[0],sg[1],st);p.y+=.035+RND()*.045;
  var ss=.04+RND()*.045;m4.compose(p,q.identity(),new THREE.Vector3(ss*1.7,ss*.38,ss*1.7));snowI.setMatrixAt(s2,m4);}
 snowI.instanceMatrix.needsUpdate=true;snowI.castShadow=true;g.add(snowI);
 /* 灯笼:挂在六根主枝的外梢(原来是一圈悬空的灯笼,和树没有关系) */
 tips.slice(0,6).forEach(function(tp2,k){
  var drop=.22+((k*13)%4)*.05;
  cyl(g,.012,.012,drop,DMAT.woodDark2,tp2.x,tp2.y-drop/2,tp2.z,6);
  lanternDetailed(g,tp2.x,tp2.y-drop-.04,tp2.z,.6,k);});
 /* 福字牌:立柱 + 斗方(原来直接悬在半空,没有任何支撑);柱脚落在广场石面上 */
 var fx=.94,fz=.52,EY=.345;      /* 广场内圈石面在局部坐标的顶面高度(.38 世界 / 1.12 缩放) */
 cyl(g,.17,.21,.09,DMAT.stoneLight,fx,EY+.045,fz,16);
 cyl(g,.045,.055,.86,DMAT.woodDark2,fx,EY+.09+.43,fz,12);
 var fu=box(g,.62,.62,.07,M(0xffffff,{map:fuTex}),fx,EY+.82,fz+.04);fu.rotation.z=Math.PI/4;fu.rotation.y=.18;
 /* 三只礼盒:摆在广场石面上(原来 y=0,整只盒子陷进广场 0.38,和石环穿模) */
 giftFine(g,-1.2,EY,.8,.62,.3,MAT.red);giftFine(g,-.4,EY,1.35,.5,-.2,M(0x1e6e5a,{roughness:.6}));giftFine(g,1.35,EY,-.5,.52,.9,M(0x274b8f,{roughness:.6}));
 return g;}

function pineFine(x,z,s){var g=new THREE.Group();g.position.set(x||0,0,z||0);g.scale.setScalar(s||1);
 var pineDark=M(0x18402c,{roughness:.9});
 cyl(g,.34,.44,.18,DMAT.stoneLight,0,.09,0,24);
 limb(g,new THREE.Vector3(0,.1,0),new THREE.Vector3(.05,1.0,0),.16,.11,MAT.trunk,16);
 /* 六层塔形冠:每层一圈外倾枝梢 + 主枝盘 + 枝梢雪帽 + 主枝盘上半积雪 */
 var layers=[[1.0,.9,.8],[.88,.85,1.28],[.75,.8,1.74],[.62,.72,2.16],[.48,.66,2.54],[.34,.6,2.9]];
 var up=new THREE.Vector3(),Yv=new THREE.Vector3(0,1,0);
 layers.forEach(function(t,li){
  var mat=li%2?pineDark:MAT.pine;
  var n=12-li;
  for(var i=0;i<n;i++){var a=i/n*6.28+li*.4,px=Math.cos(a)*t[0]*.46,pz=Math.sin(a)*t[0]*.46;
   var c=cone(g,t[0]*.40,t[1],mat,px,t[2],pz,16);
   c.rotation.z=Math.cos(a)*.5;c.rotation.x=-Math.sin(a)*.5;
   /* 雪帽与枝梢共尖、略宽;覆盖率逐枝随机,约两成枝梢不挂雪,避免雪线排成整齐的环 */
   if(RND()<.2)continue;
   up.set(0,1,0).applyQuaternion(c.quaternion);
   var hs=t[1]*(.42+RND()*.3),off=(t[1]-hs)/2;
   var sn=cone(g,t[0]*(.4+RND()*.06),hs,MAT.snow,px+up.x*off,t[2]+up.y*off,pz+up.z*off,16);
   sn.rotation.z=c.rotation.z;sn.rotation.x=c.rotation.x;}
  cone(g,t[0]*.72,t[1]*.95,mat,0,t[2]+.08,0,32);
  cone(g,t[0]*.45,t[1]*.475,MAT.snow,0,t[2]+.08+t[1]*.2375,0,32);
  /* 针叶:沿枝盘外缘插一圈细锥,朝外略朝下,读起来才像松针而不是塑料锥 */
  var nn=16;
  for(var ni=0;ni<nn;ni++){var na=(ni+.5)/nn*6.28+li*.35;
   var nd=cone(g,.026,.2+((ni*7)%3)*.03,mat,Math.cos(na)*t[0]*.8,t[2]-t[1]*.32,Math.sin(na)*t[0]*.8,5);
   nd.quaternion.setFromUnitVectors(Yv,new THREE.Vector3(Math.cos(na)*.85,-.42,Math.sin(na)*.85).normalize());}});
 sph(g,.11,MAT.snow,0,3.28,0,.6);
 /* 挂饰:挂在各层枝梢外缘 */
 var orn=0;
 layers.forEach(function(t,li){
  var n=6-li;
  for(var i=0;i<n;i++){var a=(i+.5*li)/n*6.28+.3;
   sph(g,.055,(orn++)%3?MAT.lantern:MAT.gold,Math.cos(a)*t[0]*.93,t[2]-.07,Math.sin(a)*t[0]*.93);}});
 return g;}

function lionFine(){var g=new THREE.Group();
 var red=MAT.lionRed,gold=MAT.gold,white=MAT.lionWhite;
 var fur=M(0xfff4e4,{roughness:.95});
 var mouthIn=M(0x3d0a12,{roughness:.9}),irisM=M(0x9c5a1c,{roughness:.3}),pink=M(0xf08a8a,{roughness:.7});
 var mirrorM=M(0xe6edf5,{roughness:.06,metalness:.96});
 var m4=new THREE.Matrix4(),q=new THREE.Quaternion(),v=new THREE.Vector3(),col=new THREE.Color();
 var Y=new THREE.Vector3(0,1,0);
 var S=[];   /* 鳞片实例变换 */
 function pushS(p,n,sx,sy,sz,tint){q.setFromUnitVectors(Y,n);S.push({p:p.clone(),q:q.clone(),s:new THREE.Vector3(sx,sy,sz),t:tint})}
 /* 椭球助手:在 p 处放一个按 (sx,sy,sz) 压扁的球;rz/rx 为绕 z/x 轴的倾角 */
 function ebl(mat,x,y,z,r,sx,sy,sz,rz,rx,parent){var m=add(parent||g,new THREE.SphereGeometry(r,16,11),mat,x,y,z);m.scale.set(sx||1,sy||1,sz||1);if(rz)m.rotation.z=rz;if(rx)m.rotation.x=rx;return m}

 /* ---------- 躯干:红底,背部一排排鳞片(只留红鳞,去掉原来满身白点) ---------- */
 var BC={x:0,y:.78,z:-.42,rx:.62,ry:.533,rz:.88};
 ebl(red,BC.x,BC.y,BC.z,.62,1,.86,1.42);
 var rowsZ=[.16,-.12,-.4,-.68,-.96];
 rowsZ.forEach(function(z,r){
  var dz=(z+.42)/BC.rz,s=Math.sqrt(Math.max(.05,1-dz*dz));
  for(var i=0;i<5;i++){
   var a=-1.08+i*.54+(r%2?.27:0);if(Math.abs(a)>1.34)continue;
   var nx=Math.sin(a),ny=Math.cos(a);
   v.set(nx/BC.rx,ny/BC.ry,dz/BC.rz).normalize();
   pushS(new THREE.Vector3(s*BC.rx*nx+v.x*.035,BC.y+s*BC.ry*ny+v.y*.035,z),v,.17,.055,.27,.88+.16*((i*3+r*5)%4)/3);
  }});
 /* 身侧金线:鳞片下缘一列金珠,给红身一道收边 */
 rowsZ.forEach(function(z,r){
  var dz=(z+.42)/BC.rz,s=Math.sqrt(Math.max(.05,1-dz*dz));
  [-1,1].forEach(function(sx){var a=sx*1.3;
   sph(g,.042,gold,s*BC.rx*Math.sin(a),BC.y+s*BC.ry*Math.cos(a),z,1);});});

 /* ---------- 四条腿:红腿 + 白毛裤口 + 金脚环 + 红爪白趾 ---------- */
 [[-.33,.3],[.33,.3],[-.36,-.98],[.36,-.98]].forEach(function(c){
  var x=c[0],z=c[1];
  cyl(g,.16,.19,.56,red,x,.28,z,16);
  ebl(fur,x,.4,z,.235,1.04,.42,1.04);                    /* 白毛裤口 */
  add(g,new THREE.TorusGeometry(.195,.022,8,20),gold,x,.225,z,Math.PI/2);   /* 金脚环 */
  ebl(red,x,.085,z+.05,.2,1,.55,1.15);                   /* 爪 */
  [-.1,0,.1].forEach(function(tx){sph(g,.052,fur,x+tx,.062,z+.24-Math.abs(tx)*.25,1);});   /* 三颗白趾 */
 });

 /* ---------- 臀后白毛围边 + 尾(上扬的红白毛簇) ---------- */
 for(var k=-2;k<=2;k++){
  var aa=k*.36,sx2=.62*Math.sin(aa)*.62,sy2=.78+Math.cos(aa)*.533*.62;
  ebl(fur,sx2,sy2,-1.14,.145,.95,1.0,.75);
 }
 ebl(red,0,1.1,-1.2,.15,.95,.9,.9);
 [[0,1.26,-1.24,.2,-.22,white,1.5],[-.13,1.22,-1.3,.15,-.55,white,1.35],[.13,1.22,-1.3,.15,.55,white,1.35],[-.07,1.38,-1.32,.15,-.28,red,1.6],[.07,1.38,-1.32,.15,.28,red,1.6],[0,1.46,-1.34,.12,-.12,white,1.7]]
  .forEach(function(t){ebl(t[5]===red?red:fur,t[0],t[1],t[2],t[3],.85,t[6],.8,t[4]);});

 /* ---------- 狮头 ---------- */
 var hd=new THREE.Group();hd.position.set(0,1.46,.5);g.add(hd);
 ebl(red,0,0,0,.66,1.05,.95,1,0,0,hd);
 /* 独角 + 旋纹 */
 cone(hd,.13,.46,gold,0,.86,.02,18);
 [[.105,.72],[.085,.82],[.06,.93]].forEach(function(t){
  var ring=add(hd,new THREE.TorusGeometry(t[0],.02,8,20),gold,0,t[1],.02,Math.PI/2);ring.castShadow=false;});
 /* 角根两侧白绒 */
 [-1,1].forEach(function(sx){ebl(fur,sx*.22,.64,.08,.105,.95,.9,.85,0,0,hd);});
 /* 额头镜 + 金框 */
 ebl(mirrorM,0,.49,.4,.12,1,1,.6,0,0,hd);
 add(hd,new THREE.TorusGeometry(.15,.028,8,24),gold,0,.49,.4);
 /* 耳:红外粉内 */
 [-1,1].forEach(function(sx){
  var ear=ebl(red,sx*.55,.43,-.08,.18,1,.92,.38,0,sx*-.3,hd);
  ebl(pink,sx*.55,.43,-.03,.105,1,.85,.3,0,sx*-.3,hd);
  /* 耳根一撮白毛 */
  ebl(fur,sx*.46,.5,.06,.09,.9,.9,.8,0,0,hd);
 });
 /* 眼:大眼白 + 琥珀虹膜 + 黑瞳 + 高光 + 金眼圈 */
 [-1,1].forEach(function(sx){
  var ex=sx*.27,ey=.14;
  ebl(white,ex,ey,.47,.2,1,1,.78,0,0,hd);
  ebl(irisM,ex,ey,.565,.125,1,1,.55,0,0,hd);
  ebl(MAT.black,ex,ey,.605,.066,1,1,.5,0,0,hd);
  var hl=ebl(white,ex+.045,ey+.055,.628,.032,1,1,.4,0,0,hd);hl.castShadow=false;
  var rm=add(hd,new THREE.TorusGeometry(.215,.03,8,26),gold,ex,ey,.5);rm.castShadow=false;
  /* 眉:一道卷云白毛(圆环弧),外端一颗金卷 */
  var brow=add(hd,new THREE.TorusGeometry(.205,.07,8,16,Math.PI*.92),fur,ex,.365,.5,0,sx*.3,-.28);
  brow.rotation.z=.04*Math.PI;
  ebl(gold,ex+sx*.2,.34,.5,.036,1,1,1,0,0,hd);
 });
 /* 鼻 + 金点 */
 ebl(red,0,0,.64,.16,1.15,.85,.78,0,0,hd);
 ebl(gold,0,.075,.74,.045,1,1,1,0,0,hd);
 /* 吻部两块白毛垫 */
 [-1,1].forEach(function(sx){ebl(fur,sx*.14,-.145,.6,.145,1.15,.76,.72,0,0,hd);});
 /* 张口:口腔 + 上唇 + 下颚 + 牙 + 獠牙 + 下巴白须 */
 ebl(mouthIn,0,-.375,.5,.22,1.38,.7,.55,0,0,hd);
 ebl(red,0,-.205,.62,.15,2.02,.36,.55,0,0,hd);
 ebl(red,0,-.535,.5,.17,1.66,.42,.8,0,0,hd);
 for(var tt2=0;tt2<8;tt2++)box(hd,.048,.075,.04,white,-.21+tt2*.06,-.268,.652);
 [-1,1].forEach(function(sx){cone(hd,.042,.15,white,sx*.235,-.305,.625,8).rotation.x=Math.PI;});
 for(var tt3=0;tt3<6;tt3++)box(hd,.038,.05,.035,white,-.15+tt3*.06,-.468,.615);
 [[0,-.74,.42,.15,.8,1.7,.55],[.15,-.69,.4,.12,.72,1.35,.55],[-.15,-.69,.4,.12,.72,1.35,.55],[.27,-.6,.36,.095,.7,1.1,.55],[-.27,-.6,.36,.095,.7,1.1,.55]]
  .forEach(function(t){ebl(fur,t[0],t[1],t[2],t[3],t[4],t[5],t[6],0,0,hd);});
 /* 两腮白毛(鬓) */
 [-1,1].forEach(function(sx){
  ebl(fur,sx*.56,.02,.26,.18,.78,1.1,.7,0,sx*-.2,hd);
  ebl(fur,sx*.5,-.17,.38,.15,.78,1.0,.7,0,sx*-.15,hd);
  ebl(fur,sx*.36,-.32,.45,.12,.8,.9,.7,0,0,hd);
 });
 /* 脑后白毛鬃 */
 [2.2,2.65,3.1,3.55,4.0].forEach(function(a){
  ebl(fur,Math.cos(a)*.58,Math.sin(a)*.56,-.16,.135,.9,.95,.8,0,0,hd);
 });

 /* ---------- 绣球:花纹贴图 + 金箍 + 流苏 ---------- */
 var ballTex=canvasTex(128,128,function(c,w,h){
  c.fillStyle="#c0392b";c.fillRect(0,0,w,h);
  for(var i=0;i<8;i++){var a=i/8*6.283;c.fillStyle=i%2?"#1e8c7a":"#e8b64c";
   c.beginPath();c.ellipse(w/2+Math.cos(a)*24,h/2+Math.sin(a)*24,17,10,a,0,6.283);c.fill();}
  c.fillStyle="#f6dfae";c.beginPath();c.arc(w/2,h/2,13,0,6.283);c.fill();
  c.strokeStyle="#f6dfae";c.lineWidth=5;c.strokeRect(4,4,w-8,h-8);},2,1);
 var bx=.34,bz=1.02,br=.235;
 sph(g,br,M(0xffffff,{map:ballTex,roughness:.6}),bx,br+.005,bz,1);
 [[0,0],[Math.PI/2,0],[0,Math.PI/2]].forEach(function(r){
  var band=add(g,new THREE.TorusGeometry(br+.004,.022,8,24),gold,bx,br+.005,bz,r[0],0,r[1]);band.castShadow=false;});
 cyl(g,.02,.02,.1,DMAT.goldD,bx,br+.21,bz,8);
 cone(g,.05,.16,red,bx,.02,bz,10);cone(g,.028,.07,gold,bx,br+.24,bz,8);

 /* ---------- 鳞片实例(一个 draw call) ---------- */
 var geo=new THREE.SphereGeometry(1,10,6);
 var sm=new THREE.InstancedMesh(geo,M(0xc41f2b,{roughness:.65}),S.length);
 S.forEach(function(o,i){m4.compose(o.p,o.q,o.s);sm.setMatrixAt(i,m4);
  col.setRGB(o.t,o.t*.9,o.t*.9);sm.setColorAt(i,col);});
 sm.instanceMatrix.needsUpdate=true;if(sm.instanceColor)sm.instanceColor.needsUpdate=true;
 sm.castShadow=true;g.add(sm);
 /* 舞狮动画: 狮头独立分组(点头/摆头/起伏), userData.anim 跳过静态合并 */
 hd.name='lionHead';hd.userData.anim=true;
 animLions.push({head:hd,baseY:1.46,phase:(animLions.length*1.9)%6.283});
 return g;}

function palaceLampFine(x,z,s){var g=new THREE.Group();g.position.set(x||0,0,z||0);g.scale.setScalar(s||1);
 cyl(g,.3,.38,.16,DMAT.stoneLight,0,.08,0,8);cyl(g,.2,.26,.2,DMAT.stoneLight,0,.25,0,8);
 cyl(g,.05,.07,1.35,DMAT.lacquer,0,.98,0,12);
 cyl(g,.1,.1,.08,DMAT.goldD,0,.45,0,12);cyl(g,.1,.1,.08,DMAT.goldD,0,1.55,0,12);
 box(g,.52,.08,.52,DMAT.woodDark2,0,1.66,0);
 box(g,.4,.5,.4,MAT.lampGlow,0,1.96,0);
 [[-.22,-.22],[.22,-.22],[-.22,.22],[.22,.22]].forEach(function(c){box(g,.06,.56,.06,DMAT.woodDark2,c[0],1.96,c[1]);});
 [0,Math.PI/2].forEach(function(ry){var p=new THREE.Group();p.rotation.y=ry;g.add(p);
  box(p,.46,.05,.05,DMAT.woodDark2,0,2.22,.23);box(p,.46,.05,.05,DMAT.woodDark2,0,1.7,.23);
  box(p,.04,.5,.04,DMAT.woodDark2,0,1.96,.23);box(p,.46,.04,.04,DMAT.woodDark2,0,1.96,.23);
  box(p,.2,.28,.02,M(0xffffff,{map:fuTex}),0,1.96,.24);});
 box(g,.56,.07,.56,DMAT.woodDark2,0,2.27,0);
 cnRoofParam(g,.92,.92,.36,0,2.3,0,.5,.5,'open');
 sph(g,.07,DMAT.goldD,0,2.78,0);
 var pt=new THREE.PointLight(0xffa050,4,4);pt.position.set(0,1.96,0);g.add(pt);
 return g;}

function lanternFine(){var g=new THREE.Group();
 /* 石座:两层,上窄下宽 */
 cyl(g,.34,.42,.14,DMAT.stoneLight,0,.07,0,24);
 cyl(g,.24,.3,.1,DMAT.stoneLight,0,.19,0,24);
 cyl(g,.045,.06,1.5,DMAT.woodDark2,0,.95,0,16);
 cyl(g,.07,.07,.05,DMAT.goldD,0,.3,0,16);cyl(g,.06,.06,.05,DMAT.goldD,0,1.2,0,16);
 /* 挑臂:五段弧线,由柱身向外渐挑,末端卷云头 */
 var pts=[[0,1.52],[.2,1.66],[.42,1.72],[.62,1.7],[.78,1.62]];
 for(var i=0;i<pts.length-1;i++)limb(g,new THREE.Vector3(pts[i][0],pts[i][1],0),new THREE.Vector3(pts[i+1][0],pts[i+1][1],0),.04,.036,DMAT.woodDark2,10);
 var curl=add(g,new THREE.TorusGeometry(.07,.022,8,20,Math.PI*1.5),DMAT.woodDark2,.82,1.55,0);
 curl.rotation.z=-.6;
 beamBetween(g,new THREE.Vector3(0,1.3,0),new THREE.Vector3(.5,1.68,0),.04,DMAT.woodDark2,'brace');
 /* 柱头宝顶 */
 cone(g,.075,.12,DMAT.goldD,0,1.76,0,14);sph(g,.05,DMAT.goldD,0,1.86,0,1);
 /* 吊绳:从挑臂垂到灯笼挂点,补上原来悬空的缺口 */
 cyl(g,.012,.012,.62,DMAT.woodDark2,.68,1.36,0,6);
 lanternDetailed(g,.68,1.05,0,1.25,0);
 return g;}

function bannerFine(){var g=new THREE.Group();
 cyl(g,.3,.38,.14,DMAT.stoneLight,0,.07,0,16);
 cyl(g,.04,.055,2.0,DMAT.lacquer,-.42,1.05,0,10);cyl(g,.04,.055,2.0,DMAT.lacquer,.42,1.05,0,10);
 box(g,1.0,.08,.08,DMAT.woodDark2,0,2.08,0);
 sph(g,.07,DMAT.goldD,-.52,2.08,0);sph(g,.07,DMAT.goldD,.52,2.08,0);
 var b=bannerDetailed(g,0,1.28,0,0);b.scale.setScalar(1.25);
 lanternDetailed(g,-.42,1.78,.18,.45,0);lanternDetailed(g,.42,1.78,.18,.45,1.4);
 return g;}

function giftFine(p,x,y,z,s,ry,mat){var g=new THREE.Group();g.position.set(x,y,z);g.rotation.y=ry||0;p.add(g);
 box(g,s,s*.72,s,mat,0,s*.36,0);
 box(g,s*1.06,s*.14,s*1.06,mat,0,s*.78,0);
 box(g,s*1.08,s*.86,s*.18,DMAT.goldD,0,s*.42,0);
 box(g,s*.18,s*.86,s*1.08,DMAT.goldD,0,s*.42,0);
 [-1,1].forEach(function(sx){var loop=add(g,new THREE.TorusGeometry(s*.16,s*.045,8,18),DMAT.goldD,sx*s*.15,s*.95,0);
  loop.rotation.y=sx*.6;loop.rotation.x=.4;});
 sph(g,s*.09,DMAT.goldD,0,s*.92,0);
 return g;}
function giftStackFine(){var g=new THREE.Group();
 var mats=[MAT.red,M(0x1e6e5a,{roughness:.6}),M(0x274b8f,{roughness:.6}),M(0xb8860b,{roughness:.55}),MAT.deepRed];
 giftFine(g,-.6,0,.25,.78,.3,mats[0]);giftFine(g,.45,0,.55,.62,-.2,mats[1]);
 giftFine(g,-.3,.62,.35,.54,.7,mats[2]);giftFine(g,.85,0,-.4,.55,.9,mats[3]);
 giftFine(g,-1.0,0,-.5,.52,-.5,mats[4]);giftFine(g,.1,1.08,.3,.4,.15,mats[0]);
 cyl(g,.95,1.05,.1,DMAT.snowD,0,-.05,0,24);   /* 盘顶落在 y=0,礼盒不再半截陷进雪盘 */
 return g;}

function fenceFine(p,x1,z1,x2,z2){var dx=x2-x1,dz=z2-z1,len=Math.sqrt(dx*dx+dz*dz),n=Math.max(3,Math.round(len/.42));
 var g=new THREE.Group();p.add(g);var ang=-Math.atan2(dz,dx);
 for(var i=0;i<=n;i++){var t=i/n,x=x1+dx*t,z=z1+dz*t;
  var post=box(g,.09,.72,.05,DMAT.woodWarm,x,.36,z);post.rotation.y=ang;
  var tip=cone(g,.07,.14,DMAT.woodWarm,x,.79,z,4);tip.rotation.y=ang+Math.PI/4;
  sph(g,.06,MAT.snow,x,.88,z,.55);}
 [.58,.3].forEach(function(h){var r=box(g,len,.07,.05,DMAT.woodDark2,(x1+x2)/2,h,(z1+z2)/2);r.rotation.y=ang;
  var sn=box(g,len,.035,.07,DMAT.snowD,(x1+x2)/2,h+.05,(z1+z2)/2);sn.rotation.y=ang;});
 [0,1].forEach(function(t){var x=x1+dx*t,z=z1+dz*t;
  cyl(g,.09,.11,.85,DMAT.lacquer,x,.42,z,12);sph(g,.09,DMAT.goldD,x,.92,z);});
 return g;}
function fenceItemFine(){var g=new THREE.Group();fenceFine(g,-1.8,0,1.8,0);
 lanternDetailed(g,-1.8,.62,.22,.5,0);lanternDetailed(g,1.8,.62,.22,.5,1.2);
 return g;}

function baseFine(){var g=makeBase();
 /* 广场纹样:外圈一道深色石环 + 内圈一道,让圆台不再是一整块平板 */
 var ring1=add(g,new THREE.TorusGeometry(2.62,.045,8,64),DMAT.stoneLight,0,.215,.35,Math.PI/2);ring1.castShadow=false;
 var ring2=add(g,new THREE.TorusGeometry(1.5,.035,8,48),DMAT.stoneLight,0,.385,.35,Math.PI/2);ring2.castShadow=false;
 /* 河道两岸:两道条石压边,河不再像贴在地上的一块色块 */
 [-1,1].forEach(function(sz){
  var bank=box(g,4.8,.14,.2,DMAT.stoneLight,5.6,.07,3.1);bank.rotation.y=-.32;
  bank.position.x+=Math.sin(-.32)*sz*1.32;bank.position.z+=Math.cos(-.32)*sz*1.32;
  var cap=box(g,4.86,.05,.24,MAT.snow,5.6,.16,3.1);cap.rotation.y=-.32;
  cap.position.x=bank.position.x;cap.position.z=bank.position.z;});
 /* 环边岩石:28 块大小错落,每块旁边再带一块小石。河道穿过椭圆环边,落在水里的两块要跳过 */
 function inRiverX(x,z,pad){var dx=x-5.6,dz=z-3.1,lx=dx*Math.cos(.32)+dz*Math.sin(.32),lz=-dx*Math.sin(.32)+dz*Math.cos(.32);return Math.abs(lx)<2.42+(pad||0)&&Math.abs(lz)<1.38+(pad||0)}
 for(var i=0;i<28;i++){var a=i/28*6.28+((i*7)%5)*.02;
  var x=Math.cos(a)*8.55,z=Math.sin(a)*5.55,r=.3+((i*37)%10)/26;
  if(inRiverX(x,z,r*.75+.08))continue;
  add(g,new THREE.DodecahedronGeometry(r,0),DMAT.stoneLight,x,-.35+r*.2,z,i,i*2,0);
  sph(g,r*.82,MAT.snow,x,-.09+r*.2,z,.5);
  var a2=a+.09,x2=Math.cos(a2)*(8.55+((i%3)-1)*.22),z2=Math.sin(a2)*(5.55+((i%3)-1)*.15);
  if(inRiverX(x2,z2,r*.45+.06))continue;
  add(g,new THREE.DodecahedronGeometry(r*.55,0),DMAT.stoneLight,x2,-.3,z2,i*3,i,0);}
 /* 踏步石:分段提高,尺寸略有错落 */
 var pathPts=[[-3.4,2.6],[-2.2,3.1],[-1.0,3.5],[.4,3.7],[1.8,3.6],[2.7,2.78]];   /* 末块原来在 (3.2,3.2) 正好落进河道里 */
 pathPts.forEach(function(p,i){
  var rr=.42+((i*5)%3)*.03;
  cyl(g,rr,rr+.06,.07,DMAT.stoneLight,p[0],.06,p[1],16);
  sph(g,rr*.58,MAT.snow,p[0],.1,p[1],.14);});
 /* 雪丘:压扁的多面体,数量与大小都拉开 */
 for(var j=0;j<34;j++){var a3=RND()*6.28,rr2=4.0+RND()*4.4;
  var sx=Math.cos(a3)*rr2,sz=Math.sin(a3)*rr2*.6;
  if(Math.abs(sx)<8.5&&Math.abs(sz)<5.4){
   /* 河道内不落雪丘 */
   var rdx=sx-5.6,rdz=sz-3.1,rlx=rdx*Math.cos(.32)+rdz*Math.sin(.32),rlz=-rdx*Math.sin(.32)+rdz*Math.cos(.32);
   if(Math.abs(rlx)<2.42&&Math.abs(rlz)<1.38)continue;
   if(sx*sx+(sz-.35)*(sz-.35)<3.2*3.2)continue;   /* 广场圆台内不落雪丘 */
   var sm=.2+RND()*.34;
   var m=add(g,new THREE.IcosahedronGeometry(sm,1),MAT.snow,sx,.04,sz,RND(),RND()*3,0);
   m.scale.y=.38+RND()*.14;}}
 /* 后排灌木:三球一丛,不再是单球 */
 [-6.5,-3.5,3.5,6.5].forEach(function(x){
  [[0,0,.5],[.32,.1,.36],[-.28,.12,.34]].forEach(function(t){
   sph(g,t[2],MAT.pine,x+t[0],.25+t[1]*.5,-4.9,.75);
   sph(g,t[2]*.84,MAT.snow,x+t[0],.55+t[1]*.5,-4.9,.5);});});
 return g;}

var moonTex=canvasTex(1024,512,function(g,w,h){
  g.fillStyle="#fff3d0";g.fillRect(0,0,w,h);
  /* 月海:几块大而淡的暗斑 */
  [[.2,.35,.16],[.42,.55,.12],[.62,.3,.14],[.8,.62,.11],[.3,.7,.09]].forEach(function(m){
   var x=m[0]*w,y=m[1]*h,r=m[2]*h;
   var gr=g.createRadialGradient(x,y,0,x,y,r);
   gr.addColorStop(0,"rgba(168,150,118,.42)");gr.addColorStop(.7,"rgba(190,172,140,.2)");gr.addColorStop(1,"rgba(255,243,208,0)");
   g.fillStyle=gr;g.beginPath();g.arc(x,y,r,0,6.29);g.fill();});
  /* 环形山:亮环 + 暗底 */
  for(var i=0;i<160;i++){var x=Math.random()*w,y=Math.random()*h,r=3+Math.random()*22;
   var gr=g.createRadialGradient(x,y,0,x,y,r);
   gr.addColorStop(0,"rgba(196,176,136,.5)");gr.addColorStop(.72,"rgba(214,196,156,.22)");gr.addColorStop(1,"rgba(255,243,208,0)");
   g.fillStyle=gr;g.beginPath();g.arc(x,y,r,0,6.29);g.fill();
   g.strokeStyle="rgba(255,250,232,.5)";g.lineWidth=1.5;g.beginPath();g.arc(x,y,r*.8,0,6.29);g.stroke();}
  for(var j=0;j<900;j++){g.fillStyle="rgba(210,190,150,"+(.06+Math.random()*.18)+")";
   g.fillRect(Math.random()*w,Math.random()*h,2,2);}
  /* 上下极区略暗,让球体有体积 */
  var lg=g.createLinearGradient(0,0,0,h);
  lg.addColorStop(0,"rgba(120,104,80,.35)");lg.addColorStop(.22,"rgba(120,104,80,0)");
  lg.addColorStop(.78,"rgba(120,104,80,0)");lg.addColorStop(1,"rgba(120,104,80,.35)");
  g.fillStyle=lg;g.fillRect(0,0,w,h);},1,1);
/* 柔光晕:径向渐变贴图 + 加色混合,替换原来硬边的半透明球 */
var haloTex=(function(){var c=document.createElement("canvas");c.width=c.height=256;
  var g=c.getContext("2d"),gr=g.createRadialGradient(128,128,0,128,128,128);
  gr.addColorStop(0,"rgba(255,238,196,.95)");gr.addColorStop(.18,"rgba(255,232,180,.55)");
  gr.addColorStop(.45,"rgba(255,220,160,.2)");gr.addColorStop(.75,"rgba(255,210,150,.06)");
  gr.addColorStop(1,"rgba(255,210,150,0)");
  g.fillStyle=gr;g.fillRect(0,0,256,256);
  var t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return t;})();
function moonFine(){var g=new THREE.Group();
  var moonM=add(g,new THREE.SphereGeometry(1.9,48,32),new THREE.MeshBasicMaterial({map:moonTex}),17,13.5,-30);
  moonM.castShadow=false;moonM.receiveShadow=false;
  [[7.2,.55],[11,.32]].forEach(function(t){
   var sp=new THREE.Sprite(new THREE.SpriteMaterial({map:haloTex,transparent:true,opacity:t[1],depthWrite:false,blending:THREE.AdditiveBlending}));
   sp.scale.setScalar(t[0]);sp.position.set(17,13.5,-30.8);g.add(sp);});
  return g;}
var ITEMS=[
 {id:"building2",name:"两层楼阁",cat:"建筑",build:function(){return buildingDetailed()}},
 {id:"dougongtest",name:"斗拱试验",cat:"建筑",build:function(){return dougongTestItem()}},
 {id:"building1",name:"单层小楼",cat:"建筑",build:function(){return buildingSingle()}},
 {id:"paifang",name:"牌坊",cat:"建筑",build:paifangFine},
 {id:"stall",name:"小吃摊亭",cat:"建筑",build:stallFine},
 {id:"bridge",name:"石拱桥",cat:"建筑",build:bridgeFine},
 {id:"roof",name:"飞檐屋顶",cat:"建筑",build:roofFine},
 {id:"plum",name:"梅花树",cat:"植物",build:plumFine},
 {id:"pine",name:"松树",cat:"植物",build:function(){return pineFine(0,0,1.15)}},
 {id:"lion",name:"舞狮",cat:"道具",build:lionFine},
 {id:"lamp",name:"宫灯",cat:"道具",build:function(){return palaceLampFine(0,0,1)}},
 {id:"lantern",name:"红灯笼",cat:"道具",build:lanternFine},
 {id:"banner",name:"新春竖幅",cat:"道具",build:bannerFine},
 {id:"gifts",name:"礼盒堆",cat:"道具",build:giftStackFine},
 {id:"fence",name:"木栅栏",cat:"道具",build:fenceItemFine},
 {id:"base",name:"小镇底座",cat:"场景",build:baseFine},
 {id:"moon",name:"月亮",cat:"场景",build:moonFine}
];
ITEMS.forEach(function(it){it.build=it.build;});
function freezeStatic(root){root.updateMatrixWorld(true);(function walk(o,anim){var a=anim||o.userData.anim;if(!a){o.matrixAutoUpdate=false;}for(var i=0;i<o.children.length;i++)walk(o.children[i],a);})(root,false);}
return {MAT:MAT,RND:RND,items:ITEMS,buildTown:buildTown,update:updateTown,freezeStatic:freezeStatic,buildingDetailed:buildingDetailed,
 building:building,paifang:paifang,stall:stall,bridge:bridge,plumTree:plumTree,lion:lion,
 pine:pine,palaceLamp:palaceLamp,makeBase:makeBase,makeMoon:makeMoon};
})();

export { Town };
export default Town;
