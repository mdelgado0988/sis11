//block
//noreplace
/**
 * Name: cmdListadoEndososRamoTecnicoDTO
 * Purpose: Datos del documento «Listado de Endosos» de ramos técnicos: los datos de cmdDocumentoRamoTecnicoDTO más ListadoEndosos, la lista de los endosos de la póliza (código, descripción completa y los parámetros elegidos en Adendos con sus etiquetas) en orden ascendente de código.
 * Author: AIDEN Mission Configurator (MSN-000290)
 */
/*
  Input: {policyId, policyCode, premium, tax, anualTotal, payPlan, insuredSum?, coverages?} — el mismo contexto que
         cmdDocumentoRamoTecnicoDTO, que es la que arma los datos de encabezado (Poliza, Tenedor, Asegurado, Desde, Hasta…).
         coverages = las coberturas de la cotización en curso [{code, name, limit, deductible, premium}]: al cotizar, la
         póliza todavía no está grabada. Sin coverages (o vacío) se usan las coberturas grabadas.
  Output: el objeto de cmdDocumentoRamoTecnicoDTO más
         ListadoEndosos: [{Codigo, Descripcion, Linea, Parametros: [{Etiqueta, Valor, Salto}]}] y CantidadEndosos (texto).
  Rules: endoso = cobertura de la póliza cuyo nombre empieza con su código de endoso (3 dígitos, NMA seguido de dígitos
         o HMACC): la misma regla con la que cmdDocumentoRamoTecnicoDTO separa las cláusulas. Descripcion = el resto del
         nombre, sin el guion separador. Orden: los códigos numéricos de menor a mayor; después los alfanuméricos en el
         orden del código interno de la cobertura en el producto (NMA2919 antes que HMACC).
         Parametros = la fila de Adendos de la pestaña Riesgo de esa cobertura: cada ParametroN con valor, con la etiqueta
         N-ésima de cfgAnexoAdendoCobertura para el ramo, el producto y la cobertura (sin etiqueta: «Parámetro N») y el
         valor con el formato de la oferta (el que deja cmdDocumentoRamoTecnicoDTO). Salto = hay otro parámetro después.
         Sólo lectura: no escribe nada.
  History: 2026-12-02 MSN-000290 (AXX-12923) creada.
           2026-12-02 MSN-000300 (AXX-13157) parámetros con etiqueta por endoso; coberturas de la cotización en curso.
*/

const policyId = Number(context.policyId);
if (!(policyId > 0)) throw new Error('@cmdListadoEndososRamoTecnicoDTO: policyId requerido');
const coberturasCotizacion = Array.isArray(context.coverages) && context.coverages.length ? context.coverages : null;

const contextoBase = {
  policyId: policyId,
  policyCode: context.policyCode,
  premium: context.premium,
  tax: context.tax,
  anualTotal: context.anualTotal,
  payPlan: context.payPlan
};
if (context.insuredSum !== undefined && context.insuredSum !== null) contextoBase.insuredSum = context.insuredSum;
if (coberturasCotizacion) contextoBase.coverages = coberturasCotizacion;
doCmd({ cmd: 'ExeChain', data: { chain: 'cmdDocumentoRamoTecnicoDTO', context: JSON.stringify(contextoBase) } });
if (!ExeChain.ok) throw new Error('@cmdDocumentoRamoTecnicoDTO: ' + ExeChain.msg);
let base = ExeChain.outData;
if (Array.isArray(base)) base = base[0];
const resultado = JSON.parse(JSON.stringify(base || {}));

doCmd({ cmd: 'RepoLifePolicy', data: { operation: 'GET', include: ['Coverages'], filter: 'id = ' + policyId, noTracking: true } });
const policy = RepoLifePolicy.outData && RepoLifePolicy.outData[0];
if (!policy) throw new Error('@No se pudo recuperar la póliza ' + policyId + ': ' + RepoLifePolicy.msg);
const coberturas = coberturasCotizacion || policy.Coverages || [];

const adendos = leerAdendos();
doCmd({ cmd: 'GetFullTable', data: { table: 'cfgAnexoAdendoCobertura' } });
const definiciones = mapearTabla(GetFullTable.outData || []);

const patronEndoso = /^\s*(\d{3}|NMA\d+|HMACC)(?![0-9A-Za-z])\s*[-–]?\s*(.*)$/i;
const endosos = [];
coberturas.forEach(function (cov) {
  const nombre = String(cov.name || '').replace(/\s+/g, ' ').trim();
  const m = patronEndoso.exec(nombre);
  if (!m) return;
  const codigo = m[1].toUpperCase();
  endosos.push({
    Codigo: codigo,
    Descripcion: m[2].trim(),
    Linea: nombre,
    Parametros: parametrosDe(cov.code),
    numerico: /^\d+$/.test(codigo),
    codigoCobertura: Number(cov.code)
  });
});
endosos.sort(function (a, b) {
  if (a.numerico !== b.numerico) return a.numerico ? -1 : 1;
  if (a.numerico) return Number(a.Codigo) - Number(b.Codigo);
  const porCobertura = (isNaN(a.codigoCobertura) ? 0 : a.codigoCobertura) - (isNaN(b.codigoCobertura) ? 0 : b.codigoCobertura);
  return porCobertura || a.Codigo.localeCompare(b.Codigo);
});

resultado.ListadoEndosos = endosos.map(function (e) { return { Codigo: e.Codigo, Descripcion: e.Descripcion, Linea: e.Linea, Parametros: e.Parametros }; });
resultado.CantidadEndosos = String(endosos.length);
return resultado;

function parametrosDe(codigoCobertura) {
  const cobertura = igual(codigoCobertura);
  const adendo = adendos.find(function (a) { return a && igual(a.coverageCode !== undefined ? a.coverageCode : a.codigoCobertura) === cobertura; });
  if (!adendo) return [];
  const etiquetas = definiciones.filter(function (x) {
    return igual(x.cramo) === igual(policy.lob) && igual(x.cplan) === igual(policy.productCode) && igual(x.ccober) === cobertura;
  });
  const anexo = String(adendo.idAnexo || adendo.codigoAnexo || '').trim();
  const parametros = Object.keys(adendo)
    .filter(function (k) { return /^Parametro\d+$/i.test(k); })
    .sort(function (a, b) { return Number(a.replace(/\D/g, '')) - Number(b.replace(/\D/g, '')); })
    .map(function (k) {
      const numero = Number(k.replace(/\D/g, ''));
      const formateado = resultado[anexo + '_' + String(codigoCobertura).trim() + '_' + numero];
      const valor = formateado !== undefined && formateado !== null ? formateado : adendo[k];
      const etiqueta = etiquetas[numero - 1] && etiquetas[numero - 1].Parametro;
      return { Etiqueta: String(etiqueta || ('Parámetro ' + numero)).trim(), Valor: valor === null || valor === undefined ? '' : String(valor) };
    })
    .filter(function (p) { return p.Valor.trim() !== ''; });
  return parametros.map(function (p, i) { return { Etiqueta: p.Etiqueta, Valor: p.Valor, Salto: i < parametros.length - 1 }; });
}

function leerAdendos() {
  const raw = resultado.userData && resultado.userData.hiddenAdendos;
  if (!raw) return [];
  try {
    const lista = typeof raw === 'string' ? JSON.parse(raw) : raw;
    return Array.isArray(lista) ? lista : [];
  } catch (e) {
    return [];
  }
}

function mapearTabla(data) {
  if (!data || !data.length) return [];
  const cabecera = data[0];
  return data.slice(1).map(function (fila) {
    const obj = {};
    cabecera.forEach(function (col, i) { obj[String(col).trim()] = fila[i]; });
    return obj;
  });
}

function igual(valor) {
  return String(valor === null || valor === undefined ? '' : valor).trim().toUpperCase();
}
