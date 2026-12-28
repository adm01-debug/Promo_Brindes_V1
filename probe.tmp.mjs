import { firefox } from 'playwright';
const base = process.argv[2];
const b = await firefox.launch();
const p = await b.newPage();
await p.unroute(/\/rest\/v1\/v_(?:site_)?products_public\?/);
await p.route(/\/rest\/v1\/v_(?:site_)?products_public\?/, r => r.fulfill({contentType:'application/json',headers:{'content-range':'0-3/4'},body: JSON.stringify([
 {id:'a74ae6e5-b462-4c9e-8108-663f7fd11e70',sku:'MO-42',slug:'mochila-42',name:'Mochila Executiva Sustentável',category:'Mochilas',image_url:'/x.png',short_description:'x',colors:[],techniques:[],tags:[]},
 {id:'b74ae6e5-b462-4c9e-8108-663f7fd11e70',sku:'CO-43',slug:'copo-43',name:'Copo térmico'},
 {id:'c74ae6e5-b462-4c9e-8108-663f7fd11e70',sku:'CA-44',slug:'caderno-44',name:'Caderno de campanha'},
 {id:'d74ae6e5-b462-4c9e-8108-663f7fd11e70',sku:'GA-45',slug:'garrafa-45',name:'Garrafa inox'}])}));
await p.goto(base + '/catalogo');
await p.waitForTimeout(3000);
const btns = await p.getByRole('button').allInnerTexts();
console.log(base, 'BOTOES:', JSON.stringify(btns.slice(0,30)));
const txt = (await p.locator('body').innerText()).slice(0,400);
console.log('TEXTO:', txt.replace(/\n+/g,' | '));
await b.close();
