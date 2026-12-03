// Render the actual mounted mechanism SVG without opening a browser.
import fs from 'node:fs/promises';
import {parseHTML} from 'linkedom';
import {Resvg} from '@resvg/resvg-js';
import {mountMuseum} from './museum.js';

const {document,window}=parseHTML('<html><body><div id="mount"></div></body></html>');
globalThis.document=document;
globalThis.CustomEvent=window.CustomEvent;
globalThis.matchMedia=()=>({matches:true,addEventListener(){}});
globalThis.requestAnimationFrame=()=>1;
globalThis.cancelAnimationFrame=()=>{};
const museum=mountMuseum(document.getElementById('mount'),{mountModels:()=>({select(){},setAngle(){},setActive(){},snapshot(){return {available:true};},dispose(){}})});
const cases=[['craft',36,'鲁班与木作 · 曲柄 36°'],['craft',180,'曲柄 180° · 导轨左端'],
  ['motion',300,'24 / 12 齿轮 · 曲柄 300°'],['mozi',90,'墨家与守御 · 杠杆原理']];
const tiles=[];
for(const [i,[exhibit,degrees,title]] of cases.entries()){
  document.querySelector(`[data-exhibit="${exhibit}"]`).dispatchEvent(new window.Event('click'));
  const input=document.querySelector('.museum-angle');input.value=String(degrees);
  input.dispatchEvent(new window.Event('input'));
  let svg=document.querySelector('.museum-mechanism').outerHTML;
  // Linkedom serializes SVG tag names as lower case; native HTML SVG parsing
  // restores these names, but the standalone XML renderer needs their case.
  const svgNames={lineargradient:'linearGradient',radialgradient:'radialGradient',fedropshadow:'feDropShadow'};
  svg=svg.replace(/<(\/?)(lineargradient|radialgradient|fedropshadow)\b/g,(_all,close,name)=>`<${close}${svgNames[name]}`);
  svg=svg.replace('<svg ',`<svg x="${i%2*1000}" y="${Math.floor(i/2)*690+55}" width="1000" height="620" `)
    .replace(/m-([a-z][a-z-]*)/g,`tile${i}-$1`);
  tiles.push(`<text x="${i%2*1000+45}" y="${Math.floor(i/2)*690+43}" fill="#e6d1a7" font-size="24">${title}</text>${svg}`);
}
museum.dispose();
const sheet=`<svg xmlns="http://www.w3.org/2000/svg" width="2000" height="1380" font-family="Microsoft YaHei"><rect width="2000" height="1380" fill="#101813"/>${tiles.join('')}</svg>`;
const output=new URL('./dist/museum-mechanisms.png',import.meta.url);
await fs.mkdir(new URL('./dist/',import.meta.url),{recursive:true});
const renderer=new Resvg(sheet,{font:{loadSystemFonts:false,fontFiles:['C:/Windows/Fonts/msyh.ttc'],defaultFontFamily:'Microsoft YaHei'}});
await fs.writeFile(output,renderer.render().asPng());
console.log(output.pathname);
