import type { Reading, Variant } from './paddle.js';

export function paddleBatch(variant: Variant) {
  let worker: Worker | undefined;
  function close() {
    worker?.terminate();
    worker = undefined;
  }
  async function read(file: File): Promise<Reading | null> {
    if (typeof OffscreenCanvas === 'undefined' || typeof Worker === 'undefined') return null;
    worker ??= new Worker(new URL('./paddle-worker.ts', import.meta.url), {type:'module'});
    const root = new URL('./ocr/paddle/', document.baseURI).href;
    return new Promise(resolve => {
      const timeout = setTimeout(fail, 90000);
      function fail() {
        clearTimeout(timeout);
        close();
        resolve(null);
      }
      worker!.onerror = fail;
      worker!.onmessage = event => {
        clearTimeout(timeout);
        resolve(event.data);
      };
      worker!.postMessage({file, root, variant});
    });
  }
  return {read, close};
}
