import fs from 'node:fs/promises';
import {gunzipSync} from 'node:zlib';
import {build} from 'esbuild';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {fileURLToPath} from 'node:url';

export async function loadTestRobot() {
  const source=await fs.readFile(new URL('../source-models/Apollo机器人探索实验室.html',import.meta.url),'utf8');
  const data=source.match(/<script id="apollo-meshes" type="application\/octet-stream">([^<]+)<\/script>/)[1];
  const bytes=gunzipSync(Buffer.from(data,'base64'));
  const model=await new GLTFLoader().parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength),'');
  const bundle=await build({entryPoints:[fileURLToPath(new URL('./motion.js',import.meta.url))],bundle:true,write:false,format:'esm',platform:'node'});
  const {ApolloMotion,JOINTS,MOTIONS}=await import('data:text/javascript;base64,'+Buffer.from(bundle.outputFiles[0].text).toString('base64'));
  return {root:model.scene,motion:new ApolloMotion(model.scene),JOINTS,MOTIONS};
}
