# Versión Migración

## Alcance

Este registro contiene los comandos, vistas y productos integrados desde el **9 de diciembre de 2026 en adelante**.

Los elementos registrados antes del 9 de diciembre quedan fuera del alcance y **no deben modificarse ni trasladarse**.

## Reglas de migración

- La clave única del registro es `Tipo + Nombre`.
- `RepoChain` identifica comandos por `name`.
- `RepoLiveView` identifica vistas por `name`.
- `RepoProduct` identifica productos por `code`.
- Los IDs se conservan únicamente en el ambiente destino.
- Cada migración se verifica comparando el hash SHA-256 del código de origen contra el código remoto.
- No se incluyen archivos auxiliares, reportes, Excel, Word ni YAML.

## Registro vigente

| Tipo | Nombre | Dirección | ID destino | Última integración |
|---|---|---:|---:|---|
| Comando | `cmdGenertFormatoEmdoso` | UAT → DEV | 740 | 2026-12-09 |
| Comando | `cmdBorderoMovimientos` | UAT → DEV | 844 | 2026-12-09 |
| Comando | `cmdBorderoMovimientosReaseguradores` | UAT → DEV | 893 | 2026-12-09 |
| Vista | `InformaciónResumenDelReclamo` | UAT → DEV | 48 | 2026-12-09 |
| Vista | `BorderoMovimientos` | UAT → DEV | 45 | 2026-12-09 |
| Producto | `81FIAGCCOG` — Gar. Cumplimiento Obras Gobierno | UAT → DEV | — | 2026-12-10 |
| Producto | `OB-EFEC` — Seguro obligatorio con otros pagos | UAT → DEV | — | 2026-12-10 |
| Producto | `OV-VISA` — Seguro obligatorio con Visa Global Bank | UAT → DEV | — | 2026-12-10 |
| Producto | `TRANS-LIV` — PLAN TRANSPORTE LIVIANO | UAT → DEV | — | 2026-12-10 |
| Producto | `20_3` — XL COLECTIVO DE EMPLEADOS | UAT → DEV | — | 2026-12-10 |
| Producto | `vid-desemp` — DESGRAVAMEN (GLOBAL BANK) | UAT → DEV | — | 2026-12-10 |
| Producto | `IL` — Ilocalizados | UAT → DEV | — | 2026-12-10 |
| Comando | `cmdRecuperacionesPendientesCaja` | UAT → DEV | 946 | 2026-12-10 |
| Comando | `cmdFilterCashierTransfer` | UAT → DEV | 860 | 2026-12-11 |
| Vista | `SupervisorCashier` (`CashierSupervisor.jsx`) | UAT → DEV | 36 | 2026-12-11 |
| Vista | `viewGruposEconomicos` | UAT → DEV | 41 | 2026-12-11 |
| Comando | `cmdCalculateFireLocationAccumulation` | UAT → DEV | 811 | 2026-12-11 |
| Comando | `cmdCalculatePremiumSuretyBond` | UAT → DEV | 772 | 2026-12-11 |
| Comando | `cmdValidaCumulosOas` | UAT → DEV | 677 | 2026-12-11 |
| Comando | `cmdMassivePayments` | UAT → DEV | 703 | 2026-12-13 |
| Comando | `cmdValidateMassivePaymentsPreOperation` | UAT → DEV | 839 | 2026-12-13 |
| Vista | `GestionCargosdeRemesas` | UAT → DEV | 38 | 2026-12-13 |

## Última ejecución

El **9 de diciembre de 2026** se sincronizaron y verificaron sin diferencias los cinco elementos registrados anteriormente.

Para futuras migraciones, solo deben considerarse elementos con fecha de integración igual o posterior al **9 de diciembre de 2026**.

## Última migración de productos

El **10 de diciembre de 2026** se actualizaron en DEV los siete productos registrados arriba mediante `RepoProduct UPDATE`, enviando la configuración completa de UAT.

- Se verificaron `name`, `lobCode`, `config` y `configJson` sin diferencias.
- `configJsonOwn` fue normalizado por la API en DEV para reflejar `configJson`; esta normalización no altera la configuración efectiva.
- El código recibido `81FIAGCCOG\` correspondía al producto registrado como `81FIAGCCOG`; se utilizó el código válido sin la barra final.

## Última migración de comandos y vistas

El **10 de diciembre de 2026** se sincronizó y verificó `cmdRecuperacionesPendientesCaja` desde UAT hacia DEV. El código remoto coincidió con el archivo local mediante hash SHA-256; no se detectaron vistas modificadas en esta ejecución.

## Última migración de comandos y vistas

El **11 de diciembre de 2026** se sincronizaron y verificaron sin diferencias:

- `cmdFilterCashierTransfer` → DEV ID `860`.
- `SupervisorCashier`, cuyo archivo local es `CashierSupervisor.jsx` → DEV ID `36`.
- `viewGruposEconomicos` → DEV ID `41`.

## Cambios documentados: comandos de informes de reaseguro

Se documentan los cambios funcionales de los siguientes comandos, sin modificar su configuración ni registrar una nueva sincronización de ambiente:

- `cmdInformaReaseguroPolizasVigentes`: consulta las pólizas vigentes a la fecha indicada usando `LifePolicy` y las cesiones vigentes; filtra las coberturas de reaseguro mediante las tablas dinámicas correspondientes al ramo; obtiene la prima suscrita desde la póliza vigente; incorpora datos descriptivos de ubicación y objeto asegurado; y admite paginación para consultas grandes.
- `cmdInformaReaseguroCumulos`: reutiliza `cmdInformaReaseguroPolizasVigentes`, conserva el criterio de agrupación seleccionado y propaga paginación, total de registros y tamaño de página para el criterio de póliza.
- `cmdInformaReaseguroPerfilCartera`: consume las pólizas vigentes y `cmdInformaReaseguroRangos`, distribuye por rangos automáticos o dinámicos, agrupa por ramo o tipo de fianza cuando corresponde, conserva rangos sin registros y calcula sumas, primas y promedios.

Estos cambios corresponden al módulo de la vista `InformeReaseguro` y quedan registrados para la auditoría de futuras integraciones.

## Última sincronización de comandos y vistas

El **11 de diciembre de 2026** se sincronizaron desde UAT hacia DEV los tres comandos modificados en el repositorio:

- `cmdCalculateFireLocationAccumulation` → DEV ID `811`: optimización de la consulta del cúmulo mediante prefiltro textual y lectura única con `OPENJSON`.
- `cmdCalculatePremiumSuretyBond` → DEV ID `772`: conservación de valores para endosos de recargo/descuento y aplicación del deducible mínimo configurado.
- `cmdValidaCumulosOas` → DEV ID `677`: prefiltro textual del código de edificio/barriada antes de leer el JSON.

No se detectaron vistas modificadas en esta integración. La verificación posterior confirmó coincidencia de longitud y hash SHA-256 entre DEV y los archivos locales.

## Última sincronización de comandos y vistas — 13 de diciembre de 2026

- `cmdMassivePayments` → DEV ID `703`: lectura optimizada de metadatos de remesa y consolidación de pagos por póliza antes de crear la remesa.
- `cmdValidateMassivePaymentsPreOperation` → DEV ID `839`: validación por lotes con consultas agrupadas de pólizas y cuotas pendientes, conservando las reglas de validación existentes.
- `GestionCargosdeRemesas` → DEV ID `38`: preparación de lotes de validación más grandes, carga optimizada de referencias de pagos y consolidación/validación de filas importadas.

La verificación posterior confirmó coincidencia de longitud y hash SHA-256 entre DEV y los archivos locales.
