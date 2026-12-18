/* ============================================================
   独立扩充试剂库 · 第二批（198 项）
   化学事实整理，不复制第三方目录。补齐锂/铯/锶/镍/钴/锡等常见盐类、
   分析试剂、有机溶剂与稀有气体，让试剂架覆盖更完整的无机/有机体系。
   说明：本模块保留原 e2_* 编号生成方式（基于组合后 extra 长度），
   以兼容既有实验与存档引用。
   ============================================================ */
export function registerIndependent(extra, species){
  if(!Array.isArray(extra)||!species) return;
  const seen=new Set(extra.map(r=>r.name));
  const add=(r)=>{
    if(!r||!r.name||seen.has(r.name)) return;
    seen.add(r.name);
    extra.push(r);
  };
  const num=v=>{const n=Number(v);return Number.isFinite(n)?n:0;};
  const addSolid=(row)=>{
    const [name,formula,raw,color,amt]=row;
    add({id:'e2_s_'+extra.length,name,formula,formulaRaw:raw,cat:'固体',kind:'solid',color,dose:num(amt),amt:num(amt),solid:raw});
    if(!species[raw]) species[raw]={f:formula,raw,q:0};
  };
  const addLiquid=(row)=>{
    const [name,formula,raw,cat,color,dose,aqText,flags]=row;
    const aq={};
    if(aqText&&aqText!=='-') aqText.split(',').forEach(pair=>{
      const [k,v]=pair.split(':'); if(k) aq[k]=num(v);
    });
    add({id:'e2_l_'+extra.length,name,formula,formulaRaw:raw,cat,kind:'liquid',color,dose:num(dose),aq,nowater:!!flags&&flags.indexOf('nw')>=0});
    if(raw&&raw!=='-'&&!/[%·/]/.test(raw)&&!species[raw]) species[raw]={f:formula,raw,q:0};
  };
  const addGas=(row)=>{
    const [name,formula,key,color,amt]=row;
    add({id:'e2_g_'+extra.length,name,formula,formulaRaw:key,cat:'气体',kind:'gas',color,dose:0,amt:num(amt),gas:key});
    if(!species[key]) species[key]={f:formula,raw:key,q:0};
  };

  // 固体：单质、氧化物、氢氧化物、盐类、分析试剂与络合物
  [
   ['硼粉','B','B','#3a3a42',0.010],
   ['硒粉','Se','Se','#8a3a2a',0.010],
   ['二氧化钛','TiO₂','TiO2','#f2f2f2',0.012],
   ['氧化锌','ZnO','ZnO','#f4f4f0',0.012],
   ['氧化铅','PbO','PbO','#d8b84a',0.012],
   ['二氧化锡','SnO₂','SnO2','#e8e8e8',0.012],
   ['氧化镍','NiO','NiO','#5a6a4a',0.012],
   ['氧化钴','CoO','CoO','#4a4a52',0.012],
   ['三氧化二铬','Cr₂O₃','Cr2O3','#2e6a3a',0.012],
   ['氧化锶','SrO','SrO','#f0f0ea',0.012],
   ['过氧化钙','CaO₂','CaO2','#f4f0d8',0.012],
   ['氢氧化锂','LiOH','LiOH','#f4f6f8',0.012],
   ['氢氧化锶','Sr(OH)₂','Sr(OH)2','#f2f4f4',0.012],
   ['氢氧化镍','Ni(OH)₂','Ni(OH)2','#7ac07a',0.012],
   ['氢氧化钴','Co(OH)₂','Co(OH)2','#d88aa8',0.012],
   ['氢氧化锌','Zn(OH)₂','Zn(OH)2','#f4f6f8',0.012],
   ['氢氧化铬','Cr(OH)₃','Cr(OH)3','#6a8a6a',0.012],
   ['氯化锂','LiCl','LiCl','#f4f6fa',0.012],
   ['溴化锂','LiBr','LiBr','#f4f6fa',0.012],
   ['碘化锂','LiI','LiI','#f4f0e0',0.012],
   ['硝酸锂','LiNO₃','LiNO3','#f4f6fa',0.012],
   ['硫酸锂','Li₂SO₄','Li2SO4','#f4f6fa',0.012],
   ['碳酸锂','Li₂CO₃','Li2CO3','#f4f6fa',0.012],
   ['磷酸锂','Li₃PO₄','Li3PO4','#f4f6fa',0.012],
   ['氯化铯','CsCl','CsCl','#f4f6fa',0.012],
   ['硝酸铯','CsNO₃','CsNO3','#f4f6fa',0.012],
   ['硫酸铯','Cs₂SO₄','Cs2SO4','#f4f6fa',0.012],
   ['氯化锶','SrCl₂','SrCl2','#f4f6fa',0.012],
   ['硝酸锶','Sr(NO₃)₂','Sr(NO3)2','#f4f6fa',0.012],
   ['硫酸锶','SrSO₄','SrSO4','#f4f6fa',0.012],
   ['碳酸锶','SrCO₃','SrCO3','#f4f6fa',0.012],
   ['氯化镍','NiCl₂','NiCl2','#6aa86a',0.012],
   ['硝酸镍','Ni(NO₃)₂','Ni(NO3)2','#6aa86a',0.012],
   ['硫酸镍','NiSO₄','NiSO4','#6aa86a',0.012],
   ['氯化钴','CoCl₂','CoCl2','#c86a9a',0.012],
   ['硝酸钴','Co(NO₃)₂','Co(NO3)2','#c86a9a',0.012],
   ['硫酸钴','CoSO₄','CoSO4','#c86a9a',0.012],
   ['氯化亚锡','SnCl₂','SnCl2','#e8e8e0',0.012],
   ['氯化锡','SnCl₄','SnCl4','#e8e8e0',0.012],
   ['钨酸钠','Na₂WO₄','Na2WO4','#f4f6fa',0.012],
   ['钼酸钠','Na₂MoO₄','Na2MoO4','#f4f6fa',0.012],
   ['偏钒酸铵','NH₄VO₃','NH4VO3','#e8d8a8',0.010],
   ['钛酸钡','BaTiO₃','BaTiO3','#f4f4f0',0.012],
   ['铁氰化钾','K₃[Fe(CN)₆]','K3[Fe(CN)6]','#b83a2a',0.008],
   ['亚铁氰化钾','K₄[Fe(CN)₆]','K4[Fe(CN)6]','#e8d84a',0.008],
   ['硫氰酸钾','KSCN','KSCN','#f4f6fa',0.010],
   ['硫氰酸铵','NH₄SCN','NH4SCN','#f4f6fa',0.010],
   ['草酸','H₂C₂O₄·2H₂O','H2C2O4·2H2O','#f4f6fa',0.010],
   ['草酸钠','Na₂C₂O₄','Na2C2O4','#f4f6fa',0.010],
   ['柠檬酸','C₆H₈O₇','C6H8O7','#f4f6fa',0.010],
   ['柠檬酸钠','Na₃C₆H₅O₇','Na3C6H5O7','#f4f6fa',0.010],
   ['酒石酸','C₄H₆O₆','C4H6O6','#f4f6fa',0.010],
   ['酒石酸钾钠','KNaC₄H₄O₆·4H₂O','KNaC4H4O6·4H2O','#f4f6fa',0.010],
   ['水杨酸','C₇H₆O₃','C7H6O3','#f4f6fa',0.010],
   ['苯甲酸','C₇H₆O₂','C7H6O2','#f4f6fa',0.010],
   ['乙二胺四乙酸','C₁₀H₁₆N₂O₈','C10H16N2O8','#f4f6fa',0.010],
   ['二水合氯化铜','CuCl₂·2H₂O','CuCl2·2H2O','#3a9ac0',0.012],
   ['七水合硫酸亚铁','FeSO₄·7H₂O','FeSO4·7H2O','#8ab08a',0.012],
   ['六水合氯化铁','FeCl₃·6H₂O','FeCl3·6H2O','#c79534',0.012],
   ['明矾','KAl(SO₄)₂·12H₂O','KAl(SO4)2·12H2O','#f4f6fa',0.012],
   ['十水合碳酸钠','Na₂CO₃·10H₂O','Na2CO3·10H2O','#f4f6fa',0.012],
   ['五水合硫代硫酸钠','Na₂S₂O₃·5H₂O','Na2S2O3·5H2O','#f4f6fa',0.012],
   ['无水硫酸铜','CuSO₄','CuSO4a','#f0f0f0',0.012],
   ['无水氯化钙','CaCl₂','CaCl2a','#f4f6fa',0.012],
   ['碱石灰','NaOH·CaO','SodaLime','#f0f0e8',0.012],
   ['硅胶','SiO₂·nH₂O','SilicaGel','#e8eef4',0.012],
   ['变色硅胶','CoCl₂/SiO₂','SilicaGelCo','#5a8ac0',0.012],
   ['硫酸氢钾','KHSO₄','KHSO4','#f4f6fa',0.012],
   ['硫酸氢铵','NH₄HSO₄','NH4HSO4','#f4f6fa',0.012],
   ['磷酸二氢钾','KH₂PO₄','KH2PO4','#f4f6fa',0.012],
   ['磷酸氢二钾','K₂HPO₄','K2HPO4','#f4f6fa',0.012],
   ['磷酸二氢钠','NaH₂PO₄','NaH2PO4','#f4f6fa',0.012],
   ['磷酸氢二钠','Na₂HPO₄','Na2HPO4','#f4f6fa',0.012],
   ['磷酸钠','Na₃PO₄','Na3PO4','#f4f6fa',0.012],
   ['偏铝酸钠','NaAlO₂','NaAlO2','#f4f6fa',0.012],
   ['锡酸钠','Na₂SnO₃','Na2SnO3','#f4f6fa',0.012],
   ['过硫酸钾','K₂S₂O₈','K2S2O8','#f4f6fa',0.010],
   ['过硫酸铵','(NH₄)₂S₂O₈','(NH4)2S2O8','#f4f6fa',0.010],
   ['过碳酸钠','2Na₂CO₃·3H₂O₂','2Na2CO3·3H2O2','#f4f6fa',0.012],
   ['亚硝酸钠','NaNO₂','NaNO2','#f4f6fa',0.012],
   ['亚硝酸钾','KNO₂','KNO2','#f4f6fa',0.012],
   ['硫酸铁铵','NH₄Fe(SO₄)₂·12H₂O','NH4Fe(SO4)2·12H2O','#c79534',0.012],
   ['硫酸亚铁铵','(NH₄)₂Fe(SO₄)₂·6H₂O','(NH4)2Fe(SO4)2·6H2O','#8ab08a',0.012],
   ['碳酸锌','ZnCO₃','ZnCO3','#f4f6fa',0.012],
   ['碳酸铅','PbCO₃','PbCO3','#f4f6fa',0.010],
   ['铬酸铅','PbCrO₄','PbCrO4','#e8c02a',0.010],
   ['铬酸钾','K₂CrO₄','K2CrO4','#e8d84a',0.010],
   ['铬酸钠','Na₂CrO₄','Na2CrO4','#e8d84a',0.010],
   ['重铬酸钾晶体','K₂Cr₂O₇','K2Cr2O7c','#e8772a',0.010],
   ['高碘酸钾','KIO₄','KIO4','#f4f6fa',0.010],
   ['碘酸钾','KIO₃','KIO3','#f4f6fa',0.010],
   ['溴酸钾','KBrO₃','KBrO3','#f4f6fa',0.010],
   ['高氯酸钾','KClO₄','KClO4','#f4f6fa',0.010],
   ['硝酸铈铵','(NH₄)₂Ce(NO₃)₆','(NH4)2Ce(NO3)6','#e8a23a',0.008]
  ].forEach(addSolid);

  // 液体：酸、碱、盐溶液、有机溶剂与辅助试剂
  [
   ['氢溴酸','HBr','HBr','酸碱','#e8f4ff',20,'H+:0.02,Br-:0.02'],
   ['氢碘酸','HI','HI','酸碱','#e8f4ff',20,'H+:0.02,I-:0.02'],
   ['高氯酸','HClO₄','HClO4','酸碱','#e8f4ff',20,'H+:0.02,ClO4-:0.02'],
   ['亚硝酸','HNO₂','HNO2','酸碱','#e8f4ff',20,'H+:0.02,NO2-:0.02'],
   ['氟化钠溶液','NaF','NaF','盐','#eef6ff',20,'Na+:0.02,F-:0.02'],
   ['氟化钾溶液','KF','KF','盐','#eef6ff',20,'K+:0.02,F-:0.02'],
   ['硝酸锂溶液','LiNO₃','LiNO3','盐','#f2f8ff',20,'Li+:0.02,NO3:0.02'],
   ['硝酸铯溶液','CsNO₃','CsNO3','盐','#f2f8ff',20,'Cs+:0.02,NO3:0.02'],
   ['硝酸锶溶液','Sr(NO₃)₂','Sr(NO3)2','盐','#f2f8ff',20,'Sr2+:0.02,NO3:0.04'],
   ['硝酸镍溶液','Ni(NO₃)₂','Ni(NO3)2','盐','#7ac08a',20,'Ni2+:0.02,NO3:0.04'],
   ['硝酸钴溶液','Co(NO₃)₂','Co(NO3)2','盐','#d88ab0',20,'Co2+:0.02,NO3:0.04'],
   ['氯化亚锡溶液','SnCl₂','SnCl2','盐','#eef4f4',20,'Sn2+:0.02,Cl-:0.04'],
   ['氯化金溶液','AuCl₃','AuCl3','盐','#e8c04a',10,'Au3+:0.004,Cl-:0.012'],
   ['氯铂酸溶液','H₂PtCl₆','H2PtCl6','盐','#d8b08a',10,'H+:0.004,PtCl6:0.002'],
   ['硫酸镍溶液','NiSO₄','NiSO4','盐','#7ac08a',20,'Ni2+:0.02,SO4:0.02'],
   ['硫酸钴溶液','CoSO₄','CoSO4','盐','#d88ab0',20,'Co2+:0.02,SO4:0.02'],
   ['硫酸锶溶液','SrSO₄','SrSO4','盐','#f2f8ff',20,'Sr2+:0.002,SO4:0.002'],
   ['硫酸铯溶液','Cs₂SO₄','Cs2SO4','盐','#f2f8ff',20,'Cs+:0.04,SO4:0.02'],
   ['硫酸锂溶液','Li₂SO₄','Li2SO4','盐','#f2f8ff',20,'Li+:0.04,SO4:0.02'],
   ['氢氧化锂溶液','LiOH','LiOH','酸碱','#eef8ff',20,'Li+:0.02,OH-:0.02'],
   ['氢氧化锶溶液','Sr(OH)₂','Sr(OH)2','酸碱','#eef8ff',20,'Sr2+:0.01,OH-:0.02'],
   ['氢氧化铯溶液','CsOH','CsOH','酸碱','#eef8ff',20,'Cs+:0.02,OH-:0.02'],
   ['醋酸溶液','CH₃COOH','CH3COOH','酸碱','#eef8ff',20,'CH3COOH:0.03'],
   ['甲酸','HCOOH','HCOOH','有机','#eef8ff',10,'HCOOH:0.03'],
   ['丙酸','C₂H₅COOH','C2H5COOH','有机','#eef8ff',10,'C2H5COOH:0.02'],
   ['乳酸','C₃H₆O₃','C3H6O3','有机','#eef8ff',10,'C3H6O3:0.02'],
   ['柠檬酸溶液','C₆H₈O₇','C6H8O7','有机','#eef8ff',10,'C6H8O7:0.02'],
   ['酒石酸溶液','C₄H₆O₆','C4H6O6','有机','#eef8ff',10,'C4H6O6:0.02'],
   ['草酸溶液','H₂C₂O₄','H2C2O4','有机','#eef8ff',10,'H2C2O4:0.02'],
   ['水杨酸溶液','C₇H₆O₃','C7H6O3','有机','#eef8ff',10,'C7H6O3:0.005'],
   ['苯甲酸溶液','C₇H₆O₂','C7H6O2','有机','#eef8ff',10,'C7H6O2:0.005'],
   ['乙二胺四乙酸二钠溶液','C₁₀H₁₄N₂Na₂O₈','EDTA2Na','其他','#f2f8ff',10,'Na+:0.02,EDTA:0.01'],
   ['甲醇','CH₃OH','CH3OH','有机','#eaf6ff',20,'-','nw'],
   ['丙醇','C₃H₇OH','C3H7OH','有机','#eaf6ff',20,'-','nw'],
   ['异丙醇','C₃H₇OH','C3H7OH','有机','#eaf6ff',20,'-','nw'],
   ['丁醇','C₄H₉OH','C4H9OH','有机','#eaf6ff',20,'-','nw'],
   ['乙二醇','C₂H₆O₂','C2H6O2','有机','#eaf6ff',20,'-','nw'],
   ['丙三醇','C₃H₈O₃','C3H8O3','有机','#eaf6ff',20,'-','nw'],
   ['丙酮','C₃H₆O','C3H6O','有机','#eaf6ff',20,'-','nw'],
   ['乙酸乙酯','C₄H₈O₂','CH3COOC2H5','有机','#eaf6ff',20,'-','nw'],
   ['乙醚','C₄H₁₀O','C2H5OC2H5','有机','#eaf6ff',20,'-','nw'],
   ['二氯甲烷','CH₂Cl₂','CH2Cl2','有机','#eaf6ff',20,'-','nw'],
   ['三氯甲烷','CHCl₃','CHCl3','有机','#eaf6ff',20,'-','nw'],
   ['苯','C₆H₆','C6H6','有机','#eaf6ff',10,'-','nw'],
   ['甲苯','C₇H₈','C7H8','有机','#eaf6ff',10,'-','nw'],
   ['二甲苯','C₈H₁₀','C8H10','有机','#eaf6ff',10,'-','nw'],
   ['正己烷','C₆H₁₄','C6H14','有机','#eaf6ff',20,'-','nw'],
   ['环己烷','C₆H₁₂','C6H12','有机','#eaf6ff',20,'-','nw'],
   ['石油醚','混合物','PetroleumEther','有机','#eaf6ff',20,'-','nw'],
   ['甲醛溶液','HCHO','HCHO','有机','#eef8ff',10,'HCHO:0.02'],
   ['苯胺','C₆H₅NH₂','C6H5NH2','有机','#eaf6ff',10,'-','nw'],
   ['硝基苯','C₆H₅NO₂','C6H5NO2','有机','#eaf6ff',10,'-','nw'],
   ['吡啶','C₅H₅N','C5H5N','有机','#eaf6ff',10,'-','nw'],
   ['四氢呋喃','C₄H₈O','C4H8O','有机','#eaf6ff',20,'-','nw'],
   ['二甲基亚砜','C₂H₆OS','C2H6OS','有机','#eaf6ff',10,'-','nw'],
   ['乙腈','CH₃CN','CH3CN','有机','#eaf6ff',20,'-','nw'],
   ['溴乙烷','C₂H₅Br','C2H5Br','有机','#eaf6ff',10,'-','nw'],
   ['苯乙烯','C₈H₈','C8H8','有机','#eaf6ff',10,'-','nw'],
   ['丙烯酸','C₃H₄O₂','C3H4O2','有机','#eef8ff',10,'C3H4O2:0.02'],
   ['乙酸酐','C₄H₆O₃','C4H6O3','有机','#eef8ff',10,'-','nw'],
   ['铬酸溶液','H₂CrO₄','H2CrO4','氧化','#e8c04a',10,'H+:0.02,CrO4:0.01'],
   ['高碘酸','HIO₄','HIO4','氧化','#eef8ff',10,'H+:0.02,IO4-:0.02'],
   ['硫化铵溶液','(NH₄)₂S','(NH4)2S','盐','#eef8ff',10,'NH4+:0.04,S2-:0.02'],
   ['硫氢化钠溶液','NaHS','NaHS','盐','#eef8ff',10,'Na+:0.02,HS-:0.02'],
   ['硫代硫酸铵溶液','(NH₄)₂S₂O₃','(NH4)2S2O3','盐','#eef8ff',10,'NH4+:0.04,S2O3:0.02'],
   ['亚硫酸氢钠溶液','NaHSO₃','NaHSO3','盐','#eef8ff',10,'Na+:0.02,HSO3:0.02'],
   ['焦亚硫酸钠溶液','Na₂S₂O₅','Na2S2O5','盐','#eef8ff',10,'Na+:0.04,S2O5:0.02'],
   ['硅酸钾溶液','K₂SiO₃','K2SiO3','盐','#eef8ff',20,'K+:0.02,SiO3:0.01'],
   ['偏铝酸钠溶液','NaAlO₂','NaAlO2','盐','#eef8ff',20,'Na+:0.02,AlO2-:0.02'],
   ['锡酸钠溶液','Na₂SnO₃','Na2SnO3','盐','#eef8ff',20,'Na+:0.04,SnO3:0.02'],
   ['液体石蜡','混合物','LiquidParaffin','有机','#eaf6ff',20,'-','nw'],
   ['松节油','混合物','Turpentine','有机','#eaf6ff',10,'-','nw'],
   ['煤油','混合物','Kerosene','有机','#eaf6ff',20,'-','nw'],
   ['四氯乙烯','C₂Cl₄','C2Cl4','有机','#eaf6ff',10,'-','nw'],
   ['甲基丙烯酸甲酯','C₅H₈O₂','C5H8O2','有机','#eaf6ff',10,'-','nw'],
   ['六氟硅酸','H₂SiF₆','H2SiF6','酸碱','#eef8ff',10,'H+:0.04,SiF6:0.02']
  ].forEach(addLiquid);

  // 气体：常见无机气体、烃类与挥发性物质
  [
   ['氯气','Cl₂','Cl2','#d8f0c8',0.010],
   ['臭氧','O₃','O3','#d8eef7',0.008],
   ['一氧化二氮','N₂O','N2O','#d8eef7',0.010],
   ['六氟化硫','SF₆','SF6','#d8eef7',0.008],
   ['四氟化碳','CF₄','CF4','#d8eef7',0.008],
   ['三氟化氮','NF₃','NF3','#d8eef7',0.008],
   ['磷化氢','PH₃','PH3','#d8eef7',0.008],
   ['硅烷','SiH₄','SiH4','#d8eef7',0.008],
   ['乙烷','C₂H₆','C2H6','#cfe6f7',0.010],
   ['丙烷','C₃H₈','C3H8','#cfe6f7',0.010],
   ['正丁烷','C₄H₁₀','C4H10','#cfe6f7',0.010],
   ['异丁烷','C₄H₁₀','C4H10i','#cfe6f7',0.010],
   ['丙烯','C₃H₆','C3H6','#cfe6f7',0.010],
   ['乙炔','C₂H₂','C2H2','#cfe6f7',0.010],
   ['丙炔','C₃H₄','C3H4','#cfe6f7',0.010],
   ['1,3-丁二烯','C₄H₆','C4H6','#cfe6f7',0.008],
   ['苯蒸气','C₆H₆','C6H6g','#cfe6f7',0.008],
   ['甲醇蒸气','CH₃OH','CH3OHg','#cfe6f7',0.008],
   ['乙醇蒸气','C₂H₅OH','C2H5OHg','#cfe6f7',0.008],
   ['丙酮蒸气','C₃H₆O','C3H6Og','#cfe6f7',0.008],
   ['水蒸气','H₂O','H2Og','#d8eef7',0.010],
   ['溴蒸气','Br₂','Br2g','#c46a2a',0.008],
   ['碘蒸气','I₂','I2g','#8a5a2a',0.006],
   ['氪','Kr','Kr','#d8eef7',0.008],
   ['氙','Xe','Xe','#d8eef7',0.008],
   ['三氟化硼','BF₃','BF3','#d8eef7',0.008],
   ['四氟化硅','SiF₄','SiF4','#d8eef7',0.008],
   ['羰基硫','COS','COS','#d8eef7',0.008]
  ].forEach(addGas);

  // 补入新离子/物种，保证溶液标签和反应记录能显示正确化学式
  [
   ['Li+','Li⁺',1],['Cs+','Cs⁺',1],['Sr2+','Sr²⁺',2],['Ni2+','Ni²⁺',2],
   ['Co2+','Co²⁺',2],['Sn2+','Sn²⁺',2],['Au3+','Au³⁺',3],
   ['F-','F⁻',-1],['NO2-','NO₂⁻',-1],['ClO4-','ClO₄⁻',-1],
   ['IO4-','IO₄⁻',-1],['BrO3-','BrO₃⁻',-1],['IO3-','IO₃⁻',-1],
   ['CrO4','CrO₄²⁻',-2],['C2O4','C₂O₄²⁻',-2],['S2O5','S₂O₅²⁻',-2],
   ['S2O8','S₂O₈²⁻',-2],['HS-','HS⁻',-1],['SCN-','SCN⁻',-1],
   ['AlO2-','AlO₂⁻',-1],['SnO3','SnO₃²⁻',-2],['SiF6','SiF₆²⁻',-2],
   ['PtCl6','PtCl₆²⁻',-2],['EDTA','EDTA²⁻',-2]
  ].forEach(([key,f,q])=>{ if(!species[key]) species[key]={f,raw:key.replace(/[+-].*$/,''),q}; });
}
