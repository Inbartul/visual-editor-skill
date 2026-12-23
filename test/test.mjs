import fs from "node:fs";import path from "node:path";import {pathToFileURL as u} from "node:url";
const v=await import(new URL("../skills/visual-editor/server.mjs",import.meta.url).href);let bad=0;const ok=(n,c)=>{if(!c)bad++;console.log(c?"ok  ":"FAIL",n)};
const s=fs.readFileSync(new URL("fixture.html",import.meta.url),"utf8"),N=v.model(s),f=(t,x)=>N.find(n=>n.tag===t&&(!x||n.texts.some(y=>y.includes(x))));
ok("identity",v.apply(s)===s);
const c=N.filter(n=>n.tag==="h3").map(n=>n.parent),p=N[c[0]].parent;
let r=v.apply(s,{[f("h1").n]:{texts:{0:'היי <b>'},base:{color:"#ff0000",translate:"10px 5px"},mob:{"font-size":"20px"}},[c[2]]:{base:{"background-color":"#00ff00"},mob:{}}},{[p]:[c[2],c[0],c[1]]});
ok("escaped text",r.includes("<h1 data-edit=\"e1\">היי &lt;b&gt; <span>עולם</span> &amp; ברוכים</h1>"));
ok("order",r.indexOf("שלוש")<r.indexOf("אחת")&&r.indexOf("אחת")<r.indexOf("שתיים"));
ok("styles reread",v.readStyles(r).e1.base.translate==="10px 5px"&&v.readStyles(r).e1.mob["font-size"]==="20px");
ok("stable resave",v.apply(r)===r);
ok("script intact",r.includes('if(1<2){console.log("<div>")}'));
for(const [n,e] of [["css injection",{base:{color:"red;}</style>"}}],["js link",{href:"javascript:alert(1)"}]]){let t=0;try{v.apply(s,{5:e})}catch{t=1}ok(n+" rejected",t)}
let t=0;try{v.apply(s,{},{[p]:[c[0],c[0],c[1]]})}catch{t=1}ok("bad order rejected",t);
for(const g of process.argv.slice(2)){const x=fs.readFileSync(g,"utf8");const n=v.parse(x);ok(`identity ${path.basename(g)} (${n.length} tags)`,v.apply(x)===x&&n.every(k=>k.end>=k.ce&&k.ce>=k.oe))}
process.exit(bad)
