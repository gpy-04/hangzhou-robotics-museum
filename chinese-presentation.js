// Display names are exhibition aliases. Source filenames, asset identifiers,
// links and license texts are never renamed or passed through this translator.
export function chineseDisplayText(text,id){
  const exact={
    'APOLLO / SECTION 01':'天工 · 胸腔剖面',
    'ORIGINAL JOINT MESH · SOURCE-ACCURATE':'原始关节网格 · 结构依据可查',
    'VISION · IMU · JOINT FEEDBACK':'视觉 · 惯性测量 · 关节反馈',
    'SENSING → CONTROL → JOINTS':'感知 → 控制 → 关节',
    'TORSO SECTION · SOURCE MESH':'躯干剖面 · 原始网格',
    'ACTUATOR · JOINT · POSITION':'执行器 · 关节 · 位置',
    'D1 / OPEN CAD':'巡岳 · 结构探索',
    'D1 QUADRUPED / PUBLIC CAD':'巡岳 · 四足机器人',
    'QUADRUPED / 12':'巡岳 · 十二轴',
    'CAD ENVELOPE':'机身外廓',
    'SYSTEM LAYERS':'部件与系统',
    'CLOSE INSPECTION':'零件细看',
    'MOTION CONTROL':'动作演示',
    'GitHub':'源项目',
    'X':'前后','Y':'左右','Z':'上下',
    'i':'注',
  };
  let value=text.replace(/\S(?:[\s\S]*\S)?/,(content)=>exact[content]||content);
  value=value.replace(/Apptronik Apollo/g,'原始开源人形平台').replace(/Apollo官方关节模型/g,'天工关节结构模型')
    .replace(/Apollo 人形机器人/g,'天工人形机器人').replace(/Apollo 原始关节网格/g,'天工展件的原始关节网格')
    .replace(/\bApollo\b|\bAPOLLO\b/g,'天工')
    .replace(/机身、四肢来自 D1 实机网格/g,'机身、四肢使用源项目实机网格')
    .replace(/D1 原厂物料/g,'源平台原厂物料').replace(/\bD1\b/g,'巡岳')
    .replace(/battery_mount_fix/g,'电池固定支架').replace(/neck_mount_fix_link/g,'颈部固定连接件').replace(/neck_yaw_link/g,'颈部转向连接件')
    .replace(/WebGL/g,'三维图形').replace(/JavaScript/g,'脚本运行').replace(/HTML/g,'网页')
    .replace(/Apache 2\.0/g,'开源许可').replace(/URDF/g,'机器人结构描述').replace(/STEP/g,'三维装配').replace(/\bCAD\b/g,'工程模型')
    .replace(/\bPCB\b/g,'电路板').replace(/\bCPU\b/g,'处理器').replace(/\bMCU\b/g,'控制芯片').replace(/\bCAN\b/g,'总线').replace(/\bIMU\b/g,'惯性测量单元').replace(/\bDOF\b/g,'自由度')
    .replace(/（HAA）/g,'').replace(/（HFE）/g,'').replace(/（KFE）/g,'')
    .replace(/\b([lr])_(shoulder|elbow|wrist|hip|knee|ankle)_(yaw|roll|pitch|aa|ie|fe|pd)\b/g,(_all,side,joint,axis)=>
      (side==='l'?'左':'右')+({shoulder:'肩',elbow:'肘',wrist:'腕',hip:'髋',knee:'膝',ankle:'踝'}[joint])+({yaw:'转向',roll:'侧转',pitch:'俯仰',aa:'外展',ie:'内外旋',fe:'屈伸',pd:'跖屈背屈'}[axis]))
    .replace(/\b(torso|neck)_(yaw|roll|pitch)\b/g,(_all,joint,axis)=>({torso:'腰部',neck:'头颈'}[joint])+({yaw:'转向',roll:'侧转',pitch:'俯仰'}[axis]))
    .replace(/(\d)\s*cm\b/g,'$1 厘米').replace(/(\d)\s*m\b/g,'$1 米').replace(/(\d)\s*s\b/g,'$1 秒');
  if(value.trim()==='m')value=value.replace('m','米');
  return value;
}

export function mountChinesePresentation(doc,id){
  const translate=element=>{
    if(!element||['SCRIPT','STYLE','PRE','TEXTAREA'].includes(element.nodeName))return;
    const container=element.nodeType===3?element.parentElement:element;
    if(container.closest?.('script,style,pre,textarea,[data-source-record]'))return;
    if(element.nodeType===3){
      const value=chineseDisplayText(element.nodeValue,id);
      if(value!==element.nodeValue)element.nodeValue=value;
      return;
    }
    for(const name of ['title','aria-label','placeholder']){
      const before=element.getAttribute?.(name);if(!before)continue;
      const after=chineseDisplayText(before,id);if(after!==before)element.setAttribute(name,after);
    }
    for(const child of element.childNodes||[])translate(child);
  };
  translate(doc.documentElement);
  const Observer=doc.defaultView?.MutationObserver||globalThis.MutationObserver;
  const observer=Observer?new Observer(records=>{
    const pending=new Set();
    for(const record of records){
      if(record.type==='characterData')pending.add(record.target);
      else if(record.type==='attributes')pending.add(record.target);
      else for(const added of record.addedNodes)pending.add(added);
    }
    for(const node of pending)if(node.isConnected)translate(node);
  }):null;
  observer?.observe(doc.documentElement,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:['title','aria-label','placeholder']});
  return {dispose:()=>observer?.disconnect()};
}

export function chinesePresentationBridge(id){
  return `const chineseDisplayText=${chineseDisplayText.toString()};(${mountChinesePresentation.toString()})(document,${JSON.stringify(id)});`;
}
