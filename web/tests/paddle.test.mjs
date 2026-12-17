import test from 'node:test';
import assert from 'node:assert/strict';
import { boxes, decode, locate, originalReading, parseReadings } from '../.test-dist/src/paddle.js';

test('CTC handles repeated digits and preserves unknown symbols as errors', () => {
  const logits = new Float32Array(7 * 128);
  [35,35,0,35,14,33,119].forEach((n,i) => { logits[i*128+n] = 1; });
  assert.equal(decode(logits,128), '22.0?');
});

test('rejects unknown pages and locates shifted report and chart bars', () => {
  const pixels = new Uint8ClampedArray(1080*1920*4).fill(255);
  assert.equal(locate(pixels), null);
  const shift = 12;
  for (const y of [261,660,860,1020,1290]) {
    for (let x=0;x<600;x++) pixels[((y+shift)*1080+x)*4+1] = 20;
  }
  assert.equal(locate(pixels), shift);
  for (let y=1049;y<=1065;y++) {
    for (let x=190;x<300;x++) pixels.fill(0, ((y+shift)*1080+x)*4, ((y+shift)*1080+x)*4+3);
  }
  const regions = boxes(pixels,shift);
  assert.equal(Object.keys(regions).length,27);
  assert.equal(regions['segment_fat_kg.right_arm'][0],300);
  assert.equal(regions['segment_fat_kg.left_arm'][0],0);
});

test('strict numeric formats do not turn noisy readings into measurements', () => {
  const record = parseReadings('example.png', {
    date:'2026-02-30', report_id:'20260101010101', gender:'Female',
    weight_kg:'70.0', score:'101', height_cm:'165', bmi:'234', protein_percent:'120.0',
    water_percent:'52.?', 'segment_fat_kg.trunk':'2.10', 'segment_lean_kg.trunk':'21.0',
  });
  assert.equal(record.date,null);
  assert.equal(record.weight_kg,70);
  assert.equal(record.height_cm,165);
  assert.equal(record.segment_fat_kg.trunk,2.1);
  assert.equal(record.segment_lean_kg.trunk,null);
  for (const k of ['score','bmi','protein_percent','water_percent']) assert.equal(record[k],null);
  assert.equal(record.review_required,true);
});

test('editing a reviewed report keeps the first pass as override baseline', () => {
  const record = originalReading('example.png', 'PP-OCRv6 tiny\nweight_kg: 70.0\n\nPP-OCRv6 small\nweight_kg: 71.0');
  assert.equal(record.weight_kg,70);
});
