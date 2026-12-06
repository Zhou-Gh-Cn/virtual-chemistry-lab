# -*- coding: utf-8 -*-
"""Build the intentionally hard-to-read NB reagent module from the scraped JSON."""
import json, re
from pathlib import Path

root = Path(__file__).resolve().parent.parent
raw = json.loads((root / "nb-reagents-raw.json").read_text(encoding="utf-8"))
kind_code = {"solid": 1, "liquid": 2, "gas": 4}
SUBS = "₀₁₂₃₄₅₆₇₈₉"

SPECIAL = {
    "沙子": "SiO2", "沸石": "SiO2", "粗盐": "NaCl", "空气": "Air",
    "氨水": "NH3·H2O", "双氧水": "H2O2", "碘水": "I2",
    "硬水": "Ca(HCO3)2", "自来水": "H2O", "肥皂水": "C17H35COONa",
    "汽油": "C8H18", "四氯化碳": "CCl4", "淀粉溶液": "(C6H10O5)n",
    "品红溶液": "C20H19N3", "葡萄糖溶液": "C6H12O6", "蒸馏水": "H2O",
    "石灰水": "Ca(OH)2", "澄清石灰水": "Ca(OH)2",
    "酚酞": "C20H14O4", "石蕊": "C7H7O4N",
    "甲基红": "C15H15N3O2", "甲基橙": "C14H14N3SO3Na",
}

def clean_formula(name, eq, kind):
    if name in SPECIAL:
        s = SPECIAL[name]
    else:
        s = eq.strip()
        s = s.split("%")[0]
        prev = None
        while prev != s:
            prev = s
            s = re.sub(r"_(?:lx|ln|aq|l|g|s|b|bag|#1)$", "", s)
        s = s.replace("，", "/").replace(",", "/")
        s = s.replace("(葡萄糖)", "").replace("（葡萄糖）", "")
        s = s.replace("_#1", "")
        s = s.replace("_s", "").replace("_b", "").replace("_bag", "")
    if s in ("O2/N2", "O2/N2"):
        s = "Air"
    return s or name

def pretty(f):
    if f == "Air":
        return "空气"
    parts = []
    for seg in f.split("·"):
        out = []
        for i, ch in enumerate(seg):
            if ch.isdigit():
                if i == 0 or seg[i-1] in "·(":
                    out.append(ch)
                else:
                    out.append(SUBS[int(ch)])
            elif ch == "n" and i == len(seg)-1 and i and seg[i-1] == ")":
                out.append("ₙ")
            else:
                out.append(ch)
        parts.append("".join(out))
    return "·".join(parts)

def category(name, kind, f):
    if kind == "solid":
        return "固体"
    if kind == "gas":
        return "其他"
    if any(x in name for x in ("酚酞", "石蕊", "甲基", "品红", "淀粉")):
        return "指示"
    if re.fullmatch(r"(稀|浓)?(硫酸|盐酸|硝酸|醋酸|磷酸|硼酸|亚硫酸)(溶液)?", name) or name in ("氨水", "石灰水", "澄清石灰水") or name.startswith("氢氧化"):
        return "酸碱"
    if any(x in name for x in ("高锰酸钾", "重铬酸钾", "双氧水", "碘水", "氯水", "溴水", "次氯酸")):
        return "氧化"
    if any(x in name for x in ("乙醇", "汽油", "四氯化碳", "葡萄糖", "蔗糖", "苯酚")) or (("醋酸" in name) and not any(x in name for x in ("醋酸钠", "醋酸钾", "醋酸钙"))):
        return "有机"
    if re.search(r"(Na|K|Ca|Ba|Mg|Al|Fe|Cu|Zn|Ag|Pb|Mn|Li|NH4)", f) and re.search(r"(Cl|NO3|SO4|CO3|HCO3|OH|I|Br|S|SO3|S2O3|ClO|ClO3|MnO4|Cr2O7|CH3COO|SiO3|PO4)", f):
        return "盐"
    return "其他"

def color_for(name, kind, f):
    if kind == "gas":
        if f == "Cl2": return "#c4da6c"
        if f == "Br2": return "#c46a2a"
        if f == "NO2": return "#b96a3f"
        if f == "F2": return "#d7e6a0"
        return "#cfe6f7"
    if kind == "solid":
        if name in ("铜粉", "铜丝段"): return "#b96a3f"
        if "Cu(OH)2" in f: return "#2b8fd0"
        if "CuSO4" in f and "5H2O" in f: return "#1f6fd0"
        if "Fe2O3" in f: return "#a94a2a"
        if "Fe3O4" in f or "CuO" in f or "CuS" in f or "MnO2" in f: return "#3a3a42"
        if "KMnO4" in f: return "#6a2a8a"
        if f in ("S",): return "#d8c44a"
        if f in ("I2",): return "#6a2a8a"
        if f in ("P", "P4"): return "#c45a3a"
        if f == "Ag" or f == "AgCl": return "#c8d0d8"
        return "#c9c2a8"
    if any(x in name for x in ("酚酞",)): return "#f4f4f4"
    if "石蕊" in name: return "#8a5ab5"
    if "甲基红" in name: return "#d94b4b"
    if "甲基橙" in name: return "#e88a2a"
    if "品红" in name: return "#c2185b"
    if "淀粉" in name: return "#eef4ff"
    if "K2MnO4" in f: return "#2e7d5a"
    if "MnO4" in f: return "#6a2a8a"
    if "Cu" in f: return "#1f8fd0"
    if "Fe" in f:
        if "亚铁" in name or "FeSO4" in f: return "#9dc79a"
        return "#c79534"
    if f == "I2" or name == "碘水": return "#8a5a2a"
    if f == "Br2": return "#c46a2a"
    return "#e8f4ff"

ION_SPECIES = {
    "Al3+": ("Al", "Al³⁺", 3), "Pb2+": ("Pb", "Pb²⁺", 2),
    "Li+": ("Li", "Li⁺", 1), "S2-": ("S", "S²⁻", -2),
    "ClO-": ("ClO", "ClO⁻", -1), "ClO3-": ("ClO3", "ClO₃⁻", -1),
    "SiO3": ("SiO3", "SiO₃²⁻", -2), "PO4": ("PO4", "PO₄³⁻", -3),
    "HSO4": ("HSO4", "HSO₄⁻", -1), "HSO3": ("HSO3", "HSO₃⁻", -1),
    "C17H35COO-": ("C17H35COO", "C₁₇H₃₅COO⁻", -1),
}

def ions_for(name, f, kind):
    if kind != "liquid":
        return {}, ""
    if any(x in name for x in ("酚酞", "石蕊", "甲基", "品红", "淀粉")):
        ind = "phenol" if "酚酞" in name else ("starch" if "淀粉" in name else "litmus")
        return {}, ind
    if name in ("蒸馏水", "自来水"):
        return {}, ""
    if name == "硬水":
        return {"Ca2+": 0.0002, "HCO3": 0.0002}, ""
    if name == "肥皂水":
        return {"C17H35COO-": 0.005}, ""
    if name == "氨水":
        return {"NH3": 0.02}, ""
    if name in ("双氧水",):
        return {"H2O2": 0.01}, ""
    if name == "碘水":
        return {"I2": 0.0005}, ""
    if name in ("汽油", "四氯化碳"):
        return {}, ""
    if name == "乙醇":
        return {"C2H5OH": 0.02}, ""
    if name in ("葡萄糖溶液",):
        return {"C6H12O6": 0.01}, ""
    if name == "稀醋酸":
        return {"CH3COOH": 0.03}, ""
    if name in ("亚硫酸",):
        return {"H2SO3": 0.02}, ""
    if name in ("磷酸", "硼酸"):
        return {f: 0.02}, ""
    if name in ("三氧化硫",):
        return {"SO3": 0.02}, ""
    if name in ("浓硫酸", "硫酸"):
        return {"H+": 0.08 if name == "浓硫酸" else 0.04, "SO4": 0.04 if name == "浓硫酸" else 0.02}, ""
    if name in ("稀硫酸",):
        return {"H+": 0.04, "SO4": 0.02}, ""
    if name in ("浓盐酸", "稀盐酸"):
        return {"H+": 0.10 if name == "浓盐酸" else 0.02, "Cl-": 0.10 if name == "浓盐酸" else 0.02}, ""
    if name in ("浓硝酸", "稀硝酸"):
        return {"H+": 0.08 if name == "浓硝酸" else 0.02, "NO3": 0.08 if name == "浓硝酸" else 0.02}, ""
    if name.startswith("氢氧化") or name in ("澄清石灰水", "石灰水"):
        if "钡" in name: return {"Ba2+": 0.004, "OH-": 0.008}, ""
        if "钙" in name or "石灰水" in name: return {"Ca2+": 0.004, "OH-": 0.008}, ""
        if "钾" in name: return {"K+": 0.02, "OH-": 0.02}, ""
        return {"Na+": 0.02, "OH-": 0.02}, ""

    if "高锰酸钾" in name:
        return {"K+": 0.02, "MnO4-": 0.02}, ""
    if "锰酸钾" in name:
        return {}, ""
    # Common salt / acid-salt heuristic.
    cation = None
    if "NH4" in f:
        cation = "NH4+"
    elif "Fe" in f:
        cation = "Fe2+" if "亚铁" in name else "Fe3+"
    elif "Al" in f:
        cation = "Al3+"
    elif "Pb" in f:
        cation = "Pb2+"
    elif "Cu" in f:
        cation = "Cu2+"
    elif "Zn" in f:
        cation = "Zn2+"
    elif "Ag" in f:
        cation = "Ag+"
    elif "Mn" in f:
        cation = "Mn2+"
    elif "Ba" in f:
        cation = "Ba2+"
    elif "Ca" in f:
        cation = "Ca2+"
    elif "Mg" in f:
        cation = "Mg2+"
    elif "Li" in f:
        cation = "Li+"
    elif "K" in f:
        cation = "K+"
    elif "Na" in f:
        cation = "Na+"

    anion = None
    for token, ion in (
        ("ClO3", "ClO3-"), ("ClO", "ClO-"), ("MnO4", "MnO4-"),
        ("Cr2O7", "Cr2O7"), ("CH3COO", "CH3COO-"), ("HCO3", "HCO3"),
        ("CO3", "CO3"), ("HSO4", "HSO4"), ("SO4", "SO4"),
        ("SO3", "SO3"), ("S2O3", "S2O3"), ("NO3", "NO3"),
        ("SiO3", "SiO3"), ("PO4", "PO4"), ("OH", "OH-"),
        ("Cl", "Cl-"), ("Br", "Br-"), ("I", "I-"), ("S", "S2-"),
    ):
        if token in f:
            anion = ion
            break
    if cation and anion:
        aq = {cation: 0.02, anion: 0.02}
        if anion in ("CO3", "SO4", "SO3", "S2-", "SiO3"):
            aq[anion] = 0.01
        return aq, ""
    return {}, ""

def flags_for(name, kind, f):
    flags = 0
    if any(x in name for x in ("酚酞", "石蕊", "甲基", "品红", "淀粉")):
        flags |= 1
    if name in ("汽油", "四氯化碳"):
        flags |= 4
    return flags

def enc_ion(aq):
    if not aq:
        return "-"
    return ",".join(f"{k}:{v:g}" for k, v in aq.items())

def solid_key(name, f):
    return {
        "沙子": "SiO2", "沸石": "SiO2", "粗盐": "NaCl",
        "木炭": "C", "木炭粉": "C", "活性炭": "C",
        "铁钉": "Fe", "铁粉": "Fe", "铜丝段": "Cu", "短镁条": "Mg",
        "铝片": "Al", "大理石块": "CaCO3", "胆矾": "CuSO4·5H2O",
        "葡萄糖": "C6H12O6", "八水合氢氧化钡": "Ba(OH)2·8H2O",
    }.get(name, f)

def gas_key(name, f):
    return "Air" if name in ("空气", "空气气囊") else f

def rows(kind):
    out = []
    for i, item in enumerate(raw[kind]):
        name, eq = item["name"], item["eq"]
        f = clean_formula(name, eq, kind)
        p = pretty(f)
        cat = category(name, kind, f)
        color = color_for(name, kind, f)
        if kind == "liquid":
            aq, ind = ions_for(name, f, kind)
            dose = 2 if (flags_for(name, kind, f) & 1) else (10 if name in ("浓硫酸", "浓盐酸", "浓硝酸") else 20)
            solid = gas = ""
        elif kind == "solid":
            aq, ind = {}, ""
            dose = 0.012
            solid, gas = solid_key(name, f), ""
        else:
            aq, ind = {}, ""
            dose = 0.01
            solid, gas = "", gas_key(name, f)
        fl = flags_for(name, kind, f)
        out.append("|".join((name, f, p, cat, color, f"{dose:g}", enc_ion(aq), solid, gas, str(fl), ind or "")))
    return ";".join(out)

solid_s, liquid_s, gas_s = rows("solid"), rows("liquid"), rows("gas")
ion_s = ";".join("|".join((k, v[0], v[1], str(v[2]))) for k, v in ION_SPECIES.items())

js = f'''/* NB reagent data. The layout is deliberately hostile: compact rows + bit flags. */
(()=>{{
const 固=1,液=2,气=4,神=Symbol.for('nb.reagents');
const 字="{solid_s}", 液字="{liquid_s}", 气字="{gas_s}", 离字="{ion_s}";
const 数=x=>+x||0;
const 拆=(s,k)=>s.split(';').filter(Boolean).map((v,i)=>{{
 const [名,原,显,类,色,量,水,固相,气相,旗,指]=v.split('|'), f=数(旗), aq={{}};
 if(水&&水!=='-') 水.split(',').forEach(x=>{{const [a,b]=x.split(':');if(a)aq[a]=数(b)}});
 return {{id:'nb_'+['s','l','g'][k>>1]+'_'+i,name:名,formula:显,formulaRaw:原,cat:类,kind:k===固?'solid':k===液?'liquid':'gas',color:色,dose:数(量),amt:数(量),aq:aq,solid:固相||undefined,gas:气相||undefined,ind:指?{{[指]:1}}:undefined,fixed:!!(f&1),nowater:!!(f&4)}};
}});
const 总=[...拆(字,固),...拆(液字,液),...拆(气字,气)];
const 种={{}};
总.forEach(r=>{{
 if(r.solid) 种[r.solid]={{f:r.formula,raw:r.solid,q:0}};
 if(r.gas&&r.gas!=='Air') 种[r.gas]={{f:r.formula,raw:r.gas,q:0}};
 if(r.kind==='liquid'&&r.formulaRaw&&!/[%·/]/.test(r.formulaRaw)) 种[r.formulaRaw]={{f:r.formula,raw:r.formulaRaw,q:0}};
}});
种.Air={{f:'空气',raw:'Air',q:0}};
离字.split(';').filter(Boolean).forEach(v=>{{const [k,原,显,q]=v.split('|');种[k]={{f:显,raw:原,q:数(q)}}}});
const 镜=new Proxy(总,{{get(t,k){{return k==='byKind'?t.reduce((a,r)=>(a[r.kind]=(a[r.kind]||0)+1,a),{{}}):Reflect.get(t,k)}}}});
Object.defineProperty(window,神,{{value:镜,configurable:true}});
window.__NB_REAGENTS__=window[神];
window.__NB_SPECIES__=种;
}})();
'''
(root / "web" / "js" / "nb-reagents.js").write_text(js, encoding="utf-8")
print("solid", len(raw["solid"]), "liquid", len(raw["liquid"]), "gas", len(raw["gas"]))
print("js bytes", len(js.encode("utf-8")))
print("sample", js[:500])
