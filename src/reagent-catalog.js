/*
 * NOTICE / 非 MIT 文件
 * 本文件第一块压缩数据（字 / 液字 / 气字，共 240 项）来自第三方商业网站页面，
 * 仅作兼容保留，不在项目 MIT 授权范围内。商业发行前请替换、裁剪或取得原网站许可。
 * 详见根目录 NOTICE、COPYRIGHT_AUDIT.md。第二块（198 项）为独立整理。
 */
/* Extended reagent catalog: compact rows + bit flags. */
(()=>{
const 固=1,液=2,气=4,神=Symbol.for('lab.reagents');
const 字="碳酸钠|Na2CO3|Na₂CO₃|固体|#c9c2a8|0.012|-|Na2CO3||0|;二氧化锰|MnO2|MnO₂|固体|#3a3a42|0.012|-|MnO2||0|;铁粉|Fe|Fe|固体|#c9c2a8|0.012|-|Fe||0|;氯酸钾|KClO3|KClO₃|固体|#c9c2a8|0.012|-|KClO3||0|;高锰酸钾|KMnO4|KMnO₄|固体|#6a2a8a|0.012|-|KMnO4||0|;钠|Na|Na|固体|#c9c2a8|0.012|-|Na||0|;氧化铜|CuO|CuO|固体|#3a3a42|0.012|-|CuO||0|;过氧化钠|Na2O2|Na₂O₂|固体|#c9c2a8|0.012|-|Na2O2||0|;蔗糖|C12H22O11|C₁₂H₂₂O₁₁|固体|#c9c2a8|0.012|-|C12H22O11||0|;铁钉|Fe|Fe|固体|#c9c2a8|0.012|-|Fe||0|;沙子|SiO2|SiO₂|固体|#c9c2a8|0.012|-|SiO2||0|;硝酸铝|Al(NO3)3|Al(NO₃)₃|固体|#c9c2a8|0.012|-|Al(NO3)3||0|;氢氧化铝|Al(OH)3|Al(OH)₃|固体|#c9c2a8|0.012|-|Al(OH)3||0|;氯化钡|BaCl2|BaCl₂|固体|#c9c2a8|0.012|-|BaCl2||0|;碳酸钡|BaCO3|BaCO₃|固体|#c9c2a8|0.012|-|BaCO3||0|;硝酸钡|Ba(NO3)2|Ba(NO₃)₂|固体|#c9c2a8|0.012|-|Ba(NO3)2||0|;氧化钡|BaO|BaO|固体|#c9c2a8|0.012|-|BaO||0|;氢氧化钡|Ba(OH)2|Ba(OH)₂|固体|#c9c2a8|0.012|-|Ba(OH)2||0|;硫酸钡|BaSO4|BaSO₄|固体|#c9c2a8|0.012|-|BaSO4||0|;木炭|C|C|固体|#c9c2a8|0.012|-|C||0|;氯化钙|CaCl2|CaCl₂|固体|#c9c2a8|0.012|-|CaCl2||0|;碳酸钙|CaCO3|CaCO₃|固体|#c9c2a8|0.012|-|CaCO3||0|;硝酸钙|Ca(NO3)2|Ca(NO₃)₂|固体|#c9c2a8|0.012|-|Ca(NO3)2||0|;氧化钙|CaO|CaO|固体|#c9c2a8|0.012|-|CaO||0|;氢氧化钙|Ca(OH)2|Ca(OH)₂|固体|#c9c2a8|0.012|-|Ca(OH)2||0|;硫酸钙|CaSO4|CaSO₄|固体|#c9c2a8|0.012|-|CaSO4||0|;铜粉|Cu|Cu|固体|#b96a3f|0.012|-|Cu||0|;硫化亚铜|Cu2S|Cu₂S|固体|#c9c2a8|0.012|-|Cu2S||0|;氯化铜|CuCl2|CuCl₂|固体|#c9c2a8|0.012|-|CuCl2||0|;碳酸铜|CuCO3|CuCO₃|固体|#c9c2a8|0.012|-|CuCO3||0|;硝酸铜|Cu(NO3)2|Cu(NO₃)₂|固体|#c9c2a8|0.012|-|Cu(NO3)2||0|;银|Ag|Ag|固体|#c8d0d8|0.012|-|Ag||0|;氢氧化铜|Cu(OH)2|Cu(OH)₂|固体|#2b8fd0|0.012|-|Cu(OH)2||0|;五水合硫酸铜|CuSO4·5H2O|CuSO₄·5H₂O|固体|#1f6fd0|0.012|-|CuSO4·5H2O||0|;硫酸铜|CuSO4|CuSO₄|固体|#3a3a42|0.012|-|CuSO4||0|;氧化铁|Fe2O3|Fe₂O₃|固体|#a94a2a|0.012|-|Fe2O3||0|;硫酸铁|Fe2(SO4)3|Fe₂(SO₄)₃|固体|#c9c2a8|0.012|-|Fe2(SO4)3||0|;四氧化三铁|Fe3O4|Fe₃O₄|固体|#3a3a42|0.012|-|Fe3O4||0|;氯化铁|FeCl3|FeCl₃|固体|#c9c2a8|0.012|-|FeCl3||0|;硝酸亚铁|Fe(NO3)2|Fe(NO₃)₂|固体|#c9c2a8|0.012|-|Fe(NO3)2||0|;硝酸铁|Fe(NO3)3|Fe(NO₃)₃|固体|#c9c2a8|0.012|-|Fe(NO3)3||0|;氧化亚铁|FeO|FeO|固体|#c9c2a8|0.012|-|FeO||0|;氢氧化亚铁|Fe(OH)2|Fe(OH)₂|固体|#c9c2a8|0.012|-|Fe(OH)2||0|;氢氧化铁|Fe(OH)3|Fe(OH)₃|固体|#c9c2a8|0.012|-|Fe(OH)3||0|;硫酸亚铁|FeSO4|FeSO₄|固体|#c9c2a8|0.012|-|FeSO4||0|;氧化汞|HgO|HgO|固体|#c9c2a8|0.012|-|HgO||0|;碘|I2|I₂|固体|#6a2a8a|0.012|-|I2||0|;锰酸钾|K2MnO4|K₂MnO₄|固体|#c9c2a8|0.012|-|K2MnO4||0|;氧化钾|K2O|K₂O|固体|#c9c2a8|0.012|-|K2O||0|;硫酸钾|K2SO4|K₂SO₄|固体|#c9c2a8|0.012|-|K2SO4||0|;氯化钾|KCl|KCl|固体|#c9c2a8|0.012|-|KCl||0|;氯化银|AgCl|AgCl|固体|#c8d0d8|0.012|-|AgCl||0|;碘化钾|KI|KI|固体|#c9c2a8|0.012|-|KI||0|;碘化银|AgI|AgI|固体|#c9c2a8|0.012|-|AgI||0|;硝酸钾|KNO3|KNO₃|固体|#c9c2a8|0.012|-|KNO3||0|;氢氧化钾|KOH|KOH|固体|#c9c2a8|0.012|-|KOH||0|;锂|Li|Li|固体|#c9c2a8|0.012|-|Li||0|;镁粉|Mg|Mg|固体|#c9c2a8|0.012|-|Mg||0|;氯化镁|MgCl2|MgCl₂|固体|#c9c2a8|0.012|-|MgCl2||0|;硝酸镁|Mg(NO3)2|Mg(NO₃)₂|固体|#c9c2a8|0.012|-|Mg(NO3)2||0|;氧化镁|MgO|MgO|固体|#c9c2a8|0.012|-|MgO||0|;氢氧化镁|Mg(OH)2|Mg(OH)₂|固体|#c9c2a8|0.012|-|Mg(OH)2||0|;硫酸镁|MgSO4|MgSO₄|固体|#c9c2a8|0.012|-|MgSO4||0|;氯化锰|MnCl2|MnCl₂|固体|#c9c2a8|0.012|-|MnCl2||0|;碳酸镁|MgCO3|MgCO₃|固体|#c9c2a8|0.012|-|MgCO3||0|;硝酸银|AgNO3|AgNO₃|固体|#c9c2a8|0.012|-|AgNO3||0|;铝粉|Al|Al|固体|#c9c2a8|0.012|-|Al||0|;氧化钠|Na2O|Na₂O|固体|#c9c2a8|0.012|-|Na2O||0|;氧化铝|Al2O3|Al₂O₃|固体|#c9c2a8|0.012|-|Al2O3||0|;硫酸钠|Na2SO4|Na₂SO₄|固体|#c9c2a8|0.012|-|Na2SO4||0|;氯化钠|NaCl|NaCl|固体|#c9c2a8|0.012|-|NaCl||0|;碳酸氢钠|NaHCO3|NaHCO₃|固体|#c9c2a8|0.012|-|NaHCO3||0|;硫酸氢钠|NaHSO4|NaHSO₄|固体|#c9c2a8|0.012|-|NaHSO4||0|;硝酸钠|NaNO3|NaNO₃|固体|#c9c2a8|0.012|-|NaNO3||0|;氢氧化钠|NaOH|NaOH|固体|#c9c2a8|0.012|-|NaOH||0|;硫酸铵|(NH4)2SO4|(NH₄)₂SO₄|固体|#c9c2a8|0.012|-|(NH4)2SO4||0|;氯化铵|NH4Cl|NH₄Cl|固体|#c9c2a8|0.012|-|NH4Cl||0|;硝酸铵|NH4NO3|NH₄NO₃|固体|#c9c2a8|0.012|-|NH4NO3||0|;红磷|P|P|固体|#c45a3a|0.012|-|P||0|;白磷|P4|P₄|固体|#c45a3a|0.012|-|P4||0|;五氧化二磷|P2O5|P₂O₅|固体|#c9c2a8|0.012|-|P2O5||0|;铅|Pb|Pb|固体|#c9c2a8|0.012|-|Pb||0|;铂粉|Pt|Pt|固体|#c9c2a8|0.012|-|Pt||0|;硫粉|S|S|固体|#d8c44a|0.012|-|S||0|;硅|Si|Si|固体|#c9c2a8|0.012|-|Si||0|;锌粒|Zn|Zn|固体|#c9c2a8|0.012|-|Zn||0|;氯化锌|ZnCl2|ZnCl₂|固体|#c9c2a8|0.012|-|ZnCl2||0|;硫酸锌|ZnSO4|ZnSO₄|固体|#c9c2a8|0.012|-|ZnSO4||0|;硫化铝|Al2S3|Al₂S₃|固体|#c9c2a8|0.012|-|Al2S3||0|;大理石块|CaCO3|CaCO₃|固体|#c9c2a8|0.012|-|CaCO3||0|;二氧化硅|SiO2|SiO₂|固体|#c9c2a8|0.012|-|SiO2||0|;碱式碳酸铜|Cu2(OH)2CO3|Cu₂(OH)₂CO₃|固体|#c9c2a8|0.012|-|Cu2(OH)2CO3||0|;活性炭|C|C|固体|#c9c2a8|0.012|-|C||0|;醋酸钠|CH3COONa|CH₃COONa|固体|#c9c2a8|0.012|-|CH3COONa||0|;硫化钠|Na2S|Na₂S|固体|#c9c2a8|0.012|-|Na2S||0|;碳酸氢铵|NH4HCO3|NH₄HCO₃|固体|#c9c2a8|0.012|-|NH4HCO3||0|;碳酸铵|(NH4)2CO3|(NH₄)₂CO₃|固体|#c9c2a8|0.012|-|(NH4)2CO3||0|;粗盐|NaCl|NaCl|固体|#c9c2a8|0.012|-|NaCl||0|;硫酸锰|MnSO4|MnSO₄|固体|#c9c2a8|0.012|-|MnSO4||0|;八水合氢氧化钡|Ba(OH)2·8H2O|Ba(OH)₂·8H₂O|固体|#c9c2a8|0.012|-|Ba(OH)2·8H2O||0|;硼酸|H3BO3|H₃BO₃|固体|#c9c2a8|0.012|-|H3BO3||0|;碘化钠|NaI|NaI|固体|#c9c2a8|0.012|-|NaI||0|;溴化钠|NaBr|NaBr|固体|#c9c2a8|0.012|-|NaBr||0|;沸石|SiO2|SiO₂|固体|#c9c2a8|0.012|-|SiO2||0|;胆矾|CuSO4·5H2O|CuSO₄·5H₂O|固体|#1f6fd0|0.012|-|CuSO4·5H2O||0|;硫酸铝|Al2(SO4)3|Al₂(SO₄)₃|固体|#c9c2a8|0.012|-|Al2(SO4)3||0|;碳酸银|Ag2CO3|Ag₂CO₃|固体|#c9c2a8|0.012|-|Ag2CO3||0|;木炭粉|C|C|固体|#c9c2a8|0.012|-|C||0|;溴化铝|AlBr3|AlBr₃|固体|#c9c2a8|0.012|-|AlBr3||0|;葡萄糖|C6H12O6|C₆H₁₂O₆|固体|#c9c2a8|0.012|-|C6H12O6||0|;次氯酸钙|Ca(ClO)2|Ca(ClO)₂|固体|#c9c2a8|0.012|-|Ca(ClO)2||0|;硫化铜|CuS|CuS|固体|#3a3a42|0.012|-|CuS||0|;碳酸氢钾|KHCO3|KHCO₃|固体|#c9c2a8|0.012|-|KHCO3||0|;碳酸钾|K2CO3|K₂CO₃|固体|#c9c2a8|0.012|-|K2CO3||0|;铜丝段|Cu|Cu|固体|#b96a3f|0.012|-|Cu||0|;硝酸铅|Pb(NO3)2|Pb(NO₃)₂|固体|#c9c2a8|0.012|-|Pb(NO3)2||0|;短镁条|Mg|Mg|固体|#c9c2a8|0.012|-|Mg||0|;铝片|Al|Al|固体|#c9c2a8|0.012|-|Al||0|", 液字="稀硫酸|H2SO4|H₂SO₄|酸碱|#e8f4ff|20|H+:0.04,SO4:0.02|||0|;蒸馏水|H2O|H₂O|其他|#e8f4ff|20|-|||0|;氯化钠溶液|NaCl|NaCl|盐|#e8f4ff|20|Na+:0.02,Cl-:0.02|||0|;氢氧化钠溶液|NaOH|NaOH|酸碱|#e8f4ff|20|Na+:0.02,OH-:0.02|||0|;浓硫酸|H2SO4|H₂SO₄|酸碱|#e8f4ff|10|H+:0.08,SO4:0.04|||0|;硫酸铜溶液|CuSO4|CuSO₄|盐|#1f8fd0|20|Cu2+:0.02,SO4:0.01|||0|;稀盐酸|HCl|HCl|酸碱|#e8f4ff|20|H+:0.02,Cl-:0.02|||0|;酚酞|C20H14O4|C₂₀H₁₄O₄|指示|#f4f4f4|2|-|||1|phenol;澄清石灰水|Ca(OH)2|Ca(OH)₂|酸碱|#e8f4ff|20|Ca2+:0.004,OH-:0.008|||0|;肥皂水|C17H35COONa|C₁₇H₃₅COONa|其他|#e8f4ff|20|C17H35COO-:0.005|||0|;石蕊|C7H7O4N|C₇H₇O₄N|指示|#8a5ab5|2|-|||1|litmus;四氯化碳|CCl4|CCl₄|有机|#e8f4ff|20|-|||4|;氯化铜溶液|CuCl2|CuCl₂|盐|#1f8fd0|20|Cu2+:0.02,Cl-:0.02|||0|;硝酸铜溶液|Cu(NO3)2|Cu(NO₃)₂|盐|#1f8fd0|20|Cu2+:0.02,NO3:0.02|||0|;甲基红|C15H15N3O2|C₁₅H₁₅N₃O₂|指示|#d94b4b|2|-|||1|litmus;硫酸铁溶液|Fe2(SO4)3|Fe₂(SO₄)₃|盐|#c79534|20|Fe3+:0.02,SO4:0.01|||0|;氯化铁溶液|FeCl3|FeCl₃|盐|#c79534|20|Fe3+:0.02,Cl-:0.02|||0|;硝酸亚铁溶液|Fe(NO3)2|Fe(NO₃)₂|盐|#9dc79a|20|Fe2+:0.02,NO3:0.02|||0|;硝酸铁溶液|Fe(NO3)3|Fe(NO₃)₃|盐|#c79534|20|Fe3+:0.02,NO3:0.02|||0|;硫酸亚铁溶液|FeSO4|FeSO₄|盐|#9dc79a|20|Fe2+:0.02,SO4:0.01|||0|;三氧化硫|SO3|SO₃|其他|#e8f4ff|20|-|||0|;亚硫酸|H2SO3|H₂SO₃|酸碱|#e8f4ff|20|H2SO3:0.02|||0|;硫酸|H2SO4|H₂SO₄|酸碱|#e8f4ff|20|H+:0.04,SO4:0.02|||0|;锰酸钾溶液|K2MnO4|K₂MnO₄|盐|#2e7d5a|20|-|||0|;硫酸钾溶液|K2SO4|K₂SO₄|盐|#e8f4ff|20|K+:0.02,SO4:0.01|||0|;氯化钾溶液|KCl|KCl|盐|#e8f4ff|20|K+:0.02,Cl-:0.02|||0|;氯酸钾溶液|KClO3|KClO₃|盐|#e8f4ff|20|K+:0.02,ClO3-:0.02|||0|;碘化钾溶液|KI|KI|盐|#e8f4ff|20|K+:0.02,I-:0.02|||0|;高锰酸钾溶液|KMnO4|KMnO₄|氧化|#6a2a8a|20|K+:0.02,MnO4-:0.02|||0|;硝酸钾溶液|KNO3|KNO₃|盐|#e8f4ff|20|K+:0.02,NO3:0.02|||0|;氢氧化钾溶液|KOH|KOH|酸碱|#e8f4ff|20|K+:0.02,OH-:0.02|||0|;氯化镁溶液|MgCl2|MgCl₂|盐|#e8f4ff|20|Mg2+:0.02,Cl-:0.02|||0|;硝酸镁溶液|Mg(NO3)2|Mg(NO₃)₂|盐|#e8f4ff|20|Mg2+:0.02,NO3:0.02|||0|;硫酸镁溶液|MgSO4|MgSO₄|盐|#e8f4ff|20|Mg2+:0.02,SO4:0.01|||0|;氯化锰溶液|MnCl2|MnCl₂|盐|#e8f4ff|20|Mn2+:0.02,Cl-:0.02|||0|;碳酸钠溶液|Na2CO3|Na₂CO₃|盐|#e8f4ff|20|Na+:0.02,CO3:0.01|||0|;硫酸钠溶液|Na2SO4|Na₂SO₄|盐|#e8f4ff|20|Na+:0.02,SO4:0.01|||0|;硫酸铝溶液|Al2(SO4)3|Al₂(SO₄)₃|盐|#e8f4ff|20|Al3+:0.02,SO4:0.01|||0|;碳酸氢钠溶液|NaHCO3|NaHCO₃|盐|#e8f4ff|20|Na+:0.02,HCO3:0.02|||0|;硫酸氢钠溶液|NaHSO4|NaHSO₄|盐|#e8f4ff|20|Na+:0.02,HSO4:0.02|||0|;硝酸钠溶液|NaNO3|NaNO₃|盐|#e8f4ff|20|Na+:0.02,NO3:0.02|||0|;氯化铝溶液|AlCl3|AlCl₃|盐|#e8f4ff|20|Al3+:0.02,Cl-:0.02|||0|;硫酸铵溶液|(NH4)2SO4|(NH₄)₂SO₄|盐|#e8f4ff|20|NH4+:0.02,SO4:0.01|||0|;氯化铵溶液|NH4Cl|NH₄Cl|盐|#e8f4ff|20|NH4+:0.02,Cl-:0.02|||0|;硝酸铵溶液|NH4NO3|NH₄NO₃|盐|#e8f4ff|20|NH4+:0.02,NO3:0.02|||0|;硝酸银溶液|AgNO3|AgNO₃|盐|#e8f4ff|20|Ag+:0.02,NO3:0.02|||0|;硫酸锌溶液|ZnSO4|ZnSO₄|盐|#e8f4ff|20|Zn2+:0.02,SO4:0.01|||0|;硝酸铝溶液|Al(NO3)3|Al(NO₃)₃|盐|#e8f4ff|20|Al3+:0.02,NO3:0.02|||0|;氯化钡溶液|BaCl2|BaCl₂|盐|#e8f4ff|20|Ba2+:0.02,Cl-:0.02|||0|;浓盐酸|HCl|HCl|酸碱|#e8f4ff|10|H+:0.1,Cl-:0.1|||0|;硝酸钡溶液|Ba(NO3)2|Ba(NO₃)₂|盐|#e8f4ff|20|Ba2+:0.02,NO3:0.02|||0|;浓硝酸|HNO3|HNO₃|酸碱|#e8f4ff|10|H+:0.08,NO3:0.08|||0|;稀硝酸|HNO3|HNO₃|酸碱|#e8f4ff|20|H+:0.02,NO3:0.02|||0|;稀醋酸|CH3COOH|CH₃COOH|酸碱|#e8f4ff|20|CH3COOH:0.03|||0|;氢氧化钡溶液|Ba(OH)2|Ba(OH)₂|酸碱|#e8f4ff|20|Ba2+:0.004,OH-:0.008|||0|;硅酸钠溶液|Na2SiO3|Na₂SiO₃|盐|#e8f4ff|20|Na+:0.02,SiO3:0.01|||0|;氨水|NH3·H2O|NH₃·H₂O|酸碱|#e8f4ff|20|NH3:0.02|||0|;碳酸氢钙|Ca(HCO3)2|Ca(HCO₃)₂|盐|#e8f4ff|20|Ca2+:0.02,HCO3:0.02|||0|;醋酸钠溶液|CH3COONa|CH₃COONa|盐|#e8f4ff|20|Na+:0.02,CH3COO-:0.02|||0|;硫化钠溶液|Na2S|Na₂S|盐|#e8f4ff|20|Na+:0.02,S2-:0.01|||0|;碳酸氢铵溶液|NH4HCO3|NH₄HCO₃|盐|#e8f4ff|20|NH4+:0.02,HCO3:0.02|||0|;碳酸铵溶液|(NH4)2CO3|(NH₄)₂CO₃|盐|#e8f4ff|20|NH4+:0.02,CO3:0.01|||0|;碘水|I2|I₂|氧化|#8a5a2a|20|I2:0.0005|||0|;双氧水|H2O2|H₂O₂|氧化|#e8f4ff|20|H2O2:0.01|||0|;硫酸锰溶液|MnSO4|MnSO₄|盐|#e8f4ff|20|Mn2+:0.02,SO4:0.01|||0|;乙醇|C2H5OH|C₂H₅OH|有机|#e8f4ff|20|C2H5OH:0.02|||0|;次氯酸钠|NaClO|NaClO|氧化|#e8f4ff|20|Na+:0.02,ClO-:0.02|||0|;淀粉溶液|(C6H10O5)n|(C₆H₁₀O₅)ₙ|指示|#eef4ff|2|-|||1|starch;硼酸溶液|H3BO3|H₃BO₃|酸碱|#e8f4ff|20|-|||0|;碘化钠溶液|NaI|NaI|盐|#e8f4ff|20|Na+:0.02,I-:0.02|||0|;溴化钠溶液|NaBr|NaBr|盐|#e8f4ff|20|Na+:0.02,Br-:0.02|||0|;汽油|C8H18|C₈H₁₈|有机|#e8f4ff|20|-|||4|;品红溶液|C20H19N3|C₂₀H₁₉N₃|指示|#c2185b|2|-|||1|litmus;氯化钙溶液|CaCl2|CaCl₂|盐|#e8f4ff|20|Ca2+:0.02,Cl-:0.02|||0|;硬水|Ca(HCO3)2|Ca(HCO₃)₂|盐|#e8f4ff|20|Ca2+:0.0002,HCO3:0.0002|||0|;自来水|H2O|H₂O|其他|#e8f4ff|20|-|||0|;葡萄糖溶液|C6H12O6|C₆H₁₂O₆|有机|#e8f4ff|20|C6H12O6:0.01|||0|;碳酸氢钡溶液|Ba(HCO3)2|Ba(HCO₃)₂|盐|#e8f4ff|20|Ba2+:0.02,HCO3:0.02|||0|;次氯酸钙溶液|Ca(ClO)2|Ca(ClO)₂|氧化|#e8f4ff|20|Ca2+:0.02,ClO-:0.02|||0|;碳酸氢钾溶液|KHCO3|KHCO₃|盐|#e8f4ff|20|K+:0.02,HCO3:0.02|||0|;碳酸钾溶液|K2CO3|K₂CO₃|盐|#e8f4ff|20|K+:0.02,CO3:0.01|||0|;硝酸钙溶液|Ca(NO3)2|Ca(NO₃)₂|盐|#e8f4ff|20|Ca2+:0.02,NO3:0.02|||0|;磷酸|H3PO4|H₃PO₄|酸碱|#e8f4ff|20|H3PO4:0.02|||0|;硝酸铅溶液|Pb(NO3)2|Pb(NO₃)₂|盐|#e8f4ff|20|Pb2+:0.02,NO3:0.02|||0|;甲基橙|C14H14N3SO3Na|C₁₄H₁₄N₃SO₃Na|指示|#e88a2a|2|-|||1|litmus;氯化锌溶液|ZnCl2|ZnCl₂|盐|#e8f4ff|20|Zn2+:0.02,Cl-:0.02|||0|", 气字="一氧化碳气囊|CO|CO|其他|#cfe6f7|0.01|-||CO|0|;二氧化碳|CO2|CO₂|其他|#cfe6f7|0.01|-||CO2|0|;氢气气囊|H2|H₂|其他|#cfe6f7|0.01|-||H2|0|;氨气气囊|NH3|NH₃|其他|#cfe6f7|0.01|-||NH3|0|;氧气|O2|O₂|其他|#cfe6f7|0.01|-||O2|0|;氧气气囊|O2|O₂|其他|#cfe6f7|0.01|-||O2|0|;氖气|Ne|Ne|其他|#cfe6f7|0.01|-||Ne|0|;氟气|F2|F₂|其他|#d7e6a0|0.01|-||F2|0|;氟气气囊|F2|F₂|其他|#d7e6a0|0.01|-||F2|0|;氢气|H2|H₂|其他|#cfe6f7|0.01|-||H2|0|;硫化氢|H2S|H₂S|其他|#cfe6f7|0.01|-||H2S|0|;硫化氢气囊|H2S|H₂S|其他|#cfe6f7|0.01|-||H2S|0|;氯化氢|HCl|HCl|其他|#cfe6f7|0.01|-||HCl|0|;氯化氢气囊|HCl|HCl|其他|#cfe6f7|0.01|-||HCl|0|;氦气|He|He|其他|#cfe6f7|0.01|-||He|0|;氦气气囊|He|He|其他|#cfe6f7|0.01|-||He|0|;氮气|N2|N₂|其他|#cfe6f7|0.01|-||N2|0|;氮气气囊|N2|N₂|其他|#cfe6f7|0.01|-||N2|0|;氩气气囊|Ar|Ar|其他|#cfe6f7|0.01|-||Ar|0|;氖气气囊|Ne|Ne|其他|#cfe6f7|0.01|-||Ne|0|;氨气|NH3|NH₃|其他|#cfe6f7|0.01|-||NH3|0|;一氧化碳|CO|CO|其他|#cfe6f7|0.01|-||CO|0|;一氧化氮|NO|NO|其他|#cfe6f7|0.01|-||NO|0|;一氧化氮气囊|NO|NO|其他|#cfe6f7|0.01|-||NO|0|;二氧化氮|NO2|NO₂|其他|#b96a3f|0.01|-||NO2|0|;二氧化氮气囊|NO2|NO₂|其他|#b96a3f|0.01|-||NO2|0|;氩气|Ar|Ar|其他|#cfe6f7|0.01|-||Ar|0|;二氧化硫|SO2|SO₂|其他|#cfe6f7|0.01|-||SO2|0|;二氧化硫气囊|SO2|SO₂|其他|#cfe6f7|0.01|-||SO2|0|;空气|Air|空气|其他|#cfe6f7|0.01|-||Air|0|;空气气囊|Air|空气|其他|#cfe6f7|0.01|-||Air|0|;甲烷|CH4|CH₄|其他|#cfe6f7|0.01|-||CH4|0|;甲烷气囊|CH4|CH₄|其他|#cfe6f7|0.01|-||CH4|0|;二氧化碳气囊|CO2|CO₂|其他|#cfe6f7|0.01|-||CO2|0|;乙烯|CH2=CH2|CH₂=CH₂|其他|#cfe6f7|0.01|-||CH2=CH2|0|;乙烯气囊|CH2=CH2|CH₂=CH₂|其他|#cfe6f7|0.01|-||CH2=CH2|0|", 离字="Al3+|Al|Al³⁺|3;Pb2+|Pb|Pb²⁺|2;Li+|Li|Li⁺|1;S2-|S|S²⁻|-2;ClO-|ClO|ClO⁻|-1;ClO3-|ClO3|ClO₃⁻|-1;SiO3|SiO3|SiO₃²⁻|-2;PO4|PO4|PO₄³⁻|-3;HSO4|HSO4|HSO₄⁻|-1;HSO3|HSO3|HSO₃⁻|-1;C17H35COO-|C17H35COO|C₁₇H₃₅COO⁻|-1";
const 数=x=>+x||0;
const 拆=(s,k)=>s.split(';').filter(Boolean).map((v,i)=>{
 const [名,原,显,类,色,量,水,固相,气相,旗,指]=v.split('|'), f=数(旗), aq={};
 if(水&&水!=='-') 水.split(',').forEach(x=>{const [a,b]=x.split(':');if(a)aq[a]=数(b)});
 return {id:'x_'+['s','l','g'][k>>1]+'_'+i,name:名,formula:显,formulaRaw:原,cat:类,kind:k===固?'solid':k===液?'liquid':'gas',color:色,dose:数(量),amt:数(量),aq:aq,solid:固相||undefined,gas:气相||undefined,ind:指?{[指]:1}:undefined,fixed:!!(f&1),nowater:!!(f&4)};
});
const 总=[...拆(字,固),...拆(液字,液),...拆(气字,气)];
const 种={};
总.forEach(r=>{
 if(r.solid) 种[r.solid]={f:r.formula,raw:r.solid,q:0};
 if(r.gas&&r.gas!=='Air') 种[r.gas]={f:r.formula,raw:r.gas,q:0};
 if(r.kind==='liquid'&&r.formulaRaw&&!/[%·/]/.test(r.formulaRaw)) 种[r.formulaRaw]={f:r.formula,raw:r.formulaRaw,q:0};
});
种.Air={f:'空气',raw:'Air',q:0};
离字.split(';').filter(Boolean).forEach(v=>{const [k,原,显,q]=v.split('|');种[k]={f:显,raw:原,q:数(q)}});
const 镜=new Proxy(总,{get(t,k){return k==='byKind'?t.reduce((a,r)=>(a[r.kind]=(a[r.kind]||0)+1,a),{}):Reflect.get(t,k)}});
Object.defineProperty(window,神,{value:镜,configurable:true});
window.__EXTRA_REAGENTS__=window[神];
window.__EXTRA_SPECIES__=种;
})();

/* ============================================================
   独立扩充试剂库（化学事实整理，不复制第三方目录）
   目标：补齐锂/铯/锶/镍/钴/锡等常见盐类、分析试剂、
   有机溶剂与稀有气体，让试剂架覆盖更完整的无机/有机体系。
   ============================================================ */
(()=>{
 const extra=window.__EXTRA_REAGENTS__, species=window.__EXTRA_SPECIES__;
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
})();


