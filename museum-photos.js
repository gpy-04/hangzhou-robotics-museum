import photos from './assets/museum-photos.json' with {type:'json'};
import roboticsArchive from './assets/robotics-archive.json' with {type:'json'};

// The historical gallery uses a small, local archive of Chinese robot-history
// photographs alongside the general museum image set. Both are embedded as
// data URLs so the finished exhibition remains fully offline.
export const MUSEUM_PHOTOS={...photos,...roboticsArchive};
const escape=value=>String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const licenseLabel=license=>({'Public domain':'公有领域','CC0':'公共领域贡献','CC BY 3.0':'知识共享署名 3.0','CC BY 4.0':'知识共享署名 4.0','CC BY-SA 4.0':'知识共享署名·相同方式共享 4.0'}[license]||license);
export function photoFigure(id,{compact=false,caption}={}){
  const p=MUSEUM_PHOTOS[id];if(!p)throw new Error(`Missing museum photograph: ${id}`);
  return `<figure class="museum-photo${compact?' museum-photo--compact':''}" data-photo="${id}"><img src="${p.src}" width="${p.width}" height="${p.height}" alt="${escape(p.alt)}" loading="lazy" decoding="async"><figcaption><span>${escape(caption||p.caption)}</span><small>摄影／资料：${escape(p.author)} · <a href="${escape(p.source)}" target="_blank" rel="noreferrer">${escape(licenseLabel(p.license))}</a> · ${escape(p.changes||'等比缩小')}</small></figcaption></figure>`;
}
