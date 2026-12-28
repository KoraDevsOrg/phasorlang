'use strict';

// ============================================================================
// AI/OMNIA_SERVER.JS — Puente Local Soberano (127.0.0.1:8768)
// Provee:
//   1. Servicio de dist/kora_omnia_agent.html con headers COOP/COEP (activa
//      4 hilos 🌿 Ecológico SharedArrayBuffer + Cámara + Micrófono en vivo).
//   2. API Local Segura (`KoraSelfDevBridge`, Default-Deny + Auto-Relock) para
//      que Kora-Omnia pueda leer/editar sus propios archivos con Diff+Rollback,
//      ejecutar consola controlada y operar Git/GitHub (clone, fork, push, pull)
//      únicamente tras confirmación explícita del usuario.
// ============================================================================

const http = require('http');
const fs = require('fs');
const path = require('path');
const { KoraSelfDevBridge } = require('../compiler/kora_self_dev_bridge');

const PORT = 8768;
const rootDir = path.resolve(__dirname, '..');
const htmlPath = path.join(rootDir, 'dist', 'kora_omnia_agent.html');
const bridge = new KoraSelfDevBridge(rootDir);

function readJsonBody(req, maxBytes = 524288) {
  return new Promise((resolve, reject) => {
    let body = '';
    req.on('data', chunk => {
      body += chunk;
      if (body.length > maxBytes) {
        reject(new Error('Payload demasiado grande.'));
        req.destroy();
      }
    });
    req.on('end', () => {
      try { resolve(body ? JSON.parse(body) : {}); }
      catch (e) { reject(new Error('JSON inválido.')); }
    });
    req.on('error', reject);
  });
}

function sendJson(res, status, obj) {
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store'
  });
  res.end(JSON.stringify(obj));
}

const server = http.createServer(async (req, res) => {
  try {
    if (req.method === 'GET' && (req.url === '/' || req.url === '/index.html')) {
      if (!fs.existsSync(htmlPath)) {
        res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
        res.end('Falta dist/kora_omnia_agent.html. Ejecuta: node tools/build_kora_omnia_app.js');
        return;
      }
      res.writeHead(200, {
        'Content-Type': 'text/html; charset=utf-8',
        'Cache-Control': 'no-store',
        'Cross-Origin-Opener-Policy': 'same-origin',
        'Cross-Origin-Embedder-Policy': 'require-corp'
      });
      res.end(fs.readFileSync(htmlPath));
      return;
    }

    if (req.method === 'POST' && req.url.startsWith('/api/dev/')) {
      const data = await readJsonBody(req);
      if (req.url === '/api/dev/list') {
        return sendJson(res, 200, { ok: true, files: bridge.listWorkspaceFiles(data.dir || '.', 120) });
      }
      if (req.url === '/api/dev/read') {
        return sendJson(res, 200, { ok: true, file: bridge.readWorkspaceFile(data.path) });
      }
      if (req.url === '/api/dev/propose-edit') {
        const prop = bridge.proposeFileEdit(data.path, data.content);
        return sendJson(res, 200, { ok: true, proposal: prop });
      }
      if (req.url === '/api/dev/apply-edit') {
        if (data.confirmedByUser !== true) {
          return sendJson(res, 403, { ok: false, error: 'DENIED_DEFAULT_LOCK: Falta confirmación explícita del usuario.' });
        }
        const prop = bridge.proposeFileEdit(data.path, data.content);
        const tok = bridge.issueApprovalToken('file_edit', prop.actionSig);
        const applied = bridge.applyFileEdit(data.path, data.content, tok);
        return sendJson(res, 200, applied);
      }
      if (req.url === '/api/dev/rollback') {
        return sendJson(res, 200, bridge.rollbackFileEdit(data.path));
      }
      if (req.url === '/api/dev/terminal') {
        if (data.confirmedByUser !== true) {
          return sendJson(res, 403, { ok: false, error: 'DENIED_DEFAULT_LOCK: Autoriza explícitamente el comando antes de ejecutar.' });
        }
        const cmd = String(data.command || '').trim();
        const tok = bridge.issueApprovalToken('terminal_cmd', `cmd:${cmd}`, { networkApproved: data.networkApproved === true });
        const out = bridge.runGuardedTerminalCommand(cmd, tok);
        return sendJson(res, 200, out);
      }
      if (req.url === '/api/dev/git') {
        const op = String(data.op || '').trim();
        const isRead = ['status', 'diff', 'log', 'branch_list'].includes(op);
        let tok = null;
        if (!isRead) {
          if (data.confirmedByUser !== true) {
            return sendJson(res, 403, { ok: false, error: 'DENIED_DEFAULT_LOCK: Autoriza explícitamente esta operación Git/GitHub.' });
          }
          // Pre-construir firma exacta usando validación interna
          const preview = buildGitSigPreview(bridge, op, data.params || {});
          tok = bridge.issueApprovalToken('git_op', preview, { networkApproved: data.networkApproved === true });
        }
        const out = bridge.runGuardedGitOperation(op, data.params || {}, tok);
        return sendJson(res, 200, out);
      }
    }

    res.writeHead(404);
    res.end('Not found');
  } catch (err) {
    sendJson(res, 400, { ok: false, error: err.message });
  }
});

function buildGitSigPreview(br, op, params) {
  let args = [];
  if (op === 'branch_create') args = ['checkout', '-b', String(params.branch || '').replace(/[^a-zA-Z0-9._/-]/g, '')];
  else if (op === 'add') args = ['add', params.file ? br.resolveSafeWorkspacePath(params.file).relPath : '.'];
  else if (op === 'commit') args = ['commit', '-m', String(params.message || '').trim()];
  else if (op === 'restore') args = ['restore', br.resolveSafeWorkspacePath(params.file).relPath];
  else if (op === 'clone') args = ['clone', String(params.url || '').trim(), br.resolveSafeWorkspacePath(params.destDir || 'clones/repo').relPath];
  else if (op === 'fetch') args = ['fetch', '--prune'];
  else if (op === 'pull') args = ['pull', '--ff-only'];
  else if (op === 'push') {
    const r = String(params.remote || 'origin').replace(/[^a-zA-Z0-9._-]/g, '');
    const b = String(params.branch || '').replace(/[^a-zA-Z0-9._/-]/g, '');
    args = b ? ['push', '-u', r, b] : ['push', r];
  } else if (op === 'fork') args = ['repo', 'fork', String(params.repo || '').trim(), '--clone=false'];
  return `git:${op}:${args.join(' ')}`;
}

if (require.main === module) {
  server.listen(PORT, '127.0.0.1', () => {
    console.log(`🌌 Kora-Omnia (Multi-Hilo Eco + Cámara + Mic + Auto-Dev/Git) listo en: http://localhost:${PORT}`);
  });
}

module.exports = { server, bridge };
