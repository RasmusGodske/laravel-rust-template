import fs from 'node:fs';import path from 'node:path';
import {parse} from '@vue/compiler-sfc';
const root=process.argv[2];const out=[];
function walk(d){for(const f of fs.readdirSync(d,{withFileTypes:true})){const p=path.join(d,f.name);if(f.isDirectory()){if(f.name==='generated'||f.name==='node_modules')continue;walk(p)}else if(p.endsWith('.vue'))scan(p)}}
function scan(p){const {descriptor}=parse(fs.readFileSync(p,'utf8'));if(!descriptor.template)return;let n=0;
 (function visit(node){ if(node.type===2){const t=node.content.trim(); if(/[A-Za-z]{2,}/.test(t)) {n++;out.push(p+': '+t.slice(0,60))}}
  if(node.props)for(const a of node.props){if(a.type===6&&['placeholder','title','aria-label','alt','label','description','heading','text','content'].includes(a.name)&&a.value&&/[A-Za-z]{2,}/.test(a.value.content)){n++;out.push(p+': @'+a.name+'='+a.value.content.slice(0,50))}}
  if(node.children)for(const c of node.children)if(typeof c==='object')visit(c)})(descriptor.template.ast);}
walk(root);console.log(out.join('\n'));console.error(out.length)
