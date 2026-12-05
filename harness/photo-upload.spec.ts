import {test, expect} from '@playwright/test';
import {readFileSync} from 'node:fs';
import path from 'node:path';
import ts from 'typescript';
import type * as helpers from '../src/components/memory/photoUpload';

test('camera photos shrink and retries preserve order and uploaded IDs', async ({page}) => {
  const source = readFileSync(path.join(__dirname, '../src/components/memory/photoUpload.ts'), 'utf8');
  const {outputText} = ts.transpileModule(source, {compilerOptions:{target:ts.ScriptTarget.ES2020, module:ts.ModuleKind.CommonJS}});
  await page.addScriptTag({content:'window.photoHelpers = {}; (function(exports){' + outputText + '})(window.photoHelpers)'});
  const result = await page.evaluate(async () => {
    const {uploadMemoryPhotos, prepareMemoryPhoto} = (window as unknown as {photoHelpers:typeof helpers}).photoHelpers;
    const canvas = document.createElement('canvas');
    canvas.width = 3200;
    canvas.height = 2400;
    const ctx = canvas.getContext('2d')!;
    const pixels = ctx.createImageData(canvas.width, canvas.height);
    for (let i = 0; i < pixels.data.length; i += 4) {
      const shade = (i * 71 >>> 7) % 251;
      pixels.data.set([shade,shade,shade,255], i);
    }
    ctx.putImageData(pixels, 0, 0);
    const jpeg = await new Promise<Blob>(resolve => canvas.toBlob(blob => resolve(blob!), 'image/jpeg', 0.98));
    const files = ['a.jpg','b.jpg','c.jpg'].map(name => new File([jpeg], name, {type:'image/jpeg'}));
    const photos = [files[0], {id:91}, files[1], files[0], files[2]];
    const cache = new WeakMap<File, number>();
    let fail = true;
    const calls: string[] = [];
    let transferred = 0;
    let active = 0;
    let peak = 0;
    const upload = async (file:File) => {
      peak = Math.max(peak, ++active);
      await new Promise(resolve => setTimeout(resolve, 40));
      active--;
      calls.push(file.name);
      if (fail && file.name === 'b.jpg') throw new Error('offline');
      transferred += file.size;
      return file.name.charCodeAt(0);
    };
    let rejected = false;
    try { await uploadMemoryPhotos(photos, cache, upload, () => {}); } catch { rejected = true; }
    fail = false;
    const id = await uploadMemoryPhotos(photos, cache, upload, () => {});
    const image = await createImageBitmap(await prepareMemoryPhoto(files[0]));
    return {peak, ids:photos.map(id), calls, rejected, original:jpeg.size * files.length, transferred, width:image.width, height:image.height};
  });
  console.log('JPEG bytes before/after', result.original, result.transferred);
  expect(result.peak).toBe(1);
  expect(result.rejected).toBe(true);
  expect(result.calls.sort()).toEqual(['a.jpg','b.jpg','b.jpg','c.jpg']);
  expect(result.ids).toEqual([97,91,98,97,99]);
  expect([result.width,result.height]).toEqual([2048,1536]);
  expect(result.transferred).toBeLessThan(result.original);
});
