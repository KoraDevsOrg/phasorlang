'use strict';
// Design Tokens & Responsive Styles for Kora-Omnia
function getOmniaStyles() {
  return `  :root {
    --bg: #070b12;
    --panel: #0f1623;
    --card: #151f31;
    --border: #24334d;
    --text: #e7eef8;
    --muted: #93a4be;
    --accent: #38bdf8;
    --accent2: #a78bfa;
    --ok: #34d399;
    --warn: #fbbf24;
    --danger: #f87171;
  }
  * { box-sizing: border-box; scrollbar-width: thin; scrollbar-color: #334155 #070b12; }
  ::-webkit-scrollbar { width: 7px; height: 7px; }
  ::-webkit-scrollbar-track { background: #070b12; }
  ::-webkit-scrollbar-thumb { background: #334155; border-radius: 6px; }
  html, body {
    margin: 0; padding: 0; height: 100%; background: var(--bg); color: var(--text);
    font-family: 'Segoe UI', system-ui, -apple-system, Roboto, sans-serif;
  }
  .app { display: grid; grid-template-columns: 380px 1fr; height: 100vh; overflow: hidden; }
  @media (max-width: 860px) {
    .app { grid-template-columns: 1fr; height: auto; overflow: auto; }
    .left { border-right: none; border-bottom: 1px solid var(--border); height: auto; }
  }
  .left {
    background: var(--panel); border-right: 1px solid var(--border);
    display: flex; flex-direction: column; height: 100vh; min-width: 0; overflow: hidden;
  }
  .stage-mini {
    position: relative; height: 225px; flex: 0 0 225px; background: #03060c;
    border-bottom: 1px solid var(--border); overflow: hidden;
  }
  .stage-mini:fullscreen, .stage-mini.is-fullscreen {
    position: fixed !important; inset: 0 !important; width: 100vw !important; height: 100vh !important;
    max-width: none !important; max-height: none !important; z-index: 9999 !important; border: none !important;
  }
  .stage-mini:fullscreen #stageSubtitleBar, .stage-mini.is-fullscreen #stageSubtitleBar {
    left: 10% !important; right: 10% !important; bottom: 56px !important;
    font-size: 18px !important; padding: 12px 22px !important;
  }
  canvas#avatarGl { width: 100%; height: 100%; display: block; cursor: grab; }
  canvas#avatarGl:active { cursor: grabbing; }
  .stage-hud {
    position: absolute; top: 8px; left: 8px; right: 8px; display: flex;
    justify-content: space-between; align-items: center; pointer-events: none; gap: 6px;
  }
  .pill {
    font-size: 10.5px; font-weight: 700; padding: 3px 8px; border-radius: 999px;
    background: rgba(7,11,18,0.78); border: 1px solid rgba(56,189,248,0.35); color: var(--accent);
    backdrop-filter: blur(5px);
  }
  .pill.ok { color: var(--ok); border-color: rgba(52,211,153,0.4); }
  .stage-actions {
    position: absolute; bottom: 8px; left: 8px; right: 8px; display: flex;
    justify-content: space-between; align-items: center; gap: 6px;
  }
  .tabs {
    display: grid; grid-template-columns: repeat(4, 1fr); gap: 4px;
    padding: 8px 10px 6px 10px; background: #0c121e; border-bottom: 1px solid var(--border);
  }
  .tab-btn {
    background: #131c2d; color: var(--muted); border: 1px solid #22314a; border-radius: 7px;
    padding: 6px 4px; font-size: 11px; font-weight: 700; cursor: pointer; text-align: center;
  }
  .tab-btn.active { background: #142a46; color: var(--accent); border-color: var(--accent); }
  .tab-body {
    flex: 1; overflow-y: auto; padding: 10px; display: flex; flex-direction: column; gap: 9px;
  }
  .tab-pane { display: none; flex-direction: column; gap: 9px; }
  .tab-pane.active { display: flex; }

  .card {
    background: var(--card); border: 1px solid var(--border); border-radius: 9px; padding: 9px;
    display: flex; flex-direction: column; gap: 7px;
  }
  .card h4 { margin: 0; font-size: 11px; text-transform: uppercase; letter-spacing: 0.6px; color: var(--muted); }
  .row { display: flex; gap: 6px; flex-wrap: wrap; align-items: center; }
  .grid2 { display: grid; grid-template-columns: 1fr 1fr; gap: 6px; }
  .btn {
    background: #1e293b; color: var(--text); border: 1px solid #334155; border-radius: 7px;
    padding: 7px 9px; font-size: 12px; font-weight: 600; cursor: pointer;
    display: inline-flex; align-items: center; justify-content: center; gap: 5px;
    transition: background 0.14s, border-color 0.14s;
  }
  .btn:hover { background: #29364d; border-color: #475569; }
  .btn.primary { background: #0284c7; border-color: #38bdf8; color: #fff; }
  .btn.ok { background: #059669; border-color: #34d399; color: #fff; }
  .btn.purple { background: #6d28d9; border-color: #a78bfa; color: #fff; }
  .btn.danger { background: #991b1b; border-color: #f87171; color: #fff; }
  .btn.sm { padding: 5px 8px; font-size: 11px; }
  input[type="text"], input[type="password"], select, textarea {
    width: 100%; background: #0a101b; color: var(--text); border: 1px solid var(--border);
    border-radius: 7px; padding: 7px 8px; font-size: 12.5px; font-family: inherit;
  }
  textarea.code-in {
    min-height: 92px; font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; font-size: 11.5px;
  }
  .hint { font-size: 11px; color: var(--muted); line-height: 1.38; }

  .preview-split { display: grid; grid-template-columns: 1fr 1fr; gap: 6px; }
  canvas.mini-vis {
    width: 100%; height: 84px; background: #060a12; border: 1px solid var(--border); border-radius: 7px; display: block;
  }
  video#camVideo { display: none; }

  .list-box { display: flex; flex-direction: column; gap: 5px; max-height: 170px; overflow-y: auto; }
  .list-item {
    background: #0d1422; border: 1px solid #22304a; border-radius: 7px; padding: 6px 8px;
    display: flex; justify-content: space-between; align-items: center; gap: 6px; cursor: pointer;
    font-size: 11.5px;
  }
  .list-item:hover { border-color: var(--accent); background: #122036; }
  .list-item .sub { font-size: 10px; color: var(--muted); }

  /* ---- Columna Derecha: Chat Multimodal ---- */
  .right {
    display: grid; grid-template-rows: auto 1fr auto; height: 100vh; min-width: 0; overflow: hidden;
  }
  @media (max-width: 860px) { .right { height: 72vh; } }
  .chat-top {
    background: #0c1320; border-bottom: 1px solid var(--border); padding: 9px 14px;
    display: flex; justify-content: space-between; align-items: center; gap: 8px; flex-wrap: wrap;
  }
  .chat-title { font-weight: 800; font-size: 14px; color: var(--accent); display: flex; align-items: center; gap: 8px; }
  .chat-log {
    overflow-y: auto; padding: 14px; display: flex; flex-direction: column; gap: 11px;
  }
  .msg {
    max-width: 86%; padding: 10px 13px; border-radius: 12px; font-size: 13.8px; line-height: 1.5;
    white-space: pre-wrap; word-break: break-word;
  }
  .msg.user {
    align-self: flex-end; background: #143252; border: 1px solid #24578a; color: #f0f7ff;
  }
  .msg.kora {
    align-self: flex-start; background: #121b2b; border: 1px solid var(--border); color: var(--text);
  }
  .msg .meta { font-size: 10.5px; color: var(--muted); margin-top: 6px; font-family: ui-monospace, Consolas, monospace; }
  .msg pre {
    position: relative; background: #080d16; border: 1px solid #253652; border-radius: 8px;
    padding: 30px 10px 10px 10px; overflow-x: auto; font-family: ui-monospace, Consolas, monospace;
    font-size: 12px; margin: 7px 0; color: #cde6ff; white-space: pre;
  }
  .copy-code-btn {
    position: absolute; top: 5px; right: 6px; font-size: 10.5px; padding: 2px 8px; border-radius: 5px;
    background: #1e3a5f; color: #e0f2fe; border: 1px solid #38bdf8; cursor: pointer;
  }
  .teach-inline-btn {
    margin-left: 8px; font-size: 10px; padding: 2px 7px; border-radius: 999px;
    background: #17253b; color: var(--accent); border: 1px solid #2b456b; cursor: pointer;
  }
  .teach-inline-btn:hover { background: #1e3a5f; color: #fff; }
  .inline-editor {
    margin-top: 8px; padding: 8px; background: #0a111e; border: 1px solid #2b456b;
    border-radius: 8px; display: flex; flex-direction: column; gap: 6px;
  }
  .chat-bottom {
    background: var(--panel); border-top: 1px solid var(--border); padding: 10px 12px;
    display: flex; flex-direction: column; gap: 7px;
  }
  .quick-bar { display: flex; gap: 6px; flex-wrap: wrap; }
  .input-row { display: flex; gap: 8px; align-items: center; }
  .input-row input { flex: 1; padding: 10px 12px; font-size: 13.5px; }`;
}
module.exports = { getOmniaStyles };
