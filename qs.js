/* ============================================================================
   qs.js · qiyuOS 系统通用层（宿主 + 全部子 HTML 共用，只挂这一份）
   ----------------------------------------------------------------------------
   统一接管：横幅通知 / 通知中心（历史保存）/ 控制中心 / 状态栏扩展 /
             飞行模式 / 专注模式（含内置「耍起模式」）/ 全局离线资源拦截。
   · 不写死在 dami：dami 与其它子页都只引用本文件，UI 与逻辑全在这里；
     宿主自动给 iframe 补挂，子页自带引用也不会重复生效（__QI_SYS_V1__）。
   · 全局状态只存一份 qiyu-system-v1（同源天然共享），storage + postMessage
     双通道同步；历史通知也在其中长期保存。
   · 视觉：图1 横幅 / 图3 控制中心（模糊层提亮透出 + 无外框 + 胶囊/圆形网格）。
   ============================================================================ */
(function(){
'use strict';
if(window.__QI_SYS_V1__)return;window.__QI_SYS_V1__=1;

var PAGE=String(location.pathname).split('/').pop();
/* 宿主判定：有正式状态栏 且 自己是顶层（或页面本身就是 dami.html）。
   8 个子 HTML 自带 id="statusBar" 的页面内状态栏，被 dami 以 iframe 嵌入时
   不能算宿主——否则会在 iframe 里再建一套控制中心/遮罩/横幅/运营商文案、
   写 qiyu-system-v1 存档，状态栏下拉也只会在 iframe 内弹出局部面板。
   独立直开这些子页仍是宿主，保证所有子 HTML 都能适配系统 UI。 */
var TOP=false;try{TOP=(window===window.top)}catch(e){TOP=false}
var HOST=!!document.getElementById('statusBar')&&(TOP||/^dami\.html$/i.test(PAGE));
/* 沉浸游戏页：不挂迷你状态栏、不给状态栏热区、不唤起通知/控制中心；只保留离线守卫。 */
var GAMEPAGE=!!window.__QI_HOLD_ASSIST_BOOT||
  (/^kc\.html$/i.test(PAGE)&&/[?&]host=1/.test(location.search));   /* 仅沉浸游戏与开场页：不画迷你状态栏 */
var KEY='qiyu-system-v1',HIST_MAX=60,BOOT_TS=Date.now();
var ID=Math.random().toString(36).slice(2,9);

/* ===== 预制图标（SVG 描边，全部随 currentColor 走） ===== */
var ICONS={
 moon:'<path d="M33 27A14 14 0 0 1 19 13a14 14 0 1 0 14 14Z"/>',
 rocket:'<path d="M24 6c7 4 10 11 10 20l-6 6h-8l-6-6c0-9 3-16 10-20Z"/><circle cx="24" cy="19" r="3.4"/><path d="M18 32l-5 6 2-10M30 32l5 6-2-10M22 38h4v5l-2 3-2-3v-5Z"/>',
 game:'<path d="M14 18h20a8 8 0 0 1 8 8v2a6 6 0 0 1-11 3l-1-2H18l-1 2a6 6 0 0 1-11-3v-2a8 8 0 0 1 8-8Z"/><path d="M14 24v8M10 28h8M32 25h.1M36 29h.1"/>',
 book:'<path d="M24 11c-5-3-10-3-15-1v26c5-2 10-2 15 1 5-3 10-3 15-1V10c-5-2-10-2-15 1ZM24 11v26"/>',
 bolt:'<path d="M27 5 12 27h11l-2 16 15-22H25l2-16Z"/>',
 cup:'<path d="M10 16h26v12a10 10 0 0 1-10 10h-6a10 10 0 0 1-10-10V16ZM36 19h3a5 5 0 0 1 0 10h-3M14 5v6M22 5v6M30 5v6"/>',
 heart:'<path d="M24 40S7 29 7 18a9 9 0 0 1 17-4 9 9 0 0 1 17 4c0 11-17 22-17 22Z"/>',
 star:'<path d="M24 6l6 12 13 2-9.5 9 2.5 13L24 36l-12 6 2.5-13L5 20l13-2 6-12Z"/>',
 plane:'<path d="M24 5l3 15 16 6v3l-16-3-3 12 5 4v3l-5-2-5 2v-3l5-4-3-12-16 3v-3l16-6 3-15Z"/>',
 /* 移动数据：四根独立填充竖条，递进增高，不再描边糊成一团 */
 cellular:'<rect x="5" y="30" width="7" height="12" rx="2"/><rect x="15" y="23" width="7" height="19" rx="2"/><rect x="25" y="16" width="7" height="26" rx="2"/><rect x="35" y="9" width="7" height="33" rx="2"/>',
 wifi:'<path d="M3.5 17.5a29 29 0 0 1 41 0"/><path d="M10.5 26a19 19 0 0 1 27 0"/><path d="M17.5 34.5a9 9 0 0 1 13 0"/><circle cx="24" cy="42" r="2.6" fill="currentColor" stroke="none"/>',
 note:'<path d="M9 36V12l24-5v24"/><circle cx="14" cy="36" r="4"/><circle cx="33" cy="31" r="4"/>',
 play:'<path d="M14 9l26 15-26 15V9Z" fill="currentColor" stroke="none"/>',
 pause:'<rect x="12" y="9" width="9" height="30" rx="2" fill="currentColor" stroke="none"/><rect x="27" y="9" width="9" height="30" rx="2" fill="currentColor" stroke="none"/>',
 prev:'<path d="M12 10v28M38 10L18 24l20 14V10Z" fill="currentColor" stroke="none"/>',
 next:'<path d="M36 10v28M10 10l20 14-20 14V10Z" fill="currentColor" stroke="none"/>',
 bluetooth:'<path d="M11 14l12 10-6 5V9l6 5L11 24"/>',
 bell:'<path d="M12 30h24M17 30a7 7 0 0 0 14 0M14 26c0-10 3-16 10-16s10 6 10 16"/>',
 gear:'<circle cx="24" cy="24" r="6"/><path d="M24 5v6M24 37v6M43 24h-6M11 24H5M37 11l-4 4M15 33l-4 4M37 37l-4-4M15 15l-4-4"/>',
 power:'<path d="M24 6v18M34 12a15 15 0 1 1-20 0"/>',
 sun:'<circle cx="24" cy="24" r="8"/><path d="M24 4v5M24 39v5M44 24h-5M9 24H4M38 10l-3.5 3.5M13.5 34.5 10 38M38 38l-3.5-3.5M13.5 13.5 10 10"/>',
 volume:'<path d="M8 19h8l9-8v26l-9-8H8V19ZM32 17a10 10 0 0 1 0 14M36 12a16 16 0 0 1 0 24"/>',
 plus:'<path d="M24 8v32M8 24h32"/>',
 lock:'<rect x="11" y="21" width="26" height="20" rx="5"/><path d="M17 21v-6a7 7 0 0 1 14 0v6"/>',
 wave:'<path d="M6 24h6l4-10 7 20 5-14 4 4h10"/>',
 /* 参考图同款：AirPlay、旋转锁、同心圆、心率框、圆环、手电筒、链接、响铃 */
 airplay:'<path d="M10 34h28a3 3 0 0 0 3-3V12a3 3 0 0 0-3-3H10a3 3 0 0 0-3 3v19a3 3 0 0 0 3 3Z"/><path d="M24 30l7 9H17l7-9Z" fill="currentColor" stroke="none"/>',
 lockrot:'<path d="M38 24a14 14 0 1 1-4-9.9"/><path d="M34 7v8h-8"/><rect x="18" y="21" width="12" height="11" rx="2.5"/><path d="M21 21v-3a3 3 0 0 1 6 0v3"/>',
 rings:'<circle cx="24" cy="24" r="4"/><path d="M16 24a8 8 0 0 1 16 0M10 24a14 14 0 0 1 28 0M5 24a19 19 0 0 1 38 0" opacity=".85"/>',
 activity:'<rect x="7" y="9" width="34" height="30" rx="7"/><path d="M12 27h6l3.5-8 5 14 3.5-6h6"/>',
 circdot:'<circle cx="24" cy="24" r="16"/><circle cx="24" cy="24" r="5" fill="currentColor" stroke="none"/>',
 torch:'<path d="M19 8h10v5l-2 3v22a3 3 0 0 1-6 0V16l-2-3V8Z"/><path d="M19 13h10M24 22v10"/>',
 link:'<path d="M20 28 28 20"/><path d="M17 20l4-4a7 7 0 0 1 10 10l-4 4M31 28l-4 4a7 7 0 0 1-10-10l4-4"/>',
 bellring:'<path d="M12 32h24M17 32a7 7 0 0 0 14 0M14 27c0-10 3-17 10-17s10 7 10 17"/>',
 /* 控制中心圆按钮专用：视口内居中、粗实心，照参考图口径重绘 */
 cc_haptic:'<rect x="15" y="6" width="18" height="36" rx="4"/><path d="M8 16v7M8 25v7M40 16v7M40 25v7"/>',
 cc_glass:'<circle cx="24" cy="24" r="16"/><circle cx="24" cy="24" r="9.5"/><circle cx="24" cy="24" r="3.6" fill="currentColor" stroke="none"/>',
 cc_plane:'<path d="M24 4c1.7 0 3 1.3 3 3v13.3l15.2 9v3.5L27 28.1v8.8l5.2 3.7v2.7L24 41.7l-8.2 1.6v-2.7l5.2-3.7v-8.8L5.8 32.8v-3.5l15.2-9V7c0-1.7 1.3-3 3-3Z" fill="currentColor" stroke="none"/>',
 cc_wall:'<rect x="6" y="9" width="36" height="30" rx="5"/><circle cx="17" cy="19" r="3.4" fill="currentColor" stroke="none"/><path d="M7 34l10-11 6 6 7-8 11 12v4H7Z" fill="currentColor" stroke="none"/>',
 cc_bt:'<path d="M11 12 37 36 24 44V4l13 8L11 36"/>',
 cc_saver:'<rect x="6" y="14" width="32" height="20" rx="5"/><path d="M42 20v8"/><path d="M26 16l-9 11h6l-2 7 10-12h-6l1-6Z" fill="currentColor" stroke="none"/>',
 cc_dark:'<circle cx="24" cy="24" r="16"/><path d="M24 9.6a14.4 14.4 0 0 1 0 28.8Z" fill="currentColor" stroke="none"/>',
 cc_batt:'<rect x="6" y="15" width="32" height="18" rx="5"/><rect x="10.5" y="19.5" width="7.5" height="9" rx="2" fill="currentColor" stroke="none"/><path d="M42.5 20.5v7"/>',
 cc_guard:'<path d="M24 5l16 6v11c0 10-7 17-16 21C15 39 8 32 8 22V11l16-6Z"/><path d="M17 24l5 5 9-10"/>',
 cc_hide:'<rect x="7" y="8" width="34" height="32" rx="5"/><rect x="12" y="33" width="24" height="4.5" rx="2.2" fill="currentColor" stroke="none"/><path d="M10 10l28 28"/>',
};
function ic(name,cls){
 var fill=['cellular','play','pause','prev','next'].indexOf(name)>=0;
 return '<svg class="'+(cls||'qi-sys-ic')+'" viewBox="0 0 48 48" fill="'+(fill?'currentColor':'none')+'"'+
  (fill?' stroke="none"':' stroke="currentColor" stroke-width="'+(name==='wifi'?4.6:(name.indexOf('cc_')===0?4.2:3))+'" stroke-linecap="round" stroke-linejoin="round"')+
  '>'+(ICONS[name]||ICONS.moon)+'</svg>'}

/* ===== 内置专注模式：耍起模式（火箭图标，可继续改图标 / 名称 / 描述） ===== */
var DEF_MODES=[
 {id:'shuaqi',name:'耍起模式',icon:'rocket',desc:'耍起来，专注当下',builtin:true}
];   /* 只保留设置里指定的内置模式，不自造风味模式 */
var DEF={wifi:true,cellular:true,airplane:false,bluetooth:true,
 focus:{on:false,mode:'shuaqi'},modes:DEF_MODES.map(function(m){return Object.assign({},m)}),
 brightness:70,volume:70,wifiName:'',history:[]};
var S=null;
function read(){try{return JSON.parse(localStorage.getItem(KEY)||'null')}catch(e){return null}}
function norm(o){
 var s=Object.assign({},DEF,o||{});
 s.focus=Object.assign({},DEF.focus,o&&o.focus);
 /* 老存档里的自造模式一律不恢复，只继承内置耍起模式的自定义命名/图标/描述 */
 var _old=Array.isArray(o&&o.modes)?o.modes:[],_b=null;
 for(var _i=0;_i<_old.length;_i++)if(_old[_i]&&_old[_i].id==='shuaqi'){_b=_old[_i];break}
 s.modes=[Object.assign({},DEF_MODES[0],_b?{name:_b.name||DEF_MODES[0].name,
  icon:_b.icon||DEF_MODES[0].icon,desc:_b.desc||DEF_MODES[0].desc}:{})];
 s.history=Array.isArray(o&&o.history)?o.history.slice(0,HIST_MAX):[];
 if(!s.modes.some(function(m){return m.id==='shuaqi'}))s.modes=[Object.assign({},DEF_MODES[0])];
 return s}
/* 只有宿主写存档：子页 iframe 在 WebView 里可能被存储隔离，
   client 若按自己的空存档 save() 会通过 storage 事件把宿主状态冲掉（整屏重绘闪动）。 */
function save(){if(!HOST)return;try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){}}
function post(extra){
 var m=Object.assign({qiSys:'state',state:S,id:ID,ownStatus:hostOwnStatus()},extra||{});
 try{if(window.parent!==window)window.parent.postMessage(m,'*')}catch(e){}
 try{var fs=document.querySelectorAll('iframe');for(var i=0;i<fs.length;i++)fs[i].contentWindow.postMessage(m,'*')}catch(e){}}
function hostOwnStatus(){try{return !!document.getElementById('screen')&&document.getElementById('screen').classList.contains('qi-sub-own-status')}catch(e){return false}}
S=norm(read());if(HOST&&!read())save();
window.addEventListener('message',function(e){
 var m=e.data||{};
 if(m.qiSys==='state'&&m.state){
  /* 状态权威只在宿主：子页回灌 state 一律忽略，避免打开子程序时状态被重置 */
  if(HOST)return;
  if(m.id===ID||JSON.stringify(m.state)===JSON.stringify(S))return;
  S=norm(m.state);apply();if(m.ownStatus)showMini(true);return}
 if(m.qiSys==='open'&&HOST){open(m.which);return}
 if(m.qiSys==='notify'&&HOST){notifySend(m.title,m.body,m.opts||{});return}
 if(m.qiSys==='own-status'&&!HOST){showMini(!!m.on);return}
},false);
window.addEventListener('storage',function(e){
 if(e.key!==KEY)return;var o=read();if(!o)return;
 if(HOST&&S){
  var n=norm(o);
  if(JSON.stringify(n)===JSON.stringify(S))return;   /* 状态没变：不做任何重绘 */
  /* 子页/其它来源回灌的「全默认态」不冲掉宿主已有的模式与通知历史 */
  if(!n.focus.on&&!n.history.length&&(S.focus.on||S.history.length))return;
  S=n;apply();return}
 S=norm(o);apply()});

/* ===== 全局离线：WiFi 与移动数据同时关闭时，不加载任何外部网络资源 ===== */
function isOffline(){return !S.wifi&&!S.cellular}
function absURL(u){try{return new URL(String(u),location.href)}catch(e){return null}}
function external(u){
 var a=absURL(u);if(!a||!/^https?:$/.test(a.protocol))return false;
 var h=a.hostname;
 return !(h==='localhost'||h==='127.0.0.1'||h==='::1'||/^10\./.test(h)||/^192\.168\./.test(h)||/^172\.(1[6-9]|2\d|3[01])\./.test(h)||h==='[::1]');
}
function guard(){return isOffline()}
function installNetGuard(){
 try{var f=window.fetch;if(f)window.fetch=function(a,b){if(guard()&&external(typeof a==='string'||a instanceof URL?a:(a&&a.url)))return Promise.reject(new TypeError('qiyuOS: 无网络连接（WiFi 与移动数据均已关闭）'));return f.apply(this,arguments)}}catch(e){}
 try{
  var o=XMLHttpRequest.prototype.open,sd=XMLHttpRequest.prototype.send;
  XMLHttpRequest.prototype.open=function(m,u){this.__qiExt=external(u);return o.apply(this,arguments)};
  XMLHttpRequest.prototype.send=function(){if(this.__qiExt&&guard()){var x=this;x.__qiBlocked=true;setTimeout(function(){try{x.dispatchEvent(new Event('error'))}catch(e){}},0);return}return sd.apply(this,arguments)};
 }catch(e){}
 ['HTMLImageElement','HTMLScriptElement','HTMLIFrameElement','HTMLSourceElement','HTMLVideoElement','HTMLAudioElement'].forEach(function(n){
  var P=window[n];if(!P)return;var de=Object.getOwnPropertyDescriptor(P.prototype,'src');
  if(!de||!de.set)return;
  try{Object.defineProperty(P.prototype,'src',{configurable:true,enumerable:de.enumerable,
   get:function(){return de.get.call(this)},
   set:function(v){if(guard()&&external(v)){this.setAttribute('data-qi-net-blocked','1');this.dispatchEvent(new Event('error'));return}de.set.call(this,v)}})}catch(e){}
 });
 ['HTMLAnchorElement','HTMLLinkElement','HTMLAreaElement'].forEach(function(n){
  var P=window[n];if(!P)return;var de=Object.getOwnPropertyDescriptor(P.prototype,'href');
  if(!de||!de.set)return;
  try{Object.defineProperty(P.prototype,'href',{configurable:true,enumerable:de.enumerable,
   get:function(){return de.get.call(this)},
   set:function(v){if(guard()&&external(v)){this.setAttribute('data-qi-net-blocked','1');return}de.set.call(this,v)}})}catch(e){}
 });
 try{var sa=Element.prototype.setAttribute;Element.prototype.setAttribute=function(n,v){
  if((n==='src'||n==='href')&&guard()&&external(v)){this.setAttribute('data-qi-net-blocked','1');return}
  return sa.apply(this,arguments)}}catch(e){}
 try{var mo=new MutationObserver(function(rs){if(!guard())return;rs.forEach(function(r){
   Array.prototype.forEach.call(r.addedNodes||[],function(n){
    if(n.nodeType!==1)return;var a=n.getAttribute('src')||n.getAttribute('href');
    if(a&&external(a)){n.setAttribute('data-qi-net-blocked','1');try{n.removeAttribute('src');n.removeAttribute('href')}catch(e){}}
   })})});
  mo.observe(document.documentElement||document.body,{childList:true,subtree:true})}catch(e){}
}

/* ===== 样式：系统材质层 + 图1 横幅 / 图3 控制中心 ===== */
var CSS=[
/* ===== 系统材质层（唯一来源）· qiyuOS 全系统统一 =====
   宿主与全部子页共用这一份：dami 散落的玻璃补丁（--qi-unify-* / --qi-hair /
   --qi-sh-1 / --qi-modal-*）只在 dami 定义，这里收敛成一组 --qi-mat-* 别名，
   由 .screen 上的状态类（liquid-glass / qi-dark / no-glass，即设置页真实开关）
   驱动四态。新增控件只需引用 --qi-mat-*，不用再抄任何补丁。 */
':root,.screen{',
'  --qi-mat-fill:var(--qi-fill,rgba(0,0,0,.05));',
'  --qi-mat-stroke:var(--qi-unify-stroke,var(--qi-stroke,rgba(255,255,255,.34)));',
'  --qi-mat-glow:var(--qi-unify-glow,var(--qi-glow,rgba(255,255,255,.6)));',
'  --qi-mat-shadow:var(--qi-unify-shadow,inset 0 1px 0 var(--qi-mat-glow),0 14px 36px rgba(31,38,135,.10));',
'  --qi-mat-blur:blur(4px) saturate(1.4) brightness(1.08);',
'  --qi-mat-banner-blur:blur(4px) saturate(1.4) brightness(1.08);',
'  --qi-mat-ink:#4a4a52;',
'  --qi-mat-solid:#fff;--qi-mat-solid-ink:#4a4a52;--qi-mat-solid-stroke:#ccc;',
'  --qi-mat-on-bg:var(--qi-mat-solid);',
'  --qi-mat-on-ink:var(--qi-mat-solid-ink);',
'  --qi-mat-on-stroke:var(--qi-mat-solid-stroke);',
'  --qi-mat-on-shadow:var(--qi-sh-1,0 1px 2px rgba(20,24,40,.045),0 6px 18px rgba(20,24,40,.06));',
'  --qi-mat-tint:rgba(0,0,0,.16);',
'  --qi-mat-mask-bg:rgba(8,10,16,.20);',
'  --qi-mat-mask-blur:blur(13px) saturate(1.5) brightness(1.08);',
'  --qi-mat-r-sm:var(--qi-r-sm,12px)',
'}',
/* 厚玻璃描边：与 dami .screen.liquid-glass .store-item / .ios-slider-wrap 同族值 */
'.screen.liquid-glass:not(.qi-dark):not(.no-glass){',
'  --qi-mat-fill:rgba(255,255,255,.10);--qi-mat-stroke:rgba(255,255,255,.15);',
'  --qi-mat-blur:none;',
'  --qi-mat-shadow:var(--qi-hair),var(--qi-sh-1)',
'}',
/* 深色：关闭态走 dami 深色高级玻璃；开启态按钮统一按白色实色卡反色（与浅色一致） */
'.screen.qi-dark{',
'  --qi-mat-ink:var(--qi-ink);',
'  --qi-modal-title:var(--qi-ink);--qi-modal-text:var(--qi-ink);',
'  --qi-mat-fill:var(--qi-surface);--qi-mat-stroke:var(--qi-stroke);',
'  --qi-mat-shadow:0 2px 8px rgba(0,0,0,.04),inset 0 1px 2px var(--qi-glow);',
'  --qi-mat-blur:blur(13px) saturate(1.06);',
'  --qi-mat-on-bg:var(--qi-mat-solid);--qi-mat-on-ink:var(--qi-mat-solid-ink);',
'  --qi-mat-on-stroke:var(--qi-mat-solid-stroke);',
'  --qi-mat-banner-blur:blur(13px) saturate(1.06);',
'  --qi-mat-mask-bg:rgba(0,0,0,.28);--qi-mat-mask-blur:blur(13px) saturate(1.06)',
'}',
'.screen.no-glass,html.qi-sys-no-glass .screen{',
'  --qi-mat-fill:var(--qi-card);--qi-mat-stroke:var(--qi-line);',
'  --qi-mat-shadow:none;--qi-mat-blur:none;',
'  --qi-mat-ink:var(--qi-ink);--qi-mat-on-stroke:var(--qi-mat-solid-stroke);--qi-mat-on-shadow:none;',
'  --qi-mat-banner-blur:none',
'}',
/* 遮罩：材质恒为完成态（不插值），打开/关闭动画全程色调一致 */
'#qiSysMask{position:fixed;inset:0;z-index:9000;opacity:1;visibility:hidden;pointer-events:none;',
'  background-color:var(--qi-mat-mask-bg);',
'  -webkit-backdrop-filter:var(--qi-mat-mask-blur);backdrop-filter:var(--qi-mat-mask-blur)}',
'#qiSysMask.qi-on{visibility:visible;pointer-events:auto}',
/* 面板本身透明无底：只做 transform 动画，不做 opacity 插值（合成层会让子控件模糊退化） */
'.qi-sys-panel{position:fixed;left:0;right:0;top:0;',
'  height:100%;z-index:9200;box-sizing:border-box;',
'  padding:0 24px 28px;overflow-y:auto;scrollbar-width:none;color:var(--qi-mat-ink);',
'  background:transparent;border:0;box-shadow:none;border-radius:0;',
'  overscroll-behavior:contain;-webkit-overflow-scrolling:auto;',
'  opacity:1;visibility:hidden;pointer-events:none;transform:translateY(-18px);',
'  transition:transform .42s cubic-bezier(.22,.9,.26,1),visibility 0s .42s}',
'.qi-sys-panel.qi-sys-closing{transform:translateY(-100%);',
'  transition:transform .34s cubic-bezier(.4,0,.7,.2),visibility 0s .34s}',
'.qi-sys-panel::-webkit-scrollbar{display:none}',
'.qi-sys-panel.qi-on{visibility:visible;pointer-events:auto;transform:translateY(0);',
'  transition:transform .42s cubic-bezier(.22,.9,.26,1),visibility 0s 0s}',
/* 切换中心时立即收掉另一个：visibility 过渡本身有 .42s 延迟，
   两个面板会同时可见并叠在一起（通知卡与胶囊/圆按钮混在一屏）。 */
'.qi-sys-panel.qi-sys-hidden{visibility:hidden!important;pointer-events:none!important;',
'  transition:none!important;',
'  transform:translateY(-18px)!important}',
'.qi-sys-head{display:flex;align-items:center;justify-content:space-between;',
'  margin:calc(var(--qi-sys-status-h,44px) + 14px) 2px 14px}',
'.qi-sys-head b{font-size:16px;font-weight:650;letter-spacing:.3px;color:var(--qi-mat-ink);',
'  text-shadow:0 1px 8px rgba(0,0,0,.5)}',
'.qi-sys-btn{border-radius:999px;padding:6px 13px;font-size:11.5px;cursor:pointer}',
'.qi-sys-btn:active{transform:scale(.95)}',
/* 横幅通知：系统材质胶囊 */
'#qiSysBanner{position:fixed;left:12px;right:12px;top:44px;z-index:9400;',
'  display:flex;align-items:center;gap:10px;padding:11px 12px;border-radius:20px;box-sizing:border-box;',
 '  opacity:0;visibility:hidden;pointer-events:none;transform:translateY(-14px) scale(.92);',
'  touch-action:pan-y;transform-origin:50% -22px;',
'  color:var(--qi-mat-ink);',
'  transition:transform .38s cubic-bezier(.4,0,.7,.2),opacity .3s ease,visibility 0s .38s}',
 /* 弹出：与系统弹框 modalPop 同一条曲线（.4s / .175,.885,.32,1.275），
    只做起止两帧，不叠加显式二次回弹、不做 1.055 过冲放大；缩放幅度收到 .92→1 */
'#qiSysBanner.qi-on{visibility:visible;pointer-events:auto;opacity:1;',
'  animation:qiBannerPop .4s cubic-bezier(.175,.885,.32,1.275) both;transition:none}',
'@keyframes qiBannerPop{0%{opacity:0;transform:translateY(-14px) scale(.92)}',
'  100%{opacity:1;transform:translateY(0) scale(1)}}',
/* 收回：缩回去（不再是瞬间消失），动画期间保持可见，收完才撤 visibility */
/* 收回动画：.qi-on 用 animation + fill:both 定住显示态，移除它时浏览器不会
   为后续 transition 生成起点，所以之前靠 transition 的收回等于瞬间消失。
   改成专用关键帧动画；省略 0% 帧让起点自动取底层样式——上滑松手时就是
   手指当前位置，顺着手指收走；自动超时/点击关闭时从 (1, 1) 收走。 */
'#qiSysBanner.qi-out{visibility:visible;pointer-events:none;opacity:1;',
'  transform:translateY(0) scale(1);',
'  animation:qiBannerOut .34s cubic-bezier(.4,0,.7,.2) both;transition:none}',
'@keyframes qiBannerOut{to{opacity:0;transform:translateY(-14px) scale(.92)}}',
'#qiSysBanner.qi-swiping,.qi-sys-nitem.qi-swiping{transition:none}',
'#qiSysBanner::before{content:"";position:absolute;inset:0;border-radius:inherit;',
'  background:var(--qi-mat-tint);pointer-events:none;z-index:0}',
'#qiSysBanner>*{position:relative;z-index:1}',
/* 系统通知（qiyuOS 等）不再用蓝色实底：统一走桌面 app 图标的透明玻璃方块 + 材质令牌 */
'#qiSysBanner .qi-sys-b-ic{width:38px;height:38px;flex:0 0 38px;border-radius:12px;display:flex;align-items:center;justify-content:center;',
'  background:var(--qi-mat-fill);border:1px solid var(--qi-mat-stroke);',
'  box-shadow:inset 0 1px 0 var(--qi-mat-glow);color:var(--qi-mat-ink)}',
'#qiSysBanner .qi-sys-b-ic svg{width:23px;height:23px;color:var(--qi-mat-ink)}',
/* app 通知图标：等比复用 dami 桌面 app 图标整体外观（玻璃方块 + 描边 + 渐变 + 图标着色） */
'.qi-sys-b-ic.qi-sys-has-app-ic{background:transparent!important;border:0!important;box-shadow:none!important;overflow:hidden}',
'.qi-sys-b-ic .qi-sys-app-ic{width:100%!important;height:100%!important;margin:0!important;',
'  border-radius:12px!important;font-size:17px;flex:0 0 auto}',
'#qiSysBanner .qi-sys-b-ic .qi-sys-app-ic svg{width:23px!important;height:23px!important}',
'#qiSysBanner .qi-sys-b-mid{flex:1;min-width:0}',
'.qi-sys-b-app{font-size:12.5px;font-weight:650;color:var(--qi-mat-ink);line-height:1.3}',
'.qi-sys-b-body{font-size:13px;font-weight:600;color:var(--qi-mat-ink);margin-top:2px;line-height:1.4;',
'  overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
'.qi-sys-b-time{font-size:11px;color:var(--qi-mat-ink);opacity:.8;white-space:nowrap;align-self:flex-start;margin-top:2px}',
'.qi-sys-nitem{display:flex;align-items:center;gap:10px;padding:11px;border-radius:20px;margin-bottom:10px;touch-action:pan-y}',
'.qi-sys-nitem .qi-sys-b-ic{width:34px;height:34px;flex:0 0 34px;border-radius:10px;display:flex;align-items:center;justify-content:center;',
'  background:var(--qi-mat-fill);border:1px solid var(--qi-mat-stroke)}',
'.qi-sys-nitem .qi-sys-b-ic svg{width:20px;height:20px;color:var(--qi-mat-ink)}',
'.qi-sys-nitem .qi-sys-b-ic .qi-sys-app-ic{border-radius:10px!important;font-size:16px}',
'.qi-sys-nitem .qi-sys-b-ic .qi-sys-app-ic svg{width:20px!important;height:20px!important}',
'.qi-sys-nitem .qi-sys-b-mid{flex:1;min-width:0}',
'.qi-sys-nitem .qi-sys-b-time{align-self:flex-start;margin-top:2px;font-size:10.5px}',
'.qi-sys-empty{text-align:center;opacity:.65;font-size:12.5px;padding:30px 0;text-shadow:0 1px 8px rgba(0,0,0,.5)}',
/* ===== 控制中心几何：严格 4 列正方网格 ===== */
'.qi-sys-cc-top{display:flex;justify-content:space-between;align-items:center;height:34px;',
'  margin:calc(var(--qi-sys-status-h,44px) + 8px) 2px 0;opacity:1}',
'.qi-sys-cc-top button{width:34px;height:34px;border-radius:50%;display:flex;',
'  align-items:center;justify-content:center;cursor:pointer;padding:0;',
'  filter:drop-shadow(0 1px 1px rgba(0,0,0,.45))}',
'.qi-sys-cc-top button:active{transform:scale(.94)}',
'.qi-sys-cc-top svg{width:19px;height:19px}',
'.qi-sys-grid{display:grid;grid-template-columns:repeat(4,1fr);gap:10px;',
'  grid-template-rows:repeat(3,calc((100vw - 78px)/4)) repeat(3,calc((100vw - 78px)/4 + 18px));',
'  grid-auto-rows:calc((100vw - 78px)/4);margin-top:10px}',
'/* 全部系统控件共用一套材质（唯一来源 --qi-mat-*） */',
'#qiSysStyleBase,.screen :is(.qi-sys-glass,.qi-sys-btn,.qi-sys-nitem,#qiSysBanner,',
'  .qi-sys-cc-top button,.qi-sys-mp-art,.qi-sys-fab,',
'  #qiSysFocusExp .qi-sys-icons button,#qiSysFocusExp .qi-sys-fe-x){',
'  border:1px solid var(--qi-mat-stroke);background:var(--qi-mat-fill);',
'  box-shadow:var(--qi-mat-shadow);color:var(--qi-mat-ink);',
'  -webkit-backdrop-filter:var(--qi-mat-blur);backdrop-filter:var(--qi-mat-blur);',
'  transition:transform var(--qi-dur-1) var(--qi-ease),box-shadow var(--qi-dur-2) var(--qi-ease),',
'             background var(--qi-dur-2) var(--qi-ease),opacity var(--qi-dur-2) var(--qi-ease)}',
'.qi-sys-glass{cursor:pointer;overflow:hidden}',
'.qi-sys-grid .qi-sys-glass{background:var(--qi-mat-fill)}',
'.qi-sys-glass:active{transform:scale(.955)}',
/* 2×2 播控中心 */
'.qi-sys-big{grid-column:span 2;grid-row:span 2;border-radius:22px;',
'  display:flex;flex-direction:column;padding:14px;cursor:default}',
'.qi-sys-big:active{transform:none}',
'.qi-sys-mp{display:flex;align-items:flex-start;gap:8px;height:54px}',
'.qi-sys-mp-art{width:52px;height:54px;flex:0 0 52px;border-radius:var(--qi-mat-r-sm);overflow:hidden;',
'  display:flex;align-items:center;justify-content:center}',
'.qi-sys-mp-art svg{width:27px;height:27px}',
'.qi-sys-mp-air{display:none}',
'.qi-sys-mp-txt{min-width:0;margin:18px 0 0}',
'.qi-sys-mp-txt b{display:block;font-size:17px;font-weight:600;letter-spacing:.2px;',
'  color:var(--qi-mat-ink);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
'.qi-sys-mp-txt small{display:none}',
'.qi-sys-mp-bar{display:none}',
'.qi-sys-mp-ctl{display:flex;align-items:center;justify-content:space-between;padding:0 5px;margin-top:auto}',
'/* 播控三键：无外框、无底、无阴影，元素直接放在卡片上 */',
'.qi-sys-mp-ctl button{border:0!important;background:transparent!important;box-shadow:none!important;',
'  -webkit-backdrop-filter:none!important;backdrop-filter:none!important;color:var(--qi-mat-ink)!important;',
'  width:34px;height:34px;border-radius:50%;padding:0;cursor:pointer;',
'  display:flex;align-items:center;justify-content:center}',
'.qi-sys-mp-ctl .qi-sys-mp-play{width:40px;height:40px}',
'.qi-sys-mp-ctl button:active{transform:scale(.88)}',
'.qi-sys-mp-ctl svg{width:21px;height:21px}',
'.qi-sys-mp-ctl .qi-sys-mp-play svg{width:26px;height:26px}',
'.qi-sys-mp-tag,.qi-sys-mp-meta,.qi-sys-f-txt small{display:none!important}',
/* 2×1 胶囊 */
'.qi-sys-pill{grid-column:span 2;border-radius:999px;display:flex;align-items:center;gap:10px;',
'  padding:0 14px;text-align:left;align-self:center;height:68px}',
'.qi-sys-pill .qi-sys-pill-ic{width:29px;height:29px;flex:0 0 29px;display:flex;align-items:center;justify-content:center}',
'.qi-sys-pill .qi-sys-pill-ic svg{width:29px;height:29px}',
'.qi-sys-pill b{display:block;font-size:13px;font-weight:650;line-height:1.25;letter-spacing:.1px}',
'.qi-sys-pill small{display:block;font-size:10px;opacity:.78;line-height:1.25}',
/* 专注（情景模式）胶囊 */
'.qi-sys-focus{grid-column:span 2;border-radius:999px;display:flex;align-items:center;gap:10px;',
'  padding:0 9px;text-align:left;align-self:center;height:68px}',
'.qi-sys-fab{width:46px;height:46px;flex:0 0 46px;border-radius:50%;display:flex;align-items:center;justify-content:center;cursor:pointer;flex-shrink:0}',
'.qi-sys-fab svg{width:26px;height:26px;filter:drop-shadow(0 1px 3px rgba(0,0,0,.2))}',
'.qi-sys-f-txt{min-width:0;flex:1;cursor:pointer}',
'.qi-sys-f-txt b{display:block;font-size:12.5px;font-weight:650;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
'.qi-sys-f-txt small{display:block;font-size:9.5px;opacity:.72;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
'.qi-sys-f-chev{display:flex;flex-direction:column;gap:2px;align-items:center;margin-right:6px;opacity:.8}',
'.qi-sys-f-chev i{width:5px;height:5px;transform:rotate(45deg);border:1.2px solid currentColor;border-radius:1px}',
/* 1×2 竖条：下半实心（系统实色卡）+ 图标 */
'.qi-sys-slider{grid-row:span 2;border-radius:999px;position:relative;cursor:pointer;',
'  justify-self:center;width:100%;align-self:start;touch-action:none;',
'  height:calc((100vw - 78px)/2 + 10px)}',
'.qi-sys-slider .qi-sys-fill{position:absolute;left:0;right:0;bottom:0;',
'  background:var(--qi-mat-on-bg);transition:height .18s ease}',
'.qi-sys-slider.qi-dragging .qi-sys-fill{transition:none}',
'.qi-sys-slider .qi-sys-fill svg{position:absolute;bottom:20px;left:50%;transform:translateX(-50%);',
'  width:22px;height:22px;color:var(--qi-mat-on-ink);fill:none;stroke:currentColor;stroke-width:3.4}',
/* 1×1 正圆按钮 */
'.qi-sys-round{width:100%;height:calc((100vw - 78px)/4);border-radius:50%;',
'  display:flex;align-items:center;justify-content:center;',
'  align-self:start;justify-self:center;position:relative;padding:0;overflow:visible}',
'.qi-sys-round svg{stroke-width:4.2}',
'.qi-sys-round::after{content:attr(data-name);position:absolute;top:calc(100% + 2px);left:50%;',
'  transform:translateX(-50%);font-size:10px;line-height:14px;height:14px;font-weight:500;',
'  letter-spacing:.2px;white-space:nowrap;text-align:center;color:var(--qi-mat-ink);opacity:.94;',
'  text-shadow:0 1px 4px rgba(0,0,0,.42);pointer-events:none}',
'.qi-sys-round svg{width:44px;height:44px;filter:drop-shadow(0 1px 2px rgba(0,0,0,.28))}',
/* 开启态：系统实色卡 + 反色文字，深浅色都由 dami 令牌驱动，不自创状态色 */
'.screen :is(.qi-sys-round,.qi-sys-pill,.qi-sys-focus,.qi-sys-icons button).qi-on{',
'  background:var(--qi-mat-on-bg)!important;border-color:var(--qi-mat-on-stroke)!important;',
'  color:var(--qi-mat-on-ink)!important;box-shadow:var(--qi-mat-on-shadow)!important}',
'.qi-sys-round.qi-on svg{filter:none!important}',
'.qi-sys-pill.qi-on small{opacity:.62}',
/* ===== 系统弹框层 · 唯一来源 dami .modal-overlay / .modal-dialog =====
   遮罩：与系统弹框完全一致——透明、无底色、无高斯模糊、无 backdrop-filter，
         层级沿用系统 .modal-overlay 的 99998，本层不再写任何 z-index / background / filter；
   卡片：直接复用 .modal-dialog 的 modalPop 弹出 / qiDialogOut 收回动画，
         不覆盖 transform / opacity / display / visibility，弹框自身不带显示开关；
   内容布局与文案样式集中在这一段，不再散落到材质层、状态栏层。 */
'#qiSysFocusExp{position:relative;left:auto;top:auto;text-shadow:none}',
'#qiSysFocusExp .qi-sys-fe-x{z-index:2;position:absolute;top:8px;right:9px;width:26px;height:26px;',
'  border-radius:50%;font-size:16px;line-height:1;display:flex;align-items:center;justify-content:center;cursor:pointer;padding:0}',
'#qiSysFocusExp .qi-sys-fe-x:active{transform:scale(.9)}',
'#qiSysFocusExp .qi-sys-icons{display:grid;grid-template-columns:repeat(8,1fr);gap:6px;margin-bottom:14px}',
'#qiSysFocusExp .qi-sys-icons button{aspect-ratio:1;border-radius:50%;display:flex;align-items:center;justify-content:center;cursor:pointer;padding:3px}',
'#qiSysFocusExp .qi-sys-icons svg{width:18px;height:18px}',
'#qiSysFocusExp input.inp{background:var(--qi-mat-fill)!important;color:var(--qi-modal-text,var(--qi-mat-ink))!important;',
'  border-color:var(--qi-mat-stroke)!important;border-radius:var(--qi-mat-r-sm)!important}',
'.qi-sys-confirm-msg{font-size:13px!important;line-height:1.6!important;',
'  color:var(--qi-modal-text)!important;margin:0 0 18px!important}',
/* 深色下 dami 弹框按钮被硬白描边 + 蓝色光晕的 !important 覆盖，
   丢了设置页每栏的发丝内高光与高斯模糊；这里只把描边/阴影/模糊绑回
   系统材质令牌（背景色仍由 dami 决定，不新造颜色/样式）。 */
'#screen.screen.qi-dark .modal-dialog :is(.common-alert-btn,.dialog-btn,.timi-confirm,.vip-confirm,.vip-go-btn){',
'  border:1px solid var(--qi-mat-stroke)!important;',
'  box-shadow:var(--qi-mat-shadow)!important;',
'  -webkit-backdrop-filter:var(--qi-mat-blur)!important;backdrop-filter:var(--qi-mat-blur)!important}',
/* 开场防护：与弹框层无关，单独一行 */
'html.qi-boot-on #qiSysMask.qi-on,html.qi-boot-on .qi-sys-panel.qi-on{visibility:hidden!important}',
 /* r88：初始状态的「系统更新公告」弹框若在下拉中心时还在，真机 WebView 会把它
    卷进 backdrop-filter 合成、模糊成一团异常框架。中心打开期间直接不渲染它；
    风险确认等其它系统弹框不受影响。 */
 'html.qi-sys-center-open #qiNoticeOv{visibility:hidden!important}',
/* 状态栏扩展图标 */
'.qi-sys-st-ic{display:inline-flex;align-items:center;height:14px;color:var(--qi-topbar-fg,var(--qi-solid,#111))}',
'.qi-sys-st-ic svg{width:15px;height:15px;stroke:currentColor;stroke-width:3.2;fill:none}',
'html.qi-sys-net-off .status-bar .wifi-icon,html.qi-sys-net-off .status-bar .cellular-icon{display:none!important}',
/* 子页迷你状态栏 */
'#qiSysMini{position:fixed;left:0;right:0;top:0;height:44px;z-index:9600;display:none;align-items:center;',
'  justify-content:space-between;padding:0 22px;box-sizing:border-box;color:#fff;font-size:13px;',
'  text-shadow:0 1px 4px rgba(0,0,0,.7);pointer-events:none}',
'#qiSysMini.qi-on{display:flex}',
'#qiSysMini .qi-sys-mini-r{display:flex;align-items:center;gap:5px}',
'#qiSysMini svg{width:15px;height:15px;stroke:#fff;fill:none}',
'.qi-sys-carrier{display:none;font-size:13px;font-weight:600;letter-spacing:.2px;white-space:nowrap}',
/* 浅色档打开控制中心/通知中心：状态栏文字与图标反白并带背景阴影，保持可读 */
'.screen.qi-ctrl-open:not(.qi-dark) .status-bar,',
'.screen.qi-ctrl-open:not(.qi-dark) .status-left,',
'.screen.qi-ctrl-open:not(.qi-dark) .status-right{color:#fff!important;text-shadow:none!important}',
 /* r133：整条状态栏一层柔和阴影，文字/图标/电池数字共用；挂在 #statusBar 上
    不会被图标容器的 overflow:hidden 或屏幕边界裁掉一半。 */

'.screen.qi-ctrl-open:not(.qi-dark) .status-bar .qi{stroke:#fff!important}',
'.screen.qi-ctrl-open:not(.qi-dark) .wifi-icon svg{stroke:#fff!important}',
'.screen.qi-ctrl-open:not(.qi-dark) .cellular-icon svg{fill:#fff!important}',
'.screen.qi-ctrl-open:not(.qi-dark) .battery-icon{border-color:#fff!important}',
'.screen.qi-ctrl-open:not(.qi-dark) .battery-icon::after{background:#fff!important}',
/* 电池填充是状态色，不能被反白/黑色冲掉：统一由 --qi-bat-fill 决定。
   常态跟随系统实色 --qi-solid，深色外观反白为白色（设计本意），数字另行回落深色。 */
'#screen .battery-level{background:var(--qi-bat-fill,var(--qi-solid))!important}',
'#screen,#screen .battery-level{--qi-bat-fill:var(--qi-solid)}',
'#screen .battery-level.charging{--qi-bat-fill:#34c759}',
'#screen .battery-level.low{--qi-bat-fill:#ff3b30}',
'#screen .battery-level.saver{--qi-bat-fill:#ffcc00}',
'#screen.qi-ctrl-open:not(.qi-dark) .battery-level:not(.low):not(.charging):not(.saver){--qi-bat-fill:#fff!important;background:#fff!important}',
'.screen.qi-ctrl-open:not(.qi-dark) .battery-text:not(.low){color:#fff!important;text-shadow:0 1px 5px rgba(0,0,0,.85)!important}',
'.screen.qi-ctrl-open:not(.qi-dark) .battery-level.charging + .battery-text,',
'.screen.qi-ctrl-open:not(.qi-dark) .battery-level.low + .battery-text,',
'.screen.qi-ctrl-open:not(.qi-dark) .battery-level.saver + .battery-text{color:#fff!important;text-shadow:0 0 3px rgba(0,0,0,.9)!important}',
/* 深色档填充为白色：百分比数字回落深色；状态色填充上仍用白色 */
'html body #screen.qi-dark .battery-level:not(.charging):not(.low):not(.saver){background:#fff!important;box-shadow:none!important}',
'html body #screen.qi-dark .battery-text{position:absolute;left:0;right:0;top:0;height:11px;line-height:11px;text-align:center;z-index:2;color:#1b1b1f!important;font-weight:800!important;font-size:9px;letter-spacing:-.3px;text-shadow:none!important}',
'#screen.qi-dark .battery-level.charging + .battery-text,',
'#screen.qi-dark .battery-level.low + .battery-text,',
'#screen.qi-dark .battery-level.saver + .battery-text{color:#fff!important;text-shadow:0 0 3px rgba(0,0,0,.9)!important}',
'.screen.qi-ctrl-open:not(.qi-dark) .qi-sys-st-ic{color:#fff!important}',
'/* 浅色档控制中心内文字：白字 + 与状态栏同款背景阴影；图标仍为深灰（--qi-mat-ink），两者分离 */',
'.screen.liquid-glass:not(.qi-dark) #qiSysCtrl .qi-sys-f-txt small,',
'.screen.liquid-glass:not(.qi-dark) #qiSysCtrl .qi-sys-pill b,',
'.screen.liquid-glass:not(.qi-dark) #qiSysCtrl .qi-sys-pill small,',
'.screen.liquid-glass:not(.qi-dark) #qiSysCtrl .qi-sys-round::after,',
'.screen.liquid-glass:not(.qi-dark) .qi-sys-head b{',
'  color:#fff!important;text-shadow:0 1px 5px rgba(0,0,0,.85)!important}',
/* 专注胶囊文字与播控「未在播放」：直接写模式名/标题，用蜂窝数据同款色号、不带阴影 */
'.screen.liquid-glass #qiSysCtrl .qi-sys-f-txt b,',
'.screen.liquid-glass #qiSysCtrl .qi-sys-mp-txt b{',
'  color:var(--qi-mat-on-ink)!important;text-shadow:none!important}',
'/* 开启态白色实色卡上的文字保持深灰反色，不能白底白字 */',
'.screen.liquid-glass:not(.qi-dark) #qiSysCtrl .qi-sys-pill.qi-on b,',
'.screen.liquid-glass:not(.qi-dark) #qiSysCtrl .qi-sys-pill.qi-on small{',
'  color:var(--qi-mat-on-ink)!important;text-shadow:none!important}',
'html.qi-sys-center-open .qi-sys-carrier{display:inline-flex;align-items:center}',
'html.qi-sys-center-open #statusTime,html.qi-sys-center-open #qiSysMiniTime{display:none}',
'html.qi-sys-center-open .screen.qi-ctrl-open.qi-island-on .status-left,',
'html.qi-sys-center-open .screen.qi-ctrl-open.qi-island-on .lock-status-left{opacity:1!important}',
'/* 热区：顶部左右半屏，状态栏下拉由共用层统一处理 */',
'.qi-sys-hot{position:fixed;top:0;height:44px;width:50%;z-index:9500;background:transparent;',
'  touch-action:none;-webkit-tap-highlight-color:transparent}',
'#qiSysHotL{left:0}#qiSysHotR{right:0}',
'.status-bar{touch-action:none}',
'html.qi-land-immersive .qi-sys-hot,html.qi-boot-on .qi-sys-hot,',
'html.qi-land-active .qi-sys-hot{pointer-events:none!important}',
/* 横屏游戏：顶部热区让位；横幅与岛随画面一起横过来，
   只距画面顶部（屏幕右缘）12px，不给已让位的状态栏预留 44px。 */
'html.qi-land-active #qiSysBanner{left:calc(100vw - 226px);right:auto;',
'  width:366px;top:calc(50vh - 31px);bottom:auto;rotate:90deg;transform-origin:50% 50%}',
'/* 横幅浮在桌面之上（不叠全屏遮罩），需要自己的高斯玻璃层：取自 dami 弹框统一层 */',
'#qiSysBanner{-webkit-backdrop-filter:var(--qi-mat-banner-blur)!important;backdrop-filter:var(--qi-mat-banner-blur)!important}',
/* 情景模式弹框：不依赖宿主页面自己的 .modal-overlay / .modal-dialog 样式，
   激活页等独立页（没有 dami 那套弹框 CSS）打开时也居中、按钮/输入框不裸奔。
   视觉仍取系统材质令牌 + 弹框同款 modalPop 曲线，与 dami 弹框统一层一致。 */
'.qi-sys-focus-ov{position:absolute!important;inset:0!important;z-index:99998;',
'  display:none;align-items:center!important;justify-content:center!important}',
'@keyframes qiSysDialogPop{0%{opacity:0;transform:scale(.8) translateY(30px)}',
'  100%{opacity:1;transform:scale(1) translateY(0)}}',
'#qiSysFocusExp{width:280px!important;max-width:calc(100vw - 40px)!important;padding:20px!important;',
'  box-sizing:border-box!important;border-radius:22px!important;',
'  border:1px solid var(--qi-mat-stroke,rgba(120,120,128,.28))!important;',
'  background:var(--qi-mat-fill,rgba(255,255,255,.88))!important;',
'  box-shadow:var(--qi-mat-shadow,0 14px 36px rgba(31,38,135,.10))!important;',
'  color:var(--qi-mat-ink,#1a1a20)!important;',
'  text-align:center!important;-webkit-backdrop-filter:var(--qi-mat-blur,none)!important;',
'  backdrop-filter:var(--qi-mat-blur,none)!important;',
'  animation:qiSysDialogPop .4s cubic-bezier(.175,.885,.32,1.275) both}',
'#qiSysFocusExp .dialog-title{font-size:16px!important;font-weight:600!important;',
'  line-height:1.5;color:var(--qi-mat-ink,#1a1a20)!important;margin:0 0 16px!important;padding:0!important}',
'#qiSysFocusExp .dialog-btn-wrap{display:flex!important;gap:10px;justify-content:center;margin-top:14px}',
'#qiSysFocusExp .dialog-btn{flex:1;padding:11px 6px;font-size:14px;font-weight:500;',
'  border:none;border-radius:10px;background:#007aff;color:#fff;cursor:pointer;transition:transform .15s}',
'#qiSysFocusExp .dialog-btn.cancel-btn{background:rgba(120,120,128,.18);color:var(--qi-mat-ink,#1a1a20)}',
'#qiSysFocusExp .dialog-btn:active{transform:scale(.95)}',
'#qiSysFocusExp input.inp{width:100%!important;box-sizing:border-box!important;',
'  padding:10px 12px!important;font-size:14px!important;outline:none;',
'  border:1px solid rgba(120,120,128,.35)!important;border-radius:10px!important}',
].join('\n');
function style(){if(document.getElementById('qiSysStyle'))return;var s=document.createElement('style');s.id='qiSysStyle';s.textContent=CSS;(document.head||document.documentElement).appendChild(s)}
function sysRoot(){return document.getElementById('screen')||document.body||document.documentElement}
function $(id){return document.getElementById(id)}
function statusH(){
 var sb=$('statusBar');if(sb&&sb.getBoundingClientRect().height>0){
  var h=Math.round(sb.getBoundingClientRect().height);
  document.documentElement.style.setProperty('--qi-sys-status-h',h+'px');return h}
 var h2=parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--qi-status-h'))||44;
 document.documentElement.style.setProperty('--qi-sys-status-h',h2+'px');return h2}
/* r86-regfix：横幅上沿 = 状态栏文字下沿 + (文字上沿 - 屏幕顶部)，
   即「文字到横幅的距离」严格等于「文字到顶部的距离」（r76 口径）；
   文字被隐藏（面板打开等）时回落到状态栏下沿 +1px，仍紧贴状态栏下方。 */
function bannerTop(){
 var sb=$('statusBar'),scr=$('screen')||document.body,t=$('statusTime');
 try{var b=sb&&sb.getBoundingClientRect(),h=scr&&scr.getBoundingClientRect(),r=t&&t.getBoundingClientRect();
  if(b&&h&&r&&r.height>0)return Math.round(r.bottom-h.top+(r.top-h.top))}catch(e){}
 return Math.round(statusH()+1)}
function timeAgo(at){var d=Date.now()-at;if(d<60000)return '刚刚';if(d<3600000)return Math.floor(d/60000)+'分钟前';
 return new Date(at).toLocaleTimeString('zh-CN',{hour:'2-digit',minute:'2-digit'})}
function curMode(){for(var i=0;i<S.modes.length;i++)if(S.modes[i].id===S.focus.mode)return S.modes[i];return S.modes[0]}

/* ===== 状态栏扩展（飞行 / 专注图标，网络图标让位） ===== */
 function statusExtras(){
 /* 面板打开时状态栏左侧恢复「气宇移动网络」运营商文案 */
  if(HOST){var sl=$('statusLeft');
   if(sl&&!$('qiSysCarrier')){var c=document.createElement('span');c.id='qiSysCarrier';
    c.className='qi-sys-carrier';c.textContent='气宇移动网络';sl.appendChild(c)}}
  /* 面板态：情景/飞行图标排在「气宇移动网络」文案右边；
     桌面态文案隐藏，图标仍在时间右边（隐藏节点不占位），两种状态都不删建节点。
     子页迷你状态栏同理，排在迷你运营商文案右边。 */
  var box=(HOST&&$('statusLeft'))||(!HOST&&$('qiSysMiniTime')),mn=!HOST&&$('qiSysMiniR');
 if(!box)return;
 /* 折中：两个扩展图标节点只建一次，之后只改图标内容 / display / 顺序，
    不再 remove+create（打开子程序时 apply 频繁调用，删建会让状态栏闪一下）。 */
 var tm=$(HOST?'statusTime':'qiSysMiniTime'),p=(tm&&tm.parentNode)||box;
 var cr=HOST?$('qiSysCarrier'):(p?p.querySelector('.qi-sys-carrier'):null);
 var put=function(id,name,show,after){
  var ref=(after&&after.parentNode===p)?after:(tm&&tm.parentNode===p?tm:null);
  var want=ref?ref.nextSibling:(p?p.firstChild:null);
  var e=$(id);
  if(!e){e=document.createElement('span');e.id=id;e.className='qi-sys-st-ic';
   e.style.pointerEvents='auto';e.style.cursor='pointer';
   e.addEventListener('click',function(ev){ev.stopPropagation();if(!HOST)return;open('control')});
   e.setAttribute('data-icon',name);e.innerHTML=ic(name);
   if(p)p.insertBefore(e,want)}
  else if(e.getAttribute('data-icon')!==name){e.innerHTML=ic(name);e.setAttribute('data-icon',name)}
  if(p&&(e.parentNode!==p||e.previousSibling!==ref||e.nextSibling!==want))p.insertBefore(e,want);
  e.style.display=show?'':'none';return e};
 var f=put('qiSysStFocus',curMode().icon||'moon',!!S.focus.on,cr);
 put('qiSysStAir','plane',!!S.airplane,f);
 var off=!S.wifi&&!S.cellular;
 if(HOST)document.documentElement.classList.toggle('qi-sys-net-off',off&&!S.wifi&&!S.cellular);
 if(HOST){
  var w=document.querySelector('.status-bar .wifi-icon'),c=document.querySelector('.status-bar .cellular-icon');
  if(w)w.style.display=S.wifi?'':'none';if(c)c.style.display=S.cellular?'':'none';
 }
 if(mn)mn.querySelectorAll('[data-mini-net]').forEach(function(e,i){e.style.display=((i===0&&S.wifi)||(i===1&&S.cellular))?'':'none'});
}
function apply(){
 if(HOST)document.documentElement.classList.toggle('qi-sys-no-glass',!(window.QiOS_switchState&&QiOS_switchState('glassSwitch')));
 statusExtras();
 if(HOST){renderCtrl();renderNotify()}
}
function updateMiniBroadcast(){
 try{var fs=document.querySelectorAll('iframe');
  var own=hostOwnStatus();for(var i=0;i<fs.length;i++)fs[i].contentWindow.postMessage({qiSys:'own-status',on:own,id:ID},'*')}catch(e){}
}

/* ===== 横幅通知 + 历史（全局，宿主唯一出口） ===== */
var BANNER_T=0,BANNER_OUT_T=0,BANNER_ID=null,SWIPED=false,MASK_T=0;
/* 通知图标：系统通知用 qs 内置图标；app 通知直接复用桌面 app 自身图标 DOM。
   只存归一化后的 app key（不存 HTML），渲染时按 key 取图标，自动跟随 app 图标变化。 */
function normAppKey(s){
 var key=String(s||'');
 try{var m=key.match(/([^\/?#]+\.html)/i);if(m)key=m[1];key=key.replace(/\.html$/i,'').toLowerCase();
  var as=document.querySelectorAll('.app[data-app]');
  for(var i=0;i<as.length;i++){
   var k=as[i].getAttribute('data-app'),nm=as[i].querySelector('.app-name');
   if(k===key||(nm&&nm.textContent.trim()===String(s).trim()))return k}
  var ds=document.querySelectorAll('.dock-app[data-app]');
  for(var j=0;j<ds.length;j++){var dk=ds[j].getAttribute('data-app');if(dk===key)return dk}
 }catch(e){}
 return ''}
function appIconNode(key){
 if(!key)return null;
 return document.querySelector('.app[data-app="'+key+'"] .app-icon')||
        document.querySelector('.dock-app[data-app="'+key+'"] .dock-app-icon')}
function appIconHTML(key){var n=appIconNode(key);
 if(!n||!n.innerHTML)return '';
 /* 保留 app-icon / dock-app-icon 原类名与内联样式，让 dami 的液态玻璃、
    深色、no-glass 图标规则原样作用于通知里的缩小副本 */
 var cls=(n.className||'app-icon')+' qi-sys-app-ic',st=n.getAttribute('style')||'';
 /* --qi-ic 是 dami 按 app 下发的图标主题色，克隆脱出 .app 后会退回默认蓝；
    把计算值内联给副本，深色档的 color-mix 规则仍可继续作用于它 */
 var qiic='';try{qiic=getComputedStyle(n).getPropertyValue('--qi-ic').trim()}catch(e){}
 if(qiic)st+=(st&&st.slice(-1)!==';'?';':'')+'--qi-ic:'+qiic;
 return '<div class="'+cls+'"'+(st?' style="'+st+'"':'')+'>'+n.innerHTML+'</div>'}
function iconInner(m){return ic(m.icon||'bell')}
/* 存档里的 icon 字段：系统通知用指定图标，app 通知统一留 'bell' 作旧记录回退；
   真正的 app 图标由 appKey 在渲染时取 DOM，不写进存档。 */
function appIcon(opts){
 if(opts&&opts.icon&&ICONS[opts.icon])return opts.icon;
 if(opts&&opts.iconName&&ICONS[opts.iconName])return opts.iconName;
 return 'bell'}
function notifySend(title,body,opts){
 opts=opts||{};title=String(title||'qiyuOS');body=String(body||'');
 if(!HOST){
  if(window.parent!==window){try{window.parent.postMessage({qiSys:'notify',title:title,body:body,opts:opts,id:ID},'*')}catch(e){}}
  else{S.history.unshift({id:'n'+Date.now(),app:opts.app||title,title:title,body:body,
    icon:appIcon(opts),appKey:(opts.icon||opts.iconName||(opts.app==='qiyuOS'))?'':normAppKey(opts.app||opts.target),
   at:Date.now(),tag:opts.tag||('t'+title)});save();renderNotify()}
  return null}
 var now=Date.now(),tag=opts.tag||('t'+title);
 for(var i=0;i<S.history.length;i++)if(S.history[i].tag===tag&&now-S.history[i].at<1200)return null;
 var m={id:'n'+now+Math.random().toString(36).slice(2,6),app:opts.app||title,title:title,body:body,
  icon:appIcon(opts),appKey:(opts.icon||opts.iconName||(opts.app==='qiyuOS'))?'':normAppKey(opts.app||opts.target),
  at:now,tag:tag};
 S.history.unshift(m);if(S.history.length>HIST_MAX)S.history.length=HIST_MAX;save();
 post();renderNotify();showBanner(m);
 return m.id}
function bannerHTML(m,mini){
 var ap=m.appKey?appIconHTML(m.appKey):'';
 return '<div class="qi-sys-b-ic'+(ap?' qi-sys-has-app-ic':'')+'">'+(ap||iconInner(m))+'</div>'+
  '<div class="qi-sys-b-mid"><div class="qi-sys-b-app"></div><div class="qi-sys-b-body"></div></div>'+
  '<div class="qi-sys-b-time">'+(mini?timeAgo(m.at):'刚刚')+'</div>'
}
function fill(node,m,mini){node.innerHTML=bannerHTML(m,mini);
 node.querySelector('.qi-sys-b-app').textContent=m.app||m.title;
 node.querySelector('.qi-sys-b-body').textContent=m.body||'';
}
function removeHistory(id){
 S.history=S.history.filter(function(m){return m.id!==id});save();post();renderNotify()}
function showBanner(m){
 if(!HOST)return;
 var h=document.documentElement;
 /* 开场动画期间：横屏游戏照常弹（随画面旋转）、竖屏普通子 app 仍按全局口径弹；
     只有没有任何子页的纯桌面开场才暂不弹横幅（仍入历史）。 */
 if(h.classList.contains('qi-boot-on')&&!document.querySelector('.qi-sub-frame'))return;
 var b=$('qiSysBanner');if(!b)return;
 clearTimeout(BANNER_T);clearTimeout(BANNER_OUT_T);SWIPED=false;fill(b,m,false);BANNER_ID=m.id;
 b.classList.remove('qi-out');
 if(!document.documentElement.classList.contains('qi-land-active'))b.style.top=bannerTop()+'px';else b.style.top='';
 b.style.transform='';b.style.opacity='';b.classList.remove('qi-swiping');
 b.onclick=function(e){e.stopPropagation();
  /* 侧滑退出动画期间合成 click 会抢在 200ms 的删除回调前：此时不要重置 SWIPED、不要提前收横幅 */
  if(/120%/.test(b.style.transform)||b.style.opacity==='0')return;
  if(SWIPED){SWIPED=false;return}dismissBanner(true)};
 void b.offsetWidth;b.classList.add('qi-on');
 try{if(window.Haptic&&Haptic.play)Haptic.play('notification')}catch(e){}
 BANNER_T=setTimeout(function(){dismissBanner(true)},4200)}
function dismissBanner(animate){
 var b=$('qiSysBanner');if(!b)return;
 clearTimeout(BANNER_T);clearTimeout(BANNER_OUT_T);BANNER_ID=null;
 /* 归档到通知中心：只收起横幅，历史保留；收回走 qiBannerOut 动画 */
 if(!b.classList.contains('qi-on')){b.classList.remove('qi-out');return}
 b.classList.remove('qi-on');b.classList.remove('qi-swiping');
 if(animate===false){b.classList.remove('qi-out');b.style.transform='';b.style.opacity='';return}
 /* 不清 inline：上滑松手时手指位置就是动画起点；普通关闭时 inline 本为空 */
 b.classList.add('qi-out');
 BANNER_OUT_T=setTimeout(function(){b.classList.remove('qi-out');b.style.transform='';b.style.opacity=''},360)}
var NOTIFY_SIG='';
function renderNotify(force){
 var box=$('qiSysNotifyList');if(!box)return;
 var sig=S.history.map(function(m){return m.id+'|'+m.at}).join(',');
 if(!force&&sig===NOTIFY_SIG)return;NOTIFY_SIG=sig;
 box.innerHTML='';
 if(!S.history.length){box.innerHTML='<div class="qi-sys-empty">暂无通知</div>';return}
 S.history.forEach(function(m){var d=document.createElement('div');d.className='qi-sys-nitem';fill(d,m,true);
  var id=m.id;
  d.addEventListener('click',function(e){e.stopPropagation();if(d.__qiSwiped){d.__qiSwiped=false;return}});
  swipe(d,function(){removeHistory(id)},function(){d.__qiSwiped=true});
  box.appendChild(d)});
}
/* 左右滑动删除（横幅 / 通知卡片共用）：只认横向占优 */
function swipe(el,onDel,mark,onSwipeUp){
 var sx=0,sy=0,down=false,moved=false,vert=false,lastDx=0,lastDy=0,lastTouch=0;
 function start(x,y){down=true;sx=x;sy=y;moved=false;vert=false;lastDx=0;lastDy=0;
  el.classList.add('qi-swiping');el.style.transition='none'}
 function move(x,y){if(!down)return;var dx=x-sx,dy=y-sy;
  lastDx=dx;lastDy=dy;
  if(onSwipeUp&&-dy>10&&-dy>Math.abs(dx)*1.05){vert=true;moved=false;
   el.style.transform='translateY('+Math.max(dy,-90)+'px)';
   el.style.opacity=String(Math.max(.35,1+dy/160));return}
  if(!vert&&Math.abs(dx)>8&&Math.abs(dx)>Math.abs(dy)){moved=true;el.style.transform='translateX('+dx+'px)';
   el.style.opacity=String(Math.max(.25,1-Math.abs(dx)/220))}}
 function up(x,y){if(!down)return;down=false;
  var dx=(typeof x==='number'&&x)?x-sx:lastDx;
  var dy=(typeof y==='number'&&y)?y-sy:lastDy;
  el.classList.remove('qi-swiping');el.style.transition='';
  /* 上滑关闭 = 归档（onSwipeUp 自行决定是否保留历史），不走侧滑删除 */
  if(vert&&dy<=-40){vert=false;
   /* 保留拖动的 inline 位置作为收回动画起点，不再瞬间弹回原位 */
   if(mark)mark();setTimeout(function(){if(mark)mark(false)},0);
   if(onSwipeUp)onSwipeUp();return}
  vert=false;
  if((moved||Math.abs(dx)>58)&&Math.abs(dx)>58){if(mark)mark();
   el.style.transform='translateX('+(dx>0?'120%':'-120%')+')';el.style.opacity='0';
   setTimeout(function(){try{onDel()}catch(_){}},200);return}
  el.style.transform='';el.style.opacity='';
  if(mark)mark();setTimeout(function(){if(mark)mark(false);moved=false},0)}
 /* 桌面 pointer 链 */
 el.addEventListener('pointerdown',function(e){if(Date.now()-lastTouch<600)return;start(e.clientX,e.clientY)},{passive:true});
 el.addEventListener('pointermove',function(e){if(Date.now()-lastTouch<600||!down)return;move(e.clientX,e.clientY)},{passive:true});
 el.addEventListener('pointerup',function(e){if(Date.now()-lastTouch<600)return;up(e.clientX,e.clientY)},{passive:true});
 el.addEventListener('pointercancel',function(e){if(Date.now()-lastTouch<600)return;up(e.clientX,e.clientY)},{passive:true});
 /* 真机 touch 链（WebToApp 里横幅/通知卡侧滑删除此前走不到 pointerup，会被滚动接管） */
 el.addEventListener('touchstart',function(e){lastTouch=Date.now();var q=e.touches[0];if(q)start(q.clientX,q.clientY)},{passive:true});
 el.addEventListener('touchmove',function(e){var q=e.touches[0];if(q)move(q.clientX,q.clientY)},{passive:true});
 el.addEventListener('touchend',function(e){var q=e.changedTouches&&e.changedTouches[0];up(q?q.clientX:undefined,q?q.clientY:undefined)},{passive:true});
 el.addEventListener('touchcancel',function(e){var q=e.changedTouches&&e.changedTouches[0];up(q?q.clientX:undefined,q?q.clientY:undefined)},{passive:true});
 return function(){return moved};
}
/* 系统弹框统一开关：只走 dami 的 qiShowOverlay / qiHideOverlay（含收回动画），
   不再各写一份 try/catch 兜底，也不自建显示状态。 */
function dlgShow(ov){
 try{if(window.qiShowOverlay)qiShowOverlay(ov);else ov.style.setProperty('display','flex')}
 catch(e){ov.style.setProperty('display','flex')}}
function dlgHide(ov,removeAfter){
 try{if(window.qiHideOverlay)qiHideOverlay(ov,!!removeAfter);
  else{ov.style.display='none';if(removeAfter&&ov.parentNode)ov.parentNode.removeChild(ov)}}
 catch(e){ov.style.display='none';if(removeAfter&&ov.parentNode)ov.parentNode.removeChild(ov)}}
function sysConfirm(title,msg,onOk){
 var scr=$('screen')||document.body;
 var ov=document.createElement('div');ov.className='modal-overlay qi-sys-confirm-ov';
 ov.innerHTML='<div class="modal-dialog"><div class="dialog-title"></div>'+
  '<p class="qi-sys-confirm-msg"></p><div class="dialog-btn-wrap">'+
  '<button class="dialog-btn cancel-btn" data-act="cancel">取消</button>'+
  '<button class="dialog-btn" data-act="ok">确定</button></div></div>';
 ov.querySelector('.dialog-title').textContent=title;
 ov.querySelector('.qi-sys-confirm-msg').textContent=msg;
 scr.appendChild(ov);dlgShow(ov);
 ov.addEventListener('click',function(e){
  var a=e.target&&e.target.dataset?e.target.dataset.act:'';
  if(e.target!==ov&&!a)return;
  dlgHide(ov,true);
  if(a==='ok'&&onOk)onOk();
 });
}
function closeFocusExp(){
 /* .qi-on 仅作"当前展开"标记，不承担任何显示样式；开关统一由系统 overlay 管 */
 var fe=$('qiSysFocusExp');if(fe)fe.classList.remove('qi-on');
 var ov=$('qiSysFocusExpOv');if(ov)dlgHide(ov);
}
function focusExpOpen(){var ov=$('qiSysFocusExpOv');
 return !!ov&&!ov.classList.contains('qi-closing')&&(ov.style.display==='flex'||getComputedStyle(ov).display==='flex')}

/* ===== 面板骨架 ===== */
var OPEN='';
function mountHost(){
 if($('qiSysMask'))return;
 var root=sysRoot();
 var mask=document.createElement('div');mask.id='qiSysMask';root.appendChild(mask);
 mask.addEventListener('click',function(){closeFocusExp();close()});
 var bn=document.createElement('div');bn.id='qiSysBanner';bn.setAttribute('role','status');root.appendChild(bn);
 swipe(bn,function(){if(BANNER_ID)removeHistory(BANNER_ID);dismissBanner(false)},
  function(v){SWIPED=v!==false},
  function(){dismissBanner(true)});   /* 上滑：归档到通知中心，历史保留 */
 var blankClose=function(el){el.addEventListener('click',function(e){
  if(e.target===el){close();return}
  if(e.target.closest&&(e.target.closest('#qiSysFocusExp')||e.target.closest('#qiSysFocusExpOv')))return;
  if(focusExpOpen()&&e.target.closest&&e.target.closest('#qiSysCtrl'))closeFocusExp();
 })};
 var np=document.createElement('div');np.id='qiSysNotify';np.className='qi-sys-panel';np.setAttribute('role','region');
 blankClose(np);
 np.innerHTML='<div class="qi-sys-head"><b>通知中心</b><button class="qi-sys-btn" id="qiSysClear">清空通知</button></div>'+
  '<div id="qiSysNotifyList"></div>';root.appendChild(np);
 $('qiSysClear').onclick=function(e){e.stopPropagation();S.history=[];save();post();renderNotify()};
 var cp=document.createElement('div');cp.id='qiSysCtrl';cp.className='qi-sys-panel';cp.setAttribute('role','region');
 cp.innerHTML='<div class="qi-sys-cc-top">'+
   '<button id="qiSysPlus" title="设置" aria-label="设置">'+ic('gear')+'</button>'+
   '<button id="qiSysPower" title="重启" aria-label="重启">'+ic('power')+'</button></div>'+
  '<div class="qi-sys-grid" id="qiSysGrid"></div>';
 root.appendChild(cp);
 blankClose(cp);
 $('qiSysPlus').onclick=function(e){e.stopPropagation();close();try{if(window.openAppByName)openAppByName('setting');
   else{var a=document.querySelector('.app[data-app="setting"]');if(a)a.click()}}catch(_){}};
 $('qiSysPower').onclick=function(e){e.stopPropagation();close();try{window.qiShowOverlay&&qiShowOverlay(document.getElementById('rebootDialogOverlay')||document.getElementById('logoutDialogOverlay'))}catch(_){}};
 buildCtrl();
 var sb=$('statusBar');
  if(sb){
  var sy=0,sx=0,down=false,t0=0,which='notify',lastT=0,dy=0,dx=0;
  function whichOf(x){var r=sb.getBoundingClientRect();return (x<r.left+r.width/2)?'notify':'control'}
  function st(y,x,w){down=true;sy=y;sx=x;t0=Date.now();which=w;dy=0;dx=0}
  function mv(y,x){if(down){dy=y-sy;dx=Math.abs(x-sx)}}
  function ed(){if(!down)return;down=false;
   if(dy>24&&dy>dx*1.05){open(which);return}
   if(Math.abs(dy)<12&&Date.now()-t0<600)tapHot(which)}
  sb.addEventListener('pointerdown',function(e){if(Date.now()-lastT<600)return;st(e.clientY,e.clientX,whichOf(e.clientX))},{passive:true});
  sb.addEventListener('pointermove',function(e){if(Date.now()-lastT<600)return;mv(e.clientY,e.clientX)},{passive:true});
  sb.addEventListener('pointerup',ed,{passive:true});
  sb.addEventListener('pointercancel',function(){down=false},{passive:true});
  sb.addEventListener('touchstart',function(e){lastT=Date.now();var q=e.touches[0];if(q)st(q.clientY,q.clientX,whichOf(q.clientX))},{passive:true});
  sb.addEventListener('touchmove',function(e){var q=e.touches[0];if(q)mv(q.clientY,q.clientX)},{passive:true});
  sb.addEventListener('touchend',ed,{passive:true});
  sb.addEventListener('touchcancel',function(){down=false},{passive:true});
  /* r86-regfix：灵动岛 z-index 高于状态栏热区，岛覆盖右半屏时下拉会被岛吞掉。
     document 捕获层只处理「起点在状态栏板块内的纵向下拉」，不处理点击、不拦截
     事件，岛自身的点击展开与热区点击保持原样；横屏游戏 / 开场态排除。 */
  var dSy=0,dSx=0,dDown=false,dWhich='notify',dDy=0,dDx=0;
  function dAllow(){var h=document.documentElement;
   return !(h.classList.contains('qi-land-immersive')||h.classList.contains('qi-boot-on')||h.classList.contains('qi-land-active'))}
  function dSt(pt){if(!dAllow()||!pt||pt.clientY>48)return;dDown=true;dSy=pt.clientY;dSx=pt.clientX;dDy=0;dDx=0;
   dWhich=(pt.clientX<window.innerWidth/2)?'notify':'control'}
  function dMv(pt){if(dDown&&pt){dDy=pt.clientY-dSy;dDx=Math.abs(pt.clientX-dSx)}}
  function dEd(){if(!dDown)return;dDown=false;
   if(dDy>24&&dDy>dDx*1.05)open(dWhich)}
  /* 只走 touch* 捕获链：touch→滚动时 Chrome 会发 pointercancel 并停发 pointermove，
     若混用 pointer* 会把 dDown 提前清空、位移也停在 26px 附近，下拉唤不出中心。 */
  document.addEventListener('touchstart',function(e){dSt(e.touches[0])},{capture:true,passive:true});
  document.addEventListener('touchmove',function(e){dMv(e.touches[0])},{capture:true,passive:true});
  document.addEventListener('touchend',dEd,{capture:true,passive:true});
 }
 [['qiSysHotL','notify'],['qiSysHotR','control']].forEach(function(p){
  var h=document.createElement('div');h.id=p[0];h.className='qi-sys-hot';h.dataset.which=p[1];
  root.appendChild(h);hot(h,p[1])});
 placePanels();
}
/* ===== 上滑关闭中心：document 捕获阶段统一判定 =====
   之前挂在面板/遮罩自身，滚动容器或按钮会把 touchmove/touchend 吞掉。
   改在 document 捕获链；但**起手落在交互控件上不算上滑**：
   亮度/音量竖条、圆按钮、胶囊、播控键、通知卡、横幅、确认弹框都要能正常拖动/点击，
   否则拖滑块向上会直接把控制中心关掉。空白区 / 内容滚到底后再次上滑才关闭。 */
(function(){
 /* r133 灵敏度：空白区 14px 即判上滑（原 24px），touchend 再兜底判一次，
    真机 touchmove 被滚动吞掉时仍能关；护栏 460→260ms 减少关完的钝感。
    交互控件起手仍排除：亮度/音量滑块、横幅、圆按钮、胶囊都要能正常拖动/点击。 */
 var INTERACTIVE='.qi-sys-slider,#qiSysBanner';
 var sy=0,sx=0,down=false,lastTouch=0,SLIDER_T=0,recentSlider=false,onCtrl=false;
 function swallow(e){if(!e)return;try{e.stopPropagation();if(e.cancelable)e.preventDefault()}catch(_){}}
 function start(y,x,t){if(!OPEN)return;
  /* 记录最近一次「起手落在亮度/音量滑块」的时刻：紧随其后的圆按钮短上滑
     视为滑块拖动余势（避免误关），700ms 外或其它起手一律按 14px 灵敏判定。 */
  if(t&&t.closest&&t.closest('.qi-sys-slider')){SLIDER_T=Date.now();return}
  if(t&&t.closest&&t.closest('#qiSysBanner'))return;
  recentSlider=Date.now()-SLIDER_T<1500;
  onCtrl=!!(t&&t.closest&&t.closest('.qi-sys-round,.qi-sys-pill'));
  down=true;sy=y;sx=x;endY=y;endX=x}
 function judge(y,x,e){if(!down||!OPEN)return false;
  var dy=y-sy,dx=Math.abs(x-sx),need=(recentSlider&&onCtrl)?200:14;
  if(dy<=-need&&-dy>dx*1.0){down=false;
   /* 关闭后本轮剩余 touch 事件在捕获阶段吞掉，并留短护栏防背景页面上滑穿透 */
   window.__qiSysSwipeGuardUntil=Date.now()+260;
   document.documentElement.classList.add('qi-sys-swipe-lock');
   swallow(e);try{close()}catch(_){}return true}
  return false}
 function move(y,x,e){if(!down||!OPEN)return;
  if(document.querySelector('.qi-swiping'))return;
  if(document.querySelector('.qi-sys-slider.qi-dragging')){SLIDER_T=Date.now();return}
  endY=y;endX=x;judge(y,x,e)}
 function end(e){var was=down;down=false;
  if(was&&OPEN&&!document.documentElement.classList.contains('qi-sys-swipe-lock'))judge(endY,endX,e);
  if(document.documentElement.classList.contains('qi-sys-swipe-lock')){
   swallow(e);document.documentElement.classList.remove('qi-sys-swipe-lock')}}
 var endY=0,endX=0;
 document.addEventListener('touchstart',function(e){lastTouch=Date.now();
  if(Date.now()<(window.__qiSysSwipeGuardUntil||0)){swallow(e);return}
  var q=e.touches[0];if(q)start(q.clientY,q.clientX,e.target)},{capture:true,passive:false});
 document.addEventListener('touchmove',function(e){
  if(document.documentElement.classList.contains('qi-sys-swipe-lock')){swallow(e);return}
  var q=e.touches[0];if(q)move(q.clientY,q.clientX,e)},{capture:true,passive:false});
 document.addEventListener('touchend',end,{capture:true,passive:false});
 document.addEventListener('touchcancel',function(e){var q=e.changedTouches&&e.changedTouches[0];if(q)move(q.clientY,q.clientX,e);end(e)},{capture:true,passive:false});
 /* 桌面 pointer 链兜底：只在没有 touch 的时间窗内生效 */
 function pstart(e){if(Date.now()-lastTouch<600||Date.now()<(window.__qiSysSwipeGuardUntil||0))return;start(e.clientY,e.clientX,e.target)}
 function pmove(e){if(Date.now()-lastTouch<600||!down||Date.now()<(window.__qiSysSwipeGuardUntil||0))return;move(e.clientY,e.clientX,e)}
 document.addEventListener('pointerdown',pstart,{capture:true,passive:false});
 document.addEventListener('pointermove',pmove,{capture:true,passive:false});
 document.addEventListener('pointerup',end,{capture:true,passive:false});
 document.addEventListener('pointercancel',function(){down=false},{capture:true,passive:false});
})();
function placePanels(){statusH();
 ['qiSysNotify','qiSysCtrl'].forEach(function(id){var e=$(id);if(e){e.style.top='0px';e.style.maxHeight='100%'}});
 var b=$('qiSysBanner');if(b)b.style.top=document.documentElement.classList.contains('qi-land-active')?'':bannerTop()+'px';
}
window.addEventListener('resize',function(){placePanels();statusExtras()});
function hot(el,which){
 var sy=0,sx=0,down=false,t=0,dy=0,dx=0,lastT=0;
 function st(y,x){down=true;sy=y;sx=x;t=Date.now();dy=0;dx=0}
 function mv(y,x){if(down){dy=y-sy;dx=Math.abs(x-sx)}}
 function ed(){if(!down)return;down=false;
  if(dy>24&&dy>dx*1.05){open(which);return}
  if(Math.abs(dy)<12&&Date.now()-t<600){tapHot(which)}}
 el.addEventListener('pointerdown',function(e){if(Date.now()-lastT<600)return;st(e.clientY,e.clientX)},{passive:true});
 el.addEventListener('pointermove',function(e){if(Date.now()-lastT<600)return;mv(e.clientY,e.clientX)},{passive:true});
 el.addEventListener('pointerup',ed,{passive:true});
 el.addEventListener('pointercancel',function(){down=false},{passive:true});
 el.addEventListener('touchstart',function(e){lastT=Date.now();var q=e.touches[0];if(q)st(q.clientY,q.clientX)},{passive:true});
 el.addEventListener('touchmove',function(e){var q=e.touches[0];if(q)mv(q.clientY,q.clientX)},{passive:true});
 el.addEventListener('touchend',ed,{passive:true});
 el.addEventListener('touchcancel',function(){down=false},{passive:true});
}
function tapHot(which){
 if(window.qiSysPreTap&&window.qiSysPreTap(which))return;
 if(OPEN===which){close();return}
 open(which)}
function open(which){
 /* r132：开机 1.5s 内忽略唤出，杜绝初始状态自动出现通知中心。
    r133：开场态 qi-boot-on 会持续数秒（游戏开场），不能整段拦死，
    否则子页热区点不开中心；初始态由时间护栏 + boot() 强制归零保证。 */
 if(HOST&&Date.now()-BOOT_TS<1500)return;
 if(!HOST){if(GAMEPAGE)return;try{window.parent.postMessage({qiSys:'open',which:which,id:ID},'*')}catch(e){};return}
 if(OPEN===which)return;
 /* r88：下拉中心前若系统更新公告还在，按弹框自身「确定」收起（与进入游戏开场
    同源），杜绝初始状态残留的公告框架被高斯遮罩模糊成异常色块。打开中心后
    由开关触发的风险确认弹框不在此时机，不会被收掉。 */
 try{var _ov=document.getElementById('qiNoticeOv'),_ok=document.getElementById('qiNoticeOk');
  if(_ov&&_ok&&getComputedStyle(_ov).display!=='none')_ok.click()}catch(e){}
 OPEN=which;clearTimeout(MASK_T);
 ['qiSysNotify','qiSysCtrl'].forEach(function(id){var e=$(id);if(e){e.classList.remove('qi-sys-closing')}});placePanels();
 document.documentElement.classList.toggle('qi-sys-no-glass',!(window.QiOS_switchState&&QiOS_switchState('glassSwitch')));
 clearTimeout(MASK_T);$('qiSysMask').classList.add('qi-on');
 var _pn=$('qiSysNotify'),_pc=$('qiSysCtrl'),_cur=which==='notify'?_pn:_pc,_oth=which==='notify'?_pc:_pn;
 if(_oth){_oth.classList.add('qi-sys-hidden');_oth.classList.remove('qi-on');_oth.classList.remove('qi-sys-closing')}
 if(_cur){_cur.classList.remove('qi-sys-hidden');_cur.classList.add('qi-on')}
 var sc=$('screen');if(sc)sc.classList.add('qi-ctrl-open');   /* 沿用改之前控制中心的状态栏反白样式 */
 document.documentElement.classList.add('qi-sys-center-open');
 renderNotify(true);renderCtrl();renderMusic();musicPoll();updateMiniBroadcast();
 try{if(window.Haptic&&Haptic.play)Haptic.play('panel')}catch(e){}
}
function close(){
 if(!HOST){if(GAMEPAGE)return;try{window.parent.postMessage({qiSys:'open',which:'',id:ID},'*')}catch(e){};return}
 if(!OPEN)return;var _prev=OPEN;OPEN='';
 var m=$('qiSysMask');
 /* 关闭动画：面板向上收出屏幕（.34s），期间遮罩材质保持完成态、色调不变，
    收完才撤遮罩与状态栏反白类；不透明度全程不插值。 */
 ['qiSysNotify','qiSysCtrl'].forEach(function(id){var e=$(id);if(e){e.classList.remove('qi-on');e.classList.remove('qi-sys-closing');e.classList.add('qi-sys-hidden')}});
 var _cur=$(_prev==='notify'?'qiSysNotify':'qiSysCtrl');
 if(_cur){_cur.classList.remove('qi-sys-hidden');_cur.classList.add('qi-sys-closing')}
 clearTimeout(MASK_T);MASK_T=setTimeout(function(){
  ['qiSysNotify','qiSysCtrl'].forEach(function(id){var e=$(id);if(e)e.classList.remove('qi-sys-closing')});
  if(m)m.classList.remove('qi-on');
  var sc=$('screen');if(sc)sc.classList.remove('qi-ctrl-open');
  document.documentElement.classList.remove('qi-sys-center-open');
  updateMiniBroadcast();
 },340);
 closeFocusExp();
 try{if(window.Haptic&&Haptic.play)Haptic.play('panel')}catch(e){}
}

/* ===== 播控中心桥：与气宇音乐（music.html 池页）双向通桥 =====
   宿主读 iframe 里 window.playerState，控制走 window.musicAppAPI；
   池页尚不存在时先用 qiOpenSub 起页再重试，保证"能接入控制气宇音乐"。 */
var MUSIC_T=0;
function musicFrame(){return document.querySelector('iframe[data-qisub="music.html"]')}
function musicAPI(){try{var f=musicFrame();return f&&f.contentWindow.musicAppAPI}catch(e){return null}}
function musicState(){
 var st=null;try{var f=musicFrame();if(f)st=f.contentWindow.playerState}catch(e){}
 if(!st)return {title:'未在播放',artist:'气宇音乐',playing:false,pos:0,dur:0};
 var s=st.currentSong||{},dur=+st.duration||0,pos=(+st.progress||0)*dur;
 return {title:s.title||s.name||'未在播放',artist:s.artist||'气宇音乐',
  playing:!!st.isPlaying,pos:pos,dur:dur,cover:s.cover||''}}
function musicCmd(c,retry){
 var a=musicAPI();
 if(!a){
  var n=retry||0;
  if(n===0&&window.qiOpenSub){try{window.qiOpenSub('music.html')}catch(e){}}
  /* music.html 较大，首次起页要等 API 就绪后补发指令，最多重试 ~7s */
  if(n<14)setTimeout(function(){musicCmd(c,n+1)},450)
  return}
 try{
  if(c==='toggle')a.togglePlay&&a.togglePlay();
  else if(c==='next')a.playNext&&a.playNext();
  else if(c==='prev')a.playPrev&&a.playPrev();
  else if(c==='open')a.openFullPlayer&&a.openFullPlayer();
 }catch(e){}
 setTimeout(renderMusic,180);setTimeout(renderMusic,600)}
function renderMusic(){
 var e=$('qiSysBig');if(!e)return;
 var m=musicState(),mode=curMode();
 var art=$('qiSysMpArt'),tt=$('qiSysMpTitle'),ar=$('qiSysMpArtist'),
     bar=$('qiSysMpBar'),pb=$('qiSysMpPlay'),tag=$('qiSysBigT'),sub=$('qiSysBigS');
 if(art){
  var cv=(m.cover&&/^(https?:|data:image\/|blob:)/i.test(m.cover))?m.cover:'';
  /* 无封面时复用 dami 桌面「气宇音乐」app 图标（描边改灰），不再自绘音符 */
  var desk=document.querySelector('.app[data-app=music] .app-icon svg'),
      svg=desk?desk.outerHTML.replace(/stroke="#fff"/g,'stroke="var(--qi-mat-on-ink)"'):'';
  art.innerHTML=cv?'<img src="'+String(m.cover).replace(/"/g,'')+'" style="width:100%;height:100%;object-fit:cover">':svg||ic('note');
  art.style.background=cv?'transparent':'var(--qi-mat-fill)';
  art.style.color='var(--qi-mat-on-ink)';
 }
 if(tt)tt.textContent=m.title;
 if(ar)ar.textContent=m.artist;
 if(bar)bar.style.width=(m.dur>0?Math.min(100,m.pos/m.dur*100):0)+'%';
 if(pb)pb.innerHTML=ic(m.playing?'pause':'play');
  if(sub)sub.textContent=m.playing?'正在播放':'未在播放';
  if(tag)tag.textContent=S.airplane?'飞行模式':(S.focus.on?mode.name:'气宇音乐 · 播控中心');
}
function musicPoll(){if(MUSIC_T)return;MUSIC_T=setInterval(function(){if(OPEN==='control')renderMusic()},1000)}

/* ===== 控制中心：圆形按钮全部绑定 dami 设置页真实开关 ===== */
var ROUNDS=[
 {k:'glassSwitch',n:'沉浸光感视效',i:'cc_glass'},
 {k:'transSwitch',n:'通透元素质感',i:'wave'},
 {k:'liquidGlassSwitch',n:'质感轮廓玻璃',i:'cc_hide'},
 {k:'animSwitch',n:'高级动画效果',i:'activity'},
 {k:'hapticSwitch',n:'震动反馈',i:'cc_haptic'},
 {k:'powerSaveSwitch',n:'省电模式',i:'cc_batt'},
 {k:'batteryPercentSwitch',n:'显示电池百分比',i:'circdot'},
 {k:'dark',n:'深色外观',i:'cc_dark'},
 {k:'qiWallRandomSwitch',n:'随机渐变',i:'cc_wall'},
 {k:'navHotzoneSwitch',n:'扩展导航条触控热区',i:'cc_guard'}
];   /* 全部绑定 dami 设置页真实开关，无自创项 */
/* dark 走 dami 主题机制（QiOS_temporaryTheme / QiOS_setTheme），不属于设置页开关桥 */
var SWITCH_IDS=ROUNDS.filter(function(x){return x.k!=='dark'}).map(function(x){return x.k});
/* 重要开关：切换前用系统弹框再次确定，并提示潜在风险 */
var RISK_SWITCHES={
 navHotzoneSwitch:'关闭后，全面屏手势可能会和你系统的手势产生冲突；开启后导航条附近点击更容易误触。',
 glassSwitch:'关闭沉浸光感视效会同时改变控制中心、通知中心与设置页的玻璃材质表现。',
 animSwitch:'关闭高级动画效果后，开场与展开动画将直接呈现，不再有过渡。',
 hapticSwitch:'切换震动反馈会影响全局触感，包括游戏内操作反馈。'
};
function settingState(k){
 try{
  if(SWITCH_IDS.indexOf(k)>=0)return !!(window.QiOS_switchState&&QiOS_switchState(k));
  var g=window.QiOS_getSystemSettings&&QiOS_getSystemSettings();
  if(k==='dark')return !!(g&&g.theme==='dark'||document.getElementById('screen')&&document.getElementById('screen').classList.contains('qi-dark'));
  if(k==='glass')return !!(g&&g.glass);
  if(k==='haptic')return !!(window.Haptic&&Haptic.isEnabled&&Haptic.isEnabled());
  if(k==='power')return !!(window.QiOS_getPowerSave&&QiOS_getPowerSave());
  if(k==='battpct')return !!(window.QiOS_getBatteryPercent&&QiOS_getBatteryPercent());
  if(k==='wallrand')return !!(window.QiOS_wallRandom&&QiOS_wallRandom());
  if(k==='navguard'||k==='navhide'){
   var p=JSON.parse(localStorage.getItem('qiyu-sidebar-prefs-v1')||'{}'),t=p.toggles||{};
   return k==='navguard'?t.navGuard!==false:t.navHide===true}
 }catch(e){}
 return false}
function toggleCell(k){
 if(['airplane','cellular','wifi','bluetooth'].indexOf(k)>=0){
  S[k]=!S[k];
  /* 飞行模式是独立功能：开启时按自身定义关掉两项网络，关闭时恢复 */
  if(k==='airplane'){if(S.airplane){S.wifi=false;S.cellular=false}else{S.wifi=true;S.cellular=true}}
  save();post();apply();return}
 if(SWITCH_IDS.indexOf(k)>=0){
  var _do=function(){try{window.QiOS_setSwitch&&QiOS_setSwitch(k,!settingState(k))}catch(e){}
   setTimeout(function(){apply();renderCtrl()},60)};
  var _risk=RISK_SWITCHES[k],_n=(ROUNDS.filter(function(x){return x.k===k})[0]||{}).n||k;
  if(_risk)sysConfirm('切换「'+_n+'」？',_risk,_do);else _do();return}
 if(k==='settings'){close();try{window.openAppByName&&openAppByName('setting')}catch(e){};return}
 if(k==='reboot'){close();try{window.qiShowOverlay&&qiShowOverlay(document.getElementById('rebootDialogOverlay')||document.getElementById('logoutDialogOverlay'))}catch(e){};return}
 try{
  var g=window.QiOS_getSystemSettings&&QiOS_getSystemSettings();
   if(k==='dark'){var dark=settingState('dark');var m=dark?'light':'dark';
   /* dami 机制：设置为自动→暂时切换（刷新跟随系统）；显式深/浅→写入 dami 设置不跟随手机 */
   if(window.QiOS_temporaryTheme)window.QiOS_temporaryTheme(m);
   else window.QiOS_setTheme&&QiOS_setTheme(m)}
  else if(k==='glass')window.QiOS_setGlass&&QiOS_setGlass(!settingState('glass'));
  else if(k==='haptic')window.Haptic&&Haptic.setEnabled&&Haptic.setEnabled(!settingState('haptic'));
  else if(k==='power')window.QiOS_setPowerSave&&QiOS_setPowerSave(!settingState('power'));
  else if(k==='battpct')window.QiOS_setBatteryPercent&&QiOS_setBatteryPercent(!settingState('battpct'));
  else if(k==='wallrand')window.QiOS_setWallRandom&&QiOS_setWallRandom(!settingState('wallrand'));
  else if(k==='navguard'||k==='navhide'){
   var q=window.QiyuGameSidebar;
   if(q&&q.setToggle)q.setToggle(k==='navguard'?'navGuard':'navHide',!settingState(k));
   else if(window.QiNavBarApply)window.QiNavBarApply(k==='navguard'?!settingState('navguard'):settingState('navguard'),k==='navhide'?!settingState('navhide'):settingState('navhide'));
   try{window.QiNavBarSync&&QiNavBarSync()}catch(e){}
  }
 }catch(e){}
 setTimeout(function(){apply();renderCtrl()},60)}
function buildCtrl(){
 var g=$('qiSysGrid');if(!g)return;g.innerHTML='';
 /* 图3 左上 2×2 大圆角卡（系统状态） */
 var big=document.createElement('div');big.className='qi-sys-glass qi-sys-big';big.id='qiSysBig';
 big.innerHTML='<div class="qi-sys-mp"><div class="qi-sys-mp-art" id="qiSysMpArt">'+ic('note')+'</div>'+
  '<div class="qi-sys-mp-air" id="qiSysMpAir">'+ic('airplay')+'</div></div>'+
  '<div class="qi-sys-mp-txt"><b id="qiSysMpTitle">未在播放</b><small id="qiSysMpArtist">气宇音乐</small></div>'+
  '<div><div class="qi-sys-mp-bar"><i id="qiSysMpBar"></i></div>'+
  '<div class="qi-sys-mp-ctl"><button id="qiSysMpPrev" title="上一首">'+ic('prev')+'</button>'+
  '<button id="qiSysMpPlay" class="qi-sys-mp-play" title="播放/暂停">'+ic('play')+'</button>'+
  '<button id="qiSysMpNext" title="下一首">'+ic('next')+'</button></div></div>'+
  '<div class="qi-sys-mp-tag" id="qiSysBigT">气宇音乐 · 播控中心</div>'+
  '<span id="qiSysBigS" hidden></span>';
 g.appendChild(big);
 [['qiSysMpPrev','prev'],['qiSysMpPlay','toggle'],['qiSysMpNext','next']].forEach(function(x){
  var b=big.querySelector('#'+x[0]);b.onclick=function(e){e.stopPropagation();musicCmd(x[1])}});
 big.querySelector('#qiSysMpArt').onclick=function(e){e.stopPropagation();musicCmd('open')};
 big.querySelector('#qiSysMpAir').onclick=function(e){e.stopPropagation();musicCmd('open')};
 renderMusic();musicPoll();
 /* 右上两个横胶囊：Wi-Fi / 蜂窝数据 */
 [['wifi','Wi-Fi','wifi'],['cellular','蜂窝数据','cellular']].forEach(function(c){
  var d=document.createElement('div');d.className='qi-sys-glass qi-sys-pill';d.dataset.pill=c[0];
  d.innerHTML='<div class="qi-sys-pill-ic">'+ic(c[2])+'</div><div><b>'+c[1]+'</b><small></small></div>';
  d.onclick=function(e){e.stopPropagation();toggleCell(c[0])};g.appendChild(d)});
 /* 专注胶囊：左侧玻璃圈直接开关，点文字区展开编辑 */
 var f=document.createElement('div');f.className='qi-sys-glass qi-sys-focus';f.id='qiSysFocusCell';
 f.innerHTML='<div class="qi-sys-fab" id="qiSysFocusFab">'+ic(curMode().icon||'moon')+'</div>'+
  '<div class="qi-sys-f-txt" id="qiSysFocusTxt"><b></b><small></small></div>'+
  '<div class="qi-sys-f-chev"><i></i><i></i></div>';
 g.appendChild(f);
 f.querySelector('#qiSysFocusFab').onclick=function(e){e.stopPropagation();setFocus(!S.focus.on)};
 f.querySelector('#qiSysFocusTxt').onclick=function(e){e.stopPropagation();toggleFocusExp()};
 ['brightness','volume'].forEach(function(k){
  var d=document.createElement('div');d.className='qi-sys-glass qi-sys-slider';d.dataset.slider=k;
  d.innerHTML='<div class="qi-sys-fill">'+ic(k==='brightness'?'sun':'volume')+'</div>';
  d.onpointerdown=function(e){e.stopPropagation();dragSlider(d,k,e)};
  d.ontouchstart=function(e){e.stopPropagation();dragSlider(d,k,e)};
  d.onmousedown=function(e){e.stopPropagation();dragSlider(d,k,e)};g.appendChild(d)});
 /* 10 个正圆按钮：全部 dami 现有设置项 */
 ROUNDS.forEach(function(c){
  var b=document.createElement('div');b.className='qi-sys-glass qi-sys-round';b.dataset.k=c.k;b.title=c.n;
  b.dataset.name=c.n;
  b.innerHTML=ic(c.i);
  b.onclick=function(e){e.stopPropagation();toggleCell(c.k)};g.appendChild(b)});
 f.querySelector('.qi-sys-f-chev').onclick=function(e){e.stopPropagation();toggleFocusExp()};
 var feOv=document.createElement('div');feOv.className='modal-overlay qi-sys-focus-ov';feOv.id='qiSysFocusExpOv';
 var fe=document.createElement('div');fe.className='modal-dialog';fe.id='qiSysFocusExp';
 fe.innerHTML='<button class="qi-sys-fe-x" aria-label="关闭">×</button>'+
  '<div class="dialog-title">情景模式</div>'+
  '<div class="qi-sys-icons"></div>'+
  '<input id="qiSysFeName" class="inp" placeholder="例如：耍起模式" maxlength="12">'+
  '<div class="dialog-btn-wrap"><button class="dialog-btn cancel-btn" id="qiSysFeSave">保存</button>'+
  '<button class="dialog-btn" id="qiSysFeToggle"></button></div>';
 feOv.appendChild(fe);sysRoot().appendChild(feOv);   /* 二级菜单卡：系统弹框浮层 */
 feOv.addEventListener('click',function(e){if(e.target===feOv)closeFocusExp()});  /* 点遮罩关闭，遵循系统弹框 */
 fe.querySelector('.qi-sys-fe-x').onclick=function(e){e.stopPropagation();closeFocusExp()};
 var ig=fe.querySelector('.qi-sys-icons');
 Object.keys(ICONS).filter(function(n){return ['moon','rocket','game','book','bolt','cup','heart','star'].indexOf(n)>=0}).forEach(function(n){
  var b=document.createElement('button');b.dataset.icon=n;b.innerHTML=ic(n);
  b.onclick=function(e){e.stopPropagation();
   ig.querySelectorAll('button').forEach(function(x){x.classList.remove('qi-on')});b.classList.add('qi-on');
   var m=curMode();m.icon=n;save();post();renderCtrl(true)};ig.appendChild(b)});
 fe.querySelector('#qiSysFeSave').onclick=function(e){e.stopPropagation();
  var m=curMode(),nm=fe.querySelector('#qiSysFeName').value.trim();
  if(nm){if(!/模式$/.test(nm))nm+='模式';m.name=nm.slice(0,12)}
  save();post();renderCtrl(true);
  notifySend('qiyuOS','已保存「'+m.name+'」',{app:'qiyuOS',iconName:m.icon,tag:'focus_save_'+Date.now()})};
 fe.querySelector('#qiSysFeToggle').onclick=function(e){e.stopPropagation();setFocus(!S.focus.on)};
 renderCtrl();
}
function renderCtrl(skipInputs){
 var g=$('qiSysGrid');if(!g)return;
 var m=curMode();
 renderMusic();
 g.querySelectorAll('.qi-sys-pill').forEach(function(d){
  var k=d.dataset.pill,on=!!S[k];
  d.classList.toggle('qi-on',on);
  d.classList.toggle('qi-dim',k==='cellular'&&!on);
  d.querySelector('small').textContent=on?(k==='wifi'?((S.wifiName||'').trim()||'已连接'):'已开启'):'关闭';
 });
 var f=$('qiSysFocusCell');
 if(f){f.classList.toggle('qi-on',S.focus.on);
  $('qiSysFocusFab').innerHTML=ic(m.icon||'moon');
  f.querySelector('b').textContent=m.name;   /* 直接写 xx模式，不写「打开了…」 */
  f.querySelector('small').textContent='';
 }
 g.querySelectorAll('.qi-sys-slider').forEach(function(d){var k=d.dataset.slider;
  d.querySelector('.qi-sys-fill').style.height=(+S[k]||0)+'%'});
 g.querySelectorAll('.qi-sys-round').forEach(function(b){
  var k=b.dataset.k,on=(['airplane','bluetooth'].indexOf(k)>=0)?!!S[k]:settingState(k);
  b.classList.toggle('qi-on',!!on)});
 var fe=$('qiSysFocusExp');if(fe){
  fe.querySelectorAll('.qi-sys-icons button').forEach(function(b){b.classList.toggle('qi-on',b.dataset.icon===(m.icon||'moon'))});
  if(!skipInputs)fe.querySelector('#qiSysFeName').value=m.name||''
  fe.querySelector('#qiSysFeToggle').textContent=S.focus.on?'关闭模式':'开启模式';
 }
}
function dragSlider(el,k,e){
 /* r101：原实现只认 pointerdown。部分 WebView（含华为/ArkWeb 老壳）不派发
    Pointer Events，亮度/音量竖条就「点不动」。改为三类输入共用同一套
    begin/move/end，元素上用 __qiDrag 去重（有 pointer 时 pointer 优先，
    touchstart/mousedown 自动让路；无 pointer 时 touch 兜底）。 */
 if(el.__qiDrag)return;
 var r=el.getBoundingClientRect(),fill=el.querySelector('.qi-sys-fill'),pid=e&&e.pointerId;
 function set(y){var v=Math.max(0,Math.min(100,Math.round((1-(y-r.top)/r.height)*100)));
  S[k]=v;fill.style.height=v+'%'}
 el.__qiDrag=e&&e.type==='touchstart'?'touch':(e&&e.type==='mousedown'?'mouse':'pointer');
 set(e.clientY!=null?e.clientY:(e.touches&&e.touches[0]?e.touches[0].clientY:r.top+r.height/2));
 el.classList.add('qi-dragging');
 if(el.__qiDrag==='pointer')try{el.setPointerCapture(pid)}catch(_){}
 function done(){el.classList.remove('qi-dragging');el.__qiDrag=null;save();post();renderCtrl()}
 var pmv=function(e2){if(pid==null||e2.pointerId===pid)set(e2.clientY)},
     pup=function(){el.removeEventListener('pointermove',pmv);el.removeEventListener('pointerup',pup);
      el.removeEventListener('pointercancel',pup);
      try{el.releasePointerCapture(pid)}catch(_){};done()},
     tmv=function(e2){if(e2.cancelable)e2.preventDefault();var t=e2.touches[0];if(t)set(t.clientY)},
     tup=function(){el.removeEventListener('touchmove',tmv);el.removeEventListener('touchend',tup);
      el.removeEventListener('touchcancel',tup);done()},
     mmv=function(e2){set(e2.clientY)},
     mup=function(){document.removeEventListener('mousemove',mmv);document.removeEventListener('mouseup',mup);done()};
 if(el.__qiDrag==='pointer'){el.addEventListener('pointermove',pmv);el.addEventListener('pointerup',pup);el.addEventListener('pointercancel',pup)}
 else if(el.__qiDrag==='touch'){el.addEventListener('touchmove',tmv,{passive:false});el.addEventListener('touchend',tup);el.addEventListener('touchcancel',tup)}
 else{document.addEventListener('mousemove',mmv);document.addEventListener('mouseup',mup)}
}
function toggleFocusExp(){
 if(focusExpOpen()){closeFocusExp();return}
 var ov=$('qiSysFocusExpOv'),fe=$('qiSysFocusExp');if(!ov||!fe)return;
 var fe=$('qiSysFocusExp');if(fe)fe.classList.add('qi-on');
 dlgShow(ov);renderCtrl()}
/* 耍起模式是独立的专注模式：不强制关闭 WiFi / 移动数据 / 任何其它功能 */
function setFocus(on){
 S.focus.on=!!on;
 save();post();apply();
 notifySend('qiyuOS',S.focus.on?('打开了'+curMode().name):('关闭了'+curMode().name),
  {app:'qiyuOS',iconName:curMode().icon,tag:'focus_'+Date.now()});
}

/* ===== 子页：顶部左右热区 + 手势转发 + 迷你状态栏兜底 ===== */
function mountClient(){
 if(GAMEPAGE)return;
 if($('qiSysHotL'))return;
 var mini=document.createElement('div');mini.id='qiSysMini';
 mini.innerHTML='<span id="qiSysMiniTime"></span><span class="qi-sys-carrier">气宇移动网络</span><div class="qi-sys-mini-r" id="qiSysMiniR">'+
  '<span data-mini-net>'+ic('wifi')+'</span><span data-mini-net>'+ic('cellular')+'</span></div>';
 sysRoot().appendChild(mini);
 var tick=function(){var t=$('qiSysMiniTime');if(t)t.textContent=new Date().toLocaleTimeString('zh-CN',{hour:'2-digit',minute:'2-digit'})};
 tick();setInterval(tick,20000);
 [['qiSysHotL','notify'],['qiSysHotR','control']].forEach(function(p){
  var h=document.createElement('div');h.id=p[0];h.className='qi-sys-hot';h.dataset.which=p[1];
  sysRoot().appendChild(h);hot(h,p[1])});
 statusExtras();
}
function showMini(on){if(GAMEPAGE)return;var e=$('qiSysMini');if(e){e.classList.toggle('qi-on',!!on);statusExtras()}}

/* ===== 对外 API ===== */
window.QiSys={
 VER:'2.0',isHost:HOST,
 state:function(){return S},get:function(k){return S?S[k]:null},
 set:function(k,v){if(!(k in S))return;S[k]=v;save();post();apply()},
 isOffline:isOffline,
 wifi:function(v){S.wifi=!!v;save();post();apply()},
 wifiName:function(v){S.wifiName=String(v==null?'':v).slice(0,32);save();post();apply()},
 cellular:function(v){S.cellular=!!v;save();post();apply()},
 airplane:function(v){S.airplane=!!v;if(S.airplane){S.wifi=false;S.cellular=false}else{S.wifi=true;S.cellular=true}save();post();apply()},
 focus:setFocus,modes:function(){return S.modes.slice()},
 open:open,close:close,current:function(){return OPEN},
 notify:{send:notifySend,history:function(){return S.history.slice()},
  clear:function(){S.history=[];save();post();renderNotify()}},
 apply:apply,sync:post
};
function boot(){style();installNetGuard();OPEN='';
 /* 启动瞬间清掉任何遮罩/面板/横幅残留，杜绝开头闪图 */
 ['qiSysMask','qiSysNotify','qiSysCtrl','qiSysBanner'].forEach(function(id){var e=$(id);
  if(e){e.classList.remove('qi-on','qi-out','qi-sys-closing','qi-sys-hidden');e.style.transform='';e.style.opacity=''}});
 var _sc=$('screen');if(_sc)_sc.classList.remove('qi-ctrl-open');
 document.documentElement.classList.remove('qi-sys-center-open');
 /* 材质状态类与 dami 设置页开关同源：从设置页直接切玻璃时，已打开的控制中心也立刻跟随 */
 if(HOST&&window.MutationObserver){var sc=$('screen');if(sc)new MutationObserver(function(){
   document.documentElement.classList.toggle('qi-sys-no-glass',
    !(window.QiOS_switchState&&QiOS_switchState('glassSwitch')));
  }).observe(sc,{attributes:true,attributeFilter:['class']})}
 if(HOST)mountHost();else if(!GAMEPAGE)mountClient();
 apply();placePanels();
 setTimeout(function(){placePanels();statusExtras();updateMiniBroadcast()},600);
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot,{once:true});else boot();
})();
