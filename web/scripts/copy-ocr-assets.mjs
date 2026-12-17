import { cp, mkdir, rm, readFile, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const webRoot = dirname(here);
const output = join(webRoot, 'public', 'ocr');
const require = createRequire(import.meta.url);
const packageRoot = (name) => dirname(require.resolve(`${name}/package.json`));

await rm(output, { recursive: true, force: true });
await mkdir(join(output, 'core'), { recursive: true });
await mkdir(join(output, 'lang'), { recursive: true });
await mkdir(join(webRoot, 'public'), { recursive: true });
await cp(join(webRoot, '..', 'favicon.svg'), join(webRoot, 'public', 'favicon.svg'));
await cp(join(packageRoot('tesseract.js'), 'dist', 'worker.min.js'), join(output, 'worker.min.js'));
await cp(join(webRoot, 'static', 'ocr-core-loader.js'), join(output, 'core-loader.js'));

const coreDir = packageRoot('tesseract.js-core');
const variants = [
  'tesseract-core-lstm',
  'tesseract-core-simd-lstm',
  'tesseract-core-relaxedsimd-lstm',
];
for (const variant of variants) {
  await cp(join(coreDir, `${variant}.js`), join(output, 'core', `${variant}.js`));
  await cp(join(coreDir, `${variant}.wasm`), join(output, 'core', `${variant}.wasm`));
}

await cp(join(packageRoot('@tesseract.js-data/eng'), '4.0.0_best_int', 'eng.traineddata.gz'), join(output, 'lang', 'eng.traineddata.gz'));
const paddle = join(output, 'paddle');
const cache = join(webRoot, 'node_modules', '.cache', 'paddle');
await mkdir(paddle, { recursive: true });
await mkdir(cache, { recursive: true });
const runtime = dirname(require.resolve('onnxruntime-web'));
for (const file of ['ort.wasm.min.mjs', 'ort-wasm-simd-threaded.mjs', 'ort-wasm-simd-threaded.wasm']) {
  await cp(join(runtime, file), join(paddle, file));
}

const models = {
  tiny: '9ef676d6ed3c88256a2d92c640c44f25b0c40947e111b14b8be8f594091563e6',
  small: '5435fd747c9e0efe15a96d0b378d5bd157e9492ed8fd80edf08f30d02fa24634',
};
for (const [size, digest] of Object.entries(models)) {
  const name = size + '.onnx';
  const local = join(cache, name);
  let bytes;
  try {
    bytes = await readFile(local);
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
    const url = 'https://huggingface.co/PaddlePaddle/PP-OCRv6_' + size + '_rec_onnx/resolve/main/inference.onnx';
    const response = await fetch(url, { signal: AbortSignal.timeout(120000) });
    if (!response.ok) throw new Error(name + ' download failed: ' + response.status);
    bytes = new Uint8Array(await response.arrayBuffer());
  }
  if (createHash('sha256').update(bytes).digest('hex') !== digest) {
    throw new Error('Unexpected PP-OCRv6 checksum: ' + name);
  }
  await writeFile(local, bytes);
  await writeFile(join(paddle, name), bytes);
}
console.log(`Copied self-hosted OCR assets to ${output}`);
