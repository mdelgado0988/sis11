# Mapeo de tablas y campos para SIS9

Documento generado a partir de los seis PDFs contenidos en esta carpeta. **Etiqueta SIS9** recoge el texto del campo en el sistema para su futuro mapeo con SISOS.

## Criterios de lectura

- **Etiqueta SIS9** corresponde a un rótulo de formulario o de listado identificado en el código de `admon` y `conta`. **Sin etiqueta verificada** indica que la revisión no confirmó un rótulo para ese campo.

- **Requerido** conserva la indicación del PDF.
- Las fechas documentadas como `string (date-time)` deben enviarse en formato ISO 8601.
- `ID_EXTERNO` aparece en algunas réplicas como campo de integración y puede no existir físicamente en la tabla destino.
- Los nombres y tipos se transcriben desde la documentación, incluyendo diferencias de mayúsculas y minúsculas.

## Facturación Electrónica.pdf

- **Endpoint:** `https://api-bc-dev.gbstageaws.com/v1/replicas/ebanking/replication/rp/execute`
- **ID(s) de configuración:** `REP-SIS-BAN-FE-V1`
- **Tablas documentadas:** 3
- **Campos extraídos:** 28

### fe_encabezado

| Campo | Tipo SQL | Tipo JSON | Requerido | Etiqueta SIS9 | Mapeo SIS9 |
|---|---|---|---|---|---|
| `BranchCod` | `varchar(4)` | `string` | Sí | Sin etiqueta verificada |  |
| `POSCod` | `varchar(3)` | `string` | Sí | Sin etiqueta verificada |  |
| `DocType` | `varchar(2)` | `string` | Sí | Sin etiqueta verificada |  |
| `SystemRef` | `varchar(30)` | `string` | Sí | Sin etiqueta verificada |  |
| `DocNumber` | `varchar(40)` | `string` | Sí | Sin etiqueta verificada |  |
| `CustomerName` | `nvarchar(300)` | `string` | Sí | Sin etiqueta verificada |  |
| `CustomerType` | `varchar(2)` | `string` | Sí | Sin etiqueta verificada |  |
| `DoctoPrint` | `int` | `integer` | Sí | Sin etiqueta verificada |  |
| `CompanyLicCod` | `varchar(10)` | `string` | Sí | Sin etiqueta verificada |  |

### fe_detalle

| Campo | Tipo SQL | Tipo JSON | Requerido | Etiqueta SIS9 | Mapeo SIS9 |
|---|---|---|---|---|---|
| `Price` | `numeric(15,6)` | `number` | Sí | Sin etiqueta verificada |  |
| `Qty` | `numeric(15,6)` | `number` | Sí | Sin etiqueta verificada |  |
| `Code` | `nvarchar(25)` | `string` | Sí | Sin etiqueta verificada |  |
| `Desc` | `nvarchar(500)` | `string` | Sí | Sin etiqueta verificada |  |
| `Tax` | `numeric(1,0)` | `integer` | Sí | Sin etiqueta verificada |  |
| `OtiIs` | `numeric(15,6)` | `number` | Sí | Sin etiqueta verificada |  |
| `BranchCod` | `varchar(4)` | `string` | Sí | Sin etiqueta verificada |  |
| `POSCod` | `varchar(3)` | `string` | Sí | Sin etiqueta verificada |  |
| `DocType` | `varchar(2)` | `string` | Sí | Sin etiqueta verificada |  |
| `DocNumber` | `varchar(40)` | `string` | Sí | Sin etiqueta verificada |  |
| `CompanyLicCod` | `varchar(10)` | `string` | Sí | Sin etiqueta verificada |  |

### fe_total

| Campo | Tipo SQL | Tipo JSON | Requerido | Etiqueta SIS9 | Mapeo SIS9 |
|---|---|---|---|---|---|
| `Amt` | `numeric(15,2)` | `number` | Sí | Sin etiqueta verificada |  |
| `Type` | `varchar(2)` | `string` | Sí | Sin etiqueta verificada |  |
| `Desc1` | `varchar(30)` | `string` | Sí | Sin etiqueta verificada |  |
| `BranchCod` | `varchar(4)` | `string` | Sí | Sin etiqueta verificada |  |
| `POSCod` | `varchar(3)` | `string` | Sí | Sin etiqueta verificada |  |
| `DocType` | `varchar(2)` | `string` | Sí | Sin etiqueta verificada |  |
| `DocNumber` | `varchar(40)` | `string` | Sí | Sin etiqueta verificada |  |
| `CompanyLicCod` | `varchar(10)` | `string` | Sí | Sin etiqueta verificada |  |


## Servicio registro de oro.pdf

- **Endpoint:** `https://api-bc-dev.gbstageaws.com/v1/replicas/ebanking/replication/rp/execute`
- **ID(s) de configuración:** `SIS-REP-BAN-RO-V1`
- **Tablas documentadas:** 0
- **Campos extraídos:** 0


## Servicio Replica 1.pdf

- **Endpoint:** `https://api-bc-dev.gbstageaws.com/v1/replicas/ebanking/replication/rp/execute`
- **ID(s) de configuración:** `SIS-REP-BAN-TA1-V1`
- **Tablas documentadas:** 8
- **Campos extraídos:** 20

### adpolcob

| Campo | Tipo SQL | Tipo JSON | Requerido | Etiqueta SIS9 | Mapeo SIS9 |
|---|---|---|---|---|---|
| `crecibo` | `numeric(26,0)` | `integer` | Sí | RECIBO |  |
| `cbeneficia` | `numeric(13,0)` | `integer` | Sí | Sin etiqueta verificada |  |
| `ccober` | `nvarchar(4)` | `string` | Sí | Cod. Cober |  |
| `fdesde` | `datetime` | `string (date-time)` | Sí | Desde |  |
| `fhasta` | `datetime` | `string (date-time)` | Sí | Hasta |  |
| `istattar` | `char(1)` | `string` | Sí | Estado |  |
| `bimprime` | `bit` | `boolean` | Sí | Sin etiqueta verificada |  |

### cobtar

| Campo | Tipo SQL | Tipo JSON | Requerido | Etiqueta SIS9 | Mapeo SIS9 |
|---|---|---|---|---|---|
| `cproces` | `int` | `integer` | Sí | Sin etiqueta verificada |  |
| `ccober` | `int` | `integer` | Sí | Cod. Cober |  |
| `cendoso` | `int` | `integer` | Sí | Sin etiqueta verificada |  |

### DGastoSin

| Campo | Tipo SQL | Tipo JSON | Requerido | Etiqueta SIS9 | Mapeo SIS9 |
|---|---|---|---|---|---|
| `IDGasto` | `int` | `integer` | Sí | Gasto |  |

### DPagosSin

| Campo | Tipo SQL | Tipo JSON | Requerido | Etiqueta SIS9 | Mapeo SIS9 |
|---|---|---|---|---|---|
| `IDPago` | `int` | `integer` | Sí | No. |  |
| `cbeneficiario` | `numeric(18,0)` | `integer` | Sí | Sin etiqueta verificada |  |

### macodigos

| Campo | Tipo SQL | Tipo JSON | Requerido | Etiqueta SIS9 | Mapeo SIS9 |
|---|---|---|---|---|---|
| `xsinonimo` | `nchar(30)` | `string` | Sí | Clave |  |
| `ccodigo` | `nchar(4)` | `string` | Sí | Código |  |

### maestados

| Campo | Tipo SQL | Tipo JSON | Requerido | Etiqueta SIS9 | Mapeo SIS9 |
|---|---|---|---|---|---|
| `cpais` | `int` | `integer` | Sí | País |  |
| `cestado` | `int` | `integer` | Sí | Estado / Provincia |  |

### mamarcas

| Campo | Tipo SQL | Tipo JSON | Requerido | Etiqueta SIS9 | Mapeo SIS9 |
|---|---|---|---|---|---|
| `cmarca` | `int` | `integer` | Sí | Código |  |

### VhAfectadoSin

| Campo | Tipo SQL | Tipo JSON | Requerido | Etiqueta SIS9 | Mapeo SIS9 |
|---|---|---|---|---|---|
| `cobjeto` | `int` | `integer` | Sí | Código |  |
| `NSiniestro` | `int` | `integer` | Sí | Siniestro |  |


## Servicio Replica 2.pdf

- **Endpoint:** `https://api-bc-dev.gbstageaws.com/v1/replicas/ebanking/replication/rp/execute`
- **ID(s) de configuración:** `SIS-REP-BAN-TA2-V1`
- **Tablas documentadas:** 9
- **Campos extraídos:** 833

### adendoso

| Campo | Tipo SQL | Tipo JSON | Requerido | Etiqueta SIS9 | Mapeo SIS9 |
|---|---|---|---|---|---|
| `cpoliza` | `numeric(26,0)` | `integer` | No | Sin etiqueta verificada |  |
| `crecibo` | `int` | `integer` | No | Sin etiqueta verificada |  |
| `cramo` | `smallint` | `integer` | No | Ramo |  |
| `cplan` | `nchar(23)` | `string` | No | Sin etiqueta verificada |  |
| `itipoprod` | `nchar(2)` | `string` | No | Sin etiqueta verificada |  |
| `iestado` | `nchar(1)` | `string` | No | Sin etiqueta verificada |  |
| `itiporen` | `nchar(1)` | `string` | No | Sin etiqueta verificada |  |
| `forigen` | `datetime` | `string (date- time)` | No | Sin etiqueta verificada |  |
| `fdesde` | `datetime` | `string (date- time)` | No | Sin etiqueta verificada |  |
| `fhasta` | `datetime` | `string (date- time)` | No | Sin etiqueta verificada |  |
| `fanulacion` | `datetime` | `string (date- time)` | No | Sin etiqueta verificada |  |
| `xobserva` | `nvarchar(max )` | `string` | No | Observaciones |  |
| `xasegurado` | `nvarchar(max )` | `string` | No | Sin etiqueta verificada |  |
| `msuma` | `numeric(18,2)` | `number` | No | Suma Asegurada |  |
| `msumabruta` | `numeric(18,2)` | `number` | No | Sin etiqueta verificada |  |
| `mpridet` | `numeric(18,2)` | `number` | No | Sin etiqueta verificada |  |
| `precargo` | `numeric(18,4)` | `number` | No | Sin etiqueta verificada |  |
| `mrecargo` | `numeric(18,2)` | `number` | No | Gastos |  |
| `mprima` | `numeric(18,2)` | `number` | No | Sin etiqueta verificada |  |
| `mprimabruta` | `numeric(18,2)` | `number` | No | Total Prima |  |
| `mgastos` | `numeric(18,2)` | `number` | No | Sin etiqueta verificada |  |
| `pgastos` | `numeric(18,4)` | `number` | No | Sin etiqueta verificada |  |
| `mprimagrabada` | `numeric(18,2)` | `number` | No | Sin etiqueta verificada |  |
| `pimpuesto` | `numeric(18,4)` | `number` | No | Sin etiqueta verificada |  |
| `mimpuesto` | `numeric(18,2)` | `number` | No | Impuestos |  |
| `mtotal` | `numeric(18,2)` | `number` | No | Sin etiqueta verificada |  |
| `fingreso` | `nchar(30)` | `string` | No | F. Aplicación |  |
| `cusuario` | `nchar(10)` | `string` | No | Sin etiqueta verificada |  |
| `cendoso` | `smallint` | `integer` | No | Código |  |
| `signo` | `smallint` | `integer` | No | Sin etiqueta verificada |  |
| `xdescripcion_endoso` | `nvarchar(max )` | `string` | No | Tipo de Endoso |  |
| `idevolucion` | `nchar(1)` | `string` | No | Sin etiqueta verificada |  |
| `pprorrata` | `numeric(18,4)` | `number` | No | Prorrata |  |
| `cproces_poliza` | `int` | `integer` | No | Sin etiqueta verificada |  |
| `casegurado` | `int` | `integer` | No | Sin etiqueta verificada |  |
| `cacreedor` | `int` | `integer` | No | Sin etiqueta verificada |  |

### adpoliza

| Campo | Tipo SQL | Tipo JSON | Requerido | Etiqueta SIS9 | Mapeo SIS9 |
|---|---|---|---|---|---|
| `u_version` | `char(2)` | `string` | No | Sin etiqueta verificada |  |
| `cramo` | `smallint` | `integer` | No | Ramo |  |
| `cnpoliza` | `char(23)` | `string` | No | Póliza |  |
| `cproces` | `numeric(15,0)` | `integer` | No | Oferta |  |
| `cplan` | `char(10)` | `string` | No | Tipo de Plan |  |
| `cagrupa` | `numeric(11,0)` | `integer` | No | Sin etiqueta verificada |  |
| `itipoprod` | `char(2)` | `string` | No | Sin etiqueta verificada |  |
| `itiponegocio` | `char(2)` | `string` | No | Sin etiqueta verificada |  |
| `istatpol` | `char(1)` | `string` | No | Situación |  |
| `cmonext` | `bit` | `boolean` | No | Sin etiqueta verificada |  |
| `itipopol` | `char(1)` | `string` | No | Tipo Póliza |  |
| `cnpoliza_mae` | `char(23)` | `string` | No | Maestra |  |
| `cpoliza_mae` | `numeric(26,0)` | `integer` | No | Póliza Matriz |  |
| `ccerti_mae` | `numeric(26,0)` | `integer` | No | Num Certificado |  |
| `iestado` | `char(1)` | `string` | No | Sin etiqueta verificada |  |
| `itiporen` | `char(1)` | `string` | No | Renueva Póliza |  |
| `iperren` | `smallint` | `integer` | No | Sin etiqueta verificada |  |
| `ccauren` | `smallint` | `integer` | No | Sin etiqueta verificada |  |
| `iestadoren` | `char(1)` | `string` | No | Estado Renovación |  |
| `csucur` | `smallint` | `integer` | No | Sucursal |  |
| `criesgo` | `smallint` | `integer` | No | Sin etiqueta verificada |  |
| `cpolnum` | `numeric(26,0)` | `integer` | No | Sin etiqueta verificada |  |
| `cultcert` | `numeric(11,0)` | `integer` | No | Sin etiqueta verificada |  |
| `casegurado` | `numeric(13,0)` | `integer` | No | ID Asegurado |  |
| `ctenedor` | `numeric(13,0)` | `integer` | No | Tomador |  |
| `cbeneficiario` | `numeric(13,0)` | `integer` | No | A favor de (código) |  |
| `cacreedor` | `numeric(13,0)` | `integer` | No | Acreedor | `LifePolicy.cessionBeneficiary` |
| `cfinanciera` | `numeric(13,0)` | `integer` | No | Sin etiqueta verificada |  |
| `itipoingreso` | `char(1)` | `string` | No | Sin etiqueta verificada |  |
| `cdisprod` | `numeric(11,0)` | `integer` | No | Productor |  |
| `cregion` | `smallint` | `integer` | No | Sin etiqueta verificada |  |
| `ccentserv` | `smallint` | `integer` | No | Sin etiqueta verificada |  |
| `cmercado` | `smallint` | `integer` | No | Sin etiqueta verificada |  |
| `cprofesion` | `smallint` | `integer` | No | Sin etiqueta verificada |  |
| `cactividad` | `numeric(8,0)` | `integer` | No | Sin etiqueta verificada |  |
| `cgrupoecono` | `numeric(11,0)` | `integer` | No | Grupo |  |
| `cempresa` | `numeric(11,0)` | `integer` | No | Empresa |  |
| `cpais` | `smallint` | `integer` | No | País |  |
| `cestado` | `char(10)` | `string` | No | Provincia |  |
| `cciudad` | `char(5)` | `string` | No | Distrito |  |
| `czonpos` | `char(10)` | `string` | No | Sin etiqueta verificada |  |
| `cejecta` | `numeric(13,0)` | `integer` | No | Ejecutivo |  |
| `csubprod` | `numeric(13,0)` | `integer` | No | Sub Productor |  |
| `cmoneda` | `char(4)` | `string` | No | Moneda |  |
| `ptasamon` | `numeric(11,4)` | `number` | No | Sin etiqueta verificada |  |
| `forigen` | `datetime` | `string (date- time)` | No | Fecha Origen |  |
| `fdesde` | `datetime` | `string (date- time)` | No | Inicia |  |
| `fhasta` | `datetime` | `string (date- time)` | No | Finaliza |  |
| `xhdesde` | `char(8)` | `string` | No | Sin etiqueta verificada |  |
| `pprorrata` | `numeric(18,8)` | `number` | No | Sin etiqueta verificada |  |
| `fanulacion` | `datetime` | `string (date- time)` | No | Inicio de vigencia de endoso |  |
| `itipoanul` | `char(1)` | `string` | No | Tipo de acción |  |
| `canula` | `smallint` | `integer` | No | Causa de la acción |  |
| `fdevolucion` | `datetime` | `string (date- time)` | No | Sin etiqueta verificada |  |
| `idevolucion` | `char(1)` | `string` | No | Sin etiqueta verificada |  |
| `iformadevo` | `char(1)` | `string` | No | Sin etiqueta verificada |  |
| `xobserva` | `nvarchar(180 0)` | `string` | No | Observaciones |  |
| `xasegurado` | `nvarchar(800)` | `string` | No | Asegurado |  |
| `qnumdev` | `smallint` | `integer` | No | Sin etiqueta verificada |  |
| `mmontodev` | `numeric(17,2)` | `number` | No | Sin etiqueta verificada |  |
| `mmontodevext` | `numeric(17,2)` | `number` | No | Sin etiqueta verificada |  |
| `cprirecibo` | `numeric(26,0)` | `integer` | No | Sin etiqueta verificada |  |
| `cultrecibo` | `numeric(26,0)` | `integer` | No | Sin etiqueta verificada |  |
| `msumabruta` | `numeric(17,2)` | `number` | No | Suma Bruta |  |
| `msumabrutaext` | `numeric(17,2)` | `number` | No | Sin etiqueta verificada |  |
| `mpridet` | `numeric(17,2)` | `number` | No | Prima |  |
| `mprimabruta` | `numeric(17,2)` | `number` | No | Prima Bruta |  |
| `mprimabrutaext` | `numeric(17,2)` | `number` | No | Sin etiqueta verificada |  |
| `pcoa` | `smallint` | `integer` | No | Sin etiqueta verificada |  |
| `msumacoa` | `numeric(17,2)` | `number` | No | Suma Coaseguro |  |
| `msumacoaext` | `numeric(17,2)` | `number` | No | Sin etiqueta verificada |  |
| `mprimacoa` | `numeric(17,2)` | `number` | No | Prima Coaseguro |  |
| `mprimacoaext` | `numeric(17,2)` | `number` | No | Sin etiqueta verificada |  |
| `pretcoa` | `smallint` | `integer` | No | Sin etiqueta verificada |  |
| `msuma` | `numeric(17,2)` | `number` | No | Sin etiqueta verificada |  |
| `msumaext` | `numeric(17,2)` | `number` | No | Sin etiqueta verificada |  |
| `mprima` | `numeric(17,2)` | `number` | No | Prima |  |
| `mprimaext` | `numeric(17,2)` | `number` | No | Sin etiqueta verificada |  |
| `potrosdes` | `numeric(11,4)` | `number` | No | Sin etiqueta verificada |  |
| `motrosdes` | `numeric(17,2)` | `number` | No | Descuentos |  |
| `motrosdesext` | `numeric(17,2)` | `number` | No | Sin etiqueta verificada |  |
| `potrosrec` | `numeric(11,4)` | `number` | No | Sin etiqueta verificada |  |
| `motrosrec` | `numeric(17,2)` | `number` | No | Recargos |  |
| `motrosrecext` | `numeric(17,2)` | `number` | No | Sin etiqueta verificada |  |
| `pgastos` | `numeric(13,6)` | `number` | No | Sin etiqueta verificada |  |
| `mgastos` | `numeric(17,2)` | `number` | No | Gastos |  |
| `mgastosext` | `numeric(17,2)` | `number` | No | Sin etiqueta verificada |  |
| `potrosgas` | `numeric(11,4)` | `number` | No | Sin etiqueta verificada |  |
| `motrosgas` | `numeric(17,2)` | `number` | No | OtrosGasto |  |
| `motrosgasext` | `numeric(17,2)` | `number` | No | Sin etiqueta verificada |  |
| `mabono` | `numeric(17,2)` | `number` | No | Pagado |  |
| `mabonoext` | `numeric(17,2)` | `number` | No | Sin etiqueta verificada |  |
| `pimpuesto` | `numeric(13,6)` | `number` | No | Sin etiqueta verificada |  |
| `mimpuesto` | `numeric(17,2)` | `number` | No | Impuesto |  |
| `mimpuestoext` | `numeric(17,2)` | `number` | No | Sin etiqueta verificada |  |
| `mmontopol` | `numeric(17,2)` | `number` | No | Total |  |
| `mmontopolext` | `numeric(17,2)` | `number` | No | Sin etiqueta verificada |  |
| `mpret` | `numeric(17,2)` | `number` | No | Sin etiqueta verificada |  |
| `mpretext` | `numeric(17,2)` | `number` | No | Sin etiqueta verificada |  |
| `mpcedida` | `numeric(17,2)` | `number` | No | Sin etiqueta verificada |  |
| `mpcedidaext` | `numeric(17,2)` | `number` | No | Sin etiqueta verificada |  |
| `mpfp` | `numeric(17,2)` | `number` | No | Sin etiqueta verificada |  |
| `mpfpext` | `numeric(17,2)` | `number` | No | Sin etiqueta verificada |  |
| `mprimadev` | `numeric(17,2)` | `number` | No | Sin etiqueta verificada |  |
| `mprimadevext` | `numeric(17,2)` | `number` | No | Sin etiqueta verificada |  |
| `pcomision` | `numeric(13,6)` | `number` | No | Sin etiqueta verificada |  |
| `mcomisionext` | `numeric(17,2)` | `number` | No | Sin etiqueta verificada |  |
| `ccobrador` | `numeric(13,0)` | `integer` | No | Cobrador |  |
| `pcobrador` | `numeric(11,4)` | `number` | No | Sin etiqueta verificada |  |
| `mcobrador` | `numeric(17,2)` | `number` | No | Sin etiqueta verificada |  |
| `mcobradorext` | `numeric(17,2)` | `number` | No | Sin etiqueta verificada |  |
| `csupervisor` | `numeric(13,0)` | `integer` | No | Sin etiqueta verificada |  |
| `psupervisor` | `numeric(11,4)` | `number` | No | Sin etiqueta verificada |  |
| `msupervisor` | `numeric(17,2)` | `number` | No | Sin etiqueta verificada |  |
| `msupervisorext` | `numeric(17,2)` | `number` | No | Sin etiqueta verificada |  |
| `cgerente` | `numeric(13,0)` | `integer` | No | Sin etiqueta verificada |  |
| `pgerente` | `numeric(11,4)` | `number` | No | Sin etiqueta verificada |  |
| `mgerente` | `numeric(17,2)` | `number` | No | Sin etiqueta verificada |  |
| `mgerenteext` | `numeric(17,2)` | `number` | No | Sin etiqueta verificada |  |
| `pinteres` | `numeric(13,6)` | `number` | No | Sin etiqueta verificada |  |
| `minteres` | `numeric(17,2)` | `number` | No | Interes |  |
| `minteresext` | `numeric(17,2)` | `number` | No | Sin etiqueta verificada |  |
| `xnprestamo` | `nvarchar(25)` | `string` | No | No. Préstamo | `InsuredObject.jValues.txtNoPrestamo` |
| `clider` | `int` | `integer` | No | Sin etiqueta verificada |  |
| `ccesionlider` | `numeric(11,0)` | `integer` | No | Sin etiqueta verificada |  |
| `crecibolider` | `numeric(26,0)` | `integer` | No | Sin etiqueta verificada |  |
| `cpolizalider` | `char(40)` | `string` | No | Póliza Lider |  |
| `nadendo` | `numeric(26,0)` | `integer` | No | Num Endoso |  |
| `itipoven` | `char(1)` | `string` | No | Vto. de Primas |  |
| `iperven` | `smallint` | `integer` | No | Sin etiqueta verificada |  |
| `iestadoven` | `char(1)` | `string` | No | Sin etiqueta verificada |  |
| `cplan_vida` | `char(10)` | `string` | No | Plan de Vida |  |
| `fnacimien` | `datetime` | `string (date- time)` | No | Sin etiqueta verificada |  |
| `qedadini` | `tinyint` | `integer` | No | Edad Inicio |  |
| `ffact_desde` | `datetime` | `string (date- time)` | No | Facturado Desde |  |
| `ffact_hasta` | `datetime` | `string (date- time)` | No | Facturado Hasta |  |
| `fpagado_hasta` | `datetime` | `string (date- time)` | No | Pagado Hasta |  |
| `cforcob` | `smallint` | `integer` | No | Forma de Cobro |  |
| `czona_cobro` | `smallint` | `integer` | No | Zona de Cobros |  |
| `cbanco` | `numeric(11,0)` | `integer` | No | Banco |  |
| `cagenban` | `numeric(11,0)` | `integer` | No | Agencia |  |
| `xcuentabanc` | `char(30)` | `string` | No | No. Póliza | `InsuredObject.jValues.txtNoPoliza` |
| `xtarjeta` | `char(30)` | `string` | No | Número (Cobro x Tarjeta) |  |
| `itarjeta` | `char(2)` | `string` | No | Nombre (Cobro x Tarjeta) |  |
| `fanomes` | `numeric(7,0)` | `integer` | No | Vto ANO/MES |  |
| `qcuotas` | `smallint` | `integer` | No | Número Cuotas |  |
| `ifrecuencia` | `char(1)` | `string` | No | Frecuencia de Pagos |  |
| `ctiporamo` | `char(1)` | `string` | No | Sin etiqueta verificada |  |
| `qunidades` | `smallint` | `integer` | No | Sin etiqueta verificada |  |
| `pdesflota` | `numeric(11,4)` | `number` | No | Sin etiqueta verificada |  |
| `nsemana` | `smallint` | `integer` | No | Sin etiqueta verificada |  |
| `nano` | `smallint` | `integer` | No | Sin etiqueta verificada |  |
| `nauditoria` | `numeric(17,0)` | `integer` | No | Sin etiqueta verificada |  |
| `bcumulo` | `bit` | `boolean` | No | Sin etiqueta verificada |  |
| `SALDOPRESTAMO` | `numeric(17,2)` | `number` | No | Sin etiqueta verificada |  |
| `CNIT` | `char(12)` | `string` | No | No. Empleado |  |
| `IESTABAN` | `char(2)` | `string` | No | Estado Banco |  |
| `XCORREOEJE` | `char(60)` | `string` | No | Email |  |
| `BCANBAN` | `bit` | `boolean` | No | Sin etiqueta verificada |  |
| `ICAUSACANBAN` | `char(2)` | `string` | No | Causa Banco |  |
| `FCANBAN` | `datetime` | `string (date- time)` | No | Sin etiqueta verificada |  |
| `BPAGAR` | `bit` | `boolean` | No | Sin etiqueta verificada |  |
| `BINFEJE` | `bit` | `boolean` | No | Sin etiqueta verificada |  |
| `XOBJASE` | `varchar(5000)` | `string` | No | Objeto Asegurado |  |
| `catendido` | `numeric(13,0)` | `integer` | No | Sin etiqueta verificada |  |
| `cprog` | `char(20)` | `string` | No | Producto | `InsuredObject.jValues.cmbProducto` |
| `ifuente` | `char(10)` | `string` | No | Sin etiqueta verificada |  |
| `bok` | `char(1)` | `string` | No | Sin etiqueta verificada |  |
| `cerror` | `char(20)` | `string` | No | Sin etiqueta verificada |  |
| `fingreso` | `datetime` | `string (date- time)` | No | Sin etiqueta verificada |  |
| `cusuario` | `numeric(11,0)` | `integer` | No | Sin etiqueta verificada |  |
| `cusuariomod` | `numeric(11,0)` | `integer` | No | Sin etiqueta verificada |  |
| `cusuarioauto` | `numeric(11,0)` | `integer` | No | Sin etiqueta verificada |  |
| `ccategoria` | `smallint` | `integer` | No | Sin etiqueta verificada |  |
| `ccategoriamod` | `smallint` | `integer` | No | Sin etiqueta verificada |  |
| `ccategoriaauto` | `smallint` | `integer` | No | Sin etiqueta verificada |  |
| `fultmod` | `datetime` | `string (date- time)` | No | U. Mod |  |
| `cforpagban` | `char(2)` | `string` | No | Forma de pago BAN |  |
| `qcuotasbanc` | `smallint` | `integer` | No | Sin etiqueta verificada |  |
| `iestatemi` | `char(1)` | `string` | No | Sin etiqueta verificada |  |
| `idfuentefondo` | `int` | `integer` | No | Fuente Fondos |  |
| `ccorredorSeg` | `int` | `integer` | No | Corredor de Seguro |  |
| `cventa` | `int` | `integer` | No | Canal de Venta |  |

### adrecibos

| Campo | Tipo SQL | Tipo JSON | Requerido | Etiqueta SIS9 | Mapeo SIS9 |
|---|---|---|---|---|---|
| `u_version` | `nvarchar(2)` | `string` | No | Sin etiqueta verificada |  |
| `cpoliza` | `numeric(26,0)` | `integer` | No | Interno |  |
| `fanopol` | `smallint` | `integer` | No | Año |  |
| `fmespol` | `tinyint` | `integer` | No | Mes |  |
| `cramo` | `smallint` | `integer` | No | Ramo |  |
| `itipoprod` | `char(2)` | `string` | No | Sin etiqueta verificada |  |
| `itiponegocio` | `char(2)` | `string` | No | Sin etiqueta verificada |  |
| `itipopol` | `char(1)` | `string` | No | Tipo Póliza |  |
| `iestadoren` | `char(1)` | `string` | No | Estado Renov. |  |
| `cnpoliza_mae` | `char(23)` | `string` | No | Póliza Maestra |  |
| `cpoliza_mae` | `numeric(26,0)` | `integer` | No | Maestra cpoliza |  |
| `ccerti_mae` | `numeric(9,0)` | `integer` | No | Certificado |  |
| `itiporec` | `char(2)` | `string` | No | Tipo Recibo |  |
| `imodcobro` | `char(2)` | `string` | No | Sin etiqueta verificada |  |
| `cdoccob` | `numeric(17,0)` | `integer` | No | Sin etiqueta verificada |  |
| `csucur` | `smallint` | `integer` | No | Sucursal |  |
| `criesgo` | `smallint` | `integer` | No | Sin etiqueta verificada |  |
| `ccerti` | `numeric(9,0)` | `integer` | No | Sin etiqueta verificada |  |
| `cproces` | `numeric(15,0)` | `integer` | No | Solicitud |  |
| `cserie_rea` | `smallint` | `integer` | No | Serie |  |
| `casegurado` | `numeric(13,0)` | `integer` | No | Asegurado |  |
| `ctenedor` | `numeric(13,0)` | `integer` | No | Tenedor |  |
| `cbeneficiario` | `numeric(13,0)` | `integer` | No | Beneficiario |  |
| `cacreedor` | `numeric(13,0)` | `integer` | No | Acreedor |  |
| `cfinanciera` | `numeric(13,0)` | `integer` | No | Sin etiqueta verificada |  |
| `cplan` | `char(10)` | `string` | No | Sin etiqueta verificada |  |
| `cdisprod` | `numeric(11,0)` | `integer` | No | Productor |  |
| `mcompart` | `numeric(17,2)` | `number` | No | Sin etiqueta verificada |  |
| `mcompartext` | `numeric(17,2)` | `number` | No | Sin etiqueta verificada |  |
| `ctipoproductor` | `smallint` | `integer` | No | Sin etiqueta verificada |  |
| `czonaprod` | `smallint` | `integer` | No | Sin etiqueta verificada |  |
| `cregion` | `smallint` | `integer` | No | Sin etiqueta verificada |  |
| `ccentserv` | `smallint` | `integer` | No | Sin etiqueta verificada |  |
| `cprofesion` | `smallint` | `integer` | No | Sin etiqueta verificada |  |
| `cactividad` | `numeric(8,0)` | `integer` | No | Sin etiqueta verificada |  |
| `cgrupoecono` | `numeric(11,0)` | `integer` | No | Grupo |  |
| `cempresa` | `numeric(11,0)` | `integer` | No | Empresa |  |
| `cpais` | `smallint` | `integer` | No | Sin etiqueta verificada |  |
| `cestado` | `char(10)` | `string` | No | Sin etiqueta verificada |  |
| `cciudad` | `char(10)` | `string` | No | Sin etiqueta verificada |  |
| `iexon_imp` | `char(2)` | `string` | No | Sin etiqueta verificada |  |
| `czonpos` | `numeric(10,0)` | `integer` | No | Sin etiqueta verificada |  |
| `cejecta` | `numeric(13,0)` | `integer` | No | Ejecutivo |  |
| `csubprod` | `numeric(13,0)` | `integer` | No | Sub Productor |  |
| `cmoneda` | `char(4)` | `string` | No | Moneda |  |
| `ptasamon` | `numeric(11,4)` | `number` | No | Sin etiqueta verificada |  |
| `fdesde_pol` | `datetime` | `string (date- time)` | No | Sin etiqueta verificada |  |
| `fhasta_pol` | `datetime` | `string (date- time)` | No | Sin etiqueta verificada |  |
| `femision` | `datetime` | `string (date- time)` | No | Emisión |  |
| `fdesde` | `datetime` | `string (date- time)` | No | Inicio |  |
| `fhasta` | `datetime` | `string (date- time)` | No | Vto. |  |
| `xhdesde` | `char(8)` | `string` | No | Sin etiqueta verificada |  |
| `pprorrata` | `numeric(18,8)` | `number` | No | Sin etiqueta verificada |  |
| `fanulacion` | `datetime` | `string (date- time)` | No | Fecha de Anulación |  |
| `itipoanul` | `char(1)` | `string` | No | Tipo de Anulación |  |
| `ccausaanul` | `smallint` | `integer` | No | Sin etiqueta verificada |  |
| `fcontab` | `datetime` | `string (date- time)` | No | Sin etiqueta verificada |  |
| `fanomescont` | `numeric(7,0)` | `integer` | No | Sin etiqueta verificada |  |
| `nlote` | `numeric(11,0)` | `integer` | No | Sin etiqueta verificada |  |
| `nimprs` | `numeric(18,0)` | `integer` | No | Sin etiqueta verificada |  |
| `iestcont` | `char(1)` | `string` | No | Sin etiqueta verificada |  |
| `fcobro` | `datetime` | `string (date- time)` | No | Sin etiqueta verificada |  |
| `iestadorec` | `char(1)` | `string` | No | Estado del Recibo |  |
| `ifinanciado` | `bit` | `boolean` | No | Sin etiqueta verificada |  |
| `crelpago` | `char(34)` | `string` | No | Sin etiqueta verificada |  |
| `fdevolucion` | `datetime` | `string (date- time)` | No | Sin etiqueta verificada |  |
| `idevolucion` | `char(1)` | `string` | No | Tipo de Devolución |  |
| `qnumdev` | `smallint` | `integer` | No | Numero de Devoluciones |  |
| `mmontodev` | `numeric(17,2)` | `number` | No | Sin etiqueta verificada |  |
| `mmontodevext` | `numeric(17,2)` | `number` | No | Sin etiqueta verificada |  |
| `crecdevuelto` | `numeric(15,0)` | `integer` | No | Sin etiqueta verificada |  |
| `creciboant` | `numeric(15,0)` | `integer` | No | Sin etiqueta verificada |  |
| `crecibopos` | `numeric(15,0)` | `integer` | No | Sin etiqueta verificada |  |
| `msumabruta` | `numeric(17,2)` | `number` | No | Bruta |  |
| `msumabrutaext` | `numeric(17,2)` | `number` | No | Sin etiqueta verificada |  |
| `mpridetreas` | `numeric(17,2)` | `number` | No | Sin etiqueta verificada |  |
| `mpridetreasext` | `numeric(17,2)` | `number` | No | Sin etiqueta verificada |  |
| `mpridet` | `numeric(17,2)` | `number` | No | Sin etiqueta verificada |  |
| `mpridetext` | `numeric(17,2)` | `number` | No | Sin etiqueta verificada |  |
| `mprimabruta` | `numeric(17,2)` | `number` | No | Bruta |  |
| `mprimabrutaext` | `numeric(17,2)` | `number` | No | Sin etiqueta verificada |  |
| `pcoa` | `numeric(11,4)` | `number` | No | Coaseguro Cedido % |  |
| `msumacoa` | `numeric(17,2)` | `number` | No | Coaseguro Cedido |  |
| `msumacoaext` | `numeric(17,2)` | `number` | No | Sin etiqueta verificada |  |
| `mprimacoa` | `numeric(17,2)` | `number` | No | Coaseguro Cedido |  |
| `mprimacoaext` | `numeric(17,2)` | `number` | No | Sin etiqueta verificada |  |
| `pretcoa` | `numeric(11,4)` | `number` | No | Sin etiqueta verificada |  |
| `msuma` | `numeric(17,2)` | `number` | No | Suma |  |
| `msumaext` | `numeric(17,2)` | `number` | No | Sin etiqueta verificada |  |
| `mprima` | `numeric(17,2)` | `number` | No | Neta |  |
| `mprimaext` | `numeric(17,2)` | `number` | No | Sin etiqueta verificada |  |
| `mprimareas` | `numeric(17,2)` | `number` | No | Sin etiqueta verificada |  |
| `mprimareasext` | `numeric(17,2)` | `number` | No | Sin etiqueta verificada |  |
| `mprimareas_c` | `numeric(17,2)` | `number` | No | Sin etiqueta verificada |  |
| `mprimareasext_c` | `numeric(17,2)` | `number` | No | Sin etiqueta verificada |  |
| `mprimareas_n` | `numeric(17,2)` | `number` | No | Sin etiqueta verificada |  |
| `mprimareasext_n` | `numeric(17,2)` | `number` | No | Sin etiqueta verificada |  |
| `mprimagrabada` | `numeric(17,2)` | `number` | No | Sin etiqueta verificada |  |
| `mprimagrabadaext` | `numeric(17,2)` | `number` | No | Sin etiqueta verificada |  |
| `potrosrec` | `numeric(11,6)` | `number` | No | Sin etiqueta verificada |  |
| `motrosrecreas` | `numeric(17,2)` | `number` | No | Sin etiqueta verificada |  |
| `motrosrecreasext` | `numeric(17,2)` | `number` | No | Sin etiqueta verificada |  |
| `motrosrec` | `numeric(17,2)` | `number` | No | Sin etiqueta verificada |  |
| `motrosrecext` | `numeric(17,2)` | `number` | No | Sin etiqueta verificada |  |
| `potrosdes` | `numeric(11,6)` | `number` | No | Sin etiqueta verificada |  |
| `motrosdesreas` | `numeric(17,2)` | `number` | No | Sin etiqueta verificada |  |
| `motrosdesreasext` | `numeric(17,2)` | `number` | No | Sin etiqueta verificada |  |
| `motrosdesext` | `numeric(17,2)` | `number` | No | Sin etiqueta verificada |  |
| `pgastos` | `numeric(13,6)` | `number` | No | Sin etiqueta verificada |  |
| `mgastos` | `numeric(17,2)` | `number` | No | Gastos |  |
| `mgastosext` | `numeric(17,2)` | `number` | No | Sin etiqueta verificada |  |
| `potrosgas` | `numeric(11,4)` | `number` | No | Sin etiqueta verificada |  |
| `motrosgas` | `numeric(17,2)` | `number` | No | Otros |  |
| `motrosgasext` | `numeric(17,2)` | `number` | No | Sin etiqueta verificada |  |
| `mabono` | `numeric(17,2)` | `number` | No | Pagado |  |
| `mabonoext` | `numeric(17,2)` | `number` | No | Sin etiqueta verificada |  |
| `pimpuesto` | `numeric(13,6)` | `number` | No | Sin etiqueta verificada |  |
| `mimpuesto` | `numeric(17,2)` | `number` | No | Impuesto |  |
| `mimpuestoext` | `numeric(17,2)` | `number` | No | Sin etiqueta verificada |  |
| `mmontorec` | `numeric(17,2)` | `number` | No | Facturado |  |
| `mmontorecext` | `numeric(17,2)` | `number` | No | Sin etiqueta verificada |  |
| `mpret` | `numeric(17,2)` | `number` | No | Prima Retenida |  |
| `mpretext` | `numeric(17,2)` | `number` | No | Sin etiqueta verificada |  |
| `mpcedida` | `numeric(17,2)` | `number` | No | Prima Cedida |  |
| `mpcedidaext` | `numeric(17,2)` | `number` | No | Sin etiqueta verificada |  |
| `mpfp` | `numeric(17,2)` | `number` | No | Facultativo |  |
| `mpfpext` | `numeric(17,2)` | `number` | No | Sin etiqueta verificada |  |
| `fdesde_dev` | `datetime` | `string (date- time)` | No | Sin etiqueta verificada |  |
| `fhasta_dev` | `datetime` | `string (date- time)` | No | Sin etiqueta verificada |  |
| `mprimadev` | `numeric(17,2)` | `number` | No | Sin etiqueta verificada |  |
| `mprimadevext` | `numeric(17,2)` | `number` | No | Sin etiqueta verificada |  |
| `mprimadif` | `numeric(17,2)` | `number` | No | Sin etiqueta verificada |  |
| `mprimadifext` | `numeric(17,2)` | `number` | No | Sin etiqueta verificada |  |
| `iestadoimp` | `char(1)` | `string` | No | Sin etiqueta verificada |  |
| `xobserva` | `nvarchar(500)` | `string` | No | Observaciones |  |
| `bobsimp` | `char(1)` | `string` | No | Sin etiqueta verificada |  |
| `xobsimp` | `char(500)` | `string` | No | Sin etiqueta verificada |  |
| `fpago` | `datetime` | `string (date- time)` | No | Fecha Pago |  |
| `mpagado` | `numeric(17,2)` | `number` | No | Pagado |  |
| `mpagadoext` | `numeric(17,2)` | `number` | No | Sin etiqueta verificada |  |
| `mpendiente` | `numeric(17,2)` | `number` | No | Pendiente |  |
| `mpendientext` | `numeric(17,2)` | `number` | No | Sin etiqueta verificada |  |
| `mpagcoa` | `numeric(17,2)` | `number` | No | Sin etiqueta verificada |  |
| `mpagcoaext` | `numeric(17,2)` | `number` | No | Sin etiqueta verificada |  |
| `pcomision_cob` | `numeric(13,6)` | `number` | No | Sin etiqueta verificada |  |
| `mcomision` | `numeric(17,2)` | `number` | No | Sin etiqueta verificada |  |
| `mcomisionext` | `numeric(17,2)` | `number` | No | Sin etiqueta verificada |  |
| `ccobrador` | `numeric(13,0)` | `integer` | No | Cobrador |  |
| `pcobrador` | `numeric(11,4)` | `number` | No | Sin etiqueta verificada |  |
| `mcobrador` | `numeric(17,2)` | `number` | No | Sin etiqueta verificada |  |
| `mcobradorext` | `numeric(17,2)` | `number` | No | Sin etiqueta verificada |  |
| `csupervisor` | `numeric(13,0)` | `integer` | No | Sin etiqueta verificada |  |
| `psupervisor` | `numeric(11,4)` | `number` | No | Sin etiqueta verificada |  |
| `msupervisor` | `numeric(17,2)` | `number` | No | Sin etiqueta verificada |  |
| `msupervisorext` | `numeric(17,2)` | `number` | No | Sin etiqueta verificada |  |
| `cgerente` | `numeric(13,0)` | `integer` | No | Sin etiqueta verificada |  |
| `pgerente` | `numeric(11,4)` | `number` | No | Sin etiqueta verificada |  |
| `mgerente` | `numeric(17,2)` | `number` | No | Sin etiqueta verificada |  |
| `mgerenteext` | `numeric(17,2)` | `number` | No | Sin etiqueta verificada |  |
| `pinteres` | `numeric(13,6)` | `number` | No | Sin etiqueta verificada |  |
| `minteres` | `numeric(17,2)` | `number` | No | Interes |  |
| `minteresext` | `numeric(17,2)` | `number` | No | Sin etiqueta verificada |  |
| `nadendo` | `numeric(26,0)` | `integer` | No | Sin etiqueta verificada |  |
| `cforcob` | `smallint` | `integer` | No | Forma de Cobro |  |
| `czona_cobro` | `smallint` | `integer` | No | Zona de Cobros |  |
| `cbanco` | `numeric(11,0)` | `integer` | No | Banco |  |
| `cagenban` | `numeric(11,0)` | `integer` | No | Agencia |  |
| `xcuentabanc` | `char(30)` | `string` | No | N° Cuenta |  |
| `itipocta` | `char(1)` | `string` | No | Tipo Cuenta |  |
| `xtarjeta` | `char(30)` | `string` | No | Número |  |
| `itarjeta` | `char(2)` | `string` | No | Nombre (Cobro x Tarjeta) |  |
| `qcuotas` | `smallint` | `integer` | No | Número Cuotas |  |
| `ifrecuencia` | `char(1)` | `string` | No | Frecuencia |  |
| `fanomes` | `numeric(7,0)` | `integer` | No | Vto ANO/MES |  |
| `bchk_geren` | `bit` | `boolean` | No | Sin etiqueta verificada |  |
| `istatpcnd` | `char(1)` | `string` | No | Sin etiqueta verificada |  |
| `fpcnd` | `datetime` | `string (date- time)` | No | Sin etiqueta verificada |  |
| `xplaca` | `char(15)` | `string` | No | Sin etiqueta verificada |  |
| `ctalonario` | `numeric(26,0)` | `integer` | No | Talonario |  |
| `nremesa` | `numeric(17,0)` | `integer` | No | Sin etiqueta verificada |  |
| `nsemana` | `smallint` | `integer` | No | Sin etiqueta verificada |  |
| `nano` | `smallint` | `integer` | No | Sin etiqueta verificada |  |
| `nauditoria` | `numeric(17,0)` | `integer` | No | Sin etiqueta verificada |  |
| `creferido` | `numeric(13,0)` | `integer` | No | Referido por |  |
| `xnprestamo` | `varchar(25)` | `string` | No | Préstamo |  |
| `SALDOPRESTAMO` | `numeric(17,2)` | `number` | No | Sin etiqueta verificada |  |
| `CNIT` | `char(12)` | `string` | No | No. Empleado |  |
| `IESTABAN` | `char(2)` | `string` | No | Estado Banco |  |
| `XCORREOEJE` | `char(60)` | `string` | No | Email |  |
| `BCANBAN` | `bit` | `boolean` | No | Anulada (Banco) |  |
| `ICAUSACANBAN` | `char(2)` | `string` | No | Causa Banco |  |
| `FCANBAN` | `datetime` | `string (date- time)` | No | Fecha (Banco) |  |
| `BPAGAR` | `bit` | `boolean` | No | Sin etiqueta verificada |  |
| `BINFEJE` | `bit` | `boolean` | No | Sin etiqueta verificada |  |
| `XOBJASE` | `varchar(5000)` | `string` | No | Objeto Ase. |  |
| `cprog` | `char(20)` | `string` | No | Sin etiqueta verificada |  |
| `ifuente` | `char(10)` | `string` | No | Sin etiqueta verificada |  |
| `bok` | `char(1)` | `string` | No | Sin etiqueta verificada |  |
| `cerror` | `char(20)` | `string` | No | Sin etiqueta verificada |  |
| `fingreso` | `datetime` | `string (date- time)` | No | Sin etiqueta verificada |  |
| `cusuario` | `numeric(11,0)` | `integer` | No | Sin etiqueta verificada |  |
| `ccategoria` | `smallint` | `integer` | No | Sin etiqueta verificada |  |
| `cusuarioauto` | `numeric(11,0)` | `integer` | No | Sin etiqueta verificada |  |
| `ccategoriaauto` | `smallint` | `integer` | No | Sin etiqueta verificada |  |
| `fultmod` | `datetime` | `string (date- time)` | No | Sin etiqueta verificada |  |
| `cusuariomod` | `numeric(11,0)` | `integer` | No | Sin etiqueta verificada |  |
| `ccategoriamod` | `smallint` | `integer` | No | Sin etiqueta verificada |  |
| `cforpagban` | `char(2)` | `string` | No | Forma de pago BAN |  |
| `ctipocta` | `char(2)` | `string` | No | Sin etiqueta verificada |  |
| `qcuotasbanc` | `smallint` | `integer` | No | Sin etiqueta verificada |  |
| `crecibolider` | `numeric(26,1 0)` | `number` | No | Sin etiqueta verificada |  |
| `creciborev` | `numeric(26,0)` | `integer` | No | Sin etiqueta verificada |  |
| `mpcat` | `numeric(17,2)` | `number` | No | Sin etiqueta verificada |  |
| `mpcatext` | `numeric(17,2)` | `number` | No | Sin etiqueta verificada |  |

### cvcerti

| Campo | Tipo SQL | Tipo JSON | Requerido | Etiqueta SIS9 | Mapeo SIS9 |
|---|---|---|---|---|---|
| `u_version` | `char(1)` | `string` | No | Sin etiqueta verificada |  |
| `cramo` | `smallint` | `integer` | No | Sin etiqueta verificada |  |
| `cplan` | `char(10)` | `string` | No | Sin etiqueta verificada |  |
| `cagrupa` | `numeric(11,0)` | `integer` | No | Sin etiqueta verificada |  |
| `cproces` | `numeric(15,0)` | `integer` | No | Sin etiqueta verificada |  |
| `casegurado` | `numeric(13,0)` | `integer` | No | ID Asegurado |  |
| `ctenedor` | `numeric(13,0)` | `integer` | No | Sin etiqueta verificada |  |
| `cbeneficiario` | `numeric(13,0)` | `integer` | No | Sin etiqueta verificada |  |
| `cacreedor` | `numeric(13,0)` | `integer` | No | Sin etiqueta verificada |  |
| `ctipo` | `smallint` | `integer` | No | Tipo |  |
| `ccategotr` | `smallint` | `integer` | No | Sin etiqueta verificada |  |
| `ccategotract` | `smallint` | `integer` | No | Sin etiqueta verificada |  |
| `cmercado` | `smallint` | `integer` | No | Sin etiqueta verificada |  |
| `cactividad` | `numeric(8,0)` | `integer` | No | Actividad económica | `InsuredObject.jValues.cmbOcupacion` |
| `cultrec` | `numeric(26,0)` | `integer` | No | Sin etiqueta verificada |  |
| `sumaasegurada` | `numeric(17,2)` | `number` | No | Suma Asegurada | `InsuredObject.jValues.txtSumaAsegurada` |
| `sumaaseguradaact` | `numeric(17,2)` | `number` | No | Sin etiqueta verificada |  |
| `istatcer` | `char(1)` | `string` | No | Sin etiqueta verificada |  |
| `femilic` | `datetime` | `string (date- time)` | No | Sin etiqueta verificada |  |
| `fvenlic` | `datetime` | `string (date- time)` | No | Sin etiqueta verificada |  |
| `fdesde` | `datetime` | `string (date- time)` | No | Inicia |  |
| `fhasta` | `datetime` | `string (date- time)` | No | Finaliza |  |
| `femision` | `datetime` | `string (date- time)` | No | Sin etiqueta verificada |  |
| `fbaja` | `datetime` | `string (date- time)` | No | Sin etiqueta verificada |  |
| `xobserva` | `nvarchar(250 0)` | `string` | No | Observaciones | `InsuredObject.jValues`; `InsuredObject.jValues.txtObservaciones` |
| `xobsimp` | `varchar(4000)` | `string` | No | Sin etiqueta verificada |  |
| `bobsimp` | `char(1)` | `string` | No | Sin etiqueta verificada |  |
| `fanulacion` | `datetime` | `string (date- time)` | No | Sin etiqueta verificada |  |
| `brenova` | `char(1)` | `string` | No | Sin etiqueta verificada |  |
| `bvhoficial` | `char(1)` | `string` | No | Sin etiqueta verificada |  |
| `bcargpelig` | `char(1)` | `string` | No | Sin etiqueta verificada |  |
| `canula` | `smallint` | `integer` | No | Sin etiqueta verificada |  |
| `qunidades` | `smallint` | `integer` | No | Sin etiqueta verificada |  |
| `xvin` | `char(30)` | `string` | No | Sin etiqueta verificada |  |
| `fanomat` | `smallint` | `integer` | No | Sin etiqueta verificada |  |
| `bcumulo` | `bit` | `boolean` | No | Sin etiqueta verificada |  |
| `ifuente` | `char(10)` | `string` | No | Sin etiqueta verificada |  |
| `bok` | `char(1)` | `string` | No | Sin etiqueta verificada |  |
| `cerror` | `char(20)` | `string` | No | Sin etiqueta verificada |  |
| `fingreso` | `datetime` | `string (date- time)` | No | Sin etiqueta verificada |  |
| `cusuario` | `numeric(11,0)` | `integer` | No | Sin etiqueta verificada |  |
| `ccategoria` | `smallint` | `integer` | No | Sin etiqueta verificada |  |
| `cusuarioauto` | `numeric(11,0)` | `integer` | No | Sin etiqueta verificada |  |
| `ccategoriaauto` | `smallint` | `integer` | No | Sin etiqueta verificada |  |
| `fultmod` | `datetime` | `string (date- time)` | No | Sin etiqueta verificada |  |
| `cusuariomod` | `numeric(11,0)` | `integer` | No | Sin etiqueta verificada |  |
| `ccategoriamod` | `int` | `integer` | No | Sin etiqueta verificada |  |
| `qdetalle` | `numeric(11,6)` | `number` | No | Sin etiqueta verificada |  |
| `mtotpri` | `numeric(17,2)` | `number` | No | Sin etiqueta verificada |  |
| `itipoprod` | `char(2)` | `string` | No | Sin etiqueta verificada |  |
| `mtotcom` | `numeric(17,2)` | `number` | No | Sin etiqueta verificada |  |
| `qedad` | `smallint` | `integer` | No | Edad | `InsuredObject.jValues.txtEdadSuscripcion` |
| `bModiqedad` | `bit` | `boolean` | No | Sin etiqueta verificada |  |
| `qedadact` | `smallint` | `integer` | No | Sin etiqueta verificada |  |
| `cmonedaSalario` | `char(4)` | `string` | No | Moneda | `InsuredObject.jValues.cmbMonedaSalario` |
| `salario` | `numeric(18,2)` | `number` | No | Salario | `InsuredObject.jValues.txtSalario` |
| `factorsuma` | `numeric(18,0)` | `integer` | No | Sin etiqueta verificada |  |
| `altura` | `numeric(18,2)` | `number` | No | Altura | `InsuredObject.jValues.txtAltura` |
| `peso` | `numeric(18,2)` | `number` | No | Peso | `InsuredObject.jValues.txtPeso` |
| `crelpago` | `nchar(34)` | `string` | No | Sin etiqueta verificada |  |
| `xnprestamo` | `nvarchar(25)` | `string` | No | N° de Préstamo |  |
| `tipoprestamo` | `char(2)` | `string` | No | Préstamo | `InsuredObject.jValues.cmbTipoPrestamo` |
| `FPresIni` | `datetime` | `string (date- time)` | No | Sin etiqueta verificada |  |
| `FPresFin` | `datetime` | `string (date- time)` | No | Sin etiqueta verificada |  |
| `Liquidar` | `bit` | `boolean` | No | Sin etiqueta verificada |  |
| `contado` | `bit` | `boolean` | No | Sin etiqueta verificada |  |
| `facultativo` | `bit` | `boolean` | No | Sin etiqueta verificada |  |
| `cpromotorban` | `numeric(13,0)` | `integer` | No | Sin etiqueta verificada |  |
| `frecibido` | `datetime` | `string (date- time)` | No | Sin etiqueta verificada |  |
| `mabono` | `numeric(17,2)` | `number` | No | Sin etiqueta verificada |  |
| `fechaabono` | `datetime` | `string (date- time)` | No | Sin etiqueta verificada |  |
| `cmarca` | `numeric(16,0)` | `integer` | No | Sin etiqueta verificada |  |
| `cano` | `smallint` | `integer` | No | Sin etiqueta verificada |  |
| `xsercar` | `char(60)` | `string` | No | Sin etiqueta verificada |  |
| `xsermot` | `char(60)` | `string` | No | Sin etiqueta verificada |  |
| `xtipo` | `nvarchar(60)` | `string` | No | Sin etiqueta verificada |  |
| `uso` | `nvarchar(60)` | `string` | No | Sin etiqueta verificada |  |
| `xcolor` | `char(60)` | `string` | No | Sin etiqueta verificada |  |
| `qpuestos` | `smallint` | `integer` | No | Sin etiqueta verificada |  |
| `xplaca` | `char(15)` | `string` | No | Sin etiqueta verificada |  |
| `npersonal` | `smallint` | `integer` | No | Sin etiqueta verificada |  |
| `xocupacion` | `varchar(60)` | `string` | No | Sin etiqueta verificada |  |
| `imodcon` | `char(4)` | `string` | No | Sin etiqueta verificada |  |
| `cpolizalider` | `char(40)` | `string` | No | Sin etiqueta verificada |  |
| `NoCobis` | `decimal(17,0)` | `integer` | No | No. COBIS | `InsuredObject.jValues.txtNoCobis` |
| `cv_valorfinal` | `numeric(17,2)` | `number` | No | Valor Final | `InsuredObject.jValues.txtValorFinal` |
| `cv_montomensual` | `numeric(17,2)` | `number` | No | Monto mensual | `InsuredObject.jValues.txtMontoMensual` |
| `cv_valoractual` | `numeric(17,2)` | `number` | No | Valor Actual | `InsuredObject.jValues.txtValorActual` |
| `cv_tasainteres` | `numeric(17,2)` | `number` | No | Tasa de Interés | `InsuredObject.jValues.txtTasaInteres` |
| `cv_valorfaltante` | `numeric(17,2)` | `number` | No | Valor Faltante | `InsuredObject.jValues.txtValorFaltante` |
| `addbeneficiario` | `int` | `integer` | No | Sin etiqueta verificada |  |
| `delbeneficiario` | `int` | `integer` | No | Sin etiqueta verificada |  |

### (no especificada)

| Campo | Tipo SQL | Tipo JSON | Requerido | Etiqueta SIS9 | Mapeo SIS9 |
|---|---|---|---|---|---|
| `nacionalidad_juridica` | `nvarchar(50)` | `string` | No | Sin etiqueta verificada |  |

### MSiniestros

| Campo | Tipo SQL | Tipo JSON | Requerido | Etiqueta SIS9 | Mapeo SIS9 |
|---|---|---|---|---|---|
| `Serie` | `smallint` | `integer` | No | Sin etiqueta verificada |  |
| `FSiniestro` | `datetime` | `string (date- time)` | No | Fecha del Siniestro | `Claim.occurrence` |
| `Hora` | `nvarchar(50)` | `string` | No | Hora | `Claim.occurrence` |
| `FNotificacion` | `datetime` | `string (date- time)` | No | Fecha de Notificación | `Claim.notification` |
| `Lugar` | `nvarchar(150)` | `string` | No | Lugar |  |
| `DescripcionSiniestro` | `nvarchar(max )` | `string` | No | Descripción del Siniestro | `Claim.description` |
| `Culpabilidad` | `bit` | `boolean` | No | Culpable |  |
| `Responsable` | `nvarchar(50)` | `string` | No | Sin etiqueta verificada |  |
| `cdgocaus` | `int` | `integer` | No | Causa | `Claim.eventReason` |
| `cdgosucu` | `smallint` | `integer` | No | / Sucursal |  |
| `cdgoramo` | `smallint` | `integer` | No | Ramo |  |
| `numepoli` | `nvarchar(50)` | `string` | No | No. de Póliza |  |
| `cdgoprod` | `int` | `integer` | No | Sin etiqueta verificada |  |
| `tipopers` | `nvarchar(5)` | `string` | No | Sin etiqueta verificada |  |
| `numecedu` | `int` | `integer` | No | Sin etiqueta verificada |  |
| `digiveri` | `smallint` | `integer` | No | Sin etiqueta verificada |  |
| `numereci` | `numeric(26,0)` | `integer` | No | Sin etiqueta verificada |  |
| `cplan` | `char(10)` | `string` | No | Plan |  |
| `StatAcc` | `nvarchar(1)` | `string` | No | Sin etiqueta verificada |  |
| `ajustador` | `numeric(18,0)` | `integer` | No | Asignado a | `Claim.jCustomForms.InformacionResumenDelReclamo.hiddenAjustador` |
| `cdgomone` | `smallint` | `integer` | No | Sin etiqueta verificada |  |
| `Reservado` | `float` | `number` | No | Reservado |  |
| `Pagado` | `float` | `number` | No | Pagado |  |
| `Gastado` | `float` | `number` | No | Sin etiqueta verificada |  |
| `Recuperaciones` | `float` | `number` | No | Sin etiqueta verificada |  |
| `SaldoReserva` | `float` | `number` | No | Sin etiqueta verificada |  |
| `ProximaReserva` | `smallint` | `integer` | No | Sin etiqueta verificada |  |
| `ProximoPago` | `smallint` | `integer` | No | Sin etiqueta verificada |  |
| `ProximoGasto` | `smallint` | `integer` | No | Sin etiqueta verificada |  |
| `ProximaRecuperacion` | `smallint` | `integer` | No | Sin etiqueta verificada |  |
| `Fingreso` | `datetime` | `string (date- time)` | No | F.Creación |  |
| `Observaciones` | `ntext` | `string` | No | Observaciones Adicionales | `Claim.jCustomForms.Detalle del Siniestro.descripcion` |
| `Iquien` | `nvarchar(20)` | `string` | No | Sin etiqueta verificada |  |
| `Quien` | `nvarchar(150)` | `string` | No | Conductor | `Claim.jCustomForms.InformacionResumenDelReclamo.conductor` |
| `Cuando` | `datetime` | `string (date- time)` | No | Sin etiqueta verificada |  |
| `numecerti` | `int` | `integer` | No | Nº Cert |  |
| `tipocober` | `nvarchar(50)` | `string` | No | Sin etiqueta verificada |  |
| `cdgoPais` | `int` | `integer` | No | Sin etiqueta verificada |  |
| `cdgociu1` | `nvarchar(50)` | `string` | No | Ciudad |  |
| `cdgoest1` | `nvarchar(50)` | `string` | No | Provincia |  |
| `tipopers_ase` | `nvarchar(50)` | `string` | No | Sin etiqueta verificada |  |
| `numecedu_ase` | `numeric(18,0)` | `integer` | No | Sin etiqueta verificada |  |
| `digiveri_ase` | `tinyint` | `integer` | No | Sin etiqueta verificada |  |
| `tiposin` | `nvarchar(2)` | `string` | No | Sin etiqueta verificada |  |
| `PT` | `bit` | `boolean` | No | Pérdida Total |  |
| `csinies_ref` | `int` | `integer` | No | Referencia |  |
| `nsemana` | `smallint` | `integer` | No | Sin etiqueta verificada |  |
| `nano` | `smallint` | `integer` | No | Sin etiqueta verificada |  |
| `nauditoria` | `numeric(18,0)` | `integer` | No | Sin etiqueta verificada |  |
| `cprog` | `nvarchar(50)` | `string` | No | Sin etiqueta verificada |  |
| `ifuente` | `nvarchar(50)` | `string` | No | Sin etiqueta verificada |  |
| `bok` | `nvarchar(50)` | `string` | No | Sin etiqueta verificada |  |
| `cerror` | `nvarchar(50)` | `string` | No | Sin etiqueta verificada |  |
| `cusuario` | `numeric(18,0)` | `integer` | No | Sin etiqueta verificada |  |
| `ccategoria` | `smallint` | `integer` | No | Sin etiqueta verificada |  |
| `cusuarioauto` | `numeric(11,0)` | `integer` | No | Sin etiqueta verificada |  |
| `fultmod` | `datetime` | `string (date- time)` | No | Sin etiqueta verificada |  |
| `cusuariomod` | `numeric(11,0)` | `integer` | No | Modificado por |  |
| `ccategoriamod` | `smallint` | `integer` | No | Sin etiqueta verificada |  |
| `fechaaud` | `datetime` | `string (date- time)` | No | Fecha de audiencia |  |
| `lugaraud` | `nvarchar(50)` | `string` | No | Lugar de audiencia |  |
| `formpolicivo` | `nvarchar(150)` | `string` | No | Formato de Tránsito |  |
| `PrestamoNo` | `char(20)` | `string` | No | Sin etiqueta verificada |  |
| `EdadActua_aper` | `int` | `integer` | No | Sin etiqueta verificada |  |
| `EdadAdmi` | `int` | `integer` | No | Sin etiqueta verificada |  |
| `EdadFalle` | `int` | `integer` | No | Sin etiqueta verificada |  |
| `VolumenPrestamo` | `money` | `number` | No | Sin etiqueta verificada |  |
| `DeclaaSe` | `nvarchar(30)` | `string` | No | Sin etiqueta verificada |  |
| `SumaaSegm` | `money` | `number` | No | Sin etiqueta verificada |  |
| `DeclaaSeSN` | `bit` | `boolean` | No | Sin etiqueta verificada |  |
| `TipoPerdidaTotal` | `varchar(2)` | `string` | No | Sin etiqueta verificada |  |
| `PosibleRecupero` | `bit` | `boolean` | No | Posible Recupero |  |
| `cpoliza` | `int` | `integer` | No | Cod. Póliza |  |
| `fanopol` | `int` | `integer` | No | Año |  |
| `fmespol` | `int` | `integer` | No | Mes |  |
| `NroLicenciaConductor` | `nvarchar(20)` | `string` | No | Número de Licencia |  |
| `NroIdentificacinConduct` | `or nvarchar(20)` | `string` | No | Sin etiqueta verificada |  |
| `fNacimientoConductor` | `datetime` | `string (date- time)` | No | Sin etiqueta verificada |  |
| `fVencimientoLicencia` | `datetime` | `string (date- time)` | No | Fecha Vencimiento Lic. |  |
| `ocupacion` | `int` | `integer` | No | Sin etiqueta verificada |  |
| `EdadConductor` | `int` | `integer` | No | Edad del Conductor |  |
| `cproces` | `decimal(26,0)` | `integer` | No | Sin etiqueta verificada |  |

### nbcerti

| Campo | Tipo SQL | Tipo JSON | Requerido | Etiqueta SIS9 | Mapeo SIS9 |
|---|---|---|---|---|---|
| `descripcion` | `nvarchar(100 0)` | `string` | No | Descripción del objeto |  |
| `u_version` | `char(1)` | `string` | No | Sin etiqueta verificada |  |
| `cramo` | `smallint` | `integer` | No | Ramo |  |
| `cnpoliza` | `char(23)` | `string` | No | Póliza |  |
| `cplan` | `char(10)` | `string` | No | Tipo de Plan |  |
| `cagrupa` | `numeric(11,0)` | `integer` | No | Sin etiqueta verificada |  |
| `cproces` | `numeric(15,0)` | `integer` | No | Sin etiqueta verificada |  |
| `casegurado` | `numeric(13,0)` | `integer` | No | Asegurado |  |
| `ctenedor` | `numeric(13,0)` | `integer` | No | Tomador |  |
| `cbeneficiario` | `numeric(13,0)` | `integer` | No | Beneficiario |  |
| `cacreedor` | `numeric(13,0)` | `integer` | No | Sin etiqueta verificada |  |
| `cmercado` | `smallint` | `integer` | No | Sin etiqueta verificada |  |
| `cactividad` | `numeric(8,0)` | `integer` | No | Categoría de Actividad |  |
| `pactividad` | `numeric(13,6)` | `number` | No | Sin etiqueta verificada |  |
| `criesgo` | `smallint` | `integer` | No | Uso del Bien |  |
| `priesgo` | `numeric(13,6)` | `number` | No | Sin etiqueta verificada |  |
| `cclaries` | `smallint` | `integer` | No | Sin etiqueta verificada |  |
| `cclarie` | `smallint` | `integer` | No | Sin etiqueta verificada |  |
| `imodcon` | `char(1)` | `string` | No | Sin etiqueta verificada |  |
| `cultrec` | `numeric(26,0)` | `integer` | No | Sin etiqueta verificada |  |
| `xdirecob` | `varchar(300)` | `string` | No | Dirección Escrita |  |
| `ctipotec` | `smallint` | `integer` | No | Sin etiqueta verificada |  |
| `ctipoest` | `smallint` | `integer` | No | Sin etiqueta verificada |  |
| `ctipopar` | `smallint` | `integer` | No | Sin etiqueta verificada |  |
| `ctecest` | `smallint` | `integer` | No | Sin etiqueta verificada |  |
| `ctipopiso` | `smallint` | `integer` | No | Sin etiqueta verificada |  |
| `ctipocieloraso` | `smallint` | `integer` | No | Sin etiqueta verificada |  |
| `ctipoentrepiso` | `smallint` | `integer` | No | Sin etiqueta verificada |  |
| `ptasa` | `numeric(13,6)` | `number` | No | Sin etiqueta verificada |  |
| `ctipofac` | `smallint` | `integer` | No | Tipo Material |  |
| `cfachada` | `char(4)` | `string` | No | Sin etiqueta verificada |  |
| `xpisos` | `smallint` | `integer` | No | Cant. Pisos |  |
| `cpais` | `smallint` | `integer` | No | País |  |
| `cestado` | `varchar(50)` | `string` | No | Provincia |  |
| `cciudad` | `varchar(50)` | `string` | No | Distrito |  |
| `czonapos` | `char(10)` | `string` | No | Sin etiqueta verificada |  |
| `ccorregi` | `varchar(50)` | `string` | No | Corregimiento |  |
| `cbarriada` | `char(4)` | `string` | No | Barriada |  |
| `czonsism` | `smallint` | `integer` | No | Zona Cresta |  |
| `czoninun` | `smallint` | `integer` | No | Manzana |  |
| `czonmoti` | `smallint` | `integer` | No | Sin etiqueta verificada |  |
| `cemppetr` | `bit` | `boolean` | No | Sin etiqueta verificada |  |
| `xfacaltu` | `char(1)` | `string` | No | Sin etiqueta verificada |  |
| `ctipo` | `smallint` | `integer` | No | Tipo de Objeto |  |
| `xobserva` | `varchar(300)` | `string` | No | Sin etiqueta verificada |  |
| `xobsimp` | `varchar(50)` | `string` | No | Área (M2) |  |
| `ptotdes` | `numeric(13,6)` | `number` | No | Sin etiqueta verificada |  |
| `ptotrec` | `numeric(13,6)` | `number` | No | Sin etiqueta verificada |  |
| `brenova` | `char(1)` | `string` | No | Sin etiqueta verificada |  |
| `istatcer` | `char(1)` | `string` | No | Sin etiqueta verificada |  |
| `mvalor` | `numeric(17,2)` | `number` | No | Suma Asegurada |  |
| `ptasbasi` | `numeric(13,6)` | `number` | No | Sin etiqueta verificada |  |
| `fdesde` | `datetime` | `string (date- time)` | No | Inicia Vigencia |  |
| `fhasta` | `datetime` | `string (date- time)` | No | Termina Vigencia |  |
| `femision` | `datetime` | `string (date- time)` | No | Sin etiqueta verificada |  |
| `fbaja` | `datetime` | `string (date- time)` | No | Sin etiqueta verificada |  |
| `fanulacion` | `datetime` | `string (date- time)` | No | Sin etiqueta verificada |  |
| `crelpago` | `nchar(34)` | `string` | No | Sin etiqueta verificada |  |
| `xnprestamo` | `nvarchar(25)` | `string` | No | No. Préstamo |  |
| `preportable` | `bit` | `boolean` | No | Sin etiqueta verificada |  |
| `bcumulo` | `bit` | `boolean` | No | Sin etiqueta verificada |  |
| `cprog` | `char(20)` | `string` | No | Sin etiqueta verificada |  |
| `ifuente` | `char(10)` | `string` | No | Sin etiqueta verificada |  |
| `bok` | `char(1)` | `string` | No | Sin etiqueta verificada |  |
| `cerror` | `char(20)` | `string` | No | Sin etiqueta verificada |  |
| `fingreso` | `datetime` | `string (date- time)` | No | Sin etiqueta verificada |  |
| `cusuario` | `numeric(11,0)` | `integer` | No | Sin etiqueta verificada |  |
| `ccategoria` | `smallint` | `integer` | No | Sin etiqueta verificada |  |
| `cusuarioauto` | `numeric(11,0)` | `integer` | No | Sin etiqueta verificada |  |
| `ccategoriaauto` | `smallint` | `integer` | No | Sin etiqueta verificada |  |
| `fultmod` | `datetime` | `string (date- time)` | No | Sin etiqueta verificada |  |
| `cusuariomod` | `numeric(11,0)` | `integer` | No | Sin etiqueta verificada |  |
| `ccategoriamod` | `smallint` | `integer` | No | Sin etiqueta verificada |  |
| `finca` | `nvarchar(40)` | `string` | No | Finca |  |
| `rollo` | `nvarchar(40)` | `string` | No | Rollo |  |
| `documento` | `nvarchar(40)` | `string` | No | Doc. |  |
| `ccumulo` | `int` | `integer` | No | Sin etiqueta verificada |  |
| `mapax` | `float` | `number` | No | Sin etiqueta verificada |  |
| `mapay` | `float` | `number` | No | Sin etiqueta verificada |  |
| `edificio` | `nvarchar(500)` | `string` | No | Edificio |  |
| `edificio_no` | `nvarchar(50)` | `string` | No | Apto/Casa No. |  |
| `xngarantia` | `nvarchar(50)` | `string` | No | No. Garantía |  |
| `xnoperacion` | `nvarchar(50)` | `string` | No | Tipo Operación |  |
| `cedificio` | `int` | `integer` | No | Edificio |  |
| `mvalorext` | `numeric(17,2)` | `number` | No | Sin etiqueta verificada |  |

### Proyectos

| Campo | Tipo SQL | Tipo JSON | Requerido | Etiqueta SIS9 | Mapeo SIS9 |
|---|---|---|---|---|---|
| `u_version` | `char(1)` | `string` | No | Sin etiqueta verificada |  |
| `cramo` | `smallint` | `integer` | No | Tipo de Fianza |  |
| `cnpoliza` | `char(23)` | `string` | No | Póliza |  |
| `cplan` | `char(10)` | `string` | No | Tipo de Plan |  |
| `cagrupa` | `numeric(11,0)` | `integer` | No | Sin etiqueta verificada |  |
| `cci_afavor` | `numeric(13,0)` | `integer` | No | A favor de (código) |  |
| `casegurado` | `numeric(13,0)` | `integer` | No | Asegurado |  |
| `ctenedor` | `numeric(13,0)` | `integer` | No | Tomador |  |
| `cbeneficiario` | `numeric(13,0)` | `integer` | No | Código SIS (A Favor de) |  |
| `cacreedor` | `numeric(13,0)` | `integer` | No | Sin etiqueta verificada |  |
| `NombProy` | `varchar(3000)` | `string` | No | Descripción del Objeto Afianzado | `InsuredObject.jValues.desc_objeto_afianzado` |
| `Status` | `char(1)` | `string` | No | Sin etiqueta verificada |  |
| `Fdesde` | `datetime` | `string (date- time)` | No | Inicia Vigencia |  |
| `Fhasta` | `datetime` | `string (date- time)` | No | Termina Vigencia |  |
| `Suma` | `numeric(17,2)` | `number` | No | Suma Afianzada |  |
| `NContrato` | `nchar(200)` | `string` | No | No. Contrato / No. Autosecuestro |  |
| `NLicitacion` | `varchar(50)` | `string` | No | No. Licitación |  |
| `NProyecto` | `varchar(50)` | `string` | No | No. Proyecto |  |
| `cmercado` | `smallint` | `integer` | No | Sin etiqueta verificada |  |
| `cactividad` | `numeric(8,0)` | `integer` | No | Actividad |  |
| `pactividad` | `numeric(13,6)` | `number` | No | Sin etiqueta verificada |  |
| `criesgo` | `smallint` | `integer` | No | Sin etiqueta verificada |  |
| `priesgo` | `numeric(13,6)` | `number` | No | Sin etiqueta verificada |  |
| `cclaries` | `smallint` | `integer` | No | Clase de Riesgo |  |
| `cclarie` | `smallint` | `integer` | No | Sin etiqueta verificada |  |
| `cultrec` | `numeric(26,0)` | `integer` | No | Sin etiqueta verificada |  |
| `femision` | `datetime` | `string (date- time)` | No | Sin etiqueta verificada |  |
| `xobserva` | `varchar(3000)` | `string` | No | Descripción del Endoso |  |
| `xobsimp` | `char(3000)` | `string` | No | Observaciones de la Emisión |  |
| `bobsimp` | `char(1)` | `string` | No | Sin etiqueta verificada |  |
| `fanulacion` | `datetime` | `string (date- time)` | No | Sin etiqueta verificada |  |
| `xnprestamo` | `nchar(150)` | `string` | No | Secuestrante / Secuestrado |  |
| `brenova` | `char(1)` | `string` | No | Sin etiqueta verificada |  |
| `canula` | `smallint` | `integer` | No | Sin etiqueta verificada |  |
| `bcumulo` | `bit` | `boolean` | No | Sin etiqueta verificada |  |
| `cprog` | `char(20)` | `string` | No | Sin etiqueta verificada |  |
| `ifuente` | `char(10)` | `string` | No | Sin etiqueta verificada |  |
| `bok` | `char(1)` | `string` | No | Sin etiqueta verificada |  |
| `cerror` | `char(20)` | `string` | No | Sin etiqueta verificada |  |
| `fingreso` | `datetime` | `string (date- time)` | No | Sin etiqueta verificada |  |
| `cusuario` | `numeric(11,0)` | `integer` | No | Sin etiqueta verificada |  |
| `ccategoria` | `smallint` | `integer` | No | Sin etiqueta verificada |  |
| `cusuarioauto` | `numeric(11,0)` | `integer` | No | Sin etiqueta verificada |  |
| `ccategoriaauto` | `smallint` | `integer` | No | Sin etiqueta verificada |  |
| `fultmod` | `datetime` | `string (date- time)` | No | Sin etiqueta verificada |  |
| `cusuariomod` | `numeric(11,0)` | `integer` | No | Sin etiqueta verificada |  |
| `ccategoriamod` | `smallint` | `integer` | No | Sin etiqueta verificada |  |
| `xgarantia` | `nchar(300)` | `string` | No | Descripción de Garantía |  |
| `valor_garantia` | `decimal(18,2)` | `number` | No | Valor de Garantía |  |
| `num_referencia_ext` | `char(15)` | `string` | No | No. Refrendo / Declaración |  |
| `num_oc` | `char(15)` | `string` | No | No. Orden de Compra |  |
| `num_actoPublico` | `char(50)` | `string` | No | Acto Público |  |
| `num_compraMenor` | `char(15)` | `string` | No | Compra Menor |  |
| `f_actoPublico` | `datetime` | `string (date- time)` | No | Fecha Acto Público/Licitación |  |
| `Num_solprecio` | `char(15)` | `string` | No | No. Sol. de Precio |  |
| `OProceder` | `bit` | `boolean` | No | Orden de Proceder |  |
| `IVigenciaf` | `char(2)` | `string` | No | Sin etiqueta verificada |  |
| `TLicitacion` | `numeric(18,0)` | `integer` | No | Tipo de Licitación |  |
| `TVigencia` | `int` | `integer` | No | Tipo de Vigencia |  |
| `TCalendario` | `int` | `integer` | No | Tipo de Calendario |  |

### vhcerti

| Campo | Tipo SQL | Tipo JSON | Requerido | Etiqueta SIS9 | Mapeo SIS9 |
|---|---|---|---|---|---|
| `cramo` | `smallint` | `integer` | No | Ramo |  |
| `cnpoliza` | `char(23)` | `string` | No | Sin etiqueta verificada |  |
| `cplan` | `char(10)` | `string` | No | Tipo de Plan |  |
| `cagrupa` | `numeric(11,0)` | `integer` | No | Uso Vehículo |  |
| `cproces` | `numeric(15,0)` | `integer` | No | N° Oferta |  |
| `casegurado` | `numeric(13,0)` | `integer` | No | Asegurado |  |
| `ctenedor` | `numeric(13,0)` | `integer` | No | Tomador |  |
| `cbeneficiario` | `numeric(13,0)` | `integer` | No | Beneficiario |  |
| `ctipo` | `smallint` | `integer` | No | Tipo |  |
| `cacreedor` | `numeric(13,0)` | `integer` | No | Acreedor |  |
| `ccategovh` | `smallint` | `integer` | No | Sin etiqueta verificada |  |
| `claseveh` | `smallint` | `integer` | No | Sin etiqueta verificada |  |
| `cmarca` | `numeric(16,0)` | `integer` | No | Marca |  |
| `cmodelo` | `numeric(16,0)` | `integer` | No | Modelo |  |
| `cano` | `smallint` | `integer` | No | Año |  |
| `cdoccob` | `numeric(26,0)` | `integer` | No | Sin etiqueta verificada |  |
| `cmercado` | `smallint` | `integer` | No | Sin etiqueta verificada |  |
| `cactividad` | `numeric(8,0)` | `integer` | No | Sin etiqueta verificada |  |
| `imodcon` | `char(1)` | `string` | No | Sin etiqueta verificada |  |
| `cultrec` | `numeric(26,0)` | `integer` | No | Sin etiqueta verificada |  |
| `mvalor` | `numeric(17,2)` | `number` | No | Valor de riesgo |  |
| `mvalor_n` | `numeric(17,2)` | `number` | No | Valor nuevo |  |
| `mdepreci_men` | `numeric(18,2)` | `number` | No | Sin etiqueta verificada |  |
| `pdepreci_men` | `numeric(11,4)` | `number` | No | Sin etiqueta verificada |  |
| `xplaca` | `char(15)` | `string` | No | Placa |  |
| `xsercar` | `nvarchar(60)` | `string` | No | Serie de Chasis |  |
| `xsermot` | `char(60)` | `string` | No | Serie de Motor |  |
| `xcolor` | `char(60)` | `string` | No | Color |  |
| `qpuestos` | `smallint` | `integer` | No | Puestos |  |
| `qtoneladas` | `float` | `number` | No | Sin etiqueta verificada |  |
| `qanoexp` | `tinyint` | `integer` | No | Sin etiqueta verificada |  |
| `xconductor` | `char(60)` | `string` | No | Sin etiqueta verificada |  |
| `ilicencia` | `char(1)` | `string` | No | Sin etiqueta verificada |  |
| `iexpmanejo` | `char(1)` | `string` | No | Sin etiqueta verificada |  |
| `xlicencia` | `char(16)` | `string` | No | Sin etiqueta verificada |  |
| `istatcer` | `char(1)` | `string` | No | Sin etiqueta verificada |  |
| `femilic` | `datetime` | `string (date- time)` | No | Sin etiqueta verificada |  |
| `fvenlic` | `datetime` | `string (date- time)` | No | Sin etiqueta verificada |  |
| `fhasta` | `datetime` | `string (date- time)` | No | V. Termina |  |
| `femision` | `datetime` | `string (date- time)` | No | Sin etiqueta verificada |  |
| `fbaja` | `datetime` | `string (date- time)` | No | Sin etiqueta verificada |  |
| `xobserva` | `nvarchar(800)` | `string` | No | Descripciones Extras |  |
| `xobsimp` | `char(255)` | `string` | No | Sin etiqueta verificada |  |
| `bobsimp` | `char(1)` | `string` | No | Sin etiqueta verificada |  |
| `fanulacion` | `datetime` | `string (date- time)` | No | Sin etiqueta verificada |  |
| `xnprestamo` | `nvarchar(25)` | `string` | No | No. Préstamo |  |
| `brenova` | `char(1)` | `string` | No | Sin etiqueta verificada |  |
| `bvhoficial` | `char(1)` | `string` | No | Sin etiqueta verificada |  |
| `bcargpelig` | `char(1)` | `string` | No | Sin etiqueta verificada |  |
| `canula` | `smallint` | `integer` | No | Sin etiqueta verificada |  |
| `qunidades` | `smallint` | `integer` | No | Sin etiqueta verificada |  |
| `xvin` | `char(30)` | `string` | No | VIN |  |
| `fanomat` | `smallint` | `integer` | No | Sin etiqueta verificada |  |
| `bcumulo` | `bit` | `boolean` | No | Sin etiqueta verificada |  |
| `cprog` | `char(20)` | `string` | No | Sin etiqueta verificada |  |
| `ifuente` | `char(10)` | `string` | No | Sin etiqueta verificada |  |
| `bok` | `char(1)` | `string` | No | Sin etiqueta verificada |  |
| `cerror` | `char(20)` | `string` | No | Sin etiqueta verificada |  |
| `fingreso` | `datetime` | `string (date- time)` | No | Sin etiqueta verificada |  |
| `cusuario` | `numeric(11,0)` | `integer` | No | Sin etiqueta verificada |  |
| `ccategoria` | `smallint` | `integer` | No | Sin etiqueta verificada |  |
| `cusuarioauto` | `numeric(11,0)` | `integer` | No | Sin etiqueta verificada |  |
| `ccategoriaauto` | `smallint` | `integer` | No | Sin etiqueta verificada |  |
| `fultmod` | `datetime` | `string (date- time)` | No | Sin etiqueta verificada |  |
| `cusuariomod` | `numeric(11,0)` | `integer` | No | Sin etiqueta verificada |  |
| `ccategoriamod` | `smallint` | `integer` | No | Sin etiqueta verificada |  |
| `qdetalle` | `numeric(11,0)` | `integer` | No | Sin etiqueta verificada |  |
| `mtotpri` | `numeric(17,2)` | `number` | No | Sin etiqueta verificada |  |
| `itipoprod` | `char(2)` | `string` | No | Sin etiqueta verificada |  |
| `mtotcom` | `numeric(17,2)` | `number` | No | Sin etiqueta verificada |  |
| `Xmarca` | `nvarchar(60)` | `string` | No | Marca |  |
| `Xmodelo` | `nvarchar(60)` | `string` | No | Modelo |  |
| `Xtipo` | `nvarchar(60)` | `string` | No | Tipo |  |
| `xtipocomb` | `nchar(15)` | `string` | No | Combustible |  |
| `xtipotrans` | `nchar(15)` | `string` | No | Transmisión |  |
| `itipotrans` | `int` | `integer` | No | Transmisión |  |
| `qcilindros` | `int` | `integer` | No | Cilindros |  |
| `qpuertas` | `int` | `integer` | No | Puertas |  |
| `xcategolic` | `char(16)` | `string` | No | Sin etiqueta verificada |  |
| `xsercar1` | `nvarchar(60)` | `string` | No | Sin etiqueta verificada |  |


## Servicio Replica 3.pdf

- **Endpoint:** `https://api-bc-dev.gbstageaws.com/v1/replicas/ebanking/replication/rp/execute`
- **ID(s) de configuración:** `SIS-REP-BAN-TA3-V1`
- **Tablas documentadas:** 9
- **Campos extraídos:** 264

### acreedores

| Campo | Tipo SQL | Tipo JSON | Requerido | Etiqueta SIS9 | Mapeo SIS9 |
|---|---|---|---|---|---|
| `DF_COD_CIA` | `smallint` | `number` | Sí | Acreedor |  |
| `DF_DESCRIPCION` | `varchar(100)` | `string` | No | Acreedor |  |
| `DF_DESC_CORTA` | `varchar(25)` | `string` | No | Sin etiqueta verificada |  |
| `DF_CONTACTO` | `varchar(100)` | `string` | No | Sin etiqueta verificada |  |
| `DF_DIRECCION` | `varchar(250)` | `string` | No | Sin etiqueta verificada |  |
| `DF_TELEFONO` | `varchar(14)` | `string` | No | Sin etiqueta verificada |  |
| `DF_EXTENSION` | `varchar(5)` | `string` | No | Sin etiqueta verificada |  |
| `DF_FAX` | `varchar(14)` | `string` | No | Sin etiqueta verificada |  |
| `DF_E_MAIL` | `varchar(40)` | `string` | No | Sin etiqueta verificada |  |
| `DF_APARTADO` | `varchar(20)` | `string` | No | Sin etiqueta verificada |  |
| `DF_ZONA` | `varchar(20)` | `string` | No | Sin etiqueta verificada |  |
| `DF_CIUDAD` | `varchar(2)` | `string` | No | Sin etiqueta verificada |  |
| `DF_PAIS` | `varchar(2)` | `string` | No | Sin etiqueta verificada |  |
| `DF_LOCAL` | `bit` | `boolean` | Sí | Sin etiqueta verificada |  |
| `DF_ES_ACREEDOR` | `bit` | `boolean` | Sí | Sin etiqueta verificada |  |
| `DF_ES_BANCO` | `bit` | `boolean` | Sí | Sin etiqueta verificada |  |
| `DF_ES_CIA_DESCUENTO` | `bit` | `boolean` | Sí | Sin etiqueta verificada |  |
| `DF_ES_COASEGURADORA` | `bit` | `boolean` | Sí | Sin etiqueta verificada |  |
| `DF_ES_REASEGURO` | `bit` | `boolean` | Sí | Sin etiqueta verificada |  |
| `DF_ES_SUCURSAL_BANCO` | `bit` | `boolean` | Sí | Sin etiqueta verificada |  |
| `DF_GMANEJO_COASEG` | `float` | `number` | No | Sin etiqueta verificada |  |
| `DF_GMANEJO_COASEG_G` | `OB float` | `number` | No | Sin etiqueta verificada |  |
| `DF_TIPO_ID` | `varchar(1)` | `string` | No | Sin etiqueta verificada |  |
| `DF_CEDULA_RUC` | `varchar(20)` | `string` | No | Sin etiqueta verificada |  |
| `DF_PROV_ROLLO` | `varchar(5)` | `string` | No | Sin etiqueta verificada |  |
| `DF_TOMO_IMAGEN` | `varchar(4)` | `string` | No | Sin etiqueta verificada |  |
| `DF_ASIENTO_FICHA` | `varchar(6)` | `string` | No | Sin etiqueta verificada |  |
| `DF_CED_COD` | `varchar(2)` | `string` | No | Sin etiqueta verificada |  |
| `DF_CUENTA_CIA` | `varchar(50)` | `string` | No | Sin etiqueta verificada |  |
| `DF_TIPO_PAGO` | `varchar(1)` | `string` | No | Sin etiqueta verificada |  |
| `DF_BANCO_REAS` | `varchar(100)` | `string` | No | Sin etiqueta verificada |  |
| `DF_DIRECCION_BANCO_R` | `EAS varchar(200)` | `string` | No | Sin etiqueta verificada |  |
| `COD_ACREE` | `int` | `number` | No | Sin etiqueta verificada |  |

### (no especificada)

| Campo | Tipo SQL | Tipo JSON | Requerido | Etiqueta SIS9 | Mapeo SIS9 |
|---|---|---|---|---|---|
| `ccategoriamod` | `smallint` | `number` | No | Sin etiqueta verificada |  |

### macoberturas

| Campo | Tipo SQL | Tipo JSON | Requerido | Etiqueta SIS9 | Mapeo SIS9 |
|---|---|---|---|---|---|
| `cramo` | `smallint` | `number` | No | Sin etiqueta verificada |  |
| `ccobertura` | `nvarchar(4)` | `string` | No | Codigo Cober. |  |
| `u_version` | `nvarchar(1)` | `string` | No | Sin etiqueta verificada |  |
| `fdesde` | `datetime` | `string` | No | Inicia |  |
| `fhasta` | `datetime` | `string` | No | Finaliza |  |
| `ccoberdepe` | `nvarchar(4)` | `string` | No | Cobertura de la que Depende |  |
| `xdescripcion_l` | `nvarchar(15 0)` | `string` | No | Descripción |  |
| `xdescripcion_c` | `nvarchar(15)` | `string` | No | Descripción Corta |  |
| `xabreviatura` | `nvarchar(5)` | `string` | No | Abreviatura |  |
| `msumaexceso` | `decimal(17,2 )` | `number` | No | Suma Exceso |  |
| `pcomision` | `decimal(11,4 )` | `number` | No | Porcentaje de la Comisión (%) |  |
| `mcomision` | `decimal(17,2 )` | `number` | No | Monto de la Comisión |  |
| `brutcal` | `bit` | `boolean` | Sí | Sin etiqueta verificada |  |
| `bprocsal` | `nvarchar(1)` | `string` | No | Sin etiqueta verificada |  |
| `bobligatoria` | `nvarchar(1)` | `string` | No | ¿Es Obligatoria? |  |
| `ccontrea` | `smallint` | `number` | No | Contrato Reaseguro |  |
| `cramoconta` | `nvarchar(28)` | `string` | No | Sin etiqueta verificada |  |
| `cramorea` | `smallint` | `number` | No | Ramo Reaseguro |  |
| `cramopcnd` | `smallint` | `number` | No | Sin etiqueta verificada |  |
| `ccoberpcnd` | `nvarchar(4)` | `string` | No | Sin etiqueta verificada |  |
| `cramoint` | `smallint` | `number` | No | Sin etiqueta verificada |  |
| `ccoberturaint` | `smallint` | `number` | No | Sin etiqueta verificada |  |
| `cmoneda` | `nvarchar(4)` | `string` | No | Moneda |  |
| `isuma` | `nvarchar(1)` | `string` | No | Suma Cobertura |  |
| `isumarecibo` | `nvarchar(1)` | `string` | No | Origen de Suma Aseg. |  |
| `isumarea` | `nvarchar(1)` | `string` | No | Suma Reaseguro |  |
| `bsuma_nuevo` | `bit` | `boolean` | Sí | Sin etiqueta verificada |  |
| `bprimadepe` | `bit` | `boolean` | Sí | Sin etiqueta verificada |  |
| `bsumadepe` | `bit` | `boolean` | Sí | Sin etiqueta verificada |  |
| `ccobercomp` | `nvarchar(4)` | `string` | No | Sin etiqueta verificada |  |
| `bimprime` | `bit` | `boolean` | Sí | Sin etiqueta verificada |  |
| `bmultimoneda` | `bit` | `boolean` | Sí | Sin etiqueta verificada |  |
| `bmonereci` | `bit` | `boolean` | Sí | Sin etiqueta verificada |  |
| `cmoneda_cont` | `nvarchar(4)` | `string` | No | Sin etiqueta verificada |  |
| `qordenimp` | `smallint` | `number` | No | Orden de Impresión |  |
| `bimpuesto` | `bit` | `boolean` | Sí | Cobra Impuesto |  |
| `iestado` | `nvarchar(1)` | `string` | No | Estado |  |
| `fingreso` | `datetime` | `string` | No | Sin etiqueta verificada |  |
| `cusuario` | `decimal(11,0 )` | `number` | No | Sin etiqueta verificada |  |
| `ccategoria` | `smallint` | `number` | No | Sin etiqueta verificada |  |
| `cusuarioauto` | `decimal(11,0 )` | `number` | No | Sin etiqueta verificada |  |
| `ccategoriaauto` | `smallint` | `number` | No | Sin etiqueta verificada |  |
| `fultmod` | `datetime` | `string` | No | Sin etiqueta verificada |  |
| `cusuariomod` | `decimal(11,0 )` | `number` | No | Sin etiqueta verificada |  |
| `ccategoriamod` | `smallint` | `number` | No | Sin etiqueta verificada |  |

### macontratos

| Campo | Tipo SQL | Tipo JSON | Requerido | Etiqueta SIS9 | Mapeo SIS9 |
|---|---|---|---|---|---|
| `ccont` | `smallint` | `number` | No | Contrato |  |
| `u_version` | `nvarchar(1)` | `string` | No | Sin etiqueta verificada |  |
| `xdescripcion_l` | `nvarchar(60)` | `string` | No | Sin etiqueta verificada |  |
| `xdescripcion_c` | `nvarchar(15)` | `string` | No | Sin etiqueta verificada |  |
| `xabreviatura` | `nvarchar(5)` | `string` | No | Sin etiqueta verificada |  |
| `icatcont` | `nvarchar(1)` | `string` | No | Sin etiqueta verificada |  |
| `fingreso` | `datetime` | `string` | No | Sin etiqueta verificada |  |
| `cusuario` | `decimal(11,0 )` | `number` | No | Sin etiqueta verificada |  |
| `ccategoria` | `smallint` | `number` | No | Sin etiqueta verificada |  |
| `cusuarioauto` | `decimal(11,0 )` | `number` | No | Sin etiqueta verificada |  |
| `ccategoriaauto` | `smallint` | `number` | No | Sin etiqueta verificada |  |
| `fultmod` | `datetime` | `string` | No | Sin etiqueta verificada |  |
| `cusuariomod` | `decimal(11,0 )` | `number` | No | Sin etiqueta verificada |  |
| `ccategoriamod` | `smallint` | `number` | No | Sin etiqueta verificada |  |

### maendosos

| Campo | Tipo SQL | Tipo JSON | Requerido | Etiqueta SIS9 | Mapeo SIS9 |
|---|---|---|---|---|---|
| `cramo` | `smallint` | `number` | Sí | Ramo |  |
| `cendoso` | `int` | `number` | Sí | Código |  |
| `xdescripcion` | `char(50)` | `string` | No | Descripción |  |
| `signo` | `smallint` | `number` | No | Prima negativa |  |
| `iestado` | `char(1)` | `string` | No | Estado |  |
| `ifase` | `char(1)` | `string` | No | Sin etiqueta verificada |  |
| `itiporec` | `char(2)` | `string` | No | Tipo de Recibo |  |
| `xformsalida` | `char(30)` | `string` | No | Nombe de la Tabla |  |
| `norden` | `smallint` | `number` | No | Orden |  |
| `bcalcProrrata` | `bit` | `boolean` | No | Calcula Prorrata |  |
| `bgastos` | `bit` | `boolean` | No | Tiene Gastos |  |
| `itiposel` | `nvarchar(5)` | `string` | No | Tipo de Endoso |  |
| `xtipo_inex` | `char(30)` | `string` | No | Columna Afectada |  |
| `itipocalculo` | `char(2)` | `string` | No | Sin etiqueta verificada |  |
| `itipocalculoccategotr` | `int` | `number` | No | Grupo |  |
| `tipoOp` | `char(1)` | `string` | No | Sin etiqueta verificada |  |
| `cplan` | `nvarchar(ma x)` | `string` | No | Plan |  |
| `vrea` | `bit` | `boolean` | No | Reaseguro |  |
| `veds` | `bit` | `boolean` | No | V.Endoso |  |
| `vcuadre` | `bit` | `boolean` | No | Valida Cuadre Rea |  |
| `vdesplaza` | `bit` | `boolean` | No | Desplaza Fecha |  |

### maplanes

| Campo | Tipo SQL | Tipo JSON | Requerido | Etiqueta SIS9 | Mapeo SIS9 |
|---|---|---|---|---|---|
| `cramo` | `smallint` | `number` | No | Ramo |  |
| `cplan` | `nvarchar(10)` | `string` | No | Código |  |
| `u_version` | `nvarchar(1)` | `string` | No | Sin etiqueta verificada |  |
| `cmoneda` | `nvarchar(4)` | `string` | No | Moneda |  |
| `cagrupa` | `decimal(11,0 )` | `number` | No | Sin etiqueta verificada |  |
| `xplan` | `nvarchar(60)` | `string` | No | Descripción Plan |  |
| `xplan_c` | `nvarchar(25)` | `string` | No | Descripción Corta |  |
| `xperiodo` | `nvarchar(4)` | `string` | No | Sin etiqueta verificada |  |
| `breapol` | `bit` | `boolean` | Sí | Sin etiqueta verificada |  |
| `idevolucion` | `nvarchar(1)` | `string` | No | Sin etiqueta verificada |  |
| `cdisprod` | `decimal(11,0 )` | `number` | No | Productor |  |
| `cejecta` | `decimal(11,0 )` | `number` | No | Agente Bancario |  |
| `csupervisor` | `decimal(11,0 )` | `number` | No | Supervisor |  |
| `istatplan` | `nvarchar(1)` | `string` | No | Estado |  |
| `xobserva` | `nvarchar(50 0)` | `string` | No | Observación |  |
| `qedadmax` | `decimal(11,0 )` | `number` | No | Sin etiqueta verificada |  |
| `iperren` | `smallint` | `number` | No | Sin etiqueta verificada |  |
| `itiporen` | `nvarchar(1)` | `string` | No | Tipo de Vigencia |  |
| `bcom_plan` | `bit` | `boolean` | Sí | Sin etiqueta verificada |  |
| `bprimareno` | `bit` | `boolean` | Sí | Sin etiqueta verificada |  |
| `bcaldctoexp` | `bit` | `boolean` | Sí | Sin etiqueta verificada |  |
| `bgastos` | `bit` | `boolean` | Sí | Sin etiqueta verificada |  |
| `mgastos` | `decimal(17,2 )` | `number` | No | Monto fijo de Gasto |  |
| `mgastosmin` | `decimal(17,2 )` | `number` | No | Monto Minimo de Gasto |  |
| `mgastosmax` | `decimal(17,2 )` | `number` | No | Monto Maximo del Gasto |  |
| `msuma` | `decimal(17,2 )` | `number` | No | Suma Asegurada Mínima |  |
| `bbs` | `bit` | `boolean` | Sí | Banca Seguros |  |
| `fingreso` | `datetime` | `string` | No | Sin etiqueta verificada |  |
| `cusuario` | `decimal(11,0 )` | `number` | No | Sin etiqueta verificada |  |
| `fultmod` | `datetime` | `string` | No | Sin etiqueta verificada |  |
| `ccategoria` | `smallint` | `number` | No | Permite Colectivos |  |
| `cusuarioauto` | `decimal(11,0 )` | `number` | No | Tasa por Millares |  |
| `ccategoriaauto` | `smallint` | `number` | No | Sin etiqueta verificada |  |
| `cusuariomod` | `decimal(11,0 )` | `number` | No | Sin etiqueta verificada |  |
| `ccategoriamod` | `smallint` | `number` | No | Sin etiqueta verificada |  |
| `descripcion` | `nvarchar(50 0)` | `string` | No | Sin etiqueta verificada |  |
| `Pgasto` | `decimal(17,2 )` | `number` | No | Porcentaje sobre Prima |  |
| `frepago` | `nvarchar(15)` | `string` | No | Frecuencia de pagos |  |
| `forpago` | `nvarchar(15)` | `string` | No | Forma de Pago |  |
| `oproceder` | `bit` | `boolean` | No | Orden de proceder |  |
| `tvigencias` | `nvarchar(15)` | `string` | No | Tipo vigencia |  |
| `durameses` | `nvarchar(1)` | `string` | No | Duración |  |
| `duraanios` | `nvarchar(1)` | `string` | No | Duración |  |
| `MaxSAsegRen` | `decimal(16,2 )` | `number` | No | Monto Minimo S.A. Renovación |  |
| `CPLAN_DESTINO` | `char(15)` | `string` | No | Sin etiqueta verificada |  |
| `I_DEPRECIACION` | `char(1)` | `string` | No | Tipo Depreciación |  |
| `P_DEPRECIACION` | `decimal(16,2 )` | `number` | No | % Depreciación |  |
| `itipoperplan` | `int` | `number` | No | Tipo persona al que aplica el plan |  |
| `indciclo` | `bit` | `boolean` | No | Fecha escalonada por intervalo |  |
| `indDat` | `bit` | `boolean` | No | Datos Variables |  |
| `edsEsp` | `int` | `number` | No | Endoso Especial |  |
| `isCargaM` | `bit` | `boolean` | No | Sin etiqueta verificada |  |

### maramos

| Campo | Tipo SQL | Tipo JSON | Requerido | Etiqueta SIS9 | Mapeo SIS9 |
|---|---|---|---|---|---|
| `cramo` | `smallint` | `number` | Sí | Código |  |
| `u_version` | `nvarchar(1)` | `string` | No | Sin etiqueta verificada |  |
| `xdescripcion_l` | `nvarchar(60)` | `string` | No | Descripción Completa |  |
| `xdescripcion_c` | `nvarchar(15)` | `string` | No | Descripción Corta |  |
| `xabreviatura` | `nvarchar(7)` | `string` | No | Abreviatura |  |
| `pcomision` | `decimal(11,4 )` | `number` | No | % de Comisión |  |
| `mcomision` | `decimal(17,2 )` | `number` | No | Monto de Comisión |  |
| `pdevcp_1` | `decimal(11,4 )` | `number` | No | % Devolución 01 Mes |  |
| `pdevcp_2` | `decimal(11,4 )` | `number` | No | % Devolución 02 Mes |  |
| `pdevcp_3` | `decimal(11,4 )` | `number` | No | % Devolución 03 Mes |  |
| `pdevcp_4` | `decimal(11,4 )` | `number` | No | % Devolución 04 Mes |  |
| `pdevcp_5` | `decimal(11,4 )` | `number` | No | % Devolución 05 Mes |  |
| `pdevcp_6` | `decimal(11,4 )` | `number` | No | % Devolución 06 Mes |  |
| `pdevcp_7` | `decimal(11,4 )` | `number` | No | % Devolución 07 Mes |  |
| `pdevcp_8` | `decimal(11,4 )` | `number` | No | % Devolución 08 Mes |  |
| `pdevcp_9` | `decimal(11,4 )` | `number` | No | % Devolución 09 Mes |  |
| `pdevcp_11` | `decimal(11,4 )` | `number` | No | % Devolución 11 Mes |  |
| `pdevcp_12` | `decimal(11,4 )` | `number` | No | % Devolución 12 Mes |  |
| `pdevcp_13` | `decimal(11,4 )` | `number` | No | Sin etiqueta verificada |  |
| `pdevcp_14` | `decimal(11,4 )` | `number` | No | Sin etiqueta verificada |  |
| `pdevcp_15` | `decimal(11,4 )` | `number` | No | Sin etiqueta verificada |  |
| `pdevcp_16` | `decimal(11,4 )` | `number` | No | Sin etiqueta verificada |  |
| `pdevcp_17` | `decimal(11,4 )` | `number` | No | Sin etiqueta verificada |  |
| `pdevcp_18` | `decimal(11,4 )` | `number` | No | Sin etiqueta verificada |  |
| `pdevcp_19` | `decimal(11,4 )` | `number` | No | Sin etiqueta verificada |  |
| `pdevcp_20` | `decimal(11,4 )` | `number` | No | Sin etiqueta verificada |  |
| `pdevcp_21` | `decimal(11,4 )` | `number` | No | Sin etiqueta verificada |  |
| `pdevcp_22` | `decimal(11,4 )` | `number` | No | Sin etiqueta verificada |  |
| `pdevcp_23` | `decimal(11,4 )` | `number` | No | Sin etiqueta verificada |  |
| `pdevcp_24` | `decimal(11,4 )` | `number` | No | Sin etiqueta verificada |  |
| `pemicp_1` | `decimal(11,4 )` | `number` | No | % Emisión 01 Mes |  |
| `pemicp_2` | `decimal(11,4 )` | `number` | No | % Emisión 02 Mes |  |
| `pemicp_3` | `decimal(11,4 )` | `number` | No | % Emisión 03 Mes |  |
| `pemicp_4` | `decimal(11,4 )` | `number` | No | % Emisión 04 Mes |  |
| `pemicp_5` | `decimal(11,4 )` | `number` | No | % Emisión 05 Mes |  |
| `pemicp_6` | `decimal(11,4 )` | `number` | No | % Emisión 06 Mes |  |
| `pemicp_7` | `decimal(11,4 )` | `number` | No | % Emisión 07 Mes |  |
| `pemicp_8` | `decimal(11,4 )` | `number` | No | % Emisión 08 Mes |  |
| `pemicp_10` | `decimal(11,4 )` | `number` | No | % Emisión 10 Mes |  |
| `pemicp_11` | `decimal(11,4 )` | `number` | No | Sin etiqueta verificada |  |
| `pemicp_12` | `decimal(11,4 )` | `number` | No | Sin etiqueta verificada |  |
| `pemicp_13` | `decimal(11,4 )` | `number` | No | Sin etiqueta verificada |  |
| `pemicp_14` | `decimal(11,4 )` | `number` | No | Sin etiqueta verificada |  |
| `pemicp_15` | `decimal(11,4 )` | `number` | No | Sin etiqueta verificada |  |
| `pemicp_16` | `decimal(11,4 )` | `number` | No | Sin etiqueta verificada |  |
| `pemicp_17` | `decimal(11,4 )` | `number` | No | Sin etiqueta verificada |  |
| `pemicp_18` | `decimal(11,4 )` | `number` | No | Sin etiqueta verificada |  |
| `pemicp_19` | `decimal(11,4 )` | `number` | No | Sin etiqueta verificada |  |
| `pemicp_20` | `decimal(11,4 )` | `number` | No | Sin etiqueta verificada |  |
| `pemicp_21` | `decimal(11,4 )` | `number` | No | Sin etiqueta verificada |  |
| `pemicp_22` | `decimal(11,4 )` | `number` | No | Sin etiqueta verificada |  |
| `pemicp_23` | `decimal(11,4 )` | `number` | No | Sin etiqueta verificada |  |
| `pemicp_24` | `decimal(11,4 )` | `number` | No | Sin etiqueta verificada |  |
| `iemiprog` | `bit` | `boolean` | Sí | Sin etiqueta verificada |  |
| `cprograma` | `nvarchar(16)` | `string` | No | Sin etiqueta verificada |  |
| `cdatostec` | `nvarchar(16)` | `string` | No | Sin etiqueta verificada |  |
| `ctiporamo` | `nvarchar(1)` | `string` | No | Sin etiqueta verificada |  |
| `cproducto` | `bit` | `boolean` | Sí | Sin etiqueta verificada |  |
| `cramoint` | `smallint` | `number` | No | Tipo de Ramo |  |
| `iestado` | `nvarchar(1)` | `string` | No | Estado del Registro |  |
| `fingreso` | `datetime` | `string` | No | Sin etiqueta verificada |  |
| `cusuario` | `decimal(11,0 )` | `number` | No | Sin etiqueta verificada |  |
| `ccategoria` | `smallint` | `number` | No | Sin etiqueta verificada |  |
| `cusuarioauto` | `decimal(11,0 )` | `number` | No | Sin etiqueta verificada |  |
| `ccategoriaauto` | `smallint` | `number` | No | Sin etiqueta verificada |  |
| `cusuariomod` | `decimal(11,0 )` | `number` | No | Sin etiqueta verificada |  |
| `ccategoriamod` | `smallint` | `number` | No | Sin etiqueta verificada |  |
| `bgastos` | `bit` | `boolean` | Sí | Cobrar Derecho de Emisión |  |
| `bimpuesto` | `bit` | `boolean` | Sí | Cobrar Impuesto |  |
| `priesgocurso` | `decimal(10,2 )` | `number` | No | Sin etiqueta verificada |  |
| `TCargaM` | `int` | `number` | No | Sin etiqueta verificada |  |

### maramosrea

| Campo | Tipo SQL | Tipo JSON | Requerido | Etiqueta SIS9 | Mapeo SIS9 |
|---|---|---|---|---|---|
| `cramorea` | `smallint` | `number` | No | Ramo Reaseguro |  |
| `u_version` | `nvarchar(1)` | `string` | No | Sin etiqueta verificada |  |
| `xdescripcion_l` | `nvarchar(60)` | `string` | No | Ramo Reaseguro |  |
| `xdescripcion_c` | `nvarchar(15)` | `string` | No | Sin etiqueta verificada |  |
| `xabreviatura` | `nvarchar(5)` | `string` | No | Sin etiqueta verificada |  |
| `ctiporamo` | `nvarchar(1)` | `string` | No | Sin etiqueta verificada |  |
| `iestado` | `nvarchar(1)` | `string` | No | Sin etiqueta verificada |  |
| `fingreso` | `datetime` | `string` | No | Sin etiqueta verificada |  |
| `cusuario` | `decimal(11,0 )` | `number` | No | Sin etiqueta verificada |  |
| `ccategoria` | `smallint` | `number` | No | Sin etiqueta verificada |  |
| `cusuarioauto` | `decimal(11,0 )` | `number` | No | Sin etiqueta verificada |  |
| `ccategoriaauto` | `smallint` | `number` | No | Sin etiqueta verificada |  |
| `fultmod` | `datetime` | `string` | No | Sin etiqueta verificada |  |
| `cusuariomod` | `decimal(11,0 )` | `number` | No | Sin etiqueta verificada |  |
| `ccategoriamod` | `smallint` | `number` | No | Sin etiqueta verificada |  |

### matipos

| Campo | Tipo SQL | Tipo JSON | Requerido | Etiqueta SIS9 | Mapeo SIS9 |
|---|---|---|---|---|---|
| `cramo` | `smallint` | `number` | Sí | Sin etiqueta verificada |  |
| `ctipo` | `smallint` | `number` | Sí | Tipo / Tipo de Objeto |  |
| `u_version` | `nvarchar(1)` | `string` | No | Sin etiqueta verificada |  |
| `xtipo` | `nvarchar(60)` | `string` | No | Tipo / Tipo de Objeto |  |
| `fingreso` | `datetime` | `string` | No | Sin etiqueta verificada |  |
| `cusuario` | `decimal(11,0 )` | `number` | No | Sin etiqueta verificada |  |
| `ccategoria` | `smallint` | `number` | No | Sin etiqueta verificada |  |
| `cusuarioauto` | `decimal(11,0 )` | `number` | No | Sin etiqueta verificada |  |
| `ccategoriaauto` | `smallint` | `number` | No | Sin etiqueta verificada |  |
| `fultmod` | `datetime` | `string` | No | Sin etiqueta verificada |  |
| `cusuariomod` | `decimal(11,0 )` | `number` | No | Sin etiqueta verificada |  |
| `ccategoriamod` | `smallint` | `number` | No | Sin etiqueta verificada |  |


## Servicio Replica 4.pdf

- **Endpoint:** `https://api-bc-dev.gbstageaws.com/v1/replicas/ebanking/replication/rp/execute`
- **ID(s) de configuración:** `SIS-REP-BAN-TA4-V1`
- **Tablas documentadas:** 17
- **Campos extraídos:** 463

### DReservas

| Campo | Tipo SQL | Tipo JSON | Requerido | Etiqueta SIS9 | Mapeo SIS9 |
|---|---|---|---|---|---|
| `IDReserva` | `int` | `integer` | Sí | No.Reserva |  |
| `NSiniestro` | `int` | `integer` | No | Sin etiqueta verificada |  |
| `Serie` | `smallint` | `integer` | No | Cobertura |  |
| `Fecha` | `datetime` | `string` | No | Fecha |  |
| `Reserva` | `money` | `number` | No | Monto |  |
| `StatMayor` | `bit` | `boolean` | Sí | Sin etiqueta verificada |  |
| `Coprobante` | `int` | `integer` | No | Sin etiqueta verificada |  |
| `AnoMes` | `int` | `integer` | No | Sin etiqueta verificada |  |
| `Comentario` | `varchar(90)` | `string` | No | Descripción |  |
| `Quien` | `varchar(20)` | `string` | No | Creador |  |
| `Cuando` | `datetime` | `string` | No | F. Ingreso |  |
| `ReservaRET` | `money` | `number` | No | Sin etiqueta verificada |  |
| `ReservaCED` | `money` | `number` | No | Sin etiqueta verificada |  |
| `nano` | `smallint` | `integer` | No | Sin etiqueta verificada |  |
| `nauditoria` | `numeric(17,0)` | `number` | No | Sin etiqueta verificada |  |
| `cprog` | `char(20)` | `string` | No | Sin etiqueta verificada |  |
| `ifuente` | `char(10)` | `string` | No | Sin etiqueta verificada |  |
| `bok` | `char(1)` | `string` | No | Sin etiqueta verificada |  |
| `cerror` | `char(20)` | `string` | No | Sin etiqueta verificada |  |
| `fingreso` | `datetime` | `string` | No | Sin etiqueta verificada |  |
| `cusuario` | `numeric(11,0)` | `number` | No | Sin etiqueta verificada |  |
| `ccategoria` | `smallint` | `integer` | No | Sin etiqueta verificada |  |
| `cusuarioauto` | `numeric(11,0)` | `number` | No | Sin etiqueta verificada |  |
| `ccategoriaauto` | `smallint` | `integer` | No | Sin etiqueta verificada |  |
| `fultmod` | `datetime` | `string` | No | Sin etiqueta verificada |  |
| `cusuariomod` | `numeric(11,0)` | `number` | No | Sin etiqueta verificada |  |
| `ccategoriamod` | `smallint` | `integer` | No | Sin etiqueta verificada |  |
| `catres` | `smallint` | `integer` | No | Sin etiqueta verificada |  |

### dsolicit

| Campo | Tipo SQL | Tipo JSON | Requerido | Etiqueta SIS9 | Mapeo SIS9 |
|---|---|---|---|---|---|
| `numeamessol` | `int` | `integer` | Sí | Año y Mes |  |
| `numesoli` | `float` | `number` | Sí | N° Solicitud |  |
| `u_version` | `varchar(1)` | `string` | No | Sin etiqueta verificada |  |
| `cordenador` | `float` | `number` | No | Ordenante |  |
| `cid` | `varchar(30)` | `string` | No | Cédula o RUC |  |
| `casegurado` | `float` | `number` | No | Código SIS |  |
| `xbeneficiario` | `varchar(255)` | `string` | No | Beneficiario |  |
| `xbenadic` | `char(255)` | `string` | No | Beneficiario Adicional |  |
| `cdgotran` | `int` | `integer` | No | Transacción |  |
| `tipo_mov` | `varchar(2)` | `string` | No | Tipo Movimiento |  |
| `csucur` | `int` | `integer` | No | Sucursal |  |
| `concepto` | `nvarchar(350)` | `string` | No | Concepto |  |
| `fechsoli` | `datetime` | `string` | No | Fecha Solicitud |  |
| `fechlimi` | `datetime` | `string` | No | Fecha Lím. Pago |  |
| `fechapro` | `datetime` | `string` | No | Sin etiqueta verificada |  |
| `fechimpr` | `datetime` | `string` | No | Impresión Desde |  |
| `fechanul` | `datetime` | `string` | No | Sin etiqueta verificada |  |
| `canula` | `int` | `integer` | No | Sin etiqueta verificada |  |
| `stattran` | `varchar(2)` | `string` | No | Frec. de Pago |  |
| `fechvigen` | `datetime` | `string` | No | Sin etiqueta verificada |  |
| `statsoli` | `varchar(1)` | `string` | No | Estado |  |
| `mnto_pago` | `money` | `number` | No | Mnto Pago |  |
| `mnto_ret` | `money` | `number` | No | Mnto Retención 1 |  |
| `mnto_ret1` | `money` | `number` | No | Mnto Retención 2 |  |
| `mnto_imp` | `money` | `number` | No | Mnto Impuesto |  |
| `mnto_ded` | `money` | `number` | No | Mnto Deducción |  |
| `mnto_cheque` | `money` | `number` | No | Mnto Cheque |  |
| `cmoneda` | `varchar(4)` | `string` | No | Moneda |  |
| `ptasamon` | `float` | `number` | No | T. Cambio |  |
| `centcost` | `int` | `integer` | No | Centro de Costo |  |
| `cramo` | `int` | `integer` | No | Ramo |  |
| `crecibo` | `float` | `number` | No | Sin etiqueta verificada |  |
| `cnpoliza` | `varchar(30)` | `string` | No | No. Póliza |  |
| `numesini` | `varchar(50)` | `string` | No | Siniestro No. |  |
| `csinies` | `numeric(20,0)` | `number` | No | Sin etiqueta verificada |  |
| `cdisprod` | `int` | `integer` | No | Productor |  |
| `caprueba1` | `float` | `number` | No | Sin etiqueta verificada |  |
| `cbancia` | `numeric(20,0)` | `number` | No | Chequera |  |
| `cestaapro1` | `varchar(2)` | `string` | No | Sin etiqueta verificada |  |
| `fechaapro1` | `datetime` | `string` | No | Sin etiqueta verificada |  |
| `caprueba2` | `float` | `number` | No | Sin etiqueta verificada |  |
| `cestaapro2` | `varchar(2)` | `string` | No | Sin etiqueta verificada |  |
| `fechaapro2` | `datetime` | `string` | No | Sin etiqueta verificada |  |
| `capruebate` | `float` | `number` | No | Sin etiqueta verificada |  |
| `cestaaprote` | `varchar(2)` | `string` | No | Sin etiqueta verificada |  |
| `fechaaprote` | `datetime` | `string` | No | Sin etiqueta verificada |  |
| `ccuentaban` | `varchar(30)` | `string` | No | Cuenta Bancaria |  |
| `numecheq` | `float` | `number` | No | Cheque |  |
| `numetrans` | `float` | `number` | No | Sin etiqueta verificada |  |
| `numedoc` | `float` | `number` | No | Id Pago |  |
| `numeimprs` | `int` | `integer` | No | Sin etiqueta verificada |  |
| `cforimpr` | `varchar(1)` | `string` | No | Sin etiqueta verificada |  |
| `xobserva` | `varchar(300)` | `string` | No | Observaciones |  |
| `fingreso` | `datetime` | `string` | No | Sin etiqueta verificada |  |
| `cpais_des` | `smallint` | `integer` | No | Pais |  |
| `cciudad_des` | `char(10)` | `string` | No | Sin etiqueta verificada |  |
| `cbanco_des` | `float` | `number` | No | Banco |  |
| `cagenban_des` | `float` | `number` | No | Agencia |  |
| `xcuentabanc_des` | `varchar(30)` | `string` | No | Sin etiqueta verificada |  |
| `itipocta_des` | `varchar(1)` | `string` | No | Sin etiqueta verificada |  |
| `iestatconta` | `varchar(1)` | `string` | No | Sin etiqueta verificada |  |
| `numecomp` | `int` | `integer` | No | Comprobante |  |
| `mfueradepre` | `money` | `number` | No | Sin etiqueta verificada |  |
| `capruebafp` | `float` | `number` | No | Sin etiqueta verificada |  |
| `cestaaprofp` | `varchar(2)` | `string` | No | Sin etiqueta verificada |  |
| `fechaaprofp` | `datetime` | `string` | No | Sin etiqueta verificada |  |
| `im_cheque` | `int` | `integer` | No | Sin etiqueta verificada |  |
| `im_solicitud` | `int` | `integer` | No | Sin etiqueta verificada |  |
| `statanul` | `char(1)` | `string` | No | Sin etiqueta verificada |  |
| `ifuente` | `char(10)` | `string` | No | Sin etiqueta verificada |  |
| `tipo_emisoli` | `char(2)` | `string` | No | Tipo de Solicitud |  |
| `tipo_reg` | `varchar(1)` | `string` | No | Sin etiqueta verificada |  |
| `centregado` | `float` | `number` | No | Sin etiqueta verificada |  |
| `ientregado` | `bit` | `boolean` | No | Sin etiqueta verificada |  |
| `fentregado` | `datetime` | `string` | No | Sin etiqueta verificada |  |
| `icobrado` | `bit` | `boolean` | No | Sin etiqueta verificada |  |
| `fcobrado` | `datetime` | `string` | No | Sin etiqueta verificada |  |
| `cdgotranDedu` | `int` | `integer` | No | Deducción |  |
| `cdgotranRete` | `int` | `integer` | No | Retención 1 |  |
| `cdgotranRete1` | `int` | `integer` | No | Retención 2 |  |
| `cusuario` | `float` | `number` | No | Sin etiqueta verificada |  |
| `ccategoria` | `smallint` | `integer` | No | Sin etiqueta verificada |  |
| `cusuarioauto` | `float` | `number` | No | Sin etiqueta verificada |  |
| `ccategoriaauto` | `smallint` | `integer` | No | Sin etiqueta verificada |  |
| `fultmod` | `datetime` | `string` | No | Sin etiqueta verificada |  |
| `cusuariomod` | `float` | `number` | No | Sin etiqueta verificada |  |
| `ccategoriamod` | `smallint` | `integer` | No | Sin etiqueta verificada |  |
| `nrete` | `numeric(26,0)` | `number` | No | Sin etiqueta verificada |  |
| `numeames_ctapag` | `int` | `integer` | No | Sin etiqueta verificada |  |
| `numecomp_ctapag` | `int` | `integer` | No | Sin etiqueta verificada |  |
| `cdgotran_ctapag` | `int` | `integer` | No | Sin etiqueta verificada |  |
| `cdgotranImpuesto` | `int` | `integer` | No | Impuesto |  |
| `TipoSol` | `char(1)` | `string` | No | Sin etiqueta verificada |  |

### maactivi

| Campo | Tipo SQL | Tipo JSON | Requerido | Etiqueta SIS9 | Mapeo SIS9 |
|---|---|---|---|---|---|
| `cmercado` | `smallint` | `integer` | No | Sin etiqueta verificada |  |
| `cactividad` | `decimal(8,0)` | `number` | No | Actividad |  |
| `u_version` | `nvarchar(1)` | `string` | No | Sin etiqueta verificada |  |
| `xactividad` | `nvarchar(80)` | `string` | No | Actividad |  |
| `fingreso` | `datetime` | `string` | No | Sin etiqueta verificada |  |
| `cusuario` | `decimal(11,0)` | `number` | No | Sin etiqueta verificada |  |
| `ccategoria` | `smallint` | `integer` | No | Sin etiqueta verificada |  |
| `cusuarioauto` | `decimal(11,0)` | `number` | No | Sin etiqueta verificada |  |
| `ccategoriaauto` | `smallint` | `integer` | No | Sin etiqueta verificada |  |
| `fultmod` | `datetime` | `string` | No | Sin etiqueta verificada |  |
| `cusuariomod` | `decimal(11,0)` | `number` | No | Sin etiqueta verificada |  |
| `ccategoriamod` | `smallint` | `integer` | No | Sin etiqueta verificada |  |

### maanula

| Campo | Tipo SQL | Tipo JSON | Requerido | Etiqueta SIS9 | Mapeo SIS9 |
|---|---|---|---|---|---|
| `canula` | `smallint` | `integer` | No | Causa de la acción |  |
| `itiporec` | `nvarchar(2)` | `string` | No | Sin etiqueta verificada |  |
| `u_version` | `nvarchar(1)` | `string` | No | Sin etiqueta verificada |  |
| `xanula` | `nvarchar(150)` | `string` | No | Causa de la acción | `CancellationChange.reason / CancellationChange.inactiveReason` |
| `fingreso` | `datetime` | `string` | No | Sin etiqueta verificada |  |
| `cusuario` | `decimal(11,0)` | `number` | No | Sin etiqueta verificada |  |
| `ccategoria` | `smallint` | `integer` | No | Sin etiqueta verificada |  |
| `cusuarioauto` | `decimal(11,0)` | `number` | No | Sin etiqueta verificada |  |
| `ccategoriaauto` | `smallint` | `integer` | No | Sin etiqueta verificada |  |
| `fultmod` | `datetime` | `string` | No | Sin etiqueta verificada |  |
| `cusuariomod` | `decimal(11,0)` | `number` | No | Sin etiqueta verificada |  |
| `ccategoriamod` | `smallint` | `integer` | No | Sin etiqueta verificada |  |

### mabarriada

| Campo | Tipo SQL | Tipo JSON | Requerido | Etiqueta SIS9 | Mapeo SIS9 |
|---|---|---|---|---|---|
| `cpais` | `int` | `integer` | No | País |  |
| `cestado` | `int` | `integer` | No | Provincia |  |
| `cciudad` | `int` | `integer` | No | Distrito |  |
| `ccorregi` | `int` | `integer` | No | Corregimiento |  |
| `cbarriada` | `int` | `integer` | No | Barriada |  |
| `criesgo` | `int` | `integer` | No | Sin etiqueta verificada |  |
| `u_version` | `nvarchar(1)` | `string` | No | Sin etiqueta verificada |  |
| `xdescripcion_l` | `nvarchar(60)` | `string` | No | Barriada |  |
| `xdescripcion_c` | `nvarchar(60)` | `string` | No | Sin etiqueta verificada |  |
| `xabreviatura` | `nvarchar(5)` | `string` | No | Sin etiqueta verificada |  |
| `iestado` | `nvarchar(1)` | `string` | No | Activo |  |
| `Nombimag` | `nvarchar(15)` | `string` | No | Sin etiqueta verificada |  |
| `fingreso` | `datetime` | `string` | No | Sin etiqueta verificada |  |
| `ccategoria` | `smallint` | `integer` | No | Sin etiqueta verificada |  |
| `cusuarioauto` | `decimal(11,0)` | `number` | No | Sin etiqueta verificada |  |
| `ccategoriaauto` | `smallint` | `integer` | No | Sin etiqueta verificada |  |
| `fultmod` | `datetime` | `string` | No | Sin etiqueta verificada |  |
| `cusuariomod` | `decimal(11,0)` | `number` | No | Sin etiqueta verificada |  |
| `ccategoriamod` | `smallint` | `integer` | No | Sin etiqueta verificada |  |
| `finca` | `varchar(255)` | `string` | No | Sin etiqueta verificada |  |
| `cordenadas` | `varchar(255)` | `string` | No | Sin etiqueta verificada |  |

### maclaries

| Campo | Tipo SQL | Tipo JSON | Requerido | Etiqueta SIS9 | Mapeo SIS9 |
|---|---|---|---|---|---|
| `cclaries` | `smallint` | `integer` | No | Clase de Riesgo |  |
| `u_version` | `nvarchar(1)` | `string` | No | Sin etiqueta verificada |  |
| `cramo` | `smallint` | `integer` | No | Sin etiqueta verificada |  |
| `xdescripcion_l` | `nvarchar(80)` | `string` | No | Clase de Riesgo |  |
| `itipories` | `nvarchar(2)` | `string` | No | Sin etiqueta verificada |  |
| `fingreso` | `datetime` | `string` | No | Sin etiqueta verificada |  |
| `cusuario` | `decimal(11,0)` | `number` | No | Sin etiqueta verificada |  |
| `ccategoria` | `smallint` | `integer` | No | Sin etiqueta verificada |  |
| `cusuarioauto` | `decimal(11,0)` | `number` | No | Sin etiqueta verificada |  |
| `ccategoriaauto` | `smallint` | `integer` | No | Sin etiqueta verificada |  |
| `cusuariomod` | `decimal(11,0)` | `number` | No | Sin etiqueta verificada |  |
| `ccategoriamod` | `smallint` | `integer` | No | Sin etiqueta verificada |  |
| `fultmod` | `datetime` | `string` | No | Sin etiqueta verificada |  |

### macorregi

| Campo | Tipo SQL | Tipo JSON | Requerido | Etiqueta SIS9 | Mapeo SIS9 |
|---|---|---|---|---|---|
| `cpais` | `int` | `integer` | No | País |  |
| `cestado` | `int` | `integer` | No | Provincia |  |
| `cciudad` | `int` | `integer` | No | Distrito |  |
| `ccorregi` | `int` | `integer` | No | Corregimiento |  |
| `u_version` | `nvarchar(1)` | `string` | No | Sin etiqueta verificada |  |
| `xdescripcion_l` | `nvarchar(60)` | `string` | No | Corregimiento |  |
| `xdescripcion_c` | `nvarchar(15)` | `string` | No | Sin etiqueta verificada |  |
| `xabreviatura` | `nvarchar(5)` | `string` | No | Sin etiqueta verificada |  |
| `iestado` | `nvarchar(1)` | `string` | No | Activo |  |
| `Nombimag` | `nvarchar(15)` | `string` | No | Sin etiqueta verificada |  |
| `fingreso` | `datetime` | `string` | No | Sin etiqueta verificada |  |
| `cusuario` | `decimal(11,0)` | `number` | No | Sin etiqueta verificada |  |
| `cusuarioauto` | `decimal(11,0)` | `number` | No | Sin etiqueta verificada |  |
| `ccategoriaauto` | `smallint` | `integer` | No | Sin etiqueta verificada |  |
| `fultmod` | `datetime` | `string` | No | Sin etiqueta verificada |  |
| `cusuariomod` | `decimal(11,0)` | `number` | No | Sin etiqueta verificada |  |
| `ccategoriamod` | `smallint` | `integer` | No | Sin etiqueta verificada |  |

### mactividad

| Campo | Tipo SQL | Tipo JSON | Requerido | Etiqueta SIS9 | Mapeo SIS9 |
|---|---|---|---|---|---|
| `cactividad` | `decimal(8,0)` | `number` | No | Id |  |
| `u_version` | `nvarchar(1)` | `string` | No | Sin etiqueta verificada |  |
| `xactividad` | `varchar(1000)` | `string` | No | Ocupación |  |
| `pactividad` | `decimal(13,6)` | `number` | No | Sin etiqueta verificada |  |
| `fingreso` | `datetime` | `string` | No | Sin etiqueta verificada |  |
| `cusuario` | `decimal(11,0)` | `number` | No | Sin etiqueta verificada |  |
| `ccategoria` | `smallint` | `integer` | No | Sin etiqueta verificada |  |
| `cusuarioauto` | `decimal(11,0)` | `number` | No | Sin etiqueta verificada |  |
| `ccategoriaauto` | `smallint` | `integer` | No | Sin etiqueta verificada |  |
| `fultmod` | `datetime` | `string` | No | Sin etiqueta verificada |  |
| `cusuariomod` | `decimal(11,0)` | `number` | No | Sin etiqueta verificada |  |
| `ccategoriamod` | `smallint` | `integer` | No | Sin etiqueta verificada |  |
| `Estatus` | `bit` | `boolean` | No | Estatus |  |
| `COD_COBIS` | `varchar(20)` | `string` | No | Cod. COBIS |  |

### madisprod

| Campo | Tipo SQL | Tipo JSON | Requerido | Etiqueta SIS9 | Mapeo SIS9 |
|---|---|---|---|---|---|
| `cdisprod` | `numeric(11,0)` | `number` | Sí | Código |  |
| `u_version` | `char(1)` | `string` | No | Sin etiqueta verificada |  |
| `xnomprod` | `char(120)` | `string` | No | Productor |  |
| `bgrupo` | `bit` | `boolean` | No | Sin etiqueta verificada |  |
| `istatpro` | `char(1)` | `string` | No | Sin etiqueta verificada |  |
| `pcomision` | `numeric(11,4)` | `number` | No | Sin etiqueta verificada |  |
| `mcomision` | `numeric(17,2)` | `number` | No | Sin etiqueta verificada |  |
| `cgerente` | `numeric(11,0)` | `number` | No | Sin etiqueta verificada |  |
| `pgerente` | `numeric(11,4)` | `number` | No | Sin etiqueta verificada |  |
| `mgerente` | `numeric(17,2)` | `number` | No | Sin etiqueta verificada |  |
| `csupervisor` | `numeric(11,0)` | `number` | No | Sin etiqueta verificada |  |
| `psupervisor` | `numeric(11,4)` | `number` | No | Sin etiqueta verificada |  |
| `msupervisor` | `numeric(17,2)` | `number` | No | Sin etiqueta verificada |  |
| `ctipoprod` | `smallint` | `integer` | No | Sin etiqueta verificada |  |
| `cusuario` | `numeric(11,0)` | `number` | No | Sin etiqueta verificada |  |
| `ccategoria` | `smallint` | `integer` | No | Sin etiqueta verificada |  |
| `cusuarioauto` | `numeric(11,0)` | `number` | No | Sin etiqueta verificada |  |
| `ccategoriaauto` | `smallint` | `integer` | No | Sin etiqueta verificada |  |
| `fultmod` | `datetime` | `string` | No | Sin etiqueta verificada |  |
| `cusuariomod` | `numeric(11,0)` | `number` | No | Sin etiqueta verificada |  |
| `ccategoriamod` | `smallint` | `integer` | No | Sin etiqueta verificada |  |

### maedificios

| Campo | Tipo SQL | Tipo JSON | Requerido | Etiqueta SIS9 | Mapeo SIS9 |
|---|---|---|---|---|---|
| `cpais` | `int` | `integer` | Sí | País |  |
| `cestado` | `int` | `integer` | Sí | Provincia |  |
| `cciudad` | `int` | `integer` | Sí | Distrito |  |
| `ccorregi` | `int` | `integer` | Sí | Corregimiento |  |
| `cedificio` | `int` | `integer` | Sí | Edificio |  |
| `xdescripcion_l` | `nvarchar(100)` | `string` | Sí | Edificio |  |
| `fingreso` | `datetime` | `string` | Sí | Sin etiqueta verificada |  |
| `fultmod` | `datetime` | `string` | No | Sin etiqueta verificada |  |
| `cusuario` | `int` | `integer` | Sí | Sin etiqueta verificada |  |
| `cusuariomod` | `int` | `integer` | No | Sin etiqueta verificada |  |
| `iestado` | `char(10)` | `string` | No | Sin etiqueta verificada |  |
| `finca` | `varchar(255)` | `string` | No | Sin etiqueta verificada |  |
| `cordenadas` | `varchar(255)` | `string` | No | Sin etiqueta verificada |  |

### masucur

| Campo | Tipo SQL | Tipo JSON | Requerido | Etiqueta SIS9 | Mapeo SIS9 |
|---|---|---|---|---|---|
| `csucur` | `smallint` | `integer` | Sí | Sucursal |  |
| `u_version` | `char(1)` | `string` | No | Sin etiqueta verificada |  |
| `xdescripcion_l` | `char(60)` | `string` | Sí | Sucursal |  |
| `xdescripcion_c` | `char(15)` | `string` | No | Sin etiqueta verificada |  |
| `xabreviatura` | `char(5)` | `string` | No | Sin etiqueta verificada |  |
| `cregion` | `smallint` | `integer` | No | Sin etiqueta verificada |  |
| `ccentserv` | `smallint` | `integer` | No | Sin etiqueta verificada |  |
| `isuscriptores` | `char(1)` | `string` | No | Sin etiqueta verificada |  |
| `iestado` | `char(1)` | `string` | No | Sin etiqueta verificada |  |
| `fingreso` | `datetime` | `string` | No | Sin etiqueta verificada |  |
| `cusuario` | `numeric(11,0)` | `number` | No | Sin etiqueta verificada |  |
| `ccategoria` | `smallint` | `integer` | No | Sin etiqueta verificada |  |
| `cusuarioauto` | `numeric(11,0)` | `number` | No | Sin etiqueta verificada |  |
| `fultmod` | `datetime` | `string` | No | Sin etiqueta verificada |  |
| `cusuariomod` | `numeric(11,0)` | `number` | No | Sin etiqueta verificada |  |
| `ccategoriamod` | `smallint` | `integer` | No | Sin etiqueta verificada |  |

### matipcon

| Campo | Tipo SQL | Tipo JSON | Requerido | Etiqueta SIS9 | Mapeo SIS9 |
|---|---|---|---|---|---|
| `cramo` | `smallint` | `integer` | Sí | Sin etiqueta verificada |  |
| `ctipcons` | `smallint` | `integer` | Sí | Tipo Material |  |
| `u_version` | `char(1)` | `string` | No | Sin etiqueta verificada |  |
| `xcontruc` | `char(60)` | `string` | No | Tipo Material |  |
| `fingreso` | `datetime` | `string` | No | Sin etiqueta verificada |  |
| `cusuario` | `numeric(11,0)` | `number` | No | Sin etiqueta verificada |  |
| `ccategoria` | `smallint` | `integer` | No | Sin etiqueta verificada |  |
| `cusuarioauto` | `numeric(11,0)` | `number` | No | Sin etiqueta verificada |  |
| `ccategoriaauto` | `smallint` | `integer` | No | Sin etiqueta verificada |  |
| `fultmod` | `datetime` | `string` | No | Sin etiqueta verificada |  |
| `cusuariomod` | `numeric(11,0)` | `number` | No | Sin etiqueta verificada |  |
| `ccategoriamod` | `smallint` | `integer` | No | Sin etiqueta verificada |  |

### matiprie

| Campo | Tipo SQL | Tipo JSON | Requerido | Etiqueta SIS9 | Mapeo SIS9 |
|---|---|---|---|---|---|
| `cramo` | `smallint` | `integer` | Sí | Sin etiqueta verificada |  |
| `criesgo` | `smallint` | `integer` | Sí | Código de Zona |  |
| `u_version` | `char(1)` | `string` | No | Sin etiqueta verificada |  |
| `xriesgo` | `nvarchar(255)` | `string` | No | Descripción de Zona |  |
| `priesgo` | `numeric(13,6)` | `number` | No | Sin etiqueta verificada |  |
| `cclaries` | `smallint` | `integer` | No | Sin etiqueta verificada |  |
| `ctipoest` | `smallint` | `integer` | No | Sin etiqueta verificada |  |
| `ctipotec` | `smallint` | `integer` | No | Sin etiqueta verificada |  |
| `ctipopar` | `smallint` | `integer` | No | Sin etiqueta verificada |  |
| `ctipo` | `smallint` | `integer` | No | Sin etiqueta verificada |  |
| `czonaries` | `smallint` | `integer` | No | Sin etiqueta verificada |  |
| `iclase` | `char(2)` | `string` | No | Sin etiqueta verificada |  |
| `pmin` | `numeric(11,4)` | `number` | No | Sin etiqueta verificada |  |
| `pmax` | `numeric(11,4)` | `number` | No | Sin etiqueta verificada |  |
| `pminemi` | `numeric(11,4)` | `number` | No | Sin etiqueta verificada |  |
| `pmaxemi` | `numeric(11,4)` | `number` | No | Sin etiqueta verificada |  |
| `cclarie` | `smallint` | `integer` | No | Sin etiqueta verificada |  |
| `iestado` | `char(1)` | `string` | No | Sin etiqueta verificada |  |
| `fingreso` | `datetime` | `string` | No | Sin etiqueta verificada |  |
| `cusuario` | `numeric(11,0)` | `number` | No | Sin etiqueta verificada |  |
| `ccategoria` | `smallint` | `integer` | No | Sin etiqueta verificada |  |
| `cusuarioauto` | `numeric(11,0)` | `number` | No | Sin etiqueta verificada |  |
| `ccategoriaauto` | `smallint` | `integer` | No | Sin etiqueta verificada |  |
| `fultmod` | `datetime` | `string` | No | Sin etiqueta verificada |  |
| `cusuariomod` | `numeric(11,0)` | `number` | No | Sin etiqueta verificada |  |
| `ccategoriamod` | `smallint` | `integer` | No | Sin etiqueta verificada |  |

### mazonacobro

| Campo | Tipo SQL | Tipo JSON | Requerido | Etiqueta SIS9 | Mapeo SIS9 |
|---|---|---|---|---|---|
| `czona_cobro` | `smallint` | `integer` | No | Zona de Cobros |  |
| `u_version` | `nvarchar(1)` | `string` | No | Sin etiqueta verificada |  |
| `xnombre` | `nvarchar(60)` | `string` | No | Zona de Cobros |  |
| `cempleado` | `decimal(11,0)` | `number` | No | Sin etiqueta verificada |  |
| `nsemanabase` | `smallint` | `integer` | No | Sin etiqueta verificada |  |
| `nanobase` | `smallint` | `integer` | No | Sin etiqueta verificada |  |
| `mpdte1` | `money` | `number` | No | Sin etiqueta verificada |  |
| `mpdte2` | `money` | `number` | No | Sin etiqueta verificada |  |
| `mpdte3` | `money` | `number` | No | Sin etiqueta verificada |  |
| `mpdte4` | `money` | `number` | No | Sin etiqueta verificada |  |
| `mpdte5` | `money` | `number` | No | Sin etiqueta verificada |  |
| `mpdte6` | `money` | `number` | No | Sin etiqueta verificada |  |
| `mpdte7` | `money` | `number` | No | Sin etiqueta verificada |  |
| `mpdte8` | `money` | `number` | No | Sin etiqueta verificada |  |
| `mpdte9` | `money` | `number` | No | Sin etiqueta verificada |  |
| `mpdte10` | `money` | `number` | No | Sin etiqueta verificada |  |
| `mpdte11` | `money` | `number` | No | Sin etiqueta verificada |  |
| `mpdte12` | `money` | `number` | No | Sin etiqueta verificada |  |
| `mpdte13` | `money` | `number` | No | Sin etiqueta verificada |  |
| `mpdte14` | `money` | `number` | No | Sin etiqueta verificada |  |
| `mpdte15` | `money` | `number` | No | Sin etiqueta verificada |  |
| `mpdte16` | `money` | `number` | No | Sin etiqueta verificada |  |
| `mpdte17` | `money` | `number` | No | Sin etiqueta verificada |  |
| `mpdte18` | `money` | `number` | No | Sin etiqueta verificada |  |
| `mpdte19` | `money` | `number` | No | Sin etiqueta verificada |  |
| `mpdte20` | `money` | `number` | No | Sin etiqueta verificada |  |
| `cobra1` | `money` | `number` | No | Sin etiqueta verificada |  |
| `cobra2` | `money` | `number` | No | Sin etiqueta verificada |  |
| `cobra4` | `money` | `number` | No | Sin etiqueta verificada |  |
| `cobra5` | `money` | `number` | No | Sin etiqueta verificada |  |
| `cobra6` | `money` | `number` | No | Sin etiqueta verificada |  |
| `cobra7` | `money` | `number` | No | Sin etiqueta verificada |  |
| `cobra8` | `money` | `number` | No | Sin etiqueta verificada |  |
| `cobra9` | `money` | `number` | No | Sin etiqueta verificada |  |
| `cobra10` | `money` | `number` | No | Sin etiqueta verificada |  |
| `cobra11` | `money` | `number` | No | Sin etiqueta verificada |  |
| `cobra12` | `money` | `number` | No | Sin etiqueta verificada |  |
| `cobra13` | `money` | `number` | No | Sin etiqueta verificada |  |
| `cobra14` | `money` | `number` | No | Sin etiqueta verificada |  |
| `cobra15` | `money` | `number` | No | Sin etiqueta verificada |  |
| `cobra16` | `money` | `number` | No | Sin etiqueta verificada |  |
| `cobra17` | `money` | `number` | No | Sin etiqueta verificada |  |
| `cobra18` | `money` | `number` | No | Sin etiqueta verificada |  |
| `cobra19` | `money` | `number` | No | Sin etiqueta verificada |  |
| `cobra20` | `money` | `number` | No | Sin etiqueta verificada |  |
| `fingreso` | `datetime` | `string` | No | Sin etiqueta verificada |  |
| `cusuario` | `float` | `number` | No | Sin etiqueta verificada |  |
| `ccategoria` | `smallint` | `integer` | No | Sin etiqueta verificada |  |
| `cusuarioauto` | `float` | `number` | No | Sin etiqueta verificada |  |
| `ccategoriaauto` | `smallint` | `integer` | No | Sin etiqueta verificada |  |
| `fultmod` | `datetime` | `string` | No | Sin etiqueta verificada |  |
| `cusuariomod` | `float` | `number` | No | Sin etiqueta verificada |  |
| `ccategoriamod` | `smallint` | `integer` | No | Sin etiqueta verificada |  |

### rgcerti

| Campo | Tipo SQL | Tipo JSON | Requerido | Etiqueta SIS9 | Mapeo SIS9 |
|---|---|---|---|---|---|
| `cpoliza` | `numeric(26,0)` | `number` | Sí | Sin etiqueta verificada |  |
| `fanopol` | `smallint` | `integer` | Sí | Sin etiqueta verificada |  |
| `fmespol` | `tinyint` | `integer` | Sí | Sin etiqueta verificada |  |
| `ccerti` | `numeric(9,0)` | `number` | Sí | No. Certificado |  |
| `u_version` | `char(1)` | `string` | No | Sin etiqueta verificada |  |
| `cramo` | `smallint` | `integer` | No | Ramo |  |
| `cnpoliza` | `char(23)` | `string` | No | Sin etiqueta verificada |  |
| `itipoprod` | `char(2)` | `string` | No | Sin etiqueta verificada |  |
| `cproces` | `numeric(15,0)` | `number` | No | Sin etiqueta verificada |  |
| `casegurado` | `numeric(13,0)` | `number` | No | Asegurado |  |
| `ctenedor` | `numeric(13,0)` | `number` | No | Tomador |  |
| `cacreedor` | `numeric(13,0)` | `number` | No | Sin etiqueta verificada |  |
| `cmercado` | `smallint` | `integer` | No | Sin etiqueta verificada |  |
| `cactividad` | `numeric(8,0)` | `number` | No | Act. Económica |  |
| `pactividad` | `numeric(13,6)` | `number` | No | Sin etiqueta verificada |  |
| `npersona` | `smallint` | `integer` | No | Sin etiqueta verificada |  |
| `cclase` | `nvarchar(2)` | `string` | No | Sin etiqueta verificada |  |
| `ccategotr` | `nvarchar(2)` | `string` | No | Act. Económica |  |
| `ctipo` | `smallint` | `integer` | No | Sin etiqueta verificada |  |
| `xDproyecto` | `nvarchar(max)` | `string` | No | Descripción Proyecto |  |
| `xseguridad` | `nvarchar(3000)` | `string` | No | Sin etiqueta verificada |  |
| `bimprimeDesLMR` | `char(2)` | `string` | No | Sin etiqueta verificada |  |
| `xdescripLMR` | `nvarchar(3000)` | `string` | No | Sin etiqueta verificada |  |
| `xdeduespe` | `nvarchar(1000)` | `string` | No | Sin etiqueta verificada |  |
| `xterritorio` | `nvarchar(100)` | `string` | No | Sin etiqueta verificada |  |
| `xusobien` | `nvarchar(100)` | `string` | No | Uso del Bien |  |
| `mvalorpersona` | `numeric(17,2)` | `number` | No | Sin etiqueta verificada |  |
| `mvalorpropiedad` | `numeric(17,2)` | `number` | No | Sin etiqueta verificada |  |
| `mvalorcolusion` | `numeric(17,2)` | `number` | No | Sin etiqueta verificada |  |
| `cpais` | `smallint` | `integer` | No | País |  |
| `cestado` | `char(10)` | `string` | No | Provincia |  |
| `criesgo` | `smallint` | `integer` | No | Sin etiqueta verificada |  |
| `priesgo` | `numeric(13,6)` | `number` | No | Tasa |  |
| `cgrppol` | `char(5)` | `string` | No | Sin etiqueta verificada |  |
| `imodcon` | `char(1)` | `string` | No | Sin etiqueta verificada |  |
| `cultrec` | `numeric(26,0)` | `number` | No | Sin etiqueta verificada |  |
| `xdirecob` | `varchar(255)` | `string` | No | Sin etiqueta verificada |  |
| `xdireccion` | `nvarchar(max)` | `string` | No | Localización del Objeto |  |
| `xobserva` | `nvarchar(max)` | `string` | No | Descripción del Objeto Asegurado |  |
| `xobsimp` | `varchar(255)` | `string` | No | Sin etiqueta verificada |  |
| `bobsimp` | `char(1)` | `string` | No | Sin etiqueta verificada |  |
| `ptotdes` | `numeric(13,6)` | `number` | No | Sin etiqueta verificada |  |
| `ptotrec` | `numeric(13,6)` | `number` | No | Sin etiqueta verificada |  |
| `brenova` | `char(1)` | `string` | No | Sin etiqueta verificada |  |
| `istatcer` | `char(1)` | `string` | No | Sin etiqueta verificada |  |
| `mvalor` | `numeric(17,2)` | `number` | No | Suma Asegurada |  |
| `mvalordepre` | `numeric(17,2)` | `number` | No | Sin etiqueta verificada |  |
| `fdesde` | `datetime` | `string` | No | Inicia |  |
| `fhasta` | `datetime` | `string` | No | Finaliza |  |
| `femision` | `datetime` | `string` | No | Sin etiqueta verificada |  |
| `fbaja` | `datetime` | `string` | No | Sin etiqueta verificada |  |
| `xnprestamo` | `nvarchar(25)` | `string` | No | Sin etiqueta verificada |  |
| `cantidad` | `smallint` | `integer` | No | Sin etiqueta verificada |  |
| `xdescrip1` | `nvarchar(max)` | `string` | No | Descripción Proyecto Asociado / Observaciones-Endosos |  |
| `xdescrip2` | `varchar(8000)` | `string` | No | Sin etiqueta verificada |  |
| `xdescrip3` | `varchar(4200)` | `string` | No | Sin etiqueta verificada |  |
| `xdescrip4` | `varchar(8000)` | `string` | No | Sin etiqueta verificada |  |
| `xproyecto` | `varchar(1200)` | `string` | No | Cód. del Proyecto |  |
| `xper_prue` | `varchar(60)` | `string` | No | Periodo Prueba |  |
| `xper_mant` | `varchar(60)` | `string` | No | Periodo Mant. |  |
| `xdeduespe1` | `nvarchar(2500)` | `string` | No | Sin etiqueta verificada |  |
| `xdeduespe2` | `nvarchar(2500)` | `string` | No | Sin etiqueta verificada |  |
| `xdeduespe3` | `nvarchar(2500)` | `string` | No | Sin etiqueta verificada |  |
| `xdeduespe4` | `nvarchar(2500)` | `string` | No | Sin etiqueta verificada |  |
| `xdeduespe5` | `nvarchar(2500)` | `string` | No | Sin etiqueta verificada |  |
| `xdeduespe6` | `nvarchar(2500)` | `string` | No | Sin etiqueta verificada |  |
| `xdeduespe7` | `nvarchar(2500)` | `string` | No | Sin etiqueta verificada |  |
| `xdeduespe8` | `nvarchar(2500)` | `string` | No | Sin etiqueta verificada |  |
| `xdeduespe9` | `nvarchar(2500)` | `string` | No | Sin etiqueta verificada |  |
| `xclusionespe1` | `nvarchar(3500)` | `string` | No | Sin etiqueta verificada |  |
| `xclusionespe2` | `nvarchar(2500)` | `string` | No | Sin etiqueta verificada |  |
| `xclusionespe3` | `nvarchar(2500)` | `string` | No | Sin etiqueta verificada |  |
| `xclusionespe4` | `nvarchar(2500)` | `string` | No | Sin etiqueta verificada |  |
| `xclusionespe5` | `nvarchar(2500)` | `string` | No | Sin etiqueta verificada |  |
| `xclusionespe6` | `nvarchar(2500)` | `string` | No | Sin etiqueta verificada |  |
| `xclusionespe7` | `nvarchar(2500)` | `string` | No | Sin etiqueta verificada |  |
| `xclusionespe8` | `nvarchar(2500)` | `string` | No | Sin etiqueta verificada |  |
| `xclusionespe9` | `nvarchar(2500)` | `string` | No | Sin etiqueta verificada |  |
| `fingreso` | `datetime` | `string` | No | Sin etiqueta verificada |  |
| `qingbanu` | `numeric(17,2)` | `number` | No | Sin etiqueta verificada |  |
| `qlimires` | `numeric(17,2)` | `number` | No | Sin etiqueta verificada |  |
| `bcumulo` | `bit` | `boolean` | No | Sin etiqueta verificada |  |
| `cprog` | `char(20)` | `string` | No | Sin etiqueta verificada |  |
| `ifuente` | `char(10)` | `string` | No | Sin etiqueta verificada |  |
| `bok` | `char(1)` | `string` | No | Sin etiqueta verificada |  |
| `cerror` | `char(20)` | `string` | No | Sin etiqueta verificada |  |
| `cusuario` | `numeric(11,0)` | `number` | No | Sin etiqueta verificada |  |
| `ccategoria` | `smallint` | `integer` | No | Sin etiqueta verificada |  |
| `cusuarioauto` | `numeric(11,0)` | `number` | No | Sin etiqueta verificada |  |
| `ccategoriaauto` | `smallint` | `integer` | No | Sin etiqueta verificada |  |
| `fultmod` | `datetime` | `string` | No | Sin etiqueta verificada |  |
| `ccategoriamod` | `smallint` | `integer` | No | Sin etiqueta verificada |  |
| `cplan` | `char(10)` | `string` | No | Tipo de Plan |  |
| `czonsism` | `smallint` | `integer` | No | Zona Cresta |  |
| `mvalorext` | `numeric(17,2)` | `number` | No | Sin etiqueta verificada |  |
| `OProceder` | `bit` | `boolean` | No | Orden de Proceder |  |

### sinicobdedu

| Campo | Tipo SQL | Tipo JSON | Requerido | Etiqueta SIS9 | Mapeo SIS9 |
|---|---|---|---|---|---|
| `nsiniestro` | `numeric(17,0)` | `number` | No | Num Siniestro |  |
| `ccober` | `int` | `integer` | No | Sin etiqueta verificada |  |
| `cnpoliza` | `nvarchar(30)` | `string` | No | Póliza |  |
| `cpagador` | `numeric(17,0)` | `number` | No | Sin etiqueta verificada |  |
| `Monto` | `decimal(17,2)` | `number` | No | Cobrar |  |
| `Deducible` | `decimal(17,2)` | `number` | No | Sin etiqueta verificada |  |
| `Cobrado` | `bit` | `boolean` | No | Sin etiqueta verificada |  |
| `xtran` | `int` | `integer` | No | Sin etiqueta verificada |  |
| `cpago` | `numeric(17,0)` | `number` | No | Pago |  |
| `IdRecup` | `numeric(17,0)` | `number` | No | Sin etiqueta verificada |  |
| `cusuario` | `numeric(17,0)` | `number` | No | Sin etiqueta verificada |  |
| `fingreso` | `datetime` | `string` | No | Sin etiqueta verificada |  |

### usolicit

| Campo | Tipo SQL | Tipo JSON | Requerido | Etiqueta SIS9 | Mapeo SIS9 |
|---|---|---|---|---|---|
| `nuevonro` | `float` | `number` | Sí | Fusión |  |
| `numesoli` | `float` | `number` | Sí | No. Sol |  |
| `fechsoli` | `datetime` | `string` | No | Sin etiqueta verificada |  |
| `statreg` | `char(1)` | `string` | No | Sin etiqueta verificada |  |

## Mapeos existentes en Markdown locales

Se incorporan únicamente correspondencias encontradas en archivos Markdown locales. **Origen tabla.campo** corresponde a SIS9. **Destino SISOS** muestra la entidad/campo o la ruta JSON documentada.

| Etiqueta SISOS / campo de formulario | Origen tabla.campo SIS9 | Etiqueta SIS9 | Destino tabla.campo o ruta SISOS | Fuente del mapeo |
|---|---|---|---|---|
| Beneficiario de cesión | `adpoliza.cacreedor` | Acreedor | `LifePolicy.cessionBeneficiary` | `Comentarios Migracion 20261218.md` |
| cessionBeneficiary | `adpoliza.cacreedor` | Acreedor | `LifePolicy.cessionBeneficiary` | `Comentarios Migracion 20261218.md` |
| cmbProducto | `adpoliza.cprog` | Producto | `InsuredObject.jValues.cmbProducto` | `Comentarios Migracion 20261218.md` |
| Producto | `adpoliza.cprog` | Producto | `InsuredObject.jValues.cmbProducto` | `Comentarios Migracion 20261218.md` |
| txtNoPoliza | `adpoliza.xcuentabanc` | No. Póliza | `InsuredObject.jValues.txtNoPoliza` | `Comentarios Migración OA - Varios.md` |
| txtNoPrestamo | `adpoliza.xnprestamo` | No. Préstamo | `InsuredObject.jValues.txtNoPrestamo` | `Comentarios Migración OA - Varios.md` |
| Número fiscal | `adrecibos.crecibo` | No. Recibo | `fiscalNumber` | `Comentarios Migracion 20261218.md` |
| Número fiscal / recibo | `adrecibos.crecibo` | No. Recibo | `LifePolicy.fiscalNumber` | `Comentarios Migracion 20261218.md` |
| txtAltura | `cvcerti.altura` | Altura | `InsuredObject.jValues.txtAltura` | `Comentarios Migracion 20261218.md` |
| cmbOcupacion | `cvcerti.cactividad` | Actividad económica | `InsuredObject.jValues.cmbOcupacion` | `Comentarios Migracion 20261218.md` |
| cmbMonedaSalario | `cvcerti.cmonedaSalario` | Moneda | `InsuredObject.jValues.cmbMonedaSalario` | `Comentarios Migracion 20261218.md` |
| txtMontoMensual | `cvcerti.cv_montomensual` | Monto mensual | `InsuredObject.jValues.txtMontoMensual` | `Comentarios Migracion 20261218.md` |
| txtTasaInteres | `cvcerti.cv_tasainteres` | Tasa de Interés | `InsuredObject.jValues.txtTasaInteres` | `Comentarios Migracion 20261218.md` |
| txtValorActual | `cvcerti.cv_valoractual` | Valor Actual | `InsuredObject.jValues.txtValorActual` | `Comentarios Migración OA - Varios.md` |
| txtValorFaltante | `cvcerti.cv_valorfaltante` | Valor Faltante | `InsuredObject.jValues.txtValorFaltante` | `Comentarios Migracion 20261218.md` |
| txtValorFinal | `cvcerti.cv_valorfinal` | Valor Final | `InsuredObject.jValues.txtValorFinal` | `Comentarios Migracion 20261218.md` |
| txtNoCobis | `cvcerti.NoCobis` | No. COBIS | `InsuredObject.jValues.txtNoCobis` | `Comentarios Migracion 20261218.md` |
| txtPeso | `cvcerti.peso` | Peso | `InsuredObject.jValues.txtPeso` | `Comentarios Migracion 20261218.md` |
| txtEdadSuscripcion | `cvcerti.qedad` | Edad | `InsuredObject.jValues.txtEdadSuscripcion` | `Comentarios Migracion 20261218.md` |
| txtSalario | `cvcerti.salario` | Salario | `InsuredObject.jValues.txtSalario` | `Comentarios Migracion 20261218.md` |
| txtSumaAsegurada | `cvcerti.sumaasegurada` | Suma Asegurada | `InsuredObject.jValues.txtSumaAsegurada` | `Comentarios Migracion 20261218.md` |
| txtSumaExcedente | `cvcerti.sumaexcedente` | Suma excedente | `InsuredObject.jValues.txtSumaExcedente` | `Comentarios Migracion 20261218.md` |
| cmbTipoPrestamo | `cvcerti.tipoprestamo` | Préstamo | `InsuredObject.jValues.cmbTipoPrestamo` | `Comentarios Migracion 20261218.md` |
| Observación del certificado | `cvcerti.xobserva` | Observaciones | `InsuredObject.jValues` | `Comentarios Migracion 20261218.md` |
| txtObservaciones | `cvcerti.xobserva` | Observaciones | `InsuredObject.jValues.txtObservaciones` | `Comentarios Migracion 20261218.md` |
| Causa de cancelación | `maanula.xanula` | Causa de la acción | `CancellationChange.reason / CancellationChange.inactiveReason` | `Comentarios Migracion 20261218.md` |
| Ajustador | `MSiniestros.ajustador` | Asignado a | `Claim.jCustomForms.InformacionResumenDelReclamo.hiddenAjustador` | `Mapeo Siniestros.md` |
| Causa del Siniestro | `MSiniestros.cdgocaus` | Causa | `Claim.eventReason` | `Mapeo Siniestros.md` |
| Descripción del Siniestro | `MSiniestros.DescripcionSiniestro` | Descripción del Siniestro | `Claim.description` | `Mapeo Siniestros.md` |
| Fecha de Notificación | `MSiniestros.FNotificacion` | Fecha de Notificación | `Claim.notification` | `Mapeo Siniestros.md` |
| Fecha del Siniestro | `MSiniestros.FSiniestro` | Fecha del Siniestro | `Claim.occurrence` | `Mapeo Siniestros.md` |
| Hora del Siniestro | `MSiniestros.Hora` | Hora | `Claim.occurrence` | `Mapeo Siniestros.md` |
| Nº Siniestro | `MSiniestros.NSiniestro` | Nº Siniestro | `Claim.code` | `Mapeo Siniestros.md` |
| Observaciones | `MSiniestros.Observaciones` | Observaciones Adicionales | `Claim.jCustomForms.Detalle del Siniestro.descripcion` | `Mapeo Siniestros.md` |
| Conductor / Quien | `MSiniestros.Quien` | Conductor | `Claim.jCustomForms.InformacionResumenDelReclamo.conductor` | `Mapeo Siniestros.md` |
| Estado del Siniestro | `MSiniestros.StatSin` | Estado | `Claim.stageCode` | `Mapeo Siniestros.md` |
| cmbCategoriaActividad | `nbofcert/nbcerti.cactividad` | Categoría de Actividad | `InsuredObject.jValues.cmbCategoriaActividad` | `Comentarios Migracion 20261218.md` |
| calleoavenida | `nbofcert/nbcerti.calle_avenida` | Calle/Avenida | `InsuredObject.jValues.calleoavenida` | `Comentarios Migracion 20261218.md` |
| cmbBarriadas | `nbofcert/nbcerti.cbarriada` | Barriada | `InsuredObject.jValues.cmbBarriadas` | `Comentarios Migracion 20261218.md` |
| txtCertificado | `nbofcert/nbcerti.ccerti` | No. Certificado | `InsuredObject.jValues.txtCertificado` | `Comentarios Migracion 20261218.md` |
| cmbMunicipio | `nbofcert/nbcerti.cciudad` | Distrito | `InsuredObject.jValues.cmbMunicipio` | `Comentarios Migracion 20261218.md` |
| cmbSector | `nbofcert/nbcerti.ccorregi` | Corregimiento | `InsuredObject.jValues.cmbSector` | `Comentarios Migracion 20261218.md` |
| cmbEdificios | `nbofcert/nbcerti.cedificio` | Edificio | `InsuredObject.jValues.cmbEdificios` | `Comentarios Migracion 20261218.md` |
| cmbProvincia | `nbofcert/nbcerti.cestado` | Provincia | `InsuredObject.jValues.cmbProvincia` | `Comentarios Migracion 20261218.md` |
| cmbPais | `nbofcert/nbcerti.cpais` | País | `InsuredObject.jValues.cmbPais` | `Comentarios Migracion 20261218.md` |
| cmbUsoBien | `nbofcert/nbcerti.criesgo` | Uso del Bien | `InsuredObject.jValues.cmbUsoBien` | `Comentarios Migracion 20261218.md` |
| cmbTipoObjeto | `nbofcert/nbcerti.ctipo` | Tipo de Objeto | `InsuredObject.jValues.cmbTipoObjeto` | `Comentarios Migracion 20261218.md` |
| cmbTipoMaterial | `nbofcert/nbcerti.ctipofac` | Tipo Material | `InsuredObject.jValues.cmbTipoMaterial` | `Comentarios Migracion 20261218.md` |
| manzana | `nbofcert/nbcerti.czoninun` | Manzana | `InsuredObject.jValues.manzana` | `Comentarios Migracion 20261218.md` |
| cmbZonaCresta | `nbofcert/nbcerti.czonsism` | Zona Cresta | `InsuredObject.jValues.cmbZonaCresta` | `Comentarios Migracion 20261218.md` |
| Descripcion | `nbofcert/nbcerti.descripcion` | Descripción del objeto | `Descripcion` | `Comentarios Migracion 20261218.md` |
| txtDoc | `nbofcert/nbcerti.documento` | Doc. | `InsuredObject.jValues.txtDoc` | `Comentarios Migración OA - Varios.md` |
| aptoocasa | `nbofcert/nbcerti.edificio_no` | Apto/Casa No. | `InsuredObject.jValues.aptoocasa` | `Comentarios Migracion 20261218.md` |
| txtFinca | `nbofcert/nbcerti.finca` | Finca | `InsuredObject.jValues.txtFinca` | `Comentarios Migracion 20261218.md` |
| txtSA | `nbofcert/nbcerti.mvalor` | Suma Asegurada | `InsuredObject.jValues.txtSA` | `Comentarios Migracion 20261218.md` |
| txtRollo | `nbofcert/nbcerti.rollo` | Rollo | `InsuredObject.jValues.txtRollo` | `Comentarios Migración OA - Varios.md` |
| direccionexacta | `nbofcert/nbcerti.xdirecob` | Dirección Escrita | `InsuredObject.jValues.direccionexacta` | `Comentarios Migracion 20261218.md` |
| txtNoGarantia | `nbofcert/nbcerti.xngarantia` | No. Garantía | `InsuredObject.jValues.txtNoGarantia` | `Comentarios Migracion 20261218.md` |
| tipoOperacion | `nbofcert/nbcerti.xnoperacion` | Tipo Operación | `tipoOperacion` | `Comentarios Migracion 20261218.md` |
| Incendio | `nbofcert/nbcerti.xnprestamo` | No. Préstamo | `DT_INCENDIO_V3` | `Comentarios Migracion 20261218.md` |
| txtNoPrestamo | `nbofcert/nbcerti.xnprestamo` | No. Préstamo | `InsuredObject.jValues.txtNoPrestamo` | `Comentarios Migracion 20261218.md` |
| txtArea | `nbofcert/nbcerti.xobsimp` | Área (M2) | `InsuredObject.jValues.txtArea` | `Comentarios Migracion 20261218.md` |
| txtCantidadPisos | `nbofcert/nbcerti.xpisos` | Cant. Pisos | `InsuredObject.jValues.txtCantidadPisos` | `Comentarios Migración OA - Varios.md` |
| Canal de ventas | `ofpolizas.cventa` | Canal de Venta | `LifePolicy.channel` | `Comentarios Migracion 20261218.md` |
| desc_objeto_afianzado | `Proyectos.NombProy` | Descripción del Objeto Afianzado | `InsuredObject.jValues.desc_objeto_afianzado` | `Comentarios Migracion 20261218.md` |
| cmbActividadEconomica | `rgofcert/rgcerti.cactividad` | Act. Económica | `InsuredObject.jValues.cmbActividadEconomica` | `Comentarios Migracion 20261218.md` |
| txtCertificado | `rgofcert/rgcerti.ccerti` | No. Certificado | `InsuredObject.jValues.txtCertificado` | `Comentarios Migracion 20261218.md` |
| cmbProvincia | `rgofcert/rgcerti.cestado` | Provincia | `InsuredObject.jValues.cmbProvincia` | `Comentarios Migracion 20261218.md` |
| cmbPais | `rgofcert/rgcerti.cpais` | País | `InsuredObject.jValues.cmbPais` | `Comentarios Migracion 20261218.md` |
| cmbZonaCresta | `rgofcert/rgcerti.czonsism` | Zona Cresta | `InsuredObject.jValues.cmbZonaCresta` | `Comentarios Migracion 20261218.md` |
| txtSA | `rgofcert/rgcerti.mvalor` | Suma Asegurada | `InsuredObject.jValues.txtSA` | `Comentarios Migracion 20261218.md` |
| ckOrdenProceder | `rgofcert/rgcerti.OProceder` | Orden de Proceder | `InsuredObject.jValues.ckOrdenProceder` | `Comentarios Migracion 20261218.md` |
| txtProyecto | `rgofcert/rgcerti.xdescrip1` | Descripción Proyecto Asociado / Observaciones-Endosos | `InsuredObject.jValues.txtProyecto` | `Comentarios Migración OA - Varios.md` |
| txtLocalizacion | `rgofcert/rgcerti.xdireccion` | Localización del Objeto | `InsuredObject.jValues.txtLocalizacion` | `Comentarios Migracion 20261218.md` |
| txtDescripcion | `rgofcert/rgcerti.xobserva` | Descripción del Objeto Asegurado | `InsuredObject.jValues.txtDescripcion` | `Comentarios Migracion 20261218.md` |
| txtPeriodoMantenimiento | `rgofcert/rgcerti.xper_mant` | Periodo Mant. | `InsuredObject.jValues.txtPeriodoMantenimiento` | `Comentarios Migracion 20261218.md` |
| txtPeriodoPrueba | `rgofcert/rgcerti.xper_prue` | Periodo Prueba | `InsuredObject.jValues.txtPeriodoPrueba` | `Comentarios Migracion 20261218.md` |
| txtProyecto | `rgofcert/rgcerti.xproyecto` | Cód. del Proyecto | `InsuredObject.jValues.txtProyecto` | `Comentarios Migracion 20261218.md` |
| cmbUsoBien | `rgofcert/rgcerti.xusobien` | Uso del Bien | `InsuredObject.jValues.cmbUsoBien` | `Comentarios Migracion 20261218.md` |
| cmbUsoAuto | `vhofcert/vhcerti.cagrupa` | Uso Vehículo | `InsuredObject.jValues.cmbUsoAuto` | `Comentarios Migracion 20261218.md` |
| txtAnioAuto | `vhofcert/vhcerti.cano` | Año | `InsuredObject.jValues.txtAnioAuto` | `Comentarios Migracion 20261218.md` |
| txtCertificado | `vhofcert/vhcerti.ccerti` | No. Certificado | `InsuredObject.jValues.txtCertificado` | `Comentarios Migracion 20261218.md` |
| cmbMarca | `vhofcert/vhcerti.cmarca` | Marca | `InsuredObject.jValues.cmbMarca` | `Comentarios Migracion 20261218.md` |
| cmbModelo | `vhofcert/vhcerti.cmodelo` | Modelo | `InsuredObject.jValues.cmbModelo` | `Comentarios Migracion 20261218.md` |
| cmbtipo | `vhofcert/vhcerti.ctipo` | Tipo | `InsuredObject.jValues.cmbtipo` | `Comentarios Migracion 20261218.md` |
| txtTransmision | `vhofcert/vhcerti.itipotrans` | Transmisión | `InsuredObject.jValues.txtTransmision` | `Comentarios Migracion 20261218.md` |
| txtSA | `vhofcert/vhcerti.mvalor` | Valor de riesgo | `InsuredObject.jValues.txtSA` | `Comentarios Migracion 20261218.md` |
| txtValorNuevo | `vhofcert/vhcerti.mvalor_n` | Valor nuevo | `InsuredObject.jValues.txtValorNuevo` | `Comentarios Migracion 20261218.md` |
| cmbCilindrosAuto | `vhofcert/vhcerti.qcilindros` | Cilindros | `InsuredObject.jValues.cmbCilindrosAuto` | `Comentarios Migracion 20261218.md` |
| txtPuestosAuto | `vhofcert/vhcerti.qpuestos` | Puestos | `InsuredObject.jValues.txtPuestosAuto` | `Comentarios Migracion 20261218.md` |
| txtColorAuto | `vhofcert/vhcerti.xcolor` | Color | `InsuredObject.jValues.txtColorAuto` | `Comentarios Migracion 20261218.md` |
| Auto | `vhofcert/vhcerti.xnprestamo` | No. Préstamo | `DTAUT` | `Comentarios Migracion 20261218.md` |
| tbnumprestamo | `vhofcert/vhcerti.xnprestamo` | No. Préstamo | `InsuredObject.jValues.tbnumprestamo` | `Comentarios Migracion 20261218.md` |
| tbextras | `vhofcert/vhcerti.xobserva` | Descripciones Extras | `InsuredObject.jValues.tbextras` | `Comentarios Migracion 20261218.md` |
| tbplaca | `vhofcert/vhcerti.xplaca` | Placa | `InsuredObject.jValues.tbplaca` | `Comentarios Migracion 20261218.md` |
| tbseriechasis | `vhofcert/vhcerti.xsercar` | Serie de Chasis | `InsuredObject.jValues.tbseriechasis` | `Comentarios Migracion 20261218.md` |
| tbseriemotor | `vhofcert/vhcerti.xsermot` | Serie de Motor | `InsuredObject.jValues.tbseriemotor` | `Comentarios Migracion 20261218.md` |
| tbVIN | `vhofcert/vhcerti.xvin` | VIN | `InsuredObject.jValues.tbVIN` | `Comentarios Migracion 20261218.md` |

### Notas sobre los mapeos incorporados

- Los destinos dentro de `InsuredObject.jValues` son campos de formularios dinámicos, no columnas físicas independientes.
- Los destinos dentro de `Claim.jCustomForms` son rutas JSON dentro de la entidad `Claim`.
- Cuando un Markdown local marcó un campo como pendiente o sujeto a validación, debe verificarse contra la definición activa de SISOS antes de cargarlo.

## Mapeo funcional SIS9 frente a SISOS

| SIS9 | SISOS |
|---|---|
| `fe_encabezado` | Pendiente |
| `fe_detalle` | Pendiente |
| `fe_total` | Pendiente |
| `maentes` | `Contact` |
| `adpolcob` | `LifeCoverage` |
| `cobtar` | `hiddenCobtar` en `InsuredObject` |
| `DGastoSin` | `LifeCoveragePayout` |
| `DPagosSin` | `LifeCoveragePayout` |
| `macodigos` | Manejar solo dos valores de estado, activo `1` e inactivo `0` |
| `maestados` | `StateCatalog` |
| `mamarcas` | Tabla dinámica `tbMarcas` |
| `mamodelo` | Tabla dinámica `tbModelos` |
| `VhAfectadoSin` | Objeto afectado en `LifeCoveragePayout.jAffectedObjects` |
| `adendoso` | `Change` |
| `adpoliza` | `LifePolicy` |
| `adrecibos` | `Change` |
| `cvcerti` | `InsuredObject` para pólizas de vida, ramos `31`, `71` y `20` |
| `maentes_ext` | `Contact` |
| `MSiniestros` | `Claim` |
| `nbcerti` | `InsuredObject` para pólizas de incendio, ramo `1` |
| `Proyectos` | `InsuredObject` para pólizas de fianzas, ramos `81`, `82`, `83` y `84` |
| `vhcerti` | `InsuredObject` para pólizas de auto, ramo `6` |
| `acreedores` | `Contact` con perfil de cesionario o acreedor |
| `maagrupaciones` | Tabla dinámica `tblUsoPorRamo` |
| `macoberturas` | Maestro de coberturas |
| `macontratos` | Maestro de contratos de reaseguro |
| `maendosos` | Maestro de endosos |
| `maplanes` | `Product` |
| `maramos` | `Lob` |
| `maramosrea` | Maestro de ramos de reaseguro |
| `matipos` | Tabla dinámica `tblTipoPorRamo` para Auto y `TablaTipoObjeto` para incendio |
| `DReservas` | `LifeCoveragePayout` |
| `dsolicit` | `ClaimPayment` |
| `maactivi` | Tabla dinámica `tbMaActivi` |
| `maanula` | `reasonsCatalog` con `catalog = 'CancellationChange'` |
| `mabarriada` | Tabla dinámica `Barriadas` |
| `maclaries` | Tabla dinámica `actividadfianza` |
| `macorregi` | `sectorCatalog` |
| `mactividad` | Tabla dinámica `actividad` |
| `madisprod` | Maestro de productores o corredores de seguro, relacionado con el rol de corredor de seguros |
| `maedificios` | Tabla dinámica `Edificios` |
| `masucur` | `Branch` |
| `matipcon` | Tabla dinámica `TablaTipoMaterial` |
| `matiprie` | Tabla dinámica `ZonaCresta` |
| `mazonacobro` | No existe |
| `rgcerti` | `InsuredObject` para ramos de riesgos generales, ramos `96` y `52` |
| `sinicobdedu` | `Salvage` |
| `usolicit` | Detalle de solicitudes fusionadas, relacionado con `ClaimPayment` solo para solicitudes resultantes de la fusión |
