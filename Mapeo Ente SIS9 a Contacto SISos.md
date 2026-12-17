# MSN-000029 — SIS9 entity (maentes) → SISos contact: data mapping

Environment: **globaluat** (Aseguradora Global UAT) · Prepared 2026-12-16 · Source: «Mapeo Ente sis9.md» (input 26 of this mission).

## 0. How to read this document

- **SIS9 side**: labels, controls and `table.field` exactly as in «Mapeo Ente sis9.md».
- **SISos side**: the field of the contact as the contact command saves it (`AddOrUpdateContact`, the same entity the contact screen and every loader send), its nested lists (`Addresses[]`, `Phones[]`, `Emails[]`, `Roles[]`), or a field of a **custom contact tab** written `Tab › field`.
- **Status**
  - ✅ **Verified**: the existing SIS9 migration of this environment already fills it this way (measured on 3,000 migrated contacts, figures in section 20).
  - 🟦 **Configured**: the field exists on the contact screen of this environment, but the migration left it empty.
  - ⚠️ **Gap**: there is no place for it on the contact today; a destination is proposed (not created).
  - ➖ **Not migrated**: derived or informative in SIS9; SISos computes or shows it from other data.
  - 🔴 **Mandatory**: an imperative migration rule; the load is non-conforming if it is not satisfied.
- Codes: SISos catalogs in this environment already use the SIS9 codes for document types, countries, branches, provinces, cities and corregimientos (measured coverage in section 20; provinces, cities and corregimientos have missing codes). Where a translation is needed, it is in section 18.

## 1. Destination structure in this environment

**Contact (native)** — 108 fields. The ones used by this mapping: `isPerson`, `idType`, `cnp`, `nif`, `passport`, `nationalId`, `nationalIdExpiration`, `migrationCode`, `name`, `surname1`, `surname2`, `title`, `gender`, `maritalStatus`, `birth`, `nationality`, `citizenship`, `country`, `state`, `city`, `email`, `phone`, `occupationId`, `occupationSectorCode`, `amlRiskId`, `publicStatus`, `workplace`, `income`/`incomeCurrency`, `coLegalRepName`, `coPersonOfContact1`, `legalRepresentativeId`, `holdingId`, `coHqCountry`, `customerDate`, `inactive`, `internationalResidence`, `preferedCommunicationMethod`, `notificationChannel`, `receiptTypeCode`, `created`, `createdBy`, `updated`, `jCustomForms`.

**Nested lists**
- `Addresses[]`: `addressType`, `country`, `state`, `city`, `sector`, `zip`, `address1`, `address2`, `observations`. On this screen `address1` is **Barriada** (suggested from the table `Barriadas`, filtered by the corregimiento) and `address2` is **Ubicación**; `sector` is the **Corregimiento** and holds the **id** of the corregimiento catalog (not its code).
- `Phones[]`: `num`, `type` (PHONETYPE1 Residencial, PHONETYPE2 Móvil, PHONETYPE3 Trabajo, PHONETYPE4 Otros).
- `Emails[]`: `email`, `type` (EMAILTYPE1 Principal, EMAILTYPE2 Adicional).
- `Roles[]`: `role` (30 codes, section 18.5).
- Also available, unused today: `Relationships` (contact ↔ contact with percentage), contact branches, contact income (`Información de ingresos`: type 1 Asalariado / 2 Independiente, amount, currency, employer, dates, notes), contact documents, comments.

**Custom contact tabs** (configuration `Contacts.customForms`). Their values are saved in the contact's `jCustomForms`: a JSON object keyed by tab name; each value is the JSON text of that tab's field list, the value of each field in `userData[0]`.

| Tab (form) | Fields |
|---|---|
| Información adicional (606) | `multipleNacionalidad` (1 Sí / 0 No), `nacionalidadAdicional`, `nacionalidadAdicional2` (country codes), `tipoClienteFE` (PNC, CNF / GOB, EMP, EPV), `sucursal` (branch code), `licenciaCorredor` (shown with role BRO), `ClaseRiesgo` (AML risk id), `fechaexp` (required), `FechaAct`, `actividadEconomica` (economic-activity code), `profesion` (occupation code), `IngresoPromMensual` (income range, required) |
| Información de Compañías (609) | `razonComercial`, `razonSocial`, `tipoEmpresa` (1 Extranjera / 2 Local, required), `rutaBanco`, `grupoEconomico` (economic group id), `grupoEconomicoTag` |
| Información PEP (576, persons only) | `description`, `period`, `position`, `isFamily` (0/1), `familyName`, `relation` (1 Cónyuge, 2 Pareja de hecho, 3 Hijo, 4 Padre, 5 Madre, 6 Hermano, 7 Pariente por afinidad) |
| Lista Gris (608) | `listaGris` (1/0), `motivoCambio`, `hiddenCambios` (history: JSON list of `{Id, Fecha, Usuario, Motivo}`), `hiddenIdCambio` |
| Consorcios (611) | `actaConsorcial`, `hiddenValida` (members: JSON list of `{Porcentaje, CodigoSis, CodigoCobis}`, `CodigoSis` = SISos contact id of the member) |
| Grupo Económico (622, role GEC) | `hiddenValidaGEC` (JSON list of `{codigoEmpresa, nombreEmpresa, porcentaje, accionistas:[{nombre, porcentaje}]}`), `hiddenCodigoContacto` |
| Datos Bancarios Institucionales (644, hidden) | `swift` |
| Accionistas (658) | `Accionistas` (JSON list of `{id, porcentaje}`, `id` = SISos contact id of the shareholder; name, SIS number, COBIS and PEP are read live from that contact) |

## 2. Identification and common data (SIS9 section 3.1)

| SIS9 label | SIS9 field | SISos destination | Catalog / translation | Status |
|---|---|---|---|---|
| Tipo | `maentes.ipersona` | `isPerson` | P/N → true; C → false | ✅ |
| Documento | `maentes.xtipodoc` | `idType` | Document-type catalog, same codes (C, E, E1, N, P, PE, PI, AV, CI, SP for persons; R, R2, R3, RN, RU, RUC, CO, NT, SC, SE for companies). The catalog's person type (P/C) must agree with `isPerson` | ✅ |
| CID (natural) | `maentes.cid` | `cnp` | Must be unique: a repeated `cnp` is refused on creation | ✅ |
| CID (jurídica) | `maentes.nruc` (copied to `cid`) | `cnp` = `cid`, and `nif` = `nruc` | `nif` is required for companies (except economic groups) | ✅ |
| Pasaporte | `maentes.cpasaporte` | `passport` | Required when `idType` = P | 🟦 |
| Lugar de emisión | `maentes_ext2.deslugarEmisionID` | — | | ⚠️ Gap G1 |
| Fecha vencimiento | `maentes_ext2.fechaVencID` | `nationalIdExpiration` | Required for persons on screen | 🟦 (211 contacts have it) |
| ID SIS | `maentes.cci_rif` | **`Contact.id`** (authoritative identity; `migrationCode` may be retained only as a legacy mirror) | The SIS9 identifier must be preserved exactly and must not be replaced by a generated SISos identifier | 🔴 Mandatory |
| ID externo / ID COBIS | `maentes.ccirif_fox` | `nationalId` (the migration also copied it to `cif`) | 7 digits; the Accionistas and Consorcios tabs read COBIS from `nationalId` | ✅ filled; source inferred (the stored SIS9 row has no `ccirif_fox`) |
| Vigente | `maentes.istatcli` | `inactive` | V → false; any other value → true | ✅ (all measured rows V) |
| Riesgo | `maentes.itiporiesgo` | `amlRiskId` (tab Clasificación de Riesgo, label «Aseguradora») | A → 1 Alto, B → 2 Bajo, M → 3 Medio; blank/-1 → empty | ✅ |
| Riesgo aseguradora | `maentes_RiesgoAseguradora.riesgo_aseguradora` | `Información adicional › ClaseRiesgo` | AML risk catalog (1 Alto, 2 Bajo, 3 Medio); code translation from `RiesgoAseguradora` to be confirmed | 🟦 (see assumption A3) |
| Fecha de nacimiento / fundación | `maentes.fnacimien` | `birth` | Required for persons | ✅ |
| Edad | derived | `currentAge` (computed) | | ➖ |
| Última actualización de riesgo | SP (derived) | calculated, not a master attribute (SIS9 rule 6); `Información adicional › FechaAct` can hold it if the date must be kept | Informative date | ➖ / optional |
| Fecha vinculación | derived (first policy) | `customerDate` | SISos keeps it from the first operation; load only if the history must be kept | ➖ / optional |
| Fecha expediente | `maentes_ext2.xobervaciones2` | `Información adicional › fechaexp` | Required on screen, also for existing contacts | 🟦 |
| Comentario adicional | `maentes.xobserva` | Contact comment (`Comments`) | One comment per contact, author = migration user | 🟦 |

## 3. Natural person (SIS9 section 3.2)

| SIS9 label | SIS9 field | SISos destination | Catalog / translation | Status |
|---|---|---|---|---|
| Nombre | `maentes.xnombre` | `name` | | ✅ |
| Apellido | `maentes.xapellido` | `surname1` | `middleName` and `surname2` stay empty for persons (`surname2` is the company name, section 4) | ✅ |
| Lugar nacimiento | `maentes.xlnacimiento` | — | | ⚠️ Gap G1 |
| Tratamiento | `maentes.xprefijo` | `title` (free text) | | 🟦 (not loaded: 599 of 3,000 SIS9 rows have it, 0 contacts got it) |
| Sexo | `maentes.isexo` | `gender` | F, M; N → empty | ✅ |
| Estado civil | `maentes.iedocivil` | `maritalStatus` | Table 18.1 | ✅ |
| Nacionalidad | `maentes.cnacionalidad` | `nationality` and `citizenship` | Country catalog, SIS9 codes (591 PANAMA) | ✅ |
| Nacionalidad 2 | `maentes_ext2.codNacionalidad2` | `Información adicional › nacionalidadAdicional` (+ `multipleNacionalidad` = 1) | Country code | 🟦 |
| Nacionalidad 3 | `maentes_ext2.codNacionalidad3` | `Información adicional › nacionalidadAdicional2` | Country code | 🟦 |
| Profesión | `maentes_ext2.codProfesion` | `Información adicional › profesion` (occupation code); the native `occupationId` is hidden on this screen | Occupation catalog (81 rows) | 🟦 (`occupationId` filled in 350 of 3,000) |
| Actividad económica | `maentes_ext2.codActEconomica` (`mactividad`) | `Información adicional › actividadEconomica` (economic-activity code); native `occupationSectorCode` is hidden | Economic-activity catalog (324 rows; it also keeps an external code). Check that `mactividad.cactividad` matches its code before loading | 🟦 |
| Cantidad dependientes | `maentes_ext2.numDependientes` | — | | ⚠️ Gap G1 |
| Empleado | `maentes_ext2.Empleado` (S/N) | Contact income, type 1 Asalariado (S) | | 🟦 (with section 9) |
| Rango de ingresos | `maentes_ext2.codIngresos` (`cl_ingresos`) | `Información adicional › IngresoPromMensual` | Table `RangoIngresoContacto`, rows for persons; translation from `cl_ingresos` codes to be loaded with it | 🟦 |
| Destino fondos 1–3 / Origen fondos 1–3 | `maentes_ext2.codDestinoFondos1..3`, `codOrigenFondos1..3` | — | Country codes | ⚠️ Gap G2 |
| PEP | `maentes.pep` | `publicStatus` | Required on screen | 🟦 (no measured SIS9 row had PEP set; 1,452 contacts are PEP today) |
| Descripción PEP | `maentes.descpep` | `Información PEP › description` | | 🟦 |
| Período PEP | `maentes_ext2.periodoPEP` | `Información PEP › period` | | 🟦 |

## 4. Legal person (SIS9 section 3.3)

| SIS9 label | SIS9 field | SISos destination | Catalog / translation | Status |
|---|---|---|---|---|
| Compañía | `maentes.xcliente` | `surname2` («Nombre de la compañía», required for companies); `name` stays empty | The migration filled `surname2` with the Razón social | ✅ (20,000 of 20,000 companies) |
| Razón Social | `Maentes_ext.Razon_social` | `Información de Compañías › razonSocial` | | 🟦 (today only inside the stored SIS9 row) |
| Razón Comercial | `Maentes_ext.Razon_comercial` | `Información de Compañías › razonComercial` | | 🟦 (same) |
| Persona de contacto | `maentes.xContacto` | `coPersonOfContact1` (free text) | | 🟦 |
| Representante Legal | `maentes.xreplegal` | `coLegalRepName` | | ✅ |
| CID representante | `maentes.cidreplegal` | `legalRepresentativeId` = SISos id of the contact whose `cnp` = `cidreplegal`, when that person exists | | 🟦 |
| Acta consorcial | `Maentes_ext.Lexpdoc` | `Consorcios › actaConsorcial` | | 🟦 |
| Actividad económica | `ActividadEmpresa` (`TipoActiEconomica`) | `Información adicional › actividadEconomica` | Economic-activity catalog; translation from `TipoActiEconomica` to be confirmed | 🟦 |
| Tipo persona jurídica | `nacionalidad_juridica` (`TipoPersoJuridica`) | `Información de Compañías › tipoEmpresa` (1 Extranjera / 2 Local) and `coHqCountry` (required for companies) | Translation to be confirmed (assumption A4) | 🟦 |
| Perfil financiero | `maentes_ext2.codIngresos` (`cl_juridico_ingresos`) | `Información adicional › IngresoPromMensual` | Table `RangoIngresoContacto`, rows for companies | 🟦 |

## 5. Location (SIS9 section 4.1)

One SISos address per SIS9 entity, plus one for the collection address (section 10).

| SIS9 label | SIS9 field | SISos destination | Catalog / translation | Status |
|---|---|---|---|---|
| País | `maentes.cpais` | `country` and `Addresses[0].country` | Country catalog, SIS9 codes | ✅ |
| Provincia / estado | `maentes.cestado` | `state` and `Addresses[0].state` | Province catalog, SIS9 codes (1 BOCAS DEL TORO … 13 PANAMA OESTE) | ✅ |
| Ciudad (distrito) | `maentes.cciudad` | `city` and `Addresses[0].city` | City catalog (1,020) by code | ✅ |
| Corregimiento | `maentes.ccorregi` | `Addresses[0].sector` = **id** of the corregimiento whose code is `ccorregi` within that city | Corregimiento catalog (697; code = city code + 2 digits) | ⚠️ migration wrote the code (section 20) |
| Barriada | `maentes.cbarriada` | `Addresses[0].address1` (Barriada) = barriada name | Table `Barriadas` (corregimiento, barriada) | 🟦 (not loaded) |
| Barrio | `maentes_ext2.Barrio` | `Addresses[0].address2`, joined with Calle and Ubicación | Free text | 🟦 |
| Calle | `maentes_ext2.Calle` | `Addresses[0].address2` | Free text | 🟦 |
| Ubicación | `maentes.xavecalle` | `Addresses[0].address2` (Ubicación) | Free text | ⚠️ migration wrote it in `address1` |
| Sucursal | `maentes.csucur` | `Información adicional › sucursal` | Branch catalog, SIS9 codes (0 DIRECCION GENERAL, 1 CALLE 50, …): 2,997 of 2,997 sampled codes exist | 🟦 (not loaded) |
| Dirección extranjera | not persisted | `internationalResidence` = (`cpais` ≠ 591) | | ➖ / optional |
| (address type) | — | `Addresses[0].addressType` = DOM (Domiciliar) | Address-type catalog: CORRESP, DOM, LAB, OTRA, RIESG | ⚠️ migration wrote «Principal» |

## 6. Contact preferences (SIS9 section 4.2)

| SIS9 label | SIS9 field | SISos destination | Translation | Status |
|---|---|---|---|---|
| Email | `maentes.bcorre_mail` | `preferedCommunicationMethod` = EMAIL; `notificationChannel` = EMAILNOT | When true | 🟦 |
| Apartado Postal | `maentes.bcorrespon` | `preferedCommunicationMethod` = LETTER; `notificationChannel` = LETTERNOT | When true and Email is false | 🟦 |
| Fax | `maentes.bcorre_fax` | — | | ⚠️ Gap G3 |
| Email interno | `maentes.bcorre_int` | — | | ⚠️ Gap G3 |

## 7. Phones and e-mail (SIS9 section 4.3)

| SIS9 label | SIS9 field | SISos destination | Status |
|---|---|---|---|
| Teléfono 1 (+ extensión) | `maentes.xtelef1`, `xtelef1Ext` | `Phones[]` type PHONETYPE3 Trabajo, `num` = number + « ext » + extension | 🟦 (not in the stored SIS9 row) |
| Teléfono 2 (+ extensión) | `maentes.xtelef2`, `xtelef2Ext` | `Phones[]` type PHONETYPE4 Otros, same format; skip when equal to Casa | 🟦 |
| Casa | `maentes.xtelefhab` | `Phones[]` type PHONETYPE1 Residencial | ✅ |
| Celular | `maentes.xtelefcel` | `Phones[]` type PHONETYPE2 Móvil and `phone` | ✅ |
| Fax | `maentes.xfax` | `Phones[]` type PHONETYPE4 Otros | 🟦 |
| Email 1 | `maentes.xemail` | `email` and `Emails[]` type EMAILTYPE1 Principal | ✅ |
| Email 2 | `maentes.xemailhab` | `Emails[]` type EMAILTYPE2 Adicional, when different from Email 1 | 🟦 |

## 8. Roles (SIS9 section 5)

Each true SIS9 flag becomes one entry of `Roles[]`. Full table in 18.5. At least one role is required.

| SIS9 label | SIS9 field | SISos destination | Status |
|---|---|---|---|
| N° Lic. Corredor | `maentes.xnumero` | `Información adicional › licenciaCorredor` (shown with role BRO) | 🟦 |
| Grupo Económico | `maentes.cgrupoecono` (the `cci_rif` of the group's own entity) | `holdingId` = `Contact.id` = `cgrupoecono` (that contact has role GEC). The tab field `Información de Compañías › grupoEconomico` is a separate list (157 groups, ids 1…157): fill it only by matching the group name | 🔴 Mandatory `holdingId` rule · 🟦 tab field |
| Ruta de Banco | `Maentes_ext.DirBanco` | `Información de Compañías › rutaBanco` | 🟦 |

## 9. Situation (SIS9 section 6)

| SIS9 label | SIS9 field | SISos destination | Status |
|---|---|---|---|
| Administrativa | `maentes.iadministra` | — | ⚠️ Gap G4 |
| Siniestros | `maentes.isiniestro` | — | ⚠️ Gap G4 |
| Tesorería | `maentes.itesoreria` | — | ⚠️ Gap G4 |
| Exoneración | `maentes.iexon_imp` | — | ⚠️ Gap G4 |

## 10. Delinquency (SIS9 section 7)

| SIS9 label | SIS9 field | SISos destination | Status |
|---|---|---|---|
| Dir. de Cobro | `maentes.xdirecobro` | second address: `Addresses[]` type CORRESP (Cobro / Correspondencia), `address2` = text, country/state/city as the main address | 🟦 |
| Tipo de cliente FE | `maentes_ClineteFE.riesgo_aseguradora` (`cl_tpfe`) | `Información adicional › tipoClienteFE` (persons PNC, CNF; companies GOB, EMP, EPV) | 🟦 (translation from `cl_tpfe` to be confirmed) |
| Detalle de obligaciones (grid) | receipts / balances | not migrated: SISos shows the contact's policies, receivables and payments from its own data | ➖ |

## 11. Work (SIS9 section 8)

| SIS9 label | SIS9 field | SISos destination | Status |
|---|---|---|---|
| Nombre de la empresa | `trabajo_C.nomEmpresa` | `workplace` | 🟦 (filled in 1,623 of 3,000; source not in the stored SIS9 row) |
| Salario mensual | `trabajo_C.salarioMensual` | Contact income: type 1 Asalariado, `amount`, `currency` USD, `notes` = company name | 🟦 |
| Act. Económica | `trabajo_C.codActividad` | — (the contact has one economic activity: section 3) | ⚠️ Gap G5 |
| Industria | `trabajo_C.codIndustria` | — | ⚠️ Gap G5 |
| Provincia / Distrito / Corregimiento | `trabajo_C.codProvincia`, `codDistrito`, `codCorregimiento` | `Addresses[]` type LAB (Laboral): `country` 591, `state`, `city`, `sector` (id, as in section 5) | 🟦 |

## 12. Self-employed (SIS9 section 9)

| SIS9 label | SIS9 field | SISos destination | Status |
|---|---|---|---|
| Descripción del negocio | `independiente_C.nombreNegocio` | Contact income: type 2 Independiente, `notes` | 🟦 |
| N° de licencia, Fecha de licencia, Mantiene oficina, Periódico, WEB, Facebook, Twitter, T.V, Radio, Descripción OTROS | `independiente_C.*` | — | ⚠️ Gap G6 |

## 13. PEP (SIS9 section 10)

| SIS9 label | SIS9 field | SISos destination | Status |
|---|---|---|---|
| PEP | `maentes.pep` | `publicStatus` | 🟦 |
| Descripción de PEP | `maentes.descpep` | `Información PEP › description` | 🟦 |
| Periodo PEP | `periodoPEP` | `Información PEP › period` | 🟦 |
| Nombre del familiar | `famPEP_C.nomFamPEP` | `Información PEP › familyName`, with `isFamily` = 1 | 🟦 |
| Relación | `famPEP_C.relFamPEP` | `Información PEP › relation` (1–7) | 🟦 (translation to be loaded) |
| Cargo PEP | `famPEP_C.cargoFamPEP` | `Información PEP › position` | 🟦 |
| Periodo familiar PEP | `famPEP_C.peridoFamPEP` | `Información PEP › period` when the contact is PEP only through the relative | 🟦 (assumption A5) |
| Familiar PEP of a company | `maentes_famPEP_jur` | — (the PEP tab is for persons only) | ⚠️ Gap G7 |

## 14. Shareholders / board (SIS9 section 11)

| SIS9 label | SIS9 field | SISos destination | Status |
|---|---|---|---|
| Id | `maentes_miembro_jur.id` | not kept | ➖ |
| Nombre Accionistas, Nro Cobis, PEP | via `cci_rifMiembro` | `Accionistas › Accionistas[].id` = `Contact.id` = `cci_rifMiembro`; name, COBIS and PEP are read from that contact | 🔴 Mandatory identity rule · 🟦 |
| Porcentaje | `maentes_miembro_jur.Porcentaje` | `Accionistas › Accionistas[].porcentaje` (> 0, ≤ 100, 2 decimals, total ≤ 100) | 🟦 |
| Nombre Empresa, Suma % | view columns | derived | ➖ |
| Hierarchy: `cci_rifPadre`, `codtipoMiembro`, `tipoMiembro`, `codCargo`, `codSubCargo`, `orden`, `idsuperior` | | — | ⚠️ Gap G8 |

Shareholders must be loaded after all contacts exist (SIS9 rule 5).

## 15. Consortium (SIS9 section 12)

| SIS9 label | SIS9 field | SISos destination | Status |
|---|---|---|---|
| Nombre consorciados / No SIS | `cci_rifMiembro` | `Consorcios › hiddenValida[].CodigoSis` = `Contact.id` = `cci_rifMiembro` | 🔴 Mandatory identity rule · 🟦 |
| Nro Cobis | via member | `Consorcios › hiddenValida[].CodigoCobis` = member's `nationalId` | 🟦 |
| Porcentaje | `maentes_consorcio_jur.Porcentaje` | `Consorcios › hiddenValida[].Porcentaje` (0–100, total ≤ 100) | 🟦 |
| (role) | — | add role CON (Consorcio) to the consortium contact (assumption A6) | 🟦 |
| Hierarchy fields | | — | ⚠️ Gap G8 |

## 16. Grey list and change log (SIS9 sections 13 and 14)

| SIS9 label | SIS9 field | SISos destination | Status |
|---|---|---|---|
| Lista Gris | `Maentes_listaGris.Estado` (`ListaG`) | `Lista Gris › listaGris` (1 Sí / 0 No) | 🟦 |
| Motivo del cambio | `Maentes_listaGris.Motivo` | `Lista Gris › motivoCambio` | 🟦 |
| Historial (ID, Fecha cambio, Usuario, Motivo) | `ListaGris_Historial.ID`, `fingreso`, `cusuarioN`, `Motivo` | `Lista Gris › hiddenCambios` = JSON list `{Id, Fecha, Usuario, Motivo}` | 🟦 |
| Bitácora de cambios | `maentes_auth.*` | not loaded into the SISos change log (it records SISos changes and approvals); keep the SIS9 log as an archive (assumption A7) | ➖ |

## 17. Technical fields (SIS9 section 15)

| SIS9 field | SISos destination | Status |
|---|---|---|
| `maentes.cci_rif` | **`Contact.id`**, exactly preserved; `migrationCode` is optional legacy traceability only | 🔴 Mandatory |
| `maentes.cusuario`, `maentes.fingreso` | `createdBy`, `created` are stamped by SISos at load; the SIS9 values stay in the stored SIS9 row | ➖ |
| `maentes.cusuariomod`, `maentes.fultmod` | `updated` is stamped by SISos; same as above | ➖ |

## 18. Code translations

### 18.1 Marital status (`iedocivil` → `maritalStatus`) — measured on the migrated contacts

| SIS9 | SISos | Name |
|---|---|---|
| C | 1 | Casado(a) |
| D | 2 | Divorciado(a) (not seen in the sample; inferred) |
| M | 3 | Menor de edad |
| N | 4 | N/A (No Aplica) |
| P | 5 | Casada - Apellido paterno |
| S | 6 | Soltero(a) |
| U | 7 | Unido(a) |
| V | 8 | Viudo(a) |
| -1 / blank | 0 | (undefined) |

### 18.2 Person type and gender
`ipersona` P or N → `isPerson` true; C → false. `isexo` F → F, M → M, N → empty.

### 18.3 Risk (`itiporiesgo` → `amlRiskId`) — measured
A → 1 Alto · B → 2 Bajo · M → 3 Medio · blank / -1 → empty. On creation SISos requires `amlRiskId` (except companies with role GEC).

### 18.4 Status
`istatcli` V → `inactive` false; other values → true.

### 18.5 Roles (SIS9 flag → `Roles[].role`)

| SIS9 | Flag | SISos |
|---|---|---|
| Acreedor | `bacreedor` | CRE |
| Cobrador | `bCobrador` | COB |
| Grupo Económica | `bgrupoeco` | GEC |
| Proveedor | `bProveedor` | PRO |
| Supervisor | `bsupervisor` | SUP |
| Ajustador | `bajustador` | ADJ |
| Corredor Reaseguro | `bCorredor_Rea` | REI |
| P. Bancario | `bagenban` | BAG |
| Reasegurador | `bReasegurador` | RIN |
| Inspector | `binspector` | INS |
| Banco | `bbanco` | BNK |
| Empresa | `bEmpresa` | HOL |
| Productor | `bProductor` | — (no contact role; see Gap G9) |
| Recuperador | `brecupera` | REC |
| Abogado | `babogado` | ABO |
| Coasegurador | `bCoasegurador` | COI |
| Empleado | `bEmpleado` | EMP |
| Corredor Seguro | `bcorredorSeg` | BRO |
| Taller | `btaller` | WOR |
| Sub-Agente | `bclinica` | SAG |
| Cliente | `bcliente` | PRE |
| Notaria | `bnotaria` | NOT |
| Beneficiario | `bbeneficiario` | POB |
| Reserva | `bfinanciera` | RES |
| Cajero | `bcajero` | CAJ |
| Investigador | `binvestiga` | INV |
| Notificador Siniestros | `bnotifica` | NTS |
| Repuestos | `brepuesto` | REP |
| Gerente | `bgerente` | GER |
| Canal de Venta | `bcventa` | SER |
| — | — | CON Consorcio (SISos only: consortium contacts) |

### 18.6 Lists used by other fields
- Address type: DOM main, CORRESP collection, LAB work (also OTRA, RIESG).
- Phone type: PHONETYPE1 Residencial, PHONETYPE2 Móvil, PHONETYPE3 Trabajo, PHONETYPE4 Otros. E-mail type: EMAILTYPE1 Principal, EMAILTYPE2 Adicional.
- Preferred communication: EMAIL, LETTER. Notification channel: EMAILNOT, LETTERNOT, MOV, SMSNOT, TELLAB, TELRES.
- Income type: 1 Asalariado, 2 Independiente.

## 19. Gaps — SIS9 data with no place on the contact today (proposals, nothing created)

| Gap | SIS9 data | Proposed destination |
|---|---|---|
| G1 | Lugar de emisión, Lugar de nacimiento, Cantidad de dependientes | 3 new fields in `Información adicional` |
| G2 | Destino de fondos 1–3, Origen de fondos 1–3 | 6 country selects in `Información adicional` (same list as Nacionalidad 2) |
| G3 | Contact by Fax, Email interno | 2 Sí/No fields in `Información adicional` |
| G4 | Situación: Administrativa, Siniestros, Tesorería, Exoneración | A new tab «Situación» with 4 selects and their SIS9 lists (`CargaComboDeta` 9–12) |
| G5 | Work: Act. Económica, Industria | 2 fields in a new tab «Trabajo» (or in the contact income notes) |
| G6 | Self-employed: licence number and date, office, advertising channels | A new tab «Independiente» |
| G7 | PEP relatives of companies | The PEP tab is limited to persons: extend its condition, or a list in `Información de Compañías` |
| G8 | Shareholder and consortium hierarchy (parent, member type, position, order, superior) | Add these keys to each row of `Accionistas` / `Consorcios` |
| G9 | Productor flag | Producers are intermediaries in SISos (agents linked to a contact), not a contact role: load them with the intermediaries |

Until a gap is closed, its SIS9 values can travel inside the stored SIS9 row (section 20), as the existing migration does for the main entity.

## 20. Review of the contacts already migrated from SIS9 (measured 2026-12-16, read-only)

Contacts in globaluat: **541,115** (508,246 persons, 32,869 companies). **540,721** were migrated from SIS9: each keeps its SIS9 row in `jCustomForms` under `sis9Maentes` (65 fields of `maentes`) and `sis9MaentesExt` (11 fields of the extension: `cnit`, `EmailEmpresa`, `ActividadEmpresa`, `xobserva`, `itiporiesgo`, `xtelef1_ext`, `fultmod`, `xnombrev`, `Razon_social`, `Razon_comercial`, `nacionalidad_juridica`). The other 394 contacts have no stored SIS9 row.

Field by field, on the 3,000 most recent migrated contacts (figures: rows where the SISos field equals the SIS9 value):

| What | Result |
|---|---|
| `migrationCode` = `cci_rif` | 3,000 / 3,000 |
| `name` = `xnombre`, `surname1` = `xapellido` (persons) | 2,969 / 2,969 |
| `surname2` = Razón social (companies, 20,000 sampled) | 20,000 / 20,000 |
| `isPerson` agrees with `ipersona` | 2,998 / 3,000 (2 rows have an invalid `ipersona`) |
| `idType` = `xtipodoc` | 2,999 / 3,000 |
| `cnp` = `cid` | 2,906 / 2,906 filled |
| `holdingId` = SISos id of the group entity (`cgrupoecono`), 20,000 sampled | 31 / 31 |
| `nif` = `nruc` (companies) | 31 / 31 |
| `nationalId` (= `cif`), 7 digits | 2,725 filled |
| `gender` = `isexo` | 2,967 / 2,967 (33 companies with N left empty) |
| `maritalStatus` from `iedocivil` | translated as in 18.1 |
| `nationality` = `citizenship` = `cnacionalidad` | 2,964 / 2,964 |
| `country` = `cpais` | 3,000 / 3,000 |
| `state` = `cestado`, `city` = `cciudad` | 664 / 697 and 529 / 697 filled in SIS9 (the rest are codes missing from the catalogs, finding 8) |
| `email` = `xemail`; `Emails[]` EMAILTYPE1 | 3,000 / 3,000 |
| `phone` = `xtelefcel`; `Phones[]` PHONETYPE1 = `xtelefhab`, PHONETYPE2 = `xtelefcel` | 3,000 / 3,000 |
| `amlRiskId` from `itiporiesgo` | 2,787 (A 11, B 2,085, M 691; 213 without risk in SIS9) |
| `coLegalRepName` = `xreplegal` (companies) | 8,971 / 20,000 |
| `Roles[]` | PRE on 2,995; also BRO, CRE, EMP, GEC, HOL, PRO, REP, WOR |
| `receiptTypeCode` | 1 on all |

Findings — what the migration left out or stored in a form the screen cannot read:

1. **Custom tabs are empty on every migrated contact.** None of the 540,721 has `Información adicional`, `Información de Compañías`, PEP, Lista Gris, Consorcios, Grupo Económico or Accionistas data. Razón social / comercial, economic activity, legal nationality and branch exist only inside the stored SIS9 row, which the screen does not show. The required fields of `Información adicional` (Fecha Expediente, Clase de riesgo Cliente, Rango de ingreso) are empty on all of them.
2. **Address lines are swapped.** `address1` holds Ubicación (`xavecalle`, 3,000 / 3,000), but on this screen `address1` is Barriada and `address2` is Ubicación. Barriada (`cbarriada`) was not loaded; `address2` is empty.
3. **Corregimiento is stored as a code, not as an id.** Of 111,152 addresses with a corregimiento, 110,975 hold the catalog code and only 172 the id the screen and documents read, so the corregimiento does not resolve. In the sample, only 165 of 3,000 have it at all.
4. **Address type «Principal» is not a value of the address-type list** (CORRESP, DOM, LAB, OTRA, RIESG): all 3,000 sampled addresses carry it.
5. **Not loaded although present in the stored SIS9 row:** `title` (`xprefijo`, 599 rows; 2 contacts in the whole environment have a title), the collection address (`xdirecobro`), Email 2 as an additional e-mail, the fax, the situation fields (G4) and the branch (`csucur`).
6. **Not in the stored SIS9 row at all:** `xtelef1` (Teléfono 1), `ccirif_fox` (COBIS; `nationalId` is filled from another source), `descpep`, the role flags other than `bcliente`, and every field of `maentes_ext2`, `trabajo_C`, `independiente_C`, `famPEP_C`, shareholders, consortium and grey list. `occupationId` (350 / 3,000) and `workplace` (1,623 / 3,000) were filled from data outside the stored row.
7. `nationalIdExpiration`, required for persons on screen, is filled in 211 contacts.
8. **SIS9 location codes missing from the SISos catalogs.** Of the 697 sampled SIS9 rows with a province, city and corregimiento, 33 provinces, 168 cities and 532 corregimientos carry codes that do not exist in the SISos catalogs: exactly the rows where the contact does not match SIS9 in the table above. Countries (3,000 / 3,000), nationalities (2,964 / 2,964) and branches (2,997 / 2,997) all exist.

## 21. Load order and rules on the SISos side

1. Catalogs first: add the SIS9 provinces, cities and corregimientos missing from the SISos catalogs (finding 8), and load the translations for the SIS9 lists that have no SISos twin yet (income ranges, FE client type, PEP relation, legal person type).
2. Contacts with the SISos load operation, assigning **`Contact.id = maentes.cci_rif` exactly** (the load method must support explicit identity preservation; a generated replacement id is not acceptable). `migrationCode` may carry the same value as a legacy mirror. Load `Addresses`, `Phones`, `Emails` and `Roles` in the same call when supported. Required by this environment's field rules: `name`, `surname1`, `gender`, `nationality`, `citizenship`, `publicStatus`, `state` and at least one role; `idType`, `nationalId`, one address, `phone` and `email` (all except companies with role GEC); `surname2` (company name), `nif` and `coHqCountry` for companies (except role GEC); `birth` and `nationalIdExpiration` for persons; `cnp` unless the document type is P or SE; `passport` when it is P; `amlRiskId` on creation (except companies with role GEC). A repeated `cnp` is refused on creation.
3. Custom tabs in `jCustomForms` with the format in section 1, keeping the stored SIS9 row beside them.
4. Links last (`holdingId`, shareholders, consortium members, legal representative), resolving SIS9 `cci_rif` directly to the equal SISos `Contact.id`; `migrationCode` must not be used as a substitute key. Every referenced member must already exist or follow the fallback rule in section 24.
5. `jCustomForms` is a single field: when adding the tabs to a migrated contact, send the stored SIS9 row together with the tabs, or the row is lost.

## 22. Assumptions declared in the mission

| # | Topic | Assumed | Confidence |
|---|---|---|---|
| A1 | Scope | This is a mapping: no contact, catalog, tab or form was created or changed. Gaps carry a proposal only | HIGH |
| A2 | Address lines | Follow the contact screen, not the existing migration: `address1` = Barriada, `address2` = Ubicación + Calle + Barrio, type DOM; Dir. de Cobro → second address CORRESP; work location → address LAB | HIGH |
| A3 | Two SIS9 risks | Riesgo (`itiporiesgo`) → `amlRiskId`, as the existing migration did; Riesgo aseguradora → `Información adicional › ClaseRiesgo` | MEDIUM |
| A4 | Legal person type | `TipoPersoJuridica` local → `tipoEmpresa` 2 Local, foreign → 1 Extranjera; `coHqCountry` = country of the head office (591 for local) | MEDIUM |
| A5 | PEP relative | The relative goes in the PEP tab with `isFamily` = 1 (one relative per contact); relatives of companies are gap G7 | MEDIUM |
| A6 | Consortium | Entities with consortium members get role CON; members are referenced by SISos contact id | MEDIUM |
| A7 | Change log | The SIS9 Bitácora is not loaded into the SISos change log; it stays as a SIS9 archive | MEDIUM |
| A8 | Phones and channels | Teléfono 1 → Trabajo, Teléfono 2 and Fax → Otros, extension appended to the number; Email 2 → Adicional; Email flag → EMAIL / EMAILNOT, Apartado Postal flag → LETTER / LETTERNOT | MEDIUM |
| A9 | Codes not seen in the data | Marital status D → 2 Divorciado(a); `istatcli` other than V → `inactive` true | MEDIUM |

## 23. Validación contra contactos reales y estructura vigente de formularios

Validated read-only in **globaluat** on 2026-12-16 using contacts `1024675` (natural, `isPerson = true`) and `2` (juridical, `isPerson = false`). The stored `Contact.jCustomForms` was compared with the current form definitions returned by `GetForms`.

### 23.1 Storage model confirmed

`jCustomForms` is an outer JSON object keyed by tab name. Each tab value is another JSON string containing the form controls. A control may contain:

- `name`: technical field name.
- `type`: `select`, `text`, `date`, `textarea`, `hidden` or `header`.
- `label`: visible label.
- `required`: required flag stored in that form definition.
- `values`: static options when present.
- `userData`: value stored for the contact.

Both contacts contain the same eight tabs and **37 controls**, including the risk header in form 606. The exact current form identifiers and technical names are:

| Tab | Form ID | Current form name | Controls |
|---|---:|---|---:|
| Información adicional | 606 | `FRMDatoContactoPA_1` | 15, including one `header` |
| Información de Compañías | 609 | `FRMContacto_PA_Juridico` | 6 |
| Información PEP | 576 | `FRMContactoPEP` | 6 |
| Lista Gris | 608 | `FRMConcato_PA_ListaGris` | 4 |
| Consorcios | 611 | `FRMContacto_PA_Consorcio` | 2 |
| Grupo Económico | 622 | `FRMContacto_PA_GEC` | 2 |
| Datos Bancarios Institucionales | 644 | `datosbancarios` | 1 |
| Accionistas | 658 | `frmAccionistasContacto` | 1 |

### 23.2 Exact fields of the current forms

#### Form 606 — Información adicional

| Field | Type | Required | Label / purpose |
|---|---|---:|---|
| `multipleNacionalidad` | select | No | ¿Múltiples nacionalidades? |
| `nacionalidadAdicional` | select | No | Nacionalidad 2 |
| `nacionalidadAdicional2` | select | No | Nacionalidad 3 |
| `tipoClienteFE` | select | No | Tipo de cliente (Facturación electrónica) |
| `sucursal` | select | No | Sucursal |
| `licenciaCorredor` | text | No | Licencia de corredor |
| — | header | — | Información de Riesgo |
| `actividadEconomicaName` | hidden | — | Activity description auxiliary value |
| `actividadEconomicaValue` | hidden | — | Activity code auxiliary value |
| `ClaseRiesgo` | select | Sí | Clase de riesgo Cliente |
| `fechaexp` | date | Sí | Fecha Expediente |
| `FechaAct` | date | No | Fecha Ult Act Riesgo |
| `actividadEconomica` | select | No | Actividad Económica |
| `profesion` | select | No | Profesión |
| `IngresoPromMensual` | select | Sí | Rango de ingreso |

The original mapping listed the visible business fields but omitted `actividadEconomicaName`, `actividadEconomicaValue` and the `header` control.

#### Form 609 — Información de Compañías

`razonComercial` (text, optional), `razonSocial` (text, optional), `tipoEmpresa` (select, required), `rutaBanco` (text, optional), `grupoEconomico` (select, optional) and `grupoEconomicoTag` (hidden).

#### Form 576 — Información PEP

`description` (textarea, required), `period` (text, required), `position` (text, required), `isFamily` (select, required), `familyName` (text, optional) and `relation` (select, optional).

#### Form 608 — Lista Gris

`listaGris` (select, optional), `motivoCambio` (textarea, optional), `hiddenCambios` (hidden) and `hiddenIdCambio` (hidden).

#### Form 611 — Consorcios

`actaConsorcial` (text, optional) and `hiddenValida` (hidden JSON list of members, percentages and SIS/COBIS codes).

#### Form 622 — Grupo Económico

`hiddenValidaGEC` (hidden JSON list) and `hiddenCodigoContacto` (hidden contact identifier).

#### Form 644 — Datos Bancarios Institucionales

`swift` (text, optional; label `SWIFT/ABA`).

#### Form 658 — Accionistas

`Accionistas` (hidden JSON list of `{id, porcentaje}`).

### 23.3 Contact natural `1024675`

- `isPerson = true`, `idType = P`, role `PRE`.
- All eight tabs and all expected controls are present.
- `Información adicional` stores `tipoClienteFE`, `sucursal`, activity, profession, risk, expedition date and income range.
- `Información PEP`, company data, grey list, consortium, economic group, bank data and shareholders are structurally present but contain no relevant business data.
- The stored PEP definition has `required = false` for `description`, `period`, `position` and `isFamily`, while the current form definition has those four fields required. This is evidence that `jCustomForms` can preserve an older copy of the form metadata.

### 23.4 Contact juridical `2`

- `isPerson = false`, `idType = NA`, role `RIN`.
- All eight tabs and all expected controls are present.
- `Información adicional` stores `ClaseRiesgo = 2`, `fechaexp` and `IngresoPromMensual = 31`.
- `Información de Compañías` stores `razonComercial`, `razonSocial`, `tipoEmpresa = 1` and `rutaBanco`.
- `Consorcios › hiddenValida` stores two members with percentages `24.5` and `75.5`.
- `Grupo Económico › hiddenValidaGEC` stores one company with percentage `100`.
- `Accionistas` is stored as an empty list (`[]`).
- The stored field names, types and required metadata match the current form definitions in the reviewed tabs.

### 23.5 Stored values versus current static options

The following `userData` values do not match the static options currently present in the form definitions:

| Tab | Field | Natural `1024675` | Juridical `2` | Current static options observed |
|---|---|---:|---:|---|
| Información adicional | `sucursal` | `1` | empty | `CM`, `EPV` |
| Información adicional | `ClaseRiesgo` | `3` | `2` | `a`, `b`, `c`, `d`, `e` |
| Información adicional | `actividadEconomica` | `110` | empty | `a`, `h` |
| Información adicional | `profesion` | `16` | empty | `option-1`, `option-2`, `option-3` |
| Información adicional | `IngresoPromMensual` | `12` | `31` | `a`, `b`, `c`, `d`, `e` |

These differences may be caused by dynamic catalog loading, a test configuration, or contacts saved with an earlier form version. The catalog sources must be checked before using these values for a mass migration.

### 23.6 Native related data observed

The basic `GetContacts` response returned `Addresses`, `Phones`, `Emails` and `Roles` as non-expanded properties. The related tables were checked read-only:

| Relation | Natural `1024675` | Juridical `2` |
|---|---|---|
| `ContactAddress` | 1 row | 1 row |
| `ContactPhone` | 0 rows | 0 rows |
| `ContactEmail` | 0 rows | 0 rows |
| `ContactRole` | `PRE` | `RIN` |

Both contacts have scalar `phone` and `email` values in `Contact`, but no corresponding rows in `ContactPhone` or `ContactEmail`. Their address types are `Please enter new address` and `Por favor ingresar nueva dirección`, not the expected catalog codes (`DOM`, `CORRESP`, `LAB`, `OTRA`, `RIESG`).

### 23.7 Impact on the mapping

1. The mapping must include all eight forms, including form 658 `Accionistas`.
2. Form 606 must include the two hidden activity fields and the risk header.
3. Hidden fields must be classified explicitly as auxiliary storage: `actividadEconomicaName`, `actividadEconomicaValue`, `grupoEconomicoTag`, `hiddenCambios`, `hiddenIdCambio`, `hiddenValida`, `hiddenValidaGEC`, `hiddenCodigoContacto` and `Accionistas`.
4. `jCustomForms` stores both values and a copy of the form definition; that copy can differ from the current `GetForms` configuration.
5. The translations for `ClaseRiesgo`, `IngresoPromMensual`, `actividadEconomica`, `profesion` and `sucursal` require validation against their dynamic catalog sources.
6. Scalar contact fields and related tables must be mapped separately: these two contacts show populated scalar phone/e-mail values but empty `ContactPhone` and `ContactEmail` relations.

### 23.8 JSON examples for each form

The following examples show the **decoded inner JSON array** stored as the value of each `jCustomForms` tab. In the actual `Contact.jCustomForms` column, each array is serialized as a JSON string under its tab name. `values` catalogs are omitted below when they are not needed to understand the storage shape; the current catalog options are described in section 23.5.

#### Información adicional — 606

```json
[
  {"type":"select","required":false,"label":"¿Múltiples nacionalidades?","name":"multipleNacionalidad","userData":["0"]},
  {"type":"select","required":false,"label":"Nacionalidad 2","name":"nacionalidadAdicional"},
  {"type":"select","required":false,"label":"Nacionalidad 3","name":"nacionalidadAdicional2"},
  {"type":"select","required":false,"label":"Tipo de cliente (Facturación electrónica)","name":"tipoClienteFE","userData":["CNF"]},
  {"type":"select","required":false,"label":"Sucursal","name":"sucursal","userData":["1"]},
  {"type":"text","required":false,"label":"Licencia de corredor","name":"licenciaCorredor","userData":[""]},
  {"type":"header","subtype":"h5","label":"Información de Riesgo"},
  {"type":"hidden","name":"actividadEconomicaName","userData":["CULTIVO DE TOMATE"]},
  {"type":"hidden","name":"actividadEconomicaValue","userData":["110"]},
  {"type":"select","required":true,"label":"Clase de riesgo Cliente","name":"ClaseRiesgo","userData":["3"]},
  {"type":"date","required":true,"label":"Fecha Expediente","name":"fechaexp","userData":["2026-12-08"]},
  {"type":"date","required":false,"label":"Fecha Ult Act Riesgo","name":"FechaAct","userData":[""]},
  {"type":"select","required":false,"label":"Actividad Económica","name":"actividadEconomica","userData":["110"]},
  {"type":"select","required":false,"label":"Profesión","name":"profesion","userData":["16"]},
  {"type":"select","required":true,"label":"Rango de ingreso","name":"IngresoPromMensual","userData":["12"]}
]
```

#### Información de Compañías — 609

```json
[
  {"type":"text","required":false,"label":"Razón comercial","name":"razonComercial","userData":["razón comercial"]},
  {"type":"text","required":false,"label":"Razón social","name":"razonSocial","userData":["razón social"]},
  {"type":"select","required":true,"label":"Tipo Compañía","name":"tipoEmpresa","userData":["1"]},
  {"type":"text","required":false,"label":"Ruta de banco","name":"rutaBanco","userData":["444445645"]},
  {"type":"select","required":false,"label":"Grupo Económico","name":"grupoEconomico","userData":[""]},
  {"type":"hidden","name":"grupoEconomicoTag","userData":[""]}
]
```

#### Información PEP — 576

```json
[
  {"type":"textarea","required":true,"label":"Descripción","name":"description","userData":[""]},
  {"type":"text","required":true,"label":"Periodo","name":"period","userData":[""]},
  {"type":"text","required":true,"label":"Cargo","name":"position","userData":[""]},
  {"type":"select","required":true,"label":"¿Es Familiar?","name":"isFamily","userData":[""]},
  {"type":"text","required":false,"label":"Nombre Familiar","name":"familyName"},
  {"type":"select","required":false,"label":"Relación","name":"relation"}
]
```

For natural contact `1024675`, the first four `required` values in the stored JSON were `false`; the example above shows the current definition returned by `GetForms`. This difference is documented in section 23.3.

#### Lista Gris — 608

```json
[
  {"type":"select","required":false,"label":"Agregar a lista gris","name":"listaGris"},
  {"type":"textarea","required":false,"label":"Motivo del cambio","name":"motivoCambio","userData":[""]},
  {"type":"hidden","name":"hiddenCambios","userData":[""]},
  {"type":"hidden","name":"hiddenIdCambio","userData":["0"]}
]
```

#### Consorcios — 611

```json
[
  {"type":"text","required":false,"label":"Acta consorcial","name":"actaConsorcial","userData":[""]},
  {"type":"hidden","name":"hiddenValida","userData":[
    "[{\"NombreConsorciados\":\"GRUPO Q\",\"NombreEmpresa\":\"DESHON\",\"Porcentaje\":24.5,\"CodigoSis\":4,\"CodigoCobis\":4},{\"NombreConsorciados\":\"GRUPO Q\",\"NombreEmpresa\":\"Q AUTOMOVILE\",\"Porcentaje\":75.5,\"CodigoSis\":1,\"CodigoCobis\":1}]"
  ]}
]
```

#### Grupo Económico — 622

```json
[
  {"type":"hidden","name":"hiddenValidaGEC","userData":[
    "[{\"codigoEmpresa\":1,\"nombreEmpresa\":\"EMPRESA DE PRUEBA DOS\",\"porcentaje\":100,\"accionistas\":[]}]"
  ]},
  {"type":"hidden","name":"hiddenCodigoContacto","userData":["24"]}
]
```

#### Datos Bancarios Institucionales — 644

```json
[
  {"type":"text","required":false,"label":"SWIFT/ABA","name":"swift","userData":[""]}
]
```

#### Accionistas — 658

```json
[
  {"type":"hidden","name":"Accionistas","userData":["[]"]}
]
```

The juridical contact stores the non-empty `hiddenValida` and `hiddenValidaGEC` examples above. The natural contact stores the same controls, but those relationship fields are empty. The JSON examples preserve the distinction between a scalar field value and a nested JSON list serialized inside `userData[0]`.

## 24. Mandatory and imperative identity-preservation rule

This rule is **obligatory, imperative and non-negotiable** for the SIS9 → SIS11 migration. A migration that does not comply with it is considered invalid.

### 24.1 SIS9 identity must become the SIS11 Contact identity

For every SIS9 entity:

1. The value of `maentes.cci_rif` (**SIS9 ID**) **MUST be copied exactly, without transformation, to `Contact.id` (SIS11)**.
2. The migration **MUST NOT** allow SISos to replace that identity with an automatically generated contact ID.
3. The migration **MUST NOT** renumber, truncate, reformat or otherwise alter `cci_rif`.
4. `migrationCode` may be populated with the same value for legacy traceability, but it is not the authoritative identity and must not replace `Contact.id` for relationship resolution.
5. The load mechanism used for SIS11 must support explicit identity preservation. If the normal contact API generates a different `id`, the migration must stop or use the approved identity-preserving load mechanism; it must not silently accept the generated ID.

### 24.2 All related data must use the preserved Contact ID

Any related row that references a SIS9 entity **MUST** be updated to reference the SIS11 contact using:

```text
related.ContactId = Contact.id = maentes.cci_rif
```

This applies, at minimum, to:

- `ContactAddress`, `ContactPhone`, `ContactEmail` and `ContactRole`.
- `holdingId` and `legalRepresentativeId`.
- `Accionistas[].id`.
- `Consorcios › hiddenValida[].CodigoSis`.
- `Grupo Económico › hiddenCodigoContacto` and other contact references inside the tab JSON.
- Any policy, relationship, document, comment, branch, income or other table containing a contact foreign key.

The relationship load must resolve by the exact SIS9 key / SIS11 identity. Looking up the contact through `migrationCode` as the primary key is prohibited under this rule.

### 24.3 Mandatory fallback to Contact ID 1

If related information exists for an entity but its referenced SIS9 `cci_rif` cannot be resolved to an existing SIS11 `Contact.id`:

1. **The related row MUST NOT be deleted.**
2. Its contact reference **MUST be updated to `Contact.id = 1`** so the related information remains stored and referentially attached.
3. The original unresolved `cci_rif` **MUST be retained** in the source snapshot, audit record or migration exception log.
4. The exception log **MUST** record the affected table, related-row primary key, original reference, replacement value `1`, timestamp and reason for the fallback.
5. The migration **MUST NOT** discard, overwrite or silently omit the related business data.

`Contact.id = 1` must be verified as the designated fallback contact before the migration begins. If contact 1 is not available or is not approved for this purpose, the migration must stop before processing unresolved relationships.

### 24.4 Acceptance criteria

The migration can be accepted only when all of the following are true:

- Every loaded contact satisfies `Contact.id = maentes.cci_rif`.
- No entity has a different generated SIS11 ID in place of its SIS9 ID.
- Every related reference resolves to the same preserved contact ID or to the documented fallback `1`.
- No related row was deleted because of an unresolved contact.
- Every fallback to `1` is auditable and reversible using the original `cci_rif`.
