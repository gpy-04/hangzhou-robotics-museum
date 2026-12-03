// Recolor the presentation environment in the embedded copy only. Asset data,
// transforms, geometry, camera logic and joint controls are retained verbatim.
export const SCENE_COLORS={
  humanoid:{'#130b22':'#151e25','#25133b':'#25333c','#180d29':'#19252e',
    '#201132':'#1d2931','#f0e8ff':'#e9f0f2','#3e245b':'#2e3a3e',
    '#f5edff':'#f1f5f6','#77dfed':'#d1e2e8','#cb79ff':'#adc6ce',
    '#8e59bf':'#637a82','#633d85':'#3d525b','#ae6bf5':'#9bbbc6',
    '#65e9e3':'#9bbbc6','#a46ee5':'#8eacb5'},
};
export function tintScript(script,id){
  if(id==='quadruped')return script
    .replace(/(\.background=new [\w$]+\()(["'])#11181c\2(\))/g,'$1"#151e25"$3')
    .replace(/(\.fog=new [\w$]+\()(["'])#11181c\2(?=,)/g,'$1"#151e25"');
  const colors=SCENE_COLORS[id]||{};
  return script.replace(/(["'])(#[\da-fA-F]{6})\1/g,(literal,quote,color)=>
    colors[color.toLowerCase()]?`${quote}${colors[color.toLowerCase()]}${quote}`:literal);
}
export function tintDocument(html,id){
  return html.replace(/(<script\b[^>]*>)([\s\S]*?)(<\/script>)/gi,(all,open,script,close)=>
    /type=["']application\//i.test(open)?all:open+tintScript(script,id)+close);
}
