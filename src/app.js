(function(){
'use strict';

/* ============================================================
   0. 基础常量与工具
   ============================================================ */
const MAX_VOL = 250;
const EPS = 1e-9;
const CW = 200, CH = 240;
const BX = 28, BW = 144, BT = 44, BB = 206, BR = 16;
const IX = BX + 6, IW = BW - 12, IT = BT + 8, IB = BB - 6;
const THERMO = window.ChemThermo;

/* 0 °C 是合法温度，不能用逻辑或把它当成缺省值。 */
function clampTempC(v){
  if(v === '' || v == null) return 25;
  const n = Number(v);
  return Number.isFinite(n) ? Math.max(0, Math.min(120, n)) : 25;
}

/* DOM lookups are hot in the 60 fps path; keep connected nodes cached. */
const DOM_CACHE = new Map();
function $(id){
  const cached=DOM_CACHE.get(id);
  if(cached && cached.isConnected) return cached;
  const el=document.getElementById(id);
  if(el) DOM_CACHE.set(id,el);
  else DOM_CACHE.delete(id);
  return el;
}

/* ============================================================
   化学数据层：物种、试剂、反应模板
   ============================================================ */
const SPECIES = {
  'H+':      {f:'H⁺', raw:'H', q:1},
  'OH-':     {f:'OH⁻', raw:'OH', q:-1},
  'Na+':     {f:'Na⁺', raw:'Na', q:1},
  'K+':      {f:'K⁺', raw:'K', q:1},
  'Cl-':     {f:'Cl⁻', raw:'Cl', q:-1},
  'NO3':     {f:'NO₃⁻', raw:'NO3', q:-1},
  'SO4':     {f:'SO₄²⁻', raw:'SO4', q:-2},
  'CO3':     {f:'CO₃²⁻', raw:'CO3', q:-2},
  'HCO3':    {f:'HCO₃⁻', raw:'HCO3', q:-1},
  'Cu2+':    {f:'Cu²⁺', raw:'Cu', q:2},
  'Fe2+':    {f:'Fe²⁺', raw:'Fe', q:2},
  'Fe3+':    {f:'Fe³⁺', raw:'Fe', q:3},
  'Zn2+':    {f:'Zn²⁺', raw:'Zn', q:2},
  'Mg2+':    {f:'Mg²⁺', raw:'Mg', q:2},
  'Ca2+':    {f:'Ca²⁺', raw:'Ca', q:2},
  'Ba2+':    {f:'Ba²⁺', raw:'Ba', q:2},
  'Ag+':     {f:'Ag⁺', raw:'Ag', q:1},
  'Mn2+':    {f:'Mn²⁺', raw:'Mn', q:2},
  'MnO4-':   {f:'MnO₄⁻', raw:'MnO4', q:-1},
  'Cr3+':    {f:'Cr³⁺', raw:'Cr', q:3},
  'Cr2O7':   {f:'Cr₂O₇²⁻', raw:'Cr2O7', q:-2},
  'I-':      {f:'I⁻', raw:'I', q:-1},
  'Br-':     {f:'Br⁻', raw:'Br', q:-1},
  'S2O3':    {f:'S₂O₃²⁻', raw:'S2O3', q:-2},
  'S4O6':    {f:'S₄O₆²⁻', raw:'S4O6', q:-2},
  'SO3':     {f:'SO₃²⁻', raw:'SO3', q:-2},
  'NH4+':    {f:'NH₄⁺', raw:'NH4', q:1},
  'CH3COO-': {f:'CH₃COO⁻', raw:'CH3COO', q:-1},
  'C6H5O-':  {f:'C₆H₅O⁻', raw:'C6H5O', q:-1},
  'C2H5O-':  {f:'C₂H₅O⁻', raw:'C2H5O', q:-1},
  'Ag(NH3)2+':{f:'[Ag(NH₃)₂]⁺', raw:'Ag(NH3)2', q:1},
  'Ag(NH3)2OH':{f:'[Ag(NH₃)₂]OH', raw:'Ag(NH3)2OH', q:0},
  'CH3COONH4':{f:'CH₃COONH₄', raw:'CH3COONH4', q:0},

  'H2O':     {f:'H₂O', raw:'H2O', q:0},
  'H2O2':    {f:'H₂O₂', raw:'H2O2', q:0},
  'H2CO3':   {f:'H₂CO₃', raw:'H2CO3', q:0},
  'C2H5OH':  {f:'C₂H₅OH', raw:'C2H5OH', q:0},
  'CH3COOH': {f:'CH₃COOH', raw:'CH3COOH', q:0},
  'CH3CHO':  {f:'CH₃CHO', raw:'CH3CHO', q:0},
  'CH3COOC2H5':{f:'CH₃COOC₂H₅', raw:'CH3COOC2H5', q:0},
  'C6H12O6': {f:'C₆H₁₂O₆', raw:'C6H12O6', q:0},
  'C6H12O7': {f:'C₆H₁₂O₇', raw:'C6H12O7', q:0},
  'C6H5OH':  {f:'C₆H₅OH', raw:'C6H5OH', q:0},
  'C6H2Br3OH':{f:'C₆H₂Br₃OH', raw:'C6H2Br3OH', q:0},
  'I2':      {f:'I₂', raw:'I2', q:0},
  'Br2':     {f:'Br₂', raw:'Br2', q:0},
  'Cl2':     {f:'Cl₂', raw:'Cl2', q:0},
  'SO2':     {f:'SO₂', raw:'SO2', q:0},
  'NH3':     {f:'NH₃', raw:'NH3', q:0},
  'CO2':     {f:'CO₂', raw:'CO2', q:0},
  'O2':      {f:'O₂', raw:'O2', q:0},
  'H2':      {f:'H₂', raw:'H2', q:0},

  'Fe':      {f:'Fe', raw:'Fe', q:0},
  'Zn':      {f:'Zn', raw:'Zn', q:0},
  'Mg':      {f:'Mg', raw:'Mg', q:0},
  'Cu':      {f:'Cu', raw:'Cu', q:0},
  'Na':      {f:'Na', raw:'Na', q:0},
  'CaCO3':   {f:'CaCO₃', raw:'CaCO3', q:0},
  'CuO':     {f:'CuO', raw:'CuO', q:0},
  'MnO2':    {f:'MnO₂', raw:'MnO2', q:0},

  'Cu(OH)2': {f:'Cu(OH)₂', raw:'Cu(OH)2', q:0},
  'Fe(OH)3': {f:'Fe(OH)₃', raw:'Fe(OH)3', q:0},
  'Fe(OH)2': {f:'Fe(OH)₂', raw:'Fe(OH)2', q:0},
  'Mg(OH)2': {f:'Mg(OH)₂', raw:'Mg(OH)2', q:0},
  'AgCl':    {f:'AgCl', raw:'AgCl', q:0},
  'Ag2O':    {f:'Ag₂O', raw:'Ag2O', q:0},
  'BaSO4':   {f:'BaSO₄', raw:'BaSO4', q:0},
  'BaCO3':   {f:'BaCO₃', raw:'BaCO3', q:0},
  'BaSO3':   {f:'BaSO₃', raw:'BaSO3', q:0},
  'CuCO3':   {f:'CuCO₃', raw:'CuCO3', q:0},
  'Cu2O':    {f:'Cu₂O', raw:'Cu2O', q:0},
  'Ag':      {f:'Ag', raw:'Ag', q:0},
  'S':       {f:'S', raw:'S', q:0}
};

/* 扩展试剂目录先加载；只补缺，不覆盖引擎已有的物种（尤其 SO3 是 SO₃²⁻）。 */
const __extraSpecies = window.__EXTRA_SPECIES__ || {};
for(const __k in __extraSpecies){
  if(!Object.prototype.hasOwnProperty.call(SPECIES, __k)) SPECIES[__k] = __extraSpecies[__k];
}

const ION_META = {};
for(const id in SPECIES) ION_META[id]={label:SPECIES[id].f};

const TINT = {
  'Cu2+':  {c:[26,132,196], k:1.00},
  'Fe2+':  {c:[110,165,120], k:0.55},
  'Fe3+':  {c:[200,150,50], k:0.90},
  'MnO4-': {c:[118,38,148], k:1.55},
  'Cr2O7': {c:[225,110,30], k:1.25},
  'Cr3+':  {c:[55,138,78], k:0.95},
  'I2':    {c:[150,95,35], k:1.05},
  'Br2':   {c:[200,105,40], k:1.05}
};

const PRECIP_META = {
  'Cu(OH)2':{label:'Cu(OH)₂', color:[38,140,205], name:'蓝色沉淀'},
  'Fe(OH)3':{label:'Fe(OH)₃', color:[150,74,38], name:'红褐色沉淀'},
  'Fe(OH)2':{label:'Fe(OH)₂', color:[188,204,186], name:'白色沉淀'},
  'Mg(OH)2':{label:'Mg(OH)₂', color:[235,240,245], name:'白色沉淀'},
  'AgCl':   {label:'AgCl', color:[242,244,246], name:'白色沉淀'},
  'Ag2O':   {label:'Ag₂O', color:[92,74,60], name:'棕黑色沉淀'},
  'BaSO4':  {label:'BaSO₄', color:[242,244,246], name:'白色沉淀'},
  'BaCO3':  {label:'BaCO₃', color:[238,240,242], name:'白色沉淀'},
  'BaSO3':  {label:'BaSO₃', color:[238,240,242], name:'白色沉淀'},
  'CaCO3':  {label:'CaCO₃', color:[238,240,242], name:'白色沉淀'},
  'CuCO3':  {label:'CuCO₃', color:[62,146,146], name:'蓝绿色沉淀'},
  'Cu2O':   {label:'Cu₂O', color:[188,78,48], name:'砖红色沉淀'},
  'C6H2Br3OH':{label:'C₆H₂Br₃OH', color:[240,238,230], name:'白色沉淀'},
  'Ag':     {label:'Ag', color:[226,230,236], name:'银白色固体'},
  'Cu':     {label:'Cu', color:[190,86,55], name:'红色固体'},
  'S':      {label:'S', color:[232,222,120], name:'淡黄色沉淀'}
};

const SOLID_META = {
  'Fe':{label:'Fe 铁钉',color:[112,116,122]},
  'Zn':{label:'Zn 锌粒',color:[172,178,184]},
  'Mg':{label:'Mg 镁条',color:[205,210,216]},
  'Cu':{label:'Cu 铜片',color:[190,118,78]},
  'Na':{label:'Na 钠块',color:[222,226,230]},
  'CaCO3':{label:'CaCO₃ 大理石',color:[232,230,220]},
  'CuO':{label:'CuO 氧化铜',color:[58,58,64]},
  'Fe2O3':{label:'Fe₂O₃ 铁锈',color:[169,74,42]},
  'MnO2':{label:'MnO₂ 二氧化锰',color:[46,46,52]}
};

const TYPE_COLOR = {
  '酸碱':'#76b7ff', '盐':'#45d6bf', '氧化':'#ff9f6e',
  '有机':'#b98cf0', '指示':'#e7a6ff', '固体':'#d9c28a', '其他':'#9fd8ff'
};

const CATS = ['全部','液体','固体','气体','酸碱','盐','氧化','有机','指示','其他'];
const CAT_KIND = {液体:'liquid',固体:'solid',气体:'gas'};

const REAGENTS = [
  {id:'hcl',    name:'稀盐酸',    formula:'HCl',      cat:'酸碱', kind:'liquid', color:'#dcefff', dose:20, aq:{'H+':0.02,'Cl-':0.02}},
  {id:'h2so4',  name:'稀硫酸',    formula:'H₂SO₄',    cat:'酸碱', kind:'liquid', color:'#e8f4ff', dose:20, aq:{'H+':0.04,'SO4':0.02}},
  {id:'naoh',   name:'氢氧化钠',  formula:'NaOH',     cat:'酸碱', kind:'liquid', color:'#e6fbff', dose:20, aq:{'Na+':0.02,'OH-':0.02}},
  {id:'caoh2',  name:'石灰水',    formula:'Ca(OH)₂',  cat:'酸碱', kind:'liquid', color:'#eefcff', dose:20, aq:{'Ca2+':0.002,'OH-':0.004}},
  {id:'ammonia',name:'氨水',      formula:'NH₃·H₂O',  cat:'酸碱', kind:'liquid', color:'#e8f6ff', dose:20, aq:{'NH3':0.02}},

  {id:'cuso4',  name:'硫酸铜溶液',formula:'CuSO₄',    cat:'盐', kind:'liquid', color:'#1f8fd0', dose:20, aq:{'Cu2+':0.02,'SO4':0.02}},
  {id:'fecl3',  name:'氯化铁溶液',formula:'FeCl₃',    cat:'盐', kind:'liquid', color:'#c79534', dose:20, aq:{'Fe3+':0.02,'Cl-':0.06}},
  {id:'feso4',  name:'硫酸亚铁',  formula:'FeSO₄',    cat:'盐', kind:'liquid', color:'#9dc79a', dose:20, aq:{'Fe2+':0.02,'SO4':0.02}},
  {id:'agno3',  name:'硝酸银溶液',formula:'AgNO₃',    cat:'盐', kind:'liquid', color:'#f2f6ff', dose:20, aq:{'Ag+':0.02,'NO3':0.02}},
  {id:'bacl2',  name:'氯化钡溶液',formula:'BaCl₂',    cat:'盐', kind:'liquid', color:'#f2f8ff', dose:20, aq:{'Ba2+':0.02,'Cl-':0.04}},
  {id:'na2so4', name:'硫酸钠溶液',formula:'Na₂SO₄',   cat:'盐', kind:'liquid', color:'#f2f8ff', dose:20, aq:{'Na+':0.04,'SO4':0.02}},
  {id:'nacl',   name:'氯化钠溶液',formula:'NaCl',      cat:'盐', kind:'liquid', color:'#f4f8ff', dose:20, aq:{'Na+':0.02,'Cl-':0.02}},
  {id:'na2co3', name:'碳酸钠溶液',formula:'Na₂CO₃',   cat:'盐', kind:'liquid', color:'#eaf7ff', dose:20, aq:{'Na+':0.02,'CO3':0.01}},
  {id:'nahco3', name:'碳酸氢钠',  formula:'NaHCO₃',   cat:'盐', kind:'liquid', color:'#f4fbff', dose:20, aq:{'Na+':0.02,'HCO3':0.02}},
  {id:'ki',     name:'碘化钾溶液',formula:'KI',       cat:'盐', kind:'liquid', color:'#f0f4ff', dose:20, aq:{'K+':0.02,'I-':0.02}},
  {id:'kbr',    name:'溴化钾溶液',formula:'KBr',      cat:'盐', kind:'liquid', color:'#f4f2ff', dose:20, aq:{'K+':0.02,'Br-':0.02}},
  {id:'na2s2o3',name:'硫代硫酸钠',formula:'Na₂S₂O₃',  cat:'盐', kind:'liquid', color:'#f0f8f8', dose:10, aq:{'Na+':0.002,'S2O3':0.001}},
  {id:'na2so3', name:'亚硫酸钠',  formula:'Na₂SO₃',   cat:'盐', kind:'liquid', color:'#eef8ff', dose:20, aq:{'Na+':0.02,'SO3':0.01}},

  {id:'kmno4',  name:'高锰酸钾',  formula:'KMnO₄',    cat:'氧化', kind:'liquid', color:'#6a2a8a', dose:5,  aq:{'K+':0.001,'MnO4-':0.001}},
  {id:'k2cr2o7',name:'重铬酸钾',  formula:'K₂Cr₂O₇',  cat:'氧化', kind:'liquid', color:'#d9772a', dose:10, aq:{'K+':0.002,'Cr2O7':0.001}},
  {id:'h2o2',   name:'过氧化氢',  formula:'H₂O₂',     cat:'氧化', kind:'liquid', color:'#eafaff', dose:10, aq:{'H2O2':0.01}},
  {id:'cl2water',name:'氯水',     formula:'Cl₂',      cat:'氧化', kind:'liquid', color:'#d8f0c8', dose:10, aq:{'Cl2':0.004}},
  {id:'bromine',name:'溴水',      formula:'Br₂',      cat:'氧化', kind:'liquid', color:'#c46a2a', dose:10, aq:{'Br2':0.001}},
  {id:'iodine', name:'碘水',      formula:'I₂',       cat:'氧化', kind:'liquid', color:'#8a5a2a', dose:10, aq:{'I2':0.0005}},

  {id:'ch3cooh',name:'冰醋酸',    formula:'CH₃COOH',  cat:'有机', kind:'liquid', color:'#f0f6ff', dose:10, aq:{'CH3COOH':0.03}},
  {id:'ethanol',name:'无水乙醇',  formula:'C₂H₅OH',   cat:'有机', kind:'liquid', color:'#eaf6ff', dose:10, aq:{'C2H5OH':0.02}},
  {id:'acetaldehyde',name:'乙醛', formula:'CH₃CHO',   cat:'有机', kind:'liquid', color:'#eef8ff', dose:5,  aq:{'CH3CHO':0.01}},
  {id:'glucose',name:'葡萄糖溶液',formula:'C₆H₁₂O₆',  cat:'有机', kind:'liquid', color:'#f4f8ff', dose:10, aq:{'C6H12O6':0.01}},
  {id:'phenol', name:'苯酚溶液',  formula:'C₆H₅OH',   cat:'有机', kind:'liquid', color:'#f0e8e0', dose:5,  aq:{'C6H5OH':0.005}},
  {id:'tollens',name:'银氨溶液',  formula:'[Ag(NH₃)₂]OH', cat:'有机', kind:'liquid', color:'#eef4ff', dose:10, aq:{'Ag(NH3)2OH':0.01,'NH3':0.008,'Na+':0.002,'OH-':0.002}},

  {id:'litmus', name:'紫色石蕊',  formula:'指示剂',    cat:'指示', kind:'liquid', color:'#8a5ab5', dose:2, fixed:true, ind:{litmus:1}},
  {id:'phenolphthalein',name:'无色酚酞',formula:'指示剂',cat:'指示',kind:'liquid', color:'#f4f4f4', dose:2, fixed:true, ind:{phenol:1}},
  {id:'starch', name:'淀粉溶液',  formula:'指示剂',    cat:'指示', kind:'liquid', color:'#eef4ff', dose:2, fixed:true, ind:{starch:1}},

  {id:'h2o',    name:'蒸馏水',    formula:'H₂O',      cat:'其他', kind:'liquid', color:'#bfe3f2', dose:20, aq:{}},

  {id:'co2gas',  name:'二氧化碳',  formula:'CO₂',      cat:'气体', kind:'gas', color:'#cfe6f7', dose:0, gas:'CO2', amt:0.012},
  {id:'o2gas',   name:'氧气',      formula:'O₂',       cat:'气体', kind:'gas', color:'#cfe6f7', dose:0, gas:'O2',  amt:0.012},
  {id:'h2gas',   name:'氢气',      formula:'H₂',       cat:'气体', kind:'gas', color:'#cfe6f7', dose:0, gas:'H2',  amt:0.012},

  {id:'fe',     name:'铁钉',      formula:'Fe',       cat:'固体', kind:'solid',  color:'#8b95a3', solid:'Fe', amt:0.012},
  {id:'zn',     name:'锌粒',      formula:'Zn',       cat:'固体', kind:'solid',  color:'#a9b4bf', solid:'Zn', amt:0.012},
  {id:'mg',     name:'镁条',      formula:'Mg',       cat:'固体', kind:'solid',  color:'#c9d2da', solid:'Mg', amt:0.010},
  {id:'cu',     name:'铜片',      formula:'Cu',       cat:'固体', kind:'solid',  color:'#b96a3f', solid:'Cu', amt:0.012},
  {id:'na',     name:'金属钠',    formula:'Na',       cat:'固体', kind:'solid',  color:'#d8dde3', solid:'Na', amt:0.008},
  {id:'caco3',  name:'大理石',    formula:'CaCO₃',    cat:'固体', kind:'solid',  color:'#d9dde2', solid:'CaCO3', amt:0.012},
  {id:'cuo',    name:'氧化铜',    formula:'CuO',      cat:'固体', kind:'solid',  color:'#3a3a42', solid:'CuO', amt:0.010},
  {id:'fe2o3',  name:'氧化铁',    formula:'Fe₂O₃',    cat:'固体', kind:'solid',  color:'#a94a2a', solid:'Fe2O3', amt:0.010},
  {id:'mno2',   name:'二氧化锰',  formula:'MnO₂',     cat:'固体', kind:'solid',  color:'#332f2c', solid:'MnO2', amt:0.006},
  {id:'nacls',  name:'氯化钠固体',formula:'NaCl',      cat:'固体', kind:'solid',  color:'#f5f7fa', solid:'NaCl', amt:0.02}
];

/* 扩展目录全部并入；同名保留原 id，保证反应模板引用不断。 */
const __extraNames = new Set(REAGENTS.map(r=>r.name));
const __extraCatalog = (window.__EXTRA_REAGENTS__ || []).filter(r=>!__extraNames.has(r.name));
REAGENTS.push.apply(REAGENTS, __extraCatalog);
const EXTRA_SOLID_COLOR = {};
(window.__EXTRA_REAGENTS__ || []).forEach(r=>{
  if(r.solid && !EXTRA_SOLID_COLOR[r.solid]) EXTRA_SOLID_COLOR[r.solid]=r.color;
});
const REAGENT_SEARCH = Object.create(null);
const REAGENT_STATS = {all:REAGENTS.length, liquid:0, solid:0, gas:0};
for(const r of REAGENTS){
  REAGENT_SEARCH[r.id]=(r.name+' '+r.formula+' '+r.id+' '+r.kind).toLowerCase();
  REAGENT_STATS[r.kind]=(REAGENT_STATS[r.kind]||0)+1;
  REAGENT_STATS[r.cat]=(REAGENT_STATS[r.cat]||0)+1;
}

const CO2_REACTION_IDS = new Set([
  'carbonate_h','bicarbonate_h','caco3_h','caco3p_h','cuco3_h','baco3_h',
  'acetic_co3','acetic_hco3','acetic_caco3'
]);

const TASKS = [
  {id:'neutral', no:'01', title:'中和反应', desc:'让溶液接近中性（pH 6.5–7.5）',
   test:()=>state.beakers.some(b=>b.vol>=40 && b.history.has('neutral') && pHof(b)>=6.5 && pHof(b)<=7.5)},
  {id:'co2', no:'02', title:'制取二氧化碳', desc:'酸与碳酸盐反应，看到 CO₂ 气泡',
   test:()=>state.beakers.some(b=>(b.gas['CO2']||0)>0.0005 && Array.from(b.history).some(id=>CO2_REACTION_IDS.has(id)))},
  {id:'cuoh2', no:'03', title:'生成蓝色沉淀', desc:'硫酸铜与碱反应，得到 Cu(OH)₂',
   test:()=>state.beakers.some(b=>(b.precip['Cu(OH)2']||0)>0.003)},
  {id:'agcl', no:'04', title:'生成白色沉淀', desc:'硝酸银遇 Cl⁻，生成白色 AgCl',
   test:()=>state.beakers.some(b=>(b.precip['AgCl']||0)>0.003)},
  {id:'metal', no:'05', title:'金属置换', desc:'铁与硫酸铜或铜与硝酸银发生置换',
   test:()=>state.beakers.some(b=>b.history.has('fe_cu') || b.history.has('cu_ag'))},
  {id:'solution', no:'06', title:'溶液配制', desc:'让氯化钠固体完全溶解，得到澄清溶液',
   test:()=>state.beakers.some(b=>b.history.has('nacl_dissolve') && b.vol>=30)},
  {id:'crystal', no:'07', title:'蒸发结晶', desc:'加热一杯溶液，蒸去水分并析出晶体',
   test:()=>state.beakers.some(b=>b.crystals>0.2)},
  {id:'gasflow', no:'08', title:'连续导气', desc:'用导管把烧杯气体持续导入集气瓶',
   test:()=>!!state.gasFlowSeen},
  {id:'dropper', no:'09', title:'滴管加液', desc:'用胶头滴管向烧杯滴加 1 mL 液体',
   test:()=>!!state.usedDropper}
];

const TEMPLATE_CATS = ['全部','基本操作','气体制备','物质性质','酸碱盐','金属'];

function tplLast(kind){
  const list=state.apparatus;
  for(let i=list.length-1;i>=0;i--) if(list[i].kind===kind) return list[i];
  return null;
}
function tplApp(kind,x,y,cfg){
  addApparatus(kind,x,y);
  const a=tplLast(kind);
  if(a && cfg) Object.assign(a,cfg);
  return a;
}
function tplAdd(index,id){ addReagentTo(index,id); }
function tplHeat(index){
  const b=state.beakers[index];
  if(b && !b.heating) toggleHeat(b);
}
function tplGasRig(collect){
  const jar=tplApp('gasjar',64,38);
  tplApp('trough',64,47);
  const tube=tplApp('delivery',45,46);
  if(tube && jar){
    tube.tubeA='beaker-0';
    tube.tubeB=jar.uid;
    tube.freeA=null;
    tube.freeB=null;
  }
  if(collect && jar) collectGas(jar);
  return jar;
}
function tplBurnRig(){
  const tube=tplApp('delivery',48,56);
  if(tube){
    tube.tubeA='beaker-0';
    tube.tubeB=null;
    tube.freeA=null;
    tube.freeB={x:63,y:60};
  }
  tplApp('match',66,58,{lit:true});
}

const TEMPLATES = [
  {id:'measure', no:1, cat:'基本操作', name:'量筒读数', en:'CYLINDER', desc:'加水后用量筒读取体积，练习视线与凹液面最低处',
   setup:function(){ tplAdd(0,'h2o'); tplApp('cylinder',58,42); },
   tip:'点击量筒读取烧杯 A 的体积'},
  {id:'dropper', no:2, cat:'基本操作', name:'胶头滴管加液', en:'DROPPER', desc:'用胶头滴管向烧杯中逐滴加入指示剂',
   setup:function(){ tplAdd(0,'h2o'); tplAdd(0,'naoh'); tplApp('dropper',52,44); },
   tip:'从试剂架选无色酚酞，再点击胶头滴管'},
  {id:'tubeheat', no:3, cat:'基本操作', name:'试管液体加热', en:'TUBE HEAT', desc:'试管取液后放在铁架台上，用酒精灯外焰加热',
   setup:function(){ tplAdd(0,'h2o'); tplApp('tube',28,42); tplApp('rack',14,42); tplApp('stand',42,34); tplApp('lamp',28,58); tplHeat(0); },
   tip:'观察试管夹持、外焰加热与液体沸腾'},
  {id:'pour', no:4, cat:'基本操作', name:'液体倾倒', en:'POUR', desc:'两个烧杯之间练习倾倒，瓶塞倒放、标签向手心',
   setup:function(){ tplAdd(0,'h2o'); tplAdd(1,'h2o'); tplApp('rod',54,42); },
   tip:'拖动烧杯 A 向烧杯 B 倾倒，观察液面变化'},
  {id:'crystal', no:5, cat:'基本操作', name:'蒸发结晶', en:'CRYSTAL', desc:'加热硫酸铜溶液，观察水分蒸发和蓝色晶体析出',
   setup:function(){ tplAdd(0,'cuso4'); tplAdd(0,'cuso4'); tplHeat(0); },
   tip:'烧杯已开始加热，观察晶体析出'},
  {id:'solution_prep', no:6, cat:'基本操作', name:'配制氯化钠溶液', en:'NaCl SOLUTION', desc:'称取氯化钠固体加入水中，搅拌配制约 10% 的氯化钠溶液',
   setup:function(){ tplAdd(0,'h2o'); tplAdd(0,'h2o'); tplAdd(0,'nacls'); tplAdd(0,'nacls'); tplApp('balance',54,42); tplApp('cylinder',64,42); tplApp('rod',44,46); },
   tip:'观察固体逐渐溶解，溶液由浑浊变澄清'},

  {id:'o2_h2o2', no:6, cat:'气体制备', name:'过氧化氢制氧气', en:'O₂ · H₂O₂', desc:'过氧化氢在二氧化锰催化下分解，观察大量气泡',
   setup:function(){ tplAdd(0,'h2o2'); tplAdd(0,'mno2'); },
   tip:'观察气泡，点击集气瓶可收集氧气'},
  {id:'co2', no:7, cat:'气体制备', name:'实验室制二氧化碳', en:'CO₂ · CaCO₃', desc:'大理石与稀盐酸反应，导管连接集气瓶收集 CO₂',
   setup:function(){ tplAdd(0,'caco3'); tplAdd(0,'hcl'); tplGasRig(true); },
   tip:'观察大理石表面气泡，集气瓶已收集 CO₂'},
  {id:'h2', no:8, cat:'气体制备', name:'实验室制氢气', en:'H₂ · Zn', desc:'锌粒与稀盐酸反应，导管出气口用火柴点燃',
   setup:function(){ tplAdd(0,'zn'); tplAdd(0,'hcl'); tplBurnRig(); },
   tip:'火柴已划燃，观察导管出气口的淡蓝色火焰'},
  {id:'o2_collect', no:9, cat:'气体制备', name:'排水法收集氧气', en:'O₂ COLLECT', desc:'过氧化氢制氧，导管伸入水槽，集气瓶排水集气',
   setup:function(){ tplAdd(0,'h2o2'); tplAdd(0,'mno2'); tplGasRig(true); },
   tip:'集气瓶已排水集气，观察瓶内液面下降'},
  {id:'co2_collect', no:10, cat:'气体制备', name:'向上排空气法收集 CO₂', en:'CO₂ COLLECT', desc:'二氧化碳密度比空气大，用向上排空气法收集',
   setup:function(){ tplAdd(0,'caco3'); tplAdd(0,'hcl'); tplGasRig(true); },
   tip:'集气瓶正放，导管伸到瓶底，观察 CO₂ 收集'},

  {id:'co2_lime', no:11, cat:'物质性质', name:'二氧化碳使石灰水变浑浊', en:'CO₂ + Ca(OH)₂', desc:'通入澄清石灰水，观察白色碳酸钙沉淀',
   setup:function(){ tplAdd(0,'caoh2'); tplAdd(0,'co2gas'); },
   tip:'观察石灰水由澄清变浑浊'},
  {id:'co2_naoh', no:12, cat:'物质性质', name:'二氧化碳与氢氧化钠', en:'CO₂ + NaOH', desc:'酚酞碱液中通入 CO₂，观察红色褪去、pH 下降',
   setup:function(){ tplAdd(0,'naoh'); tplAdd(0,'phenolphthalein'); tplAdd(0,'co2gas'); tplAdd(0,'co2gas'); },
   tip:'观察红色褪去、pH 下降，说明 CO₂ 被碱吸收'},
  {id:'cuo_hcl', no:13, cat:'物质性质', name:'氧化铜与稀盐酸', en:'CuO + HCl', desc:'黑色氧化铜溶解，溶液变成蓝色',
   setup:function(){ tplAdd(0,'hcl'); tplAdd(0,'cuo'); },
   tip:'观察黑色固体溶解和蓝色溶液'},
  {id:'rust_hcl', no:14, cat:'物质性质', name:'铁锈与稀盐酸', en:'Fe₂O₃ + HCl', desc:'红棕色铁锈溶解，溶液变成黄色，用于除锈',
   setup:function(){ tplAdd(0,'hcl'); tplAdd(0,'hcl'); tplAdd(0,'hcl'); tplAdd(0,'fe2o3'); },
   tip:'观察铁锈逐渐溶解，溶液变黄'},
  {id:'cuoh2_hcl', no:15, cat:'物质性质', name:'氢氧化铜与稀盐酸', en:'Cu(OH)₂ + HCl', desc:'先制蓝色沉淀，再滴加盐酸观察沉淀溶解',
   setup:function(){ tplAdd(0,'cuso4'); tplAdd(0,'naoh'); tplAdd(0,'hcl'); tplAdd(0,'hcl'); },
   tip:'观察蓝色沉淀先出现、后溶解'},
  {id:'feoh3_hcl', no:16, cat:'物质性质', name:'氢氧化铁与稀盐酸', en:'Fe(OH)₃ + HCl', desc:'红褐色沉淀与盐酸反应，沉淀溶解',
   setup:function(){ tplAdd(0,'fecl3'); tplAdd(0,'naoh'); tplAdd(0,'hcl'); },
   tip:'观察红褐色沉淀逐渐溶解'},
  {id:'co2_water', no:17, cat:'物质性质', name:'二氧化碳与水反应', en:'CO₂ + H₂O', desc:'向紫色石蕊溶液中通入 CO₂，观察溶液变红，说明生成了碳酸',
   setup:function(){ tplAdd(0,'h2o'); tplAdd(0,'litmus'); tplAdd(0,'co2gas'); },
   tip:'观察紫色石蕊溶液逐渐变红'},

  {id:'neutral', no:17, cat:'酸碱盐', name:'中和反应', en:'NEUTRALIZE', desc:'NaOH + 酚酞 + HCl，观察 pH 回到 7',
   setup:function(){ tplAdd(0,'naoh'); tplAdd(0,'phenolphthalein'); tplAdd(0,'hcl'); },
   tip:'观察酚酞褪色和 pH 变化'},
  {id:'litmus', no:18, cat:'酸碱盐', name:'石蕊遇酸碱', en:'LITMUS', desc:'酸中石蕊变红，碱中石蕊变蓝',
   setup:function(){ tplAdd(0,'litmus'); tplAdd(0,'hcl'); tplAdd(1,'litmus'); tplAdd(1,'naoh'); },
   tip:'对比烧杯 A 的红色与烧杯 B 的蓝色'},
  {id:'phenol', no:19, cat:'酸碱盐', name:'酚酞遇碱', en:'PHENOLPHTHALEIN', desc:'酚酞在碱中变红，在酸中不变色',
   setup:function(){ tplAdd(0,'phenolphthalein'); tplAdd(0,'naoh'); tplAdd(1,'phenolphthalein'); tplAdd(1,'hcl'); },
   tip:'对比烧杯 A 的红色与烧杯 B 的无色'},
  {id:'na2co3_hcl', no:20, cat:'酸碱盐', name:'碳酸钠与稀盐酸', en:'Na₂CO₃ + HCl', desc:'产生大量气泡，检验碳酸根离子',
   setup:function(){ tplAdd(0,'na2co3'); tplAdd(0,'hcl'); },
   tip:'观察气泡，点击集气瓶可收集 CO₂'},
  {id:'nahco3_hcl', no:21, cat:'酸碱盐', name:'碳酸氢钠与稀盐酸', en:'NaHCO₃ + HCl', desc:'碳酸氢钠与盐酸反应，产生二氧化碳',
   setup:function(){ tplAdd(0,'nahco3'); tplAdd(0,'hcl'); },
   tip:'观察气泡，比较碳酸钠与碳酸氢钠的反应'},
  {id:'agcl', no:22, cat:'酸碱盐', name:'硝酸银与氯化钠', en:'AgNO₃ + NaCl', desc:'生成白色氯化银沉淀，检验氯离子',
   setup:function(){ tplAdd(0,'agno3'); tplAdd(0,'nacl'); },
   tip:'观察白色沉淀，理解 Cl⁻ 的检验'},
  {id:'baso4', no:23, cat:'酸碱盐', name:'氯化钡与硫酸钠', en:'BaCl₂ + Na₂SO₄', desc:'生成白色硫酸钡沉淀，检验硫酸根离子',
   setup:function(){ tplAdd(0,'bacl2'); tplAdd(0,'na2so4'); },
   tip:'观察白色沉淀，理解 SO₄²⁻ 的检验'},

  {id:'fe_cuso4', no:24, cat:'金属', name:'铁与硫酸铜', en:'Fe + CuSO₄', desc:'铁钉表面析出红色铜，蓝色溶液变浅',
   setup:function(){ tplAdd(0,'cuso4'); tplAdd(0,'fe'); },
   tip:'观察铁钉表面的红色铜和溶液颜色变化'},
  {id:'cu_agno3', no:25, cat:'金属', name:'铜与硝酸银', en:'Cu + AgNO₃', desc:'铜片表面析出银白色银，溶液变蓝',
   setup:function(){ tplAdd(0,'agno3'); tplAdd(0,'cu'); },
   tip:'观察铜片表面的银白色晶体'},
  {id:'mg_hcl', no:26, cat:'金属', name:'镁与稀盐酸', en:'Mg + HCl', desc:'镁条与稀盐酸剧烈反应，产生大量气泡',
   setup:function(){ tplAdd(0,'hcl'); tplAdd(0,'mg'); },
   tip:'观察剧烈气泡和镁条逐渐溶解'},
  {id:'fe_hcl', no:27, cat:'金属', name:'铁与稀盐酸', en:'Fe + HCl', desc:'铁钉与稀盐酸反应，产生气泡，溶液变浅绿',
   setup:function(){ tplAdd(0,'hcl'); tplAdd(0,'fe'); },
   tip:'观察铁钉表面气泡和浅绿色溶液'},
  {id:'rust_condition', no:28, cat:'金属', name:'铁生锈条件', en:'Fe + O₂ + H₂O', desc:'铁钉同时接触水和氧气，表面逐渐生成红褐色铁锈',
   setup:function(){ tplAdd(0,'h2o'); tplAdd(0,'fe'); tplAdd(0,'fe'); tplAdd(0,'o2gas'); tplAdd(0,'o2gas'); tplApp('thermometer',56,42); },
   tip:'观察铁钉表面由银灰变为红褐色'}
];

/* 教材来源仅用于说明实验内容参考的章节，不复制教材原文、插图或版式。 */
const TEMPLATE_BOOK = {
  measure:'九上·第一单元', dropper:'九上·第一单元', tubeheat:'九上·第一单元', pour:'九上·第一单元',
  crystal:'九下·第十一单元', solution_prep:'九下·第九单元',
  o2_h2o2:'九上·第二单元', co2:'九上·第六单元', h2:'九下·第八单元', o2_collect:'九上·第二单元', co2_collect:'九上·第六单元',
  co2_lime:'九上·第六单元', co2_naoh:'九下·第十单元', co2_water:'九上·第六单元',
  cuo_hcl:'九下·第十单元', rust_hcl:'九下·第十单元', cuoh2_hcl:'九下·第十单元', feoh3_hcl:'九下·第十单元',
  neutral:'九下·第十单元', litmus:'九下·第十单元', phenol:'九下·第十单元',
  na2co3_hcl:'九下·第十一单元', nahco3_hcl:'九下·第十一单元', agcl:'九下·第十一单元', baso4:'九下·第十一单元',
  fe_cuso4:'九下·第八单元', cu_agno3:'九下·第八单元', mg_hcl:'九下·第八单元', fe_hcl:'九下·第八单元', rust_condition:'九下·第八单元'
};
TEMPLATES.forEach(function(t,i){
  t.no=i+1;
  t.book=TEMPLATE_BOOK[t.id]||'人教版九年级';
});

/* ============================================================
   器材层：桌面器材定义与线稿图标
   ============================================================ */
const EQUIPMENT = [
  {id:'lamp',    name:'酒精灯', en:'LAMP',     cat:'加热', spec:'150 mL', desc:'点击点燃；拖到有溶液的烧杯下方加热'},
  {id:'match',   name:'火柴',   en:'MATCH',    cat:'加热', spec:'20 支', desc:'点击划燃；靠近导管出气口可点燃可燃气体'},
  {id:'stand',   name:'铁架台', en:'STAND',    cat:'支撑', spec:'中号', desc:'固定试管或烧杯，配合酒精灯使用'},
  {id:'tube',    name:'试管',   en:'TUBE',     cat:'反应', spec:'18×180 mm', desc:'点击从当前选中的烧杯取 5 mL 样品；选中后可加热'},
  {id:'flask',   name:'圆底烧瓶', en:'FLASK',   cat:'反应', spec:'250 mL', desc:'点击从当前选中的烧杯取 10 mL 样品；选中后可加热'},
  {id:'conical', name:'锥形瓶', en:'CONICAL', cat:'反应', spec:'250 mL', desc:'点击从当前选中的烧杯取 10 mL 样品；选中后可加热'},
  {id:'sepfunnel',name:'分液漏斗', en:'SEP FUNNEL', cat:'反应', spec:'250 mL', desc:'点击从选中烧杯取样 10 mL，演示分液与放液；右侧可倒空'},
  {id:'three',   name:'三颈烧瓶', en:'3-NECK FLASK', cat:'反应', spec:'250 mL', desc:'点击取样 10 mL；三个瓶口便于加料、导气，选中后可加热'},
  {id:'longfunnel',name:'长颈漏斗', en:'LONG FUNNEL', cat:'辅助', spec:'60 mL', desc:'先在试剂架选液体，再点漏斗取液 10 mL；再点放入选中烧杯'},
  {id:'dropper', name:'胶头滴管',en:'DROPPER', cat:'辅助', spec:'1 mL', desc:'先在试剂架选液体，再点击滴管向选中烧杯滴加 1 mL'},
  {id:'rack',    name:'试管架', en:'RACK',     cat:'支撑', spec:'12 孔', desc:'放置试管，保持桌面整洁'},
  {id:'tripod',  name:'三脚架', en:'TRIPOD',   cat:'支撑', spec:'中号', desc:'支撑石棉网或蒸发皿，下方可放酒精灯'},
  {id:'gauze',   name:'石棉网', en:'GAUZE',    cat:'加热', spec:'12 cm', desc:'让受热更均匀，配合三脚架使用'},
  {id:'dish',    name:'蒸发皿', en:'DISH',     cat:'加热', spec:'60 mm', desc:'点击取样；放在点燃的酒精灯旁可蒸发'},
  {id:'rod',     name:'玻璃棒', en:'ROD',      cat:'辅助', spec:'200 mm', desc:'点击搅拌当前烧杯，促进反应与混合'},
  {id:'crucible',name:'坩埚',   en:'CRUCIBLE', cat:'加热', spec:'30 mL', desc:'点击开合坩埚盖，用于高温灼烧固体'},
  {id:'balance', name:'托盘天平',en:'BALANCE', cat:'辅助', spec:'200 g', desc:'点击查看称量提示，演示固体称量'},
  {id:'gasjar',  name:'集气瓶', en:'GAS JAR',  cat:'收集', spec:'250 mL', desc:'点击从有气体的烧杯收集气体；再点倒空；选中后可加热'},
  {id:'stopper', name:'橡胶塞', en:'STOPPER',  cat:'收集', spec:'1 孔 · 24/29', desc:'拖到试管、烧瓶、锥形瓶、三颈瓶或集气瓶口密封；点击塞紧或拔出'},
  {id:'delivery',name:'导管',   en:'TUBING',   cat:'收集', spec:'8 mm', desc:'两端分别连接烧杯、集气瓶、水槽、试管或烧瓶'},
  {id:'trough',  name:'水槽',   en:'TROUGH',   cat:'收集', spec:'500 mL', desc:'点击注水/排水，可配合集气瓶排水集气'},
  {id:'spoon',   name:'燃烧匙', en:'SPOON',    cat:'加热', spec:'10 mL', desc:'点击取少量固体，放在酒精灯上灼烧'},
  {id:'cylinder',name:'量筒',   en:'CYLINDER', cat:'收集', spec:'100 mL', desc:'点击读取当前选中烧杯的体积'},
  {id:'thermometer',name:'温度计',en:'THERMO', cat:'辅助', spec:'0–100 °C', desc:'点击插入当前烧杯，读取温度'}
];
const EQUIP_CATS = ['全部','反应','加热','收集','支撑','辅助'];
const EQUIP_STATS = {};
EQUIPMENT.forEach(function(e){ EQUIP_STATS[e.cat]=(EQUIP_STATS[e.cat]||0)+1; });
const EQUIP_SEARCH = {};
EQUIPMENT.forEach(function(e){
  EQUIP_SEARCH[e.id]=(e.name+' '+e.en+' '+e.spec+' '+e.desc+' '+e.id).toLowerCase();
});
const EQUIP_BY_ID = Object.fromEntries(EQUIPMENT.map(e=>[e.id,e]));
const HEATABLE_APP = new Set(['tube','flask','conical','three','gasjar']);
const VESSEL_APP = new Set(['tube','flask','conical','three','sepfunnel']);
function isHeatableApp(a){ return !!a && HEATABLE_APP.has(a.kind); }
function isVesselApp(a){ return !!a && VESSEL_APP.has(a.kind); }

/* 器材吸附规则：dxPx / dyPx 是相对目标器材底部锚点的像素偏移。
   拖动结束后，靠近目标的器材会自动吸附，形成一组实验装置。 */
const ASSEMBLY_RULES = [
  {id:'gauze-tripod', child:'gauze', targets:['tripod'], dxPx:0, dyPx:-84, label:'石棉网'},
  {id:'dish-gauze', child:'dish', targets:['gauze'], dxPx:0, dyPx:-34, label:'蒸发皿'},
  {id:'dish-tripod', child:'dish', targets:['tripod'], dxPx:0, dyPx:-96, requiresAbsent:'gauze', label:'蒸发皿'},
  {id:'crucible-gauze', child:'crucible', targets:['gauze'], dxPx:0, dyPx:-30, label:'坩埚'},
  {id:'crucible-tripod', child:'crucible', targets:['tripod'], dxPx:0, dyPx:-92, requiresAbsent:'gauze', label:'坩埚'},
  {id:'lamp-tripod', child:'lamp', targets:['tripod','stand'], dxPx:0, dyPx:0, label:'酒精灯'},
  {id:'spoon-lamp', child:'spoon', targets:['lamp'], dxPx:0, dyPx:-66, label:'燃烧匙'},
  {id:'gasjar-trough', child:'gasjar', targets:['trough'], dxPx:0, dyPx:-10, label:'集气瓶'},
  {id:'stopper-tube', child:'stopper', targets:['tube'], dxPx:0, dyPx:-86, requiresAbsent:'stopper', label:'橡胶塞'},
  {id:'stopper-flask', child:'stopper', targets:['flask'], dxPx:0, dyPx:-92, requiresAbsent:'stopper', label:'橡胶塞'},
  {id:'stopper-conical', child:'stopper', targets:['conical'], dxPx:0, dyPx:-90, requiresAbsent:'stopper', label:'橡胶塞'},
  {id:'stopper-three', child:'stopper', targets:['three'], dxPx:0, dyPx:-98, requiresAbsent:'stopper', label:'橡胶塞'},
  {id:'stopper-gasjar', child:'stopper', targets:['gasjar'], dxPx:0, dyPx:-82, requiresAbsent:'stopper', label:'橡胶塞'},
  {id:'flask-gauze', child:'flask', targets:['gauze'], dxPx:0, dyPx:-48, label:'圆底烧瓶'},
  {id:'flask-tripod', child:'flask', targets:['tripod'], dxPx:0, dyPx:-104, requiresAbsent:'gauze', label:'圆底烧瓶'},
  {id:'conical-gauze', child:'conical', targets:['gauze'], dxPx:0, dyPx:-42, label:'锥形瓶'},
  {id:'conical-tripod', child:'conical', targets:['tripod'], dxPx:0, dyPx:-98, requiresAbsent:'gauze', label:'锥形瓶'},
  {id:'tube-rack', child:'tube', targets:['rack'], dxPx:-26, dyPx:-2, label:'试管'},
  {id:'tube-stand', child:'tube', targets:['stand'], dxPx:-16, dyPx:-58, label:'试管'}
];


const EQUIP_ICONS = {
  lamp:'<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M17 40h14M19 40V27c0-4 3-6 5-9 2 3 5 5 5 9v13"/><path d="M24 15c-2-2 0-4 0-6 2 1 4 3 4 5 0 2-2 3-4 3s-4-1-4-3c0-1 0-2 1-3"/><path d="M21 23h6"/></svg>',
  match:'<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><rect x="7" y="29" width="34" height="12" rx="2"/><path d="M11 29v-4h26v4M20 29V12M20 12c-2-3 1-5 1-8 3 2 5 4 3 8"/><path d="M20 12l3-3"/></svg>',
  stand:'<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M11 40h26M24 40V12M15 21h20M18 21v7M30 21v7"/><path d="M14 40c0 2 20 2 20 0"/></svg>',
  tube:'<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M18 8v26a6 6 0 0 0 12 0V8M18 8h12M20 25h8"/></svg>',
  flask:'<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6h8M22 6v12L12 36c-1 4 2 6 5 6h14c3 0 6-2 5-6L26 18V6"/><path d="M16 36h16M15 31h18"/></svg>',
  conical:'<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M19 6h10M22 6v10L12 38c-1 3 1 4 4 4h16c3 0 5-1 4-4L26 16V6"/><path d="M16 32h16M14 37h20"/></svg>',
  sepfunnel:'<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M20 5h8M22 5v6M18 13c-5 4-7 10-7 15 0 6 5 9 13 9s13-3 13-9c0-5-2-11-7-15"/><path d="M24 37v7M19 44h10M14 26h20M30 26h5"/></svg>',
  three:'<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M24 20c-7 0-12 5-12 11 0 7 5 12 12 12s12-5 12-12c0-6-5-11-12-11z"/><path d="M24 20V7M21 7h6M13 19l-6-8M13 19H8M35 19l6-8M35 19h5M17 31h14"/></svg>',
  longfunnel:'<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M10 7h28L29 25v16M19 25v16M15 41h18M10 7l10 18h8L38 7"/><path d="M20 33h8"/></svg>',
  rack:'<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M8 36h32M11 24h26M14 24v12M24 24v12M34 24v12M14 10v14M24 10v14M34 10v14M12 10h24"/></svg>',
  tripod:'<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><ellipse cx="24" cy="18" rx="13" ry="4"/><path d="M24 18v10M24 28L12 40M24 28l12 12M12 40h24"/></svg>',
  gauze:'<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><rect x="8" y="14" width="32" height="20" rx="2"/><path d="M8 20h32M8 28h32M16 14v20M24 14v20M32 14v20"/></svg>',
  dish:'<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M8 24h32c0 8-7 12-16 12S8 32 8 24zM15 18c1-3 4-3 5 0M28 18c1-3 4-3 5 0"/></svg>',
  rod:'<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M11 37L37 11M13 35l-2 2M37 11l2-2"/><path d="M20 28l8-8"/></svg>',
  crucible:'<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h24l-3 16H15L12 20zM10 20h28M16 14h16M18 14v6M30 14v6"/></svg>',
  balance:'<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M24 12v24M12 36h24M9 19h30M9 19l-4 8h8l-4-8zM39 19l-4 8h8l-4-8z"/></svg>',
  gasjar:'<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M15 12h18M17 12v25c0 4 3 6 7 6s7-2 7-6V12M14 12h20M18 7h12"/><path d="M18 29h12M18 34h12M18 24h12"/></svg>',
  stopper:'<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M15 9h18l4 12H11L15 9z"/><path d="M13 21h22l-3 18H16l-3-18z"/><ellipse cx="24" cy="11" rx="3" ry="1.8"/><path d="M24 12v19M20 35h8"/></svg>',
  delivery:'<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M5 18h27c7 0 10 4 10 11v10M8 15h24c9 0 13 6 13 14"/><path d="M5 18v-3M42 39v3"/></svg>',
  dropper:'<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M24 5c5 0 8 4 8 9v15c0 6-4 10-8 10s-8-4-8-10V14c0-5 3-9 8-9z"/><path d="M24 39v4M21 9h6M19 17h10M18 25h12"/></svg>',
  trough:'<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M7 18h34v19c0 3-3 5-6 5H13c-3 0-6-2-6-5V18z"/><path d="M10 27c4-3 8 3 12 0s8 3 12 0 4 1 7 0M7 18h34"/></svg>',
  spoon:'<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M28 6l8 8M28 6l-4 4 8 8 4-4M24 10L15 35"/><path d="M8 35h14c0 4-3 8-7 8s-7-4-7-8z"/></svg>',
  cylinder:'<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M17 8h14M18 8v31c0 2 3 3 6 3s6-1 6-3V8M15 8h18M19 17h10M19 22h10M19 27h10M19 32h10"/></svg>',
  thermometer:'<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M24 9a4 4 0 0 1 4 4v18a8 8 0 1 1-8 0V13a4 4 0 0 1 4-4z"/><path d="M24 16v15M29 16h3M29 21h3M29 26h3"/><circle cx="24" cy="35" r="2.4"/></svg>'
};

const RX = [
  {id:'na_h2o', tag:'氧化还原', L:[['Na',2,'s'],['H2O',2,'l']], R:[['Na+',2],['OH-',2],['H2',1,'g']], cond:{water:true}, dH:180,
   phen:'钠块熔成小球剧烈游动，产生大量气泡', redox:{ox:'Na − e⁻ → Na⁺', red:'2H₂O + 2e⁻ → H₂↑ + 2OH⁻', e:2}},
  {id:'na_etoh', tag:'氧化还原', L:[['Na',2,'s'],['C2H5OH',2]], R:[['Na+',2],['C2H5O-',2],['H2',1,'g']], cond:{ethanol:true}, dH:150,
   phen:'钠在无水乙醇中缓慢反应，产生细小气泡', redox:{ox:'Na − e⁻ → Na⁺', red:'2C₂H₅OH + 2e⁻ → 2C₂H₅O⁻ + H₂↑', e:2}},

  {id:'neutral', tag:'中和', L:[['H+',1],['OH-',1]], R:[['H2O',1,'l']], dH:57.3, phen:'发生中和反应，溶液温度升高'},
  {id:'nh3_h', tag:'中和', L:[['NH3',1],['H+',1]], R:[['NH4+',1]], dH:52, phen:'氨被酸吸收，生成铵盐'},
  {id:'acetate_h', tag:'平衡', L:[['CH3COO-',1],['H+',1]], R:[['CH3COOH',1]], phen:'强酸把乙酸根转化为乙酸'},

  {id:'acetic_co3', tag:'气体', L:[['CH3COOH',2],['CO3',1]], R:[['CH3COO-',2],['H2O',1,'l'],['CO2',1,'g']], phen:'醋酸与碳酸钠反应，产生 CO₂ 气泡'},
  {id:'acetic_hco3', tag:'气体', L:[['CH3COOH',1],['HCO3',1]], R:[['CH3COO-',1],['H2O',1,'l'],['CO2',1,'g']], phen:'醋酸与碳酸氢钠反应，产生 CO₂ 气泡'},
  {id:'acetic_caco3', tag:'气体', L:[['CH3COOH',2],['CaCO3',1,'s']], R:[['Ca2+',1],['CH3COO-',2],['H2O',1,'l'],['CO2',1,'g']], phen:'大理石在醋酸中缓慢溶解并冒泡'},
  {id:'acetic_oh', tag:'中和', L:[['CH3COOH',1],['OH-',1]], R:[['CH3COO-',1],['H2O',1,'l']], dH:55, phen:'醋酸被碱中和，生成醋酸盐'},

  {id:'carbonate_h', tag:'平衡', L:[['CO3',1],['H+',1]], R:[['HCO3',1]], phen:'碳酸根结合质子，生成碳酸氢根'},
  {id:'bicarbonate_h', tag:'气体', L:[['HCO3',1],['H+',1]], R:[['H2O',1,'l'],['CO2',1,'g']], phen:'产生大量无色气泡（CO₂）'},
  {id:'sulfite_h', tag:'气体', L:[['SO3',1],['H+',2]], R:[['H2O',1,'l'],['SO2',1,'g']], phen:'产生有刺激性气味的 SO₂ 气体'},
  {id:'nh4_oh', tag:'平衡', L:[['NH4+',1],['OH-',1]], R:[['NH3',1],['H2O',1,'l']], phen:'铵盐与碱反应，释放氨'},

  {id:'cuoh2_h', tag:'溶解', L:[['Cu(OH)2',1,'p'],['H+',2]], R:[['Cu2+',1],['H2O',2,'l']], phen:'蓝色沉淀溶解，溶液恢复蓝色'},
  {id:'feoh3_h', tag:'溶解', L:[['Fe(OH)3',1,'p'],['H+',3]], R:[['Fe3+',1],['H2O',3,'l']], phen:'红褐色沉淀溶解，溶液变黄'},
  {id:'feoh2_h', tag:'溶解', L:[['Fe(OH)2',1,'p'],['H+',2]], R:[['Fe2+',1],['H2O',2,'l']], phen:'白色沉淀溶解'},
  {id:'mgoh2_h', tag:'溶解', L:[['Mg(OH)2',1,'p'],['H+',2]], R:[['Mg2+',1],['H2O',2,'l']], phen:'白色沉淀溶解'},
  {id:'caco3_h', tag:'溶解', L:[['CaCO3',1,'s'],['H+',2]], R:[['Ca2+',1],['H2O',1,'l'],['CO2',1,'g']], phen:'大理石表面剧烈冒泡并逐渐溶解'},
  {id:'caco3p_h', tag:'溶解', L:[['CaCO3',1,'p'],['H+',2]], R:[['Ca2+',1],['H2O',1,'l'],['CO2',1,'g']], phen:'白色沉淀溶解并放出 CO₂'},
  {id:'cuco3_h', tag:'溶解', L:[['CuCO3',1,'p'],['H+',2]], R:[['Cu2+',1],['H2O',1,'l'],['CO2',1,'g']], phen:'蓝绿色沉淀溶解并冒泡'},
  {id:'baco3_h', tag:'溶解', L:[['BaCO3',1,'p'],['H+',2]], R:[['Ba2+',1],['H2O',1,'l'],['CO2',1,'g']], phen:'白色沉淀溶解并放出 CO₂'},
  {id:'baso3_h', tag:'溶解', L:[['BaSO3',1,'p'],['H+',2]], R:[['Ba2+',1],['SO2',1,'g'],['H2O',1,'l']], phen:'白色沉淀溶解，放出刺激性 SO₂'},
  {id:'ag2o_h', tag:'溶解', L:[['Ag2O',1,'p'],['H+',2]], R:[['Ag+',2],['H2O',1,'l']], phen:'棕黑色沉淀溶解'},
  {id:'cuo_h', tag:'溶解', L:[['CuO',1,'s'],['H+',2]], R:[['Cu2+',1],['H2O',1,'l']], phen:'黑色氧化铜溶解，溶液变蓝'},
  {id:'fe2o3_h', tag:'溶解', L:[['Fe2O3',1,'s'],['H+',6]], R:[['Fe3+',2],['H2O',3,'l']], phen:'红棕色铁锈逐渐溶解，溶液变黄'},
  {id:'agcl_nh3', tag:'络合', L:[['AgCl',1,'p'],['NH3',2]], R:[['Ag(NH3)2+',1],['Cl-',1]], phen:'白色沉淀溶于氨水，生成银氨络离子'},

  {id:'fe_h', tag:'置换', L:[['Fe',1,'s'],['H+',2]], R:[['Fe2+',1],['H2',1,'g']], cond:{hM:0.001}, dH:80,
   phen:'铁钉表面产生无色气泡（H₂）', redox:{ox:'Fe − 2e⁻ → Fe²⁺', red:'2H⁺ + 2e⁻ → H₂↑', e:2}},
  {id:'zn_h', tag:'置换', L:[['Zn',1,'s'],['H+',2]], R:[['Zn2+',1],['H2',1,'g']], cond:{hM:0.001}, dH:120,
   phen:'锌粒表面产生大量气泡（H₂）', redox:{ox:'Zn − 2e⁻ → Zn²⁺', red:'2H⁺ + 2e⁻ → H₂↑', e:2}},
  {id:'mg_h', tag:'置换', L:[['Mg',1,'s'],['H+',2]], R:[['Mg2+',1],['H2',1,'g']], cond:{hM:0.001}, dH:200,
   phen:'镁条快速溶解并剧烈冒泡', redox:{ox:'Mg − 2e⁻ → Mg²⁺', red:'2H⁺ + 2e⁻ → H₂↑', e:2}},

  {id:'fe_cu', tag:'氧化还原', L:[['Fe',1,'s'],['Cu2+',1]], R:[['Fe2+',1],['Cu',1,'p']],
   phen:'铁钉表面析出红色铜，蓝色变浅', redox:{ox:'Fe − 2e⁻ → Fe²⁺', red:'Cu²⁺ + 2e⁻ → Cu', e:2}},
  {id:'zn_cu', tag:'氧化还原', L:[['Zn',1,'s'],['Cu2+',1]], R:[['Zn2+',1],['Cu',1,'p']],
   phen:'锌粒表面析出红色铜', redox:{ox:'Zn − 2e⁻ → Zn²⁺', red:'Cu²⁺ + 2e⁻ → Cu', e:2}},
  {id:'mg_cu', tag:'氧化还原', L:[['Mg',1,'s'],['Cu2+',1]], R:[['Mg2+',1],['Cu',1,'p']],
   phen:'镁条置换出红色铜', redox:{ox:'Mg − 2e⁻ → Mg²⁺', red:'Cu²⁺ + 2e⁻ → Cu', e:2}},
  {id:'fe_ag', tag:'氧化还原', L:[['Fe',1,'s'],['Ag+',2]], R:[['Fe2+',1],['Ag',2,'p']],
   phen:'铁钉表面析出银白色金属', redox:{ox:'Fe − 2e⁻ → Fe²⁺', red:'2Ag⁺ + 2e⁻ → 2Ag', e:2}},
  {id:'cu_ag', tag:'氧化还原', L:[['Cu',1,'s'],['Ag+',2]], R:[['Cu2+',1],['Ag',2,'p']],
   phen:'铜片表面析出银白色晶体，溶液变蓝', redox:{ox:'Cu − 2e⁻ → Cu²⁺', red:'2Ag⁺ + 2e⁻ → 2Ag', e:2}},
  {id:'fe_fe3', tag:'氧化还原', L:[['Fe',1,'s'],['Fe3+',2]], R:[['Fe2+',3]],
   phen:'黄色变浅，生成浅绿色 Fe²⁺', redox:{ox:'Fe − 2e⁻ → Fe²⁺', red:'2Fe³⁺ + 2e⁻ → 2Fe²⁺', e:2}},
  {id:'cu_fe3', tag:'氧化还原', L:[['Cu',1,'s'],['Fe3+',2]], R:[['Cu2+',1],['Fe2+',2]],
   phen:'铜片溶解，黄色溶液变蓝绿色', redox:{ox:'Cu − 2e⁻ → Cu²⁺', red:'2Fe³⁺ + 2e⁻ → 2Fe²⁺', e:2}},
  {id:'fe_rust', tag:'氧化', L:[['Fe',4,'s'],['O2',3,'g'],['H2O',2,'l']], R:[['Fe2O3',2,'p'],['H2O',2,'l']], cond:{water:true, slow:0.0025},
   phen:'铁钉表面出现红褐色铁锈（Fe₂O₃·xH₂O）'},
  {id:'nacl_dissolve', tag:'溶解', L:[['NaCl',1,'s']], R:[['Na+',1],['Cl-',1]], cond:{water:true},
   phen:'氯化钠固体逐渐溶解，溶液变澄清'},

  {id:'agcl', tag:'沉淀', L:[['Ag+',1],['Cl-',1]], R:[['AgCl',1,'p']], phen:'出现白色沉淀，不溶于稀硝酸'},
  {id:'baso4', tag:'沉淀', L:[['Ba2+',1],['SO4',1]], R:[['BaSO4',1,'p']], phen:'出现白色沉淀，不溶于酸'},
  {id:'baco3', tag:'沉淀', L:[['Ba2+',1],['CO3',1]], R:[['BaCO3',1,'p']], phen:'出现白色沉淀'},
  {id:'baso3', tag:'沉淀', L:[['Ba2+',1],['SO3',1]], R:[['BaSO3',1,'p']], phen:'出现白色沉淀'},
  {id:'caco3p', tag:'沉淀', L:[['Ca2+',1],['CO3',1]], R:[['CaCO3',1,'p']], phen:'溶液变浑浊，出现白色沉淀'},
  {id:'cuco3', tag:'沉淀', L:[['Cu2+',1],['CO3',1]], R:[['CuCO3',1,'p']], phen:'出现蓝绿色沉淀'},
  {id:'cuoh2', tag:'沉淀', L:[['Cu2+',1],['OH-',2]], R:[['Cu(OH)2',1,'p']], phen:'出现蓝色絮状沉淀'},
  {id:'feoh3', tag:'沉淀', L:[['Fe3+',1],['OH-',3]], R:[['Fe(OH)3',1,'p']], phen:'出现红褐色沉淀'},
  {id:'feoh2', tag:'沉淀', L:[['Fe2+',1],['OH-',2]], R:[['Fe(OH)2',1,'p']], phen:'出现白色沉淀，迅速变灰绿'},
  {id:'mgoh2', tag:'沉淀', L:[['Mg2+',1],['OH-',2]], R:[['Mg(OH)2',1,'p']], phen:'出现白色沉淀'},
  {id:'ag2o', tag:'沉淀', L:[['Ag+',2],['OH-',2]], R:[['Ag2O',1,'p'],['H2O',1,'l']], phen:'出现棕黑色沉淀'},

  {id:'kmno4_fe', tag:'氧化还原', L:[['MnO4-',1],['Fe2+',5],['H+',8]], R:[['Mn2+',1],['Fe3+',5],['H2O',4,'l']], cond:{hM:0.01},
   phen:'紫色迅速褪去，溶液变黄', redox:{ox:'5Fe²⁺ − 5e⁻ → 5Fe³⁺', red:'MnO₄⁻ + 8H⁺ + 5e⁻ → Mn²⁺ + 4H₂O', e:5}},
  {id:'cr2o7_fe', tag:'氧化还原', L:[['Cr2O7',1],['Fe2+',6],['H+',14]], R:[['Cr3+',2],['Fe3+',6],['H2O',7,'l']], cond:{hM:0.02},
   phen:'橙色变为绿色', redox:{ox:'6Fe²⁺ − 6e⁻ → 6Fe³⁺', red:'Cr₂O₇²⁻ + 14H⁺ + 6e⁻ → 2Cr³⁺ + 7H₂O', e:6}},
  {id:'kmno4_etoh', tag:'有机', L:[['MnO4-',4],['C2H5OH',5],['H+',12]], R:[['Mn2+',4],['CH3COOH',5],['H2O',11,'l']], cond:{hM:0.01,temp:45},
   phen:'加热后紫色褪去，乙醇被氧化为乙酸', redox:{ox:'C₂H₅OH + H₂O − 4e⁻ → CH₃COOH + 4H⁺', red:'MnO₄⁻ + 8H⁺ + 5e⁻ → Mn²⁺ + 4H₂O', e:20}},
  {id:'cr2o7_etoh', tag:'有机', L:[['Cr2O7',2],['C2H5OH',3],['H+',16]], R:[['Cr3+',4],['CH3COOH',3],['H2O',11,'l']], cond:{hM:0.02,temp:50},
   phen:'橙色变为绿色，有乙酸生成', redox:{ox:'C₂H₅OH + H₂O − 4e⁻ → CH₃COOH + 4H⁺', red:'Cr₂O₇²⁻ + 14H⁺ + 6e⁻ → 2Cr³⁺ + 7H₂O', e:12}},
  {id:'kmno4_h2o2', tag:'氧化还原', L:[['MnO4-',2],['H2O2',5],['H+',6]], R:[['Mn2+',2],['O2',5,'g'],['H2O',8,'l']], cond:{hM:0.005},
   phen:'紫色褪去并产生大量氧气', redox:{ox:'H₂O₂ − 2e⁻ → O₂↑ + 2H⁺', red:'MnO₄⁻ + 8H⁺ + 5e⁻ → Mn²⁺ + 4H₂O', e:10}},
  {id:'h2o2_mno2', tag:'催化', L:[['H2O2',2]], R:[['H2O',2,'l'],['O2',1,'g']], cat:[['MnO2','s']],
   phen:'在 MnO₂ 催化下迅速产生大量氧气', redox:{ox:'H₂O₂ − 2e⁻ → O₂↑ + 2H⁺', red:'H₂O₂ + 2H⁺ + 2e⁻ → 2H₂O', e:2}},
  {id:'h2o2_fe2', tag:'氧化还原', L:[['H2O2',1],['Fe2+',2],['H+',2]], R:[['Fe3+',2],['H2O',2,'l']], cond:{hM:0.001},
   phen:'浅绿色迅速变黄', redox:{ox:'2Fe²⁺ − 2e⁻ → 2Fe³⁺', red:'H₂O₂ + 2H⁺ + 2e⁻ → 2H₂O', e:2}},
  {id:'h2o2_i', tag:'氧化还原', L:[['H2O2',1],['I-',2],['H+',2]], R:[['I2',1],['H2O',2,'l']], cond:{hM:0.001},
   phen:'无色溶液变为棕黄色（生成 I₂）', redox:{ox:'2I⁻ − 2e⁻ → I₂', red:'H₂O₂ + 2H⁺ + 2e⁻ → 2H₂O', e:2}},

  {id:'cl2_i', tag:'氧化还原', L:[['Cl2',1],['I-',2]], R:[['I2',1],['Cl-',2]],
   phen:'溶液变为棕黄色，氯置换出碘', redox:{ox:'2I⁻ − 2e⁻ → I₂', red:'Cl₂ + 2e⁻ → 2Cl⁻', e:2}},
  {id:'cl2_br', tag:'氧化还原', L:[['Cl2',1],['Br-',2]], R:[['Br2',1],['Cl-',2]],
   phen:'溶液变为橙黄色，氯置换出溴', redox:{ox:'2Br⁻ − 2e⁻ → Br₂', red:'Cl₂ + 2e⁻ → 2Cl⁻', e:2}},
  {id:'i2_s2o3', tag:'氧化还原', L:[['I2',1],['S2O3',2]], R:[['I-',2],['S4O6',1]],
   phen:'棕黄色褪去，碘被硫代硫酸钠还原', redox:{ox:'2S₂O₃²⁻ − 2e⁻ → S₄O₆²⁻', red:'I₂ + 2e⁻ → 2I⁻', e:2}},
  {id:'br2_phenol', tag:'有机', L:[['C6H5OH',1],['Br2',3]], R:[['C6H2Br3OH',1,'p'],['H+',3],['Br-',3]],
   phen:'生成白色三溴苯酚沉淀'},

  {id:'acetaldehyde_kmno4', tag:'有机', L:[['CH3CHO',5],['MnO4-',2],['H+',6]], R:[['CH3COOH',5],['Mn2+',2],['H2O',3,'l']], cond:{hM:0.01,temp:40},
   phen:'紫色褪去，乙醛被氧化为乙酸', redox:{ox:'CH₃CHO + H₂O − 2e⁻ → CH₃COOH + 2H⁺', red:'MnO₄⁻ + 8H⁺ + 5e⁻ → Mn²⁺ + 4H₂O', e:10}},

  {id:'ester', tag:'有机', L:[['CH3COOH',1],['C2H5OH',1]], R:[['CH3COOC2H5',1],['H2O',1,'l']], cond:{hM:0.001,temp:60,slow:0.0004},
   phen:'在酸催化、加热下生成有果香味的乙酸乙酯'},
  {id:'tollens_acetaldehyde', tag:'有机', L:[['CH3CHO',1],['Ag(NH3)2OH',2]], R:[['CH3COONH4',1],['Ag',2,'p'],['NH3',3],['H2O',1,'l']], cond:{temp:40,ohM:0.00001,noAcid:true,slow:0.0004},
   phen:'加热后试管内壁出现光亮的银镜', redox:{ox:'CH₃CHO + H₂O − 2e⁻ → CH₃COOH + 2H⁺', red:'2[Ag(NH₃)₂]⁺ + 2e⁻ → 2Ag + 4NH₃', e:2}},
  {id:'tollens_glucose', tag:'有机', L:[['C6H12O6',1],['Ag(NH3)2OH',2]], R:[['C6H12O7',1],['Ag',2,'p'],['NH3',4],['H2O',1,'l']], cond:{temp:40,ohM:0.00001,noAcid:true,slow:0.0004},
   phen:'葡萄糖把银氨溶液还原成银镜', redox:{ox:'C₆H₁₂O₆ + H₂O − 2e⁻ → C₆H₁₂O₇ + 2H⁺', red:'2[Ag(NH₃)₂]⁺ + 2e⁻ → 2Ag + 4NH₃', e:2}},

  {id:'co2_oh', tag:'吸收', L:[['CO2',1],['OH-',2]], R:[['CO3',1],['H2O',1,'l']], phen:'CO₂ 被碱液吸收'},
  {id:'co2_g_oh', tag:'吸收', L:[['CO2',1,'g'],['OH-',2]], R:[['CO3',1],['H2O',1,'l']], phen:'CO₂ 被碱液吸收'},
  {id:'co2_co3', tag:'平衡', L:[['CO2',1],['CO3',1],['H2O',1,'l']], R:[['HCO3',2]], phen:'CO₂ 被碳酸钠溶液吸收，生成碳酸氢钠'},
  {id:'co2_g_co3', tag:'平衡', L:[['CO2',1,'g'],['CO3',1],['H2O',1,'l']], R:[['HCO3',2]], phen:'过量 CO₂ 继续与碳酸根反应，生成碳酸氢根'},
  {id:'co2_g_water', tag:'溶解', L:[['CO2',1,'g'],['H2O',1,'l']], R:[['H2CO3',1]], cond:{water:true, noCa:true, noCarbonate:true, slow:0.0003, aqMax:{H2CO3:0.0003}},
   phen:'CO₂ 溶于水生成碳酸，紫色石蕊变红'},
  {id:'so2_oh', tag:'吸收', L:[['SO2',1],['OH-',2]], R:[['SO3',1],['H2O',1,'l']], phen:'SO₂ 被碱液吸收'},
  {id:'nh3_gas', tag:'气体', L:[['NH3',1]], R:[['NH3',1,'g']], cond:{temp:65}, once:true, phen:'加热使氨气逸出，有刺激性气味'}
];


/* ============================================================
   反应引擎：模板匹配、自动配平方程式、氧化还原电子转移
   ============================================================ */
const RX_BY_ID = {};
RX.forEach(t=>{ RX_BY_ID[t.id]=t; });
const REAGENT_BY_ID = {};
REAGENTS.forEach(r=>{ REAGENT_BY_ID[r.id]=r; });

const EXTRA_EVENTS = {
  i2_starch:{text:'淀粉遇碘变蓝', eq:'I₂ + 淀粉 → 蓝色复合物', tag:'有机'},
  fe_phenol:{text:'苯酚遇 Fe³⁺ 显紫色', eq:'6C₆H₅OH + Fe³⁺ → [Fe(C₆H₅O)₆]³⁻ + 6H⁺', tag:'有机'}
};

/* ---------- 分子式解析（用于配平审计） ---------- */
function parseFormula(raw){
  let i=0;
  function readNum(){
    let s='';
    while(i<raw.length && raw[i]>='0' && raw[i]<='9'){ s+=raw[i]; i++; }
    return s ? +s : 1;
  }
  function group(end){
    const out={};
    while(i<raw.length && raw[i]!==end){
      if(raw[i]==='(' || raw[i]==='['){
        const close = raw[i]==='(' ? ')' : ']';
        i++;
        const sub=group(close);
        i++;
        const n=readNum();
        for(const k in sub) out[k]=(out[k]||0)+sub[k]*n;
      }else{
        const m=/^[A-Z][a-z]?/.exec(raw.slice(i));
        if(!m){ i++; continue; }
        const el=m[0]; i+=el.length;
        const n=readNum();
        out[el]=(out[el]||0)+n;
      }
    }
    return out;
  }
  return group(null);
}

function atomsOf(id){
  const s=SPECIES[id];
  if(!s) return {};
  if(s._atoms) return s._atoms;
  s._atoms=parseFormula(s.raw||s.f);
  return s._atoms;
}

function auditEquations(){
  const bad=[];
  for(const t of RX){
    const A={}, B={};
    let qa=0, qb=0;
    for(const [id,n] of t.L){
      const at=atomsOf(id); for(const k in at) A[k]=(A[k]||0)+at[k]*n;
      qa+=(SPECIES[id]?.q||0)*n;
    }
    for(const [id,n] of t.R){
      const at=atomsOf(id); for(const k in at) B[k]=(B[k]||0)+at[k]*n;
      qb+=(SPECIES[id]?.q||0)*n;
    }
    const keys=new Set([...Object.keys(A),...Object.keys(B)]);
    const diff=[...keys].filter(k=>(A[k]||0)!==(B[k]||0)).map(k=>`${k}:${A[k]||0}≠${B[k]||0}`);
    if(diff.length || qa!==qb) bad.push({id:t.id, atoms:diff, charge:`${qa}≠${qb}`, eq:t.eqText});
  }
  return bad;
}

/* ---------- 方程式生成 ---------- */
function sideStr(list, isProduct){
  return list.map(([id,n,ph])=>{
    const s=SPECIES[id]||{f:id};
    let x=(n===1?'':n)+s.f;
    if(isProduct && ph==='p') x+='↓';
    if(isProduct && ph==='g') x+='↑';
    return x;
  }).join(' + ');
}
function condLabel(t){
  const c=t.cond||{};
  const parts=[];
  if(t.cat) parts.push(t.cat.map(x=>SPECIES[x[0]]?.f||x[0]).join('、'));
  if(c.hM) parts.push('H⁺');
  if(c.temp) parts.push('Δ');
  if(c.slow && !parts.length) parts.push('Δ');
  return parts.join(', ');
}
function buildEq(t){
  const c=condLabel(t);
  return sideStr(t.L,false) + (c ? ` —${c}→ ` : ' → ') + sideStr(t.R,true);
}
RX.forEach(t=>{ t.eqText=buildEq(t); });

/* ---------- 状态 ---------- */
const BEAKER_HOME=[{x:3,y:6},{x:36,y:6},{x:69,y:6}];
function makeBeaker(i){
  const home=BEAKER_HOME[i]||BEAKER_HOME[0];
  return {
    id:i, name:['A','B','C'][i],
    deskX:home.x, deskY:home.y,
    vol:0, aq:{}, solids:{}, precip:{}, gas:{}, water:false, rev:0,
    ind:{litmus:0, phenol:0, starch:0},
    temp:25, heatKJ:0, heating:false, heatManual:false, heatLamp:false,
    heatEnergy:{inJ:0,lossJ:0,chemJ:0,vapJ:0,ventJ:0,sensibleJ:0},
    boilPointC:100, ionicStrength:0, evaporatedMl:0, lastEvapUI:0,
    fizz:0, spawnAcc:0, amp:0, bubbles:[], splashes:[], solidPos:{},
    surfY:206, history:new Set(), seen:new Set(),
    steam:false, crystals:0, evapDone:false, lastVolUI:0,
    broken:false, breakAt:0, breakFlash:0, breakShards:null, dryHeat:0,
    mirror:false, odor:'', lastRx:0, _phRev:-1, _phVol:-1, _phTemp:-999, _ph:7,
    vis:{color:[185,225,240], alpha:0, targetColor:[185,225,240], targetAlpha:0},
    dpr:1, ctx:null, canvas:null, card:null
  };
}
const state = {
  beakers:[0,1,2].map(makeBeaker),
  selected:0, active:0, history:new Set(),
  tasks:Object.fromEntries(TASKS.map(t=>[t.id,false])),
  log:[], doseScale:1, shelfCat:'全部', shelfQ:'', shelfLimit:120,
  shelfTab:'reagent', equipCat:'全部', equipQ:'', activeEquip:null, selectedApp:null,
  apparatus:[], apparatusRev:0, appSeq:0, tubeDrag:null, tubeHover:null, pourFrom:null,
  gasFlowSeen:false, usedDropper:false,
  templateCat:'全部', templateQ:'', templateApplying:false
};

/* ---------- 基础工具 ---------- */
function getM(obj,id){ return obj[id]||0; }
function incM(obj,id,a){ if(a>EPS) obj[id]=(obj[id]||0)+a; }
function decM(obj,id,a){ if(!obj[id]) return; obj[id]=Math.max(0,obj[id]-a); if(obj[id]<EPS) delete obj[id]; }
function sumObj(obj){ let s=0; for(const k in obj) s+=obj[k]; return s; }

function resetThermal(b){
  b.heatKJ=0;
  b.heatEnergy={inJ:0,lossJ:0,chemJ:0,vapJ:0,ventJ:0,sensibleJ:0};
  b.boilPointC=100;
  b.ionicStrength=0;
  b.evaporatedMl=0;
  b.lastEvapUI=0;
}

/* ---------- 热力学状态 ---------- */
function beakerSoluteMol(b){
  let n=0;
  for(const id in b.aq){
    if(id==='H2O'||id==='H+'||id==='OH-') continue;
    n+=b.aq[id]||0;
  }
  return n;
}
function beakerMolality(b){
  const waterKg=Math.max(0.001,beakerMixingComposition(b).waterMl/1000);
  return beakerSoluteMol(b)/waterKg;
}
function beakerIonFactor(b){
  return 1+Math.min(4,(b.ionicStrength||0)*1.8);
}
function beakerMixingComposition(b){
  const mol=b.aq||{};
  return {
    waterMl:Math.max(0,b.vol-(mol['C2H5OH']||0)*46.068/0.789-(mol['CH3OH']||0)*32.042/0.792-(mol['CH3COOH']||0)*60.052/1.049-(mol['CH3COCH3']||0)*58.08/0.784),
    ethanolMl:(mol['C2H5OH']||0)*46.068/0.789,
    methanolMl:(mol['CH3OH']||0)*32.042/0.792,
    aceticMl:(mol['CH3COOH']||0)*60.052/1.049,
    acetoneMl:(mol['CH3COCH3']||0)*58.08/0.784,
    solutes:mol
  };
}
function syncThermalState(b){
  if(!THERMO) return;
  b.ionicStrength=THERMO.ionicStrength(b.aq,b.vol);
  b.boilPointC=THERMO.boilingPointC(beakerMolality(b),beakerIonFactor(b));
}
function applyThermalEnergy(b, extraJ){
  if(!THERMO) return;
  const r=THERMO.stepThermal({
    tempC:b.temp, volumeMl:b.vol, solutes:b.aq,
    molality:beakerMolality(b), iFactor:beakerIonFactor(b),
    powerW:0, ambientC:25, extraHeatJ:extraJ,
    minVolumeMl:beakerSoluteMol(b)>1e-6?0.4:0
  },0);
  b.temp=r.tempC;
  b.vol=Math.max(0,r.volumeMl);
  if(b.vol<=0.001 && b.water){
    b.vol=0; b.aq={}; b.water=false; b.crystals=0; b.rev++;
    if(!b.evapDone){
      b.evapDone=true;
      log(b, '水已蒸干，烧杯恢复空杯', '', 'sys');
    }
  }
  b.heatEnergy.chemJ+=(r.qChemJ||0);
  b.heatEnergy.vapJ+=(r.qVapJ||0);
  b.heatEnergy.ventJ+=(r.qVentJ||0);
  b.heatEnergy.sensibleJ+=(r.qSensibleJ||0);
  if(r.evaporatedMl>0) b.evaporatedMl+=r.evaporatedMl;
  b.boilPointC=r.boilingPointC;
  syncThermalState(b);
}

function phaseGet(b,id,ph){
  if(ph==='s') return b.solids[id]||0;
  if(ph==='p') return b.precip[id]||0;
  if(ph==='g') return b.gas[id]||0;
  if(ph==='l') return b.vol>0 ? 1e9 : 0;
  return b.aq[id]||0;
}
function phaseTake(b,id,ph,a){
  if(ph==='l') return;
  if(ph==='s') decM(b.solids,id,a);
  else if(ph==='p') decM(b.precip,id,a);
  else if(ph==='g') decM(b.gas,id,a);
  else decM(b.aq,id,a);
  b.rev++;
}
function addGas(b,id,mol){
  if(mol<=EPS) return;
  incM(b.gas,id,mol);
  b.fizz=Math.min(1.4,(b.fizz||0)+mol*420);
  b.rev++;
}
function phaseGive(b,id,ph,a){
  if(a<=EPS) return;
  if(ph==='l') return;
  if(ph==='s') incM(b.solids,id,a);
  else if(ph==='p') incM(b.precip,id,a);
  else if(ph==='g') addGas(b,id,a);
  else incM(b.aq,id,a);
  b.rev++;
}

/* ---------- pH：弱酸/弱碱/碳酸平衡 + 电荷平衡 ---------- */
const PH_SKIP=new Set(['H+','OH-','CH3COO-','C6H5O-','C2H5O-','NH4+','CO3','HCO3','CO2']);
function pHof(b){
  if(b.vol<=0) return 7;
  // A beaker only changes pH after a chemistry mutation, a volume change or a temperature change.
  if(b._phRev===b.rev && b._phVol===b.vol && b._phTemp===b.temp) return b._ph;
  if(!sumObj(b.aq)){
    b._phRev=b.rev; b._phVol=b.vol; b._phTemp=b.temp; b._ph=7;
    return 7;
  }
  const V=Math.max(b.vol,1)/1000;
  const Kw=THERMO?THERMO.kwAt(b.temp):1e-14, KaAc=1.8e-5, KaPh=1.0e-10, KaNH4=5.6e-10;
  const Ka1=4.3e-7, Ka2=5.6e-11;
  let Q=0;
  for(const id in b.aq){
    if(PH_SKIP.has(id)) continue;
    Q+=(SPECIES[id]?.q||0)*b.aq[id];
  }
  const Cac=((b.aq['CH3COOH']||0)+(b.aq['CH3COO-']||0))/V;
  const Cph=((b.aq['C6H5OH']||0)+(b.aq['C6H5O-']||0))/V;
  const Cn=((b.aq['NH3']||0)+(b.aq['NH4+']||0))/V;
  const Cc=((b.aq['CO3']||0)+(b.aq['HCO3']||0)+(b.aq['CO2']||0)+(b.aq['H2CO3']||0))/V;
  const q=Q/V;
  function f(h){
    const ah=KaAc/(KaAc+h);
    const ph=KaPh/(KaPh+h);
    const nf=h/(KaNH4+h);
    const D=h*h+Ka1*h+Ka1*Ka2;
    const a2=Ka1*Ka2/D, a1=Ka1*h/D;
    return q + h - Kw/h - Cac*ah - Cph*ph + Cn*nf - Cc*(a1+2*a2);
  }
  let lo=1e-14, hi=100;
  let flo=f(lo), fhi=f(hi);
  if(flo>0 && fhi>0){ b._phRev=b.rev; b._phVol=b.vol; b._phTemp=b.temp; b._ph=14; return 14; }
  if(flo<0 && fhi<0){ b._phRev=b.rev; b._phVol=b.vol; b._phTemp=b.temp; b._ph=0; return 0; }
  // Keep the original 90 geometric bisections: near pH 14 the root is ~1e-14 M,
  // so an absolute-width early exit would visibly bias the result.
  for(let k=0;k<90;k++){
    const m=Math.sqrt(lo*hi);
    if(f(m)>0) hi=m; else lo=m;
  }
  const h=(lo+hi)/2;
  const value=Math.max(0,Math.min(14,-Math.log10(h)));
  b._phRev=b.rev; b._phVol=b.vol; b._phTemp=b.temp; b._ph=value;
  return value;
}
function pHActivity(b){
  if(!THERMO || b.vol<=0) return pHof(b);
  const kw=THERMO.kwAt(b.temp);
  const cOH=Math.max(0,(b.aq['OH-']||0)/(Math.max(b.vol,1)/1000));
  let cH=Math.max(0,(b.aq['H+']||0)/(Math.max(b.vol,1)/1000));
  if(cH<=1e-12) cH=cOH>1e-12?kw/cOH:Math.sqrt(kw);
  const I=THERMO.ionicStrength(b.aq,b.vol);
  const g=THERMO.activityCoefficient(I,1,b.temp,'davies');
  return Math.max(0,Math.min(14,-Math.log10(Math.max(1e-14,g*cH))));
}
function thermoSnapshot(b){
  syncThermalState(b);
  const comp=beakerMixingComposition(b);
  const I=b.ionicStrength||0;
  const gamma=THERMO?THERMO.activityCoefficient(I,1,b.temp,'davies'):1;
  const gammaMean=THERMO?THERMO.meanActivityCoefficient(I,1,1,b.temp,'davies'):1;
  return {
    temp:b.temp, vol:b.vol, I, gamma, gammaMean,
    aH:b.vol>0?Math.pow(10,-pHActivity(b)):1e-7,
    activityPH:pHActivity(b),
    mixJ:THERMO?THERMO.heatOfMixingJ(comp):0,
    solutionJ:THERMO?THERMO.solutionEnthalpyJ({solutes:b.aq}):0,
    molality:beakerMolality(b), bp:b.boilPointC,
    hv:THERMO?THERMO.latentHeatVaporizationJPerMol(b.temp):0,
    energy:b.heatEnergy, evaporatedMl:b.evaporatedMl||0
  };
}

/* ---------- 条件判断 ---------- */
function condOK(b,t){
  const c=t.cond||{};
  const V=Math.max(b.vol,1)/1000;
  if(b.vol<=0) return false;
  if(c.temp && b.temp < c.temp) return false;
  if(c.hM && (b.aq['H+']||0)/V < c.hM) return false;
  if(c.ohM && (b.aq['OH-']||0)/V < c.ohM) return false;
  if(c.noAcid && (b.aq['H+']||0)/V > 1e-4) return false;
  if(c.water && !b.water) return false;
  if(c.noCa && (b.aq['Ca2+']||0)>EPS) return false;
  if(c.noCarbonate && ((b.precip['CaCO3']||0)>EPS || (b.aq['CO3']||0)>EPS)) return false;
  if(c.ethanol && (b.aq['C2H5OH']||0)<=EPS) return false;
  if(c.aqMax){
    for(const id in c.aqMax) if((b.aq[id]||0)>=c.aqMax[id]) return false;
  }
  if(t.cat){
    for(const [id,ph] of t.cat) if(phaseGet(b,id,ph)<=EPS) return false;
  }
  return true;
}

/* ---------- 反应主循环 ---------- */
function react(b, ev){
  if(b.vol<=0) return;
  let guard=0, slowHit=false;
  while(guard++<240){
    let hit=false;
    for(const t of RX){
      if(!condOK(b,t)) continue;
      let ext=Infinity;
      for(const [id,n,ph] of t.L){
        const a=phaseGet(b,id,ph);
        if(a<=EPS){ ext=-1; break; }
        ext=Math.min(ext,a/n);
      }
      if(ext<=EPS) continue;
      if(t.cond && t.cond.slow){
        ext=Math.min(ext,t.cond.slow);
        slowHit=true;
      }
      for(const [id,n,ph] of t.L) phaseTake(b,id,ph,n*ext);
      for(const [id,n,ph] of t.R) phaseGive(b,id,ph,n*ext);
      // 注意：本文件 RX 表的 dH 是“放热量”正数；advanced-lab 的 ΔH 表则是热力学负值。
      if(t.dH) b.heatKJ += t.dH*ext;
      ev.add(t.id);
      hit=true;
      break;
    }
    if(!hit || slowHit) break;
  }
  if(ev.has('tollens_acetaldehyde') || ev.has('tollens_glucose')){
    if((b.precip['Ag']||0)>0.0012) b.mirror=true;
  }
  if((b.aq['CH3COOC2H5']||0)>0.0003) b.odor='果香';
  if((b.aq['SO2']||0)>0.0002 || (b.gas['SO2']||0)>0.0002) b.odor='刺激性';
  if((b.aq['NH3']||0)>0.002 && b.temp>55) b.odor='刺激性';
}

function checkSpecials(b, ev){
  if((b.ind.starch||0)>0 && (b.aq['I2']||0)>1e-6) ev.add('i2_starch');
  if((b.aq['Fe3+']||0)>1e-6 && (b.aq['C6H5OH']||0)>1e-6) ev.add('fe_phenol');
  return ev;
}

/* ---------- 外观 ---------- */
function updateAppearance(b){
  if(b.vol<=0){
    b.vis.targetColor=[185,225,240];
    b.vis.targetAlpha=0;
    return;
  }
  const V=Math.max(b.vol,1);
  let r=0,g=0,bl=0,wsum=0;
  function mix(c,w){
    if(w<=0) return;
    r+=c[0]*w; g+=c[1]*w; bl+=c[2]*w; wsum+=w;
  }
  mix([185,225,240],1.0);
  for(const id in TINT){
    const m=b.aq[id]||0;
    if(m<=1e-9) continue;
    const conc=m/(V/1000);
    const w=Math.min(1.7, conc*7)*TINT[id].k;
    mix(TINT[id].c,w);
  }
  const p=pHof(b);
  if((b.ind.starch||0)>0 && (b.aq['I2']||0)>1e-6) mix([28,48,170],2.6);
  if((b.aq['Fe3+']||0)>1e-6 && (b.aq['C6H5OH']||0)>1e-6) mix([118,48,150],2.2);
  if(b.ind.phenol>0 && p>8.2) mix([232,64,120],0.95);
  if(b.ind.litmus>0){
    if(p<5.0) mix([210,52,58],0.55);
    else if(p>8.0) mix([40,90,200],0.55);
  }
  const color=[Math.round(r/wsum),Math.round(g/wsum),Math.round(bl/wsum)];
  const alpha=Math.min(0.72, 0.20 + wsum*0.055 + (b.vol>0?0.03:0));
  b.vis.targetColor=color;
  b.vis.targetAlpha=alpha;
}

function describeBeaker(b){
  if(b.broken) return '烧杯已炸裂，玻璃碎片散落，需更换';
  if(b.vol<1) return '空烧杯';
  const parts=[];
  const p=pHof(b);
  const starchBlue=(b.ind.starch>0 && (b.aq['I2']||0)>1e-6);
  const phenolFe=((b.aq['Fe3+']||0)>1e-6 && (b.aq['C6H5OH']||0)>1e-6);
  if(starchBlue) parts.push('深蓝色');
  else if(phenolFe) parts.push('紫色');
  else if((b.aq['MnO4-']||0)>0.00002) parts.push('紫红色');
  else if((b.aq['Cr2O7']||0)>0.00002) parts.push('橙色');
  else if((b.aq['Cu2+']||0)>0.001) parts.push('蓝色');
  else if((b.aq['Fe3+']||0)>0.001) parts.push('黄色');
  else if((b.aq['I2']||0)>0.00005) parts.push('棕黄色');
  else if((b.aq['Br2']||0)>0.00005) parts.push('橙黄色');
  else if((b.aq['Fe2+']||0)>0.002) parts.push('浅绿色');
  else parts.push('无色');
  parts.push(`pH ${p.toFixed(1)}`);
  if(b.temp>28) parts.push(`${Math.round(b.temp)} °C`);
  if(b.mirror) parts.push('内壁有银镜');
  const precipNames=[];
  for(const id in b.precip){
    if(b.precip[id]<=0.0008) continue;
    if(id==='Ag' && b.mirror) continue;
    precipNames.push(PRECIP_META[id]?.name||id);
  }
  if(precipNames.length) parts.push([...new Set(precipNames)].slice(0,2).join('、'));
  if(b.crystals>0.15) parts.push('有晶体析出');
  if(b.steam) parts.push('水汽逸出');
  if(b.odor) parts.push(b.odor);
  if(b.heatLamp) parts.push('酒精灯加热');
  else if(b.heating) parts.push('加热中');
  if(b.hazardNote) parts.push('风险提示：'+b.hazardNote);
  return parts.join(' · ');
}


/* ============================================================
   4. 绘图
   ============================================================ */
function rgba(c,a){
  return 'rgba('+Math.round(c[0])+','+Math.round(c[1])+','+Math.round(c[2])+','+(Math.max(0,Math.min(1,a))).toFixed(3)+')';
}
function lightC(c,d){ return [Math.min(255,c[0]+d),Math.min(255,c[1]+d),Math.min(255,c[2]+d)]; }
function darkC(c,d){ return [Math.max(0,c[0]-d),Math.max(0,c[1]-d),Math.max(0,c[2]-d)]; }

function rrect(ctx,x,y,w,h,r){
  ctx.beginPath();
  ctx.moveTo(x+r,y);
  ctx.arcTo(x+w,y,x+w,y+h,r);
  ctx.arcTo(x+w,y+h,x,y+h,r);
  ctx.arcTo(x,y+h,x,y,r);
  ctx.arcTo(x,y,x+w,y,r);
  ctx.closePath();
}

function avgPrecipColor(precip){
  let r=0,g=0,b=0,w=0;
  for(const k in precip){
    const meta=PRECIP_META[k];
    if(!meta) continue;
    const q=precip[k];
    r+=meta.color[0]*q; g+=meta.color[1]*q; b+=meta.color[2]*q; w+=q;
  }
  if(w<=0) return [225,230,236];
  return [r/w,g/w,b/w];
}

function bodyPath(ctx){
  ctx.beginPath();
  ctx.moveTo(BX, BT+11);
  ctx.quadraticCurveTo(BX, BT, BX+11, BT);
  ctx.lineTo(BX+BW-11, BT);
  ctx.quadraticCurveTo(BX+BW, BT, BX+BW, BT+11);
  ctx.lineTo(BX+BW, BB-BR);
  ctx.quadraticCurveTo(BX+BW, BB, BX+BW-BR, BB);
  ctx.lineTo(BX+BR, BB);
  ctx.quadraticCurveTo(BX, BB, BX, BB-BR);
  ctx.closePath();
}

function drawSolids(ctx, b, now){
  for(const key in b.solids){
    const mol=b.solids[key];
    if(mol<=EPS) continue;
    const pos=b.solidPos[key] || {x:0.5, rot:0};
    const cx=IX + IW*pos.x;
    const by=IB-4;
    const f=Math.min(1, mol/0.012);

    if(key==='Fe'){
      ctx.save();
      ctx.translate(cx, by);
      ctx.rotate(pos.rot*0.55);
      const hh=17+11*f, ww=5.2+1.6*f;
      const g=ctx.createLinearGradient(-ww,0,ww,0);
      g.addColorStop(0,'#5d6672'); g.addColorStop(.42,'#d3dbe5'); g.addColorStop(1,'#59636f');
      ctx.fillStyle=g;
      ctx.fillRect(-ww/2, -hh, ww, hh);
      ctx.beginPath();
      ctx.ellipse(0,-hh, ww*1.15, 2.5, 0, 0, Math.PI*2);
      ctx.fill();
      if((b.precip['Cu']||0)>0.001){
        ctx.fillStyle='rgba(196,92,58,.95)';
        for(let i=0;i<7;i++){
          const yy=-6-i*2.2;
          ctx.beginPath();
          ctx.arc((i%2?1:-1)*1.4, yy, 1.1, 0, Math.PI*2);
          ctx.fill();
        }
      }
      ctx.restore();
    } else if(key==='Zn'){
      for(let i=0;i<4;i++){
        const ang=i*1.9+pos.rot*2;
        const dx=Math.cos(ang)*5.5, dy=Math.sin(ang)*2.2;
        const rr=2.2+2*f;
        const g=ctx.createRadialGradient(cx+dx-rr*0.35, by+dy-rr*0.4, 0.4, cx+dx, by+dy, rr);
        g.addColorStop(0,'#eef4fb'); g.addColorStop(1,'#77828f');
        ctx.fillStyle=g;
        ctx.beginPath(); ctx.arc(cx+dx, by+dy, rr, 0, Math.PI*2); ctx.fill();
      }
    } else if(key==='Mg'){
      ctx.beginPath();
      for(let i=0;i<=6;i++){
        const xx=cx-14+i*4.8;
        const yy=by-2-((i%2)?5:0);
        if(i===0) ctx.moveTo(xx,yy); else ctx.lineTo(xx,yy);
      }
      ctx.strokeStyle='#d7dfe8';
      ctx.lineWidth=Math.max(1.6, 3*f);
      ctx.lineCap='round';
      ctx.stroke();
    } else if(key==='Cu'){
      const g=ctx.createLinearGradient(cx-9,0,cx+9,0);
      g.addColorStop(0,'#8e4a2c'); g.addColorStop(.4,'#d98c5c'); g.addColorStop(1,'#7f4227');
      ctx.fillStyle=g;
      rrect(ctx, cx-9, by-7-4*f, 18, 7+4*f, 2);
      ctx.fill();
    } else if(key==='CaCO3'){
      for(let i=0;i<3;i++){
        const ox=[-8,6,0][i], oy=[0,-2,2][i];
        const s=4.5+2.5*f;
        ctx.beginPath();
        ctx.moveTo(cx+ox-s, by+oy);
        ctx.lineTo(cx+ox-s*0.3, by+oy-s*1.1);
        ctx.lineTo(cx+ox+s*0.8, by+oy-s*0.6);
        ctx.lineTo(cx+ox+s, by+oy);
        ctx.closePath();
        const g=ctx.createLinearGradient(cx+ox-s,by-s,cx+ox+s,by);
        g.addColorStop(0,'#f2f5f8'); g.addColorStop(1,'#aeb7c1');
        ctx.fillStyle=g; ctx.fill();
      }
    } else if(key==='Na'){
      const g=ctx.createLinearGradient(cx-8,by-8,cx+8,by);
      g.addColorStop(0,'#f4f8fc'); g.addColorStop(.45,'#c8d2dc'); g.addColorStop(1,'#8794a3');
      ctx.fillStyle=g;
      rrect(ctx, cx-7, by-8-3*f, 14, 8+3*f, 3);
      ctx.fill();
      ctx.fillStyle='rgba(255,255,255,.65)';
      ctx.beginPath(); ctx.ellipse(cx-2.5, by-7-2*f, 2.6, 1.2, -0.2, 0, Math.PI*2); ctx.fill();
    } else if(key==='CuO' || key==='MnO2'){
      const dark = key==='CuO' ? [38,40,46] : [45,40,35];
      for(let i=0;i<7;i++){
        const ang=i*2.1+pos.rot;
        const dx=Math.cos(ang)*(4+i%3*3), dy=Math.sin(ang)*1.8;
        const rr=1.4+1.6*f;
        const g=ctx.createRadialGradient(cx+dx-rr*.3, by+dy-rr*.4, .2, cx+dx, by+dy, rr);
        g.addColorStop(0, 'rgb('+(dark[0]+34)+','+(dark[1]+32)+','+(dark[2]+30)+')');
        g.addColorStop(1, 'rgb('+dark[0]+','+dark[1]+','+dark[2]+')');
        ctx.fillStyle=g;
        ctx.beginPath(); ctx.arc(cx+dx, by+dy, rr, 0, Math.PI*2); ctx.fill();
      }
    } else {
      const base=EXTRA_SOLID_COLOR[key]||'#c9c2a8';
      for(let i=0;i<6;i++){
        const ang=i*2.3+pos.rot;
        const dx=Math.cos(ang)*(3+i%3*3.2), dy=Math.sin(ang)*1.5;
        const rr=1.5+2.2*f;
        ctx.beginPath();
        ctx.arc(cx+dx, by+dy-rr*0.35, rr, 0, Math.PI*2);
        ctx.fillStyle=base;
        ctx.globalAlpha=.72;
        ctx.fill();
        ctx.globalAlpha=1;
      }
    }
  }
}

function drawCrystals(ctx, b, now){
  if(!b.crystals || b.crystals<=0.05) return;
  const n=3+Math.round(b.crystals*9);
  ctx.save();
  for(let i=0;i<n;i++){
    const seed=Math.sin(i*91.7+3.1)*0.5+0.5;
    const seed2=Math.sin(i*47.3+7.7)*0.5+0.5;
    const x=IX+9+seed*(IW-18);
    const y=IB-2-seed2*(8+b.crystals*9);
    const s=(1.3+seed2*2.3)*(0.65+b.crystals*0.65);
    ctx.save();
    ctx.translate(x,y);
    ctx.rotate((seed-0.5)*1.5);
    ctx.beginPath();
    ctx.moveTo(0,-s);
    ctx.lineTo(s*0.7,0);
    ctx.lineTo(0,s*0.75);
    ctx.lineTo(-s*0.62,0);
    ctx.closePath();
    ctx.fillStyle='rgba(224,242,255,.76)';
    ctx.fill();
    ctx.strokeStyle='rgba(255,255,255,.70)';
    ctx.lineWidth=.55;
    ctx.stroke();
    ctx.restore();
  }
  ctx.restore();
}

function drawSteam(ctx, b, now){
  if(!b.steam || b.vol<=0.4) return;
  const surf=b.surfY||IB;
  ctx.save();
  ctx.lineCap='round';
  for(let i=0;i<3;i++){
    const sway=Math.sin(now*0.0017+i*1.7)*4.2;
    const x=IX+IW*(0.34+i*0.14)+sway;
    const y0=surf-5-i*2;
    ctx.beginPath();
    ctx.moveTo(x,y0);
    ctx.bezierCurveTo(x-4,y0-10,x+5,y0-19,x+1+sway*.25,y0-31);
    ctx.strokeStyle='rgba(76,124,154,'+(0.16+i*0.035)+')';
    ctx.lineWidth=1.25+i*.22;
    ctx.stroke();
  }
  ctx.restore();
}

function makeBreakShards(){
  const out=[];
  for(let i=0;i<18;i++){
    out.push({
      dx:(Math.random()*2-1),
      dy:(Math.random()*2-1),
      rot:Math.random()*6.283,
      spin:(Math.random()*2-1)*2.6,
      size:Math.random()
    });
  }
  return out;
}

function drawBrokenBeaker(b, now){
  const ctx=b.ctx;
  if(!ctx) return;
  const cx=BX+BW/2;
  const shards=b.breakShards || (b.breakShards=makeBreakShards());
  const age=Math.max(0,(now-(b.breakAt||now))/1000);
  const flash=Math.max(0,b.breakFlash||0);

  const sg=ctx.createRadialGradient(cx,BB+5,2,cx,BB+5,BW*0.52);
  sg.addColorStop(0,'rgba(35,65,88,.22)');
  sg.addColorStop(1,'rgba(35,65,88,0)');
  ctx.fillStyle=sg;
  ctx.beginPath(); ctx.ellipse(cx,BB+5,BW*0.50,8,0,0,Math.PI*2); ctx.fill();

  if(flash>0){
    const fg=ctx.createRadialGradient(cx,BB-20,2,cx,BB-20,BW*0.82);
    fg.addColorStop(0,'rgba(255,246,190,'+(.62*flash)+')');
    fg.addColorStop(.28,'rgba(255,156,58,'+(.35*flash)+')');
    fg.addColorStop(1,'rgba(255,90,30,0)');
    ctx.fillStyle=fg;
    ctx.beginPath(); ctx.ellipse(cx,BB-20,BW*.85,72,0,0,Math.PI*2); ctx.fill();
  }

  /* jagged remnant of the lower wall */
  ctx.save();
  bodyPath(ctx); ctx.clip();
  const brokenG=ctx.createLinearGradient(BX,0,BX+BW,0);
  brokenG.addColorStop(0,'rgba(190,226,244,.44)');
  brokenG.addColorStop(.45,'rgba(232,248,255,.24)');
  brokenG.addColorStop(1,'rgba(168,210,232,.36)');
  ctx.fillStyle=brokenG;
  ctx.beginPath();
  ctx.moveTo(BX,BB);
  ctx.lineTo(BX,BB-45);
  ctx.lineTo(BX+17,BB-31);
  ctx.lineTo(BX+31,BB-47);
  ctx.lineTo(BX+48,BB-26);
  ctx.lineTo(BX+67,BB-42);
  ctx.lineTo(BX+88,BB-28);
  ctx.lineTo(BX+105,BB-44);
  ctx.lineTo(BX+BW-18,BB-27);
  ctx.lineTo(BX+BW,BB-38);
  ctx.lineTo(BX+BW,BB);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  /* glass slivers thrown across the desk */
  shards.forEach(function(s,k){
    const spread=Math.min(1,age*2.2);
    const x=cx+s.dx*(0.22+spread*1.42)*BW*0.52;
    const y=BB-12+s.dy*(0.18+spread*1.18)*58+Math.sin(age*8+s.rot)*1.5*(1-spread);
    const sc=0.75+s.size*0.7;
    ctx.save();
    ctx.translate(x,y);
    ctx.rotate(s.rot+age*s.spin*(1-spread*.35));
    ctx.beginPath();
    ctx.moveTo(0,-8*sc);
    ctx.lineTo(4.4*sc,2.6*sc);
    ctx.lineTo(-3.6*sc,4.2*sc);
    ctx.closePath();
    const g=ctx.createLinearGradient(-4,0,5,0);
    g.addColorStop(0,'rgba(238,250,255,.92)');
    g.addColorStop(.45,'rgba(158,215,239,.58)');
    g.addColorStop(1,'rgba(64,124,158,.70)');
    ctx.fillStyle=g; ctx.fill();
    ctx.strokeStyle='rgba(44,91,124,.62)'; ctx.lineWidth=.8; ctx.stroke();
    ctx.restore();
  });

  /* smoke and the broken rim */
  ctx.save();
  ctx.globalAlpha=Math.max(0,Math.min(.34,.34-age*.035));
  for(let i=0;i<5;i++){
    const sx=cx-34+i*17+Math.sin(age*1.8+i)*4;
    const sy=BB-52-i%2*8-age*4;
    const rr=12+i*2.2+Math.sin(age*2.1+i)*2;
    ctx.beginPath();
    ctx.arc(sx,sy,rr,0,Math.PI*2);
    ctx.fillStyle='rgba(82,108,122,.26)'; ctx.fill();
  }
  ctx.restore();

  ctx.save();
  ctx.font='bold 11px "Segoe UI","PingFang SC",sans-serif';
  ctx.textAlign='center';
  ctx.fillStyle='rgba(154,52,38,.86)';
  ctx.fillText('已炸裂',cx,BB-8);
  ctx.restore();
}

function drawBeaker(b, now){  const ctx=b.ctx;
  if(!ctx) return;
  ctx.setTransform(b.dpr,0,0,b.dpr,0,0);
  ctx.clearRect(0,0,CW,CH);
  if(b.broken){ drawBrokenBeaker(b, now); return; }

  const cx=BX+BW/2;
  const sg=ctx.createRadialGradient(cx,BB+5,2,cx,BB+5,BW*0.52);
  sg.addColorStop(0,'rgba(35,65,88,.22)');
  sg.addColorStop(1,'rgba(35,65,88,0)');
  ctx.fillStyle=sg;
  ctx.beginPath(); ctx.ellipse(cx,BB+5,BW*0.50,8,0,0,Math.PI*2); ctx.fill();

  if(b.heating && !b.heatLamp){
    const flick=Math.sin(now*0.011)*2+Math.sin(now*0.027)*1.2;
    const hg=ctx.createRadialGradient(cx,BB+11,2,cx,BB+11,58);
    hg.addColorStop(0,'rgba(255,150,60,.34)');
    hg.addColorStop(.55,'rgba(255,110,40,.12)');
    hg.addColorStop(1,'rgba(255,90,30,0)');
    ctx.fillStyle=hg;
    ctx.beginPath(); ctx.ellipse(cx,BB+11,58,19,0,0,Math.PI*2); ctx.fill();

    ctx.beginPath();
    ctx.moveTo(cx-5.2,BB+17);
    ctx.quadraticCurveTo(cx-3.2,BB+5, cx, BB+2+flick);
    ctx.quadraticCurveTo(cx+3.4,BB+6, cx+5.2,BB+17);
    ctx.quadraticCurveTo(cx,BB+13, cx-5.2,BB+17);
    ctx.closePath();
    const fg=ctx.createLinearGradient(0,BB+2,0,BB+17);
    fg.addColorStop(0,'rgba(255,235,160,.95)');
    fg.addColorStop(.55,'rgba(255,160,60,.9)');
    fg.addColorStop(1,'rgba(255,90,30,.2)');
    ctx.fillStyle=fg; ctx.fill();
  }

  if(b.heatLamp){
    const hg=ctx.createRadialGradient(cx,BB+7,2,cx,BB+7,50);
    hg.addColorStop(0,'rgba(255,158,70,.20)');
    hg.addColorStop(.55,'rgba(255,120,40,.07)');
    hg.addColorStop(1,'rgba(255,100,30,0)');
    ctx.fillStyle=hg;
    ctx.beginPath(); ctx.ellipse(cx,BB+7,50,16,0,0,Math.PI*2); ctx.fill();
  }

  bodyPath(ctx);
  const gg=ctx.createLinearGradient(BX,0,BX+BW,0);
  gg.addColorStop(0,'rgba(214,238,250,.52)');
  gg.addColorStop(.45,'rgba(236,248,254,.30)');
  gg.addColorStop(1,'rgba(198,230,246,.42)');
  ctx.fillStyle=gg; ctx.fill();
  ctx.strokeStyle='rgba(52,96,127,.58)'; ctx.lineWidth=1.45; ctx.stroke();

  /* 杯口左侧的倾倒嘴，让玻璃杯轮廓更接近真实烧杯 */
  ctx.beginPath();
  ctx.moveTo(BX+3, BT+2);
  ctx.quadraticCurveTo(BX-9, BT-4, BX-7, BT+7);
  ctx.quadraticCurveTo(BX-2, BT+5, BX+4, BT+11);
  ctx.closePath();
  const spoutG=ctx.createLinearGradient(BX-9,0,BX+4,0);
  spoutG.addColorStop(0,'rgba(210,238,250,.62)');
  spoutG.addColorStop(1,'rgba(160,205,228,.24)');
  ctx.fillStyle=spoutG; ctx.fill();
  ctx.strokeStyle='rgba(52,96,127,.56)'; ctx.lineWidth=1.1; ctx.stroke();

  /* 玻璃侧壁的冷光折射，液体绘制前铺一层 */
  ctx.save(); bodyPath(ctx); ctx.clip();
  const edgeG=ctx.createLinearGradient(BX,0,BX+BW,0);
  edgeG.addColorStop(0,'rgba(255,255,255,.80)');
  edgeG.addColorStop(.10,'rgba(190,225,242,.10)');
  edgeG.addColorStop(.88,'rgba(170,210,232,.08)');
  edgeG.addColorStop(1,'rgba(255,255,255,.56)');
  ctx.fillStyle=edgeG; ctx.fillRect(BX,BT,BW,BB-BT);
  ctx.restore();

  const surf=b.surfY || IB;
  const hasContent=b.vol>0;

  if(hasContent){
    ctx.save();
    bodyPath(ctx); ctx.clip();

    const c=b.vis.color;
    const a=b.vis.alpha;
    const lg=ctx.createLinearGradient(0,surf,0,IB);
    lg.addColorStop(0, rgba(lightC(c,26), Math.min(.96,a*.86)));
    lg.addColorStop(1, rgba(darkC(c,14), Math.min(.98,a)));
    const amp=0.7+b.amp*2.1;

    ctx.beginPath();
    ctx.moveTo(IX-4, surf);
    for(let x=IX-4; x<=IX+IW+4; x+=3){
      const yy=surf + Math.sin(x*0.052+now*0.0021)*amp + Math.sin(x*0.117-now*0.0014)*amp*0.55;
      ctx.lineTo(x,yy);
    }
    ctx.lineTo(IX+IW+4, IB+10);
    ctx.lineTo(IX-4, IB+10);
    ctx.closePath();
    ctx.fillStyle=lg; ctx.fill();

    ctx.beginPath();
    ctx.ellipse(IX+IW/2, surf, IW/2+2, 3.4, 0, 0, Math.PI*2);
    ctx.fillStyle=rgba(lightC(c,46), Math.min(.9, a+0.2)); ctx.fill();

    /* 液面高光与弯月面，让液体的上缘有玻璃反光 */
    ctx.beginPath();
    ctx.ellipse(IX+IW/2, surf, IW/2-1, 3.0, 0, 0, Math.PI*2);
    ctx.fillStyle='rgba(160,232,255,.16)'; ctx.fill();
    ctx.strokeStyle='rgba(214,248,255,.46)'; ctx.lineWidth=.8; ctx.stroke();

    const depthG=ctx.createLinearGradient(0,IB-22,0,IB);
    depthG.addColorStop(0,'rgba(255,255,255,0)');
    depthG.addColorStop(1,'rgba(255,255,255,.16)');
    ctx.fillStyle=depthG; ctx.fillRect(IX,IB-22,IW,22);

    ctx.save();
    ctx.globalCompositeOperation='lighter';
    const cyanG=ctx.createLinearGradient(0,surf,0,IB);
    cyanG.addColorStop(0,'rgba(70,200,250,.13)');
    cyanG.addColorStop(.55,'rgba(50,170,230,.06)');
    cyanG.addColorStop(1,'rgba(20,90,160,.03)');
    ctx.fillStyle=cyanG; ctx.fillRect(IX,surf,IW,IB-surf);
    ctx.restore();

    if((b.precip['Ag']||0)>0.0008){
      const h0=IB-70;
      const mg=ctx.createLinearGradient(0,h0,0,IB+2);
      mg.addColorStop(0,'rgba(236,244,254,0)');
      mg.addColorStop(.30,'rgba(228,238,250,.18)');
      mg.addColorStop(.60,'rgba(214,226,242,.42)');
      mg.addColorStop(.84,'rgba(198,210,228,.68)');
      mg.addColorStop(1,'rgba(150,164,184,.88)');
      ctx.fillStyle=mg;
      ctx.fillRect(IX-2,h0,IW+4,IB-h0+4);

      const lg2=ctx.createLinearGradient(IX,0,IX+13,0);
      lg2.addColorStop(0,'rgba(255,255,255,.62)');
      lg2.addColorStop(.45,'rgba(230,240,252,.30)');
      lg2.addColorStop(1,'rgba(184,196,214,0)');
      ctx.fillStyle=lg2;
      ctx.fillRect(IX-2,h0+4,12,IB-h0);

      const rg2=ctx.createLinearGradient(IX+IW-13,0,IX+IW,0);
      rg2.addColorStop(0,'rgba(184,196,214,0)');
      rg2.addColorStop(.55,'rgba(230,240,252,.30)');
      rg2.addColorStop(1,'rgba(255,255,255,.62)');
      ctx.fillStyle=rg2;
      ctx.fillRect(IX+IW-10,h0+4,12,IB-h0);

      ctx.strokeStyle='rgba(242,248,255,.34)';
      ctx.lineWidth=1;
      ctx.beginPath();
      ctx.moveTo(IX+1,h0+1);
      ctx.bezierCurveTo(IX+IW*.22,h0-2,IX+IW*.78,h0-2,IX+IW-1,h0+1);
      ctx.stroke();

      for(let i=0;i<5;i++){
        const sy=IB-8-i*8;
        const sg2=ctx.createLinearGradient(IX,0,IX+IW,0);
        sg2.addColorStop(0,'rgba(255,255,255,0)');
        sg2.addColorStop(.45,'rgba(255,255,255,.30)');
        sg2.addColorStop(1,'rgba(255,255,255,0)');
        ctx.fillStyle=sg2;
        ctx.fillRect(IX,sy,IW,1.2);
      }
    }

    let pTot=0;
    for(const k in b.precip){ if(k!=='Ag') pTot+=b.precip[k]; }
    if(pTot>1e-6){
      const hgt=Math.min(30, Math.max(6,(IB-surf)*0.74), 5+pTot*1800);
      const pc=avgPrecipColor(b.precip);
      const pg=ctx.createLinearGradient(0,IB-hgt,0,IB+4);
      pg.addColorStop(0, rgba(lightC(pc,22), .93));
      pg.addColorStop(1, rgba(darkC(pc,14), .98));
      ctx.beginPath();
      ctx.moveTo(IX-3, IB+6);
      ctx.bezierCurveTo(IX+IW*0.15, IB-hgt*0.10, IX+IW*0.26, IB-hgt, IX+IW*0.5, IB-hgt);
      ctx.bezierCurveTo(IX+IW*0.74, IB-hgt, IX+IW*0.85, IB-hgt*0.10, IX+IW+3, IB+6);
      ctx.closePath();
      ctx.fillStyle=pg; ctx.fill();

      for(let i=0;i<24;i++){
        const rx=IX + ((Math.sin(i*127.1)*0.5+0.5))*IW;
        const ry=IB - ((Math.sin(i*311.7)*0.5+0.5))*hgt*0.92;
        ctx.beginPath();
        ctx.arc(rx,ry,0.65+(i%3)*0.32,0,Math.PI*2);
        ctx.fillStyle=rgba(lightC(pc,34), .32); ctx.fill();
      }
    }

    drawSolids(ctx, b, now);
    drawCrystals(ctx, b, now);

    for(let i=0;i<b.bubbles.length;i++){
      const bu=b.bubbles[i];
      const xx=bu.x + Math.sin(now*0.0038+bu.ph)*2.1;
      ctx.beginPath();
      ctx.arc(xx, bu.y, bu.r, 0, Math.PI*2);
      ctx.fillStyle='rgba(70,130,165,.10)';
      ctx.strokeStyle='rgba(70,130,165,.52)';
      ctx.lineWidth=1.0;
      ctx.fill(); ctx.stroke();
    }

    if(b.fizz>0.25){
      ctx.globalAlpha=Math.min(.55, .12+b.fizz*.06);
      ctx.fillStyle='rgba(70,130,165,.38)';
      for(let k=0;k<11;k++){
        const fx=IX+8+((k*37)%Math.max(10,Math.floor(IW-16))) + Math.sin(now*0.003+k*1.7)*2;
        const fy=surf+1.2+Math.cos(now*0.005+k*2.1)*1.8;
        ctx.beginPath();
        ctx.arc(fx, fy, 1.3+(k%3)*0.6, 0, Math.PI*2);
        ctx.fill();
      }
      ctx.globalAlpha=1;
    }

    for(let i=0;i<b.splashes.length;i++){
      const s=b.splashes[i];
      ctx.globalAlpha=Math.max(0,Math.min(1,s.life*2));
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, Math.PI*2);
      ctx.fillStyle=rgba(s.c,.85);
      ctx.fill();
      ctx.globalAlpha=1;
    }

    drawSteam(ctx, b, now);
    ctx.restore();
  } else {
    if(Object.keys(b.solids).length===0){
      ctx.save();
      bodyPath(ctx); ctx.clip();
      ctx.fillStyle='rgba(52,94,124,.56)';
      ctx.font='10px "Segoe UI","PingFang SC",sans-serif';
      ctx.textAlign='center';
      ctx.fillText('空烧杯', IX+IW/2, IB-16);
      ctx.restore();
    } else {
      ctx.save();
      bodyPath(ctx); ctx.clip();
      drawSolids(ctx, b, now);
    drawCrystals(ctx, b, now);
      ctx.restore();
    }
  }

  ctx.beginPath();
  ctx.ellipse(cx, BT+2, BW/2-3, 7.4, 0, 0, Math.PI*2);
  ctx.fillStyle='rgba(194,214,226,.42)'; ctx.fill();
  const rimG=ctx.createLinearGradient(BX,0,BX+BW,0);
  rimG.addColorStop(0,'rgba(48,92,122,.78)');
  rimG.addColorStop(.48,'rgba(92,140,168,.62)');
  rimG.addColorStop(1,'rgba(42,84,114,.72)');
  ctx.strokeStyle=rimG; ctx.lineWidth=1.8; ctx.stroke();

  ctx.beginPath();
  ctx.ellipse(cx, BT+2.4, BW/2-7.5, 5.1, 0, 0, Math.PI*2);
  ctx.strokeStyle='rgba(64,110,140,.50)'; ctx.lineWidth=1; ctx.stroke();

  ctx.beginPath();
  ctx.ellipse(cx, BB-2.5, BW/2-5, 4.2, 0, 0, Math.PI*2);
  ctx.strokeStyle='rgba(58,102,132,.55)'; ctx.lineWidth=1.1; ctx.stroke();

  ctx.save();
  const hl=ctx.createLinearGradient(BX+6,0,BX+15,0);
  hl.addColorStop(0,'rgba(255,255,255,.86)');
  hl.addColorStop(1,'rgba(255,255,255,0)');
  rrect(ctx, BX+6, BT+18, 7, 112, 3.5);
  ctx.fillStyle=hl; ctx.fill();

  const hl2=ctx.createLinearGradient(BX+BW-15,0,BX+BW-8,0);
  hl2.addColorStop(0,'rgba(84,132,160,0)');
  hl2.addColorStop(1,'rgba(84,132,160,.24)');
  rrect(ctx, BX+BW-14, BT+24, 6, 96, 3);
  ctx.fillStyle=hl2; ctx.fill();
  ctx.restore();

  ctx.save();
  ctx.font='7px "Cascadia Code",Consolas,monospace';
  ctx.textAlign='right';
  for(let v=50; v<=250; v+=50){
    const y=IB-(IB-IT)*(v/MAX_VOL);
    ctx.strokeStyle='rgba(52,94,124,.44)';
    ctx.lineWidth=1;
    ctx.beginPath(); ctx.moveTo(BX+BW-16,y); ctx.lineTo(BX+BW-5,y); ctx.stroke();
    ctx.fillStyle='rgba(52,94,124,.60)';
    ctx.fillText(String(v), BX+BW-19, y+2.5);
  }
  ctx.restore();
  ctx.save();
  ctx.font='7.5px "Cascadia Code",Consolas,monospace';
  ctx.textAlign='center';
  ctx.fillStyle='rgba(52,94,124,.62)';
  ctx.fillText('250 mL', cx, BB-11);
  ctx.restore();
}

/* ============================================================
   5. 动画步进
   ============================================================ */
function flashBlast(){
  const el=$('blastFlash');
  if(!el) return;
  el.classList.remove('on');
  el.style.animation='none';
  el.style.transition='none';
  el.style.opacity='1';
  void el.offsetWidth;
  requestAnimationFrame(function(){
    el.style.transition='opacity .58s ease-out';
    el.style.opacity='0';
  });
  clearTimeout(flashBlast._t);
  flashBlast._t=setTimeout(function(){
    el.style.transition='none';
    el.style.opacity='0';
  }, 680);
}

function explodeBeaker(b, reason){
  if(!b || b.broken) return;
  b.broken=true;
  b.breakAt=performance.now();
  b.breakFlash=1;
  b.breakShards=makeBreakShards();
  b.dryHeat=0;
  b.heating=false; b.heatManual=false; b.heatLamp=false;
  resetThermal(b);
  b._phTemp=-999;
  b.vol=0; b.aq={}; b.solids={}; b.precip={}; b.gas={}; b.water=false; b.rev++;
  b.ind={litmus:0,phenol:0,starch:0}; b.solidPos={};
  b.temp=25; b.fizz=0; b.bubbles=[]; b.splashes=[]; b.amp=0;
  b.steam=false; b.crystals=0; b.evapDone=false; b.mirror=false; b.odor='';  b.history=new Set(); b.seen=new Set();
  if(b.card){
    b.card.classList.remove('heating','danger');
    b.card.classList.add('exploded','broken');
  }
  syncHeatBtn(b);
  updateCard(b);
  if(state.selected===b.id) renderInfo();
  updateLampHeating();
  log(b, '⚠ '+reason+'，烧杯 '+b.name+' 炸裂，玻璃碎片散落', '', 'danger');
  toast('烧杯 '+b.name+' 炸裂了！先清洗或更换烧杯');
  flashBlast();
  document.body.classList.add('lab-shake');
  setTimeout(function(){ document.body.classList.remove('lab-shake'); }, 620);
}

function stepBeaker(b, now, dt){
  if(b.broken){
    b.breakFlash=Math.max(0, b.breakFlash-dt*1.9);
    drawBeaker(b, now);
    return;
  }
  const wasTemp=b.temp;
  const wasVol=b.vol;
  const hasSolutes=(sumObj(b.aq)+sumObj(b.solids)+sumObj(b.precip))>0.002;
  if(THERMO){
    const powerW=b.heating?((b.heatManual?1800:0)+(b.heatLamp?900:0)):0;
    const thermal=THERMO.stepThermal({
      tempC:b.temp, volumeMl:b.vol, solutes:b.aq,
      molality:beakerMolality(b), iFactor:beakerIonFactor(b),
      powerW:powerW, ambientC:25, extraHeatJ:b.heatKJ*1000,
      minVolumeMl:hasSolutes?0.4:0
    },dt);
    b.heatKJ=0;
    b.temp=thermal.tempC;
    b.vol=Math.max(0,thermal.volumeMl);
    b.boilPointC=thermal.boilingPointC;
    b.heatEnergy.inJ+=thermal.qInJ||0;
    b.heatEnergy.lossJ+=thermal.qLossJ||0;
    b.heatEnergy.chemJ+=thermal.qChemJ||0;
    b.heatEnergy.vapJ+=thermal.qVapJ||0;
    b.heatEnergy.ventJ+=thermal.qVentJ||0;
    b.heatEnergy.sensibleJ+=thermal.qSensibleJ||0;
    if(thermal.evaporatedMl>0){
      b.evaporatedMl+=thermal.evaporatedMl;
      if(now-(b.lastEvapUI||0)>900){
        b.lastEvapUI=now;
        if(!b.evapDone) log(b,'水达到沸点并开始汽化，液相温度保持在沸点附近','','hi');
      }
    }
    if(b.vol<=0.05){
      b.dryHeat=(b.dryHeat||0)+dt;
      if(b.dryHeat>0.65 && b.temp>=88){
        explodeBeaker(b, '空烧导致玻璃过热');
        return;
      }
    }else{
      b.dryHeat=0;
    }
    if(hasSolutes && b.vol<=0.41){
      b.vol=0.4;
      b.crystals=Math.max(b.crystals,0.72);
      if(!b.evapDone){
        b.evapDone=true;
        log(b, '溶液已接近蒸干，杯底析出晶体', '', 'hi');
        toast('烧杯 '+b.name+' 出现晶体');
        checkTasks();
      }
    }else if(!hasSolutes && b.vol<=0.001 && wasVol>0.001){
      b.vol=0; b.aq={}; b.rev++; b.water=false; b.crystals=0;
      if(!b.evapDone){
        b.evapDone=true;
        log(b, '水已蒸干，烧杯恢复空杯', '', 'sys');
      }
    }else if(b.vol<12 && hasSolutes && b.crystals<0.2){
      b.crystals=0.35;
      log(b, '水分蒸发，溶液浓缩并开始析出晶体', '', 'hi');
      checkTasks();
    }
    if(b.heating && now-(b.lastRx||0)>480){
      b.lastRx=now;
      const ev=new Set();
      react(b, ev);
      checkSpecials(b, ev);
      noteUnmodeledHazard(b);
      if(ev.size){
        logEvents(b, ev);
        ev.forEach(k=>{ b.history.add(k); state.history.add(k); });
        checkTasks();
      }
      updateAppearance(b);
    }
    syncThermalState(b);
  }else{
    // 极简回退：模块缺失时保持旧版演示行为。
    if(b.heating){
      b.temp=Math.min(95, b.temp + dt*10);
    }else if(b.temp>25.01){
      b.temp=Math.max(25, b.temp - dt*1.8);
    }
  }
  b.steam=!!(b.heating && b.vol>0.4 && (b.temp>68 || b.temp>=b.boilPointC-0.1));
  if(Math.abs(b.temp-wasTemp)>0.05 || Math.abs(b.vol-wasVol)>0.06 || b.steam){
    if(now-(b.lastTempUI||0)>260){
      b.lastTempUI=now;
      if(Math.abs(b.vol-wasVol)>0.06) updateAppearance(b);
      updateCard(b);
      if(state.selected===b.id) renderInfo();
    }
  }
  if(Math.abs(b.temp-wasTemp)>0.05 || Math.abs(b.vol-wasVol)>0.06 || b.steam){
    if(now-(b.lastTempUI||0)>260){
      b.lastTempUI=now;
      if(Math.abs(b.vol-wasVol)>0.06) updateAppearance(b);
      updateCard(b);
      if(state.selected===b.id) renderInfo();
    }
  }

  const frac=Math.min(1, b.vol/MAX_VOL);
  const surf=IB-(IB-IT)*frac;
  b.surfY=surf;

  const k=1-Math.exp(-dt*5.5);
  b.vis.color[0]+=(b.vis.targetColor[0]-b.vis.color[0])*k;
  b.vis.color[1]+=(b.vis.targetColor[1]-b.vis.color[1])*k;
  b.vis.color[2]+=(b.vis.targetColor[2]-b.vis.color[2])*k;
  b.vis.alpha+=(b.vis.targetAlpha-b.vis.alpha)*k;

  if(b.fizz>0.04 && b.vol>0){
    b.spawnAcc += b.fizz*dt*6.8;
    while(b.spawnAcc>=1 && b.bubbles.length<140){
      b.spawnAcc-=1;
      b.bubbles.push({
        x: IX+7+Math.random()*(IW-14),
        y: IB-3-Math.random()*Math.min(10, Math.max(2,(IB-surf)*0.55)),
        r: 1.4+Math.random()*2.5,
        v: 24+Math.random()*44,
        ph: Math.random()*6.283
      });
    }
  } else {
    b.spawnAcc=0;
  }

  for(let i=b.bubbles.length-1;i>=0;i--){
    const bu=b.bubbles[i];
    bu.y-=bu.v*dt;
    bu.x+=Math.sin(now*0.004+bu.ph)*0.22;
    if(bu.y<surf+1){
      b.amp=Math.min(2, b.amp+0.05);
      if(b.fizz>0.12){
        bu.y=IB-3-Math.random()*Math.min(9, Math.max(2,(IB-surf)*0.5));
        bu.x=IX+7+Math.random()*(IW-14);
        bu.r=1.4+Math.random()*2.5;
        bu.v=24+Math.random()*44;
      } else {
        b.bubbles.splice(i,1);
      }
    }
  }

  for(let i=b.splashes.length-1;i>=0;i--){
    const s=b.splashes[i];
    s.vy+=260*dt;
    s.x+=s.vx*dt;
    s.y+=s.vy*dt;
    s.life-=dt;
    if(s.life<=0) b.splashes.splice(i,1);
  }

  b.fizz=Math.max(0, b.fizz-dt*0.85);
  b.amp*=Math.exp(-dt*2.6);

  drawBeaker(b, now);
}

let lastTs=0;
function frame(ts){
  if(!lastTs) lastTs=ts;
  const dt=Math.min(0.05, (ts-lastTs)/1000);
  lastTs=ts;
  for(let i=0;i<state.beakers.length;i++) stepBeaker(state.beakers[i], ts, dt);
  stepTubeFlow(dt);
  for(let i=0;i<state.apparatus.length;i++){
    const ap=state.apparatus[i];
    if(ap.kind==='dish') stepDish(ap, dt, ts);
    if(isHeatableApp(ap)) stepApparatus(ap, ts, dt);
  }
  requestAnimationFrame(frame);
}

/* ============================================================
   6. 加样与记录
   ============================================================ */
function nowTime(){
  return new Date().toLocaleTimeString('zh-CN',{hour12:false});
}

function log(b, text, eq, cls, extra){
  const item={
    time:nowTime(), who:b?b.name:null, text:text, eq:eq||'', cls:cls||'',
    redox:(extra&&extra.redox)||null, tag:(extra&&extra.tag)||''
  };
  state.log.push(item);
  if(state.log.length>120) state.log.splice(0, state.log.length-120);
  const live=$('logLive');
  if(live) live.textContent=(b?b.name+'：':'')+text;
  appendLogItem(item);
}

function makeLogItem(item){
  const div=document.createElement('div');
  div.className='log-item'+(item.cls?' '+item.cls:'');
  let html='<span class="t">'+item.time+'</span>';
  if(item.who) html+='<b>'+item.who+'</b> ';
  html+=item.text;
  if(item.tag) html+='<span class="tagx">'+item.tag+'</span>';
  if(item.eq) html+='<span class="eq">'+item.eq+'</span>';
  if(item.redox){
    html+='<span class="rx"><i>氧化</i>'+item.redox.ox+'<i>还原</i>'+item.redox.red+'<em>转移 '+item.redox.e+' e⁻</em></span>';
  }
  div.innerHTML=html;
  return div;
}

function appendLogItem(item){
  const list=$('logList');
  if(!list) return;
  list.appendChild(makeLogItem(item));
  // Keep the rendered window at 80 entries instead of rebuilding it each time.
  while(list.children.length>80) list.removeChild(list.firstChild);
  list.scrollTop=list.scrollHeight;
}

function renderLog(){
  const list=$('logList');
  if(!list) return;
  list.innerHTML='';
  if(!state.log.length){
    const live=$('logLive');
    if(live) live.textContent='';
  }
  const start=Math.max(0, state.log.length-80);
  for(let i=start;i<state.log.length;i++) list.appendChild(makeLogItem(state.log[i]));
  list.scrollTop=list.scrollHeight;
}

function logEvents(b, ev){
  for(const id of ev){
    const t=RX_BY_ID[id];
    if(t){
      if(t.once || (t.cond && t.cond.slow)){
        if(b.seen.has(id)) continue;
        b.seen.add(id);
      }
      log(b, t.phen, t.eqText, t.redox?'rx':'hi', {redox:t.redox, tag:t.tag});
    }else if(EXTRA_EVENTS[id]){
      if(b.seen.has(id)) continue;
      b.seen.add(id);
      const e=EXTRA_EVENTS[id];
      log(b, e.text, e.eq, 'org', {tag:e.tag});
    }
  }
}

function applyHeat(b){
  if(Math.abs(b.heatKJ)>0.0001){
    const qJ=b.heatKJ*1000;
    b.heatKJ=0;
    if(THERMO){
      applyThermalEnergy(b,qJ);
    }else{
      const dT=qJ/(Math.max(30,b.vol)*4.18);
      b.temp=Math.min(96,b.temp+dT);
    }
    syncThermalState(b);
  }
}

function noteUnmodeledHazard(b){
  if(!b) return;
  const aq=b.aq||{}, gas=b.gas||{};
  const acid=(aq['H+']||0)>1e-4;
  const notes=[];
  if(acid && (aq['ClO-']||0)>1e-4) notes.push('次氯酸根与酸同杯，现实可能释放氯气；本版本未建模该反应，不能据此判断安全。');
  if(acid && ((aq['S2-']||0)>1e-4 || (aq['HS-']||0)>1e-4)) notes.push('硫化物与酸同杯，现实可能释放硫化氢；本版本未建模该反应，不能据此判断安全。');
  if(acid && ((aq['SO3']||0)>1e-4 || (aq['HSO3']||0)>1e-4)) notes.push('亚硫酸盐与酸同杯，可能释放二氧化硫；本版本未建模该反应。');
  if(acid && (aq['SCN-']||0)>1e-4) notes.push('硫氰酸盐与强酸同杯，可能产生氢氰酸；本版本未建模该反应。');
  if((aq['NH4+']||0)>1e-4 && (aq['OH-']||0)>1e-3) notes.push('铵盐与碱同杯，可能释放氨气；本版本未建模该反应。');
  if((aq['H2O2']||0)>1e-3 && ((aq['C2H5OH']||0)>1e-3 || (aq['CH3OH']||0)>1e-3)) notes.push('过氧化物与有机物同杯，现实可能发生剧烈氧化；本版本未建模该反应。');
  if((b.solids && ((b.solids['Na']||0)>1e-4 || (b.solids['Li']||0)>1e-4)) && b.water) notes.push('金属钠/锂与水同杯，现实会剧烈反应并放出氢气；本版本不能替代现实安全判断。');
  if((gas['Cl2']||0)>1e-4) notes.push('体系含氯气，有毒，必须通风。');
  if((gas['H2S']||0)>1e-4) notes.push('体系含硫化氢，有毒，必须通风。');
  if((gas['SO2']||0)>1e-4) notes.push('体系含二氧化硫，有刺激性，必须通风。');
  if((gas['NH3']||0)>1e-3) notes.push('体系含氨气，有刺激性，必须通风。');
  if((gas['H2']||0)>1e-3 && b.temp>60) notes.push('体系含氢气且温度较高，存在虚拟点火风险；现实禁止靠近明火。');
  b.hazardNote=notes.join(' ');
  if(notes.length){
    b._hazardNotes=b._hazardNotes||new Set();
    const first=notes[0];
    if(!b._hazardNotes.has(first)){
      b._hazardNotes.add(first);
      toast(first);
    }
  }
}

function addReagentTo(index, reagentId, amountOverride){
  const b=state.beakers[index];
  const r=REAGENT_BY_ID[reagentId];
  if(!b || !r) return;
  if(b.broken){
    toast('烧杯 '+b.name+' 已炸裂，先清洗或更换');
    return;
  }
  const solutionBeforeAll=(THERMO && r.kind!=='liquid' && r.kind!=='gas')?THERMO.solutionEnthalpyJ({solutes:b.aq}):null;

  if(r.kind==='liquid'){
    const dose = amountOverride!=null ? amountOverride : (r.fixed ? r.dose : +(r.dose*state.doseScale).toFixed(1));
    if(b.vol + dose > MAX_VOL){
      toast('烧杯 '+b.name+' 已接近满杯');
      return;
    }
    const mixBefore=THERMO?THERMO.heatOfMixingJ(beakerMixingComposition(b)):0;
    b.vol += dose;
    b.rev++;
    b.crystals=0; b.evapDone=false; b.steam=false;
    if(!r.nowater && r.id!=='ethanol' && r.id!=='ch3cooh' && r.id!=='acetaldehyde' && r.formulaRaw!=='C2H5OH') b.water=true;
    if(r.aq){
      const f=dose/r.dose;
      for(const key in r.aq) incM(b.aq, key, r.aq[key]*f);
      b.rev++;
    }
    if(r.ind){
      for(const key in r.ind) b.ind[key]=(b.ind[key]||0)+r.ind[key];
    }
    if(THERMO){
      const mixAfter=THERMO.heatOfMixingJ(beakerMixingComposition(b));
      const delta=mixAfter-mixBefore;
      if(Math.abs(delta)>1e-6) b.heatKJ-=delta/1000;
    }
    log(b, '加入 '+dose+' mL '+r.name, '', 'add');
    splashBang(b, r.color);
  }else if(r.kind==='gas'){
    const gid = r.gas || r.formulaRaw || r.id;
    if(gid==='Air'){
      addGas(b, 'O2', 0.008);
      addGas(b, 'N2', 0.032);
    }else{
      addGas(b, gid, r.amt || 0.01);
    }
    log(b, '通入 '+r.name, r.formula, 'add');
  }else{
    incM(b.solids, r.solid, r.amt);
    if(!b.solidPos[r.solid]){
      b.solidPos[r.solid]={x:0.30+Math.random()*0.40, rot:(Math.random()-0.5)*0.9};
    }
    log(b, '加入 '+r.name, '', 'add');
  }

  const ev=new Set();
  react(b, ev);
  checkSpecials(b, ev);
  noteUnmodeledHazard(b);
  logEvents(b, ev);
  if(THERMO && solutionBeforeAll!=null && r.kind!=='liquid' && r.kind!=='gas'){
    const onlyDissolve=ev.size>0 && Array.from(ev).every(k=>/dissolve|solution/i.test(k));
    if(ev.size===0 || onlyDissolve){
      const solutionAfter=THERMO.solutionEnthalpyJ({solutes:b.aq});
      const dsol=solutionAfter-solutionBeforeAll;
      if(Math.abs(dsol)>1e-6) b.heatKJ-=dsol/1000;
    }
  }
  applyHeat(b);
  syncThermalState(b);
  updateAppearance(b);

  b.history = b.history || new Set();
  ev.forEach(k=>{ b.history.add(k); state.history.add(k); });

  updateCard(b);
  if(state.selected===index) renderInfo();
  checkTasks();
}

function splashBang(b, colorHex){
  b.amp=1.4;
  const surf=b.surfY || IB;
  const c=hexToRgb(colorHex);
  for(let i=0;i<14;i++){
    b.splashes.push({
      x: IX+6+Math.random()*(IW-12),
      y: surf-1,
      vx: (Math.random()-0.5)*42,
      vy: -26-Math.random()*52,
      life: 0.45+Math.random()*0.35,
      r: 0.9+Math.random()*1.5,
      c: c
    });
  }
}

function hexToRgb(hex){
  const h=hex.replace('#','');
  return [parseInt(h.slice(0,2),16), parseInt(h.slice(2,4),16), parseInt(h.slice(4,6),16)];
}

function emptyBeaker(b){
  const wasBroken=!!b.broken;
  b.vol=0; b.aq={}; b.solids={}; b.precip={}; b.gas={}; b.water=false; b.rev++;
  b.ind={litmus:0,phenol:0,starch:0};
  b.temp=25; resetThermal(b); b._phTemp=-999; b.heating=false; b.heatManual=false; b.heatLamp=false; b.fizz=0; b.bubbles=[]; b.splashes=[]; b.amp=0;
  b.solidPos={}; b.history=new Set(); b.seen=new Set();
  b.mirror=false; b.odor=''; b.lastRx=0;
  b.steam=false; b.crystals=0; b.evapDone=false;
  b.broken=false; b.breakAt=0; b.breakFlash=0; b.breakShards=null; b.dryHeat=0;
  if(b.card) b.card.classList.remove('exploded','broken','danger');
  if(state.pourFrom===b.id) clearPourMode(true);
  b.vis.color=[185,225,240]; b.vis.alpha=0;
  b.vis.targetColor=[185,225,240]; b.vis.targetAlpha=0;
  syncHeatBtn(b);
  log(b, wasBroken?'更换炸裂的烧杯，换上干净烧杯':'倒掉溶液，烧杯已清空', '', 'sys');
  updateCard(b);
  if(state.selected===b.id) renderInfo();
  updateLampHeating();
  checkTasks();
}

function syncHeatBtn(b){
  if(!b.card) return;
  b.card.classList.toggle('heating', !!b.heating);
  const btn=b.card.querySelector('[data-act="heat"]');
  if(!btn) return;
  btn.classList.toggle('on', !!b.heating);
  if(b.broken){
    btn.textContent='更换烧杯';
    return;
  }
  btn.textContent = b.heatManual ? '停止加热' : (b.heatLamp ? '移开酒精灯' : '加热');
}

function toggleHeat(b){
  if(b.broken){
    toast('烧杯 '+b.name+' 已炸裂，先清洗或更换');
    return;
  }
  if(b.heating && !b.heatManual && b.heatLamp){
    state.apparatus.forEach(function(a){ if(a.kind==='lamp') a.lit=false; });
    renderApparatus();
    updateLampHeating();
    b.dryHeat=0;
    log(null, '熄灭酒精灯，停止加热', '', 'sys');
    toast('已熄灭酒精灯');
    return;
  }
  if(!b.heating && b.vol<=0){
    b.heatManual=true;
    b.heating=true;
    b.lastRx=0;
    b.dryHeat=0;
    syncHeatBtn(b);
    updateCard(b);
    if(state.selected===b.id) renderInfo();
    toast('⚠ 空烧警告：烧杯 '+b.name+' 没有液体，继续加热会炸裂');
    return;
  }
  b.heatManual=!b.heatManual;
  b.heating=!!(b.heatManual||b.heatLamp);
  if(b.heating) b.lastRx=0;
  else b.dryHeat=0;
  syncHeatBtn(b);
  updateCard(b);
  if(state.selected===b.id) renderInfo();
  toast(b.heatManual?('烧杯 '+b.name+' 开始加热'):(b.heatLamp?('已停止电热，酒精灯仍在加热'):('烧杯 '+b.name+' 停止加热')));
}

/* 倾倒：选好源烧杯后，点击另一只烧杯，把最多 20 mL 溶液连同溶质一起转移。 */
function refreshPourClasses(){
  const cards=document.querySelectorAll('.beaker-card');
  for(let i=0;i<cards.length;i++){
    const card=cards[i];
    const idx=Number(card.dataset.idx);
    card.classList.toggle('pour-source', state.pourFrom===idx);
    card.classList.toggle('pour-target', state.pourFrom!==null && state.pourFrom!==idx);
    const btn=card.querySelector('[data-act="pour"]');
    if(btn){
      btn.classList.toggle('on', state.pourFrom===idx);
      btn.textContent=state.pourFrom===idx?'取消倾倒':(state.pourFrom!==null?'倒入这里':'倾倒');
    }
  }
}
function clearPourMode(silent){
  if(state.pourFrom===null) return;
  state.pourFrom=null;
  refreshPourClasses();
  if(!silent) toast('已取消倾倒');
}
function setPourMode(i){
  if(state.pourFrom===i){ clearPourMode(); return; }
  if(state.beakers[i] && state.beakers[i].broken){ toast('烧杯 '+state.beakers[i].name+' 已炸裂，不能倾倒'); return; }
  if(state.beakers[i] && state.beakers[i].vol<=0.4){ toast('烧杯 '+state.beakers[i].name+' 里没有可倒的溶液'); return; }
  state.pourFrom=i;
  refreshPourClasses();
  toast('选择目标烧杯：把烧杯 '+state.beakers[i].name+' 的溶液倒进去');
}
function pourBeaker(from,dst){
  const src=state.beakers[from], b=state.beakers[dst];
  if(!src || !b || from===dst){ clearPourMode(true); return; }
  if(src.broken || b.broken){ toast('炸裂的烧杯不能倾倒，先清洗或更换'); clearPourMode(true); return; }
  if(src.vol<=0.4){ toast('烧杯 '+src.name+' 里没有可倒的溶液'); clearPourMode(true); return; }
  const room=Math.max(0,MAX_VOL-b.vol);
  if(room<=0.4){ toast('烧杯 '+b.name+' 已满，倒不进去了'); clearPourMode(true); return; }
  const amount=Math.min(20,src.vol,room);
  if(amount<=0.4){ clearPourMode(true); return; }
  const f=Math.min(1,amount/src.vol);
  const oldSrcVol=src.vol, oldDstVol=b.vol, oldDstTemp=b.temp;

  ['aq','solids','precip'].forEach(function(bucket){
    for(const key in src[bucket]){
      const move=src[bucket][key]*f;
      if(move<=EPS) continue;
      b[bucket][key]=(b[bucket][key]||0)+move;
      src[bucket][key]=Math.max(0,src[bucket][key]-move);
      if(src[bucket][key]<=EPS) delete src[bucket][key];
    }
  });
  b.rev++; src.rev++;
  for(const key in src.solids){
    if(!b.solidPos[key]) b.solidPos[key]=src.solidPos[key]?Object.assign({},src.solidPos[key]):{x:0.30+Math.random()*0.40,rot:(Math.random()-0.5)*0.9};
  }
  for(const key in src.ind){
    const move=(src.ind[key]||0)*f;
    if(move<=EPS) continue;
    b.ind[key]=(b.ind[key]||0)+move;
    src.ind[key]=Math.max(0,src.ind[key]-move);
  }
  if(src.crystals>0.02){
    b.crystals=Math.max(b.crystals,src.crystals*f);
    src.crystals=Math.max(0,src.crystals*(1-f));
  }
  // 气体按转移液体的比例分配，避免倾倒后气体全部留在原烧杯。
  for(const key in src.gas){
    const move=src.gas[key]*f;
    if(move<=EPS) continue;
    b.gas[key]=(b.gas[key]||0)+move;
    src.gas[key]=Math.max(0,src.gas[key]-move);
    if(src.gas[key]<=EPS) delete src.gas[key];
  }
  b.rev++; src.rev++;

  src.vol=Math.max(0,src.vol-amount);
  b.vol=Math.min(MAX_VOL,b.vol+amount);
  b.water=b.water||src.water;
  b.temp=oldDstVol+amount>0.1 ? ((oldDstTemp*oldDstVol)+(src.temp*amount))/(oldDstVol+amount) : src.temp;
  if(src.vol<=0.05){
    src.vol=0; src.aq={}; src.solids={}; src.precip={}; src.gas={}; src.water=false; src.rev++;
    src.ind={litmus:0,phenol:0,starch:0}; src.mirror=false; src.crystals=0; src.steam=false; src.temp=25; src._phTemp=-999; resetThermal(src);
  }

  const ev=new Set();
  react(b, ev);
  checkSpecials(b, ev);
  noteUnmodeledHazard(b);
  logEvents(b, ev);
  applyHeat(b);
  syncThermalState(src); syncThermalState(b);
  ev.forEach(function(k){ b.history.add(k); state.history.add(k); });
  updateAppearance(src);
  updateAppearance(b);
  updateCard(src);
  updateCard(b);
  if(state.selected===from || state.selected===dst) renderInfo();
  log(null, '倾倒：烧杯 '+src.name+' → 烧杯 '+b.name+'，'+amount.toFixed(1)+' mL', '', 'add');
  toast('倾倒入烧杯 '+b.name+' · '+amount.toFixed(1)+' mL');
  clearPourMode(true);
  checkTasks();
  updateLampHeating();
}

/* ============================================================
   7. 任务
   ============================================================ */
function checkTasks(){
  let dirty=false;
  for(let i=0;i<TASKS.length;i++){
    const t=TASKS[i];
    if(state.tasks[t.id]) continue;
    let done=false;
    try { done=t.test(); } catch(e){ done=false; }
    if(done){
      state.tasks[t.id]=true;
      dirty=true;
      log(null, '任务完成：'+t.title, '', 'task');
      toast('任务完成 · '+t.title);
    }
  }
  if(dirty) renderTasks();
}

function renderTasks(){
  const list=$('taskList');
  if(!list) return;
  list.innerHTML='';
  list.setAttribute('role','list');
  let doneCount=0;
  for(let i=0;i<TASKS.length;i++){
    const t=TASKS[i];
    const done=!!state.tasks[t.id];
    if(done) doneCount++;
    const div=document.createElement('div');
    div.className='task'+(done?' done':'');
    div.setAttribute('role','listitem');
    div.title=t.desc;
    div.innerHTML =
      '<span class="idx">'+t.no+'</span>'+
      '<div class="tbody"><div class="tt">'+t.title+'</div><div class="td">'+t.desc+'</div></div>'+
      '<span class="st">'+(done?'已完成':'待完成')+'</span>';
    list.appendChild(div);
  }
  const live=$('taskLive');
  if(live){
    const msg='实验任务已完成 '+doneCount+' / '+TASKS.length;
    if(live.dataset.count!==String(doneCount)){
      live.textContent=msg;
      live.dataset.count=String(doneCount);
    }
  }
}

function templateReset(){
  state.apparatus=[];
  state.apparatusRev++;
  state.selected=0;
  state.selectedApp=null;
  state.active=null;
  state.activeEquip=null;
  state.pourFrom=null;
  state.tubeDrag=null;
  state.doseScale=1;
  for(const k in state.tasks) state.tasks[k]=false;
  state.history=new Set();
  state.gasFlowSeen=false;
  state.usedDropper=false;
  state.log=[];
  const cleanLogFrom=state.log.length;
  state.beakers.forEach(function(b){ emptyBeaker(b); });
  state.log.splice(cleanLogFrom);
  resetBeakerLayout();
  renderLog();
  renderApparatus();
  updateLampHeating();
  renderInfo();
  renderTasks();
  syncDoseButtons();
  resetShelfFilters(true);
  syncBeakerSelectionUI();
}

function renderTemplateGrid(){
  const grid=$('templateGrid');
  if(!grid) return;
  const cats=$('templateCats');
  if(cats){
    cats.innerHTML='';
    TEMPLATE_CATS.forEach(function(cat){
      const chip=document.createElement('button');
      chip.type='button';
      chip.className='template-cat'+(state.templateCat===cat?' on':'');
      chip.textContent=cat;
      chip.setAttribute('aria-pressed',state.templateCat===cat?'true':'false');
      chip.addEventListener('click',function(){
        state.templateCat=cat;
        renderTemplateGrid();
      });
      cats.appendChild(chip);
    });
  }
  const q=(state.templateQ||'').trim().toLowerCase();
  const list=TEMPLATES.filter(function(t){
    if(state.templateCat!=='全部' && t.cat!==state.templateCat) return false;
    if(!q) return true;
    return (t.name+' '+t.en+' '+t.desc+' '+t.cat+' '+(t.book||'')+' '+(t.tip||'')).toLowerCase().indexOf(q)>=0;
  });
  grid.innerHTML='';
  list.forEach(function(t){
    const el=document.createElement('button');
    el.type='button';
    el.className='template-item';
    el.innerHTML='<span class="template-no">'+(t.no<10?'0':'')+t.no+' · '+t.cat+'</span>'+
      '<span class="template-en">'+t.en+'</span>'+
      '<strong>'+t.name+'</strong><span class="template-desc">'+t.desc+'</span>'+
      '<span class="template-book">'+t.book+'</span>'+
      '<span class="template-go">载入实验 →</span>';
    el.setAttribute('aria-label','载入实验：'+t.name);
    el.addEventListener('click', function(){ applyTemplate(t.id); });
    grid.appendChild(el);
  });
  const count=$('templateCount');
  if(count) count.textContent='共 '+list.length+' / '+TEMPLATES.length+' 个预设';
  const empty=$('templateEmpty');
  if(empty) empty.hidden=list.length>0;
}

function bindTemplateTools(){
  const input=$('templateSearch');
  if(input && input.dataset.bound!=='1'){
    input.dataset.bound='1';
    input.addEventListener('input',function(){
      state.templateQ=input.value||'';
      renderTemplateGrid();
    });
  }
}

let modalReturnFocus=null;

function dialogFocusables(wrap){
  if(!wrap) return [];
  return Array.prototype.filter.call(
    wrap.querySelectorAll('button,[href],input,select,textarea,[tabindex]:not([tabindex="-1"])'),
    function(el){ return !el.disabled && el.getClientRects().length > 0; }
  );
}

function setModalBackgroundInert(on){
  const app=$('app');
  const nav=document.querySelector('.mobile-nav');
  [app,nav].forEach(function(el){
    if(!el) return;
    if(on) el.setAttribute('inert','');
    else el.removeAttribute('inert');
  });
}

function openDialog(wrap, displayClass){
  if(!wrap) return;
  const wasOpen=wrap.classList.contains(displayClass);
  if(!wasOpen) modalReturnFocus=document.activeElement;
  wrap.classList.add(displayClass);
  wrap.setAttribute('aria-hidden','false');
  document.body.classList.add('modal-open');
  setModalBackgroundInert(true);
  const card=wrap.querySelector('.help-card,.template-card')||wrap;
  requestAnimationFrame(function(){
    if(card && typeof card.focus==='function') card.focus({preventScroll:true});
  });
}

function closeDialog(wrap, displayClass){
  if(!wrap) return;
  wrap.classList.remove(displayClass);
  wrap.setAttribute('aria-hidden','true');
  const anyOpen=document.querySelector('#help.open,#templates.on,#report.on,#about.open');
  if(!anyOpen){
    document.body.classList.remove('modal-open');
    setModalBackgroundInert(false);
    if(modalReturnFocus && typeof modalReturnFocus.focus==='function'){
      modalReturnFocus.focus({preventScroll:true});
    }
    modalReturnFocus=null;
  }
}

function openHelp(){ openDialog($('help'),'open'); }
const FIRST_RUN_KEY='vcl-first-run-v1';
function firstRunGate(){
  const gate=$('firstRunGate');
  return gate && !gate.hidden ? gate : null;
}
function closeHelp(){
  if(firstRunGate()){
    toast('请先选择年龄并确认安全提示');
    return;
  }
  closeDialog($('help'),'open');
}
function openAbout(){ openDialog($('about'),'open'); }
function closeAbout(){ closeDialog($('about'),'open'); }
function initFirstRun(){
  const gate=$('firstRunGate');
  if(!gate) return;
  let done=false;
  try{ done=localStorage.getItem(FIRST_RUN_KEY)==='1'; }catch(e){}
  if(done){ gate.hidden=true; return; }
  gate.hidden=false;
  const accept=$('firstRunAccept');
  const radios=Array.prototype.slice.call(document.querySelectorAll('input[name="ageGate"]'));
  function refresh(){
    const checked=radios.some(function(r){ return r.checked; });
    if(accept){
      accept.disabled=!checked;
      accept.textContent=checked?'我已知晓，开始实验':'请先选择年龄';
    }
  }
  radios.forEach(function(r){ r.addEventListener('change',refresh); });
  if(accept){
    accept.addEventListener('click',function(){
      if(accept.disabled) return;
      try{ localStorage.setItem(FIRST_RUN_KEY,'1'); }catch(e){}
      gate.hidden=true;
      toast('已记录本次确认；可以开始实验');
      setTimeout(closeHelp,180);
    });
  }
  refresh();
  openHelp();
}

function closeOpenDialog(){
  const open=document.querySelector('#about.open,#help.open,#templates.on,#report.on');
  if(!open) return;
  if(open.id==='help') closeHelp();
  else if(open.id==='templates') closeTemplates();
  else if(open.id==='report') closeReport();
  else if(open.id==='about') closeAbout();
}

function openTemplates(){
  const wrap=$('templates');
  if(!wrap) return;
  bindTemplateTools();
  const input=$('templateSearch');
  if(input) input.value=state.templateQ||'';
  renderTemplateGrid();
  openDialog(wrap,'on');
}

function closeTemplates(){
  closeDialog($('templates'),'on');
}

function applyTemplate(id){
  const t=TEMPLATES.find(function(x){ return x.id===id; });
  if(!t) return;
  closeTemplates();
  state.templateApplying=true;
  try{
    templateReset();
    state.doseScale=1;
    t.setup();
  }finally{
    state.templateApplying=false;
  }
  renderApparatus();
  renderInfo();
  renderTasks();
  updateDeskStatus();
  log(null,'实验模板：'+t.name+' · '+t.book+' · '+t.desc,'','task');
  toast('模板已就绪 · '+(t.tip||'观察实验现象'));
}

/* ---------- 实验报告：任务、方程式与操作记录 ---------- */
function reportReactionIds(){
  const ids=new Set();
  state.history.forEach(function(id){ ids.add(id); });
  state.beakers.forEach(function(b){ b.history.forEach(function(id){ ids.add(id); }); });
  return Array.from(ids);
}
function reportEquations(){
  const out=[];
  reportReactionIds().forEach(function(id){
    const t=RX_BY_ID[id];
    if(t && t.eqText) out.push({id:id, eq:t.eqText, tag:t.tag||'反应', phen:t.phen||''});
    else if(EXTRA_EVENTS[id]) out.push({id:id, eq:EXTRA_EVENTS[id].eq, tag:EXTRA_EVENTS[id].tag||'现象', phen:EXTRA_EVENTS[id].text||''});
  });
  return out;
}
function reportData(){
  const all=reportEquations();
  const done=TASKS.filter(function(t){ return !!state.tasks[t.id]; });
  const beakers=state.beakers.map(function(b){
    return {
      name:b.name, vol:b.vol, ph:pHof(b), temp:b.temp,
      state:b.broken?'已炸裂':(b.vol>0?(b.heating?'加热中':'有溶液'):'空烧杯'),
      gas:Object.keys(b.gas||{}).filter(function(k){ return b.gas[k]>1e-4; }).map(function(k){ return gasLabel(k); })
    };
  });
  const logs=state.log.slice(-28).map(function(l){
    return {time:l.time||'', who:l.who||'', text:l.text||''};
  });
  return {all:all, done:done, beakers:beakers, logs:logs, now:new Date().toLocaleString('zh-CN')};
}
function escHtml(s){
  return String(s==null?'':s).replace(/[&<>"']/g,function(c){
    return ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c];
  });
}
function buildReport(){
  const body=$('reportBody');
  if(!body) return;
  const d=reportData();
  let html='<div class="report-meta">虚拟化学实验室 · 生成于 '+escHtml(d.now)+'</div>';
  html+='<h4>实验任务</h4>';
  html+='<div class="report-taskline">'+(d.done.length?d.done.map(function(t){
    return '<span class="report-pill done">✓ '+escHtml(t.title)+'</span>';
  }).join(''):'<span class="report-muted">还没有任务完成，先做一组反应吧。</span>')+'</div>';
  html+='<h4>反应方程式</h4>';
  if(d.all.length){
    html+='<div class="report-eqs">'+d.all.map(function(x){
      return '<div class="report-eq"><div class="report-eq-tag">'+escHtml(x.tag)+'</div><div class="report-eq-text">'+escHtml(x.eq)+'</div>'+
        (x.phen?'<div class="report-eq-phen">'+escHtml(x.phen)+'</div>':'')+'</div>';
    }).join('')+'</div>';
  }else{
    html+='<p class="report-muted">还没有发生反应；加入试剂后会在这里汇总配平方程式。</p>';
  }
  html+='<h4>体系数据</h4><div class="report-beakers">'+d.beakers.map(function(b){
    return '<div class="report-beaker"><b>烧杯 '+escHtml(b.name)+'</b><span>'+b.vol.toFixed(0)+' mL · pH '+b.ph.toFixed(2)+' · '+b.temp.toFixed(0)+' °C</span><em>'+escHtml(b.state)+(b.gas.length?' · 气体 '+escHtml(b.gas.join('、')):'')+'</em></div>';
  }).join('')+'</div>';
  html+='<h4>实验记录</h4>';
  if(d.logs.length){
    html+='<div class="report-logs">'+d.logs.map(function(l){
      return '<div class="report-log"><span>'+escHtml(l.time)+'</span>'+escHtml(l.text)+'</div>';
    }).join('')+'</div>';
  }else{
    html+='<p class="report-muted">暂无操作记录。</p>';
  }
  body.innerHTML=html;
}
function reportText(){
  const d=reportData();
  const lines=[];
  lines.push('# 虚拟化学实验室 · 实验报告');
  lines.push('');
  lines.push('生成时间：'+d.now);
  lines.push('');
  lines.push('## 实验任务');
  if(d.done.length) d.done.forEach(function(t){ lines.push('- [x] '+t.title); });
  else lines.push('- 暂无完成任务');
  lines.push('');
  lines.push('## 反应方程式');
  if(d.all.length) d.all.forEach(function(x){ lines.push('- '+x.eq+(x.phen?'（'+x.phen+'）':'')); });
  else lines.push('- 暂无反应');
  lines.push('');
  lines.push('## 体系数据');
  d.beakers.forEach(function(b){
    lines.push('- 烧杯 '+b.name+'：'+b.vol.toFixed(0)+' mL，pH '+b.ph.toFixed(2)+'，'+b.temp.toFixed(0)+' °C，'+b.state+(b.gas.length?'，气体 '+b.gas.join('、'):''));
  });
  lines.push('');
  lines.push('## 实验记录');
  if(d.logs.length) d.logs.forEach(function(l){ lines.push('- '+(l.time?('['+l.time+'] '):'')+l.text); });
  else lines.push('- 暂无操作记录');
  return lines.join('\n');
}
function openReport(){
  buildReport();
  const wrap=$('report');
  if(!wrap) return;
  openDialog(wrap,'on');
}
function closeReport(){
  closeDialog($('report'),'on');
}
function exportReport(){
  const text=reportText();
  const blob=new Blob([text],{type:'text/markdown;charset=utf-8'});
  const a=document.createElement('a');
  a.href=URL.createObjectURL(blob);
  a.download='虚拟化学实验室-实验报告.md';
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(function(){ URL.revokeObjectURL(a.href); },1200);
  toast('实验报告已导出');
}

/* ============================================================
   8. UI 构建
   ============================================================ */
function buildShelf(){
  const tab=state.shelfTab==='equip'?'equip':'reagent';
  const catBox=$('shelfCats');
  if(catBox){
    catBox.innerHTML='';
    const cats=tab==='reagent'?CATS:EQUIP_CATS;
    cats.forEach(function(c){
      const btn=document.createElement('button');
      btn.type='button';
      const on=tab==='reagent'?state.shelfCat===c:state.equipCat===c;
      btn.className='cat'+(on?' on':'');
      btn.setAttribute('aria-pressed',on?'true':'false');
      let n;
      if(tab==='reagent'){
        if(c==='全部') n=REAGENT_STATS.all;
        else if(c==='液体') n=REAGENT_STATS.liquid;
        else if(c==='固体') n=REAGENT_STATS.solid;
        else if(c==='气体') n=REAGENT_STATS.gas;
        else n=REAGENT_STATS[c]||0;
      }else{
        n=c==='全部'?EQUIPMENT.length:(EQUIP_STATS[c]||0);
      }
      btn.textContent=c+'·'+n;
      btn.addEventListener('click', function(){
        if(tab==='reagent') state.shelfCat=c;
        else state.equipCat=c;
        buildShelf();
      });
      catBox.appendChild(btn);
    });
  }
  const search=$('shelfSearch');
  if(search){
    search.placeholder=tab==='reagent'?'搜索试剂 / 分子式':'搜索器材 / 规格';
    search.setAttribute('aria-label', tab==='reagent'?'搜索试剂':'搜索器材');
    if(!search.dataset.bound){
      search.dataset.bound='1';
      search.addEventListener('input', function(){
        if(state.shelfTab==='reagent'){
          state.shelfQ=search.value;
          queueReagentRender();
        }else{
          state.equipQ=search.value;
          queueEquipRender();
        }
      });
    }
    search.value=tab==='reagent'?state.shelfQ:state.equipQ;
  }
  if(tab==='reagent') renderReagentList();
  else renderEquipList();
}

let shelfRenderQueued=false;
function queueReagentRender(){
  if(shelfRenderQueued) return;
  shelfRenderQueued=true;
  requestAnimationFrame(function(){
    shelfRenderQueued=false;
    renderReagentList();
  });
}
let equipRenderQueued=false;
function queueEquipRender(){
  if(equipRenderQueued) return;
  equipRenderQueued=true;
  requestAnimationFrame(function(){
    equipRenderQueued=false;
    renderEquipList();
  });
}

const REAGENT_CARD = new Map();
let reagentEmpty = null;
let reagentMore = null;
const SHELF_PAGE = 120;
let shelfFilterKey = null;

/* 卡片按需创建：仅当试剂进入当前可见窗口时才生成 DOM 并缓存。
   试剂总数已达数百项，预先创建全部卡片会造成首屏卡顿。 */
function getReagentCard(r){
  let el=REAGENT_CARD.get(r.id);
  if(el) return el;
  el=document.createElement('div');
  el.className='reagent';
  el.draggable=true;
  el.dataset.id=r.id;
  el.tabIndex=0;
  el.setAttribute('role','button');
  el.setAttribute('aria-label',r.name+' '+r.formula+'，按回车选中');
  el.setAttribute('aria-pressed','false');
  el.title=r.name+' · '+r.formula+' · '+r.cat;
  el.innerHTML =
    '<i class="tp" style="background:'+(TYPE_COLOR[r.cat]||'#8fa3c0')+'"></i>'+
    '<div class="bottle" style="--c:'+r.color+'">'+
      '<span class="cap"></span><span class="neck"></span>'+
      '<span class="body"><span class="fill"></span><span class="shine"></span></span>'+
    '</div>'+
    '<span class="nm">'+r.name+'</span>'+
    '<span class="fm">'+r.formula+'</span>';
  REAGENT_CARD.set(r.id, el);
  return el;
}

function ensureReagentCards(list){
  if(list.dataset.shelfBound==='1') return;
  list.dataset.shelfBound='1';
  reagentEmpty=document.createElement('div');
  reagentEmpty.className='shelf-empty';
  reagentEmpty.setAttribute('role','status');
  reagentEmpty.setAttribute('aria-live','polite');
  reagentEmpty.textContent='没有匹配的试剂';
  reagentEmpty.style.display='none';
  reagentMore=document.createElement('button');
  reagentMore.type='button';
  reagentMore.className='shelf-more';
  reagentMore.textContent='显示更多试剂';
  reagentMore.hidden=true;
  // Cards stay in a detached pool between renders; only the filtered window
  // is attached to the grid, so typing never lays out the whole catalog.
  list.addEventListener('dragstart', function(e){
    const el=e.target.closest('.reagent');
    if(!el) return;
    e.dataTransfer.setData('text/plain', el.dataset.id);
    e.dataTransfer.effectAllowed='copy';
    el.classList.add('dragging');
  });
  list.addEventListener('dragend', function(e){
    const el=e.target.closest('.reagent');
    if(el) el.classList.remove('dragging');
  });
  list.addEventListener('click', function(e){
    const more=e.target.closest('.shelf-more');
    if(more){
      state.shelfLimit=(state.shelfLimit||SHELF_PAGE)+SHELF_PAGE;
      renderReagentList();
      return;
    }
    const el=e.target.closest('.reagent');
    if(el) selectReagent(el.dataset.id, el);
  });
  list.addEventListener('keydown', function(e){
    if(e.key!=='Enter' && e.key!==' ' && e.key!=='Spacebar') return;
    const el=e.target.closest('.reagent');
    if(!el) return;
    e.preventDefault();
    selectReagent(el.dataset.id, el);
  });
}

function renderReagentList(){
  const list=$('reagentList');
  if(!list) return;
  ensureReagentCards(list);
  const q=state.shelfQ.trim().toLowerCase();
  const cat=state.shelfCat;
  const isKind=cat==='液体' || cat==='固体' || cat==='气体';
  const filterKey=cat+'\n'+q;
  if(filterKey!==shelfFilterKey){
    shelfFilterKey=filterKey;
    state.shelfLimit=SHELF_PAGE;
  }
  const matched=[];
  for(let i=0;i<REAGENTS.length;i++){
    const r=REAGENTS[i];
    let match=true;
    if(cat!=='全部'){
      if(isKind) match=r.kind===CAT_KIND[cat];
      else match=r.cat===cat;
    }
    if(match && q) match=REAGENT_SEARCH[r.id].indexOf(q)>=0;
    if(match) matched.push(r);
  }
  let limit=Math.min(matched.length, state.shelfLimit||SHELF_PAGE);
  if(state.active){
    let activeIndex=-1;
    for(let i=0;i<matched.length;i++){ if(matched[i].id===state.active){ activeIndex=i; break; } }
    if(activeIndex<0){
      const activeEl=REAGENT_CARD.get(state.active);
      if(activeEl){
        activeEl.classList.remove('selected');
        activeEl.setAttribute('aria-pressed','false');
      }
      state.active=null;
    }else if(activeIndex>=limit){
      // 已选试剂位于折叠区时自动展开到它，避免选中态被隐藏。
      limit=activeIndex+1;
      state.shelfLimit=limit;
    }
  }
  const frag=document.createDocumentFragment();
  for(let i=0;i<limit;i++){
    const r=matched[i];
    const el=getReagentCard(r);
    const selected=r.id===state.active;
    if(selected!==el.classList.contains('selected')){
      el.classList.toggle('selected', selected);
      el.setAttribute('aria-pressed', selected?'true':'false');
    }
    frag.appendChild(el);
  }
  const remaining=matched.length-limit;
  if(reagentMore){
    if(remaining>0){
      reagentMore.hidden=false;
      reagentMore.textContent='显示更多（还有 '+remaining+' 种）';
      frag.appendChild(reagentMore);
    }else{
      reagentMore.hidden=true;
    }
  }
  frag.appendChild(reagentEmpty);
  list.replaceChildren(frag);
  if(reagentEmpty) reagentEmpty.style.display=matched.length?'none':'';
}

function clearReagentSelection(){
  if(REAGENT_CARD.size){
    for(const el of REAGENT_CARD.values()){
      if(el.classList.contains('selected')){
        el.classList.remove('selected');
        el.setAttribute('aria-pressed','false');
      }
    }
    return;
  }
  const nodes=document.querySelectorAll('.reagent');
  for(let i=0;i<nodes.length;i++){
    nodes[i].classList.remove('selected');
    nodes[i].setAttribute('aria-pressed','false');
  }
}

function selectReagent(id, el){
  const cancel=state.active===id && el && el.classList.contains('selected');
  state.activeEquip=null;
  if(cancel){
    state.active=null;
    clearReagentSelection();
    clearEquipSelection();
    toast('已取消试剂选择');
    return;
  }
  state.active=id;
  if(REAGENT_CARD.size){
    for(const card of REAGENT_CARD.values()){
      const on=card===el;
      if(on!==card.classList.contains('selected')){
        card.classList.toggle('selected', on);
        card.setAttribute('aria-pressed', on?'true':'false');
      }
    }
  }else{
    const nodes=document.querySelectorAll('.reagent');
    for(let i=0;i<nodes.length;i++){
      nodes[i].classList.remove('selected');
      nodes[i].setAttribute('aria-pressed', nodes[i]===el ? 'true' : 'false');
    }
  }
  if(EQUIP_CARD.size){
    for(const card of EQUIP_CARD.values()){
      if(card.classList.contains('selected')){
        card.classList.remove('selected');
        card.setAttribute('aria-pressed','false');
      }
    }
  }else{
    const eqs=document.querySelectorAll('.equip');
    for(let i=0;i<eqs.length;i++){
      eqs[i].classList.remove('selected');
      eqs[i].setAttribute('aria-pressed','false');
    }
  }
  if(el) el.classList.add('selected');
  const r=REAGENT_BY_ID[id];
  if(r) toast('已选中「'+r.name+'」，点击烧杯加入');
}

/* ============================================================
   8.5 桌面器材
   ============================================================ */
function resetShelfFilters(switchToReagent){
  state.shelfQ=''; state.shelfCat='全部';
  state.equipQ=''; state.equipCat='全部';
  state.active=null; state.activeEquip=null;
  if(switchToReagent) state.shelfTab='reagent';
  const search=$('shelfSearch');
  if(search) search.value='';
  setShelfTab(state.shelfTab);
}

function clearActiveSelection(){
  if(!state.active && !state.activeEquip) return;
  state.active=null;
  state.activeEquip=null;
  clearShelfSelection();
  toast('已取消选择');
}

function setShelfTab(tab){
  state.shelfTab=tab;
  const tabs=document.querySelectorAll('.stab');
  for(let i=0;i<tabs.length;i++){
    const on=tabs[i].dataset.tab===tab;
    tabs[i].classList.toggle('on', on);
    tabs[i].setAttribute('aria-pressed', on?'true':'false');
  }
  const tools=$('shelfTools');
  const reagents=$('reagentList');
  const equips=$('equipList');
  const en=$('shelfEn');
  if(tools) tools.style.display='flex';
  if(reagents) reagents.style.display=tab==='reagent'?'grid':'none';
  if(equips) equips.style.display=tab==='equip'?'grid':'none';
  if(en) en.textContent=tab==='reagent'?'REAGENTS':'EQUIPMENT';
  buildShelf();
  if(tab==='reagent'){
    state.activeEquip=null;
    clearEquipSelection();
  }else{
    state.active=null;
    clearReagentSelection();
  }
}

function buildEquipList(){
  renderEquipList();
}

const EQUIP_CARD = new Map();
let equipEmpty = null;
function ensureEquipCards(list){
  if(EQUIP_CARD.size===EQUIPMENT.length) return;
  EQUIP_CARD.clear();
  list.textContent='';
  const tip=document.createElement('div');
  tip.className='equip-tip';
  tip.textContent='拖到桌面，或选中后点击桌面放置';
  list.appendChild(tip);
  const frag=document.createDocumentFragment();
  for(let i=0;i<EQUIPMENT.length;i++){
    const e=EQUIPMENT[i];
    const el=document.createElement('div');
    el.className='equip';
    el.draggable=true;
    el.dataset.eid=e.id;
    el.tabIndex=0;
    el.setAttribute('role','button');
    el.setAttribute('aria-label',e.name+' '+e.spec+'，按回车选中');
    el.setAttribute('aria-pressed','false');
    el.title=e.name+' · '+e.spec+' · '+e.desc;
    el.innerHTML =
      '<div class="equip-ic">'+(EQUIP_ICONS[e.id]||'')+'</div>'+
      '<div class="equip-nm">'+e.name+'</div>'+
      '<div class="equip-en">'+e.en+'</div>'+
      '<div class="equip-spec">'+e.spec+'</div>';
    EQUIP_CARD.set(e.id, el);
    frag.appendChild(el);
  }
  equipEmpty=document.createElement('div');
  equipEmpty.className='shelf-empty';
  equipEmpty.setAttribute('role','status');
  equipEmpty.setAttribute('aria-live','polite');
  equipEmpty.textContent='没有匹配的器材';
  equipEmpty.style.display='none';
  frag.appendChild(equipEmpty);
  list.appendChild(frag);
  list.addEventListener('dragstart', function(ev){
    const el=ev.target.closest('.equip');
    if(!el) return;
    ev.dataTransfer.setData('text/plain', 'equip:'+el.dataset.eid);
    ev.dataTransfer.effectAllowed='copy';
    el.classList.add('dragging');
  });
  list.addEventListener('dragend', function(ev){
    const el=ev.target.closest('.equip');
    if(el) el.classList.remove('dragging');
  });
  list.addEventListener('click', function(ev){
    const el=ev.target.closest('.equip');
    if(el) selectEquipment(el.dataset.eid, el);
  });
  list.addEventListener('keydown', function(ev){
    if(ev.key!=='Enter' && ev.key!==' ' && ev.key!=='Spacebar') return;
    const el=ev.target.closest('.equip');
    if(!el) return;
    ev.preventDefault();
    selectEquipment(el.dataset.eid, el);
  });
}

function clearEquipSelection(){
  if(EQUIP_CARD.size){
    for(const el of EQUIP_CARD.values()){
      if(el.classList.contains('selected')){
        el.classList.remove('selected');
        el.setAttribute('aria-pressed','false');
      }
    }
    return;
  }
  const eqs=document.querySelectorAll('.equip');
  for(let i=0;i<eqs.length;i++){
    eqs[i].classList.remove('selected');
    eqs[i].setAttribute('aria-pressed','false');
  }
}

function renderEquipList(){
  const list=$('equipList');
  if(!list) return;
  ensureEquipCards(list);
  const q=state.equipQ.trim().toLowerCase();
  const cat=state.equipCat;
  let visible=0;
  let activeVisible=false;
  for(let i=0;i<EQUIPMENT.length;i++){
    const e=EQUIPMENT[i];
    const el=EQUIP_CARD.get(e.id);
    if(!el) continue;
    const match=(cat==='全部' || e.cat===cat) && (!q || EQUIP_SEARCH[e.id].indexOf(q)>=0);
    el.style.display=match?'':'none';
    const selected=match && e.id===state.activeEquip;
    if(selected!==el.classList.contains('selected')){
      el.classList.toggle('selected', selected);
      el.setAttribute('aria-pressed', selected?'true':'false');
    }
    if(match){
      visible++;
      if(e.id===state.activeEquip) activeVisible=true;
    }
  }
  if(state.activeEquip && !activeVisible) state.activeEquip=null;
  if(equipEmpty) equipEmpty.style.display=visible?'none':'';
}

function selectEquipment(id, el){
  state.activeEquip = state.activeEquip===id ? null : id;
  state.active=null;
  clearReagentSelection();
  if(EQUIP_CARD.size){
    for(const card of EQUIP_CARD.values()){
      const on=card===el && !!state.activeEquip;
      if(on!==card.classList.contains('selected')){
        card.classList.toggle('selected', on);
        card.setAttribute('aria-pressed', on?'true':'false');
      }
    }
  }else{
    const eqs=document.querySelectorAll('.equip');
    for(let i=0;i<eqs.length;i++){
      eqs[i].classList.remove('selected');
      eqs[i].setAttribute('aria-pressed', eqs[i]===el && !!state.activeEquip ? 'true' : 'false');
    }
  }
  const def=EQUIP_BY_ID[id];
  if(state.activeEquip && def) toast('已选中「'+def.name+'」，点击桌面放置');
}

function makeApp(kind,x,y,extra){
  const def=EQUIP_BY_ID[kind];
  if(!def) return null;
  return Object.assign({
    uid:'ap'+(++state.appSeq), kind:kind,
    x:Math.max(4,Math.min(96,x||50)), y:Math.max(8,Math.min(94,y||80)),
    lit:false, lid:false, water:false, vol:0, sample:null, gas:null, reading:'', hot:false, residue:false, steam:false, lastDishUI:0,
    temp:25, heatManual:false, heatLamp:false, heating:false, boiling:false, lastHeatUI:0, sealed:false,
    flowing:false, gasLogFor:null,
    parentUid:null, assemblyRule:'', tubeA:null, tubeB:null, freeA:null, freeB:null
  }, extra||{});
}

function defaultApparatus(){
  // 初始桌面保留少量不同类别的器材：不再只有三只同类烧杯，也不会堆满桌面。
  return [
    makeApp('lamp', 14, 76),
    makeApp('stand', 80, 68),
    makeApp('tube', 38, 70)
  ];
}

function appOrdinal(a){
  if(!a) return 0;
  const same=state.apparatus.filter(function(x){ return x.kind===a.kind; });
  return same.length>1?(same.indexOf(a)+1):0;
}

function appDisplayName(a){
  const def=EQUIP_BY_ID[a&&a.kind];
  if(!def) return '器材';
  const n=appOrdinal(a);
  return def.name+(n?(' '+n):'');
}

function resetApparatus(){
  state.apparatus=defaultApparatus();
  state.apparatusRev++;
  state.selectedApp=null;
  state.activeEquip=null;
  renderApparatus();
  updateLampHeating();
}

function appColor(c){
  if(!c) return 'rgba(140,200,220,.35)';
  return 'rgb('+Math.round(c[0])+','+Math.round(c[1])+','+Math.round(c[2])+')';
}
const GAS_COLORS={
  'Cl2':[196,218,108], 'Br2':[204,116,56], 'I2':[166,110,54],
  'SO2':[220,225,206], 'NH3':[194,220,225], 'CO2':[190,215,236],
  'O2':[176,214,246], 'H2':[206,224,240],
  'CO':[206,224,240], 'H2S':[224,224,194], 'HCl':[214,226,230],
  'NO':[210,220,232], 'NO2':[196,118,72], 'CH4':[208,226,236],
  'C2H4':[204,222,238], 'F2':[216,230,166], 'He':[206,224,240],
  'Ne':[212,226,242], 'Ar':[206,224,240], 'N2':[202,224,242]
};
function gasLabel(id){ return (SPECIES[id]&&SPECIES[id].f)||id; }
function gasColor(id){ const c=GAS_COLORS[id]; return c?('rgb('+c[0]+','+c[1]+','+c[2]+')'):'rgba(196,226,246,.45)'; }

function appByUid(uid){
  return state.apparatus.find(function(a){ return a.uid===uid; }) || null;
}
function appChildren(uid){
  return state.apparatus.filter(function(a){ return a.parentUid===uid; });
}
function appDescendants(a){
  const out=[];
  const walk=function(node){
    appChildren(node.uid).forEach(function(child){
      if(out.indexOf(child)>=0) return;
      out.push(child); walk(child);
    });
  };
  walk(a);
  return out;
}
function appRoot(a){
  let node=a, guard=0;
  while(node && node.parentUid && guard++<20){
    const p=appByUid(node.parentUid);
    if(!p) break;
    node=p;
  }
  return node || a;
}
function appDepth(a){
  let d=0, node=a, guard=0;
  while(node && node.parentUid && guard++<20){ d++; node=appByUid(node.parentUid); }
  return d;
}
function appGroupTitle(a){
  const kinds=new Set();
  const root=appRoot(a);
  [root].concat(appDescendants(root)).forEach(function(x){ kinds.add(x.kind); });
  if(kinds.has('tripod') || kinds.has('gauze') || kinds.has('lamp') || kinds.has('dish') || kinds.has('crucible') || kinds.has('spoon')) return '加热台';
  if(kinds.has('stopper')) return '密封装置';
  if(kinds.has('gasjar') || kinds.has('trough') || kinds.has('delivery')) return '集气装置';
  if(kinds.has('rack')) return '试管架';
  if(kinds.has('stand')) return '铁架台';
  return '实验装置';
}
function beakerUid(b){
  return 'beaker-'+(b && b.id!==undefined ? b.id : 0);
}
function beakerByUid(uid){
  if(!uid || uid.indexOf('beaker-')!==0) return null;
  const id=parseInt(uid.slice(7),10);
  return state.beakers.find(function(b){ return b.id===id; }) || null;
}
function beakerMouth(b){
  const desk=$('desk');
  if(!desk || !b || !b.card) return {x:b?b.deskX:50, y:b?b.deskY:50};
  const dr=desk.getBoundingClientRect();
  const cr=b.card.getBoundingClientRect();
  if(!dr.width || !dr.height) return {x:b.deskX, y:b.deskY};
  const c=b.canvas ? b.canvas.getBoundingClientRect() : cr;
  return {
    x:(c.left+c.width/2-dr.left)/dr.width*100,
    y:(c.top+Math.max(8,Math.min(22,c.height*.10))-dr.top)/dr.height*100
  };
}
function beakerPort(b){
  const desk=$('desk');
  if(!desk || !b || !b.card) return beakerMouth(b);
  const dr=desk.getBoundingClientRect();
  const cr=b.card.getBoundingClientRect();
  if(!dr.width || !dr.height) return beakerMouth(b);
  const mouth=beakerMouth(b);
  return {
    x:(cr.right-dr.left)/dr.width*100,
    y:mouth.y
  };
}
function beakerTarget(b){
  const mouth=beakerMouth(b);
  return {
    uid:beakerUid(b), kind:'beaker', isBeaker:true, beaker:b,
    name:'烧杯 '+b.name, x:mouth.x, y:mouth.y
  };
}

/* ---------- 双端导管：端口识别、路径绘制与端点吸附 ---------- */
function tubePorts(){
  const desk=$('desk');
  if(!desk) return [];
  const dr=desk.getBoundingClientRect();
  if(!dr.width || !dr.height) return [];
  const ports=[];
  state.beakers.forEach(function(b){
    if(!b || !b.card) return;
    const p=beakerMouth(b);
    ports.push({
      uid:beakerUid(b), kind:'beaker', label:'烧杯 '+b.name,
      x:p.x, y:p.y, px:dr.left+dr.width*p.x/100, py:dr.top+dr.height*p.y/100,
      beaker:b
    });
  });
  state.apparatus.forEach(function(a){
    if(!a || a.kind==='delivery') return;
    if(a.kind!=='gasjar' && a.kind!=='trough' && a.kind!=='tube' && a.kind!=='flask' && a.kind!=='conical') return;
    const el=document.querySelector('.apparatus[data-uid="'+a.uid+'"]');
    if(!el) return;
    const r=el.getBoundingClientRect();
    const def=EQUIP_BY_ID[a.kind];
    const yoff=Math.max(6,Math.min(12,r.height*.10));
    const x=(r.left+r.width/2-dr.left)/dr.width*100;
    const y=(r.top+yoff-dr.top)/dr.height*100;
    ports.push({
      uid:a.uid, kind:a.kind, label:def?def.name:a.kind,
      x:x, y:y, px:dr.left+dr.width*x/100, py:dr.top+dr.height*y/100,
      app:a
    });
  });
  return ports;
}
function findTubePort(uid, ports){
  if(!uid) return null;
  const list=ports||tubePorts();
  return list.find(function(p){ return p.uid===uid; }) || null;
}
function ensureTubeFreeEnds(a){
  if(!a) return;
  if(!a.freeA) a.freeA={x:Math.max(3,Math.min(97,a.x-5)),y:Math.max(6,Math.min(94,a.y))};
  if(!a.freeB) a.freeB={x:Math.max(3,Math.min(97,a.x+5)),y:Math.max(6,Math.min(94,a.y))};
}
function tubeEndPoint(a,end,ports){
  const uid=end==='A'?a.tubeA:a.tubeB;
  if(uid){
    const p=findTubePort(uid, ports);
    if(p) return p;
  }
  ensureTubeFreeEnds(a);
  const f=a['free'+end]||{x:a.x,y:a.y};
  return {x:f.x, y:f.y, free:true, label:'未连接'};
}
function tubeOtherUid(a,end){
  return end==='A'?a.tubeB:a.tubeA;
}
function tubeTitle(a,ports){
  const A=tubeEndPoint(a,'A',ports), B=tubeEndPoint(a,'B',ports);
  const la=A.free?'':A.label;
  const lb=B.free?'':B.label;
  if(la && lb) return la+' ↔ '+lb;
  if(la) return la+' ↔ 待连接';
  if(lb) return '待连接 ↔ '+lb;
  return '导管 · 待连接';
}
function tubeRoute(a,ports){
  const A=tubeEndPoint(a,'A',ports), B=tubeEndPoint(a,'B',ports);
  const routeY=Math.max(4.5, Math.min(A.y,B.y)-6.5);
  const dx=Math.abs(B.x-A.x);
  let d='';
  if(dx<1){
    d='M '+A.x.toFixed(2)+' '+A.y.toFixed(2)+' L '+B.x.toFixed(2)+' '+B.y.toFixed(2);
  }else{
    const dir=B.x>A.x?1:-1;
    const r=Math.min(3.2,Math.max(1.1,dx/3),Math.max(1.1,A.y-routeY-.3),Math.max(1.1,B.y-routeY-.3));
    d='M '+A.x.toFixed(2)+' '+A.y.toFixed(2)+
      ' L '+A.x.toFixed(2)+' '+(routeY+r).toFixed(2)+
      ' Q '+A.x.toFixed(2)+' '+routeY.toFixed(2)+' '+(A.x+dir*r).toFixed(2)+' '+routeY.toFixed(2)+
      ' L '+(B.x-dir*r).toFixed(2)+' '+routeY.toFixed(2)+
      ' Q '+B.x.toFixed(2)+' '+routeY.toFixed(2)+' '+B.x.toFixed(2)+' '+(routeY+r).toFixed(2)+
      ' L '+B.x.toFixed(2)+' '+B.y.toFixed(2);
  }
  return {d:d, A:A, B:B, midX:(A.x+B.x)/2, midY:routeY};
}
function renderTubePortLayer(ports){
  const layer=$('tubePortLayer');
  if(!layer) return;
  const list=ports||tubePorts();
  layer.innerHTML=list.map(function(p){
    const hover=state.tubeHover===p.uid?' snap':'';
    return '<div class="tube-port'+hover+'" style="left:'+p.x.toFixed(2)+'%;top:'+p.y.toFixed(2)+'%"><i></i><span>'+p.label+'</span></div>';
  }).join('');
}
function renderTubeLayer(){
  const layer=$('tubeLayer');
  if(!layer) return;
  const ports=tubePorts();
  const active=state.tubeDrag&&state.tubeDrag.a;
  layer.innerHTML='';
  state.apparatus.forEach(function(a){
    if(a.kind!=='delivery') return;
    const isActive=active===a;
    if(!a.tubeA && !a.tubeB && !isActive) return;
    const route=tubeRoute(a,ports);
    const title=tubeTitle(a,ports);
    const burnEnd=tubeFreeOutlet(a);
    const burnPoint=a.burning&&burnEnd?tubeEndPoint(a,burnEnd,ports):null;
    const wrap=document.createElement('div');
    wrap.className='tube-link'+(a.flowing?' flowing':'')+(a.burning?' burning':'');
    wrap.dataset.uid=a.uid;
    const badgeY=Math.max(7,route.midY-2.4);
    wrap.innerHTML='<svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">'+
      '<path class="tube-outline" d="'+route.d+'"></path>'+
      '<path class="tube-glass" d="'+route.d+'"></path>'+
      '<path class="tube-shine" d="'+route.d+'"></path>'+
      '</svg>'+
      '<div class="tube-badge" style="left:'+route.midX.toFixed(2)+'%;top:'+badgeY.toFixed(2)+'%">连接 · '+title+'</div>'+
      (burnPoint?'<div class="tube-flame" style="left:'+burnPoint.x.toFixed(2)+'%;top:'+burnPoint.y.toFixed(2)+'%"></div>':'');
    ['A','B'].forEach(function(end){
      const p=tubeEndPoint(a,end,ports);
      const linked=end==='A'?!!a.tubeA:!!a.tubeB;
      const h=document.createElement('div');
      h.className='tube-handle '+(linked?'linked':'free')+(state.tubeDrag&&state.tubeDrag.a===a&&state.tubeDrag.end===end?' active':'');
      h.style.left=p.x+'%';
      h.style.top=p.y+'%';
      h.title='导管端点 '+end+' · 拖动连接器材';
      h.addEventListener('pointerdown', function(ev){ bindTubeEndDrag(ev,a,end); });
      wrap.appendChild(h);
    });
    layer.appendChild(wrap);
  });
  renderTubePortLayer(ports);
}
function nearestTubePortToClient(clientX,clientY,excludeUid){
  const ports=tubePorts();
  let best=null;
  ports.forEach(function(p){
    if(p.uid===excludeUid) return;
    const d=Math.hypot(p.px-clientX,p.py-clientY);
    if(d<=64 && (!best || d<best.d)) best={port:p,d:d};
  });
  return best;
}
function autoConnectTube(a,radiusPx){
  ensureTubeFreeEnds(a);
  const desk=$('desk');
  if(!desk) return 0;
  const dr=desk.getBoundingClientRect();
  if(!dr.width || !dr.height) return 0;
  const cx=dr.left+dr.width*a.x/100, cy=dr.top+dr.height*a.y/100;
  const ports=tubePorts();
  const candidates=ports.map(function(p){
    return {port:p, d:Math.hypot(p.px-cx,p.py-cy)};
  }).filter(function(x){
    return x.port.uid!==a.tubeA && x.port.uid!==a.tubeB && x.d<=radiusPx;
  }).sort(function(x,y){ return x.d-y.d; });
  if(!candidates.length) return 0;
  if(!a.tubeA) a.tubeA=candidates[0].port.uid;
  if(!a.tubeB){
    const second=candidates.find(function(x){ return x.port.uid!==a.tubeA; });
    if(second) a.tubeB=second.port.uid;
  }
  if(!a.tubeA) a.tubeA=candidates[0].port.uid;
  if(!a.tubeA || !a.tubeB) ensureTubeFreeEnds(a);
  if((!!a.tubeA)!==(!!a.tubeB)){
    const linkedUid=a.tubeA||a.tubeB;
    const p=findTubePort(linkedUid,ports);
    if(p){
      const end=a.tubeA?'B':'A';
      a['free'+end]={x:Math.max(4,Math.min(96,p.x+(end==='B'?10:-10))),y:Math.max(6,Math.min(94,p.y))};
    }
  }
  return (a.tubeA?1:0)+(a.tubeB?1:0);
}
function updateTubeLinkedClasses(){
  const linked=[];
  state.apparatus.forEach(function(a){
    if(a.kind!=='delivery') return;
    if(a.tubeA) linked.push(a.tubeA);
    if(a.tubeB) linked.push(a.tubeB);
  });
  document.querySelectorAll('.beaker-card').forEach(function(card){ card.classList.remove('tube-linked'); });
  document.querySelectorAll('.apparatus').forEach(function(el){ el.classList.remove('tube-linked'); });
  linked.forEach(function(uid){
    const b=beakerByUid(uid);
    if(b && b.card){ b.card.classList.add('tube-linked'); return; }
    const el=document.querySelector('.apparatus[data-uid="'+uid+'"]');
    if(el) el.classList.add('tube-linked');
  });
}
function setTubeDraggingUI(on){
  const desk=$('desk');
  if(desk) desk.classList.toggle('tubing',!!on);
  document.body.classList.toggle('tubing',!!on);
  if(!on) state.tubeHover=null;
}
function bindTubeDrag(ev, el, a){
  if(ev.button!==0) return;
  ev.preventDefault();
  const desk=$('desk');
  if(!desk) return;
  const rect=desk.getBoundingClientRect();
  const sx=ev.clientX, sy=ev.clientY;
  const startX=a.x, startY=a.y;
  let moved=false;
  state.selectedApp=a.uid;
  const apps=document.querySelectorAll('.apparatus');
  for(let i=0;i<apps.length;i++) apps[i].classList.toggle('selected', apps[i]===el);
  setTubeDraggingUI(true);
  function onMove(e){
    const dx=(e.clientX-sx)/rect.width*100;
    const dy=(e.clientY-sy)/rect.height*100;
    if(Math.abs(dx)>0.45 || Math.abs(dy)>0.45) moved=true;
    if(!moved) return;
    a.x=Math.max(4,Math.min(96,startX+dx));
    a.y=Math.max(8,Math.min(94,startY+dy));
    el.style.left=a.x+'%';
    el.style.top=a.y+'%';
    el.style.zIndex='20';
    if(a.freeA){ a.freeA.x=Math.max(3,Math.min(97,a.x-5)); a.freeA.y=a.y; }
    if(a.freeB){ a.freeB.x=Math.max(3,Math.min(97,a.x+5)); a.freeB.y=a.y; }
    const near=nearestTubePortToClient(e.clientX,e.clientY,null);
    state.tubeHover=near?near.port.uid:null;
    renderTubePortLayer();
  }
  function onUp(e){
    window.removeEventListener('pointermove', onMove);
    window.removeEventListener('pointerup', onUp);
    window.removeEventListener('pointercancel', onUp);
    if(e && e.type==='pointercancel'){
      setTubeDraggingUI(false);
      state.tubeHover=null;
      renderApparatus();
      return;
    }
    setTubeDraggingUI(false);
    if(!moved){ interactApp(a); return; }
    const n=autoConnectTube(a,180);
    renderApparatus();
    updateLampHeating();
    if(n>=2){
      toast('导管已连接 · '+tubeTitle(a));
      log(null,'导管连接：'+(tubeTitle(a).replace(/^连接 · /,'')),'','sys');
    }else if(n===1){
      toast('导管一端已连接，拖动另一端继续');
      log(null,'导管一端连接：'+tubeTitle(a),'','sys');
    }else{
      toast('已放置导管，拖动两端接口连接器材');
    }
  }
  window.addEventListener('pointermove', onMove);
  window.addEventListener('pointerup', onUp);
  window.addEventListener('pointercancel', onUp);
}
function bindTubeEndDrag(ev, a, end){
  if(ev.button!==0) return;
  ev.preventDefault();
  ev.stopPropagation();
  const start=tubeEndPoint(a,end);
  a['tube'+end]=null;
  a['free'+end]={x:start.x,y:start.y};
  state.tubeDrag={a:a,end:end};
  state.tubeHover=null;
  setTubeDraggingUI(true);
  renderTubeLayer();
  let moved=false;
  function onMove(e){
    moved=true;
    const desk=$('desk');
    if(!desk) return;
    const rect=desk.getBoundingClientRect();
    a['free'+end]={
      x:Math.max(3,Math.min(97,(e.clientX-rect.left)/rect.width*100)),
      y:Math.max(6,Math.min(94,(e.clientY-rect.top)/rect.height*100))
    };
    const near=nearestTubePortToClient(e.clientX,e.clientY,tubeOtherUid(a,end));
    state.tubeHover=near?near.port.uid:null;
    renderTubeLayer();
  }
  function onUp(e){
    window.removeEventListener('pointermove', onMove);
    window.removeEventListener('pointerup', onUp);
    window.removeEventListener('pointercancel', onUp);
    if(e && e.type==='pointercancel'){
      state.tubeDrag=null;
      state.tubeHover=null;
      setTubeDraggingUI(false);
      if(!a.tubeA && !a.tubeB){
        a.x=Math.max(4,Math.min(96,(a.freeA.x+a.freeB.x)/2));
        a.y=Math.max(8,Math.min(94,(a.freeA.y+a.freeB.y)/2));
        a.freeA={x:Math.max(3,Math.min(97,a.x-5)),y:a.y};
        a.freeB={x:Math.max(3,Math.min(97,a.x+5)),y:a.y};
      }
      renderApparatus();
      updateLampHeating();
      return;
    }
    const near=nearestTubePortToClient(e.clientX,e.clientY,tubeOtherUid(a,end));
    let connected=false;
    if(near){
      a['tube'+end]=near.port.uid;
      a['free'+end]={x:near.port.x,y:near.port.y};
      connected=true;
      toast('导管端点已连接 · '+near.port.label);
      log(null,'导管端点连接：'+near.port.label,'','sys');
    }
    state.tubeDrag=null;
    setTubeDraggingUI(false);
    if(!a.tubeA && !a.tubeB){
      a.x=Math.max(4,Math.min(96,(a.freeA.x+a.freeB.x)/2));
      a.y=Math.max(8,Math.min(94,(a.freeA.y+a.freeB.y)/2));
      a.freeA={x:Math.max(3,Math.min(97,a.x-5)),y:a.y};
      a.freeB={x:Math.max(3,Math.min(97,a.x+5)),y:a.y};
    }
    renderApparatus();
    updateLampHeating();
    if(!connected && !moved) toast('拖动导管端点连接器材');
  }
  window.addEventListener('pointermove', onMove);
  window.addEventListener('pointerup', onUp);
  window.addEventListener('pointercancel', onUp);
}

function assemblyPosition(target, rule){
  const desk=$('desk');
  if(!desk) return {x:target.x,y:target.y};
  const r=desk.getBoundingClientRect();
  if(!r.width || !r.height) return {x:target.x,y:target.y};
  if(target && target.isBeaker && target.beaker){
    const port=beakerPort(target.beaker);
    return {
      x:port.x+(rule.dxPx||0)/r.width*100,
      y:port.y+(rule.dyPx||0)/r.height*100
    };
  }
  return {
    x:target.x+(rule.dxPx||0)/r.width*100,
    y:target.y+(rule.dyPx||0)/r.height*100
  };
}
function findSnapCandidate(a){
  if(!a) return null;
  let best=null;
  const descendants=appDescendants(a);
  const beakerTargets=state.beakers.map(beakerTarget);
  const consider=function(target, rule){
    if(!target || (!target.isBeaker && target.uid===a.uid)) return;
    if(!target.isBeaker && descendants.indexOf(target)>=0) return;
    if(!target.isBeaker && rule.requiresAbsent && appChildren(target.uid).some(function(k){ return k.kind===rule.requiresAbsent; })) return;
    const pos=assemblyPosition(target, rule);
    const nearTarget=Math.abs(a.x-target.x)<=18 && Math.abs(a.y-target.y)<=24;
    const nearPos=Math.abs(a.x-pos.x)<=13 && Math.abs(a.y-pos.y)<=17;
    if(!nearTarget && !nearPos) return;
    const score=Math.abs(a.x-pos.x)+Math.abs(a.y-pos.y)*0.8;
    if(!best || score<best.score){
      best={target:target, rule:rule, x:pos.x, y:pos.y, score:score};
    }
  };
  ASSEMBLY_RULES.forEach(function(rule){
    if(rule.child!==a.kind) return;
    rule.targets.forEach(function(kind){
      if(kind==='beaker'){
        beakerTargets.forEach(function(target){ consider(target, rule); });
        return;
      }
      state.apparatus.forEach(function(target){
        if(target && target.kind===kind) consider(target, rule);
      });
    });
  });
  return best;
}
function clearSnapHighlights(){
  const nodes=document.querySelectorAll('.apparatus.snap-target, .beaker-card.snap-target');
  for(let i=0;i<nodes.length;i++) nodes[i].classList.remove('snap-target');
}
function highlightSnapCandidate(a){
  clearSnapHighlights();
  const found=findSnapCandidate(a);
  if(!found) return;
  if(found.target.isBeaker){
    const card=document.querySelector('.beaker-card[data-idx="'+found.target.beaker.id+'"]');
    if(card) card.classList.add('snap-target');
    return;
  }
  const el=document.querySelector('.apparatus[data-uid="'+found.target.uid+'"]');
  if(el) el.classList.add('snap-target');
}
function assembleApp(a, target, rule){
  const oldX=a.x, oldY=a.y;
  a.parentUid=target.uid;
  a.assemblyRule=rule.id;
  a.x=Math.max(4,Math.min(96,assemblyPosition(target, rule).x));
  a.y=Math.max(8,Math.min(94,assemblyPosition(target, rule).y));
  if(a.kind==='stopper'){
    target.sealed=true;
    a.sealed=true;
  }
  const dx=a.x-oldX, dy=a.y-oldY;
  appDescendants(a).forEach(function(child){
    child.x=Math.max(4,Math.min(96,child.x+dx));
    child.y=Math.max(8,Math.min(94,child.y+dy));
  });
  renderApparatus();
  updateLampHeating();
  updateDeskStatus();
  renderInfo();
  const title=target.isBeaker ? ('导管 · 烧杯 '+target.beaker.name) : appGroupTitle(a);
  toast(a.kind==='stopper'?('已塞紧「'+appDisplayName(target)+'」 · 点击橡胶塞可拔出'):('已自动组装 · '+title));
  log(null,'器材自动组装：'+title,'','sys');
}
function tryAssemble(a){
  const found=findSnapCandidate(a);
  if(!found) return false;
  assembleApp(a, found.target, found.rule);
  return true;
}
function renderAssemblyLinks(){
  const svg=$('assemblyLinks');
  if(!svg) return;
  const parts=[];
  state.apparatus.forEach(function(a){
    if(!a.parentUid) return;
    const beakerParent=beakerByUid(a.parentUid);
    if(beakerParent){
      const port=beakerPort(beakerParent);
      parts.push('<line x1="'+a.x.toFixed(2)+'" y1="'+a.y.toFixed(2)+'" x2="'+port.x.toFixed(2)+'" y2="'+port.y.toFixed(2)+'"></line>');
      parts.push('<circle cx="'+a.x.toFixed(2)+'" cy="'+a.y.toFixed(2)+'" r="0.65"></circle>');
      return;
    }
    const parent=appByUid(a.parentUid);
    if(!parent) return;
    parts.push('<line x1="'+a.x.toFixed(2)+'" y1="'+a.y.toFixed(2)+'" x2="'+parent.x.toFixed(2)+'" y2="'+parent.y.toFixed(2)+'"></line>');
    parts.push('<circle cx="'+a.x.toFixed(2)+'" cy="'+a.y.toFixed(2)+'" r="0.65"></circle>');
  });
  svg.innerHTML=parts.join('');
}

function apparatusInner(a){
  switch(a.kind){
    case 'lamp':
      return '<div class="lamp-glow"></div><div class="lamp-base"></div>'+
        '<div class="lamp-glass"><i class="lamp-fuel"></i></div>'+
        '<div class="lamp-cap"></div><div class="lamp-wick"></div><div class="lamp-flame"></div>';
    case 'match':
      return '<div class="match-box"></div><div class="match-stick"><i class="match-head"></i><i class="match-flame"></i></div>';
    case 'stand':
      return '<div class="stand-base"></div><div class="stand-rod"></div><div class="stand-clamp"></div>'+
        '<div class="stand-tube"><i class="liq"></i></div>';
    case 'rack':
      return '<div class="rack-base"></div><div class="rack-top"></div>'+
        '<div class="rack-tube t1"><i class="liq" style="background:linear-gradient(180deg,rgba(80,210,190,.7),rgba(32,128,150,.8))"></i></div>'+
        '<div class="rack-tube t2"><i class="liq" style="background:linear-gradient(180deg,rgba(255,190,92,.7),rgba(170,95,36,.82))"></i></div>'+
        '<div class="rack-tube t3"><i class="liq" style="background:linear-gradient(180deg,rgba(196,146,238,.65),rgba(112,70,160,.82))"></i></div>';
    case 'tripod':
      return '<div class="tripod-ring"></div><div class="tripod-gauze"></div>'+
        '<i class="tripod-leg l1"></i><i class="tripod-leg l2"></i><i class="tripod-leg l3"></i>';
    case 'gauze':
      return '<div class="gauze-mesh"></div>';
    case 'dish':
      return '<div class="dish-bowl"><i class="dish-liquid" style="height:'+(a.vol>0?Math.max(12,Math.min(78,a.vol*7)):0)+'%;background:'+appColor(a.sample&&a.sample.color)+'"></i></div>'+
        '<div class="dish-steam"></div>';
    case 'rod':
      return '<div class="glass-rod"></div>';
    case 'tube':
      return '<div class="vessel-steam"><i></i><i></i><i></i></div>'+
        '<div class="tube-rim"></div><div class="tube-body"><i class="tube-liq" style="height:'+(a.vol>0?Math.max(8,Math.min(72,a.vol*9)):0)+'%;background:'+appColor(a.sample&&a.sample.color)+'"><span class="vessel-bubble b1"></span><span class="vessel-bubble b2"></span><span class="vessel-bubble b3"></span></i><span class="vessel-cond c1"></span><span class="vessel-cond c2"></span></div>';
    case 'flask': {
      const fh=a.vol>0?Math.max(8,Math.min(72,a.vol*5)):0;
      return '<div class="vessel-steam flask-steam"><i></i><i></i><i></i></div>'+
        '<div class="flask-rim"></div><div class="flask-neck"></div>'+
        '<div class="flask-body"><i class="flask-liq" style="height:'+fh+'%;background:'+appColor(a.sample&&a.sample.color)+'"><span class="vessel-bubble b1"></span><span class="vessel-bubble b2"></span><span class="vessel-bubble b3"></span><span class="vessel-bubble b4"></span></i><span class="vessel-marks"></span><span class="vessel-cond c1"></span><span class="vessel-cond c2"></span><span class="vessel-cond c3"></span></div>';
    }
    case 'conical': {
      const ch=a.vol>0?Math.max(8,Math.min(72,a.vol*5)):0;
      return '<div class="vessel-steam conical-steam"><i></i><i></i><i></i></div>'+
        '<div class="conical-rim"></div><div class="conical-neck"></div>'+
        '<div class="conical-body"><i class="conical-liq" style="height:'+ch+'%;background:'+appColor(a.sample&&a.sample.color)+'"><span class="vessel-bubble b1"></span><span class="vessel-bubble b2"></span><span class="vessel-bubble b3"></span></i><span class="vessel-marks"></span><span class="vessel-cond c1"></span><span class="vessel-cond c2"></span><span class="vessel-cond c3"></span></div>';
    }
    case 'sepfunnel': {
      const sh=a.vol>0?Math.max(10,Math.min(72,a.vol*4)):0;
      return '<div class="sep-neck"></div><div class="sep-bulb"><i class="sep-liq" style="height:'+sh+'%;background:'+appColor(a.sample&&a.sample.color)+'"></i></div>'+
        '<div class="sep-stem"></div><div class="sep-cock"><i></i></div>';
    }
    case 'three': {
      const th=a.vol>0?Math.max(8,Math.min(72,a.vol*5)):0;
      return '<div class="vessel-steam three-steam"><i></i><i></i><i></i></div>'+
        '<div class="three-neck left"></div><div class="three-neck cen"></div><div class="three-neck right"></div>'+
        '<div class="three-body"><i class="three-liq" style="height:'+th+'%;background:'+appColor(a.sample&&a.sample.color)+'"><span class="vessel-bubble b1"></span><span class="vessel-bubble b2"></span><span class="vessel-bubble b3"></span></i><span class="vessel-marks"></span><span class="vessel-cond c1"></span><span class="vessel-cond c2"></span></div>';
    }
    case 'longfunnel': {
      const lh=a.vol>0?Math.max(10,Math.min(62,a.vol*5)):0;
      return '<div class="lf-cone"></div><div class="lf-stem"></div><i class="lf-liq" style="height:'+lh+'%;background:'+appColor(a.sample&&a.sample.color)+'"></i>';
    }
    case 'crucible':
      return '<div class="crucible-body"></div><div class="crucible-lid"></div>';
    case 'balance':
      return '<div class="balance-base"></div><div class="balance-pillar"></div><div class="balance-beam"></div>'+
        '<i class="balance-hook left"></i><i class="balance-hook right"></i>'+
        '<div class="balance-pan left"></div><div class="balance-pan right"></div>';
    case 'gasjar': {
      const gh=a.gas?Math.max(14,Math.min(70,28+(a.gas.amount||0.01)*1600)):0;
      return '<div class="vessel-steam"><i></i><i></i><i></i></div>'+
        '<div class="gasjar-body"><i class="gasjar-gas" style="height:'+gh+'%;background:'+gasColor(a.gas&&a.gas.id)+'"></i></div>'+
        '<div class="gasjar-plate"></div>'+
        (a.gas?'<div class="gasjar-read">'+gasLabel(a.gas.id)+'</div>':'');
    }
    case 'delivery':
      return '<svg class="delivery-svg" viewBox="0 0 104 58" aria-hidden="true">'+
        '<path class="glass" d="M7 17h44c11 0 16 7 16 16v16"/>'+
        '<path class="shine" d="M10 12h41c13 0 21 8 21 21"/>'+
        '<path class="glass" d="M7 17v-5M67 49v5"/>'+
        '</svg>';
    case 'stopper':
      return '<div class="stopper-top"><i></i></div><div class="stopper-body"></div>';
    case 'dropper':
      return '<div class="dropper-bulb"></div><div class="dropper-stem"></div><i class="dropper-drop"></i>';
    case 'trough':
      return '<div class="trough-body"><i class="trough-water" style="height:'+(a.water?64:0)+'%"></i></div>';
    case 'spoon':
      return '<div class="spoon-handle"></div><div class="spoon-bowl"><i style="background:'+appColor(a.sample&&a.sample.color)+'"></i></div>';
    case 'cylinder': {
      const ch=a.vol>0?Math.max(8,Math.min(78,a.vol*2.2)):0;
      return '<div class="cylinder-body"><i class="cylinder-liq" style="height:'+ch+'%"></i><i class="cylinder-lines"></i></div>'+
        (a.reading?'<div class="cylinder-read">'+a.reading+'</div>':'');
    }
    case 'thermometer': {
      const th=typeof a.temp==='number'?Math.max(12,Math.min(88,a.temp)):18;
      return '<div class="thermo-stem"><i class="thermo-mercury" style="height:'+th+'%"></i></div><i class="thermo-bulb"></i>'+
        (a.reading?'<div class="thermo-read">'+a.reading+'</div>':'');
    }
    default:
      return '';
  }
}

function renderApparatus(){
  const layer=$('deskApparatus');
  const attachLayer=$('beakerAttachLayer');
  if(!layer) return;
  layer.innerHTML='';
  if(attachLayer) attachLayer.innerHTML='';
  state.apparatus.forEach(function(a){
    const def=EQUIP_BY_ID[a.kind];
    if(!def) return;
    const kids=appChildren(a.uid);
    const beakerParent=beakerByUid(a.parentUid);
    const tubeLinked=a.kind==='delivery' && !!(a.tubeA || a.tubeB || (state.tubeDrag && state.tubeDrag.a===a));
    const assembled=!!a.parentUid || kids.length>0 || (a.kind==='delivery' && !!(a.tubeA||a.tubeB));
    if(tubeLinked) return;
    const el=document.createElement('div');
    el.className='apparatus app-'+a.kind+(state.selectedApp===a.uid?' selected':'')+(assembled?' assembled':'');
    el.classList.toggle('has-gauze', a.kind==='tripod' && kids.some(function(k){ return k.kind==='gauze'; }));
    el.classList.toggle('has-tube', a.kind==='stand' && kids.some(function(k){ return k.kind==='tube'; }));
    el.classList.toggle('assembly-root', kids.length>0);
    el.classList.toggle('beaker-linked', !!beakerParent);
    el.classList.toggle('sealed', !!a.sealed);
    el.dataset.uid=a.uid;
    el.dataset.kind=a.kind;
    el.dataset.lit=a.lit?'true':'false';
    el.dataset.lid=a.lid?'true':'false';
    el.dataset.sealed=a.sealed?'true':'false';
    el.dataset.steam=a.steam?'true':'false';
    el.dataset.hot=a.hot?'true':'false';
    el.dataset.heating=a.heating?'true':'false';
    el.dataset.boiling=a.boiling?'true':'false';
    el.style.left=a.x+'%';
    el.style.top=a.y+'%';
    let z=2;
    if(a.parentUid) z=6+Math.min(4,appDepth(a));
    if(a.kind==='lamp' && a.parentUid) z=1;
    if(a.kind==='trough' || a.kind==='rack' || a.kind==='stand') z=2;
    if(a.kind==='gasjar' && a.parentUid) z=7;
    if(a.kind==='delivery' && a.parentUid) z=8;
    if((a.kind==='gauze' || a.kind==='dish' || a.kind==='crucible' || a.kind==='spoon') && a.parentUid) z=7;
    if(kids.length) z=Math.max(z,3);
    el.style.zIndex=z;
    const extra=(a.sealed?(' · 已密封'):'')+(a.gas?(' · '+gasLabel(a.gas.id)):(a.reading?(' · '+a.reading):''))+appHeatExtra(a);
    const tubeText=(a.kind==='delivery' && (a.tubeA||a.tubeB))?(' · '+tubeTitle(a)):'';
    const display=appDisplayName(a);
    el.tabIndex=0;
    el.setAttribute('role','button');
    el.setAttribute('aria-label',display+'，'+def.desc+(assembled?'，已组装':'')+(a.sealed?'，已密封':'')+'；拖动调整位置，按回车操作');
    el.title=display+extra+tubeText+(beakerParent?(' · 连接烧杯 '+beakerParent.name):'')+(assembled?' · 已组装':'')+' · '+def.desc;
    el.innerHTML='<div class="app-inner">'+apparatusInner(a)+'</div>'+
      (kids.length?'<div class="app-badge">'+(a.sealed?'已密封 · ':'组装 · ')+appGroupTitle(a)+'</div>':
       a.kind==='stopper'?'<div class="app-badge">'+(a.parentUid?'已塞紧':'待装')+'</div>':
       beakerParent?'<div class="app-badge">连接 · 烧杯 '+beakerParent.name+'</div>':'')+
      '<div class="app-label">'+display+extra+'</div>';
    if(a.kind==='delivery'){
      el.addEventListener('pointerdown', function(ev){ bindTubeDrag(ev, el, a); });
    }else{
      el.addEventListener('pointerdown', function(ev){ bindAppDrag(ev, el, a); });
    }
    el.addEventListener('keydown', function(ev){
      if(ev.key==='Enter' || ev.key===' ' || ev.key==='Spacebar'){
        ev.preventDefault();
        interactApp(a);
      }
    });
    (beakerParent && attachLayer ? attachLayer : layer).appendChild(el);
  });
  updateTubeLinkedClasses();
  renderTubeLayer();
  renderAssemblyLinks();
  updateDeskStatus();
  updateEquipCounts();
}

function updateDeskStatus(){
  const el=$('deskStatus');
  if(!el) return;
  const lit=state.apparatus.filter(function(a){ return a.kind==='lamp' && a.lit; }).length;
  const mounted=state.apparatus.filter(function(a){ return !!a.parentUid; }).length;
  const linkedTubes=state.apparatus.filter(function(a){ return a.kind==='delivery' && a.tubeA && a.tubeB; }).length;
  const kinds=new Set(state.apparatus.map(function(a){ return a.kind; })).size;
  const sealed=state.apparatus.filter(function(a){ return a.sealed && a.kind!=='stopper'; }).length;
  const count=mounted+linkedTubes;
  el.textContent='桌面 '+state.apparatus.length+' 件器材'+(kinds?(' · '+kinds+' 类'):'')+(count?(' · 组装 '+count+' 件'):'')+(sealed?(' · 密封 '+sealed+' 件'):'')+(lit?(' · 酒精灯 '+lit+' 盏点燃'):'');
}

function updateEquipCounts(){
  const counts={};
  state.apparatus.forEach(function(a){ counts[a.kind]=(counts[a.kind]||0)+1; });
  document.querySelectorAll('.equip').forEach(function(el){
    const n=counts[el.dataset.eid]||0;
    let badge=el.querySelector('.equip-count');
    if(n>1){
      if(!badge){ badge=document.createElement('span'); badge.className='equip-count'; el.appendChild(badge); }
      badge.textContent='×'+n;
      badge.setAttribute('aria-label','桌面已有 '+n+' 件');
    }else if(badge){
      badge.remove();
    }
  });
}

function refreshVesselSeal(uid){
  const vessel=appByUid(uid);
  if(!vessel) return;
  vessel.sealed=appChildren(uid).some(function(k){ return k.kind==='stopper'; });
}

function toggleStopper(a){
  const parent=appByUid(a.parentUid);
  if(!parent){
    toast('先把橡胶塞拖到试管、烧瓶或集气瓶口');
    return;
  }
  if(parent.sealed){
    parent.sealed=false;
    a.sealed=false;
    a.parentUid=null;
    a.assemblyRule='';
    a.x=Math.max(4,Math.min(96,parent.x+8));
    a.y=Math.max(8,Math.min(94,parent.y+1));
    renderApparatus();
    renderInfo();
    log(null,'拔出橡胶塞：'+appDisplayName(parent),'','sys');
    toast('已拔出橡胶塞 · 可重新拖到容器口');
  }else{
    parent.sealed=true;
    a.sealed=true;
    renderApparatus();
    renderInfo();
    log(null,'塞紧橡胶塞：'+appDisplayName(parent),'','sys');
    toast('已塞紧「'+appDisplayName(parent)+'」 · 点击橡胶塞可拔出');
  }
}

function bindAppDrag(ev, el, a){
  if(ev.button!==0) return;
  if(ev.target.closest('button')) return;
  ev.preventDefault();
  const desk=$('desk');
  if(!desk) return;
  const rect=desk.getBoundingClientRect();
  const sx=ev.clientX, sy=ev.clientY;
  const dragSet=[a].concat(appDescendants(a));
  const starts=dragSet.map(function(item){ return {a:item, x:item.x, y:item.y}; });
  const elMap=new Map();
  document.querySelectorAll('.apparatus').forEach(function(node){ elMap.set(node.dataset.uid,node); });
  let moved=false, detached=false, detachedParent=null;
  state.selectedApp=a.uid;
  const apps=document.querySelectorAll('.apparatus');
  for(let i=0;i<apps.length;i++) apps[i].classList.toggle('selected', apps[i]===el);

  function onMove(e){
    const dx=(e.clientX-sx)/rect.width*100;
    const dy=(e.clientY-sy)/rect.height*100;
    if(Math.abs(dx)>0.45 || Math.abs(dy)>0.45) moved=true;
    if(!moved) return;
    if(!detached && a.parentUid){
      detachedParent=appByUid(a.parentUid);
      a.parentUid=null;
      a.assemblyRule='';
      if(a.kind==='stopper'){
        a.sealed=false;
        if(detachedParent) refreshVesselSeal(detachedParent.uid);
      }
      detached=true;
    }
    starts.forEach(function(item){
      item.a.x=Math.max(4,Math.min(96,item.x+dx));
      item.a.y=Math.max(8,Math.min(94,item.y+dy));
      const node=elMap.get(item.a.uid);
      if(node){
        node.style.left=item.a.x+'%';
        node.style.top=item.a.y+'%';
        node.style.zIndex=20;
      }
    });
    highlightSnapCandidate(a);
    if(state.apparatus.some(function(t){ return t.kind==='delivery' && (t.tubeA||t.tubeB); })) renderTubeLayer();
  }
  function onUp(){
    window.removeEventListener('pointermove', onMove);
    window.removeEventListener('pointerup', onUp);
    window.removeEventListener('pointercancel', onUp);
    clearSnapHighlights();
    if(!moved){ interactApp(a); return; }
    const def=EQUIP_BY_ID[a.kind];
    const snapped=tryAssemble(a);
    if(!snapped && detached){
      toast('已拆下「'+(def?def.name:'器材')+'」');
      log(null,'拆下器材：'+(def?def.name:'器材'),'','sys');
    }
    renderApparatus();
    updateLampHeating();
    updateDeskStatus();
  }
  window.addEventListener('pointermove', onMove);
  window.addEventListener('pointerup', onUp);
  window.addEventListener('pointercancel', onUp);
}

function addApparatus(kind,x,y){
  const def=EQUIP_BY_ID[kind];
  if(!def) return;
  state.activeEquip=null;
  const eqs0=document.querySelectorAll('.equip');
  for(let i=0;i<eqs0.length;i++) eqs0[i].classList.remove('selected');
  const same=state.apparatus.filter(function(a){ return a.kind===kind; });
  if(state.apparatus.length>=30){
    toast('桌面器材已经很多了，先移除或重置一些');
    return;
  }
  let px=x, py=y;
  const near=same.find(function(a){ return Math.abs(a.x-px)<6 && Math.abs(a.y-py)<6; });
  if(near){
    const n=same.length;
    const ring=Math.floor((n+1)/2);
    const dx=Math.min(18,5+ring*4)*(n%2?1:-1);
    const dy=Math.min(12,5+ring*2)*(n%4<2?1:-1);
    px=x+dx; py=y+dy;
  }
  const a=makeApp(kind,px,py);
  if(!a) return;
  state.apparatus.push(a);
  state.apparatusRev++;
  state.selectedApp=a.uid;
  state.activeEquip=null;
  const eqs=document.querySelectorAll('.equip');
  for(let i=0;i<eqs.length;i++) eqs[i].classList.remove('selected');
  renderApparatus();
  renderInfo();
  updateLampHeating();
  if(kind!=='delivery'){
    const n=same.length+1;
    toast(n>1?('已放置第 '+n+' 个「'+def.name+'」，拖动可调整位置'):('已放置「'+def.name+'」'));
  }
  if(kind==='delivery'){
    const n=autoConnectTube(a,80);
    if(n){
      renderApparatus();
      toast(n>=2?('导管已连接 · '+tubeTitle(a)):'导管一端已连接，拖动另一端继续');
      log(null,'导管连接：'+tubeTitle(a),'','sys');
    }else{
      toast('已放置「导管」，拖动两端接口连接器材');
    }
    renderInfo();
    return;
  }
  if(!tryAssemble(a)) toast('已把「'+def.name+'」放到桌面');
}

function tubeBeakerForApp(app){
  if(!app) return null;
  const tubes=state.apparatus.filter(function(t){ return t.kind==='delivery'; });
  for(let i=0;i<tubes.length;i++){
    const t=tubes[i];
    if(t.tubeA===app.uid){
      const b=beakerByUid(t.tubeB);
      if(b) return b;
    }
    if(t.tubeB===app.uid){
      const b=beakerByUid(t.tubeA);
      if(b) return b;
    }
  }
  return null;
}

function collectGas(a){
  if(a.sealed){ toast('集气瓶已密封，先点橡胶塞拔出'); return; }
  const tubeBeaker=tubeBeakerForApp(a);
  const viaTube=!!tubeBeaker;
  const b=tubeBeaker||state.beakers[state.selected];
  if(a.gas){
    a.gas=null;
    renderApparatus();
    updateDeskStatus();
    toast('集气瓶已倒空');
    return;
  }
  if(!b || b.vol<=0){ toast('先选一个有气体的烧杯'); return; }
  const ids=Object.keys(b.gas).filter(function(k){ return b.gas[k]>1e-4; });
  if(!ids.length){ toast('烧杯 '+b.name+' 里没有明显气体'); return; }
  ids.sort(function(x,y){ return b.gas[y]-b.gas[x]; });
  const id=ids[0];
  const amount=Math.min(0.02,b.gas[id]);
  a.gas={id:id,amount:amount};
  decM(b.gas,id,amount);
  if((b.gas[id]||0)<=EPS) delete b.gas[id];
  renderApparatus();
  updateDeskStatus();
  log(null,'集气瓶'+(viaTube?'通过导管':'')+'从烧杯 '+b.name+' 收集到 '+gasLabel(id),'','sys');
  toast('集气瓶收集到 '+gasLabel(id));
}

function refreshGasJarDOM(jar){
  const el=document.querySelector('.apparatus[data-uid="'+jar.uid+'"]');
  if(!el) return;
  const gas=el.querySelector('.gasjar-gas');
  if(gas){
    if(jar.gas){
      const h=Math.max(14,Math.min(70,28+jar.gas.amount*1600));
      gas.style.height=h+'%';
      gas.style.background=gasColor(jar.gas.id);
    }else{
      gas.style.height='0%';
    }
  }
  const read=el.querySelector('.gasjar-read');
  if(read){
    if(jar.gas) read.textContent=gasLabel(jar.gas.id)+' · '+(jar.gas.amount*1000).toFixed(0)+' mmol';
    else read.textContent='空瓶';
  }
}

let tubeFlowAcc=0;
const FLAMMABLE_GASES=new Set(['H2','CH4','CO','C2H4','C2H2','H2S','PH3']);

function tubeFreeOutlet(t){
  if(!t.tubeA) return 'A';
  if(!t.tubeB) return 'B';
  return null;
}
function tubeOpenGas(t){
  const end=tubeFreeOutlet(t);
  if(!end) return null;
  const linkedUid=end==='A'?t.tubeB:t.tubeA;
  const b=beakerByUid(linkedUid);
  if(!b || b.vol<=0) return null;
  const ids=Object.keys(b.gas).filter(function(k){ return b.gas[k]>1e-4; });
  if(!ids.length) return null;
  ids.sort(function(x,y){ return b.gas[y]-b.gas[x]; });
  return {end:end, beaker:b, id:ids[0]};
}
function matchNearTubeOutlet(t,end){
  const match=state.apparatus.find(function(a){ return a.kind==='match' && a.lit; });
  if(!match) return null;
  ensureTubeFreeEnds(t);
  const f=t['free'+end];
  if(!f) return null;
  // 使用与 3D 桌面一致的横向/纵向比例，避免在宽屏上把“远”判成“近”。
  const dx=(f.x-match.x)/100*10.8;
  const dz=(f.y-match.y)/100*6.2;
  return Math.hypot(dx,dz)<=1.45?match:null;
}
function setTubeBurning(t,on,id){
  if(!!t.burning===!!on && (!on || t.burnGas===id)) return false;
  t.burning=!!on;
  t.burnGas=on?id:null;
  return true;
}

function stepTubeFlow(dt){
  tubeFlowAcc+=dt;
  if(tubeFlowAcc<0.18) return;
  const flowDt=tubeFlowAcc;
  tubeFlowAcc=0;
  let needRender=false;
  let burnChanged=false;
  state.apparatus.forEach(function(a){
    if(a.kind!=='delivery'){
      if(a.flowing){ a.flowing=false; const el=document.querySelector('.tube-link[data-uid="'+a.uid+'"]'); if(el) el.classList.remove('flowing'); }
      return;
    }
    const linkEl=document.querySelector('.tube-link[data-uid="'+a.uid+'"]');
    const open=tubeOpenGas(a);
    if(open){
      a.flowing=true;
      a.outGas=open.id;
      const near=matchNearTubeOutlet(a,open.end);
      const flammable=FLAMMABLE_GASES.has(open.id);
      const burn=!!near && flammable;
      if(setTubeBurning(a,burn,open.id)) burnChanged=true;
      if(near && !flammable && a.unburnToastFor!==open.id){
        a.unburnToastFor=open.id;
        toast('导管出气口逸出 '+gasLabel(open.id)+'，这种气体不能被点燃');
        log(null,'导管出气口逸出 '+gasLabel(open.id)+'，不可燃','','sys');
      }
      if(!near) a.unburnToastFor=null;
      if(burn && a.burnToastFor!==open.id){
        a.burnToastFor=open.id;
        toast('导管出气口已点燃 · '+gasLabel(open.id)+' 在空气中燃烧');
        log(null,'导管出气口点燃：'+gasLabel(open.id)+' 燃烧','','flow');
      }
      if(!burn) a.burnToastFor=null;
      if(a.outLogFor!==open.id){
        a.outLogFor=open.id;
        if(!burn) log(null,'导管出气口逸出 '+gasLabel(open.id),'','flow');
      }
      const amount=Math.min(open.beaker.gas[open.id]||0,0.0006*flowDt);
      if(amount>1e-6){
        decM(open.beaker.gas,open.id,amount);
        if((open.beaker.gas[open.id]||0)<=1e-4) delete open.beaker.gas[open.id];
      }
      if(linkEl){
        linkEl.classList.add('flowing');
        linkEl.classList.toggle('burning',burn);
      }
      return;
    }

    a.outGas=null;
    a.outLogFor=null;
    a.unburnToastFor=null;
    if(setTubeBurning(a,false,null)) burnChanged=true;
    if(linkEl) linkEl.classList.remove('burning');

    const endA=appByUid(a.tubeA), endB=appByUid(a.tubeB);
    const jar=(endA && endA.kind==='gasjar')?endA:((endB && endB.kind==='gasjar')?endB:null);
    const b=beakerByUid(a.tubeA)||beakerByUid(a.tubeB);
    if(!jar || !b || b.vol<=0){
      a.flowing=false;
      if(linkEl) linkEl.classList.remove('flowing');
      return;
    }
    const ids=Object.keys(b.gas).filter(function(k){ return b.gas[k]>1e-4; });
    if(!ids.length){
      a.flowing=false;
      if(linkEl) linkEl.classList.remove('flowing');
      return;
    }
    ids.sort(function(x,y){ return b.gas[y]-b.gas[x]; });
    const id=ids[0];
    if(jar.gas && jar.gas.id!==id){
      a.flowing=false;
      if(linkEl) linkEl.classList.remove('flowing');
      return;
    }
    const room=0.08-(jar.gas?jar.gas.amount:0);
    if(room<=1e-4){
      a.flowing=false;
      if(linkEl) linkEl.classList.remove('flowing');
      return;
    }
    const amount=Math.min(b.gas[id],room,0.0022*flowDt);
    if(amount<=1e-6) return;
    if(!state.gasFlowSeen){ state.gasFlowSeen=true; checkTasks(); }
    const hadGas=!!jar.gas;
    decM(b.gas,id,amount);
    if((b.gas[id]||0)<=1e-4) delete b.gas[id];
    if(!jar.gas) jar.gas={id:id,amount:0};
    jar.gas.amount+=amount;
    a.flowing=true;
    if(linkEl) linkEl.classList.add('flowing');
    if(!a.gasLogFor || a.gasLogFor!==id){
      a.gasLogFor=id;
      log(null,'导管连续导气：'+gasLabel(id)+' 从烧杯 '+b.name+' 进入集气瓶','','flow');
    }
    if(!hadGas) needRender=true;
    refreshGasJarDOM(jar);
  });
  if(burnChanged) renderTubeLayer();
  if(needRender) renderApparatus();
}

function interactApp(a){
  state.selectedApp=a.uid;
  const def=EQUIP_BY_ID[a.kind];
  if(!def) return;
  renderInfo();
  if(a.kind==='stopper'){ toggleStopper(a); return; }
  if(a.kind==='lamp'){
    a.lit=!a.lit;
    renderApparatus();
    updateLampHeating();
    log(null, a.lit?'点燃酒精灯':'熄灭酒精灯', '', 'sys');
    const heated=state.beakers.filter(function(b){ return b.heatLamp; }).map(function(b){ return b.name; });
    const heatedApps=state.apparatus.filter(function(x){ return isHeatableApp(x)&&x.heatLamp; }).map(function(x){ return (EQUIP_BY_ID[x.kind]||{}).name; });
    toast(a.lit ? ((heated.length||heatedApps.length)?('酒精灯已点燃，正在加热 '+(heated.length?('烧杯 '+heated.join('、')):'')+(heated.length&&heatedApps.length?'、':'')+heatedApps.join('、')):'酒精灯已点燃，拖到烧杯或瓶类器材下方') : '酒精灯已熄灭');
    return;
  }
  if(a.kind==='match'){
    a.lit=!a.lit;
    renderApparatus();
    log(null, a.lit?'划燃火柴':'熄灭火柴', '', 'sys');
    toast(a.lit?'火柴已划燃 · 拖到导管出气口附近点燃可燃气体':'火柴已熄灭');
    return;
  }
  if(a.kind==='rod'){ stirBeaker(); return; }
  if(a.kind==='tube'){ sampleTube(a); return; }
  if(a.kind==='flask' || a.kind==='conical' || a.kind==='three' || a.kind==='sepfunnel'){ sampleVessel(a, 10); return; }
  if(a.kind==='longfunnel'){ useLongFunnel(a); return; }
  if(a.kind==='dish'){ useDish(a); return; }
  if(a.kind==='crucible'){
    a.lid=!a.lid;
    renderApparatus();
    toast(a.lid?'坩埚盖已打开':'坩埚盖已合上');
    return;
  }
  if(a.kind==='balance'){
    const b=state.beakers[state.selected];
    let n=0;
    if(b) for(const k in b.solids) n+=b.solids[k];
    toast('托盘天平：演示称量 · 当前固体 '+n.toFixed(3)+' mol');
    return;
  }
  if(a.kind==='gasjar'){ collectGas(a); renderInfo(); return; }
  if(a.kind==='dropper'){
    const b=state.beakers[state.selected];
    const r=state.active?REAGENT_BY_ID[state.active]:null;
    if(!b || !r || r.kind!=='liquid'){
      toast('先在试剂架点选一种液体，再点胶头滴管');
      return;
    }
    state.usedDropper=true;
    addReagentTo(state.selected, state.active, 1);
    const dropEl=document.querySelector('.apparatus[data-uid="'+a.uid+'"]');
    if(dropEl){
      dropEl.classList.remove('dropping');
      void dropEl.offsetWidth;
      dropEl.classList.add('dropping');
      setTimeout(function(){ dropEl.classList.remove('dropping'); }, 620);
    }
    toast('胶头滴管滴加 1 mL · '+r.name);
    return;
  }
  if(a.kind==='delivery'){
    if(a.tubeA || a.tubeB){
      log(null,'导管连接：'+tubeTitle(a),'','sys');
      toast('导管已连接 · '+tubeTitle(a));
    }else{
      toast('拖动导管两端接口，连接烧杯、集气瓶、水槽或试管');
    }
    return;
  }
  if(a.kind==='trough'){
    a.water=!a.water;
    renderApparatus();
    log(null,a.water?'水槽已注水':'水槽已排空','','sys');
    toast(a.water?'水槽已注水，可配合集气瓶排水集气':'水槽已排空');
    return;
  }
  if(a.kind==='spoon'){
    const b=state.beakers[state.selected];
    const solidIds=b?Object.keys(b.solids).filter(function(k){ return b.solids[k]>1e-4; }):[];
    if(!solidIds.length){ toast('先选一个含固体的烧杯，再取样品'); return; }
    const id=solidIds[0];
    const meta=SOLID_META[id]||{};
    a.sample={id:id,color:meta.color||[205,210,218],label:(SPECIES[id]&&SPECIES[id].f)||id};
    a.hot=!!state.apparatus.some(function(x){ return x.kind==='lamp'&&x.lit; });
    renderApparatus();
    log(null,'燃烧匙取少量 '+a.sample.label+(a.hot?'，置于酒精灯上灼烧':''),'','sys');
    toast('燃烧匙取样 · '+a.sample.label+(a.hot?' · 灼烧中':''));
    return;
  }
  if(a.kind==='cylinder'){
    const b=state.beakers[state.selected];
    a.vol=b?b.vol:0;
    a.reading=a.vol+' mL';
    renderApparatus();
    log(null,'量筒读数：'+a.reading,'','sys');
    toast('量筒读数 · '+a.reading);
    return;
  }
  if(a.kind==='thermometer'){
    const b=state.beakers[state.selected];
    a.temp=b?Math.round(b.temp):25;
    a.reading=(b?b.temp.toFixed(1):'25.0')+' °C';
    renderApparatus();
    log(null,'温度计读数：'+a.reading,'','sys');
    toast('温度计读数 · '+a.reading);
    return;
  }
  toast(def.name+'：'+def.desc);
}

function appHeatExtra(a){
  if(!isHeatableApp(a)) return '';
  if(a.heating || a.temp>27) return ' · '+Math.round(a.temp)+'°C';
  return '';
}
function describeApparatus(a){
  if(!a) return '器材';
  if(a.kind==='stopper'){
    const p=appByUid(a.parentUid);
    return p?('已塞紧 · '+appDisplayName(p)):'橡胶塞 · 拖到容器口密封';
  }
  if(a.kind==='match') return a.lit?'火柴已划燃':'火柴 · 点击划燃';
  if(a.kind==='longfunnel') return a.vol>0?('待加入 · '+(a.sample&&a.sample.label||'液体')):'空漏斗 · 先在试剂架选液体';
  if(a.kind==='gasjar'){
    const seal=a.sealed?' · 已密封':'';
    if(a.gas) return '集气 · '+gasLabel(a.gas.id)+' · '+(a.gas.amount*1000).toFixed(0)+' mmol'+seal;
    return a.heating?('空瓶加热 · '+a.temp.toFixed(1)+' °C'+seal):('空瓶 · '+a.temp.toFixed(1)+' °C'+seal);
  }
  if(isVesselApp(a)){
    const seal=a.sealed?' · 已密封':'';
    if(a.vol<=0) return a.heating?('空瓶加热 · '+a.temp.toFixed(1)+' °C'+seal):('空瓶 · '+a.temp.toFixed(1)+' °C'+seal);
    return '液体 '+volText(a.vol)+' · '+a.temp.toFixed(1)+' °C'+(a.boiling?' · 沸腾':(a.steam?' · 水汽':''))+seal;
  }
  return EQUIP_BY_ID[a.kind]?EQUIP_BY_ID[a.kind].desc:'器材';
}
function emptyVessel(a){
  a.vol=0; a.sample=null; a.water=false; a.steam=false; a.boiling=false; a.residue=false;
  a.reagentId=null;
  renderApparatus(); renderInfo();
  log(null, '倒空「'+(EQUIP_BY_ID[a.kind]||{}).name+'」','','sys');
  toast('已倒空「'+(EQUIP_BY_ID[a.kind]||{}).name+'」');
}
function sampleVessel(a, amount){
  if(!isVesselApp(a)){ toast('这个器材不能装液体样品'); return; }
  if(a.sealed){ toast('「'+EQUIP_BY_ID[a.kind].name+'」已塞紧，先点橡胶塞拔出'); return; }
  if(a.vol>0.1){ toast('「'+EQUIP_BY_ID[a.kind].name+'」里已有样品，先在右侧倒空'); return; }
  const b=state.beakers[state.selected];
  if(!b || b.vol<=0){ toast('先选一个有溶液的烧杯'); return; }
  const take=Math.min(amount,b.vol);
  a.vol=take;
  a.sample={color:(b.vis.targetColor||b.vis.color).slice(), label:describeBeaker(b), vol:take};
  a.water=b.water; a.temp=Math.min(40,b.temp==null?25:b.temp); a.steam=false; a.boiling=false; a.residue=false;
  a.heatManual=false; a.heating=false; a.heatLamp=false;
  renderApparatus(); renderInfo();
  log(null,'用'+EQUIP_BY_ID[a.kind].name+'从烧杯 '+b.name+' 取 '+take.toFixed(0)+' mL 样品','','sys');
  toast(EQUIP_BY_ID[a.kind].name+'已取样 · '+take.toFixed(0)+' mL');
}
function useLongFunnel(a){
  const b=state.beakers[state.selected];
  if(!b){ toast('先选择一个烧杯'); return; }
  if(b.broken){ toast('烧杯 '+b.name+' 已炸裂，先更换烧杯'); return; }
  if(a.vol>0){
    if(!a.reagentId){ toast('漏斗里的液体已失效，先倒空'); return; }
    if(b.vol+10>MAX_VOL){ toast('烧杯 '+b.name+' 已接近满杯'); return; }
    const r=REAGENT_BY_ID[a.reagentId];
    const name=r?r.name:'液体';
    addReagentTo(b.id,a.reagentId,10);
    a.vol=0; a.reagentId=null; a.sample=null;
    renderApparatus(); renderInfo();
    toast('长颈漏斗向烧杯 '+b.name+' 加入 10 mL '+name);
    return;
  }
  const r=state.active?REAGENT_BY_ID[state.active]:null;
  if(!r || r.kind!=='liquid'){
    toast('先在左侧试剂架点选一种液体，再点长颈漏斗');
    return;
  }
  a.reagentId=r.id;
  a.vol=10;
  a.sample={label:r.name,color:hexToRgb(r.color||'#dcefff')};
  renderApparatus(); renderInfo();
  log(null,'长颈漏斗取 10 mL '+r.name,'','sys');
  toast('长颈漏斗已取 10 mL '+r.name+' · 再点一次放入选中烧杯');
}
function toggleAppHeat(a){
  if(!isHeatableApp(a)){ toast('这个器材不能直接加热'); return; }
  a.heatManual=!a.heatManual;
  a.heating=!!(a.heatManual||a.heatLamp);
  if(a.heating) a.lastHeatUI=0;
  renderApparatus(); renderInfo();
  log(null, (a.heating?'开始加热':'停止加热')+'「'+EQUIP_BY_ID[a.kind].name+'」','','sys');
  toast(a.heating?('「'+EQUIP_BY_ID[a.kind].name+'」开始加热'):('「'+EQUIP_BY_ID[a.kind].name+'」停止加热'));
}
function refreshAppVessel(a){
  const el=document.querySelector('.apparatus[data-uid="'+a.uid+'"]');
  if(!el) return;
  el.dataset.steam=a.steam?'true':'false';
  el.dataset.hot=a.hot?'true':'false';
  el.dataset.heating=a.heating?'true':'false';
  el.dataset.boiling=a.boiling?'true':'false';
  /* 只更新液面与颜色，不整块重绘，避免每 280ms 打断水汽/气泡动画 */
  const liq=el.querySelector('.tube-liq,.flask-liq,.conical-liq,.three-liq,.sep-liq,.lf-liq');
  if(liq){
    const pct=a.vol>0?(a.kind==='tube'?Math.max(8,Math.min(72,a.vol*9)):Math.max(8,Math.min(72,a.vol*5))):0;
    liq.style.height=pct+'%';
    liq.style.background=appColor(a.sample&&a.sample.color);
  }
  const def=EQUIP_BY_ID[a.kind];
  const label=el.querySelector('.app-label');
  if(label) label.textContent=(def?def.name:'器材')+appHeatExtra(a);
}
function stepApparatus(a, now, dt){
  if(!isHeatableApp(a)) return;
  if(a.heating){
    a.temp=Math.min(110, a.temp+dt*11);
  }else if(a.temp>25){
    a.temp=Math.max(25, a.temp-dt*4.6);
  }
  a.boiling=!!(a.vol>0 && a.temp>88);
  a.steam=!!(a.vol>0 && a.temp>62);
  if(a.heating && a.vol>0.25 && a.temp>72){
    const rate=(0.10+(a.temp-72)*0.0055)*dt;
    a.vol=Math.max(0, a.vol-rate);
    if(a.vol<=0.2){ a.vol=0; a.sample=null; a.boiling=false; a.steam=false; }
  }
  a.hot=a.temp>55;
  if(now-(a.lastHeatUI||0)>280){
    a.lastHeatUI=now;
    refreshAppVessel(a);
    if(state.selectedApp===a.uid) renderInfo();
  }
}
function updateLampHeating(){
  const desk=$('desk');
  const dr=desk?desk.getBoundingClientRect():null;
  const is3d=document.body.classList.contains('stage3d-ready');
  const domReady=!!(dr && dr.width>0 && !is3d);
  const centers=domReady?state.beakers.map(function(b){
    if(!b.card) return null;
    const r=b.card.getBoundingClientRect();
    return {b:b, x:(r.left+r.width/2-dr.left)/dr.width*100, w:r.width/dr.width*100};
  }).filter(Boolean):[];
  const appCenters=domReady?state.apparatus.map(function(a){
    if(!isHeatableApp(a)) return null;
    const el=document.querySelector('.apparatus[data-uid="'+a.uid+'"]');
    if(!el) return null;
    const r=el.getBoundingClientRect();
    return {a:a, x:(r.left+r.width/2-dr.left)/dr.width*100, y:(r.bottom-dr.top)/dr.height*100, w:r.width/dr.width*100};
  }).filter(Boolean):[];
  state.beakers.forEach(function(b){ b.heatLamp=false; });
  state.apparatus.forEach(function(a){ if(isHeatableApp(a)) a.heatLamp=false; });
  state.apparatus.forEach(function(a){
    if(a.kind!=='lamp' || !a.lit) return;
    const parent=a.parentUid?state.apparatus.find(function(x){ return x.uid===a.parentUid; }):null;
    state.beakers.forEach(function(b){
      // A lit lamp heats the glass even when the beaker is still empty;
      // manual heating still asks for liquid first, but a real flame does not.
      let heat=false;
      if(parent && parent.kind==='stand' && b.supportUid===parent.uid) heat=true;
      else if(!is3d){
        const c=centers.find(function(x){ return x.b===b; });
        if(c && Math.abs(a.x-c.x)<=Math.max(5.5, Math.min(9, c.w*0.30))) heat=true;
      }else{
        const dx=(b.deskX-a.x)/100*10.8;
        const dz=(b.deskY-a.y)/100*6.2;
        // In 3D the lamp and beaker have real collision volumes. A beaker's
        // outer radius is about 0.65–0.87 world units, so a 0.78 proximity
        // check can never be reached from the side. Use the practical flame
        // reach instead, otherwise only a beaker seated on the stand heats.
        const reach=b.supportUid?1.18:1.5;
        if(Math.sqrt(dx*dx+dz*dz)<=reach) heat=true;
      }
      if(heat) b.heatLamp=true;
    });
    state.apparatus.forEach(function(c){
      if(!isHeatableApp(c) || c.uid===a.uid) return;
      let heat=false;
      if(!is3d){
        const cc=appCenters.find(function(x){ return x.a===c; });
        if(cc){ const dy=a.y-cc.y; if(Math.abs(a.x-cc.x)<=Math.max(5.5, Math.min(10, cc.w*0.38)) && dy>=-3 && dy<=38) heat=true; }
      }else{
        const dx=(c.x-a.x)/100*10.8;
        const dz=(c.y-a.y)/100*6.2;
        if(Math.sqrt(dx*dx+dz*dz)<=1.25) heat=true;
      }
      if(heat) c.heatLamp=true;
    });
  });
  state.beakers.forEach(function(b){
    const was=b.heating;
    b.heating=!!(b.heatManual||b.heatLamp);
    if(was!==b.heating){
      if(b.heating) b.lastRx=0;
      syncHeatBtn(b);
      updateCard(b);
      if(state.selected===b.id) renderInfo();
    }
  });
  state.apparatus.forEach(function(a){
    if(!isHeatableApp(a)) return;
    const was=a.heating;
    a.heating=!!(a.heatManual||a.heatLamp);
    if(was!==a.heating){ a.lastHeatUI=0; refreshAppVessel(a); }
  });
}

function sampleTube(a){ sampleVessel(a, 5); }

function useDish(a){
  if(a.vol>0){
    a.vol=0; a.steam=false; a.residue=false;
    renderApparatus();
    toast('倒掉蒸发皿中的液体');
    return;
  }
  const b=state.beakers[state.selected];
  if(!b || b.vol<=0){ toast('先选一个有溶液的烧杯'); return; }
  a.vol=10;
  a.sample={color:(b.vis.targetColor||b.vis.color).slice()};
  a.residue=false;
  a.steam=false;
  renderApparatus();
  log(null, '在蒸发皿中盛入 10 mL 烧杯 '+b.name+' 的溶液', '', 'sys');
  toast('蒸发皿已取样，可放到点燃的酒精灯旁');
}

function updateDishVisual(a){
  const el=document.querySelector('.apparatus[data-uid="'+a.uid+'"]');
  if(!el) return;
  el.dataset.steam=a.steam?'true':'false';
  const liq=el.querySelector('.dish-liquid');
  if(liq) liq.style.height=(a.vol>0?Math.max(12,Math.min(78,a.vol*7)):0)+'%';
}

function stepDish(a,dt,now){
  if(a.vol<=0) return;
  const lit=state.apparatus.some(function(l){
    return l.kind==='lamp' && l.lit && Math.abs(l.x-a.x)<7;
  });
  if(lit){
    a.vol=Math.max(0, a.vol-dt*1.1);
    a.steam=a.vol>0;
    if(a.vol<=0 && !a.residue){
      a.residue=true;
      a.steam=false;
      log(null, '蒸发皿中的液体蒸干，留下固体残余', '', 'hi');
    }
    if(now-(a.lastDishUI||0)>220){
      a.lastDishUI=now;
      updateDishVisual(a);
    }
  } else if(a.steam){
    a.steam=false;
    updateDishVisual(a);
  }
}

function stirBeaker(){
  const b=state.beakers[state.selected];
  if(!b || b.vol<=0){ toast('先选一个有溶液的烧杯'); return; }
  b.amp=1.6;
  const ev=new Set();
  react(b, ev);
  checkSpecials(b, ev);
  if(ev.size){
    logEvents(b, ev);
    ev.forEach(function(k){ b.history.add(k); state.history.add(k); });
    checkTasks();
  } else {
    log(b, '用玻璃棒搅拌，溶液混合均匀', '', 'add');
  }
  applyHeat(b);
  updateAppearance(b);
  updateCard(b);
  if(state.selected===b.id) renderInfo();
  toast('搅拌完成 · 烧杯 '+b.name);
}

function deskPoint(e){
  const desk=$('desk');
  if(!desk) return {x:50,y:80};
  const r=desk.getBoundingClientRect();
  return {
    x:Math.max(4,Math.min(96,(e.clientX-r.left)/r.width*100)),
    y:Math.max(8,Math.min(94,(e.clientY-r.top)/r.height*100))
  };
}

function buildBeakers(){
  const wrap=$('beakers');
  wrap.innerHTML='';
  for(let i=0;i<state.beakers.length;i++){
    const b=state.beakers[i];
    const card=document.createElement('div');
    card.className='beaker-card'+(i===0?' selected':'');
    card.dataset.idx=String(i);
    card.tabIndex=0;
    card.setAttribute('role','group');
    card.setAttribute('aria-label','烧杯 '+b.name+'，按回车选中或加入当前试剂');
    card.innerHTML =
      '<div class="b-head"><span class="tag"><span class="b-grip">⠿</span>烧杯 <b>'+b.name+'</b></span><span class="b-temp" id="btemp-'+i+'">25.0 °C</span></div>'+
      '<canvas></canvas>'+
      '<div class="b-steam"><i></i><i></i></div>'+
      '<div class="b-meta"><span class="vol" id="bvol-'+i+'">0 mL</span><span id="bph-'+i+'">pH 7.00</span></div>'+
      '<div class="b-actions">'+
        '<button type="button" data-act="pour">倾倒</button>'+
        '<button type="button" data-act="empty">倒掉</button>'+
        '<button type="button" data-act="clean">清洗</button>'+
        '<button type="button" data-act="heat">加热</button>'+
      '</div>';

    const canvas=card.querySelector('canvas');
    const dpr=Math.min(2, window.devicePixelRatio||1);
    const wrapEl=$('beakers');
    const avail=(wrapEl?wrapEl.clientWidth:0)||760;
    const scale=Math.max(0.84, Math.min(0.98, (avail-70)/(3*(CW+16))));
    canvas.width=Math.round(CW*dpr*scale);
    canvas.height=Math.round(CH*dpr*scale);
    canvas.style.width=Math.round(CW*scale)+'px';
    canvas.style.height=Math.round(CH*scale)+'px';
    b.canvas=canvas;
    b.ctx=canvas.getContext('2d');
    b.dpr=dpr*scale;
    b.card=card;
    card.style.width=Math.round(CW*scale+16)+'px';
    card.style.left=b.deskX+'%';
    card.style.top=b.deskY+'%';
    const headEl=card.querySelector('.b-head');
    const metaEl=card.querySelector('.b-meta');
    if(headEl) headEl.style.width=Math.round(CW*scale-26)+'px';
    if(metaEl) metaEl.style.width=Math.round(CW*scale-42)+'px';

    card.addEventListener('click', function(e){
      if(card._dragged){ card._dragged=false; e.stopPropagation(); return; }
      if(e.target.closest('button')) return;
      e.stopPropagation();
      activateBeaker(i);
    });
    card.addEventListener('keydown', function(e){
      if(e.target.closest('button')) return;
      if(e.key==='Enter' || e.key===' ' || e.key==='Spacebar'){
        e.preventDefault();
        activateBeaker(i);
      }
    });
    card.addEventListener('dragover', function(e){
      e.preventDefault();
      e.dataTransfer.dropEffect='copy';
      card.classList.add('drop');
    });
    card.addEventListener('dragleave', function(){
      card.classList.remove('drop');
    });
    card.addEventListener('drop', function(e){
      e.preventDefault();
      e.stopPropagation();
      card.classList.remove('drop');
      const id=e.dataTransfer.getData('text/plain');
      if(id && id.indexOf('equip:')===0){
        toast('器材请放在桌面空白处');
        return;
      }
      if(id) addReagentTo(i, id);
    });

    card.addEventListener('pointerdown', function(e){
      if(e.button!==0 || e.target.closest('button')) return;
      if(window.innerWidth<=700 || state.active || state.activeEquip) return;
      const desk=$('desk');
      if(!desk) return;
      const dr=desk.getBoundingClientRect();
      const cr=card.getBoundingClientRect();
      const sx=e.clientX, sy=e.clientY;
      const pid=e.pointerId;
      const sl=cr.left-dr.left, st=cr.top-dr.top;
      let moved=false;
      function onMove(ev){
        if(ev.pointerId!==pid) return;
        const dx=ev.clientX-sx, dy=ev.clientY-sy;
        if(Math.abs(dx)>3 || Math.abs(dy)>3) moved=true;
        if(!moved) return;
        ev.preventDefault();
        card.classList.add('dragging-card');
        document.body.style.userSelect='none';
        const maxL=Math.max(0,dr.width-card.offsetWidth);
        const maxT=Math.max(0,dr.height-card.offsetHeight);
        const nl=Math.max(0,Math.min(maxL,sl+dx));
        const nt=Math.max(0,Math.min(maxT,st+dy));
        const oldX=b.deskX, oldY=b.deskY;
        b.deskX=nl/dr.width*100;
        b.deskY=nt/dr.height*100;
        card.style.left=b.deskX+'%';
        card.style.top=b.deskY+'%';
        syncBeakerAttachments(b, b.deskX-oldX, b.deskY-oldY);
      }
      function onUp(ev){
        if(ev.pointerId!==pid) return;
        window.removeEventListener('pointermove', onMove);
        window.removeEventListener('pointerup', onUp);
        window.removeEventListener('pointercancel', onUp);
        card.classList.remove('dragging-card');
        document.body.style.userSelect='';
        if(moved){
          card._dragged=true;
          setTimeout(function(){ card._dragged=false; }, 320);
          updateLampHeating();
        }
      }
      window.addEventListener('pointermove', onMove);
      window.addEventListener('pointerup', onUp);
      window.addEventListener('pointercancel', onUp);
    });

    const btns=card.querySelectorAll('button');
    for(let k=0;k<btns.length;k++){
      btns[k].addEventListener('click', function(e){
        e.stopPropagation();
        const act=btns[k].getAttribute('data-act');
        if(act==='pour'){
          if(state.pourFrom!==null && state.pourFrom!==i) pourBeaker(state.pourFrom,i);
          else setPourMode(i);
        }
        else if(act==='empty') emptyBeaker(b);
        else if(act==='clean'){
          emptyBeaker(b);
          b.temp=25;
          updateCard(b);
          if(state.selected===i) renderInfo();
        }
        else if(act==='heat'){ if(b.broken) emptyBeaker(b); else toggleHeat(b); }
      });
    }

    wrap.appendChild(card);
  }
  refreshPourClasses();
  updateLampHeating();
}

function layoutBeakers(){
  for(let i=0;i<state.beakers.length;i++){
    const b=state.beakers[i];
    if(!b.card) continue;
    b.card.style.left=b.deskX+'%';
    b.card.style.top=b.deskY+'%';
  }
  relayoutBeakerAttachments();
  updateLampHeating();
}

function syncBeakerAttachments(b, dx, dy){
  if(!b || (!dx && !dy)) return;
  state.apparatus.forEach(function(a){
    if(a.parentUid!==beakerUid(b)) return;
    [a].concat(appDescendants(a)).forEach(function(item){
      item.x=Math.max(4,Math.min(96,item.x+dx));
      item.y=Math.max(8,Math.min(94,item.y+dy));
      const node=document.querySelector('.apparatus[data-uid="'+item.uid+'"]');
      if(node){ node.style.left=item.x+'%'; node.style.top=item.y+'%'; }
    });
  });
  renderAssemblyLinks();
  renderTubeLayer();
}

function relayoutBeakerAttachments(){
  let changed=false;
  state.apparatus.forEach(function(a){
    const b=beakerByUid(a.parentUid);
    if(!b) return;
    const rule=ASSEMBLY_RULES.find(function(r){ return r.id===a.assemblyRule; });
    if(!rule) return;
    const pos=assemblyPosition(beakerTarget(b), rule);
    const dx=pos.x-a.x, dy=pos.y-a.y;
    if(Math.abs(dx)<0.01 && Math.abs(dy)<0.01) return;
    a.x=pos.x; a.y=pos.y;
    appDescendants(a).forEach(function(child){ child.x+=dx; child.y+=dy; });
    changed=true;
  });
  if(changed) renderApparatus();
  else { renderAssemblyLinks(); renderTubeLayer(); }
}

function resetBeakerLayout(){
  for(let i=0;i<state.beakers.length;i++){
    const home=BEAKER_HOME[i]||BEAKER_HOME[0];
    const b=state.beakers[i];
    b.deskX=home.x; b.deskY=home.y;
    if(b.card){ b.card.style.left=b.deskX+'%'; b.card.style.top=b.deskY+'%'; }
  }
  relayoutBeakerAttachments();
  updateLampHeating();
}

function syncBeakerSelectionUI(){
  const cards=document.querySelectorAll('.beaker-card');
  for(let k=0;k<cards.length;k++){
    const on=k===state.selected;
    cards[k].classList.toggle('selected', on);
    cards[k].setAttribute('aria-current', on ? 'true' : 'false');
  }
  if(window.__stage3d && typeof window.__stage3d.select==='function'){
    window.__stage3d.select('beaker', state.selected);
  }
}

function syncDoseButtons(){
  const btns=document.querySelectorAll('.dose-ctrl button');
  for(let i=0;i<btns.length;i++){
    const on=Math.abs((parseFloat(btns[i].dataset.dose)||1)-state.doseScale)<0.01;
    btns[i].classList.toggle('on', on);
    btns[i].setAttribute('aria-pressed', on?'true':'false');
  }
}

function clearShelfSelection(){
  clearReagentSelection();
  clearEquipSelection();
}

function activateBeaker(i){
  if(state.pourFrom!==null){
    if(i===state.pourFrom) clearPourMode();
    else pourBeaker(state.pourFrom, i);
    return;
  }
  if(state.activeEquip) return;
  if(state.active) addReagentTo(i, state.active);
  else selectBeaker(i);
}

function selectBeaker(i){  state.selected=i;
  state.selectedApp=null;
  syncBeakerSelectionUI();
  renderApparatus();
  renderInfo();
}

function updateCard(b){
  const vol=$('bvol-'+b.id);
  const ph=$('bph-'+b.id);
  const tp=$('btemp-'+b.id);
  if(b.broken){
    if(vol) vol.textContent='已炸裂';
    if(ph) ph.textContent='—';
    if(tp) tp.textContent='已炸裂';
  }else{
    if(vol) vol.textContent=volText(b.vol);
    if(ph) ph.textContent='pH '+pHof(b).toFixed(2);
    if(tp) tp.textContent=b.temp.toFixed(1)+' °C';
  }
  if(b.card){
    b.card.dataset.steam=b.steam?'true':'false';
    b.card.dataset.broken=b.broken?'true':'false';
    b.card.classList.toggle('danger', !b.broken && !!b.heating && b.vol<=6);
    b.card.setAttribute('aria-label','烧杯 '+b.name+'，'+volText(b.vol)+'，按回车选中或加入当前试剂');
  }
}
function volText(v){
  if(v<=0.05) return '0 mL';
  if(v<10 && Math.abs(v-Math.round(v))>0.04) return v.toFixed(1)+' mL';
  return Math.round(v)+' mL';
}

function renderInfo(){
  const a=state.selectedApp?state.apparatus.find(function(x){ return x.uid===state.selectedApp; }):null;
  if(a){
    const def=EQUIP_BY_ID[a.kind]||{name:a.kind,en:'APPARATUS'};
    const who='APPARATUS · '+def.en+(appOrdinal(a)?(' '+appOrdinal(a)):'');
    if(a.kind==='longfunnel'){
      $('infoWho').textContent=who;
      $('iVol').textContent=a.vol>0?volText(a.vol):'空漏斗';
      $('iTemp').textContent='—';
      $('iPh').textContent='—';
      $('iState').textContent=describeApparatus(a);
      const chips=[];
      if(a.vol>0 && a.sample && a.sample.label) chips.push('<span class="chip">'+a.sample.label+'</span>');
      if(a.parentUid) chips.push('<span class="chip">已组装</span>');
      $('iChips').innerHTML=chips.join('');
      const ctrl=['<button class="btn sample" type="button" data-app-act="funnel">'+(a.vol>0?'放入选中烧杯':'取液 10 mL')+'</button>'];
      if(a.vol>0) ctrl.push('<button class="btn ghost" type="button" data-app-act="empty">倒空</button>');
      const box=$('iControls');
      if(box){ box.innerHTML=ctrl.join(''); box.classList.add('active'); }
      return;
    }
    $('infoWho').textContent=who;
    $('iVol').textContent=a.kind==='gasjar'?(a.gas?((a.gas.amount*1000).toFixed(0)+' mmol 气体'):'空瓶'):(isVesselApp(a)?volText(a.vol):'—');
    $('iTemp').textContent=isHeatableApp(a)?(a.temp.toFixed(1)+' °C'):'—';
    $('iPh').textContent='—';
    $('iState').textContent=describeApparatus(a);
    const chips=[];
    if(a.heating) chips.push('<span class="chip p">'+(a.heatLamp?'酒精灯加热':'加热中')+'</span>');
    if(a.boiling) chips.push('<span class="chip p">沸腾</span>');
    if(a.steam) chips.push('<span class="chip">水汽</span>');
    if(a.hot && !a.heating) chips.push('<span class="chip p">余热</span>');
    if(a.kind==='gasjar' && a.gas) chips.push('<span class="chip g">'+gasLabel(a.gas.id)+'</span>');
    if(a.sample && a.sample.label) chips.push('<span class="chip">'+a.sample.label+'</span>');
    if(a.parentUid) chips.push('<span class="chip">已组装</span>');
    if(isHeatableApp(a) && !a.vol && a.kind!=='gasjar') chips.push('<span class="chip s">空瓶</span>');
    $('iChips').innerHTML=chips.join('');
    const ctrl=[];
    if(isHeatableApp(a)){
      ctrl.push('<button class="btn heat-btn'+(a.heating?' heat-on':'')+'" type="button" data-app-act="heat">'+(a.heating?'停止加热':'开始加热')+'</button>');
    }
    if(isVesselApp(a)){
      ctrl.push('<button class="btn sample" type="button" data-app-act="sample">取样 '+(a.kind==='tube'?5:10)+' mL</button>');
      if(a.vol>0) ctrl.push('<button class="btn ghost" type="button" data-app-act="empty">倒空</button>');
    }
    if(a.kind==='gasjar' && a.gas) ctrl.push('<button class="btn ghost" type="button" data-app-act="emptygas">倒空气体</button>');
    const box=$('iControls');
    if(box){ box.innerHTML=ctrl.join(''); box.classList.toggle('active', ctrl.length>0); }
    return;
  }
  const b=state.beakers[state.selected];
  if(!b) return;
  const box=$('iControls');
  if(b.broken){
    if(box){
      box.innerHTML='<button class="btn heat-btn" type="button" data-app-act="beaker-replace">更换烧杯</button>';
      box.classList.add('active');
    }
    $('infoWho').textContent='BEAKER '+b.name;
    $('iVol').textContent='—';
    $('iTemp').textContent='—';
    $('iPh').textContent='—';
    $('iState').textContent=describeBeaker(b);
    $('iChips').innerHTML='<span class="chip danger">已炸裂</span><span class="chip">玻璃碎片</span>';
    return;
  }
  if(box){ box.innerHTML=''; box.classList.remove('active'); }
  $('infoWho').textContent='BEAKER '+b.name;
  $('iVol').textContent=volText(b.vol);
  $('iTemp').textContent=b.temp.toFixed(1)+' °C';
  $('iPh').textContent=pHof(b).toFixed(2);
  $('iState').textContent=describeBeaker(b);

  const chips=[];
  const ions=Object.keys(b.aq).filter(k=>b.aq[k]>1e-4 && ION_META[k]);
  ions.sort((x,y)=>b.aq[y]-b.aq[x]);
  for(let i=0;i<Math.min(7,ions.length);i++){
    chips.push('<span class="chip">'+ION_META[ions[i]].label+'</span>');
  }
  Object.keys(b.precip).forEach(k=>{
    if(b.precip[k]>1e-4 && PRECIP_META[k]) chips.push('<span class="chip p">'+PRECIP_META[k].label+'</span>');
  });
  Object.keys(b.solids).forEach(k=>{
    if(b.solids[k]>1e-4){
      const label=(SOLID_META[k]&&SOLID_META[k].label)||(SPECIES[k]&&SPECIES[k].f)||k;
      chips.push('<span class="chip s">'+label+'</span>');
    }
  });
  if(b.ind.litmus>0) chips.push('<span class="chip">石蕊</span>');
  if(b.ind.phenol>0) chips.push('<span class="chip">酚酞</span>');
  if(b.ind.starch>0) chips.push('<span class="chip">淀粉</span>');
  if(b.mirror) chips.push('<span class="chip p">银镜</span>');
  if(b.heating && b.vol<=6) chips.push('<span class="chip danger">空烧危险</span>');
  if(b.heatLamp) chips.push('<span class="chip p">酒精灯加热</span>');
  else if(b.heating) chips.push('<span class="chip p">加热中</span>');
  Object.keys(b.gas).forEach(k=>{
    if(b.gas[k]>1e-4) chips.push('<span class="chip g">'+((SPECIES[k]&&SPECIES[k].f)||k)+'</span>');
  });
  if(b.fizz>0.2) chips.push('<span class="chip g">气体逸出</span>');
  if(b.hazardNote) chips.push('<span class="chip danger">未建模风险</span>');
  $('iChips').innerHTML=chips.join('');
}

/* ============================================================
   9. 交互
   ============================================================ */
let toastTimer=null;
function toast(msg){
  if(state && state.templateApplying) return;
  const el=$('toast');
  el.textContent=msg;
  el.classList.add('show');
  if(toastTimer) clearTimeout(toastTimer);
  toastTimer=setTimeout(function(){ el.classList.remove('show'); }, 1800);
}

function resetAll(){
  for(let i=0;i<state.beakers.length;i++){
    const b=state.beakers[i];
    b.vol=0; b.aq={}; b.solids={}; b.precip={}; b.gas={}; b.water=false; b.rev++;
    b.ind={litmus:0,phenol:0,starch:0};
    b.temp=25; resetThermal(b); b._phTemp=-999; b.heating=false; b.heatManual=false; b.heatLamp=false; b.fizz=0; b.bubbles=[]; b.splashes=[]; b.amp=0;
    b.solidPos={}; b.history=new Set(); b.seen=new Set();
    b.mirror=false; b.odor=''; b.lastRx=0;
    b.steam=false; b.crystals=0; b.evapDone=false;
    b.broken=false; b.breakAt=0; b.breakFlash=0; b.breakShards=null; b.dryHeat=0;
    if(b.card) b.card.classList.remove('exploded','broken','danger');
    b.vis.color=[185,225,240]; b.vis.alpha=0;
    b.vis.targetColor=[185,225,240]; b.vis.targetAlpha=0;
    syncHeatBtn(b);
    updateCard(b);
  }
  state.history=new Set();
  for(const k in state.tasks) state.tasks[k]=false;
  state.log=[];
  const fresh=state.beakers[0];
  fresh.vol=50;
  fresh.water=true;
  updateAppearance(fresh);
  fresh.vis.color=fresh.vis.targetColor.slice();
  fresh.vis.alpha=fresh.vis.targetAlpha;
  updateCard(fresh);
  state.selected=0;
  state.active=null;
  state.activeEquip=null;
  state.selectedApp=null;
  state.pourFrom=null;
  state.gasFlowSeen=false;
  state.usedDropper=false;
  state.doseScale=1;
  resetShelfFilters(false);
  syncDoseButtons();
  const cards=document.querySelectorAll('.beaker-card');
  for(let i=0;i<cards.length;i++) cards[i].classList.toggle('selected', i===0);
  syncBeakerSelectionUI();
  refreshPourClasses();
  resetApparatus();
  resetBeakerLayout();
  renderTasks();
  renderLog();
  renderInfo();
  log(null, '实验台已重置', '', 'sys');
  toast('实验台已重置');
}

function syncMobileNav(){
  const links=document.querySelectorAll('.mobile-nav a');
  const hash=location.hash||'#bench';
  for(let i=0;i<links.length;i++){
    const on=links[i].getAttribute('href')===hash;
    links[i].classList.toggle('active', on);
    if(on) links[i].setAttribute('aria-current','location');
    else links[i].removeAttribute('aria-current');
  }
}

function syncCatalogCopy(){
  const note=document.querySelector('.head-note');
  if(!note || !REAGENT_STATS.all) return;
  note.innerHTML='<span class="dot"></span>30 个实验预设 · '+REAGENT_STATS.all+' 种试剂 · 24 件器材 · 滴定 / 热力学 / 量热';
}

function init(){
  syncCatalogCopy();
  buildShelf();
  buildEquipList();
  buildBeakers();
  syncDoseButtons();
  renderTasks();
  renderLog();
  renderInfo();

  state.apparatus=defaultApparatus();
  state.apparatusRev++;
  renderApparatus();

  const tabs=document.querySelectorAll('.stab');
  for(let i=0;i<tabs.length;i++){
    tabs[i].addEventListener('click', function(){ setShelfTab(tabs[i].dataset.tab); });
  }
  setShelfTab('reagent');

  const desk=$('desk');
  if(desk){
    desk.addEventListener('dragover', function(e){      e.preventDefault();
      e.dataTransfer.dropEffect='copy';
    });
    desk.addEventListener('drop', function(e){
      e.preventDefault();
      const id=e.dataTransfer.getData('text/plain');
      if(!id) return;
      if(id.indexOf('equip:')===0){
        const p=deskPoint(e);
        addApparatus(id.slice(6), p.x, p.y);
      } else {
        toast('把试剂拖到烧杯里');
      }
    });
    desk.addEventListener('click', function(e){
      if(e.target.closest('.beaker-card') || e.target.closest('.apparatus')) return;
      if(!state.activeEquip) return;
      const p=deskPoint(e);
      addApparatus(state.activeEquip, p.x, p.y);
    });
    desk.tabIndex=0;
    desk.setAttribute('aria-label','实验桌面，选中器材后按回车放置');
    desk.addEventListener('keydown', function(e){
      if(e.target!==desk) return;
      if((e.key==='Enter' || e.key===' ' || e.key==='Spacebar') && state.activeEquip){
        e.preventDefault();
        addApparatus(state.activeEquip, 50, 50);
      }
    });
  }

  const beakerWrap=$('beakers');
  if(beakerWrap){
    beakerWrap.addEventListener('scroll', function(){ updateLampHeating(); relayoutBeakerAttachments(); });
  }

  let resizeTimer=0;
  window.addEventListener('resize', function(){
    clearTimeout(resizeTimer);
    resizeTimer=setTimeout(function(){ layoutBeakers(); }, 160);
  });

  const doseBtns=document.querySelectorAll('.dose-ctrl button');
  for(let i=0;i<doseBtns.length;i++){
    doseBtns[i].addEventListener('click', function(){
      state.doseScale=parseFloat(doseBtns[i].dataset.dose)||1;
      syncDoseButtons();
      toast('每次加入 '+Math.round(20*state.doseScale)+' mL 液体');
    });
  }

  const first=state.beakers[0];
  first.vol=50;
  first.water=true;
  updateAppearance(first);
  first.vis.color=first.vis.targetColor.slice();
  first.vis.alpha=first.vis.targetAlpha;
  log(first, '已加入 50 mL 蒸馏水', '');
  updateCard(first);
  renderInfo();
  updateLampHeating();

  $('resetBtn').addEventListener('click', resetAll);
  $('iControls').addEventListener('click', function(e){
    const btn=e.target.closest('[data-app-act]');
    if(!btn) return;
    const act=btn.getAttribute('data-app-act');
    if(act==='beaker-replace'){
      const b=state.beakers[state.selected];
      if(b) emptyBeaker(b);
      return;
    }
    const a=state.apparatus.find(function(x){ return x.uid===state.selectedApp; });
    if(!a) return;
    if(act==='heat') toggleAppHeat(a);
    else if(act==='sample') sampleVessel(a, a.kind==='tube'?5:10);
    else if(act==='funnel') useLongFunnel(a);
    else if(act==='empty') emptyVessel(a);
    else if(act==='emptygas'){
      a.gas=null;
      renderApparatus();
      renderInfo();
      log(null,'倒空集气瓶中的气体','','sys');
      toast('集气瓶已倒空');
    }
  });
  $('logClear').addEventListener('click', function(){
    state.log=[];
    renderLog();
  });
  $('helpBtn').addEventListener('click', openHelp);
  $('helpClose').addEventListener('click', closeHelp);
  const aboutBtn=$('aboutBtn');
  if(aboutBtn) aboutBtn.addEventListener('click', openAbout);
  const aboutClose=$('aboutClose');
  if(aboutClose) aboutClose.addEventListener('click', closeAbout);
  const about=$('about');
  if(about) about.addEventListener('click', function(e){
    if(e.target && e.target.id==='about') closeAbout();
  });
  $('help').addEventListener('click', function(e){
    if(e.target && e.target.id==='help') closeHelp();
  });
  const templateBtn=$('templateBtn');
  if(templateBtn) templateBtn.addEventListener('click', openTemplates);
  const templateClose=$('templateClose');
  if(templateClose) templateClose.addEventListener('click', closeTemplates);
  const templates=$('templates');
  if(templates) templates.addEventListener('click', function(e){
    if(e.target && e.target.id==='templates') closeTemplates();
  });
  const reportBtn=$('reportBtn');
  if(reportBtn) reportBtn.addEventListener('click', openReport);
  const reportClose=$('reportClose');
  if(reportClose) reportClose.addEventListener('click', closeReport);
  const reportExport=$('reportExport');
  if(reportExport) reportExport.addEventListener('click', exportReport);
  const report=$('report');
  if(report) report.addEventListener('click', function(e){
    if(e.target && e.target.id==='report') closeReport();
  });
  document.addEventListener('keydown', function(e){
    const open=document.querySelector('#about.open,#help.open,#templates.on,#report.on');
    if(e.key==='Escape'){
      if(open){ e.preventDefault(); closeOpenDialog(); }
      else if(state.active || state.activeEquip){ e.preventDefault(); clearActiveSelection(); }
      return;
    }
    if(e.key!=='Tab' || !open) return;
    const items=dialogFocusables(open);
    const card=open.querySelector('.help-card,.template-card')||open;
    if(!items.length){ e.preventDefault(); if(card.focus) card.focus(); return; }
    const first=items[0], last=items[items.length-1];
    const active=document.activeElement;
    if(!open.contains(active)){ e.preventDefault(); first.focus(); return; }
    if(e.shiftKey && (active===first || active===card)){ e.preventDefault(); last.focus(); }
    else if(!e.shiftKey && active===last){ e.preventDefault(); first.focus(); }
  });

  const modeBtn=$('modeBtn');
  if(modeBtn){
    modeBtn.addEventListener('click', function(){
      if(!window.__stage3d || !document.body.classList.contains('stage3d-ready')){
        toast('3D 实验台还在加载');
        return;
      }
      window.__stage3d.resetView();
      toast('视角已重置');
    });
  }

  requestAnimationFrame(frame);
  syncMobileNav();
  window.addEventListener('hashchange', syncMobileNav);
  initFirstRun();
}

window.__lab={
  state:state,
  add:function(i,id,ml){ addReagentTo(i,id,ml); },
  setTemp:function(i,t){
    const b=state.beakers[i];
    if(!b) return null;
    b.temp=clampTempC(t);
    b.heating=false; b.heatManual=false; b.heatLamp=false;
    resetThermal(b); b.temp=clampTempC(t);
    b.steam=b.vol>0 && b.temp>=78;
    b._phTemp=-999;
    syncThermalState(b);
    updateAppearance(b); updateCard(b); if(state.selected===b.id) renderInfo();
    return b.temp;
  },
  setThermal:function(i,t,ml){
    const b=state.beakers[i];
    if(!b) return null;
    b.temp=clampTempC(t);
    if(ml!=null){
      const wasVol=b.vol, wasWater=b.water;
      b.vol=Math.max(0,Math.min(MAX_VOL,Number(ml)||0));
      const mix=beakerMixingComposition(b);
      if(b.vol<=0.001 && wasVol>0.001 && wasWater){
        b.vol=0; b.aq={}; b.crystals=0; b.water=false; b.evapDone=true;
        log(b, '水已蒸干，烧杯恢复空杯', '', 'sys');
      }else{
        b.water=b.vol>0.001 ? (b.water || (beakerSoluteMol(b)<=1e-6 && mix.waterMl>=b.vol-1e-6)) : false;
      }
      b.rev++;
    }
    b.heating=false; b.heatManual=false; b.heatLamp=false;
    resetThermal(b);
    b.temp=clampTempC(t);
    b.steam=b.vol>0 && b.temp>=78;
    b._phTemp=-999;
    syncThermalState(b);
    updateAppearance(b); updateCard(b); if(state.selected===b.id) renderInfo();
    return {temp:b.temp,vol:b.vol};
  },
  reagents:REAGENTS,
  reagent:function(id){ return REAGENT_BY_ID[id]||null; },
  empty:function(i){ emptyBeaker(state.beakers[i]); },
  reset:resetAll,
  heat:function(i){ toggleHeat(state.beakers[i]); },
  explode:function(i){ explodeBeaker(state.beakers[i], '手动触发'); },
  dose:function(s){ state.doseScale=s; syncDoseButtons(); },
  pH:function(i){ return pHof(state.beakers[i]); },
  pHActivity:function(i){ return pHActivity(state.beakers[i]); },
  thermo:function(i){ return thermoSnapshot(state.beakers[i]); },
  react:react,
  cond:condOK,
  RX:RX,
  audit:function(){ return auditEquations(); },
  apparatus:function(){ return state.apparatus; },
  toast:function(msg){ toast(msg); },
  addApp:function(kind,x,y){ addApparatus(kind,x,y); },
  heatApp:function(uid,on){
    const a=state.apparatus.find(function(x){ return x.uid===uid; });
    if(!a) return null;
    if(arguments.length>1){
      a.heatManual=!!on; a.heating=!!(a.heatManual||a.heatLamp); a.lastHeatUI=0;
      renderApparatus(); renderInfo(); updateLampHeating();
    }else toggleAppHeat(a);
    return a;
  },
  sampleApp:function(uid,ml){
    const a=state.apparatus.find(function(x){ return x.uid===uid; });
    if(!a) return null;
    sampleVessel(a, ml||10);
    return a;
  },
  connectTube:function(uidA,uidB){
    const t=state.apparatus.find(function(a){ return a.kind==='delivery'; });
    if(!t) return null;
    t.tubeA=uidA||null;
    t.tubeB=uidB||null;
    ensureTubeFreeEnds(t);
    renderApparatus();
    return tubeTitle(t);
  },
  tubePorts:function(){
    return tubePorts().map(function(p){ return {uid:p.uid,label:p.label,x:p.x,y:p.y}; });
  },
  app:function(uid){
    const a=state.apparatus.find(function(x){ return x.uid===uid; });
    if(a) interactApp(a);
    return a;
  },
  select:function(i){ selectBeaker(i); },
  pourMode:function(i){ setPourMode(i); },
  pour:function(from,dst){ pourBeaker(from,dst); },
  clearPour:function(silent){ clearPourMode(silent); },
  selectApp:function(uid){
    state.selectedApp=uid;
    renderApparatus();
    renderInfo();
  },
  interactApp:function(uid){
    const a=state.apparatus.find(function(x){ return x.uid===uid; });
    if(a) interactApp(a);
    return a;
  },
  tryAssemble:function(uid){
    const a=state.apparatus.find(function(x){ return x.uid===uid; });
    if(!a) return false;
    const ok=tryAssemble(a);
    renderApparatus();
    return ok;
  },
  emptyApp:function(uid){
    const a=state.apparatus.find(function(x){ return x.uid===uid; });
    if(!a) return null;
    emptyVessel(a);
    renderApparatus();
    renderInfo();
    return a;
  },
  appDefs:EQUIP_BY_ID,
  templates:function(){ return TEMPLATES.map(function(t){ return {id:t.id,no:t.no,cat:t.cat,name:t.name,book:t.book,desc:t.desc}; }); },
  applyTemplate:function(id){ applyTemplate(id); },
  sync:function(){ layoutBeakers(); renderApparatus(); renderTubeLayer(); },
  desk:function(){ updateLampHeating(); }
};

init();

})();


