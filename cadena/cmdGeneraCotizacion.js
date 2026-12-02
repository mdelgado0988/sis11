//block
//noreplace
/**
 * Name: cmdGeneraCotizacion
 * Purpose: Genera los documentos de oferta (cotización) de la póliza desde el paso «Generación del documento» del flujo: elige la configuración del ramo o del producto, arma los datos con la cadena del ramo, genera cada documento y lo asocia a la póliza.
 * Author: Michael Delgado (michael.delgado@axxis-systems.com)
 */
/*
  Input: { id } — id de la póliza.
  Output: { ok, msg, ResultadoDoc, vIdDoc }. Con varios documentos (ramo 96) además Documentos: [{ name, template, id, url }]
          y Omitidos: [{ name, motivo }]; ResultadoDoc y vIdDoc son los del primero generado.
  Rules: ramos 1, 6, 31 y 81-84: un documento por póliza (Reportes + chains), con el nombre de la plantilla.
         Ramo 96 (Ramos Técnicos): DocumentosProducto, varios documentos por producto, en orden. Cada uno lleva el nombre
         de su entrada en el producto («Oferta», «Listado de Endosos»): al emitir, el paquete documental de emisión
         (cmdPaqueteDocumentalEmision) los reemplaza por ese nombre. Los datos son el mismo contexto que la entrada del
         producto armaba al cotizar, leído de la póliza grabada (el paso del flujo corre después de grabar la cotización):
         número de oferta, prima, impuesto, total, plan de pagos y, en CAR, suma asegurada y coberturas. Un documento con
         condición sólo se genera si la cumple (Listado de Endosos: alguna cobertura de endoso). Un producto del ramo 96
         sin entrada (EE, sin plantilla de oferta) responde como antes: ningún reporte configurado.
  History: 2026-01-29 creada.
           AXX-303 oferta de los ramos de Fianzas 81-84.
           2026-12-02 MSN-000302 (AXX-13172) ramo 96: la oferta de CAR (Oferta y Listado de Endosos), MQ y RM (Oferta) se
           genera aquí, desde el flujo, y ya no al cotizar.
*/

const policyId = toValidNumber(context?.id);
let ReportName = '';
let policy;
let vIdDoc=0;

const Reportes = [{ lob: 1, productCode: "0", reportName: "OfertaIncendio.docx" },
                  { lob: 6, productCode: "0", reportName: "Oferta Automovil.docx" },
                  { lob: 31, productCode: "0", reportName: "Oferta API.docx" }];

const chains = [{lob:1, name: "getOfertaModeloSisIncendio", context: `{id: ${policyId}}`},
                {lob:6, name: "cmdDocumentoAutoDTO", context: `{policyId: ${policyId}}`},
                {lob:31, name: "cmdDocumentoVidaDTO", context: `{policyId: ${policyId}}`}]

// AXX-303: oferta por los ramos de Fianzas del catalogo verificado.
for (const lobFianza of [81,82,83,84]) {
  Reportes.push({lob:lobFianza,productCode:"0",reportName:"Oferta de Fianzas.docx"});
  chains.push({lob:lobFianza,name:"cmdDocumentoFianzaDTO",context:`{policyId: ${policyId}}`});
}

// MSN-000302: ramo 96, varios documentos por producto, en orden, cada uno con el nombre de su entrada en el producto.
const DocumentosProducto = [
  { lob: 96, productCode: "CAR", documentos: [
      { name: "Oferta", template: "oferta_car.docx", chain: "cmdDocumentoRamoTecnicoDTO", coberturas: true },
      { name: "Listado de Endosos", template: "listado_endosos_car.docx", chain: "cmdListadoEndososRamoTecnicoDTO", coberturas: true, condicion: tieneEndosos }] },
  { lob: 96, productCode: "MQ", documentos: [
      { name: "Oferta", template: "oferta_Maquinaria.docx", chain: "cmdDocumentoRamoTecnicoDTO" }] },
  { lob: 96, productCode: "RM", documentos: [
      { name: "Oferta", template: "oferta_Maquinaria.docx", chain: "cmdDocumentoRamoTecnicoDTO" }] }
];

try {
  if (policyId <= 0) {
    return { ok: false, msg: 'Id de póliza inválido o no informado' };
  }
  
  const policyResult = setPolicyData(policyId);
  if(!policyResult.ok)
    return policyResult;
      
  const lob = toValidNumber(policy?.lob);
  const productCode = String(policy?.productCode ?? '').trim();

  const documentosConfig = DocumentosProducto.find(x => x.lob == lob && x.productCode == productCode);
  if (documentosConfig)
    return generarDocumentosProducto(documentosConfig);

  let reporteConfig = Reportes.find(x => x.lob == lob && String(x.productCode ?? '').trim() == productCode);
  if(!reporteConfig){
    reporteConfig = Reportes.find(x => x.lob == lob && String(x.productCode ?? '').trim() == "0");
    if(!reporteConfig)
      return {ok:false, msg: `Ningún reporte configurado para el producto de la póliza`};
  
    ReportName = reporteConfig?.reportName ?? "";
  }
  else
    ReportName = reporteConfig?.reportName ?? "";
  
   if(ReportName === '')
      return {ok:false, msg: `Reporte no configurado para el producto de la póliza`};
  
  log(`Generando cotización ${policyId}`);
  
  const datachainEntity = getDTO(policy);
  if(!datachainEntity?.custom) {
    return { ok: false, msg: 'No fue posible generar la información base del reporte' };
  }
  
  const reporteResultado = generateDocument(ReportName, datachainEntity);
  
  if(!reporteResultado.ok)
    return reporteResultado;
  
  const ResultadoGenerateDoc = reporteResultado.ResultadoDoc;
  if(!ResultadoGenerateDoc || !ResultadoGenerateDoc.fileName)
    return {ok:false, msg: `Error generando reporte de cotización: ${reporteResultado?.msg ?? "No Detallado"}` , ResultadoDoc: null};
  
  //Asociamos el documento generado a la poliza
  const resultAsocia = setDocumentPolicy(ResultadoGenerateDoc, policyId);
  if(!resultAsocia.ok)
    return resultAsocia;
  
  vIdDoc = toValidNumber(resultAsocia?.ResultadoDoc?.id);
  if (vIdDoc <= 0) {
    return { ok: false, msg: 'No se pudo recuperar el id del documento recién creado', ResultadoDoc: null };
  }

  log(`Document id from ADD: ${vIdDoc}`);
  
  if(vIdDoc <= 0)
    return {ok:false, msg: `Error recuperando id del reporte` , ResultadoDoc: null};
  
  const resultUpdate = updateDocumentName(ResultadoGenerateDoc, ReportName, vIdDoc)
  if(!resultUpdate.ok)
    return resultUpdate;
  
  //return {id: vIdDoc, test: "test", respuesta: SetField}
  return {ok:true, msg: 'Cotización generada satisfactoriamente' , ResultadoDoc: reporteResultado, vIdDoc: vIdDoc};

} catch (error) {
  return {ok:false, msg: `Error generando reporte: ${error.toString()}`};
}

function getDTO(policy) {
    
  const chainCfg = chains.find(x => x.lob == policy.lob);
  if(!chainCfg)
    throw new Error("No existe comando para la generación del reporte de este ramo");
  
  const datachain = doCmd({
    cmd: "ExeChain",
    data: {
      chain: chainCfg.name,
      context: chainCfg.context
    }
  });

  if (!datachain.ok) {
    throw new Error(datachain.msg || 'No fue posible ejecutar la cadena base del reporte');
  }

  if (!datachain.outData) {
    throw new Error('La cadena base del reporte no devolvió información');
  }
  
  const datachainEntity = { custom: datachain.outData };
  return datachainEntity
}

function generateDocument(ReportName, datachainEntity) {
  if (!ReportName || !String(ReportName).trim()) {
    return { ok: false, msg: 'Nombre de reporte inválido', ResultadoDoc: null };
  }

  if (!datachainEntity || typeof datachainEntity !== 'object') {
    return { ok: false, msg: 'Datos del reporte inválidos', ResultadoDoc: null };
  }

  const reporteResultado = doCmd({
    cmd: "GenerateDoc",
    data:{
      async: false,
      template: ReportName,
      data: datachainEntity
    }  
  });
  
  if(!reporteResultado.ok)
    return {ok:false, msg: `Error generando reporte de cotización: ${reporteResultado?.msg ?? "No Detallado"}` , ResultadoDoc: null};
  
  const ResultadoGenerateDoc = reporteResultado.outData;
  if(!ResultadoGenerateDoc)
    return {ok:false, msg: `Error generando reporte de cotización: ${reporteResultado?.msg ?? "No Detallado"}` , ResultadoDoc: null};

  return { ok: true, msg: "Documento generado", ResultadoDoc: ResultadoGenerateDoc };
  
}

function setDocumentPolicy(ResultadoGenerateDoc, policyId) {
  if (!ResultadoGenerateDoc || !ResultadoGenerateDoc.fileName) {
    return { ok: false, msg: 'Documento generado inválido', ResultadoDoc: null };
  }

  const entityReporte = {fileName: ResultadoGenerateDoc.fileName, LifePolicyid: policyId};
  
  doCmd({
    cmd: "RepoDocument",
    data:{
      operation: "ADD",
      entity: entityReporte
    }  
  });
  
  if(!RepoDocument.ok)
    return {ok:false, msg: `Error asociado reporte a la cotización: ${RepoDocument?.msg ?? "No Detallado"}` , ResultadoDoc: null};

  const addedDocument = normalizeDocumentResult(RepoDocument.outData);
  if (!addedDocument || toValidNumber(addedDocument.id) <= 0) {
    return { ok: false, msg: 'No se pudo recuperar el id del documento creado', ResultadoDoc: null };
  }

  return { ok: true, msg: "Documento asociado", ResultadoDoc: addedDocument };
}

function updateDocumentName(ResultadoGenerateDoc, ReportName, documentId) {
  const docId = toValidNumber(documentId);
  if (!docId || docId <= 0) {
    return { ok: false, msg: 'Id de documento inválido', result: null };
  }

  doCmd({
    cmd: "SetField",
    data:{
      entity: "Document",
      fieldValue: `fileName='${ResultadoGenerateDoc.fileName}', name='${ReportName}', url='${ResultadoGenerateDoc.url}', created= GETDATE()`,
      entityId: docId
    }  
  });

  if(!SetField.ok)
    return {ok:false, msg: `Error actualizando nombre del documento: ${SetField?.msg ?? "No Detallado"}`, result: SetField};

  return { ok: true, msg: "Documento renombrado" };
  
}

function normalizeDocumentResult(value) {
  if (Array.isArray(value)) {
    return value.find(item => item && toValidNumber(item.id) > 0) || null;
  }

  if (value && typeof value === 'object') {
    return value;
  }

  return null;
}

function setPolicyData(policyId) {
  if (policyId <= 0) {
    return { ok: false, msg: 'Id de póliza inválido', ResultadoDoc: null };
  }

  doCmd({
    cmd: "LoadEntity",
    data:{
      entity: "LifePolicy",
      fields: "id, lob, productCode",
      filter: `id=${policyId}`
    }  
  });
  
  if(!LoadEntity.ok)
    return {ok:false, msg: `Error recuperando datos de la póliza: ${LoadEntity?.msg ?? "No Detallado"}` , ResultadoDoc: LoadEntity};

  policy = LoadEntity.outData ?? null;
  if (!policy || typeof policy !== 'object') {
    return { ok: false, msg: 'La póliza no contiene datos válidos', ResultadoDoc: null };
  }
  
  return {ok:true, msg: `Documento recuperado`};
}

function generarDocumentosProducto(config) {
  const poliza = getPolicyFull(policyId);
  const contexto = {
    policyId: policyId,
    policyCode: poliza.code,
    premium: poliza.anualPremium,
    tax: poliza.tax,
    anualTotal: poliza.annualTotal,
    // El plan de pagos grabado antes de emitir es provisional (cuotas hasta la fecha, montos en 0): sin plan, la cadena de
    // datos informa las cuotas que tendrá la póliza según su frecuencia, como en la oferta impresa al cotizar.
    payPlan: []
  };
  const coberturas = (poliza.Coverages ?? []).map(c => ({ code: c.code, name: c.name, limit: c.limit, deductible: c.deductible, premium: c.premium }));
  const generados = [];
  const omitidos = [];

  for (const doc of config.documentos) {
    if (doc.condicion && !doc.condicion(coberturas)) {
      omitidos.push({ name: doc.name, motivo: 'La póliza no cumple la condición del documento' });
      continue;
    }

    log(`Generando ${doc.name} de la póliza ${policyId}`);
    const contextoDoc = doc.coberturas ? { ...contexto, insuredSum: poliza.insuredSum, coverages: coberturas } : contexto;
    const datos = getDTOChain(doc.chain, contextoDoc);

    const reporteResultado = generateDocument(doc.template, datos);
    if (!reporteResultado.ok)
      return { ...reporteResultado, Documentos: generados };

    const archivo = reporteResultado.ResultadoDoc;
    if (!archivo || !archivo.fileName)
      return { ok: false, msg: `Error generando ${doc.name}: ${reporteResultado?.msg ?? "No Detallado"}`, ResultadoDoc: null, Documentos: generados };

    const resultAsocia = setDocumentPolicy(archivo, policyId);
    if (!resultAsocia.ok)
      return { ...resultAsocia, Documentos: generados };

    const idDoc = toValidNumber(resultAsocia?.ResultadoDoc?.id);
    const resultUpdate = updateDocumentName(archivo, doc.name, idDoc);
    if (!resultUpdate.ok)
      return { ...resultUpdate, Documentos: generados };

    generados.push({ name: doc.name, template: doc.template, id: idDoc, url: archivo.url });
  }

  if (!generados.length)
    return { ok: false, msg: 'Ningún documento de oferta aplica a la póliza', Omitidos: omitidos };

  return { ok: true, msg: `Cotización generada satisfactoriamente: ${generados.map(d => d.name).join(', ')}`, ResultadoDoc: generados[0], vIdDoc: generados[0].id, Documentos: generados, Omitidos: omitidos };
}

function getPolicyFull(id) {
  doCmd({
    cmd: "RepoLifePolicy",
    data: { operation: "GET", include: ["Coverages"], filter: `id = ${id}`, noTracking: true }
  });

  const poliza = RepoLifePolicy.ok ? RepoLifePolicy.outData?.[0] : null;
  if (!poliza)
    throw new Error(`No se pudo recuperar la póliza: ${RepoLifePolicy?.msg ?? "No Detallado"}`);

  return poliza;
}

function getDTOChain(chainName, contexto) {
  const datachain = doCmd({
    cmd: "ExeChain",
    data: {
      chain: chainName,
      context: JSON.stringify(contexto)
    }
  });

  if (!datachain.ok)
    throw new Error(datachain.msg || `No fue posible ejecutar la cadena ${chainName}`);

  if (!datachain.outData)
    throw new Error(`La cadena ${chainName} no devolvió información`);

  return { custom: datachain.outData };
}

// Endoso = cobertura cuyo nombre empieza con su código (3 dígitos, NMA seguido de dígitos o HMACC): la misma regla que
// la entrada «Listado de Endosos» del producto CAR y cmdListadoEndososRamoTecnicoDTO.
function tieneEndosos(coberturas) {
  return coberturas.some(c => /^\s*(\d{3}|NMA\d+|HMACC)(?![0-9A-Za-z])/i.test(String(c.name ?? '')));
}

function toValidNumber(value) {
  const number = Number(value);
  return Number.isFinite(number) ? number : 0;
}
