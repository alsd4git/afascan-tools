import { SEGMENT_NAMES, type AfaScanRecord } from './model.js';
import { extractRecord, tidyRecord } from './parser.js';

export type Variant = 'tiny' | 'small';
export type Reading = { record: AfaScanRecord; text: string };
export type Box = [number, number, number, number];
export const marker = 'PP-OCRv6 ';

// Shared prefix of both pinned CTC dictionaries. Reject unknown symbols, never
// discard a character inside a number (e.g. a misread decimal separator).
export function decode(data: Float32Array, classes: number): string {
  let previous = -1;
  let text = '';
  for (let i = 0; i < data.length; i += classes) {
    let best = 0;
    for (let j = 1; j < classes; j++) if (data[i+j] > data[i+best]) best = j;
    if (best && best !== previous) {
      const symbol = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz'[best-33]
        ?? ({12:',',13:'-',14:'.',15:'/'} as Record<number,string>)[best] ?? '?';
      text += data[i+best] < 0.25 ? '?' : symbol;
    }
    previous = best;
  }
  return text;
}

// Coordinates in a 1080-wide screenshot with the header rule at y=261.
export function locate(pixels: Uint8ClampedArray): number | null {
  const height = pixels.length / 4320;
  function pink(y: number) {
    let count = 0;
    for (let i = y*4320; i < (y+1)*4320; i += 4) {
      if (pixels[i] > 170 && pixels[i]-pixels[i+1] > 60) count++;
    }
    return count;
  }
  for (let y = 0; y + 1370 < height; y++) {
    if (pink(y) > 480 && [399,599,759,1029].every(delta => pink(y+delta) > 230)) return y-261;
  }
  return null;
}

function barEnd(pixels: Uint8ClampedArray, y: number, bmi = false): number {
  let end = 0;
  let span = 0;
  for (let x = bmi ? 325 : 186; x < 672; x++) {
    let dark = 0;
    for (let row = bmi ? -5 : -8; row <= (bmi ? 4 : 8); row++) {
      const i = ((y+row)*1080+x)*4;
      if (bmi ? pixels[i] < 180 : 299*pixels[i]+587*pixels[i+1]+114*pixels[i+2] < 190000) dark++;
    }
    span = dark >= (bmi ? 9 : 8) ? span+1 : 0;
    if (span >= (bmi ? 1 : 12)) end = x+1;
    if (bmi && x-end >= 2) break;
  }
  return end;
}

export function boxes(pixels: Uint8ClampedArray, offset: number): Record<string, Box> {
  const regions: Record<string, Box> = {
    report_id:[18,302,136,21], date:[524,302,92,21], gender:[426,302,59,21],
    height_cm:[224,304,39,18], weight_kg:[50,572,46,22], muscle_mass_kg:[236,572,46,22],
    bone_mass_kg:[412,572,36,22], body_fat_mass_kg:[566,572,46,22],
    skeletal_muscle_mass_kg:[191,1589,44,21], bmi:[barEnd(pixels,897+offset,true),889,48,18],
    body_fat_percent:[191,1620,44,21], score:[865,401,42,33], target_weight_kg:[899,594,43,20],
    basal_metabolic_rate_kcal:[950,1346,59,25], visceral_fat_level:[955,1410,46,25],
    protein_percent:[896,1503,42,24], water_percent:[896,1537,42,24],
  };
  const rows = {segment_fat_kg:[1057,1093,1130,1166,1203], segment_lean_kg:[1327,1364,1401,1437,1474]};
  for (const [kind, ys] of Object.entries(rows)) {
    ys.forEach((y,i) => { regions[kind+'.'+SEGMENT_NAMES[i]] = [barEnd(pixels,y+offset),y-10,59,20]; });
  }
  return regions;
}

export function parseReadings(file: string, values: Record<string,string>): AfaScanRecord {
  const date = values.date?.replaceAll('/', '-');
  const valid = /^20\d\d-\d\d-\d\d$/.test(date) && Number.isFinite(Date.parse(date))
    && new Date(date).toISOString().startsWith(date);
  const record = extractRecord(file, valid ? date : '');
  record.report_type = 'body_composition';
  record.report_id = /^20\d{12}$/.test(values.report_id) ? values.report_id : null;
  record.gender = /^(Male|Female)$/i.test(values.gender) ? values.gender : null;
  const integer: Record<string,RegExp> = {
    height_cm:/^(?:[5-9]\d|1\d\d|2[0-4]\d|250)$/, score:/^(?:\d{1,2}|100)$/,
    basal_metabolic_rate_kcal:/^\d{3,4}$/, visceral_fat_level:/^\d{1,2}$/,
  };
  for (const [key,raw] of Object.entries(values)) {
    const value = raw;
    if (key in record && record[key as keyof AfaScanRecord] === null
      && !['gender','report_id','date','segment_fat_kg','segment_lean_kg'].includes(key)
      && (integer[key] ?? /^\d{1,3}\.\d$/).test(value)
      && (!key.endsWith('_percent') || Number(value) <= 100)) {
      Object.assign(record, {[key]: Number(value)});
    }
  }
  for (const kind of ['segment_fat_kg','segment_lean_kg'] as const) {
    record[kind] = {};
    for (const name of SEGMENT_NAMES) {
      const value = values[kind+'.'+name];
      record[kind][name] = /^\d{1,2}\.\d{2}$/.test(value) ? Number(value) : null;
    }
  }
  return tidyRecord(record);
}

// Rebuild the first pass only: subsequent suggestions and manual edits are
// already represented by overrides, including intentional empty fields.
export function originalReading(file: string, text: string): AfaScanRecord {
  const lines = text.split('\n\n',1)[0].split('\n').slice(1);
  const fields = Object.fromEntries(lines.map(line => line.split(': ',2)).filter(pair => pair.length === 2));
  return parseReadings(file, fields);
}
