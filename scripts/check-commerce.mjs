import fs from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
const read=p=>fs.readFileSync(p,'utf8');
const context={window:{}};
vm.runInNewContext(read('assets/catalog-data.js'),context);
const books=context.window.DV_BOOKS;
const home=read('index.html');
const grid=read('books/index.html');
const allowed=new Map(books.map(b=>[b.amazon,b.id]));
allowed.set('https://www.amazon.com/dp/B0HNT86S29','mayflower');
assert.equal(books.length,25);
assert.equal(allowed.size,26);
assert.equal(new Set(books.map(b=>b.id)).size,25);
for(const b of books){
 const html=read('.'+b.url);
 assert(html.includes('data-book-id="'+b.id+'"'));
 assert(grid.includes(b.url));
 assert(grid.includes(b.amazon));
 assert.equal((html.match(/class="dv-evidence-card"/g)||[]).length,3);
 assert(!html.includes('★'));
 assert(html.indexOf('id="why"')<html.indexOf('id="inside"'));
 for(const path of [b.cover,...b.samples])assert(fs.statSync('.'+path).size>0);
 for(const placement of ['hero','final','mobile','preview'])assert(html.includes('data-place="'+placement+'"'));
 for(const [_,url] of html.matchAll(/href="(https:\/\/www.amazon.com\/dp\/[^"]+)"/g))assert.equal(allowed.get(url),b.id);
}
const featured=Array.from(home.matchAll(/data-id="([^"]+)" data-place="home"/g),m=>m[1]);
assert.equal(new Set(featured).size,6);
assert(featured.includes('battleships-puzzle-missions-pacific-war'));
assert(!featured.includes('new-york-city-through-time'));
for(const root of ['books','collections','.']){
 for(const file of root==='.'?['index.html']:fs.readdirSync(root,{recursive:true}).filter(f=>f.endsWith('.html'))){
  const html=read(root+'/'+file);
  for(const [_,url,id] of html.matchAll(/href="(https:\/\/www.amazon.com\/dp\/[^"]+)"[^>]*data-id="([^"]+)"/g))assert.equal(allowed.get(url),id,file);
 }
}
console.log('Verified unique catalogue, all edition links, product purchase placements, covers, spreads and feature selection.');
for(const b of books){
 assert(b.samples.length>=2,b.id);
 assert(['Sample pages','Illustration gallery','Web preview'].includes(b.preview));
 assert.equal(b.preview==='Sample pages',b.samples.every(src=>!src.includes('/studio/')),b.id);
 for(const path of ['scenes/'+b.num+'.webp','shares/'+b.num+'.jpg'])assert(fs.statSync('assets/'+path).size>0);
 assert(read('.'+b.url).includes('/assets/shares/'+b.num+'.jpg'));
}
for(const id of ['shelfmode','gridmode','surprise','wizard','discovery'])assert(grid.includes('id="'+id+'"'));
const descriptions=new Set(), titles=new Set(), questions=new Set();
for (const b of books) {
 const html=read('.'+b.url);
 const [book,trail]=Array.from(html.matchAll(/<script type="application\/ld\+json">([^<]+)<\/script>/g), m=>JSON.parse(m[1]));
 assert.equal(book['@type'],'Book');
 assert.equal(book.name,b.title);
 assert.equal(book.sameAs,b.amazon);
 assert.equal(book.identifier.value,b.amazon.split('/').pop());
 assert.equal(book.bookFormat.endsWith('EBook'),b.format.startsWith('Kindle'));
 assert.equal(book.numberOfPages,Number(b.format.match(/(\d+) pages/)?.[1])||undefined);
 assert.equal(trail['@type'],'BreadcrumbList');
 assert.equal(trail.itemListElement.at(-1).item,book.url);
 for(const crumb of trail.itemListElement){
   const path=new URL(crumb.item).pathname;
   assert(fs.existsSync('.'+path+(path.endsWith('/')?'index.html':'')),path);
 }
 assert.equal((html.match(/class="sampleTitle"/g)||[]).length,b.samples.length);
 const faq=Array.from(html.matchAll(/<summary>([^<]+)<\/summary><p>([^<]+)<\/p>/g));
 assert(faq.length>=3,b.id);
 for(const [,q,a] of faq){assert(!questions.has(q),q);questions.add(q);assert(a.length>50,q)}
 descriptions.add(book.description);titles.add(html.match(/<title>(.+?)<\/title>/)[1]);
}
assert.equal(descriptions.size,books.length);
assert.equal(titles.size,books.length);
console.log('Verified '+books.length+' unique book guides, Book and BreadcrumbList metadata, sample captions and '+questions.size+' individual FAQ answers.');

const mission = home.split('<section id="missions"')[1].split('</section>')[0];
const catHotel = books.find(book => book.id === 'sudowho-cat-hotel');
assert(mission.includes(catHotel.url) && mission.includes(catHotel.amazon));
for (const page of [8, 9]) assert(mission.includes('/assets/pages/cat-hotel-case1-' + page + '.webp'));

const interests = home.split('id="collections"')[1].split('</section>')[0];
assert.deepEqual([...interests.matchAll(/class="bookmark" data-group="(\d+)"/g)].map(m=>m[1]),['2','1','0']);
assert.equal((interests.match(/data-group=/g)||[]).length,7);
assert(interests.includes('/collections/older/') && interests.includes('data-band="Adult"'));
for (const [, group, entries] of interests.matchAll(/data-group="(\d+)" data-list="([^"]+)"/g)) {
 const actual = entries.split(',').map(s => Number(s.split(':')[0])).sort();
 const expected = books.filter(b => b.categories.includes(group)).map(b => b.num).sort();
 assert.deepEqual(actual, Array.from(expected), 'Interest group ' + group);
}
console.log('Verified homepage interest lists against the book catalogue.');
