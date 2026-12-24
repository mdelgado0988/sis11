//block
//noreplace
/**
 * Name: sysKeys
 * Description: Stores secrets in the system
 * Author: Max Batres
 * Date: 20260126 03:33:54 p. m.
 * Category: SYSTEM
 * Version: 1.0
 * Parameters:   
 * Simulación:   
 */

const mySecrets = {
  EmailValidator : {
    //email: _correo,
    apiKey: "ca0a38dfa2284eafa382e0505beb85cb",
    url: "https://emailreputation.abstractapi.com/v1/?"   
  },
  GlobalBank_EmailValidation_Auth : {       
    url: "https://openam.dev.globalbank.com.pa/openam/oauth2/realms/dev/access_token?",
    verb: "POST",
    contentType: "application/x-www-form-urlencoded",
    grant_type: "client_credentials",
    client_id: "SD1SIS01",
    client_secret: "SLxnxSZ1R0fcxDavp6sn6qKRVSkFfvA7",
    scope: "read:api",
    CacheControl: "no-cache",    
    Host: "openam.dev.globalbank.com.pa",
    ContentLength: "0"
  },
  GlobalBank_EmailValidation : {       
    url: "https://api-bc-dev.gbstageaws.com/v1/commons/email/get-validation-email?",    
    verb: "GET",
    AcceptLanguage: "es",
    Application: "belm",
    ClientIpAddress: "",
    MessageId: "5fa9927c-c397-4c3b-8ed1-3969bc835feb",
    arcToken: "SIgy#r@>O*2#2#Ys",
    arcUser: "ecepeda",
    //arcUser: "arcUser",
    ContentType: "application/json",
    Accept: "application/json",
    CacheControl: "no-cache",    
    Host: "api-bc-dev.gbstageaws.com",
    AcceptEncoding: "gzip, deflate, br",
    Connection: "keep-alive"
  },
  // Comandos de interconexión con la API de réplicas del banco (MSN-000058). El token no va aquí: authKey es el nombre del secreto.
  GlobalBank_Interconexion: {
    url: "https://api-bc-dev.gbstageaws.com/v1/replicas/ebanking/replication/rp/execute",
    metodo: "POST",
    encabezados: { "accept-language": "es", application: "sis", "auth-type": "latest" },
    cadenaToken: "cmdGlobalBankToken",
    authKey: "GlobalBank_Replica_Auth",
    timeout: 60,
    filasPorLote: 200,
    segundosMaximos: 240,
    lotesSinConexion: 2,
    zonaHoraria: -5,
    configuraciones: {
      facturacion: "REP-SIS-BAN-FE-V1",
      registroOro: "SIS-REP-BAN-RO-V1",
      replica1: "SIS-REP-BAN-TA1-V1",
      replica2: "SIS-REP-BAN-TA2-V1",
      replica3: "SIS-REP-BAN-TA3-V1",
      replica4: "SIS-REP-BAN-TA4-V1"
    },
    // datos fijos del emisor en la factura electrónica
    factura: {
      BranchCod: "0001",
      POSCod: "001",
      DocType: "F",
      CustomerType: "07",
      CompanyLicCod: "UXFDBDCU",
      AddInfo1: "5111",
      AddInfo2: "Prima",
      DoctoPrint: 3,
      Type: "01",
      Desc1: "EFECTIVO"
    },
    // código numérico y nombre de cada tipo de endoso (maendosos, adendoso, adrecibos)
    endosos: {
      CapitalChange: { codigo: 1, nombre: "Cambio de suma asegurada" },
      CoverageChange: { codigo: 2, nombre: "Cambio de cobertura" },
      AddCoverageChange: { codigo: 3, nombre: "Inclusión de cobertura" },
      RemoveCoverageChange: { codigo: 4, nombre: "Exclusión de cobertura" },
      LoadingChange: { codigo: 5, nombre: "Recargo o descuento" },
      InsuredObjectChange: { codigo: 6, nombre: "Cambio de objeto asegurado" },
      CessionBeneficiaryChange: { codigo: 7, nombre: "Cambio de acreedor" },
      BeneficiaryChange: { codigo: 8, nombre: "Cambio de beneficiario" },
      PolicyholderChange: { codigo: 9, nombre: "Cambio de contratante" },
      PayerChange: { codigo: 10, nombre: "Cambio de pagador" },
      IntermediaryChange: { codigo: 11, nombre: "Cambio de corredor" },
      PayPlanChange: { codigo: 12, nombre: "Cambio de plan de pago" },
      PaymentMethodChange: { codigo: 13, nombre: "Cambio de forma de pago" },
      FrequencyChange: { codigo: 14, nombre: "Cambio de frecuencia de pago" },
      TermChange: { codigo: 15, nombre: "Cambio de vigencia" },
      InformativeChange: { codigo: 16, nombre: "Endoso informativo" },
      ClauseChange: { codigo: 17, nombre: "Cambio de cláusulas" },
      ExclusionChange: { codigo: 18, nombre: "Cambio de exclusiones" },
      PlanChange: { codigo: 19, nombre: "Cambio de plan" },
      CancellationChange: { codigo: 20, nombre: "Cancelación" },
      ReinstatementChange: { codigo: 21, nombre: "Rehabilitación" }
    }
  }
};

function getByPath(obj, path) {
  return path.split('.').reduce((o, k) => (o && o[k] !== undefined) ? o[k] : undefined, obj);
}

const value = getByPath(mySecrets, context.key);

return {
  ok: value !== undefined,
  msg: value !== undefined ? "OK" : "Key not found",
  outData: value
};