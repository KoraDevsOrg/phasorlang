'use strict';

/**
 * Kora-Mind Local LLM Setup (100% Portable, Zero Python, Zero Installers)
 * Descarga:
 *  1. llama-server.exe oficial (ggml-org/llama.cpp Windows x64 CPU, ~28 MB) en ai/bin/
 *  2. Qwen2.5-1.5B-Instruct Q4_K_M (.gguf, ~1.12 GB) en ai/models/
 */

const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');
const { Readable } = require('stream');
const { pipeline } = require('stream/promises');

const ROOT = path.resolve(__dirname, '..');
const BIN_DIR = path.join(ROOT, 'ai', 'bin');
const MODELS_DIR = path.join(ROOT, 'ai', 'models');

const LLAMA_ZIP_URL = 'https://github.com/ggml-org/llama.cpp/releases/download/b13741/llama-b13741-bin-win-cpu-x64.zip';
const LLAMA_ZIP_PATH = path.join(BIN_DIR, 'llama-win-cpu-x64.zip');
const LLAMA_SERVER_EXE = path.join(BIN_DIR, 'llama-server.exe');

const MODEL_FILENAME = 'qwen2.5-1.5b-instruct-q4_k_m.gguf';
const MODEL_URL = `https://huggingface.co/Qwen/Qwen2.5-1.5B-Instruct-GGUF/resolve/main/${MODEL_FILENAME}`;
const MODEL_PATH = path.join(MODELS_DIR, MODEL_FILENAME);

async function downloadFile(url, destPath, label) {
  const tmpPath = destPath + '.part';
  console.log(`[Kora-Setup] Descargando ${label}...`);
  const res = await fetch(url, {
    redirect: 'follow',
    headers: { 'User-Agent': 'KoraMind-Setup/2.0' }
  });
  if (!res.ok) {
    throw new Error(`HTTP ${res.status} descargando ${url}`);
  }
  const totalBytes = Number(res.headers.get('content-length') || 0);
  let downloaded = 0;
  let lastPct = -10;

  const nodeStream = Readable.fromWeb(res.body);
  nodeStream.on('data', (chunk) => {
    downloaded += chunk.length;
    if (totalBytes > 0) {
      const pct = Math.floor((downloaded / totalBytes) * 100);
      if (pct >= lastPct + 10) {
        lastPct = pct;
        console.log(`  -> ${label}: ${pct}% (${(downloaded / 1e6).toFixed(1)} / ${(totalBytes / 1e6).toFixed(1)} MB)`);
      }
    }
  });

  await pipeline(nodeStream, fs.createWriteStream(tmpPath));
  fs.renameSync(tmpPath, destPath);
  const finalSize = fs.statSync(destPath).size;
  console.log(`[Kora-Setup] OK ${label} (${(finalSize / 1e6).toFixed(1)} MB)`);
}

async function main() {
  fs.mkdirSync(BIN_DIR, { recursive: true });
  fs.mkdirSync(MODELS_DIR, { recursive: true });

  if (!fs.existsSync(LLAMA_SERVER_EXE)) {
    await downloadFile(LLAMA_ZIP_URL, LLAMA_ZIP_PATH, 'llama-server.exe (llama.cpp CPU AVX2)');
    console.log('[Kora-Setup] Extrayendo llama-server.exe y DLLs en ai/bin/...');
    execFileSync('powershell.exe', [
      '-NoProfile', '-Command',
      `Expand-Archive -Path '${LLAMA_ZIP_PATH}' -DestinationPath '${BIN_DIR}' -Force`
    ], { stdio: 'inherit' });
    if (fs.existsSync(LLAMA_ZIP_PATH)) {
      fs.unlinkSync(LLAMA_ZIP_PATH);
    }
    if (!fs.existsSync(LLAMA_SERVER_EXE)) {
      throw new Error('No se encontró llama-server.exe después de descomprimir.');
    }
    console.log('[Kora-Setup] llama-server.exe listo:', LLAMA_SERVER_EXE);
  } else {
    console.log('[Kora-Setup] llama-server.exe ya existe:', LLAMA_SERVER_EXE);
  }

  if (!fs.existsSync(MODEL_PATH) || fs.statSync(MODEL_PATH).size < 500_000_000) {
    await downloadFile(MODEL_URL, MODEL_PATH, 'Qwen2.5-1.5B-Instruct Q4_K_M (.gguf)');
  } else {
    console.log('[Kora-Setup] Modelo GGUF ya existe:', MODEL_PATH, `(${(fs.statSync(MODEL_PATH).size / 1e6).toFixed(1)} MB)`);
  }

  console.log('\n[Kora-Setup] TODO LISTO. Ejecuta: node ai/kora_server.js');
}

main().catch((err) => {
  console.error('[Kora-Setup] ERROR:', err.message);
  process.exit(1);
});
