/*
 * 教学用溶液热力学与量热模型。
 *
 * 设计边界：
 * - 活度系数采用 Davies / 扩展 Debye-Hückel，适用于 I <= 0.5 mol/L 的课堂估算；
 * - 混合热采用二元规则溶液过量焓，溶解热单独列账，不把两者混为一个数；
 * - 相变潜热优先用 Watson 关联式估算水的汽化焓，熔化/升华使用标准值；
 * - 量热采用集总热容模型，显式记录加热、散热、相变与化学热，便于做能量闭合。
 *
 * 该模块不依赖 DOM，可独立测试；所有能量单位为 J，温度单位为 °C。
 */
(function (global) {
  'use strict';

  var R = 8.314462618; // J/(mol*K)
  var T0 = 298.15;
  var P0 = 101325;

  var ION_CHARGES = {
    'H+': 1, 'OH-': -1, 'Na+': 1, 'K+': 1, 'Cl-': -1, 'NO3': -1,
    'SO4': -2, 'CO3': -2, 'HCO3': -1, 'Cu2+': 2, 'Fe2+': 2, 'Fe3+': 3,
    'Zn2+': 2, 'Mg2+': 2, 'Ca2+': 2, 'Ba2+': 2, 'Ag+': 1, 'Mn2+': 2,
    'MnO4-': -1, 'Cr3+': 3, 'Cr2O7': -2, 'I-': -1, 'Br-': -1,
    'S2O3': -2, 'S4O6': -2, 'SO3': -2, 'NH4+': 1, 'CH3COO-': -1,
    'C6H5O-': -1, 'C2H5O-': -1, 'Ag(NH3)2+': 1, 'H2PO4-': -1, 'HPO4': -2
  };

  // 25 °C 附近的标准溶解焓，单位 kJ/mol；只用于课堂能量账本。
  var SOLUTION_ENTHALPY = {
    'NaCl': 3.9, 'NaOH': -44.5, 'KOH': -57.6, 'HCl': -74.8,
    'H2SO4': -95.3, 'HNO3': -33.3, 'CH3COOH': -1.5,
    'CuSO4': -73.3, 'FeSO4': -88.0, 'AgNO3': 22.6,
    'NH4NO3': 25.7, 'NH4Cl': 14.8, 'CaCl2': -82.9
  };

  // 电解质在 aq 中以离子存储；用化学计量最小量把离子对回配方名。
  var SALT_IONS = {
    'NaCl': {'Na+': 1, 'Cl-': 1}, 'NaOH': {'Na+': 1, 'OH-': 1},
    'KOH': {'K+': 1, 'OH-': 1}, 'HCl': {'H+': 1, 'Cl-': 1},
    'H2SO4': {'H+': 2, 'SO4': 1}, 'HNO3': {'H+': 1, 'NO3': 1},
    'CuSO4': {'Cu2+': 1, 'SO4': 1}, 'FeSO4': {'Fe2+': 1, 'SO4': 1},
    'AgNO3': {'Ag+': 1, 'NO3': 1}, 'NH4NO3': {'NH4+': 1, 'NO3': 1},
    'NH4Cl': {'NH4+': 1, 'Cl-': 1}, 'CaCl2': {'Ca2+': 1, 'Cl-': 2}
  };

  // 二元规则溶液过量焓参数，J/mol；负值表示放热。
  var MIX_OMEGA = {
    ethanol: -1050, methanol: -700, acetic: -420, acetone: -520,
    acetaldehyde: -380, phenol: -900
  };

  var MOLAR_MASS = { water: 18.015, ethanol: 46.068, acetic: 60.052, acetone: 58.08, methanol: 32.042 };
  var SOLUTE_CP = {'C2H5OH': 2.44, 'CH3OH': 2.53, 'CH3COOH': 2.05, 'CH3COCH3': 2.15};
  var DENSITY = {ethanol: 0.789, methanol: 0.792, acetic: 1.049, acetone: 0.784};

  function clamp(v, lo, hi) {
    return Math.max(lo, Math.min(hi, v));
  }

  function finite(v, fallback) {
    return Number.isFinite(+v) ? +v : fallback;
  }

  function ionicStrength(aq, volumeMl) {
    var V = Math.max(1e-6, finite(volumeMl, 0) / 1000);
    var sum = 0;
    for (var id in (aq || {})) {
      var z = ION_CHARGES[id] || 0;
      if (!z) continue;
      var c = Math.max(0, finite(aq[id], 0)) / V;
      sum += c * z * z;
    }
    return Math.min(2, 0.5 * sum);
  }

  function ionicStrengthFromMolality(molality) {
    // 对 1:1 电解质，I = m；对高电荷电解质由调用方传入离子强度。
    return Math.max(0, finite(molality, 0));
  }

  function debyeA(T) {
    // Davies 方程在 25 °C 的 A≈0.509；温度依赖用 (298.15/T)^1.5 近似。
    return 0.509 * Math.pow(T0 / Math.max(1, T), 1.5);
  }

  function activityCoefficient(I, z, tempC, model) {
    I = clamp(finite(I, 0), 0, 2);
    if (model === 'ideal' || I < 1e-12 || !z) return 1;
    if (model !== 'debye-huckel') model = 'davies';
    var T = Math.max(1, finite(tempC, 25) + 273.15);
    var A = debyeA(T);
    var sq = Math.sqrt(I);
    var log10g;
    if (model === 'debye-huckel') {
      // 扩展 Debye-Hückel，离子尺寸参数取 0.3 nm。
      log10g = -A * z * z * sq / (1 + 3.29 * 0.3 * sq);
    } else {
      // Davies：在 I=0.5 附近仍保持合理趋势。
      log10g = -A * z * z * (sq / (1 + sq) - 0.3 * I);
    }
    return Math.pow(10, clamp(log10g, -6, 0));
  }

  function meanActivityCoefficient(I, zPlus, zMinus, tempC, model) {
    var zp = Math.abs(finite(zPlus, 1)) || 1;
    var zm = Math.abs(finite(zMinus, 1)) || 1;
    var gp = activityCoefficient(I, zp, tempC, model);
    var gm = activityCoefficient(I, zm, tempC, model);
    return Math.pow(Math.pow(gp, zp) * Math.pow(gm, zm), 1 / (zp + zm));
  }

  function waterActivity(I) {
    // 以渗透系数近似；仅用于沸点/蒸汽压趋势，不替代活度计。
    return Math.exp(-0.018 * 2 * clamp(finite(I, 0), 0, 2) * 0.93);
  }

  function vaporPressurePa(tempC) {
    // Antoine（水）：1–100 °C 与 100–374 °C 两段，mmHg 转 Pa。
    var t = clamp(finite(tempC, 25), 1, 374);
    var mmHg;
    if (t <= 100) mmHg = Math.pow(10, 8.07131 - 1730.63 / (233.426 + t));
    else mmHg = Math.pow(10, 8.14019 - 1810.94 / (244.485 + t));
    return mmHg * 133.322368;
  }

  function kwAt(tempC) {
    // 水的离子积随温度变化；25 °C 时严格回到 1e-14。
    var T = clamp(finite(tempC, 25) + 273.15, 273.15, 647.096);
    var dH = 55900; // J/mol
    return 1e-14 * Math.exp(-dH / R * (1 / T - 1 / T0));
  }

  function boilingPointC(molality, iFactor) {
    var m = Math.max(0, finite(molality, 0));
    var i = Math.max(1, finite(iFactor, 1));
    return 100 + 0.512 * i * m;
  }

  function latentHeatVaporizationJPerMol(tempC, substance) {
    var t = Math.max(1, finite(tempC, 25) + 273.15);
    if (substance === 'ethanol') {
      var tcE = 514.0, tbE = 351.5, hvE = 38560;
      if (t >= tcE) return 0;
      return hvE * Math.pow((1 - t / tcE) / (1 - tbE / tcE), 0.38);
    }
    var tc = 647.096, tb = 373.15, hv = 40650;
    if (t >= tc) return 0;
    return hv * Math.pow((1 - t / tc) / (1 - tb / tc), 0.38);
  }

  function latentHeatFusionJPerMol(substance) {
    return substance === 'ethanol' ? 4900 : 6008;
  }

  function latentHeatSublimationJPerMol(tempC, substance) {
    return latentHeatFusionJPerMol(substance) + latentHeatVaporizationJPerMol(tempC, substance);
  }

  function heatCapacityJPerK(volumeMl, solutes) {
    // 水溶液近似：水 4.184 J/(g*K)，溶质按物种比热处理；离子用稀溶液修正值。
    var waterG = Math.max(0, finite(volumeMl, 0));
    var heat = waterG * 4.184;
    if (solutes && typeof solutes === 'object') {
      for (var id in solutes) {
        if (id === 'H2O' || id === 'H+' || id === 'OH-') continue;
        var mol = Math.max(0, finite(solutes[id], 0));
        var mass = mol * (MOLAR_MASS[id] || 60);
        heat += mass * (SOLUTE_CP[id] || 1.2);
      }
    }
    return heat;
  }

  function regularSolutionExcessJ(waterMol, organicMol, omegaJPerMol) {
    var nt = waterMol + organicMol;
    if (nt <= 1e-12) return 0;
    var x = organicMol / nt;
    return nt * x * (1 - x) * finite(omegaJPerMol, 0);
  }

  /**
   * 混合热：只计算有机溶剂与水的过量焓，不把溶解焓混入。
   * composition: {waterMl, ethanolMl, methanolMl, aceticMl, acetoneMl}
   */
  function heatOfMixingJ(composition) {
    var c = composition || {};
    var waterMol = Math.max(0, finite(c.waterMl, 0)) / MOLAR_MASS.water;
    var total = 0;
    var organics = [
      ['ethanol', 'ethanolMl', MOLAR_MASS.ethanol],
      ['methanol', 'methanolMl', MOLAR_MASS.methanol],
      ['acetic', 'aceticMl', MOLAR_MASS.acetic],
      ['acetone', 'acetoneMl', MOLAR_MASS.acetone]
    ];
    for (var k = 0; k < organics.length; k++) {
      var key = organics[k][0];
      var ml = Math.max(0, finite(c[organics[k][1]], 0));
      var mol = ml * (DENSITY[key] || 1) / organics[k][2];
      total += regularSolutionExcessJ(waterMol, mol, MIX_OMEGA[key]);
    }
    return total;
  }

  function solutionEnthalpyJ(composition) {
    var c = composition || {};
    var solutes = c.solutes || {};
    var remaining = {};
    var total = 0;
    for (var sid in solutes) remaining[sid] = Math.max(0, finite(solutes[sid], 0));
    // 先处理以配方名直接存储的分子/盐。
    for (var id in remaining) {
      var h = SOLUTION_ENTHALPY[id];
      if (h == null) continue;
      total += remaining[id] * h * 1000;
      remaining[id] = 0;
    }
    // 再把离子对回盐；每一步取化学计量允许的最小量，避免重复计账。
    for (var salt in SALT_IONS) {
      var ions = SALT_IONS[salt], n = Infinity;
      for (var ion in ions) n = Math.min(n, (remaining[ion] || 0) / ions[ion]);
      if (!Number.isFinite(n) || n <= 1e-12) continue;
      total += n * SOLUTION_ENTHALPY[salt] * 1000;
      for (var used in ions) remaining[used] -= n * ions[used];
    }
    return total;
  }

  /**
   * 单步集总热容模型。返回新的温度/体积与能量分项，不修改输入对象。
   * state: {tempC, volumeMl, solutes:{id:mol}, powerW, ambientC, extraHeatJ}
   */
  function stepThermal(state, dt) {
    var s = state || {};
    var temp = finite(s.tempC, 25);
    var vol = Math.max(0, finite(s.volumeMl, 0));
    var power = clamp(finite(s.powerW, 0), 0, 5000);
    var ambient = finite(s.ambientC, 25);
    var extra = finite(s.extraHeatJ, 0);
    var dtv = Math.max(0, finite(dt, 0));
    var solutes = s.solutes || {};
    var qIn = power * dtv;
    var qChem = extra;
    var qLoss = 0.62 * (temp - ambient) * dtv; // 有符号：低于环境时从环境吸热
    var qVap = 0;
    var qVent = 0;
    var evapMl = 0;
    var minVolumeReached = false;
    var bp = boilingPointC(s.molality, s.iFactor);
    var minVolume = Math.max(0, finite(s.minVolumeMl, 0));
    var net = qIn + qChem - qLoss;
    var cap = Math.max(1, heatCapacityJPerK(vol, solutes));
    var tempStart = temp;
    var capStart = cap;

    if (vol <= 1e-9) {
      // 空烧：热量只提高杯体温度，交给上层做炸裂判定。
      temp = clamp(temp + net / 80, -20, 600);
      return {tempC: temp, volumeMl: 0, evaporatedMl: 0, qInJ: qIn, qLossJ: qLoss, qVapJ: 0, qVentJ: 0, qChemJ: qChem, qSensibleJ: 80 * (temp - tempStart), atBoiling: false, dry: true, boilingPointC: bp};
    }

    if (temp < bp - 1e-9) {
      temp += net / cap;
      if (temp > bp) {
        var over = (temp - bp) * cap;
        temp = bp;
        net = over; // 超过沸点的部分转给相变
      } else {
        net = 0;
      }
    } else if (temp > bp + 1e-9) {
      // 初始温度高于沸点：先闪蒸到沸点，把显热转成汽化热。
      var flash = (temp - bp) * cap;
      temp = bp;
      net += flash;
    } else {
      // 已在沸点：净放热时允许降温；净吸热才进入汽化。
      if (net < 0) {
        temp += net / cap;
        net = 0;
      }
    }

    if (temp >= bp - 1e-6 && net > 0) {
      var hv = latentHeatVaporizationJPerMol(temp);
      if (hv > 1) {
        var nEvap = net / hv;
        var maxEvap = Math.max(0, vol - minVolume) / 18.015;
        nEvap = Math.min(nEvap, maxEvap);
        var capped = nEvap >= maxEvap - 1e-12;
        evapMl = nEvap * 18.015;
        vol = Math.max(0, vol - evapMl);
        qVap = nEvap * hv;
        if (evapMl <= 0) qVap = 0;
        // 蒸干或浓缩到最小体积后，剩余热量不再有液体吸收，按逸散计，避免能量账本出现缺口。
        var leftover = net - qVap;
        if (leftover > 1e-9 && (capped || vol <= 1e-9)) {
          qVent += leftover;
          if (vol > 1e-9) minVolumeReached = true;
        }
      }
    }

    return {
      tempC: temp,
      volumeMl: vol,
      evaporatedMl: evapMl,
      qInJ: qIn,
      qLossJ: qLoss,
      qVapJ: qVap,
      qVentJ: qVent,
      qChemJ: qChem,
      qSensibleJ: capStart * (temp - tempStart),
      atBoiling: temp >= bp - 1e-6,
      dry: vol <= 1e-9,
      minVolumeReached: minVolumeReached,
      boilingPointC: bp
    };
  }

  function simulateCalorimetry(options) {
    var o = options || {};
    var duration = clamp(finite(o.durationS, 60), 1, 600);
    var steps = clamp(Math.ceil(finite(o.steps, 240)), 30, 1200);
    var dt = duration / steps;
    var s = {
      tempC: clamp(finite(o.initialTempC, 25), -20, 600),
      volumeMl: Math.max(0.4, finite(o.volumeMl, 100)),
      solutes: o.solutes || {},
      molality: Math.max(0, finite(o.molality, 0)),
      iFactor: Math.max(1, finite(o.iFactor, 1))
    };
    var power = clamp(finite(o.powerW, 1800), 0, 5000);
    var ambient = clamp(finite(o.ambientC, 25), -20, 60);
    var samples = [];
    var totals = {qInJ: 0, qLossJ: 0, qVapJ: 0, qVentJ: 0, qChemJ: 0, qSensibleJ: 0, evaporatedMl: 0, maxTempC: s.tempC, boilingPointC: boilingPointC(s.molality, s.iFactor), dry: false, minVolumeReached: false};
    var soluteMol = 0;
    for (var sid in s.solutes) {
      if (sid === 'H2O' || sid === 'H+' || sid === 'OH-') continue;
      soluteMol += Math.max(0, finite(s.solutes[sid], 0));
    }
    var minVolumeMl = soluteMol > 1e-6 ? 0.4 : 0;
    for (var i = 0; i <= steps; i++) {
      var t = i * dt;
      if (i) {
        var r = stepThermal({tempC: s.tempC, volumeMl: s.volumeMl, solutes: s.solutes, powerW: power, ambientC: ambient, molality: s.molality, iFactor: s.iFactor, minVolumeMl: minVolumeMl}, dt);
        s.tempC = r.tempC;
        s.volumeMl = r.volumeMl;
        totals.qInJ += r.qInJ;
        totals.qLossJ += r.qLossJ;
        totals.qVapJ += r.qVapJ;
        totals.qVentJ += r.qVentJ || 0;
        totals.qChemJ += r.qChemJ;
        totals.qSensibleJ += r.qSensibleJ;
        totals.evaporatedMl += r.evaporatedMl;
        totals.maxTempC = Math.max(totals.maxTempC, r.tempC);
        totals.boilingPointC = r.boilingPointC;
        totals.minVolumeReached = totals.minVolumeReached || !!r.minVolumeReached;
        if (s.volumeMl <= 1e-9) totals.dry = true;
      }
      samples.push({t: t, tempC: s.tempC, volumeMl: s.volumeMl});
      if (totals.dry) break;
    }
    totals.energyBalanceJ = totals.qInJ + totals.qChemJ - totals.qLossJ - totals.qVapJ - totals.qVentJ - totals.qSensibleJ;
    return {samples: samples, totals: totals, final: {tempC: s.tempC, volumeMl: s.volumeMl, dry: totals.dry, minVolumeReached: totals.minVolumeReached}};
  }

  var api = {
    R: R,
    ionicStrength: ionicStrength,
    ionicStrengthFromMolality: ionicStrengthFromMolality,
    activityCoefficient: activityCoefficient,
    meanActivityCoefficient: meanActivityCoefficient,
    waterActivity: waterActivity,
    vaporPressurePa: vaporPressurePa,
    kwAt: kwAt,
    boilingPointC: boilingPointC,
    latentHeatVaporizationJPerMol: latentHeatVaporizationJPerMol,
    latentHeatFusionJPerMol: latentHeatFusionJPerMol,
    latentHeatSublimationJPerMol: latentHeatSublimationJPerMol,
    heatCapacityJPerK: heatCapacityJPerK,
    heatOfMixingJ: heatOfMixingJ,
    solutionEnthalpyJ: solutionEnthalpyJ,
    stepThermal: stepThermal,
    simulateCalorimetry: simulateCalorimetry,
    ION_CHARGES: ION_CHARGES,
    SOLUTION_ENTHALPY: SOLUTION_ENTHALPY
  };
  global.ChemThermo = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
