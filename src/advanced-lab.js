/* Advanced lab: titration, thermodynamics/kinetics, hazardous-reagent safety. */
(() => {
  'use strict';
  const boot = () => {
    const lab = window.__lab;
    if (!lab) { setTimeout(boot, 80); return; }
    const state = lab.state;
    const R = 8.314;
    const THERMO_ENGINE = window.ChemThermo;
    const DOM_CACHE = new Map();
    const $ = id => {
      const cached = DOM_CACHE.get(id);
      if (cached && cached.isConnected) return cached;
      const el = document.getElementById(id);
      if (el) DOM_CACHE.set(id, el);
      else DOM_CACHE.delete(id);
      return el;
    };
    const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
    const number = (v, fallback) => Number.isFinite(+v) ? +v : fallback;
    const beakerTemp = b => b && Number.isFinite(+b.temp) ? +b.temp : 25;
    const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

    const THERMO = {
      neutral: {label:'中和：H⁺ + OH⁻ → H₂O', dH:-57.3, dS:80, Ea:10, order:2, tag:'中和', note:'强酸强碱中和的经典放热反应。'},
      nh3_h: {label:'氨与酸：NH₃ + H⁺ → NH₄⁺', dH:-52, dS:50, Ea:12, order:2, tag:'中和', note:'氨被酸吸收，生成铵盐。'},
      acetic_oh: {label:'醋酸与碱：CH₃COOH + OH⁻ → CH₃COO⁻ + H₂O', dH:-55, dS:70, Ea:12, order:2, tag:'中和', note:'弱酸被强碱中和，生成醋酸盐。'},
      acetate_h: {label:'醋酸根质子化：CH₃COO⁻ + H⁺ → CH₃COOH', dH:-5, dS:10, Ea:8, order:2, tag:'平衡', note:'强酸把醋酸根转化为醋酸。'},
      carbonate_h: {label:'碳酸根质子化：CO₃²⁻ + H⁺ → HCO₃⁻', dH:-20, dS:80, Ea:15, order:2, tag:'平衡', note:'碳酸根结合质子，生成碳酸氢根。'},
      bicarbonate_h: {label:'碳酸氢根分解：HCO₃⁻ + H⁺ → H₂O + CO₂↑', dH:-15, dS:120, Ea:20, order:2, tag:'气体', note:'产生 CO₂ 气体，熵增明显。'},
      caco3_h: {label:'大理石与酸：CaCO₃ + 2H⁺ → Ca²⁺ + H₂O + CO₂↑', dH:-25, dS:100, Ea:25, order:2, tag:'气体', note:'固体溶解并放出 CO₂。'},
      caco3p_h: {label:'碳酸钙沉淀与酸：CaCO₃ + 2H⁺ → Ca²⁺ + H₂O + CO₂↑', dH:-25, dS:100, Ea:25, order:2, tag:'气体', note:'白色沉淀溶解并放出 CO₂。'},
      cuco3_h: {label:'碳酸铜与酸：CuCO₃ + 2H⁺ → Cu²⁺ + H₂O + CO₂↑', dH:-25, dS:95, Ea:25, order:2, tag:'气体', note:'蓝绿色沉淀溶解并冒泡。'},
      baco3_h: {label:'碳酸钡与酸：BaCO₃ + 2H⁺ → Ba²⁺ + H₂O + CO₂↑', dH:-25, dS:95, Ea:25, order:2, tag:'气体', note:'白色沉淀溶解并放出 CO₂。'},
      baso3_h: {label:'亚硫酸钡与酸：BaSO₃ + 2H⁺ → Ba²⁺ + SO₂↑ + H₂O', dH:-20, dS:110, Ea:25, order:2, tag:'气体', note:'放出有刺激性气味的 SO₂。'},
      fe_h: {label:'铁与酸：Fe + 2H⁺ → Fe²⁺ + H₂↑', dH:-80, dS:40, Ea:35, order:2, tag:'置换', note:'铁表面产生氢气，反应速率受酸浓度影响。'},
      zn_h: {label:'锌与酸：Zn + 2H⁺ → Zn²⁺ + H₂↑', dH:-120, dS:30, Ea:30, order:2, tag:'置换', note:'锌粒表面产生大量氢气。'},
      mg_h: {label:'镁与酸：Mg + 2H⁺ → Mg²⁺ + H₂↑', dH:-200, dS:40, Ea:25, order:2, tag:'置换', note:'镁条快速溶解并剧烈冒泡。'},
      fe_cu: {label:'铁置换铜：Fe + Cu²⁺ → Fe²⁺ + Cu', dH:-150, dS:20, Ea:20, order:2, tag:'氧化还原', note:'铁表面析出红色铜。'},
      zn_cu: {label:'锌置换铜：Zn + Cu²⁺ → Zn²⁺ + Cu', dH:-200, dS:20, Ea:20, order:2, tag:'氧化还原', note:'锌粒表面析出红色铜。'},
      mg_cu: {label:'镁置换铜：Mg + Cu²⁺ → Mg²⁺ + Cu', dH:-300, dS:30, Ea:15, order:2, tag:'氧化还原', note:'镁条置换出红色铜。'},
      fe_ag: {label:'铁置换银：Fe + 2Ag⁺ → Fe²⁺ + 2Ag', dH:-150, dS:20, Ea:20, order:2, tag:'氧化还原', note:'铁钉表面析出银白色金属。'},
      cu_ag: {label:'铜置换银：Cu + 2Ag⁺ → Cu²⁺ + 2Ag', dH:-100, dS:20, Ea:22, order:2, tag:'氧化还原', note:'铜片表面析出银白色晶体。'},
      fe_fe3: {label:'铁还原铁(III)：Fe + 2Fe³⁺ → 3Fe²⁺', dH:-50, dS:10, Ea:18, order:2, tag:'氧化还原', note:'黄色变浅，生成浅绿色 Fe²⁺。'},
      cu_fe3: {label:'铜还原铁(III)：Cu + 2Fe³⁺ → Cu²⁺ + 2Fe²⁺', dH:-70, dS:10, Ea:20, order:2, tag:'氧化还原', note:'铜片溶解，黄色溶液变蓝绿色。'},
      h2o2_mno2: {label:'过氧化氢催化分解：2H₂O₂ → 2H₂O + O₂↑', dH:-98, dS:60, Ea:45, order:1, tag:'催化', note:'MnO₂ 降低活化能，反应速率显著提高。', slow:false},
      h2o2_fe2: {label:'过氧化氢氧化亚铁：H₂O₂ + 2Fe²⁺ + 2H⁺ → 2Fe³⁺ + 2H₂O', dH:-100, dS:50, Ea:35, order:2, tag:'氧化还原', note:'浅绿色迅速变黄。'},
      h2o2_i: {label:'过氧化氢氧化碘：H₂O₂ + 2I⁻ + 2H⁺ → I₂ + 2H₂O', dH:-100, dS:50, Ea:40, order:2, tag:'氧化还原', note:'无色溶液变为棕黄色。'},
      agcl: {label:'沉淀：Ag⁺ + Cl⁻ → AgCl↓', dH:-20, dS:-50, Ea:12, order:2, tag:'沉淀', note:'生成白色氯化银沉淀。'},
      baso4: {label:'沉淀：Ba²⁺ + SO₄²⁻ → BaSO₄↓', dH:-20, dS:-50, Ea:12, order:2, tag:'沉淀', note:'生成白色硫酸钡沉淀。'},
      baco3: {label:'沉淀：Ba²⁺ + CO₃²⁻ → BaCO₃↓', dH:-20, dS:-50, Ea:12, order:2, tag:'沉淀', note:'生成白色碳酸钡沉淀。'},
      caco3p: {label:'沉淀：Ca²⁺ + CO₃²⁻ → CaCO₃↓', dH:-20, dS:-50, Ea:12, order:2, tag:'沉淀', note:'溶液变浑浊，出现白色沉淀。'},
      cuco3: {label:'沉淀：Cu²⁺ + CO₃²⁻ → CuCO₃↓', dH:-20, dS:-50, Ea:12, order:2, tag:'沉淀', note:'出现蓝绿色沉淀。'},
      cuoh2: {label:'沉淀：Cu²⁺ + 2OH⁻ → Cu(OH)₂↓', dH:-25, dS:-60, Ea:12, order:2, tag:'沉淀', note:'出现蓝色絮状沉淀。'},
      feoh3: {label:'沉淀：Fe³⁺ + 3OH⁻ → Fe(OH)₃↓', dH:-25, dS:-60, Ea:12, order:2, tag:'沉淀', note:'出现红褐色沉淀。'},
      feoh2: {label:'沉淀：Fe²⁺ + 2OH⁻ → Fe(OH)₂↓', dH:-25, dS:-60, Ea:12, order:2, tag:'沉淀', note:'出现白色沉淀，迅速变灰绿。'},
      mgoh2: {label:'沉淀：Mg²⁺ + 2OH⁻ → Mg(OH)₂↓', dH:-25, dS:-60, Ea:12, order:2, tag:'沉淀', note:'出现白色沉淀。'},
      ester: {label:'酯化：CH₃COOH + C₂H₅OH ⇌ CH₃COOC₂H₅ + H₂O', dH:-5, dS:10, Ea:60, order:2, tag:'有机', note:'酸催化、加热下缓慢生成乙酸乙酯。', slow:true},
      tollens_acetaldehyde: {label:'银镜反应：乙醛 + 银氨溶液', dH:-100, dS:30, Ea:55, order:2, tag:'有机', note:'水浴加热后出现银镜。', slow:true},
      tollens_glucose: {label:'银镜反应：葡萄糖 + 银氨溶液', dH:-100, dS:30, Ea:55, order:2, tag:'有机', note:'葡萄糖把银氨溶液还原成银镜。', slow:true},
      fe_rust: {label:'铁生锈：4Fe + 3O₂ + 2H₂O → 2Fe₂O₃·xH₂O', dH:-400, dS:-100, Ea:50, order:2, tag:'氧化', note:'缓慢的放热氧化过程，受水和氧气共同影响。', slow:true},
      co2_oh: {label:'CO₂ 吸收：CO₂ + 2OH⁻ → CO₃²⁻ + H₂O', dH:-50, dS:20, Ea:15, order:2, tag:'吸收', note:'CO₂ 被碱液吸收。'},
      so2_oh: {label:'SO₂ 吸收：SO₂ + 2OH⁻ → SO₃²⁻ + H₂O', dH:-60, dS:20, Ea:15, order:2, tag:'吸收', note:'SO₂ 被碱液吸收。'},
      nacl_dissolve: {label:'溶解：NaCl(s) → Na⁺ + Cl⁻', dH:4, dS:10, Ea:8, order:1, tag:'溶解', note:'溶解过程以熵驱动为主。'}
    };

    const TITRATION_SYSTEMS = {
      sa_sb: {label:'强酸 → 强碱（HCl / NaOH）', analyte:{name:'盐酸', kind:'strongAcid', pKa:null}, titrant:{name:'氢氧化钠'}},
      sb_sa: {label:'强碱 → 强酸（NaOH / HCl）', analyte:{name:'氢氧化钠', kind:'strongBase', pKb:null}, titrant:{name:'盐酸'}},
      wa_sb: {label:'弱酸 → 强碱（CH₃COOH / NaOH）', analyte:{name:'醋酸', kind:'weakAcid', pKa:4.76}, titrant:{name:'氢氧化钠'}},
      wb_sa: {label:'弱碱 → 强酸（NH₃ / HCl）', analyte:{name:'氨水', kind:'weakBase', pKb:4.75}, titrant:{name:'盐酸'}}
    };

    const HAZ = {
      corrosive: {label:'腐蚀性', cls:'corrosive', short:'腐', tip:'强酸、强碱或强氧化性酸，接触组织会造成损伤。'},
      toxic: {label:'毒性', cls:'toxic', short:'毒', tip:'吸入、摄入或皮肤接触可能造成健康风险。'},
      flammable: {label:'易燃', cls:'flammable', short:'燃', tip:'蒸气或粉尘可能被点火源引燃。'},
      oxidizer: {label:'氧化性', cls:'oxidizer', short:'氧', tip:'可促进燃烧或与还原性物质发生剧烈反应。'},
      gas: {label:'气体', cls:'gas', short:'气', tip:'气体或挥发性物质，需要在通风条件下处理。'},
      waterReactive: {label:'遇水反应', cls:'corrosive', short:'水', tip:'遇水可能剧烈反应、放热或产生可燃气体，禁止直接接触水。'},
      irritant: {label:'刺激性', cls:'toxic', short:'刺', tip:'粉尘或蒸气可能刺激呼吸道、眼睛和皮肤。'}
    };

    const flammableNames = /(乙醇|乙醚|丙酮|甲醇|石油醚|煤油|松节油|苯乙烯|丙烯酸|乙酸乙酯|乙酸酐|正己烷|环己烷|四氢呋喃|液体石蜡|白磷|镁粉|铝粉|硫粉|金属钠|钠块|钾块|锂片|二硫化碳|环氧丙烷|环氧氯丙烷|环氧乙烷|丙烯腈|乙二胺|三乙胺|二乙烯三胺|正戊烷|正庚烷|正辛烷|正癸烷|异辛烷|环戊烷|甲基环己烷|正戊醇|异丁醇|叔丁醇|正己醇|正辛醇|环己醇|环己酮|2-丁酮|丁酮|甲基异丁基酮|丙醛|丁醛|糠醛|苯甲醇|苯甲醚|苯乙醚|氯苯|溴苯|碘苯|硝基甲烷|硝基乙烷|乙酸甲酯|乙酸丙酯|乙酸异丙酯|乙酸丁酯|乙酸异戊酯|乙酸苄酯|乙酸苯酯|甲酸甲酯|甲酸乙酯|丙酸乙酯|丁酸乙酯|苯甲酸甲酯|苯甲酸乙酯|甲基丙烯酸|丙烯酸丁酯|甲基叔丁基醚|二异丙醚|乙二醇单甲醚|乙二醇单丁醚|乙二醇二甲醚|二氧六环|磷酸三丁酯|柠檬烯|氯甲烷|氯乙烯|偏二氯乙烯|二甲醚|甲硫醇|甲胺|乙胺|四氟乙烯|丙二烯|丁烯|环丙烷|环丁烷|异戊二烯|新戊烷|乙硼烷|锗烷)/;
    const toxicNames = /(氯化汞|碘化汞|硝酸铅|铬酸铅|重铬酸|铬酸|苯胺|硝基苯|甲醛|苯|甲苯|二甲苯|四氯乙烯|三氯甲烷|二氯甲烷|甲醇|乙腈|吡啶|硫氰酸|氰化|三氧化二砷|砷酸|亚砷酸|胂|硒化氢|氟化氢|镉|汞|铍)/;
    const oxidizerNames = /(高锰酸|重铬酸|铬酸|过硫酸|过碳酸|过硼酸|高碘酸|高氯酸|氯酸|硝酸|过氧化氢|次氯酸|溴酸钠|二氧化氯|三氧化铬|五氧化二钒|硫酸铈|过氧化钡|过氧化镁|过氧化锌)/;
    const corrosiveNames = /^(稀盐酸|浓盐酸|稀硫酸|浓硫酸|稀硝酸|浓硝酸|高氯酸|氢溴酸|氢碘酸|氢氟酸|浓氢氟酸|铬酸溶液|氢氧化|氨水|浓氨水|硫化铵|硫氢化钠|次氯酸|发烟硫酸|发烟硝酸|王水|浓磷酸|氯酸溶液|溴酸溶液|碘酸溶液|三氟甲磺酸|三氟乙酸|氟化氢|溴化氢|碘化氢|氯化氢|四氯化钛|四氯化锡|四氯化硅|三氯化磷|三氯氧磷|二氯亚砜|五氯化磷|三氟化氯|四氧化二氮|液溴)/;
    const toxicGasNames = /(氯气|氟气|硫化氢|二氧化硫|二氧化氮|一氧化氮|磷化氢|硅烷|光气|氰化氢|氰气|氨气|二氧化氯|四氧化二氮|氟化氢|溴化氢|碘化氢|硒化氢|胂|锗烷|乙硼烷|二硫化碳|三氟化氯|六氟化钨|甲硫醇)/;

    // 名称正则只能做兜底；这些是已知会漏检/误判的常见试剂，按名称补正。
    const HAZARD_OVERRIDES = Object.create(null);
    [
      ['氯水', ['corrosive','toxic']],
      ['氯化氢', ['corrosive','toxic']],
      ['氯化氢气囊', ['corrosive','toxic']],
      ['一氧化碳', ['toxic']],
      ['一氧化碳气囊', ['toxic']],
      ['金属钠', ['flammable','waterReactive']],
      ['钠', ['flammable','waterReactive']],
      ['钠块', ['flammable','waterReactive']],
      ['锂', ['flammable','waterReactive']],
      ['锂片', ['flammable','waterReactive']],
      ['红磷', ['flammable']],
      ['短镁条', ['flammable']],
      ['汽油', ['flammable']],
      ['四氯化碳', ['toxic']],
      ['过氧化钠', ['oxidizer','corrosive','waterReactive']],
      ['过氧化钠粉末', ['oxidizer','corrosive','waterReactive']],
      ['过氧化钙', ['oxidizer','irritant']],
      ['溴酸钾', ['oxidizer','toxic']],
      ['碘酸钾', ['oxidizer','irritant']],
      ['亚硝酸钠', ['oxidizer','toxic']],
      ['亚硝酸钾', ['oxidizer','toxic']],
      ['硫化钠', ['corrosive','toxic']],
      ['硫化钠溶液', ['corrosive','toxic']],
      ['氟化钠', ['toxic']],
      ['氟化钠溶液', ['toxic']],
      ['氟化钾溶液', ['toxic']],
      ['氧化汞', ['toxic']],
      ['硝酸银', ['oxidizer','corrosive','toxic']],
      ['硝酸银溶液', ['oxidizer','corrosive','toxic']],
      ['铅', ['toxic']],
      ['氧化铅', ['toxic']],
      ['碳酸铅', ['toxic']],
      ['硝酸铅', ['oxidizer','toxic']],
      ['硝酸铅溶液', ['oxidizer','toxic']],
      ['重铬酸钾晶体', ['oxidizer','toxic']],
      ['高氯酸钾', ['oxidizer']],
      ['氯酸钾', ['oxidizer']],
      ['硝酸铵', ['oxidizer']],
      ['苯甲酸', []],
      ['苯甲酸钠', []],
      ['苯甲酸溶液', []],
      // e3 扩充批次（v1.6.0）危险分类补正
      ['金属钾', ['flammable', 'waterReactive', 'corrosive']],
      ['钙', ['flammable', 'waterReactive']],
      ['锶', ['flammable', 'waterReactive']],
      ['钡', ['flammable', 'waterReactive', 'toxic']],
      ['钛粉', ['flammable']],
      ['三氧化铬', ['oxidizer', 'corrosive', 'toxic']],
      ['五氧化二钒', ['oxidizer', 'toxic']],
      ['氧化铍', ['toxic']],
      ['三氧化二砷', ['toxic']],
      ['氧化镉', ['toxic']],
      ['镉粒', ['toxic']],
      ['氯化镉', ['toxic']],
      ['硝酸镉', ['oxidizer', 'toxic']],
      ['硫酸镉', ['toxic']],
      ['碳酸镉', ['toxic']],
      ['氢氧化镉', ['toxic']],
      ['硫化镉', ['toxic']],
      ['碘化镉', ['toxic']],
      ['氯化镉溶液', ['toxic']],
      ['硝酸镉溶液', ['toxic']],
      ['硫酸镉溶液', ['toxic']],
      ['汞', ['toxic']],
      ['氯化汞', ['toxic']],
      ['氯化亚汞', ['toxic']],
      ['溴化汞', ['toxic']],
      ['硝酸汞', ['oxidizer', 'toxic']],
      ['硝酸亚汞', ['toxic']],
      ['硫酸汞', ['toxic']],
      ['氯化汞溶液', ['toxic']],
      ['硝酸汞溶液', ['toxic']],
      ['氰化钠', ['toxic']],
      ['氰化钾', ['toxic']],
      ['氟化铵', ['corrosive', 'toxic']],
      ['氟化氢铵', ['corrosive', 'toxic']],
      ['浓氢氟酸', ['corrosive', 'toxic']],
      ['发烟硫酸', ['corrosive', 'oxidizer']],
      ['发烟硝酸', ['corrosive', 'oxidizer']],
      ['王水', ['corrosive', 'oxidizer']],
      ['浓磷酸', ['corrosive']],
      ['高氯酸铵', ['oxidizer']],
      ['高氯酸钠', ['oxidizer']],
      ['氯酸钠', ['oxidizer', 'toxic']],
      ['亚氯酸钠', ['oxidizer', 'toxic']],
      ['溴酸钠', ['oxidizer']],
      ['碘酸钠', ['oxidizer']],
      ['高锰酸钠', ['oxidizer']],
      ['过硫酸钠', ['oxidizer']],
      ['过氧化钡', ['oxidizer', 'irritant']],
      ['过氧化镁', ['oxidizer', 'irritant']],
      ['过氧化锌', ['oxidizer', 'irritant']],
      ['硫酸铈', ['oxidizer']],
      ['硫酸铈溶液', ['oxidizer']],
      ['三氯化磷', ['corrosive', 'waterReactive']],
      ['三氯氧磷', ['corrosive', 'waterReactive']],
      ['二氯亚砜', ['corrosive', 'waterReactive']],
      ['五氯化磷', ['corrosive', 'waterReactive']],
      ['四氯化钛', ['corrosive', 'waterReactive']],
      ['四氯化锡', ['corrosive', 'waterReactive']],
      ['四氯化硅', ['corrosive', 'waterReactive']],
      ['三氟乙酸', ['corrosive']],
      ['三氟甲磺酸', ['corrosive']],
      ['液溴', ['corrosive', 'toxic']],
      ['硫化钾溶液', ['corrosive', 'toxic']],
      ['氟化氢', ['corrosive', 'toxic']],
      ['溴化氢', ['corrosive', 'toxic']],
      ['碘化氢', ['corrosive', 'toxic']],
      ['二氧化氯', ['oxidizer', 'toxic']],
      ['四氧化二氮', ['oxidizer', 'toxic', 'corrosive']],
      ['氰化氢', ['toxic']],
      ['氰气', ['toxic']],
      ['光气', ['toxic']],
      ['胂', ['toxic']],
      ['硒化氢', ['toxic']],
      ['乙硼烷', ['flammable', 'toxic']],
      ['锗烷', ['flammable', 'toxic']],
      ['三氟化氯', ['oxidizer', 'corrosive']],
      ['六氟化钨', ['corrosive', 'toxic']],
      ['环氧乙烷', ['flammable', 'toxic']],
      ['氯甲烷', ['flammable', 'toxic']],
      ['氯乙烯', ['flammable', 'toxic']],
      ['偏二氯乙烯', ['flammable', 'toxic']],
      ['二甲醚', ['flammable']],
      ['甲硫醇', ['flammable', 'toxic']],
      ['甲胺', ['flammable', 'corrosive']],
      ['二甲胺', ['flammable', 'corrosive']],
      ['三甲胺', ['flammable', 'corrosive']],
      ['乙胺', ['flammable', 'corrosive']]
    ].forEach(function(pair){ HAZARD_OVERRIDES[pair[0]]=pair[1]; });

    const HAZARD_CACHE = new Map();
    function hazardFor(r) {
      if (!r) return [];
      if (HAZARD_CACHE.has(r.id)) return HAZARD_CACHE.get(r.id);
      const n = (r.name || '').trim();
      const out = [];
      const override = HAZARD_OVERRIDES[n];
      if (override) {
        override.forEach(function(t){ out.push(t); });
      } else {
        if (corrosiveNames.test(n)) out.push('corrosive');
        if (toxicNames.test(n)) out.push('toxic');
        if (flammableNames.test(n)) out.push('flammable');
        if (oxidizerNames.test(n)) out.push('oxidizer');
      }
      if (r.kind === 'gas') out.push('gas');
      if (r.kind === 'gas' && toxicGasNames.test(n)) out.push('toxic');
      const types = Array.from(new Set(out));
      HAZARD_CACHE.set(r.id, types);
      return types;
    }

    function requiredFor(types) {
      const irritant = types.indexOf('irritant') >= 0;
      const waterReactive = types.indexOf('waterReactive') >= 0;
      return {
        goggles: types.indexOf('corrosive') >= 0 || types.indexOf('toxic') >= 0 || irritant || waterReactive,
        gloves: types.indexOf('corrosive') >= 0 || types.indexOf('toxic') >= 0 || irritant || waterReactive,
        hood: types.indexOf('gas') >= 0 || types.indexOf('toxic') >= 0 || types.indexOf('corrosive') >= 0,
        noIgnition: types.indexOf('flammable') >= 0
      };
    }

    const safety = {goggles:false, gloves:false, hood:false, noIgnition:false};
    const approved = new Set();
    let pendingHazard = null;

    // ---------- shell ----------
    const head = document.querySelector('.head-actions');
    const entry = document.createElement('button');
    entry.type = 'button';
    entry.id = 'advancedBtn';
    entry.className = 'btn ghost';
    entry.textContent = '高级实验';
    entry.title = '滴定曲线、热力学/动力学与危险试剂安全';
    if (head) head.insertBefore(entry, head.querySelector('#reportBtn') || head.firstChild);

    const shell = document.createElement('div');
    shell.id = 'advancedLab';
    shell.className = 'adv-overlay';
    shell.setAttribute('role', 'dialog');
    shell.setAttribute('aria-modal', 'true');
    shell.setAttribute('aria-labelledby', 'advTitle');
    shell.setAttribute('aria-hidden', 'true');
    shell.innerHTML = `
      <div class="adv-card" tabindex="-1">
        <div class="adv-head">
          <div><h3 id="advTitle">高级实验</h3><div class="sub">TITRATION · THERMODYNAMICS · CALORIMETRY · SAFETY</div></div>
          <button id="advClose" class="btn ghost" type="button">关闭</button>
        </div>
        <div class="adv-tabs" role="tablist" aria-label="高级实验功能">
          <button class="adv-tab on" type="button" role="tab" aria-selected="true" aria-controls="advPanelTitration" id="advTabTitration" data-adv-tab="titration">滴定曲线</button>
          <button class="adv-tab" type="button" role="tab" aria-selected="false" aria-controls="advPanelThermo" id="advTabThermo" data-adv-tab="thermo">热力学 / 动力学</button>
          <button class="adv-tab" type="button" role="tab" aria-selected="false" aria-controls="advPanelCalorimetry" id="advTabCalorimetry" data-adv-tab="calorimetry">量热 / 相变</button>
          <button class="adv-tab" type="button" role="tab" aria-selected="false" aria-controls="advPanelSafety" id="advTabSafety" data-adv-tab="safety">危险试剂</button>
        </div>
        <section class="adv-panel on" id="advPanelTitration" data-adv-panel="titration" role="tabpanel" aria-labelledby="advTabTitration">
          <p class="adv-note">独立酸碱滴定模型，用于观察 pH 突跃、终点与指示剂范围；不改变实验台上的烧杯。模型采用 25 °C、理想溶液近似。</p>
          <div class="adv-controls">
            <label class="adv-field"><span>滴定体系</span><select id="advTitSystem"></select></label>
            <label class="adv-field"><span>待测液体积 / mL</span><input id="advTitV0" type="number" min="10" max="100" step="5" value="25"></label>
            <label class="adv-field"><span>待测液浓度 / M</span><input id="advTitC0" type="number" min="0.01" max="1" step="0.01" value="0.1"></label>
            <label class="adv-field"><span>滴定剂浓度 / M</span><input id="advTitCt" type="number" min="0.01" max="1" step="0.01" value="0.1"></label>
          </div>
          <div class="adv-controls">
            <label class="adv-field"><span>步长 / mL</span><input id="advTitStep" type="number" min="0.1" max="5" step="0.1" value="0.5"></label>
            <div class="adv-field"><span>操作</span><div class="adv-actions" style="margin:0"><button id="advTitStart" class="adv-btn primary" type="button">开始 / 重置</button><button id="advTitOne" class="adv-btn" type="button">滴加一步</button></div></div>
            <div class="adv-field"><span>&nbsp;</span><div class="adv-actions" style="margin:0"><button id="advTitAuto" class="adv-btn" type="button">连续滴定</button><button id="advTitCsv" class="adv-btn" type="button">导出 CSV</button></div></div>
          </div>
          <div class="adv-chart-wrap"><canvas id="advTitChart" role="img" aria-label="滴定曲线"></canvas></div>
          <div class="adv-legend"><span><i style="background:#007aff"></i>pH 曲线</span><span><i style="background:#ff9f0a"></i>等当点</span><span><i style="background:#ff3b30"></i>当前滴加量</span></div>
          <div class="adv-metrics">
            <div class="adv-metric"><div class="k">当前 pH</div><div class="v" id="advTitPh">—</div></div>
            <div class="adv-metric"><div class="k">已滴加</div><div class="v" id="advTitVol">0.0 <small>mL</small></div></div>
            <div class="adv-metric"><div class="k">等当点</div><div class="v" id="advTitEq">— <small>mL</small></div></div>
            <div class="adv-metric"><div class="k">推荐指示剂</div><div class="v" id="advTitIndicator" style="font-size:13px">—</div></div>
          </div>
          <div class="adv-status" id="advTitStatus" role="status" aria-live="polite">选择体系后点击“开始 / 重置”。</div>
        </section>
        <section class="adv-panel" id="advPanelThermo" data-adv-panel="thermo" role="tabpanel" aria-labelledby="advTabThermo">
          <p class="adv-note">基于标准态估算的热力学与 Arrhenius 动力学模型：ΔG = ΔH − TΔS，K = exp(−ΔG/RT)，k = A·exp(−Ea/RT)。溶液项另算 Davies 活度系数、离子强度、过量混合焓与沸点升高；相变潜热和量热账本见“量热 / 相变”。</p>
          <div class="adv-controls">
            <label class="adv-field"><span>烧杯</span><select id="advThermoBeaker"><option value="0">烧杯 A</option><option value="1">烧杯 B</option><option value="2">烧杯 C</option></select></label>
            <label class="adv-field"><span>反应模型</span><select id="advThermoReaction"><option value="auto">自动（最近反应）</option></select></label>
            <label class="adv-field"><span>图表</span><select id="advThermoChartMode"><option value="rate">速率–温度</option><option value="decay">浓度–时间</option><option value="gibbs">ΔG–温度</option><option value="arrhenius">ln k–1/T</option></select></label>
            <label class="adv-field"><span>活度模型</span><select id="advThermoActivity"><option value="davies">Davies（推荐）</option><option value="debye-huckel">扩展 Debye–Hückel</option><option value="ideal">理想溶液</option></select></label>
            <label class="adv-field"><span>温度 / °C</span><input id="advThermoTemp" type="range" min="0" max="100" step="1" value="25"><output id="advThermoTempOut" style="font-size:11px;color:#6e6e73">25 °C</output></label>
          </div>
          <div class="adv-actions"><button id="advThermoApply" class="adv-btn primary" type="button">应用到烧杯</button><button id="advThermoRefresh" class="adv-btn" type="button">刷新体系</button></div>
          <div class="adv-chart-wrap"><canvas id="advThermoChart" role="img" aria-label="热力学与动力学曲线"></canvas></div>
          <div class="adv-metrics">
            <div class="adv-metric"><div class="k">ΔH°</div><div class="v" id="advThDH">—</div></div>
            <div class="adv-metric"><div class="k">ΔS°</div><div class="v" id="advThDS">—</div></div>
            <div class="adv-metric"><div class="k">ΔG</div><div class="v" id="advThDG">—</div></div>
            <div class="adv-metric"><div class="k">平衡常数 K</div><div class="v" id="advThK">—</div></div>
            <div class="adv-metric"><div class="k">活化能 Ea</div><div class="v" id="advThEa">—</div></div>
            <div class="adv-metric"><div class="k">相对速率</div><div class="v" id="advThRate">—</div></div>
            <div class="adv-metric"><div class="k">半衰期估算</div><div class="v" id="advThHalf">—</div></div>
            <div class="adv-metric"><div class="k">反应级数</div><div class="v" id="advThHeat">—</div></div>
            <div class="adv-metric"><div class="k">离子强度 I</div><div class="v" id="advThI">—</div></div>
            <div class="adv-metric"><div class="k">平均活度系数 γ±</div><div class="v" id="advThGamma">—</div></div>
            <div class="adv-metric"><div class="k">活度 pH</div><div class="v" id="advThAH">—</div></div>
            <div class="adv-metric"><div class="k">过量混合焓</div><div class="v" id="advThMix">—</div></div>
            <div class="adv-metric"><div class="k">溶解焓</div><div class="v" id="advThSol">—</div></div>
            <div class="adv-metric"><div class="k">汽化潜热</div><div class="v" id="advThVap">—</div></div>
            <div class="adv-metric"><div class="k">沸点</div><div class="v" id="advThBp">—</div></div>
          </div>
          <div class="adv-status" id="advThermoStatus" role="status" aria-live="polite">先在实验台加入试剂，或直接使用示例中和反应观察模型。</div>
        </section>
        <section class="adv-panel" id="advPanelCalorimetry" data-adv-panel="calorimetry" role="tabpanel" aria-labelledby="advTabCalorimetry">
          <p class="adv-note">集总热容量热模型：热量 = 加热功率 × 时间，扣除牛顿散热后用于升温或汽化潜热。相变阶段温度停在沸点，体积按汽化焓减少；适合做能量守恒与相变平台观察。</p>
          <div class="adv-controls">
            <label class="adv-field"><span>烧杯</span><select id="advCalBeaker"><option value="0">烧杯 A</option><option value="1">烧杯 B</option><option value="2">烧杯 C</option></select></label>
            <label class="adv-field"><span>加热功率 / W</span><input id="advCalPower" type="number" min="0" max="3000" step="50" value="1800"></label>
            <label class="adv-field"><span>模拟时长 / s</span><input id="advCalDuration" type="number" min="5" max="300" step="5" value="60"></label>
            <label class="adv-field"><span>环境温度 / °C</span><input id="advCalAmbient" type="number" min="0" max="40" step="1" value="25"></label>
          </div>
          <div class="adv-actions"><button id="advCalRun" class="adv-btn primary" type="button">运行模拟</button><button id="advCalApply" class="adv-btn" type="button">应用末态</button><button id="advCalRefresh" class="adv-btn" type="button">刷新体系</button></div>
          <div class="adv-chart-wrap"><canvas id="advCalChart" role="img" aria-label="量热温度曲线"></canvas></div>
          <div class="adv-metrics">
            <div class="adv-metric"><div class="k">末温</div><div class="v" id="advCalTemp">—</div></div>
            <div class="adv-metric"><div class="k">输入热量</div><div class="v" id="advCalQin">—</div></div>
            <div class="adv-metric"><div class="k">散热</div><div class="v" id="advCalQloss">—</div></div>
            <div class="adv-metric"><div class="k">汽化潜热</div><div class="v" id="advCalQvap">—</div></div>
            <div class="adv-metric"><div class="k">逸散</div><div class="v" id="advCalQvent">—</div></div>
            <div class="adv-metric"><div class="k">显热</div><div class="v" id="advCalQsens">—</div></div>
            <div class="adv-metric"><div class="k">能量残差</div><div class="v" id="advCalResidual">—</div></div>
            <div class="adv-metric"><div class="k">蒸发量</div><div class="v" id="advCalEvap">—</div></div>
            <div class="adv-metric"><div class="k">沸点</div><div class="v" id="advCalBp">—</div></div>
          </div>
          <div class="adv-status" id="advCalStatus" role="status" aria-live="polite">选择烧杯后运行模拟；末态可写回烧杯。</div>
        </section>
        <section class="adv-panel" id="advPanelSafety" data-adv-panel="safety" role="tabpanel" aria-labelledby="advTabSafety">
          <p class="adv-note">这里只做虚拟风险演示与操作门禁，不提供现实实验步骤。带彩色角标的试剂需要先完成防护确认；未确认时点击或拖拽会被拦截。</p>
          <div class="adv-split">
            <div class="adv-list"><h4>当前体系风险扫描</h4><div id="advSafetyCurrent"></div></div>
            <div class="adv-list"><h4>防护确认</h4>
              <div id="advSafetyPending"></div>
              <div class="adv-safety-toggle"><span>护目镜</span><label class="adv-switch"><input id="advSafeGoggles" type="checkbox"><i></i></label></div>
              <div class="adv-safety-toggle"><span>防化手套</span><label class="adv-switch"><input id="advSafeGloves" type="checkbox"><i></i></label></div>
              <div class="adv-safety-toggle"><span>通风橱 / 通风</span><label class="adv-switch"><input id="advSafeHood" type="checkbox"><i></i></label></div>
              <div class="adv-safety-toggle"><span>远离点火源</span><label class="adv-switch"><input id="advSafeNoIgnition" type="checkbox"><i></i></label></div>
              <button id="advSafetyConfirm" class="adv-btn primary" type="button" disabled>确认并继续</button>
            </div>
          </div>
          <div class="adv-list" style="margin-top:14px"><h4>危险试剂分级</h4><div id="advHazardList"></div></div>
          <div class="adv-status" id="advSafetyStatus" role="status" aria-live="polite"></div>
        </section>
        <div class="adv-footer"><span>虚拟演示，不构成现实实验操作指导。热力学与动力学数据为教学估算值。</span><span id="advFooterMeta"></span></div>
      </div>`;
    document.body.appendChild(shell);
    const modal = shell;
    const card = shell.querySelector('.adv-card');
    const toast = document.createElement('div');
    toast.className = 'adv-toast';
    toast.setAttribute('role', 'status');
    toast.setAttribute('aria-live', 'polite');
    document.body.appendChild(toast);

    let lastFocus = null;
    let activeTab = 'titration';
    let titTimer = null;
    let thermoTimer = null;
    let thermoTempHoldUntil = 0;
    let calResult = null;
    const advTabs = Array.from(shell.querySelectorAll('.adv-tab'));
    const advPanels = Array.from(shell.querySelectorAll('.adv-panel'));

    function showToast(msg) {
      toast.textContent = msg;
      toast.classList.add('on');
      clearTimeout(showToast.t);
      showToast.t = setTimeout(() => toast.classList.remove('on'), 2600);
    }

    function switchTab(name) {
      activeTab = name;
      if (name !== 'titration') stopTitAuto();
      if (card) card.scrollTop = 0;
      for (let i = 0; i < advTabs.length; i++) {
        const b = advTabs[i];
        const on = b.dataset.advTab === name;
        b.classList.toggle('on', on);
        b.setAttribute('aria-selected', on ? 'true' : 'false');
        b.tabIndex = on ? 0 : -1;
      }
      for (let i = 0; i < advPanels.length; i++) {
        advPanels[i].classList.toggle('on', advPanels[i].dataset.advPanel === name);
      }
      if (name === 'titration') drawTitration();
      if (name === 'thermo') drawThermo();
      if (name === 'calorimetry') renderCalorimetry(false);
      if (name === 'safety') renderSafety();
    }

    function onTabKey(e) {
      const current = advTabs.indexOf(e.currentTarget);
      if (current < 0) return;
      let next = -1;
      if (e.key === 'ArrowRight') next = (current + 1) % advTabs.length;
      else if (e.key === 'ArrowLeft') next = (current - 1 + advTabs.length) % advTabs.length;
      else if (e.key === 'Home') next = 0;
      else if (e.key === 'End') next = advTabs.length - 1;
      if (next < 0) return;
      e.preventDefault();
      switchTab(advTabs[next].dataset.advTab);
      advTabs[next].focus();
    }

    function trapModalFocus(e) {
      if (e.key !== 'Tab' || !modal.classList.contains('on')) return;
      const items = Array.from(modal.querySelectorAll('button:not([disabled]),[href],input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])'))
        .filter(el => el.getClientRects().length && getComputedStyle(el).visibility !== 'hidden');
      const active = document.activeElement;
      if (!items.length) {
        e.preventDefault();
        card.focus();
        return;
      }
      if (!modal.contains(active)) {
        e.preventDefault();
        items[0].focus();
        return;
      }
      if (e.shiftKey && (active === items[0] || active === card)) {
        e.preventDefault();
        items[items.length - 1].focus();
      } else if (!e.shiftKey && active === items[items.length - 1]) {
        e.preventDefault();
        items[0].focus();
      }
    }

    let inertedBackground = [];

    function lockBackground() {
      inertedBackground = [];
      ['#app', '.mobile-nav'].forEach(selector => {
        const el = document.querySelector(selector);
        if (el && !el.hasAttribute('inert')) {
          el.setAttribute('inert', '');
          inertedBackground.push(el);
        }
      });
    }

    function unlockBackground() {
      inertedBackground.forEach(el => el.removeAttribute('inert'));
      inertedBackground = [];
    }

    function openModal(tab) {
      if (!modal.classList.contains('on')) lastFocus = document.activeElement;
      calResult = null;
      modal.classList.add('on');
      modal.setAttribute('aria-hidden', 'false');
      lockBackground();
      document.body.style.overflow = 'hidden';
      if (tab) switchTab(tab);
      else switchTab(activeTab);
      const selectedIdx = clamp(number(state.selected, 0), 0, 2);
      if ($('advThermoBeaker')) $('advThermoBeaker').value = String(selectedIdx);
      if ($('advCalBeaker')) $('advCalBeaker').value = String(selectedIdx);
      const b = currentBeaker(number($('advThermoBeaker').value, 0));
      if (b) $('advThermoTemp').value = Math.round(beakerTemp(b));
      startThermoTimer();
      $('advFooterMeta').textContent = 'Beaker A/B/C · ' + (state.beakers[0] ? 'online' : 'offline');
      setTimeout(() => { card.focus(); drawTitration(); drawThermo(getThermoModel()); renderSafety(); renderCalorimetry(); }, 40);
    }

    function closeModal() {
      modal.classList.remove('on');
      modal.setAttribute('aria-hidden', 'true');
      document.body.style.overflow = '';
      stopTitAuto();
      calResult = null;
      if (thermoTimer) { clearInterval(thermoTimer); thermoTimer = null; }
      unlockBackground();
      const restore = lastFocus && lastFocus.isConnected && lastFocus !== document.body ? lastFocus : entry;
      if (restore && typeof restore.focus === 'function') restore.focus();
    }

    entry.addEventListener('click', () => openModal('titration'));
    $('advClose').addEventListener('click', closeModal);
    shell.addEventListener('click', e => { if (e.target === shell) closeModal(); });
    document.addEventListener('keydown', e => { if (e.key === 'Escape' && modal.classList.contains('on')) closeModal(); });
    advTabs.forEach(b => {
      b.addEventListener('click', () => switchTab(b.dataset.advTab));
      b.addEventListener('keydown', onTabKey);
    });
    document.addEventListener('keydown', trapModalFocus);

    // ---------- titration ----------
    const tit = {system:'wa_sb', v0:25, c0:0.1, ct:0.1, step:0.5, va:0, curve:[], eq:25, maxV:50};

    Object.keys(TITRATION_SYSTEMS).forEach(key => {
      const o = document.createElement('option');
      o.value = key;
      o.textContent = TITRATION_SYSTEMS[key].label;
      $('advTitSystem').appendChild(o);
    });
    $('advTitSystem').value = tit.system;
    ['advTitSystem', 'advTitV0', 'advTitC0', 'advTitCt', 'advTitStep'].forEach(id => {
      const el = $(id);
      if (!el) return;
      el.addEventListener('change', () => {
        stopTitAuto();
        tit.curve = [];
        tit.va = 0;
        renderTitration();
      });
    });

    function titrationPH(systemKey, v0, c0, ct, va) {
      const s = TITRATION_SYSTEMS[systemKey];
      const n0 = c0 * v0;
      const nt = ct * va;
      const v = Math.max(v0 + va, 0.001);
      const kind = s.analyte.kind;
      if (kind === 'strongAcid') {
        const diff = n0 - nt;
        if (Math.abs(diff) / v < 1e-8) return 7;
        return diff > 0 ? clamp(-Math.log10(diff / v), 0, 14) : clamp(14 + Math.log10(-diff / v), 0, 14);
      }
      if (kind === 'strongBase') {
        const diff = n0 - nt;
        if (Math.abs(diff) / v < 1e-8) return 7;
        return diff > 0 ? clamp(14 + Math.log10(diff / v), 0, 14) : clamp(-Math.log10(-diff / v), 0, 14);
      }
      if (kind === 'weakAcid') {
        const pKa = s.analyte.pKa;
        if (va <= 1e-9) return clamp(0.5 * (pKa - Math.log10(Math.max(c0, 1e-9))), 0, 14);
        if (nt < n0 * 0.999) return clamp(pKa + Math.log10(Math.max(nt, 1e-12) / Math.max(n0 - nt, 1e-12)), 0, 14);
        if (nt <= n0 * 1.001) return clamp(7 + 0.5 * pKa + 0.5 * Math.log10(Math.max(n0 / v, 1e-9)), 0, 14);
        return clamp(14 + Math.log10((nt - n0) / v), 0, 14);
      }
      const pKb = s.analyte.pKb;
      if (va <= 1e-9) return clamp(14 - 0.5 * (pKb - Math.log10(Math.max(c0, 1e-9))), 0, 14);
      if (nt < n0 * 0.999) return clamp(14 - (pKb + Math.log10(Math.max(nt, 1e-12) / Math.max(n0 - nt, 1e-12))), 0, 14);
      if (nt <= n0 * 1.001) return clamp(7 - 0.5 * pKb - 0.5 * Math.log10(Math.max(n0 / v, 1e-9)), 0, 14);
      return clamp(-Math.log10((nt - n0) / v), 0, 14);
    }

    function readTitConfig() {
      tit.system = $('advTitSystem').value;
      tit.v0 = clamp(number($('advTitV0').value, 25), 5, 100);
      tit.c0 = clamp(number($('advTitC0').value, 0.1), 0.001, 2);
      tit.ct = clamp(number($('advTitCt').value, 0.1), 0.001, 2);
      tit.step = clamp(number($('advTitStep').value, 0.5), 0.05, 10);
      const eq = (tit.c0 * tit.v0) / tit.ct;
      tit.eq = eq;
      tit.maxV = Math.min(120, Math.max(10, Math.ceil(eq * 2 / 5) * 5));
    }

    function buildTitCurve() {
      readTitConfig();
      const pts = [];
      for (let v = 0; v <= tit.maxV + 1e-9; v += 0.1) {
        pts.push({v: +v.toFixed(2), ph: titrationPH(tit.system, tit.v0, tit.c0, tit.ct, v)});
      }
      tit.curve = pts;
      // 等当点由化学计量比直接给出；曲线斜率只用于观察突跃，不用来反推体积。
    }

    function startTitration() {
      stopTitAuto();
      readTitConfig();
      tit.va = 0;
      buildTitCurve();
      renderTitration();
    }

    function stepTitration() {
      readTitConfig();
      if (!tit.curve.length) startTitration();
      tit.va = Math.min(tit.maxV, +(tit.va + tit.step).toFixed(2));
      renderTitration();
      if (tit.va >= tit.maxV) stopTitAuto();
    }

    function stopTitAuto() {
      if (titTimer) { clearInterval(titTimer); titTimer = null; }
      const b = $('advTitAuto');
      if (b) b.textContent = '连续滴定';
    }

    function toggleTitAuto() {
      if (titTimer) { stopTitAuto(); return; }
      if (!tit.curve.length) startTitration();
      $('advTitAuto').textContent = '暂停滴定';
      titTimer = setInterval(stepTitration, 120);
    }

    function indicatorFor(systemKey) {
      if (systemKey === 'wa_sb') return '酚酞 8.2–10.0';
      if (systemKey === 'wb_sa') return '甲基橙 3.1–4.4';
      return '电位滴定 / 无';
    }

    function renderTitration() {
      readTitConfig();
      const ph = titrationPH(tit.system, tit.v0, tit.c0, tit.ct, tit.va);
      $('advTitPh').textContent = ph.toFixed(2);
      $('advTitVol').innerHTML = tit.va.toFixed(1) + ' <small>mL</small>';
      $('advTitEq').innerHTML = tit.eq.toFixed(1) + ' <small>mL</small>';
      $('advTitIndicator').textContent = indicatorFor(tit.system);
      const diff = tit.va - tit.eq;
      let status = '已滴加 ' + tit.va.toFixed(1) + ' mL，pH = ' + ph.toFixed(2) + '。';
      if (tit.eq > tit.maxV + 0.05) status = '等当点约 ' + tit.eq.toFixed(1) + ' mL，超出当前图表 ' + tit.maxV.toFixed(0) + ' mL 上限；请提高滴定剂浓度或降低待测液浓度/体积。';
      else if (tit.va === 0) status = '尚未滴加。等当点约 ' + tit.eq.toFixed(1) + ' mL，推荐指示剂：' + indicatorFor(tit.system) + '。';
      else if (Math.abs(diff) <= Math.max(0.5, tit.step / 2)) status += ' 已接近等当点，pH 变化最快。';
      else if (diff < 0) status += ' 距等当点还有 ' + Math.abs(diff).toFixed(1) + ' mL。';
      else status += ' 已越过等当点 ' + diff.toFixed(1) + ' mL。';
      const el = $('advTitStatus');
      el.textContent = status;
      el.className = 'adv-status' + (Math.abs(diff) <= Math.max(0.5, tit.step / 2) ? ' warn' : '');
      drawTitration();
    }

    function drawTitration() {
      const canvas = $('advTitChart');
      if (!canvas) return;
      const box = canvas.parentElement.getBoundingClientRect();
      const w = Math.max(320, box.width - 20 || 680), h = Math.max(180, canvas.clientHeight || 280);
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
      const ctx = canvas.getContext('2d');
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);
      const pad = {l: 44, r: 20, t: 18, b: 32};
      const x0 = pad.l, y0 = h - pad.b, x1 = w - pad.r, y1 = pad.t;
      const maxV = Math.max(10, tit.maxV);
      const X = v => x0 + (v / maxV) * (x1 - x0);
      const Y = p => y0 - (clamp(p, 0, 14) / 14) * (y0 - y1);
      ctx.font = '11px -apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif';

      // indicator bands
      const bands = [];
      if (tit.system === 'wa_sb') bands.push({a: 8.2, b: 10, fill: 'rgba(255,159,10,.08)', label: '酚酞'});
      if (tit.system === 'wb_sa') bands.push({a: 3.1, b: 4.4, fill: 'rgba(255,159,10,.08)', label: '甲基橙'});
      bands.forEach(band => {
        ctx.fillStyle = band.fill;
        ctx.fillRect(x0, Y(band.b), x1 - x0, Y(band.a) - Y(band.b));
        ctx.fillStyle = 'rgba(122,75,0,.72)';
        ctx.font = '10px -apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif';
        ctx.fillText(band.label, x1 - 42, Y(band.a) - 5);
      });

      // grid
      ctx.strokeStyle = 'rgba(0,0,0,.08)'; ctx.lineWidth = 1;
      for (let p = 0; p <= 14; p += 2) {
        const y = Y(p);
        ctx.beginPath(); ctx.moveTo(x0, y); ctx.lineTo(x1, y); ctx.stroke();
        ctx.fillStyle = '#8e8e93'; ctx.textAlign = 'right'; ctx.fillText(String(p), x0 - 8, y + 3.5);
      }
      const xTicks = 6;
      for (let i = 0; i <= xTicks; i++) {
        const v = (maxV * i) / xTicks;
        const x = X(v);
        ctx.beginPath(); ctx.moveTo(x, y1); ctx.lineTo(x, y0); ctx.stroke();
        ctx.fillStyle = '#8e8e93'; ctx.textAlign = 'center'; ctx.fillText(v.toFixed(0), x, y0 + 18);
      }
      ctx.fillStyle = '#6e6e73'; ctx.textAlign = 'left'; ctx.fillText('pH', x0 - 4, y1 - 4);
      ctx.textAlign = 'right'; ctx.fillText('V(滴定剂) / mL', x1, y0 + 28);

      // equivalence
      const eqOutside = tit.eq > maxV + 0.05;
      const eqX = eqOutside ? x1 - 1 : X(tit.eq);
      ctx.strokeStyle = 'rgba(255,159,10,.75)'; ctx.setLineDash([5, 4]);
      ctx.beginPath(); ctx.moveTo(eqX, y1); ctx.lineTo(eqX, y0); ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = '#b26a00'; ctx.textAlign = eqOutside ? 'right' : 'left';
      ctx.fillText('等当点 ' + tit.eq.toFixed(1) + (eqOutside ? '（超出图表）' : ''), eqX + (eqOutside ? -5 : 5), y1 + 12);

      // curve
      if (tit.curve.length) {
        ctx.strokeStyle = '#007aff'; ctx.lineWidth = 2.4; ctx.beginPath();
        tit.curve.forEach((p, i) => { const x = X(p.v), y = Y(p.ph); if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y); });
        ctx.stroke();
      }
      // current point
      const ph = titrationPH(tit.system, tit.v0, tit.c0, tit.ct, tit.va);
      const cx = X(tit.va), cy = Y(ph);
      ctx.strokeStyle = 'rgba(255,59,48,.55)'; ctx.lineWidth = 1.2; ctx.setLineDash([3, 3]);
      ctx.beginPath(); ctx.moveTo(cx, y0); ctx.lineTo(cx, cy); ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = '#ff3b30';
      ctx.beginPath(); ctx.arc(cx, cy, 4.2, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(cx, cy, 1.7, 0, Math.PI * 2); ctx.fill();
      canvas.setAttribute('aria-label', '滴定曲线：已滴加 ' + tit.va.toFixed(1) + ' mL，pH ' + ph.toFixed(2) + '，等当点 ' + tit.eq.toFixed(1) + ' mL。');
    }

    $('advTitStart').addEventListener('click', startTitration);
    $('advTitOne').addEventListener('click', stepTitration);
    $('advTitAuto').addEventListener('click', toggleTitAuto);
    $('advTitCsv').addEventListener('click', () => {
      if (!tit.curve.length) startTitration();
      const rows = ['体积_mL,pH'].concat(tit.curve.map(p => p.v.toFixed(2) + ',' + p.ph.toFixed(3)));
      const blob = new Blob([rows.join('\n')], {type: 'text/csv;charset=utf-8'});
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = 'titration-curve.csv';
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 1000);
      showToast('滴定曲线 CSV 已导出');
    });

    // ---------- thermodynamics / kinetics ----------
    const thermoKeys = Object.keys(THERMO);
    thermoKeys.forEach(key => {
      const o = document.createElement('option');
      o.value = key;
      o.textContent = THERMO[key].label;
      $('advThermoReaction').appendChild(o);
    });

    function currentBeaker(index) {
      return state.beakers[clamp(index, 0, 2)] || state.beakers[0];
    }

    function latestEvent(b) {
      if (!b) return 'neutral';
      const arr = Array.from(b.history || []);
      for (let i = arr.length - 1; i >= 0; i--) if (THERMO[arr[i]]) return arr[i];
      return 'neutral';
    }

    function getThermoModel() {
      const idx = clamp(number($('advThermoBeaker').value, state.selected || 0), 0, 2);
      const b = currentBeaker(idx);
      let key = $('advThermoReaction').value;
      if (key === 'auto') key = latestEvent(b);
      if (!THERMO[key]) key = 'neutral';
      const t = THERMO[key];
      const temp = clamp(number($('advThermoTemp').value, beakerTemp(b)), 0, 100);
      const T = temp + 273.15;
      const dG = t.dH - T * t.dS / 1000;
      let K;
      try { K = Math.exp(clamp(-dG * 1000 / (R * T), -700, 700)); } catch (e) { K = 0; }
      const kRel = Math.exp(clamp(-t.Ea * 1000 / R * (1 / T - 1 / 298.15), -700, 700)) * (t.slow ? 0.06 : 1);
      const kAbs = 0.02 * kRel;
      const rate = kAbs * Math.max(0.01, ((b && b.vol) || 0) / 100) * 100;
      const half = kAbs > 1e-12 ? Math.log(2) / kAbs : Infinity;
      const solution = lab.thermo ? lab.thermo(idx) : null;
      const model = $('advThermoActivity') ? $('advThermoActivity').value : 'davies';
      let gamma = 1, gammaMean = 1, activityPH = null, mixJ = 0, solutionJ = 0, I = 0;
      if (solution) {
        I = solution.I || 0;
        if (THERMO_ENGINE) {
          gamma = THERMO_ENGINE.activityCoefficient(I, 1, temp, model === 'ideal' ? 'ideal' : model);
          gammaMean = THERMO_ENGINE.meanActivityCoefficient(I, 1, 1, temp, model === 'ideal' ? 'ideal' : model);
        }
        activityPH = solution.activityPH;
        mixJ = solution.mixJ || 0;
        solutionJ = solution.solutionJ || 0;
      }
      return {idx, b, key, t, temp, dG, K, kRel, kAbs, rate, half, I, gamma, gammaMean, activityPH, mixJ, solutionJ, bp: solution ? solution.bp : 100, hv: solution ? solution.hv : 0};
    }

    function fmtK(k) {
      if (!Number.isFinite(k)) return '∞';
      if (k >= 1e6 || k < 1e-4) return k.toExponential(1);
      return k.toFixed(2);
    }

    function fmtNum(v, digits) {
      if (!Number.isFinite(v)) return '∞';
      const a = Math.abs(v);
      if (a >= 10000 || (a > 0 && a < 0.001)) return v.toExponential(1);
      return v.toFixed(digits == null ? 1 : digits);
    }

    function renderThermo() {
      const m = getThermoModel();
      $('advThermoTempOut').textContent = m.temp.toFixed(0) + ' °C';
      $('advThDH').innerHTML = (m.t.dH > 0 ? '+' : '') + m.t.dH.toFixed(1) + ' <small>kJ/mol</small>';
      $('advThDS').innerHTML = (m.t.dS > 0 ? '+' : '') + m.t.dS.toFixed(0) + ' <small>J/mol·K</small>';
      $('advThDG').innerHTML = (m.dG > 0 ? '+' : '') + m.dG.toFixed(1) + ' <small>kJ/mol</small>';
      $('advThK').textContent = fmtK(m.K);
      $('advThEa').innerHTML = m.t.Ea.toFixed(0) + ' <small>kJ/mol</small>';
      $('advThRate').innerHTML = fmtNum(m.rate, 2) + ' <small>a.u.</small>';
      $('advThHalf').innerHTML = Number.isFinite(m.half) ? (m.half < 0.01 ? m.half.toExponential(1) : m.half.toFixed(1)) + ' <small>s</small>' : '∞';
      $('advThHeat').textContent = 'n = ' + m.t.order;
      $('advThI').innerHTML = m.I.toExponential(2) + ' <small>mol/L</small>';
      $('advThGamma').textContent = m.gammaMean.toFixed(3);
      $('advThAH').textContent = m.activityPH == null ? '—' : m.activityPH.toFixed(2);
      $('advThMix').innerHTML = (m.mixJ >= 0 ? '+' : '') + fmtNum(m.mixJ, 1) + ' <small>J</small>';
      $('advThSol').innerHTML = (m.solutionJ >= 0 ? '+' : '') + fmtNum(m.solutionJ, 1) + ' <small>J</small>';
      $('advThVap').innerHTML = (m.hv / 1000).toFixed(1) + ' <small>kJ/mol</small>';
      $('advThBp').innerHTML = m.bp.toFixed(1) + ' <small>°C</small>';

      const spontaneous = m.dG < 0;
      const status = $('advThermoStatus');
      status.className = 'adv-status ' + (spontaneous ? 'good' : 'warn');
      const statusText = (spontaneous ? '标准态下 ΔG < 0，反应可自发进行。' : '标准态下 ΔG ≥ 0，需外界输入能量或与自发过程耦合。') +
        ' 当前模型：' + m.t.label + '。活度模型：' + (($('advThermoActivity') || {}).value || 'davies') +
        '；离子强度 ' + m.I.toExponential(2) + ' mol/L，γ± ' + m.gammaMean.toFixed(3) +
        '。混合焓与溶解焓单独计入能量账本。';
      if (status.textContent !== statusText) status.textContent = statusText;
      const note = shell.querySelector('#advThermoStatus');
      if (note) note.title = m.t.note;
      drawThermo(m);
    }

    function drawThermo(m) {
      m = m || getThermoModel();
      const canvas = $('advThermoChart');
      if (!canvas) return;
      const box = canvas.parentElement.getBoundingClientRect();
      const w = Math.max(320, box.width - 20 || 680), h = Math.max(180, canvas.clientHeight || 280);
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
      const ctx = canvas.getContext('2d');
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);
      const pad = {l: 50, r: 24, t: 20, b: 32};
      const x0 = pad.l, y0 = h - pad.b, x1 = w - pad.r, y1 = pad.t;
      const mode = $('advThermoChartMode').value;
      ctx.font = '11px -apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif';

      if (mode === 'gibbs') {
        const maxT = 100;
        const vals = [];
        for (let t = 0; t <= maxT; t += 2) vals.push({t, g: m.t.dH - (t + 273.15) * m.t.dS / 1000});
        let lo = Math.min(0, ...vals.map(v => v.g));
        let hi = Math.max(0, ...vals.map(v => v.g));
        const span = Math.max(1, hi - lo);
        lo -= span * 0.08; hi += span * 0.08;
        const X = t => x0 + (t / maxT) * (x1 - x0);
        const Y = g => y0 - (g - lo) / (hi - lo) * (y0 - y1);
        ctx.strokeStyle = 'rgba(0,0,0,.08)';
        for (let i = 0; i <= 5; i++) {
          const y = y0 - i * (y0 - y1) / 5;
          ctx.beginPath(); ctx.moveTo(x0, y); ctx.lineTo(x1, y); ctx.stroke();
          ctx.fillStyle = '#8e8e93'; ctx.textAlign = 'right'; ctx.fillText((lo + (hi - lo) * i / 5).toFixed(1), x0 - 7, y + 3);
        }
        for (let i = 0; i <= 5; i++) {
          const t = maxT * i / 5, x = X(t);
          ctx.beginPath(); ctx.moveTo(x, y1); ctx.lineTo(x, y0); ctx.stroke();
          ctx.fillStyle = '#8e8e93'; ctx.textAlign = 'center'; ctx.fillText(t.toFixed(0), x, y0 + 18);
        }
        const zero = Y(0);
        ctx.strokeStyle = 'rgba(255,59,48,.6)'; ctx.setLineDash([4, 4]);
        ctx.beginPath(); ctx.moveTo(x0, zero); ctx.lineTo(x1, zero); ctx.stroke();
        ctx.setLineDash([]);
        ctx.strokeStyle = '#5e5ce6'; ctx.lineWidth = 2.4; ctx.beginPath();
        vals.forEach((p, i) => { const x = X(p.t), y = Y(p.g); if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y); });
        ctx.stroke();
        ctx.fillStyle = '#ff3b30'; ctx.beginPath(); ctx.arc(X(m.temp), Y(m.dG), 4.2, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#6e6e73'; ctx.textAlign = 'left'; ctx.fillText('ΔG / kJ·mol⁻¹', x0 - 4, y1 - 5);
        ctx.textAlign = 'right'; ctx.fillText('温度 / °C', x1, y0 + 28);
      } else if (mode === 'arrhenius') {
        const xMin = 1000 / 373.15, xMax = 1000 / 273.15;
        const vals = [];
        for (let t = 0; t <= 100; t += 2) {
          const inv = 1000 / (t + 273.15);
          const lnk = -m.t.Ea * 1000 / R * (1 / (t + 273.15) - 1 / 298.15);
          vals.push({t, inv, lnk});
        }
        let lo = Math.min(...vals.map(v => v.lnk)) - 1;
        let hi = Math.max(...vals.map(v => v.lnk)) + 1;
        const X = inv => x0 + (inv - xMin) / (xMax - xMin) * (x1 - x0);
        const Y = v => y0 - (v - lo) / (hi - lo) * (y0 - y1);
        ctx.strokeStyle = 'rgba(0,0,0,.08)';
        for (let i = 0; i <= 5; i++) {
          const y = y0 - i * (y0 - y1) / 5;
          ctx.beginPath(); ctx.moveTo(x0, y); ctx.lineTo(x1, y); ctx.stroke();
          ctx.fillStyle = '#8e8e93'; ctx.textAlign = 'right'; ctx.fillText((lo + (hi - lo) * i / 5).toFixed(1), x0 - 7, y + 3);
        }
        for (let i = 0; i <= 5; i++) {
          const inv = xMin + (xMax - xMin) * i / 5, x = X(inv);
          ctx.beginPath(); ctx.moveTo(x, y1); ctx.lineTo(x, y0); ctx.stroke();
          ctx.fillStyle = '#8e8e93'; ctx.textAlign = 'center'; ctx.fillText(inv.toFixed(2), x, y0 + 18);
        }
        ctx.strokeStyle = '#5e5ce6'; ctx.lineWidth = 2.4; ctx.beginPath();
        vals.forEach((p, i) => { const x = X(p.inv), y = Y(p.lnk); if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y); });
        ctx.stroke();
        const invNow = 1000 / (m.temp + 273.15);
        const lnNow = -m.t.Ea * 1000 / R * (1 / (m.temp + 273.15) - 1 / 298.15);
        ctx.fillStyle = '#ff3b30'; ctx.beginPath(); ctx.arc(X(invNow), Y(lnNow), 4.2, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#6e6e73'; ctx.textAlign = 'left'; ctx.fillText('ln(k/k₂₉₈)', x0 - 4, y1 - 5);
        ctx.textAlign = 'right'; ctx.fillText('1000/T / K⁻¹', x1, y0 + 28);
      } else if (mode === 'rate') {
        const maxT = 100;
        const vals = [];
        for (let t = 0; t <= maxT; t += 2) {
          const T = t + 273.15;
          const k = Math.exp(clamp(-m.t.Ea * 1000 / R * (1 / T - 1 / 298.15), -700, 700)) * (m.t.slow ? 0.06 : 1);
          vals.push({t, k});
        }
        const maxK = Math.max.apply(null, vals.map(v => v.k)) || 1;
        const X = t => x0 + (t / maxT) * (x1 - x0);
        const Y = k => y0 - (k / maxK) * (y0 - y1);
        ctx.strokeStyle = 'rgba(0,0,0,.08)';
        for (let i = 0; i <= 5; i++) {
          const y = y0 - i * (y0 - y1) / 5;
          ctx.beginPath(); ctx.moveTo(x0, y); ctx.lineTo(x1, y); ctx.stroke();
          ctx.fillStyle = '#8e8e93'; ctx.textAlign = 'right'; ctx.fillText((maxK * i / 5).toFixed(2), x0 - 7, y + 3);
        }
        for (let i = 0; i <= 5; i++) {
          const t = maxT * i / 5, x = X(t);
          ctx.beginPath(); ctx.moveTo(x, y1); ctx.lineTo(x, y0); ctx.stroke();
          ctx.fillStyle = '#8e8e93'; ctx.textAlign = 'center'; ctx.fillText(t.toFixed(0), x, y0 + 18);
        }
        ctx.strokeStyle = '#5e5ce6'; ctx.lineWidth = 2.4; ctx.beginPath();
        vals.forEach((p, i) => { const x = X(p.t), y = Y(p.k); if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y); });
        ctx.stroke();
        const cx = X(m.temp), cy = Y(Math.exp(clamp(-m.t.Ea * 1000 / R * (1 / (m.temp + 273.15) - 1 / 298.15), -700, 700)) * (m.t.slow ? 0.06 : 1));
        ctx.fillStyle = '#ff3b30'; ctx.beginPath(); ctx.arc(cx, cy, 4.2, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#6e6e73'; ctx.textAlign = 'left'; ctx.fillText('相对速率 k(T)', x0 - 4, y1 - 4);
        ctx.textAlign = 'right'; ctx.fillText('温度 / °C', x1, y0 + 28);
      } else {
        const maxTime = 120;
        const k = Math.max(0.0005, m.kAbs);
        const X = t => x0 + (t / maxTime) * (x1 - x0);
        const Y = c => y0 - clamp(c, 0, 1) * (y0 - y1);
        ctx.strokeStyle = 'rgba(0,0,0,.08)';
        for (let i = 0; i <= 5; i++) {
          const y = y0 - i * (y0 - y1) / 5;
          ctx.beginPath(); ctx.moveTo(x0, y); ctx.lineTo(x1, y); ctx.stroke();
          ctx.fillStyle = '#8e8e93'; ctx.textAlign = 'right'; ctx.fillText((i / 5).toFixed(1), x0 - 7, y + 3);
        }
        for (let i = 0; i <= 6; i++) {
          const t = maxTime * i / 6, x = X(t);
          ctx.beginPath(); ctx.moveTo(x, y1); ctx.lineTo(x, y0); ctx.stroke();
          ctx.fillStyle = '#8e8e93'; ctx.textAlign = 'center'; ctx.fillText(t.toFixed(0), x, y0 + 18);
        }
        ctx.strokeStyle = '#5e5ce6'; ctx.lineWidth = 2.4; ctx.beginPath();
        for (let t = 0; t <= maxTime; t += 1) {
          const c = Math.exp(-k * t), x = X(t), y = Y(c);
          if (t) ctx.lineTo(x, y); else ctx.moveTo(x, y);
        }
        ctx.stroke();
        ctx.fillStyle = '#6e6e73'; ctx.textAlign = 'left'; ctx.fillText('c / c₀', x0 - 4, y1 - 4);
        ctx.textAlign = 'right'; ctx.fillText('时间 / s', x1, y0 + 28);
      }
      canvas.setAttribute('aria-label', '热力学与动力学曲线：' + m.t.label + '，温度 ' + m.temp.toFixed(0) + ' °C，ΔG ' + m.dG.toFixed(1) + ' kJ/mol，平衡常数 ' + fmtK(m.K) + '。');
    }

    function calConfig() {
      const idx = clamp(number($('advCalBeaker').value, state.selected || 0), 0, 2);
      const b = currentBeaker(idx);
      const snap = lab.thermo ? lab.thermo(idx) : null;
      return {
        idx, b,
        powerW: clamp(number($('advCalPower').value, 1800), 0, 3000),
        durationS: clamp(number($('advCalDuration').value, 60), 5, 300),
        ambientC: clamp(number($('advCalAmbient').value, 25), 0, 40),
        initialTempC: beakerTemp(b),
        volumeMl: Math.max(0.4, (b && b.vol) || 0.4),
        solutes: (b && b.aq) || {},
        molality: snap ? snap.molality : 0,
        iFactor: snap ? 1 + Math.min(4, (snap.I || 0) * 1.8) : 1
      };
    }

    function clearCalChart(message) {
      const canvas = $('advCalChart');
      if (!canvas) return;
      const box = canvas.parentElement.getBoundingClientRect();
      const w = Math.max(320, box.width - 20 || 680), h = Math.max(180, canvas.clientHeight || 240);
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
      const ctx = canvas.getContext('2d');
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = '#8e8e93';
      ctx.font = '12px -apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(message, w / 2, h / 2);
      canvas.setAttribute('aria-label', '量热温度曲线：' + message);
    }

    function renderCalorimetry(run) {
      if (!THERMO_ENGINE) {
        $('advCalStatus').textContent = '热力学模块尚未加载。';
        return;
      }
      const cfg = calConfig();
      if (!cfg.b || !(cfg.b.vol > 0.01)) {
        calResult = null;
        ['advCalTemp', 'advCalQin', 'advCalQloss', 'advCalQvap', 'advCalQvent', 'advCalQsens', 'advCalResidual', 'advCalEvap', 'advCalBp'].forEach(id => {
          const el = $(id);
          if (el) el.textContent = '—';
        });
        $('advCalStatus').className = 'adv-status warn';
        $('advCalStatus').textContent = '当前烧杯为空，量热模型需要液体热容。请先向烧杯加入水或溶液，再运行模拟。';
        clearCalChart('空烧杯：先加入液体');
        return;
      }
      if (!calResult || run) {
        calResult = THERMO_ENGINE.simulateCalorimetry({
          initialTempC: cfg.initialTempC,
          volumeMl: cfg.volumeMl,
          solutes: cfg.solutes,
          molality: cfg.molality,
          iFactor: cfg.iFactor,
          powerW: cfg.powerW,
          ambientC: cfg.ambientC,
          durationS: cfg.durationS,
          steps: 240
        });
      }
      const totals = calResult.totals;
      $('advCalTemp').innerHTML = calResult.final.tempC.toFixed(1) + ' <small>°C</small>';
      $('advCalQin').innerHTML = (totals.qInJ / 1000).toFixed(2) + ' <small>kJ</small>';
      $('advCalQloss').innerHTML = (totals.qLossJ / 1000).toFixed(2) + ' <small>kJ</small>';
      $('advCalQvap').innerHTML = (totals.qVapJ / 1000).toFixed(2) + ' <small>kJ</small>';
      $('advCalQvent').innerHTML = ((totals.qVentJ || 0) / 1000).toFixed(2) + ' <small>kJ</small>';
      $('advCalQsens').innerHTML = (totals.qSensibleJ / 1000).toFixed(2) + ' <small>kJ</small>';
      $('advCalResidual').innerHTML = (totals.energyBalanceJ / 1000).toFixed(3) + ' <small>kJ</small>';
      $('advCalEvap').innerHTML = totals.evaporatedMl.toFixed(1) + ' <small>mL</small>';
      $('advCalBp').innerHTML = totals.boilingPointC.toFixed(1) + ' <small>°C</small>';
      const residualPct = totals.qInJ > 1 ? Math.abs(totals.energyBalanceJ) / totals.qInJ * 100 : 0;
      const dry = !!(calResult.final && calResult.final.dry) || !!totals.dry;
      const minVolumeReached = !!(calResult.final && calResult.final.minVolumeReached) || !!totals.minVolumeReached;
      const notice = dry
        ? '液体已蒸干，末温停在沸点；多余输入按逸散计。'
        : (minVolumeReached ? '溶液已浓缩至最小体积（约 0.4 mL），多余输入按逸散计。' : '');
      const statusText = notice + (residualPct < 2
        ? '能量账本闭合（残差 ' + residualPct.toFixed(2) + '%）；相变阶段温度停在沸点，体积按汽化焓减少。'
        : '能量残差 ' + residualPct.toFixed(2) + '%，通常来自沸点附近的相变/体积截断；可缩短时长或降低功率。');
      $('advCalStatus').className = 'adv-status ' + (residualPct < 2 ? 'good' : 'warn');
      if ($('advCalStatus').textContent !== statusText) $('advCalStatus').textContent = statusText;
      drawCalorimetry(calResult, cfg);
    }

    function drawCalorimetry(result, cfg) {
      const canvas = $('advCalChart');
      if (!canvas) return;
      const box = canvas.parentElement.getBoundingClientRect();
      const w = Math.max(320, box.width - 20 || 680), h = Math.max(180, canvas.clientHeight || 240);
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
      const ctx = canvas.getContext('2d');
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);
      const pad = {l: 48, r: 20, t: 18, b: 30};
      const x0 = pad.l, y0 = h - pad.b, x1 = w - pad.r, y1 = pad.t;
      const samples = result.samples;
      let lo = Math.min.apply(null, samples.map(s => s.tempC));
      let hi = Math.max.apply(null, samples.map(s => s.tempC));
      lo = Math.min(lo, cfg.ambientC) - 2;
      hi = Math.max(hi, result.totals.boilingPointC) + 3;
      const lastT = samples.length ? samples[samples.length - 1].t : cfg.durationS;
      const xMax = result.totals.dry ? Math.max(0.1, lastT) : cfg.durationS;
      const X = t => x0 + (t / Math.max(0.1, xMax)) * (x1 - x0);
      const Y = t => y0 - (t - lo) / Math.max(1, hi - lo) * (y0 - y1);
      ctx.font = '11px -apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif';
      ctx.strokeStyle = 'rgba(0,0,0,.08)';
      for (let i = 0; i <= 5; i++) {
        const y = y0 - i * (y0 - y1) / 5;
        ctx.beginPath(); ctx.moveTo(x0, y); ctx.lineTo(x1, y); ctx.stroke();
        ctx.fillStyle = '#8e8e93'; ctx.textAlign = 'right';
        ctx.fillText((lo + (hi - lo) * i / 5).toFixed(0), x0 - 7, y + 3);
      }
      for (let i = 0; i <= 5; i++) {
        const t = xMax * i / 5, x = X(t);
        ctx.beginPath(); ctx.moveTo(x, y1); ctx.lineTo(x, y0); ctx.stroke();
        ctx.fillStyle = '#8e8e93'; ctx.textAlign = 'center';
        ctx.fillText(t.toFixed(0), x, y0 + 17);
      }
      const bpY = Y(result.totals.boilingPointC);
      ctx.strokeStyle = 'rgba(255,159,10,.7)'; ctx.setLineDash([5, 4]);
      ctx.beginPath(); ctx.moveTo(x0, bpY); ctx.lineTo(x1, bpY); ctx.stroke();
      ctx.setLineDash([]);
      ctx.strokeStyle = '#5e5ce6'; ctx.lineWidth = 2.4; ctx.beginPath();
      samples.forEach((s, i) => { const x = X(s.t), y = Y(s.tempC); if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y); });
      ctx.stroke();
      ctx.fillStyle = '#6e6e73'; ctx.textAlign = 'left';
      ctx.fillText('温度 / °C', x0 - 4, y1 - 4);
      ctx.textAlign = 'right'; ctx.fillText('时间 / s', x1, y0 + 27);
      canvas.setAttribute('aria-label', '量热温度曲线：末温 ' + result.final.tempC.toFixed(1) + ' °C，沸点 ' + result.totals.boilingPointC.toFixed(1) + ' °C，蒸发 ' + result.totals.evaporatedMl.toFixed(1) + ' mL' + (result.totals.dry ? '，液体已蒸干' : (result.totals.minVolumeReached ? '，溶液已浓缩至最小体积' : '')) + '。');
    }

    $('advCalRun').addEventListener('click', () => renderCalorimetry(true));
    $('advCalRefresh').addEventListener('click', () => { calResult = null; renderCalorimetry(true); });
    $('advCalBeaker').addEventListener('change', () => { calResult = null; renderCalorimetry(true); });
    ['advCalPower', 'advCalDuration', 'advCalAmbient'].forEach(id => {
      const el = $(id);
      if (!el) return;
      el.addEventListener('input', () => { calResult = null; });
      el.addEventListener('change', () => renderCalorimetry(true));
    });
    $('advCalApply').addEventListener('click', () => {
      if (!calResult) renderCalorimetry(true);
      if (!calResult) return;
      const cfg = calConfig();
      const r = lab.setThermal ? lab.setThermal(cfg.idx, calResult.final.tempC, calResult.final.volumeMl) : null;
      if (r) showToast('已把模拟末态写回烧杯 ' + String.fromCharCode(65 + cfg.idx));
      renderCalorimetry(false);
    });

    $('advThermoReaction').addEventListener('change', renderThermo);
    $('advThermoActivity').addEventListener('change', renderThermo);
    $('advThermoBeaker').addEventListener('change', () => {
      const b = currentBeaker(number($('advThermoBeaker').value, 0));
      if (b) $('advThermoTemp').value = Math.round(beakerTemp(b));
      renderThermo();
    });
    $('advThermoChartMode').addEventListener('change', renderThermo);
    $('advThermoTemp').addEventListener('input', () => { thermoTempHoldUntil=Date.now()+5000; renderThermo(); });
    $('advThermoApply').addEventListener('click', () => {
      const m = getThermoModel();
      const temp = clamp(number($('advThermoTemp').value, 25), 0, 100);
      lab.setTemp(m.idx, temp);
      showToast('已把烧杯 ' + String.fromCharCode(65 + m.idx) + ' 的温度设为 ' + temp.toFixed(0) + ' °C');
      renderThermo();
    });
    $('advThermoRefresh').addEventListener('click', () => {
      const b = currentBeaker(number($('advThermoBeaker').value, 0));
      if (b) $('advThermoTemp').value = Math.round(beakerTemp(b));
      renderThermo();
    });

    // ---------- hazardous reagents ----------
    function renderSafety() {
      const current = $('advSafetyCurrent');
      const alerts = [];
      function add(b, msg){
        const name = b && b.name ? '烧杯 ' + b.name + '：' : '';
        if (alerts.indexOf(name + msg) < 0) alerts.push(name + msg);
      }
      function has(aq, key, min){ return (aq[key] || 0) > (min == null ? 1e-6 : min); }
      (state.beakers || []).forEach(function(b){
        const aq = (b && b.aq) || {};
        const gas = (b && b.gas) || {};
        const acid = has(aq, 'H+', 0.004);
        const strongOx = has(aq, 'MnO4-') || has(aq, 'Cr2O7') || has(aq, 'ClO3-') || has(aq, 'ClO4-');
        const organic = has(aq, 'C2H5OH', 0.002) || has(aq, 'CH3OH', 0.002) || has(aq, 'C6H6', 0.001);

        if (acid && strongOx) add(b, '酸性体系与强氧化剂同杯，虚拟风险等级升高。');
        if (organic && strongOx) add(b, '有机还原性物质与强氧化剂同杯，虚拟风险等级升高。');
        if ((b.temp > 60) && (has(aq, 'C2H5OH', 0.002) || has(aq, 'CH3OH', 0.002))) {
          add(b, '温度较高且含低沸点可燃物，虚拟蒸气风险升高。');
        }
        if ((gas['H2'] || 0) > 0.002 && b.temp > 60) add(b, '体系内有可燃气体且温度较高，虚拟点火风险升高。');

        if (acid && has(aq, 'ClO-')) add(b, '酸性体系含次氯酸根：现实中可能释放氯气；本版本未建模该反应，不能据此判断安全。');
        if (acid && (has(aq, 'S2-') || has(aq, 'HS-'))) add(b, '酸性体系含硫化物：现实中可能释放硫化氢；本版本未建模该反应，不能据此判断安全。');
        if (acid && (has(aq, 'SO3') || has(aq, 'HSO3'))) add(b, '酸性体系含亚硫酸盐：可能释放二氧化硫，需通风并避免吸入。');
        if (acid && has(aq, 'SCN-')) add(b, '酸性体系含硫氰酸盐：强酸/加热条件下可能产生氢氰酸，需专业通风。');
        if (has(aq, 'NH4+', 0.002) && has(aq, 'OH-', 0.004)) add(b, '铵盐与碱同杯：可能释放氨气，需通风。');
        if (has(aq, 'NH4+', 0.002) && has(aq, 'NO3-', 0.002) && b.temp > 60) add(b, '硝酸铵体系受热：现实中有分解/燃烧风险。');
        if ((b.solids && ((b.solids['Na'] || 0) > 1e-4 || (b.solids['Li'] || 0) > 1e-4)) && b.water) {
          add(b, '金属钠/锂与水同杯：现实中会剧烈反应并放出氢气，禁止模仿。');
        }
        if ((aq['H2O2'] || 0) > 0.002 && (has(aq, 'C2H5OH', 0.002) || has(aq, 'CH3OH', 0.002))) {
          add(b, '过氧化物与有机物同杯：可能发生剧烈氧化，需专业评估。');
        }
        if ((gas['Cl2'] || 0) > 0.0005) add(b, '检测到氯气：有毒气体，必须通风，禁止吸入。');
        if ((gas['H2S'] || 0) > 0.0005) add(b, '检测到硫化氢：有毒气体，必须通风，禁止吸入。');
        if ((gas['SO2'] || 0) > 0.0005) add(b, '检测到二氧化硫：刺激性气体，必须通风。');
        if ((gas['NH3'] || 0) > 0.002) add(b, '检测到氨气：刺激性气体，必须通风。');
      });
      current.innerHTML = alerts.length ? alerts.map(a => '<div class="adv-hazard-item"><strong>风险提示</strong><span>' + esc(a) + '</span></div>').join('') : '<div class="adv-empty">当前未检测到高风险组合。带彩色角标的试剂仍需防护确认。</div>';

      const pending = $('advSafetyPending');
      pending.innerHTML = pendingHazard ? `<div class="adv-hazard-item"><strong>${esc(pendingHazard.name)} · ${esc(pendingHazard.formula || '')}</strong><div>${pendingHazard.types.map(t => `<span class="adv-badge ${HAZ[t].cls}">${HAZ[t].label}</span>`).join('')}</div><span>${pendingHazard.types.map(t => HAZ[t].tip).join('；')}</span></div>` : '<div class="adv-empty">点击带彩色角标的试剂后，这里会显示待确认项目。</div>';
      const req = pendingHazard ? requiredFor(pendingHazard.types) : {goggles:false, gloves:false, hood:false, noIgnition:false};
      const can = pendingHazard && req.goggles === safety.goggles && req.gloves === safety.gloves && req.hood === safety.hood && req.noIgnition === safety.noIgnition;
      const btn = $('advSafetyConfirm');
      btn.disabled = !can;
      btn.textContent = pendingHazard ? (can ? '确认并继续' : '请完成所需防护') : '确认并继续';
      const status = $('advSafetyStatus');
      const extraTips = pendingHazard ? [
        pendingHazard.types.indexOf('waterReactive') >= 0 ? '禁止直接接触水' : '',
        pendingHazard.types.indexOf('irritant') >= 0 ? '避免粉尘/蒸气刺激' : ''
      ].filter(Boolean).join('；') : '';
      const statusText = pendingHazard ? '本次操作需要：' + [
        req.goggles ? '护目镜' : '', req.gloves ? '防化手套' : '', req.hood ? '通风橱' : '', req.noIgnition ? '远离点火源' : ''
      ].filter(Boolean).join('、') + (extraTips ? '；' + extraTips : '') + '。确认后返回试剂架再次点击该试剂。' : '未选择待确认试剂。';
      status.className = 'adv-status ' + (pendingHazard ? 'warn' : '');
      if (status.textContent !== statusText) status.textContent = statusText;

      $('advSafeGoggles').checked = safety.goggles;
      $('advSafeGloves').checked = safety.gloves;
      $('advSafeHood').checked = safety.hood;
      $('advSafeNoIgnition').checked = safety.noIgnition;
      $('advHazardList').innerHTML = Object.keys(HAZ).map(k => `<div class="adv-hazard-item"><strong><span class="adv-badge ${HAZ[k].cls}">${HAZ[k].label}</span></strong><span>${esc(HAZ[k].tip)}</span></div>`).join('');
    }

    function showSafety(r, types) {
      pendingHazard = {id: r.id, name: r.name, formula: r.formula, types: types.slice()};
      openModal('safety');
    }

    ['goggles','gloves','hood','noIgnition'].forEach(k => {
      const cb = $({goggles:'advSafeGoggles', gloves:'advSafeGloves', hood:'advSafeHood', noIgnition:'advSafeNoIgnition'}[k]);
      cb.addEventListener('change', () => { safety[k] = cb.checked; renderSafety(); });
    });
    $('advSafetyConfirm').addEventListener('click', () => {
      if (!pendingHazard) return;
      const req = requiredFor(pendingHazard.types);
      if (req.goggles !== safety.goggles || req.gloves !== safety.gloves || req.hood !== safety.hood || req.noIgnition !== safety.noIgnition) return;
      approved.add(pendingHazard.id);
      showToast('已确认 ' + pendingHazard.name + ' 的虚拟防护条件，可返回试剂架添加');
      pendingHazard = null;
      renderSafety();
      setTimeout(() => { if (modal.classList.contains('on') && activeTab === 'safety') closeModal(); }, 500);
    });

    function hazardBlocked(e) {
      if (e.target.closest && e.target.closest('#advancedLab')) return false;
      const card = e.target.closest && e.target.closest('.reagent');
      const beaker = e.target.closest && e.target.closest('.beaker-card');
      // 烧杯卡片上的加热、清洗、倒掉等按钮不是“加入当前试剂”，不应被安全门禁拦截。
      if (beaker && e.target.closest && e.target.closest('button,[data-act]')) return false;
      const r = card ? lab.reagent(card.dataset.id) : (beaker ? lab.reagent(state.active) : null);
      if (!r) return false;
      const hs = hazardFor(r);
      if (!hs.length) return false;
      const req = requiredFor(hs);
      const ok = approved.has(r.id) && req.goggles === safety.goggles && req.gloves === safety.gloves && req.hood === safety.hood && req.noIgnition === safety.noIgnition;
      if (ok) return false;
      e.preventDefault();
      e.stopPropagation();
      if (e.stopImmediatePropagation) e.stopImmediatePropagation();
      showSafety(r, hs);
      return true;
    }
    document.addEventListener('click', hazardBlocked, true);
    document.addEventListener('dragstart', hazardBlocked, true);
    document.addEventListener('keydown', e => {
      if (e.key === 'Enter' || e.key === ' ' || e.key === 'Spacebar') hazardBlocked(e);
    }, true);

    function decorateHazards() {
      const list = $('reagentList');
      if (!list) return;
      list.querySelectorAll('.reagent[data-id]:not([data-hazard])').forEach(card => {
        const r = lab.reagent(card.dataset.id);
        const hs = hazardFor(r);
        card.dataset.hazard = hs.join(',') || 'none';
        if (!hs.length) return;
        const main = hs[0];
        const badge = document.createElement('span');
        badge.className = 'hazard-bookmark ' + HAZ[main].cls;
        badge.textContent = HAZ[main].short;
        badge.title = hs.map(t => HAZ[t].label).join(' · ');
        card.appendChild(badge);
      });
    }
    let badgeQueued = false;
    const list = $('reagentList');
    if (list) {
      new MutationObserver(() => {
        if (badgeQueued) return;
        badgeQueued = true;
        requestAnimationFrame(() => { badgeQueued = false; decorateHazards(); });
      }).observe(list, {childList: true, subtree: true});
      decorateHazards();
    }

    // ---------- lifecycle ----------
    function startThermoTimer() {
      if (thermoTimer) clearInterval(thermoTimer);
      thermoTimer = setInterval(() => {
        if (!modal.classList.contains('on') || activeTab !== 'thermo') return;
        const b = currentBeaker(number($('advThermoBeaker').value, 0));
        if (b && document.activeElement !== $('advThermoTemp') && Date.now() > thermoTempHoldUntil) $('advThermoTemp').value = Math.round(beakerTemp(b));
        renderThermo();
      }, 900);
    }

    document.addEventListener('visibilitychange', () => {
      if (document.hidden) stopTitAuto();
    });

    // redraw on resize
    let resizeTimer = null;
    window.addEventListener('resize', () => {
      if (!modal.classList.contains('on')) return;
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(() => {
        drawTitration();
        drawThermo(getThermoModel());
        if (activeTab === 'calorimetry') renderCalorimetry(false);
      }, 120);
    });

    // initial chart once the shell exists (hidden, but gives predictable state)
    startTitration();
    renderThermo();
    renderSafety();
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
