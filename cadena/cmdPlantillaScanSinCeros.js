//block
//noreplace
/**
 * Name: cmdPlantillaScanSinCeros
 * Purpose: MSN-000325 (AXX-13571) - scan command of the accounting templates. Runs the template's own data chain with its
 *          original context and drops the rows whose lines all give 0, so the template answers «0 transactions created»
 *          instead of saving a posted entry without lines (which blocks ClosePeriod, rule 181).
 * Author: AIDEN (MSN-000325), same code as cmdPlantillaScanSinCeros of AXX-9973
 */
/*
 * Input  : { templateCode, chain, context }  context = the context the template sent to its chain, as text
 *          (written with the same variables and quotes) or as an object.
 * Output : the original response. A list loses only its all-zero rows; an object answer whose lines all give 0
 *          becomes []. Nothing is added to or changed in a row: without all-zero rows the response is identical.
 *          It returns the original chain's response, not {ok,msg,outData}, because the template engine reads that
 *          response as its rows.
 * Effects: none; reads the template only. If the original chain fails, it fails with the same message. If the
 *          template cannot be read or a formula cannot be evaluated, the original response is returned complete.
 * Rows are evaluated like the engine: condition; map + mapCondition (only on map lines); '_' resolves against the row;
 * lines that read the running difference (_diff...) are not evaluated. A line's amount is debit/credit, plus
 * xDebit/xCredit only when the line has xCurrency (y and z likewise), as the engine discards x amounts without xCurrency.
 * Use, in the template YAML:
 *   scanCommand:
 *     cmd: ExeChain
 *     data:
 *       chain: cmdPlantillaScanSinCeros
 *       context: '{templateCode:''<code>'',chain:''<data chain>'',context:"<the template's former context>"}'
 */
const has = (v) => v !== null && v !== undefined && String(v).trim() !== "";
const input = (typeof context === "string") ? JSON.parse(context) : (context || {});
const templateCode = has(input.templateCode) ? String(input.templateCode) : "";
const chainName = has(input.chain) ? String(input.chain) : "";
if (!templateCode || !chainName) throw new Error("@cmdPlantillaScanSinCeros: templateCode y chain son obligatorios");
const originalContext = (typeof input.context === "string") ? input.context : JSON.stringify(has(input.context) ? input.context : {});

doCmd({ cmd: "ExeChain", data: { chain: chainName, context: originalContext } });
if (!ExeChain || ExeChain.ok !== true) throw new Error("@" + String((ExeChain && ExeChain.msg) || (chainName + " no respondió")));
const original = ExeChain.outData;

let lines = null;
try {
    doCmd({ cmd: "RepoTransactionTemplate", data: { operation: "GET", filter: "code='" + templateCode.replace(/'/g, "''") + "'" } });
    const tpl = (RepoTransactionTemplate && RepoTransactionTemplate.ok && Array.isArray(RepoTransactionTemplate.outData)) ? RepoTransactionTemplate.outData[0] : null;
    const jc = tpl ? (typeof tpl.jConfig === "string" ? JSON.parse(tpl.jConfig) : tpl.jConfig) : null;
    lines = (jc && Array.isArray(jc.Lines)) ? jc.Lines : null;
} catch (e) {
    lines = null;
}
if (!lines) return original; // template unreadable: no control

const compiled = {};
const ev = (expr, ctx) => {
    if (typeof expr === "number" || typeof expr === "boolean") return expr;
    const src = String(expr);
    if (!compiled[src]) compiled[src] = new Function("context", "return (" + src.replace(/_/g, "context.") + ");");
    return compiled[src](ctx);
};
const test = (expr, ctx) => {
    const v = ev(expr, ctx);
    if (typeof v !== "boolean") throw new Error("@condición no booleana: " + String(expr));
    return v;
};
const usesDiff = (l) => ["condition", "debit", "credit", "xDebit", "xCredit"].some((k) => has(l[k]) && String(l[k]).indexOf("_diff") >= 0);
const amountKeys = (l) => {
    const keys = ["debit", "credit"];
    if (has(l.xCurrency)) keys.push("xDebit", "xCredit");
    if (has(l.yCurrency)) keys.push("yDebit", "yCredit");
    if (has(l.zCurrency)) keys.push("zDebit", "zCredit");
    return keys.filter((k) => has(l[k]));
};
const lineHasAmount = (l, ctx) => amountKeys(l).some((k) => {
    const v = ev(l[k], ctx);
    if (typeof v !== "number" || !isFinite(v)) throw new Error("@monto no numérico: " + String(l[k]));
    return v !== 0;
});
const rowHasAmount = (row) => {
    const ctx = JSON.parse(JSON.stringify(row));
    for (let i = 0; i < lines.length; i++) {
        const l = lines[i] || {};
        if (usesDiff(l)) continue;
        if (has(l.condition) && !test(l.condition, ctx)) continue;
        if (has(l.map)) {
            const items = ev(l.map, ctx);
            if (!Array.isArray(items)) throw new Error("@map sin lista: " + String(l.map));
            for (let k = 0; k < items.length; k++) {
                ctx.item = items[k];
                if (has(l.mapCondition) && !test(l.mapCondition, ctx)) continue;
                if (lineHasAmount(l, ctx)) return true;
            }
            // like the engine, _item keeps the last element for the following lines
        } else if (lineHasAmount(l, ctx)) {
            return true;
        }
    }
    return false;
};

try {
    if (Array.isArray(original)) {
        const kept = original.filter((row) => rowHasAmount(row));
        return kept.length === original.length ? original : kept;
    }
    if (original !== null && typeof original === "object") return rowHasAmount(original) ? original : [];
    return original;
} catch (e) {
    return original; // a formula could not be evaluated: no control
}
