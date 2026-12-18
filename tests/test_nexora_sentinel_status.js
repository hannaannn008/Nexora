const fs = require('fs');
const vm = require('vm');
const assert = require('assert');
const ctx = {window:{},S:{ses:[
 {d:'2026-12-18',slot:'morning'},
 {d:'2026-12-18',slot:'morning'},
 {d:'2026-12-18',slot:'night'},
 {d:'2026-12-17',slot:'afternoon'},
 {d:'2026-12-18',slot:'custom'}
]},day:()=> '2026-12-18',Object,Promise};
vm.createContext(ctx);
vm.runInContext(fs.readFileSync('www/js/nexora-sentinel-bridge.js','utf8'),ctx);
const s=ctx.window.NexoraSentinel.status();
assert.deepStrictEqual(JSON.parse(JSON.stringify(s)),{
 date:'2026-12-18',sessionsCompleted:2,morningDone:true,afternoonDone:false,nightDone:true
});
console.log('PASS: only distinct morning/afternoon/night sessions for the local day are counted');
