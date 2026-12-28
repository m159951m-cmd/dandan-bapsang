const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const read = file => fs.readFileSync('public/'+file,'utf8');
function boot() {
  const context=vm.createContext({
    location:{protocol:'https:'},window:{dispatchEvent(){}},Event,URL,
    document:{getElementById(){return {}}},localStorage:{getItem(){return null}}
  });
  vm.runInContext(read('recipes.js'),context);
  vm.runInContext(read('app.js'),context);
  return code=>vm.runInContext(code,context);
}
test('7 days with breakfast, lunch and dinner',()=>{
 const run=boot();
 assert.equal(run('plan().length'),21);
 assert.equal(run('plan().every((id,i)=>get(id).type===i%3)'),true);
 assert.equal(run('recipes().every(r=>r.name && r.ing && r.steps && +r.time>0)'),true);
});
test('only submitted votes count and exclusions filter results',()=>{
 const run=boot();
 assert.equal(run('state.v.r1=[5,3,0,0];avg("r1")'),4);
 assert.equal(run('state.avoid="닭고기"; rank(1).some(r=>r.id==="r1")'),false);
});
test('stored links must use Coupang HTTPS and backup IDs must be safe',()=>{
 const run=boot();
 assert.equal(run('safeProduct("https://www.coupang.com.example.com/")'),'');
 assert.equal(run('safeProduct("https://link.coupang.com/a/test")'),'https://link.coupang.com/a/test');
 assert.equal(run('valid(state)'),true);
 assert.equal(run('state.p.bad=Array(21).fill("foo");valid(state)'),false);
});

test('home and shopping use the same weekly prices',()=>{
 const run=boot();
 assert.equal(run('shoppingData().total'),0);
 assert.equal(run('state.prices={[week()]:{[basket[0]]:12300,[basket[1]]:4500}};shoppingData().total'),16800);
 assert.equal(run('shoppingData().priced'),2);
 assert.equal(run('offset++;shoppingData().total'),0);
});
