/* qiyuOS 共享壁纸库：主系统 / 锁屏 / 全部子 App 同一份状态与渲染 */
(function(){
"use strict";
if(window.QiWall)return;
var K={wall:'damiWallpaper',mode:'damiWallpaperMode',random:'damiWallRandom',
 preset:'damiWallPreset',grad:'damiWallGradient',img:'damiWallImage',
 settings:'damiSettings',sync:'qiWallSync',def:'damiWallDefault'};
var S=window.QiOS_storage||{
 get:function(k){try{var v=localStorage.getItem(k);if(v!==null)return v;var h=location.hash||'',P='#qiyuCfg=';if(h.indexOf(P)===0){var o=JSON.parse(decodeURIComponent(h.slice(P.length)));return o&&Object.prototype.hasOwnProperty.call(o,k)?o[k]:null}return null}catch(e){return null}},
 set:function(k,v){try{localStorage.setItem(k,String(v))}catch(e){}},
 remove:function(k){try{localStorage.removeItem(k)}catch(e){}}
};
var POOL=['#f0d9a8','#e6d8ee','#c3aede','#d9e6d0','#e8e2f0','#c9d8ea','#f2dfd6','#e4e9f2','#e8e0d2','#dfe8e2','#f0e2c8','#d9e4ef','#e8d7e2','#dfe6e9','#ece0d8','#d5e0d5'];
var DEF=['#f0d9a8','#e6d8ee','#c3aede'];
function combo(){var p=POOL.slice(),o=[];for(var i=0;i<3;i++)o.push(p.splice(Math.floor(Math.random()*p.length),1)[0]);return o}
function hex(h){h=String(h||'#ffffff').replace('#','');if(h.length===3)h=h[0]+h[0]+h[1]+h[1]+h[2]+h[2];return [parseInt(h.slice(0,2),16)||0,parseInt(h.slice(2,4),16)||0,parseInt(h.slice(4,6),16)||0]}
function mix(a,b,t){var x=hex(a),y=hex(b);return '#'+x.map(function(v,i){var z=Math.max(0,Math.min(255,Math.round(v+(y[i]-v)*t)));return ('0'+z.toString(16)).slice(-2)}).join('')}
function rgba(h,a,k){var c=hex(h);if(k&&k!==1)c=c.map(function(v){return Math.max(0,Math.min(255,Math.round(v*k)))});return 'rgba('+c[0]+','+c[1]+','+c[2]+','+a+')'}
function presetCSS(cs,dark){var c0=cs[0]||DEF[0],c1=cs[1]||DEF[1],c2=cs[2]||DEF[2],k=dark?.55:1,b1=mix(c0,c1,.12),b2=mix(c0,c1,.5),b3=c2;
 if(dark){b1=mix(b1,'#171426',.72);b2=mix(b2,'#171426',.72);b3=mix(c2,'#171426',.72)}
 return ['radial-gradient(130% 78% at 50% -12%,'+rgba(c0,dark?.18:.44,k)+','+rgba(c0,0,k)+' 62%)',
  'radial-gradient(ellipse 76% 62% at 4% 2%,'+rgba(c0,dark?.46:.72,k)+' 0 60%,'+rgba(c0,0,k)+' 66%)',
  'radial-gradient(ellipse 58% 60% at 112% 48%,'+rgba(c1,dark?.50:.72,k)+' 0 58%,'+rgba(c1,0,k)+' 64%)',
  'radial-gradient(ellipse 78% 70% at 108% 116%,'+rgba(c2,dark?.46:.62,k)+' 0 58%,'+rgba(c2,0,k)+' 64%)',
  'radial-gradient(ellipse 62% 58% at 8% 116%,'+rgba(c1,dark?.40:.60,k)+' 0 56%,'+rgba(c1,0,k)+' 62%)',
  'linear-gradient(158deg,'+b1+' 0%,'+b2+' 46%,'+b3+' 100%)'].join(',')}
function gradientCSS(cs,dir){dir=dir||'to bottom';return dir==='radial'?'radial-gradient(circle, '+cs.join(', ')+')':'linear-gradient('+dir+', '+cs.join(', ')+')'}
function read(k,d){try{var v=S.get(k);return v?JSON.parse(v):(d||null)}catch(e){return d||null}}
function settings(){return read(K.settings,{})}
function mode(){var m=null;try{m=S.get(K.mode)}catch(e){}return ['qiyuos','gradient','image'].indexOf(m)>=0?m:'qiyuos'}
function randomOn(){try{return S.get(K.random)!=='0'}catch(e){return true}}
function getPreset(){var p=read(K.preset,{colors:DEF.slice()});return (p&&p.colors&&p.colors.length>=3)?p.colors.slice(0,3):DEF.slice()}
function getGrad(){var g=read(K.grad,{colors:DEF.slice(),dir:'to bottom'});return {colors:(g&&g.colors&&g.colors.length)?g.colors:DEF.slice(),dir:(g&&g.dir)||'to bottom'}}
function getImg(){try{return S.get(K.img)||''}catch(e){return ''}}
function isDark(){
 /* 当前实际外观优先：控制中心深色按钮走 QiOS_temporaryTheme（临时态，不写 damiSettings），
    只读设置存档会把壁纸判成浅色，与控制中心/设置页面的 qi-dark 打架，出现灰灰的桌面。 */
 try{
  if(typeof window.QiOS_themeDark==='boolean')return window.QiOS_themeDark;
  var sc=document.getElementById('screen')||document.querySelector('.phone.screen');
  if(sc&&sc.hasAttribute('data-theme'))return sc.getAttribute('data-theme')==='dark';
  if(sc&&sc.classList.contains('qi-dark'))return true;
 }catch(e){}
 var s=settings();if(s.theme==='dark'||s.darkMode===true)return true;if(s.theme==='light')return false;
 try{return !!(window.matchMedia&&window.matchMedia('(prefers-color-scheme: dark)').matches)}catch(e){return false}}
function wallCSS(w,s,dark){if(!w||!w.type||w.type==='default')return 'var(--qi-wall)';
 var adapt=dark&&(s.adaptiveDarkWall!==false),dim=dark&&(s.dimWallInDark!==false);
 if(w.type==='image')return (dim?'linear-gradient(rgba(0,0,0,.45),rgba(0,0,0,.45)),':'')+'url('+w.value+') center/cover no-repeat';
 if(w.type==='gradient')return (adapt?'linear-gradient(rgba(16,14,28,.58),rgba(16,14,28,.58)),':'')+w.value;
 if(w.type==='preset')return presetCSS((w.value&&w.value.colors)||DEF,adapt);
 return 'var(--qi-wall)'}
function state(){return read(K.wall,null)}
function css(){return wallCSS(state(),settings(),isDark())}
/* 淡出过渡：把旧壁纸贴到 fade 层，再淡出露出新壁纸 */
var ORIG_WALL='radial-gradient(130% 78% at 50% -12%,rgba(250,238,206,.44),rgba(252,242,214,0) 62%),radial-gradient(ellipse 76% 62% at 4% 2%,rgba(238,208,140,.72) 0 60%,rgba(238,208,140,0) 66%),radial-gradient(ellipse 58% 60% at 112% 48%,rgba(178,156,214,.72) 0 58%,rgba(178,156,214,0) 64%),radial-gradient(ellipse 78% 70% at 108% 116%,rgba(142,116,190,.62) 0 58%,rgba(142,116,190,0) 64%),radial-gradient(ellipse 62% 58% at 8% 116%,rgba(206,182,216,.60) 0 56%,rgba(206,182,216,0) 62%),linear-gradient(158deg,#f6e9c6 0%,#f1e3c8 46%,#ded0ee 100%)';
function fadeLayer(el){try{var fd=el.querySelector(':scope > .qi-wall-fade');if(fd)return fd;
 fd=document.createElement('div');fd.className='qi-wall-fade';
 if(getComputedStyle(el).position==='static')el.style.position='relative';
 el.insertBefore(fd,el.firstChild);return fd}catch(e){return null}}
var bootPhase=true;
function fadeOut(fd,old){if(!fd)return;try{var n=Date.now();if(n-(+fd.dataset.qiFadeAt||0)<900)return;fd.dataset.qiFadeAt=n;
 fd.style.transition='none';fd.style.background=bootPhase?ORIG_WALL:(old||ORIG_WALL);fd.style.opacity='1';void fd.offsetWidth;
 fd.style.transition='opacity 1.2s ease';fd.style.opacity='0'}catch(e){}}
function withFade(el,cssv,fd){if(!el)return;var prev=el.style.background||'';if(prev===cssv)return;
 fadeOut(fd||fadeLayer(el),prev||ORIG_WALL);el.style.background=cssv}
function render(){
 var cssv=css(),root=document.documentElement;
 /* 无专属钩子的子页：先挂共享类，让变量型承托层在本次 render 就能拿到 fade 层 */
 var ph=document.querySelector('.phone');if(ph&&!ph.classList.contains('qi-wall-shared'))ph.classList.add('qi-wall-shared');
 var newVar=cssv==='var(--qi-wall)'?'':cssv,oldVar='';
 try{oldVar=root.style.getPropertyValue('--qi-dami-wall')||''}catch(e){}
 /* 变量型承托层（子页 .phone.screen / .qi-wall-shared）：改变量前先把旧壁纸/原版贴到 fade 层淡出 */
 if(oldVar!==newVar)document.querySelectorAll('.phone.screen,.qi-wall-shared').forEach(function(el){
  if(el.classList.contains('qi-wall-surface')||el.classList.contains('lock-screen'))return;fadeOut(fadeLayer(el),oldVar||ORIG_WALL)});
 try{if(newVar)root.style.setProperty('--qi-dami-wall',cssv);else root.style.removeProperty('--qi-dami-wall')}catch(e){}
 /* 主系统 + 锁屏 + 全屏 .qi-wall-surface：旧值（含写死的原版壁纸）先显示再淡出 */
 var sc=document.getElementById('screen');
 if(sc&&!window.frameElement&&document.getElementById('desktop'))withFade(sc,cssv,document.getElementById('qiWallFade')||fadeLayer(sc));
 document.querySelectorAll('.lock-screen,.qi-wall-surface').forEach(function(el){
  var full=el.classList.contains('lock-screen')||el.id==='screen'||el.classList.contains('phone');
  withFade(el,cssv,full?fadeLayer(el):null)});
 /* 音乐页双壁纸层（fade 层由页面脚本/本库补建） */
 ['wallpaperBgLayer','fullPlayerBgWallpaper'].forEach(function(id){
  var el=document.getElementById(id);if(!el)return;
  var fd=el.nextElementSibling&&el.nextElementSibling.classList.contains('qi-wall-fade')?el.nextElementSibling:null;
  withFade(el,cssv,fd||fadeLayer(el));el.style.backgroundSize='cover';el.style.backgroundPosition='center'});
 bootPhase=false;
 window.dispatchEvent(new CustomEvent('qiwall:render',{detail:{css:cssv}}));
}
function selectMode(m){if(['qiyuos','gradient','image'].indexOf(m)<0)m='qiyuos';try{S.set(K.mode,m)}catch(e){}broadcast()}
function setMode(m){selectMode(m);applyMode(m,true)}
function setRandom(on){try{S.set(K.random,on?'1':'0')}catch(e){}if(!on)freeze();broadcast()}
function setPreset(cs){try{S.set(K.preset,JSON.stringify({colors:cs}))}catch(e){}}
function setGrad(cs,dir){try{S.set(K.grad,JSON.stringify({colors:cs,dir:dir||'to bottom'}))}catch(e){}}
function setImg(v){try{S.set(K.img,String(v||''))}catch(e){}}
function applyMode(m,shuffle){
 var rnd=randomOn();
 if(m==='image'){var im=getImg();commit(im?{type:'image',value:im}:{type:'default'});return}
 if(m==='qiyuos'){var cs=(shuffle&&rnd)?combo():getPreset();setPreset(cs);commit({type:'preset',value:{colors:cs}});return}
 var g=getGrad(),gc=(shuffle&&rnd)?combo():g.colors,val=(!rnd&&g.fixed)?g.fixed:gradientCSS(gc,g.dir);setGrad(gc,g.dir);if(!rnd&&g.fixed){try{S.set(K.grad,JSON.stringify({colors:gc,dir:g.dir,fixed:g.fixed}))}catch(e){}}commit({type:'gradient',value:val});
}
function commit(w){try{
  if(w&&w.type==='default'){S.remove(K.wall);S.set(K.def,'1')}
  else{S.set(K.wall,JSON.stringify(w));S.remove(K.def)}
 }catch(e){}if(!randomOn())freeze();broadcast();render();
 window.dispatchEvent(new CustomEvent('qiwall:sync',{detail:w}))}
function broadcast(){try{S.set(K.sync,String(Date.now()))}catch(e){}}
function tick(force){var m=mode();if(m==='image')return;if(!force&&!randomOn())return;
 if(!force){try{if(S.get(K.def)==='1')return}catch(e){}var st=state();if(st&&st.type==='default')return}
 applyMode(m,true)}
function randomize(cs){
 var m=mode();if(m==='image')return;
 if(cs&&cs.length){
  if(m==='qiyuos'){setPreset(cs);commit({type:'preset',value:{colors:cs}});return}
  var g=getGrad();setGrad(cs,g.dir);commit({type:'gradient',value:gradientCSS(cs,g.dir)});return
 }
 applyMode(m,true)
}
/* 固定当前样式：关随机时把当前壁纸写回各模式状态，重启不漂移 */
function freeze(){var w=state();if(!w)return;
 if(w.type==='preset'&&w.value&&w.value.colors)setPreset(w.value.colors.slice(0,3));
 else if(w.type==='gradient'&&w.value){var g=getGrad();try{S.set(K.grad,JSON.stringify({colors:g.colors,dir:g.dir,fixed:String(w.value)}))}catch(e){}}
 else if(w.type==='image')setImg(w.value)}
var timer=0,pend=0;
function schedule(){clearTimeout(pend);pend=setTimeout(function(){render()},30)}
function drive(){clearInterval(timer);timer=setInterval(function(){tick(false)},60000)}
window.addEventListener('storage',function(e){if(!e.key||[K.wall,K.mode,K.random,K.settings,K.sync].indexOf(e.key)>=0)schedule()});
window.addEventListener('qydami:write',function(){schedule()});
window.addEventListener('qiwall:sync',function(){schedule()});
window.QiWall={POOL:POOL,DEF:DEF,combo:combo,presetCSS:presetCSS,gradientCSS:gradientCSS,wallCSS:wallCSS,
 mode:mode,setMode:setMode,randomOn:randomOn,setRandom:setRandom,getPreset:getPreset,setPreset:setPreset,
 getGrad:getGrad,setGrad:setGrad,selectMode:selectMode,getImg:getImg,setImg:setImg,state:state,css:css,render:render,
 commit:commit,tick:tick,randomize:randomize,freeze:freeze,drive:drive,broadcast:broadcast};
/* 共享样式：无专属钩子的子页也挂同一份壁纸 */
var st=document.createElement('style');st.id='qiWallSharedStyle';
st.textContent='.qi-wall-shared{background-image:var(--qi-dami-wall,none);background-size:cover;background-position:center}'+
 '.qi-wall-fade:not(#qiWallFade){position:absolute;inset:0;z-index:0;pointer-events:none;opacity:0;background-size:cover;background-position:center;background-repeat:no-repeat}';
(document.head||document.documentElement).appendChild(st);
function boot(){try{if(mode()!=='image'&&randomOn()&&S.get(K.def)!=='1'){var st=state();if(!st||st.type!=='default')applyMode(mode(),true)}}catch(e){}render()}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot,{once:true});else boot();
})();
