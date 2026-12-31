/* 迷你圣诞小镇 · 单品模型库 v2 (按展示板参考图重做, 精细版)
   每个单品 build() 返回一个 THREE.Group，底部在 y=0 附近，x/z 大致居中。 */
import * as THREE from 'three';

/* ---------- helpers ---------- */
function M(color,opt){var o={color:color,roughness:.85,metalness:.03};if(opt)for(var k in opt)o[k]=opt[k];return new THREE.MeshStandardMaterial(o)}
function G(color,emi,inten){return M(color,{emissive:emi===undefined?color:emi,emissiveIntensity:inten===undefined?1.6:inten,roughness:.45})}
function mesh(p,g,m,x,y,z,rx,ry,rz){var o=new THREE.Mesh(g,m);o.position.set(x||0,y||0,z||0);o.rotation.set(rx||0,ry||0,rz||0);o.castShadow=true;o.receiveShadow=true;p.add(o);return o}
function box(p,w,h,d,m,x,y,z,ry,rx,rz){return mesh(p,new THREE.BoxGeometry(w,h,d),m,x,y,z,rx,ry,rz)}
function cyl(p,rt,rb,h,m,x,y,z,seg,rx,rz){return mesh(p,new THREE.CylinderGeometry(rt,rb,h,seg||16),m,x,y,z,rx||0,0,rz||0)}
function cone(p,r,h,m,x,y,z,seg,ry){return mesh(p,new THREE.ConeGeometry(r,h,seg||16),m,x,y,z,0,ry||0,0)}
function sph(p,r,m,x,y,z,sx,sy,sz,ws,hs){var o=mesh(p,new THREE.SphereGeometry(r,ws||16,hs||12),m,x,y,z);o.scale.set(sx===undefined?1:sx,sy===undefined?1:sy,sz===undefined?1:sz);return o}
function tor(p,R,r,m,x,y,z,rx,ry,rz,rs,ts){return mesh(p,new THREE.TorusGeometry(R,r,rs||8,ts||20),m,x,y,z,rx||0,ry||0,rz||0)}

/* seeded random: 每个单品重建结果稳定 */
var _seed=1;
function seed(n){_seed=(n||1)>>>0;return _seed}
function sr(){_seed=(_seed*1664525+1013904223)>>>0;return _seed/4294967296}

/* ---------- 程序化贴图: 木板 / 瓦片 / 石墙 / 灰泥 (浅底深缝, 颜色由材质 color 相乘) ---------- */
function mkTex(w,h,draw){
  var c=document.createElement('canvas');c.width=w;c.height=h;var g=c.getContext('2d');draw(g,w,h);
  var t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;return t;
}
var TEXWOOD=mkTex(128,128,function(g,w,h){
  g.fillStyle='#f2ece0';g.fillRect(0,0,w,h);
  var cols=5,pw=w/cols;
  for(var c=0;c<cols;c++){
    g.fillStyle='rgba(0,0,0,'+(.03+Math.random()*.05)+')';g.fillRect(c*pw,0,pw,h);
    g.fillStyle='rgba(40,24,10,.42)';g.fillRect(c*pw,0,1.6,h);
    for(var k=0;k<8;k++){g.fillStyle='rgba(60,38,18,'+(.06+Math.random()*.08)+')';g.fillRect(c*pw+3+Math.random()*(pw-6),Math.random()*h,1+Math.random()*2,8+Math.random()*22);}
  }
});
var TEXROOF=mkTex(128,128,function(g,w,h){
  g.fillStyle='#eceef1';g.fillRect(0,0,w,h);
  var rows=6,rh=h/rows;
  for(var r=0;r<rows;r++){
    g.fillStyle='rgba(0,0,0,'+(.02+Math.random()*.05)+')';g.fillRect(0,r*rh,w,rh);
    g.fillStyle='rgba(0,0,0,.34)';g.fillRect(0,r*rh,w,2);
    g.fillStyle='rgba(255,255,255,.14)';g.fillRect(0,r*rh+2,w,1.4);
    var off=(r%2)*.5;
    for(var c=0;c<6;c++){var x=(c+off)*w/6;g.fillStyle='rgba(0,0,0,.24)';g.fillRect(x,r*rh,1.6,rh);}
  }
});
var TEXSTONE=mkTex(128,128,function(g,w,h){
  g.fillStyle='#ece9e3';g.fillRect(0,0,w,h);
  var rows=5,rh=h/rows;
  for(var r=0;r<rows;r++){
    g.fillStyle='rgba(0,0,0,'+(.02+Math.random()*.05)+')';g.fillRect(0,r*rh,w,rh);
    g.fillStyle='rgba(30,24,18,.36)';g.fillRect(0,r*rh,w,2);
    var off=(r%2)*.5;
    for(var c=-1;c<4;c++){var x=(c+off)*w/3.2;g.fillStyle='rgba(30,24,18,.3)';g.fillRect(x,r*rh,1.8,rh);}
    for(var k=0;k<10;k++){g.fillStyle='rgba(0,0,0,'+(.03+Math.random()*.05)+')';g.fillRect(Math.random()*w,r*rh+2+Math.random()*(rh-3),3+Math.random()*5,1.5);}
  }
});
var TEXPLASTER=mkTex(128,128,function(g,w,h){
  g.fillStyle='#f4efe6';g.fillRect(0,0,w,h);
  for(var i=0;i<420;i++){g.fillStyle=Math.random()<.5?'rgba(0,0,0,.028)':'rgba(255,255,255,.05)';g.fillRect(Math.random()*w,Math.random()*h,1+Math.random()*2.5,1+Math.random()*2.5);}
});

/* ---------- 程序化 PBR 贴图: 噪声高度场 -> 法线 + 粗糙度 (128px, 启动时生成一次, 全部单品共享)
   法线由高度图中心差分得到(sobel 式), 粗糙度按材质噪声调制; 两者与色图同 UV 密度。 ---------- */
function _h2(x,y){var n=Math.sin(x*127.1+y*311.7)*43758.5453;return n-Math.floor(n);}
function _vn(x,y){var xi=Math.floor(x),yi=Math.floor(y),xf=x-xi,yf=y-yi;var u=xf*xf*(3-2*xf),v=yf*yf*(3-2*yf);
  var a=_h2(xi,yi),b=_h2(xi+1,yi),c=_h2(xi,yi+1),d=_h2(xi+1,yi+1);
  return (a*(1-u)+b*u)*(1-v)+(c*(1-u)+d*u)*v;}
function _fbm(x,y,o){var s=0,a=.5,f=1,t=0;for(var i=0;i<o;i++){s+=a*_vn(x*f,y*f);t+=a;f*=2.03;a*=.5;}return s/t;}
function _ridge(x,y,o){return 1-Math.abs(_fbm(x,y,o)*2-1);}
function bakePBR(hf,rfn,str){
  var S=128,h=new Float32Array(S*S),x,y,i;
  for(y=0;y<S;y++)for(x=0;x<S;x++)h[y*S+x]=hf(x/S,y/S);
  var nc=document.createElement('canvas');nc.width=nc.height=S;var ng=nc.getContext('2d');var ni=ng.createImageData(S,S);
  var rc=document.createElement('canvas');rc.width=rc.height=S;var rg=rc.getContext('2d');var ri=rg.createImageData(S,S);
  for(y=0;y<S;y++)for(x=0;x<S;x++){
    i=y*S+x;
    var xl=x?i-1:i+S-1, xr=x<S-1?i+1:i-S+1, yu=y?i-S:i+(S-1)*S, yd=y<S-1?i+S:i-(S-1)*S;
    var nx=-(h[xr]-h[xl])*str, ny=-(h[yd]-h[yu])*str, nz=1, l=Math.sqrt(nx*nx+ny*ny+1), o=i*4;
    ni.data[o]=Math.round((nx/l*.5+.5)*255); ni.data[o+1]=Math.round((ny/l*.5+.5)*255); ni.data[o+2]=Math.round((nz/l*.5+.5)*255); ni.data[o+3]=255;
    var rv=Math.max(0,Math.min(1,rfn(x/S,y/S,h[i])))*255|0;
    ri.data[o]=ri.data[o+1]=ri.data[o+2]=rv; ri.data[o+3]=255;
  }
  ng.putImageData(ni,0,0); rg.putImageData(ri,0,0);
  function T(c){var t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.colorSpace=THREE.NoColorSpace;t.anisotropy=4;return t;}
  return {n:T(nc),r:T(rc)};
}
function _snowH(u,v){return _fbm(u*6,v*6,4)*.75+_vn(u*36,v*36)*.1+_fbm(u*18,v*18,2)*.15;}
function _stoneH(u,v){
  var R=5,rows=v*R,ri=Math.floor(rows)%R,fv=rows-Math.floor(rows);
  var C=3.2,off=(ri%2)*.5,cols=u*C+off,ci=Math.floor(cols),fu=cols-Math.floor(cols);
  var du=Math.min(fu,1-fu),dv=Math.min(fv,1-fv);
  var edge=Math.min(1,Math.min(du*C,dv*R)/.08);
  return edge*.6+_fbm(u*9,v*9,3)*.22+_fbm(u*30,v*30,2)*.1+_h2(ci,ri)*.06;
}
function _woodH(u,v){
  var C=5,cols=u*C,ci=Math.floor(cols),fu=cols-Math.floor(cols);
  var du=Math.min(fu,1-fu);
  var edge=Math.min(1,du/.05);
  var grain=_fbm(u*26,v*3.2+ci*3.1,3),fine=_vn(u*60,v*22);
  return edge*.5+grain*.3+fine*.06;
}
function _roofH(u,v){
  var R=6,rows=v*R,ri=Math.floor(rows),fv=rows-ri;
  var C=6,off=(ri%2)*.5,cols=u*C+off,ci=Math.floor(cols),fu=cols-ci;
  var du=Math.min(fu,1-fu);
  return (.26+fv*.5)*Math.min(1,du/.055)+_fbm(u*14,v*14,2)*.1;
}
function _plasterH(u,v){return _fbm(u*5,v*5,3)*.6+_vn(u*34,v*34)*.18+_fbm(u*17,v*17,2)*.22;}
function _iceH(u,v){return _ridge(u*3.2,v*3.2,3)*.5+_fbm(u*9,v*9,3)*.3+_vn(u*40,v*40)*.06;}
var PBR={
  snow: bakePBR(_snowH,function(u,v){var sp=_h2(Math.floor(u*128),Math.floor(v*128))>.965;return (sp?.46:.8)+.2*_fbm(u*14,v*14,2)*(sp?.4:1);},2.6),
  stone: bakePBR(_stoneH,function(u,v){return .8+.18*_fbm(u*11,v*11,2);},2.6),
  wood: bakePBR(_woodH,function(u,v){return .72+.24*_fbm(u*9,v*9,2);},2.0),
  roof: bakePBR(_roofH,function(u,v){return .56+.32*_fbm(u*8,v*8,2);},2.8),
  plaster: bakePBR(_plasterH,function(u,v){return .86+.12*_fbm(u*10,v*10,2);},1.1),
  ice: bakePBR(_iceH,function(u,v){return .06+.30*_fbm(u*7,v*7,3);},1.8)
};
function M2(key,color,opt){
  var p=PBR[key];
  var o={roughness:1,normalMap:p.n,roughnessMap:p.r,normalScale:new THREE.Vector2(1,1)};
  if(opt)for(var k in opt)o[k]=opt[k];
  return M(color,o);
}

var _coneTex=null;

/* ---------- palette ---------- */
var SNOW=M2('snow',0xebf1f8,{roughness:1});
var SNOW2=M2('snow',0xd3dfec,{roughness:1});
/* 冰: SSS 近似 —— MeshPhysicalMaterial 的 transmission/thickness(透光)+attenuationColor(冰蓝衰减)+clearcoat(表面冰壳) */
var ICE=new THREE.MeshPhysicalMaterial({color:0xaed4ea,roughness:1,metalness:.02,normalMap:PBR.ice.n,roughnessMap:PBR.ice.r,normalScale:new THREE.Vector2(1,1),transmission:.5,thickness:.35,ior:1.31,attenuationColor:0x8fc4e0,attenuationDistance:1.4,clearcoat:.35,clearcoatRoughness:.2});
var STONE=M2('stone',0x968d84,{map:TEXSTONE,roughness:1});
var STONE2=M2('stone',0x756c64,{map:TEXSTONE,roughness:1});
var WOOD=M2('wood',0x7c5331,{map:TEXWOOD,roughness:1});
var WOODD=M2('wood',0x4c301c,{roughness:1});
var WOODL=M2('wood',0x9b6b41,{map:TEXWOOD,roughness:1});
var PLASTER=M2('plaster',0xe2d2b7,{map:TEXPLASTER,roughness:1});
var PLASTER2=M2('plaster',0xcdb592,{map:TEXPLASTER,roughness:1});
var ROOF=M2('roof',0x2e394b,{map:TEXROOF,roughness:1,metalness:.05});
var ROOF2=M2('roof',0x3c4b63,{map:TEXROOF,roughness:1});
var ROOFB=M2('roof',0x633b25,{map:TEXROOF,roughness:1});
var ROOFG=M2('roof',0x2b4a3c,{map:TEXROOF,roughness:1});
var RED=M(0xb62a33,{roughness:.8});
var REDD=M(0x8a1c25,{roughness:.8});
var CREAM=M(0xf1e4c8,{roughness:.88});
var GREEN=M(0x2f6b46,{roughness:.9});
var GREEND=M(0x1f4d33,{roughness:.9});
var GOLD=M(0xddad55,{roughness:.3,metalness:.78});
var GOLDD=M(0xb98a35,{roughness:.35,metalness:.75});
var IRON=M(0x2a2d33,{roughness:.5,metalness:.6});
var GLASS=G(0xffcf82,0xff9832,1.45);
var TRUNK=M(0x4d3019,{roughness:.92});

/* 通用: 发光小窗 (可选拱顶) + 双层木框 + 窗棂 + 雪窗台 */
function winWarm(p,x,y,z,w,h,ry,arch,mat){
  var g=new THREE.Group();g.position.set(x,y,z);g.rotation.y=ry||0;p.add(g);
  var pane=mat||GLASS;
  box(g,w+.15,h+.15,.065,WOODD,0,0,0);
  box(g,w+.05,h+.05,.075,WOODL,0,0,.004);
  var q=box(g,w,h,.08,pane,0,0,.02);q.castShadow=false;
  if(arch){
    var top=cyl(g,w/2+.075,w/2+.075,.065,WOODD,0,h/2,0,18,Math.PI/2);top.castShadow=false;
    var t2=cyl(g,w/2+.025,w/2+.025,.075,WOODL,0,h/2,.004,18,Math.PI/2);t2.castShadow=false;
    var tp=cyl(g,w/2-.01,w/2-.01,.085,pane,0,h/2,.012,18,Math.PI/2);tp.castShadow=false;
  }
  box(g,.034,h,.09,WOODD,0,0,.04).castShadow=false;
  box(g,w,.032,.09,WOODD,0,0,.04).castShadow=false;
  box(g,w+.2,.06,.15,SNOW,0,-h/2-.082,.045);
  return g;
}
/* 通用: 拱顶木门 + 石框 + 门板线 + 金把手 + 雪台阶 */
function doorArch(p,x,y,z,w,h,ry,mat){
  var g=new THREE.Group();g.position.set(x,y,z);g.rotation.y=ry||0;p.add(g);
  var m=mat||WOODD;
  box(g,w+.2,h+.1,.1,STONE2,0,0,-.03);
  box(g,w+.06,h+.06,.11,WOODL,0,0,-.018);
  box(g,w,h,.07,m,0,0,.03);
  var top=cyl(g,w/2,w/2,.08,m,0,h/2,.03,16,Math.PI/2);
  for(var k=-1;k<=1;k+=2){box(g,.03,h*.86,.075,WOODL,k*w*.24,.0,.068).castShadow=false;}
  sph(g,.05,GOLD,w*.3,-h*.12,.095,1,1,.7);
  box(g,w+.16,.09,.2,SNOW,0,-h/2-.05,.05);
  return g;
}
/* 花环(挂墙, 朝 +z) */
function wreath(p,x,y,z,r){
  var g=new THREE.Group();g.position.set(x,y,z);p.add(g);
  r=r||.26;
  tor(g,r,r*.34,GREEND,0,0,0,0,0,0,8,20);
  for(var i=0;i<9;i++){var a=i/9*Math.PI*2;
    sph(g,r*.2,i%2?GREEN:GREEND,Math.cos(a)*r,Math.sin(a)*r,r*.18,.9,.9,.6,8,6);}
  for(var j=0;j<5;j++){var b=j/5*Math.PI*2+.4;
    sph(g,r*.1,RED,Math.cos(b)*r*.92,Math.sin(b)*r*.92,r*.32,1,1,1,8,6);}
  for(var s=-1;s<=1;s+=2){
    var c=cone(g,r*.5,r*.34,s<0?REDD:RED,s*r*.42,-r*.82,r*.3,8);c.rotation.z=s*.9;c.rotation.x=Math.PI/2;
    box(g,r*.14,r*.3,r*.1,RED,s*r*.12,-r*1.05,r*.3,0,0,s*.25);
  }
  sph(g,r*.14,GOLDD,0,-r*.82,r*.36);
  return g;
}
/* 小壁灯 */
function lampWall(p,x,y,z,ry){
  var g=new THREE.Group();g.position.set(x,y,z);g.rotation.y=ry||0;p.add(g);
  box(g,.07,.07,.22,IRON,0,.14,-.06);
  box(g,.16,.22,.16,IRON,0,0,0);
  var b=box(g,.1,.15,.1,G(0xfff0c0,0xffd070,2.6),0,0,0);b.castShadow=false;
  cone(g,.16,.12,IRON,0,.17,0,4);
  return g;
}
/* 一排倒挂小冰锥 */
function icicles(p,x1,z1,x2,z2,y,n,len){
  n=n||6;len=len||.15;
  for(var i=0;i<n;i++){
    var t=(i+.5)/n, l=len*(.45+sr()*.85);
    var c=cone(p,.026,l,ICE,x1+(x2-x1)*t,y-l/2,z1+(z2-z1)*t,6);c.rotation.x=Math.PI;c.castShadow=false;
  }
}
/* 坡屋顶(脊沿 z, 前后面是山墙) + 厚雪 + 檐口雪卷; o.fill 给山墙三角面填实(彻底封住镂空) */
function gable(p,w,h,d,mat,x,y,z,ry,o){
  o=o||{};
  var g=new THREE.Group();g.position.set(x,y,z);g.rotation.y=ry||0;p.add(g);
  var ov=o.ov===undefined?.17:o.ov,th=o.th===undefined?.11:o.th,st=o.st===undefined?.17:o.st,snow=o.snow===undefined?true:o.snow;
  var slope=Math.hypot(w/2,h),ang=Math.atan2(h,w/2),sd=d+ov*2;
  if(o.fill){
    var fw=w-.08, fh=h-.04, fd=o.fillD||(d-.1);
    var fs=new THREE.Shape();
    fs.moveTo(-fw/2,-.16);fs.lineTo(fw/2,-.16);fs.lineTo(0,fh);fs.closePath();
    var fg=new THREE.ExtrudeGeometry(fs,{depth:fd,bevelEnabled:false});fg.translate(0,0,-fd/2);
    mesh(g,fg,o.fill,0,0,0);
  }
  for(var s=-1;s<=1;s+=2){
    var bx=s*w/4,by=h/2;
    mesh(g,new THREE.BoxGeometry(slope+ov*2,th,sd),mat,bx,by,0,0,0,-s*ang);
    if(snow){
      var nx=s*Math.sin(ang),ny=Math.cos(ang),off=(th+st)/2;
      mesh(g,new THREE.BoxGeometry(slope+ov*2-.03,st,sd-.05),SNOW,bx+nx*off,by+ny*off,0,0,0,-s*ang);
      mesh(g,new THREE.CylinderGeometry(st*.46,st*.46,sd-.02,8),SNOW,s*(w/2+ov*.78),h-(w/2+ov*.78)*Math.tan(ang)+st*.22,0,Math.PI/2,0,0);
    }
  }
  if(snow){
    mesh(g,new THREE.CylinderGeometry(st*.62,st*.62,sd+.1,8),SNOW,0,h+st*.42,0,Math.PI/2,0,0);
  }
  return g;
}
function r0(seedv){var v=Math.sin(seedv*127.1)*43758.5;return v-Math.floor(v);}
/* 礼物盒 + 缎带 + 蝴蝶结 + 雪 */
function gift(p,x,y,z,s,c1,c2,ry){
  var g=new THREE.Group();g.position.set(x,y,z);g.rotation.y=ry||0;p.add(g);
  var m1=M(c1,{roughness:.72}),m2=M(c2,{roughness:.34,metalness:.42});
  box(g,s,s*.78,s,m1,0,s*.39,0);
  box(g,s*1.035,s*.14,s*1.035,m1,0,s*.7,0);
  box(g,s*1.03,s*.8,s*.2,m2,0,s*.4,0);
  box(g,s*.2,s*.8,s*1.03,m2,0,s*.4,0);
  sph(g,s*.073,m2,0,s*.8,0,1,.7,1,8,6);
  var b1=mesh(g,new THREE.TorusGeometry(s*.15,s*.052,8,14),m2,-s*.13,s*.86,0,0,0,.62);
  var b2=mesh(g,new THREE.TorusGeometry(s*.15,s*.052,8,14),m2,s*.13,s*.86,0,0,0,-.62);
  box(g,s*.09,s*.17,s*.03,m2,0,s*.9,0,0,0,.5);
  if(s>.3)sph(g,s*.11,SNOW,-s*.14+r0(s)*s*.28,s*.8,s*.14+r0(s+1)*s*.2,1.5,.35,1.3,8,6);
  return g;
}

/* 糖果手杖(红白螺纹段 + 弯钩) */
function candyCane(p,x,y,z,h,ry){
  var g=new THREE.Group();g.position.set(x,y,z);g.rotation.y=ry||0;p.add(g);
  var n=6,seg=h/n,cr=.028;
  var mW=M(0xf6f1e6,{roughness:.35}),mR=M(0xc2242e,{roughness:.35});
  for(var i=0;i<n;i++)cyl(g,cr,cr,seg,i%2?mW:mR,0,seg*(i+.5),0,10);
  mesh(g,new THREE.TorusGeometry(.075,cr,8,14,Math.PI),n%2?mW:mR,.075,h,0,0,0,0);
  return g;
}


/* =========================================================
   环形轨道: 围绕底座平台内缘一圈的圆角矩形线路(道床+枕木+双钢轨)
   a,b: 中心线半宽/半深; R: 圆角半径; 底部 y=0(道床底面), 轨顶 y≈0.17
   ========================================================= */
function _rrectPts(a,b,r,step){
  var p=[],cut=a-r;
  function line(x0,z0,x1,z1){var len=Math.hypot(x1-x0,z1-z0),n=Math.max(1,Math.round(len/step));for(var i=0;i<n;i++){var t=i/n;p.push([x0+(x1-x0)*t,z0+(z1-z0)*t]);}}
  function arc(cx,cz,a0,a1){var len=Math.abs(a1-a0)*r,n=Math.max(2,Math.round(len/step));for(var i=0;i<n;i++){var t=i/n,an=a0+(a1-a0)*t;p.push([cx+Math.cos(an)*r,cz+Math.sin(an)*r]);}}
  line(-cut,b,cut,b);
  arc(cut,b-r,Math.PI/2,0);
  line(a,b-r,a,-(b-r));
  arc(a-r,-(b-r),0,-Math.PI/2);
  line(a-r,-b,-(a-r),-b);
  arc(-(a-r),-(b-r),-Math.PI/2,-Math.PI);
  line(-a,-(b-r),-a,b-r);
  arc(-(a-r),b-r,Math.PI,Math.PI/2);
  return p;
}
function railLoop(a,b,R,opts){
  a=a||4.86;b=b||2.86;R=(R===undefined)?.72:R;
  var gap=(opts&&opts.gap)||0;
  var g=new THREE.Group();seed(313);
  var BED=M(0x6f655a,{roughness:.95,map:TEXSTONE});
  var SLEEP=M(0x4a3626,{roughness:.95});
  var RAILM=M(0x3a3f46,{roughness:.42,metalness:.65});
  /* 道床: 圆角矩形环带(外轮廓挖去内轮廓) */
  var outer=rrect(a*2+.7,b*2+.7,R+.35);
  outer.holes.push(rrect(a*2-.7,b*2-.7,Math.max(.1,R-.35)));
  var bed=new THREE.ExtrudeGeometry(outer,{depth:.06,bevelEnabled:false});
  var bm=new THREE.Mesh(bed,BED);bm.rotation.x=-Math.PI/2;bm.receiveShadow=true;bm.castShadow=false;g.add(bm);
  /* 路径点: gap>0 时在南侧直段中间开口(主入口), 重排成一条开放路径 */
  var all=_rrectPts(a,b,R,.34), pts=all, closed=true;
  if(gap>0){
    closed=false;
    var south=all.filter(function(p){return p[1]>b-1e-6;});
    var rest=all.filter(function(p){return p[1]<=b-1e-6;});
    pts=[];
    south.forEach(function(p){if(p[0]>=gap)pts.push(p);});
    rest.forEach(function(p){pts.push(p);});
    south.forEach(function(p){if(p[0]<=-gap)pts.push(p);});
  }
  var off=.2, railPts=[[],[]], n=pts.length;
  function tang(i){
    var pv, nx;
    if(closed){pv=pts[(i-1+n)%n];nx=pts[(i+1)%n];}
    else{pv=pts[Math.max(0,i-1)];nx=pts[Math.min(n-1,i+1)];}
    var tx=nx[0]-pv[0], tz=nx[1]-pv[1], L=Math.hypot(tx,tz)||1;
    return [tx/L,tz/L];
  }
  pts.forEach(function(p,i){
    var t=tang(i);
    var sm=new THREE.Mesh(new THREE.BoxGeometry(.62,.05,.11),SLEEP);
    sm.position.set(p[0],.085,p[1]);sm.rotation.y=Math.atan2(t[0],t[1]);sm.castShadow=true;sm.receiveShadow=true;g.add(sm);
    railPts[0].push(new THREE.Vector3(p[0]-t[1]*off,.14,p[1]+t[0]*off));
    railPts[1].push(new THREE.Vector3(p[0]+t[1]*off,.14,p[1]-t[0]*off));
  });
  railPts.forEach(function(rp){
    var curve=new THREE.CatmullRomCurve3(rp,closed,'catmullrom',.5);
    var tg=new THREE.TubeGeometry(curve,Math.max(140,rp.length*2),.03,6,closed);
    var rm=new THREE.Mesh(tg,RAILM);rm.castShadow=false;rm.receiveShadow=true;g.add(rm);
  });
  /* 开口两端: 小红白端柱 */
  if(gap>0){
    [-1,1].forEach(function(sg){
      var ex=sg*(gap+.12);
      cyl(g,.06,.09,.42,M(0x9c3a30,{roughness:.7}),ex,.21,b,8);
      sph(g,.09,M(0xf2f2ee,{roughness:.6}),ex,.46,b,1,1,1,10,8);
    });
  }
  return g;
}

/* =========================================================
   1) 钟楼教堂
   ========================================================= */
function church(){
  var g=new THREE.Group();seed(11);
  var WALL=M2('plaster',0xc49c6c,{map:TEXPLASTER,roughness:1}),WALL2=M2('plaster',0xb48a5b,{map:TEXPLASTER,roughness:1});
  var TRIM=M(0x74563a,{roughness:.88});

  /* 台基 + 台面雪 */
  box(g,3.6,.28,3.3,STONE2,0,.14,-.05);
  box(g,3.36,.14,3.06,STONE,0,.32,-.05);
  box(g,3.42,.07,3.12,SNOW,0,.41,-.05);
  for(var q=0;q<8;q++){sph(g,.11+sr()*.05,SNOW,-1.6+q*.46,.42,q%2?1.5:-1.6,1.3,.42,1.3,8,6);}

  /* 主殿(略靠后) */
  var NZ=-.1;
  box(g,2.5,1.9,1.9,WALL,0,1.36,NZ);
  [[-1.25,-.95],[1.25,-.95],[-1.25,.95],[1.25,.95]].forEach(function(c){
    box(g,.17,1.9,.17,TRIM,c[0],1.36,NZ+c[1]);
  });
  box(g,2.62,.1,2.02,TRIM,0,1.04,NZ);
  box(g,2.62,.1,2.02,TRIM,0,2.26,NZ);
  /* 主殿坡屋顶(填实山墙) */
  gable(g,2.95,1.05,2.15,ROOF,0,2.32,NZ,0,{ov:.22,st:.2,fill:WALL,fillD:1.9});
  /* 屋顶雪檐冰锥 */
  icicles(g,-1.1,1.2,-.62,1.2,2.42,4,.14);
  icicles(g,.62,1.2,1.1,1.2,2.42,4,.14);

  /* 中央钟楼 */
  var TZ=.62, TF=TZ+.71;
  box(g,1.42,2.3,1.42,WALL2,0,3.35,TZ);
  box(g,1.56,.14,1.56,TRIM,0,2.36,TZ);
  box(g,1.6,.18,1.6,TRIM,0,4.46,TZ);
  box(g,1.64,.08,1.64,SNOW,0,4.59,TZ);
  [[-1,-1],[1,-1],[-1,1],[1,1]].forEach(function(c){
    box(g,.16,2.3,.16,TRIM,c[0]*.68,3.35,TZ+c[1]*.68);
  });
  /* 塔身隅石(浅色石块, 交错) */
  for(var qy=0;qy<6;qy++){var qx=.71, yy=2.52+qy*.33;
    box(g,qy%2?.2:.14,.2,.07,M(0xd8c19a,{roughness:.9}),qx,yy,TF-.02);
    box(g,qy%2?.14:.2,.2,.07,M(0xd8c19a,{roughness:.9}),-qx,yy,TF-.02);
  }
  /* 钟楼顶层: 拱形钟室(木百叶 + 铜钟) */
  (function(){
    var bg=new THREE.Group();bg.position.set(0,4.06,TF+.02);g.add(bg);
    box(bg,.28,.36,.04,M(0x241b14),0,0,0);
    cyl(bg,.14,.14,.04,M(0x241b14),0,.18,0,16,Math.PI/2);
    var bell=cone(bg,.09,.17,GOLD,0,-.02,.035,14);bell.castShadow=false;
    sph(bg,.065,GOLD,0,-.1,.035,1,.7,1,10,8).castShadow=false;
    sph(bg,.028,GOLD,0,.075,.04,1,1,1,8,6).castShadow=false;
    for(var l3=0;l3<4;l3++){box(bg,.3,.03,.05,WOODD,0,-.15+l3*.085,.055).castShadow=false;}
    box(bg,.07,.46,.1,TRIM,-.18,.05,0);box(bg,.07,.46,.1,TRIM,.18,.05,0);
    cyl(bg,.2,.2,.1,TRIM,0,.21,0,20,Math.PI/2);
    box(bg,.44,.07,.1,TRIM,0,-.2,0);
    sph(bg,.16,SNOW,0,.32,.04,1.3,.4,1.2,10,8);
  })();
  /* 尖塔(两层) + 檐口 */
  cone(g,1.2,2.1,ROOF,0,5.6,TZ,8);
  cone(g,.99,1.95,ROOF2,0,5.59,TZ,8);
  tor(g,1.02,.045,TRIM,0,4.66,TZ,Math.PI/2,0,0,6,8);
  /* 尖塔积雪: 每层 1~2 段贴合锥面的雪檐弧带(厚雪压檐) + 少量补缺雪片 */
  [4.76,5.16,5.56,5.94].forEach(function(y,i){
    var rr=1.2*(6.65-y)/2.1-.03;
    var segs=i<2?2:1, base=sr()*Math.PI*2;
    for(var q=0;q<segs;q++){
      var arc=Math.PI*(.42+sr()*.5), a0=base+q*Math.PI*(segs)+sr()*.5;
      var tube=.05+sr()*.018;
      var tg=new THREE.Mesh(new THREE.TorusGeometry(rr,tube,6,16,arc),SNOW);
      tg.rotation.x=Math.PI/2; tg.rotation.y=-a0; tg.position.set(0,y,TZ);
      tg.castShadow=true; tg.receiveShadow=true; g.add(tg);
      /* 弧带两端收口的雪团 */
      [-.02,arc+.02].forEach(function(aa){
        var ax=Math.cos(a0+aa)*rr, az=TZ+Math.sin(a0+aa)*rr;
        sph(g,tube*1.05,SNOW,ax,y,az,1.2,.7,1,8,6);
      });
    }
    for(var k=0;k<(i<3?3:2);k++){
      var a=k/(i<3?3:2)*Math.PI*2+sr()*2;
      var sw=.1+sr()*.05;
      var el=sph(g,1,SNOW,Math.cos(a)*rr*.99,y-.05,TZ+Math.sin(a)*rr*.99,1,1,1,8,6);
      el.scale.set(sw,.045,sw*.72); el.rotation.y=a+Math.PI/2;
    }
  });
  sph(g,.12,GOLD,0,6.62,TZ);
  sph(g,.06,SNOW,0,6.74,TZ,1,.7,1,8,6);
  box(g,.05,.42,.05,GOLD,0,6.9,TZ);
  box(g,.26,.05,.05,GOLD,0,6.92,TZ);

  /* 钟面(正对 +z) */
  var cg=new THREE.Group();cg.position.set(0,3.44,TF+.04);g.add(cg);
  mesh(cg,new THREE.TorusGeometry(.37,.06,8,26),M(0xcdb592,{roughness:.9}),0,0,0);
  var face=cyl(cg,.32,.32,.05,G(0xfff0c8,0xffd98a,1.05),0,0,.01,26,Math.PI/2);face.castShadow=false;
  tor(cg,.335,.04,GOLD,0,0,.04);
  for(var i=0;i<12;i++){var a=i/12*Math.PI*2;
    var tk=box(cg,.03,i%3===0?.085:.05,.03,IRON,Math.sin(a)*.255,Math.cos(a)*.255,.05);tk.rotation.z=-a;tk.castShadow=false;}
  box(cg,.04,.2,.035,IRON,0,.08,.068).castShadow=false;
  var hh=box(cg,.05,.14,.03,IRON,.045,-.04,.072);hh.rotation.z=-.8;hh.castShadow=false;
  sph(cg,.045,GOLD,0,0,.08);

  /* 前廊(拱门+小山墙, 向前伸出) + 台阶 + 雪 + 花环 + 壁灯 */
  var PZ=1.54;
  box(g,1.22,1.42,.62,WALL2,0,1.02,PZ);
  gable(g,1.5,.62,.72,ROOF,0,1.74,PZ+.02,0,{ov:.14,st:.15,fill:WALL2,fillD:.58});
  box(g,1.12,.16,.36,STONE,0,.42,PZ+.44);
  box(g,1.24,.12,.32,STONE2,0,.3,PZ+.62);
  box(g,1.16,.05,.3,SNOW,0,.44,PZ+.44);
  box(g,1.26,.05,.28,SNOW,0,.345,PZ+.64);
  doorArch(g,0,.84,PZ+.34,.5,.8,0,WOODD);
  lampWall(g,-.74,.98,PZ+.33,0);lampWall(g,.74,.98,PZ+.33,0);
  wreath(g,0,1.9,PZ+.4,.2);
  icicles(g,-.68,PZ+.42,.68,PZ+.42,1.72,5,.12);

  /* 立面窗 */
  winWarm(g,-.98,1.44,.87,.3,.46,0,true);
  winWarm(g,1.0,1.44,.87,.3,.46,0,true);
  /* 塔身正面玫瑰窗(彩色玻璃 + 石环 + 金辐条) */
  (function(){
    var rg=new THREE.Group();rg.position.set(0,2.76,TF+.02);g.add(rg);
    mesh(rg,new THREE.TorusGeometry(.3,.055,8,28),TRIM,0,0,0);
    var cols=[0xd9483f,0xe0a83c,0x2f6b8a,0x2e8a52,0x8a3f9a,0xe0a83c,0x2f6b8a,0xd9483f];
    for(var k2=0;k2<8;k2++){
      var a2=k2/8*Math.PI*2;
      var pd=cyl(rg,.078,.078,.045,G(cols[k2],cols[k2],.75),Math.cos(a2)*.165,Math.sin(a2)*.165,.01,10,Math.PI/2);pd.castShadow=false;
    }
    for(var k3=0;k3<8;k3++){
      var a3=k3/8*Math.PI*2+.39;
      var spn=box(rg,.022,.3,.03,GOLDD,Math.cos(a3)*.15,Math.sin(a3)*.15,.03);spn.rotation.z=a3-Math.PI/2;spn.castShadow=false;
    }
    var core=cyl(rg,.062,.062,.05,G(0xffe0a0,0xffc25a,1.6),0,0,.015,12,Math.PI/2);core.castShadow=false;
    tor(rg,.082,.02,GOLD,0,0,.035);
  })();
  /* 侧面/背面窗 */
  for(var s=-1;s<=1;s+=2){
    winWarm(g,s*1.26,1.44,-.5,.3,.46,s*Math.PI/2,true);
    winWarm(g,s*1.26,1.44,.3,.3,.46,s*Math.PI/2,true);
    winWarm(g,s*1.26,3.56,TZ,.28,.4,s*Math.PI/2,true);
    /* 侧面扶壁 */
    box(g,.18,1.5,.3,TRIM,s*1.34,1.15,NZ);
    box(g,.26,.16,.4,SNOW,s*1.34,1.92,NZ);
  }
  winWarm(g,-.52,1.44,-1.06,.3,.46,Math.PI,true);
  winWarm(g,.52,1.44,-1.06,.3,.46,Math.PI,true);
  wreath(g,0,2.3,-1.1,.16);

  /* 前部两座小角塔 */
  [-1,1].forEach(function(s){
    cyl(g,.3,.36,1.55,WALL2,s*1.34,2.95,.55,10);
    tor(g,.34,.055,TRIM,s*1.34,3.72,.55,Math.PI/2,0,0,6,14);
    tor(g,.36,.04,SNOW,s*1.34,3.79,.55,Math.PI/2,0,0,6,14);
    cone(g,.46,.92,ROOF,s*1.34,4.16,.55,8);
    sph(g,.1,SNOW,s*1.34,4.62,.55,1.35,.55,1.35,8,6);
    sph(g,.06,GOLD,s*1.34,4.7,.55);
    winWarm(g,s*1.34,3.0,.9,.2,.3,0,true);
  });
  return g;
}

/* =========================================================
   2) 风车
   ========================================================= */
function windmill(){
  var g=new THREE.Group();seed(23);
  var STUCCO=M2('plaster',0xcfb68c,{map:TEXPLASTER,roughness:1});
  /* 石基 + 顶部雪圈 */
  cyl(g,1.08,1.18,.34,STONE,0,.17,0,22);
  cyl(g,1.0,1.04,.07,SNOW,0,.39,0,22);
  /* 塔身(收分) */
  cyl(g,.64,.92,2.5,STUCCO,0,1.58,0,22);
  /* 底部石块腰线 + 石带/木箍 */
  cyl(g,.95,.99,.16,STONE,0,.5,0,22);
  [ 1.05,1.55,2.35 ].forEach(function(y,i){
    tor(g,.86-(y/2.5)*.24,.055,i%2?STONE2:WOODD,0,y,0,Math.PI/2,0,0,6,24);
  });
  /* 门槛石 + 雪 */
  box(g,.86,.1,.5,STONE,0,.42,.78);
  box(g,.9,.06,.42,SNOW,0,.5,.78);
  doorArch(g,0,.78,.9,.4,.68,0,WOODD);
  /* 门头小木檐 */
  (function(){
    var aw=box(g,.72,.06,.44,WOODD,0,1.22,1.06);aw.rotation.x=-.28;
    var sw=box(g,.74,.05,.46,SNOW,0,1.265,1.05);sw.rotation.x=-.28;
    icicles(g,-.32,1.13,.32,1.13,1.14,4,.1);
  })();
  lampWall(g,.54,1.06,1.0,0);
  /* 窗 */
  winWarm(g,0,1.84,.8,.3,.4,0,true);
  winWarm(g,.83,1.2,.05,.26,.38,Math.PI/2,true);
  winWarm(g,-.83,1.2,.05,.26,.38,-Math.PI/2,true);
  winWarm(g,0,1.5,-.86,.28,.4,Math.PI,true);
  /* 木撑条 */
  for(var s=-1;s<=1;s+=2){
    box(g,.07,1.2,.07,WOODD,s*.7,1.28,.28,0,0,s*.28);
  }
  /* 观景平台 + 栏杆 */
  cyl(g,.99,.99,.07,WOODD,0,2.62,0,22);
  tor(g,.96,.05,SNOW,0,2.65,0,Math.PI/2,0,0,6,24);
  for(var p=0;p<12;p++){
    var a=p/12*Math.PI*2;
    box(g,.045,.34,.045,WOODD,Math.cos(a)*.92,2.82,Math.sin(a)*.92,0,0,0).rotation.y=-a+Math.PI/2;
  }
  tor(g,.92,.04,WOODD,0,2.99,0,Math.PI/2,0,0,6,26);
  /* 顶盖(褐盖) + 厚雪 */
  cyl(g,.74,.78,.12,WOODD,0,3.05,0,20);
  cone(g,.98,.9,ROOFB,0,3.56,0,18);
  cone(g,.78,.5,SNOW,0,3.68,0,18);
  sph(g,.3,SNOW,0,3.86,0,1,.68,1,12,10);
  sph(g,.075,GOLD,0,4.1,0);
  box(g,.035,.3,.035,GOLD,0,4.24,0);

  /* 帆轴 + 四叶帆(木格 + 帆布 + 雪) */
  var hub=new THREE.Group();hub.position.set(0,3.5,.95);hub.rotation.z=Math.PI/4;hub.name='millHub';g.add(hub);
  mesh(hub,new THREE.CylinderGeometry(.16,.18,.36,12),WOODD,0,0,0,Math.PI/2,0,0);
  tor(hub,.17,.035,IRON,0,0,.16);
  sph(hub,.09,GOLD,0,0,.22);
  for(var k=0;k<4;k++){
    var arm=new THREE.Group();arm.rotation.z=k*Math.PI/2;hub.add(arm);
    box(arm,.085,2.0,.07,WOODD,0,1.2,0);
    box(arm,.46,1.58,.04,CREAM,.25,1.3,0);
    /* 帆布横档(细木条压在帆面上) */
    for(var r=0;r<5;r++){box(arm,.5,.045,.075,WOODD,.24,.56+r*.38,0);}
    box(arm,.045,1.58,.075,WOODD,.49,1.3,0);
    box(arm,.035,1.58,.07,WOODD,.02,1.3,0);
    sph(arm,.1,SNOW,.25,2.02,0,1.45,.4,.8,8,6);
    sph(hub,.05,SNOW,0,1.5,-.02,1,.6,.8,8,6);
  }
  /* 地面雪堆 */
  sph(g,.3,SNOW,.95,.06,.66,1.4,.35,1.2,10,7);
  sph(g,.24,SNOW,-.9,.05,-.6,1.4,.35,1.2,10,7);
  return g;
}

/* =========================================================
   3) 木屋商铺
   ========================================================= */
function chalet(){
  var g=new THREE.Group();seed(37);
  /* 石基 + 台面雪 */
  box(g,2.9,.26,2.3,STONE2,0,.13,0);
  box(g,2.7,.1,2.1,STONE,0,.27,0);
  box(g,2.82,.07,2.22,SNOW,0,.3,0);
  for(var q=0;q<7;q++)sph(g,.11+sr()*.04,SNOW,-1.25+q*.42,.31,q%2?.97:-1.02,1.3,.45,1.3,8,6);
  /* 一层(灰泥) + 木骨架 */
  box(g,2.5,1.2,1.95,PLASTER,0,.94,0);
  [[-1.25,-.97],[1.25,-.97],[-1.25,.97],[1.25,.97]].forEach(function(c){box(g,.14,1.2,.14,WOODD,c[0],.94,c[1]);});
  box(g,2.56,.1,2.02,WOODD,0,1.04,0);
  box(g,2.6,.12,2.06,WOODD,0,1.56,0);
  /* 一层斜撑木条 */
  [-1,1].forEach(function(s){box(g,.07,.62,.07,WOODD,s*1.22,1.3,.99,0,0,-s*.5);});
  /* 二层(木) 挑出 */
  box(g,2.4,.92,1.84,WOOD,0,2.08,0);
  box(g,2.46,.08,1.9,WOODD,0,2.01,0);
  box(g,2.46,.08,1.9,WOODD,0,2.54,0);
  /* 屋顶(山墙填实, 关门板) */
  gable(g,3.02,1.04,2.36,ROOFB,0,2.6,.02,0,{ov:.2,st:.2,fill:WOOD,fillD:1.84,th:.12});
  /* 山墙竖向板条 */
  for(var b2=-3;b2<=3;b2++){box(g,.04,.6,.03,WOODD,b2*.2,2.95,.955,0,0,0);}
  /* 山墙圆窗/拱窗 */
  winWarm(g,0,2.84,.955,.26,.3,0,true);
  /* 烟囱(石) */
  box(g,.34,1.05,.34,STONE,.82,3.44,-.42);
  box(g,.46,.12,.46,STONE2,.82,4.0,-.42);
  box(g,.5,.07,.5,SNOW,.82,4.09,-.42);
  sph(g,.22,SNOW,.82,4.12,-.42,1.15,.5,1.15,10,8);
  (function(){var sp=new THREE.Object3D();sp.name='smokePoint';sp.position.set(.82,4.34,-.42);g.add(sp);})();
  /* 二层窗 + 百叶窗(绿) */
  [-1,1].forEach(function(s){
    winWarm(g,s*.56,2.12,1.0,.34,.46,0,true);
    box(g,.12,.5,.05,ROOFG,s*.56+s*.32,2.12,1.0);
    for(var k=0;k<3;k++)box(g,.08,.035,.055,WOODD,s*.56+s*.32,2.0+k*.12,1.01);
    winWarm(g,s*1.22,2.12,.25,.3,.44,s*Math.PI/2,true);
    winWarm(g,s*1.22,2.12,-.5,.3,.44,s*Math.PI/2,true);
    box(g,.05,.5,.11,ROOFG,s*1.23,2.12,.25+s*.27);
  });
  winWarm(g,-.5,2.12,-.94,.32,.44,Math.PI,true);
  winWarm(g,.5,2.12,-.94,.32,.44,Math.PI,true);

  /* 一层: 大橱窗 + 门 */
  winWarm(g,-.42,.88,1.0,.92,.54,0,false);
  box(g,1.0,.16,.24,WOODD,-.42,.5,1.08);
  for(var i=0;i<5;i++)sph(g,.075,i%2?RED:GREEN,-.8+i*.19,.6,1.1,1,.8,1,8,6);
  doorArch(g,.82,.66,1.02,.42,.82,0,WOODD);
  /* 门板小窗(暖光) */
  var dw=box(g,.22,.24,.03,GLASS,.82,.86,1.085);dw.castShadow=false;
  box(g,.3,.05,.05,WOODD,.82,.7,1.09);
  /* 门口石阶 */
  box(g,1.06,.12,.34,STONE,.82,.3,1.24);
  box(g,.94,.05,.3,SNOW,.82,.38,1.24);
  /* 红白条纹遮阳篷(橱窗上方) + 扇贝边 */
  (function(){
    var aw=new THREE.Group();aw.position.set(-.42,1.36,1.36);aw.rotation.x=.42;g.add(aw);
    for(var j=0;j<8;j++){box(aw,.155,.05,.68,j%2?CREAM:RED,-.54+j*.155+.05,0,0);}
    var va=new THREE.Group();va.position.set(-.42,1.24,1.66);g.add(va);
    for(var k=0;k<8;k++){
      var col=k%2?CREAM:RED, cx=-.54+k*.155+.05;
      box(va,.155,.15,.04,col,cx,-.03,0);
      var sc=cyl(va,.077,.077,.04,col,cx,-.105,0,12,Math.PI/2);sc.castShadow=false;
    }
    box(g,1.36,.05,.05,WOODD,-.42,1.54,1.22);
  })();
  /* 门旁壁灯 + 门花环 */
  lampWall(g,1.2,.98,.92,0);
  wreath(g,.82,1.26,1.1,.13);
  /* 二层阳台(整面) + 彩灯 + 松枝 */
  (function(){
    box(g,2.2,.07,.4,WOODD,0,1.62,1.06);
    [-.95,.95].forEach(function(x){box(g,.07,.4,.07,WOODD,x,1.44,.98,0,0,0);});
    for(var k=0;k<9;k++)box(g,.05,.3,.05,WOODD,-.88+k*.22,1.79,1.22);
    box(g,2.1,.06,.06,WOODD,0,1.95,1.22);
    for(var l=0;l<10;l++){
      var gx=-.95+l*.21, gy=1.92+Math.sin(l*1.7)*.03;
      sph(g,.05,l%2?GREEN:0x3e8a5a,gx,gy-.02,1.25,1.5,.8,1,6,5);
    }
    for(var t=0;t<7;t++){
      var bb=sph(g,.034,G(0xffe2a0,0xffb84d,3),-.84+t*.28,1.99+((t%2)*.03),1.265,1,1,1,6,5);bb.castShadow=false;
    }
  })();
  /* 二层窗下花箱 */
  [-1,1].forEach(function(s){
    box(g,.46,.12,.17,WOODD,s*.56,1.82,1.09);
    for(var fx=0;fx<3;fx++)sph(g,.055,fx%2?RED:GREEN,s*.56-.14+fx*.14,1.9,1.11,1,.8,1,8,6);
  });
  /* 铁艺挑臂 + 悬挂小店招(木牌+金星) */
  box(g,.04,.04,.56,IRON,1.06,2.04,1.22);
  var sc2=box(g,.03,.16,.03,IRON,.92,2.11,1.22);sc2.rotation.z=.6;
  box(g,.05,.34,.46,WOODD,1.06,1.82,1.3);
  box(g,.07,.26,.36,CREAM,1.06,1.82,1.3);
  sph(g,.08,GOLDD,1.06,1.82,1.3,1,1,.45,10,8);
  sph(g,.025,RED,1.06,1.82,1.345,1,1,1,6,5);
  /* 屋檐冰锥 */
  icicles(g,-1.32,1.16,-.68,1.16,2.6,4,.14);
  icicles(g,.68,1.16,1.32,1.16,2.6,4,.14);
  return g;
}

/* =========================================================
   4) 中央圣诞树
   ========================================================= */
function xmasTree(){
  var g=new THREE.Group();seed(53);
  /* 雪丘 + 边缘雪团 */
  sph(g,1.74,SNOW,0,.02,0,1,.14,1,24,12);
  for(var m=0;m<9;m++){var ma=m/9*Math.PI*2+.3;sph(g,.15+sr()*.05,SNOW,Math.cos(ma)*1.55,.05,Math.sin(ma)*1.55,1.3,.4,1.3,8,6);}
  sph(g,.6,SNOW2,0,.06,1.48,1.3,.16,1,14,10);
  /* 树干 */
  cyl(g,.2,.34,.85,TRUNK,0,.42,0,12);
  /* 层叠树冠: 每层微偏移+自转; 彩灯/红珠/彩球都按"该层锥面参数"定位, 保证贴在树面上不悬空 */
  var tiers=[[1.42,1.16,.52,.05,0],[1.28,1.1,1.08,-.04,1],[1.1,1.04,1.68,.05,2],[.92,.98,2.26,-.04,1],[.74,.9,2.82,.03,2],[.56,.84,3.34,-.02,1],[.38,.78,3.8,.02,0]];
  var balls=[0xc2242e,0xc2242e,0xdb9f3a,0x2f7a4f,0xe9d9b8,0x2c4a73];
  tiers.forEach(function(t,i){
    var r=t[0],h=t[1],y=t[2],ox=t[3],oz=0;
    cone(g,r,h,i%2?GREEN:GREEND,ox,y+h/2,oz,20,t[4]*1.3);
    /* 该层锥面上的积雪团 */
    var n=i<2?5:(i<5?4:3);
    for(var k=0;k<n;k++){
      var a=k/n*Math.PI*2+i*1.7+sr()*.6, fs=.1+sr()*.16, rr=r*(1-fs)*(.95+sr()*.05);
      sph(g,.15+sr()*.06,SNOW,ox+Math.cos(a)*rr,y+h*fs,oz+Math.sin(a)*rr,1.45,.4,1.25,8,6);
    }
    /* 该层面上的彩灯(暖黄) + 红珠串 */
    var cnt=[22,20,18,16,13,11,8][i];
    for(var b=0;b<cnt;b++){
      var ba=b/cnt*Math.PI*2+i*.7+(sr()-.5)*.2, fs2=.24+sr()*.56, r2=r*(1-fs2)*1.05;
      var px=ox+Math.cos(ba)*r2, py=y+h*fs2, pz=oz+Math.sin(ba)*r2;
      if(b%2===0){var lb=sph(g,.047,G(0xffe6ad,0xffc25a,3.6),px,py,pz,1,1,1,6,5);lb.castShadow=false;}
      else{sph(g,.048,M(0xc2242e,{roughness:.45}),px,py,pz,1.25,.92,1.25,6,5).castShadow=false;}
    }
    /* 大彩球(每层 2-3 个) */
    var nb=i<5?4:3;
    for(var d=0;d<nb;d++){
      var da=sr()*Math.PI*2, fs3=.28+sr()*.3, r3=r*(1-fs3)*1.04;
      var col=balls[sr()*balls.length|0];
      var bx=ox+Math.cos(da)*r3, by=y+h*fs3, bz=oz+Math.sin(da)*r3;
      var bm=sph(g,.11+sr()*.035,M(col,{roughness:.28,metalness:.3,emissive:col,emissiveIntensity:.18}),bx,by,bz,1,1.08,1,12,9);
      bm.castShadow=false;
      sph(g,.028,GOLDD,bx,by+.075,bz,1,1,1,6,5);
    }
  });
  sph(g,.15,SNOW,0,4.66,0,1,.75,1,10,8);

  /* 金色顶星(双面星 + 中心亮球) */
  var s=new THREE.Shape();
  for(var k=0;k<10;k++){var rr=k%2?.17:.4,a=k/10*Math.PI*2-Math.PI/2;var px=Math.cos(a)*rr,py=Math.sin(a)*rr;k?s.lineTo(px,py):s.moveTo(px,py);}
  s.closePath();
  var star=mesh(g,new THREE.ExtrudeGeometry(s,{depth:.09,bevelEnabled:true,bevelSize:.028,bevelThickness:.028}),G(0xffd15a,0xffb02a,3.4),0,4.99,0);
  star.scale.setScalar(.86);star.castShadow=false;
  sph(g,.085,G(0xfff6d4,0xffdf8a,4.8),0,4.99,.09,1,1,.6,10,8).castShadow=false;
  /* 星芒光晕(叠加 sprite, 自发光经辉光后会亮成一团暖光) */
  (function(){
    var hc=document.createElement('canvas');hc.width=hc.height=96;var hx=hc.getContext('2d');
    var hg=hx.createRadialGradient(48,48,1,48,48,46);
    hg.addColorStop(0,'rgba(255,240,190,.95)');hg.addColorStop(.22,'rgba(255,214,120,.6)');
    hg.addColorStop(.55,'rgba(255,190,90,.16)');hg.addColorStop(1,'rgba(255,170,70,0)');
    hx.fillStyle=hg;hx.fillRect(0,0,96,96);
    /* 十字星芒 */
    hx.strokeStyle='rgba(255,236,180,.55)';hx.lineWidth=2;hx.beginPath();
    hx.moveTo(48,6);hx.lineTo(48,90);hx.moveTo(6,48);hx.lineTo(90,48);hx.stroke();
    hx.strokeStyle='rgba(255,236,180,.28)';hx.lineWidth=1.4;hx.beginPath();
    hx.moveTo(22,22);hx.lineTo(74,74);hx.moveTo(74,22);hx.lineTo(22,74);hx.stroke();
    var ht=new THREE.CanvasTexture(hc);
    var hs=new THREE.Sprite(new THREE.SpriteMaterial({map:ht,transparent:true,opacity:.85,depthWrite:false,blending:THREE.AdditiveBlending}));
    hs.position.set(0,5.0,0);hs.scale.set(1.55,1.55,1);g.add(hs);
  })();

  /* 树底礼物(环状摆开, 高低错落) */
  var gs=[[-1.5,.5,.38,0xb62a33,0xe8c77a,.4],[1.47,.58,.34,0x2f6b46,0xe8c77a,-.3],[-.58,1.56,.3,0x2c4a73,0xf0e2c4,.15],[.7,1.54,.27,0xb62a33,0xf0e2c4,-.5],[-1.22,1.24,.26,0xe8c77a,0x8a1c25,.8],[.24,1.7,.33,0xe8c77a,0xb62a33,0],[1.24,1.3,.22,0xb62a33,0xe8c77a,.3],[-.24,1.73,.2,0x2f6b46,0xe8c77a,-.2],[1.0,.9,.24,0x2c4a73,0xf0e2c4,.7]];
  gs.forEach(function(q){gift(g,q[0],.15,q[1],q[2],q[3],q[4],q[5])});
  return g;
}

/* =========================================================
   5) 集市摊位
   ========================================================= */
function stall(){
  var g=new THREE.Group();seed(71);
  /* 雪地地台 + 雪团 */
  box(g,2.34,.12,1.64,SNOW,0,.06,0);
  for(var l=0;l<6;l++){sph(g,.13+sr()*.05,SNOW,1.1-l*.42,.08,(l%2?.74:-.74),1.5,.4,1.2,8,6);}
  /* 木柜台 */
  box(g,1.86,.62,.92,WOOD,0,.43,0);
  for(var i=0;i<7;i++)box(g,.05,.56,.05,WOODD,-.78+i*.26,.43,.47);
  box(g,2.0,.09,1.06,WOODD,0,.79,0);
  box(g,1.9,.1,.06,WOODL,0,.36,.48);
  /* 四柱 */
  [[-.95,-.5],[-.95,.52],[.95,-.5],[.95,.52]].forEach(function(c,i){
    box(g,.085,i>1?1.42:1.3,.085,WOODD,c[0],.8+(i>1?.66:.6),c[1]);
    box(g,.13,.06,.13,WOODD,c[0],.86+(i>1?.66:.6),c[1]);
  });
  /* 顶棚: 红白条纹(前低后高) */
  var ang=.3, midY=1.87, midZ=.02, depth=1.42;
  for(var s=0;s<8;s++){
    var m=s%2?CREAM:RED;
    mesh(g,new THREE.BoxGeometry(.235,.06,depth),m,-.822+s*.235,midY,midZ,ang,0,0);
  }
  /* 顶棚后封边 */
  box(g,1.95,.09,.08,WOODD,0,2.08,-.7);
  /* 前沿垂帘(红白条 + 扇贝圆边) */
  for(var v=0;v<8;v++){
    var col=v%2?CREAM:RED, vx=-.822+v*.235;
    box(g,.235,.17,.045,col,vx,1.575,.72);
    var sc=cyl(g,.1175,.1175,.045,col,vx,1.49,.72,14,Math.PI/2);sc.castShadow=false;
  }
  box(g,1.95,.05,.07,WOODD,0,1.675,.72);
  /* 垂帘下一串暖光小灯泡 */
  for(var bl=0;bl<6;bl++){
    var bx=-.82+bl*.33;
    var wire=sph(g,.018,IRON,bx,1.475,.735,1,1,1,6,5);
    var bulb=sph(g,.045,G(0xffe0a0,0xffb04a,3.0),bx,1.43,.74,1,1,1,8,6);bulb.castShadow=false;
  }
  /* 顶棚积雪(后脊长雪 + 檐上雪块) */
  mesh(g,new THREE.BoxGeometry(1.88,.11,.32),SNOW,0,2.09,-.57,0,0,0);
  mesh(g,new THREE.CylinderGeometry(.085,.085,1.88,8),SNOW,0,2.12,-.57,0,0,Math.PI/2);
  icicles(g,-.9,.66,-.05,.66,1.48,5,.1);
  icicles(g,.08,.66,.9,.66,1.48,5,.1);
  /* 内部背板(暖光) + 木架 */
  var bp=box(g,1.72,.86,.04,M(0xf0c184,{roughness:.9,emissive:0xff9a3c,emissiveIntensity:.34}),0,1.28,-.5);bp.castShadow=false;
  box(g,1.76,.05,.08,WOODD,0,.86,-.47);
  box(g,1.76,.05,.08,WOODD,0,1.42,-.47);
  /* 背架上的罐子 */
  [[-.6,.87,0xd9a25a],[-.36,.87,0xb62a33],[-.14,.87,0x3f7a52],[.12,1.44,0xe0a34b],[.36,1.44,0xb62a33],[.6,1.44,0x3f7a52]].forEach(function(q){
    cyl(g,.07,.07,.15,M(q[2],{roughness:.3}),q[0],q[1]+.075,-.42,10);
    cyl(g,.05,.05,.04,M(0xf0e2c4),q[0],q[1]+.17,-.42,10);
  });
  /* 柜台货品: 礼物 / 罐子 / 糖盘 / 姜饼 / 彩球碗 */
  gift(g,-.68,.84,.05,.26,0xb62a33,0xf0e2c4,.2);
  gift(g,-.38,.84,-.08,.2,0x2f6b46,0xe8c77a,-.3);
  [[-.02,.86,.12,0xe0a34b],[.16,.86,0,0xb62a33],[.3,.86,.14,0x3f7a52]].forEach(function(q){
    cyl(g,q[2],q[2],.2,M(q[3],{roughness:.3}),q[0],q[1]+.06,q[2]?q[2]:0,10);
    cyl(g,q[2]*.7,q[2]*.7,.05,M(0xf0e2c4),q[0],q[1]+.185,q[2]?q[2]:0,10);
  });
  cyl(g,.16,.16,.035,CREAM,.52,.84,.2,16);
  for(var d=0;d<5;d++)sph(g,.05,M(d%2?0xb62a33:0xd9a25a,{roughness:.7}),.44+d*.04,.87,.14+((d%2)*.07),1,.6,1,8,6);
  sph(g,.09,M(0xb0713a,{roughness:.7}),.62,.93,.1,1,1,.45,10,8);
  /* 彩球小碗 */
  cyl(g,.13,.1,.07,M(0x2c4a73,{roughness:.5}),.7,.88,-.2,14);
  [[.66,.92,-.22,0xc2242e],[.73,.92,-.18,0xe8c77a],[.69,.92,-.15,0x2f6b46]].forEach(function(q){sph(g,.05,q[3],q[0],q[1],q[2],1,1,1,8,6);});
  /* 侧边挂星星 + 小招牌 */
  sph(g,.055,G(0xffe2a0,0xffb84d,3),-.94,1.65,.7,1,1,1,6,5).castShadow=false;
  box(g,.05,.4,.05,WOODD,.98,1.5,-.68);
  box(g,.4,.26,.05,WOODD,.98,1.72,-.68,0,0,0);
  box(g,.32,.18,.055,CREAM,.98,1.72,-.676);
  sph(g,.04,GOLDD,.98,1.72,-.64,1,1,.5,8,6);
  /* 糖果手杖 + 彩球挂饰串 */
  candyCane(g,-.42,.86,.24,.36,.2);
  candyCane(g,.78,.86,.06,.32,-.25);
  for(var og=0;og<7;og++){
    var ox2=-.66+og*.22, oy2=1.455-Math.sin(og/6*Math.PI)*.05;
    var och=[0xc2242e,0x2f8a52,0xe8c77a,0x2c6a9a][og%4];
    var ob=sph(g,.05,M(och,{roughness:.35,metalness:.2}),ox2,oy2,.79,1,1.15,1,8,6);ob.castShadow=false;
    sph(g,.018,GOLDD,ox2,oy2+.062,.79,1,1,1,6,5);
  }
  return g;
}

/* =========================================================
   6) 雪人 (精修)
   ========================================================= */
function snowman(){
  var g=new THREE.Group();seed(89);
  var SN=M2('snow',0xf7fafc,{roughness:1}),COAL=M(0x14161a,{roughness:.92});
  var PINK=M(0xe9a3a3,{roughness:.85});
  /* 脚边雪堆 + 雪块 */
  sph(g,.55,SNOW2,0,0,0,1.25,.2,1.15,18,10);
  /* 三球 */
  sph(g,.44,SN,0,.42,0,1,.95,1,26,20);
  sph(g,.31,SN,0,.98,.01,1,.96,1,26,20);
  sph(g,.23,SN,0,1.45,.02,1,1,1,26,20);
  /* 眼睛 + 高光 + 腮红 */
  sph(g,.027,COAL,-.08,1.52,.206,1,1,.8,8,6);
  sph(g,.027,COAL,.08,1.52,.206,1,1,.8,8,6);
  sph(g,.008,M(0xffffff),-.071,1.53,.22,1,1,1,6,5);
  sph(g,.008,M(0xffffff),.089,1.53,.22,1,1,1,6,5);
  sph(g,.05,PINK,-.125,1.43,.165,1,.62,.45,10,7);
  sph(g,.05,PINK,.125,1.43,.165,1,.62,.45,10,7);
  /* 胡萝卜鼻(带环形刻纹) */
  var nose=cone(g,.05,.25,M(0xe8791c,{roughness:.7}),0,1.45,.35,12);nose.rotation.x=Math.PI/2;
  /* 煤嘴(微笑弧) */
  [[-.1,1.372],[-.05,1.352],[0,1.346],[.05,1.352],[.1,1.372]].forEach(function(q){
    sph(g,.019,COAL,q[0],q[1],.228-Math.abs(q[0])*.24,1,1,.8,6,5);
  });
  /* 纽扣 */
  [[1.04,.305],[.96,.308],[.88,.3]].forEach(function(q){sph(g,.034,COAL,0,q[0],q[1],1,1,.55,8,6);});
  sph(g,.032,COAL,0,.59,.398,1,1,.55,8,6);
  sph(g,.032,COAL,0,.48,.409,1,1,.55,8,6);
  /* 红围巾: 围脖 + 条纹 + 垂带 + 流苏 */
  var scarfM=M(0xb62a33,{roughness:.9}),scarfD=M(0x8a1c25,{roughness:.9}),scarfC=M(0xf0e2c4,{roughness:.9});
  tor(g,.2,.062,scarfM,0,1.225,.02,Math.PI/2,0,0,10,24);
  sph(g,.2,scarfM,0,1.225,.02,1.16,.42,1.16,16,9);
  tor(g,.19,.045,scarfD,0,1.18,.02,Math.PI/2,0,0,8,22);
  tor(g,.196,.018,scarfC,0,1.242,.02,Math.PI/2,0,0,6,22);
  var tail=box(g,.13,.38,.065,scarfM,.2,1.0,.17,0,0,.18);
  box(g,.135,.05,.07,scarfC,.215,.94,.172,0,0,.18);
  box(g,.135,.05,.07,scarfD,.235,.83,.174,0,0,.18);
  for(var fr=0;fr<4;fr++){box(g,.022,.07,.05,scarfD,.265+fr*.03,.78,.176,0,0,.18);}
  /* 树枝手 + 分叉 + 雪 */
  var armM=M(0x5a3a20,{roughness:.95});
  for(var s=-1;s<=1;s+=2){
    var ag=new THREE.Group();ag.position.set(s*.27,1.04,.03);ag.rotation.z=s>0?.95:Math.PI-.95;g.add(ag);
    box(ag,.54,.055,.055,armM,.27,0,0);
    box(ag,.06,.06,.06,armM,.4,0,0);
    var t1=box(ag,.24,.045,.045,armM,.58,.05,0);t1.rotation.z=.62;
    var t2=box(ag,.22,.04,.04,armM,.54,-.06,.01);t2.rotation.z=-.5;
    var t3=box(ag,.14,.035,.035,armM,.62,.12,.02);t3.rotation.z=.25;
    sph(ag,.034,SNOW,.5,.02,0,1.6,.62,1.2,8,6);
  }
  /* 黑礼帽 + 红帽带 + 金扣 + 积雪 + 冬青 */
  cyl(g,.285,.285,.045,COAL,0,1.7,.02,24);
  cyl(g,.185,.218,.34,COAL,0,1.88,.02,24);
  cyl(g,.202,.202,.07,RED,0,1.75,.02,24);
  box(g,.07,.07,.03,GOLD,0,1.75,.225);
  sph(g,.31,SNOW,0,1.728,.02,1,.13,1,16,8);
  sph(g,.18,SNOW,0,2.06,.02,1.12,.36,1.12,12,8);
  sph(g,.055,GREEND,.16,1.79,.2,1.3,.6,1,8,6);
  sph(g,.055,GREEND,.2,1.75,.21,.8,.6,1.3,8,6);
  sph(g,.036,RED,.2,1.84,.2,1,1,.8,8,6);
  sph(g,.03,RED,.13,1.83,.21,1,1,.8,8,6);
  return g;
}

/* =========================================================
   7) 圣诞老人 (精修: 车削红袍、弯臂挥手、卷胡、袋子、信封)
   ========================================================= */
function santa(){
  var g=new THREE.Group();seed(101);
  var REDS=M(0xb2252e,{roughness:.78}),WHITE=M(0xf7fafc,{roughness:.92});
  var SKIN=M(0xf2c4a0,{roughness:.72}),COAL=M(0x15171b,{roughness:.92});
  var BLK=M(0x23201e,{roughness:.75}),PINK=M(0xe89a8a,{roughness:.8});
  var FUR=M(0xf3f6fa,{roughness:.95});
  /* 雪地底座 */
  sph(g,.56,SNOW2,0,0,.02,1.15,.16,1.05,18,10);
  /* 双腿 + 靴子 */
  [-1,1].forEach(function(s){
    cyl(g,.115,.13,.36,REDS,s*.17,.46,0,14);
    tor(g,.132,.048,FUR,s*.17,.32,0,Math.PI/2,0,0,8,16);
    box(g,.23,.16,.3,BLK,s*.17,.1,.05);
    sph(g,.13,BLK,s*.17,.1,.24,1,.82,1,12,9);
    box(g,.25,.04,.42,M(0x15110f,{roughness:.85}),s*.17,.025,.1);
  });
  /* 红袍(车削轮廓, 双面防翻面) */
  var pts=[[.46,.36],[.52,.5],[.53,.68],[.5,.86],[.43,1.02],[.33,1.12],[.2,1.17],[.14,1.19]];
  var profile=pts.map(function(q){return new THREE.Vector2(q[0],q[1]);});
  mesh(g,new THREE.LatheGeometry(profile,28),M(0xb2252e,{roughness:.78,side:THREE.DoubleSide}),0,0,0);
  /* 下摆白毛边 + 绒球 */
  tor(g,.46,.062,FUR,0,.38,0,Math.PI/2,0,0,10,28);
  for(var h=0;h<16;h++){var ha=h/16*Math.PI*2;sph(g,.052,FUR,Math.cos(ha)*.465,.35,Math.sin(ha)*.465,1,1.05,1,6,5);}
  /* 前襟白毛边 + 金扣 */
  box(g,.08,.68,.05,FUR,0,.85,.46,0,-.12,0);
  for(var f2=0;f2<13;f2++){sph(g,.038,FUR,0,.54+f2*.052,.515-f2*.009,1.55,1,.85,6,5);}
  [[.82,.49],[.93,.456],[1.03,.43]].forEach(function(q){sph(g,.048,GOLD,0,q[0],q[1],1,1,.62,10,8);});
  /* 黑腰带 + 金扣 */
  cyl(g,.532,.545,.13,BLK,0,.72,0,30);
  box(g,.21,.21,.06,GOLD,0,.72,.515);
  box(g,.135,.135,.07,BLK,0,.72,.524);
  box(g,.055,.15,.08,GOLD,0,.72,.53);
  /* 白毛披肩领 */
  tor(g,.3,.095,FUR,0,1.15,0,Math.PI/2,0,0,10,26);
  for(var c=0;c<10;c++){var ca=c/10*Math.PI*2;sph(g,.075,FUR,Math.cos(ca)*.3,1.13,Math.sin(ca)*.3,1.1,1,1.1,8,6);}
  /* 右臂举起挥手(上臂+前臂两段) */
  (function(){
    var ag=new THREE.Group();ag.position.set(.33,1.06,.02);ag.rotation.z=.95;g.add(ag);
    mesh(ag,new THREE.CylinderGeometry(.1,.115,.36,14),REDS,.17,0,0,0,0,Math.PI/2);
    sph(ag,.105,REDS,.34,0,0,1,1,1,12,10);
    var fa=new THREE.Group();fa.position.set(.34,0,0);fa.rotation.z=.5;ag.add(fa);
    mesh(fa,new THREE.CylinderGeometry(.088,.1,.32,14),REDS,.15,0,0,0,0,Math.PI/2);
    mesh(fa,new THREE.CylinderGeometry(.115,.115,.085,14),FUR,.275,0,0,0,0,Math.PI/2);
    sph(fa,.105,REDS,.38,0,0,1.05,.95,1.05,14,12);
    sph(fa,.05,REDS,.4,.05,.08,1,1,1,8,6);
  })();
  /* 左臂下垂 + 手里信封 */
  (function(){
    var ag=new THREE.Group();ag.position.set(-.33,1.06,.02);ag.rotation.z=Math.PI+.45;g.add(ag);
    mesh(ag,new THREE.CylinderGeometry(.1,.115,.34,14),REDS,.16,0,0,0,0,Math.PI/2);
    sph(ag,.105,REDS,.32,0,0,1,1,1,12,10);
    var fa=new THREE.Group();fa.position.set(.32,0,0);fa.rotation.z=-.3;ag.add(fa);
    mesh(fa,new THREE.CylinderGeometry(.088,.1,.3,14),REDS,.14,0,0,0,0,Math.PI/2);
    mesh(fa,new THREE.CylinderGeometry(.115,.115,.085,14),FUR,.265,0,0,0,0,Math.PI/2);
    sph(fa,.1,REDS,.36,0,0,1,.95,1.05,14,12);
    var env=new THREE.Group();env.position.set(.46,-.02,-.13);env.rotation.set(.25,.35,.3);fa.add(env);
    box(env,.3,.025,.2,CREAM,0,0,0);
    box(env,.3,.03,.03,M(0xd9c59f),0,0,.085);
    sph(env,.03,RED,0,.018,0,1,1,.8,8,6);
  })();
  /* 头 + 脸 */
  sph(g,.215,SKIN,0,1.36,.03,1,1,1,24,18);
  sph(g,.05,PINK,-.115,1.34,.17,1,.75,.55,10,8);
  sph(g,.05,PINK,.115,1.34,.17,1,.75,.55,10,8);
  sph(g,.062,M(0xeaa58f,{roughness:.7}),0,1.35,.25,1,.95,.95,12,10);
  sph(g,.027,COAL,-.078,1.435,.21,1,1,.7,8,6);
  sph(g,.027,COAL,.078,1.435,.21,1,1,.7,8,6);
  sph(g,.009,M(0xffffff),-.07,1.446,.228,1,1,1,6,5);
  sph(g,.009,M(0xffffff),.086,1.446,.228,1,1,1,6,5);
  var br1=box(g,.09,.026,.03,WHITE,-.085,1.492,.2);br1.rotation.z=.22;
  var br2=box(g,.09,.026,.03,WHITE,.085,1.492,.2);br2.rotation.z=-.22;
  /* 白胡子: 主体 + 卷尖 + 鬓角 + 两撇小胡 */
  sph(g,.21,WHITE,0,1.19,.15,1.14,1.1,.82,20,14);
  for(var t=0;t<5;t++){
    var tx=(t-2)*.085;
    sph(g,.075,WHITE,tx,1.01+Math.abs(t-2)*.028,.17-Math.abs(t-2)*.03,1,.95,.8,10,8);
  }
  [-1,1].forEach(function(s){
    sph(g,.07,WHITE,s*.2,1.3,.07,.75,1.15,.8,10,8);
    sph(g,.085,WHITE,s*.072,1.3,.245,1.3,.58,.72,10,8);
  });
  /* 红帽: 四段渐细弯折帽筒(自然下垂) + 白毛帽檐 + 绒球 + 积雪 */
  var hatRoot=new THREE.Group();hatRoot.position.set(0,1.575,.02);hatRoot.rotation.z=.05;g.add(hatRoot);
  tor(hatRoot,.235,.068,FUR,0,0,0,Math.PI/2,0,0,10,28);
  for(var cm=0;cm<12;cm++){var cma=cm/12*Math.PI*2;sph(hatRoot,.056,FUR,Math.cos(cma)*.262,0,Math.sin(cma)*.262,1,1.15,1,8,6);}
  (function(){
    var pv=hatRoot, specs=[[0,0,.228,.172,.15],[.28,.15,.172,.126,.14],[.55,.14,.126,.08,.135],[.95,.135,.08,.046,.13]];
    for(var hs=0;hs<specs.length;hs++){
      var sp=specs[hs];
      var g2=new THREE.Group();g2.position.set(0,sp[1],0);g2.rotation.z=sp[0];pv.add(g2);
      mesh(g2,new THREE.CylinderGeometry(sp[3],sp[2],sp[4],22),REDS,0,sp[4]/2,0);
      if(hs===1)sph(g2,.055,SNOW,.07,.07,.1,1.3,.4,1.1,8,6);
      if(hs===2)sph(g2,.048,SNOW,-.05,.07,-.07,1.3,.4,1.1,8,6);
      pv=g2;
    }
    sph(pv,.108,FUR,0,.16,0,1,1,1,16,12);
    sph(pv,.068,FUR,.05,.19,.04,1.1,1,1,10,8);
  })();
  /* 背后大礼物袋 */
  sph(g,.32,M(0x9c6d38,{roughness:.95}),-.06,.84,-.36,1.05,1.08,.85,18,14);
  sph(g,.24,M(0xa9793f,{roughness:.95}),-.12,1.08,-.34,1,.9,.88,16,12);
  cyl(g,.07,.085,.13,M(0x8a5f2e,{roughness:.95}),-.14,1.24,-.34,10);
  sph(g,.045,GOLDD,-.14,1.31,-.34);
  box(g,.16,.15,.15,M(0xb62a33,{roughness:.7}),.08,1.28,-.42,0,.35,0);
  box(g,.17,.035,.16,GOLDD,.08,1.36,-.42,0,.35,0);
  return g;
}

/* =========================================================
   8) 小火车 (精修: 楔形排障器+缓冲梁, 扶手, 轮辐, 连杆, 雪埂)
   ========================================================= */
function train(opts){
  var g=new THREE.Group();seed(131);
  var noTrack=!!(opts&&opts.noTrack);
  var BLK=M(0x23262b,{roughness:.55,metalness:.4});
  var IRO2=M(0x3a3f46,{roughness:.45,metalness:.6});
  var EN=M(0x1e5a3c,{roughness:.6,metalness:.15}),EN2=M(0x164a30,{roughness:.6,metalness:.15});
  var REDM=M(0xb02a33,{roughness:.75});
  var WHEELI=M(0x2a2d33,{roughness:.6,metalness:.5});
  var RW=M(0xd9dde3,{roughness:.5,metalness:.2});
  /* 轨道(整镇里由 railLoop 环形轨道代替, noTrack 时跳过) */
  if(!noTrack){
  var L=5.8;
  box(g,L,.07,.54,M(0x5c4a3a,{roughness:.95}),0,.035,0);
  [-.2,.2].forEach(function(z){box(g,L,.055,.06,IRO2,0,.095,z);});
  for(var q=0;q<15;q++){box(g,.11,.05,.66,M(0x4a3626,{roughness:.95}),-L/2+.22+q*.42,.09,0);}
  /* 道旁雪埂 */
  [-1,1].forEach(function(s){
    sph(g,1.0,SNOW,.1,.04,s*.58,2.75,.1,.24,22,8);
    for(var k=0;k<7;k++){sph(g,.09+sr()*.04,SNOW,-2.4+k*.88+(s>0?.3:0),.05,s*(.62+(k%2)*.05),1.6,.5,1.2,8,6);}
  });
  }
  function wh(p,x,z,r){
    mesh(p,new THREE.CylinderGeometry(r,r,.075,18),WHEELI,x,.29,z,Math.PI/2,0,0);
    mesh(p,new THREE.CylinderGeometry(r*.82,r*.82,.082,18),RW,x,.29,z,Math.PI/2,0,0);
    mesh(p,new THREE.CylinderGeometry(r*.42,r*.42,.095,10),GOLDD,x,.29,z,Math.PI/2,0,0);
    for(var s=0;s<3;s++){box(p,r*1.62,.028,.088,GOLDD,x,.29,z,0,0,s/3*Math.PI);}
  }
  /* ---- 机车 ---- */
  box(g,1.3,.12,.46,BLK,.18,.44,0);
  box(g,1.36,.05,.5,REDM,.18,.375,0);
  /* 锅炉 + 金箍 */
  mesh(g,new THREE.CylinderGeometry(.26,.26,1.0,20),EN,.34,.68,0,0,0,Math.PI/2);
  [0,.36,.72].forEach(function(x){mesh(g,new THREE.TorusGeometry(.263,.026,8,22),GOLD,x,.68,0,0,Math.PI/2,0);});
  /* 烟箱 + 门 + 铰链 + 头灯 */
  mesh(g,new THREE.CylinderGeometry(.28,.28,.16,20),BLK,.9,.68,0,0,0,Math.PI/2);
  mesh(g,new THREE.CylinderGeometry(.2,.2,.03,18),IRO2,.99,.68,0,0,0,Math.PI/2);
  sph(g,.045,GOLD,1.01,.68,0,1,1,.5,10,8);
  [-1,1].forEach(function(s){box(g,.03,.16,.05,GOLDD,.985,.68,s*.16);});
  mesh(g,new THREE.CylinderGeometry(.085,.085,.14,14),IRO2,1.0,.86,0,0,0,Math.PI/2);
  mesh(g,new THREE.CylinderGeometry(.07,.07,.02,14),G(0xfff0c0,0xffd070,2.8),1.075,.86,0,0,0,Math.PI/2).castShadow=false;
  sph(g,.09,SNOW,1.0,.935,0,1.3,.4,1.2,8,6);
  /* 烟囱 + 喇叭口 + 雪 */
  cyl(g,.075,.09,.3,BLK,.55,1.06,0,14);
  cyl(g,.145,.085,.14,BLK,.55,1.27,0,14);
  tor(g,.14,.025,GOLDD,.55,1.34,0,Math.PI/2,0,0,6,14);
  sph(g,.15,SNOW,.55,1.385,0,1.15,.36,1.15,10,8);
  /* 汽包 + 汽笛 + 铃 */
  sph(g,.125,GOLD,.18,.94,0,1,1.15,1,14,10);
  sph(g,.06,GOLD,.18,1.06,0,1,.6,1,10,8);
  cyl(g,.022,.028,.14,GOLD,.05,1.02,0,8);
  sph(g,.05,GOLD,-.06,1.0,0,1,.8,1,10,8);
  /* 扶手 */
  [-1,1].forEach(function(s){
    box(g,.62,.022,.022,GOLD,.36,.82,s*.285);
    for(var k=0;k<3;k++)box(g,.022,.1,.022,GOLDD,.08+k*.27,.77,s*.27);
  });
  /* 驾驶室 + 车顶 + 积雪 + 侧窗 + 金饰线 */
  box(g,.6,.62,.66,REDM,-.42,.78,0);
  [-1,1].forEach(function(s){
    box(g,.05,.62,.05,GOLD,-.42+s*.28,.78,s*.31);
    box(g,.3,.27,.03,WOODD,-.42,.86,s*.335);
    var wd=box(g,.24,.21,.035,GLASS,-.42,.86,s*.346);wd.castShadow=false;
    box(g,.035,.21,.08,WOODD,-.42,.86,s*.35);
  });
  box(g,.72,.09,.78,EN2,-.42,1.13,0);
  box(g,.68,.065,.72,SNOW,-.42,1.2,0);
  sph(g,.16,SNOW,-.62,1.22,.24,1.3,.45,1.3,8,6);
  sph(g,.15,SNOW,-.24,1.22,-.22,1.3,.45,1.3,8,6);
  box(g,.16,.05,.2,EN2,-.42,1.19,.18);
  /* 排障器: 楔形挡板(贴着缓冲梁下方, 不再是浮在车头外的红方块) */
  box(g,.09,.2,.58,REDM,.955,.4,0);
  [-1,1].forEach(function(s){
    mesh(g,new THREE.CylinderGeometry(.07,.07,.11,14),IRO2,1.03,.4,s*.18,0,0,Math.PI/2);
    mesh(g,new THREE.CylinderGeometry(.045,.045,.12,12),GOLDD,1.03,.4,s*.18,0,0,Math.PI/2);
  });
  box(g,.12,.07,.09,IRO2,1.03,.31,0);
  var cs=new THREE.Shape();cs.moveTo(0,.02);cs.lineTo(0,.25);cs.lineTo(.35,.02);cs.closePath();
  var cw=new THREE.ExtrudeGeometry(cs,{depth:.5,bevelEnabled:true,bevelSize:.015,bevelThickness:.015,bevelSegments:1});cw.translate(0,0,-.25);
  mesh(g,cw,M(0x7d1c24,{roughness:.7,metalness:.2}),.96,.2,0);
  for(var cb=0;cb<3;cb++){var cbr=box(g,.03,.03,.52,BLK,.96+cb*.11,.24-cb*.055,0,0,0,0);cbr.rotation.z=-.6;}
  /* 车轮 + 连杆 + 汽缸 */
  [-1,1].forEach(function(s){
    wh(g,.52,s*.28,.18);wh(g,.23,s*.28,.18);wh(g,-.04,s*.28,.125);
    box(g,.42,.05,.035,GOLDD,.375,.29,s*.325);
    box(g,.36,.05,.035,GOLDD,.1,.29,s*.325);
    box(g,.055,.055,.05,GOLDD,.52,.29,s*.34);box(g,.055,.055,.05,GOLDD,.23,.29,s*.34);
    mesh(g,new THREE.CylinderGeometry(.055,.055,.24,12),IRO2,.72,.32,s*.3,0,0,Math.PI/2);
  });
  /* ---- 煤水车 ---- */
  box(g,.52,.1,.5,BLK,-1.02,.44,0);
  box(g,.5,.36,.56,EN2,-1.02,.63,0);
  box(g,.54,.06,.6,GOLD,-1.02,.5,0);
  box(g,.54,.05,.6,GOLD,-1.02,.76,0);
  [[-.2,.03],[-.03,.11],[.1,-.09],[-.09,-.11],[.17,.05],[-.16,.12]].forEach(function(q,i){
    sph(g,.1+(i%2)*.02,M(0x1b1d21,{roughness:.7}),-1.02+q[0],.83,q[1],1,.82,1,8,6);
  });
  sph(g,.16,SNOW,-1.1,.9,.14,1.25,.3,1.1,8,6);
  [-1,1].forEach(function(s){wh(g,-.9,s*.27,.15);wh(g,-1.14,s*.27,.15);});
  box(g,.14,.05,.06,IRO2,-.72,.42,0);
  /* ---- 客车 ---- */
  function car(cx,body,roofGift,wreath){
    box(g,.78,.1,.52,BLK,cx,.42,0);
    box(g,.74,.4,.52,body,cx,.66,0);
    box(g,.76,.04,.54,GOLD,cx,.49,0);
    box(g,.76,.025,.54,GOLD,cx,.85,0);
    [-1,1].forEach(function(s){
      for(var k=-1;k<=1;k++){
        box(g,.2,.25,.025,WOODD,cx+k*.22,.69,s*.262);
        var wd=box(g,.15,.2,.03,GLASS,cx+k*.22,.69,s*.268);wd.castShadow=false;
        box(g,.026,.2,.055,WOODD,cx+k*.22,.69,s*.272);
      }
      if(wreath){tor(g,.07,.028,GREEND,cx,.69,s*.275);sph(g,.025,RED,cx,.66,s*.3);}
    });
    box(g,.82,.07,.58,EN2,cx,.9,0);
    box(g,.8,.06,.56,SNOW,cx,.965,0);
    sph(g,.14,SNOW,cx-.24,0.975,.2,1.2,.42,1.2,8,6);
    sph(g,.13,SNOW,cx+.2,0.975,-.2,1.2,.42,1.2,8,6);
    box(g,.16,.05,.2,EN2,cx,.955,.16);
    if(roofGift){gift(g,cx-.05,1.0,0,.2,0xb62a33,0xe8c77a,.2);}
    [-1,1].forEach(function(s){wh(g,cx-.24,s*.27,.15);wh(g,cx+.24,s*.27,.15);});
    box(g,.1,.05,.06,BLK,cx+.42,.42,0);
  }
  car(-1.72,M(0xb02a33,{roughness:.75}),false,true);
  car(-2.52,M(0x285f42,{roughness:.75}),true,false);
  box(g,.16,.05,.06,BLK,-.72,.42,0);
  /* 两节车厢间连挂 */
  box(g,.1,.05,.06,BLK,-2.1,.42,0);
  /* 烟囱冒出的淡淡蒸汽团 */
  [[.02,1.5,.02,.13],[.1,1.74,-.03,.18],[.2,2.02,-.1,.23]].forEach(function(q){
    var pm=sph(g,q[3],M(0xf3f6f9,{roughness:1,transparent:true,opacity:.38}),.55+q[0],q[1],q[2],1,.82,1,12,9);
    pm.castShadow=false;
  });
  /* 轨道尽头缓冲挡车器 */
  if(!noTrack){
  box(g,.1,.5,.1,WOODD,2.76,.3,.2);box(g,.1,.5,.1,WOODD,2.76,.3,-.2);
  box(g,.08,.3,.58,REDM,2.8,.48,0);
  box(g,.1,.07,.62,SNOW,2.8,.66,0);
  }
  /* ---- 分节(供整镇动画): 按 x 位置把网格分进 4 节独立子组, 弯道时可逐节沿轨道摆放避免甩尾 ---- */
  if(opts&&opts.sections){
    var SEC=[{x:.20,off:1.10},{x:-1.02,off:-.12},{x:-1.72,off:-.82},{x:-2.52,off:-1.62}];
    var kids=g.children.slice();
    var cars=[];
    for(var si=0;si<SEC.length;si++){
      var sub=new THREE.Group();sub.name='car'+si;sub.userData.off=SEC[si].off;sub.userData.xc=SEC[si].x;cars.push(sub);
    }
    for(var ki=0;ki<kids.length;ki++){
      var o=kids[ki], x0=o.position.x;
      var idx=x0>-0.73?0:(x0>-1.28?1:(x0>-2.16?2:3));
      o.position.x=x0-SEC[idx].x;
      cars[idx].add(o);
    }
    for(var ci=0;ci<cars.length;ci++){cars[ci].position.set(SEC[ci].x,0,0);g.add(cars[ci]);}
    g.userData.cars=cars;
  }
  return g;
}

/* =========================================================
   9) 石拱桥
   ========================================================= */
function bridge(){
  var g=new THREE.Group();seed(151);
  var S1=M2('stone',0x9a9187,{map:TEXSTONE,roughness:1}),S2=M2('stone',0x81786e,{map:TEXSTONE,roughness:1}),S3=M2('stone',0x6c635b,{roughness:1});
  /* 桥身: 带半圆拱洞的挤出体 */
  var sh=new THREE.Shape();
  sh.moveTo(-1.25,-.05);sh.lineTo(1.25,-.05);sh.lineTo(1.25,.62);sh.lineTo(-1.25,.62);sh.closePath();
  var hole=new THREE.Path();
  hole.moveTo(-.46,-.06);hole.lineTo(-.46,0);hole.absarc(0,0,.46,Math.PI,0,true);hole.lineTo(.46,-.06);hole.closePath();
  sh.holes.push(hole);
  var geo=new THREE.ExtrudeGeometry(sh,{depth:1.0,bevelEnabled:true,bevelSize:.03,bevelThickness:.03,bevelSegments:1});
  geo.translate(0,0,-.5);
  mesh(g,geo,S1,0,0,0);
  /* 拱券石环(正反两面) + 拱顶石 */
  [-1,1].forEach(function(s){
    mesh(g,new THREE.TorusGeometry(.5,.075,6,16,Math.PI),S2,0,0,s*.53);
    box(g,.14,.2,.06,M(0xb0a79b,{roughness:.9}),0,.54,s*.545);
  });
  /* 桥面 + 桥面雪 + 檐口线脚 */
  box(g,2.56,.14,1.12,S2,0,.69,0);
  box(g,2.56,.06,1.16,M(0x8f867c,{roughness:.9}),0,.62,0);
  box(g,2.38,.07,.74,SNOW,0,.79,0);
  /* 两侧栏板 + 压顶石 + 积雪 */
  [-1,1].forEach(function(s){
    box(g,2.56,.24,.14,S1,0,.88,s*.5);
    box(g,2.6,.05,.18,M(0x8f867c,{roughness:.9}),0,1.01,s*.5);
    box(g,2.58,.075,.19,SNOW,0,1.065,s*.5);
    for(var k=0;k<4;k++){sph(g,.13+sr()*.04,SNOW,-1.0+k*.66,1.1,s*.5,1.6,.42,1.05,8,6);}
  });
  /* 四角望柱 + 柱头石 + 雪 */
  [-1,1].forEach(function(sx){[-1,1].forEach(function(sz){
    box(g,.22,.46,.22,S2,sx*1.17,.92,sz*.5);
    box(g,.28,.07,.28,S3,sx*1.17,1.19,sz*.5);
    sph(g,.12,SNOW,sx*1.17,1.25,sz*.5,1.25,.5,1.25,8,6);
    sph(g,.05,GOLDD,sx*1.17,1.3,sz*.5,1,1,1,8,6);
  });});
  /* 墙面石块浮雕(正面/背面) */
  var SB1=M(0x877e74,{roughness:.94}),SB2=M(0xa39a8f,{roughness:.94});
  for(var row=0;row<2;row++){
    var by=.2+row*.24;
    for(var bx=-1.04;bx<=1.05;bx+=.3){
      if(Math.abs(bx)<.58)continue;
      var bm=(Math.round(bx*10)+row)%2?SB1:SB2;
      box(g,.26,.18,.055,bm,bx,by,.545);
      box(g,.26,.18,.055,bm,bx,by,-.545);
    }
  }
  /* 侧面石块浮雕(沿进深方向) */
  for(var row2=0;row2<2;row2++){
    var by2=.22+row2*.25;
    for(var bz=-.32;bz<=.4;bz+=.3){
      var bm2=(row2+Math.round(bz*10))%2?SB1:SB2;
      box(g,.055,.19,.26,bm2,1.275,by2,bz);
      box(g,.055,.19,.26,bm2,-1.275,by2,bz);
    }
  }
  /* 桥下冰面 */
  box(g,2.5,.045,.86,M(0xb7dcec,{roughness:.18,metalness:.08}),0,.012,0);
  /* 桥头雪堆 */
  sph(g,.2,SNOW,-1.3,.06,.45,1.2,.5,1.2,8,6);sph(g,.2,SNOW,1.3,.06,-.45,1.2,.5,1.2,8,6);
  return g;
}

/* =========================================================
   10) 水塔
   ========================================================= */
function watertower(){
  var g=new THREE.Group();seed(163);
  var WD=M2('wood',0x7a5130,{map:TEXWOOD,roughness:1}),WDD=M2('wood',0x573721,{roughness:1});
  /* 石台 + 雪 + 小台阶 */
  box(g,1.4,.18,1.4,STONE,0,.09,0);
  box(g,1.2,.07,1.2,SNOW,0,.205,0);
  box(g,.5,.1,.28,STONE2,0,.07,.78);
  box(g,.5,.05,.26,SNOW,0,.15,.78);
  /* 四条斜腿(上收) */
  [-1,1].forEach(function(sx){[-1,1].forEach(function(sz){
    var leg=box(g,.13,1.5,.13,WD,sx*.47,.92,sz*.47);
    leg.rotation.z=-sx*.1;leg.rotation.x=sz*.1;
    box(g,.2,.1,.2,WDD,sx*.56,.14,sz*.56);
    box(g,.18,.08,.18,WDD,sx*.38,1.64,sz*.38);
  });});
  /* 交叉斜撑(四面的 X 撑) */
  [-1,1].forEach(function(s){
    var b1=box(g,.065,1.28,.05,WDD,0,.92,s*.46);b1.rotation.z=.72;
    var b2=box(g,.065,1.28,.05,WDD,0,.92,s*.46);b2.rotation.z=-.72;
    var b3=box(g,.05,1.28,.065,WDD,s*.46,.92,0);b3.rotation.x=.72;
    var b4=box(g,.05,1.28,.065,WDD,s*.46,.92,0);b4.rotation.x=-.72;
    sph(g,.045,GOLDD,0,.92,s*.5,1,1,1,6,5);
  });
  /* 承托环 + 环上短斜撑 */
  cyl(g,.7,.7,.1,WDD,0,1.68,0,20);
  tor(g,.7,.04,GOLD,0,1.73,0,Math.PI/2,0,0,6,22);
  /* 木桶水箱 + 竖板条 + 铁箍 */
  cyl(g,.64,.64,.8,WD,0,2.12,0,22);
  for(var i=0;i<11;i++){
    var a=i/11*Math.PI*2;
    box(g,.045,.8,.045,i%2?M(0x6a4526,{roughness:.9}):M(0x8a5e38,{roughness:.9,map:TEXWOOD}),Math.cos(a)*.64,2.12,Math.sin(a)*.64,0,0,0).rotation.y=-a;
  }
  [1.84,2.1,2.36].forEach(function(y){tor(g,.655,.036,IRON,0,y,0,Math.PI/2,0,0,6,22);});
  [1.84,2.1,2.36].forEach(function(y){tor(g,.655,.012,GOLDD,0,y,0,Math.PI/2,0,0,4,22);});
  /* 锥顶 + 厚雪 + 雪檐 + 金顶球 */
  cone(g,.82,.55,ROOFB,0,2.8,0,18);
  tor(g,.83,.05,WDD,0,2.55,0,Math.PI/2,0,0,6,20);
  cone(g,.66,.38,SNOW,0,2.9,0,16);
  sph(g,.2,SNOW,0,3.05,0,1,.62,1,10,8);
  for(var sr2=0;sr2<5;sr2++){var sa=sr2/5*Math.PI*2+.3;sph(g,.1,SNOW,Math.cos(sa)*.74,2.6,Math.sin(sa)*.74,1.3,.4,1.2,8,6);}
  sph(g,.07,GOLD,0,3.17,0);
  box(g,.03,.24,.03,GOLD,0,3.3,0);
  /* 正面梯子(到水箱顶) */
  [-1,1].forEach(function(s){box(g,.05,2.3,.05,WDD,s*.15,1.34,.7);});
  for(var r=0;r<9;r++)box(g,.36,.04,.05,WD,0,.34+r*.23,.7);
  /* 小窗(带拱) + 窗台花箱 */
  winWarm(g,0,2.2,.66,.24,.28,0,true);
  /* 出水龙头/木槽 */
  cyl(g,.05,.05,.34,IRON,0,1.5,.2,8);
  box(g,.14,.12,.3,WDD,0,1.34,.62);
  /* 侧面吊臂 + 滑轮 + 木桶 */
  box(g,.62,.06,.06,WD,.86,2.42,0);
  var hb=box(g,.05,.52,.05,WD,.96,2.2,0);hb.rotation.z=-.75;
  tor(g,.055,.02,GOLDD,1.15,2.36,0,0,Math.PI/2,0,6,14);
  box(g,.016,.46,.016,M(0x6b5a45,{roughness:.9}),1.19,2.14,0);
  cyl(g,.085,.07,.14,WDD,1.19,1.86,0,12);
  tor(g,.07,.014,IRON,1.19,1.94,0,Math.PI/2,0,0,6,14);
  sph(g,.09,SNOW,1.19,1.94,0,1,.35,1,8,6);
  /* 地面雪堆 */
  sph(g,.22,SNOW,-.7,.05,.5,1.2,.4,1.2,8,6);sph(g,.18,SNOW,.72,.05,-.52,1.2,.4,1.2,8,6);
  return g;
}

/* =========================================================
   11) 路灯
   ========================================================= */
function lamp(){
  var g=new THREE.Group();seed(181);
  var IR=M(0x25282e,{roughness:.5,metalness:.55});
  /* 底雪 + 铁座(阶梯) */
  sph(g,.3,SNOW,0,0,0,1.3,.3,1.3,14,10);
  cyl(g,.12,.22,.14,IR,0,.09,0,16);
  tor(g,.14,.03,IR,0,.18,0,Math.PI/2,0,0,6,16);
  cyl(g,.08,.1,.1,IR,0,.22,0,14);
  cyl(g,.055,.07,.16,IR,0,.35,0,14);
  tor(g,.075,.03,IR,0,.46,0,Math.PI/2,0,0,6,14);
  /* 灯柱 + 节环 */
  cyl(g,.042,.058,1.68,IR,0,1.3,0,14);
  tor(g,.062,.03,IR,0,1.12,0,Math.PI/2,0,0,6,14);
  tor(g,.058,.026,IR,0,1.86,0,Math.PI/2,0,0,6,14);
  /* 托盘 + 卷草小托架 */
  cyl(g,.17,.09,.07,IR,0,2.06,0,14);
  [-1,1].forEach(function(s){
    var br=box(g,.03,.22,.03,IR,s*.13,2.0,0);br.rotation.z=s*.5;
  });
  /* 玻璃灯笼(四面独立玻璃 + 铁框) */
  var glM=G(0xffe2a6,0xffb450,2.2);
  [-1,1].forEach(function(s){
    var px=box(g,.215,.3,.015,glM,0,2.28,s*.112);px.castShadow=false;
    var pz=box(g,.015,.3,.215,glM,s*.112,2.28,0);pz.castShadow=false;
  });
  box(g,.3,.05,.3,IR,0,2.1,0);
  box(g,.315,.045,.315,IR,0,2.45,0);
  [-1,1].forEach(function(sx){[-1,1].forEach(function(sz){
    box(g,.032,.36,.032,IR,sx*.13,2.28,sz*.13);
  });});
  /* 灯笼四面的十字细棂 */
  [-1,1].forEach(function(s){
    box(g,.22,.018,.02,IR,0,2.28,s*.122);
    box(g,.02,.018,.22,IR,s*.122,2.28,0);
  });
  /* 顶盖(四坡铁帽) + 雪 + 金顶 */
  cone(g,.29,.19,IR,0,2.56,0,4,Math.PI/4);
  tor(g,.24,.022,IR,0,2.46,0,Math.PI/2,0,0,4,4);
  sph(g,.2,SNOW,0,2.61,0,1.05,.45,1.05,10,8);
  sph(g,.045,GOLD,0,2.75,0);
  /* 檐下小冰锥 */
  for(var ic=0;ic<4;ic++){var ia=ic*Math.PI/2+Math.PI/4;var c=cone(g,.018,.08,ICE,Math.cos(ia)*.16,2.02,Math.sin(ia)*.16,6);c.rotation.x=Math.PI;c.castShadow=false;}
  /* 假体积光: 灯笼下方向下散开的光雾锥(加法混合+纵向渐变贴图, 不写深度) */
  if(!_coneTex){
    var cc=document.createElement('canvas');cc.width=32;cc.height=128;var cg=cc.getContext('2d');
    var cgr=cg.createLinearGradient(0,0,0,128);
    cgr.addColorStop(0,'rgba(255,214,140,0.9)');cgr.addColorStop(.45,'rgba(255,200,120,0.34)');cgr.addColorStop(1,'rgba(255,190,110,0)');
    cg.fillStyle=cgr;cg.fillRect(0,0,32,128);
    _coneTex=new THREE.CanvasTexture(cc);
  }
  var coneG=new THREE.ConeGeometry(.8,1.85,18,1,true);
  var coneM=new THREE.MeshBasicMaterial({map:_coneTex,transparent:true,opacity:.62,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide});
  var halo=new THREE.Mesh(coneG,coneM);halo.position.y=1.06;halo.castShadow=false;halo.receiveShadow=false;halo.renderOrder=3;g.add(halo);
  /* 灯笼暖光 */
  var pl=new THREE.PointLight(0xffc070,3.2,4.4,1.5);pl.position.set(0,2.22,0);g.add(pl);
  return g;
}

/* =========================================================
   12) 雪松
   ========================================================= */
function bigPine(){
  var g=new THREE.Group();seed(191);
  sph(g,.9,SNOW,0,.02,0,1.12,.16,1.12,18,10);
  for(var b=0;b<7;b++){var ba=b/7*Math.PI*2+.2;sph(g,.13+sr()*.05,SNOW,Math.cos(ba)*.85,.05,Math.sin(ba)*.85,1.3,.42,1.3,8,6);}
  cyl(g,.11,.17,.6,TRUNK,0,.3,0,10);
  var tiers=[[.92,1.15,.42,.04,0],[.78,1.05,.9,-.04,1],[.64,.98,1.34,.03,2],[.48,.9,1.76,-.02,1],[.3,.8,2.16,.02,0]];
  tiers.forEach(function(t,i){
    var r=t[0],h=t[1],y=t[2],ox=t[3],oz=0;
    cone(g,r,h,i%2?GREEN:GREEND,ox,y+h/2,oz,16,t[4]*1.4);
    if(i>=3)cone(g,r*.7,h*.3,SNOW,ox,y+h*.7,oz,14,i*1.4);
    if(i>0){
      var n=i<3?5:4;
      for(var k=0;k<n;k++){
        var a=k/n*Math.PI*2+i*1.7+sr()*.6;
        sph(g,.15+sr()*.05,SNOW,ox+Math.cos(a)*r*.74,y+h*.15,oz+Math.sin(a)*r*.74,1.3,.42,1.25,8,6);
      }
    }
  });
  sph(g,.17,SNOW,0,2.94,0,1,.72,1,10,8);
  /* 小松果 */
  [[.34,1.25,.36],[-.26,1.72,.28]].forEach(function(q){sph(g,.052,M(0x6b4527,{roughness:.9}),q[0],q[1],q[2],1,1.3,1,8,6);});
  /* 枝头小红鸟 */
  (function(){
    var bg=new THREE.Group();bg.position.set(-.29,1.5,.27);bg.rotation.y=.45;g.add(bg);
    var bm=M(0xb62a33,{roughness:.6});
    sph(bg,.07,bm,0,0,0,1.2,.9,1,10,8);
    sph(bg,.048,bm,.07,.06,0,1,1,1,10,8);
    var bk=cone(bg,.018,.07,G(0xe8a01e,0xd98a10,.3),.125,.06,0,8);bk.rotation.z=-Math.PI/2;
    box(bg,.1,.022,.035,M(0x8a1c25),-.11,.01,0,0,0,.45);
    sph(bg,.013,M(0x15171b),.085,.075,.03,1,1,1,6,5);
  })();
  return g;
}

/* =========================================================
   13) 栅栏
   ========================================================= */
function fence(){
  var g=new THREE.Group();seed(197);
  /* 雪地条 + 雪堆 */
  box(g,2.7,.08,.36,SNOW,0,.04,0);
  for(var m=0;m<7;m++){sph(g,.12+sr()*.05,SNOW,-1.1+m*.37,.06,(m%2?.1:-.1),1.5,.4,1.2,8,6);}
  var W2=M2('wood',0x7a5130,{map:TEXWOOD,roughness:1}),W2D=M2('wood',0x553620,{roughness:1});
  /* 两根横杆 */
  box(g,2.4,.09,.06,W2,0,.36,0);
  box(g,2.4,.09,.06,W2,0,.58,0);
  /* 立柱(尖顶 + 雪帽) + 斜撑 */
  for(var i=0;i<6;i++){
    var x=-1.05+i*.42;
    box(g,.115,.78,.115,W2D,x,.39,0);
    box(g,.145,.06,.145,W2D,x,.76,0);
    cone(g,.105,.13,W2D,x,.85,0,4,Math.PI/4);
    sph(g,.09,SNOW,x,.91,0,1.25,.48,1.25,8,6);
    /* 柱身木纹高光条 */
    box(g,.02,.6,.02,M(0x6b4526,{roughness:.9}),x-.04,.4,.06);
  }
  /* 横杆积雪(大团 + 小团) */
  [[-.88,.64,.02],[-.4,.65,-.02],[.05,.64,.02],[.5,.655,-.01],[.95,.64,.02]].forEach(function(q){
    sph(g,.13,SNOW,q[0],q[1],q[2],1.6,.45,1.15,8,6);
  });
  /* 柱脚雪 */
  sph(g,.17,SNOW,-1.05,.1,.02,1.3,.5,1.2,8,6);sph(g,.17,SNOW,1.05,.1,.02,1.3,.5,1.2,8,6);
  return g;
}

/* =========================================================
   14) 小屋
   ========================================================= */
function cottage(){
  var g=new THREE.Group();seed(173);
  box(g,2.6,.24,2.1,STONE2,0,.12,0);
  box(g,2.42,.1,1.92,STONE,0,.25,0);
  /* 墙 + 木骨架 */
  box(g,2.25,1.1,1.75,PLASTER,0,.84,0);
  [[-1.12,-.87],[1.12,-.87],[-1.12,.87],[1.12,.87]].forEach(function(c){box(g,.13,1.1,.13,WOODD,c[0],.84,c[1]);});
  box(g,2.3,.1,1.8,WOODD,0,.94,0);
  box(g,2.3,.1,1.8,WOODD,0,1.38,0);
  [-1,1].forEach(function(s){box(g,.075,.5,.075,WOODD,s*1.05,1.18,.88,0,0,s*.55);});
  /* 山墙 + 屋顶(填实, 无镂空) */
  gable(g,2.72,.95,2.16,ROOF,0,1.42,0,0,{ov:.19,st:.19,fill:PLASTER,fillD:1.75});
  /* 山墙木骨(中柱 + 横梁) */
  box(g,.09,.62,.05,WOODD,0,1.74,.88);
  box(g,.4,.075,.05,WOODD,0,1.58,.88);
  /* 烟囱(石) */
  box(g,.32,.95,.32,STONE,.72,2.3,-.42);
  box(g,.42,.11,.42,STONE2,.72,2.8,-.42);
  box(g,.46,.06,.46,SNOW,.72,2.88,-.42);
  sph(g,.2,SNOW,.72,2.91,-.42,1.15,.5,1.15,10,8);
  (function(){var sp=new THREE.Object3D();sp.name='smokePoint';sp.position.set(.72,3.12,-.42);g.add(sp);})();
  /* 正面: 门 + 门檐小披顶 + 窗 + 圆山墙窗 */
  (function(){
    box(g,.62,.07,.34,ROOFB,0,1.26,1.02,0,-.42,0);
    box(g,.64,.045,.34,SNOW,0,1.3,1.0,0,-.42,0);
    [-1,1].forEach(function(s){var br=box(g,.055,.46,.055,WOODD,s*.28,1.06,.92,0,0,s*.45);});
    icicles(g,-.28,1.12,.28,1.12,1.2,3,.09);
  })();
  doorArch(g,0,.7,.9,.4,.78,0,WOODD);
  lampWall(g,-.52,.95,.94,0);
  winWarm(g,-.64,.88,.9,.34,.46,0,true);
  winWarm(g,.64,.88,.9,.34,.46,0,true);
  /* 绿百叶窗 */
  [-1,1].forEach(function(s){
    box(g,.12,.5,.05,ROOFG,s*.64+s*.3,.88,.9);
    for(var k=0;k<3;k++)box(g,.08,.035,.055,WOODD,s*.64+s*.3,.76+k*.12,.91);
  });
  winWarm(g,0,1.66,.9,.23,.24,0,true);
  /* 侧面/背面窗 */
  [-1,1].forEach(function(s){
    winWarm(g,s*1.13,.88,.2,.32,.44,s*Math.PI/2,true);
    winWarm(g,s*1.13,.88,-.42,.32,.44,s*Math.PI/2,true);
    box(g,.05,.48,.1,ROOFG,s*1.14,.88,.2+s*.26);
  });
  winWarm(g,-.55,.88,-.88,.32,.44,Math.PI,true);winWarm(g,.55,.88,-.88,.32,.44,Math.PI,true);
  /* 门上方花环 */
  wreath(g,0,1.06,1.03,.14);
  /* 窗下花箱(左右各一) */
  [-.64,.64].forEach(function(x){
    box(g,.5,.13,.2,WOODD,x,.55,.97);
    for(var i=0;i<3;i++)sph(g,.062,i%2?RED:GREEN,x-.14+i*.14,.64,.99,1,.8,1,8,6);
  });
  /* 台面雪 */
  box(g,2.46,.07,1.96,SNOW,0,.27,0);
  for(var q=0;q<7;q++)sph(g,.11+sr()*.04,SNOW,-1.05+q*.35,.29,q%2?.94:-.96,1.3,.45,1.3,8,6);
  /* 屋檐冰锥 */
  icicles(g,-1.05,1.12,-.45,1.12,1.46,4,.12);
  icicles(g,.45,1.12,1.05,1.12,1.46,4,.12);
  return g;
}

/* =========================================================
   15) 礼物堆
   ========================================================= */
function giftPile(){
  var g=new THREE.Group();seed(223);
  sph(g,1.0,SNOW,0,0,0,1.1,.12,.9,18,10);
  for(var b=0;b<6;b++){var ba=b/6*Math.PI*2+.6;sph(g,.12,SNOW,Math.cos(ba)*.95,.04,Math.sin(ba)*.78,1.4,.42,1.3,8,6);}
  gift(g,-.46,.1,.1,.5,0xb62a33,0xe8c77a,.2);
  gift(g,.16,.1,.18,.42,0x2f6b46,0xe8c77a,-.25);
  gift(g,.62,.1,-.14,.36,0x2c4a73,0xf0e2c4,.5);
  gift(g,-.84,.1,-.18,.3,0xe8c77a,0xb62a33,-.4);
  gift(g,-.18,.1,-.44,.4,0xc2242e,0xf0e2c4,.1);
  /* 圆礼帽盒(圆柱) */
  cyl(g,.2,.2,.2,M(0x2f6b46,{roughness:.7}),.5,.2,.36,18);
  cyl(g,.21,.21,.04,M(0xe8c77a,{roughness:.4,metalness:.4}),.5,.31,.36,18);
  cyl(g,.06,.06,.22,M(0xe8c77a,{roughness:.4,metalness:.4}),.5,.31,.36,10);
  sph(g,.06,M(0xe8c77a,{roughness:.4,metalness:.4}),.5,.44,.36,1.5,.7,1,8,6);
  /* 叠放 */
  gift(g,-.26,.44,.1,.3,0x2f6b46,0xe8c77a,.4);
  gift(g,.2,.44,-.1,.26,0xb62a33,0xf0e2c4,-.3);
  gift(g,-.04,.66,.02,.2,0xe8c77a,0x2f6b46,.6);
  /* 高礼盒 */
  gift(g,.82,.1,.1,.22,0xe8c77a,0xb62a33,0);
  /* 冬青枝 + 金球点缀 */
  sph(g,.07,GOLDD,.6,.34,-.32,1,1,.8,8,6);
  [[.05,.36,-.5],[.12,.36,-.48],[-.02,.37,-.49]].forEach(function(q,i){sph(g,.045,i?RED:GREEN,q[0],q[1],q[2],1.3,.5,1.0,8,6);});
  var cc=candyCane(g,.52,.14,.62,.46,.3);cc.rotation.x=-.32;
  return g;
}

/* =========================================================
   16) 底座平台
   ========================================================= */
function rrect(w,d,r){
  var s=new THREE.Shape();
  s.moveTo(-w/2+r,-d/2);
  s.lineTo(w/2-r,-d/2);s.quadraticCurveTo(w/2,-d/2,w/2,-d/2+r);
  s.lineTo(w/2,d/2-r);s.quadraticCurveTo(w/2,d/2,w/2-r,d/2);
  s.lineTo(-w/2+r,d/2);s.quadraticCurveTo(-w/2,d/2,-w/2,d/2-r);
  s.lineTo(-w/2,-d/2+r);s.quadraticCurveTo(-w/2,-d/2,-w/2+r,-d/2);
  return s;
}
function basePlate(){
  var g=new THREE.Group();seed(211);
  var W=20.0,D=14.0,R=2.4;
  /* 石砌挡墙 */
  var wallG=new THREE.ExtrudeGeometry(rrect(W,D,R),{depth:.78,bevelEnabled:true,bevelSize:.06,bevelThickness:.06,bevelSegments:2});
  mesh(g,wallG,STONE,0,0,0,-Math.PI/2,0,0);
  /* 底部压脚 + 顶部压顶线脚 */
  var curbG=new THREE.ExtrudeGeometry(rrect(W+.16,D+.16,R+.06),{depth:.14,bevelEnabled:true,bevelSize:.04,bevelThickness:.04,bevelSegments:2});
  mesh(g,curbG,STONE2,0,0,0,-Math.PI/2,0,0);
  var capG=new THREE.ExtrudeGeometry(rrect(W+.1,D+.1,R+.03),{depth:.08,bevelEnabled:true,bevelSize:.035,bevelThickness:.035,bevelSegments:2});
  mesh(g,capG,M(0xa39a90,{map:TEXSTONE,roughness:.92}),0,.64,0,-Math.PI/2,0,0);
  /* 厚雪面 */
  var snowG=new THREE.ExtrudeGeometry(rrect(W-.52,D-.52,R-.2),{depth:.18,bevelEnabled:true,bevelSize:.15,bevelThickness:.14,bevelSegments:3});
  mesh(g,snowG,SNOW,0,.75,0,-Math.PI/2,0,0);
  /* 挡墙石块浮雕(两排) */
  var B1=M2('stone',0x8b8278,{map:TEXSTONE,roughness:1}),B2=M2('stone',0xa59c91,{map:TEXSTONE,roughness:1});
  var xs=W/2-R-.15;
  for(var row=0;row<2;row++){
    var y=.24+row*.22, off=(row%2)*.3;
    for(var x=-xs+.3;x<=xs;x+=.6){
      box(g,.5,.16,.07,row?B2:B1,x+off,y,D/2+.1);
      box(g,.5,.16,.07,row?B2:B1,-(x+off),y,-D/2-.1);
    }
    var zs=D/2-R-.15;
    for(var z=-zs+.3;z<=zs;z+=.6){
      box(g,.07,.16,.5,row?B1:B2,W/2+.1,y,z+off);
      box(g,.07,.16,.5,row?B1:B2,-W/2-.1,y,z+off);
    }
  }
  /* 半埋露石 + 雪帽 (轨道外侧的雪带边缘; 内侧现在铺满石砖) */
  [[9.28,-1.60,.11],[-9.28,2.20,.11],[-2.50,6.32,.10],[4.00,6.30,.10]].forEach(function(q){
    var st=sph(g,q[2]*.95,STONE,q[0],1.05,q[1],1.35,.5,1.1,10,8);st.rotation.y=sr()*3;
    sph(g,q[2]*.88,SNOW,q[0],1.05+q[2]*.3,q[1],1.4,.3,1.16,10,7);
  });
  /* 雪面边缘散落雪团(沿圆角矩形雪面边缘一圈) */
  for(var sb=0;sb<46;sb++){
    var sa=sb/46*Math.PI*2+.25;
    var ex=Math.cos(sa)*9.68, ez=Math.sin(sa)*6.68;
    sph(g,.12+sr()*.07,SNOW,ex,1.0,ez,1.4,.42,1.2,8,6);
  }
  return g;
}

export const Xmas={
  items:[
    {id:'church',  name:'钟楼教堂',  cat:'建筑', build:church},
    {id:'windmill',name:'风车',      cat:'建筑', build:windmill},
    {id:'chalet',  name:'木屋商铺',  cat:'建筑', build:chalet},
    {id:'cottage', name:'小屋',      cat:'建筑', build:cottage},
    {id:'watertower',name:'水塔',    cat:'建筑', build:watertower},
    {id:'xmas-tree',name:'中央圣诞树',cat:'景观', build:xmasTree},
    {id:'pine',    name:'雪松',      cat:'景观', build:bigPine},
    {id:'bridge',  name:'石拱桥',    cat:'景观', build:bridge},
    {id:'lamp',    name:'路灯',      cat:'景观', build:lamp},
    {id:'fence',   name:'栅栏',      cat:'景观', build:fence},
    {id:'gifts',   name:'礼物堆',    cat:'景观', build:giftPile},
    {id:'base',    name:'底座平台',  cat:'景观', build:basePlate},
    {id:'railway', name:'环形轨道',  cat:'景观', build:railLoop},
    {id:'stall',   name:'集市摊位',  cat:'集市', build:stall},
    {id:'train',   name:'小火车',    cat:'载具', build:train},
    {id:'snowman', name:'雪人',      cat:'角色', build:snowman},
    {id:'santa',   name:'圣诞老人',  cat:'角色', build:santa}
  ]
};

/* =========================================================
   整镇合成(按展示板参考图重排):
   - 外圈环形轨道绕底座一圈, 小火车停在右侧直段(车头朝前)
   - 内圈: 中央圣诞树+广场, 教堂居后偏右, 风车左后, 木屋/小屋/摊位在左, 水塔右后, 石桥右前
   - 每件底部叠一块径向渐变"接触阴影"贴片(假 AO)
   布局项: [id, x, z, ry, scale, blobR]
   ========================================================= */
var PI=Math.PI;
var TOWN_LAYOUT=[
  /* 建筑一律朝向中央广场(向内): ry = atan2(中心x-x, 中心z-z), 中心=(0,.5)
     雪人/圣诞老人面向观众(南,+z): ry=0; 石桥横跨溪水(桥长沿 x): ry=0 */
  ['church',      3.15, -3.15,  0,     .86, 1.65],
  ['windmill',   -3.20, -3.05,  0.734, .82, 1.00],
  ['chalet',     -6.05,  1.00,  1.653, .82, 1.35],
  ['cottage',    -6.00,  4.20,  2.123, .62, 1.10],
  ['stall',       4.00,  1.40,  -1.792, .72, .95],
  ['bridge',      5.72,  2.75,  0,     .85, 1.20],
  ['xmas-tree',   0.00,  0.50,  PI,   1.00, 1.75],
  ['snowman',    -3.00,  4.60,  0,     .78, .52],
  ['santa',       2.80,  4.35,  0,     .80, .55],
  ['gifts',       1.55,  1.35,  0,     .56, .52],
  /* 边缘大树 */
  ['pine',       -6.80, -4.20,  0,    .85, .70],
  ['pine',       -5.40, -4.50,  0,    .70, .58],
  ['pine',       -1.35, -4.50,  0,    .72, .60],
  ['pine',        1.15, -4.60,  0,    .58, .48],
  ['pine',       -7.55, -1.50,  0,    .65, .52],
  ['pine',       -7.80,  2.60,  0,    .55, .44],
  ['pine',        1.35,  4.35,  0,    .50, .40],
  ['pine',        4.35,  4.72,  0,    .50, .40],
  ['pine',       -4.60,  3.10,  0,    .55, .44],
  /* 东岸一排松树(石桥跨过溪水之后, 沿河岸/轨道之间排成一条线, 只一排) */
  ['pine',        7.42,  1.18,  0,    .46, .30],
  ['pine',        7.42,  1.72,  0,    .50, .32],
  ['pine',        7.42,  2.28,  0,    .44, .30],
  ['pine',        7.42,  2.86,  0,    .48, .32],
  ['pine',        7.42,  3.44,  0,    .42, .28],
  ['pine',        7.42,  4.02,  0,    .50, .32],
  ['pine',        7.42,  4.60,  0,    .44, .30],
  ['fence',      -1.85,  5.02,  0,    .42, .40],
  ['fence',       1.85,  5.02,  0,    .42, .40],
  ['fence',      -4.30,  5.02,  0,    .45, .42],
  ['lamp',       -1.85, -1.25,  0,    .80, .28],
  ['lamp',        1.85, -1.25,  0,    .80, .28],
  ['lamp',       -1.85,  2.25,  0,    .80, .28],
  ['lamp',        1.85,  2.25,  0,    .80, .28],
  ['lamp',       -3.20, -1.72,  0,    .78, .26],
  ['lamp',        2.00, -4.72,  0,    .78, .26],
  ['lamp',       -6.90,  2.72,  0,    .78, .26],
  ['lamp',        4.12,  3.52,  0,    .78, .26],
  ['lamp',       -4.05,  4.82,  0,    .78, .26]
];
var TOWN_Y=1.06, RAIL_A=8.60, RAIL_B=5.50, RAIL_R=1.10, ENTRY_GAP=1.50, PLAZA_X=0.0, PLAZA_Z=.50, PLAZA_R=2.45;
var _blobTex=null;
function blobTexture(){
  if(_blobTex)return _blobTex;
  var c=document.createElement('canvas');c.width=c.height=128;var x=c.getContext('2d');
  var gr=x.createRadialGradient(64,64,4,64,64,62);
  gr.addColorStop(0,'rgba(16,20,30,.62)');gr.addColorStop(.5,'rgba(16,20,30,.34)');gr.addColorStop(1,'rgba(16,20,30,0)');
  x.fillStyle=gr;x.fillRect(0,0,128,128);
  _blobTex=new THREE.CanvasTexture(c);
  return _blobTex;
}
export function buildTown(){
  var g=new THREE.Group();
  g.add(basePlate());
  var PAVE_Y=TOWN_Y+.035;     /* 石砖铺装顶面 */
  var OBJ_Y=PAVE_Y+.012;      /* 物件落在铺装上的基准 */
  /* ---- 石砖地板: 轨道内侧整块圆角矩形铺满(不超出轨道内缘), 外侧不铺 ---- */
  var paveMat=M2('stone',0xd8d0c2,{map:TEXSTONE,roughness:1});
  var innerW=(RAIL_A-.35)*2-.04, innerD=(RAIL_B-.35)*2-.04, innerR=(RAIL_R-.35)-.01;
  var floorGeo=new THREE.ExtrudeGeometry(rrect(innerW,innerD,innerR),{depth:.035,bevelEnabled:false});
  var floorMesh=new THREE.Mesh(floorGeo,paveMat);
  floorMesh.rotation.x=-Math.PI/2;floorMesh.position.y=TOWN_Y;floorMesh.receiveShadow=true;floorMesh.castShadow=false;g.add(floorMesh);
  /* 中央圆形广场(同材质略深 + 压边石) */
  var plazaMat=M2('stone',0xcbbfae,{map:TEXSTONE,roughness:1});
  var plaza=new THREE.Mesh(new THREE.CylinderGeometry(PLAZA_R,PLAZA_R,.02,64),plazaMat);
  plaza.position.set(PLAZA_X,PAVE_Y+.001,PLAZA_Z);plaza.receiveShadow=true;plaza.castShadow=false;g.add(plaza);
  var rim=new THREE.Mesh(new THREE.TorusGeometry(PLAZA_R+.03,.05,8,72),M(0xb9a480,{roughness:.95}));
  rim.rotation.x=Math.PI/2;rim.position.set(PLAZA_X,PAVE_Y+.012,PLAZA_Z);rim.receiveShadow=true;g.add(rim);

  /* ---- 右侧溪水: 沿东侧从北向南(教堂右后 -> 东南), 石桥在 z≈2.75 处横跨 ---- */
  var RIVER=[[5.30,-4.30,.48],[5.38,-3.75,.50],[5.46,-3.20,.52],[5.55,-2.65,.54],[5.62,-2.10,.56],[5.67,-1.55,.57],[5.70,-1.00,.58],[5.72,-0.45,.59],[5.73,0.10,.60],[5.73,0.65,.60],[5.72,1.20,.60],[5.71,1.75,.60],[5.70,2.30,.60],[5.70,2.85,.60],[5.69,3.40,.60],[5.64,3.92,.58],[5.52,4.40,.56],[5.34,4.86,.52],[5.12,5.08,.46]];
  RIVER.forEach(function(q){
    var c=new THREE.Mesh(new THREE.CylinderGeometry(q[2],q[2],.024,26),ICE);
    c.position.set(q[0],PAVE_Y+.008,q[1]);c.scale.z=1.35;c.receiveShadow=true;c.castShadow=false;g.add(c);
  });
  function riverX(z){
    for(var i=1;i<RIVER.length;i++){
      if(z<=RIVER[i][1]){
        var a0=RIVER[i-1],a1=RIVER[i],t=(z-a0[1])/(a1[1]-a0[1]);
        return {x:a0[0]+(a1[0]-a0[0])*t, r:a0[2]+(a1[2]-a0[2])*t};
      }
    }
    var la=RIVER[RIVER.length-1];return {x:la[0],r:la[2]};
  }
  /* 溪岸压边石(两侧顺河心线的小条, 桥下留空) */
  var bankMat=M(0x9c9288,{roughness:.95});
  for(var bz=-4.15;bz<=4.95;bz+=.92){
    var rq=riverX(bz), rq2=riverX(bz+.05);
    var ang=Math.atan2(rq2.x-rq.x,.05);
    [-1,1].forEach(function(sd){
      if(Math.abs(bz-2.75)<.55)return;
      var edge=sd<0?1:-1;
      var bx=rq.x-edge*(rq.r*.96+0.045);
      var bm=box(g,.08,.065,.48,bankMat,bx,PAVE_Y+.036,bz);
      bm.rotation.y=-ang*sd;
    });
  }

  /* ---- 东岸小森林: 林地地被 + 树(树在 TOWN_LAYOUT 里) ---- */
  var forestMat=M2('plaster',0x6f7a5c,{map:TEXPLASTER,roughness:1});
  var fG=new THREE.ExtrudeGeometry(rrect(.94,3.98,.42),{depth:.02,bevelEnabled:false});
  var fM=new THREE.Mesh(fG,forestMat);fM.rotation.x=-Math.PI/2;fM.position.set(7.42,PAVE_Y-.002,2.90);fM.receiveShadow=true;fM.castShadow=false;g.add(fM);

  /* ---- 铺装上的积雪(薄雪片 + 小雪堆): 随处可见, 避开广场/溪水/森林/物件 ---- */
  var snowCover=new THREE.Group();g.add(snowCover);
  var srnd=(function(){var vs=9173;return function(){vs=(vs*1664525+1013904223)>>>0;return vs/4294967296;};})();
  function snowOK(x,z){
    if(x*x+(z-PLAZA_Z)*(z-PLAZA_Z)<(PLAZA_R+.3)*(PLAZA_R+.3))return false;
    if(x>4.3&&x<6.55&&z>-4.6&&z<5.4)return false;
    if(x>6.4&&z>0.9&&z<5.1)return false;
    for(var i=0;i<TOWN_LAYOUT.length;i++){var q=TOWN_LAYOUT[i];var dx=x-q[1],dz=z-q[2],rr=(q[5]||.4)*.92;if(dx*dx+dz*dz<rr*rr)return false;}
    var ax=Math.abs(x),az=Math.abs(z);
    if(ax>8.0||az>4.92)return false;
    if(ax>7.5&&az>4.4){var ex=ax-7.5,ez=az-4.4;if(ex*ex+ez*ez>.46*.46)return false;}
    return true;
  }
  var placed=0,tries=0;
  while(placed<70&&tries<900){
    tries++;
    var sx=-8+srnd()*16, sz=-4.9+srnd()*9.8;
    if(!snowOK(sx,sz))continue;
    if(srnd()<.5){
      var r1=.16+srnd()*.36;
      var sd=cyl(snowCover,r1,r1*.86,.018,SNOW,sx,PAVE_Y+.011,sz,14);
      sd.scale.z=.62+srnd()*.55;sd.rotation.y=srnd()*3;sd.castShadow=false;sd.receiveShadow=true;
      if(srnd()<.5){var sd2=cyl(snowCover,r1*.55,r1*.5,.016,SNOW,sx+r1*.55*(srnd()-.4),PAVE_Y+.010,sz+r1*.5*(srnd()-.2),12);sd2.castShadow=false;sd2.receiveShadow=true;sd2.rotation.y=srnd()*3;}
    }else{
      var r2=.12+srnd()*.18;
      var sh=sph(snowCover,r2,SNOW,sx,PAVE_Y+.008,sz,1.5,.3,1.2,10,7);
      sh.rotation.y=srnd()*3;sh.castShadow=false;sh.receiveShadow=true;
    }
    placed++;
  }

  /* ---- 主入口门柱(南侧): 两根石柱 + 暖灯 ---- */
  [-1,1].forEach(function(s){
    cyl(g,.13,.16,.95,STONE2,s*1.45,TOWN_Y+.47,5.95,12);
    tor(g,.16,.03,STONE2,s*1.45,TOWN_Y+.95,5.95,Math.PI/2,0,0,6,14);
    var lb=sph(g,.12,G(0xffe2a0,0xffb450,1.8),s*1.45,TOWN_Y+1.08,5.95,1,1,1,12,9);lb.castShadow=false;
    sph(g,.15,SNOW,s*1.45,TOWN_Y+1.22,5.95,1.1,.5,1.1,10,7);
  });

  /* ---- 外圈环形轨道(南侧主入口开口) + 右侧直段上的小火车 ---- */
  var rail=railLoop(RAIL_A,RAIL_B,RAIL_R);rail.position.y=TOWN_Y;g.add(rail);
  var tr=train({noTrack:true,sections:true});
  var trainCars=tr.userData.cars||[];
  var trainY=TOWN_Y+.065;
  /* 静态默认位置: 每节车停在右侧直段(局部 x → 世界 z); 动画页会改用 railPath 逐节驱动 */
  trainCars.forEach(function(c){var cx=c.userData.xc||0;c.position.set(RAIL_A,trainY,.935+cx);c.rotation.y=-Math.PI/2;g.add(c);});
  g.userData.trainCars=trainCars;g.userData.trainY=trainY;g.userData.rail=rail;

  /* ---- 各单品 + 接触阴影贴片 ---- */
  var blobMat=new THREE.MeshBasicMaterial({map:blobTexture(),transparent:true,depthWrite:false});
  var map={};Xmas.items.forEach(function(it){map[it.id]=it.build});
  TOWN_LAYOUT.forEach(function(q){
    var b=map[q[0]];if(!b)return;
    var o=b();o.scale.setScalar(q[4]||1);o.position.set(q[1],OBJ_Y,q[2]);o.rotation.y=q[3]||0;g.add(o);
    if(q[5]){
      var bl=new THREE.Mesh(new THREE.PlaneGeometry(q[5]*2,q[5]*2),blobMat);
      bl.rotation.x=-Math.PI/2;bl.position.set(q[1],PAVE_Y+.002,q[2]);bl.renderOrder=1;g.add(bl);
    }
  });
  mergeStaticTown(g);
  return g;
}

/* =========================================================
   静态合并: 把整镇里不动的网格按材质归并成少量大网格(替代上千次 draw call)
   - 跳过: millHub(风车叶片, 会旋转) 与 car0~car3(火车分节, 会沿轨道移动) 的子树
   - 材质按 类型/颜色/粗糙度/金属度/自发光/贴图/透明 等参数归并, 同参数共用一个材质实例
   - 合并后仍保留 userData(trainCars/trainY)、smokePoint 空物体、millHub 子树
   ========================================================= */
function _matKey(m){
 return [m.type, m.color?m.color.getHex():0, m.roughness, m.metalness,
  m.emissive?m.emissive.getHex():0, m.emissiveIntensity, m.opacity, m.transparent?1:0,
  m.depthWrite?1:0, m.side, m.blending, m.wireframe?1:0, m.alphaTest||0,
  m.transmission||0, m.thickness||0, m.clearcoat||0, m.ior||0, m.attenuationDistance||0,
  m.attenuationColor?m.attenuationColor.getHex():0,
  m.map?m.map.uuid:'', m.normalMap?m.normalMap.uuid:'', m.roughnessMap?m.roughnessMap.uuid:'',
  m.emissiveMap?m.emissiveMap.uuid:'', m.alphaMap?m.alphaMap.uuid:'', m.normalScale?m.normalScale.x:0
 ].join('|');
}
function mergeStaticTown(root){
 root.updateMatrixWorld(true);
 var skip=[];
 root.traverse(function(o){ if(o.name==='millHub'||/^car\d+$/.test(o.name))skip.push(o); });
 function inSkip(o){ for(var p2=o;p2;p2=p2.parent){ if(skip.indexOf(p2)>=0)return true; } return false; }
 var buckets={},order=[],remove=[];
 root.traverse(function(o){
  if(!o.isMesh||inSkip(o))return;
  var m=o.material;
  if(!m||m.isShaderMaterial||m.isSpriteMaterial||m.isPointsMaterial)return;
  var k=_matKey(m);
  if(!buckets[k]){buckets[k]={mat:m,geos:[],transparent:!!m.transparent,renderOrder:o.renderOrder||0};order.push(k);}
  var gg=o.geometry;
  var src=gg.index?gg.toNonIndexed():gg.clone();
  src.applyMatrix4(o.matrixWorld);
  if(!src.attributes.normal)src.computeVertexNormals();
  buckets[k].geos.push(src);
  remove.push(o);
 });
 for(var i=0;i<remove.length;i++){var o2=remove[i];if(o2.parent)o2.parent.remove(o2);}
 for(var bi=0;bi<order.length;bi++){
  var bk=buckets[order[bi]],geos=bk.geos,total=0,j;
  for(j=0;j<geos.length;j++)total+=geos[j].attributes.position.count;
  var pos=new Float32Array(total*3),nor=new Float32Array(total*3),uv=new Float32Array(total*2),off=0;
  for(j=0;j<geos.length;j++){
   var g2=geos[j],cnt=g2.attributes.position.count;
   pos.set(g2.attributes.position.array,off*3);
   nor.set(g2.attributes.normal.array,off*3);
   var uva=g2.attributes.uv;
   if(uva)uv.set(uva.array,off*2);
   off+=cnt;
  }
  var bg=new THREE.BufferGeometry();
  bg.setAttribute('position',new THREE.BufferAttribute(pos,3));
  bg.setAttribute('normal',new THREE.BufferAttribute(nor,3));
  bg.setAttribute('uv',new THREE.BufferAttribute(uv,2));
  bg.computeBoundingSphere();bg.computeBoundingBox();
  var mm=new THREE.Mesh(bg,bk.mat);
  mm.castShadow=!bk.transparent;mm.receiveShadow=!bk.transparent;
  mm.renderOrder=bk.renderOrder;
  mm.frustumCulled=false;   /* 合并后是一个覆盖全镇的大网格, 不做视锥剔除更稳 */
  root.add(mm);
 }
 root.userData.mergedBuckets=order.length;
 root.userData.mergedSources=remove.length;
 return root;
}

/* 静态冻结: 暂不做几何合并,仅保留接口(后续合并进小镇时再启用) */
export function freezeStatic(root){return root}

/* 环形轨道中心线(闭环, 供火车动画沿轨道行驶) */
export function railPath(){
  var pts=_rrectPts(RAIL_A,RAIL_B,RAIL_R,.34).map(function(p){return new THREE.Vector3(p[0],0,p[1]);});
  return new THREE.CatmullRomCurve3(pts,true,'catmullrom',.5);
}
