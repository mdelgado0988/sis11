//block
//noreplace
/**
 * Name: cmdPaqueteDocumentalEmision
 * Purpose: Genera el paquete documental de emisión de una póliza en un orden fijo: borra los documentos de esas mismas entradas generados antes (la oferta y el listado de la cotización), toma del producto los Documents que llevan issueOrder, los genera de a uno en ese orden y graba cada documento por separado, para que la pestaña Documentos de la póliza los muestre en ese orden. Devuelve la lista final de documentos de la póliza.
 * Author: AIDEN Mission Configurator (MSN-000290)
 */
/*
  Input: {policyId, dryRun?} — dryRun:true evalúa condiciones y datos y devuelve el plan, sin generar ni grabar nada.
  Output: {ok, msg, policyId, documents:[{order, name, template, id, fileName}], skipped:[{order, name}],
          deleted:[{id, name, fileName}], policyDocuments:[Document], errors:[]}
  Rules:
   - Entra cada entrada de Documents del producto de la póliza con issueOrder numérico y plantilla, salvo action ISSUE
     (esas ya las genera la emisión: así un documento nunca sale dos veces). Orden: issueOrder ascendente; a igual
     issueOrder, el orden del producto.
   - Por entrada, igual que la emisión: si tiene condition se evalúa con _pol = la póliza y sólo sigue si da true;
     customContext se evalúa igual y su resultado va en custom; la plantilla se genera con la póliza más custom y se
     graba un Document (contacto = tomador, name = nombre de la entrada). Si la plantilla no se genera tras dos
     intentos queda el documento con archivo "Pending..." como hace la emisión.
   - Antes de generar se borran de la póliza los documentos cuyo nombre es el de una entrada del paquete (con o sin
     condición cumplida): los que imprimió la oferta (Oferta, Listado de Endosos) o una emisión anterior. No se
     tocan los documentos asociados a un requisito ni los de otros nombres (cargados por el usuario, emisión nativa).
     dryRun los lista en deleted sin borrarlos.
   - Una entrada de oferta (action QUOTE, o sin action: la que imprime el flujo con cmdGeneraCotizacion, como la
     Oferta de CAR) se vuelve a generar como la oferta que fue: con el número de oferta
     (Main.proposalPrefix + número de póliza) en lugar del número de póliza, en sus datos y en su condición; salvo
     que la entrada lleve packagePolicyCode: true (el Listado de Endosos), que se imprime con el número de póliza.
   - policyDocuments = los documentos de la póliza al terminar, por id: el uiCode del disparador los pone en la
     respuesta de IssuePolicy para que la pestaña Documentos se vea actualizada sin recargar.
   - Un error en una entrada no corta las demás; al final, si hubo errores, la cadena falla con la lista (queda en el
     registro del disparador). Los documentos ya grabados quedan.
   - Disparada después de IssuePolicy por el trigger MSN290_CAR_PAQUETE_DOC (sólo producto CAR).
  History: 2026-12-02 MSN-000290 (AXX-12923) creada; la Oferta del paquete lleva el número de oferta.
           2026-12-02 MSN-000300 (AXX-13157) borra los documentos previos de las entradas del paquete; packagePolicyCode;
           devuelve policyDocuments.
           2026-12-02 MSN-000302 (AXX-13172) una entrada sin action también es oferta: la Oferta de CAR la imprime ahora el
           flujo (cmdGeneraCotizacion) y ya no la cotización.
*/

const policyId = Number(context.policyId);
const dryRun = context.dryRun === true;
if (!(policyId > 0)) throw new Error('@cmdPaqueteDocumentalEmision: policyId requerido');

doCmd({ cmd: 'RepoLifePolicy', data: { operation: 'GET', include: ['Coverages', 'PayPlan', 'Insureds', 'InsuredObjects', 'Documents'], filter: 'id = ' + policyId, noTracking: true } });
const policy = RepoLifePolicy.outData && RepoLifePolicy.outData[0];
if (!policy) throw new Error('@No se pudo recuperar la póliza ' + policyId + ': ' + RepoLifePolicy.msg);
const previousDocuments = policy.Documents || [];
delete policy.Documents;

doCmd({ cmd: 'RepoProduct', data: { operation: 'GET', filter: "code = '" + String(policy.productCode).replace(/'/g, "''") + "'" } });
const product = RepoProduct.outData && RepoProduct.outData[0];
if (!product) throw new Error('@No se pudo recuperar el producto ' + policy.productCode);
const config = JSON.parse(product.configJson || '{}');

const entries = (config.Documents || [])
  .map(function (d, i) { return { d: d, i: i }; })
  .filter(function (x) {
    const d = x.d;
    return d && d.template && d.issueOrder !== null && d.issueOrder !== undefined && String(d.issueOrder).trim() !== ''
      && !isNaN(Number(d.issueOrder)) && String(d.action || '').toUpperCase() !== 'ISSUE';
  })
  .sort(function (a, b) { return (Number(a.d.issueOrder) - Number(b.d.issueOrder)) || (a.i - b.i); })
  .map(function (x) { return x.d; });

const result = { ok: true, msg: '', policyId: policyId, policyCode: policy.code, dryRun: dryRun, documents: [], skipped: [], deleted: [], policyDocuments: [], errors: [] };
if (!entries.length) { result.msg = 'El producto ' + policy.productCode + ' no tiene documentos con issueOrder'; return result; }

const packageNames = entries.map(function (d) { return String(d.name || '').trim(); }).filter(function (n) { return n !== ''; });
previousDocuments
  .filter(function (doc) { return packageNames.indexOf(String(doc.name || '').trim()) >= 0 && !(doc.association && String(doc.association).trim()); })
  .sort(function (a, b) { return a.id - b.id; })
  .forEach(function (doc) {
    const tag = { id: doc.id, name: doc.name, fileName: doc.fileName };
    if (dryRun) { result.deleted.push(tag); return; }
    doCmd({ cmd: 'RepoDocument', data: { operation: 'DELETE', entity: plainDocument(doc) } });
    if (RepoDocument.ok) result.deleted.push(tag);
    else result.errors.push(doc.name + ' (' + doc.id + '): no se borró el documento anterior (' + RepoDocument.msg + ')');
  });

const proposalPrefix = String((config.Main && config.Main.proposalPrefix) || '').trim();
const policyCode = String(policy.code || '');
const offerCode = proposalPrefix && policyCode && policyCode.indexOf(proposalPrefix) !== 0 ? proposalPrefix + policyCode : policyCode;
function policyFor(d) {
  const pol = JSON.parse(JSON.stringify(policy));
  const accion = String(d.action || '').trim().toUpperCase();
  if ((accion === 'QUOTE' || accion === '') && d.packagePolicyCode !== true) pol.code = offerCode;
  return pol;
}
function evaluate(formula, pol) {
  doCmd({ cmd: 'ExeFormula', data: { formula: formula, context: JSON.stringify({ pol: pol }) } });
  if (!ExeFormula.ok) throw new Error(ExeFormula.msg);
  const out = ExeFormula.outData;
  return Array.isArray(out) ? out[out.length - 1] : out;
}
function render(template, data) {
  let last = '';
  for (let intento = 1; intento <= 2; intento++) {
    doCmd({ cmd: 'GenerateDoc', data: { template: template, data: data, async: false } });
    const out = GenerateDoc.outData;
    if (GenerateDoc.ok && out && out.ok !== false && out.url) return { ok: true, fileName: out.fileName, url: out.url };
    last = (out && out.msg) || GenerateDoc.msg || 'sin respuesta del servidor de documentos';
  }
  return { ok: false, msg: last };
}

const customCache = {};
entries.forEach(function (d) {
  const tag = { order: Number(d.issueOrder), name: d.name || d.template, template: d.template };
  try {
    const pol = policyFor(d);
    if (d.condition && String(d.condition).trim()) {
      if (evaluate(d.condition, pol) !== true) { result.skipped.push(tag); return; }
    }
    let custom = null;
    if (d.customContext && String(d.customContext).trim()) {
      const key = pol.code + '\n' + String(d.customContext);
      if (!Object.prototype.hasOwnProperty.call(customCache, key)) customCache[key] = evaluate(String(d.customContext), pol);
      custom = customCache[key];
    }
    if (dryRun) {
      tag.custom = custom === null || custom === undefined ? null : (typeof custom === 'object' ? Object.keys(custom).length + ' campos' : String(custom));
      result.documents.push(tag);
      return;
    }
    const data = pol;
    data.custom = custom;
    const gen = render(d.template, data);
    if (!gen.ok) result.errors.push(tag.name + ': la plantilla ' + d.template + ' no se generó (' + gen.msg + ')');
    doCmd({ cmd: 'RepoDocument', data: { operation: 'ADD', entity: {
      LifePolicyid: policyId,
      contactId: policy.holderId,
      name: d.name || null,
      fileName: gen.ok ? gen.fileName : 'Pending...',
      url: gen.ok ? gen.url : null,
      created: new Date().toISOString(),
      association: null,
      status: null
    } } });
    if (!RepoDocument.ok) { result.errors.push(tag.name + ': no se grabó el documento (' + RepoDocument.msg + ')'); return; }
    const saved = RepoDocument.outData && RepoDocument.outData[0];
    tag.id = saved ? saved.id : null;
    tag.fileName = gen.ok ? gen.fileName : 'Pending...';
    result.documents.push(tag);
  } catch (e) {
    result.errors.push(tag.name + ': ' + (e && e.message ? e.message : String(e)));
  }
});

if (!dryRun) {
  doCmd({ cmd: 'RepoLifePolicy', data: { operation: 'GET', include: ['Documents'], filter: 'id = ' + policyId, noTracking: true } });
  const reread = RepoLifePolicy.outData && RepoLifePolicy.outData[0];
  result.policyDocuments = ((reread && reread.Documents) || []).map(plainDocument).sort(function (a, b) { return a.id - b.id; });
}
function plainDocument(doc) {
  return { id: doc.id, LifePolicyid: doc.LifePolicyid, contactId: doc.contactId, name: doc.name, fileName: doc.fileName,
    url: doc.url, created: doc.created, association: doc.association, status: doc.status };
}

result.ok = result.errors.length === 0;
result.msg = (dryRun ? 'Plan: ' : 'Generados: ') + result.documents.length + ', omitidos por condición: ' + result.skipped.length + ', ' + (dryRun ? 'a borrar: ' : 'borrados: ') + result.deleted.length + ', errores: ' + result.errors.length;
if (!result.ok && !dryRun) throw new Error('@' + result.msg + ' — ' + result.errors.join(' | '));
return result;
