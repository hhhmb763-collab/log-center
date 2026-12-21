// Web UI served at /. Vanilla JS SPA, no build step, no external assets.
export const UI_HTML = `<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>日志中心</title>
<link rel="preconnect" href="https://cdn.jsdelivr.net" crossorigin>
<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/@fontsource/inter@5.1.0/index.css">
<script defer src="https://cdn.jsdelivr.net/npm/chart.js@4.4.1/dist/chart.umd.min.js"></script>
<script defer src="https://cdn.jsdelivr.net/npm/lucide@0.469.0/dist/umd/lucide.min.js"></script>
<style>
:root{--bg:#f4f5f7;--card:#fff;--text:#1c1e21;--muted:#6b7280;--border:#e3e6ea;--accent:#e8890c;--accent2:#f5a623;--input:#fff;--hover:#f0f1f4;--shadow:0 1px 4px rgba(0,0,0,.06)}
html[data-theme=dark]{--bg:#101216;--card:#1a1d24;--text:#e8eaed;--muted:#9aa1ad;--border:#2a2e38;--input:#14161c;--hover:#22262f;--shadow:none}
*{box-sizing:border-box}body{margin:0;font-family:-apple-system,"PingFang SC","Microsoft YaHei",sans-serif;background:var(--bg);color:var(--text);font-size:15px}
a{color:var(--accent);text-decoration:none}
header{position:sticky;top:0;z-index:20;background:var(--card);border-bottom:1px solid var(--border)}
.hwrap{max-width:1120px;margin:0 auto;padding:0 14px;display:flex;align-items:center;gap:14px;height:54px}
.logo{font-weight:700;font-size:18px;white-space:nowrap}.logo span{color:var(--accent)}
nav{display:flex;gap:2px;overflow-x:auto;flex:1}nav button{background:none;border:0;color:var(--muted);padding:8px 11px;border-radius:8px;cursor:pointer;font-size:15px;white-space:nowrap}
nav button.on{background:var(--hover);color:var(--text);font-weight:600}
.iconbtn{background:none;border:1px solid var(--border);color:var(--text);border-radius:8px;padding:6px 10px;cursor:pointer;white-space:nowrap}
main{max-width:1120px;margin:0 auto;padding:16px 14px 60px}
.grid{display:grid;gap:12px}.stats{grid-template-columns:repeat(auto-fit,minmax(150px,1fr))}
.card{background:var(--card);border:1px solid var(--border);border-radius:14px;padding:16px;box-shadow:var(--shadow)}
.stat .n{font-size:28px;font-weight:700}.stat .t{color:var(--muted);font-size:13px;margin-top:2px}
h2{font-size:17px;margin:22px 0 10px}h2:first-child{margin-top:0}
.row{display:flex;gap:10px;flex-wrap:wrap;align-items:center}
.btn{background:var(--accent);color:#fff;border:0;border-radius:9px;padding:8px 16px;cursor:pointer;font-size:14px;font-weight:600}
.btn.ghost{background:var(--hover);color:var(--text);border:1px solid var(--border)}
.btn.danger{background:#d92d20}.btn.small{padding:5px 11px;font-size:13px}
.btn:disabled{opacity:.5}
input,select,textarea{background:var(--input);color:var(--text);border:1px solid var(--border);border-radius:9px;padding:8px 11px;font-size:14px;font-family:inherit}
label{font-size:13px;color:var(--muted);display:block;margin:12px 0 5px}
label:first-child{margin-top:0}
.badge{display:inline-block;padding:1px 8px;border-radius:20px;font-size:12px;font-weight:700;color:#fff;vertical-align:middle}
.lv-verbose{background:#8a8f98}.lv-debug{background:#5b8def}.lv-info{background:#12a150}.lv-warn{background:#e8890c}.lv-error{background:#e5484d}.lv-fatal{background:#8e1f6e}
.muted{color:var(--muted);font-size:13px}.mono{font-family:ui-monospace,Menlo,Consolas,monospace;font-size:13px;word-break:break-all}
.logrow{padding:10px 12px;border-bottom:1px solid var(--border);cursor:pointer}
.logrow:hover{background:var(--hover)}.logrow:last-child{border-bottom:0}
.logmsg{margin-top:3px;word-break:break-word}
.chip{border:1px solid var(--border);background:var(--card);color:var(--muted);border-radius:20px;padding:4px 12px;cursor:pointer;font-size:13px}
.chip.on{color:#fff;border-color:transparent;font-weight:700}
.bars{display:flex;align-items:flex-end;gap:3px;height:110px;padding-top:8px}
.bar{flex:1;background:var(--accent2);border-radius:3px 3px 0 0;min-height:2px;position:relative}
.bar i{position:absolute;left:0;right:0;bottom:0;background:#e5484d;border-radius:3px 3px 0 0;display:block}
.hbar{display:flex;align-items:center;gap:8px;margin:6px 0;font-size:13px}
.hbar .track{flex:1;background:var(--hover);border-radius:5px;height:14px;overflow:hidden}
.hbar .fill{height:100%;border-radius:5px}
.appcard{cursor:pointer}.appcard:hover{border-color:var(--accent2)}
.dot{display:inline-block;width:11px;height:11px;border-radius:50%;margin-right:7px;vertical-align:middle}
.overlay{position:fixed;inset:0;background:rgba(0,0,0,.5);z-index:50;display:flex;align-items:flex-start;justify-content:center;padding:28px 12px;overflow-y:auto}
.modal{background:var(--card);border-radius:16px;padding:20px;width:100%;max-width:560px}
.modal.wide{max-width:760px}
pre{background:var(--hover);border-radius:10px;padding:12px;overflow-x:auto;font-size:12.5px;line-height:1.55;white-space:pre-wrap;word-break:break-word}
.kv{display:grid;grid-template-columns:110px 1fr;gap:5px 12px;font-size:14px;margin:10px 0}
.kv b{color:var(--muted);font-weight:500}
#toast{position:fixed;bottom:22px;left:50%;transform:translateX(-50%);background:#222;color:#fff;padding:10px 18px;border-radius:10px;z-index:99;display:none;max-width:92vw;text-align:center}
.term{background:#0b0d10;color:#d6deeb;border-radius:14px;padding:14px;font-family:ui-monospace,Menlo,Consolas,monospace;font-size:13px;line-height:1.6;height:62vh;overflow-y:auto;white-space:pre-wrap;word-break:break-word}
.term .cmd{color:#f5a623}.term .err{color:#ff7b72}.term .ok{color:#3fb950}
.terminput{display:flex;gap:8px;margin-top:10px}.terminput input{flex:1;background:#0b0d10;color:#d6deeb;border-color:#2a2e38;font-family:ui-monospace,monospace}
.empty{text-align:center;color:var(--muted);padding:36px 10px}
.switch{display:inline-flex;align-items:center;gap:6px;font-size:14px;color:var(--muted);cursor:pointer}
.docs h1{font-size:22px}.docs h2{font-size:18px}.docs h3{font-size:16px}
.docs table{border-collapse:collapse;width:100%;font-size:13.5px;margin:10px 0}
.docs td,.docs th{border:1px solid var(--border);padding:6px 9px;text-align:left}
@media(max-width:640px){.logo{font-size:16px}nav button{padding:8px 8px;font-size:14px}.kv{grid-template-columns:88px 1fr}}
/* --- beautify layer (CDN: Inter font + Chart.js + Lucide icons) --- */
body{font-family:Inter,-apple-system,"PingFang SC","Microsoft YaHei",sans-serif;
 background:radial-gradient(900px 420px at 85% -80px,rgba(245,166,35,.16),transparent 60%),
 radial-gradient(700px 380px at -10% 0,rgba(91,141,239,.12),transparent 55%),var(--bg);background-attachment:fixed}
header{background:color-mix(in srgb,var(--card) 86%,transparent);backdrop-filter:blur(14px);-webkit-backdrop-filter:blur(14px)}
.logo{display:flex;align-items:center;gap:8px}
.logo .lic{width:30px;height:30px;border-radius:9px;display:grid;place-items:center;color:#fff;
 background:linear-gradient(135deg,#f5a623,#e8890c);box-shadow:0 4px 14px rgba(232,137,12,.4)}
.logo .lic svg{width:18px;height:18px}
nav button{display:inline-flex;align-items:center;gap:5px;transition:.18s}
nav button svg{width:16px;height:16px}
nav button.on{background:linear-gradient(135deg,rgba(245,166,35,.18),rgba(232,137,12,.10));color:var(--accent)}
.card{border-radius:16px;transition:transform .18s,box-shadow .18s,border-color .18s;animation:fadeUp .35s ease both}
.appcard:hover{transform:translateY(-2px);box-shadow:0 10px 26px rgba(0,0,0,.10)}
@keyframes fadeUp{from{opacity:0;transform:translateY(6px)}to{opacity:1;transform:none}}
.btn{background:linear-gradient(135deg,#f5a623,#e8890c);box-shadow:0 4px 14px rgba(232,137,12,.32);transition:.18s}
.btn:hover{transform:translateY(-1px);box-shadow:0 7px 20px rgba(232,137,12,.42)}
.btn.ghost{background:var(--hover);box-shadow:none}.btn.danger{background:linear-gradient(135deg,#f04438,#d92d20);box-shadow:0 4px 14px rgba(217,45,32,.3)}
input,select,textarea{transition:border-color .15s,box-shadow .15s}
input:focus,select:focus,textarea:focus{outline:none;border-color:var(--accent2);box-shadow:0 0 0 3px rgba(245,166,35,.22)}
.stat{position:relative;overflow:hidden}
.stat:before{content:"";position:absolute;left:0;top:0;bottom:0;width:4px;background:linear-gradient(180deg,#f5a623,#e8890c)}
.stat .n{background:linear-gradient(90deg,var(--text),var(--accent));-webkit-background-clip:text;background-clip:text;-webkit-text-fill-color:transparent}
.badge{box-shadow:inset 0 -1px 0 rgba(0,0,0,.15)}
.chip{transition:.15s}.chip:hover{border-color:var(--accent2);color:var(--accent)}
.logrow{border-radius:10px;transition:background .15s}
.modal{animation:fadeUp .25s ease both;box-shadow:0 24px 60px rgba(0,0,0,.28)}
#toast{box-shadow:0 10px 30px rgba(0,0,0,.3);backdrop-filter:blur(8px)}
.authhero{text-align:center;margin-bottom:6px}
.authhero .lic{width:56px;height:56px;border-radius:16px;margin:0 auto 10px;display:grid;place-items:center;color:#fff;
 background:linear-gradient(135deg,#f5a623,#e8890c);box-shadow:0 10px 28px rgba(232,137,12,.45)}
.authhero .lic svg{width:30px;height:30px}
.chartbox{position:relative;height:220px}.chartbox.small{height:200px;max-width:340px;margin:0 auto}
::-webkit-scrollbar{width:9px;height:9px}::-webkit-scrollbar-thumb{background:var(--border);border-radius:9px}
</style>
</head>
<body>
<header><div class="hwrap">
<div class="logo"><span class="lic"><i data-lucide="scroll-text"></i></span>日志<span>中心</span></div>
<nav id="nav"></nav>
<button class="iconbtn" id="themeBtn" title="深浅色">🌙</button>
<button class="iconbtn" id="logoutBtn" style="display:none">退出</button>
</div></header>
<main id="view"><div class="empty">加载中…</div></main>
<div id="modalRoot"></div>
<div id="toast"></div>
<script>
var state={view:'dashboard',apps:[],logFilter:{app_id:'',levels:[],q:'',tag:'',version:'',session_id:'',device_id:'',fingerprint:''},
 logCursor:null,logSince:0,liveTimer:null,issueStatus:'open',issueApp:'',termHistory:[],termIdx:-1,tailStop:false};
var LEVELS=['verbose','debug','info','warn','error','fatal'];
var LEVEL_CN={verbose:'详细',debug:'调试',info:'信息',warn:'警告',error:'错误',fatal:'崩溃'};
function $(s){return document.querySelector(s)}
function esc(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})}
function fmtTime(ms){if(!ms)return'-';var d=new Date(ms);return d.toLocaleString('zh-CN',{hour12:false,month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit'})}
function ago(ms){if(!ms)return'从未';var s=(Date.now()-ms)/1000;if(s<60)return'刚刚';if(s<3600)return Math.floor(s/60)+'分钟前';if(s<86400)return Math.floor(s/3600)+'小时前';return Math.floor(s/86400)+'天前'}
function toast(msg){var t=$('#toast');t.textContent=msg;t.style.display='block';setTimeout(function(){t.style.display='none'},2600)}
async function api(path,opts){
 opts=opts||{};var res=await fetch(path,{method:opts.method||'GET',
  headers:{'Content-Type':'application/json'},body:opts.body?JSON.stringify(opts.body):undefined});
 var data=await res.json().catch(function(){return{}});
 if(!res.ok)throw new Error(data.error||('请求失败 '+res.status));
 return data;
}
function badge(level){return '<span class="badge lv-'+level+'">'+(LEVEL_CN[level]||level)+'</span>'}
function appName(id){var a=state.apps.find(function(x){return x.id===id});return a?a.name:('#'+id)}
async function loadApps(){var d=await api('/api/v1/apps');state.apps=d.apps;return d.apps}

// ---------- auth ----------
async function boot(){
 var saved=localStorage.getItem('lc_theme');
 if(saved)document.documentElement.setAttribute('data-theme',saved);
 else if(matchMedia('(prefers-color-scheme: dark)').matches)document.documentElement.setAttribute('data-theme','dark');
 var st=await api('/api/v1/auth/status');
 if(!st.setup_done)return showAuth(true);
 if(!st.authed)return showAuth(false);
 $('#logoutBtn').style.display='';
 renderNav();await loadApps();show(state.view);
}
function showAuth(isSetup){
 $('#nav').innerHTML='';$('#logoutBtn').style.display='none';
 $('#view').innerHTML='<div style="max-width:400px;margin:8vh auto" class="card">'
  +'<div class="authhero"><span class="lic"><i data-lucide="scroll-text"></i></span></div>'
  +'<h2 style="text-align:center">'+(isSetup?'首次使用：设置管理员密码':'登录日志中心')+'</h2>'
  +'<p class="muted">'+(isSetup?'这个密码用来登录 Web 界面，请记好。'+(new URLSearchParams(location.search).get('setup')?'':'（提示：首次设置需要奶龙给你的设置链接）'):'输入管理员密码。')+'</p>'
  +'<label>密码</label><input id="pw" type="password" style="width:100%" placeholder="至少 6 位">'
  +(isSetup?'<label>再输一次</label><input id="pw2" type="password" style="width:100%">':'')
  +'<div style="margin-top:16px"><button class="btn" id="authBtn" style="width:100%">'+(isSetup?'设置并进入':'登录')+'</button></div></div>';
 function submit(){
  var pw=$('#pw').value;
  if(isSetup&&pw!==$('#pw2').value)return toast('两次密码不一致');
  api(isSetup?'/api/v1/auth/setup':'/api/v1/auth/login',{method:'POST',body:{password:pw,setup_code:new URLSearchParams(location.search).get('setup')||''}})
   .then(function(){toast(isSetup?'设置成功':'登录成功');boot()})
   .catch(function(e){toast(e.message)});
 }
 refreshIcons();
 $('#authBtn').onclick=submit;
 $('#pw').onkeydown=function(e){if(e.key==='Enter')submit()};
}
$('#logoutBtn').onclick=function(){api('/api/v1/auth/logout',{method:'POST'}).then(boot)};
$('#themeBtn').onclick=function(){
 var cur=document.documentElement.getAttribute('data-theme')==='dark'?'light':'dark';
 document.documentElement.setAttribute('data-theme',cur);localStorage.setItem('lc_theme',cur);
};

var PLATS=[['android','Android'],['ios','iOS'],['harmonyos','鸿蒙 HarmonyOS'],['windows','Windows'],['macos','macOS'],['linux','Linux'],['web','网页 Web'],['wechat_mp','微信小程序'],['alipay_mp','支付宝小程序'],['android_tv','电视/盒子 Android TV'],['wearos','手表 WearOS'],['game','游戏（通用）'],['unity','Unity'],['unreal','Unreal'],['godot','Godot'],['steam','Steam'],['xbox','Xbox'],['playstation','PlayStation'],['nintendo','Nintendo Switch'],['vr','VR / AR'],['server','服务器 / 后端'],['embedded','嵌入式 / IoT'],['extension','浏览器扩展'],['cli','命令行工具'],['other','其他']];
function platLabel(v){var f=PLATS.find(function(p){return p[0]===v});return f?f[1]:v}

// ---------- nav / router ----------
var VIEWS=[['dashboard','总览','layout-dashboard'],['apps','应用','layout-grid'],['logs','日志','list-filter'],['issues','问题','bug'],['terminal','终端','terminal'],['docs','文档','book-open'],['settings','设置','settings']];
function refreshIcons(){if(window.lucide)lucide.createIcons()}
function renderNav(){
 $('#nav').innerHTML=VIEWS.map(function(v){
  return '<button data-v="'+v[0]+'" class="'+(state.view===v[0]?'on':'')+'"><i data-lucide="'+v[2]+'"></i>'+v[1]+'</button>'}).join('');
 document.querySelectorAll('#nav button').forEach(function(b){b.onclick=function(){show(b.dataset.v)}});
 refreshIcons();
}
function show(view){
 stopLive();state.tailStop=true;state.view=view;renderNav();
 ({dashboard:viewDashboard,apps:viewApps,logs:viewLogs,issues:viewIssues,
   terminal:viewTerminal,docs:viewDocs,settings:viewSettings}[view]||viewDashboard)()
  .then(refreshIcons)
  .catch(function(e){$('#view').innerHTML='<div class="empty">'+esc(e.message)+'</div>'});
}
function modal(html,wide){
 $('#modalRoot').innerHTML='<div class="overlay" id="ov"><div class="modal'+(wide?' wide':'')+'">'+html+'</div></div>';
 $('#ov').onclick=function(e){if(e.target.id==='ov')closeModal()};
}
function closeModal(){$('#modalRoot').innerHTML=''}
function copyText(text){navigator.clipboard.writeText(text).then(function(){toast('已复制')}).catch(function(){toast('复制失败，请长按选择')})}
// ---------- dashboard ----------
async function viewDashboard(){
 $('#view').innerHTML='<div class="empty">加载中…</div>';
 var d=await api('/api/v1/stats/overview');var s=d.stats;await loadApps();
 var maxH=Math.max.apply(null,s.hourly_24h.map(function(h){return h.total}).concat([1]));
 var bars=s.hourly_24h.map(function(h){
  var hp=Math.round(100*h.total/maxH),ep=h.total?Math.round(100*h.errors/h.total):0;
  return '<div class="bar" style="height:'+Math.max(hp,2)+'%" title="'+fmtTime(h.hour_start)+' 共'+h.total+'条 错误'+h.errors+'"><i style="height:'+ep+'%"></i></div>'}).join('');
 var maxL=Math.max.apply(null,LEVELS.map(function(l){return s.levels_24h[l]}).concat([1]));
 var levelBars=LEVELS.map(function(l){
  return '<div class="hbar"><span style="width:44px">'+badge(l)+'</span><div class="track"><div class="fill lv-'+l+'" style="width:'+Math.round(100*s.levels_24h[l]/maxL)+'%"></div></div><b>'+s.levels_24h[l]+'</b></div>'}).join('');
 var appCards=state.apps.map(function(a){
  return '<div class="card appcard" onclick="openAppLogs('+a.id+')"><div><span class="dot" style="background:'+esc(a.color)+'"></span><b>'+esc(a.name)+'</b> '
   +(a.enabled?'':'<span class="badge lv-verbose">已停用</span>')+'</div>'
   +'<div class="muted mono">'+esc(a.package_name)+' · '+esc(platLabel(a.platform))+'</div>'
   +'<div class="muted" style="margin-top:6px">今日 '+a.today_logs+' 条 · 24h错误 '+a.errors_24h+' · 崩溃 '+a.fatals_24h+' · 最后日志 '+ago(a.last_log_at)+'</div></div>'}).join('');
 var recent=d.recent_errors.map(function(l){return logRowHtml(l,true)}).join('')||'<div class="empty">近来没有错误，挺好 🎉</div>';
 $('#view').innerHTML=
  '<div class="grid stats">'
  +statCard(d.app_count,'应用数量')+statCard(s.today_logs,'今日日志')+statCard(s.last_24h,'近24小时')
  +statCard(s.errors_24h,'24h 错误/崩溃')+statCard(s.error_rate_24h+'%','24h 错误率')
  +statCard(s.devices_7d,'7天活跃设备')+'</div>'
  +'<h2>近24小时日志量</h2><div class="card"><div class="chartbox"><canvas id="hourlyChart"></canvas></div>'
  +'<div class="bars" id="hourlyFallback" style="display:none">'+bars+'</div></div>'
  +'<h2>近24小时级别分布</h2><div class="card"><div class="chartbox small"><canvas id="levelChart"></canvas></div>'
  +'<div id="levelFallback">'+levelBars+'</div></div>'
  +'<h2>应用</h2>'+(state.apps.length?'<div class="grid" style="grid-template-columns:repeat(auto-fill,minmax(260px,1fr))">'+appCards+'</div>'
    :'<div class="card empty">还没有应用，去「应用」页添加第一个软件吧</div>')
  +'<h2>最近错误</h2><div class="card" style="padding:4px 6px">'+recent+'</div>';
 bindLogRows(d.recent_errors);
 drawCharts(s);
}
function drawCharts(s){
 if(!window.Chart){var f=$('#hourlyFallback');if(f)f.style.display='flex';
  var c=$('#hourlyChart');if(c)c.parentElement.style.display='none';return}
 var lf=$('#levelFallback');if(lf)lf.style.display='none';
 var dark=document.documentElement.getAttribute('data-theme')==='dark';
 var grid=dark?'rgba(255,255,255,.08)':'rgba(0,0,0,.07)';
 var tick=dark?'#9aa1ad':'#6b7280';
 Chart.defaults.font.family='Inter,-apple-system,"PingFang SC",sans-serif';
 (state.charts||[]).forEach(function(ch){ch.destroy()});state.charts=[];
 var labels=s.hourly_24h.map(function(h){var d=new Date(h.hour_start);
  return String(d.getHours()).padStart(2,'0')+':00'});
 state.charts.push(new Chart($('#hourlyChart'),{type:'bar',
  data:{labels:labels,datasets:[
   {label:'日志量',data:s.hourly_24h.map(function(h){return h.total-h.errors}),
    backgroundColor:'rgba(245,166,35,.75)',borderRadius:4,stack:'a'},
   {label:'错误/崩溃',data:s.hourly_24h.map(function(h){return h.errors}),
    backgroundColor:'rgba(229,72,77,.9)',borderRadius:4,stack:'a'}]},
  options:{responsive:true,maintainAspectRatio:false,interaction:{mode:'index'},
   plugins:{legend:{labels:{color:tick,boxWidth:12}}},
   scales:{x:{stacked:true,grid:{display:false},ticks:{color:tick,maxTicksLimit:8}},
    y:{stacked:true,beginAtZero:true,grid:{color:grid},ticks:{color:tick,precision:0}}}}}));
 var colors={verbose:'#8a8f98',debug:'#5b8def',info:'#12a150',warn:'#e8890c',error:'#e5484d',fatal:'#8e1f6e'};
 state.charts.push(new Chart($('#levelChart'),{type:'doughnut',
  data:{labels:LEVELS.map(function(l){return LEVEL_CN[l]}),
   datasets:[{data:LEVELS.map(function(l){return s.levels_24h[l]}),
    backgroundColor:LEVELS.map(function(l){return colors[l]}),
    borderColor:dark?'#1a1d24':'#fff',borderWidth:2}]},
  options:{responsive:true,maintainAspectRatio:false,cutout:'62%',
   plugins:{legend:{position:'bottom',labels:{color:tick,boxWidth:12,padding:14}}}}}));
}
function statCard(n,t){return '<div class="card stat"><div class="n">'+n+'</div><div class="t">'+t+'</div></div>'}
function openAppLogs(id){state.logFilter={app_id:String(id),levels:[],q:'',tag:'',version:'',session_id:'',device_id:'',fingerprint:''};show('logs')}

// ---------- apps ----------
async function viewApps(){
 await loadApps();
 var cards=state.apps.map(function(a){
  return '<div class="card"><div class="row" style="justify-content:space-between"><div>'
   +'<span class="dot" style="background:'+esc(a.color)+'"></span><b style="font-size:16px">'+esc(a.name)+'</b> '
   +(a.enabled?'':'<span class="badge lv-verbose">已停用</span>')+'</div>'
   +'<div class="muted">'+esc(platLabel(a.platform))+' · 保留'+a.retention_days+'天</div></div>'
   +'<div class="mono muted" style="margin-top:4px">'+esc(a.package_name)+'</div>'
   +(a.description?'<div style="margin-top:4px">'+esc(a.description)+'</div>':'')
   +'<div class="muted" style="margin-top:6px">共 '+a.total_logs+' 条 · 今日 '+a.today_logs+' · 24h错误 '+a.errors_24h+' · 最后 '+ago(a.last_log_at)+'<br>密钥 '+esc(a.key_prefix)+'</div>'
   +'<div class="row" style="margin-top:12px">'
   +'<button class="btn small" onclick="openAppLogs('+a.id+')">看日志</button>'
   +'<button class="btn small ghost" onclick="appForm('+a.id+')">编辑</button>'
   +'<button class="btn small ghost" onclick="testLog('+a.id+')">发测试日志</button>'
   +'<button class="btn small ghost" onclick="rotateKey('+a.id+')">轮换密钥</button>'
   +'<button class="btn small ghost" onclick="clearLogs('+a.id+')">清空日志</button>'
   +'<button class="btn small danger" onclick="deleteApp('+a.id+')">删除</button></div></div>'}).join('');
 $('#view').innerHTML='<div class="row" style="justify-content:space-between"><h2 style="margin:0">应用（软件 / 游戏）</h2>'
  +'<button class="btn" onclick="appForm()">＋ 添加应用</button></div>'
  +'<p class="muted">每个应用一个包名和一把上传密钥，软件端拿密钥往这里发日志。</p>'
  +(state.apps.length?'<div class="grid" style="grid-template-columns:repeat(auto-fill,minmax(300px,1fr))">'+cards+'</div>'
    :'<div class="card empty">还没有应用，点右上角添加</div>');
}
function appForm(id){
 var a=id?state.apps.find(function(x){return x.id===id}):{name:'',package_name:'',platform:'android',description:'',color:'#f5a623',retention_days:30,webhook_url:'',webhook_levels:'fatal',enabled:true};
 var plats=PLATS;
 modal('<h2>'+(id?'编辑应用':'添加应用')+'</h2>'
  +'<label>软件名 *</label><input id="f_name" style="width:100%" value="'+esc(a.name)+'" placeholder="如 我的游戏">'
  +'<label>包名 *</label><input id="f_pkg" style="width:100%" value="'+esc(a.package_name)+'" placeholder="如 com.example.game">'
  +'<label>平台</label><select id="f_platform" style="width:100%">'
  +plats.map(function(p){return '<option value="'+p[0]+'" '+(a.platform===p[0]?'selected':'')+'>'+p[1]+'</option>'}).join('')+'</select>'
  +'<label>说明</label><input id="f_desc" style="width:100%" value="'+esc(a.description||'')+'">'
  +'<div class="row"><div style="flex:1"><label>颜色</label><input id="f_color" type="color" value="'+esc(a.color||'#f5a623')+'" style="width:100%;height:38px;padding:2px"></div>'
  +'<div style="flex:1"><label>日志保留天数</label><input id="f_ret" type="number" min="1" max="365" value="'+a.retention_days+'" style="width:100%"></div></div>'
  +'<label>Webhook 通知地址（可选，崩溃时 POST 通知）</label><input id="f_hook" style="width:100%" value="'+esc(a.webhook_url||'')+'" placeholder="https://...">'
  +'<label>Webhook 触发级别（逗号分隔）</label><input id="f_hooklv" style="width:100%" value="'+esc(a.webhook_levels||'fatal')+'">'
  +'<label class="switch" style="margin-top:14px"><input type="checkbox" id="f_enabled" '+(a.enabled?'checked':'')+'> 启用（停用后拒绝上传）</label>'
  +'<div class="row" style="margin-top:18px;justify-content:flex-end"><button class="btn ghost" onclick="closeModal()">取消</button>'
  +'<button class="btn" id="f_save">保存</button></div>');
 $('#f_save').onclick=async function(){
  var body={name:$('#f_name').value.trim(),package_name:$('#f_pkg').value.trim(),
   platform:$('#f_platform').value,description:$('#f_desc').value.trim(),color:$('#f_color').value,
   retention_days:Number($('#f_ret').value),webhook_url:$('#f_hook').value.trim(),
   webhook_levels:$('#f_hooklv').value.trim(),enabled:$('#f_enabled').checked};
  try{
   if(id){await api('/api/v1/apps/'+id,{method:'PUT',body:body});closeModal();toast('已保存');viewApps()}
   else{var d=await api('/api/v1/apps',{method:'POST',body:body});showKeyModal(d.app,d.api_key);await loadApps()}
  }catch(e){toast(e.message)}
 };
}
var SDK_LANGS=[
 ['curl','curl','',''],
 ['kotlin','Kotlin/Android','LogCenter.kt','LogCenter.init("KEY", BuildConfig.VERSION_NAME)\\nLogCenter.installCrashHandler()\\nLogCenter.info("app", "启动完成")'],
 ['java','Java','LogCenter.java','LogCenter.init("KEY", "1.0.0");\\nLogCenter.info("app", "启动完成");'],
 ['js','JavaScript/Node','logcenter.js','import { LogCenter } from "./logcenter.js"\\nLogCenter.init("KEY", "1.0.0")\\nLogCenter.installCrashHandler()\\nLogCenter.info("app", "启动完成")'],
 ['ts','TypeScript','logcenter.ts','import { LogCenter } from "./logcenter"\\nLogCenter.init("KEY", "1.0.0")\\nLogCenter.info("app", "启动完成")'],
 ['python','Python','logcenter.py','import logcenter\\nlogcenter.init("KEY", "1.0.0")\\nlogcenter.install_crash_handler()\\nlogcenter.info("app", "启动完成")'],
 ['csharp','C#/Unity','LogCenter.cs','LogCenter.Init("KEY", "1.0.0");\\nLogCenter.Info("app", "启动完成");\\n// Unity: Application.logMessageReceived += LogCenter.OnUnityLog;'],
 ['go','Go','logcenter.go','logcenter.Init("KEY", "1.0.0")\\nlogcenter.Info("app", "启动完成")'],
 ['rust','Rust','logcenter.rs','logcenter::init("KEY", "1.0.0");\\nlogcenter::install_panic_hook();\\nlogcenter::info("app", "启动完成");'],
 ['php','PHP','LogCenter.php','LogCenter::init("KEY", "1.0.0");\\nLogCenter::info("app", "启动完成");'],
 ['ruby','Ruby','logcenter.rb','LogCenter.init("KEY", "1.0.0")\\nLogCenter.info("app", "启动完成")'],
 ['swift','Swift/iOS','LogCenter.swift','LogCenter.init(key: "KEY", version: "1.0.0")\\nLogCenter.info("app", "启动完成")'],
 ['dart','Dart/Flutter','log_center.dart','LogCenter.init("KEY", "1.0.0");\\nLogCenter.info("app", "启动完成");'],
 ['cpp','C++','logcenter.hpp','#include "logcenter.hpp"\\nlogcenter::init("KEY", "1.0.0");\\nlogcenter::info("app", "启动完成");'],
 ['lua','Lua','logcenter.lua','local log = require("logcenter")\\nlog.init("KEY", "1.0.0")\\nlog.info("app", "启动完成")'],
 ['godot','Godot','LogCenter.gd','LogCenter.init("KEY", "1.0.0")\\nLogCenter.info("app", "启动完成")'],
 ['shell','Shell/Bash','logcenter.sh','. ./logcenter.sh\\nlc_init "KEY" "1.0.0"\\nlc_info app "启动完成"'],
 ['powershell','PowerShell','logcenter.ps1','. .\\logcenter.ps1\\nInitialize-LogCenter -Key "KEY" -Version "1.0.0"\\nWrite-LcInfo app "启动完成"']
];
function snippet(kind,key){
 var origin=location.origin;
 if(kind==='curl')return 'curl -X POST '+origin+'/api/v1/ingest -H "Authorization: Bearer '+key+'" -H "Content-Type: application/json" -d \\'{"level":"info","tag":"app","message":"hello","app_version":"1.0.0"}\\'';
 var lang=SDK_LANGS.find(function(l){return l[0]===kind});
 if(!lang)return '';
 return '// 1. 下载 SDK 单文件: '+origin+'/sdk/'+lang[2]+'\\n// 2. 放进项目，初始化后即可打日志：\\n'
  +lang[3].replace(/KEY/g,key);
}
function showKeyModal(app,key){
 modal('<h2>应用已创建：'+esc(app.name)+'</h2>'
  +'<p class="muted">包名 <span class="mono">'+esc(app.package_name)+'</span></p>'
  +'<label>应用密钥（只显示这一次，请保存）</label>'
  +'<div class="row"><input id="keyVal" readonly value="'+esc(key)+'" class="mono" style="flex:1">'
  +'<button class="btn small" onclick="copyText(document.getElementById(\\'keyVal\\').value)">复制</button></div>'
  +'<label>接入代码（选语言，SDK 单文件，点查看直接在网页读）</label>'
  +'<div class="row"><select id="snipSel" style="flex:1">'
  +SDK_LANGS.map(function(l){return '<option value="'+l[0]+'">'+l[1]+'</option>'}).join('')
  +'</select><a class="btn small ghost" id="snipDl" href="#" target="_blank">查看 SDK</a></div>'
  +'<pre id="snip"></pre>'
  +'<div class="row" style="justify-content:flex-end"><button class="btn" onclick="closeModal();viewApps()">完成</button></div>',true);
 function setSnip(k){$('#snip').textContent=snippet(k,key);
  var lang=SDK_LANGS.find(function(l){return l[0]===k});
  var dl=$('#snipDl');
  if(lang&&lang[2]){dl.href=location.origin+'/sdk/'+lang[2];dl.style.display=''}
  else dl.style.display='none'}
 $('#snipSel').onchange=function(e){setSnip(e.target.value)};
 setSnip('curl');
}
async function rotateKey(id){
 if(!confirm('轮换后旧密钥立即失效，软件端要换新密钥。确定？'))return;
 try{var d=await api('/api/v1/apps/'+id+'/rotate-key',{method:'POST'});
  var a=state.apps.find(function(x){return x.id===id});showKeyModal(a,d.api_key);await loadApps();
 }catch(e){toast(e.message)}
}
async function testLog(id){
 try{await api('/api/v1/apps/'+id+'/test-log',{method:'POST'});toast('测试日志已发送，去看日志');openAppLogs(id)}
 catch(e){toast(e.message)}
}
async function clearLogs(id){
 if(!confirm('清空该应用全部日志？不可恢复。'))return;
 try{var d=await api('/api/v1/apps/'+id+'/logs',{method:'DELETE'});toast('已删除 '+d.deleted+' 条');viewApps()}
 catch(e){toast(e.message)}
}
async function deleteApp(id){
 var a=state.apps.find(function(x){return x.id===id});
 if(!confirm('删除应用「'+a.name+'」和它的全部日志？不可恢复。'))return;
 try{await api('/api/v1/apps/'+id,{method:'DELETE'});toast('已删除');viewApps()}catch(e){toast(e.message)}
}
// ---------- logs ----------
function logRowHtml(l,showApp){
 return '<div class="logrow" data-id="'+l.id+'"><div class="row" style="gap:7px">'+badge(l.level)
  +(l.tag?'<span class="chip" style="cursor:default">'+esc(l.tag)+'</span>':'')
  +'<span class="muted">'+fmtTime(l.created_at)+'</span>'
  +(showApp?'<span class="muted">'+esc(l.app_name)+'</span>':'')
  +(l.app_version?'<span class="muted">v'+esc(l.app_version)+'</span>':'')
  +(l.device_model?'<span class="muted">'+esc(l.device_model)+'</span>':'')
  +'</div><div class="logmsg">'+esc(l.message)+'</div></div>';
}
var logCache={};
function bindLogRows(logs){
 logs.forEach(function(l){logCache[l.id]=l});
 document.querySelectorAll('.logrow').forEach(function(r){
  r.onclick=function(){logDetail(logCache[r.dataset.id])}});
}
function logDetail(l){
 if(!l)return;
 var extra=l.extra?(typeof l.extra==='string'?l.extra:JSON.stringify(l.extra,null,2)):'';
 modal('<div class="row">'+badge(l.level)+'<b>'+esc(l.app_name)+'</b><span class="muted mono">'+esc(l.package_name)+'</span></div>'
  +'<p style="word-break:break-word;font-size:16px">'+esc(l.message)+'</p>'
  +'<div class="kv"><b>时间</b><span>'+fmtTime(l.created_at)+'（'+ago(l.created_at)+'）</span>'
  +'<b>标签</b><span>'+esc(l.tag||'-')+'</span><b>版本</b><span>'+esc(l.app_version||'-')+'</span>'
  +'<b>设备</b><span>'+esc(l.device_model||'-')+' '+esc(l.os||'')+'</span>'
  +'<b>设备ID</b><span class="mono">'+esc(l.device_id||'-')+'</span>'
  +'<b>会话</b><span class="mono">'+esc(l.session_id||'-')+'</span>'
  +'<b>用户</b><span class="mono">'+esc(l.user_id||'-')+'</span>'
  +'<b>地区</b><span>'+esc(l.country||'-')+'</span>'
  +'<b>问题指纹</b><span class="mono">'+esc(l.fingerprint||'-')+'</span></div>'
  +(l.stack?'<label>堆栈</label><pre>'+esc(l.stack)+'</pre>':'')
  +(extra?'<label>附加数据</label><pre>'+esc(extra)+'</pre>':'')
  +'<div class="row" style="margin-top:14px">'
  +(l.session_id?'<button class="btn small ghost" onclick="filterLogs(\\'session_id\\',\\''+esc(l.session_id)+'\\','+l.app_id+')">同会话日志</button>':'')
  +(l.device_id?'<button class="btn small ghost" onclick="filterLogs(\\'device_id\\',\\''+esc(l.device_id)+'\\','+l.app_id+')">同设备日志</button>':'')
  +(l.fingerprint?'<button class="btn small ghost" onclick="filterLogs(\\'fingerprint\\',\\''+esc(l.fingerprint)+'\\','+l.app_id+')">同类问题</button>':'')
  +'<button class="btn small ghost" onclick="copyText(JSON.stringify(logCache['+l.id+'],null,2))">复制 JSON</button>'
  +'<button class="btn small danger" onclick="deleteLog('+l.id+')">删除</button>'
  +'<button class="btn small" onclick="closeModal()">关闭</button></div>',true);
}
function filterLogs(field,value,appId){
 state.logFilter={app_id:String(appId||''),levels:[],q:'',tag:'',version:'',session_id:'',device_id:'',fingerprint:''};
 state.logFilter[field]=value;closeModal();show('logs');
}
async function deleteLog(id){
 if(!confirm('删除这条日志？'))return;
 try{await api('/api/v1/logs/'+id,{method:'DELETE'});closeModal();toast('已删除');show(state.view)}
 catch(e){toast(e.message)}
}
function logQueryParams(){
 var f=state.logFilter,p=new URLSearchParams();
 if(f.app_id)p.set('app_id',f.app_id);
 if(f.levels.length)p.set('level',f.levels.join(','));
 ['q','tag','version','session_id','device_id','fingerprint'].forEach(function(k){if(f[k])p.set(k,f[k])});
 return p;
}
async function viewLogs(){
 await loadApps();var f=state.logFilter;
 var appOpts='<option value="">全部应用</option>'+state.apps.map(function(a){
  return '<option value="'+a.id+'" '+(String(a.id)===f.app_id?'selected':'')+'>'+esc(a.name)+'（'+esc(a.package_name)+'）</option>'}).join('');
 var levelChips=LEVELS.map(function(l){
  var on=f.levels.includes(l);
  return '<button class="chip'+(on?' on lv-'+l:'')+'" data-level="'+l+'">'+LEVEL_CN[l]+'</button>'}).join('');
 var activeFilters=['session_id','device_id','fingerprint'].filter(function(k){return f[k]})
  .map(function(k){return '<span class="chip on" style="background:var(--accent)">'+k+'='+esc(f[k])+' ✕</span>'}).join('');
 $('#view').innerHTML='<h2>日志</h2><div class="card">'
  +'<div class="row"><select id="lf_app" style="flex:1;min-width:180px">'+appOpts+'</select>'
  +'<input id="lf_q" placeholder="搜索关键词" value="'+esc(f.q)+'" style="flex:1;min-width:140px">'
  +'<button class="btn" id="lf_search">查询</button></div>'
  +'<div class="row" style="margin-top:10px">'+levelChips+activeFilters+'</div>'
  +'<div class="row" style="margin-top:10px"><input id="lf_tag" placeholder="标签" value="'+esc(f.tag)+'" style="width:110px">'
  +'<input id="lf_version" placeholder="版本" value="'+esc(f.version)+'" style="width:110px">'
  +'<label class="switch"><input type="checkbox" id="lf_live"> 实时追踪</label>'
  +'<span style="flex:1"></span>'
  +'<button class="btn small ghost" id="lf_csv">导出 CSV</button>'
  +'<button class="btn small ghost" id="lf_json">导出 JSON</button></div></div>'
  +'<div class="card" style="padding:4px 6px;margin-top:12px" id="logList"><div class="empty">加载中…</div></div>'
  +'<div style="text-align:center;margin-top:14px"><button class="btn ghost" id="lf_more" style="display:none">加载更多</button></div>';
 function collect(){
  f.app_id=$('#lf_app').value;f.q=$('#lf_q').value.trim();
  f.tag=$('#lf_tag').value.trim();f.version=$('#lf_version').value.trim();
 }
 $('#lf_search').onclick=function(){collect();state.logCursor=null;fetchLogs(false)};
 $('#lf_q').onkeydown=function(e){if(e.key==='Enter')$('#lf_search').click()};
 document.querySelectorAll('[data-level]').forEach(function(c){c.onclick=function(){
  var l=c.dataset.level,i=f.levels.indexOf(l);
  if(i>=0)f.levels.splice(i,1);else f.levels.push(l);
  collect();viewLogs()}});
 $('#lf_more').onclick=function(){fetchLogs(true)};
 $('#lf_live').onchange=function(e){if(e.target.checked)startLive();else stopLive()};
 $('#lf_csv').onclick=function(){collect();location.href='/api/v1/logs/export?format=csv&'+logQueryParams()};
 $('#lf_json').onclick=function(){collect();location.href='/api/v1/logs/export?format=json&'+logQueryParams()};
 state.logCursor=null;fetchLogs(false);
}
async function fetchLogs(append){
 var p=logQueryParams();p.set('limit','50');
 if(append&&state.logCursor)p.set('cursor',state.logCursor);
 try{
  var d=await api('/api/v1/logs?'+p);
  state.logCursor=d.next_cursor;
  if(d.logs.length)state.logSince=Math.max(state.logSince,d.logs[0].id);
  var html=d.logs.map(function(l){return logRowHtml(l,!state.logFilter.app_id)}).join('');
  var list=$('#logList');if(!list)return;
  if(append)list.insertAdjacentHTML('beforeend',html);
  else list.innerHTML=html||'<div class="empty">没有符合条件的日志</div>';
  bindLogRows(d.logs);
  var more=$('#lf_more');if(more)more.style.display=d.next_cursor?'':'none';
 }catch(e){toast(e.message)}
}
function startLive(){
 stopLive();toast('实时追踪中，新日志会自动出现');
 state.liveTimer=setInterval(async function(){
  var p=logQueryParams();p.set('limit','50');p.set('since_id',String(state.logSince||0));
  try{var d=await api('/api/v1/logs?'+p);
   if(d.logs.length){state.logSince=d.next_since_id;
    var list=$('#logList');if(!list)return stopLive();
    var empty=list.querySelector('.empty');if(empty)list.innerHTML='';
    list.insertAdjacentHTML('afterbegin',d.logs.slice().reverse()
     .map(function(l){return logRowHtml(l,!state.logFilter.app_id)}).join(''));
    bindLogRows(d.logs)}
  }catch(e){}
 },3000);
}
function stopLive(){if(state.liveTimer){clearInterval(state.liveTimer);state.liveTimer=null}}

// ---------- issues ----------
async function viewIssues(){
 await loadApps();
 var tabs=[['open','未处理'],['resolved','已解决'],['ignored','已忽略'],['all','全部']];
 $('#view').innerHTML='<h2>问题分组</h2><p class="muted">相同错误/崩溃自动合并成一组，按最近发生排序。</p>'
  +'<div class="row"><select id="iss_app"><option value="">全部应用</option>'
  +state.apps.map(function(a){return '<option value="'+a.id+'" '+(String(a.id)===state.issueApp?'selected':'')+'>'+esc(a.name)+'</option>'}).join('')
  +'</select>'+tabs.map(function(t){return '<button class="chip'+(state.issueStatus===t[0]?' on':'')+'" data-st="'+t[0]+'" style="'+(state.issueStatus===t[0]?'background:var(--accent)':'')+'">'+t[1]+'</button>'}).join('')
  +'</div><div id="issList" style="margin-top:12px"><div class="empty">加载中…</div></div>';
 $('#iss_app').onchange=function(e){state.issueApp=e.target.value;viewIssues()};
 document.querySelectorAll('[data-st]').forEach(function(c){c.onclick=function(){state.issueStatus=c.dataset.st;viewIssues()}});
 var p=new URLSearchParams({status:state.issueStatus,limit:'50'});
 if(state.issueApp)p.set('app_id',state.issueApp);
 var d=await api('/api/v1/issues?'+p);
 if(!d.issues.length){$('#issList').innerHTML='<div class="card empty">这里没有问题 🎉</div>';return}
 $('#issList').innerHTML='<div class="grid">'+d.issues.map(function(it){
  var s=it.sample||{};
  return '<div class="card"><div class="row">'+badge(s.level||'error')+'<b>'+esc(it.app_name)+'</b>'
   +'<span class="muted mono">'+esc(it.package_name)+'</span><span style="flex:1"></span>'
   +'<b style="font-size:20px">'+it.count+'</b><span class="muted">次</span></div>'
   +'<p style="word-break:break-word;margin:8px 0">'+esc(s.message||'')+'</p>'
   +'<div class="muted">首次 '+fmtTime(it.first_seen)+' · 最近 '+ago(it.last_seen)+' · 影响设备 '+it.devices+' 台 · 版本 '+it.versions+' 个'
   +(it.note?' · 备注：'+esc(it.note):'')+'</div>'
   +(s.stack?'<pre>'+esc(s.stack.split('\\n').slice(0,6).join('\\n'))+'</pre>':'')
   +'<div class="row" style="margin-top:10px">'
   +'<button class="btn small ghost" onclick="filterLogs(\\'fingerprint\\',\\''+it.fingerprint+'\\','+it.app_id+')">看全部日志</button>'
   +(it.status!=='resolved'?'<button class="btn small" onclick="setIssue(\\''+it.fingerprint+'\\',\\'resolved\\')">标记已解决</button>':'')
   +(it.status!=='ignored'?'<button class="btn small ghost" onclick="setIssue(\\''+it.fingerprint+'\\',\\'ignored\\')">忽略</button>':'')
   +(it.status!=='open'?'<button class="btn small ghost" onclick="setIssue(\\''+it.fingerprint+'\\',\\'open\\')">重新打开</button>':'')
   +'</div></div>'}).join('')+'</div>';
}
async function setIssue(fp,status){
 var note='';
 if(status==='resolved')note=prompt('备注（可选，如已在 1.2.1 修复）')||'';
 try{await api('/api/v1/issues/'+fp+'/status',{method:'POST',body:{status:status,note:note}});
  toast('已更新');viewIssues()}catch(e){toast(e.message)}
}
// ---------- terminal ----------
function viewTerminal(){
 $('#view').innerHTML='<h2>终端</h2><p class="muted">网页版 CLI，和 logctl 命令行工具命令基本一致。输入 help 查看命令。</p>'
  +'<div class="term" id="term"></div>'
  +'<div class="terminput"><input id="termIn" placeholder="输入命令，如 summary / apps / logs com.example.app error" autocomplete="off">'
  +'<button class="btn" id="termRun">执行</button></div>';
 termPrint('日志中心终端 · 输入 help 查看命令','ok');
 var input=$('#termIn');input.focus();
 function run(){var cmd=input.value.trim();if(!cmd)return;
  state.termHistory.unshift(cmd);state.termIdx=-1;input.value='';
  termPrint('$ '+cmd,'cmd');termExec(cmd).catch(function(e){termPrint('错误: '+e.message,'err')})}
 $('#termRun').onclick=run;
 input.onkeydown=function(e){
  if(e.key==='Enter')run();
  else if(e.key==='ArrowUp'){e.preventDefault();
   if(state.termIdx<state.termHistory.length-1){state.termIdx++;input.value=state.termHistory[state.termIdx]}}
  else if(e.key==='ArrowDown'){e.preventDefault();
   if(state.termIdx>0){state.termIdx--;input.value=state.termHistory[state.termIdx]}else{state.termIdx=-1;input.value=''}}};
 return Promise.resolve();
}
function termPrint(text,cls){
 var t=$('#term');if(!t)return;
 var div=document.createElement('div');if(cls)div.className=cls;
 div.textContent=text;t.appendChild(div);t.scrollTop=t.scrollHeight;
}
function termLogLine(l){
 return fmtTime(l.created_at)+' ['+(LEVEL_CN[l.level]||l.level)+'] '+(l.tag?'('+l.tag+') ':'')
  +l.app_name+' '+(l.app_version?'v'+l.app_version+' ':'')+l.message;
}
async function termExec(cmdline){
 var parts=cmdline.split(/\\s+/);var cmd=parts[0].toLowerCase();var arg=parts[1]||'';
 if(cmd==='help'){
  termPrint(['命令列表:',
   '  health                      健康检查',
   '  summary [包名]              一句话摘要',
   '  apps                        应用列表',
   '  stats [包名]                统计',
   '  logs [包名|all] [级别] [条数]  查日志，如 logs com.example.app error 20',
   '  tail [包名]                 实时追踪（输入 stop 停止）',
   '  issues [包名]               未处理问题组',
   '  resolve <指纹>              标记问题已解决',
   '  ignore <指纹>               忽略问题',
   '  test <应用ID>               发一条测试日志',
   '  clear                       清屏'].join('\\n'));
 }else if(cmd==='clear'){$('#term').innerHTML=''}
 else if(cmd==='stop'){state.tailStop=true;termPrint('已停止追踪','ok')}
 else if(cmd==='health'){var h=await api('/health');termPrint('服务正常 · 版本 '+h.version+' · '+h.time,'ok')}
 else if(cmd==='apps'){await loadApps();
  if(!state.apps.length)termPrint('（还没有应用）');
  state.apps.forEach(function(a){termPrint('#'+a.id+' '+a.name+'  '+a.package_name+'  ['+a.platform+'] 今日'+a.today_logs+'条 24h错误'+a.errors_24h+(a.enabled?'':' （已停用）'))})}
 else if(cmd==='summary'){
  var d=await api('/api/v1/agent/summary'+(arg?'?package_name='+encodeURIComponent(arg):''));
  termPrint(d.summary_text,'ok')}
 else if(cmd==='stats'){
  var app=arg?state.apps.find(function(a){return a.package_name===arg}):null;
  if(arg&&!app){await loadApps();app=state.apps.find(function(a){return a.package_name===arg})}
  var d2=await api(app?'/api/v1/apps/'+app.id+'/stats':'/api/v1/stats/overview');
  var s=d2.stats;
  termPrint('总日志 '+s.total_logs+' · 今日 '+s.today_logs+' · 24h '+s.last_24h+'（前24h '+s.prev_24h+'）');
  termPrint('24h错误 '+s.errors_24h+' · 崩溃 '+s.fatals_24h+' · 错误率 '+s.error_rate_24h+'% · 7天设备 '+s.devices_7d);
  termPrint('级别: '+LEVELS.map(function(l){return LEVEL_CN[l]+' '+s.levels_24h[l]}).join(' / '))}
 else if(cmd==='logs'||cmd==='tail'){
  var p=new URLSearchParams({limit:cmd==='logs'?(parts[3]||'30'):'1'});
  if(arg&&arg!=='all')p.set('package_name',arg);
  if(parts[2])p.set('level',parts[2]);
  var d3=await api('/api/v1/logs?'+p);
  if(cmd==='logs'){
   if(!d3.logs.length)termPrint('（没有日志）');
   d3.logs.slice().reverse().forEach(function(l){termPrint(termLogLine(l),l.level==='error'||l.level==='fatal'?'err':'')});
  }else{
   termPrint('实时追踪中… 输入 stop 停止','ok');state.tailStop=false;
   var since=d3.logs.length?d3.logs[0].id:0;
   (async function loop(){
    while(!state.tailStop&&$('#term')){
     await new Promise(function(r){setTimeout(r,3000)});
     var pp=new URLSearchParams({limit:'50',since_id:String(since)});
     if(arg&&arg!=='all')pp.set('package_name',arg);
     try{var dd=await api('/api/v1/logs?'+pp);
      if(dd.logs.length){since=dd.next_since_id;
       dd.logs.forEach(function(l){termPrint(termLogLine(l),l.level==='error'||l.level==='fatal'?'err':'')})}
     }catch(e){}
    }
   })();
  }
 }
 else if(cmd==='issues'){
  var d4=await api('/api/v1/issues?status=open'+(arg?'&package_name='+encodeURIComponent(arg):''));
  if(!d4.issues.length)termPrint('没有未处理问题 🎉','ok');
  d4.issues.forEach(function(it){termPrint(it.fingerprint+'  '+it.app_name+'  '+it.count+'次  最近'+ago(it.last_seen)+'  '+((it.sample||{}).message||''),'err')})}
 else if(cmd==='resolve'||cmd==='ignore'){
  if(!arg)return termPrint('用法: '+cmd+' <指纹>','err');
  await api('/api/v1/issues/'+arg+'/status',{method:'POST',body:{status:cmd==='resolve'?'resolved':'ignored'}});
  termPrint('已标记','ok')}
 else if(cmd==='test'){
  if(!arg)return termPrint('用法: test <应用ID>（apps 命令看 ID）','err');
  await api('/api/v1/apps/'+arg+'/test-log',{method:'POST'});termPrint('测试日志已发送','ok')}
 else termPrint('未知命令: '+cmd+'（输入 help）','err');
}

// ---------- docs ----------
async function viewDocs(){
 var md=await (await fetch('/docs')).text();
 $('#view').innerHTML='<div class="card docs">'+mdToHtml(md)+'</div>';
}
function mdToHtml(md){
 var lines=md.split('\\n'),html='',inCode=false,code=[],inTable=false;
 function inline(s){return esc(s).replace(/\\*\\*([^*]+)\\*\\*/g,'<b>$1</b>')
  .replace(/\u0060([^\u0060]+)\u0060/g,'<code class="mono">$1</code>')
  .replace(/\\[([^\\]]+)\\]\\((https?:[^)]+)\\)/g,'<a href="$2" target="_blank">$1</a>')}
 for(var i=0;i<lines.length;i++){
  var line=lines[i];
  if(line.startsWith('\\u0060\\u0060\\u0060')){
   if(inCode){html+='<pre>'+esc(code.join('\\n'))+'</pre>';code=[];inCode=false}
   else inCode=true;continue}
  if(inCode){code.push(line);continue}
  if(/^\\|.*\\|$/.test(line)){
   if(/^\\|[\\s|:-]+\\|$/.test(line))continue;
   var cells=line.split('|').slice(1,-1).map(function(c){return '<td>'+inline(c.trim())+'</td>'}).join('');
   if(!inTable){html+='<table>';inTable=true}
   html+='<tr>'+cells+'</tr>';continue}
  if(inTable){html+='</table>';inTable=false}
  if(line.startsWith('# '))html+='<h1>'+inline(line.slice(2))+'</h1>';
  else if(line.startsWith('## '))html+='<h2>'+inline(line.slice(3))+'</h2>';
  else if(line.startsWith('### '))html+='<h3>'+inline(line.slice(4))+'</h3>';
  else if(line.startsWith('- '))html+='<div>• '+inline(line.slice(2))+'</div>';
  else if(line.trim())html+='<p>'+inline(line)+'</p>';
 }
 if(inTable)html+='</table>';
 if(inCode)html+='<pre>'+esc(code.join('\\n'))+'</pre>';
 return html;
}

// ---------- settings ----------
async function viewSettings(){
 var tokens=(await api('/api/v1/admin/agent-tokens')).tokens;
 $('#view').innerHTML='<h2>设置</h2>'
  +'<div class="card"><h2 style="margin-top:0">AI Agent 令牌</h2>'
  +'<p class="muted">给 AI Agent / CLI 终端用。read 只读，write 可建应用、改问题状态。令牌只显示一次。</p>'
  +(tokens.length?tokens.map(function(t){
    return '<div class="row" style="justify-content:space-between;border-bottom:1px solid var(--border);padding:8px 0">'
     +'<div><b>'+esc(t.name)+'</b> <span class="badge '+(t.scope==='write'?'lv-warn':'lv-info')+'">'+t.scope+'</span>'
     +'<div class="muted mono">'+esc(t.token_prefix)+' · 创建 '+fmtTime(t.created_at)+' · 最后使用 '+(t.last_used_at?ago(t.last_used_at):'从未')+'</div></div>'
     +'<button class="btn small danger" onclick="revokeToken('+t.id+')">吊销</button></div>'}).join('')
   :'<div class="empty">还没有 Agent 令牌</div>')
  +'<div class="row" style="margin-top:14px"><input id="tk_name" placeholder="令牌名称，如 奶龙" style="flex:1">'
  +'<select id="tk_scope"><option value="read">read 只读</option><option value="write">write 可写</option></select>'
  +'<button class="btn" id="tk_create">创建令牌</button></div></div>'
  +'<div class="card" style="margin-top:14px"><h2 style="margin-top:0">MCP 接入（Streamable HTTP）</h2>'
  +'<p class="muted">端点 <span class="mono">'+location.origin+'/mcp</span>，带 Authorization 鉴权。用上面创建的 Agent 令牌填进客户端配置：</p>'
  +'<pre>{\\n  "mcpServers": {\\n    "log-center": {\\n      "type": "streamable-http",\\n      "url": "'+location.origin+'/mcp",\\n      "headers": { "Authorization": "Bearer lc_agent_你的令牌" }\\n    }\\n  }\\n}</pre></div>'
  +'<div class="card" style="margin-top:14px"><h2 style="margin-top:0">修改管理员密码</h2>'
  +'<label>旧密码</label><input id="old_pw" type="password" style="width:100%">'
  +'<label>新密码</label><input id="new_pw" type="password" style="width:100%">'
  +'<div style="margin-top:14px"><button class="btn" id="pw_btn">修改密码</button></div></div>'
  +'<div class="card" style="margin-top:14px"><h2 style="margin-top:0">维护</h2>'
  +'<p class="muted">过期日志每天凌晨 3:30 按各应用保留天数自动清理，也可以立即清理。</p>'
  +'<div class="row"><button class="btn ghost" id="cleanup_btn">立即清理过期日志</button>'
  +'<a class="btn ghost" href="/llms.txt" target="_blank">Agent 指南 llms.txt</a>'
  +'<a class="btn ghost" href="/openapi.json" target="_blank">OpenAPI</a>'
  +'<a class="btn ghost" href="/docs" target="_blank">接入文档</a></div></div>';
 $('#tk_create').onclick=async function(){
  try{var d=await api('/api/v1/admin/agent-tokens',{method:'POST',
    body:{name:$('#tk_name').value.trim()||'agent',scope:$('#tk_scope').value}});
   modal('<h2>Agent 令牌已创建</h2><p class="muted">只显示这一次，请保存。CLI 用法：</p>'
    +'<div class="row"><input id="tkVal" readonly class="mono" style="flex:1" value="'+esc(d.token)+'">'
    +'<button class="btn small" onclick="copyText(document.getElementById(\\'tkVal\\').value)">复制</button></div>'
    +'<pre>export LOG_CENTER_URL='+location.origin+'\\nexport LOG_CENTER_TOKEN='+esc(d.token)+'\\nlogctl summary</pre>'
    +'<div class="row" style="justify-content:flex-end"><button class="btn" onclick="closeModal();viewSettings()">完成</button></div>');
  }catch(e){toast(e.message)}};
 $('#pw_btn').onclick=async function(){
  try{await api('/api/v1/auth/change-password',{method:'POST',
    body:{old_password:$('#old_pw').value,new_password:$('#new_pw').value}});
   toast('密码已修改')}catch(e){toast(e.message)}};
 $('#cleanup_btn').onclick=async function(){
  try{var d=await api('/api/v1/admin/cleanup',{method:'POST'});
   toast('清理完成，删除 '+d.deleted+' 条')}catch(e){toast(e.message)}};
}
async function revokeToken(id){
 if(!confirm('吊销这个令牌？使用它的 Agent/CLI 会立即失效。'))return;
 try{await api('/api/v1/admin/agent-tokens/'+id,{method:'DELETE'});toast('已吊销');viewSettings()}
 catch(e){toast(e.message)}
}
boot();

</script>
</body>
</html>`;
