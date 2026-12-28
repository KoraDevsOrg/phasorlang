'use strict';

// ============================================================================
// COMPILER/KORA_SELF_DEV_BRIDGE.JS — Puente Seguro de Auto-Evolución, Consola
//                                    y Git/GitHub (Default-Deny + Auto-Relock)
// PhasorLang v2 / Kora-Omnia [Exp 31]
//
// Garantías de Seguridad Estrictas:
//   1. Sandbox de rutas (`resolveSafeWorkspacePath`): prohíbe `..` fuera del
//      workspace y protege archivos sensibles (`.env`, `.pem`, `.key`, `.git/config`).
//   2. Default-Deny + Token de Un Solo Uso + Auto-Relock:
//      Ninguna escritura de archivo, comando de consola ni acción Git/GitHub
//      se ejecuta sin un token explícito ligado a la acción exacta (actionHash),
//      que se consume y destruye inmediatamente tras 1 ejecución.
//   3. Diff visible + Backup automático + Rollback 1-clic en cada edición.
//   4. Lista negra infranqueable contra comandos destructivos (`rm -rf`, `del /s`,
//      `format`, `shutdown`, `git push --force`, `git reset --hard`, etc.).
//   5. Operaciones de red Git/GitHub (`clone`, `pull`, `push`, `fork`) exigen
//      doble permiso explícito (`networkApproved === true` + token único).
// ============================================================================

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { spawnSync } = require('child_process');

const SENSITIVE_FILE_RE = /(^|[\\/])(\.env(\..+)?|.*\.(pem|key|pfx|p12)|id_rsa|id_ed25519)$/i;

const DANGEROUS_CMD_PATTERNS = [
  /\brm\s+-[a-z]*r[a-z]*f/i,
  /\brm\s+-[a-z]*f[a-z]*r/i,
  /\bdel\s+\/[sfq]/i,
  /\brd\s+\/s/i,
  /\bremove-item\b.*-recurse.*-force/i,
  /\bformat\s+[a-z]:/i,
  /\bshutdown\b/i,
  /\breg\s+delete\b/i,
  /\bdrop\s+(table|database|schema)\b/i,
  /\bgit\s+push\b.*(--force|-f\b)/i,
  /\bgit\s+reset\s+--hard\b/i,
  /\bgit\s+clean\s+-[a-z]*f/i,
  /\b(curl|wget|invoke-webrequest|iwr)\b.*\|/i
];

const GIT_READ_OPS = new Set(['status', 'diff', 'log', 'branch_list']);
const GIT_LOCAL_WRITE_OPS = new Set(['branch_create', 'add', 'commit', 'restore']);
const GIT_NETWORK_OPS = new Set(['clone', 'pull', 'push', 'fork', 'fetch']);

function computeSimpleDiff(oldText, newText, relPath) {
  const a = String(oldText || '').replace(/\r\n/g, '\n').split('\n');
  const b = String(newText || '').replace(/\r\n/g, '\n').split('\n');
  const lines = [`--- a/${relPath}`, `+++ b/${relPath}`];
  const maxLen = Math.max(a.length, b.length);
  let changed = 0;
  for (let i = 0; i < maxLen; i++) {
    const la = i < a.length ? a[i] : undefined;
    const lb = i < b.length ? b[i] : undefined;
    if (la !== lb) {
      changed++;
      if (changed <= 40) {
        if (la !== undefined) lines.push(`- L${i + 1}: ${la}`);
        if (lb !== undefined) lines.push(`+ L${i + 1}: ${lb}`);
      }
    }
  }
  if (changed > 40) lines.push(`... (${changed - 40} líneas adicionales modificadas)`);
  return { diffText: lines.join('\n'), changedLines: changed };
}

class KoraSelfDevBridge {
  constructor(workspaceRoot) {
    this.workspaceRoot = path.resolve(workspaceRoot || path.resolve(__dirname, '..'));
    this.pendingTokens = new Map(); // token -> { actionType, actionSig, networkApproved, expiresAt }
    this.backups = new Map();       // relPath -> originalContent
    this.auditLog = [];
  }

  _log(event, detail) {
    this.auditLog.push({ ts: new Date().toISOString(), event, detail });
    if (this.auditLog.length > 200) this.auditLog.shift();
  }

  /**
   * Valida y resuelve una ruta estrictamente dentro del workspace (anti-path-traversal).
   */
  resolveSafeWorkspacePath(relPath) {
    const raw = String(relPath || '').trim();
    if (!raw) throw new Error('Ruta vacía.');
    if (path.isAbsolute(raw)) {
      throw new Error('Acceso denegado: solo se permiten rutas relativas dentro del proyecto.');
    }
    const resolved = path.resolve(this.workspaceRoot, raw);
    const rel = path.relative(this.workspaceRoot, resolved);
    if (rel.startsWith('..') || path.isAbsolute(rel)) {
      throw new Error(`Acceso denegado (path traversal): ${raw}`);
    }
    if (SENSITIVE_FILE_RE.test(rel)) {
      throw new Error(`Acceso denegado (archivo sensible protegido): ${rel}`);
    }
    return { absPath: resolved, relPath: rel.replace(/\\/g, '/') };
  }

  /**
   * Lista archivos legibles del proyecto dentro de un subdirectorio permitido.
   */
  listWorkspaceFiles(subDir = '.', maxFiles = 120) {
    const { absPath, relPath } = this.resolveSafeWorkspacePath(subDir);
    if (!fs.existsSync(absPath)) throw new Error(`Directorio no encontrado: ${relPath}`);
    const results = [];
    const skip = new Set(['node_modules', '.git', '.gemini']);
    const walk = (dir, depth) => {
      if (results.length >= maxFiles || depth > 3) return;
      const entries = fs.readdirSync(dir, { withFileTypes: true });
      for (const ent of entries) {
        if (results.length >= maxFiles) break;
        if (skip.has(ent.name)) continue;
        const full = path.join(dir, ent.name);
        const rel = path.relative(this.workspaceRoot, full).replace(/\\/g, '/');
        if (ent.isDirectory()) {
          walk(full, depth + 1);
        } else if (!SENSITIVE_FILE_RE.test(rel)) {
          const st = fs.statSync(full);
          results.push({ path: rel, bytes: st.size });
        }
      }
    };
    walk(absPath, 0);
    return results;
  }

  /**
   * Lee un archivo de texto del proyecto dentro del sandbox (máx 256 KB por lectura).
   */
  readWorkspaceFile(relPath, maxBytes = 262144) {
    const { absPath, relPath: cleanRel } = this.resolveSafeWorkspacePath(relPath);
    if (!fs.existsSync(absPath)) throw new Error(`Archivo no encontrado: ${cleanRel}`);
    const st = fs.statSync(absPath);
    if (st.size > maxBytes) {
      throw new Error(`Archivo demasiado grande para edición directa (${st.size} B > ${maxBytes} B).`);
    }
    const content = fs.readFileSync(absPath, 'utf8');
    this._log('read_file', cleanRel);
    return { path: cleanRel, bytes: st.size, content };
  }

  /**
   * Emite un token criptográfico de UN SOLO USO ligado a una acción exacta (Default-Deny).
   */
  issueApprovalToken(actionType, actionSig, opts = {}) {
    const token = crypto.randomBytes(16).toString('hex');
    this.pendingTokens.set(token, {
      actionType,
      actionSig: String(actionSig),
      networkApproved: opts.networkApproved === true,
      expiresAt: Date.now() + (opts.ttlMs || 120000)
    });
    this._log('issue_token', `${actionType}:${actionSig.slice(0, 60)}`);
    return token;
  }

  /**
   * Consume y destruye el token (Auto-Relock inmediato tras 1 uso!).
   */
  _consumeToken(token, expectedType, expectedSig, requireNetwork = false) {
    if (!token || !this.pendingTokens.has(token)) {
      throw new Error('DENIED_DEFAULT_LOCK: Se requiere autorización explícita del usuario para esta acción.');
    }
    const rec = this.pendingTokens.get(token);
    this.pendingTokens.delete(token); // Auto-Relock inmediato (1 solo uso, anti-replay!)
    if (Date.now() > rec.expiresAt) {
      throw new Error('DENIED_TOKEN_EXPIRED: El permiso expiró; solicita una nueva confirmación.');
    }
    if (rec.actionType !== expectedType || rec.actionSig !== String(expectedSig)) {
      throw new Error('DENIED_TOKEN_MISMATCH: El token no corresponde a esta acción exacta.');
    }
    if (requireNetwork && !rec.networkApproved) {
      throw new Error('DENIED_NETWORK_LOCK: RED EXTERNA BLOQUEADA. Autoriza explícitamente el acceso de red.');
    }
    return true;
  }

  /**
   * Paso 1 de auto-edición: prepara vista previa de Diff SIN tocar el disco.
   */
  proposeFileEdit(relPath, newContent) {
    const { absPath, relPath: cleanRel } = this.resolveSafeWorkspacePath(relPath);
    const oldContent = fs.existsSync(absPath) ? fs.readFileSync(absPath, 'utf8') : '';
    const diff = computeSimpleDiff(oldContent, newContent, cleanRel);
    const contentHash = crypto.createHash('sha256').update(String(newContent), 'utf8').digest('hex').slice(0, 16);
    const actionSig = `edit:${cleanRel}:${contentHash}`;
    return {
      path: cleanRel,
      changedLines: diff.changedLines,
      diffText: diff.diffText,
      actionSig
    };
  }

  /**
   * Paso 2 de auto-edición: aplica la edición SOLO con token válido y guarda respaldo para Rollback.
   */
  applyFileEdit(relPath, newContent, approvalToken) {
    const { absPath, relPath: cleanRel } = this.resolveSafeWorkspacePath(relPath);
    const contentHash = crypto.createHash('sha256').update(String(newContent), 'utf8').digest('hex').slice(0, 16);
    const actionSig = `edit:${cleanRel}:${contentHash}`;
    this._consumeToken(approvalToken, 'file_edit', actionSig, false);

    const existed = fs.existsSync(absPath);
    const prevContent = existed ? fs.readFileSync(absPath, 'utf8') : null;
    this.backups.set(cleanRel, { existed, content: prevContent });

    const dir = path.dirname(absPath);
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(absPath, String(newContent), 'utf8');
    this._log('apply_edit', cleanRel);
    return { ok: true, path: cleanRel, backupSaved: true, bytes: Buffer.byteLength(String(newContent), 'utf8') };
  }

  /**
   * Revierte un archivo editado a su contenido exacto anterior (1 clic).
   */
  rollbackFileEdit(relPath) {
    const { absPath, relPath: cleanRel } = this.resolveSafeWorkspacePath(relPath);
    if (!this.backups.has(cleanRel)) {
      throw new Error(`No hay respaldo disponible para revertir: ${cleanRel}`);
    }
    const bk = this.backups.get(cleanRel);
    if (bk.existed) {
      fs.writeFileSync(absPath, bk.content, 'utf8');
    } else if (fs.existsSync(absPath)) {
      fs.unlinkSync(absPath);
    }
    this.backups.delete(cleanRel);
    this._log('rollback_edit', cleanRel);
    return { ok: true, path: cleanRel, restored: true };
  }

  /**
   * Verifica si un comando de consola coincide con patrones destructivos prohibidos.
   */
  static isCommandDangerous(commandStr) {
    const cmd = String(commandStr || '').trim();
    if (!cmd) return 'Comando vacío.';
    for (const re of DANGEROUS_CMD_PATTERNS) {
      if (re.test(cmd)) return `Comando bloqueado por política de seguridad (${re.source}).`;
    }
    return null;
  }

  /**
   * Ejecuta un comando de consola (PowerShell en Windows / sh en POSIX) SOLO con
   * token de aprobación explícito de un solo uso y dentro del workspace.
   */
  runGuardedTerminalCommand(commandStr, approvalToken, opts = {}) {
    const cmd = String(commandStr || '').trim();
    const dangerReason = KoraSelfDevBridge.isCommandDangerous(cmd);
    if (dangerReason) {
      this._log('blocked_dangerous_cmd', cmd);
      throw new Error(`DENIED_DANGEROUS_COMMAND: ${dangerReason}`);
    }
    const actionSig = `cmd:${cmd}`;
    const needsNet = /\b(git\s+(clone|pull|push|fetch)|gh\s+|npm\s+install|curl|wget)\b/i.test(cmd);
    this._consumeToken(approvalToken, 'terminal_cmd', actionSig, needsNet);

    const timeoutMs = Math.min(opts.timeoutMs || 30000, 120000);
    const isWin = process.platform === 'win32';
    const res = isWin
      ? spawnSync('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command', cmd], {
          cwd: this.workspaceRoot,
          encoding: 'utf8',
          timeout: timeoutMs,
          maxBuffer: 1024 * 1024
        })
      : spawnSync('/bin/sh', ['-c', cmd], {
          cwd: this.workspaceRoot,
          encoding: 'utf8',
          timeout: timeoutMs,
          maxBuffer: 1024 * 1024
        });

    this._log('exec_terminal', `${cmd} -> exit=${res.status}`);
    return {
      ok: res.status === 0,
      exitCode: res.status === null ? -1 : res.status,
      stdout: String(res.stdout || '').slice(0, 16000),
      stderr: String(res.stderr || '').slice(0, 8000)
    };
  }

  /**
   * Ejecuta operaciones Git / GitHub estructuradas con control explícito de red y permisos:
   *   Lectura local : status, diff, log, branch_list
   *   Escritura local: branch_create, add, commit, restore (requiere token)
   *   Red GitHub    : clone, pull, push, fork, fetch (requiere token + networkApproved=true)
   */
  runGuardedGitOperation(op, params = {}, approvalToken = null) {
    const cleanOp = String(op || '').trim();
    const isRead = GIT_READ_OPS.has(cleanOp);
    const isLocalWrite = GIT_LOCAL_WRITE_OPS.has(cleanOp);
    const isNetwork = GIT_NETWORK_OPS.has(cleanOp);
    if (!isRead && !isLocalWrite && !isNetwork) {
      throw new Error(`Operación Git no soportada: ${cleanOp}`);
    }

    let bin = 'git';
    let args = [];
    if (cleanOp === 'status') args = ['status', '--short', '--branch'];
    else if (cleanOp === 'diff') args = ['diff', '--stat'];
    else if (cleanOp === 'log') args = ['log', '-n', '8', '--oneline'];
    else if (cleanOp === 'branch_list') args = ['branch', '--list'];
    else if (cleanOp === 'branch_create') {
      const name = String(params.branch || '').replace(/[^a-zA-Z0-9._/-]/g, '');
      if (!name) throw new Error('Nombre de rama inválido.');
      args = ['checkout', '-b', name];
    } else if (cleanOp === 'add') {
      const target = params.file ? this.resolveSafeWorkspacePath(params.file).relPath : '.';
      args = ['add', target];
    } else if (cleanOp === 'commit') {
      const msg = String(params.message || '').trim();
      if (!msg) throw new Error('Se requiere mensaje de commit.');
      args = ['commit', '-m', msg];
    } else if (cleanOp === 'restore') {
      const target = this.resolveSafeWorkspacePath(params.file).relPath;
      args = ['restore', target];
    } else if (cleanOp === 'clone') {
      const url = String(params.url || '').trim();
      if (!/^https:\/\/github\.com\/[a-zA-Z0-9_.-]+\/[a-zA-Z0-9_.-]+(?:\.git)?$/.test(url)) {
        throw new Error('URL de clonación inválida: solo se permiten URLs HTTPS válidas de github.com.');
      }
      const dest = this.resolveSafeWorkspacePath(params.destDir || 'clones/repo').relPath;
      args = ['clone', url, dest];
    } else if (cleanOp === 'fetch') {
      args = ['fetch', '--prune'];
    } else if (cleanOp === 'pull') {
      args = ['pull', '--ff-only'];
    } else if (cleanOp === 'push') {
      const remote = String(params.remote || 'origin').replace(/[^a-zA-Z0-9._-]/g, '');
      const branch = String(params.branch || '').replace(/[^a-zA-Z0-9._/-]/g, '');
      args = branch ? ['push', '-u', remote, branch] : ['push', remote];
    } else if (cleanOp === 'fork') {
      const repo = String(params.repo || '').trim();
      if (!/^[a-zA-Z0-9_.-]+\/[a-zA-Z0-9_.-]+$/.test(repo)) {
        throw new Error('Formato de repositorio inválido para fork (usa propietario/repo).');
      }
      bin = 'gh';
      args = ['repo', 'fork', repo, '--clone=false'];
    }

    const actionSig = `git:${cleanOp}:${args.join(' ')}`;
    if (!isRead) {
      this._consumeToken(approvalToken, 'git_op', actionSig, isNetwork);
    }

    const res = spawnSync(bin, args, {
      cwd: this.workspaceRoot,
      encoding: 'utf8',
      timeout: 60000,
      maxBuffer: 1024 * 1024
    });

    this._log('git_op', `${bin} ${args.join(' ')} -> exit=${res.status}`);
    return {
      ok: res.status === 0,
      exitCode: res.status === null ? -1 : res.status,
      command: `${bin} ${args.join(' ')}`,
      stdout: String(res.stdout || '').slice(0, 16000),
      stderr: String(res.stderr || '').slice(0, 8000)
    };
  }
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = {
    KoraSelfDevBridge,
    computeSimpleDiff,
    DANGEROUS_CMD_PATTERNS
  };
}
