import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
/* 试验版渲染环境 three r188:PMREM + Bloom + OutputPass 新版色彩流程(ACES+sRGB 由 OutputPass 做一次) */
function tier(){
  const q=new URLSearchParams(location.search).get('q');
  if(q)return q;
  const ua=navigator.userAgent;
  /* 原来微信内置浏览器被判成 low(像素比 1、关掉辉光),在高分屏手机上糊成一片。
     微信/手机统一走 mid:保留辉光,像素比提到 2 档。确实卡的话可手动加 ?q=low 回退。 */
  if(/Android|iPhone|iPad|MicroMessenger/i.test(ua))return 'mid';
  return 'high';
}
function envTexture(){
  const c=document.createElement('canvas');c.width=512;c.height=256;const x=c.getContext('2d');
  const gr=x.createLinearGradient(0,0,0,256);
  gr.addColorStop(0,'#16233f');gr.addColorStop(.45,'#33507e');gr.addColorStop(.62,'#7d94b8');gr.addColorStop(.72,'#4a4038');gr.addColorStop(1,'#1c1611');
  x.fillStyle=gr;x.fillRect(0,0,512,256);
  const moon=x.createRadialGradient(360,52,2,360,52,60);
  moon.addColorStop(0,'rgba(255,255,255,1)');moon.addColorStop(.12,'rgba(220,235,255,.9)');moon.addColorStop(1,'rgba(180,205,255,0)');
  x.fillStyle=moon;x.fillRect(280,0,180,140);
  for(let i=0;i<14;i++){const wx=30+i*36,wy=168+((i*37)%18);
    const wg=x.createRadialGradient(wx,wy,1,wx,wy,16);
    wg.addColorStop(0,'rgba(255,180,100,.95)');wg.addColorStop(1,'rgba(255,150,70,0)');
    x.fillStyle=wg;x.fillRect(wx-18,wy-18,36,36);}
  const tex=new THREE.CanvasTexture(c);
  tex.mapping=THREE.EquirectangularReflectionMapping;
  tex.colorSpace=THREE.SRGBColorSpace;
  return tex;
}
function setup(renderer,scene,camera,opts){
  const o=opts||{};
  const t=tier();
  /* 清晰度与负载平衡:high/mid 用 1.5 档(高分屏不再像 low 的 1 档那样糊,也不会像 2 档那样把高分屏的
     MSAA RT 撑成 4 倍填充量)。low 留给手动回退。 */
  renderer.setPixelRatio(Math.min(devicePixelRatio||1,t==='low'?1:1.5));
  const pmrem=new THREE.PMREMGenerator(renderer);
  const envTex=envTexture();
  scene.environment=pmrem.fromEquirectangular(envTex).texture;
  envTex.dispose();pmrem.dispose();
  let composer=null,bloom=null;
  if(t!=='low'){
    /* 后处理 RT 用 8 位(UnsignedByteType)而不是半浮点:实测渲染进浮点 RT 时,本机无头 Edge / 桌面浏览器 /
       微信内置浏览器都会偶发"整帧里一块矩形区域只剩背景、远景和被雪/烟花盖住的内容丢失"(用户看到的
       "镇上闪一下/黑一下"),换 8 位 RT 后 1300+ 帧复测 0 次;半浮点只影响 >1.0 的高光余量,肉眼差别很小。
       MSAA 采样数 4x→2x:直接决定带宽,边缘抗锯齿肉眼几乎无差,核显帧时间明显下降。 */
    const rt=new THREE.WebGLRenderTarget(innerWidth,innerHeight,{samples:2,type:THREE.UnsignedByteType});
    composer=new EffectComposer(renderer,rt);
    /* 关键:传入自定义 RT 时 EffectComposer 会把 RT 尺寸当成 CSS 像素(未乘 pixelRatio),
       导致后处理整条链路按 CSS 分辨率渲染再放大到画布 —— 高分屏上就是"糊"。
       这里用 CSS 尺寸调一次 setSize,让它乘上像素比,RT/辉光/输出都按真实设备像素走。 */
    composer.setSize(innerWidth,innerHeight);
    composer.addPass(new RenderPass(scene,camera));
    /* 辉光强度/半径/阈值可由调用方覆盖:管理台看单品时把阈值调高,避免雪面被冲成一片白 */
    bloom=new UnrealBloomPass(new THREE.Vector2(innerWidth,innerHeight),
      o.bloomStrength===undefined?.35:o.bloomStrength,
      o.bloomRadius===undefined?.55:o.bloomRadius,
      o.bloomThreshold===undefined?.88:o.bloomThreshold);
    composer.addPass(bloom);
    composer.addPass(new OutputPass());
  }
  /* 驱动偶发回收 WebGL 上下文时(部分手机会直接黑一下再恢复),恢复后主动降一档:
     关闭辉光 + 像素比降到 1.25,降低再次触发的概率。正常运行完全不介入。 */
  let ctxLost=0;
  renderer.domElement.addEventListener('webglcontextlost',function(){ctxLost++;},false);
  renderer.domElement.addEventListener('webglcontextrestored',function(){
    try{
      const pr=Math.min(devicePixelRatio||1,1.25);
      renderer.setPixelRatio(pr);
      if(bloom)bloom.enabled=false;
      if(composer){if(composer.setPixelRatio)composer.setPixelRatio(pr);composer.setSize(innerWidth,innerHeight);}
    }catch(e){}
  },false);
  return {tier:t,get ctxLost(){return ctxLost;},
    render(){if(composer)composer.render();else renderer.render(scene,camera);},
    resize(w,h){if(composer)composer.setSize(w,h);}};
}
export const RenderEnv={setup,tier};
