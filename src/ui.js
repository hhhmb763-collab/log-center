// Web UI served at /. Vanilla JS SPA, no build step.
// Full redesign 2026-12-21: sidebar shell + bottom tab bar (mobile), Impeccable
// paper/ink/gold design system, Emil motion rules. CDN: Inter, Chart.js, Lucide.
export const UI_HTML = `<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>日志中心</title>
<link rel="preconnect" href="https://cdn.jsdelivr.net" crossorigin>
<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/@fontsource/inter@5.1.0/index.css">
<script defer src="https://cdn.jsdelivr.net/npm/chart.js@4.4.1/dist/chart.umd.min.js"></script>
<script defer src="https://cdn.jsdelivr.net/npm/lucide@0.469.0/dist/umd/lucide.min.js"></script>
<style>
:root{
 --bg:#f4f3ef;--panel:#fffefb;--panel2:#efede7;--ink:#1b1915;--muted:#6f6a5f;--faint:#8f897d;
 --line:rgba(27,25,21,.09);--line2:rgba(27,25,21,.17);
 --gold:#e8a317;--gold2:#f5b52e;--gold-deep:#a96f06;--on-gold:#251b02;
 --side:#171512;--side-text:#d8d2c4;--side-muted:#8f897d;
 --red:#d92d20;--green:#178a4c;--blue:#3d6fb4;
 --shadow:0 1px 2px rgba(27,25,21,.05),0 8px 24px rgba(27,25,21,.05);
 --shadow-lg:0 28px 72px rgba(20,18,14,.28);
 --ease-out:cubic-bezier(.23,1,.32,1);--ease:cubic-bezier(.4,0,.2,1);
}
html[data-theme=dark]{
 --bg:#100f0e;--panel:#1a1917;--panel2:#232220;--ink:#ede9df;--muted:#a49d8f;--faint:#7e786c;
 --line:rgba(237,233,223,.09);--line2:rgba(237,233,223,.19);
 --gold-deep:#f0b63c;--side:#0c0b0a;--shadow:none;--shadow-lg:0 28px 72px rgba(0,0,0,.6);
}
*{box-sizing:border-box}
html{scrollbar-gutter:stable}
body{margin:0;background:var(--bg);color:var(--ink);font-size:15px;line-height:1.55;
 font-family:Inter,-apple-system,"PingFang SC","Microsoft YaHei",sans-serif;
 -webkit-font-smoothing:antialiased}
::selection{background:rgba(232,163,23,.35)}
a{color:var(--gold-deep);text-decoration:none}
a:hover{text-decoration:underline;text-underline-offset:3px}
button{font-family:inherit;cursor:pointer}
:focus-visible{outline:2px solid var(--gold);outline-offset:2px}
.muted{color:var(--muted);font-size:13px}
.mono{font-family:ui-monospace,"SF Mono",Menlo,Consolas,monospace;font-size:12.5px;word-break:break-all}
.row{display:flex;gap:10px;flex-wrap:wrap;align-items:center}
.spacer{flex:1}

/* ---------- app shell ---------- */
.shell{display:flex;min-height:100vh}
.side{position:sticky;top:0;height:100vh;width:228px;flex:none;display:flex;flex-direction:column;
 background:var(--side);color:var(--side-text);padding:20px 14px 16px}
.brand{display:flex;align-items:center;gap:10px;padding:2px 8px 18px;border-bottom:1px solid rgba(255,255,255,.08)}
.brand .mark{width:34px;height:34px;border-radius:10px;background:var(--gold);color:var(--on-gold);
 display:grid;place-items:center;box-shadow:inset 0 -2px 0 rgba(0,0,0,.16)}
.brand .mark svg{width:19px;height:19px}
.brand b{font-size:17px;letter-spacing:.02em;color:#f2eee3}
.brand b em{font-style:normal;color:var(--gold2)}
.brand small{display:block;color:var(--side-muted);font-size:11px;letter-spacing:.14em;margin-top:1px}
.sidenav{display:flex;flex-direction:column;gap:2px;margin-top:16px;flex:1}
.sidenav button{display:flex;align-items:center;gap:11px;background:none;border:0;text-align:left;
 color:var(--side-muted);padding:10px 12px;border-radius:10px;font-size:14.5px;position:relative;
 transition:background-color .15s var(--ease),color .15s var(--ease),transform .12s var(--ease-out)}
.sidenav button svg{width:17px;height:17px;flex:none}
.sidenav button:hover{color:#f2eee3;background:rgba(255,255,255,.05)}
.sidenav button:active{transform:scale(.98)}
.sidenav button.on{background:rgba(232,163,23,.14);color:var(--gold2);font-weight:650}
.sidenav button.on:before{content:"";position:absolute;left:-14px;top:9px;bottom:9px;width:3px;
 border-radius:3px;background:var(--gold)}
.sidefoot{border-top:1px solid rgba(255,255,255,.08);padding-top:12px;display:flex;flex-direction:column;gap:2px}
.sidefoot button{display:flex;align-items:center;gap:11px;background:none;border:0;text-align:left;
 color:var(--side-muted);padding:9px 12px;border-radius:10px;font-size:14px;
 transition:background-color .15s var(--ease),color .15s var(--ease)}
.sidefoot button svg{width:16px;height:16px}
.sidefoot button:hover{color:#f2eee3;background:rgba(255,255,255,.05)}
.maincol{flex:1;min-width:0;display:flex;flex-direction:column}
.topbar{position:sticky;top:0;z-index:20;display:flex;align-items:center;gap:14px;
 padding:16px 28px 13px;border-bottom:1px solid var(--line);
 background:color-mix(in srgb,var(--bg) 84%,transparent);
 backdrop-filter:blur(14px) saturate(1.4);-webkit-backdrop-filter:blur(14px) saturate(1.4)}
.topbar h1{font-size:20px;margin:0;letter-spacing:-.01em;line-height:1.25}
.topbar p{margin:1px 0 0;color:var(--muted);font-size:13px}
.brand-mini{display:none;align-items:center;gap:8px;font-weight:700}
.brand-mini .mark{width:28px;height:28px;border-radius:8px;background:var(--gold);color:var(--on-gold);
 display:grid;place-items:center}
.brand-mini .mark svg{width:16px;height:16px}
main{padding:22px 28px 72px;max-width:1180px;width:100%;margin:0 auto}
.tabbar{display:none}

/* ---------- panels & stats ---------- */
.panel{background:var(--panel);border:1px solid var(--line);border-radius:16px;
 box-shadow:var(--shadow);animation:rise .34s var(--ease-out) both}
@keyframes rise{from{opacity:0;transform:translateY(6px)}to{opacity:1;transform:none}}
.panel-pad{padding:20px}
.panel-head{display:flex;align-items:center;gap:10px;padding:16px 20px 0}
.panel-head h3{margin:0;font-size:15px;font-weight:650}
.panel-head .muted{margin-left:auto}
.section-title{font-size:15px;font-weight:650;margin:26px 0 12px;display:flex;align-items:center;gap:10px}
.section-title:first-child{margin-top:0}
.section-title .muted{font-weight:400}
.statstrip{display:grid;grid-template-columns:repeat(6,1fr);overflow:hidden}
.statcell{padding:18px 20px 16px;border-left:1px solid var(--line)}
.statcell:first-child{border-left:0}
.statcell .n{font-size:26px;font-weight:720;letter-spacing:-.02em;line-height:1.15;font-variant-numeric:tabular-nums}
.statcell .t{color:var(--muted);font-size:12.5px;margin-top:3px}
.statcell.warn .n{color:var(--red)}
.dashgrid{display:grid;grid-template-columns:1.7fr 1fr;gap:14px;margin-top:14px}
.chartbox{position:relative;height:230px;padding:8px 14px 14px}
.chartbox.small{height:230px;max-width:320px;margin:0 auto}
.bars{display:flex;align-items:flex-end;gap:3px;height:110px;padding:14px 20px 18px}
.bar{flex:1;background:var(--gold);border-radius:3px 3px 0 0;min-height:2px;position:relative;opacity:.85}
.bar i{position:absolute;left:0;right:0;bottom:0;background:var(--red);border-radius:3px 3px 0 0;display:block}
.hbar{display:flex;align-items:center;gap:8px;margin:7px 20px;font-size:13px}
.hbar .track{flex:1;background:var(--panel2);border-radius:5px;height:13px;overflow:hidden}
.hbar .fill{height:100%;border-radius:5px;transition:width .45s var(--ease-out)}
.empty{text-align:center;color:var(--faint);padding:42px 12px;font-size:14px}
.empty .big{font-size:30px;display:block;margin-bottom:8px}

/* ---------- buttons / inputs / chips ---------- */
.btn{display:inline-flex;align-items:center;justify-content:center;gap:6px;height:38px;
 background:var(--gold);color:var(--on-gold);border:0;border-radius:10px;padding:0 16px;
 font-size:14px;font-weight:650;box-shadow:inset 0 -1px 0 rgba(0,0,0,.15);
 transition:background-color .15s var(--ease),transform .12s var(--ease-out)}
.btn svg{width:15px;height:15px}
.btn:hover{background:var(--gold2)}
.btn:active{transform:scale(.97)}
.btn.ghost{background:var(--panel2);color:var(--ink);box-shadow:inset 0 0 0 1px var(--line)}
.btn.ghost:hover{background:var(--line)}
.btn.danger{background:var(--red);color:#fff}
.btn.danger:hover{background:#e5483a}
.btn.small{height:31px;padding:0 12px;font-size:13px;border-radius:8px}
.btn:disabled{opacity:.45;cursor:default;transform:none}
input,select,textarea{background:var(--panel);color:var(--ink);border:1px solid var(--line2);
 border-radius:10px;padding:8px 12px;min-height:38px;font-size:14px;font-family:inherit;
 transition:border-color .15s var(--ease),box-shadow .15s var(--ease)}
input:hover,select:hover,textarea:hover{border-color:var(--faint)}
input:focus,select:focus,textarea:focus{outline:none;border-color:var(--gold);
 box-shadow:0 0 0 3px rgba(232,163,23,.25)}
input::placeholder{color:var(--faint)}
label{font-size:12.5px;font-weight:600;color:var(--muted);display:block;margin:14px 0 6px;letter-spacing:.03em}
label:first-child{margin-top:0}
.switch{display:inline-flex;align-items:center;gap:7px;font-size:14px;color:var(--muted);cursor:pointer}
.switch input{accent-color:var(--gold-deep);min-height:0;width:16px;height:16px}
.chip{border:1px solid var(--line2);background:transparent;color:var(--muted);border-radius:999px;
 padding:4px 13px;font-size:13px;min-height:30px;
 transition:background-color .15s var(--ease),color .15s var(--ease),border-color .15s var(--ease),transform .12s var(--ease-out)}
.chip:hover{color:var(--ink);border-color:var(--faint)}
.chip:active{transform:scale(.96)}
.chip.on{color:#fff;border-color:transparent;font-weight:700}
.chip.on.ink{background:var(--ink);color:var(--bg)}
.badge{display:inline-block;padding:1px 7px;border-radius:6px;font-size:11px;font-weight:700;
 letter-spacing:.05em;color:#fff;vertical-align:middle;box-shadow:inset 0 -1px 0 rgba(0,0,0,.16)}
.lv-verbose{background:#8a857c}.lv-debug{background:#3d6fb4}.lv-info{background:#178a4c}
.lv-warn{background:#d97706}.lv-error{background:#d92d20}.lv-fatal{background:#7c1d5e}
.tagchip{display:inline-block;padding:0 8px;border-radius:999px;background:var(--panel2);
 color:var(--muted);font-size:12px;line-height:20px}
.dot{display:inline-block;width:9px;height:9px;border-radius:50%;flex:none;
 box-shadow:inset 0 -1px 0 rgba(0,0,0,.18)}

/* ---------- app cards ---------- */
.appgrid{display:grid;grid-template-columns:repeat(auto-fill,minmax(320px,1fr));gap:14px}
.appcard{padding:18px;display:flex;flex-direction:column;gap:10px}
.appcard .head{display:flex;align-items:center;gap:12px}
.avatar{width:42px;height:42px;border-radius:12px;flex:none;display:grid;place-items:center;
 color:#fff;font-weight:720;font-size:17px;box-shadow:inset 0 -2px 0 rgba(0,0,0,.16)}
.appcard .name{font-size:16px;font-weight:680;line-height:1.3}
.appcard .pkg{color:var(--muted)}
.appcard .meta{display:grid;grid-template-columns:repeat(4,1fr);gap:8px;
 background:var(--panel2);border-radius:12px;padding:11px 12px}
.appcard .meta div b{display:block;font-size:16px;font-variant-numeric:tabular-nums;line-height:1.25}
.appcard .meta div span{color:var(--muted);font-size:11.5px}
.appcard .actions{display:flex;gap:7px;flex-wrap:wrap;margin-top:auto;padding-top:4px}
.approw{display:flex;align-items:center;gap:13px;padding:14px 20px;border-top:1px solid var(--line);
 cursor:pointer;transition:background-color .13s var(--ease)}
.approw:first-of-type{border-top:0}
.approw:hover{background:var(--panel2)}
.approw .grow{flex:1;min-width:0}
.approw .nums{text-align:right;color:var(--muted);font-size:12.5px;line-height:1.5;white-space:nowrap}
.approw .nums b{color:var(--ink);font-size:14px}

/* ---------- log list ---------- */
.toolbar{padding:16px 18px;display:flex;flex-direction:column;gap:12px}
.toolbar .line{display:flex;gap:9px;flex-wrap:wrap;align-items:center}
.loglist{margin-top:14px;overflow:hidden}
.logrow{display:grid;grid-template-columns:52px 118px 1fr auto;gap:12px;align-items:baseline;
 padding:11px 18px;border-top:1px solid var(--line);cursor:pointer;
 transition:background-color .13s var(--ease)}
.logrow:first-child{border-top:0}
.logrow:hover{background:var(--panel2)}
.logrow .time{color:var(--faint);font-size:12px;font-variant-numeric:tabular-nums;white-space:nowrap}
.logrow .msg{min-width:0;word-break:break-word}
.logrow .msg .sub{color:var(--muted);font-size:12.5px;margin-top:1px}
.logrow .side-tags{display:flex;gap:6px;align-items:center}
.livedot{width:8px;height:8px;border-radius:50%;background:var(--green);display:inline-block}
.livedot.on{animation:pulse 1.6s var(--ease) infinite}
@keyframes pulse{0%,100%{box-shadow:0 0 0 0 rgba(23,138,76,.4)}55%{box-shadow:0 0 0 6px rgba(23,138,76,0)}}

/* ---------- issues ---------- */
.segmented{display:inline-flex;background:var(--panel2);border-radius:11px;padding:3px;gap:2px}
.segmented button{border:0;background:none;color:var(--muted);padding:6px 15px;border-radius:8px;
 font-size:13.5px;transition:background-color .15s var(--ease),color .15s var(--ease)}
.segmented button.on{background:var(--panel);color:var(--ink);font-weight:650;box-shadow:0 1px 4px rgba(0,0,0,.1)}
.issuecard{padding:18px;display:flex;flex-direction:column;gap:9px}
.issuecard .count{font-size:24px;font-weight:720;letter-spacing:-.02em;font-variant-numeric:tabular-nums}
.issuecard .msg{word-break:break-word;font-size:15px}
.issuegrid{display:grid;gap:14px}

/* ---------- terminal / docs / settings ---------- */
.termwrap{overflow:hidden;background:#141311;border:1px solid rgba(255,255,255,.08)}
.termhead{display:flex;align-items:center;gap:7px;padding:11px 16px;border-bottom:1px solid rgba(255,255,255,.08)}
.termhead i{width:11px;height:11px;border-radius:50%;display:block}
.termhead span{color:#8f897d;font-size:12.5px;margin-left:8px;font-family:ui-monospace,Menlo,monospace}
.term{color:#e6e1d5;padding:16px 18px;font-family:ui-monospace,"SF Mono",Menlo,Consolas,monospace;
 font-size:13px;line-height:1.65;height:58vh;overflow-y:auto;white-space:pre-wrap;word-break:break-word}
.term .cmd{color:var(--gold2)}.term .err{color:#ff8a7a}.term .ok{color:#4ade80}
.terminput{display:flex;gap:9px;margin-top:12px}
.terminput input{flex:1;background:#141311;color:#e6e1d5;border-color:rgba(255,255,255,.14);
 font-family:ui-monospace,Menlo,Consolas,monospace}
.docs{padding:26px 30px;max-width:860px}
.docs h1{font-size:23px;letter-spacing:-.01em;margin-top:0}
.docs h2{font-size:17px;margin:26px 0 10px}
.docs h3{font-size:15px;margin:20px 0 8px}
.docs table{border-collapse:collapse;width:100%;font-size:13.5px;margin:10px 0;display:block;overflow-x:auto}
.docs td,.docs th{border:1px solid var(--line);padding:7px 10px;text-align:left;white-space:nowrap}
.docs th{background:var(--panel2);font-weight:650}
.setgrid{display:grid;grid-template-columns:1fr 1fr;gap:14px;align-items:start}
.setgrid .panel{padding:20px}
.setgrid h3{margin:0 0 6px;font-size:15.5px}
.tokenrow{display:flex;align-items:center;gap:10px;padding:11px 0;border-bottom:1px solid var(--line)}
.tokenrow:last-of-type{border-bottom:0}

/* ---------- modal / toast ---------- */
.overlay{position:fixed;inset:0;background:rgba(18,16,13,.5);z-index:60;display:flex;
 align-items:flex-start;justify-content:center;padding:36px 14px;overflow-y:auto;
 animation:fade .18s var(--ease) both}
@keyframes fade{from{opacity:0}to{opacity:1}}
.modal{background:var(--panel);border:1px solid var(--line);border-radius:18px;padding:24px;
 width:100%;max-width:560px;box-shadow:var(--shadow-lg);animation:pop .22s var(--ease-out) both}
.modal.wide{max-width:780px}
.modal h2{margin:0 0 8px;font-size:18px;letter-spacing:-.01em}
@keyframes pop{from{opacity:0;transform:scale(.965) translateY(6px)}to{opacity:1;transform:none}}
pre{background:var(--panel2);border:1px solid var(--line);border-radius:11px;padding:13px;
 overflow-x:auto;font-size:12.5px;line-height:1.6;white-space:pre-wrap;word-break:break-word;
 font-family:ui-monospace,"SF Mono",Menlo,Consolas,monospace}
.kv{display:grid;grid-template-columns:104px 1fr;gap:7px 14px;font-size:14px;margin:14px 0;
 background:var(--panel2);border-radius:12px;padding:14px 16px}
.kv b{color:var(--muted);font-weight:500}
#toast{position:fixed;bottom:26px;left:50%;transform:translateX(-50%);background:var(--ink);
 color:var(--bg);padding:10px 19px;border-radius:999px;z-index:99;display:none;max-width:92vw;
 text-align:center;font-size:14px;box-shadow:var(--shadow-lg);animation:toastIn .24s var(--ease-out) both}
@keyframes toastIn{from{opacity:0;transform:translate(-50%,8px) scale(.97)}to{opacity:1;transform:translate(-50%,0) scale(1)}}

/* ---------- auth ---------- */
.auth{display:grid;grid-template-columns:1.05fr 1fr;min-height:100vh}
.auth-brand{background:var(--side);color:var(--side-text);padding:44px 48px;
 display:flex;flex-direction:column;position:relative;overflow:hidden}
.auth-brand:after{content:"";position:absolute;right:-130px;bottom:-130px;width:360px;height:360px;
 border-radius:50%;background:radial-gradient(circle,rgba(232,163,23,.26),transparent 65%)}
.auth-brand .brand{border:0;padding:0}
.auth-brand h2{font-size:34px;line-height:1.3;letter-spacing:-.01em;color:#f2eee3;margin:0 0 14px;max-width:460px}
.auth-brand h2 em{font-style:normal;color:var(--gold2)}
.auth-brand p{color:var(--side-muted);max-width:420px;margin:0 0 30px}
.auth-preview{position:relative;z-index:1;margin:auto 0 34px;max-width:460px;
 background:rgba(255,255,255,.04);border:1px solid rgba(255,255,255,.09);border-radius:14px;
 padding:16px 18px;font-family:ui-monospace,Menlo,Consolas,monospace;font-size:12.5px;line-height:2}
.auth-preview .row{display:flex;gap:10px;align-items:center;flex-wrap:nowrap}
.auth-preview .t{color:#8f897d;flex:none}
.auth-preview .m{color:#d8d2c4;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.auth-feats{display:flex;flex-direction:column;gap:13px;position:relative;z-index:1}
.auth-feats div{display:flex;gap:11px;align-items:center;color:var(--side-text);font-size:14.5px}
.auth-feats svg{width:17px;height:17px;color:var(--gold2);flex:none}
.auth-form{display:grid;place-items:center;padding:28px 20px}
.auth-card{width:100%;max-width:392px;animation:rise .4s var(--ease-out) both}
.auth-card h2{font-size:23px;margin:0 0 6px;letter-spacing:-.01em}
.auth-card .sub{color:var(--muted);margin:0 0 22px;font-size:14px}
.pwwrap{position:relative}
.pwwrap input{width:100%;padding-right:44px;height:44px}
.pwwrap button{position:absolute;right:6px;top:50%;transform:translateY(-50%);background:none;
 border:0;color:var(--muted);padding:7px;display:grid;place-items:center;border-radius:8px}
.pwwrap button:hover{color:var(--ink)}
.pwwrap svg{width:18px;height:18px}
.auth-card .btn{width:100%;height:44px;font-size:15px;margin-top:20px}
.auth-card input{height:44px}

::-webkit-scrollbar{width:9px;height:9px}
::-webkit-scrollbar-thumb{background:var(--line2);border-radius:9px;border:2px solid var(--bg)}
::-webkit-scrollbar-track{background:transparent}

/* ---------- responsive ---------- */
@media(max-width:1020px){
 .statstrip{grid-template-columns:repeat(3,1fr)}
 .statcell{border-top:1px solid var(--line)}
 .statcell:nth-child(-n+3){border-top:0}
 .statcell:nth-child(4){border-left:0}
 .dashgrid{grid-template-columns:1fr}
 .setgrid{grid-template-columns:1fr}
}
@media(max-width:820px){
 .side{display:none}
 .brand-mini{display:flex}
 .topbar{padding:12px 16px}
 .topbar h1{font-size:17px}
 .topbar p{display:none}
 main{padding:16px 14px 104px}
 .tabbar{display:flex;position:fixed;left:0;right:0;bottom:0;z-index:30;
  background:color-mix(in srgb,var(--panel) 88%,transparent);
  backdrop-filter:blur(16px) saturate(1.4);-webkit-backdrop-filter:blur(16px) saturate(1.4);
  border-top:1px solid var(--line);padding:6px 4px calc(6px + env(safe-area-inset-bottom))}
 .tabbar button{flex:1;display:flex;flex-direction:column;align-items:center;gap:2px;
  background:none;border:0;color:var(--muted);font-size:10.5px;padding:5px 0;border-radius:10px;
  transition:color .15s var(--ease),transform .12s var(--ease-out)}
 .tabbar button svg{width:19px;height:19px}
 .tabbar button:active{transform:scale(.94)}
 .tabbar button.on{color:var(--gold-deep);font-weight:700}
 .auth{grid-template-columns:1fr}
 .auth-brand{padding:26px 24px 8px;background:none;color:var(--ink)}
 .auth-brand:after{display:none}
 .auth-brand .brand b{color:var(--ink)}
 .auth-brand h2,.auth-brand p,.auth-feats,.auth-preview{display:none}
 .auth-form{place-items:start center;padding-top:26px}
 .logrow{grid-template-columns:50px 1fr;gap:5px 10px}
 .logrow .time{display:none}
 .logrow .side-tags{display:none}
 .kv{grid-template-columns:84px 1fr}
 .docs{padding:20px 18px}
 .overlay{padding:18px 10px}
 .modal{padding:19px}
}
@media(max-width:520px){
 .statstrip{grid-template-columns:repeat(2,1fr)}
 .statcell{border-top:1px solid var(--line);padding:14px 16px 12px}
 .statcell:nth-child(-n+2){border-top:0}
 .statcell:nth-child(odd){border-left:0}
 .statcell:nth-child(4){border-left:1px solid var(--line)}
 .appgrid{grid-template-columns:1fr}
}
@media(prefers-reduced-motion:reduce){
 *,*:before,*:after{animation-duration:.01ms!important;transition-duration:.01ms!important}
}
</style><body>
<div id="authRoot"></div>
<div class="shell" id="shell" style="display:none">
<aside class="side">
<div class="brand"><span class="mark"><i data-lucide="scroll-text"></i></span>
<span><b>日志<em>中心</em></b><small>LOG CENTER</small></span></div>
<nav class="sidenav" id="nav"></nav>
<div class="sidefoot">
<button id="themeBtn"><i data-lucide="moon"></i>深色模式</button>
<button id="logoutBtn"><i data-lucide="log-out"></i>退出登录</button>
</div>
</aside>
<div class="maincol">
<header class="topbar">
<span class="brand-mini"><span class="mark"><i data-lucide="scroll-text"></i></span>日志中心</span>
<div style="flex:1;min-width:0"><h1 id="pageTitle">总览</h1><p id="pageSub"></p></div>
</header>
<main id="view"><div class="panel empty">加载中…</div></main>
</div>
<nav class="tabbar" id="tabbar"></nav>
</div>
<div id="modalRoot"></div>
<div id="toast"></div>
<script>
var state={view:'dashboard',apps:[],charts:[],
 logFilter:{app_id:'',levels:[],q:'',tag:'',version:'',session_id:'',device_id:'',fingerprint:''},
 logCursor:null,logSince:0,liveTimer:null,issueStatus:'open',issueApp:'',
 termHistory:[],termIdx:-1,tailStop:false};
var LEVELS=['verbose','debug','info','warn','error','fatal'];
var LEVEL_CN={verbose:'详细',debug:'调试',info:'信息',warn:'警告',error:'错误',fatal:'崩溃'};
var PLATS=[['android','Android'],['ios','iOS'],['harmonyos','鸿蒙 HarmonyOS'],['windows','Windows'],['macos','macOS'],['linux','Linux'],['web','网页 Web'],['wechat_mp','微信小程序'],['alipay_mp','支付宝小程序'],['android_tv','电视/盒子 Android TV'],['wearos','手表 WearOS'],['game','游戏（通用）'],['unity','Unity'],['unreal','Unreal'],['godot','Godot'],['steam','Steam'],['xbox','Xbox'],['playstation','PlayStation'],['nintendo','Nintendo Switch'],['vr','VR / AR'],['server','服务器 / 后端'],['embedded','嵌入式 / IoT'],['extension','浏览器扩展'],['cli','命令行工具'],['other','其他']];
function platLabel(v){var f=PLATS.find(function(p){return p[0]===v});return f?f[1]:v}
function $(s){return document.querySelector(s)}
function esc(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})}
function fmtTime(ms){if(!ms)return'-';var d=new Date(ms);return d.toLocaleString('zh-CN',{hour12:false,month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit'})}
function ago(ms){if(!ms)return'从未';var s=(Date.now()-ms)/1000;if(s<60)return'刚刚';if(s<3600)return Math.floor(s/60)+'分钟前';if(s<86400)return Math.floor(s/3600)+'小时前';return Math.floor(s/86400)+'天前'}
var toastTimer=null;
function toast(msg){var t=$('#toast');t.textContent=msg;t.style.display='block';
 clearTimeout(toastTimer);toastTimer=setTimeout(function(){t.style.display='none'},2600)}
async function api(path,opts){
 opts=opts||{};var res=await fetch(path,{method:opts.method||'GET',
  headers:{'Content-Type':'application/json'},body:opts.body?JSON.stringify(opts.body):undefined});
 var data=await res.json().catch(function(){return{}});
 if(!res.ok)throw new Error(data.error||('请求失败 '+res.status));
 return data;
}
function badge(level){return '<span class="badge lv-'+level+'">'+(LEVEL_CN[level]||level)+'</span>'}
async function loadApps(){var d=await api('/api/v1/apps');state.apps=d.apps;return d.apps}
function refreshIcons(){if(window.lucide)lucide.createIcons()}
function copyText(text){navigator.clipboard.writeText(text).then(function(){toast('已复制')}).catch(function(){toast('复制失败，请长按选择')})}
function modal(html,wide){
 $('#modalRoot').innerHTML='<div class="overlay" id="ov"><div class="modal'+(wide?' wide':'')+'">'+html+'</div></div>';
 $('#ov').onclick=function(e){if(e.target.id==='ov')closeModal()};
 refreshIcons();
}
function closeModal(){$('#modalRoot').innerHTML=''}

// ---------- shell / nav ----------
var VIEWS=[
 ['dashboard','总览','layout-dashboard','全部应用的日志健康状况'],
 ['apps','应用','layout-grid','每个软件 / 游戏一个应用，一把上传密钥'],
 ['logs','日志','list-filter','筛选、搜索、实时追踪所有日志'],
 ['issues','问题','bug','相同错误自动合并，按影响排序'],
 ['terminal','终端','terminal','网页版 CLI，命令与 logctl 一致'],
 ['docs','文档','book-open','接入说明与 API 参考'],
 ['settings','设置','settings','Agent 令牌、MCP、密码与维护']];
function renderNav(){
 var html=VIEWS.map(function(v){
  return '<button data-v="'+v[0]+'" class="'+(state.view===v[0]?'on':'')+'"><i data-lucide="'+v[2]+'"></i>'+v[1]+'</button>'}).join('');
 $('#nav').innerHTML=html;$('#tabbar').innerHTML=html;
 document.querySelectorAll('#nav button,#tabbar button').forEach(function(b){
  b.onclick=function(){show(b.dataset.v)}});
 var meta=VIEWS.find(function(v){return v[0]===state.view})||VIEWS[0];
 $('#pageTitle').textContent=meta[1];$('#pageSub').textContent=meta[3];
 refreshIcons();
}
function show(view){
 stopLive();state.tailStop=true;state.view=view;renderNav();
 window.scrollTo(0,0);
 ({dashboard:viewDashboard,apps:viewApps,logs:viewLogs,issues:viewIssues,
   terminal:viewTerminal,docs:viewDocs,settings:viewSettings}[view]||viewDashboard)()
  .then(refreshIcons)
  .catch(function(e){$('#view').innerHTML='<div class="panel empty"><span class="big">⚠</span>'+esc(e.message)+'</div>'});
}
function syncThemeIcon(){
 var dark=document.documentElement.getAttribute('data-theme')==='dark';
 $('#themeBtn').innerHTML='<i data-lucide="'+(dark?'sun':'moon')+'"></i>'+(dark?'浅色模式':'深色模式');
 refreshIcons();
}

// ---------- auth ----------
async function boot(){
 var saved=localStorage.getItem('lc_theme');
 if(saved)document.documentElement.setAttribute('data-theme',saved);
 else if(matchMedia('(prefers-color-scheme: dark)').matches)document.documentElement.setAttribute('data-theme','dark');
 syncThemeIcon();
 var st=await api('/api/v1/auth/status');
 if(!st.setup_done)return showAuth(true);
 if(!st.authed)return showAuth(false);
 $('#authRoot').innerHTML='';$('#shell').style.display='flex';
 renderNav();await loadApps();show(state.view);
}
function showAuth(isSetup){
 $('#shell').style.display='none';
 var hasSetupCode=!!new URLSearchParams(location.search).get('setup');
 $('#authRoot').innerHTML='<div class="auth">'
  +'<div class="auth-brand"><div class="brand"><span class="mark"><i data-lucide="scroll-text"></i></span>'
  +'<span><b>日志<em>中心</em></b><small>LOG CENTER</small></span></div>'
  +'<div class="auth-preview">'
  +'<div class="row"><span class="badge lv-info">信息</span><span class="t">21:04:12</span><span class="m">应用启动完成 v1.2.0</span></div>'
  +'<div class="row"><span class="badge lv-warn">警告</span><span class="t">21:05:03</span><span class="m">网络较慢，自动重试</span></div>'
  +'<div class="row"><span class="badge lv-error">错误</span><span class="t">21:05:41</span><span class="m">请求超时 code=504</span></div>'
  +'<div class="row"><span class="badge lv-fatal">崩溃</span><span class="t">21:06:17</span><span class="m">NullPointerException: 播放器未初始化</span></div>'
  +'</div>'
  +'<h2>软件和游戏的日志，<br><em>一处看全</em>。</h2>'
  +'<p>崩溃、错误、运行日志实时汇聚，<br>网页、CLI 和 AI Agent 都能查。</p>'
  +'<div class="auth-feats">'
  +'<div><i data-lucide="layout-grid"></i>24 种语言/引擎单文件 SDK，三行接入</div>'
  +'<div><i data-lucide="bug"></i>相同错误自动合并成问题组</div>'
  +'<div><i data-lucide="bot"></i>MCP + REST API，AI Agent 直接操作</div>'
  +'<div><i data-lucide="shield-check"></i>四层鉴权，应用密钥互相隔离</div>'
  +'</div></div>'
  +'<div class="auth-form"><div class="auth-card">'
  +'<h2>'+(isSetup?'设置管理员密码':'欢迎回来')+'</h2>'
  +'<p class="sub">'+(isSetup?'首次使用，设置一个登录 Web 界面的密码，请记好。'
    +(hasSetupCode?'':'（提示：首次设置需要设置链接）'):'输入管理员密码进入日志中心。')+'</p>'
  +'<label>密码</label><div class="pwwrap"><input id="pw" type="password" placeholder="至少 6 位" autocomplete="current-password">'
  +'<button type="button" id="pwEye" title="显示/隐藏密码"><i data-lucide="eye"></i></button></div>'
  +(isSetup?'<label>再输一次</label><input id="pw2" type="password" style="width:100%" autocomplete="new-password">':'')
  +'<button class="btn" id="authBtn">'+(isSetup?'设置并进入':'登录')+'</button>'
  +'</div></div></div>';
 refreshIcons();
 function submit(){
  var pw=$('#pw').value;
  if(isSetup&&pw!==$('#pw2').value)return toast('两次密码不一致');
  api(isSetup?'/api/v1/auth/setup':'/api/v1/auth/login',{method:'POST',
   body:{password:pw,setup_code:new URLSearchParams(location.search).get('setup')||''}})
   .then(function(){toast(isSetup?'设置成功':'登录成功');boot()})
   .catch(function(e){toast(e.message)});
 }
 $('#authBtn').onclick=submit;
 $('#pw').onkeydown=function(e){if(e.key==='Enter')submit()};
 $('#pwEye').onclick=function(){var i=$('#pw');var show=i.type==='password';
  i.type=show?'text':'password';
  this.innerHTML='<i data-lucide="'+(show?'eye-off':'eye')+'"></i>';refreshIcons();i.focus()};
 setTimeout(function(){$('#pw').focus()},60);
}
$('#logoutBtn').onclick=function(){api('/api/v1/auth/logout',{method:'POST'}).then(boot)};
$('#themeBtn').onclick=function(){
 var cur=document.documentElement.getAttribute('data-theme')==='dark'?'light':'dark';
 document.documentElement.setAttribute('data-theme',cur);
 localStorage.setItem('lc_theme',cur);syncThemeIcon();
 if(state.view==='dashboard')viewDashboard().then(refreshIcons);
};

// ---------- dashboard ----------
function statCell(n,t,warn){return '<div class="statcell'+(warn?' warn':'')+'"><div class="n">'+n+'</div><div class="t">'+t+'</div></div>'}
async function viewDashboard(){
 $('#view').innerHTML='<div class="panel empty">加载中…</div>';
 var d=await api('/api/v1/stats/overview');var s=d.stats;await loadApps();
 var maxH=Math.max.apply(null,s.hourly_24h.map(function(h){return h.total}).concat([1]));
 var bars=s.hourly_24h.map(function(h){
  var hp=Math.round(100*h.total/maxH),ep=h.total?Math.round(100*h.errors/h.total):0;
  return '<div class="bar" style="height:'+Math.max(hp,2)+'%" title="'+fmtTime(h.hour_start)+' 共'+h.total+'条 错误'+h.errors+'"><i style="height:'+ep+'%"></i></div>'}).join('');
 var maxL=Math.max.apply(null,LEVELS.map(function(l){return s.levels_24h[l]}).concat([1]));
 var levelBars=LEVELS.map(function(l){
  return '<div class="hbar"><span style="width:44px">'+badge(l)+'</span><div class="track"><div class="fill lv-'+l+'" style="width:'+Math.round(100*s.levels_24h[l]/maxL)+'%"></div></div><b>'+s.levels_24h[l]+'</b></div>'}).join('');
 var appRows=state.apps.map(function(a){
  return '<div class="approw" onclick="openAppLogs('+a.id+')">'
   +'<span class="avatar" style="background:'+esc(a.color)+'">'+esc((a.name||'?').slice(0,1))+'</span>'
   +'<div class="grow"><b>'+esc(a.name)+'</b> '+(a.enabled?'':'<span class="badge lv-verbose">已停用</span>')
   +'<div class="muted mono">'+esc(a.package_name)+' · '+esc(platLabel(a.platform))+'</div></div>'
   +'<div class="nums"><b>'+a.today_logs+'</b> 今日 · <b>'+a.errors_24h+'</b> 错误<br>最后日志 '+ago(a.last_log_at)+'</div>'
   +'</div>'}).join('');
 var recent=d.recent_errors.map(function(l){return logRowHtml(l,true)}).join('')
  ||'<div class="empty"><span class="big">🎉</span>近来没有错误，挺好</div>';
 $('#view').innerHTML=
  '<div class="panel statstrip">'
  +statCell(d.app_count,'应用数量')+statCell(s.today_logs,'今日日志')+statCell(s.last_24h,'近 24 小时')
  +statCell(s.errors_24h,'24h 错误 / 崩溃',s.errors_24h>0)+statCell(s.error_rate_24h+'%','24h 错误率',s.error_rate_24h>=5)
  +statCell(s.devices_7d,'7 天活跃设备')+'</div>'
  +'<div class="dashgrid">'
  +'<div class="panel"><div class="panel-head"><h3>近 24 小时日志量</h3><span class="muted">金色为正常，红色为错误</span></div>'
  +'<div class="chartbox"><canvas id="hourlyChart"></canvas></div>'
  +'<div class="bars" id="hourlyFallback" style="display:none">'+bars+'</div></div>'
  +'<div class="panel"><div class="panel-head"><h3>级别分布</h3><span class="muted">近 24 小时</span></div>'
  +'<div class="chartbox small"><canvas id="levelChart"></canvas></div>'
  +'<div id="levelFallback" style="padding:8px 0 16px">'+levelBars+'</div></div></div>'
  +'<div class="section-title">应用<span class="muted">点任意应用看它的日志</span></div>'
  +(state.apps.length?'<div class="panel" style="overflow:hidden">'+appRows+'</div>'
    :'<div class="panel empty"><span class="big">📦</span>还没有应用，去「应用」页添加第一个软件吧</div>')
  +'<div class="section-title">最近错误</div>'
  +'<div class="panel loglist" style="margin-top:0">'+recent+'</div>';
 bindLogRows(d.recent_errors);
 drawCharts(s);
}
function drawCharts(s){
 if(!window.Chart){var f=$('#hourlyFallback');if(f)f.style.display='flex';
  var c=$('#hourlyChart');if(c)c.parentElement.style.display='none';return}
 var lf=$('#levelFallback');if(lf)lf.style.display='none';
 var dark=document.documentElement.getAttribute('data-theme')==='dark';
 var grid=dark?'rgba(237,233,223,.07)':'rgba(27,25,21,.06)';
 var tick=dark?'#a49d8f':'#6f6a5f';
 Chart.defaults.font.family='Inter,-apple-system,"PingFang SC",sans-serif';
 (state.charts||[]).forEach(function(ch){ch.destroy()});state.charts=[];
 var labels=s.hourly_24h.map(function(h){var d=new Date(h.hour_start);
  return String(d.getHours()).padStart(2,'0')+':00'});
 state.charts.push(new Chart($('#hourlyChart'),{type:'bar',
  data:{labels:labels,datasets:[
   {label:'日志量',data:s.hourly_24h.map(function(h){return h.total-h.errors}),
    backgroundColor:'rgba(232,163,23,.82)',borderRadius:4,stack:'a'},
   {label:'错误/崩溃',data:s.hourly_24h.map(function(h){return h.errors}),
    backgroundColor:'rgba(217,45,32,.92)',borderRadius:4,stack:'a'}]},
  options:{responsive:true,maintainAspectRatio:false,interaction:{mode:'index'},
   plugins:{legend:{display:false}},
   scales:{x:{stacked:true,grid:{display:false},ticks:{color:tick,maxTicksLimit:8}},
    y:{stacked:true,beginAtZero:true,grid:{color:grid},ticks:{color:tick,precision:0}}}}}));
 var colors={verbose:'#8a857c',debug:'#3d6fb4',info:'#178a4c',warn:'#d97706',error:'#d92d20',fatal:'#7c1d5e'};
 state.charts.push(new Chart($('#levelChart'),{type:'doughnut',
  data:{labels:LEVELS.map(function(l){return LEVEL_CN[l]}),
   datasets:[{data:LEVELS.map(function(l){return s.levels_24h[l]}),
    backgroundColor:LEVELS.map(function(l){return colors[l]}),
    borderColor:dark?'#1a1917':'#fffefb',borderWidth:2}]},
  options:{responsive:true,maintainAspectRatio:false,cutout:'64%',
   plugins:{legend:{position:'bottom',labels:{color:tick,boxWidth:11,padding:13}}}}}));
}
function openAppLogs(id){
 state.logFilter={app_id:String(id),levels:[],q:'',tag:'',version:'',session_id:'',device_id:'',fingerprint:''};
 show('logs');
}

// ---------- apps ----------
async function viewApps(){
 await loadApps();
 var cards=state.apps.map(function(a){
  return '<div class="panel appcard">'
   +'<div class="head"><span class="avatar" style="background:'+esc(a.color)+'">'+esc((a.name||'?').slice(0,1))+'</span>'
   +'<div style="flex:1;min-width:0"><div class="name">'+esc(a.name)+' '
   +(a.enabled?'':'<span class="badge lv-verbose">已停用</span>')+'</div>'
   +'<div class="pkg mono">'+esc(a.package_name)+'</div></div>'
   +'<span class="tagchip">'+esc(platLabel(a.platform))+'</span></div>'
   +(a.description?'<div class="muted">'+esc(a.description)+'</div>':'')
   +'<div class="meta">'
   +'<div><b>'+a.total_logs+'</b><span>总日志</span></div>'
   +'<div><b>'+a.today_logs+'</b><span>今日</span></div>'
   +'<div><b>'+a.errors_24h+'</b><span>24h 错误</span></div>'
   +'<div><b>'+a.retention_days+'天</b><span>保留</span></div></div>'
   +'<div class="muted">最后日志 '+ago(a.last_log_at)+' · 密钥 <span class="mono">'+esc(a.key_prefix)+'</span></div>'
   +'<div class="actions">'
   +'<button class="btn small" onclick="openAppLogs('+a.id+')"><i data-lucide="list-filter"></i>看日志</button>'
   +'<button class="btn small ghost" onclick="appForm('+a.id+')">编辑</button>'
   +'<button class="btn small ghost" onclick="testLog('+a.id+')">测试日志</button>'
   +'<button class="btn small ghost" onclick="rotateKey('+a.id+')">轮换密钥</button>'
   +'<button class="btn small ghost" onclick="clearLogs('+a.id+')">清空</button>'
   +'<button class="btn small danger" onclick="deleteApp('+a.id+')">删除</button>'
   +'</div></div>'}).join('');
 $('#view').innerHTML='<div class="row" style="justify-content:space-between;margin-bottom:16px">'
  +'<span class="muted">共 '+state.apps.length+' 个应用 · 每个应用一个包名和一把独立上传密钥</span>'
  +'<button class="btn" onclick="appForm()"><i data-lucide="plus"></i>添加应用</button></div>'
  +(state.apps.length?'<div class="appgrid">'+cards+'</div>'
    :'<div class="panel empty"><span class="big">📦</span>还没有应用，点右上角添加第一个</div>');
}
function appForm(id){
 var a=id?state.apps.find(function(x){return x.id===id})
  :{name:'',package_name:'',platform:'android',description:'',color:'#e8a317',
    retention_days:30,webhook_url:'',webhook_levels:'fatal',enabled:true};
 modal('<h2>'+(id?'编辑应用':'添加应用')+'</h2>'
  +'<p class="muted" style="margin:0 0 6px">软件名和包名必填，包名全局唯一。</p>'
  +'<label>软件名 *</label><input id="f_name" style="width:100%" value="'+esc(a.name)+'" placeholder="如 我的游戏">'
  +'<label>包名 *</label><input id="f_pkg" style="width:100%" value="'+esc(a.package_name)+'" placeholder="如 com.example.game">'
  +'<div class="row"><div style="flex:1.4"><label>平台</label><select id="f_platform" style="width:100%">'
  +PLATS.map(function(p){return '<option value="'+p[0]+'" '+(a.platform===p[0]?'selected':'')+'>'+p[1]+'</option>'}).join('')
  +'</select></div>'
  +'<div style="flex:1"><label>颜色</label><input id="f_color" type="color" value="'+esc(a.color||'#e8a317')+'" style="width:100%;height:38px;padding:3px"></div>'
  +'<div style="flex:1"><label>保留天数</label><input id="f_ret" type="number" min="1" max="365" value="'+a.retention_days+'" style="width:100%"></div></div>'
  +'<label>说明</label><input id="f_desc" style="width:100%" value="'+esc(a.description||'')+'" placeholder="可选">'
  +'<label>Webhook 通知地址（崩溃时 POST 通知，可选）</label>'
  +'<input id="f_hook" style="width:100%" value="'+esc(a.webhook_url||'')+'" placeholder="https://...">'
  +'<label>Webhook 触发级别（逗号分隔）</label>'
  +'<input id="f_hooklv" style="width:100%" value="'+esc(a.webhook_levels||'fatal')+'">'
  +'<label class="switch" style="margin-top:16px"><input type="checkbox" id="f_enabled" '+(a.enabled?'checked':'')+'> 启用（停用后拒绝上传）</label>'
  +'<div class="row" style="margin-top:20px;justify-content:flex-end">'
  +'<button class="btn ghost" onclick="closeModal()">取消</button>'
  +'<button class="btn" id="f_save">'+(id?'保存':'创建应用')+'</button></div>');
 $('#f_save').onclick=async function(){
  var body={name:$('#f_name').value.trim(),package_name:$('#f_pkg').value.trim(),
   platform:$('#f_platform').value,description:$('#f_desc').value.trim(),color:$('#f_color').value,
   retention_days:Number($('#f_ret').value),webhook_url:$('#f_hook').value.trim(),
   webhook_levels:$('#f_hooklv').value.trim(),enabled:$('#f_enabled').checked};
  try{
   if(id){await api('/api/v1/apps/'+id,{method:'PUT',body:body});closeModal();toast('已保存');viewApps().then(refreshIcons)}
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
 ['powershell','PowerShell','logcenter.ps1','. .\\logcenter.ps1\\nInitialize-LogCenter -Key "KEY" -Version "1.0.0"\\nWrite-LcInfo app "启动完成"'],
 ['unreal','Unreal Engine','LogCenterUnreal.h','FLogCenter::Init(TEXT("KEY"), TEXT("1.0.0"));\\nFLogCenter::Info(TEXT("app"), TEXT("启动完成"));'],
 ['cocos','Cocos Creator','logcenter_cocos.ts','LogCenter.init("KEY", "1.0.0");\\nLogCenter.installCrashHandler();\\nLogCenter.info("app", "启动完成");'],
 ['defold','Defold','logcenter_defold.lua','local log = require("logcenter_defold")\\nlog.init("KEY", "1.0.0")\\nlog.info("app", "启动完成")'],
 ['rpgmaker','RPG Maker','LogCenterRPGMaker.js','// 插件参数填密钥后：\\nLogCenter.info("app", "启动完成");'],
 ['renpy',"Ren'Py",'logcenter_renpy.rpy','$ logcenter_init("KEY", "1.0.0")\\n$ logcenter_info("app", "启动完成")'],
 ['gamemaker','GameMaker','logcenter_gamemaker.gml','logcenter_init("KEY", "1.0.0");\\nlogcenter_info("app", "启动完成");'],
 ['roblox','Roblox','logcenter_roblox.lua','LogCenter.init("KEY", "1.0.0")\\nLogCenter.info("app", "服务器启动")']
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
  +'<p class="muted" style="margin:0">包名 <span class="mono">'+esc(app.package_name)+'</span></p>'
  +'<label>应用密钥（只显示这一次，请保存）</label>'
  +'<div class="row"><input id="keyVal" readonly value="'+esc(key)+'" class="mono" style="flex:1">'
  +'<button class="btn small" onclick="copyText(document.getElementById(\\'keyVal\\').value)">复制</button></div>'
  +'<label>接入代码（选语言，SDK 点查看直接在网页读源码）</label>'
  +'<div class="row"><select id="snipSel" style="flex:1">'
  +SDK_LANGS.map(function(l){return '<option value="'+l[0]+'">'+l[1]+'</option>'}).join('')
  +'</select><a class="btn small ghost" id="snipDl" href="#" target="_blank">查看 SDK</a></div>'
  +'<pre id="snip"></pre>'
  +'<div class="row" style="justify-content:flex-end"><button class="btn" onclick="closeModal();viewApps().then(refreshIcons)">完成</button></div>',true);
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
 try{await api('/api/v1/apps/'+id+'/test-log',{method:'POST'});toast('测试日志已发送');openAppLogs(id)}
 catch(e){toast(e.message)}
}
async function clearLogs(id){
 if(!confirm('清空该应用全部日志？不可恢复。'))return;
 try{var d=await api('/api/v1/apps/'+id+'/logs',{method:'DELETE'});toast('已删除 '+d.deleted+' 条');viewApps().then(refreshIcons)}
 catch(e){toast(e.message)}
}
async function deleteApp(id){
 var a=state.apps.find(function(x){return x.id===id});
 if(!confirm('删除应用「'+a.name+'」和它的全部日志？不可恢复。'))return;
 try{await api('/api/v1/apps/'+id,{method:'DELETE'});toast('已删除');viewApps().then(refreshIcons)}
 catch(e){toast(e.message)}
}

// ---------- logs ----------
function logRowHtml(l,showApp){
 var sub=[];
 if(showApp&&l.app_name)sub.push(esc(l.app_name));
 if(l.app_version)sub.push('v'+esc(l.app_version));
 if(l.device_model)sub.push(esc(l.device_model));
 return '<div class="logrow" data-id="'+l.id+'">'
  +'<span>'+badge(l.level)+'</span>'
  +'<span class="time">'+fmtTime(l.created_at)+'</span>'
  +'<div class="msg">'+esc(l.message)
  +(sub.length?'<div class="sub">'+sub.join(' · ')+'</div>':'')+'</div>'
  +'<span class="side-tags">'+(l.tag?'<span class="tagchip">'+esc(l.tag)+'</span>':'')+'</span>'
  +'</div>';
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
 modal('<div class="row">'+badge(l.level)+'<b>'+esc(l.app_name)+'</b>'
  +'<span class="muted mono">'+esc(l.package_name)+'</span></div>'
  +'<p style="word-break:break-word;font-size:16px;margin:12px 0 0">'+esc(l.message)+'</p>'
  +'<div class="kv"><b>时间</b><span>'+fmtTime(l.created_at)+'（'+ago(l.created_at)+'）</span>'
  +'<b>标签</b><span>'+esc(l.tag||'-')+'</span><b>版本</b><span>'+esc(l.app_version||'-')+'</span>'
  +'<b>设备</b><span>'+esc(l.device_model||'-')+' '+esc(l.os||'')+'</span>'
  +'<b>设备 ID</b><span class="mono">'+esc(l.device_id||'-')+'</span>'
  +'<b>会话</b><span class="mono">'+esc(l.session_id||'-')+'</span>'
  +'<b>用户</b><span class="mono">'+esc(l.user_id||'-')+'</span>'
  +'<b>地区</b><span>'+esc(l.country||'-')+'</span>'
  +'<b>问题指纹</b><span class="mono">'+esc(l.fingerprint||'-')+'</span></div>'
  +(l.stack?'<label>堆栈</label><pre>'+esc(l.stack)+'</pre>':'')
  +(extra?'<label>附加数据</label><pre>'+esc(extra)+'</pre>':'')
  +'<div class="row" style="margin-top:16px">'
  +(l.session_id?'<button class="btn small ghost" onclick="filterLogs(\\'session_id\\',\\''+esc(l.session_id)+'\\','+l.app_id+')">同会话日志</button>':'')
  +(l.device_id?'<button class="btn small ghost" onclick="filterLogs(\\'device_id\\',\\''+esc(l.device_id)+'\\','+l.app_id+')">同设备日志</button>':'')
  +(l.fingerprint?'<button class="btn small ghost" onclick="filterLogs(\\'fingerprint\\',\\''+esc(l.fingerprint)+'\\','+l.app_id+')">同类问题</button>':'')
  +'<button class="btn small ghost" onclick="copyText(JSON.stringify(logCache['+l.id+'],null,2))">复制 JSON</button>'
  +'<span class="spacer"></span>'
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
  .map(function(k){return '<span class="chip on ink" data-clear="'+k+'" title="点掉清除">'+k+'='+esc(f[k])+' ✕</span>'}).join('');
 $('#view').innerHTML='<div class="panel toolbar">'
  +'<div class="line"><select id="lf_app" style="flex:1;min-width:190px">'+appOpts+'</select>'
  +'<input id="lf_q" placeholder="搜索关键词，回车查询" value="'+esc(f.q)+'" style="flex:1.4;min-width:150px">'
  +'<button class="btn" id="lf_search"><i data-lucide="search"></i>查询</button></div>'
  +'<div class="line">'+levelChips+activeFilters+'</div>'
  +'<div class="line"><input id="lf_tag" placeholder="标签" value="'+esc(f.tag)+'" style="width:118px">'
  +'<input id="lf_version" placeholder="版本" value="'+esc(f.version)+'" style="width:118px">'
  +'<label class="switch"><span class="livedot" id="liveDot"></span>'
  +'<input type="checkbox" id="lf_live"> 实时追踪</label>'
  +'<span class="spacer"></span>'
  +'<button class="btn small ghost" id="lf_csv"><i data-lucide="download"></i>CSV</button>'
  +'<button class="btn small ghost" id="lf_json"><i data-lucide="download"></i>JSON</button></div></div>'
  +'<div class="panel loglist" id="logList"><div class="empty">加载中…</div></div>'
  +'<div style="text-align:center;margin-top:16px"><button class="btn ghost" id="lf_more" style="display:none">加载更多</button></div>';
 function collect(){
  f.app_id=$('#lf_app').value;f.q=$('#lf_q').value.trim();
  f.tag=$('#lf_tag').value.trim();f.version=$('#lf_version').value.trim();
 }
 $('#lf_search').onclick=function(){collect();state.logCursor=null;fetchLogs(false)};
 $('#lf_q').onkeydown=function(e){if(e.key==='Enter')$('#lf_search').click()};
 document.querySelectorAll('[data-level]').forEach(function(c){c.onclick=function(){
  var l=c.dataset.level,i=f.levels.indexOf(l);
  if(i>=0)f.levels.splice(i,1);else f.levels.push(l);
  collect();viewLogs().then(refreshIcons)}});
 document.querySelectorAll('[data-clear]').forEach(function(c){c.onclick=function(){
  f[c.dataset.clear]='';collect();viewLogs().then(refreshIcons)}});
 $('#lf_more').onclick=function(){fetchLogs(true)};
 $('#lf_live').onchange=function(e){
  $('#liveDot').classList.toggle('on',e.target.checked);
  if(e.target.checked)startLive();else stopLive()};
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
  else list.innerHTML=html||'<div class="empty"><span class="big">🗂</span>没有符合条件的日志</div>';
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
 $('#view').innerHTML='<div class="row" style="margin-bottom:16px">'
  +'<div class="segmented">'+tabs.map(function(t){
    return '<button data-st="'+t[0]+'" class="'+(state.issueStatus===t[0]?'on':'')+'">'+t[1]+'</button>'}).join('')+'</div>'
  +'<select id="iss_app"><option value="">全部应用</option>'
  +state.apps.map(function(a){return '<option value="'+a.id+'" '+(String(a.id)===state.issueApp?'selected':'')+'>'+esc(a.name)+'</option>'}).join('')
  +'</select></div><div id="issList"><div class="panel empty">加载中…</div></div>';
 $('#iss_app').onchange=function(e){state.issueApp=e.target.value;viewIssues().then(refreshIcons)};
 document.querySelectorAll('[data-st]').forEach(function(c){c.onclick=function(){
  state.issueStatus=c.dataset.st;viewIssues().then(refreshIcons)}});
 var p=new URLSearchParams({status:state.issueStatus,limit:'50'});
 if(state.issueApp)p.set('app_id',state.issueApp);
 var d=await api('/api/v1/issues?'+p);
 if(!d.issues.length){$('#issList').innerHTML='<div class="panel empty"><span class="big">🎉</span>这里没有问题</div>';return}
 $('#issList').innerHTML='<div class="issuegrid">'+d.issues.map(function(it){
  var s=it.sample||{};
  return '<div class="panel issuecard">'
   +'<div class="row">'+badge(s.level||'error')+'<b>'+esc(it.app_name)+'</b>'
   +'<span class="muted mono">'+esc(it.package_name)+'</span><span class="spacer"></span>'
   +'<span class="count">'+it.count+'</span><span class="muted">次</span></div>'
   +'<div class="msg">'+esc(s.message||'')+'</div>'
   +'<div class="muted">首次 '+fmtTime(it.first_seen)+' · 最近 '+ago(it.last_seen)
   +' · 影响设备 '+it.devices+' 台 · 版本 '+it.versions+' 个'
   +(it.note?' · 备注：'+esc(it.note):'')+'</div>'
   +(s.stack?'<pre>'+esc(s.stack.split('\\n').slice(0,6).join('\\n'))+'</pre>':'')
   +'<div class="row">'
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
  toast('已更新');viewIssues().then(refreshIcons)}catch(e){toast(e.message)}
}

// ---------- terminal ----------
function viewTerminal(){
 $('#view').innerHTML='<div class="panel termwrap">'
  +'<div class="termhead"><i style="background:#ff5f57"></i><i style="background:#febc2e"></i>'
  +'<i style="background:#28c840"></i><span>logctl — 网页终端</span></div>'
  +'<div class="term" id="term"></div></div>'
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
   if(state.termIdx>0){state.termIdx--;input.value=state.termHistory[state.termIdx]}
   else{state.termIdx=-1;input.value=''}}};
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
 $('#view').innerHTML='<div class="panel docs">'+mdToHtml(md)+'</div>';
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
 $('#view').innerHTML='<div class="setgrid">'
  +'<div class="panel"><h3>AI Agent 令牌</h3>'
  +'<p class="muted" style="margin:0 0 8px">给 AI Agent / CLI 终端用。read 只读，write 可建应用、改问题状态。令牌只显示一次。</p>'
  +(tokens.length?tokens.map(function(t){
    return '<div class="tokenrow"><div style="flex:1;min-width:0"><b>'+esc(t.name)+'</b> '
     +'<span class="badge '+(t.scope==='write'?'lv-warn':'lv-info')+'">'+t.scope+'</span>'
     +'<div class="muted mono">'+esc(t.token_prefix)+' · 创建 '+fmtTime(t.created_at)
     +' · 最后使用 '+(t.last_used_at?ago(t.last_used_at):'从未')+'</div></div>'
     +'<button class="btn small danger" onclick="revokeToken('+t.id+')">吊销</button></div>'}).join('')
   :'<div class="empty" style="padding:24px">还没有 Agent 令牌</div>')
  +'<div class="row" style="margin-top:14px"><input id="tk_name" placeholder="令牌名称，如 奶龙" style="flex:1">'
  +'<select id="tk_scope"><option value="read">read 只读</option><option value="write">write 可写</option></select>'
  +'<button class="btn" id="tk_create">创建令牌</button></div></div>'
  +'<div class="panel"><h3>MCP 接入</h3>'
  +'<p class="muted" style="margin:0 0 8px">Streamable HTTP 端点 <span class="mono">'+location.origin+'/mcp</span>，'
  +'带 Authorization 鉴权。用左侧创建的 Agent 令牌填进客户端配置：</p>'
  +'<pre>{\\n  "mcpServers": {\\n    "log-center": {\\n      "type": "streamable-http",\\n      "url": "'+location.origin+'/mcp",\\n      "headers": { "Authorization": "Bearer lc_agent_你的令牌" }\\n    }\\n  }\\n}</pre></div>'
  +'<div class="panel"><h3>修改管理员密码</h3>'
  +'<label>旧密码</label><input id="old_pw" type="password" style="width:100%">'
  +'<label>新密码</label><input id="new_pw" type="password" style="width:100%">'
  +'<div style="margin-top:16px"><button class="btn" id="pw_btn">修改密码</button></div></div>'
  +'<div class="panel"><h3>维护</h3>'
  +'<p class="muted" style="margin:0 0 14px">过期日志每天凌晨 3:30 按各应用保留天数自动清理，也可以立即清理。</p>'
  +'<div class="row"><button class="btn ghost" id="cleanup_btn">立即清理过期日志</button>'
  +'<a class="btn ghost" href="/llms.txt" target="_blank">Agent 指南</a>'
  +'<a class="btn ghost" href="/openapi.json" target="_blank">OpenAPI</a>'
  +'<a class="btn ghost" href="/sdk" target="_blank">SDK 列表</a></div></div>'
  +'</div>';
 $('#tk_create').onclick=async function(){
  try{var d=await api('/api/v1/admin/agent-tokens',{method:'POST',
    body:{name:$('#tk_name').value.trim()||'agent',scope:$('#tk_scope').value}});
   modal('<h2>Agent 令牌已创建</h2><p class="muted" style="margin:0">只显示这一次，请保存。CLI 用法：</p>'
    +'<label>令牌</label><div class="row"><input id="tkVal" readonly class="mono" style="flex:1" value="'+esc(d.token)+'">'
    +'<button class="btn small" onclick="copyText(document.getElementById(\\'tkVal\\').value)">复制</button></div>'
    +'<pre>export LOG_CENTER_URL='+location.origin+'\\nexport LOG_CENTER_TOKEN='+esc(d.token)+'\\nlogctl summary</pre>'
    +'<div class="row" style="justify-content:flex-end"><button class="btn" onclick="closeModal();viewSettings().then(refreshIcons)">完成</button></div>');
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
 try{await api('/api/v1/admin/agent-tokens/'+id,{method:'DELETE'});toast('已吊销');viewSettings().then(refreshIcons)}
 catch(e){toast(e.message)}
}
boot();

</script>
</body>
</html>`;
