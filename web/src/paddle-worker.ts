import { boxes, decode, locate, parseReadings, marker, type Variant } from './paddle.js';

async function initialize(root: string, variant: Variant) {
  const url = root + 'ort.wasm.min.mjs';
  const ort: typeof import('onnxruntime-web') = await import(/* @vite-ignore */ url);
  ort.env.wasm.numThreads = 1;
  ort.env.wasm.wasmPaths = root;
  const session = await ort.InferenceSession.create(root + variant + '.onnx', {executionProviders:['wasm']});
  return {ort, session};
}

// One worker per batch, bound to one variant. Termination frees the WASM heap.
let engine: ReturnType<typeof initialize> | undefined;
async function read(file: File, root: string, variant: Variant) {
  const image = await createImageBitmap(file);
  const height = Math.round(image.height * 1080 / image.width);
  if (height < 1450 || height > 3000) { image.close(); return null; }
  const page = new OffscreenCanvas(1080,height);
  const ctx = page.getContext('2d')!;
  ctx.drawImage(image,0,0,1080,height);
  image.close();
  const pixels = ctx.getImageData(0,0,1080,height).data;
  const offset = locate(pixels);
  if (offset === null) return null;
  const {ort, session} = await (engine ??= initialize(root,variant));
  const values: Record<string,string> = {};
  // Match the isolated grayscale strips used for segment recognition. Scaling
  // directly from the page blends neighboring glyphs into the crop edges.
  const strip = new OffscreenCanvas(59,20).getContext('2d')!;
  const regions = boxes(pixels,offset);
  for (const [key,[x,y,w,h]] of Object.entries(regions)) {
    if (!x) continue;
    const size = Math.round(w*48/h);
    const width = Math.max(160,Math.ceil(size/32)*32);
    const crop = new OffscreenCanvas(width,48).getContext('2d')!;
    crop.fillStyle = 'white';
    crop.fillRect(0,0,width,48);
    if (key.startsWith('segment_') && variant === 'tiny') {
      const tile = ctx.getImageData(x,y+offset,w,h);
      const data = tile.data;
      for (let i=0; i<data.length; i+=4) {
        data[i] = data[i+1] = data[i+2] = Math.floor((299*data[i]+587*data[i+1]+114*data[i+2])/1000);
      }
      strip.putImageData(tile,0,0);
      crop.drawImage(strip.canvas,6,0,142,48);
    } else {
      crop.drawImage(page,x,y+offset,w,h,(width-size)>>1,0,size,48);
    }
    const rgba = crop.getImageData(0,0,width,48).data;
    const plane = width*48;
    const input = new Float32Array(plane*3);
    for (let i=0; i<plane; i++) input[i] = rgba[i*4]/127.5-1;
    input.set(input.subarray(0,plane),plane);
    input.set(input.subarray(0,plane),plane*2);
    const tensor = new ort.Tensor('float32',input,[1,3,48,width]);
    const result = (await session.run({[session.inputNames[0]]:tensor}))[session.outputNames[0]];
    values[key] = decode(result.data as Float32Array,result.dims[2]);
    result.dispose();
    tensor.dispose();
  }
  const record = parseReadings(file.name,values);
  if (!record.weight_kg && !record.body_fat_percent && !record.skeletal_muscle_mass_kg) return null;
  return {record,text:marker+variant+'\n'+Object.entries(values).map(([k,v])=>k+': '+v).join('\n')};
}

self.onmessage = async ({data}) => {
  try {
    self.postMessage(await read(data.file,data.root,data.variant));
  } catch {
    self.postMessage(null);
  }
};
