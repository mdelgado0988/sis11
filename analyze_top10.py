import json
import unicodedata
import pandas as pd

XLSX = r"C:\Users\jacob\Downloads\MorosidadSis11.xlsx"
CSV = r"C:\Proyectos\Global\MorosidadSis9_export_tmp.csv"

x = pd.read_excel(XLSX, header=None).iloc[6:].copy()
y = pd.read_csv(CSV, header=None, encoding="utf-8-sig", low_memory=False).iloc[2:].copy()

def s(v):
    if pd.isna(v):
        return ""
    return str(v).strip()

def text_key(v, zero_blank=False):
    value = unicodedata.normalize("NFKD", s(v)).encode("ascii", "ignore").decode().upper()
    if zero_blank and value in {"", "0", "NAN", "NONE"}:
        return ""
    return value

def n(v):
    if pd.isna(v) or s(v) == "":
        return None
    try:
        return float(v)
    except Exception:
        return None

def dt(v):
    return pd.to_datetime(v, dayfirst=True, errors="coerce")

def make_sis11(row):
    return {
        "code": s(row.iloc[2]), "id": n(row.iloc[0]),
        "emision": dt(row.iloc[6]), "desde": dt(row.iloc[7]), "hasta": dt(row.iloc[8]),
        "plan": s(row.iloc[5]), "cuotas": n(row.iloc[16]), "forma": s(row.iloc[17]),
        "prestamo": s(row.iloc[19]), "facturado": n(row.iloc[21]), "pagado": n(row.iloc[22]),
        "pendiente": n(row.iloc[24]), "corriente": n(row.iloc[25]), "30-60": n(row.iloc[26]),
        "60-90": n(row.iloc[27]), "90-120": n(row.iloc[28]), "120": n(row.iloc[29]),
        "por vencer": n(row.iloc[30]), "vencido": n(row.iloc[31]), "estatus": s(row.iloc[35]),
    }

def make_sis9(row):
    return {
        "code": s(row.iloc[0]), "recibo": n(row.iloc[3]),
        "emision": dt(row.iloc[4]), "desde": dt(row.iloc[8]), "hasta": dt(row.iloc[9]),
        "plan": s(row.iloc[12]), "cuotas": n(row.iloc[10]), "forma": s(row.iloc[18]),
        "prestamo": s(row.iloc[19]), "facturado": n(row.iloc[21]), "pagado": n(row.iloc[22]),
        "pendiente": n(row.iloc[23]), "corriente": n(row.iloc[24]), "30-60": n(row.iloc[25]),
        "60-90": n(row.iloc[26]), "90-120": n(row.iloc[27]), "120": n(row.iloc[28]),
        "por vencer": n(row.iloc[29]), "vencido": n(row.iloc[30]), "estatus": s(row.iloc[6]),
    }

sis11 = [make_sis11(r) for _, r in x.iterrows() if s(r.iloc[2])]
sis9 = [make_sis9(r) for _, r in y.iterrows() if s(r.iloc[0])]

def latest(rows):
    out = {}
    for row in rows:
        old = out.get(row["code"])
        key = (row["desde"] if pd.notna(row["desde"]) else pd.Timestamp.min,
               row["emision"] if pd.notna(row["emision"]) else pd.Timestamp.min,
               row.get("id", 0) or 0,
               row.get("recibo", 0) or 0)
        if old is None or key > old[0]:
            out[row["code"]] = (key, row)
    return {k: v[1] for k, v in out.items()}

a = latest(sis9)
b = latest(sis11)
common = set(a) & set(b)
fields = ["emision", "desde", "hasta", "plan", "cuotas", "forma", "prestamo", "facturado", "pagado", "pendiente", "corriente", "30-60", "60-90", "90-120", "120", "por vencer", "vencido", "estatus"]
text_fields = {"plan", "forma", "prestamo", "estatus"}
date_fields = {"emision", "desde", "hasta"}
diffs = []
for code in common:
    changed = {}
    for field in fields:
        av, bv = a[code].get(field), b[code].get(field)
        if field in date_fields:
            equal = (pd.isna(av) and pd.isna(bv)) or (pd.notna(av) and pd.notna(bv) and av == bv)
        elif field in text_fields:
            equal = text_key(av, zero_blank=field == "prestamo") == text_key(bv, zero_blank=field == "prestamo")
        else:
            equal = av is None and bv is None or av is not None and bv is not None and abs(av - bv) <= 0.01
        if not equal:
            changed[field] = {"sis9": av.isoformat() if field in date_fields and pd.notna(av) else av,
                              "sis11": bv.isoformat() if field in date_fields and pd.notna(bv) else bv}
    if changed:
        recent = max([z for z in (a[code]["desde"], b[code]["desde"]) if pd.notna(z)], default=pd.Timestamp.min)
        diffs.append({"code": code, "recent": recent.isoformat(), "differences": changed})

diffs.sort(key=lambda z: z["recent"], reverse=True)
print(json.dumps({"common": len(common), "with_differences": len(diffs), "top10": diffs[:10]}, ensure_ascii=False, indent=2))
