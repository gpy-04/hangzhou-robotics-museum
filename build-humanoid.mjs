import fs from 'node:fs/promises';
import {build} from 'esbuild';
import {fileURLToPath} from 'node:url';

export async function buildHumanoid() {
  const file=new URL('./source-models/Apollo机器人探索实验室.html',import.meta.url);
  const html=await fs.readFile(file,'utf8');
  const bundle=await build({entryPoints:[fileURLToPath(new URL('./humanoid/viewer.js',import.meta.url))],
    bundle:true,minify:true,format:'iife',target:'es2022',write:false,legalComments:'none',loader:{'.jpg':'dataurl'}});
  const code=bundle.outputFiles[0].text.replace(/<\/script/gi,'<\\/script');
  const scripts=[...html.matchAll(/<script(?:\s[^>]*)?>[\s\S]*?<\/script>/g)].filter(match=>!match[0].includes('application/octet-stream'));
  if(scripts.length!==1)throw Error('Expected one humanoid viewer runtime');
  return html.slice(0,scripts[0].index)+`<script>${code}</script>`+html.slice(scripts[0].index+scripts[0][0].length);
}
