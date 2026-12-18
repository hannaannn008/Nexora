/* js/backup-zip.js — small dependency-free ZIP writer/reader for backups, plus HTML-backup extraction */
const tick=()=>new Promise(r=>setTimeout(r,0));
const CRCT=Array.from({length:256},(_,n)=>{for(let k=0;k<8;k++)n=n&1?0xEDB88320^(n>>>1):n>>>1;return n>>>0});
function crc32(u){let c=~0;for(let i=0;i<u.length;i++)c=CRCT[(c^u[i])&255]^(c>>>8);return~c>>>0}
const pipe=async(u,stream)=>new Uint8Array(await new Response(new Blob([u]).stream().pipeThrough(stream)).arrayBuffer());
/* files: [{name,data:Uint8Array,pack:bool}] */
async function zipMake(files){const enc=new TextEncoder(),parts=[],dir=[];let off=0;
 for(const f of files){const name=enc.encode(f.name),crc=crc32(f.data);let body=f.data,m=0;
  if(f.pack&&typeof CompressionStream!="undefined"){try{body=await pipe(f.data,new CompressionStream("deflate-raw"));m=8}catch(e){body=f.data}}
  const h=new DataView(new ArrayBuffer(30));h.setUint32(0,0x04034b50,true);h.setUint16(4,20,true);h.setUint16(6,0x800,true);h.setUint16(8,m,true);h.setUint16(12,33,true);h.setUint32(14,crc,true);h.setUint32(18,body.length,true);h.setUint32(22,f.data.length,true);h.setUint16(26,name.length,true);
  const c=new DataView(new ArrayBuffer(46));c.setUint32(0,0x02014b50,true);c.setUint16(4,20,true);c.setUint16(6,20,true);c.setUint16(8,0x800,true);c.setUint16(10,m,true);c.setUint16(14,33,true);c.setUint32(16,crc,true);c.setUint32(20,body.length,true);c.setUint32(24,f.data.length,true);c.setUint16(28,name.length,true);c.setUint32(42,off,true);
  parts.push(h.buffer,name,body);dir.push(c.buffer,name);off+=30+name.length+body.length;await tick()}
 const size=dir.reduce((n,p)=>n+p.byteLength,0),e=new DataView(new ArrayBuffer(22));e.setUint32(0,0x06054b50,true);e.setUint16(8,files.length,true);e.setUint16(10,files.length,true);e.setUint32(12,size,true);e.setUint32(16,off,true);
 return new Blob([...parts,...dir,e.buffer],{type:"application/zip"})}
/* returns Map name -> async getter */
function zipOpen(buf){const u=new Uint8Array(buf),v=new DataView(buf),dec=new TextDecoder(),out=new Map();let e=u.length-22;
 while(e>=0&&v.getUint32(e,true)!==0x06054b50)e--;if(e<0)throw new Error("ZIP file is incomplete or damaged");
 let p=v.getUint32(e+16,true);
 for(let i=v.getUint16(e+10,true);i>0;i--){const m=v.getUint16(p+10,true),crc=v.getUint32(p+16,true),len=v.getUint32(p+20,true),n=v.getUint16(p+28,true),lo=v.getUint32(p+42,true),name=dec.decode(u.subarray(p+46,p+46+n));
  out.set(name,async()=>{const s=lo+30+v.getUint16(lo+26,true)+v.getUint16(lo+28,true);let d=u.subarray(s,s+len);if(m==8)d=await pipe(d,new DecompressionStream("deflate-raw"));else if(m!=0)throw new Error("Unsupported ZIP compression");if(crc32(d)!==crc)throw new Error("ZIP file is damaged ("+name+")");return d});
  p+=46+n+v.getUint16(p+30,true)+v.getUint16(p+32,true)}
 return out}
/* HTML backup: find the backup JSON embedded in the page (raw or entity-escaped) */
function htmlToJson(txt){if(!/^\s*</.test(txt))return txt;
 const find=s=>{const re=/\{\s*"(app|v|set|data|format|schema)"\s*:/g;let m;
  while((m=re.exec(s))){let d=0,q=false;for(let i=m.index;i<s.length;i++){const c=s[i];if(q){if(c=="\\")i++;else if(c=='"')q=false}else if(c=='"')q=true;else if(c=="{")d++;else if(c=="}"&&!--d){const j=s.slice(m.index,i+1);try{const o=JSON.parse(j);if(o.data||o.set)return j}catch(e){}break}}}
  return null};
 return find(txt)||find(new DOMParser().parseFromString(txt,"text/html").documentElement.textContent)||txt}
