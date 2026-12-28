/* ============================================================================
   ts.js · 消息推送兼容层（保留旧 QiPush API，实现全部交给共用层 qs.js）
   ----------------------------------------------------------------------------
   旧版在这里自带横幅 / 卡片 / 通知中心样式，已全部删除：
   横幅通知统一走 qs.js 的图1 胶囊样式，历史通知由 qs.js 保存并接管。
   本文件不再写任何 DOM / CSS，只做参数适配与转发；qs.js 缺席时静默降级。
   ============================================================================ */
(function(){
'use strict';
if(window.QiPush)return;
function sys(){return window.QiSys&&window.QiSys.notify||null}
function send(title,body,opts){
 var N=sys();if(!N)return null;
 opts=opts||{};
 var o=Object.assign({},opts);
 /* 旧参数：title 当应用名、body 当内容；新横幅沿用「应用名 / 内容」两段式 */
 o.app=opts.app||String(title||'qiyuOS');
 if(opts.icon)o.icon=opts.icon;
 var tag=opts.tag||('t'+title);
 return N.send(String(title||'qiyuOS'),String(body||''),o);
}
window.QiPush={
 send:send,
 card:function(title,body,opts){return send(title,body,Object.assign({tag:'card_'+Date.now()},opts||{}))},
 dismiss:function(){try{var b=document.getElementById('qiSysBanner');if(b)b.classList.remove('qi-on')}catch(e){}},
 hideCard:function(){},
 clear:function(){var N=sys();if(N)N.clear()},
 list:function(){var N=sys();return N?N.history().slice(0,6):[]},
 render:function(){},
 guideOnce:function(key,text,ver){
  var v=ver||(window.QI_VERSION||'6.5'),k='qiPushGuide_'+key+'_'+v;
  try{if(localStorage.getItem(k))return false;localStorage.setItem(k,'1')}catch(e){}
  send('提示',text,{tag:'guide_'+key,dur:4000});return true},
 VER:'2.0'
};
/* 兼容旧 postMessage 推送入口 */
addEventListener('message',function(e){var d=e.data;if(!d||d.qiSub!=='push')return;
 send(d.title,d.body,d.opts||{})},false);

/* 进入桌面几秒后玩机技巧发一条横幅（每次打开手机会话只一次），样式由 qs.js 统一。
   计时从「真正回到桌面」开始：锁屏 / 二级页 / 任何子页（含地下突围）活跃时一律不算，
   避免打开游戏后才补弹这条桌面提示。 */
(function(){
 var CDONE=false;
 try{if(sessionStorage.getItem('qiTipsCardShown'))CDONE=true}catch(e){}
 function onDesk(){
  var d=document.querySelector('.desktop'),lk=document.getElementById('lockScreen'),
      ap=document.getElementById('appPage'),scr=document.getElementById('screen');
  if(!d||getComputedStyle(d).display==='none')return false;
  if(lk&&lk.classList.contains('qi-active'))return false;
  if(ap&&ap.classList.contains('open'))return false;
  if(scr&&scr.classList.contains('qi-sub-open'))return false;
  if(document.documentElement.classList.contains('qi-boot-on'))return false;
  /* 桌面被任何子页 iframe 盖住时也不算「在桌面」 */
  var fr=document.querySelector('.qi-sub-frame');
  if(fr&&getComputedStyle(fr).visibility!=='hidden'&&fr.getBoundingClientRect().width>0)return false;
  return true}
 var pending=0,iv=setInterval(function(){
  if(CDONE){clearInterval(iv);return}
  if(onDesk()){if(!pending)pending=setTimeout(function(){pending=0;
    if(!onDesk()||CDONE)return;CDONE=true;try{sessionStorage.setItem('qiTipsCardShown','1')}catch(e){}
    send('玩机技巧','解锁更多隐藏玩法与实用小技巧',{app:'玩机技巧',target:'wjjq.html',tag:'tips_card',dur:4200});
    clearInterval(iv)},5000)}
  else if(pending){clearTimeout(pending);pending=0}
 },300);
})();
})();
