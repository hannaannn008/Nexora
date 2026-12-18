const fs = require('fs');
const vm = require('vm');
const assert = require('assert');
const ctx = {window:{},S:{ses:[]},day:()=> '2026-12-18',Object,Promise,Number,Math,Date,confirm:()=>true,alert:()=>{},IC:{all:()=>[]},CI:{build:()=>({rows:[]})}};
vm.createContext(ctx);
vm.runInContext(fs.readFileSync('www/js/nexora-sentinel-bridge.js','utf8'),ctx);
const build=ctx.window.NexoraSentinel.buildPerformanceSummary;
const mk=(score,ts,kind='full',paperType='real_pyq',interrupted=false)=>({
 cond:{kind,paperType,interrupted},a:{score,max:300,ts},A:{sub:{
  Physics:{score:score/3,max:100,cor:10,inc:5},
  Chemistry:{score:score/3,max:100,cor:12,inc:3},
  Mathematics:{score:score/3,max:100,cor:6,inc:9}
 }}}
);
const summary=build([
 mk(150,1000),mk(180,2000),mk(210,3000),
 mk(299,4000,'part'),mk(290,5000,'full','custom'),mk(280,6000,'full','real_pyq',true)
],[
 {s:'Physics',ch:'Optics',n:8,unclassified:false,thin:false,prio:60,acc:30,pc:1},
 {s:'Mathematics',ch:'Vectors',n:4,unclassified:false,thin:true,prio:80,acc:10,pc:2}
]);
assert.strictEqual(summary.real_pyq_count,3);
assert.strictEqual(summary.latest_score,210);
assert.strictEqual(summary.latest_max,300);
assert.strictEqual(summary.average_percent_last3,60);
assert.strictEqual(summary.weakest_chapters.length,1);
assert.strictEqual(summary.weakest_chapters[0].chapter,'Optics');
assert.strictEqual(build([],[]),null);
assert(!JSON.stringify(summary).includes('questionText'));
console.log('PASS: only eligible real-PYQ full mocks are shared; aggregate contains no question-level records');
