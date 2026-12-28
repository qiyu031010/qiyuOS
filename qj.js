/* 重复加载保护：子页自带引用与壳注入同时存在时，只让第一份生效 */
if (window.__QI_QIAO_V1__) { /* 已加载 */ }
else {
window.__QI_QIAO_V1__ = 1;
/* ============================================================================
   QIYU OS GAMEBOX · 游戏侧边栏 · B1 注入 JS（必填）
   ----------------------------------------------------------------------------
   填法：创建 HTML 应用 → 选择文件 → JavaScript 脚本框选本文件
        （或点 JS 直接粘贴全文）。不需要插件、不需要改任何游戏 HTML。
   自包含：CSS / DOM / 侧边栏逻辑三段全在本文件里，只填这一份也能完整运行。
   CSS 框可选：填了走壳的 <link>，首帧不闪；不填则由本文件自行插入 <style>。

   ★★ 唯一需要你改的地方：下面 SIDEBAR_PAGES 名单 ★★
     每行一个文件名；加了就显示侧边栏，删了就不显示。
     当前已收齐：game1~game10、彩蛋页、dami 宿主全部 qiOpenSub 子页
     （抽卡模拟器 / 五子棋 / 提米 / 相册 / 股市 / VIP / 玩机技巧）。
     匹配前先 decodeURIComponent，所以中文文件名（ckys.html 等）也能命中；
     容器页 index.html?page=game3.html、file:///android_asset/game3.html?v=1
     /assets/games/game3.html 同样能命中。dami.html / kj.html 不在名单内，宿主不出侧边栏。
    未命中时静默 return：不加 DOM、不加样式、不挂事件，游戏按钮照常可点。
    ========================================================================== */

var SIDEBAR_PAGES = [
  /* 原有游戏页 + 彩蛋页 */
  'game1.html','game2.html','game3.html','game4.html','game5.html',
  /* damiegg 是彩蛋页不是游戏，不挂游戏助手 */
  'game6.html','game7.html','game8.html','game9.html','game10.html',
  /* dami 宿主：抽卡模拟器 / 游戏类 */
  'ckys.html','ckbt.html','wzq.html','timi.html','underrun.html',
  /* dami 宿主：其它子页（不想要侧边栏就删掉对应行） */
  'vip.html','xc.html','gs.html'
];

var ALLOW = new RegExp('(?:' + SIDEBAR_PAGES.map(function(n){
  return n.replace(/\.html$/i,'').replace(/[.*+?^${}()|[\]\\]/g,'\\$&')
}).join('|') + ')(?:\\.html)?([?#]|$)','i');

(function(){
'use strict';

/* 中文文件名在 location.href 里是百分号编码，先解码再匹配 */
var QS_HREF = location.href;
try{QS_HREF = decodeURIComponent(QS_HREF)}catch(e){}
if (!ALLOW.test(QS_HREF)) return;          // 非白名单页面直接退出
if (document.getElementById('qsRoot')) return;   // 幂等：重复注入 / SPA 都不叠加

/* 三段明文（由 生成B1注入文件.py 从模板拆出；改模板后重跑脚本） */
var QS_CSS = "\n/* ===== 宿主占位：仅独立预览时可见，嵌入时隐藏 ===== */\n/* 仅独立文件模式生效：把组件片段拷进宿主 DOM 时不会污染宿主 body。\n   空白区域就是空白：纯色底，无文字、无网格、无光斑、无任何装饰。 */\nhtml.qs-standalone,body.qs-standalone{height:100%;margin:0;overflow:hidden}\nbody.qs-standalone{background:#090b14}\nbody.qs-standalone.qs-embed{background:transparent}\n#qsHostPlaceholder{position:fixed;inset:0;z-index:0;pointer-events:none}\nbody.qs-embed #qsHostPlaceholder{display:none}\n\n/* ===== 组件根：透明覆盖层 ===== */\n#qsRoot{\n  --qs-c1:#22e6ff;--qs-c2:#7b61ff;--qs-c3:#ff3d81;\n  --qs-accent:linear-gradient(135deg,var(--qs-c1),var(--qs-c2) 56%,var(--qs-c3));\n  --qs-ink:#f4f6ff;--qs-ink-2:rgba(255,255,255,.60);\n  --qs-fill:rgba(255,255,255,.075);--qs-stroke:rgba(255,255,255,.16);\n  --qs-surface:rgba(18,20,36,.84);--qs-surface-solid:#171a2c;\n  --qs-glow:rgba(255,255,255,.10);\n  /* 卡片底部 / 外部不加阴影与光晕：空白区域保持空白 */\n  --qs-shadow:none;\n  --qs-edge-top:14%;              /* 手柄距顶位置；卡片 / 接棒光点全部以它为锚点 */\n  --qs-boot-k:.62;                /* 开场卡片：在 .573 基础上再放大一点点（约 +8%） */\n  /* 卡片实际高度约 196px×k（含不乘 k 的 1px 细线 / 边框，故半高系数用 98\n     而非 96，放大到 .62 后偏差仍压在 1px 内）。卡片中心 = edge-top + 42px\n     = 手柄视觉中心 = 收束光点落点，三者共用同一锚点；改 k 不必手动校准。 */\n  --qs-boot-y:calc(var(--qs-edge-top) + 42px - 98px * var(--qs-boot-k));\n  --qs-panel-w:min(340px,46vw);   /* 侧边栏收窄（原 420px / 56vw） */\n  /* 空隙：都和改动前的 10~20px 差不多，不写死、也不留太宽 */\n  --qs-edge-gap:clamp(14px,2.2vw,30px);   /* 启动卡片靠左但不贴边 */\n  --qs-panel-gap:clamp(10px,1.4vw,22px);  /* 面板贴边侧 / 竖屏底部最小留白 */\n  /* 手柄视觉顶部 = 热区 top(--qs-edge-top - 70px) + 内部 62px。\n     竖屏面板以它为顶，保证和手柄齐平不歪。 */\n  --qs-panel-top:calc(var(--qs-edge-top) - 8px);\n  --qs-panel-h:88%;                /* 横屏：相对高度，上下留白自动相等、不宽，也不写死 px */\n  --qs-panel-maxh:70vh;            /* 竖屏：限制卡片长度，不延伸到屏幕底部 */\n  position:fixed;inset:0;z-index:9990;pointer-events:none;\n  color:var(--qs-ink);\n  font-family:system-ui,-apple-system,\"PingFang SC\",\"Microsoft YaHei\",sans-serif;\n  -webkit-user-select:none;user-select:none;-webkit-tap-highlight-color:transparent;\n}\n#qsRoot[data-pos=\"absolute\"]{position:absolute}\n#qsRoot,#qsRoot *,#qsRoot *::before,#qsRoot *::after{box-sizing:border-box;outline:0}\n#qsRoot button,#qsRoot input{font-family:inherit}\n#qsRoot[data-theme=\"light\"]{\n  --qs-ink:#1a1a22;--qs-ink-2:rgba(20,20,30,.56);\n  --qs-fill:rgba(20,20,40,.055);--qs-stroke:rgba(20,20,40,.14);\n  --qs-surface:rgba(250,250,255,.90);--qs-surface-solid:#f7f7fc;\n  --qs-glow:rgba(255,255,255,.75);\n}\n\n/* ===== 外部点击层（遮罩）=====\n   纯透明：没有背景色、没有模糊、没有任何视觉呈现，空白区域看起来仍是空白。\n   它只在面板展开时接管点击，用来「点侧边栏外面关闭」；收起时 pointer-events:none，\n   游戏画面照常可点。层级低于面板 / 手柄 / 开场卡片。 */\n.qs-scrim{position:absolute;inset:0;z-index:1;background:transparent;pointer-events:none}\n#qsRoot.is-open .qs-scrim{pointer-events:auto}\n#qsRoot[data-scrim=\"off\"] .qs-scrim{display:none}\n\n/* ===== 边缘手柄：双形态，同一个透明热区 =====\n   #qsEdge 是 22×224 的交互热区（点击 + 边缘内滑都绑它，不存在层叠拦截），\n   内部叠两层视觉：\n     · data-edge=\"active\" → 经典手柄：渐变实心 + 图标 + GAME + 状态点 +\n       呼吸辉光，保留原 .46s 弹性滑入 / 滑出与 :active 位移；\n     · data-edge=\"idle\"   → 静态渐变蓝线框（SVG 描边 fill:none，内部全透明），\n       无发光、无呼吸、无位移。\n   时序：关闭面板 / 开场播完 → active（滑入）→ 闲置 N 秒 → idle。\n   两层中心都落在热区 112px 处（即 --qs-edge-top + 42px），与接棒光点落点一致。 */\n.qs-edge{\n  position:absolute;left:0;top:calc(var(--qs-edge-top) - 70px);\n  width:22px;height:224px;z-index:13;\n  cursor:pointer;pointer-events:auto;touch-action:pan-y;\n}\n#qsRoot:not(.is-ready) .qs-edge,#qsRoot.is-open .qs-edge{pointer-events:none}\n\n/* --- 形态 A：经典手柄（原样式 + 原动画全量恢复） --- */\n.qs-edge-classic{\n  position:absolute;left:0;top:62px;width:28px;height:100px;\n  border-radius:0 16px 16px 0;background:var(--qs-accent);background-size:180% 180%;\n  display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;\n  color:#fff;opacity:0;transform:translateX(-110%);\n  box-shadow:inset 0 1px 0 rgba(255,255,255,.34);   /* 不向空白区域散光 */\n  transition:transform .46s cubic-bezier(.16,1,.3,1),opacity .3s;\n}\n.qs-edge-classic svg{width:16px;height:16px;flex-shrink:0}\n.qs-edge-classic .qs-edge-label{writing-mode:vertical-rl;font-size:9px;font-weight:800;letter-spacing:2px;opacity:.94}\n.qs-edge-classic .qs-edge-dot{width:5px;height:5px;border-radius:50%;background:#fff}\n#qsRoot.is-ready[data-edge=\"active\"]:not(.is-open) .qs-edge-classic{\n  opacity:1;transform:translateX(-2px);animation:qsEdgeGlow 2.6s ease-in-out infinite;\n}\n#qsRoot.is-ready[data-edge=\"active\"]:not(.is-open) .qs-edge:active .qs-edge-classic{transform:translateX(4px)}\n/* 呼吸只发生在手柄内部，空白区域保持空白 */\n@keyframes qsEdgeGlow{\n  0%,100%{box-shadow:inset 0 1px 0 rgba(255,255,255,.34)}\n  50%{box-shadow:inset 0 1px 0 rgba(255,255,255,.52),inset 0 0 14px rgba(255,255,255,.20)}\n}\n\n/* --- 形态 B：静态渐变蓝线框 --- */\n.qs-edge-line{\n  position:absolute;left:0;top:70px;display:block;width:9px;height:84px;\n  opacity:0;transition:opacity .38s ease;\n}\n#qsRoot.is-ready[data-edge=\"idle\"]:not(.is-open) .qs-edge-line{opacity:1}\n/* is-open 时上面两条显示规则都不匹配，两层自然回到基础态 opacity:0 / 滑出位，\n   经典手柄因此保留原 .46s 弹性滑出动画，不需要额外的覆盖规则。 */\n\n/* ===== 侧边栏面板：一张不贴边、不撑到底的悬浮卡片 =====\n   横屏：top/bottom 都设 0、height 用相对百分比、margin-block:auto → 垂直居中，\n   顶部与底部留白严格相等；高度全程不写死任何 px，也不会撑到屏幕底部。\n   竖屏：在手柄顶基础上再上移一点、限高、左右居中（见下方 data-layout 规则）。\n   内容放不下时由 .qs-body 内部纵向滚动兜底。 */\n.qs-panel{\n  position:absolute;z-index:2;\n  left:calc(var(--qs-panel-gap) + env(safe-area-inset-left,0px));\n  top:0;bottom:0;height:var(--qs-panel-h);margin-block:auto;\n  width:var(--qs-panel-w);display:flex;flex-direction:column;overflow:hidden;\n  border-radius:22px;background:var(--qs-surface);border:1px solid var(--qs-stroke);\n  box-shadow:inset 0 1px 0 var(--qs-glow);   /* 无外阴影 / 无底部投影 */\n  backdrop-filter:blur(18px) saturate(1.25);-webkit-backdrop-filter:blur(18px) saturate(1.25);\n  /* 开合 = 以「手柄中心」为原点缩放：展开像从手柄长出来，关闭缩回手柄。\n     --qs-origin-x/y 由 JS 按实测布局写入 px，横竖屏 / 左右镜像 / resize 都跟着变。\n     不再是整卡从屏幕边缘平移滑入。 */\n  transform-origin:var(--qs-origin-x,0px) var(--qs-origin-y,50%);\n  opacity:0;transform:translate3d(0,0,0) scale(.12);pointer-events:none;\n  visibility:hidden;   /* 收起后彻底不渲染文字，等缩回动画结束再隐藏 */\n  transition:transform .52s cubic-bezier(.16,1,.3,1),opacity .3s ease,visibility 0s .52s;\n}\n#qsRoot.is-open .qs-panel{\n  opacity:1;transform:translate3d(0,0,0) scale(1);pointer-events:auto;visibility:visible;\n  transition:transform .52s cubic-bezier(.16,1,.3,1),opacity .3s ease,visibility 0s 0s;\n}\n#qsRoot[data-glass=\"off\"] .qs-panel{background:var(--qs-surface-solid);backdrop-filter:none;-webkit-backdrop-filter:none}\n/* 顶部装饰条：整条同一时刻只有一种颜色，在青 → 蓝 → 紫 → 青之间\n   缓慢单向循环（10s）。纯色整条天然无拼接口，也不需要靠平铺或倒放遮掩。 */\n.qs-panel-accent{\n  height:3px;flex-shrink:0;background-color:#22e6ff;\n  animation:qsFlow 10s ease-in-out infinite;\n}\n@keyframes qsFlow{\n  0%,100%{background-color:#22e6ff}\n  34%{background-color:#3b8bff}\n  67%{background-color:#7b61ff}\n}\n\n.qs-head{display:flex;align-items:center;gap:9px;padding:9px 12px 7px;flex-shrink:0}\n.qs-mark{width:32px;height:32px;border-radius:11px;background:var(--qs-accent);display:flex;align-items:center;justify-content:center;color:#fff;box-shadow:0 6px 18px rgba(123,97,255,.34);flex-shrink:0}\n.qs-mark svg{width:19px;height:19px}\n.qs-title{font-size:14px;font-weight:800;line-height:1.15;white-space:nowrap}\n.qs-sub{font-size:8px;color:var(--qs-ink-2);letter-spacing:1.2px;margin-top:2px;white-space:nowrap}\n.qs-head-actions{margin-left:auto;display:flex;align-items:center;gap:7px;flex-shrink:0}\n.qs-head-actions #qsExit{width:auto;min-width:62px;padding:0 9px;border-radius:11px;font-size:11px;font-weight:600;letter-spacing:.4px;flex-shrink:0}\n.qs-icon-btn{width:26px;height:26px;border-radius:50%;background:var(--qs-fill);border:1px solid var(--qs-stroke);color:var(--qs-ink);display:flex;align-items:center;justify-content:center;cursor:pointer;flex-shrink:0;padding:0;line-height:1}\n.qs-icon-btn svg{width:13px;height:13px;display:block}\n.qs-icon-btn:active{transform:scale(.9)}\n.qs-close{font-size:16px}\n.qs-replay{color:var(--qs-c1);border-color:rgba(34,230,255,.38)}\n/* 动作卡（「手柄换边」替换了原「全屏手势」）：点一次换一边，不是开关。\n   用 .qs-action 与 .qs-toggle 区分，避免被 resetAll / toggle-change 当成开关。 */\n#qsRoot .qs-action{border-color:rgba(169,166,255,.42);background:linear-gradient(160deg,rgba(169,166,255,.16),rgba(34,230,255,.10))}\n#qsRoot .qs-action .qs-toggle-ic{background:rgba(169,166,255,.22);color:#cfcdff}\n#qsRoot .qs-action .qs-toggle-txt small{display:block;font-size:8px;color:var(--qs-ink-2);text-align:center;white-space:nowrap}\n#qsRoot[data-sideswitch=\"off\"] .qs-action[data-action=\"sideSwitch\"]{display:none}\n\n/* ===== 首次提示牌：小黑牌 + 指向手柄的箭头 =====\n   垂直中心 = --qs-edge-top + 42px（与手柄中心、接棒光点落点共用同一锚点），\n   所以改手柄高度 / 换边它都会跟着走；data-side=\"right\" 整套镜像见【方向镜像】块。 */\n.qs-hint{\n  position:absolute;z-index:14;\n  left:calc(38px + env(safe-area-inset-left,0px));\n  top:calc(var(--qs-edge-top,14%) + 42px);\n  display:flex;align-items:center;gap:8px;max-width:min(230px,52vw);\n  padding:8px 8px 8px 12px;border-radius:11px;\n  background:rgba(8,9,16,.94);border:1px solid rgba(255,255,255,.14);\n  box-shadow:inset 0 1px 0 rgba(255,255,255,.08);   /* 无外阴影，空白区不加光效 */\n  color:#fff;opacity:0;transform:translateY(-50%) translateX(-6px);\n  pointer-events:none;visibility:hidden;\n  transition:opacity .28s ease,transform .28s ease,visibility 0s .28s;\n}\n#qsRoot[data-hint=\"on\"] .qs-hint{\n  opacity:1;transform:translateY(-50%) translateX(0);visibility:visible;pointer-events:auto;\n  transition:opacity .28s ease,transform .28s ease,visibility 0s 0s;\n}\n/* 面板展开 / 开场播放期间临时让位，不算关闭，下次仍会提醒 */\n#qsRoot.is-open .qs-hint,#qsRoot:not(.is-ready) .qs-hint{opacity:0;pointer-events:none;visibility:hidden}\n.qs-hint-arrow{\n  position:absolute;left:-6px;top:50%;width:10px;height:10px;\n  margin-top:-5px;transform:rotate(45deg);\n  background:rgba(8,9,16,.94);border-left:1px solid rgba(255,255,255,.14);border-bottom:1px solid rgba(255,255,255,.14);\n}\n.qs-hint-txt{font-size:11px;font-weight:600;white-space:nowrap;line-height:1.2}\n.qs-hint-x{\n  width:18px;height:18px;flex-shrink:0;border:0;border-radius:50%;\n  background:rgba(255,255,255,.12);color:#d6d9e6;font-size:13px;line-height:1;\n  display:flex;align-items:center;justify-content:center;cursor:pointer;padding:0;\n}\n.qs-hint-x:active{transform:scale(.9)}\n\n/* 横屏主体：单列分区 + 图标宫格，充分利用横向宽度 */\n.qs-body{flex:1;min-height:0;overflow-y:auto;overscroll-behavior:contain;touch-action:pan-y;padding:0 12px 14px;display:flex;flex-direction:column;gap:7px;scrollbar-width:none}\n.qs-body::-webkit-scrollbar{display:none}\n#qsRoot.is-open .qs-body>*{animation:qsItemIn .42s both}\n#qsRoot.is-open .qs-body>*:nth-child(2){animation-delay:.06s}\n#qsRoot.is-open .qs-body>*:nth-child(3){animation-delay:.11s}\n#qsRoot.is-open .qs-body>*:nth-child(4){animation-delay:.16s}\n#qsRoot.is-open .qs-body>*:nth-child(5){animation-delay:.21s}\n#qsRoot.is-open .qs-body>*:nth-child(6){animation-delay:.26s}\n@keyframes qsItemIn{from{opacity:0;transform:translateX(-10px)}to{opacity:1;transform:none}}\n\n.qs-sec{min-width:0}\n.qs-sec-head{display:flex;align-items:center;gap:6px;margin:0 2px 4px}\n.qs-sec-head b{font-size:10.5px;letter-spacing:.3px;white-space:nowrap}\n#qsRoot[data-glass=\"off\"] .qs-toggle,#qsRoot[data-glass=\"off\"] .qs-slider{background:var(--qs-surface-solid);box-shadow:none}\n\n/* 性能模式分段器 */\n.qs-seg{--i:2;--n:4;position:relative;display:flex;padding:3px;border-radius:12px;background:var(--qs-fill);border:1px solid var(--qs-stroke);overflow:hidden}\n.qs-seg::before{content:'';position:absolute;top:3px;bottom:3px;left:calc(3px + var(--i) * (100% - 6px) / var(--n));width:calc((100% - 6px) / var(--n));border-radius:9px;background:var(--qs-accent);box-shadow:0 4px 14px rgba(123,97,255,.36);transition:left .36s cubic-bezier(.16,1,.3,1)}\n.qs-seg button{position:relative;z-index:1;flex:1;min-width:0;border:0;background:transparent;color:var(--qs-ink-2);font-size:9.5px;font-weight:700;padding:6px 0;cursor:pointer}\n.qs-seg button.active{color:#fff;text-shadow:0 1px 3px rgba(0,0,0,.4)}\n\n/* 开关宫格：开启态用高亮描边 + 状态点表示，横屏下不挤压名称 */\n.qs-grid{display:grid;grid-template-columns:repeat(3,1fr);gap:5px}\n.qs-grid.cols-2{grid-template-columns:repeat(2,1fr)}   /* 外观与防误触：4 张卡分 2 行 */\n.qs-toggle{position:relative;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;min-width:0;padding:6px 3px 5px;border-radius:11px;background:var(--qs-fill);border:1px solid var(--qs-stroke);box-shadow:inset 0 1px 0 var(--qs-glow);min-height:46px;cursor:pointer;transition:transform .14s,border-color .22s,background .22s}\n.qs-toggle:active{transform:scale(.95)}\n.qs-toggle-ic{width:18px;height:18px;border-radius:6px;background:rgba(34,230,255,.14);color:var(--qs-c1);display:flex;align-items:center;justify-content:center;flex-shrink:0}\n.qs-toggle-ic svg{width:12px;height:12px}\n.qs-toggle-txt{min-width:0;max-width:100%}\n.qs-toggle-txt b{display:block;font-size:9px;font-weight:700;text-align:center;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}\n.qs-toggle-txt small{display:none}\n.qs-toggle.on{border-color:rgba(34,230,255,.55);background:linear-gradient(160deg,rgba(34,230,255,.15),rgba(123,97,255,.13))}\n.qs-toggle.on .qs-toggle-ic{background:rgba(34,230,255,.22);color:#fff}\n.qs-state{position:absolute;top:5px;right:5px;width:5px;height:5px;border-radius:50%;background:rgba(255,255,255,.20);transition:background .22s,box-shadow .22s}\n.qs-toggle.on .qs-state{background:var(--qs-c1);box-shadow:0 0 7px var(--qs-c1)}\n/* 快捷调节：单列，每行一个可拖动滑块。\n   不再两列并排，窄屏下不会出现「触控和亮度互相挤 / 显示不全」。\n   thumb 留在轨道内（box-sizing + 左右留白），右端百分比完整显示不被裁。 */\n#qsSliderList{display:grid;grid-template-columns:1fr;gap:5px;min-width:0}\n.qs-slider{display:flex;align-items:center;gap:7px;min-width:0;padding:7px 9px;border-radius:11px;background:var(--qs-fill);border:1px solid var(--qs-stroke);box-shadow:inset 0 1px 0 var(--qs-glow)}\n.qs-slider label{font-size:9px;font-weight:700;width:28px;flex-shrink:0;white-space:nowrap}\n.qs-slider input[type=range]{\n  -webkit-appearance:none;appearance:none;flex:1;min-width:0;height:4px;\n  border-radius:99px;background:linear-gradient(90deg,var(--qs-c1),var(--qs-c2) var(--val),rgba(120,120,140,.30) var(--val));\n  cursor:pointer;touch-action:none;outline:0;\n}\n.qs-slider input[type=range]::-webkit-slider-thumb{\n  -webkit-appearance:none;width:13px;height:13px;border-radius:50%;background:#fff;\n  border:2px solid var(--qs-c2);cursor:pointer;\n}\n.qs-slider input[type=range]::-moz-range-thumb{\n  width:13px;height:13px;border-radius:50%;background:#fff;border:2px solid var(--qs-c2);cursor:pointer;\n}\n.qs-slider output{width:34px;flex-shrink:0;text-align:right;font-size:8.5px;color:var(--qs-ink-2);font-variant-numeric:tabular-nums;white-space:nowrap}\n/* 两列布局下把名字放宽，避免 2 行时仍被省略 */\n.qs-grid.cols-2 .qs-toggle{min-height:52px}\n.qs-grid.cols-2 .qs-toggle-txt b{font-size:10px}\n\n/* ===== 初始呈现卡片：从手柄侧弹出，播完接棒给经典手柄 =====\n   版式参考一加「Powered by 风驰游戏内核」卡片：深色圆角卡 + 游戏手柄徽标 +\n   粗斜体大标题 + 细分隔线 + 双特性；动效由光晕 / 光束 / 扫光 / 暖光 /\n   逐行升起 / 进度点亮 / 收束闪光组成，全程不拦截游戏画面。 */\n.qs-boot{position:absolute;inset:0;z-index:15;pointer-events:none;visibility:hidden}\n.qs-boot.play{visibility:visible}\n/* 空白区域保持空白：不再铺整屏径向光晕 / 光斑，也不再放贴边光束。\n   唯一出现在空白区域的就是「收束光点」这个小动画本身。 */\n\n/* 卡片整体按 --qs-boot-k 等比缩放（横屏 .62 / 竖屏 .58，比上一版略大一点点）。\n   宽度、内边距、圆角、图标、字号、间距、卡内暖光全部线性乘 k，因此卡片高度\n   约 = 196px×k；--qs-boot-y 按 98px×k 减半高，中心对齐手柄中心（偏差 ≤1px）。\n   82vw 只是防竖屏极端窄屏的下限，当前卡片宽度远小于它，不会触发。 */\n.qs-boot-card{\n  /* 靠左但不贴边：留白由 --qs-edge-gap 控制，不随卡片缩放系数一起缩没 */\n  position:absolute;left:calc(var(--qs-edge-gap) + env(safe-area-inset-left,0px));\n  top:max(10px, calc(var(--qs-boot-y) + env(safe-area-inset-top,0px)));\n  width:min(calc(420px * var(--qs-boot-k)),82vw);\n  padding:calc(15px * var(--qs-boot-k)) calc(18px * var(--qs-boot-k)) calc(13px * var(--qs-boot-k));\n  border-radius:calc(26px * var(--qs-boot-k));\n  background:linear-gradient(152deg,rgba(12,14,30,.96),rgba(19,15,40,.95) 62%,rgba(24,16,44,.94));\n  border:1px solid rgba(255,255,255,.15);\n  box-shadow:inset 0 1px 0 rgba(255,255,255,.13);   /* 无底部阴影、无外发光 */\n  backdrop-filter:blur(20px) saturate(1.3);-webkit-backdrop-filter:blur(20px) saturate(1.3);\n  color:#fff;overflow:hidden;transform-origin:left center;\n  opacity:0;transform:translate3d(-135%,-14px,0) scale(.66) rotate(-9deg);pointer-events:none;\n}\n.qs-boot.play .qs-boot-card{animation:qsBootIn .68s cubic-bezier(.16,1.16,.3,1) forwards;pointer-events:auto}\n.qs-boot.leave .qs-boot-card{animation:qsBootOut .5s cubic-bezier(.4,0,.2,1) forwards;pointer-events:none}\n@keyframes qsBootIn{0%{opacity:0;transform:translate3d(-135%,-14px,0) scale(.66) rotate(-9deg)}62%{opacity:1;transform:translate3d(3%,0,0) scale(1.035) rotate(1.4deg)}100%{opacity:1;transform:translate3d(0,0,0) scale(1) rotate(0)}}\n@keyframes qsBootOut{0%{opacity:1;transform:translate3d(0,0,0) scale(1)}100%{opacity:0;transform:translate3d(-125%,-8px,0) scale(.58) rotate(-7deg)}}\n\n.qs-boot-top{display:flex;align-items:center;gap:calc(13px * var(--qs-boot-k))}\n.qs-boot-logo{position:relative;width:calc(56px * var(--qs-boot-k));height:calc(56px * var(--qs-boot-k));border-radius:calc(17px * var(--qs-boot-k));flex-shrink:0;display:flex;align-items:center;justify-content:center;background:conic-gradient(from 210deg,#22e6ff,#3b6bff,#8b5bff,#c94bff,#22e6ff);box-shadow:0 0 26px rgba(34,230,255,.42),inset 0 0 0 2px rgba(255,255,255,.20)}\n/* 就绪瞬间从标里扩散的一圈能量波纹 */\n.qs-boot-logo::after{content:'';position:absolute;inset:0;border-radius:inherit;border:3px solid rgba(255,255,255,.92);box-shadow:0 0 18px rgba(34,230,255,.8),inset 0 0 12px rgba(34,230,255,.5);opacity:0;pointer-events:none}\n.qs-boot.finish .qs-boot-logo::after{animation:qsBootRipple .68s .1s ease-out}\n@keyframes qsBootRipple{0%{opacity:.9;transform:scale(.85)}100%{opacity:0;transform:scale(1.85)}}\n.qs-boot-logo svg{width:calc(36px * var(--qs-boot-k));height:calc(36px * var(--qs-boot-k))}\n.qs-boot.play .qs-boot-logo{animation:qsBootRise .5s .04s both}\n/* 徽标是游戏手柄：轻微左右摆动（不是漩涡旋转），幅度克制不抢标题 */\n.qs-boot.play .qs-boot-logo svg{animation:qsBootPad 2.4s .3s ease-in-out infinite}\n@keyframes qsBootPad{0%,100%{transform:rotate(-5deg) scale(1)}50%{transform:rotate(5deg) scale(1.04)}}\n.qs-boot-word{min-width:0;flex:1;padding-right:calc(26px * var(--qs-boot-k))}\n.qs-boot-powered{font-size:calc(9px * var(--qs-boot-k));font-weight:700;letter-spacing:calc(1.6px * var(--qs-boot-k));color:rgba(255,255,255,.56);text-align:right;white-space:nowrap}\n.qs-boot-title{margin-top:1px;font-size:calc(25px * var(--qs-boot-k));line-height:1.18;font-weight:900;letter-spacing:1px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;background:linear-gradient(92deg,#fff 8%,#cfeeff 52%,#a9a6ff 100%);-webkit-background-clip:text;background-clip:text;color:transparent}\n.qs-boot.play .qs-boot-title{animation:qsBootTitle .5s .18s both}\n@keyframes qsBootTitle{\n  0%{opacity:0;transform:translateY(9px) skewX(-7deg);text-shadow:none}\n  32%{opacity:1;transform:translateY(3px) skewX(-7deg);text-shadow:3px 0 rgba(255,61,129,.9),-3px 0 rgba(34,230,255,.9)}\n  54%{opacity:1;text-shadow:-2px 0 rgba(255,61,129,.75),2px 0 rgba(34,230,255,.75)}\n  100%{opacity:1;transform:translateY(0) skewX(-7deg);text-shadow:none}\n}\n.qs-boot-sub{margin-top:calc(3px * var(--qs-boot-k));font-size:calc(9px * var(--qs-boot-k));letter-spacing:calc(1.3px * var(--qs-boot-k));color:rgba(255,255,255,.44);white-space:nowrap}\n.qs-boot.play .qs-boot-powered{animation:qsBootRise .42s .12s both}\n.qs-boot.play .qs-boot-sub{animation:qsBootRise .42s .28s both}\n@keyframes qsBootRise{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:none}}\n\n.qs-boot-rule{height:1px;margin:calc(13px * var(--qs-boot-k)) 0 calc(10px * var(--qs-boot-k));background:rgba(255,255,255,.10);overflow:hidden}\n/* 方向性动效统一在文末「方向镜像」区块补 R 版；改这里时记得同步那边 */\n.qs-boot-rule i{display:block;height:100%;background:linear-gradient(90deg,rgba(34,230,255,.85),rgba(123,97,255,.5),transparent);transform:scaleX(0);transform-origin:left}\n.qs-boot.play .qs-boot-rule i{animation:qsBootRule .6s .38s ease-out forwards}\n@keyframes qsBootRule{to{transform:scaleX(1)}}\n.qs-boot-feats{display:flex;gap:calc(22px * var(--qs-boot-k));align-items:center;flex-wrap:nowrap}\n.qs-boot-feat{display:flex;align-items:center;gap:calc(6px * var(--qs-boot-k));font-size:calc(12px * var(--qs-boot-k));font-weight:600;letter-spacing:.5px;color:rgba(255,255,255,.88);white-space:nowrap}\n.qs-boot-feat svg{width:calc(17px * var(--qs-boot-k));height:calc(17px * var(--qs-boot-k));color:var(--qs-c1);flex-shrink:0}\n.qs-boot.play .qs-boot-feat:nth-child(1){animation:qsBootRise .42s .46s both}\n.qs-boot.play .qs-boot-feat:nth-child(2){animation:qsBootRise .42s .54s both}\n.qs-boot-progress{margin-top:calc(12px * var(--qs-boot-k))}\n.qs-boot.play .qs-boot-progress{animation:qsBootRise .42s .62s both}\n.qs-boot-bar{height:calc(4px * var(--qs-boot-k));border-radius:99px;background:rgba(255,255,255,.10);overflow:hidden}\n/* 进度条按「悠闲」节奏推进：单步填充 1.1s，与步骤间隔接近，视觉上连续不跳。\n   光流固定向右滚（-200%），与「从左往右填充」同向，断口朝向推进方向；\n   左右手柄共用这一套，不跟随 data-side 镜像（详见【方向镜像】块）。\n   右端平切、左端圆角：断口是向右推进的竖直切面，不再像往左回缩的圆头。 */\n.qs-boot-bar>i{display:block;height:100%;width:0%;border-radius:99px 0 0 99px;background:var(--qs-accent);background-size:200% 100%;box-shadow:0 0 12px rgba(34,230,255,.55);transition:width 1.1s cubic-bezier(.35,.05,.25,1);animation:qsFlowBar 3.4s linear infinite}\n@keyframes qsFlowBar{to{background-position:-200% 0}}\n.qs-boot-meta{display:flex;justify-content:space-between;align-items:center;margin-top:calc(6px * var(--qs-boot-k));font-size:calc(9.5px * var(--qs-boot-k));color:rgba(255,255,255,.55);white-space:nowrap}\n.qs-boot-meta b{color:var(--qs-c1);font-variant-numeric:tabular-nums;letter-spacing:.6px}\n.qs-boot-checks{display:flex;gap:calc(5px * var(--qs-boot-k));margin-top:calc(9px * var(--qs-boot-k));flex-wrap:nowrap;white-space:nowrap}\n/* 检查项胶囊：描边改用 inset 阴影，天然跟随 border-radius —— 修掉\n   「填充是圆角、1px 描边却透出渐变形成左右月牙色边 / 看着不是圆角」的问题。\n   同时去掉向空白区扩散的外发光；background-clip 防止渐变铺进描边区。 */\n.qs-boot-checks span{font-size:calc(8.5px * var(--qs-boot-k));padding:calc(4px * var(--qs-boot-k)) calc(9px * var(--qs-boot-k));border-radius:99px;background:rgba(255,255,255,.06);background-clip:padding-box;box-shadow:inset 0 0 0 1px rgba(255,255,255,.14);color:rgba(255,255,255,.48);transition:color .4s ease,background-color .4s ease,box-shadow .4s ease;white-space:nowrap}\n.qs-boot-checks span.on{background:var(--qs-accent);background-clip:padding-box;box-shadow:none;color:#08101e;font-weight:800}\n.qs-boot.play .qs-boot-checks span{animation:qsBootRise .35s both}\n.qs-boot.play .qs-boot-checks span:nth-child(1){animation-delay:.70s}\n.qs-boot.play .qs-boot-checks span:nth-child(2){animation-delay:.77s}\n.qs-boot.play .qs-boot-checks span:nth-child(3){animation-delay:.84s}\n.qs-boot.play .qs-boot-checks span:nth-child(4){animation-delay:.91s}\n.qs-boot.play .qs-boot-checks span:nth-child(5){animation-delay:.98s}\n\n.qs-boot-sheen{position:absolute;inset:0;pointer-events:none;background:linear-gradient(104deg,transparent 28%,rgba(255,255,255,.10) 42%,rgba(34,230,255,.20) 50%,rgba(255,255,255,.10) 58%,transparent 72%);transform:translateX(-130%)}\n.qs-boot.play .qs-boot-sheen{animation:qsBootSheen 1.05s .32s ease-in-out 2}\n@keyframes qsBootSheen{to{transform:translateX(130%)}}\n.qs-boot-warm{position:absolute;right:calc(-46px * var(--qs-boot-k));bottom:calc(-78px * var(--qs-boot-k));width:calc(230px * var(--qs-boot-k));height:calc(170px * var(--qs-boot-k));border-radius:50%;pointer-events:none;background:radial-gradient(circle at 40% 40%,rgba(255,193,125,.55),rgba(255,120,90,.16) 46%,transparent 72%);filter:blur(7px);transform:rotate(-18deg) scale(.72);opacity:0}\n.qs-boot.play .qs-boot-warm{animation:qsBootWarm 2.9s ease-out both}\n@keyframes qsBootWarm{0%{opacity:0;transform:translate(28px,18px) rotate(-18deg) scale(.65)}30%{opacity:1}75%{opacity:.85}100%{opacity:0;transform:translate(-8px,-8px) rotate(-12deg) scale(1.05)}}\n.qs-boot-flash{position:absolute;inset:0;border-radius:inherit;pointer-events:none;opacity:0;background:radial-gradient(circle at 26% 24%,rgba(34,230,255,.40),transparent 58%),radial-gradient(circle at 72% 70%,rgba(123,97,255,.34),transparent 60%)}\n.qs-boot.finish .qs-boot-flash{animation:qsBootFlash .72s ease-out}\n@keyframes qsBootFlash{0%{opacity:0}32%{opacity:1}100%{opacity:0}}\n\n/* 收束光点：唯一允许出现在空白区域的小动画。\n   #qsSpark 是 #qsRoot 直接子层，由 playSpark() 加 .play 触发；\n   开场卡片退场 与 关闭侧边栏 共用同一段动画（光点飞回手柄 + 一圈细波纹）。\n   只留小范围青色柔光，不向空白区域铺大面积辉光。 */\n.qs-spark{position:absolute;left:11px;top:calc(var(--qs-edge-top,14%) + 42px);width:12px;height:12px;margin:-6px 0 0 -6px;border-radius:50%;background:#fff;opacity:0;pointer-events:none;z-index:16;box-shadow:0 0 10px 3px rgba(34,230,255,.85)}\n.qs-spark::after{content:'';position:absolute;inset:-9px;border-radius:50%;border:1px solid rgba(34,230,255,.55);opacity:0}\n.qs-spark.play{animation:qsSparkFly .5s cubic-bezier(.3,.1,.2,1) both}\n.qs-spark.play::after{animation:qsSparkRing .5s ease-out both}\n@keyframes qsSparkFly{\n  0%{opacity:0;transform:translate(clamp(150px,27vw,232px),15px) scale(2.2)}\n  18%{opacity:1}\n  78%{opacity:1}\n  100%{opacity:0;transform:translate(0,0) scale(.45)}\n}\n@keyframes qsSparkRing{0%{opacity:0;transform:scale(.5)}55%{opacity:.8;transform:scale(1.5)}100%{opacity:0;transform:scale(2.3)}}\n\n/* ============================================================================\n   【方向镜像】唯一开关：#qsRoot[data-side=\"right\"]\n   ----------------------------------------------------------------------------\n   所有「从手柄那一侧」发生的位置与动效都集中在这里成对定义（基础版 + R 版）。\n   运行时改方向只走 JS 的 applySide() → root.dataset.side，CSS 自动整套切换；\n   syncOrigin() 会按实测手柄位置重算面板缩放原点，不需要手工改任何 px。\n\n   ★ 维护约定：以后新增任何「贴边位置 / 从手柄侧出发」的动画，必须同时在这里\n     补一条 data-side=\"right\" 的 R 版规则 / keyframes，否则右侧手柄下会反向播放。\n     不镜像（语义方向固定，统一左侧样式）：文字排版方向、标题斜体倾斜与\n     RGB 色散、掠过文字的横扫光带 / 细线展开 / 就绪光斑、进度条光流 / 断口方向、\n     颜色循环、百分比数字增长（保持从左到右可读）。\n     ★ 这些项别再补 R 版；只有「卡片/手柄/面板贴哪边、从哪边飞出」才镜像。\n\n   镜像清单（左侧 → 右侧）：\n     手柄热区 / 经典手柄 / 线框         left:0 → right:0，线框 scaleX(-1)\n     经典手柄 :active 位移              +4px → -4px\n     面板定位                           left → right（缩放原点由 JS 镜像）\n     开场卡片定位 + 弹出 / 退场          qsBootIn/Out → qsBootInR/OutR\n     收束光点定位 + 飞回方向            qsSparkFly → qsSparkFlyR\n     首次提示牌位置 + 箭头指向          左侧内 → 右侧内，箭头反向\n     手柄换边动作卡图标                 scaleX(-1) 指向将换到的一侧\n     卡片暖光（贴边光效）               right 外侧 → left 外侧，位移反向\n     面板分区内容入场                    translateX(-10px) → +10px（qsItemInR）\n     ★ 文字周边特效固定不镜像           横扫光带左右均 qsBootSheen（-130%→130%），\n                                       细线左右均 origin:left + 90deg 渐变，\n                                       就绪光斑左右均 26%/72% 双径向渐变\n     ★ 标题斜体 / RGB 色散固定不镜像    左右均用 qsBootTitle，skewX(-7deg) 恒定\n     ★ 进度条光流 / 断口固定不镜像      左右均用 qsFlowBar，-200% 向右滚，\n                                       断口右端平切（99px 0 0 99px），与填充同向\n   ============================================================================ */\n#qsRoot[data-side=\"right\"] .qs-edge{left:auto;right:0}\n#qsRoot[data-side=\"right\"] .qs-edge-classic{left:auto;right:0;border-radius:16px 0 0 16px;transform:translateX(110%)}\n#qsRoot[data-side=\"right\"].is-ready[data-edge=\"active\"]:not(.is-open) .qs-edge-classic{transform:translateX(2px)}\n#qsRoot[data-side=\"right\"].is-ready[data-edge=\"active\"]:not(.is-open) .qs-edge:active .qs-edge-classic{transform:translateX(-4px)}\n#qsRoot[data-side=\"right\"] .qs-edge-line{left:auto;right:0;transform:scaleX(-1)}\n\n/* 面板只改定位；开合缩放原点由 syncOrigin() 实测镜像 */\n#qsRoot[data-side=\"right\"] .qs-panel{left:auto;right:calc(var(--qs-panel-gap) + env(safe-area-inset-right,0px))}\n#qsRoot[data-side=\"right\"].is-open .qs-body>*{animation-name:qsItemInR}\n@keyframes qsItemInR{from{opacity:0;transform:translateX(10px)}to{opacity:1;transform:none}}\n\n/* 开场卡片：从右缘弹出、从右缘退场，transform-origin 也换到右缘 */\n#qsRoot[data-side=\"right\"] .qs-boot-card{left:auto;right:calc(var(--qs-edge-gap) + env(safe-area-inset-right,0px));transform-origin:right center;transform:translate3d(135%,-14px,0) scale(.66) rotate(9deg)}\n#qsRoot[data-side=\"right\"] .qs-boot.play .qs-boot-card{animation-name:qsBootInR}\n#qsRoot[data-side=\"right\"] .qs-boot.leave .qs-boot-card{animation-name:qsBootOutR}\n@keyframes qsBootInR{0%{opacity:0;transform:translate3d(135%,-14px,0) scale(.66) rotate(9deg)}62%{opacity:1;transform:translate3d(-3%,0,0) scale(1.035) rotate(-1.4deg)}100%{opacity:1;transform:translate3d(0,0,0) scale(1) rotate(0)}}\n@keyframes qsBootOutR{0%{opacity:1;transform:translate3d(0,0,0) scale(1)}100%{opacity:0;transform:translate3d(125%,-8px,0) scale(.58) rotate(7deg)}}\n\n/* 卡片内部方向性动效：只保留「贴边位置」镜像，特效本身统一左侧样式。\n   ★ 掠过文字的三组特效（横扫光带 / 细线展开 / 就绪光斑）刻意不镜像：\n     左右都用 qsBootSheen（左→右）、origin:left 的 90deg 细线、\n     26%/72% 的双径向光斑。手柄换到右侧时，DAMI文字周围的特效方向\n     与左侧完全一致，不再出现「文字左边和右边的特效方向不一样」。\n     卡片位置 / 弹出 / 退场仍照常镜像。 */\n#qsRoot[data-side=\"right\"] .qs-boot-warm{right:auto;left:calc(-46px * var(--qs-boot-k))}\n#qsRoot[data-side=\"right\"] .qs-boot.play .qs-boot-warm{animation-name:qsBootWarmR}\n@keyframes qsBootWarmR{\n  0%{opacity:0;transform:translate(-28px,18px) rotate(18deg) scale(.65)}\n  30%{opacity:1}75%{opacity:.85}\n  100%{opacity:0;transform:translate(8px,-8px) rotate(12deg) scale(1.05)}\n}\n/* 标题斜体刻意不镜像：手柄换到右侧时，DAMI风驰游戏内核plus 仍保持\n   skewX(-7deg) 的倾斜方向与同一组 RGB 色散，左右两侧共用 qsBootTitle。\n   卡片位置 / 弹出 / 退场照常镜像；只有文字本身的可读方向固定不变。 */\n/* 进度条光流 / 断口刻意不镜像：左右都用 qsFlowBar（-200%，向右滚）。\n   加载是从左往右填的，断口必须朝右；手柄换到右侧时卡片位置照常镜像，\n   但进度条方向固定不变，避免出现「断掉的地方往左」的反逻辑画面。 */\n\n/* 首次提示牌：整体镜像到右手柄内侧，箭头改指右 */\n#qsRoot[data-side=\"right\"] .qs-hint{left:auto;right:calc(38px + env(safe-area-inset-right,0px));transform:translateY(-50%) translateX(6px)}\n#qsRoot[data-side=\"right\"][data-hint=\"on\"] .qs-hint{transform:translateY(-50%) translateX(0)}\n#qsRoot[data-side=\"right\"] .qs-hint-arrow{left:auto;right:-6px;transform:rotate(225deg)}\n/* 动作卡的双箭头图标随方向翻转，指向\"将换到\"的那一侧 */\n#qsRoot[data-side=\"right\"] .qs-action[data-action=\"sideSwitch\"] .qs-toggle-ic svg{transform:scaleX(-1)}\n\n/* 收束光点：飞回右手柄 */\n#qsRoot[data-side=\"right\"] .qs-spark{left:auto;right:11px;margin:-6px -6px 0 0}\n#qsRoot[data-side=\"right\"] .qs-spark.play{animation-name:qsSparkFlyR}\n@keyframes qsSparkFlyR{\n  0%{opacity:0;transform:translate(calc(-1 * clamp(150px,27vw,232px)),15px) scale(2.2)}\n  18%{opacity:1}\n  78%{opacity:1}\n  100%{opacity:0;transform:translate(0,0) scale(.45)}\n}\n\n/* ===== 竖屏 / 横屏：按「视口尺寸」判定，打 data-layout 标记 =====\n   默认用宽高比（宽 ≤ 高 = 竖屏），等价于按手机宽度检测但更通用：\n   窄横屏 568×320、宽竖屏平板、分屏都不会判错；也可显式给宽度阈值。\n   portrait 面板：在「顶齐手柄视觉顶」基础上再上移 --qs-panel-lift（默认 24px），\n   左右 margin-inline:auto → 左右空位严格相等，像一张独立卡片；\n   height:auto + max-height 相对值限制长度，不延伸到屏幕底部、不写死 px。\n   启动卡片横竖屏都贴左并留 --qs-edge-gap 空隙。\n   面板上移后，缩放原点仍由 syncOrigin() 实测手柄位置，动画不会歪。 */\n#qsRoot[data-layout=\"portrait\"]{\n  --qs-panel-w:min(340px,calc(100% - 2 * var(--qs-panel-gap)));\n  --qs-edge-top:15%;--qs-boot-k:.58;\n  --qs-panel-lift:24px;                /* 竖屏卡片往上移动一点；调 0 即回到顶齐手柄 */\n  --qs-panel-top:calc(var(--qs-edge-top) - 8px - var(--qs-panel-lift));\n  /* --qs-boot-y 由根里的公式按 k 自动派生，无需再写死半高 */\n}\n#qsRoot[data-layout=\"portrait\"] .qs-panel,\n#qsRoot[data-layout=\"portrait\"][data-side=\"right\"] .qs-panel{\n  left:0;right:0;margin-inline:auto;\n  top:calc(var(--qs-panel-top) + env(safe-area-inset-top,0px));\n  bottom:auto;height:auto;margin-block:0;\n  max-height:min(var(--qs-panel-maxh),\n    calc(100% - var(--qs-panel-top) - var(--qs-panel-gap)\n         - env(safe-area-inset-top,0px) - env(safe-area-inset-bottom,0px)));\n}\n@media (prefers-reduced-motion:reduce){\n  #qsRoot *,#qsRoot *::before,#qsRoot *::after{animation-duration:.01ms!important;animation-iteration-count:1!important;transition-duration:.01ms!important}\n}\n\n/* ===== 启动卡片样式二：整卡移到画面底部、从底部弹出 =====\n   动画独立成区：只由 qj.js 的 bootDuration 驱动，不受 kc.html 开场时长影响；\n   样式一（原版）= data-boot-style=\"side\"，从手柄侧弹出，规则全部保留在上面。 */\n#qsRoot[data-boot-style=\"bottom\"] .qs-boot-card{\n  left:50%;right:auto;top:auto;bottom:clamp(18px,6vh,44px);\n  transform-origin:center bottom;transform:translate(-50%,150%) scale(.94)}\n#qsRoot[data-boot-style=\"bottom\"][data-side=\"right\"] .qs-boot-card{right:auto;transform-origin:center bottom}\n#qsRoot[data-boot-style=\"bottom\"] .qs-boot.play .qs-boot-card{animation-name:qsBootInBottom}\n#qsRoot[data-boot-style=\"bottom\"] .qs-boot.leave .qs-boot-card{animation-name:qsBootOutBottom}\n@keyframes qsBootInBottom{0%{opacity:0;transform:translate(-50%,150%) scale(.94)}  62%{opacity:1;transform:translate(-50%,-7px) scale(1.02)}  100%{opacity:1;transform:translate(-50%,0) scale(1)}}\n@keyframes qsBootOutBottom{0%{opacity:1;transform:translate(-50%,0) scale(1)}  100%{opacity:0;transform:translate(-50%,110%) scale(.96)}}\n/* 卡片播完收成原版同款光点，从底部中央引导到侧边栏手柄 */\n#qsRoot[data-boot-style=\"bottom\"] .qs-spark.qs-spark-boot.play{animation-name:qsSparkFlyBottom}\n#qsRoot[data-boot-style=\"bottom\"][data-side=\"right\"] .qs-spark.qs-spark-boot.play{animation-name:qsSparkFlyBottomR}\n@keyframes qsSparkFlyBottom{0%{opacity:0;transform:translate(calc(50vw - 11px),calc(86vh - 42px)) scale(2.2)}  18%{opacity:1}78%{opacity:1}100%{opacity:0;transform:translate(0,0) scale(.45)}}\n@keyframes qsSparkFlyBottomR{0%{opacity:0;transform:translate(calc(11px - 50vw),calc(86vh - 42px)) scale(2.2)}  18%{opacity:1}78%{opacity:1}100%{opacity:0;transform:translate(0,0) scale(.45)}}\n";   /* JSON 字符串字面量，由脚本写入 */
var QS_DOM = "<!-- ==================== 侧边栏组件：以下结构可直接拷入宿主 DOM ==================== -->\n<div id=\"qsRoot\" data-theme=\"dark\" data-glass=\"on\" data-side=\"left\" data-scrim=\"on\" data-pos=\"fixed\" role=\"complementary\" aria-label=\"游戏侧边栏\">\n\n  <!-- 外部点击层：完全透明，仅面板展开时接管「点外面关闭」 -->\n  <div class=\"qs-scrim\" id=\"qsScrim\" aria-hidden=\"true\"></div>\n\n  <!-- 收束光点：开场卡片退场 与 关闭侧边栏 共用，独立层不依赖 .qs-boot 显隐 -->\n  <div class=\"qs-spark\" id=\"qsSpark\" aria-hidden=\"true\"></div>\n\n  <!-- 首次提示牌：只在未关闭过时显示，指向手柄；× 关闭后下次不再提醒 -->\n  <div class=\"qs-hint\" id=\"qsHint\" role=\"note\" aria-label=\"点击或滑动打开游戏助手\">\n    <span class=\"qs-hint-arrow\" aria-hidden=\"true\"></span>\n    <span class=\"qs-hint-txt\">点击或滑动打开游戏助手</span>\n    <button class=\"qs-hint-x\" id=\"qsHintX\" aria-label=\"不再提醒\">×</button>\n  </div>\n\n  <!-- 初始呈现卡片：默认自动播放，播完接棒给经典手柄；不可跳过，可重播 -->\n  <div class=\"qs-boot\" id=\"qsBoot\" aria-live=\"polite\">\n    <div class=\"qs-boot-card\" id=\"qsBootCard\">\n      <div class=\"qs-boot-sheen\"></div>\n      <div class=\"qs-boot-warm\"></div>\n      <div class=\"qs-boot-flash\"></div>\n      <div class=\"qs-boot-top\">\n        <!-- 徽标：conic-gradient 底 + 白色游戏手柄（十字方向键 + 双按钮），\n             与面板头 .qs-mark 的手柄语义一致；换图形只改这段 SVG。 -->\n        <div class=\"qs-boot-logo\">\n          <svg viewBox=\"0 0 64 64\" fill=\"none\" stroke=\"#fff\" stroke-width=\"4.6\" stroke-linecap=\"round\" stroke-linejoin=\"round\">\n            <path d=\"M24 18h16c8 0 12 5 14 13l2 9c1.5 5.5-3 10-8 8-3.5-1.4-5.5-5-7-8H23c-1.5 3-3.5 6.6-7 8-5 2-9.5-2.5-8-8l2-9c2-8 6-13 14-13Z\"/>\n            <path d=\"M20 29v11M14.5 34.5h11\" stroke-width=\"4\"/>\n            <circle cx=\"42\" cy=\"29\" r=\"2.4\" fill=\"#fff\" stroke=\"none\"/>\n            <circle cx=\"47.5\" cy=\"35.5\" r=\"2.4\" fill=\"#fff\" stroke=\"none\"/>\n          </svg>\n        </div>\n        <div class=\"qs-boot-word\">\n          <div class=\"qs-boot-powered\" id=\"qsBootPowered\">Powered by</div>\n          <div class=\"qs-boot-title\" id=\"qsBootTitle\">DAMI风驰游戏内核plus</div>\n          <div class=\"qs-boot-sub\" id=\"qsBootSub\">DAMI by qiyuOS</div>\n        </div>\n      </div>\n      <div class=\"qs-boot-rule\"><i></i></div>\n      <div class=\"qs-boot-feats\">\n        <div class=\"qs-boot-feat\"><svg viewBox=\"0 0 48 48\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"3.4\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M6 24h6l3-10 7 20 5-14 4 4h11\"/></svg><span id=\"qsBootFeat1\">非凡性能体验</span></div>\n        <div class=\"qs-boot-feat\"><svg viewBox=\"0 0 48 48\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"3\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><rect x=\"9\" y=\"15\" width=\"30\" height=\"20\" rx=\"8\"/><circle cx=\"18\" cy=\"25\" r=\"2.2\" fill=\"currentColor\" stroke=\"none\"/><circle cx=\"30\" cy=\"25\" r=\"2.2\" fill=\"currentColor\" stroke=\"none\"/><path d=\"M20 30c2.6 2 5.4 2 8 0\"/></svg><span id=\"qsBootFeat2\">游戏辅助工具</span></div>\n      </div>\n      <div class=\"qs-boot-progress\">\n        <div class=\"qs-boot-bar\"><i id=\"qsBootBar\"></i></div>\n        <div class=\"qs-boot-meta\"><span id=\"qsBootStatus\">正在唤醒 DAMI 风驰引擎</span><b id=\"qsBootPercent\">0%</b></div>\n      </div>\n      <div class=\"qs-boot-checks\" id=\"qsBootChecks\"><span>稳帧</span><span>触控</span><span>网络</span><span>振感</span><span>READY</span></div>\n    </div>\n  </div>\n\n  <!-- 边缘手柄热区：active=经典手柄（闲置前），idle=静态渐变蓝线框（闲置后） -->\n  <div class=\"qs-edge\" id=\"qsEdge\" role=\"button\" tabindex=\"0\" aria-label=\"呼出游戏侧边栏\">\n    <div class=\"qs-edge-classic\" aria-hidden=\"true\">\n      <svg viewBox=\"0 0 48 48\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"3\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><rect x=\"9\" y=\"15\" width=\"30\" height=\"20\" rx=\"8\"/><circle cx=\"18\" cy=\"25\" r=\"2.2\" fill=\"currentColor\" stroke=\"none\"/><circle cx=\"30\" cy=\"25\" r=\"2.2\" fill=\"currentColor\" stroke=\"none\"/><path d=\"M20 30c2.6 2 5.4 2 8 0\"/></svg>\n      <span class=\"qs-edge-label\">GAME</span>\n      <span class=\"qs-edge-dot\"></span>\n    </div>\n    <svg class=\"qs-edge-line\" viewBox=\"0 0 9 84\" width=\"9\" height=\"84\" fill=\"none\" aria-hidden=\"true\">\n      <defs><linearGradient id=\"qiyuSidebarEdgeGradient\" x1=\"0\" y1=\"0\" x2=\"0\" y2=\"1\">\n        <stop offset=\"0\" stop-color=\"#6ce6ff\"/><stop offset=\".46\" stop-color=\"#3b95ff\"/><stop offset=\"1\" stop-color=\"#2d5cff\"/>\n      </linearGradient></defs>\n      <path d=\"M0 .75 H1 A7.25 7.25 0 0 1 8.25 8 V76 A7.25 7.25 0 0 1 1 83.25 H0\" stroke=\"url(#qiyuSidebarEdgeGradient)\" stroke-width=\"1.5\" stroke-linecap=\"round\"/>\n    </svg>\n  </div>\n\n  <aside class=\"qs-panel\" id=\"qsPanel\" aria-label=\"游戏空间侧边栏\">\n    <div class=\"qs-panel-accent\"></div>\n\n    <div class=\"qs-head\">\n      <div class=\"qs-mark\"><svg viewBox=\"0 0 48 48\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"3\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><rect x=\"9\" y=\"15\" width=\"30\" height=\"20\" rx=\"8\"/><circle cx=\"18\" cy=\"25\" r=\"2.2\" fill=\"currentColor\" stroke=\"none\"/><circle cx=\"30\" cy=\"25\" r=\"2.2\" fill=\"currentColor\" stroke=\"none\"/><path d=\"M20 30c2.6 2 5.4 2 8 0\"/></svg></div>\n      <!-- 面板头品牌副标：默认 QIYU OS GAMEBOX，宿主可用 setBrand('...') 替换 -->\n      <div><div class=\"qs-title\">游戏空间</div><div class=\"qs-sub\" id=\"qsBrandSub\">QIYU OS GAMEBOX</div></div>\n      <div class=\"qs-head-actions\">\n        <button class=\"qs-icon-btn qs-exit\" id=\"qsExit\" aria-label=\"退出游戏\" title=\"退出游戏\">退出游戏</button>\n        <button class=\"qs-icon-btn qs-replay\" id=\"qsReplay\" aria-label=\"重新启动游戏助手（重播开场）\" title=\"重新启动游戏助手\">\n          <svg viewBox=\"0 0 48 48\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"4\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M39 24a15 15 0 1 1-4.4-10.6\"/><path d=\"M39 9v10H29\"/></svg>\n        </button>\n        <!-- 换边入口已从右上角按钮迁到「外观与防误触」卡片区（替换全屏手势） -->\n        <button class=\"qs-icon-btn qs-close\" id=\"qsClose\" aria-label=\"收起侧边栏\">×</button>\n      </div>\n    </div>\n\n    <div class=\"qs-body\" id=\"qsBody\">\n        <section class=\"qs-sec\">\n          <div class=\"qs-sec-head\"><b>性能模式</b></div>\n          <div class=\"qs-seg\" id=\"qsModeSeg\"></div>\n        </section>\n\n        <section class=\"qs-sec\">\n          <div class=\"qs-sec-head\"><b>快捷调节</b></div>\n          <div id=\"qsSliderList\"></div>\n        </section>\n\n        <section class=\"qs-sec\">\n          <div class=\"qs-sec-head\"><b>性能开关</b></div>\n          <div class=\"qs-grid\" id=\"qsPerfGrid\"></div>\n        </section>\n\n        <section class=\"qs-sec\">\n          <div class=\"qs-sec-head\"><b>外观与防误触</b></div>\n          <div class=\"qs-grid cols-2\" id=\"qsSysGrid\"></div>\n        </section>\n    </div>\n\n  </aside>\n</div>\n<!-- ==================== 侧边栏组件结束 ==================== -->\n";

/* 侧边栏逻辑包在函数里：等 #qsRoot 插入 DOM 之后再执行，
   否则模板初始化时取不到节点。明文而非 eval/base64，便于阅读与二次修改。 */
function __qsScript(){

(function(){
'use strict';

/* ============================================================================
   按分区标记定位
   ----------------------------------------------------------------------------
   [CSS-变量]   #qsRoot 根变量：颜色 / 尺寸 / 空隙 / 手柄高度 / 卡片缩放系数
   [CSS-方向]   【方向镜像】块：data-side=\"right" 的全部 R 版规则与关键帧
   [CSS-布局]   .qs-panel / data-layout=\"portrait" / prefers-reduced-motion
   [DOM-组件]   「侧边栏组件 起始标记」到「侧边栏组件结束」标记（可整段搬走）
   [JS-常量]    CONST：协议名 / 存档 key / 几何锚点 / 手势阈值 / 时间间隔
   [JS-数据]    MODES / PERF / SYS / SLIDERS：面板内容的唯一数据源
   [JS-状态]    els / cfg / isOpen / bootPlaying / hapticsOn / *Track
   [JS-布局]    applyLayout() / onResize()（rAF 节流）/ syncOrigin() / fitBootTitle()
   [JS-方向]    applySide() / toggleSide() / setEdgeTop()  ← 换边只走这里
   [JS-存档]    readStore() / writeStore() / prefsSnapshot() / savePrefs() /
                 restorePrefs() / clearPrefs()：方向 + 提示牌 + 面板偏好存档
   [JS-提示牌]  maybeShowHint() / dismissHint() / showHint() / resetHint()
   [JS-光点]    playSpark()：开场退场与关闭面板共用
   [JS-震动]    haptic() / setHaptics()：只派意图，不替 dami 决定
   [JS-开场]    playBoot() / finishBoot() / setBoot*() / DEFAULT_BOOT_STEPS
   [JS-开合]    open() / close() / restart()
   [JS-绑定]    bind() / unbind()（幂等，重复 init 不叠加监听）：
                点击 / 边缘内滑 / 面板左滑 / 遮罩 / 滑块 / Esc
   [JS-API]     const api = {...}：所有对外方法，按功能分组加注释
   [JS-桥]      postMessage 分发 + URL 预览参数
   ============================================================================ */

/* ===== 集中常量 =====
   把协议名、几何锚点、手势阈值、时间间隔收在一处，避免同类数字散落在各函数里
   各改各的。CSS 变量仍在 #qsRoot 上；这里只放 JS 需要参与计算 / 比较的值。
   ★ 若改手柄几何（热区 top / 尺寸），必须同步更新 HANDLE_CENTER_X / _Y，
     并核对 CSS 的 --qs-edge-gap / .qs-spark 定位与【方向镜像】块。 */
const CONST={
  EVT_PREFIX:'qiyu-sidebar:',        // document 自定义事件前缀（emit / on 共用）
  MSG_TYPE:'qiyu-sidebar',           // 宿主 → 组件 postMessage
  MSG_EVENT:'qiyu-sidebar-event',    // 组件 → 父页 postMessage
  STORE_SIDE:'qiyu-sidebar-side-v1',   // 方向存档
  STORE_HINT:'qiyu-sidebar-hint-v1',   // 首次提示牌「已提醒」标记
  STORE_PREFS:'qiyu-sidebar-prefs-v1', // 面板偏好存档（模式 / 全部开关 / 滑块）
  HANDLE_CENTER_X:14,                // 手柄视觉中心距贴边侧（与 .qs-spark left/right:11 配套）
  HANDLE_CENTER_Y:112,               // 热区 top + 62 + 50，光点落点与提示牌共用
  GESTURE_MOVE:8,                    // 判定「已开始拖动」的最小位移
  GESTURE_PREVENT:10,                // 水平拖动超过此值才 preventDefault，避免吃掉轻触
  GESTURE_VERTICAL_MAX:36,           // 竖直主导手势放弃、交还滚动
  GESTURE_OPEN:26,                   // 边缘内滑呼出阈值
  GESTURE_CLOSE:48,                  // 面板滑动收起阈值
  CLICK_GUARD_MS:450,                // 边缘手势后吃掉尾随 click 的窗口
  SWIPE_CLICK_GUARD_MS:400,          // 面板滑动后吃掉尾随 click 的窗口
  HAPTIC_MIN_GAP:120,                // 震动意图最小间隔，防连震
  TITLE_MIN_PX:7                     // 长标题等比缩字号的下限（再小就有省略号兜底）
};
const STORE_SIDE=CONST.STORE_SIDE,STORE_HINT=CONST.STORE_HINT,STORE_PREFS=CONST.STORE_PREFS;

/* ===== 图标 ===== */
const ICONS={
  wave:'<path d=\"M6 24h6l3-9 6 18 4-13 3 4h14"/>',
  sparkle:'<path d=\"M24 6l3 9 9 3-9 3-3 9-3-9-9-3 9-3 3-9ZM38 30l1.5 4.5L44 36l-4.5 1.5L38 42l-1.5-4.5L32 36l4.5-1.5L38 30Z"/>',
  touch:'<path d=\"M16 28V14a4 4 0 0 1 8 0v10"/><path d=\"M24 24v-4a4 4 0 0 1 8 0v6"/><path d=\"M32 26v-2a4 4 0 0 1 8 0v10c0 6-4 10-10 10h-6c-5 0-8-3-10-7l-4-8a4 4 0 0 1 7-4l3 5"/>',
  vibrate:'<path d=\"M18 8v32M30 8v32M8 18v12M40 18v12M12 14l-4 4M36 30l4 4"/>',
  battery:'<rect x=\"8" y=\"15" width=\"30" height=\"18" rx=\"4"/><path d=\"M40 21v6"/><path d=\"M14 20l8 4-8 4V20Z" fill=\"currentColor" stroke=\"none"/>',
  snow:'<path d=\"M24 5v38M8 14l32 20M40 14L8 34M18 9l6 5 6-5M18 39l6-5 6 5"/>',
  moon:'<path d=\"M34 30A14 14 0 0 1 18 14a14 14 0 1 0 16 16Z"/>',
  shield:'<path d=\"M24 6l14 5v10c0 10-6 17-14 21-8-4-14-11-14-21V11l14-5Z"/><path d=\"M18 24l5 5 8-10"/>',
  switchSide:'<path d=\"M7 24h34"/><path d=\"M14 17l-7 7 7 7"/><path d=\"M34 17l7 7-7 7"/>',
  navGuard:'<path d=\"M24 6l14 5v10c0 10-6 17-14 21-8-4-14-11-14-21V11l14-5Z"/><path d=\"M8 40h32"/>',
  navHide:'<path d=\"M6 24s7-9 18-9 18 9 18 9-7 9-18 9S6 24 6 24Z"/><path d=\"M24 19v10"/><path d=\"M8 40L40 8"/>'
};
const svg=inner=>'<svg viewBox=\"0 0 48 48" fill=\"none" stroke=\"currentColor" stroke-width=\"3" stroke-linecap=\"round" stroke-linejoin=\"round">'+inner+'</svg>';

/* ===== 数据（改这里即可定制侧边栏内容） ===== */
/* 模式只保留名称与 UI 选中态：不内置任何帧率 / 延迟 / 温度描述，
   避免宿主还没上报时面板先显示一串像模像样的假读数。 */
const MODES=[{name:'低功耗'},{name:'均衡'},{name:'电竞'},{name:'极限'}];
const PERF=[
  {id:'superframe',name:'超帧画质',desc:'插帧 + 超分', icon:ICONS.sparkle, on:true},
  {id:'touch',     name:'灵犀触控',desc:'低延迟跟手',  icon:ICONS.touch,   on:true},
  {id:'vibration', name:'4D 振感', desc:'技能震动反馈',icon:ICONS.vibrate, on:true}
];
const SYS=[
  /* 导航条两设置置顶：全局同步（同源存档 qiyu-sidebar-prefs-v1），
     不由每个游戏各存一份——玩家的手势肌肉记忆不该跨游戏变。 */
  {id:'navGuard', name:'导航条防误触',desc:'热区仅导航条',icon:ICONS.navGuard,on:true},
  {id:'navHide',  name:'隐藏导航条',  desc:'上滑短暂显示',icon:ICONS.navHide, on:false},
  {id:'darkMode', name:'深色外观',  desc:'组件深色主题',icon:ICONS.moon,   on:true},
  {id:'glass',    name:'沉浸光感',  desc:'玻璃卡面',    icon:ICONS.sparkle,on:true},
  {id:'antiTouch',name:'边缘防误触',desc:'屏蔽误滑',    icon:ICONS.shield, on:true},
  /* 启动卡片两种样式全局同步：开=底部弹出（样式二），关=原版侧边卡（样式一） */
  {id:'bootStyle',name:'底部启动卡',desc:'关闭回原版侧边',icon:ICONS.sparkle,on:true},
  /* 动作卡：点一次把手柄换到另一侧（替换原「全屏手势」）。
     action:true 的项不是开关——不进 ALL_TOGGLES，不派 toggle-change，
     不参与 resetAll，卡面显示当前所在侧。 */
  {id:'sideSwitch',name:'手柄换边',desc:'当前在左侧',icon:ICONS.switchSide,action:true}
];
/* 顺序：亮度 → 音量 → 触控；振感已删除。单列展示，不再两列并排。
   ★ 三个滑块出厂默认统一 70%，只在这一处定义：SLIDERS 初值、render() 的
     value/--val、resetAll() 的「恢复默认」全引用它，别再另写一份 defaults 对象。
     有偏好存档时恢复玩家自己的值（不强制 70），存档清空后才回到 70。 */
const SLIDER_DEFAULT=70;
const SLIDERS=[
  {id:'brightness',label:'亮度',val:SLIDER_DEFAULT},
  {id:'volume',    label:'音量',val:SLIDER_DEFAULT},
  {id:'touchLevel',label:'触控',val:SLIDER_DEFAULT}
];
const ALL_TOGGLES=[...PERF,...SYS.filter(t=>!t.action)];

/* ===== 裸游戏页：只注入导航条（状态栏按沉浸游戏口径不画） =====
   命中 GAME_SHELL_PAGES 且自身没有导航条时补一条正式规范 .nav-bar；
   宿主对沉浸游戏隐藏自己的状态栏，子页也不自建状态栏（禁自写骨架 UI）。 */
(function(){
  var GAME_SHELL_PAGES=['underrun.html'];
  var path='';try{path=decodeURIComponent(location.pathname+location.search)}catch(e){path=location.href}
  if(!GAME_SHELL_PAGES.some(function(n){return path.indexOf(n)>=0}))return;
  if(document.querySelector('.nav-bar,[class*=nav-bar]'))return;
  try{
    var st=document.createElement('style');st.id='qiGameShellStyle';
    st.textContent=
      '.nav-bar{position:absolute;bottom:8px;left:50%;transform:translateX(-50%);'+
        'height:4px;border-radius:2px;background:rgba(255,255,255,.82);z-index:10000;cursor:pointer;'+
        'opacity:.75;-webkit-tap-highlight-color:transparent}'+
      /* 命中区只在导航条本体宽度内纵向扩展，不向左右放大（防误触口径不变） */
      '#qiGameNavBar{height:22px;background:transparent;opacity:1;touch-action:none}'+
      /* 默认半透明；点第一下无动画直接变实（qi-nb-armed），再点一下才弹二次询问。
         不挂任何 transition / 放大回弹：两次快速连点也能完整走完两段。 */
      '#qiGameNavBar::after{content:"";position:absolute;left:0;right:0;bottom:0;height:4px;'+
        'border-radius:2px;background:rgba(255,255,255,.32)}'+
      '#qiGameNavBar.qi-nb-armed::after{background:#fff;box-shadow:0 0 10px rgba(255,255,255,.55)}'+
      '#qiGameNavBar{opacity:.86}'+
      /* 沉浸游戏：禁止网页长按选择文字 / 长按菜单 /  tapped 高亮 */
      'html,body{-webkit-user-select:none!important;user-select:none!important;'+
        '-webkit-touch-callout:none!important;-webkit-tap-highlight-color:transparent!important}';
    (document.head||document.documentElement).appendChild(st);
    var nb=document.createElement('div');nb.className='nav-bar';nb.id='qiGameNavBar';
    document.body.appendChild(nb);
    document.addEventListener('contextmenu',function(e){e.preventDefault()},false);
    document.addEventListener('selectstart',function(e){e.preventDefault()},false);
    /* 两段式：第一下把半透明条点亮成实色并给反馈，第二下才上报二次询问。
       壳内 touch 监听常 preventDefault 掉合成 click，且 pointerdown 不会被 300ms 延迟吞。
       400ms 节流防连点把两段一次走完；2.4s 无操作自动回落到半透明。 */
    var _touchSeen=0,_lastTap=0,_armT=0,_quietUntil=0;
    function disarm(){clearTimeout(_armT);nb.classList.remove('qi-nb-armed')}
    /* 单次物理点击只算一次：touchstart 先记时间戳，紧随其后的 pointerdown 直接忽略；
       不用 400ms 大节流，所以 100~200ms 的快速连点能依次走完「点亮 → 弹框」。 */
    function handleTap(){
      var t=Date.now();if(t-_lastTap<60||t<_quietUntil)return;_lastTap=t;
      /* 弹框已开：再点导航条直接收起，不上报二次询问；
         收起后短暂静默，保证「快速连点 2 次关闭弹框」不会顺手把条点亮。 */
      if(window.QiGameDialog&&window.QiGameDialog.visible&&window.QiGameDialog.visible()){
        disarm();window.QiGameDialog.close();_quietUntil=Date.now()+260;return;
      }
      if(document.documentElement.classList.contains('qi-nav-awake')){
        disarm();try{window.parent.postMessage({qiSub:'nav-ask'},'*')}catch(er){}return;
      }
      if(!nb.classList.contains('qi-nb-armed')){
        nb.classList.add('qi-nb-armed');clearTimeout(_armT);
        _armT=setTimeout(disarm,2400);return;
      }
      disarm();
      try{window.parent.postMessage({qiSub:'nav-ask'},'*')}catch(er){}
    }
    function onTouch(e){e.stopPropagation();if(e.preventDefault)e.preventDefault();
      _touchSeen=Date.now();handleTap()}
    function onPointer(e){e.stopPropagation();
      if(_touchSeen&&Date.now()-_touchSeen<350)return;handleTap()}
    /* 触摸与指针各挂一道：某些 WebView 不发 pointer，且 touchstart 必须先于
       document 的转发监听拦下，否则宿主把它当导航条 tap 直接返回桌面。 */
    nb.addEventListener('touchstart',onTouch,{passive:false});
    nb.addEventListener('pointerdown',onPointer);
    nb.addEventListener('click',function(e){e.stopPropagation()});
  }catch(e){}
})();
/* ===== 游戏专用弹框（懒挂载，不进宿主） =====
   系统玻璃弹框在纯黑游戏画面上文字对比不足 → 这里用不透明深色卡 + 琥珀铜主按钮，
   不依赖 backdrop-filter / --qi-ink / .screen.qi-dark，iframe 内 z 最高，永远看得清。 */
(function(){
  var OV=null,STYLE=null,VISIBLE=false,SAVED_PAUSE=false,FROM='';
  function style(){
    if(STYLE)return;STYLE=document.createElement('style');STYLE.id='qiGameDialogStyle';
    STYLE.textContent=
      '#qiGameDialogOv{position:fixed;inset:0;z-index:2147483000;display:flex;align-items:center;'+
        'justify-content:center;background:rgba(0,0,0,.62);font-family:system-ui,-apple-system,"PingFang SC",sans-serif}'+
      '#qiGameDialogCard{width:min(300px,calc(100% - 48px));padding:22px 20px 18px;border-radius:20px;'+
        'background:#16171c;border:1px solid rgba(255,255,255,.16);'+
        'box-shadow:0 18px 50px rgba(0,0,0,.6),inset 0 1px 0 rgba(255,255,255,.08);'+
        'color:#fff;text-align:center;transform:scale(.94);opacity:0;'+
        'transition:transform .24s cubic-bezier(.22,.9,.26,1),opacity .2s ease}'+
      '#qiGameDialogOv.qi-on #qiGameDialogCard{transform:scale(1);opacity:1}'+
      '#qiGameDialogTitle{font-size:16px;font-weight:600;letter-spacing:.3px}'+
      '#qiGameDialogBody{font-size:12.5px;opacity:.66;margin-top:8px;line-height:1.6}'+
      '#qiGameDialogBtns{display:flex;gap:10px;margin-top:20px}'+
      '#qiGameDialogBtns button{flex:1;padding:11px 0;border-radius:11px;font-size:14px;'+
        'cursor:pointer;border:1px solid rgba(255,255,255,.18);background:rgba(255,255,255,.07);color:#fff}'+
      '#qiGameDialogOk{border-color:rgba(214,160,72,.7)!important;'+
        'background:linear-gradient(135deg,#c9973f,#8c6420)!important;color:#fff!important;font-weight:600}';
    (document.head||document.documentElement).appendChild(STYLE);
  }
  function close(){
    if(!OV)return;OV.classList.remove('qi-on');VISIBLE=false;
    setTimeout(function(){if(!VISIBLE&&OV&&OV.parentNode)OV.parentNode.removeChild(OV);OV=null},260);
    window.__qiPauseLoop=false;   /* 取消=继续玩；iframe 若已隐藏，宿主 hide() 会再发 pause 置回 true */
    try{window.parent.postMessage({qiSub:'game-dialog-cancel'},'*')}catch(e){}
  }
  function confirm(){
    if(!OV)return;OV.classList.remove('qi-on');VISIBLE=false;
    setTimeout(function(){if(OV&&OV.parentNode)OV.parentNode.removeChild(OV);OV=null},260);
    window.__qiPauseLoop=false;   /* 宿主 hide() 会再发一次 pause，幂等 */
    try{window.parent.postMessage({qiSub:'game-dialog-confirm',from:FROM},'*')}catch(e){}
  }
  function show(m){
    FROM=m.from||'';   /* game-center=游戏中心退出游戏（关后台）；空/其它=导航条（保留后台） */
    style();if(OV&&OV.parentNode)OV.parentNode.removeChild(OV);
    OV=document.createElement('div');OV.id='qiGameDialogOv';OV.setAttribute('role','dialog');
    OV.innerHTML='<div id=\"qiGameDialogCard">'+
      '<div id=\"qiGameDialogTitle"></div><div id=\"qiGameDialogBody"></div>'+
      '<div id=\"qiGameDialogBtns"><button id=\"qiGameDialogCancel">继续游戏</button>'+
      '<button id=\"qiGameDialogOk">返回桌面</button></div></div>';
    OV.querySelector('#qiGameDialogTitle').textContent=m.title||'返回桌面？';
    OV.querySelector('#qiGameDialogBody').textContent=m.body||'当前游戏进度可能丢失';
    OV.querySelector('#qiGameDialogCancel').textContent=m.cancel||'继续游戏';
    OV.querySelector('#qiGameDialogOk').textContent=m.confirm||'返回桌面';
    (window.QiLandHost?window.QiLandHost():document.body||document.documentElement).appendChild(OV);
    OV.querySelector('#qiGameDialogCancel').addEventListener('click',function(e){e.stopPropagation();close()});
    OV.querySelector('#qiGameDialogOk').addEventListener('click',function(e){e.stopPropagation();confirm()});
    OV.addEventListener('click',function(e){if(e.target===OV)close()});
    SAVED_PAUSE=!!window.__qiPauseLoop;window.__qiPauseLoop=true;
    void OV.offsetWidth;VISIBLE=true;OV.classList.add('qi-on');
  }
  window.addEventListener('message',function(e){
    var m=e.data||{};if(!m.qiSub)return;
    if(m.qiSub==='game-dialog'){show(m);return}
    if(m.qiSub==='pause'&&VISIBLE){   /* 回桌面/切后台不残留弹框 */
      if(OV&&OV.parentNode)OV.parentNode.removeChild(OV);OV=null;VISIBLE=false;
      if(!SAVED_PAUSE)window.__qiPauseLoop=false;
    }
  },false);
  window.QiGameDialog={show:show,close:close,visible:function(){return VISIBLE}};
})();
/* ===== 强制横屏坐标桥 =====
   旋转改由宿主直接转 iframe 元素（dam i.html 的 qiLandFrame）：iframe 文档视口
   天然变成逻辑横屏，游戏 / 助手 / 导航条 / 弹框都在同一旋转系里，DOM 命中测试
   由浏览器逆变换完成，游戏内触控无需改动。
   转发给宿主 QI_FRAME_NAV 的坐标保持 iframe 逻辑坐标（不换算成屏幕坐标），
   宿主 rects() 在 qi-land-active 时改用同尺寸的逻辑矩形判定热区与手势方向，
   于是上滑 dy、长按、点击热区全部沿用原有语义，两端自洽、无需改方向判定。 */
(function(){
  function rotated(){
    try{var fe=window.frameElement;return !!(fe&&fe.classList&&fe.classList.contains('qi-land-frame'))}catch(e){return false}
  }
  window.QiLandToHost=function(x,y){return [x,y]};   /* 逻辑坐标直传，宿主按逻辑矩形判定 */
  window.QiLandRotated=rotated;
  function mark(){try{document.documentElement.classList.toggle('qi-land-rotated',rotated());
    if(window.QiBootStyleSync)window.QiBootStyleSync()}catch(e){}}
  window.addEventListener('resize',mark);window.addEventListener('orientationchange',mark);
  /* 宿主旋转切换时 iframe 尺寸可能不变、收不到 resize：由 qiLandRefresh 广播 */
  window.addEventListener('message',function(e){
    var m=e.data||{};if(m.qiSub==='land-state'){
      try{document.documentElement.classList.toggle('qi-land-rotated',!!m.rotated);
       if(window.QiBootStyleSync)window.QiBootStyleSync()}catch(er){}
    }
  },false);
  mark();
})();
/* ===== 挂起协议（共性归垫片）：宿主 hide/show 时停音频与 rAF ===== */
(function(){
  window.addEventListener('message',function(e){
    var m=e.data||{};
    if(m.qiSub==='pause'||m.qiSub==='resume'){
      var p=m.qiSub==='pause';window.__qiPauseLoop=p;
      try{var a=window.audio_ctx||window.AudioContext&&null;
        if(a&&a.state){if(p){if(a.suspend)a.suspend()}else if(a.resume)a.resume()}}catch(er){}
      try{document.dispatchEvent(new CustomEvent('qi'+(p?'pause':'resume')))}catch(er){}
    }
  },false);
})();
/* ===== 导航条自适应 / 隐藏态（共享垫片注入） =====
   横屏写死 120px 会显得极短：改成百分比随 .screen 宽度伸缩，竖横屏同一套规则。
   隐藏态由宿主统一指挥，子页只认 html 上的两个类，不自带逻辑。 */
(function(){
  try{
    var s=document.createElement('style');s.id='qiNavBarAdapt';
    s.textContent=
      /* 原 :active{width:auto} 让空 div 收缩到 0 宽：指针瞬间离开 → :active 失效 →
         宽度回弹，配合 width transition 反复抖动，既不灵敏又「一闪一闪」。
         按压反馈只改 ::after 的 opacity/scaleY，命中几何全程不动。 */
      '.nav-bar{width:clamp(120px,26%,220px)!important;transition:opacity .28s ease,transform .28s ease!important}'+
      /* :active 不改任何命中几何，也改 opacity 过渡，避免按下/松开反复淡变 */
      'html.qi-nav-hidden .nav-bar{opacity:0!important;transform:translateX(-50%) translateY(12px)!important;pointer-events:none!important}'+
      'html.qi-nav-hidden .nav-bar,html.qi-nav-peek .nav-bar{transition:opacity .28s ease,transform .28s ease!important}'+
      /* iframe 被宿主旋转 90° 时，浏览器按屏幕方向判定 touch-action / 滚动轴，
         与 iframe 内逻辑坐标方向不一致：qs-edge 的 pan-y 会把「逻辑横向内滑」
         （屏幕纵向）当滚动接管，随即发 pointercancel，手势链整个断掉。
         旋转态改由模板 pointer 链独占：手柄与面板都不让浏览器接管。 */
      'html.qi-land-rotated .qs-edge,html.qi-land-rotated .qs-panel{touch-action:none!important}'+
      /* 面板内容滚动轴也要换算：逻辑 y（屏幕水平）才是滚动方向，
         pan-y 会让浏览器把屏幕纵向滑动（逻辑 dx、正是关闭手势）当滚动接管。 */
      'html.qi-land-rotated .qs-body{touch-action:pan-x!important}'+
      'html.qi-nav-peek .nav-bar{opacity:1!important;transform:translateX(-50%) translateY(0)!important;pointer-events:auto!important}'+
      /* 隐藏态点原区域唤醒的是「实」导航条：半透明样式像被整个藏起来一样 */
      'html.qi-nav-hidden.qi-nav-awake .nav-bar{opacity:1!important;transform:translateX(-50%) translateY(0)!important;pointer-events:auto!important}'+
      'html.qi-nav-hidden.qi-nav-awake #qiGameNavBar::after{background:#fff!important;box-shadow:0 0 10px rgba(255,255,255,.55)}';
    (document.head||document.documentElement).appendChild(s);
  }catch(e){}
})();
/* ===== 元素与状态 ===== */
const root=document.getElementById('qsRoot');
const $ =id=>document.getElementById(id);
const els={
  edge:$('qsEdge'),scrim:$('qsScrim'),spark:$('qsSpark'),panel:$('qsPanel'),close:$('qsClose'),replay:$('qsReplay'),
  hint:$('qsHint'),hintX:$('qsHintX'),brandSub:$('qsBrandSub'),
  seg:$('qsModeSeg'),perf:$('qsPerfGrid'),sys:$('qsSysGrid'),
  sliders:$('qsSliderList'),body:$('qsBody'),
  boot:$('qsBoot'),bootBar:$('qsBootBar'),bootStatus:$('qsBootStatus'),
  bootPercent:$('qsBootPercent'),bootChecks:[...document.querySelectorAll('#qsBootChecks span')],
  bootPowered:$('qsBootPowered'),bootTitle:$('qsBootTitle'),bootSub:$('qsBootSub'),
  bootFeat1:$('qsBootFeat1'),bootFeat2:$('qsBootFeat2'),bootWord:document.querySelector('.qs-boot-word')
};
let cfg={},isOpen=false,currentMode=2,listeners=[];
/* 点击与边缘内滑共用 #qsEdge 一个热区：任何明显拖动都抑制浏览器尾随的 click，
   避免竖直滑动交还宿主时反而把侧边栏打开、或内滑刚展开又被 click 关掉。 */
let bootTimers=[],bootPlaying=false,bootDone=false,pendingOpen=false,gestureTrack=null,gestureMovedAt=0;
let edgeIdleTimer=null,sparkTimer=null;
/* 震动反馈：是否真的震动完全由 dami（宿主）的开关决定，模板默认不擅自震动。
   hapticsOn 由 setHaptics() / init({haptics}) 同步；无论开关状态如何，动画节点
   都会派 haptic 事件，宿主也可只监听事件、用自己的原生震动通道接管。 */
let hapticsOn=false,lastHapticAt=0;
/* 面板「从右往左滑」关闭：与边缘内滑呼出互不干扰；.qs-slider 整行排除在外。 */
let panelSwipe=null,swipeMovedAt=0,prefsEmitTimer=null;

/* ===== 本地存档（方向 / 首次提示牌 / 面板偏好） =====
   三个 key 都只存极小的字符串值；localStorage 在 file://、隐私模式、某些
   WebView 里会抛异常，全部 try/catch 静默降级为「本次会话内有效」。
   宿主若自己管存档，可传 persistSide:false / persistPrefs:false / hint:false，
   或直接 init({side})。方向优先级：显式 init({side}) / ?side= > 存档 > 默认 left。 */
function readStore(k){try{return window.localStorage.getItem(k);}catch(e){return null;}}
function writeStore(k,v){try{window.localStorage.setItem(k,v);return true;}catch(e){return false;}}
function clearStore(k){try{window.localStorage.removeItem(k);}catch(e){}}
let hintDismissed=false;   // 本次会话内是否已关闭提示牌（存档不可用时也能生效）

/* ===== 面板偏好存档 =====
   覆盖「性能模式 + ALL_TOGGLES 全部开关 + 三个滑块」，都是玩家在面板里
   亲手改过的控件；下次进入自动恢复，不会一刷新就回到默认值。
   ★ 只在「用户交互」时写盘：applyToggle / applyMode 非 silent、滑块 input。
     宿主的 setToggle / setSlider / setMode 是数据注入（silent），绝不写盘，
     也不会被存档覆盖——注入发生在 restore 之后，宿主永远说了算。
   ★ 恢复时先静默改 UI（不派 toggle-change / mode-change / slider-change，
     否则宿主会误判成玩家刚操作了一次），再单独派 prefs-restore 让宿主
     把已保存的设置应用到游戏；也可用 getPrefs() 启动后主动查一次。 */
function prefsSnapshot(){
  const toggles={},sliders={};
  ALL_TOGGLES.forEach(t=>toggles[t.id]=!!t.on);
  SLIDERS.forEach(s=>sliders[s.id]=s.val);
  return {mode:currentMode,toggles:toggles,sliders:sliders};
}
function savePrefs(){
  if(cfg.persistPrefs===false)return;
  writeStore(STORE_PREFS,JSON.stringify(prefsSnapshot()));
}
function readPrefs(){
  if(cfg.persistPrefs===false)return null;
  try{const o=JSON.parse(readStore(STORE_PREFS));return o&&typeof o==='object'?o:null;}
  catch(e){return null;}
}
function restorePrefs(){
  const p=readPrefs();if(!p)return;
  if(Number.isInteger(p.mode)&&p.mode>=0&&p.mode<MODES.length)applyMode(p.mode,true);
  const tg=p.toggles&&typeof p.toggles==='object'?p.toggles:null;
  if(tg)ALL_TOGGLES.forEach(t=>{
    if(Object.prototype.hasOwnProperty.call(tg,t.id))applyToggle(t.id,!!tg[t.id],true);
  });
  const sl=p.sliders&&typeof p.sliders==='object'?p.sliders:null;
  if(sl)SLIDERS.forEach(s=>{
    if(typeof sl[s.id]==='number'&&isFinite(sl[s.id]))applySlider(s.id,sl[s.id],true);
  });
  /* 延后一拍再通知：宿主通常在模板 script 之后才 on() 注册监听，
     同步 emit 会被错过；宿主也可直接调 getPrefs() 兜底。 */
  const snap=prefsSnapshot();
  clearTimeout(prefsEmitTimer);
  prefsEmitTimer=setTimeout(()=>emit('prefs-restore',snap),0);
}
function clearPrefs(){clearStore(STORE_PREFS);emit('prefs-clear',{});return api;}

/* 判定横 / 竖屏：默认按视口「宽高比」（宽 ≤ 高即竖屏）。
   这就是「按手机宽度检测」的更优写法：不依赖设备 orientation 元数据，
   也不会把窄横屏 568×320、宽竖屏平板、分屏窗口判错；
   iframe / WebView 里取的就是游戏画面尺寸，resize 会重新判定。
   若显式传 layoutBreakpoint，则退回按宽度阈值判定（兼容旧接法）。
   结果写在 #qsRoot[data-layout] 上，CSS 只认这一个标记，不会打架。 */
function applyLayout(){
  const bp=cfg.layoutBreakpoint?Math.max(1,+cfg.layoutBreakpoint):0;
  const portrait=bp?window.innerWidth<bp:window.innerWidth<=window.innerHeight;
  root.dataset.layout=portrait?'portrait':'landscape';
  syncOrigin();
  return root.dataset.layout;
}
/* resize 会高频连发，而 applyLayout → syncOrigin → fitBootTitle 每次都强制重排。
   用 rAF 合并成一帧一次；返回值仍给立即调用方（init / setLayoutBreakpoint）。 */
let layoutRAF=0;
function onResize(){
  if(layoutRAF)return;
  layoutRAF=requestAnimationFrame(()=>{layoutRAF=0;applyLayout();});
}

/* 计算「从手柄缩放」的 transform-origin，写成 px 内联变量。
   用 offsetLeft/offsetTop（布局值，不受 transform 影响）测量面板；
   手柄视觉中心 = 热区 top + 62 + 50 = +112，x = 左 14 / 右侧 容器宽-14。
   这样横屏 / 竖屏上移后 / 左右镜像 / resize 都自动对准同一个手柄点，
   不写死任何卡片尺寸。 */
function syncOrigin(){
  if(!els.panel||!els.edge)return;
  void root.offsetWidth;                  // 强制重排：布局刚切换时也能读到最新值
  const px=els.panel.offsetLeft,py=els.panel.offsetTop;
  const right=root.dataset.side==='right';
  const ex=right?(root.clientWidth-CONST.HANDLE_CENTER_X):CONST.HANDLE_CENTER_X;
  const ey=els.edge.offsetTop+CONST.HANDLE_CENTER_Y;
  root.style.setProperty('--qs-origin-x',(ex-px)+'px');
  root.style.setProperty('--qs-origin-y',(ey-py)+'px');
  fitBootTitle();   // 横竖屏切换会改 k，长文案要重新按可用宽度缩字号
}

/* ============================================================================
   【方向 / 手柄位置的唯一入口】
   ----------------------------------------------------------------------------
   所有「换边」都必须走 applySide()：它同时做三件事
     1) 写 data-side —— CSS 里整套方向镜像（手柄 / 卡片 / 面板 / 所有 R 版动画）
        由这一个标记驱动，不散落在 JS 里；
     2) syncOrigin() —— 重算面板开合缩放原点，让它继续精确落在新的手柄中心；
     3) 派 side-change —— 宿主可同步自己的 HUD / 音效 / 震动方向。
   不要在别处直接写 root.dataset.side，否则会漏掉第 2、3 步。

   手柄高度同理：只改 --qs-edge-top 一个变量即可，因为
   手柄热区 / 开场卡片 top / 收束光点 top / 竖屏面板 top / 缩放原点
   全都是从它派生的；改完调一次 syncOrigin() 即可全部跟随。
   ============================================================================ */
function applySide(side,silent){
  const next=(side==='right')?'right':'left';
  const changed=root.dataset.side!==next;
  root.dataset.side=next;
  syncOrigin();
  /* 运行时换边：若开场正在播放，CSS 会切换整套 R 版关键帧。直接改标记会让
     已跑到一半的动画重新起跳，所以这里直接重播一次开场——进度归零，但方向
     从第一帧起就是新的一侧，不会出现「卡片从左边弹一半突然改从右边弹」。
     init 里是 silent 调用，不会触发。 */
  if(changed&&!silent&&bootPlaying)playBoot();
  updateSideCard();
  /* 只在用户主动换边时落盘：init 的 silent 调用只是恢复存档，不重复写入 */
  if(changed&&!silent&&cfg.persistSide!==false)writeStore(STORE_SIDE,next);
  maybeShowHint();
  if(changed&&!silent)emit('side-change',{side:next,handleSide:next});
  return api;
}
/* 动作卡卡面跟随方向：副文案显示当前侧，title 显示将换到哪一侧 */
function updateSideCard(){
  const card=els.sys?els.sys.querySelector('.qs-action[data-action=\"sideSwitch"]'):null;
  if(!card)return;
  const right=root.dataset.side==='right',to=right?'左侧':'右侧';
  const sm=card.querySelector('small');if(sm)sm.textContent='当前在'+(right?'右':'左')+'侧';
  card.setAttribute('title','把手柄切换到'+to);
  card.setAttribute('aria-label','把手柄切换到'+to+'，当前在'+(right?'右':'左')+'侧');
}
function toggleSide(){
  return applySide(root.dataset.side==='right'?'left':'right');
}
function setEdgeTop(v,silent){
  if(v==null||v==='')return api;
  const s=String(v).trim();
  // 纯数字按百分比处理（?edgeTop=20 等价于 20%），也接受 '20%' / '120px'
  root.style.setProperty('--qs-edge-top',/^-?\d+(\.\d+)?$/.test(s)?(s+'%'):s);
  syncOrigin();
  fitBootTitle();
  if(!silent)emit('handle-position',{edgeTop:s,side:root.dataset.side});
  return api;
}

/* 收束光点：同一个小动画复用在「开场卡片退场」与「关闭侧边栏」两处。
   移除 .play → 强制重排 → 重新加上，保证连续触发时每次都从头播放。 */
function playSpark(fromBootCard){
  if(!els.spark)return;
  els.spark.classList.remove('play','qs-spark-boot');
  void els.spark.offsetWidth;
  if(fromBootCard)els.spark.classList.add('qs-spark-boot');
  els.spark.classList.add('play');
  clearTimeout(sparkTimer);
  sparkTimer=setTimeout(()=>els.spark.classList.remove('play','qs-spark-boot'),620);
  emit('spark',{});
  haptic('spark');           // 光点飞回手柄那一帧（关闭面板 / 开场退场共用）
}

/* ===== 首次提示牌 =====
   显示条件：没被 × 关闭过（存档或会话内标记）、手柄已接棒待命、开场不在播、
   面板未展开、cfg.hint !== false。位置由 CSS 用 --qs-edge-top 与 data-side
   锚定到手柄，换边 / 改手柄高度都不用动 JS。
   · 面板展开或开场播放时 CSS 临时让位，不算关闭，之后仍会再出现；
   · 只有点 × / dismissHint() 才写「已提醒」，下次进入不再显示。 */
function maybeShowHint(){
  if(!els.hint)return;
  const show=(cfg.hint!==false)&&!hintDismissed
    &&root.classList.contains('is-ready')&&!bootPlaying&&!isOpen;
  const prev=root.dataset.hint;
  root.dataset.hint=show?'on':'off';
  if(show&&prev!=='on')emit('hint-show',{side:root.dataset.side});
}
function dismissHint(){
  hintDismissed=true;
  writeStore(STORE_HINT,'off');      // 存档失败时 hintDismissed 仍保证本次会话不再提醒
  root.dataset.hint='off';
  emit('hint-dismiss',{});
  return api;
}
function showHint(){                 // 调试 / 宿主强制本次会话显示，不改存档
  hintDismissed=false;maybeShowHint();return api;
}
function resetHint(){                // 清除「已提醒」标记，便于重新做首次引导
  clearStore(STORE_HINT);hintDismissed=false;maybeShowHint();
  emit('hint-reset',{});return api;
}
function clearSavedSide(){clearStore(STORE_SIDE);emit('side-saved-clear',{});return api;}

/* ===== 手柄双形态 / 闲置降级 =====
   wakeEdge()：回到经典手柄（滑入动画），并从当前时刻重新计闲置；
   quietEdge()：停表但不改形态（面板展开、开场播放期间不降级）；
   计时到点且仍待命 → 切到静态蓝线框。 */
function scheduleEdgeIdle(){
  clearTimeout(edgeIdleTimer);
  edgeIdleTimer=setTimeout(()=>{
    if(!isOpen&&!bootPlaying&&root.classList.contains('is-ready')){
      root.dataset.edge='idle';emit('edge-state',{state:'idle'});
    }
  },Math.max(600,cfg.edgeIdleMs||3000));
}
function wakeEdge(){
  clearTimeout(edgeIdleTimer);
  root.dataset.edge='active';
  emit('edge-state',{state:'active'});
  scheduleEdgeIdle();
}
function quietEdge(){clearTimeout(edgeIdleTimer);edgeIdleTimer=null;}

/* ===== 工具 ===== */
function emit(name,detail){
  root.dispatchEvent(new CustomEvent(CONST.EVT_PREFIX+name,{detail:detail}));
  try{
    if(window.parent!==window)window.parent.postMessage({type:CONST.MSG_EVENT,name:name,detail:detail},'*');
  }catch(e){}
}

/* ===== 震动反馈（dami 开关托管） =====
   模板只在动画关键节点发出「震动意图」，绝不自己决定要不要震：
     · 始终派 haptic{key,intensity,label}，dami 监听后按自己的开关与原生
       震动通道处理（推荐，WebView 里 navigator.vibrate 常被系统禁用）；
     · 只有当 dami 通过 setHaptics(true) 明确开启、且浏览器支持时，模板才
       顺手调一次 navigator.vibrate 做预览级反馈。
   默认 hapticsOn=false：没接到 dami 授权就完全静默。最小间隔 120ms 防连震。 */
const HAPTIC_PATTERNS={
  'boot-land':{pattern:12,  label:'开场卡片落定'},
  'boot-step':{pattern:8,   label:'加载阶段推进'},
  'boot-ready':{pattern:[14,40,20],label:'就绪闪光 / 100%'},
  'spark':{pattern:10, label:'收束接棒 / 关闭面板'}
};
function haptic(key){
  const h=HAPTIC_PATTERNS[key]||{pattern:8,label:key};
  const now=Date.now();
  if(now-lastHapticAt<CONST.HAPTIC_MIN_GAP)return;
  lastHapticAt=now;
  emit('haptic',{key:key,intensity:Array.isArray(h.pattern)?h.pattern[0]:h.pattern,
                 pattern:h.pattern,label:h.label});
  if(hapticsOn&&navigator.vibrate){
    try{navigator.vibrate(h.pattern);}catch(e){}
  }
}
function setHaptics(on){hapticsOn=!!on;return api;}

/* 长文案自适应：默认标题换成 DAMI风驰游戏内核plus 后比原来长不少，
   这里按可用宽度自动等比缩字号，保持单行、不裁切、不撑高卡片，
   所以卡片中心对齐手柄的公式仍然成立。setBootText 换任何名字都适用。 */
function fitBootTitle(){
  const t=els.bootTitle,w=els.bootWord;if(!t||!w)return;
  t.style.fontSize='';
  const cs=getComputedStyle(w);
  const avail=w.clientWidth-parseFloat(cs.paddingRight||0)-2;
  const sw=t.scrollWidth;
  if(avail>0&&sw>avail){
    const base=parseFloat(getComputedStyle(t).fontSize)||14;
    t.style.fontSize=Math.max(CONST.TITLE_MIN_PX,base*avail/sw)+'px';
  }
}
function toggleHTML(t){
  return '<div class=\"qs-toggle '+(t.on?'on':'')+'" data-id=\"'+t.id+'" role=\"switch" aria-checked=\"'+t.on+'" title=\"'+t.name+' · '+t.desc+'">'+
    '<span class=\"qs-state"></span>'+
    '<div class=\"qs-toggle-ic">'+svg(t.icon)+'</div>'+
    '<div class=\"qs-toggle-txt"><b>'+t.name+'</b><small>'+t.desc+'</small></div>'+
    '</div>';
}
/* 动作卡：与开关同版式，但没有 on/off 状态点，副文案由 updateSideCard() 更新 */
function actionHTML(t){
  return '<div class=\"qs-toggle qs-action" data-action=\"'+t.id+'" role=\"button" tabindex=\"0" title=\"'+t.name+'">'+
    '<div class=\"qs-toggle-ic">'+svg(t.icon)+'</div>'+
    '<div class=\"qs-toggle-txt"><b>'+t.name+'</b><small>'+t.desc+'</small></div>'+
    '</div>';
}

/* ===== 渲染 ===== */
function render(){
  els.seg.innerHTML=MODES.map((m,i)=>'<button data-i=\"'+i+'" class=\"'+(i===currentMode?'active':'')+'">'+m.name+'</button>').join('');
  els.seg.style.setProperty('--i',currentMode);els.seg.style.setProperty('--n',MODES.length);
  els.perf.innerHTML=PERF.map(toggleHTML).join('');
  els.sys.innerHTML=SYS.map(t=>t.action?actionHTML(t):toggleHTML(t)).join('');
  els.sliders.innerHTML=SLIDERS.map(s=>'<div class=\"qs-slider"><label>'+s.label+'</label>'+
    '<input type=\"range" min=\"0" max=\"100" value=\"'+s.val+'" style=\"--val:'+s.val+'%" data-slider=\"'+s.id+'" aria-label=\"'+s.label+'">'+
    '<output>'+s.val+'%</output></div>').join('');
}

/* ===== 开关 / 模式 / 滑杆 =====
   模板不采集、不展示、也不伪造任何性能数据；真实帧率由宿主自行处理。 */
function applyMode(i,silent){
  if(typeof i==='string'){const k=MODES.findIndex(m=>m.name===i);if(k<0)return;i=k;}
  if(i<0||i>=MODES.length)return;
  currentMode=i;const m=MODES[i];
  els.seg.style.setProperty('--i',i);
  els.seg.querySelectorAll('button').forEach((b,idx)=>b.classList.toggle('active',idx===i));
  if(!silent){emit('mode-change',{index:i,mode:m.name});savePrefs();}
}
function findToggle(id){return ALL_TOGGLES.find(t=>t.id===id);}
function applyToggle(id,on,silent){
  const t=findToggle(id);if(!t)return;
  t.on=on;
  const node=root.querySelector('.qs-toggle[data-id=\"'+id+'"]');
  if(node){node.classList.toggle('on',on);node.setAttribute('aria-checked',String(on));}
  if(id==='darkMode')root.dataset.theme=on?'dark':'light';
  if(id==='glass')root.dataset.glass=on?'on':'off';
  if(id==='bootStyle'){try{window.QiBootStyleSync&&window.QiBootStyleSync()}catch(e){}}
  if(!silent){emit('toggle-change',{id:id,on:on,name:t.name});savePrefs();
    if(id==='navGuard'||id==='navHide')syncNavBarCfg();
  }
}
function syncNavBarCfg(){
  var g=findToggle('navGuard'),h=findToggle('navHide');
  if(window.QiNavBarConfig)window.QiNavBarConfig(!!(g&&g.on),!!(h&&h.on));
  emit('nav-bar-config',{guard:!!(g&&g.on),hide:!!(h&&h.on)});
}
window.QiNavBarSync=syncNavBarCfg;
/* 滑块可调节：用户拖动会派 slider-change；宿主 setSlider() 注入真实值，
   silent=true 时不重复派事件，避免回声。 */
function applySlider(id,val,silent){
  const s=SLIDERS.find(x=>x.id===id);if(!s)return;
  s.val=Math.max(0,Math.min(100,+val));
  const input=root.querySelector('[data-slider=\"'+id+'"]');
  if(input){input.value=s.val;input.style.setProperty('--val',s.val+'%');input.nextElementSibling.textContent=s.val+'%';}
  if(!silent)emit('slider-change',{id:id,value:s.val});
}
function resetAll(){
  currentMode=2;applyMode(2,true);
  ALL_TOGGLES.forEach(t=>{t.on=true;applyToggle(t.id,t.on,true);});
  SLIDERS.forEach(s=>applySlider(s.id,SLIDER_DEFAULT,true));
  root.dataset.theme='dark';root.dataset.glass='on';
  clearStore(STORE_PREFS);   // 恢复出厂 = 不带偏好存档，下次进入用默认值
  emit('reset',{});
}

/* ===== 初始呈现卡片 =====
   时间线按 cfg.bootDuration 等比缩放；步骤与检查项都可由宿主注入，
   所有状态都派发事件，宿主可据此同步音效 / 震动 / 自己的加载进度。 */
const DEFAULT_BOOT_STEPS=[
  {t:0,   p:8,  s:'正在唤醒 DAMI 风驰引擎',  c:0},
  {t:520, p:30, s:'加载电竞性能配置…',       c:1},
  {t:1040,p:54, s:'校准灵犀触控',             c:2},
  {t:1560,p:76, s:'建立双通道网络加速',       c:3},
  {t:2080,p:94, s:'写入 DAMI 震动曲线',       c:4}
];
const BOOT_BASE=2600;                    // 默认步骤序列的基准时长
let activeSteps=DEFAULT_BOOT_STEPS,customSteps=false;
function clearBootTimers(){bootTimers.forEach(clearTimeout);bootTimers=[];}
const BOOT_TEXT_FIELDS={powered:'bootPowered',title:'bootTitle',sub:'bootSub',
                        feat1:'bootFeat1',feat2:'bootFeat2',status:'bootStatus'};
function setBootText(t){
  Object.keys(t||{}).forEach(k=>{
    if(k==='doneText'){cfg.bootDoneText=t[k];return;}
    const el=els[BOOT_TEXT_FIELDS[k]];
    if(el&&t[k]!=null)el.textContent=t[k];
  });
  fitBootTitle();
  return api;
}
/* 注入真实加载阶段：[{t:毫秒, p:百分比, s:'状态文案', c:点亮几个检查项}]
   t 为相对基准时间，整体会按 bootDuration 等比缩放；留空则回退默认序列。 */
function setBootSteps(steps){
  if(!Array.isArray(steps)||!steps.length){activeSteps=DEFAULT_BOOT_STEPS;customSteps=false;return api;}
  activeSteps=steps.map((s,i)=>({
    t:Math.max(0,+s.t||i*400),
    p:Math.max(0,Math.min(100,+s.p||0)),
    s:String(s.s||'加载中…'),
    c:Math.max(0,+s.c||0)
  })).sort((a,b)=>a.t-b.t);
  customSteps=true;
  return api;
}
function setBootChecks(labels){
  if(!Array.isArray(labels)||!labels.length)return api;
  $('qsBootChecks').innerHTML=labels.map(x=>'<span>'+String(x)+'</span>').join('');
  els.bootChecks=[...$('qsBootChecks').querySelectorAll('span')];
  return api;
}
function bootProgress(st){
  els.bootBar.style.width=st.p+'%';els.bootPercent.textContent=st.p+'%';
  els.bootStatus.textContent=st.s;
  els.bootChecks.forEach((c,i)=>c.classList.toggle('on',i<st.c));
  emit('boot-progress',{percent:st.p,status:st.s,lit:Math.min(st.c,els.bootChecks.length)});
  haptic('boot-step');       // 每个加载阶段一次极轻反馈，是否生效由 dami 开关决定
}
function playBoot(){
  clearBootTimers();bootPlaying=true;bootDone=false;pendingOpen=false;
  if(isOpen)close(false);                      // 静默收起，光点由开场退场统一播
  quietEdge();                                // 确保闲置计时器停表
  root.dataset.edge='active';                  // 播完先回到经典手柄，再闲置降级
  root.classList.remove('is-ready');
  els.boot.className='qs-boot';
  els.bootBar.style.width='0%';els.bootPercent.textContent='0%';
  els.bootStatus.textContent=activeSteps[0].s;
  els.bootChecks.forEach(c=>c.classList.remove('on'));
  void els.boot.offsetWidth;                       // 强制重排，保证重播时动画重新触发
  els.boot.classList.add('play');
  emit('boot-start',{});
  bootTimers.push(setTimeout(()=>haptic('boot-land'),140));   // 卡片弹性落定那一帧
  const lastT=Math.max(400,...activeSteps.map(s=>s.t));
  const total=lastT+400;
  const dur=Math.max(1200,cfg.bootDuration||4200);
  const finishAt=customSteps?total:BOOT_BASE;
  const k=dur/finishAt;
  activeSteps.forEach(st=>bootTimers.push(setTimeout(()=>bootProgress(st),st.t*k)));
  bootTimers.push(setTimeout(()=>finishBoot(),finishAt*k));
  /* 仅系统级「减少动效」走快速收束，不是玩家跳过：没有按钮、没有 Esc、没有事件 */
  if(window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches)
    bootTimers.push(setTimeout(()=>finishBoot(true),80));
}
function finishBoot(fast){
  if(bootDone)return;
  clearBootTimers();bootDone=true;
  els.bootBar.style.width='100%';els.bootPercent.textContent='100%';
  els.bootStatus.textContent=cfg.bootDoneText||'游戏空间已就绪';
  els.bootChecks.forEach(c=>c.classList.add('on'));
  els.boot.classList.add('finish');
  emit('boot-done',{percent:100});
  haptic('boot-ready');      // 就绪闪光 / 波纹那一帧，双短震
  bootTimers.push(setTimeout(()=>{
    els.boot.classList.add('leave');
    playSpark(true);                  // 启动卡片收回侧边栏：从底部中央上来的接棒光点
    root.classList.add('is-ready');   // 光点飞回边缘的同时经典手柄滑入，落点即亮
    wakeEdge();                       // 从这里开始计闲置
    maybeShowHint();                  // 首次进入的小黑提示牌，指向手柄
  },fast?120:760));
  bootTimers.push(setTimeout(()=>{
    els.boot.className='qs-boot';
    bootPlaying=false;
    root.classList.add('is-ready');
    if(pendingOpen||cfg.bootAutoOpen){pendingOpen=false;open();}
    maybeShowHint();   // 此刻才算真正「首次进入待命」，前面接棒那次 bootPlaying 仍为 true
  },fast?420:1280));
}
/* 重新启动游戏助手：收起面板，从 0% 完整重播开场，播完回到经典手柄待命。
   这里走静默关闭（不额外播光点），开场退场时再统一播一次。 */
function restart(){close(false);playBoot();}

/* ===== 开合 =====
   开场播放期间不接受任何跳过：宿主 open() 只登记请求，播完自动兑现。
   关闭面板 → 播放与开场退场相同的收束光点 → 经典手柄按原 .46s 弹性动画
   滑入 → 闲置 N 秒 → 静态蓝线框。 */
function open(){
  if(bootPlaying){pendingOpen=true;return;}
  if(isOpen)return;
  quietEdge();
  isOpen=true;root.classList.add('is-open');root.classList.add('is-ready');
  emit('open',{});
}
function close(withSpark){
  if(!isOpen)return;
  isOpen=false;root.classList.remove('is-open');emit('close',{});
  if(withSpark!==false&&!bootPlaying)playSpark();
  if(!bootPlaying){wakeEdge();maybeShowHint();}
}
function toggle(){isOpen?close():open();}

/* ===== 事件绑定 =====
   #qsEdge 同时承担「点击手柄 / 线框」与「边缘内滑」两件事；滑动成功后
   浏览器还会补发一次 click，用 gestureMovedAt 把它吃掉，避免刚展开又被关。 */
let bound=false;
/* 统一解绑：按保存的 options 移除（含捕获阶段 listener），供 destroy 与
   重复 init 复用。宿主再调 init({...}) 覆盖配置时不会把监听叠加两遍。 */
function unbind(){
  listeners.forEach(([el,t,fn,opt])=>el.removeEventListener(t,fn,opt));
  listeners=[];bound=false;
  if(layoutRAF){cancelAnimationFrame(layoutRAF);layoutRAF=0;}
}
function bind(){
  if(bound)return;
  bound=true;
  const add=(el,type,fn,opt)=>{el.addEventListener(type,fn,opt);listeners.push([el,type,fn,opt]);};
  add(els.edge,'click',e=>{
    e.stopPropagation();
    if(Date.now()-gestureMovedAt<CONST.CLICK_GUARD_MS)return;
    toggle();
  });
  add(els.edge,'keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();toggle();}});
  add(els.edge,'pointerdown',e=>{
    if(bootPlaying||isOpen||cfg.gestureEdge===false)return;
    gestureTrack={x:e.clientX,y:e.clientY,active:true,moved:false};
    try{els.edge.setPointerCapture(e.pointerId);}catch(_){}
  });
  add(els.edge,'pointermove',e=>{
    if(!gestureTrack||!gestureTrack.active)return;
    const dx=e.clientX-gestureTrack.x,dy=e.clientY-gestureTrack.y,ady=Math.abs(dy);
    if(!gestureTrack.moved&&(Math.abs(dx)>CONST.GESTURE_MOVE||ady>CONST.GESTURE_MOVE)){
      gestureTrack.moved=true;gestureMovedAt=Date.now();
    }
    if(ady>CONST.GESTURE_VERTICAL_MAX){gestureTrack.active=false;return;}
    const right=root.dataset.side==='right';
    if((right?-dx:dx)>CONST.GESTURE_OPEN){
      gestureTrack.active=false;gestureTrack=null;
      gestureMovedAt=Date.now();
      open();emit('gesture-open',{side:right?'right':'left'});
    }
  });
  const endGesture=()=>{gestureTrack=null;};
  add(els.edge,'pointerup',endGesture);
  add(els.edge,'pointercancel',endGesture);
  /* 面板「从右往左滑」关闭：dx < -48 即收起，与边缘内滑呼出互不冲突。
     · .qs-slider 整行（含 input[type=range]）完全排除，拖亮度/音量/触控不会关面板；
     · 竖直主导的手势直接交还 .qs-body 滚动，不拦截；
     · 右侧镜像时额外接受向右滑（推回右边缘），向左滑始终有效。
     · 滑动后浏览器补发的 click 在捕获阶段吃掉，避免误点开关 / 模式 / 关闭按钮。 */
  add(els.panel,'pointerdown',e=>{
    if(!isOpen||bootPlaying||cfg.swipeClose===false)return;
    if(e.target.closest('input[type=range],.qs-slider'))return;
    panelSwipe={x:e.clientX,y:e.clientY,active:true,moved:false};
  },{passive:true});
  add(els.panel,'pointermove',e=>{
    if(!panelSwipe||!panelSwipe.active)return;
    const dx=e.clientX-panelSwipe.x,dy=e.clientY-panelSwipe.y;
    const adx=Math.abs(dx),ady=Math.abs(dy);
    if(!panelSwipe.moved&&(adx>CONST.GESTURE_MOVE||ady>CONST.GESTURE_MOVE))panelSwipe.moved=true;
    if(ady>CONST.GESTURE_VERTICAL_MAX||ady>adx*1.2){panelSwipe.active=false;return;}
    if(adx>CONST.GESTURE_PREVENT&&e.cancelable)e.preventDefault();
    const leftSide=root.dataset.side!=='right';
    if(dx<-CONST.GESTURE_CLOSE||(!leftSide&&dx>CONST.GESTURE_CLOSE)){
      panelSwipe.active=false;panelSwipe=null;
      swipeMovedAt=Date.now();
      close();
      emit('swipe-close',{dx:Math.round(dx),side:leftSide?'left':'right'});
    }
  },{passive:false});
  const endPanelSwipe=()=>{panelSwipe=null;};
  add(els.panel,'pointerup',endPanelSwipe);
  add(els.panel,'pointercancel',endPanelSwipe);
  add(els.panel,'click',e=>{
    if(Date.now()-swipeMovedAt<CONST.SWIPE_CLICK_GUARD_MS){e.stopPropagation();e.preventDefault();}
  },true);
  /* 点侧边栏外面（透明点击层）→ 关闭，close() 自带收束光点 */
  add(els.scrim,'click',()=>close());
  add(window,'resize',onResize);
  add(els.close,'click',()=>close());
  add($('qsExit'),'click',e=>{e.stopPropagation();
    /* 退出游戏 → 游戏专用弹框二次询问（文案带「退出游戏」），确定才回桌面 */
    if(window.QiGameDialog&&window.QiGameDialog.show){window.QiGameDialog.show({title:'退出游戏？',
      body:'当前游戏进度可能丢失',cancel:'继续游戏',confirm:'退出游戏',from:'game-center'});return}
    try{window.parent.postMessage({qiSub:'exit-game'},'*')}catch(_e){}});
  add(els.replay,'click',e=>{e.stopPropagation();restart();});
  /* 首次提示牌：点 × 才写「已提醒」，下次进入不再显示 */
  if(els.hintX)add(els.hintX,'click',e=>{e.stopPropagation();dismissHint();});
  add(els.seg,'click',e=>{const b=e.target.closest('button');if(b)applyMode(+b.dataset.i);});
  /* 卡片区：「手柄换边」是动作卡（替换原「全屏手势」），点一次换一边；
     换边仍统一走 applySide()，卡片只是入口，不直接写 dataset.side。 */
  add(els.body,'click',e=>{
    const act=e.target.closest('[data-action]');
    if(act){
      if(act.dataset.action==='sideSwitch'){
        toggleSide();
        emit('side-switch',{from:'card',side:root.dataset.side});
      }
      return;
    }
    const item=e.target.closest('.qs-toggle');if(!item)return;
    const id=item.dataset.id,t=findToggle(id);if(!t)return;
    applyToggle(id,!t.on);
  });
  add(els.body,'keydown',e=>{
    if(e.key!=='Enter'&&e.key!==' ')return;
    const act=e.target.closest('[data-action=\"sideSwitch"]');if(!act)return;
    e.preventDefault();toggleSide();emit('side-switch',{from:'card-key',side:root.dataset.side});
  });
  /* 单列可调节滑块：拖动时实时更新填充与百分比，并把值派给宿主 */
  add(els.sliders,'input',e=>{
    if(!e.target.matches('input[type=range]'))return;
    const id=e.target.dataset.slider,v=+e.target.value;
    e.target.style.setProperty('--val',v+'%');e.target.nextElementSibling.textContent=v+'%';
    const s=SLIDERS.find(x=>x.id===id);if(s)s.val=v;
    emit('slider-change',{id:id,value:v});savePrefs();
  });
  /* Esc 只收起侧边栏，不提供任何跳过开场的途径 */
  add(document,'keydown',e=>{if(e.key==='Escape')close();});
}

/* ===== 对外 API（全局 window.QiyuGameSidebar）=====
   所有方法都返回 api 本身，可链式调用；查询类返回原始值。
   分组：生命周期 → 开合 → 方向与位置 → 开场 → 手柄 → 震动 → 手势
         → 数据注入 → 外观 → 事件 → 查询 */
const api={
  /* --- 生命周期：init 只在加载时调一次；destroy 会移除全部监听 --- */
  init(options){
    cfg=Object.assign({
      autoReady:true,
      autoBoot:true,bootDuration:4200,bootAutoOpen:false,
      bootText:null,bootSteps:null,bootChecks:null,bootDoneText:null,bootTop:null,
      side:'left',handleSide:null,sideSwitch:true,theme:'dark',glass:true,scrim:true,
      position:'fixed',gestureEdge:true,
      edgeIdleMs:3000,edgeTop:null,panelWidth:null,layoutBreakpoint:null,
      haptics:false,swipeClose:true,          // 震动默认关（由 dami 开关托管）；面板左滑关闭默认开
      persistSide:true,persistPrefs:true,hint:true  // 方向 / 面板偏好存档 + 首次提示牌
    },options||{});
    // handleSide 是 side 的语义化别名：两者都给时以 handleSide 为准
    if(cfg.handleSide)cfg.side=cfg.handleSide;
    /* 方向优先级：显式 init({side|handleSide}) > 本地存档 > 默认 left。
       URL ?side= 由底部预览判定处理，本质也是显式覆盖。 */
    const explicitSide=!!(options&&(options.side!=null||options.handleSide!=null));
    if(!explicitSide&&cfg.persistSide!==false){
      const saved=readStore(STORE_SIDE);
      if(saved==='left'||saved==='right')cfg.side=saved;
    }
    hapticsOn=!!cfg.haptics;
    hintDismissed=(cfg.hint===false)||readStore(STORE_HINT)==='off';
    root.dataset.sideswitch=cfg.sideSwitch?'on':'off';
    root.dataset.hint='off';
    root.dataset.edge='active';
    root.dataset.theme=cfg.theme;
    root.dataset.glass=cfg.glass?'on':'off';
    /* 仅横屏（宿主旋转 iframe）游戏用底部启动卡；竖屏游戏、彩蛋页一律侧边弹出 */
    window.QiBootStyleSync=function(){
      var r=window.QiLandRotated&&window.QiLandRotated();
      var tg=findToggle('bootStyle');
      root.dataset.bootStyle=(r&&tg&&tg.on)?'bottom':'side';
    };
    function syncBootStyle(){try{window.QiBootStyleSync&&window.QiBootStyleSync()}catch(e){}}
    root.dataset.bootStyle='side';
    root.dataset.scrim=cfg.scrim?'on':'off';
    root.dataset.pos=cfg.position;
    applyLayout();   // 按视口尺寸判定 portrait / landscape，resize 时会再判一次
    /* 位置 / 宽度默认交给 CSS（data-layout 两套规则），只在你显式传参时覆盖。
       只改 --qs-edge-top 一个变量：手柄 / 卡片 / 光点 / 竖屏面板 / 缩放原点全跟随。 */
    if(cfg.edgeTop)setEdgeTop(cfg.edgeTop,true);   // 纯数字按 % 处理，静默不派事件
    if(cfg.panelWidth)root.style.setProperty('--qs-panel-w',cfg.panelWidth);
    if(cfg.bootTop)root.style.setProperty('--qs-boot-y',cfg.bootTop);
    if(cfg.container&&cfg.container!==document.body&&root.parentNode!==cfg.container)cfg.container.appendChild(root);
    if(cfg.bootSteps)setBootSteps(cfg.bootSteps);
    if(cfg.bootChecks)setBootChecks(cfg.bootChecks);
    if(cfg.bootText)setBootText(cfg.bootText);
    render();bind();
    restorePrefs();
    syncBootStyle();   /* 存档不能把竖屏游戏改成底部卡 */
  syncNavBarCfg();          // 先恢复玩家上次的模式 / 全部开关 / 滑块，再校准方向
    applySide(cfg.side,true);   // 唯一方向入口：渲染后再校准一次原点（竖屏 height:auto）
    if(cfg.autoBoot){   /* 加载即启动助手：与 kc.html 开场同起点，不进游戏才出现 */
      if(cfg.autoOpen)cfg.bootAutoOpen=true;
      playBoot();
    }else{
      if(cfg.autoReady){root.classList.add('is-ready');wakeEdge();}
      if(cfg.autoOpen)open();
    }
    maybeShowHint();   // 所有初始化分支结束后再判一次（开场播完还会再判）
    return api;
  },
  /* --- 开合 --- */
  open:open,close:close,toggle:toggle,reset:resetAll,
  /* --- 开场（不可跳过；播完停在手柄待命） --- */
  replayBoot:()=>{restart();return api;},
  restart:()=>{restart();return api;},
  setBootText:setBootText,
  /* 面板头品牌副标（与开场卡片副标题是两处独立文案） */
  setBrand(t){if(els.brandSub&&t!=null)els.brandSub.textContent=String(t);return api;},
  setBootSteps:setBootSteps,
  setBootChecks:setBootChecks,
  isBootPlaying:()=>bootPlaying,
  /* --- 手柄双形态（active 经典 / idle 静态线框） --- */
  wakeEdge:()=>{wakeEdge();return api;},
  setEdgeIdleMs(ms){cfg.edgeIdleMs=Math.max(600,+ms||3000);if(root.dataset.edge==='active'&&!isOpen&&!bootPlaying)scheduleEdgeIdle();return api;},
  getEdgeState:()=>root.dataset.edge,
  getLayout:()=>root.dataset.layout,
  setLayoutBreakpoint(px){cfg.layoutBreakpoint=(px==null||px===0)?null:Math.max(1,+px);applyLayout();return api;},
  setScrim(on){root.dataset.scrim=on?'on':'off';return api;},
  setMode:(m)=>{applyMode(m,true);return api;},   // 宿主注入：静默、不写盘
  /* --- 手势：边缘内滑呼出 / 面板左滑收起 / 点外面关闭 --- */
  setGesture(on){cfg.gestureEdge=!!on;return api;},
  /* dami 侧的震动开关变化时调这里；模板不会自己打开 */
  setHaptics:setHaptics,
  getHaptics:()=>hapticsOn,
  setSwipeClose(on){cfg.swipeClose=!!on;return api;},
  /* --- 数据注入：宿主上报真实值，模板不采集也不伪造 --- */
  setToggle:(id,on)=>{applyToggle(id,on,true);return api;},
  setSlider:(id,v)=>{applySlider(id,v,true);return api;},
  spark:()=>{playSpark();return api;},
  setTheme(t){root.dataset.theme=t;const s=findToggle('darkMode');if(s){s.on=(t==='dark');applyToggle('darkMode',s.on,true);}return api;},
  /* ---- 方向与手柄位置（全部走 applySide / setEdgeTop，别自己写 dataset） ---- */
  setSide(s){return applySide(s);},
  getSide:()=>root.dataset.side,
  toggleSide:()=>toggleSide(),
  setEdgeTop:setEdgeTop,
  getEdgeTop:()=>getComputedStyle(root).getPropertyValue('--qs-edge-top').trim(),
  setSideSwitch(on){root.dataset.sideswitch=on?'on':'off';return api;},  // 显隐「手柄换边」动作卡
  clearSavedSide:()=>clearSavedSide(),
  getSavedSide:()=>readStore(STORE_SIDE),
  /* --- 面板偏好存档（模式 / 全部开关 / 滑块） --- */
  getPrefs:()=>readPrefs(),
  clearPrefs:()=>clearPrefs(),
  /* --- 首次提示牌与存档 --- */
  dismissHint:()=>dismissHint(),
  showHint:()=>showHint(),
  resetHint:()=>resetHint(),
  getHintState:()=>({visible:root.dataset.hint==='on',dismissed:hintDismissed}),
  setGlass(on){root.dataset.glass=on?'on':'off';return api;},
  /* --- 事件订阅：on() 返回取消订阅函数 --- */
  isOpen:()=>isOpen,
  on(name,fn){const h=e=>fn(e.detail),t=CONST.EVT_PREFIX+name;root.addEventListener(t,h);return()=>root.removeEventListener(t,h);},
  destroy(){close(false);clearBootTimers();quietEdge();clearTimeout(sparkTimer);clearTimeout(prefsEmitTimer);if(els.spark)els.spark.classList.remove('play');bootPlaying=false;bootDone=true;pendingOpen=false;gestureTrack=null;gestureMovedAt=0;panelSwipe=null;swipeMovedAt=0;hapticsOn=false;root.dataset.hint='off';els.boot.className='qs-boot';root.classList.remove('is-ready');unbind();return api;}
};
window.QiyuGameSidebar=api;

/* ===== B1 注入模式初始化（由 生成B1注入文件.py 写入） =====
   不读 URL 参数：本文件是外部 .js，由 WebToApp 与游戏页并行加载。
   haptics 默认 false：模板只派 haptic 事件，是否震动由 NativeBridge / dami 接管。 */
api.init({
  /* 助手卡与 kc.html 品牌开场同帧起播：开场层透明，卡片从底下游戏 iframe 透出，
     两套动画同时进行。卡片时长只由 bootDuration 决定，与开场动画时长无关。 */
  autoBoot:true, bootDuration:5400, bootAutoOpen:false,
  edgeIdleMs:3000, gestureEdge:true, swipeClose:true, haptics:false,
  sideSwitch:true, autoReady:true,
  persistSide:true, persistPrefs:true, hint:true
});

/* 开场衔接：助手启动卡片与 kc.html 游戏启动动画同帧起播（autoBoot），
   boot-done 只作为「游戏可解锁音频 / 开始渲染」的通知，不再重播卡片。 */

/* ===== postMessage 桥（iframe / WebView） ===== */
window.addEventListener('message',e=>{
  const d=e.data;if(!d||d.type!==CONST.MSG_TYPE)return;
  const p=d.payload;
  switch(d.action){
    case 'open':api.open();break;
    case 'close':api.close();break;
    case 'toggle':api.toggle();break;
    case 'boot':case 'replayBoot':case 'restart':api.restart();break;
    case 'setBootText':api.setBootText(p);break;
    case 'setBootSteps':api.setBootSteps(p);break;
    case 'setBootChecks':api.setBootChecks(p);break;
    case 'setBrand':api.setBrand(p);break;
    case 'setMode':api.setMode(typeof p==='object'?p.mode:p,true);break;
    case 'setGesture':api.setGesture(p);break;
    case 'setHaptics':api.setHaptics(p);break;
    case 'setSwipeClose':api.setSwipeClose(p);break;
    case 'wakeEdge':api.wakeEdge();break;
    case 'setEdgeIdleMs':api.setEdgeIdleMs(p);break;
    case 'setLayoutBreakpoint':api.setLayoutBreakpoint(p);break;
    case 'setScrim':api.setScrim(p);break;
    case 'spark':api.spark();break;
    case 'setToggle':api.setToggle(p.id,p.on);break;
    case 'setSlider':api.setSlider(p.id,p.value);break;
    case 'setTheme':api.setTheme(p);break;
    case 'setSide':api.setSide(p);break;
    case 'toggleSide':api.toggleSide();break;
    case 'setEdgeTop':api.setEdgeTop(p);break;
    case 'setSideSwitch':api.setSideSwitch(p);break;
    case 'clearSavedSide':api.clearSavedSide();break;
    case 'clearPrefs':api.clearPrefs();break;
    case 'dismissHint':api.dismissHint();break;
    case 'showHint':api.showHint();break;
    case 'resetHint':api.resetHint();break;
    case 'reset':api.reset();break;
    case 'destroy':api.destroy();break;
  }
});
})();

}

/* 只在异常情况下短暂提示，正常运行不往画面上放任何东西 */
function tip(msg){
  var d=document.createElement('div');
  d.textContent='QS：'+msg;
  d.style.cssText='position:fixed;left:12px;top:12px;z-index:2147483647;padding:8px 12px;'+
    'background:#111;color:#fff;font:12px/1.4 sans-serif;border-radius:8px;opacity:.92';
  (document.body||document.documentElement).appendChild(d);
  setTimeout(function(){ d.remove(); }, 4000);
}

function mount(){
  if (!document.body) return void requestAnimationFrame(mount);
  if (document.getElementById('qsRoot')) return;

  /* ① 样式：CSS 框已注入就不重复插 */
  var marked = false;
  try { marked = getComputedStyle(document.documentElement)
                 .getPropertyValue('--qs-b1').trim() === '1'; } catch(e){}
  if (!marked && !document.getElementById('qsB1Css')) {
    var st=document.createElement('style');
    st.id='qsB1Css'; st.textContent=QS_CSS;
    document.head.appendChild(st);
  }

  /* ② DOM：同层插入，空白区 pointer-events:none 自动把触摸交还游戏 */
  document.body.insertAdjacentHTML('beforeend', QS_DOM);

  /* ③ 逻辑：注册 window.QiyuGameSidebar 并自动播开场 */
  __qsScript();

  var Q = window.QiyuGameSidebar;
  if (!Q) { tip('侧边栏逻辑未启动，检查 CSP 是否禁了脚本'); return; }

  /* ===== 接线：模板只管 UI 与派事件，真实功能由这里转给游戏 / 原生 =====
     事件清单与开关 ID 含义见模板顶部集成手册【6】【8】。 */
  Q.on('haptic', function(d){
    // 模板只表达震动意图；真正震动由 WebToApp 的 NativeBridge 执行。
    // GeckoView 内核没有 NativeBridge，必须用系统 WebView 引擎。
    try {
      if (window.NativeBridge && typeof NativeBridge.vibrate==='function')
        NativeBridge.vibrate(d.pattern || 30);
    } catch(e){}
  });
  Q.on('toggle-change', function(d){
    if (d.id==='vibration'){
      Q.setHaptics(d.on);   // 「4D 振感」当 dami 震动开关
      /* 总闸：关掉就关掉游戏震动；游戏自己的「操作震动」分闸仍由游戏独立存档 */
      if(window.QiGameSettings)try{window.QiGameSettings.sync({assistHaptics:d.on})}catch(e){}
    }
  });
  Q.on('slider-change', function(d){
    if(d.id==='volume'&&window.QiGameSettings)
      try{window.QiGameSettings.sync({volume:d.value,from:'assist'})}catch(e){}
  });
  Q.on('prefs-restore',function(p){
    if(!p||!window.QiGameSettings)return;
    try{window.QiGameSettings.sync({volume:(p.sliders&&p.sliders.volume),
      assistHaptics:(p.toggles&&p.toggles.vibration),from:'assist'})}catch(e){}
  });
  Q.on('mode-change',   function(d){ /* TODO: game.setPerfMode(d.mode) */ });
  Q.on('boot-done',     function(){ /* TODO: game.unlockInput() */ });

  // 启动兜底拉一次偏好存档（prefs-restore 可能早于游戏注册监听）
  var p = Q.getPrefs();
  if (p&&window.QiGameSettings) {
    try{window.QiGameSettings.sync({volume:(p.sliders&&p.sliders.volume),
      assistHaptics:(p.toggles&&p.toggles.vibration),from:'assist'})}catch(e){}
  }

  // 若 dami 有自己的惯用手设置，在这里覆盖方向（会写方向存档）
  // if (window.dami) Q.setSide(dami.isLeftHanded ? 'right' : 'left');
}

if (document.readyState==='loading')
  document.addEventListener('DOMContentLoaded', mount, {once:true});
else mount();

})();


/* ===== 以下为 qiSub 子页桥（只在 iframe 内生效） ===== */
/* qiSub 子页桥：每个子 HTML 都要遵守的契约（可放进壳的「JavaScript 脚本」注入，或 <script src> 引入）
   顶层直接打开子页时不生效（window.parent===window）。 */
(function(){
  if(window.parent===window){
    /* 顶层直接打开子页（浏览器预览）：补最小 shim，退回原跳转法语义，不让契约调用报错 */
    if(typeof window.qiSubClose!=='function')window.qiSubClose=function(){location.href='dami.html'};
    if(typeof window.qiSubOpen!=='function') window.qiSubOpen =function(u){location.href=String(u||'')};
    if(typeof window.qiSubMusic!=='function')   window.qiSubMusic=function(){};
    if(typeof window.qiSubActivity!=='function')window.qiSubActivity=function(){};
    if(typeof window.qiSubPush!=='function')window.qiSubPush=function(){};
    return;
  }
  var DY=44;
  try{var fe=window.frameElement;if(fe)DY=fe.getBoundingClientRect().top||0}catch(e){}
  /* 导航条热区：默认 84px（系统手势区）；开「导航条防误触」后收到 24px，
   仅覆盖导航条本身，避免横屏射击游戏底部摇杆/按钮被上滑手势吞掉。 */
  function navZonePx(){
    var on=true,t=null;
    try{var t=window.QiSidebar&&window.QiSidebar.getToggle&&window.QiSidebar.getToggle('navGuard');
      if(t)on=!!t.on}catch(e){}
    if(!t){try{var p=JSON.parse(window.localStorage.getItem('qiyu-sidebar-prefs-v1')||'{}');
      if(p.toggles&&p.toggles.navGuard!==false)on=true;else if(p.toggles)on=false}catch(e){}}
    /* 防误触开：转发热区只到导航条本身（bottom 8px + 条高 4px + 2px 余量），
       条上方点击/长按一律不转发；上滑区由宿主 rects().up 保留，不在此拦截。 */
    return on?14:84
  }
  /* 隐藏导航条时：底部第一次上滑只把条短暂显示出来，不直接回桌面；
     条显示后再上滑才由宿主弹「再次询问」。peek 状态与宿主广播同源。 */
  var NB={guard:true,hide:false,peek:false,awake:false,sy:0};
  function nbSync(g,h){
    NB.guard=!!g;NB.hide=!!h;
    document.documentElement.classList.toggle('qi-nav-hidden',NB.hide);
    if(!NB.hide){document.documentElement.classList.remove('qi-nav-peek','qi-nav-awake');NB.peek=false;NB.awake=false}
  }
  /* 隐藏态点原区域：唤醒实导航条（armed），再点导航条本体即退出询问 */
  function nbAwake(ms){
    if(!NB.hide)return;
    NB.awake=true;document.documentElement.classList.add('qi-nav-awake');
    var nb=document.getElementById('qiGameNavBar');if(nb)nb.classList.add('qi-nb-armed');
    clearTimeout(NB.timer);NB.timer=setTimeout(function(){
      NB.awake=false;document.documentElement.classList.remove('qi-nav-awake');
      if(nb)nb.classList.remove('qi-nb-armed')},ms||2400);
  }
  function nbPeek(ms){
    if(!NB.hide)return;
    NB.peek=true;document.documentElement.classList.add('qi-nav-peek');
    clearTimeout(NB.timer);NB.timer=setTimeout(function(){
      NB.peek=false;document.documentElement.classList.remove('qi-nav-peek')},ms||2400);
  }
  try{
    var pr=JSON.parse(window.localStorage.getItem('qiyu-sidebar-prefs-v1')||'{}'),tg=pr.toggles||{};
    nbSync(tg.navGuard!==false,tg.navHide===true);
  }catch(e){nbSync(true,false)}
  window.addEventListener('message',function(e){
    var m=e.data||{};
    if(m.qiSub==='nav-bar-config'){nbSync(m.guard,m.hide)}
    else if(m.qiSub==='nav-peek'){nbPeek()}
    else if(m.qiSub==='nav-awake'){nbAwake()}
  },false);
  window.QiNavBarConfig=nbSync;window.QiNavBarPeek=nbPeek;window.QiNavBarAwake=nbAwake;
  function send(ph,x,y){
    if(NB.hide&&!NB.peek&&!NB.awake){
      if(ph==='start'){NB.sy=y;return}
      if(ph==='move')return;
      if(ph==='end'){
        if(NB.sy-y>30){try{window.parent.postMessage({qiSub:'nav-peek'},'*')}catch(e){};nbPeek()}
        else{try{window.parent.postMessage({qiSub:'nav-awake'},'*')}catch(e){};nbAwake()}
        return
      }
    }
    try{var P=window.parent;if(P&&P.QI_FRAME_NAV&&P.QI_FRAME_NAV[ph]){
      var hp=window.QiLandToHost?window.QiLandToHost(x,y):[x,y];
      var _dy=(window.QiLandRotated&&window.QiLandRotated())?0:DY;   /* 旋转态直传逻辑坐标，宿主按逻辑矩形判定 */
      P.QI_FRAME_NAV[ph](hp[0],hp[1]+_dy)} }catch(e){}
  }
  /* ---- 唯一需要子页调用的两个 API ---- */
  window.qiSubClose=function(){parent.postMessage({qiSub:'close'},'*')};
  window.qiSubOpen =function(u){parent.postMessage({qiSub:'open',url:String(u||'')},'*')};
  /* 灵动岛上报：播/暂停/切歌时各发一句，宿主岛自动切形态 */
  window.qiSubMusic=function(on,cover){parent.postMessage({qiSub:'music',on:!!on,cover:cover||''},'*')};
  window.qiSubActivity=function(app,on){parent.postMessage({qiSub:'activity',app:app,on:!!on},'*')};
  /* 消息推送接口：子页一行上报，宿主唯一出口渲染 */
  window.qiSubPush=function(title,body,opts){parent.postMessage({qiSub:'push',title:String(title||''),body:String(body||''),opts:opts||{}},'*')};

  /* 兜底：<a href=\"dami.html"> 之类链接点击转成契约，不改 HTML 也能少踩一次套娃 */
  document.addEventListener('click',function(e){
    var a=e.target&&e.target.closest&&e.target.closest('a[href]');if(!a)return;
    var h=a.getAttribute('href')||'';
    if(/dami\.html/i.test(h)){e.preventDefault();window.qiSubClose()}
    else if(/\.html(\?|#|$)/i.test(h)&&!/^[a-z]+:\/\//i.test(h)){e.preventDefault();window.qiSubOpen(h)}
  },true);

  /* 底部导航手势转发到宿主（只在屏幕底部热区内，不吞内容区手势） */
  var st=null,lastT=0;
  function pt(e){var t=e.touches&&e.touches[0]||e.changedTouches&&e.changedTouches[0]||e;return t?{x:t.clientX,y:t.clientY}:null}
  function onNavBarEl(e){return !!(e.target&&e.target.closest&&e.target.closest('#qiGameNavBar'))}
  document.addEventListener('touchstart',function(e){lastT=Date.now();if(onNavBarEl(e))return;var p=pt(e);if(!p)return;
    if(p.y>innerHeight-navZonePx()){st=p;send('start',p.x,p.y)}else st=null},{passive:true});
  document.addEventListener('touchmove',function(e){if(onNavBarEl(e))return;var p=pt(e);if(st&&p)send('move',p.x,p.y)},{passive:true});
  document.addEventListener('touchend',function(e){if(onNavBarEl(e))return;lastT=Date.now();var p=pt(e);if(st&&p){send('end',p.x,p.y);st=null}},{passive:true});
  document.addEventListener('touchcancel',function(){st=null},{passive:true});
  document.addEventListener('mousedown',function(e){if(onNavBarEl(e))return;if(Date.now()-lastT<700)return;var p=pt(e);if(!p)return;
    if(p.y>innerHeight-navZonePx()){st=p;send('start',p.x,p.y)}else st=null},{capture:true,passive:true});
  document.addEventListener('mousemove',function(e){if(onNavBarEl(e))return;if(st&&Date.now()-lastT>=700){var p=pt(e);if(p)send('move',p.x,p.y)}},{capture:true,passive:true});
  document.addEventListener('mouseup',function(e){if(onNavBarEl(e))return;if(st){var p=pt(e);if(p)send('end',p.x,p.y);st=null}},{capture:true,passive:true});

  /* 宿主发来的控制消息 */
  addEventListener('message',function(e){
    var d=e.data;if(!d||!d.qiSub)return;
    if(d.qiSub==='pause'){
      document.querySelectorAll('audio,video').forEach(function(a){try{a.pause()}catch(_){}});
    }else if(d.qiSub==='music-ctl'){
      var a=document.querySelector('audio,video');if(!a)return;
      if(d.act==='toggle'){a.paused?a.play().catch(function(){}):a.pause()}
      else if(d.act==='play')a.play().catch(function(){});
      else if(d.act==='pause')a.pause();
    }
  },false);
})();

/* ============================================================================
   游戏内设置（右上角）+ 初始「双击导航条退出游戏」提示
   ----------------------------------------------------------------------------
   · 每个游戏独立成区：存档 key 带当前页面文件名，只写游戏页自己的 localStorage，
     不与宿主 / 其它游戏 / 助手全局偏好串味。
   · 键位距两边距离：写到 html 的 --qi-game-pad-edge，游戏侧 .qi-pad 读它。
   · 游戏声音开关 / 声音大小 / 操作震动反馈：交给游戏自己的 QiGameSettings 落地，
     并和游戏助手「音量」滑块、「4D 振感」总闸双向同步。
   · 提示牌直接复用 .qs-hint 的小黑牌视觉（与「点击或滑动打开游戏助手」同款）。
   ============================================================================ */
(function(){
'use strict';
/* 游戏内设置 ⚙ 与「双击导航条退出游戏」提示牌是横屏游戏（地下突围）专属，
   不能出现在气宇音乐、damiegg 等普通子 app 里。 */
var QI_GAME_SET_PAGES=['underrun.html'];
function gameSetPage(){var f='';try{f=decodeURIComponent(location.href)}catch(e){f=location.href}
 return QI_GAME_SET_PAGES.some(function(n){return f.indexOf(n)>=0})}
function boot(){
  if(!gameSetPage())return;
  if(document.getElementById('qiGameSetBtn'))return;
  var file='';
  try{file=decodeURIComponent((location.pathname||'').split('/').pop()||'')}catch(e){file=location.pathname||''}
  file=(file||'game').split(/[?#]/)[0]||'game';
  var KEY='qiyu-game-settings-v1::'+file;
  var DEF={edge:18,sound:true,volume:70,haptics:true};
  function load(){try{var o=JSON.parse(localStorage.getItem(KEY)||'{}');return{
    edge:typeof o.edge==='number'?Math.max(0,Math.min(80,o.edge)):DEF.edge,
    sound:o.sound!==false,
    volume:typeof o.volume==='number'?Math.max(0,Math.min(100,o.volume)):DEF.volume,
    haptics:o.haptics!==false
  }}catch(e){return Object.assign({},DEF)}}
  var S=load();
  function save(){try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){}
    try{document.dispatchEvent(new CustomEvent('qiyu-game-settings:changed',{detail:S}))}catch(e){}}
  function push(o){
    /* 只把「游戏自己的设置」交给游戏落地；助手总闸 / 音量由接线单独 sync */
    if(window.QiGameSettings&&window.QiGameSettings.apply)
      try{window.QiGameSettings.apply(Object.assign({},S,o||{}))}catch(e){}
    document.documentElement.style.setProperty('--qi-game-pad-edge',S.edge+'px');
  }
  var st=document.createElement('style');st.id='qiGameSetStyle';
  st.textContent=
    '#qiGameSetBtn{position:fixed;right:calc(12px + env(safe-area-inset-right,0px));'+
      'top:calc(12px + env(safe-area-inset-top,0px));z-index:9950;width:32px;height:32px;'+
      'border-radius:10px;border:1px solid rgba(255,255,255,.16);background:rgba(8,9,16,.72);'+
      'color:#fff;font-size:16px;line-height:1;display:flex;align-items:center;justify-content:center;'+
      'cursor:pointer;-webkit-tap-highlight-color:transparent;padding:0}'+
    '#qiGameSetBtn:active{transform:scale(.94)}'+
    '#qiGameSetPanel{position:fixed;right:calc(12px + env(safe-area-inset-right,0px));'+
      'top:calc(52px + env(safe-area-inset-top,0px));z-index:9951;width:min(268px,72vw);'+
      'padding:14px;border-radius:16px;background:rgba(8,9,16,.96);'+
      'border:1px solid rgba(255,255,255,.14);box-shadow:inset 0 1px 0 rgba(255,255,255,.08),0 14px 36px rgba(0,0,0,.5);'+
      'color:#fff;font:12px/1.5 system-ui,-apple-system,"PingFang SC",sans-serif;display:none}'+
    '#qiGameSetPanel.qi-on{display:block}'+
    '#qiGameSetPanel .qi-gs-title{font-size:13px;font-weight:650;margin-bottom:10px}'+
    '#qiGameSetPanel .qi-gs-row{display:flex;align-items:center;justify-content:space-between;gap:10px;margin:9px 0}'+
    '#qiGameSetPanel .qi-gs-l{font-size:12px;opacity:.9;white-space:nowrap}'+
    '#qiGameSetPanel .qi-gs-v{font-size:11px;opacity:.6;min-width:40px;text-align:right}'+
    '#qiGameSetPanel input[type=range]{flex:1;min-width:0;accent-color:#22e6ff;height:20px}'+
    '#qiGameSetPanel .qi-gs-sw{width:38px;height:22px;border-radius:11px;background:rgba(255,255,255,.18);'+
      'position:relative;cursor:pointer;flex:0 0 38px;transition:background .2s}'+
    '#qiGameSetPanel .qi-gs-sw::after{content:"";position:absolute;top:2px;left:2px;width:18px;height:18px;'+
      'border-radius:50%;background:#fff;transition:left .2s}'+
    '#qiGameSetPanel .qi-gs-sw.on{background:#22b8ff}'+
    '#qiGameSetPanel .qi-gs-sw.on::after{left:18px}'+
    '#qiGameSetPanel .qi-gs-tip{font-size:10.5px;opacity:.5;margin-top:10px;line-height:1.5}'+
    /* 初始提示：与「点击或滑动打开游戏助手」同一套 .qs-hint 小黑牌视觉 */
    '#qiGameNavHint.qs-hint{left:50%;right:auto;top:auto;bottom:calc(34px + env(safe-area-inset-bottom,0px));'+
      'transform:translateX(-50%);opacity:1;visibility:visible;pointer-events:auto;max-width:none}'+
    '#qiGameNavHint.qs-hint.qi-off{opacity:0;visibility:hidden;pointer-events:none}'+
    '#qiGameNavHint .qs-hint-arrow{left:50%;top:auto;bottom:-6px;margin:0 0 0 -5px;'+
      'border-left:0;border-bottom:0;border-right:1px solid rgba(255,255,255,.14);'+
      'border-top:1px solid rgba(255,255,255,.14)}';
  (document.head||document.documentElement).appendChild(st);

  var btn=document.createElement('button');btn.id='qiGameSetBtn';btn.type='button';
  btn.setAttribute('aria-label','游戏设置');btn.textContent='⚙';
  (document.body||document.documentElement).appendChild(btn);
  var pn=document.createElement('div');pn.id='qiGameSetPanel';
  pn.innerHTML='<div class="qi-gs-title">游戏设置</div>'+
    '<div class="qi-gs-row"><span class="qi-gs-l">键位距两边</span>'+
      '<input type="range" id="qiGSEdge" min="0" max="80" step="2"><span class="qi-gs-v" id="qiGSEdgeV"></span></div>'+
    '<div class="qi-gs-row"><span class="qi-gs-l">游戏声音</span><div class="qi-gs-sw" id="qiGSSound"></div></div>'+
    '<div class="qi-gs-row"><span class="qi-gs-l">声音大小</span>'+
      '<input type="range" id="qiGSVol" min="0" max="100" step="1"><span class="qi-gs-v" id="qiGSVolV"></span></div>'+
    '<div class="qi-gs-row"><span class="qi-gs-l">操作震动反馈</span><div class="qi-gs-sw" id="qiGSHaptic"></div></div>'+
    '<div class="qi-gs-tip">声音大小与游戏助手音量同步；4D 振感关闭后游戏震动随之关闭。设置只保存在本游戏。</div>';
  (document.body||document.documentElement).appendChild(pn);
  var eEdge=pn.querySelector('#qiGSEdge'),eEdgeV=pn.querySelector('#qiGSEdgeV'),
      eVol=pn.querySelector('#qiGSVol'),eVolV=pn.querySelector('#qiGSVolV'),
      eSound=pn.querySelector('#qiGSSound'),eHap=pn.querySelector('#qiGSHaptic');
  function render(){
    eEdge.value=S.edge;eEdgeV.textContent=S.edge+'px';
    eVol.value=S.volume;eVolV.textContent=S.volume+'%';
    eSound.classList.toggle('on',S.sound);eHap.classList.toggle('on',S.haptics);
  }
  btn.addEventListener('click',function(e){e.stopPropagation();pn.classList.toggle('qi-on');hideHint()});
  pn.addEventListener('click',function(e){e.stopPropagation()});
  eEdge.addEventListener('input',function(){S.edge=+eEdge.value;save();push();render()});
  eVol.addEventListener('input',function(){S.volume=+eVol.value;save();push();render()});
  eSound.addEventListener('click',function(){S.sound=!S.sound;save();push();render()});
  eHap.addEventListener('click',function(){S.haptics=!S.haptics;save();push();render()});
  document.addEventListener('qiyu-game-settings:changed',render);
  /* 助手音量 / 4D 振感同步回来时，刷新面板（由游戏侧派同一事件） */
  render();push();

  /* ===== 初始提示：双击导航条退出游戏（与侧边栏首次提示同款小黑牌） ===== */
  var hint=document.createElement('div');hint.className='qs-hint';hint.id='qiGameNavHint';
  hint.setAttribute('role','note');hint.setAttribute('aria-label','双击导航条退出游戏');
  hint.innerHTML='<span class="qs-hint-arrow" aria-hidden="true"></span>'+
    '<span class="qs-hint-txt">双击导航条退出游戏</span>'+
    '<button class="qs-hint-x" id="qiGameNavHintX" aria-label="不再提醒">×</button>';
  (document.body||document.documentElement).appendChild(hint);
  function hideHint(){if(hint)hint.classList.add('qi-off')}
  hint.querySelector('#qiGameNavHintX').addEventListener('click',function(e){e.stopPropagation();hideHint()});
  hint.addEventListener('click',function(e){e.stopPropagation();hideHint()});
  setTimeout(hideHint,6000);
  document.addEventListener('pointerdown',function(e){
    if(hint&&!hint.classList.contains('qi-off')&&e.target&&e.target.closest&&
       e.target.closest('#qiGameNavBar'))hideHint();
  },true);
  window.QiGameSetPanel={get:function(){return Object.assign({},S)},key:KEY,hideHint:hideHint};
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',function(){setTimeout(boot,0)},{once:true});
else setTimeout(boot,0);
})();

}
