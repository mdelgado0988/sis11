//block
//noreplace

/*
  *@name: cmdDocumentoAutoDTO
  *@Purpose: Retrieves the DTO for automobile document generation (general).
  *@Autor: Michael Delgado
  *@Email: michael.delgado@axxis-systems.com
  *@Created: 15/07/2026
  *@Input: {policyId}
  *@Output: [{ resultado }]
  *@Changes: MSN-000206 - ComentariosExtrasLineas: las Descripciones Extras del vehículo línea por línea, con sus espacios, para la oferta y la póliza.
  *          MSN-000228 - Colisión (15) y Comprensivo (39) imprimen como Límite el de la cobertura (el valor del vehículo) cuando la opción LÍMITE del formulario no trae ese monto (plan IL), en la oferta y en la póliza.
  *          MSN-000232 - Deducible: el deducible numérico se imprime con separador de miles y dos decimales (1200 -> 1,200.00), como Límites y Prima, en la oferta y en la póliza.
  *          MSN-000231 - Recuadro «Asegurado» de la oferta y la póliza: Direccion, Telefono, Celular, Fax, Correo, Email, Pais, Provincia y Ciudad salen del asegurado principal (antes, del tomador), con la dirección completa (Barriada/Ubicación + Corregimiento, AXX-2418). Tenedor e Identificacion (firma) siguen siendo del tomador.
  *          MSN-000276 - Cuadro de coberturas de la oferta y la póliza: Incendio y/o Rayo y Robo o Hurto Total van inmediatamente después de Colisión. Un límite de texto que ya trae separador de miles (10,000.00) se imprime igual (antes salía 10.00,0.00).
  *          MSN-000293 - OperadoPor y OperadoPorIdentificacion: nombre y Céd/R.U.C del asegurado agregado con la relación «Operado Por» (vacíos si la póliza no lo tiene), para la línea bajo el Asegurado de la oferta y la póliza.
  *          MSN-000313 - Corredor: la oferta y la póliza imprimen junto al nombre la licencia del corredor («Nº Lic. …», campo «Licencia de corredor» de su contacto). Sin corredor sigue «No Tiene», sin licencia.
*/

const policyId = toValidNumber(context?.policyId);
const paramPolicyCode = getTrimmedString(context?.policyCode);
const paramAnualPremium = context?.premium;
const paramTax = context?.tax;
const paramAnualTotal = context?.anualTotal;
const paramPayPlan = normalizeArrayInput(context?.payPlan);
let policy;
let holder;
let seller;
let acreedor;
let insured;
let resultado = {};
let oaUserData;
let limites;
const objectDefinitionCode = 'DTAUT';
const hoy = new Date();
const hoyPanama = toPanamaDate(hoy);
const dia = hoyPanama.getUTCDate();
const meses = [
  "Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio",
  "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre"
];
const mes = meses[hoyPanama.getUTCMonth()];
const anio = hoyPanama.getUTCFullYear();
const celPhoneType = "PHONETYPE2";
const faxPhoneType = "PHONETYPE4";
const telPhoneType = "PHONETYPE1";
const emailType = "EMAILTYPE1";
const monedaDocumento = "B/.";

const dataFrecuenciaPago = [
  { code: 'm', name: 'Mensual' },
  { code: 'q', name: 'Trimestral' },
  { code: 's', name: 'Semestral' },
  { code: 'y', name: 'Anual' }
];

const deducibles = [{ productCode: "MQ", text: '10% del valor de la perdida' }]

if (!policyId) {
  throw new Error('Debe informar el policyId para generar el documento.');
}

policy = getPolicy();
holder = getHolder();
seller = getSeller();
insured = getInsured();
oaUserData = getInsuredObject();
limites = getLimites();
acreedor = getAcreedor();

const dateIni = toPanamaDate(policy.start);
const diaIni = dateIni.getUTCDate();
const mesIni = meses[dateIni.getUTCMonth()];
const anioIni = dateIni.getUTCFullYear();

const dateFin = toPanamaDate(policy.end);
const diaFin = dateFin.getUTCDate();
const mesFin = meses[dateFin.getUTCMonth()];
const anioFin = dateFin.getUTCFullYear();

//Datos del pagador
resultado.Tenedor = getNombreCompleto(holder);
//MSN-000231: estos campos sólo los imprime el recuadro «Asegurado» de la oferta y la póliza: salen del asegurado principal. Tenedor e Identificacion (firma) siguen siendo del tomador.
const addressRecuadro = Array.isArray(insured?.Addresses) && insured.Addresses.length > 0 ? insured.Addresses[0] : null;
resultado.Direccion = axxDireccionCompleta(addressRecuadro);
resultado.Telefono = insured.phone ?? "";

//return holder.Phones
resultado.Celular = findByType(insured?.Phones, celPhoneType)?.num ?? "";
resultado.Fax = findByType(insured?.Phones, faxPhoneType)?.num ?? "";
resultado.Correo = insured.email ?? "";
resultado.Email = insured.email ?? "";
resultado.Identificacion = holder.isPerson == true ? holder.cnp : holder.nif;
resultado.Pais = getCatalogValue("RepoCountryCatalog", `code = '${escapeSql(addressRecuadro?.country ?? "")}'`, "name") ?? "";
resultado.Provincia = getCatalogValue("RepoStateCatalog", `countryCode = '${escapeSql(addressRecuadro?.country ?? "")}' AND code = '${escapeSql(addressRecuadro?.state ?? "")}'`, "name") ?? "";
resultado.Ciudad = getCatalogValue("RepoCityCatalog", `stateCode = '${escapeSql(addressRecuadro?.state ?? "")}' AND code = '${escapeSql(addressRecuadro?.city ?? "")}'`, "name") ?? "";

//Datos del asegurado
const fnacimiento = toPanamaDate(insured?.birth);
resultado.DiaNac = isValidDate(fnacimiento) ? fnacimiento.getUTCDate() : "";
resultado.MesNac = isValidDate(fnacimiento) ? fnacimiento.getUTCMonth() + 1 : "";
resultado.AnioNac = isValidDate(fnacimiento) ? fnacimiento.getUTCFullYear() : "";
resultado.Asegurado = getNombreCompleto(insured);
resultado.FNacimiento = toFecha(insured.birth);
resultado.IdentificacionAseg = insured.isPerson == true ? insured.cnp : insured.nif;
//MSN-000293: Operado Por (asegurado agregado con esa relación). Vacío cuando la póliza no lo tiene: las plantillas ocultan la línea.
const operadoPor = getOperadoPor();
resultado.OperadoPor = operadoPor ? getNombreCompleto(operadoPor) : "";
resultado.OperadoPorIdentificacion = operadoPor ? ((operadoPor.isPerson == true ? operadoPor.cnp : operadoPor.nif) ?? "") : "";
resultado.insuredCelular = findByType(insured?.Phones, celPhoneType)?.num ?? "";
resultado.insuredCelular = resultado.insuredCelular 
                                  ? resultado.insuredCelular 
                                  : insured.phone 
                                      ? insured.phone 
                                      : "";
resultado.insuredPhone = findByType(insured?.Phones, telPhoneType)?.num ?? "";
resultado.insuredPhone = resultado.insuredPhone 
                                  ? resultado.insuredPhone 
                                  : "";
resultado.insuredEmail = findByType(insured?.Emails, emailType)?.num ?? "";
resultado.insuredEmail = resultado.insuredEmail 
                                  ? resultado.insuredEmail 
                                  : insured.email 
                                      ? insured.email
                                      : "";
const addressInsured = Array.isArray(insured?.Addresses) && insured.Addresses.length > 0 ? insured.Addresses[0] : null;
const address1Insured = addressInsured?.address1 ? addressInsured.address1 : "";
const address2Insured = addressInsured?.address2 ? addressInsured.address2 : "";
resultado.insuredAddress = `${address1Insured} ${address2Insured}`.trim();
resultado.insuredPais = getCatalogValue("RepoCountryCatalog", `code = '${escapeSql(addressInsured?.country ?? "")}'`, "name") ?? "";
resultado.insuredProvincia = getCatalogValue("RepoStateCatalog", `countryCode = '${escapeSql(addressInsured?.country ?? "")}' AND code = '${escapeSql(addressInsured?.state ?? "")}'`, "name") ?? "";
resultado.insuredCiudad = getCatalogValue("RepoCityCatalog", `stateCode = '${escapeSql(addressInsured?.state ?? "")}' AND code = '${escapeSql(addressInsured?.city ?? "")}'`, "name") ?? "";
resultado.insuredName = insured.FullName;

//Datos del corredor
//MSN-000313: «<nombre>  Nº Lic. <licencia>» cuando el contacto del corredor tiene cargada la licencia; sin corredor, «No Tiene» y nada de licencia.
resultado.Corredor = getNombreCompleto(seller);
const licenciaCorredor = resultado.Corredor == "" ? "" : getLicenciaCorredor(seller);
resultado.Corredor = resultado.Corredor == ""
  ? "No Tiene"
  : (licenciaCorredor ? `${resultado.Corredor}  Nº Lic. ${licenciaCorredor}` : resultado.Corredor);

//Datos del cesionario
resultado.Acreedor = getNombreCompleto(acreedor);
resultado.Acreedor = resultado.Acreedor == "" ? "No Tiene" : resultado.Acreedor;

//Datos de la póliza
resultado.Poliza = paramPolicyCode ? paramPolicyCode : policy.code;
resultado.Certificado = 0;
resultado.Oferta = policyId;
resultado.Moneda = monedaDocumento;
resultado.symbol = monedaDocumento;
resultado.Suma = n(policy.insuredSum);
resultado.SumaLetras = numeroALetras(policy.insuredSum ?? 0);
resultado.Desde = toFecha(policy.start);
resultado.Hasta = toFecha(policy.end);
resultado.Hora = getHora(policy.end);
resultado.Observaciones = policy.description ?? "";
resultado.Frecuencia = dataFrecuenciaPago.find(x => x.code == policy.periodicity)?.name ?? "";
resultado.Movimiento = policy.contractYear == 1 ? "Nuevo" : "Renovación"
resultado.TipoOperacion = toValidNumber(policy.policyVersion) > 0 ? "Renovación" : "Nueva";
resultado.Prima = n(paramAnualPremium ?? policy.annualPremium ?? 0);
resultado.Impuesto = n(paramTax ?? policy.tax ?? 0);
resultado.Total = n(paramAnualTotal ?? policy.annualTotal ?? 0);
resultado.FormaPago = getCatalogValue("RepoPaymentMethodCatalog", `code = '${escapeSql(policy?.paymentMethod ?? "-1")}'`, "name") ?? "";
const policyPayPlan = normalizeArrayInput(policy?.PayPlan);
const payPlan = paramPayPlan.length ? paramPayPlan : policyPayPlan;
resultado.Cuotas = payPlan.length;

//Datos de Coberturas
const tarifaEntrada = parseJsonArray(oaUserData?.hiddenCobtar);
doCmd({"cmd":"GetFullTable","data":{"table":"cfgCobtarAuto"}});
const configCobtarAuto = GetFullTable.ok
  ? mapearTablaConfig(GetFullTable.outData ?? [])
  : [];
resultado.Coberturas = (Array.isArray(policy?.Coverages) ? policy.Coverages : [])
  .sort((a, b) => {
    const ordenA = ordenCoberturaAuto(a?.name);
    const ordenB = ordenCoberturaAuto(b?.name);

    if (ordenA !== ordenB) return ordenA - ordenB;
    return Number(a?.number ?? 0) - Number(b?.number ?? 0);
  })
  .map(({ code, name, limit, premium, deductible }) => {
    const findCoverage = Array.isArray(tarifaEntrada)
      ? tarifaEntrada.find(x => vEqual(x?.coverageCode) == vEqual(code))
      : null;
    const catalogTexts = getCatalogTexts(code, findCoverage, configCobtarAuto);
    const esSobat = esCoberturaSobat(name);
    const limiteSobat = esSobat ? getLimiteSobat(code) : "";
    const cov = {
      ...(findCoverage || {}),
      ...catalogTexts,
      Codigo: code,
      Cobertura: name,
      Limite: limiteSobat || getLimiteDesdeHiddenCobtar({ ...(findCoverage || {}), ...catalogTexts }, limit, code),
      Prima: esSobat && !(toNumeric(premium) > 0) ? "Incluida" : n(premium),
      Moneda: monedaDocumento,
      DeductibleCov: deductible,
      Deducible: formatearDeducible(deductible),
      Evento: limites.find(x => vEqual(x.Producto) == vEqual(policy.productCode) && vEqual(x.Cobertura) == vEqual(code))?.Limite ?? "",
      Porcentaje: findCoverage && findCoverage.Porcentaje ? findCoverage.Porcentaje : 0,
      //findCoverage
    };         
    return cov;
  });

//Datos del DT
resultado.Marca = getMarca(oaUserData?.cmbMarca ?? "0");
resultado.Modelo = getModelo(oaUserData?.cmbMarca ?? "0", oaUserData?.cmbModelo ?? "0");
resultado.Anio = oaUserData?.txtAnioAuto ?? "0";
resultado.Color = oaUserData?.txtColorAuto ?? "";
resultado.Chasis = oaUserData?.tbseriechasis ?? "";
resultado.VIN = oaUserData?.tbVIN ?? "";
resultado.Motor = oaUserData?.tbseriemotor ?? "";
resultado.Tipo = getTipo(oaUserData?.cmbtipo ?? oaUserData?.txtTipo ?? "0");
resultado.Uso = getUso(oaUserData?.cmbUsoAuto ?? oaUserData?.txtUsoAuto ?? "0");
resultado.Capacidad = oaUserData?.txtPuestosAuto ?? "0";
resultado.Placa = oaUserData?.tbplaca ?? "";
resultado.SumaAsegurada = n(oaUserData?.txtSA ?? 0);
resultado.userData = enrichAutoUserData(oaUserData, configCobtarAuto, {
  cmbMarcaText: resultado.Marca,
  cmbModeloText: resultado.Modelo,
  cmbtipoText: resultado.Tipo,
  cmbUsoAutoText: resultado.Uso
});
resultado.Tarifas = parseJsonArray(resultado.userData.hiddenCobtar);
// MSN-000206: las plantillas imprimen las Descripciones Extras línea por línea, con los espacios tal como se escribieron.
resultado.ComentariosExtrasLineas = lineasTexto(oaUserData?.tbextras);

//Fecha actual
resultado.DiaFecha = dia;
resultado.MesFecha = mes;
resultado.AnioFecha = anio;
resultado.FechaActual = toFecha(hoy);

resultado.DiaVigenciaIni = diaIni;
resultado.MesVigenciaIni = mesIni;
resultado.AnioVigenciaIni = anioIni;
resultado.AnioPoliza = anioIni;
resultado.DiaVigenciaFin = diaFin;
resultado.MesVigenciaFin = mesFin;
resultado.AnioVigenciaFin = anioFin;

resultado.NombreEncargado = "";
resultado.TituloEncargado = "";

//n_acto_publico

return resultado;

function getPolicy() {
  doCmd({cmd: "RepoLifePolicy", data: { operation: "GET", include: ["Insureds", "Coverages", "PayPlan"], filter: `id = ${policyId}`, noTracking: true }});
  if (!RepoLifePolicy.ok) {
    throw new Error(`No se pudo recuperar la póliza: ${RepoLifePolicy.msg}`);
  }
  const data = Array.isArray(RepoLifePolicy.outData) ? RepoLifePolicy.outData[0] : null;
  if(!data)
    throw new Error(`No se pudo recuperar la póliza: ${RepoLifePolicy.msg}`);
  return data;
}

function getHolder() {
  doCmd({cmd: "GetContacts", data: { operation: "GET", include: ["Addresses", "Phones", "Emails"], filter: `id = ${toValidNumber(policy?.holderId) || -1}` }});
  if (!GetContacts.ok) {
    throw new Error(`No se pudo recuperar el pagador de la póliza: ${GetContacts.msg}`);
  }
  const data = Array.isArray(GetContacts.outData) ? GetContacts.outData[0] : null;
  if(!data)
    throw new Error(`No se pudo recuperar el pagador de la póliza: ${GetContacts.msg}`);
  return data;
}

function getSeller() {
  doCmd({cmd: "GetContacts", data: { operation: "GET", filter: `id = ${toValidNumber(policy?.sellerId) || -1}` }});
  if (!GetContacts.ok) {
    return {};
  }
  const data = Array.isArray(GetContacts.outData) ? GetContacts.outData[0] : null;
  return data || {};
}

//MSN-000313: campo «Licencia de corredor» (licenciaCorredor) de los formularios del contacto, sin el «Lic.»/«N°» que traiga adelante (el documento ya lo imprime).
function getLicenciaCorredor(contact) {
  const formularios = normalizeObject(contact?.jCustomForms) || {};
  for (const nombre of Object.keys(formularios)) {
    const campo = parseJsonArray(formularios[nombre]).find(x => x?.name === "licenciaCorredor");
    if (!campo) continue;
    const valor = Array.isArray(campo.userData) ? campo.userData.join(" ") : campo.userData;
    return getTrimmedString(valor)
      .replace(/^lic(?:encia)?\.?\s*/i, "")
      .replace(/^(?:n\s*[°º]|nro\.?|no\.|n\.)\s*/i, "")
      .trim();
  }
  return "";
}

function getAcreedor() {
  doCmd({cmd: "GetContacts", data: { operation: "GET", filter: `id = ${toValidNumber(policy?.cessionBeneficiary) || -1}` }});
  if (!GetContacts.ok) {
    return {};
  }
  const data = Array.isArray(GetContacts.outData) ? GetContacts.outData[0] : null;
  return data || {};
}

function getInsured() {
  doCmd({cmd: "GetContacts", data: { operation: "GET", include: ["Addresses", "Phones", "Emails"], filter: `id = ${toValidNumber(policy?.MainInsured?.contactId) || -1}` }});
  if (!GetContacts.ok) {
    throw new Error(`No se pudo recuperar el asegurado de la póliza: ${GetContacts.msg}`);
  }
  const data = Array.isArray(GetContacts.outData) ? GetContacts.outData[0] : null;
  if(!data)
    throw new Error(`No se pudo recuperar el asegurado de la póliza: ${GetContacts.msg}`);
  return data;
}

//MSN-000293: contacto del asegurado agregado (role 1) cuya relación es «Operado Por» (RelationshipCatalog, principalType MAIN). null si no hay.
function getOperadoPor() {
  const agregados = (Array.isArray(policy?.Insureds) ? policy.Insureds : []).filter(x => toValidNumber(x?.role) === 1 && toValidNumber(x?.relationship) > 0 && toValidNumber(x?.contactId) > 0);
  if (agregados.length === 0) return null;
  doCmd({cmd: "RepoRelationshipCatalog", data: { operation: "GET", filter: `name = 'Operado Por' AND principalType = 'MAIN'` }});
  if (!RepoRelationshipCatalog.ok) return null;
  const relacionId = toValidNumber(RepoRelationshipCatalog.outData?.[0]?.id);
  const operado = relacionId > 0 ? agregados.find(x => toValidNumber(x.relationship) === relacionId) : null;
  if (!operado) return null;
  doCmd({cmd: "GetContacts", data: { operation: "GET", filter: `id = ${toValidNumber(operado.contactId)}` }});
  if (!GetContacts.ok) return null;
  return Array.isArray(GetContacts.outData) ? (GetContacts.outData[0] ?? null) : null;
}

function getInsuredObject() {

  doCmd({cmd: "RepoObjectDefinition", data: { operation: "GET", filter: `code = '${objectDefinitionCode}'` }});
  if (!RepoObjectDefinition.ok) {
    throw new Error(`No se encontró objeto asegurado definido: ${RepoObjectDefinition.msg}`);
  }
  const objectDefinitionId = RepoObjectDefinition.outData?.[0]?.id ?? 0;
  
  if(objectDefinitionId == 0)
    throw new Error(`No se encontró objeto asegurado definido: ${RepoObjectDefinition.msg}`);
  
  doCmd({cmd: "RepoInsuredObject", data: { operation: "GET", filter: `lifePolicyId = ${policyId} AND objectDefinitionId = ${objectDefinitionId}` }});
  if (!RepoInsuredObject.ok) {
    throw new Error(`No se pudo recuperar el objeto asegurado: ${RepoInsuredObject.msg}`);
  }
  const data = normalizeObject(RepoInsuredObject.outData?.[0]?.userData);
  if(!data || Object.keys(data).length === 0)
    throw new Error(`No se pudo recuperar el objeto asegurado: ${RepoInsuredObject.msg}`);
  return data;
}

function getCatalogValue(catalogName, filter, fieldName) {
  doCmd({cmd: catalogName, data: { operation: "GET", filter: filter }});
  const catalogResult = globalThis[catalogName];
  if (!catalogResult?.ok) {
    return "";
  }
  return catalogResult?.outData?.[0]?.[fieldName] ?? "";
}
//AXX-2418 (GLOBUAT-268): dirección completa del contacto en los documentos (Barriada, Ubicación y Corregimiento), sin perder ni sustituir componentes. Repuesta en la 794 por MSN-000231, igual que en la 760.
function axxDireccionCompleta(addr, extras) {
  var a = addr || {};
  var partes = [a.address1, a.address2, axxNombreCorregimiento(a.sector)].concat(extras || []);
  var salida = [];
  partes.forEach(function (p) {
    var v = String(p == null ? "" : p).trim();
    var repetido = salida.some(function (x) { return x.toUpperCase() == v.toUpperCase(); });
    if (v && !repetido) salida.push(v);
  });
  return salida.join(", ");
}
function axxNombreCorregimiento(sector) {
  var id = Number(sector || 0);
  if (!(id > 0)) return "";
  doCmd({cmd:"RepoSectorCatalog",data:{operation:"GET",filter:"id=" + id,size:1}});
  var fila = RepoSectorCatalog && RepoSectorCatalog.outData && RepoSectorCatalog.outData[0];
  return fila && fila.name ? String(fila.name) : "";
}

function getTableValue(tableName, column, row, fieldName) {
  doCmd({"cmd":"GetTable","data":{"table":tableName,"column": column,"row": row,"getColumn": fieldName}});  
  if (!GetTable.ok) {
    return "";
  }
  return GetTable.outData ?? "";
}

function getMarca(value) {
  doCmd({"cmd":"GetFullTable","data":{"table":"tbMarcas"}});
  if (!GetFullTable.ok) return "";
  const rows = normalizeFullTableRows(GetFullTable.outData);
  const match = rows.find(row => {
    if (Array.isArray(row)) {
      return String(row[1] ?? row[0] ?? '').trim() == String(value ?? '').trim();
    }

    return String(row?.NUMEROMARCA ?? row?.numeromarca ?? row?.cmarca ?? row?.CMARCA ?? row?.code ?? '').trim() == String(value ?? '').trim();
  });

  if (!match) return "";

  if (Array.isArray(match)) {
    // automovil carga tbMarcas usando columna 1 como codigo y columna 2 como texto.
    return String(match[2] ?? match[1] ?? '').trim();
  }

  return String(match?.MARCA ?? match?.marca ?? match?.name ?? match?.description ?? '').trim();
}

function getCatalogTexts(coverageCode, values, configRows) {
  if (!values || typeof values !== 'object' || !Array.isArray(configRows)) return {};

  const fields = configRows.filter(row =>
    vEqual(row.productCode) == vEqual(policy.productCode)
      && vEqual(row.coverageCode) == vEqual(coverageCode)
      && ['SELECT', 'CATALOG'].includes(vEqual(row.type))
  );

  const result = {};
  fields.forEach(field => {
    const fieldName = String(field.name || '').trim();
    if (!fieldName || values[fieldName] === undefined) return;

    const rawCatalog = field.catalog;
    let options = rawCatalog;
    if (typeof rawCatalog === 'string') {
      try {
        options = JSON.parse(rawCatalog
          .replace(/([{,]\s*)([A-Za-z0-9_]+)\s*:/g, '$1"$2":')
          .replace(/'/g, '"'));
      } catch (error) {
        options = [];
      }
    }

    if (!Array.isArray(options)) return;
    const selected = options.find(option => String(option?.code ?? '').trim() == String(values[fieldName] ?? '').trim());
    result[`${fieldName}Text`] = selected?.name ?? String(values[fieldName] ?? '');
  });

  return result;
}

function getLimiteDesdeHiddenCobtar(coverage, fallbackLimit, coverageCode) {
  if (!coverage || typeof coverage !== "object") return formatearLimite(fallbackLimit);

  const key = Object.keys(coverage).find(name =>
    ["SUMA", "LIMITE"].includes(String(name).trim().toUpperCase())
  );
  if (!key) return formatearLimite(fallbackLimit);

  const value = coverage[key];
  if (value === null || value === undefined || String(value).trim() === "") {
    return formatearLimite(fallbackLimit);
  }

  const numericValue = toNumeric(value);
  if (numericValue !== null && numericValue === 0) return "Incluido";

  const textKey = Object.keys(coverage).find(name =>
    String(name).trim().toUpperCase() === `${String(key).trim().toUpperCase()}TEXT`
  );
  const description = textKey ? String(coverage[textKey] ?? "").trim() : "";
  if (opcionSinLimiteDelVehiculo(coverageCode, key, fallbackLimit, description || value)) return formatearLimite(fallbackLimit);
  if (description) return formatearTextoLimite(description);

  return numericValue !== null ? n(numericValue) : formatearTextoLimite(String(value).trim());
}

// MSN-000228: Colisión (15) y Comprensivo (39) cubren el vehículo; su límite es la suma de la cobertura (el valor del vehículo).
// Si la opción de la lista LÍMITE elegida en el formulario no trae ese monto (IL ofrece en esas dos la lista de Gastos Médicos y
// la tarifa no la usa), el límite impreso es el de la cobertura. Una SUMA tecleada y las demás coberturas no cambian.
function opcionSinLimiteDelVehiculo(coverageCode, campo, limit, opcion) {
  if (!["15", "39"].includes(vEqual(coverageCode)) || vEqual(campo) !== "LIMITE") return false;
  const limite = toNumeric(limit);
  if (limite === null || limite <= 0) return false;

  const montos = String(opcion ?? "").match(/\d[\d,]*(?:\.\d+)?/g) ?? [];
  return !montos.some(monto => {
    const valor = toNumeric(monto);
    return valor !== null && Math.abs(valor - limite) < 0.005;
  });
}

// SOBAT: el límite sale de tbLimiteCobertura (fila del producto o, si no hay, la fila "*") y la prima en cero dice "Incluida".
function esCoberturaSobat(nombre) {
  return /\bSOBAT$/.test(String(nombre ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim().toUpperCase());
}

function getLimiteSobat(code) {
  const fila = limites.find(x => vEqual(x.Producto) == vEqual(policy.productCode) && vEqual(x.Cobertura) == vEqual(code))
    ?? limites.find(x => vEqual(x.Producto) == "*" && vEqual(x.Cobertura) == vEqual(code));
  const texto = String(fila?.Limite ?? "").trim();
  if (!texto) return "";
  const partes = texto.split("/").map(parte => parte.trim());
  if (partes.some(parte => toNumeric(parte) === null)) return texto;
  return partes.map(parte => n(toNumeric(parte))).join(" / ");
}

function ordenCoberturaAuto(nombre) {
  const orden = [
    "LESIONES CORPORALES",
    "LESIONES CORPORALES SOBAT",
    "DANOS A LA PROPIEDAD AJENA",
    "DANOS A LA PROPIEDAD AJENA SOBAT",
    "GASTOS MEDICOS",
    "COMPRENSIVO",
    "COLISION",
    "INCENDIO Y/O RAYO",
    "ROBO O HURTO TOTAL",
    "ENDOSO GLOBAL SUPER",
    "ENDOSO ASISTENCIA VIAL",
    "ENDOSO MAS GLOBAL",
    "ENDOSO DE MUERTE ACCIDENTAL"
  ];

  const normalizado = String(nombre ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim()
    .toUpperCase();

  const indice = orden.indexOf(normalizado);
  return indice >= 0 ? indice : orden.length;
}

function formatearLimite(value) {
  const numericValue = toNumeric(value);
  if (numericValue === null) return String(value ?? "").trim();
  if (numericValue === 0) return "Incluido";
  return n(numericValue);
}

// MSN-000232: el deducible numérico sale con separador de miles y dos decimales (1200 -> 1,200.00); un texto sale igual.
function formatearDeducible(value) {
  const numericValue = toNumeric(value);
  return numericValue === null ? value : n(numericValue);
}

function toNumeric(value) {
  if (typeof value === "number") return Number.isFinite(value) ? value : null;
  if (value === null || value === undefined || String(value).trim() === "") return null;

  const text = String(value).replace(/,/g, "").trim();
  if (!/^-?(?:\d+(?:\.\d+)?|\.\d+)$/.test(text)) return null;

  const numericValue = Number(text);
  return Number.isFinite(numericValue) ? numericValue : null;
}

function formatearTextoLimite(value) {
  const text = String(value ?? "").trim();
  if (!text) return text;

  // MSN-000276: un número que ya trae separador de miles (10,000.00) es UN solo número; antes se partía en 10 y 000.00.
  return text.replace(/(?<![\w.,])-?\d{1,3}(?:,\d{3})+(?:\.\d+)?(?![\w.]|,\d)|(?<![\w.,])-?\d+(?:[.,]\d+)?(?![\w.]|,\d)/g, token => {
    const numericValue = toNumeric(token);
    return numericValue === null ? token : n(numericValue);
  });
}

function enrichAutoUserData(source, configRows, catalogFields) {
  const data = { ...(source || {}), ...(catalogFields || {}) };
  const entries = parseJsonArray(data.hiddenCobtar);

  if (entries.length) {
    data.hiddenCobtar = JSON.stringify(entries.map(entry => ({
      ...entry,
      ...getCatalogTexts(entry.coverageCode, entry, configRows)
    })));
  }

  return data;
}

function getModelo(cmarca, cmodelo) {
  doCmd({"cmd":"GetFullTable","data":{"table":"tbModelos"}});
  if (!GetFullTable.ok) return "";
  const rows = normalizeFullTableRows(GetFullTable.outData);
  const match = rows.find(row => {
    if (Array.isArray(row)) {
      // automovil carga tbModelos: ramo[0], marca[1], codigo[2], texto[3].
      return String(row[1] ?? '').trim() == String(cmarca ?? '').trim()
        && String(row[2] ?? '').trim() == String(cmodelo ?? '').trim();
    }

    return String(row?.NUMEROMARCA ?? row?.numeromarca ?? row?.cmarca ?? row?.CMARCA ?? row?.marca ?? '').trim() == String(cmarca ?? '').trim()
      && String(row?.NUMEROMODELO ?? row?.numeromodelo ?? row?.cmodelo ?? row?.CMODELO ?? row?.modelo ?? '').trim() == String(cmodelo ?? '').trim();
  });

  if (!match) return "";

  if (Array.isArray(match)) {
    return String(match[3] ?? match[2] ?? '').trim();
  }

  return String(match?.NOMBREMODELO ?? match?.nombremodelo ?? match?.name ?? '').trim();
}

function getTipo(ctipo) {
  doCmd({"cmd":"GetFullTable","data":{"table":"tblTipoPorRamo"}});
  if (!GetFullTable.ok) return "";

  const rows = normalizeFullTableRows(GetFullTable.outData);
  const match = rows.find(row => {
    if (Array.isArray(row)) {
      return String(row[0] ?? '').trim() == String(policy?.lob ?? '').trim()
        && String(row[1] ?? '').trim() == String(ctipo ?? '').trim();
    }

    return String(row?.cramo ?? row?.CRAMO ?? '').trim() == String(policy?.lob ?? '').trim()
      && String(row?.ctipo ?? row?.CTIPO ?? '').trim() == String(ctipo ?? '').trim();
  });

  if (!match) return "";

  if (Array.isArray(match)) {
    return String(match[2] ?? '').trim();
  }

  return String(match?.xtipo ?? match?.XTIPO ?? match?.name ?? '').trim();
}

function getUso(cuso) {
  doCmd({"cmd":"GetFullTable","data":{"table":"tblUsoPorRamo"}});
  if (!GetFullTable.ok) return "";

  const rows = normalizeFullTableRows(GetFullTable.outData);
  const match = rows.find(row => {
    if (Array.isArray(row)) {
      return String(row[0] ?? '').trim() == String(policy?.lob ?? '').trim()
        && String(row[1] ?? '').trim() == String(cuso ?? '').trim();
    }

    return String(row?.cramo ?? row?.CRAMO ?? '').trim() == String(policy?.lob ?? '').trim()
      && String(row?.cagrupa ?? row?.CAGRUPA ?? '').trim() == String(cuso ?? '').trim();
  });

  if (!match) return "";

  if (Array.isArray(match)) {
    return String(match[2] ?? '').trim();
  }

  return String(match?.xdescripcion_l ?? match?.XDESCRIPCION_L ?? match?.name ?? '').trim();
}

function getLimites() {

  const tableName = "tbLimiteCobertura";

  doCmd({cmd :"GetFullTable", data: {table: tableName}});

   if(!GetFullTable.ok)
      throw new Error("Error leyendo configuración de límites");

  const data = mapearTablaConfig(GetFullTable.outData ?? []);
  return data.filter(x => vEqual(x.Ramo) == vEqual(policy.lob));
  
}

function mapearTablaConfig(data) {

  if (!data || !data.length) return [];

  const headersOriginal = data[0];
  if (!Array.isArray(headersOriginal)) return [];

  // Resolver nombres duplicados
  const headers = [];
  const contador = {};

  headersOriginal.forEach(h => {
    const key = String(h ?? '').trim();

    if (contador[key]) {
      contador[key]++;
      headers.push(`${key}_${contador[key]}`);
    } else {
      contador[key] = 1;
      headers.push(key);
    }
  });

  // Mapear filas
  const result = data.slice(1).map(row => {
    const obj = {};

    headers.forEach((col, i) => {
      obj[col] = row[i];
    });

    return obj;
  });

  return result;
}

function vEqual(value) {
  return String(value || '').trim().toUpperCase()
}

function toValidNumber(value) {
  const number = Number(value);
  return Number.isFinite(number) ? number : 0;
}

function getTrimmedString(value) {
  return String(value ?? '').trim();
}

function normalizeArrayInput(value) {
  if (Array.isArray(value)) {
    return value;
  }

  if (typeof value !== 'string') {
    return [];
  }

  const trimmed = value.trim();
  if (!trimmed) {
    return [];
  }

  try {
    const parsed = JSON.parse(trimmed);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function parseJsonArray(value) {
  if (Array.isArray(value)) {
    return value;
  }

  if (typeof value !== 'string') {
    return [];
  }

  const trimmed = value.trim();
  if (!trimmed) {
    return [];
  }

  try {
    const parsed = JSON.parse(trimmed);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

// Texto multilínea -> una entrada por línea; sin líneas vacías al principio ni espacios al final.
function lineasTexto(valor) {
  const texto = String(valor ?? '').replace(/\r\n?/g, '\n').replace(/^(?:[ \t]*\n)+/, '').replace(/\s+$/, '');
  return texto ? texto.split('\n').map(linea => linea.replace(/\s+$/, '')) : [];
}

function normalizeObject(value) {
  if (value && typeof value === 'object' && !Array.isArray(value)) {
    return value;
  }

  if (typeof value !== 'string') {
    return null;
  }

  const trimmed = value.trim();
  if (!trimmed) {
    return null;
  }

  try {
    const parsed = JSON.parse(trimmed);
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

function normalizeFullTableRows(data) {
  if (!Array.isArray(data) || data.length === 0) {
    return [];
  }

  const firstRow = data[0];
  if (!Array.isArray(firstRow)) {
    return data;
  }

  const hasHeaderLikeValues = firstRow.every(item => typeof item === 'string');
  return hasHeaderLikeValues ? data.slice(1) : data;
}

function findByType(list, type) {
  if (!Array.isArray(list)) {
    return null;
  }

  return list.find(item => item?.type == type) ?? null;
}

function parseDateSafe(value) {
  if (!value) {
    return null;
  }

  const date = value instanceof Date ? value : new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

function isValidDate(value) {
  return value instanceof Date && !Number.isNaN(value.getTime());
}

function escapeSql(value) {
  return String(value ?? '').replace(/'/g, "''");
}

function getNombreCompleto(contact) {
    return [
        contact?.name,
        contact?.middlename,
        contact?.surname1,
        contact?.surname2
    ]
    .filter(v => typeof v === "string" && v.trim() !== "")
    .map(v => v.trim())
    .join(" ");
}

function toFecha(value) {
  if (!value) return "";

  const date = toPanamaDate(value);

  // Validar fecha inválida
  if (isNaN(date.getTime())) return "";

  const day = String(date.getUTCDate()).padStart(2, '0');
  const month = String(date.getUTCMonth() + 1).padStart(2, '0');
  const year = date.getUTCFullYear();

  return `${day}/${month}/${year}`;
}

function getHora(fecha) {
  return "12:00 AM";
}

function toPanamaDate(value) {
  if (value === null || value === undefined || value === "") return new Date(NaN);

  const utcDate = value instanceof Date
    ? new Date(value.getTime())
    : createUtcDate(value);

  if (Number.isNaN(utcDate.getTime())) return new Date(NaN);

  // Panama remains at UTC-5 year-round. Consumers read the shifted value with UTC getters.
  return new Date(utcDate.getTime() - (5 * 60 * 60 * 1000));
}

function createUtcDate(value) {
  const text = String(value).trim();

  if (/^\d{4}-\d{2}-\d{2}$/.test(text)) {
    return new Date(`${text}T00:00:00.000Z`);
  }

  const ymd = text.match(/^(\d{4})[\/-](\d{2})[\/-](\d{2})$/);
  if (ymd) {
    return new Date(Date.UTC(Number(ymd[1]), Number(ymd[2]) - 1, Number(ymd[3])));
  }

  const dmy = text.match(/^(\d{2})[\/-](\d{2})[\/-](\d{4})$/);
  if (dmy) {
    return new Date(Date.UTC(Number(dmy[3]), Number(dmy[2]) - 1, Number(dmy[1])));
  }

  if (/[zZ]|[+-]\d{2}:?\d{2}$/.test(text)) {
    return new Date(text);
  }

  return new Date(`${text}Z`);
}

function n(value) {
    if (value === null || value === undefined) return "0.00";

    let str = String(value).trim();

    if (str === "") return "0.00";

    // Detectar negativo
    const isNegative = /^-/.test(str);

    // Limpiar: dejar solo dígitos, coma, punto y signo
    str = str.replace(/[^\d.,-]/g, '');

    // Quitar signo para procesar
    str = str.replace('-', '');

    // Identificar separador decimal (último . o ,)
    const lastDot = str.lastIndexOf('.');
    const lastComma = str.lastIndexOf(',');
    const decimalIndex = Math.max(lastDot, lastComma);

    let integerPart = '';
    let decimalPart = '';

    if (decimalIndex !== -1) {
        integerPart = str.substring(0, decimalIndex);
        decimalPart = str.substring(decimalIndex + 1);
    } else {
        integerPart = str;
    }

    // Limpiar separadores de miles en la parte entera
    integerPart = integerPart.replace(/[.,]/g, '');

    let number = parseFloat(integerPart + '.' + (decimalPart || '0'));

    if (isNaN(number)) number = 0;

    // Redondear a 2 decimales
    number = Math.round(number * 100) / 100;

    // Separar nuevamente
    let [intPart, decPart] = number.toFixed(2).split('.');

    // Agregar separador de miles
    intPart = intPart.replace(/\B(?=(\d{3})+(?!\d))/g, ',');

    return (isNegative ? '-' : '') + intPart + '.' + decPart;
}

function numeroALetras(num) {
  const unidades = [
    "", "UNO", "DOS", "TRES", "CUATRO", "CINCO",
    "SEIS", "SIETE", "OCHO", "NUEVE"
  ];

  const decenas = [
    "", "DIEZ", "VEINTE", "TREINTA", "CUARENTA",
    "CINCUENTA", "SESENTA", "SETENTA", "OCHENTA", "NOVENTA"
  ];

  const especiales = [
    "DIEZ", "ONCE", "DOCE", "TRECE", "CATORCE", "QUINCE",
    "DIECISÉIS", "DIECISIETE", "DIECIOCHO", "DIECINUEVE"
  ];

  const centenas = [
    "", "CIENTO", "DOSCIENTOS", "TRESCIENTOS",
    "CUATROCIENTOS", "QUINIENTOS", "SEISCIENTOS",
    "SETECIENTOS", "OCHOCIENTOS", "NOVECIENTOS"
  ];

  function convertirMenorMil(n) {
    if (n === 0) return "";
    if (n === 100) return "CIEN";

    let texto = "";

    if (n >= 100) {
      texto += centenas[Math.floor(n / 100)] + " ";
      n = n % 100;
    }

    if (n >= 10 && n < 20) {
      return texto + especiales[n - 10];
    }

    if (n >= 20) {
      let d = Math.floor(n / 10);
      let u = n % 10;

      if (n === 20) return texto + "VEINTE";
      if (n < 30) return texto + "VEINTI" + unidades[u].toLowerCase();

      texto += decenas[d];
      if (u > 0) texto += " Y " + unidades[u];
      return texto;
    }

    if (n > 0) {
      texto += unidades[n];
    }

    return texto;
  }

  function convertir(n) {
    if (n === 0) return "CERO";

    let resultado = "";

    let millones = Math.floor(n / 1000000);
    let miles = Math.floor((n % 1000000) / 1000);
    let cientos = n % 1000;

    if (millones > 0) {
      resultado += (millones === 1 ? "UN MILLÓN" : convertirMenorMil(millones) + " MILLONES") + " ";
    }

    if (miles > 0) {
      resultado += (miles === 1 ? "MIL" : convertirMenorMil(miles) + " MIL") + " ";
    }

    if (cientos > 0) {
      resultado += convertirMenorMil(cientos);
    }

    return resultado.trim();
  }

  // Manejo de decimales (moneda)
  const partes = num.toString().split(".");
  const entero = parseInt(partes[0], 10);
  const decimal = partes[1] ? partes[1].substring(0, 2).padEnd(2, "0") : "00";

  return `${convertir(entero)} CON ${decimal}/100`;
}

function getCurrency(currencyCode) {
  doCmd({"cmd":"RepoCurrency","data":{"operation":"GET","filter":"code = '"+currencyCode+"'"}});  
  const data = RepoCurrency.outData?.[0];
  if(!data)
    throw new Error(`No se pudo recuperar la moneda de la póliza: ${RepoCurrency.msg}`);
  return data;
}
