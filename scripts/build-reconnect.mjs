import { readFile, writeFile } from 'node:fs/promises';

const template = await readFile('edge/reconnect.html', 'utf8');
const css = await readFile('src/components/atoms/button/primary-button.css', 'utf8');
const typeCss = await readFile('src/app/typography.css', 'utf8');
const icon = await readFile('public/images/icon-192x192.png');
await writeFile('public/vvue-reconnect.html', template
  .replace('{{typeCss}}', () => typeCss)
  .replace('{{buttonCss}}', () => css)
  .replace('{{icon}}', 'data:image/png;base64,' + icon.toString('base64')));
