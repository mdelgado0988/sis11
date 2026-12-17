# Referencia de mapeo de campos SIS9 → SIS11

**Para:** analista funcional · **Corrida de referencia:** recarga completa del 13/12/2026 sobre `globaluat_dic`
**Fuente:** levantado del código de la migración (procedimientos `mig9.*` y scripts de extracción), no de documentos previos. Donde un documento anterior difiera, vale este.

## Cómo leer este documento

- Cada entidad de SIS11 tiene una sección con su origen en SIS9, una tabla campo por campo y las reglas de carga y rechazo.
- **Campo SIS11:** columna de la tabla, o nombre del campo cuando el valor vive dentro de un formulario (JSON).
- **Origen SIS9:** `tabla.campo` o la expresión que lo calcula. "fijo" indica un valor constante.
- **Bases de SIS9:** `GlobalSIS_AG01` (pólizas, entes, cobranza, reaseguro) y `SisGlobal_AG01` (siniestros y contabilidad).
- **Staging:** todo registro pasa por una tabla `mig9.*` en la base destino, que guarda el estado (`OK`, `ERROR` u otro) y el motivo. Ahí se consulta qué no entró y por qué.
- **"(no verificado en código)":** el dato depende de la configuración de la base y no se pudo afirmar leyendo el código. Los que se comprobaron contra la base están resueltos en la sección siguiente.

## Reglas generales de la migración

| Regla | Detalle |
|---|---|
| Fechas +5 horas | SIS11 guarda en UTC y muestra en UTC−5. Las columnas de fecha y hora llevan +5 horas respecto a SIS9. Se aplica en un paso posterior a la carga, una sola vez por tabla. |
| Fechas dentro de formularios | Solo fecha, formato `yyyy-MM-dd`, sin hora y sin +5 horas. |
| Orden de inserción | Ascendente: lo más antiguo primero en todas las tablas. La numeración empieza en 1, salvo en tablas que conservaban datos de configuración. |
| Usuario de creación | `SUPERVISOR`, salvo comentarios de siniestro (usuario homologado). |
| Identificadores de cruce | Contacto: `migrationCode` = `cci_rif`. Póliza: `mig9.Lote.clave9` = `cproces`. Siniestro: `externalId` = `SIS9-<NSiniestro>`. Contrato de reaseguro: `code` = `SIS9-<ramo>-<contrato>-<serie>`. |
| Marca de póliza migrada | `PolicyTag.tag = 'MG9'`. |
| Homologaciones | Tablas `mig9.Hom*` (producto, cobertura, moneda, forma de pago, periodicidad, rol, canal, estado y causa de siniestro, cuenta contable, contrato). Son editables antes de cargar. |

## Comprobado contra la base después de la carga

Estos puntos quedaron abiertos al leer el código y se verificaron en `globaluat_dic` el 13/12/2026.

| Punto | Resultado |
|---|---|
| `LifePolicy.fiscalNumber` y `LifePolicy.channel` | Las columnas existen. Número fiscal en 740.586 pólizas; canal en 5.240. |
| `PayPlan.allocationDate` | Es fecha y hora, y recibió el +5 horas junto con el resto de `PayPlan`. |
| Enlace `Transfer.processIdAux` con la remesa | No forma parte de la cadena; se ejecutó aparte al final: 1.820.991 cobros enlazados. |
| Configuración de reaseguro por vigencia | Tampoco está en la cadena; se ejecutó aparte: 179 filas para 111 vigencias. |
| Siniestros sin workflow (`Proceso`) | 6 de 51.626. |
| `LossCession.claimOccurrence` | Quedó **sin** +5 horas en los 7.658 registros. Pendiente de corregir. |
| `Proceso` y `ProcesoPaso` | Tienen columnas de fecha y **no** recibieron el +5 horas (no se relacionan por póliza, siniestro ni endoso). Pendiente de decidir. |
| Campos ocultos `hiddenCobtar`, `hiddenUbicacion`, `hiddenAdendos` | Sí se graban. En una muestra de 400 objetos por tipo: `hiddenUbicacion` con valor en 98 a 100 %; `hiddenCobtar` en 88 % de vehículos, 81 % de fianzas, 88 % de ramos técnicos, 4 % de incendio y 2 % de accidentes; `hiddenAdendos` solo existe en ramos técnicos (18 % con valor). |
| `CessionPart`, `PayPlanDetail`, `LossCessionPart`, `InsuredObject`, `Insured` | No tienen columnas de fecha y hora: no requieren ajuste. |

### Tablas que recibieron el +5 horas

| Tabla | Llave | Columnas ajustadas | Filas |
|---|---|---|---:|
| `Anniversary` | lifePolicyId | created, anniversary, executionDate, start | 740.613 |
| `Cession` | lifePolicyId | start, end, edited, activationDate, creationDate | 976.117 |
| `Change` | lifePolicyId | effectiveDate, executionDate, creationDate, newEnd, newStart, oldEnd, oldStart, startDate, rejectedDate | 253.675 |
| `Claim` | lifePolicyId | created, occurrence, firstConsultation, dateOfInjury, deliveryDate, closedDate, notification | 51.626 |
| `ClaimEvent` | claimId | date | 51.626 |
| `ClaimPayment` | lifePolicyId | date, releaseDate | 89.618 |
| `CoCession` | lifePolicyId | created, approvalDate, effectiveFrom, effectiveTo | 23 |
| `LifeCoverage` | lifePolicyId | end, start | 3.447.887 |
| `LifeCoverageClaim` | claimId | created, eventDate y demás fechas del reclamo | 36.852 |
| `LifeCoveragePayout` | lifePolicyId | date | 193.117 |
| `LifePolicy` | id | start, end, activeDate, created, lastUpdate, originalStart y demás fechas de la póliza | 740.613 |
| `PayPlan` | lifePolicyId | payedDate, dueDate, coveredUntil, allocationDate, finalDate, cancellationDate, compensationDate, created, normalDueDate | 5.916.901 |
| `PolicyEvent` | lifePolicyId | date | 994.288 |
| `Salvage` | claimId | start | 10.500 |

Aparte: `Contact` (birth, created, updated) lo ajusta el paso de completar contactos; comentarios, órdenes de compra, remesas y primas en depósito suman las 5 horas al grabar. **Cobranza y contabilidad no llevan +5 horas** (`Transfer`, `Allocation`, `Transaction` y sus líneas quedan con la fecha de SIS9).

## Índice de entidades

| Parte | Entidades |
|---|---|
| **A. Contactos y pólizas** | Contacto, dirección, roles · Póliza, asegurado, cobertura, cuota y su detalle, cesión de reaseguro y participación · Objetos asegurados: vehículo, incendio, personas, beneficiarios, ramos técnicos, fianzas, distribución de reaseguro · Endoso · Número fiscal, canal y valor de nuevo · Tipo de recibo y +5 horas |
| **B. Siniestros** | Siniestro, workflow, bitácora · Cobertura afectada, reservas, pagos y gastos · Recuperaciones · Reaseguro del siniestro · Formularios y objetos afectados por tipo · Comentarios · Catálogo de partes, proveedor, órdenes de compra y su liquidación |
| **C. Cobranza, contabilidad y reaseguro** | Caja, documento de pago, formas de pago, aplicación y enlace con cuotas · Comprobante y línea contable, catálogo de cuentas · Remesas · Primas en depósito · Marcas, modelos y grupos económicos · Contrato de reaseguro, participantes y configuración por vigencia |

---

# Parte A. Contactos, pólizas, objetos asegurados y endosos

Levantado del código de la migración (no de documentos previos). Donde `MAPEO_MIGRACION_SIS9_SIS11.md` o `MAPEO_COMENTARIOS_MIGRACION_20261209.md` difieren, aquí manda el código.

Bases SIS9: `GlobalSIS_AG01` (admon) y `SisGlobal_AG01` (siniestros/conta). Salvo que se indique, las tablas SIS9 son de `GlobalSIS_AG01.dbo`.

### Reglas globales

| Regla | Dónde se aplica en el código |
|---|---|
| **+5 horas (UTC)** en columnas datetime de SIS11 | No se suma al insertar. Se aplica después, una sola vez: contactos en `mig9.sp_CompletarContactos` (`birth`, `created`, `updated`); pólizas y todo lo que cuelga de ellas en `mig9.sp_AjustarHoras` (sección "Correcciones generales"). |
| **Fechas dentro de formularios** (JSON): solo fecha `yyyy-MM-dd` | Objetos asegurados, `jDetail` del endoso, DISTREA, foto `sis9Maentes` de `migrar_contactos_extra.py`. Excepciones encontradas en el código: ver "Puntos no verificados y diferencias". |
| **Orden ascendente** (lo más antiguo primero) | Contactos por `maentes.fingreso` y `cci_rif`; pólizas por inicio de vigencia, tipo (madre, individual, certificado) y `cproces`; objetos por `cproces`; endosos por `cproces` y nº de endoso; DISTREA por `LifePolicy.id`. |
| **Solo inserta** | Lo existente no se modifica. Excepciones: los procesos de completar/corregir (secciones 5 y 6) y el enlace `PayPlan.changeId` de endosos. |
| **Limpieza de textos SIS9** (función `s()`) | Se descartan como vacío: `ND`, `N/D`, `NO DISPONIBLE`, `NO-ESPECIFICADO`, `NINGUNO`, `0`, `-1`, `[NULL]`, cadenas de 6+ nueves o ceros. |
| Usuario de creación | `SUPERVISOR` en todas las entidades. |
| Marca de póliza migrada | `PolicyTag.tag = 'MG9'`. |

Tablas de homologación (`mig9.Hom*`, editables): `HomProducto`, `HomCobertura`, `HomMoneda`, `HomPeriodicidad`, `HomFormaPago`, `HomRol`, `HomRolExtra`, `HomContrato`, `HomWorkflow`, `HomEndoso`, `HomCanal`, y `mig9.Parametro`.

---

## 1. Contactos

### Contacto — dbo.Contact

Origen SIS9: `maentes` (clave `cci_rif`) + `Maentes_ext` (por `cci_rif`) + `mapaises`, `maestados`, `maciudades` (por `cpais`/`cestado`/`cciudad`). Staging `mig9.Contacto` (k9 = `cci_rif`). Procedimiento `mig9.sp_MigrarContactos`.

| Campo SIS11 | Origen SIS9 (tabla.campo o expresión) | Regla / transformación |
|---|---|---|
| migrationCode | maentes.cci_rif | Texto. Llave de cruce SIS9↔SIS11. |
| isPerson | maentes.ipersona | `C` = jurídica (0); cualquier otro valor o vacío = persona (1). |
| name | maentes.xnombre | Persona: primera palabra de `xnombre`; si no hay, `xcliente`; si tampoco, `SIN NOMBRE`. Jurídica: no se envía. |
| middleName | maentes.xnombre | Persona: resto de palabras de `xnombre`. |
| surname1 | maentes.xapellido | Persona: primera palabra. |
| surname2 | maentes.xapellido / Maentes_ext.Razon_social | Persona: resto de `xapellido`. Jurídica: `Razon_social`; si no, `xcliente`; si no, `SIN NOMBRE`. |
| cnp | maentes.cid | Persona con tipo de documento distinto de `P`. |
| passport | maentes.cpasaporte | Persona con `xtipodoc = 'P'`; si está vacío, `cid`. |
| nif | maentes.nruc | Jurídica; si vacío `cid`; si vacío `SIS9_<cci_rif>`. |
| idType | maentes.xtipodoc | Si el código existe en `IdTypeCatalog` se usa tal cual; si no: persona `C`, jurídica `RUC`. |
| birth | maentes.fnacimien | Persona, solo si el año es > 1900; si no hay, `1900-01-01`. +5 h en `sp_CompletarContactos`. |
| gender | maentes.isexo | `M`→`M`, `F`→`F`; otro = vacío. |
| email | maentes.xemail | Se descarta si contiene `sinemail` o es relleno. |
| phone | maentes.xtelefcel | Si vacío, `xtelef1`. |
| created | maentes.fingreso | Si no hay, fecha/hora de proceso. +5 h en `sp_CompletarContactos`. |
| createdBy | fijo | `SUPERVISOR` |
| inactive | maentes.istatcli | `V` (o vacío) = 0 activo; otro = 1. |
| address1 | maentes.xavecalle | Limpieza de relleno. |
| address2 | maentes.xedifqta + xurbsector | Concatenados con espacio. |
| country | maentes.cpais | `mig9.fn_Geo`: por código contra `CountryCatalog`; si no hay código, por nombre (`mapaises.xabreviatura`). |
| state | maentes.cestado | `StateCatalog` del país: por código; si no, por nombre (`maestados.xdescripcion_l`). |
| city | maentes.cciudad | `CityCatalog` de la provincia: por código; si no, por nombre (`maciudades.xdescripcion_l`). |
| addressType | fijo | `Particular 1` si hay `address1`. |
| bmi, height, weight, income | fijo | 0 |
| cif | maentes.ccirif_fox | Código de cliente COBIS (> 0). *Completar contactos.* |
| maritalStatus | maentes.iedocivil | C→1, D→2, M→3, N→4, P→5, S/SO→6, U→7, V→8. *Completar contactos.* |
| nationality, citizenship | maentes.cnacionalidad | Código de país si existe en `CountryCatalog`. *Completar contactos.* |
| occupationId | maentes.cprofesion (o xprofesion) → maprofes.xprofesion | `Occupation` por nombre (sin distinguir mayúsculas ni acentos). *Completar contactos.* |
| amlRiskId | Maentes_ext.itiporiesgo | `AmlRiskCatalog` por primera letra del nombre (A, B, M). *Completar contactos.* |
| publicStatus | maentes.PEP | `SI` / `S` = 1; otro = 0. *Completar contactos.* |
| coLegalRepName | maentes.xreplegal | Solo jurídicas. *Completar contactos.* |
| bank | maentes.cbanco | Solo si el código existe en `Bank`. *Completar contactos.* |
| bankAccount | maentes.xcuentabanc | *Completar contactos.* |
| workplace | maentes.xempresalabora | Si vacío, `Maentes_ext.Empresa`. *Completar contactos.* |
| coWeb | Maentes_ext.sitioweb | *Completar contactos.* |
| holdingId | maentes.cgrupoecono (si no, cempresa) | Contact del ente indicado (distinto del propio). *Completar contactos.* |
| updated | maentes.fultmod | Solo año > 1900; +5 h. *Completar contactos.* |
| jCustomForms.sis9Maentes | maentes (todas las columnas con valor) | Foto de la fila SIS9. Excluye `cpassword`, `xtarjeta`, `itarjeta`, `fvanomtar`, `u_version`. Fechas solo `yyyy-MM-dd`; se omiten 0, -1 y vacíos. *Completar contactos.* |
| jCustomForms.sis9MaentesExt | Maentes_ext (todas las columnas con valor) | Igual que la anterior. *Completar contactos.* |
| receiptTypeCode | fijo | `1` donde esté vacío (`mig9.sp_ReciboPorDefecto`, sección 6). |

Reglas de carga y rechazo
- Universo: todos los entes de `maentes` (opción por defecto) o solo los referenciados por pólizas, siniestros y contratos.
- Si el contacto ya existe en SIS11 se reutiliza y no se modifica (estado `EXISTENTE`). Cruce, en este orden: `migrationCode` = `cci_rif`; `cnp`; `nif`; `passport`. Solo se le agregan roles faltantes.
- Los campos marcados *Completar contactos* (`sql/13_mig9_contactos_extra.sql`, `mig9.sp_CompletarContactos`) solo se aplican a contactos creados por la migración (estado `OK`), nunca reemplazan un valor con vacío, y se graban por rangos ascendentes de `Contact.id`.
- El +5 h de `birth` y `created` se aplica una sola vez por contacto (marca `mig9.Contacto.fAjusteHora`).
- Orden: `maentes.fingreso` ascendente y luego `cci_rif` (sin fecha van primero).
- Error de inserción: el contacto queda `ERROR` con el mensaje y la carga sigue.
- Script alterno `cargar_snapshot_maentes.py` (Registro de Oro): graba también `jCustomForms.sis9Maentes`, pero con todas las columnas, fechas con hora (`yyyy-MM-ddTHH:mm:ss.fff`), `cpassword` en blanco y los metadatos `_origen`, `_fechaFoto`, `_cci_rif`. Aplica a todo Contact con `cci_rif` (por `migrationCode` o `mig9.Contacto`).

### Dirección del contacto — dbo.ContactAddress

Origen SIS9: `maentes` (misma fila del contacto). Una dirección por contacto.

| Campo SIS11 | Origen SIS9 (tabla.campo o expresión) | Regla / transformación |
|---|---|---|
| contactId | — | Contact creado. |
| addressType | fijo | `Principal` |
| country | maentes.cpais | Igual que Contact.country. |
| state | maentes.cestado | Igual que Contact.state. |
| city | maentes.cciudad | Igual que Contact.city. |
| sector | maentes.ccorregi | `SectorCatalog` de la ciudad, por código. |
| address1 | maentes.xavecalle | |
| address2 | maentes.xedifqta + xurbsector | |
| zip, jMap | fijo | NULL |
| legal | fijo | 0 |

Reglas de carga y rechazo
- Se crea solo si se resolvió el país o hay `address1`.
- Solo para contactos nuevos.

### Roles del contacto — dbo.ContactRole

Origen SIS9: marcas (bits) de `maentes`; `adpoliza.ctenedor` para el rol de tenedor.

| Campo SIS11 | Origen SIS9 (tabla.campo o expresión) | Regla / transformación |
|---|---|---|
| contactId | — | Contact creado o reutilizado. |
| role | maentes.b* (marca activa = 1 / S / SI / Y / T) | `mig9.HomRol`: bcliente→PRE, tenedor (ente usado como `adpoliza.ctenedor`)→PRE, bproductor→BRO, bcorredorSeg→BRO, bclinica→PRO, bagenban→BAG, bempleado→EMP, bcajero→CAJ, bmedico→PRO, breasegurador→RIN, bcorredor_rea→REI, bcoasegurador→COI, bajustador→ADJ, btaller→WOR, bprov_adm→PRO, brepuesto→REP, binspector→INS, binvestiga→INV, brecupera→REC, bbeneficiario→POB, bacreedor→CRE, bbanco→BNK, babogado→ABO, bnotaria→NOT, bempresa→HOL, bgrupoeco→GEC, bcobrador→COB. |
| role (adicionales) | maentes.b* en la foto `sis9Maentes` | `mig9.HomRolExtra` (*Completar contactos*): bsupervisor→SUP, bgerente→GER, bfinanciera→RES, bclinica→SAG, bcventa→SER, bnotifica→NTS. |

Reglas de carga y rechazo
- Solo se insertan roles cuyo código existe en `RoleCatalog`; un rol repetido no se duplica.
- Nunca se quitan roles.

### Teléfonos, correos y cuentas del contacto

El código no escribe tablas hijas de teléfonos, correos ni cuentas. Un teléfono y un correo van en `Contact.phone` / `Contact.email`; la cuenta bancaria en `Contact.bank` / `Contact.bankAccount`.

---

## 2. Pólizas

Origen común: una fila de staging `mig9.Lote` por vigencia SIS9 (`adpoliza.cproces`). Procedimiento `mig9.sp_MigrarLote`. Los recibos de la vigencia son `adrecibos` con el mismo `cpoliza`/`fanopol`/`fmespol` y `iestadorec <> 'A'`.

### Póliza (vigencia) — dbo.LifePolicy

Origen SIS9: `adpoliza` (clave `cproces`) + `adrecibos` (recibos no anulados de la vigencia) + `adrecfpago` + `COASEGURO_MAIN`.

| Campo SIS11 | Origen SIS9 (tabla.campo o expresión) | Regla / transformación |
|---|---|---|
| code | adpoliza.cnpoliza | Número de póliza; se repite en cada renovación. |
| extPolicy | adpoliza.cproces | Llave de la vigencia SIS9. |
| extCertificate | adpoliza.cpoliza | |
| policyType | adpoliza.itipopol | I→`I` individual; K→`C` certificado; M y C→`G` madre; otro→`I`. |
| groupPolicyId | adpoliza.cpoliza_mae | Solo certificados: LifePolicy de la póliza madre ya migrada. |
| certificate | adpoliza.ccerti_mae | 0 si vacío. |
| lob | Product.lobCode | Del producto resuelto. |
| productCode | adpoliza.cramo + cplan | 1) `mig9.HomProducto` (ramo, plan); 2) `Product.code = cplan` con `lobCode = cramo`; 3) `Product.code = cramo + cplan`; 4) `Product.code = cplan`. |
| plan | adpoliza.cplan | |
| commercial | Product.name | Nombre del producto resuelto. |
| start | adpoliza.fdesde | +5 h en `sp_AjustarHoras`. |
| end | adpoliza.fhasta | +5 h en `sp_AjustarHoras`. |
| activeDate | adpoliza.fdesde | |
| entityState / active | adpoliza.istatpol + fhasta | `ACTIVE` / 1 si `istatpol = 'V'` y `fhasta` ≥ fecha de corte (última emisión de `adrecibos`); si no `INACTIVE` / 0. |
| alias | adpoliza.xcuentabanc | Código COBIS; limpieza de relleno. |
| description | adpoliza.xobserva | Limpieza de relleno. |
| holderId | adpoliza.ctenedor | Si no hay tenedor (> 0), `casegurado`. Contact por `mig9.Contacto`. |
| payerId | adpoliza.ctenedor / casegurado | Mismo ente que el tomador. |
| sellerId | adpoliza.ccorredorSeg | Si > 0. |
| jComParticipants | adpoliza.ccorredorSeg | `[{contactId, role:"EJEC"}]` si hay vendedor. |
| insuredSum | adpoliza.msuma | Si es 0/vacío: suma de `msumaaseg` de coberturas que suman (`isuma = 'S'`). |
| currency | adpoliza.cmoneda | `mig9.HomMoneda`: `B/`→USD, `$`→USD, `€`→EUR. |
| anualPremium, coverages | Σ adpolcob.mprimabruta | Suma de primas de las coberturas migradas. |
| anualTotal | Σ adrecibos.mmontorec | 2 decimales. |
| discounts | Σ adrecibos.motrosdes | |
| surcharges | Σ adrecibos.motrosrec | |
| fee | Σ adrecibos.mgastos + motrosgas | |
| tax | Σ adrecibos.mimpuesto | |
| commissions | Σ adrecibos.mcomision | |
| comPercentage | adpoliza.pcomision | |
| installment | adrecfpago.mcuota | Importe de la primera cuota; 0 si no hay cuotas. |
| paymentMethod | adpoliza.cforcob | `mig9.HomFormaPago` (7 FAC, 8 CPR, 9 VGB, 10 OVI, 11 DSC, 12 `1`, 13 ACH, 14 FIN, 15 PRO, 16 TF, 17 CH, 18 PBC, 19 CPC, 20 PMR, 21 DEP, 22 PBN, 23 CPB, 24 TCD, -1 OT). Sin homologación: parámetro `paymentMethod.default` = `OT`. |
| periodicity | adpoliza.ifrecuencia | `mig9.HomPeriodicidad`: A→y, C→y, M→m, S→s, T→q, B→b. Sin homologación: `y`. |
| created | MIN(adrecibos.femision) | Si no hay recibos, `adpoliza.fingreso`. |
| duration / durationMonths | adpoliza.fdesde, fhasta | Meses entre inicio y fin: años enteros / meses restantes. |
| durationDays | fijo | 0 |
| coinsurance | COASEGURO_MAIN.itipocoaseguro | 0 sin coaseguro; 1 si la compañía (ente 1024111) es líder (tipo 0); 2 en otro caso. |
| branchCode | adpoliza.csucur | Solo si existe en `Branch`. |
| comContractId | mig9.Parametro `comContract.code` | Solo si hay comisión y el parámetro está definido (por defecto vacío). |
| originalPolicyId | adpoliza.cpoliza + fdesde | Vigencia anterior del mismo `cpoliza` ya migrada (renovación). `mig9.sp_EnlazarRenovaciones` completa las que quedaron sin enlazar. |
| processId | — | Proceso de workflow creado (ver "Workflow"). |
| lastUpdate, billingStatusDate | fijo | Fecha/hora de proceso. |
| billingStatus, option, version | fijo | 1 |
| plannedPremium, grossValue, indexation, paidUp, fronting, restricted, customPayPlan | fijo | 0 |
| group, groupCoverageType, codeSuffix | fijo | NULL |
| fiscalNumber | adrecibos.crecibo | Ver sección 5 (completar pólizas). |
| channel | ofpolizas.cventa | Ver sección 5 (completar pólizas). |
| receiptTypeCode | fijo | `1` donde esté vacío (sección 6). |

Reglas de carga y rechazo
- Universo histórico: `adpoliza.istatpol IN ('V','R','C')` con `cnpoliza` no vacío; cada vigencia es una LifePolicy. Quedan fuera anuladas desde la emisión (A, N, Q, X). Un `cproces` repetido en dos pólizas queda en la de menor `cpoliza`.
- Universo de la primera migración (modo por defecto): vigentes (`istatpol = 'V'`, `fhasta` ≥ corte) más las pólizas de siniestros abiertos (StatSin 1, 2, 6); una sola vigencia por `cpoliza`.
- Duplicado (no se toca, estado `YA_EXISTE`): póliza nativa con el mismo `code` y la misma fecha de inicio, o con `extPolicy` = `cproces` y el mismo producto.
- Rechazos (estado `ERROR` con el motivo): plan sin producto SIS11; moneda sin homologar; cobertura que no existe en la configuración del producto; ente sin Contact; contrato de reaseguro sin Contract; workflow inexistente; póliza madre no migrada (certificados); `ComContract` parametrizado inexistente.
- Cuadre obligatorio contra SIS9 (si falla, se rechaza la póliza completa): prima de coberturas (± 0,01), total de cuotas (± 0,01), detalle de cada cuota (± 0,01), prima de reaseguro (± 0,05).
- Avisos que no rechazan: prima de coberturas distinta a la de recibos; cuotas distintas al total de recibos.
- Orden: inicio de vigencia ascendente; dentro, madre (1), individual (2), certificado (3) y `cproces`. Todas las vigencias de un mismo `cpoliza` van en la misma sesión.

### Asegurado de la póliza — dbo.Insured

Origen SIS9: `adpoliza.casegurado`.

| Campo SIS11 | Origen SIS9 (tabla.campo o expresión) | Regla / transformación |
|---|---|---|
| contactId | adpoliza.casegurado | Contact del ente; si no resuelve, el tomador. |
| lifePolicyId | — | Póliza creada. |
| name | Contact (SIS11) | name + middleName + surname1 + surname2. |
| relationship, role | fijo | 0 |

### Roles de la póliza (resumen)

| Rol | Dónde queda en SIS11 | Origen SIS9 |
|---|---|---|
| Tomador | LifePolicy.holderId | adpoliza.ctenedor; si no hay, casegurado |
| Pagador | LifePolicy.payerId y PayPlan.payerId | Igual al tomador |
| Asegurado | Insured.contactId | adpoliza.casegurado |
| Vendedor / corredor | LifePolicy.sellerId y jComParticipants (rol `EJEC`) | adpoliza.ccorredorSeg |
| Coaseguradores | CoCession.contactId | COASEGURO_MAIN.ccoasegurador |
| Reaseguradores y corredores de reaseguro | CessionPart.contactId / brokerId | rea_ace.caceptante / ccorredor |

### Cobertura — dbo.LifeCoverage

Origen SIS9: `adpolcob` (por `crecibo` de los recibos de la vigencia, `istattar IN ('V','N')`) + `macoberturas` (nombre, por `cramo` + `ccobertura`). Una fila por código de cobertura.

| Campo SIS11 | Origen SIS9 (tabla.campo o expresión) | Regla / transformación |
|---|---|---|
| code | adpolcob.ccober | `mig9.HomCobertura` (producto, cobertura) si hay excepción; si no, el mismo código. Debe existir en `Product.configJson.Coverages`. |
| name, description, commercialName | macoberturas.xdescripcion_l | Si no hay, `Cobertura <código>`. |
| limit, startLimit, baseLimit | adpolcob.msumaaseg | Del recibo más reciente (versión vigente `V`; si no hay, la última). |
| deductible | adpolcob.mdeduci | Del recibo más reciente; 0 si vacío. |
| basePremium, startBasePremium | Σ adpolcob.mprimabruta | Suma de todos los recibos de la vigencia (emisión + endosos). |
| basic | adpolcob.bprincipal | 1 / 0. |
| start | MIN(adpolcob.fdesde) | Si no hay, `adpoliza.fdesde`. |
| end | MAX(adpolcob.fhasta) | Si no hay, `adpoliza.fhasta`. |
| number | orden | Consecutivo según `adpolcob.qordenimp` y `crecibo`. |
| jPremiumDetail | adpolcob.pprima | `[{"name":"Tasa","value":<tasa>,"code":"TASA","currency":<moneda>}]`. |
| lob | Product.lobCode | |
| appliesTo | fijo | `INS` |
| hasMaturity | fijo | 1 |
| periodicity, loading, extraPremium, internalPremium, loadingInsuredSum, internalBonus, ignoreIndexation, isInternal, manualPremium, manualLimit, reStatus, ofnCode, ofnGroup | fijo | 0 |

Reglas de carga y rechazo
- Si la vigencia tiene coberturas vigentes (`V`), solo se llevan esas; si todas están en `N` (cancelada o vencida), se llevan todas con su última versión.
- Cobertura que no existe en el producto: se rechaza la póliza completa con la lista de coberturas.
- Proceso de respaldo `mig9.sp_CompletarCoberturas` (`sql/07_mig9_completar_coberturas.sql`, staging `mig9.LoteCob`): para pólizas ya grabadas que quedaron sin ninguna cobertura, inserta LifeCoverage, Cession y CessionPart con el mismo mapeo de esta sección y un PolicyEvent `Migración`. Si la póliza ya tiene alguna cobertura no se toca (`YA_TIENE`); si SIS9 tampoco tiene coberturas queda `ERROR`.

### Cuota — dbo.PayPlan

Origen SIS9: `adrecfpago` (por `crecibo`, agrupado por `crecibo` + `ccuota`) de los recibos de la vigencia.

| Campo SIS11 | Origen SIS9 (tabla.campo o expresión) | Regla / transformación |
|---|---|---|
| lifePolicyId | — | Póliza creada. |
| concept | fijo | `Prima` |
| expected, minimum | Σ adrecfpago.mcuota | 2 decimales. |
| payed | Σ adrecfpago.mpagado | 2 decimales. |
| payedDate | MAX(adrecfpago.fpago) | Solo de filas con pago distinto de 0. |
| dueDate, normalDueDate | MIN(adrecfpago.fvencimiento) | Si no hay: fecha de pago; si no, inicio de vigencia. |
| coveredUntil | adpoliza.fhasta | |
| numberInYear | orden | Consecutivo por vencimiento, `crecibo`, `ccuota` (sobre todos los recibos de la vigencia). |
| currency | adpoliza.cmoneda | `mig9.HomMoneda`. |
| payerId | adpoliza.ctenedor / casegurado | Pagador de la póliza. |
| created | fijo | Fecha/hora de proceso. |
| contractYear | fijo | 1 |
| final, custom, penaltyInterest | fijo | 0 |
| changeId | adendoso (recibo del endoso) | Se enlaza al migrar el endoso (sección 4). |

### Detalle de cuota — dbo.PayPlanDetail

Origen SIS9: `adrecfpago` + `adrecibos` (proporciones del recibo).

| Campo SIS11 | Origen SIS9 (tabla.campo o expresión) | Regla / transformación |
|---|---|---|
| payPlanId | — | Cuota creada. |
| concept | fijo | `Detalle de cuota #<número>` |
| detail = `Prima` (order 1) | cuota − impuestos − gastos − interés | Siempre se crea. |
| detail = `Gastos` (order 2) | cuota × (adrecibos.mgastos + motrosgas) / adrecibos.mmontorec | Solo si ≠ 0. |
| detail = `Interes` (order 3) | Σ adrecfpago.minteres | Solo si ≠ 0. |
| detail = `Impuestos` (order 4) | cuota × adrecibos.mimpuesto / adrecibos.mmontorec | Solo si ≠ 0. |
| amount | — | Importe del concepto, 2 decimales. |
| paid | Σ adrecfpago.mpagado | El pago se aplica en orden: Prima, Gastos, Interés, Impuestos. |

Reglas de carga y rechazo
- La suma del detalle debe igualar el mínimo de la cuota (± 0,01); si no, se rechaza la póliza.

### Marca de migración — dbo.PolicyTag

| Campo SIS11 | Origen SIS9 (tabla.campo o expresión) | Regla / transformación |
|---|---|---|
| lifePolicyId | — | Póliza creada. |
| tag | fijo | `MG9` |

### Cesión de reaseguro — dbo.Cession

Origen SIS9: `rea_ces` (por `cproces` de la vigencia, `bconfirmado = 1` o vacío) agrupado por contrato (`cramorea`, `ccontrea`, `cserie_rea`) y línea (`itipocont`); `maplancob` (qué coberturas van a cada contrato). Una fila por contrato × línea × cobertura.

| Campo SIS11 | Origen SIS9 (tabla.campo o expresión) | Regla / transformación |
|---|---|---|
| contractId | rea_ces.cramorea, ccontrea, cserie_rea | Contract creado por la migración (`SIS9-<ramo>-<contrato>-<serie>`, `mig9.Contrato`). |
| lineId | rea_ces.itipocont | RET y CP → `Cuota Parte` (RET = parte cedente, CP = parte reasegurador); FAC → `FAC`; excedentes → su código SIS9. XL, NP y CAT no generan cesión. |
| coverageId / coverageCode | — | LifeCoverage de la póliza. |
| cover | macoberturas.xdescripcion_l | Nombre de la cobertura. |
| sumInsured, sumInsuredComputed | adpolcob.msumaaseg | Límite de la cobertura. |
| premiumCedant | Σ rea_ces.mprimacon (RET) | Repartido por cobertura según prima. |
| premiumRe | Σ rea_ces.mprimacon (línea) | Repartido por cobertura según prima. |
| premium | premiumCedant + premiumRe | |
| sumInsuredCedant | rea_ces.msacon (RET, último movimiento) | Repartido por cobertura según suma asegurada (coberturas que suman). |
| sumInsuredRe | rea_ces.msacon (línea, último movimiento) | Igual. |
| proportionCed / proportionRe | sumInsuredCedant / sumInsured; sumInsuredRe / sumInsured | 0 si la suma es 0. |
| comissionCedant | Σ rea_ces.mcomision | Repartido por prima. |
| tax | Σ rea_ces.mimpuesto | Repartido por prima. |
| start / end | adpolcob.fdesde / fhasta | Vigencia de la cobertura. |
| LoB, product, policyCode | Product.lobCode, Product.name, adpoliza.cnpoliza | |
| holderName, contactId | Contact del tomador | |
| currency | adpoliza.cmoneda | `mig9.HomMoneda`. |
| premiumType | fijo | `NEW` |
| err, distributionMode, coCommission, coPercentage, coPremium, coSumInsured, np, overwritten, reserve, loading, loadingCedant, loadingRe, fee, nonTechnicalPremium, credit | fijo | 0 |

Reglas de carga y rechazo
- El reparto por cobertura usa las coberturas que `maplancob` asigna al contrato; si ninguna, todas. Redondeo a 2 decimales con el residuo en la de mayor peso.
- Líneas con prima y suma en 0 no se crean.
- La suma de `premiumCedant + premiumRe` debe cuadrar con `rea_ces.mprimacon` de las líneas proporcionales (± 0,05).
- Contrato sin Contract SIS11: se rechaza la póliza.

### Participación del reasegurador — dbo.CessionPart

Origen SIS9: `rea_ace` (por `cproces`, contrato y línea; excluye RET, XL, NP, CAT), agrupado por aceptante y corredor.

| Campo SIS11 | Origen SIS9 (tabla.campo o expresión) | Regla / transformación |
|---|---|---|
| cessionId | — | Cesión creada. |
| contactId | rea_ace.caceptante | Contact del reasegurador. |
| brokerId | rea_ace.ccorredor | Si > 0. |
| lineId | rea_ace.itipocont | Misma línea de la cesión. |
| split | MAX(rea_ace.ppart) | |
| premium | Cession.premiumRe | Repartida según `rea_ace.mprimacedida`. |
| sumInsured | Cession.sumInsuredRe | Repartida según `rea_ace.mprimacedida`. |
| commission | Cession.comissionCedant | Repartida según `rea_ace.mprimacedida`. |
| tax | Cession.tax | Repartida según `rea_ace.mprimacedida`. |
| name | Contact (SIS11) | name + surname1 + surname2. |
| currency | adpoliza.cmoneda | `mig9.HomMoneda`. |
| reserve, fee | fijo | 0 |

### Otras tablas que escribe la carga de pólizas

| Tabla SIS11 | Origen SIS9 | Regla |
|---|---|---|
| dbo.CoCession | COASEGURO_MAIN (por `cproces`, excluye la propia compañía) | sumInsured=`msumaTotal`, premium=`mprimaTotal`, sumInsuredCeded=`msumaCedida`, premiumCeded=`mprimaCedida`, commission=`mcomision`, percentage=`pcedido`, leader = 1 si `itipocoaseguro = 0`; resto 0. |
| dbo.Commission | adrecibos.mcomision repartida por cobertura; vendedor `ccorredorSeg` | Solo si hay `ComContract` parametrizado (por defecto no). |
| dbo.Proceso / ProcesoPaso (workflow) | `mig9.HomWorkflow` por ramo: 1→WFEmisionIncendioV5; 81–84→WFEmisionFianzasV1; resto→WFEmisionRamosTecnicos | Estado `Activa`; finalizado si la póliza no está ACTIVE. Fecha = `created` de la póliza. |
| dbo.PolicyEvent | fijo | `Creación`, tipo `FILE`, descripción `Migración SIS9 adpoliza.cproces=<cproces> (<istatpol>)`. |
| dbo.Anniversary | adpoliza | anniversary=`fhasta`, start=`fdesde`, premium=total de recibos, contractYear 1, periodicity `y`. |

---

## 3. Objetos asegurados — dbo.InsuredObject

Estructura común: `objectDefinitionId` (por código de `ObjectDefinition`), `lifePolicyId` (póliza migrada por `cproces`), `jValues` = copia del formulario vigente de SIS11 con el valor de cada campo en `userData`.

Reglas de carga y rechazo comunes
- Solo pólizas migradas (`mig9.Lote` OK / YA_EXISTE). Si la póliza ya tiene un objeto de esa definición no se toca (`YA_EXISTE`).
- Rechazos: póliza no migrada; `ObjectDefinition` inexistente; `jValues` inválido. Autos además: `LifePolicy.code` distinto al de SIS9 o ramo distinto de 6.
- Un objeto por vigencia y definición. Orden ascendente por `cproces`.
- Los códigos de select solo se informan si existen en el catálogo SIS11; si no, quedan vacíos (o el valor por defecto indicado).

### Campos comunes a todos los formularios

Origen SIS9: `cobtar` (por `cproces`, última versión de cada cobertura: mayor `cendoso`), `adpoliza`, `maentes` del asegurado.

| Campo SIS11 | Origen SIS9 (tabla.campo o expresión) | Regla / transformación |
|---|---|---|
| hiddenCobtar | cobtar | Lista `[{coverageCode, coverageName, <campos>}]`. Los campos salen de la tabla de configuración del ramo, filtrada por producto y cobertura: 1 `cfgCobtarIncendio`, 6 `cfgCobtarAuto`, 20 `cfgCobtarVidaColectivo`, 31 `cfgCobtarVida`, 71 `cfgCobtarVidaIndividual`, 52 `cfgCobtarRiesgosVarios`, 96 `cfgCobtarRamoTecnico`, 81–84 `cfgCobtar`. Se toman todas las vigencias (sin corte de año). |
| hiddenCobtar · Limite | cobtar.inCGRUPO1 (si es select) / cobtar.msumaaseg (si es número) | -1 = no aplica. |
| hiddenCobtar · Opcion; Suma (select) | cobtar.inCGRUPO | |
| hiddenCobtar · Suma / SA (número) | cobtar.msumaaseg | No autos: si vacío, `cobtar.inSA`. |
| hiddenCobtar · Prima | cobtar.mprima | |
| hiddenCobtar · Deducible | cobtar.mdeducible | No autos: si es select, `cobtar.inCGRUPO`. |
| hiddenCobtar · Tasa / Porcentaje | cobtar.pprima | Solo no autos. |
| hiddenCobtar · F. Inicial / F. Final / Duración días | adpolcob.fdesde / fhasta (si no, adpoliza) | `yyyy-MM-dd`; duración = días entre ambas. Solo no autos. |
| hiddenCobtar · Pasajeros | vhcerti.qpuestos | Solo autos. En los demás ramos queda vacío. |
| hiddenUbicacion | adpoliza.cpais, cestado, cciudad; maentes.ccorregi, xavecalle, xedifqta, xurbsector (del asegurado) | `{pais, provincia, ciudad, corregimiento: {codigo, descripcion}, direccion}`. Si la póliza no tiene provincia o ciudad se usa la ubicación del asegurado. Descripciones de `CountryCatalog` / `StateCatalog` / `CityCatalog` / `SectorCatalog`. Sin país: vacío. |

### Vehículo — dbo.InsuredObject (ObjectDefinition DTAUT)

Origen SIS9: `vhcerti` (por `cpoliza` + `fanopol` + `fmespol` de la vigencia; un vehículo por vigencia) + `adpoliza`. Pólizas de ramo 6.

| Campo SIS11 | Origen SIS9 (tabla.campo o expresión) | Regla / transformación |
|---|---|---|
| txtCertificado | vhcerti.ccerti | `0` si vacío. |
| cmbMarca | vhcerti.cmarca | Mismo código; aviso si no está en `tbMarcas`. |
| cmbModelo | vhcerti.cmodelo | Mismo código; aviso si no está en `tbModelos`. |
| cmbtipo | vhcerti.ctipo | Si no está en `tblTipoPorRamo`: `0` (sin asignar). |
| cmbUsoAuto | vhcerti.cagrupa | Si no está en `tblUsoPorRamo`: vacío. |
| txtAnioAuto | vhcerti.cano | Aviso si no es numérico o < 1900. |
| tbplaca | vhcerti.xplaca | Aviso si vacía o > 15 caracteres. |
| tbVIN | vhcerti.xvin | Aviso si > 17 caracteres. |
| cmbNoTieneVIN | vhcerti.xvin | `No` si hay VIN; `Si` si no. |
| tbseriechasis | vhcerti.xsercar | Máx. 40. |
| tbseriemotor | vhcerti.xsermot | Máx. 40. |
| txtColorAuto | vhcerti.xcolor | |
| txtPuertasAuto | vhcerti.qpuertas | Entero; 0 si vacío. |
| txtPuestosAuto | vhcerti.qpuestos | Entero; 0 si vacío. |
| cmbCilindrosAuto | vhcerti.qcilindros | 1–12 → dos dígitos (`04`); otro → `0`. |
| cmbCombustibleAuto | vhcerti.itipocomb (si no, xtipocomb) | 1→G, 2→D, 3→O, 4→H, 5→E; por texto: GASOLINA G, DIESEL D, HIBRIDO H, ELECTRICO E, OTROS O; sin dato `0`. |
| txtTransmision | vhcerti.itipotrans (si no, xtipotrans) | 1→A, 2→SA, 3→M, 4→O; por texto: AUTOMATICO A, SEMI AUTOMATICO SA, MANUAL M, OTROS O; sin dato `0`. |
| txtSA | vhcerti.mvalor | Sin ceros decimales sobrantes; vacío si 0. |
| txtValorNuevo | vhcerti.mvalor_n | Vacío si 0. También lo completa la sección 5 en objetos ya migrados. |
| tbnumprestamo | vhcerti.xnprestamo | Máx. 20. |
| tbextras | vhcerti.xobserva | Máx. 1000. |
| txtValorCalculado, cmbRenovacion, txtMotivoRenovacion | fijo | Vacío (sin dato en SIS9). |
| hiddenCobtar, hiddenUbicacion | Ver campos comunes | |

Reglas de carga y rechazo
- Si el formulario DTAUT tiene un campo que el mapeo no contempla, la extracción se detiene.
- Los avisos de calidad (marca, modelo, placa, VIN, año) no rechazan; quedan en `mig9.Vehiculo.avisos`.

### Incendio — dbo.InsuredObject (DT_INCENDIO_V3 / DTINCENDIO_SUMA)

Origen SIS9: `nbcerti` (por `cpoliza` + `fanopol` + `fmespol`) + `matipos`, `mactividad`, `matipcon`, `mabarriada`, `maedificios`. Ramo 1. Producto `1_17` usa `DTINCENDIO_SUMA`; el resto `DT_INCENDIO_V3`.

| Campo SIS11 | Origen SIS9 (tabla.campo o expresión) | Regla / transformación |
|---|---|---|
| cmbTipoObjeto | nbcerti.ctipo → matipos.xtipo | `TablaTipoObjeto` por descripción; sin cruce `NO_ESPECIFICADO`. |
| cmbCategoriaActividad | nbcerti.cactividad → mactividad.xactividad | `TablaCategoriaActividad` por descripción; sin cruce `No-Especificado`. |
| cmbUsoBien | nbcerti.criesgo | Si existe en `TablaUsoBien`; si no `0`. |
| cmbTipoMaterial | nbcerti.ctipofac → matipcon.xcontruc | `TablaTipoMaterial` por descripción; sin cruce `NO_ESPECIFICADO`. |
| txtSA | nbcerti.mvalor | Número sin ceros sobrantes. |
| txtSADisplay | nbcerti.mvalor | Formato `1,234.56`. |
| txtFinca | nbcerti.finca | |
| txtRollo | nbcerti.rollo | |
| txtDoc | nbcerti.documento | |
| txtNoPrestamo | nbcerti.xnprestamo | |
| txtNoGarantia | nbcerti.xngarantia | |
| tipoOperacion | nbcerti.xnoperacion | |
| txtArea | nbcerti.xobsimp | Solo si es número > 0. |
| txtCantidadPisos | nbcerti.xpisos | Entero > 0. |
| Descripcion | nbcerti.descripcion | |
| cmbPais | nbcerti.cpais | Si existe en `CountryCatalog`. |
| cmbProvincia | nbcerti.cestado | Solo país 591 y si existe en `StateCatalog`. |
| cmbMunicipio | nbcerti.cciudad | Si existe en `CityCatalog` de la provincia. |
| cmbSector | nbcerti.ccorregi | Si existe en `SectorCatalog` de la ciudad. |
| cmbZonaCresta | nbcerti.czonsism | Si existe en `ZonaCresta`; si no, `StateCatalog.riskZone` de la provincia. |
| cmbEdificios / txtEdificios | nbcerti.cedificio → maedificios | Código si existe en la tabla `Edificios` y su descripción. Sin código: texto libre `nbcerti.edificio` y cmb `0`. |
| cmbBarriadas / txtBarriadas | nbcerti.cbarriada → mabarriada.xdescripcion_l | Se casa por corregimiento + nombre con la tabla `Barriadas`; sin cruce: código `0` y el nombre SIS9. Solo si no hay edificio (el edificio gana). |
| manzana | nbcerti.czoninun | Vacío si 0 / -1. |
| aptoocasa | nbcerti.edificio_no | |
| calleoavenida | nbcerti.calle_avenida | |
| direccionexacta | nbcerti.xdirecob | |
| cmbRenovacion | fijo | `Sin Accion` |
| txtMotivoRenovacion | fijo | Vacío |
| hiddenCobtar, hiddenUbicacion | Ver campos comunes | Solo si el formulario los tiene. |

Reglas de carga y rechazo
- Si la vigencia tiene más de un certificado `nbcerti`, se toma el vigente de mayor valor.
- Las localidades adicionales (`nbmulloc`) no se migran.
- Los textos se recortan al largo máximo del formulario.

### Personas (vida, colectivo, accidentes) — dbo.InsuredObject (DT_ACCIDENTES_V1)

Origen SIS9: `cvcerti` (por `cproces`) + `adpoliza`. Ramos 20, 31 y 71.

| Campo SIS11 | Origen SIS9 (tabla.campo o expresión) | Regla / transformación |
|---|---|---|
| txtEdadSuscripcion | cvcerti.qedad | Si ≤ 0, `qedadact`. |
| txtSumaAsegurada | cvcerti.sumaasegurada | Si vacío, `adpoliza.msuma`. Formato `12,345.00`. |
| txtSumaExcedente | cvcerti.sumaexcedente | Solo > 0. |
| txtAltura | cvcerti.altura | Solo > 0. |
| txtPeso | cvcerti.peso | Solo > 0. |
| cmbOcupacion | cvcerti.cactividad | Si existe en la tabla `actividad`. |
| CodigoCategoriaActividad | tabla `actividad` (SIS11) | Categoría de la ocupación. |
| cmbMonedaSalario | cvcerti.cmonedaSalario | `B/`, `B/.`, PAB → PAB; `US$`, `$`, USD → USD; sin salario `option-1`. |
| txtSalario | cvcerti.salario | Solo > 0. |
| txtNoPrestamo | adpoliza.xnprestamo | Solo numérico ≠ 0; si no, `cvcerti.xnprestamo`. |
| cmbTipoPrestamo | cvcerti.tipoprestamo | Si existe en `tbTipoPrestamo`. |
| txtPolizaCobis | cvcerti.NoCobis | Solo > 0. |
| txtObservaciones | cvcerti.xobserva | Máx. 500; se descarta relleno. |
| txtValorFinal | cvcerti.cv_valorfinal | Solo > 0. |
| txtMontoMensual | cvcerti.cv_montomensual | Solo > 0. |
| txtValorActual | cvcerti.cv_valoractual | Solo > 0. |
| txtTasaInteres | cvcerti.cv_tasainteres | Hasta 4 decimales. |
| txtValorFaltante | cvcerti.cv_valorfaltante | Solo > 0. |
| cmbRenovacion | fijo | `Sin Accion` |
| chkProfesionAltoRiesgo, cmbProducto, txtMotivoRenovacion, hiddenFormStyle | fijo | Vacío (sin fuente en SIS9). |
| hiddenCobtar, hiddenUbicacion | Ver campos comunes | |

### Beneficiarios de vida — dbo.InsuredObject (BENEFICIARIOS_VIDA)

Origen SIS9: `cvcertibenef` (por `cpoliza` + `fanopol` + `fmespol`, `iestado = 'V'`, `cdepend` = asegurado de `cvcerti`). Objeto aparte, solo si hay beneficiarios válidos.

| Campo SIS11 | Origen SIS9 (tabla.campo o expresión) | Regla / transformación |
|---|---|---|
| hiddenBeneficiarios · porcentaje | cvcertibenef.pbeneficio | 2 decimales. |
| hiddenBeneficiarios · nombreCompleto | cvcertibenef.xBeneficiario + xBeneficio | Máx. 150. |
| hiddenBeneficiarios · parentescoId | cvcertibenef.iparentesco | 1→71, 2→62, 3→70, 4→70, 7→82, 8→66, 9→69, 10→76, 11→81, 12→75, 13→62, 14→62, 99→61; otro → 75 (Beneficiario). |
| hiddenBeneficiarios · parentesco | RelationshipCatalog.name (SIS11) | Nombre del parentesco homologado. |
| hiddenBeneficiarios · identificacion | cvcertibenef.cidBenef | Máx. 50. |
| hiddenBeneficiarios · id | cvcertibenef.cbenef | Contact del ente si está migrado; si no, vacío. |
| hiddenBeneficiarios · fechaRegistro | cvcertibenef.fingreso | El código lo graba como `yyyy-MM-dd HH:mm:ss` (con hora). |
| hiddenFormStyle | fijo | Vacío |

Reglas de carga y rechazo
- Se descartan beneficiarios con porcentaje ≤ 0 o > 100, o sin nombre.
- Si la suma de porcentajes supera 100 no se crea el objeto.

### Ramos técnicos y riesgos varios — dbo.InsuredObject (DT_RAMO_TECNICO)

Origen SIS9: `rgcerti` (por `cproces`, primer certificado), `rgcert_datos_adicional` (por `cproces`, maquinaria), `rgcert_datos_endoso` + `conf_datos_endoso` (adendos). Ramos 52 y 96.

| Campo SIS11 | Origen SIS9 (tabla.campo o expresión) | Regla / transformación |
|---|---|---|
| cmbActividadEconomica | rgcerti.cactividad | Si existe en `actividad` (producto CAR: solo categoría 3). |
| txtCodigoProyecto | rgcerti.xproyecto | Máx. 100. |
| txtPeriodoPrueba | rgcerti.xper_prue | |
| txtPeriodoMantenimiento | rgcerti.xper_mant | |
| txtSA | rgcerti.mvalor | Si ≤ 0, `adpoliza.msuma`. Formato `1,234.56`. |
| cmbUsoBien | rgcerti.xusobien | Si existe en `TablaUsoBien`. |
| cmbPais | rgcerti.cpais | Si existe en `CountryCatalog`; sin país y con provincia de Panamá → 591. |
| cmbProvincia | rgcerti.cestado | Si existe en `StateCatalog` del país. |
| cmbZonaCresta | rgcerti.czonsism | Si existe en `ZonaCresta`; si no, `StateCatalog.riskZone` de la provincia. |
| ckOrdenProceder | rgcerti.OProceder | 1 → `Si`; otro vacío. |
| txtDescripcion | rgcerti.xobserva | Se descarta relleno. |
| txtLocalizacion | rgcerti.xdireccion | |
| txtProyecto | rgcerti.xdescrip1 | Si vacío, `xDproyecto`. |
| cmbCategoria | rgcert_datos_adicional.ccategoria | Si existe en `tbCategoriaMaquinaria`. |
| cmbMarca | rgcert_datos_adicional.cmarca | Si existe en `tbMarcas` (ramo, marca, activa). |
| cmbModelo | rgcert_datos_adicional.cmodelo | Si existe en `tbModelos` (ramo, marca, modelo, activo). |
| txAnio | rgcert_datos_adicional.cano | Entre 1901 y 2199. |
| txtSerie | rgcert_datos_adicional.cserie | |
| txtPropietario | rgcert_datos_adicional.cpropiedad | |
| txtCantidad | rgcert_datos_adicional.ccantidad | Entero > 0. |
| cmbRenovacion | fijo | `Sin Accion` |
| txtTipo, txtMotivoRenovacion, hiddenFormStyle | fijo | Vacío |
| hiddenAdendos | rgcert_datos_endoso.campo1…campo10 (`iestado = 'V'`) | Lista por cobertura de la póliza según `cfgAnexoAdendoCobertura` (por ramo): `{coverageCode, coverageName, idAnexo, description, Parametro1…N}`. El significado de cada `campoN` sale de `conf_datos_endoso` (por nombre; si no coincide, por posición). Por cobertura gana la fila del endoso más reciente. Fechas a `yyyy-MM-dd`; números sin formato. |
| hiddenCobtar, hiddenUbicacion | Ver campos comunes | |

### Fianzas — dbo.InsuredObject (OBJFIANZA)

Origen SIS9: `Proyectos` (por `cproces`, una fila por vigencia) + `Proyecto_VigenciaFianza` (última modificación) + `adpoliza`. Ramos 81 a 84.

| Campo SIS11 | Origen SIS9 (tabla.campo o expresión) | Regla / transformación |
|---|---|---|
| nombre | Proyectos.cbeneficiario → Contact (SIS11) | Nombre completo del beneficiario ("a favor de"). |
| rut | Proyectos.cbeneficiario → Contact (SIS11) | Persona: cédula (o pasaporte); jurídica: RUC. |
| contactid, cci_rif_afavor | Proyectos.cbeneficiario | `Contact.id` del beneficiario. |
| secuestrante | Proyectos.xnprestamo | Máx. 150. |
| vigencia_fianza | Proyecto_VigenciaFianza.vigencia_fianza | Si existe en `vigenciafianza`. |
| orden_de_proceder | Proyectos.OProceder | 1 → `1`. |
| txtNumeroContratoFianza | Proyectos.NContrato | |
| n_acto_publico | Proyectos.num_actoPublico | |
| n_sol_precio | Proyectos.Num_solprecio | |
| n_licitacion | Proyectos.NLicitacion | |
| n_oc | Proyectos.num_oc | |
| n_compra_menor | Proyectos.num_compraMenor | |
| n_contrato | Proyectos.num_referencia_ext | |
| n_proyecto | Proyectos.NumProy | Si vacío, `NProyecto`. |
| clase_riesgo | Proyectos.cclaries | Si existe en `actividadfianza`. |
| tipo_licitacion | Proyectos.TLicitacion | Si existe en `tipolicitacion`. |
| actividad | Proyectos.cactividad | Si existe en `tbMaActivi`. |
| tipo_vigencia | Proyectos.TVigencia | Si existe en `tipovigencia`. |
| tipo_calendario | Proyectos.TCalendario | Solo 1, 2 o 3. |
| f_acto_publico | Proyectos.f_actoPublico | `yyyy-MM-dd`; 1900 = vacío. |
| suma_afianzada | Proyectos.Suma | Formato `1,234.56`. |
| valor_garantia | Proyectos.valor_garantia | Formato `1,234.56`; 0 = vacío. |
| cmbEstadoFianza | Proyectos.IVigenciaf | A → `1`; I → `0`. |
| ivigenciaf | Proyectos.IVigenciaf | `A` / `I`. |
| status | Proyectos.Status | |
| desc_objeto_afianzado | Proyectos.NombProy | Máx. 3000. |
| observaciones | Proyectos.xobsimp | |
| desc_garantia | Proyectos.xgarantia | |
| desc_endoso | Proyectos.xobserva | |
| policyEnd | adpoliza.fhasta | `yyyy-MM-dd`. |
| contacto_codigo, contacto_ruc, contacto_nombre, hiddenAvanceProyecto | fijo | Vacío (sin fuente). |
| hiddenCobtar, hiddenUbicacion | Ver campos comunes | |

### Distribución de reaseguro — dbo.InsuredObject (DISTREA)

Origen: no lee SIS9; se arma con `dbo.Cession` y `dbo.CessionPart` ya migradas de la póliza (`mig9.sp_ConstruirObjetoReaseguro`).

| Campo SIS11 | Origen SIS9 (tabla.campo o expresión) | Regla / transformación |
|---|---|---|
| objectDefinitionId | fijo | `DISTREA` |
| hiddenDistribucionReaseguro | Cession (SIS11) | Lista de cesiones vigentes (`overwritten = 0`): una por contrato + línea + cobertura (la de menor id), con todas sus columnas. |
| · insuredName | Cession.holderName | |
| · participantTax | Σ CessionPart.tax | |
| · participantCommission | Cession.comissionCedant | |
| · restricted | fijo | false |
| · coCovPremium | fijo | 0 |
| · start, end, activationDate, creationDate, edited | Cession | Solo fecha `yyyy-MM-dd`. |
| · Participants | CessionPart | id, contactId, lineId, split, sumInsured, premium, name, currency, commission, tax, brokerId, reserve, fee, etc. |
| jMap, jFileUpload, alias, jDetailList | fijo | NULL |

Reglas de carga y rechazo
- Una fila por póliza migrada (estado OK) que tenga cesiones vigentes. Si ya tiene objeto DISTREA no se toca.
- Si no existe la definición DISTREA, el proceso se detiene.
- Orden ascendente por `LifePolicy.id`. Trazabilidad en `mig9.ObjetoReaseguro`.

---

## 4. Endosos

### Endoso — dbo.Change

Origen SIS9: `adendoso` (clave `cproces` + `qNumEndoso`; vigencia = `cproces_poliza`) + `maendosos` (descripción) + `adrecibos` (recibo propio: `crecibo` y mismo `cendoso`) + `adpolcob` + `adrecfpago`. Staging `mig9.Endoso`; procedimiento `mig9.sp_MigrarEndoso`.

| Campo SIS11 | Origen SIS9 (tabla.campo o expresión) | Regla / transformación |
|---|---|---|
| lifePolicyId | adendoso.cproces_poliza | Póliza migrada de esa vigencia. |
| code | adendoso.qNumEndoso | Número de endoso. |
| Discriminator | adendoso.cendoso | `mig9.HomEndoso`: 12 CancellationChange; 1, 2 CapitalChange; 23, 24 TermChange; 3 AddCoverageChange; 22 RemoveCoverageChange; 224, 225 LoadingChange; 203, 226, 227 PayPlanChange; 223 PaymentMethodChange; 61, 200, 1011 CessionBeneficiaryChange; 98, 1021, 1022 BeneficiaryChange; 201, 202 IntermediaryChange; 56, 927, 997, 999–1004, 1010, 1012, 1018 InsuredObjectChange; 60, 99 InformativeChange. Sin homologación: `InformativeChange`. |
| informative | mig9.HomEndoso.informative | 1 para los que no mueven prima. |
| status | fijo | 1 (ejecutado) |
| effectiveDate | adendoso.fdesde | Cancelaciones (`itiporec = 'C'` o `cendoso = 12`): `adrecibos.fanulacion` si existe. Si no hay `fdesde`, `forigen`. |
| creationDate | adrecibos.femision | Del recibo del endoso; si no hay, `adendoso.fdesde`. Se guarda solo la fecha. |
| executionDate | adrecibos.femision | Igual que creación, con hora. |
| note | adendoso | `Migración SIS9 endoso <cproces>/<nº> (<cendoso> <descripción>), vigencia <cproces_poliza>, recibo <crecibo>. <xdescripcion_endoso \| xobserva>`. Observación acotada a 3500 caracteres. |
| contractYear | fijo | 1 |
| anniversary, isAutomatic | fijo | 0 |
| jSnapshot | LifePolicy (SIS11) | Copia de la póliza al momento de migrar. |
| jNewPayPlan | PayPlan (SIS11) | Plan de cuotas de la póliza en formato nativo. |
| oldCapital / newCapital | Σ adrecibos.msuma antes / después del endoso | Solo CapitalChange. |
| oldStart, newStart | adpoliza.fdesde | Solo TermChange. |
| oldEnd / newEnd | adrecibos.fhasta_pol antes / después | Solo TermChange. |
| reason | fijo | `OTH` (solo TermChange). |
| CancellationChange_reason | maendosos.xdescripcion | Solo cancelaciones; si no hay, `Cancelación SIS9`. |
| oldPaymentMethod, newPaymentMethod | LifePolicy.paymentMethod | Solo PaymentMethodChange (mismo valor en ambos). |
| jOldCoverages / jNewCoverages | adpolcob acumulado antes / después | Coberturas con prima y límite previos y posteriores. |
| jBeforeCoverages / jAddedCoverages | adpolcob | Solo inclusión de cobertura. |
| RemoveCoverageChange_jBeforeCoverages / jAfterRemovedCoverages | adpolcob | Solo exclusión de cobertura. |
| jOldPayPlan | PayPlan (SIS11) | Solo PayPlanChange. |
| jOldInsuredObjects, jNewInsuredObjects | InsuredObject (SIS11) | Solo InsuredObjectChange (mismo contenido en ambos). |
| fiscalNumber | adendoso.crecibo | Ver sección 5. |

Campos de `jDetail` (formato nativo del endoso):

| Campo SIS11 | Origen SIS9 (tabla.campo o expresión) | Regla / transformación |
|---|---|---|
| changeDate | fecha efectiva | `yyyy-MM-dd`. |
| policyStart / policyEnd | adpoliza.fdesde / adrecibos.fhasta_pol (o adpoliza.fhasta) | `yyyy-MM-dd`. |
| policyDuration | días entre inicio y fin | Mínimo 1; 365 si faltan fechas. |
| remainingDays | días entre fecha efectiva y fin | Mínimo 0. |
| prorate | remainingDays / policyDuration | |
| oldAnnualPremium / newAnnualPremium | Σ adrecibos.mprimabruta antes / después | Acumulado de recibos por `crecibo`. |
| annualPremiumDif | nuevo − anterior | |
| changeCost | adrecibos.mprimabruta | Prima del recibo del endoso. |
| oldCoverages / newCoverages / coveragesDif / coveragesCost | Σ adpolcob.mprimabruta | Totales de coberturas. |
| Coverages[] | adpolcob.ccober, mprimabruta | id y código de LifeCoverage; oldPremium, newPremium, premiumDif, premiumCost. |
| amountPaid | Σ adrecfpago.mpagado | Cuotas del recibo del endoso. |
| oldTax / newTax / taxDif | Σ adrecibos.mimpuesto antes / después | |
| taxCost | adrecibos.mimpuesto | Del recibo del endoso. |
| sis9 | adendoso, adrecibos | cproces, cprocesPoliza, qNumEndoso, cendoso, itiporec, descripcion, ramo, plan, crecibo, fdesde, fhasta, totalRecibo, sumaRecibo, itipoanul. |

Reglas de carga y rechazo
- El endoso no modifica LifePolicy ni LifeCoverage ni crea cuotas: la póliza migrada ya refleja el estado final (suma de todos los recibos).
- Universo: `adendoso.fdesde` ≥ fecha indicada (la cadena completa usa 1900-01-01, es decir, todos).
- Estados: `SIN_POLIZA` (la vigencia no está migrada o `cproces_poliza` vacío / -1); `NATIVA` (la póliza es nativa de SIS11, sin marca MG9); `YA_EXISTE` (ya hay un Change con la misma nota `Migración SIS9 endoso <cproces>/<nº>`).
- Rechazos: sin fecha efectiva; contrato de reaseguro sin Contract; reasegurador sin Contact; póliza sin coberturas para repartir el reaseguro; prima de reaseguro que no cuadra.
- Endoso con recibo propio: el antes y después se calculan acumulando recibos por `crecibo`. Sin recibo propio (p. ej. 203, 223, 227, 1021, 1022): antes = después.
- Si el recibo trae prima pero `adpolcob` no trae el delta, la prima del recibo se reparte entre coberturas según la prima previa.
- Avisos que no rechazan: cuotas enlazadas incompletas; prima de coberturas distinta a la del recibo; coberturas sin LifeCoverage.
- Orden ascendente por `cproces` del endoso y número.

### Tablas que acompañan al endoso

| Tabla SIS11 | Origen SIS9 | Regla |
|---|---|---|
| dbo.PayPlan.changeId | adrecfpago del recibo del endoso | Enlaza las cuotas ya migradas (mismo número, vencimiento e importe ± 0,01) con el endoso. Solo cuotas sin `changeId`. Se desactiva con el parámetro `endosos.enlazarCuotas = 0`. |
| dbo.BillDiff | adrecibos del endoso | Solo con recibo propio: coverages y annualPremium = `mprimabruta`; surcharges = `motrosrec`; discounts = `motrosdes`; tax = `mimpuesto`; annualTotal = `mmontorec`; fee = `mgastos + motrosgas`; installment 0; jTaxes con el impuesto. |
| dbo.Cession (del endoso) | rea_ces con el `cproces` del endoso | Mismas reglas de línea que la póliza. `premiumType` = `CHANGE` (`CANCELLATION` en cancelaciones); `changeId` = endoso; `start` = fecha efectiva; `end` = fin de vigencia; importes repartidos por cobertura con el peso de la cesión base de la póliza (mismo contrato y línea). |
| dbo.CessionPart (del endoso) | rea_ace con el `cproces` del endoso | Igual que en la póliza, repartido con el mismo peso por cobertura. |
| dbo.PolicyEvent | fijo | `Endoso migrado`, tipo `Change`, fecha de creación del endoso. |

---

## 5. Completar pólizas (número fiscal, canal de ventas, valor de nuevo)

Origen SIS9: `adpoliza` (una fila por `cproces`), `adrecibos`, `ofpolizas`, `vhcerti`, `adendoso`, `macodigos` (`xsinonimo = 'canalv'`). Staging `mig9.PolizaExtra`, `mig9.EndosoRecibo`, `mig9.CanalVenta9`. Procedimiento `mig9.sp_CompletarPolizas`.

| Campo SIS11 | Origen SIS9 (tabla.campo o expresión) | Regla / transformación |
|---|---|---|
| LifePolicy.fiscalNumber | MIN(adrecibos.crecibo) de la vigencia | Recibo de emisión (el menor de la vigencia). Solo si está vacío. |
| LifePolicy.channel | ofpolizas.cventa (por `cproces`) | `mig9.HomCanal`: contra `ChannelCatalog` por código; si no, por nombre (`macodigos.xdescripcion_l`). Sin homologación queda vacío para revisión. Solo si está vacío. |
| Change.fiscalNumber | MAX(adendoso.crecibo) por `cproces` + `qNumEndoso` | Recibo del endoso (> 0). Solo si está vacío. |
| InsuredObject DTAUT · txtValorNuevo | MAX(vhcerti.mvalor_n) de la vigencia | Solo si > 0 y el campo está vacío; entero sin decimales cuando aplica. |

Reglas de carga y rechazo
- Solo pólizas creadas por la migración (`mig9.Lote` OK), endosos migrados OK y vehículos migrados OK.
- Nunca reemplaza un valor existente.
- Cada columna se escribe solo si existe en la base destino (`fiscalNumber`, `channel`).
- La homologación manual de `mig9.HomCanal.channel` se conserva entre ejecuciones.
- `adpoliza.cprog` se extrae al staging pero no se graba en ninguna tabla.
- Se procesa por rangos ascendentes de `cproces`.

---

## 6. Correcciones generales

### Tipo de recibo por defecto — dbo.Contact, dbo.LifePolicy, dbo.Anniversary

Origen SIS9: ninguno. Procedimiento `mig9.sp_ReciboPorDefecto`.

| Campo SIS11 | Origen SIS9 (tabla.campo o expresión) | Regla / transformación |
|---|---|---|
| receiptTypeCode | fijo | `1` (Recibo) donde esté vacío. |

Reglas de carga y rechazo
- No reemplaza valores existentes.
- Se detiene si el código `1` no existe en `ReceiptTypeCatalog`.
- Aplica a todas las filas con el campo vacío de esas tablas, no solo a las migradas.

### Ajuste de +5 horas — tablas que cuelgan de la póliza

Origen SIS9: ninguno. Procedimiento `mig9.sp_AjustarHoras`.

| Campo SIS11 | Origen SIS9 (tabla.campo o expresión) | Regla / transformación |
|---|---|---|
| Toda columna `datetime`, `datetime2` o `smalldatetime` | valor ya migrado | +5 horas. Fechas ≥ 9999-12-30 no se tocan. |

Reglas de carga y rechazo
- Alcance: `LifePolicy` migradas (`mig9.Lote` OK) y toda tabla de `dbo` con clave `id` entera que se relacione por `lifePolicyId`, `claimId` o `changeId` con una póliza migrada (por ejemplo LifeCoverage, PayPlan, Anniversary, Cession, CoCession, PolicyEvent, Change, Claim, BillDiff).
- Excluidas: `Contact` (lo ajusta completar contactos), `Transaction`, `TransactionLine`, `Transfer`, `Allocation`, `AllocationInstallment`, `TransferWorkspace` (cobranza y contabilidad).
- Se aplica una sola vez por tabla (control en `mig9.AjusteHora`); un relanzamiento continúa donde quedó.
- No toca fechas dentro de formularios (JSON).

---

## Puntos no verificados y diferencias detectadas

| Punto | Detalle |
|---|---|
| Tablas sin `lifePolicyId` / `claimId` / `changeId` | Por la regla de `sp_AjustarHoras`, tablas que se relacionan de otra forma (p. ej. `Proceso` / `ProcesoPaso` por `entityId`, `CessionPart` por `cessionId`, `PayPlanDetail` por `payPlanId`) no recibirían el +5 h. Si tienen esas columnas o columnas de fecha: (no verificado en código; depende del esquema de la base). |
| `fechaRegistro` de beneficiarios | El código graba `yyyy-MM-dd HH:mm:ss` dentro del formulario; la regla global pide solo fecha. |
| `Change.jSnapshot`, `jNewPayPlan`, `jOld/jNewCoverages` | Se arman con `FOR JSON` desde tablas SIS11, por lo que sus fechas llevan hora; no son campos de formulario, pero no siguen el formato solo fecha. |
| `cargar_snapshot_maentes.py` | Graba la foto `sis9Maentes` con fechas con hora; `migrar_contactos_extra.py` graba la misma llave con solo fecha. Cuál queda depende del último que se ejecute (no verificado en código). |
| `hiddenAdendos`, `hiddenAvanceProyecto` | `hiddenAdendos` sí se arma (ramos técnicos). `hiddenAvanceProyecto` de fianzas queda vacío. |
| `LifePolicy.channel` y `fiscalNumber` | Se escriben solo si la columna existe en la base destino (no verificado en código que existan). |
| Contratos de reaseguro (`Contract`, `Participant`) | Los crea `mig9.sp_MigrarContratos`; fuera del alcance de esta parte. |

---

# Parte B. Siniestros

Levantado del código de la migración (no de los documentos funcionales). Fuentes leídas:

| Tema | Código |
|---|---|
| Siniestro, movimientos, pagos, recuperaciones | `scripts/extraer_sis9.py` (método `siniestros`, función `formularios`) · `sql/00_mig9_esquema.sql` (`mig9.sp_MigrarSiniestro`, `mig9.sp_ProcesarSiniestros`, tablas `mig9.Hom*`) |
| Reaseguro del siniestro | `sql/12_mig9_reaseguro_siniestros.sql` (`mig9.sp_MigrarReaseguroSiniestros`) |
| Formularios y objetos afectados | `scripts/migrar_siniestros_forms.py` · `sql/19_mig9_siniestros_forms.sql` · `scripts/plantillas/claim_forms.json` |
| Comentarios | `scripts/migrar_comentarios_siniestro.py` · `sql/15_mig9_comentarios_siniestro.sql` |
| Órdenes de compra y catálogo de partes | `scripts/migrar_ordenes_compra.py` · `sql/16_mig9_ordenes_compra.sql` |
| Ajuste de +5 horas | `correcciones_generales/sql/01_procedimientos.sql` (`mig9.sp_AjustarHoras`) |

Bases SIS9: siniestros en `SisGlobal_AG01`; pólizas, entes y catálogos en `GlobalSIS_AG01`.

### Reglas globales

| Regla | Cómo lo hace el código |
|---|---|
| Identificador externo | `Claim.externalId = 'SIS9-<NSiniestro>'`. Es la llave de idempotencia y de cruce de todos los módulos posteriores. |
| +5 horas (UTC) | `mig9.sp_MigrarSiniestro` graba las fechas de SIS9 **tal cual**. El +5 h lo aplica después `mig9.sp_AjustarHoras`, una sola vez por tabla, a todas las columnas datetime de las tablas que cuelgan de una póliza migrada por `lifePolicyId`, `claimId` o `changeId`. Los módulos de formularios (`Claim.occurrence`), comentarios y órdenes de compra suman las 5 h ellos mismos y se ejecutan después de ese ajuste (`servidor/cadena_post.py`). |
| Fechas dentro de formularios | Solo fecha `yyyy-MM-dd`, sin hora y sin +5 h (función `fecha` de `migrar_siniestros_forms.py`). |
| Orden ascendente | Siniestros: por fecha de ingreso SIS9 y `NSiniestro`. Recuperaciones: fecha e `IDRecuperacion`. Reaseguro: ocurrencia y movimiento. Comentarios: `fingreso`, `NSiniestro`, `comenta`. Órdenes: `MOCompra.Oc`. Formularios: rangos ascendentes de `NSiniestro`. |
| Usuario | `SUPERVISOR` fijo en siniestro, movimientos, pagos y workflow. Órdenes: parámetro `oc.user` (por defecto `SUPERVISOR`). Comentarios: usuario homologado (ver su sección). |
| Simulación | Todos los procedimientos tienen `@dryRun = 1` (inserta y hace ROLLBACK). |

#### Universo de siniestros que se extrae (`extraer_sis9.py`)

| Modo | Siniestros (`MSiniestros.StatSin`) | Póliza a la que se cuelga |
|---|---|---|
| `inicial` | 1, 2, 6 (abiertos) | Vigencia elegida del `cpoliza` (la más reciente) |
| `cerrados` | 4, 5, 7 del ramo 6 (parámetro `--ramos`) | Vigencia elegida del `cpoliza`; si el siniestro usó una cobertura de una vigencia anterior, esa cobertura se agrega a la póliza |
| `historico` | 0 a 9 (todos) | La vigencia donde ocurrió (`MSiniestros.cproces`), pólizas con `istatpol` V, R o C |

---

### Siniestro — dbo.Claim

Origen SIS9: `SisGlobal_AG01.dbo.MSiniestros` (clave `NSiniestro`), con `GlobalSIS_AG01.dbo.macausasin` (por `cramo = cdgoramo` y `ccausa = cdgocaus`), `GlobalSIS_AG01.dbo.maramos` (por `cramo`) y `SisGlobal_AG01.dbo.tb_siniFinaliza` (por `nsiniestro`, `isResul = 1`). Cruce con la póliza: `MSiniestros.cproces` → `mig9.Lote.clave9` (tipos I, G, C en estado OK o YA_EXISTE) → `LifePolicy.id`.

| Campo SIS11 | Origen SIS9 (tabla.campo o expresión) | Regla / transformación |
|---|---|---|
| externalId | MSiniestros.NSiniestro | `'SIS9-' + NSiniestro` |
| code | maramos.xabreviatura, MSiniestros.csinies_ref | `R-<abreviatura del ramo>-<csinies_ref>`, máximo 100 caracteres. Sin abreviatura usa el código de ramo; sin `csinies_ref` usa `NSiniestro` |
| lifePolicyId | MSiniestros.cproces | Póliza migrada de esa vigencia (`mig9.Lote`). Si no está migrada, el siniestro se rechaza |
| created | MSiniestros.Fingreso | Si está vacío: `FNotificacion`; si no: `FSiniestro`. +5 h por `sp_AjustarHoras` |
| occurrence | MSiniestros.FSiniestro (+ MSiniestros.Hora) | Carga inicial: `FSiniestro`. El módulo de formularios lo reemplaza por `FSiniestro` + `Hora` (hora de Panamá) + 5 h. Si el resultado supera `FNotificacion` + 5 h se omite la hora: menor entre `FSiniestro` y `FNotificacion`, + 5 h |
| notification | MSiniestros.FNotificacion | Directo. +5 h por `sp_AjustarHoras` |
| closed | MSiniestros.StatSin | 1 si `StatSin` es 4, 5 o 7 (parámetro `--estados-cerrados`); si no, 0 |
| closedDate | tb_siniFinaliza.ffinalizacion, MSiniestros.fultmod, movimientos | Solo si está cerrado. Primer valor disponible: última `ffinalizacion`; `fultmod` (si es ≥ `FSiniestro`); fecha del último movimiento (reserva, pago o gasto); `Fingreso`; `FNotificacion`; `FSiniestro` |
| closureType, closureComments, closureMotive | fijo | NULL |
| claimType | MSiniestros.cdgoramo | Homologación `mig9.HomSiniestro.claimType` por ramo (tabla abajo). Ramo sin homologación: rechazo |
| insuredEvent | MSiniestros.cdgoramo | `mig9.HomSiniestro.insuredEvent` del ramo (el payload no trae evento propio) |
| eventReason | macausasin.xcausa | 1) el texto ya es un código de `EventReasonCatalog`; 2) `mig9.HomCausaSiniestro` por (ramo, causa en mayúsculas); 3) defecto del ramo en `mig9.HomSiniestro.eventReason`. Si el código resultante no existe en `EventReasonCatalog`: rechazo |
| stageCode | MSiniestros.StatSin | El número de estado como texto, solo si existe en `ClaimStage.code`; si no, NULL |
| claimerId | MSiniestros.numecedu_ase | `mig9.Contacto.id11` de ese ente; si viene vacío o 0, el tomador de la póliza (`LifePolicy.holderId`) |
| contactId | (igual que claimerId) | Mismo contacto que `claimerId` |
| nameOfPatient | (igual que claimerId) | El id del contacto como texto |
| description | MSiniestros.DescripcionSiniestro | Carga inicial: `'Causa SIS9: <causa>'` + salto de línea + `DescripcionSiniestro` + `'Lugar: <Lugar>'` + `Observaciones`. El módulo de formularios lo reemplaza por `DescripcionSiniestro` solo (cadena vacía si no hay); lugar y observaciones pasan al formulario |
| jCustomForms | MSiniestros, VhAfectadoSin | Carga inicial: formularios 'Detalle del Siniestro' y 'ObjetosAfectados' (solo vehículos). El módulo de formularios lo reemplaza completo (ver secciones de formularios) |
| processId | MSiniestros.StatSin | Id del `Proceso` creado según `mig9.HomEstadoSiniestro` (ver sección Workflow). Estado sin homologación: queda NULL |
| genderMale, inNetwork, ailmentDuration, isRTA, substanceAbuse, substanceAbuseTest, feeConsultation, feeTreatment, feeSurgery, feeOther, feeTotal, cashCall, claimsCooperationClause, cashCallReceived, isMasterClaim | fijo | 0 |
| firstConsultation, dateOfInjury, deliveryDate | fijo | `0001-01-01` |
| elegibleCoverages | fijo | NULL |

Homologación por ramo — `mig9.HomSiniestro`:

| Ramo SIS9 | claimType | insuredEvent | eventReason por defecto |
|---|---|---|---|
| 1 | INC | CL-EV-IN11 | CL-EVR-IN3 |
| 6 | AU | CL-EV-AU01 | CL-EVR-AU |
| 20 | CV | CL-EV-CV12 | CL-EVR-CV1 |
| 31 | AP | CL-EV-AP12 | CL-EVR-AP1 |
| 52 | RD | CL-EV-RD2 | CL-EVR-RD |
| 71 | VI | CL-EV-VI2 | CL-EVR-VI |
| 81, 82, 83, 84 | FI | CL-EV-FI1 | CL-EVR-FI2 |
| 96 | RT | CL-EV-RT1 | CL-EVR-RT |

Homologación de causa — `mig9.HomCausaSiniestro` (ramo, texto de causa → eventReason):

| Ramo | Causa SIS9 | eventReason |
|---|---|---|
| 1 | INCENDIO | CL-EVR-IN3 |
| 1 | EXPLOSIÓN / EXPLOSION | CL-EVR-IN1 |
| 1 | VENDAVAL | CL-EVR-IN4 |
| 1 | RAYO | CL-EVR-IN2 |
| 1 | ROBO | CL-EVR-IN5 |
| 81 | INCUMPLIMIENTO DE CONTRATO | CL-EVR-FI2 |
| 81 | DEFECTOS | CL-EVR-FI1 |

Reglas de carga y rechazo / excepciones (`mig9.Siniestro.estado`):

- `PENDIENTE` extraído · `SIMULADO_OK` pasó la simulación · `OK` grabado (`claimId`) · `YA_EXISTE` el `externalId` ya estaba en la base (foto `mig9.SiniestroExistente`) · `ERROR` con el motivo en `mensaje`.
- Motivos de `ERROR`: póliza SIS9 no migrada (50201); cobertura del siniestro que no existe en la póliza SIS11 (50202); ente del siniestro sin contacto SIS11 (50203); ramo sin homologación en `mig9.HomSiniestro` (50204); `eventReason` homologado inexistente en `EventReasonCatalog` (50205); siniestro cerrado sin fecha de cierre (50206); cuadre de reserva por cobertura con diferencia mayor a 0.01 contra SIS9 (50210).
- Todo el siniestro (cabecera, workflow, coberturas, movimientos, pagos, recuperaciones) se graba en una transacción: o entra completo o no entra.
- Orden de grabación: `fIngreso9` (= `created` del payload) y `NSiniestro`. Un interbloqueo se reintenta hasta 5 veces sobre el mismo registro.
- El valor de `Causa SIS9: …` que la carga inicial deja en `description` se pierde cuando el módulo de formularios reescribe `description`.

### Workflow del siniestro — dbo.Proceso y dbo.ProcesoPaso

Origen SIS9: `MSiniestros.StatSin` → `mig9.HomEstadoSiniestro`. Solo se crea si existe la definición del parámetro `wf.claim.definition` (`WF_Siniestro_INC_V3`) y el estado tiene homologación.

| StatSin | Paso (estadoId) | Estado | Finalizado |
|---|---|---|---|
| 1 | Task_18ttrgm | Notificación | No |
| 2 | Task_0wyzdfc | Valoracion | No |
| 6 | Task_18ttrgm | Notificación | No |
| 4 | EndEvent_0s5xuao | Rechazado/Anulado | Sí |
| 5 | EndEvent_0s5xuao | Rechazado/Anulado | Sí |
| 7 | EndEvent_1ei916f | Finalizado | Sí |
| 0, 3, 8, 9 | — | Sin homologación: no se crea Proceso | — |

| Campo SIS11 | Origen SIS9 (tabla.campo o expresión) | Regla / transformación |
|---|---|---|
| Proceso.definitionId, nombre | fijo | Definición más reciente con nombre `WF_Siniestro_INC_V3` |
| Proceso.estado, estadoId | MSiniestros.StatSin | Según la tabla anterior |
| Proceso.finalizado | MSiniestros.StatSin | 1 para 4, 5 y 7 |
| Proceso.fInicio | MSiniestros.Fingreso | `created` del siniestro |
| Proceso.fFin | fecha de cierre | Solo si está finalizado |
| Proceso.entityState | MSiniestros.StatSin | `CLOSED` si está finalizado; si no, `ACTIVE` |
| Proceso.entity, entityId, entityPath | fijo | `Claim`, id del Claim, `healthclaim/<id>` |
| Proceso.usuario | fijo | `SUPERVISOR` |
| Proceso.iniciando, formId, hasEvents, hasTimers, eventsDisabled, userActions, dueDate | fijo | 0, 0, 0, 0, 0, `[]`, NULL |
| ProcesoPaso (2 filas) | — | Paso inicial `StartEvent_1` 'Notificación' en `created`, y el paso homologado (fecha de cierre si está finalizado). `[user]` = `SUPERVISOR`, `evento` = `_next`, `sla` y `tiempo` = 0 |

### Bitácora del siniestro — dbo.ClaimEvent

Origen SIS9: una fila fija por siniestro migrado.

| Campo SIS11 | Origen SIS9 (tabla.campo o expresión) | Regla / transformación |
|---|---|---|
| claimId | — | Claim creado |
| name | fijo | `Migración` |
| description | MSiniestros.NSiniestro, StatSin | `'Migración SIS9 MSiniestros.NSiniestro=<n> statsin=<estado>'` |
| type | fijo | `FILE` |
| user | fijo | `SUPERVISOR` |
| date | — | Fecha y hora de la carga (UTC) |

### Cobertura afectada del siniestro — dbo.LifeCoverageClaim

Origen SIS9: coberturas distintas que aparecen en los movimientos del siniestro (`DReservas.Serie`, `DPagosSin.Serie`, `DGastoSin.Serie`). Cruce: código de cobertura SIS9 → `mig9.HomCobertura` (por producto de la póliza) → `LifeCoverage.code` de la póliza; sin homologación se busca el mismo código.

| Campo SIS11 | Origen SIS9 (tabla.campo o expresión) | Regla / transformación |
|---|---|---|
| lifeCoverageId | Serie del movimiento | Cobertura de la póliza SIS11 (regla de cruce anterior) |
| claimId | — | Claim creado |
| created | MSiniestros.Fingreso | `created` del siniestro |
| eventDate | MSiniestros.FSiniestro | Fecha de ocurrencia |
| sumAssured | — | `LifeCoverage.limit` de la cobertura en SIS11 |
| retainedValue | fijo | 0 |
| finalIndemnityValue | DPagosSin.Pago | Suma de los pagos de indemnización (tipo IN) de esa cobertura |
| Discriminator | fijo | `LifeCoverageClaim` |
| appliesTo | fijo | `INS` |

Reglas de carga y rechazo / excepciones:

- Una fila por cobertura con movimientos. Una cobertura sin reserva, pago ni gasto no genera fila.
- Si alguna cobertura no existe en la póliza SIS11, se rechaza el siniestro completo (50202).

### Reservas, pagos y gastos (movimientos) — dbo.LifeCoveragePayout

Origen SIS9: `SisGlobal_AG01.dbo.DReservas` (clave `IDReserva`), `DPagosSin` (`IDPago`), `DGastoSin` (`IDGasto`), todos por `NSiniestro`. Un movimiento SIS11 por cada fila.

| Campo SIS11 | Origen SIS9 (tabla.campo o expresión) | Regla / transformación |
|---|---|---|
| lifeCoverageId | DReservas.Serie / DPagosSin.Serie / DGastoSin.Serie | Cobertura de la póliza SIS11 |
| claimId, lifePolicyId | — | Claim creado y su póliza |
| date | Fecha (de cada tabla) | Directo. +5 h por `sp_AjustarHoras` |
| reserved | DReservas.Reserva | Reserva: el importe (es un delta, con su signo). Pago o gasto: el importe en negativo (consume reserva) |
| payed | DPagosSin.Pago / DGastoSin.Gasto | Importe del pago o gasto. Reserva: 0 |
| reserveType | DReservas.catres | Reserva: `IN` si `catres` = 1 (o vacío), si no `EX`. Pago: `IN`. Gasto: `EX` |
| concept | Comentario (de cada tabla) | Primeros 400 caracteres. Vacío: `Reserva SIS9`, `Pago SIS9` o `Gasto SIS9` |
| status | DPagosSin.Solicitud, cheque | 0 si no hay importe pagado (reservas); 3 si el pago está ejecutado; 1 en otro caso |
| requestedAmount | importe pagado | Valor absoluto de `payed` |
| originalAmount | importe reservado | Valor absoluto de `reserved` |
| currency | — | Moneda de la póliza SIS11 (`LifePolicy.currency`) |
| user | fijo | `SUPERVISOR` |
| deductible | fijo | 0 |
| expenseType, parentCode, jFx | fijo | NULL |
| jAffectedObjects | fijo | NULL. Lo llena después el enlace de órdenes de compra (ver esa sección) |

Reglas de carga y rechazo / excepciones:

- Pagos y gastos con `estatus` distinto de `V` (anulados) no se migran. `estatus` vacío se toma como vigente.
- Siniestro cerrado con saldo de reserva en SIS9: se agrega un movimiento de liberación por cobertura y tipo, en la fecha de cierre, por el saldo en negativo y con concepto `Liberación de reserva al cierre SIS9 (migración)` (o `Ajuste …` si el saldo era negativo). Opción `--liberar-reserva`, activa por defecto.
- Cuadre: la suma de `reserved` por cobertura debe coincidir con el saldo calculado de SIS9 (reservas − pagos − gastos vigentes, tras la liberación). Diferencia mayor a 0.01: rechazo del siniestro (50210).

### Pagos del siniestro — dbo.ClaimPayment

Origen SIS9: `DPagosSin` y `DGastoSin` vigentes, con `SisGlobal_AG01.dbo.dsolicit` por `numesoli = Solicitud`. Una fila por pago o gasto, enlazada a su movimiento.

| Campo SIS11 | Origen SIS9 (tabla.campo o expresión) | Regla / transformación |
|---|---|---|
| claimId, lifePolicyId | — | Claim creado y su póliza |
| payoutId | — | Movimiento `LifeCoveragePayout` del mismo pago |
| coverageId | Serie | Cobertura de la póliza SIS11 |
| contactId | DPagosSin.cbeneficiario / DGastoSin.cbeneficiario | `mig9.Contacto.id11` del beneficiario; si viene vacío o 0, el reclamante del siniestro |
| date, releaseDate | Fecha | Directo. +5 h por `sp_AjustarHoras` |
| reference | Solicitud | Número de solicitud como texto; NULL si es 0 |
| total, grossAmount | Pago / Gasto | Importe |
| concept | Comentario | Igual que en el movimiento |
| currency | — | Moneda de la póliza SIS11 |
| entityState | Solicitud, cheque | `EXECUTED` si tiene solicitud y número de cheque; si no, `APROVED` |
| checkNum | dsolicit.numecheq, DPagosSin.Cheque | Pagos: `numecheq` y, si está en 0, `DPagosSin.Cheque`. Gastos: solo `numecheq`. Se convierte a entero |
| paymentType | tipo de movimiento | `10` para pagos (indemnización), `1` para gastos |
| paymentMethodCode | — | NULL (el payload no lo informa) |
| user | fijo | `SUPERVISOR` |
| deductions, retentions, taxes, requiresFiscalNumber | fijo | 0 |
| jDetail, beneficiaryType, fiscalNumber, receiptTypeCode | fijo | NULL |

Reglas de carga y rechazo / excepciones:

- Un beneficiario que no tenga contacto migrado rechaza el siniestro completo (50203).
- `IDPago` / `IDGasto` de SIS9 no se guardan en SIS11 ni en staging: el vínculo exacto pago SIS9 ↔ movimiento SIS11 no queda registrado.

### Recuperaciones y salvamentos — dbo.Salvage

Origen SIS9: `SisGlobal_AG01.dbo.DRecuperaciones` (clave `IDRecuperacion`) por `NSiniestro`.

| Campo SIS11 | Origen SIS9 (tabla.campo o expresión) | Regla / transformación |
|---|---|---|
| claimId | DRecuperaciones.NSiniestro | Claim creado |
| coverageId | DRecuperaciones.Serie | Si `Serie` está vacía se usa `ccobertura`. Cobertura de la póliza SIS11 |
| type | DRecuperaciones.tiporecup | Homologación fija (tabla abajo) |
| buyerId | DRecuperaciones.Quien | Comprador: `mig9.Contacto.id11` del ente cuyo código es `Quien`. Solo se toma si `Quien` es numérico, solo dígitos y de hasta 12 caracteres. Si no cruza, queda vacío |
| recovererId | fijo | NULL |
| start | DRecuperaciones.Fecha | Directo. +5 h por `sp_AjustarHoras` |
| currency | — | Moneda de la póliza SIS11 |
| income | DRecuperaciones.Recuperacion | Importe (0 si está vacío) |
| expenses | fijo | 0 |
| netIncome | DRecuperaciones.Recuperacion | Igual a `income` |
| entityState | fijo | `CLOSED` |
| jRetentions | fijo | NULL |
| jFormValues | tiporecup, IDRecuperacion, Quien | JSON `{"tiporecup9", "idRecuperacion9", "quien9"}` con los valores originales |

Homologación del tipo (`DRecuperaciones.tiporecup` → `Salvage.type`), verificada en `mig9.sp_MigrarSiniestro`:

| tiporecup SIS9 | Concepto SIS9 | type SIS11 |
|---|---|---|
| 13 | Cobro de deducible | 1 |
| 8 | Devolución de deducible (importe negativo) | 1 |
| 19 | Recuperaciones legal aseguradora | 2 |
| 23 | Cobro de salvamento | 3 |
| 950 | Cobro de salvamento | 3 |
| 24 | Recuperaciones de siniestros (aplicación de prima) | 4 |
| 1844 | Retención | 5 |
| otros (1 a 4: entradas de caja sin tipo) | — | 0 |

Reglas de carga y rechazo / excepciones:

- Solo recuperaciones vigentes: `cerror` = `V` o vacío. Sin cobertura (`Serie` y `ccobertura` vacías) no se migran.
- La cobertura de la recuperación debe estar entre las coberturas con movimientos del siniestro. Si la recuperación es de una cobertura sin reserva, pago ni gasto, **no se graba y no queda registro del descarte**.
- Se insertan en orden de fecha e `IDRecuperacion`.
- Un comprador que no cruza con un contacto no rechaza: queda `buyerId` vacío y el código original en `jFormValues.quien9`.

### Reaseguro del siniestro — dbo.LossCession

Origen SIS9: ninguno directo. Se **calcula en SIS11** a partir de la cesión de la póliza migrada (SIS9 solo guarda reaseguro de siniestros de 2007 a 2014). Cruce: cada movimiento `LifeCoveragePayout` de un siniestro con `externalId` `SIS9-%` × cada `Cession` base de su cobertura (`changeId` NULL, con línea, póliza con etiqueta `MG9`).

| Campo SIS11 | Origen SIS9 (tabla.campo o expresión) | Regla / transformación |
|---|---|---|
| lifeCoveragePayoutId | — | Movimiento del siniestro |
| cessionId, contractId, lineId | — | Cesión vigente de la cobertura por línea: la base más reciente con proporción válida |
| reserve | LifeCoveragePayout.reserved | Importe reservado del movimiento |
| cededReserve | calculado | `reserve × proportionRe`, redondeado a 2 decimales. La proporción se acota entre 0 y 1 |
| retainedReserve | calculado | `reserve − cededReserve` |
| loss | LifeCoveragePayout.payed | Importe pagado del movimiento |
| cededLoss | calculado | `loss × proportionRe`, redondeado a 2 decimales |
| retainedLoss | calculado | `loss − cededLoss` |
| claimOccurrence | Claim.occurrence | Si está vacío, la fecha del movimiento |
| currency | LifeCoveragePayout.currency | `USD` si está vacío |
| reinstatementPremium, exGratia | fijo | 0 |
| liquidationCatId, jAmounts | fijo | NULL |

### Participantes del reaseguro del siniestro — dbo.LossCessionPart

Origen SIS9: ninguno directo. Una fila por cada `CessionPart` de la cesión usada.

| Campo SIS11 | Origen SIS9 (tabla.campo o expresión) | Regla / transformación |
|---|---|---|
| lossCessionId | — | LossCession creado |
| name, contactId, lineId, split, brokerId | CessionPart | Copia del participante de la cesión de la póliza |
| loss | calculado | `cededLoss × split / 100`, redondeado a 2 decimales |
| currency | — | La del LossCession |
| paid | fijo | 0 |
| liquidationId, jAmounts | fijo | NULL |

Reglas de carga y rechazo / excepciones (LossCession y partes):

- Solo inserta. Un movimiento que ya tiene LossCession para esa cesión no se toca.
- Cesiones con proporción 0 no generan fila. Coberturas sin cesión no generan reaseguro.
- Orden: ocurrencia, movimiento, cesión.
- Trazabilidad en `mig9.LossCesion` (`payoutId`, `cessionId`, `lossCessionId`). No hay estados de rechazo.

---

### Formularios del siniestro — dbo.Claim.jCustomForms

Origen SIS9: `SisGlobal_AG01.dbo.MSiniestros` por `NSiniestro`; cruce con `mig9.Siniestro` (estado OK) → `Claim.id`. El módulo reemplaza `jCustomForms` completo con tres secciones: `InformacionResumenDelReclamo`, `Detalle del Siniestro` y `ObjetosAfectados`. Las dos primeras usan la plantilla `scripts/plantillas/claim_forms.json`.

#### Sección InformacionResumenDelReclamo

| Campo SIS11 | Origen SIS9 (tabla.campo o expresión) | Regla / transformación |
|---|---|---|
| culpable | MSiniestros.Culpabilidad | Casilla marcada si el valor es verdadero |
| posibleRecupero | MSiniestros.PosibleRecupero | Casilla marcada si es verdadero |
| perdidaTotal | MSiniestros.PT | Casilla marcada si es verdadero |
| tipoPerdida | MSiniestros.TipoPerdidaTotal | CL → COLISION · IC → INCENDIO · ID → INUNDACION · RB → ROBO · RH → HURTO. Debe existir en `GenericCatalog` (módulo `Claims`, catálogo `TipoPerdida`); si no, vacío |
| formatoTransito | MSiniestros.formpolicivo | Texto directo |
| conductor | MSiniestros.Quien | Texto directo |
| asegurador, pagador, otro | fijo | Sin marcar (SIS9 no conserva cuál opción se eligió) |
| edadConductor | MSiniestros.EdadConductor | Solo si es mayor a 0 |
| cmbProvincia | MSiniestros.cdgoest1 | El código, si existe en `StateCatalog` (país 591); si no, vacío |
| cmbMunicipio | MSiniestros.cdgociu1 | El código, si existe en `CityCatalog` para esa provincia; si no, vacío |
| lugar | MSiniestros.Lugar | Texto directo |
| fechaAudiencia | MSiniestros.fechaaud | `yyyy-MM-dd`. Años anteriores a 1990 se descartan |
| lugarAudiencia | MSiniestros.lugaraud | Texto directo |
| fechaVencimientoLicencia | MSiniestros.fVencimientoLicencia | `yyyy-MM-dd`. Años anteriores a 1990 se descartan |
| numeroLicencia | MSiniestros.NroLicenciaConductor | Texto directo |

#### Sección Detalle del Siniestro

| Campo SIS11 | Origen SIS9 (tabla.campo o expresión) | Regla / transformación |
|---|---|---|
| hiddenAjustador | MSiniestros.ajustador | Id del contacto SIS11 del ajustador (`mig9.Contacto.id11`) |
| ajustadorName | MSiniestros.ajustador | Nombre completo del contacto SIS11 (nombre, segundo nombre y apellidos) |
| ajustadorEmail | MSiniestros.ajustador | Correo del contacto SIS11 |
| tipoReclamante | MSiniestros.tiposin | 1 → Afectado · 2 → Asegurado · 3 → Tercera Persona |
| descripcion | MSiniestros.Observaciones | Texto directo (observaciones adicionales) |
| inspectorName, inspectorEmail, hiddenInspector, cetiAutoridad, loteCargaMasiva | fijo | Vacío (sin origen en SIS9) |

Reglas de carga y rechazo / excepciones (`mig9.SiniestroForm.estado`):

- `PENDIENTE` preparado · `OK` aplicado al Claim · `ERROR` con motivo: `jCustomForms no es JSON válido` o `El Claim no existe` (el Claim no existe o su `externalId` no es `SIS9-<NSiniestro>`).
- Siniestros no migrados se omiten. Un siniestro ya aplicado (`OK`) no se vuelve a preparar.
- Avisos que no bloquean: provincia o ciudad sin equivalencia, tipo de pérdida total sin equivalencia, ajustador sin contacto SIS11, hora del siniestro no interpretable u omitida por superar la notificación.
- Junto con el formulario se actualizan `Claim.occurrence` y `Claim.description` (ver sección Siniestro).

### Objetos afectados — dbo.Claim.jCustomForms (sección ObjetosAfectados)

Origen SIS9: `GlobalSIS_AG01.dbo.VhAfectadoSin` (clave `cobjeto`) por `NSiniestro`. Catálogos de apoyo: `mamarcas`, `mamodelo`, `matipos`, `macodigos`.

Cada objeto es un elemento del arreglo con:

| Campo SIS11 | Origen SIS9 (tabla.campo o expresión) | Regla / transformación |
|---|---|---|
| key | — | `AffectedObject_<coverageId>_<formId>_<n>` (n = consecutivo por cobertura y formulario dentro del siniestro) |
| coverageId | VhAfectadoSin.ccobertura | Cobertura de la póliza SIS11 (`mig9.HomCobertura` por producto; si no, el mismo código) |
| formId, formName | regla de configuración | Formulario resuelto por `CustomClaimAffectedObjectConfig` |
| description | regla de configuración | `Description` de la regla; si no tiene, el nombre del formulario |
| fields | VhAfectadoSin | Los controles del formulario SIS11 (`dbo.Form.json`) con su valor, según las tablas por tipo de objeto de abajo |

#### Regla de CustomClaimAffectedObjectConfig (qué formulario usa cada objeto)

1. Reglas activas (`Active` = true, `FormId` numérico) con el mismo `Lob` de la póliza, y `ProductCode` / `CoverageCode` iguales a los de la póliza y la cobertura o `*`.
2. Gana la más específica: producto exacto pesa 2, cobertura exacta pesa 1.
3. Entre las que empatan se elige la compatible con el tipo de objeto SIS9 (`VhAfectadoSin.tipoObjeto`), según el nombre del formulario:

| tipoObjeto SIS9 | Familia | El nombre del formulario contiene |
|---|---|---|
| 2, 5 | Vehículo | `Automovil` |
| 1, 6 | Persona | `Persona` |
| 3, 8 | Inmueble / bienes | `Inmueble`, o es `CustomClaimAffectedObjectForm` |
| 7 | Fianza | `Bond` |
| 10, 11 | Colectivo de vida | `Colectivo` |
| 14 | Fraude de tarjeta | `Fraude` |
| 4 y cualquier otro | Genérico | ninguno de los anteriores |

4. Vehículo con varios candidatos: tipo 5 (asegurado) usa el formulario cuyo nombre contiene `Asegurado`; tipo 2 (tercero) el que no. Persona con varios candidatos: tipo 6 usa el que contiene `Asegurad`.
5. Si ninguno es compatible pero la cobertura tiene un único formulario configurado, se usa ese (formulario genérico: la descripción va al primer control cuyo nombre contiene `escrip`).

#### Campos comunes a todos los tipos

| Campo SIS11 | Origen SIS9 (tabla.campo o expresión) | Regla / transformación |
|---|---|---|
| oaContactId / asegContactId / ownerContactId / colContactId | VhAfectadoSin.cci_rif | Id del contacto SIS11 (`mig9.Contacto.id11`). Si no cruza queda vacío y el código en `sinDestino._contactoNoResuelto` |
| oaPolicyId / asegPolicyId | — | Id de la póliza SIS11 del siniestro, solo para tipos 5 y 6 (objeto o persona asegurados) |

#### Vehículo (tipoObjeto 2 y 5)

| Campo SIS11 | Origen SIS9 (tabla.campo o expresión) | Regla / transformación |
|---|---|---|
| oaPropietario | VhAfectadoSin.vhxpropietario | Texto directo |
| oaCod | VhAfectadoSin.vhIdPropietario | Texto directo |
| cmbMarca | VhAfectadoSin.vhmarca | El código, si existe en la tabla `tbMarcas` (ramo, marca); si no, la descripción `mamarcas.xmarca` |
| cmbModelo | VhAfectadoSin.vhmodelo | El código, si existe en `tbModelos` (ramo, marca, modelo); si no, la descripción `mamodelo.xmodelo` |
| cmbtipo | VhAfectadoSin.vhtipoAuto | El código, si existe en `tblTipoPorRamo`; si no, la descripción `matipos.xtipo` |
| cmbUsoAuto | VhAfectadoSin.vhuso | El código, si existe en `tblUsoPorRamo`; si no, vacío |
| tbplaca | VhAfectadoSin.vhxplaca | Texto directo |
| tbVIN | VhAfectadoSin.vhvin | Texto directo |
| txtAnioAuto | VhAfectadoSin.vhcano | Sin decimales; 0 y -1 = vacío |
| txtColorAuto | VhAfectadoSin.vhcolor | Texto directo |
| tbseriemotor | VhAfectadoSin.vhxseriemot | Texto directo |
| tbseriechasis | VhAfectadoSin.vhxseriecar | Texto directo |
| oaConductor | VhAfectadoSin.nombreConductor | Texto directo |
| tbextras | VhAfectadoSin.vhxobservacion | Texto directo |

#### Persona (tipoObjeto 1 y 6)

| Campo SIS11 | Origen SIS9 (tabla.campo o expresión) | Regla / transformación |
|---|---|---|
| asegNombre | VhAfectadoSin.cvnombre + cvapellido | Concatenados con espacio |
| asegCedula | VhAfectadoSin.cvcedula | Texto directo |
| asegSexo | VhAfectadoSin.cvsexo | Solo `M` o `F`; otro valor queda vacío |
| asegEstadoCivil | VhAfectadoSin.cvestadocivil | C → 1 · D → 2 · M → 3 · N → 4 · P → 5 · S → 6 · U → 7 · V → 8 |
| asegMotivo | VhAfectadoSin.cvobservacion | Texto directo |

#### Inmueble / bienes (tipoObjeto 3 y 8)

| Campo SIS11 | Origen SIS9 (tabla.campo o expresión) | Regla / transformación |
|---|---|---|
| ownerName | VhAfectadoSin.vhxpropietario | Texto directo |
| ownerIdNumber | VhAfectadoSin.vhIdPropietario | Texto directo |
| countryCode | VhAfectadoSin.nbpais | El código, si existe en `CountryCatalog` |
| provinceCode | VhAfectadoSin.nbprovincia | El código, si existe en `StateCatalog` (país 591) |
| cityCode | VhAfectadoSin.nbdistrito | El código, si existe en `CityCatalog` para esa provincia |
| corregimientoCode | VhAfectadoSin.nbcorregimiento | El código, si existe en `SectorCatalog` |
| description | VhAfectadoSin.nbdescripcion, nbdetalledir | Primer valor disponible entre `nbdescripcion`, `vhxobservacion` y `cvobservacion`, más ` · ` y `nbdetalledir` |

#### Fianza y genérico (tipoObjeto 7, 4 y otros)

| Campo SIS11 | Origen SIS9 (tabla.campo o expresión) | Regla / transformación |
|---|---|---|
| txtDescripcion (o el primer control de descripción del formulario) | VhAfectadoSin.nbdescripcion, nbdetalledir | Misma expresión de descripción que en inmueble |
| Otros controles del formulario | VhAfectadoSin | Se llenan solo si su nombre coincide con alguno de los controles listados en las otras tablas |

#### Colectivo de vida (tipoObjeto 10 y 11)

En este tipo SIS9 reutiliza las columnas de vehículo con otro significado.

| Campo SIS11 | Origen SIS9 (tabla.campo o expresión) | Regla / transformación |
|---|---|---|
| colAsegurado | VhAfectadoSin.cvnombre | Texto directo |
| colCedula | VhAfectadoSin.cvcedula | Texto directo |
| colSexo | VhAfectadoSin.cvsexo | Solo `M` o `F` |
| colEdad | VhAfectadoSin.qedad | Número |
| colFechaNacimiento | VhAfectadoSin.vhxseriemot | `yyyy-MM-dd` |
| colNoSis | VhAfectadoSin.vhvin | Texto directo |
| colNoCobis | VhAfectadoSin.vhxplaca | Texto directo |
| colProvincia | VhAfectadoSin.nbprovincia | El código, si existe en `StateCatalog` |
| colFechaNotificacion | VhAfectadoSin.vhcolor | `yyyy-MM-dd` |
| colTipoPrestamo | VhAfectadoSin.vhtipoAuto | Opción del control o de la tabla `tbTipoPrestamoColectivo` con el mismo código, o cuya etiqueta coincide con la descripción SIS9 (`macodigos`, sinónimo `itipoprestamo`) |
| colMonto | VhAfectadoSin.cvobservacion | Número |
| colLetra | VhAfectadoSin.vhcano | Número |
| colSaldo | VhAfectadoSin.vhxseriecar | Número |
| colRazonFallecimiento | VhAfectadoSin.vhxobservacion | Texto directo |
| colEdadIngreso | VhAfectadoSin.vhmarca | Número |
| colFallecimiento | VhAfectadoSin.nbdistrito | Edad de fallecimiento, número |
| colFechaFallecimiento | VhAfectadoSin.cvapellido | `yyyy-MM-dd` |
| colNroPrestamo | VhAfectadoSin.nbdescripcion | Texto directo |
| colFechaInicioPrestamo | VhAfectadoSin.nbdetalledir | `yyyy-MM-dd` |
| colFechaFinPrestamo | VhAfectadoSin.vhIdPropietario | `yyyy-MM-dd` |
| colSucursal | VhAfectadoSin.vhuso | El código, si existe en `Branch.code` |
| colCausaFallecimiento | VhAfectadoSin.vhmodelo | Opción del control o de `tbCausaFallecimiento` por código o por descripción SIS9 (`macodigos`, sinónimo `causaf`) |
| colDescripcion | VhAfectadoSin.vhxobservacion | Texto directo |

#### Fraude de tarjeta (tipoObjeto 14)

| Campo SIS11 | Origen SIS9 (tabla.campo o expresión) | Regla / transformación |
|---|---|---|
| colAsegurado, colCedula, colSexo, colEdad, colFechaNacimiento, colNoSis, colNoCobis, colProvincia | (igual que colectivo de vida) | Mismas columnas y reglas |
| colTipoTarjeta | VhAfectadoSin.vhcolor | Opción del control por código o por descripción SIS9 (`macodigos`, sinónimo `itipoTarjetaS`) |
| colCantTransacciones | VhAfectadoSin.vhtipoAuto | Número |
| colMonto | VhAfectadoSin.vhxseriecar | Número |
| colComercios | VhAfectadoSin.vhxobservacion | Texto directo |
| colTarjetaHabiente | VhAfectadoSin.vhmarca | Opción por código o descripción (`macodigos`, sinónimo `itipotarhabitr`) |
| colTipoTransaccion | VhAfectadoSin.nbdistrito | Opción por código o descripción (`macodigos`, sinónimo `itipotarR`) |
| colLugarSiniestro | VhAfectadoSin.vhuso | Opción por código o descripción (`macodigos`, sinónimo `itipoLugarS`) |
| colDescripcion | VhAfectadoSin.vhxobservacion | Texto directo |

Reglas de carga y rechazo / excepciones (`mig9.SiniestroObjeto.estado`, una fila por objeto SIS9):

- `CARGADO`: el objeto entró en `ObjetosAfectados` (quedan `formId`, `coverageId` y `llave`).
- `SIN_REGLA`: no hay regla activa en `CustomClaimAffectedObjectConfig` para el lob, producto y cobertura. **Los ramos sin regla no se cargan.**
- `SIN_COBERTURA`: la cobertura del objeto no existe en la póliza SIS11.
- `SIN_SINIESTRO`: el siniestro no se migró a SIS11.
- `TIPO_AMBIGUO`: hay varios formularios posibles y ninguno corresponde al tipo de objeto.
- Los objetos no cargados conservan todos sus valores de origen en `mig9.SiniestroObjeto.sinDestino`. En los cargados, ahí quedan los valores SIS9 que no tienen control en el formulario y los códigos de catálogo sin equivalencia (`_codigosSinEquivalencia`).
- Un código sin equivalencia en un control de selección deja el control vacío; no rechaza el objeto.
- Las fechas van como `yyyy-MM-dd`; años anteriores a 1905 se descartan.
- No se crea `oaInsuredObjectId` ni la relación `CustomClaimAffectedObjects`.

---

### Comentarios de siniestro — dbo.Comment

Origen SIS9: `SisGlobal_AG01.dbo.DComentarioSin` (clave `NSiniestro` + `comenta`). Cruce: `NSiniestro` → `mig9.Siniestro` (estado OK) → `Claim` (verificado con `externalId = 'SIS9-<NSiniestro>'`) → póliza del reclamo. Usuarios: `SisGlobal_AG01.dbo.acceso` y `GlobalSIS_AG01.dbo.maentes`.

| Campo SIS11 | Origen SIS9 (tabla.campo o expresión) | Regla / transformación |
|---|---|---|
| lifePolicyId | DComentarioSin.NSiniestro | `Claim.lifePolicyId` del reclamo migrado. `Comment` no tiene relación con `Claim`, solo con la póliza |
| message | DComentarioSin.Comentario | `'[Siniestro <Claim.code>] '` + texto completo, sin recortar. El prefijo lleva el código del reclamo SIS11 (`R-<ramo>-<csinies_ref>`), no el `NSiniestro` |
| created | DComentarioSin.fingreso | `fingreso` + 5 horas. Nunca la fecha de carga |
| user | DComentarioSin.cusuario | 1) `Usr.email` del usuario equivalente (`mig9.UsuarioSis9`: por correo igual, o cargado a mano); 2) el login SIS9 (`acceso.Usuario`); 3) `'SIS9-<cusuario>'`; 4) NULL si `cusuario` es vacío o 0 |
| likes, contactId, accountId, cardId | fijo | NULL |

Datos de SIS9 sin destino (quedan solo en `mig9.ComentarioSiniestro`): `comenta`, `fultmod`, `cusuariomod`, `cusuarioauto`, `ccategoria`, `ccategoriamod`, `ccategoriaauto`, `cpoliza`, `fanopol`, `fmespol`, `cnpoliza`, `cnpoliza_mae`, `cpoliza_mae`.

Reglas de carga y rechazo / excepciones (`mig9.ComentarioSiniestro.estado`):

- `PENDIENTE` extraído · `OK` Comment creado (`commentId`).
- `SIN_SINIESTRO`: el siniestro no está en `mig9.Siniestro`, no quedó OK o su Claim no existe. Se reintenta al relanzar.
- `SIN_POLIZA`: el Claim migrado no tiene póliza.
- `SIN_TEXTO`: comentario vacío en SIS9.
- `SIN_FECHA`: `fingreso` vacío (no se sustituye por la fecha de carga).
- Origen del usuario en `usuarioOrigen`: `USR11`, `LOGIN9`, `CODIGO9` o `SIN_USUARIO`.
- Validaciones que no bloquean: `vigencia9` (`IGUAL`, `DIFIERE_VIGENCIA`, `DIFIERE_POLIZA`, `SIN_SINIESTRO9`: póliza y vigencia del comentario contra `MSiniestros`) y `polizaIgual` (`cpoliza` del comentario contra la póliza SIS11 del reclamo).
- Orden: `fingreso`, `NSiniestro`, `comenta`. Idempotente: no duplica al relanzar.
- Control posterior a la inserción: si póliza, fecha o longitud del mensaje no coinciden con el staging, se revierte el rango completo.

---

### Categorías del catálogo de partes — dbo.Cpt (nivel 1)

Origen SIS9: `GlobalSIS_AG01.dbo.macodigos` con `xsinonimo = 'TIPOLINEA'` (clave `ccodigo`).

| Campo SIS11 | Origen SIS9 (tabla.campo o expresión) | Regla / transformación |
|---|---|---|
| code | macodigos.xdescripcion_l | La descripción en mayúsculas y sin espacios sobrantes (los códigos SIS9 0 a 6 chocan con códigos de partes). Equivalencia en `mig9.OcCategoria` (`cat9` → `code11`) |
| description, longDescription | macodigos.xdescripcion_l | Texto directo |
| category | fijo | Parámetro `oc.providerSubType` (`MOTOR`) |
| level | fijo | 1 |
| parent | fijo | NULL |
| averageCost, expectedCost | fijo | 0 |

### Partes (artículos) — dbo.Cpt (nivel 0)

Origen SIS9: `SisGlobal_AG01.dbo.mpartes` (clave `Nlinea`); categoría por `Tipolinea` = `macodigos.ccodigo`.

| Campo SIS11 | Origen SIS9 (tabla.campo o expresión) | Regla / transformación |
|---|---|---|
| code | mpartes.Nlinea | El número como texto |
| description, longDescription | mpartes.Descripcion | Una sola línea, máximo 256 caracteres |
| parent | mpartes.Tipolinea | `code` de la categoría SIS11 |
| category | fijo | Parámetro `oc.providerSubType` (`MOTOR`) |
| level | fijo | 0 |
| averageCost, expectedCost | fijo | 0 |

Reglas de carga y rechazo / excepciones (catálogo):

- El procedimiento respalda `Cpt` completo en `mig9.OcCptRespaldo`, lo borra y lo recarga desde SIS9 (`@limpiar = 1`). Con `@limpiar = 0` solo agrega lo que falte.
- Se conservan (o se crean) la categoría `IMPUESTOS` y el artículo `ITBMS` (`ITBMS 7%`).
- No limpia si `Cpt` tiene filas que lo referencian (`ServiceOrder`, `AppraisalService`, `DiagProcedure`, `Procedure`, `ProviderPrice`) o si hay órdenes `RepairOrder` nativas.
- Categoría en `ERROR`: descripción vacía, repetida, numérica o igual a `IMPUESTOS` / `ITBMS`.
- Parte `SIN_CATEGORIA`: su `Tipolinea` no existe en `macodigos` TIPOLINEA; no se carga.
- `mpartes.Fuerte`, `Medio` y `Leve` no tienen destino: quedan en `mig9.OcParte`. `macodigos.iestado` (vigencia) tampoco: todo queda seleccionable.

### Proveedor del taller — dbo.Provider

Origen SIS9: `MOCompra.CdgoTaller` (= `maentes.cci_rif`). Solo se crea si el taller de una orden no tiene `Provider`.

| Campo SIS11 | Origen SIS9 (tabla.campo o expresión) | Regla / transformación |
|---|---|---|
| code | MOCompra.CdgoTaller | El código como texto |
| contactId | MOCompra.CdgoTaller | `mig9.Contacto.id11` |
| legalId | — | Del contacto SIS11: `nif`; si no, `cnp`; si no, `passport` |
| name | — | Nombre completo del contacto SIS11 |
| providerType | — | `7` (Taller Mecánico) si el contacto tiene rol `WOR`; `5` (Proveedor de Repuestos) si tiene `REP`; si no, NULL |
| providerSubType | fijo | Parámetro `oc.providerSubType` (`MOTOR`) |
| active | fijo | 1 |
| priority | fijo | 0 |

### Órdenes de compra / reparación — dbo.RepairOrder

Origen SIS9: `SisGlobal_AG01.dbo.MOCompra` (clave `Oc`), líneas en `DOCompra` (por `Oc` y `NSiniestro`), pagos en `DPagosSin` con `OrdenCompra > 0`. Cruce con el siniestro: `NSiniestro` → `mig9.Siniestro.claimId`; si no, `Claim.externalId = 'SIS9-<NSiniestro>'`.

| Campo SIS11 | Origen SIS9 (tabla.campo o expresión) | Regla / transformación |
|---|---|---|
| claimId | MOCompra.NSiniestro | Claim del siniestro migrado |
| lifePolicyId | — | `Claim.lifePolicyId` |
| requestId | MOCompra.Oc | `'<Oc con 8 dígitos>-SIS9'`. Llave de idempotencia |
| coverageId | MOCompra.ccobertura | Cobertura de la póliza del reclamo (`mig9.HomCobertura`; si no, el mismo código) |
| providerCode | MOCompra.CdgoTaller | Código del `Provider` del taller |
| currency | — | Moneda de la póliza SIS11 |
| status | MOCompra.estado | Homologación (tabla abajo) |
| total | MOCompra.Total | Directo, a 2 decimales |
| approvedAmount | MOCompra.Total | Igual a `total` salvo en borrador (`DRAFT`), que queda NULL |
| settledAmount | DPagosSin.Pago | Suma de los pagos vigentes (`estatus` V) con `OrdenCompra = Oc` del mismo siniestro |
| jLines | DOCompra, mpartes | Arreglo de líneas (tabla abajo) |
| notes | MOCompra.xretira, Najuste, ccerti, Deducible, Importe, Totallet | JSON `{"entregarEn": xretira, "notas": "OC SIS9 N° <Oc> · ajuste <Najuste> · objeto <ccerti> · deducible <Deducible> · pago aseguradora <Importe> · <Totallet>"}` (deducible y pago solo si tienen valor) |
| created | MOCompra.fingreso | Primer valor disponible entre `fingreso`, `fsolicitud`, `fentrega`, `fpagada`; + 5 h |
| confirmedOn | MOCompra.fingreso | Igual a `created`; NULL en borrador |
| user, confirmedBy | fijo | Parámetro `oc.user` (`SUPERVISOR`); `confirmedBy` NULL en borrador |
| closedOn | DPagosSin.Fecha / MOCompra.fpagada / MOCompra.Totallet | `LIQUIDATED`: fecha del último pago vigente, o `fpagada`, o la de creación; + 5 h. `CANCELLED`: fecha del texto `Orden Anulada por Usuario: …, Fecha: …` de `Totallet`, + 5 h (NULL si no la trae) |
| closeReason | MOCompra.Totallet | Solo anuladas: el texto de anulación + ` (SIS9)`; si no lo trae, `Anulada en SIS9 (MOCompra.estado = AN, sin motivo ni fecha registrados)` |
| jDocs, processId, entityState | fijo | NULL |

Homologación del estado (`MOCompra.estado` → `RepairOrder.status`):

| Estado SIS9 | Condición | status SIS11 |
|---|---|---|
| AN | — | CANCELLED |
| PA | Tiene pago vigente por `OrdenCompra`, o el total es ≤ 0 (nota de crédito) | LIQUIDATED |
| PA | Sin pago vigente | ACTIVE (marca `PA_SIN_PAGO_VIGENTE`) |
| PE | Total > 0 | ACTIVE |
| PE | Total ≤ 0 | DRAFT (marca `PE_TOTAL_NO_POSITIVO`) |
| Otro (p. ej. NA) | — | Excepción `SIN_ESTADO` |

#### Líneas de la orden — RepairOrder.jLines

Origen SIS9: `SisGlobal_AG01.dbo.DOCompra` en orden de `Nlinea`, con `mpartes` por `Nlinea`.

| Campo SIS11 | Origen SIS9 (tabla.campo o expresión) | Regla / transformación |
|---|---|---|
| num | DOCompra.Nlinea | Consecutivo en orden de `Nlinea` |
| categoryCode | mpartes.Tipolinea | `code` de la categoría SIS11 |
| cptCode | DOCompra.Nlinea | `code` de la parte (= `Nlinea`) |
| description | mpartes.Descripcion | Texto directo |
| qty | DOCompra.cantidad | 0 si está vacío |
| quotedPrice | DOCompra.cotizac | A 2 decimales |
| publicPrice | DOCompra.cotizaini | Solo si `cotizac` ≥ 0 y `cotizaini` > 0; si no, NULL |
| agreedPrice | fijo | NULL |
| priceSource | DOCompra.cotizac | `AJUSTE` si el precio es negativo; si no, `MANUAL` |
| overAgreed | fijo | false |
| overPublic | DOCompra.cotizac, cotizaini | true si `cotizac` > `cotizaini` (ambos válidos) |
| total | DOCompra.cantidad × cotizac | A 2 decimales |
| Línea adicional ITBMS | MOCompra.Igv, porcigv, Subtotal | Solo si `Igv` ≠ 0: `categoryCode` `IMPUESTOS`, `cptCode` `ITBMS`, `description` `'ITBMS <tasa>%'`, `qty` 1, `quotedPrice` = `total` = `Igv`, `priceSource` `MANUAL`, `taxRate` = `porcigv / 100`, `taxBase` = `Subtotal`. Tasa e importe históricos, nunca se recalculan |

Datos de SIS9 sin columna nativa (quedan en staging `mig9.OcOrden` / `mig9.OcLinea`): `mdescuento`, `Deducible`, `Coaseguro`, `porccoaseguro`, `Importe`, `Najuste`, `ccerti`, `fentrega`, `fsolicitud`, `tipoliq`, `Monedacot`, `cramo`, `atendida`. Deducible, pago de la aseguradora, ajuste y objeto van además en `notes`.

Reglas de carga y rechazo / excepciones (`mig9.OcOrden.estado`, se evalúan en este orden):

- `SIN_ESTADO`: estado SIS9 sin equivalencia (solo PE, PA, AN).
- `SIN_RECLAMO`: el siniestro no tiene Claim en SIS11.
- `SIN_COBERTURA`: la cobertura no existe en la póliza del reclamo.
- `SIN_PROVEEDOR`: el taller no tiene contacto SIS11, o ya existe un `Provider` con ese código y otro contacto.
- `SIN_LINEAS`: la orden no tiene líneas en `DOCompra`.
- `SIN_PARTE`: alguna línea tiene una parte o categoría sin equivalencia en el catálogo.
- `OK` grabada (`repairOrderId`) · `SIMULADO_OK` · `ERROR` (falla del rango, con el mensaje).
- Marcas de revisión que no bloquean (`mig9.OcOrden.revisar`): `ITBMS_TASA` (tasa distinta a la vigente, parámetro `oc.itbmsVigente` = 7), `ITBMS_IMPORTE`, `SUBTOTAL_NO_CONCILIA`, `TOTAL_NO_CONCILIA`, `NOTA_CREDITO`, `AJUSTES_NEGATIVOS`, `DEDUCIBLE`, `PA_SIN_PAGO_VIGENTE`, `PE_TOTAL_NO_POSITIVO`, `PAGO_DISTINTO_TOTAL`, `COBERTURA_SIN_RESERVA`.
- Requiere el catálogo de partes ya grabado. Orden: `MOCompra.Oc` ascendente.

### Liquidación de la orden — dbo.RepairOrderSettlement (y enlace del pago)

Origen SIS9: `SisGlobal_AG01.dbo.DPagosSin` con `OrdenCompra > 0` (clave `IDPago`). No crea pagos nuevos: enlaza el movimiento `LifeCoveragePayout` ya migrado con la orden.

| Campo SIS11 | Origen SIS9 (tabla.campo o expresión) | Regla / transformación |
|---|---|---|
| repairOrderId | DPagosSin.OrdenCompra | Orden ya grabada |
| type | fijo | `PAYMENT` |
| amount | DPagosSin.Pago | Importe del pago |
| status | fijo | `CONFIRMED` |
| payoutId | — | Movimiento `LifeCoveragePayout` ubicado: mismo Claim, tipo `IN`, mismo importe y misma fecha al segundo (tal cual o + 5 h), sin asociación previa |
| claimPaymentId | — | `ClaimPayment` de ese movimiento |
| created, confirmedOn | — | Fecha del movimiento SIS11 |
| user, confirmedBy | fijo | Parámetro `oc.user` (`SUPERVISOR`) |
| invoiceNumber, invoiceDate, reason | fijo | NULL |
| LifeCoveragePayout.jAffectedObjects | — | `[{"key": "RepairOrder_<id>", "associationType": "REPAIR_ORDER", "repairOrderId", "description": "Orden de compra RO-<id>", "provider", "totalQuoted", "coverageId"}]` |

Reglas de carga y rechazo / excepciones (`mig9.OcPago.estado`):

- `OK` enlazado (`payoutId`, `settlementId`).
- `ES_GASTO`: gasto (`DGastoSin`) con orden; queda como gasto del reclamo, sin asociación a la orden.
- `NO_VIGENTE`: pago anulado en SIS9.
- `SIN_ORDEN`: la orden no está grabada en SIS11.
- `SIN_PAGO_SIS11`: no hay movimiento `IN` libre del reclamo con el mismo importe y fecha.
- `AMBIGUO`: varios pagos SIS9 con igual siniestro, fecha e importe que no se pueden emparejar uno a uno (o son de órdenes distintas).

---

### Comunicaciones del siniestro

No existe migración de comunicaciones del siniestro. `scripts/migrar_comunicaciones.py` y `sql/06_mig9_comunicaciones.sql` cargan teléfonos y correos de **contactos** (`maentes` → `ContactPhone` / `ContactEmail`); no leen ninguna tabla de siniestros ni escriben nada ligado a `Claim`. Corresponde a la parte de contactos.

---

### Puntos no verificados en código

- Catálogos de SIS11 a los que apuntan los valores fijos: significado de `LifeCoveragePayout.status` 0 / 1 / 3, de `ClaimPayment.paymentType` `10` / `1` y de los `Salvage.type` 0 a 5 (el código solo trae el nombre del concepto SIS9 en comentarios) — (no verificado en código).
- Qué controles tiene cada formulario de objeto afectado en SIS11: el código lee la definición de `dbo.Form` en ejecución. Las tablas por tipo de objeto listan los controles que el código sabe llenar; cuáles existen realmente en cada formulario — (no verificado en código).
- Qué reglas tiene `CustomClaimAffectedObjectConfig` y, por tanto, qué ramos quedan `SIN_REGLA` — (no verificado en código; depende de los datos de SIS11).
- Qué tablas de siniestros reciben el +5 h de `sp_AjustarHoras`: las descubre en la base por tener columna `lifePolicyId`, `claimId` o `changeId`. Si `Proceso`, `ProcesoPaso`, `LossCession` y `LossCessionPart` quedan ajustadas — (no verificado en código). El ajuste filtra por `mig9.Lote.estado = 'OK'`: los siniestros de pólizas en `YA_EXISTE` no entran.
- `LossCession.claimOccurrence` copia `Claim.occurrence` en el momento de ejecutar el reaseguro; si ese valor ya tiene o no el +5 h depende del orden de ejecución — (no verificado en código).
- Los estados 0, 3, 8 y 9 de `StatSin` (modo histórico) no tienen fila en `mig9.HomEstadoSiniestro` dentro de `sql/00_mig9_esquema.sql`; si se agregan por otro script — (no verificado en código).
- `Claim.insuredEvent`: el extractor no envía evento propio, así que siempre se usa el del ramo. Si existe otra homologación de evento fuera de estos archivos — (no verificado en código).

---

# Parte C. Cobranza, contabilidad, catálogos y reaseguro

Levantado del código de la migración (carpetas `sql/`, `scripts/`, `servidor/`, `correcciones_generales/`). Donde el código no permite afirmar algo se marca "(no verificado en código)".

### Reglas globales de esta parte

| Regla | Cómo queda en el código |
|---|---|
| Fechas +5 horas (UTC) | **Cobranza y contabilidad NO llevan +5 h**: `Transfer`, `Allocation`, `TransferWorkspace`, `Transaction` se graban con la fecha de SIS9 tal cual, y `mig9.sp_AjustarHoras` (correcciones_generales) las excluye expresamente (`@excluir = Contact, Transaction, TransactionLine, Transfer, Allocation, AllocationInstallment, TransferWorkspace`; la cabecera dice "cobranza y contabilidad, por confirmar"). **Sí llevan +5 h**: `Batch.created` / `Batch.launched` (remesas), `AccountMov.date` y la fecha del `Transfer` de respaldo (primas en depósito). `Contract.effectiveDate` / `endDate` se graban sin +5 h. |
| Orden ascendente | Cobros: por fecha de caja, caja y `cpago` (ventanas mensuales). Asientos: meses en serie, `INSERT ... ORDER BY fecha, numecomp`. Remesas: por `nremesa`. Depósitos: por `ftransaccion, ntranpdp`. Contratos: por `fDesde`, serie, ramo, contrato. Catálogos: filas nuevas al final, por código. |
| Monedas | `mig9.HomMoneda`: `B/` → USD, `$` → USD, `€` → EUR. |
| Formas de pago | `mig9.HomFormaPago` (`adpoliza.cforcob` → `PaymentMethodCatalog.code`): -1 OT, 7 FAC, 8 CPR, 9 VGB, 10 OVI, 11 DSC, 12 "1" (efectivo), 13 ACH, 14 FIN, 15 PRO, 16 TF, 17 CH, 18 PBC, 19 CPC, 20 PMR, 21 DEP, 22 PBN, 23 CPB, 24 TCD. Sin homologación: parámetro `paymentMethod.default` = OT. |
| Póliza migrada | Toda referencia a póliza pasa por `mig9.Lote` (`clave9` = `adpoliza.cproces`, estado OK / YA_EXISTE, `lifePolicyId`). |
| Simulación | Todos los procedimientos tienen `@dryRun` (inserta, cuadra y ROLLBACK). |

---

## 1. Cobranza

Alcance cargado: cobros con fecha de caja desde 2023-01-01 (`extraer_cobranza.py --desde 2023-01-01 --destino bd`, sin `--sin-documento`). Solo se exportan documentos con al menos una línea de una póliza migrada. No se generan asientos, ni Transfer internos PREMIUMPAY, ni AccountMov.

Parámetros `mig9.Parametro` de cobranza: `cobranza.incomeType` = 32, `cobranza.cuentaCaja` = 453, `cobranza.sourceExternal` = BPUSD, `cobranza.user` = SUPERVISOR, `cobranza.branch` = 1, `cobranza.nparticiones` = 8.

### Caja — dbo.TransferWorkspace

Origen SIS9: GlobalSIS_AG01.dbo.cbcaja (clave `csucur, ccajero, fcaja, ccaja`), cruzada con la caja del movimiento `cbmovcaj_e`. Staging `mig9.CobCaja` (`cajaK` = `<csucur>-<ccajero>-<yyyymmdd>-<ccaja>`). Una fila por caja, creada con el primer cobro que la usa.

| Campo SIS11 | Origen SIS9 (tabla.campo o expresión) | Regla / transformación |
|---|---|---|
| user | cbcaja.ccajero → mig9.Cajero.user11 | Cajero mapeado a `Usr` por correo (`maentes.xemail` = `Usr.name` o `Usr.email`) o a mano (`origen = MANUAL`). Sin usuario: `cobranza.user`. |
| date | cbcaja.fcaja | Solo fecha (yyyy-mm-dd), **sin +5 h**. |
| branchCode | cbcaja.csucur | Si existe `Branch.code` = csucur se usa; si no, `cobranza.branch` (1). |
| closed | cbcaja.istatcaja | `A` → 0 (abierta); cualquier otro → 1 (cerrada). Movimiento sin fila en `cbcaja`: se crea la caja abierta (0). |

Reglas de carga y rechazo / excepciones:
- Caja del cobro que no está en `mig9.CobCaja`: el cobro queda ERROR "Caja SIS9 no está en mig9.CobCaja".
- Pagos sintéticos (`S…`) no tienen caja: `transferWorkspaceId` NULL.

### Documento de pago — dbo.Transfer

Origen SIS9: GlobalSIS_AG01.dbo.cbmovcaj_e (movimiento de caja `imovcaja = 'CT'`, clave `cpago`) + dbo.cbrecpagos (líneas por `cpago`). Staging `mig9.Cobro` (`k9` = `P<cpago>`; sintético `S<crecibo>-<ccuota>-<yyyymmdd>` solo con `--sin-documento`). Procedimiento `mig9.sp_MigrarCobro`.

| Campo SIS11 | Origen SIS9 (tabla.campo o expresión) | Regla / transformación |
|---|---|---|
| amount | cbmovcaj_e.mcaja | Redondeado a 2 decimales. Si el movimiento no está en `cbmovcaj_e` como CT: Σ cbrecpagos.mpagado. Los reversos entran con monto negativo. |
| currency | cbmovcaj_e.cmoneda | `mig9.HomMoneda`. Sin homologación → ERROR. |
| concept | fijo | `IW` |
| sourceAccountId | fijo | NULL |
| sourceName | fijo | NULL |
| destinationAccountId | fijo | Parámetro `cobranza.cuentaCaja` (Account 453). Debe existir. |
| destinationName | fijo | `ExternalSourceCatalog.destinationAccNo` del código `cobranza.sourceExternal` (BPUSD). |
| executed | fijo | 1 |
| status | fijo | 1 |
| date | cbmovcaj_e.fcaja | Fecha de caja, **sin +5 h**. |
| allocationId | — | Id de la Allocation creada para el mismo documento. |
| sourceExternal | fijo | `cobranza.sourceExternal` (BPUSD) |
| isExternal | fijo | 1 |
| transactionCode | fijo | NULL |
| operatingAccountId | fijo | 0 |
| lifePolicyId | cbrecpagos.crecibo → adrecibos → adpoliza.cproces → mig9.Lote | Solo si todas las líneas aplicadas son de una única póliza; si el pago cubre varias, NULL. |
| incomeType | fijo | `cobranza.incomeType` (32 "Cobro Prima por Caja"). Debe existir en `IncomeTypeCatalog`. |
| transferWorkspaceId | caja del movimiento | Id del TransferWorkspace de la caja. |
| jIncomeTypeForm | ver tabla siguiente | Formulario JSON del tipo de ingreso. |
| user | cbcaja.ccajero → mig9.Cajero.user11 | Igual que la caja; si no, `cobranza.user`. |
| processIdAux | mremesas.nremesa → Batch.id | NO lo escribe la carga. Solo el paso opcional `mig9.sp_VincularTransferRemesa` (ver Remesas). |

Contenido de `Transfer.jIncomeTypeForm` (arreglo de campos; cada uno con `type, required=false, label, className='form-control', name, access=false, subtype, userData=[valor]`):

| Campo (name) | Origen SIS9 | Regla / transformación |
|---|---|---|
| clientePA (text, label "Cliente") | pagador de la primera póliza del pago | Nombre completo del `Contact` (`LifePolicy.payerId`; si no hay, `holderId`). |
| hiddenCodigoCliente (hidden) | — | `Contact.id` del pagador. |
| hiddenIdRemesa (hidden) | cbmovcaj_e.crelpago | Tal cual; vacío si no hay. |
| hiddenOrigenSIS9 (hidden) | cbmovcaj_e.cpago, cestcta | `SIS9 P<cpago> cestcta=<cestcta>` (trazabilidad). |

Reglas de carga y rechazo / excepciones (estados de `mig9.Cobro`: PENDIENTE, SIMULADO_OK, OK, ERROR):
- Documento sin ninguna línea de póliza migrada: no se extrae (aviso "documentos sin pólizas migradas (omitidos)").
- ERROR `IncomeTypeCatalog no encontrado`, `Account de caja no encontrada`, `Moneda SIS9 sin homologar`, `PaymentMethodCatalog no encontrado`.
- ERROR `Cuota SIS9 sin PayPlan en la póliza migrada (recibo/cuota)`.
- ERROR `Cuota SIS9 no cuadra con PayPlan.expected` (tolerancia 0,01).
- ERROR `Ninguna línea del pago pertenece a una póliza migrada`.
- ERROR de cuadre: Σ SplitPayment ≠ Transfer, o Σ AllocationInstallment ≠ líneas aplicadas.
- Avisos que no bloquean (columna `mensaje`): exceso sobre adrecfpago, líneas de pólizas no migradas, documento vs líneas.
- Un documento = una transacción; un deadlock se reintenta hasta 5 veces. Lo ya OK no se vuelve a cargar.

### Formas de pago del documento — dbo.SplitPayment

Origen SIS9: GlobalSIS_AG01.dbo.cbmovcaj_e (indicadores `iefe, iche, itar, iotros` y montos `mefe, mche, mtar, motros`) + adpoliza.cforcob de la primera póliza del pago.

| Campo SIS11 | Origen SIS9 (tabla.campo o expresión) | Regla / transformación |
|---|---|---|
| transferId | — | Transfer del documento. |
| paymentMethod | iefe / iche / itar / iotros | Efectivo → `1`; cheque → `CH`; tarjeta → `TCD`; otros → forma de la póliza (`adpoliza.cforcob` vía `mig9.HomFormaPago`; si no, `paymentMethod.default` OT). Una fila por forma con monto ≠ 0. |
| paymentMethodName | — | `PaymentMethodCatalog.name` del código. |
| amount | mefe / mche / mtar / motros | Si no hay ninguna forma con monto: una sola fila con la forma de la póliza por el total. Si la suma no da el total, la diferencia se suma a una de las filas. |
| conversion | fijo | 0 |
| currency | cbmovcaj_e.cmoneda | `mig9.HomMoneda`. |
| exchangeRate | fijo | 0 |
| amountEx | fijo | 0 |
| formId | fijo | NULL |
| jValues | fijo | NULL |

### Aplicación del pago — dbo.Allocation

Origen SIS9: una por documento de pago (`cbmovcaj_e.cpago`), con las líneas de `cbrecpagos` y el tope de `adrecfpago.mpagado`.

| Campo SIS11 | Origen SIS9 (tabla.campo o expresión) | Regla / transformación |
|---|---|---|
| date | cbmovcaj_e.fcaja | **Sin +5 h**. |
| automatic | fijo | 0 |
| transferAmount | cbmovcaj_e.mcaja | Monto del documento. |
| currency | cbmovcaj_e.cmoneda | `mig9.HomMoneda`. |
| differenceAmount | mcaja − Σ aplicado | Lo no aplicado a cuotas: líneas de pólizas no migradas + exceso sobre lo que `adrecfpago` marca como pagado. |
| premiumAmount | Σ aplicado | Suma aplicada a cuotas de pólizas migradas. |
| transactionDate | cbmovcaj_e.fcobro | Si falta, fcaja. **Sin +5 h**. |
| fromTransitAmount | fijo | 0 |
| supplementaryAmount | fijo | 0 |
| user | cajero mapeado | Igual que el Transfer. |
| reversalDate | fijo | NULL |
| compensationAmount | fijo | 0 |
| transferWorkspaceId | caja | Id del TransferWorkspace. |

### Aplicación por cuota — dbo.AllocationInstallment

Origen SIS9: GlobalSIS_AG01.dbo.cbrecpagos agrupado por (vigencia, `crecibo`, `ccuota`) + dbo.adrecfpago (`crecibo, ccuota, csubcuota`). Enlace con la cuota: `mig9.CuotaMap` (`cproces, crecibo, ccuota` → `numero`) → `PayPlan` (`lifePolicyId`, `numberInYear`).

| Campo SIS11 | Origen SIS9 (tabla.campo o expresión) | Regla / transformación |
|---|---|---|
| allocationId | — | Allocation del documento. |
| lifePolicyId | cbrecpagos.crecibo → adrecibos (no anulados, `iestadorec <> 'A'`) → adpoliza (`cpoliza, fanopol, fmespol`) → cproces → mig9.Lote | Si el recibo cae en varias vigencias migradas se usa la de menor cproces. |
| payPlanId | mig9.CuotaMap.numero | Número de cuota = posición de (`crecibo`, `ccuota`) ordenando las cuotas de la vigencia por `fvencimiento, crecibo, ccuota` (mismo orden con que se crearon los PayPlan). Se valida `PayPlan.expected` = Σ `adrecfpago.mcuota` (tol. 0,01). |
| moneyInAmount | cbrecpagos.mpagado (tope adrecfpago.mpagado) | "aplica" = parte de la línea que cabe en lo pagado de la subcuota, descontando lo ya aplicado por líneas anteriores (`cpago`, `csubpago`). Solo filas con aplica ≠ 0. |
| transitAmount | fijo | 0 |
| currency | cbmovcaj_e.cmoneda | `mig9.HomMoneda`. |
| dueAmount | igual a moneyInAmount | |
| compensationAmount | fijo | 0 |

### Enlace cuota ↔ cobro — dbo.PayPlan (actualización)

Origen SIS9: no aplica (se deriva de lo ya migrado). Procedimiento `mig9.sp_VincularPayPlanCobranza`; en la cadena del servidor se ejecuta con `@dryRun = 0` después de la conciliación.

| Campo SIS11 | Origen SIS9 (tabla.campo o expresión) | Regla / transformación |
|---|---|---|
| allocationId | — | Última Allocation migrada de la cuota (mayor `transactionDate`, luego mayor id) con `moneyInAmount > 0`. |
| allocationDate | Allocation.transactionDate (= cbmovcaj_e.fcobro) | Se copia sin +5 h. `sp_AjustarHoras` corre después sobre las tablas con `lifePolicyId` (PayPlan incluida) y sumaría +5 h a esta columna si es de tipo fecha-hora (no verificado en código). |

Reglas de carga y rechazo / excepciones:
- Solo cuotas con `allocationId` vacío y de pólizas con `PolicyTag.tag = 'MG9'`.
- `PayPlan.payed` / `payedDate` no se tocan (vienen de la carga de pólizas). `PayPlan.transferId` no se usa.
- `PayPlanDetail`: la cobranza no lo escribe.

### Conciliación de cobranza — mig9.sp_ConciliarCobranza (solo consulta)

| Salida | Cálculo |
|---|---|
| Por año de caja y estado | documentos, `monto9` (documento), `lineas9` (Σ líneas), `aplicado`, `sinPoliza`, `exceso`, diferencia = lineas9 − aplicado − sinPoliza − exceso, cuotas. |
| Cuotas | Σ `AllocationInstallment.moneyInAmount` de cobros OK contra `PayPlan.payed`; cuenta las que cuadran (tol. 0,01). |

### Cuenta de caja — dbo.Account (cuenta 453)

La migración no crea la cuenta de caja: usa la `Account` existente indicada en `cobranza.cuentaCaja` (453). La cadena del servidor verifica que exista antes de grabar cobros; el procedimiento rechaza el cobro si no existe.

---

## 2. Contabilidad

Alcance: todos los comprobantes emitidos (`statcomp = 'I'`) desde el primer mes de SIS9 (junio 2010), mes a mes en orden ascendente, sin asiento de apertura (`migrar_contabilidad.py` con `--desde 0` por defecto). Los borradores (`statcomp = 'W'`) quedan fuera. Solo inserta.

### Comprobante — dbo.[Transaction]

Origen SIS9: SisGlobal_AG01.dbo.masicon (clave `numeames, numecomp`). Staging `mig9.AsiCab`. Procedimiento `mig9.sp_MigrarAsientosMes`.

| Campo SIS11 | Origen SIS9 (tabla.campo o expresión) | Regla / transformación |
|---|---|---|
| date | masicon.fechcomp | Tal cual, **sin +5 h**. |
| effectiveDate | masicon.fechcomp | Igual que `date`. |
| code | fijo | `MIGRATION_SIS9` |
| description | masicon.desccomp | Trim, máximo 500 caracteres; vacío si no hay. |
| status | fijo | 1 |
| templateCode | fijo | NULL |
| operationCode | fijo | 0 |
| entity | fijo | `SIS9` |
| entityId | fijo | 0 |
| reference | masicon.numeames, numecomp | `SIS9-<numeames>-<numecomp>` |
| manual | fijo | 1 |
| user | masicon.cusuario | Si está vacío: `SUPERVISOR`. |
| (sin destino) | masicon.cdgotran | Queda solo en staging (`mig9.AsiCab.cdgotran`). |

Reglas de carga y rechazo / excepciones (estados de `mig9.AsiCab`: PENDIENTE, SIMULADO_OK, OK, ERROR):
- ERROR `Cuentas que no existen en CatalogAccount: …` (ni directa ni por equivalencia `mig9.HomCuenta`).
- ERROR `Sin líneas con cuenta`: comprobante cuyas líneas tienen todas cuenta `0` o vacía; no se carga.
- ERROR `Descuadrado: debe … haber …`: solo si no existe la cuenta `SIS9.DIF.MIGRACION`; si existe, el comprobante entra con línea de diferencia.
- Un mes ya migrado (algún comprobante OK) no se vuelve a extraer. Reversa por mes: `mig9.sp_RevertirAsientosMes`.
- Con las tablas vacías y sin apertura, los ids de `Transaction` y `TransactionLine` empiezan en 1.

### Línea de comprobante — dbo.TransactionLine

Origen SIS9: SisGlobal_AG01.dbo.dasicon (clave `numeames, numecomp, numeline`), solo de comprobantes `statcomp = 'I'`. Staging `mig9.AsiDet`.

| Campo SIS11 | Origen SIS9 (tabla.campo o expresión) | Regla / transformación |
|---|---|---|
| order | dasicon.numeline | Tal cual. |
| account | dasicon.cdgocont | Trim. Si la cuenta tiene equivalencia en `mig9.HomCuenta` (plan antiguo → NIF) se graba la cuenta NIF; si no, el mismo código. |
| debit | dasicon.mntodebe | NULL → 0. |
| credit | dasicon.mntohabe | NULL → 0. |
| symbol | fijo | NULL |
| comments | dasicon.concepto | Trim, máximo 500 caracteres. |
| transactionId | — | Transaction del comprobante. |
| auxId | dasicon.cdgoauxi | Trim; vacío → NULL. |
| xCurrency | fijo | NULL |
| xDebit | fijo | NULL (dasicon.mntodebedol queda solo en staging). |
| xCredit | fijo | NULL (dasicon.mntohabedol queda solo en staging). |
| xChangeRate | fijo | NULL (dasicon.cantcambio queda solo en staging). |

Línea de diferencia (solo comprobantes que descuadran al excluir las líneas sin cuenta):

| Campo SIS11 | Origen SIS9 (tabla.campo o expresión) | Regla / transformación |
|---|---|---|
| order | fijo | 99999 |
| account | fijo | `SIS9.DIF.MIGRACION` |
| debit | Σ haber − Σ debe | Si el debe es menor que el haber, la diferencia; si no, 0. |
| credit | Σ debe − Σ haber | Si el debe es mayor que el haber, la diferencia; si no, 0. |
| comments | fijo | "Diferencia de migración: comprobante descuadrado en SIS9 (líneas sin cuenta)" |
| resto | fijo | NULL |

Reglas de carga y rechazo / excepciones:
- Líneas con cuenta `0` o vacía se excluyen siempre.
- Descuadre = |Σ debe − Σ haber| > 0,005 sobre las líneas con cuenta.
- Asiento de apertura (`mig9.sp_MigrarApertura`, reference `SIS9-APERTURA-2025`, fecha 2025-01-01): solo se graba si `mig9.AsiApertura` tiene filas, es decir, si se extrajo con `--desde` posterior al primer mes. En el alcance actual no se genera.

---

## 3. Catálogo contable

### Cuentas contables — dbo.CatalogAccount

Origen SIS9: SisGlobal_AG01.dbo.catalogo (plan antiguo; clave `cdgocont`, equivalencia `codigonic`). El plan NIF (`catalogonic`) ya existe en SIS11 con el mismo código y no se toca. Script `scripts/migrar_catalogo.py` (se corre después de `migrar_contabilidad.py extraer`).

Equivalencia plan antiguo → NIF (`mig9.HomCuenta`):

| Campo | Origen SIS9 (tabla.campo o expresión) | Regla / transformación |
|---|---|---|
| cuenta9 | catalogo.cdgocont | Trim. Solo cuentas que no existen ya en `CatalogAccount`. |
| cuentaNic | catalogo.codigonic | Trim. Solo si no está vacío y la cuenta NIF existe en SIS11 y es de detalle (`isDetail = 1`). |
| origen | fijo | `catalogo.codigonic` (las filas de este origen se regeneran en cada corrida). |

Cuentas que la migración crea en `CatalogAccount`:

| Campo SIS11 | Nodo `SIS9` | Cuenta usada en asientos sin equivalencia ni catálogo | Cuenta `SIS9.DIF.MIGRACION` |
|---|---|---|---|
| code | fijo `SIS9` | dasicon.cdgocont | fijo `SIS9.DIF.MIGRACION` |
| parentCode | NULL | `SIS9` | `SIS9` |
| name | "Cuentas de migración SIS9 (a reclasificar)" | `<código> (cuenta SIS9 sin catálogo)` | "Diferencia de migración SIS9 (líneas sin cuenta, a reclasificar)" |
| currency | USD | USD | USD |
| isDetail | 0 | 1 | 1 |
| level | 0 | 1 | 1 |
| accountType | 7 | Según primer dígito del código: 1→1, 2→6, 3→7, 4→5, 5→2, 6→2, 7→2, 8→4, 9→3; otro → 2 | 7 |
| auxType | vacío | vacío | vacío |
| nature | vacío | vacío | vacío |
| businessTypeCode | NULL | NULL | NULL |
| jBranches | NULL | NULL | NULL |
| jTags | `["SIS9_MIGRACION"]` | `["SIS9_SIN_CATALOGO"]` | `["SIS9_MIGRACION"]` |

Reglas de carga y rechazo / excepciones:
- El plan antiguo ya no se carga como cuentas (decisión 13/12/2026): sus saldos van a la cuenta NIF equivalente.
- Cuentas marcadas `SIS9_PLAN_ANTERIOR` de una carga anterior se ignoran al calcular qué existe.
- Sin `--definitivo` el script hace ROLLBACK (simulación).
- Para una base ya cargada con el plan antiguo existe el paquete `corregir_catalogo_contable` (`mig9.sp_CorregirCatalogoContable`): mueve las líneas a la cuenta NIF, respalda y elimina las cuentas antiguas sin uso y cuelga el resto del nodo `SIS9`.

---

## 4. Remesas

Alcance: remesas con `mremesas.fcaja` desde 2023-01-01 (mismo alcance que la cobranza). Se crea solo el Batch, histórico y referencial: no se crean Transfer, Allocation ni AllocationInstallment y no se toca PayPlan.

Parámetros: `remesas.importConfig` = "Cobros Masivos"; `remesas.col3` = `recibo` (o `policyId`); se reutilizan `cobranza.user` y `cobranza.branch`.

### Lote histórico de remesa — dbo.Batch

Origen SIS9: GlobalSIS_AG01.dbo.mremesas (clave `nremesa`) + dbo.DREMESA (clave `nremesa, nlinea`). Staging `mig9.Remesa` / `mig9.RemesaDet` (copia completa de ambas tablas). Procedimiento `mig9.sp_MigrarRemesas`.

| Campo SIS11 | Origen SIS9 (tabla.campo o expresión) | Regla / transformación |
|---|---|---|
| name | mremesas.nremesa, xdondeesta, xdescripcion | `Remesa SIS9 <nremesa> [<xdondeesta>] <xdescripcion>`, máximo 400 caracteres (`?` si no hay xdondeesta). |
| launched | mremesas.fcaja | **+5 horas**. |
| created | mremesas.fingreso | **+5 horas**; si falta, fcaja + 5 h. |
| jData | DREMESA | Arreglo con una fila por detalle válido, en orden de `nlinea` (ver tabla siguiente). |
| status | fijo | `FINISHED` siempre, cualquiera sea el estado SIS9 (evita que la remesa se pueda procesar o anular de nuevo). |
| records | DREMESA | Número de filas del jData (detalles válidos). |
| success | DREMESA.icobrada | Filas con `icobrada = 1`. |
| error | — | records − success. |
| priority | fijo | 0 |
| importConfigId | fijo | `ImportConfig.id` cuyo nombre es `remesas.importConfig` ("Cobros Masivos"). |
| user | mremesas.ccajero → mig9.Cajero.user11 | Si no, el usuario del TransferWorkspace de la caja; si no, `cobranza.user`. |
| processingType | fijo | 0 |
| dataCols | fijo | 5 |
| groupName | fijo | NULL |
| restricted | fijo | 0 |

Contenido de cada fila de `Batch.jData` (arreglo posicional):

| Posición / campo | Origen SIS9 (tabla.campo o expresión) | Regla / transformación |
|---|---|---|
| 0 · ID_Caja | mremesas (`csucur_caja, ccajero, fcaja, ccaja`) → mig9.CobCaja → TransferWorkspace.id | `null` si la caja no se migró. |
| 1 · Codigo_Poliza | DREMESA.crecibo → adrecibos → adpoliza.cproces → mig9.Lote → LifePolicy.code | |
| 2 · ID_Cliente | LifePolicy.holderId | Contratante de la póliza migrada. |
| 3 · Numero_Recibo | DREMESA.crecibo | Como texto. Con `remesas.col3 = policyId` va `LifePolicy.id`. |
| 4 · Monto_Pago | DREMESA.mpago | 2 decimales. |
| 5 · metadata.type | fijo | `REMITTANCE_METADATA` |
| 5 · metadata.branchCode | TransferWorkspace.branchCode | Si no hay caja: `Branch.code` = mremesas.csucur_caja; si no, `cobranza.branch`. |
| 5 · metadata.branchName | Branch.name | Si no hay nombre, el código. |
| 5 · metadata.payerId | mremesas.cempresa → mig9.Contacto.id11 | Se omite si el pagador no tiene Contact. |
| 5 · metadata.payerName | Contact (nombre completo) | Se omite junto con payerId. |
| 6 · cobrado | DREMESA.icobrada | `true` si 1; si no `false`. |
| 7 · mensaje | DREMESA.cpago, cestado | Cobrada: `SIS9: cobrada, pago <cpago>[, Transfer <id>]`. No cobrada: `SIS9: no cobrada (estado <cestado>)`. |

Reglas de carga y rechazo / excepciones:
- Estados de `mig9.Remesa`: PENDIENTE, SIMULADO_OK, OK, SIN_DETALLE (ningún detalle resoluble: no se crea Batch), ERROR.
- Estados de `mig9.RemesaDet` (los distintos de OK quedan fuera del jData): SIN_RECIBO (el recibo no está en adrecibos/adpoliza), RECIBO_OTRA_POLIZA (el recibo pertenece a otra `cpoliza` que la del detalle), SIN_POLIZA (póliza no migrada), SIN_CONTRATANTE.
- Avisos en `mig9.Remesa.mensaje`: caja no migrada, pagador sin Contact, detalles a excepción, cobrados sin Transfer migrado, cabecera vs suma de detalles válidos (tol. 0,01).
- ERROR general si no existe la ImportConfig o si `remesas.col3` no es `recibo` / `policyId`; un error dentro del rango revierte todo el rango.
- Fechas centinela de SIS9 (año ≤ 1949) se cargan como NULL en staging.
- Se graba por rangos de 100 remesas, ascendentes.

### Enlace opcional remesa ↔ cobro — dbo.Transfer.processIdAux

Origen SIS9: DREMESA.cpago = cbmovcaj_e.cpago → `mig9.Cobro.k9 = 'P<cpago>'` (estado OK) → `Transfer.id`. Procedimiento `mig9.sp_VincularTransferRemesa` (paso opcional; no está en la cadena del servidor).

| Campo SIS11 | Origen SIS9 (tabla.campo o expresión) | Regla / transformación |
|---|---|---|
| Transfer.processIdAux | mremesas.nremesa → Batch.id | Solo Transfer de detalles OK de remesas OK y con `processIdAux` vacío. |

Sin este paso la relación `nremesa → Batch.id → Transfer.id` queda en `mig9.Remesa` / `mig9.RemesaDet` (vista `mig9.vw_RemesaEnlace`).

---

## 5. Primas en depósito

Regla principal: `msaldodep > 0` → cuenta de tránsito + un movimiento por el saldo pendiente; `msaldodep <= 0` → nada en dbo (queda HISTORICO en staging). `iestado` no excluye.

Parámetros: `deposito.transferSintetico` = 1, `deposito.incomeType` = 780, `deposito.migrarInconsistentes` = 0, `deposito.saldoMaximoRevision` = 100000; `cobranza.user`.

### Cuenta de tránsito — dbo.Account (type TRANSIT)

Origen SIS9: GlobalSIS_AG01.dbo.pdprimas (clave `ntranpdp`). Cliente: `ctenedor` → `mig9.Contacto`. Póliza: candidatas en `mig9.PrimaDepositoPoliza`. Procedimientos `mig9.sp_ResolverPrimaDeposito` y `mig9.sp_MigrarPrimasDeposito`.

| Campo SIS11 | Cuenta de póliza | Cuenta de cliente (sin póliza migrada) |
|---|---|---|
| holderId | `LifePolicy.holderId`; si la póliza no tiene, Contact del tenedor (pdprimas.ctenedor) | Contact del tenedor (pdprimas.ctenedor) |
| lifePolicyId | Póliza resuelta | NULL |
| accNo | `TRA<lifePolicyId>` | `Personal` |
| type | fijo `TRANSIT` | fijo `TRANSIT` |
| currency | fijo `USD` | fijo `USD` |
| name | fijo "Cuenta Depósito" | fijo `Personal` |
| code | fijo `TRA` | NULL |
| openingAmount | fijo 0 | fijo 0 |

Resolución de la póliza (prioridad): 1) `PK`: pdprimas (`cpoliza, fanopol, fmespol`) = adpoliza; 2) `NUMERO`: pdprimas.cnpoliza = adpoliza.cnpoliza (todas las vigencias); 3) `ESTCTA`: si el depósito no trae póliza, la única póliza del estado de cuenta (`cbestadoctade.cnpoliza` por `cestcta`). Dentro de cada vía se toma la vigencia migrada más reciente (`fdesde`), con `mig9.Lote` tipo `I` y estado OK.

Reglas de carga y rechazo / excepciones:
- Se reutiliza la cuenta TRANSIT USD que ya tenga la póliza, o la `Personal` del cliente; solo se crea si no existe.

### Movimiento de depósito — dbo.AccountMov

Origen SIS9: GlobalSIS_AG01.dbo.pdprimas, un movimiento por depósito con saldo. Staging `mig9.PrimaDeposito`.

| Campo SIS11 | Origen SIS9 (tabla.campo o expresión) | Regla / transformación |
|---|---|---|
| accountId | — | Cuenta TRANSIT resuelta. |
| date | pdprimas.ftransaccion | **+5 horas**. |
| transaction | pdprimas.ntranpdp, xobserva | `Depósito REF: SIS9-<ntranpdp>` + ` · <xobserva>` si la observación no está vacía ni es `NULL` / `OBSERVACION`. Máximo 300 caracteres. |
| amount | pdprimas.msaldodep | Saldo pendiente (no `mprimadep`). |
| transferId | cbmovcaj_e.cpago (CT del mismo `cestcta`) → mig9.Cobro `P<cpago>` → Transfer.id | Si el estado de cuenta tiene varios movimientos se usa el de menor `cpago`. Si no hay Transfer migrado: Transfer de respaldo. |
| transactionCode | fijo | NULL |
| amountBalance | — | Saldo previo de la cuenta + acumulado de los depósitos en orden. |
| bid, ask, units, amountToUnits, amount_af, units_af, fundingFactor, unitBalance | fijo | 0 |

Reglas de carga y rechazo / excepciones (estados de `mig9.PrimaDeposito`):
- HISTORICO: `msaldodep <= 0`; no va a dbo (foto de la fila en `snap`).
- SIN_MONEDA: `cmoneda` vacía, sin homologar o distinta de USD.
- SIN_CLIENTE: ni póliza migrada ni tenedor migrado.
- INCONSISTENTE: `mprimadep − maplicado ≠ msaldodep` (tol. 0,01) con `deposito.migrarInconsistentes = 0`.
- REVISAR_MONTO: `msaldodep` mayor que `deposito.saldoMaximoRevision` (100000).
- SIN_TRANSFER: sin Transfer de origen y `deposito.transferSintetico = 0`.
- PENDIENTE (listo) → OK (grabado).
- Avisos que no bloquean: `iestado` distinto de `V` con saldo, póliza no migrada o sin póliza (cuenta del cliente), póliza deducida del estado de cuenta, tenedor sin Contact (titular = el de la póliza), Transfer de respaldo, varios movimientos de caja.
- Cuadre dentro de la transacción: número de movimientos y Σ `amount` = Σ `msaldodep`; cuenta destino TRANSIT USD. Rangos de 1.000 depósitos por `orden` (`ftransaccion, ntranpdp`).

### Transfer de respaldo del depósito — dbo.Transfer

Origen SIS9: GlobalSIS_AG01.dbo.pdprimas. Solo depósitos sin movimiento de caja migrado y con `deposito.transferSintetico = 1`. Sin Allocation, SplitPayment ni caja.

| Campo SIS11 | Origen SIS9 (tabla.campo o expresión) | Regla / transformación |
|---|---|---|
| amount | pdprimas.msaldodep | |
| currency | fijo | `USD` |
| concept | pdprimas.ntranpdp | `Prima en depósito SIS9 <ntranpdp>` |
| sourceAccountId | fijo | NULL |
| sourceName | fijo | NULL |
| destinationAccountId | — | Cuenta TRANSIT del depósito. |
| destinationName | — | `Account.accNo` de esa cuenta. |
| executed | fijo | 1 |
| status | fijo | 1 |
| date | pdprimas.ftransaccion | **+5 horas**. |
| allocationId | fijo | NULL |
| sourceExternal | fijo | NULL |
| isExternal | fijo | 1 |
| transactionCode | fijo | NULL |
| operatingAccountId | fijo | 0 |
| lifePolicyId | póliza resuelta | NULL si la cuenta es del cliente. |
| incomeType | fijo | `deposito.incomeType` (780) si existe en `IncomeTypeCatalog`; si no, NULL. |
| transferWorkspaceId | fijo | NULL |
| jIncomeTypeForm | fijo | NULL |
| user | fijo | `cobranza.user` (SUPERVISOR si no hay parámetro). |

---

## 6. Catálogos: marcas, modelos y grupos económicos

Los tres catálogos son una fila cada uno en `dbo.[Table]` (`name`, `data`); `data` es una matriz JSON cuya primera fila es el encabezado y todos los valores son texto. Procedimiento `mig9.sp_MigrarCatalogos`. Las filas que ya existen en SIS11 se conservan; las de SIS9 que faltan se agregan al final en orden ascendente de código. Antes de grabar se respalda el `data` anterior en `mig9.CatalogoRespaldo`.

### Marcas de vehículos — dbo.[Table] (name = tbMarcas)

Origen SIS9: GlobalSIS_AG01.dbo.mamarcas (clave `cramo, cmarca`). Staging `mig9.CatMarca`.

| Campo SIS11 | Origen SIS9 (tabla.campo o expresión) | Regla / transformación |
|---|---|---|
| cramo | mamarcas.cramo | Tal cual, como texto. |
| cmarca | mamarcas.cmarca | Tal cual, como texto. |
| xmarca | mamarcas.xmarca | Trim, una sola línea, espacios internos unificados. |
| iestado | mamarcas.iestado | `1` / `0`. |
| qranking | mamarcas.qranking | Nulo → `0`. |

### Modelos de vehículos — dbo.[Table] (name = tbModelos)

Origen SIS9: GlobalSIS_AG01.dbo.mamodelo (clave `cramo, cmarca, cmodelo`). Staging `mig9.CatModelo`.

| Campo SIS11 | Origen SIS9 (tabla.campo o expresión) | Regla / transformación |
|---|---|---|
| cramo | mamodelo.cramo | Tal cual, como texto. |
| cmarca | mamodelo.cmarca | Tal cual, como texto. |
| cmodelo | mamodelo.cmodelo | Tal cual, como texto. |
| xmodelo | mamodelo.xmodelo | Trim, una sola línea, espacios internos unificados. |
| iestado | mamodelo.iestado | `1` / `0`. |
| ccategoria | mamodelo.ccategoria | `1` si vale 1; cualquier otro valor → `0`. |

### Grupos económicos — dbo.[Table] (name = cfgGrupoEconomico)

Origen SIS9: GlobalSIS_AG01.dbo.maentes con `bgrupoeco = 1`, más todo código usado en `maentes.cgrupoecono` o `adpoliza.cgrupoecono` (clave `cci_rif` = `cgrupoecono`). Staging `mig9.CatGrupoEconomico`.

| Campo SIS11 | Origen SIS9 (tabla.campo o expresión) | Regla / transformación |
|---|---|---|
| Id | maentes.cci_rif | El código de grupo que referencian entes y pólizas. |
| Nombre | maentes.xcliente | Si está vacío: `xnombre + ' ' + xapellido`. Trim y espacios unificados. |
| Vigente | maentes.istatcli | `V` → `1`; cualquier otro → `0`. |

Reglas de carga y rechazo / excepciones (los tres catálogos; estados de staging):
- Clave funcional: (`cramo, cmarca`), (`cramo, cmarca, cmodelo`), (`Id`). La clave se compara sin ceros a la izquierda. Nunca se duplica.
- YA_EXISTE: la clave ya está en SIS11 con la misma descripción (sin distinguir mayúsculas ni acentos).
- DIFERENTE: la clave existe con otra descripción; se conserva la de SIS11.
- OK: fila agregada (aviso si el mismo nombre ya existe con otro código).
- SIN_MARCA: modelo cuya marca no existe en tbMarcas ni entra en la carga.
- SIN_NOMBRE: descripción vacía.
- SIN_MAESTRO: grupo referenciado sin ente en maentes.
- ERROR: código negativo (Id ≤ 0 en grupos), estado que no es 0 ni 1, `qranking` negativo, nombre de más de 200 caracteres. Nada se trunca.
- El procedimiento se detiene si el catálogo no existe, está repetido, no es JSON, cambió su encabezado, o cambió en SIS11 mientras se armaba la carga.
- `TablaMarcas` / `TablaModelos` son otros catálogos y este módulo no los toca.

---

## 7. Contratos de reaseguro

### Contrato de reaseguro — dbo.Contract

Origen SIS9: GlobalSIS_AG01.dbo.contratos (líneas por `cramorea, ccontrea, cserie`, orden `norden`) + dbo.contratos_tratado (`ccontrato, cramorea`) + dbo.ReaCondiTar (tramos por serie) + dbo.rea_ces (porcentajes observados). Un Contract por contrato × serie: las series usadas por las cesiones de las pólizas migradas más toda serie definida en `contratos`. Staging `mig9.Contrato` (`k9` = `<cramorea>-<ccontrea>-<cserie>`). Procedimiento `mig9.sp_MigrarContratos`; método `contratos` y función `config_contrato` de `extraer_sis9.py`.

| Campo SIS11 | Origen SIS9 (tabla.campo o expresión) | Regla / transformación |
|---|---|---|
| contactId | parámetro `cia.cci_rif` (1024111) → mig9.Contacto.id11 | Contact de la compañía. |
| inward | fijo | 0 |
| code | contratos.cramorea, ccontrea, cserie | `SIS9-<cramorea>-<ccontrea>-<cserie>` |
| name | contratos_tratado.xnombre + serie | `<xnombre> <cserie>` (si no hay nombre: `Contrato <cserie>`), máximo 400. |
| currency | contratos_tratado.cmoneda | `mig9.HomMoneda`; sin moneda se asume `B/`; sin homologación → USD. |
| proportional | contratos_tratado.itipocont | `XL`, `NP`, `CAT` → 0; resto → 1. |
| createdDate | — | Fecha y hora de la carga (UTC). |
| effectiveDate | contratos.fdesde | La menor de las líneas de la serie; si falta, 1 de enero del año de la serie. **Sin +5 h**. |
| endDate | contratos.fhasta | La mayor de las líneas; si falta, 31 de diciembre del año de la serie. **Sin +5 h**. |
| accountPeriodicty | fijo | 12 |
| facultive | contratos_tratado.itipocont | `FAC` → 1; resto → 0. |
| active | contratos.fhasta | 1 si `endDate` es hoy o posterior al momento de la carga; si no, 0. |
| config | ver tabla siguiente | Texto YAML con las mismas líneas que `configJson`. |
| configJson | ver tabla siguiente | JSON `{nonTechnicalPremium, Lines[]}`. |
| distributionMode | fijo | 0 |
| operationalMethod | fijo | 0 |
| minDepositPremium | contratos_tratado.cond5 | Nulo → 0. |

Contenido de `Contract.configJson` (y `config` en YAML):

| Campo | Origen SIS9 (tabla.campo o expresión) | Regla / transformación |
|---|---|---|
| nonTechnicalPremium | fijo | `_cov.premium*0` |
| Lines[].id | contratos.itipocont | `RET` y `CP` forman una sola línea `Cuota Parte`; cada línea proporcional adicional (excedentes) conserva su código SIS9; siempre se agrega al final la línea `FAC`. Las líneas `XL`, `NP`, `CAT` no se incluyen. |
| Lines[].ced (Cuota Parte) | contratos.msuma y mcapacidad de la línea RET | `min(suma × %RET, capacidad RET)`; sin capacidad, `suma × %RET`. Solo RET con monto (pleno): `min(suma, pleno)`. Solo retención sin %: toda la suma. Sin % de RET: 0. |
| Lines[].re (Cuota Parte) | contratos.msuma y mcapacidad de la línea CP | `min(suma × %CP, capacidad CP)`; sin capacidad, `suma × %CP`; sin %: 0. |
| Lines[].ced / re con tramos | ReaCondiTar (Rango2, RET, CapacidadRET, CP, CapacidadCP) | Si la serie tiene tramos: expresión escalonada por suma asegurada (hasta `Rango2` de cada tramo), con % y capacidad del tramo. RET/CP mayores que 1 se leen como porcentaje (÷100). |
| Lines[].cedantPremium | fijo | Cuota Parte: prima × proporción cedente; excedentes y FAC: 0. |
| Lines[].reinsurerPremium | fijo | Prima × proporción del reasegurador (FAC: proporción de la suma restante). |
| Lines[].commission | contratos.pcomision (÷100) | Proporción de la línea × prima × comisión. Con tramos: `ReaCondiTar.ComiCP` (÷100) escalonada. Si la línea no tiene comisión configurada: la observada en `rea_ces.pcomision`. |
| Lines[].tax | contratos.pimpuesto (÷100) | Solo en excedentes y FAC; si no hay, el observado en `rea_ces.pimpuesto`. |
| Lines[].re (excedente) | contratos.mcapacidad | `min(suma restante, capacidad)`; sin capacidad y con %: `min(suma restante, suma × %)`; si no, la suma restante. |
| Lines[].re (FAC) | fijo | La suma restante. |
| Lines[].condition | fijo | Excedentes y FAC: solo si queda suma (`_rsi > 0.01`). |

Lectura de los valores SIS9 de cada línea:

| Dato | Origen SIS9 | Regla |
|---|---|---|
| % de la línea | contratos.msuma | Fórmula: `{SA}*0.9` → 0,9; `({SA}-{SAR})*0.45` → 0,45. Si es número ≤ 100 o con `%`: ÷100. `{SAR}` sin factor → 0 (toma el resto). Si no es interpretable: el % más frecuente en `rea_ces.pcon` (÷100). |
| Pleno de retención | contratos.msuma | Número mayor que 100 sin `%`. |
| Capacidad | contratos.mcapacidad | Monto; si viene en % o ≤ 100 no se usa como tope; si falta, la mayor `rea_ces.mcapacidad` observada. |

Reglas de carga y rechazo / excepciones (estados de `mig9.Contrato`: PENDIENTE, OK, EXISTENTE, ERROR):
- EXISTENTE: ya hay un Contract con ese `code` (corrida anterior); se reutiliza.
- `contratos.reutilizarHomologados` = 0 (valor por defecto): no se reutilizan los contratos nativos. Con 1 se usaría `mig9.HomContrato` (700-1 CP1, 101-4 y 101-5 CPF, 400-7 y 400-10 CPAP, 701-2 CPCAR, 701-3 CPMQ, 3005-6 CPBAN, 702-9 CPFRD, 300-11 y 300-12 CPEXCV).
- ERROR `Aceptantes SIS9 sin Contact SIS11`, `Contacto de la compañía (Parametro cia.cci_rif) no migrado`, `Payload sin config`.
- Orden de inserción: `fDesde`, serie, ramo, contrato.

### Participantes del contrato — dbo.Participant

Origen SIS9: GlobalSIS_AG01.dbo.contratos_aceptantes_linea (por línea; `cramorea, ccontrea, cserie, caceptante, ctipocont`), o dbo.contratos_aceptantes (todas las líneas cedidas); si la serie no tiene aceptantes configurados, dbo.rea_ace (cesiones, sin RET/FAC/XL/NP/CAT).

| Campo SIS11 | Origen SIS9 (tabla.campo o expresión) | Regla / transformación |
|---|---|---|
| contractId | — | Contract creado. |
| contactId | caceptante → mig9.Contacto.id11 | Debe estar migrado. |
| lineId | ctipocont / línea del contrato | `Cuota Parte` (CP) o el código de la línea de excedente. No se crean participantes para `FAC`, para `RET` cuando hay CP, ni para líneas no proporcionales. |
| split | pparticipacion (rea_ace.ppart en el respaldo) | Mayor valor por aceptante, tal cual. |
| commissionRate | contratos_aceptantes.pcomision (÷100) | Si no hay (o el participante viene de `contratos_aceptantes_linea`): comisión de la línea. |
| taxRate | contratos_aceptantes.pimpuesto (÷100) | Si no hay: impuesto de la línea. |
| brokerId | ccorredor → mig9.Contacto.id11 | NULL si no hay corredor (0) o no está migrado. |
| feeRate | fijo | 0 |

Reglas de carga y rechazo / excepciones:
- Las líneas con participantes en `contratos_aceptantes_linea` usan esos; el resto de líneas cedidas recibe los aceptantes generales.
- Inserción ordenada por línea y aceptante.

### Configuración por vigencia — dbo.[Table] (name = cfgLimiteContratoReaseguro)

Origen SIS9: GlobalSIS_AG01.dbo.contratos (por `cramorea, ccontrea, cserie`) + dbo.contratos_tratado (`ccontrato, cramorea`) + dbo.ReaCondiTar (bandas, solo CPF). Staging `mig9.ReaCfg`. Script `scripts/migrar_cfg_reaseguro.py` (no figura en las cadenas `servidor/cadena_completa.py` ni `cadena_post.py`: se ejecuta aparte). Solo agrega filas para los Contract `SIS9-…`; las filas de los contratos nativos no se tocan. Respaldo previo en `mig9.ReaCfgRespaldo`.

Código SIS11 por contrato SIS9 (`ccontrea`): 1 CP1 · 2 CPCAR · 3 CPMQ · 4 y 5 CPF · 6 RET · 7 y 10 CPAP · 8 y 9 RDFAC · 11 y 12 CPEXCV.

| Campo (columna de la tabla) | Origen SIS9 (tabla.campo o expresión) | Regla / transformación |
|---|---|---|
| CodigoContrato | contratos.ccontrea | Según la tabla de códigos anterior. |
| IdContrato | Contract.id | El del Contract `SIS9-<cramorea>-<ccontrea>-<cserie>`. |
| productCode | fijo | `*` |
| Moneda | Contract.currency | USD si no hay. |
| RangoSumaInicial | ReaCondiTar.Rango1 | Solo CPF: primera banda `Rango1`; siguientes `Rango1 + 0,01`. CPF sin bandas: 0. Otros contratos: vacío. |
| RangoSumaFinal | ReaCondiTar.Rango2 | Solo CPF. CPF sin bandas: el Limite. Otros: vacío. |
| Limite | contratos.mcapacidad (RET) + mcapacidad (CP) | CPF con bandas: `CapacidadRET + CapacidadCP` de la banda. CPEXCV: `contratos_tratado.prioridad` si es mayor que 0. Si es 0: vacío. |
| TasaRiesgo | contratos_tratado.tasareaseguro | Copiada sin convertir si es mayor que 0; si no, vacío. |
| PorcentajeRet | contratos.msuma de la línea RET | Factor × 100 (`{SA}*0.35` → 35). CPF con bandas: `ReaCondiTar.RET × 100`. Contrato RET con RET y CP en 0: 100. |
| PorcentajeCP | contratos.msuma de la línea CP | Factor × 100. CPF con bandas: `ReaCondiTar.CP × 100`. |
| PorcentajeFAC | contratos.msuma de la línea EX | Factor × 100; si la línea es `{SAR}` sin factor: 0. CPF con bandas: 0. |
| PorcentajeComision | contratos.pcomision de la línea CP | CPF con bandas: `ReaCondiTar.ComiCP`. Sin valor: 0. |
| PorcentajeImpuesto | contratos.pimpuesto de la línea CP | CPF con bandas: `ReaCondiTar.ImpuCP`. Sin valor: 0. |

Reglas de carga y rechazo / excepciones (estados de `mig9.ReaCfg`):
- LISTO: se agrega a la tabla. Una fila por vigencia; en CPF una fila por banda.
- EXCEPCION: Ret + CP + FAC no suma 100, o contrato SIS9 sin código SIS11 en el mapeo. No se graba.
- SIN_CONTRATO: la vigencia no tiene Contract migrado. No se graba.
- CPF: si `RET + CP` de la banda no suma 100, los porcentajes se calculan por capacidades (`CapacidadRET / total`, `CapacidadCP / total`).
- Notas que no bloquean: banda no contigua, capacidades distintas de `Rango2`, `edadreaseguro` sin destino, filas de ReaCondiTar sin destino (contrato que no es CPF), RDFAC que en SIS9 es cuota parte, TasaRiesgo con unidad por confirmar.
- Los números se guardan como texto sin ceros sobrantes (hasta 6 decimales).
- Orden de las filas nuevas: `Contract.effectiveDate`, contrato, ramo, orden de banda. Es idempotente: reemplaza las filas de los Contract `SIS9-…` de una corrida anterior. El script se detiene si cambiaron las columnas de la tabla.
- Las fechas de vigencia no van en esta tabla: están en `Contract.effectiveDate` / `endDate`.
