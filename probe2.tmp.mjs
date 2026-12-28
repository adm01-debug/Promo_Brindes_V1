import { firefox } from 'playwright';
const b = await firefox.launch();
const p = await b.newPage();
p.on('console', m => { if (m.type()==='error') console.log('CONSOLE:', m.text().slice(0,400)); });
p.on('pageerror', e => console.log('PAGEERROR:', String(e).slice(0,600)));
await p.goto(process.argv[2] + '/catalogo');
await p.waitForTimeout(4000);
console.log('ROOT:', (await p.locator('#root').innerHTML()).slice(0,300));
await b.close();
