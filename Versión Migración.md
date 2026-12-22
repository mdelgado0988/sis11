# Versión Migración

## Nuevo punto de partida

Este registro inicia el **14 de diciembre de 2026**. Las migraciones anteriores permanecen disponibles en el historial de Git, pero quedan fuera del alcance operativo de este archivo.

## Reglas

- Los comandos se identifican por `name` mediante `RepoChain`.
- Las vistas se identifican por `name` mediante `RepoLiveView`.
- Las tablas dinámicas se identifican por `name` mediante `GetTables` y se actualizan con `AddOrUpdateTable`.
- Para sincronizar de UAT a DEV se conserva el ID y la metadata propios de DEV.
- Cada código se verifica con longitud y hash SHA-256; las tablas se verifican por longitud y contenido.
- No se trasladan archivos auxiliares sin una entidad SISOS claramente asociada.

## Registro vigente

| Tipo | Nombre | Dirección | ID destino | Fecha |
|---|---|---|---:|---|
| Comando | `cmdDocumentoRamoTecnicoDTO` | UAT → DEV | 782 | 2026-12-14 |
| Comando | `cmdGenertFormatoEmdoso` | UAT → DEV | 740 | 2026-12-14 |
| Comando | `cmdGetCommission` | UAT → DEV | 698 | 2026-12-14 |
| Comando | `cmdMassiveNotification` | UAT → DEV | 833 | 2026-12-14 |
| Comando | `cmdConfiguracionCorreoMasivo` | UAT → DEV | 1006 | 2026-12-14 |
| Vista | `NotificacionesMasivas` | UAT → DEV | 39 | 2026-12-14 |
| Vista | `viewConsultaContactos` | UAT → DEV | 30 | 2026-12-14 |
| Vista | `ChangeCoverageSuretyEndorsement` | UAT → DEV | 54 | 2026-12-14 |
| Vista | `ChangeInsuredSumEndorsement` | UAT → DEV | 57 | 2026-12-14 |
| Vista | `LoadingEndorsementManager` | UAT → DEV | 31 | 2026-12-14 |
| Vista | `Administración de Contratos de Reaseguro` | UAT → DEV | 77 | 2026-12-14 |
| Tabla dinámica | `CommissionSchemeTbl` | UAT → DEV | 1350 | 2026-12-14 |
| Comando | `cmdImportClaimMassiveGeneric` | UAT → DEV | 902 | 2026-12-15 |
| Comando | `cmdPremiumCollectionCashier` | UAT → DEV | 824 | 2026-12-15 |
| Comando | `cmdPremiumsPayment` | UAT → DEV | 825 | 2026-12-15 |
| Comando | `cmdUpdatePayPlanOnGenericEndorsement` | UAT → DEV | 746 | 2026-12-15 |
| Comando | `cmdEndorsementPayPlanByPolicy` | UAT → DEV | 994 | 2026-12-15 |
| Vista | `Cashier` | UAT → DEV | 37 | 2026-12-15 |
| Vista | `ChangeCoverageSuretyEndorsement` | UAT → DEV | 54 | 2026-12-15 |
| Vista | `ChangeInsuredSumEndorsement` | UAT → DEV | 57 | 2026-12-15 |
| Tabla dinámica | `cfgEndosoCuotasIndependientes` | UAT → DEV | 1490 | 2026-12-15 |
| Comando | `cmdEndorsementPayPlanByPolicy` | UAT → DEV | 994 | 2026-12-15 |
| Comando | `cmdPolicyFilterLoteRenew` | UAT → DEV | 678 | 2026-12-15 |
| Vista | `PolicyRenew` | UAT → DEV | 34 | 2026-12-15 |
| Vista | `HistoricalBillingView` | UAT → DEV | 40 | 2026-12-15 |
| Vista | `Fusion-de-Solicitudes` | UAT → DEV | 65 | 2026-12-17 |
| Formulario | `DT_RAMO_TECNICO` (`RepoObjectDefinition`) | UAT → DEV | 52 | 2026-12-17 |
| Tabla dinámica | `cfgReportesUsuarioConfig` | UAT → DEV | 1473 | 2026-12-17 |

## Cambios sincronizados

- `cmdDocumentoRamoTecnicoDTO`: ajustes para la generación de documentos del ramo técnico y del producto CAR.
- `cmdGenertFormatoEmdoso`: cambios en documentos de endosos, incluyendo las reglas del producto CAR.
- `cmdGetCommission`: lectura de la configuración de comisiones desde `CommissionSchemeTbl`.
- `cmdMassiveNotification`: modo de prueba de correo controlado por `cfgConfiguracionCorreoMasivo`.
- `cmdConfiguracionCorreoMasivo`: nuevo comando para leer y guardar la configuración del correo de prueba.
- `NotificacionesMasivas`: cambios en la administración y validación del envío masivo de notificaciones.
- `viewConsultaContactos`: ajustes en la búsqueda y presentación de contactos.
- `ChangeCoverageSuretyEndorsement`: actualización de la vista de extensión o reducción de vigencia por cobertura.
- `ChangeInsuredSumEndorsement`: actualización de la vista de endoso de cambio de suma asegurada detectada entre los cambios locales.
- `LoadingEndorsementManager`: actualización de la administración de endosos de recargos y descuentos.
- `Administración de Contratos de Reaseguro`: actualización de la vista personalizada para administrar contratos de reaseguro.
- `CommissionSchemeTbl`: contenido completo actualizado desde el archivo local.
- `cmdEndorsementPayPlanByPolicy` y `cmdPolicyFilterLoteRenew`: cambios locales sincronizados en planes de pago de endosos y renovación por lotes.
- `PolicyRenew`: cambios locales sincronizados en la vista de renovación de pólizas.
- `HistoricalBillingView`: cambios locales sincronizados en la consulta y visualización del histórico de facturación.
- `Fusion-de-Solicitudes`: cambios locales sincronizados en la fusión de solicitudes y generación del reporte de pago.
- `DT_RAMO_TECNICO`: lógica local del formulario sincronizada mediante `RepoObjectDefinition`, conservando el JSON y metadata de DEV.
- `cfgReportesUsuarioConfig`: contenido actualizado desde el archivo local.
- `cmdImportClaimMassiveGeneric`, `cmdPremiumCollectionCashier`, `cmdPremiumsPayment`, `cmdUpdatePayPlanOnGenericEndorsement` y `cmdEndorsementPayPlanByPolicy`: cambios locales sincronizados en los flujos de reclamos, cobros y planes de pago de endosos.
- `Cashier`, `ChangeCoverageSuretyEndorsement` y `ChangeInsuredSumEndorsement`: cambios locales sincronizados en las vistas de caja y endosos.
- `cfgEndosoCuotasIndependientes`: contenido actualizado desde el archivo local.

## Verificación

- Comandos: 5/5 códigos coinciden con los archivos locales.
- Vistas: 2/2 códigos coinciden con los archivos locales.
- Tabla dinámica: `CommissionSchemeTbl`, DEV ID `1350`, contenido coincidente.
- El archivo `tablas sis/CommissionSchemeTbl.json` se consideró una entidad de tabla dinámica explícita.

## Nueva sincronización de vistas

El **14 de diciembre de 2026** se sincronizaron y verificaron en DEV:

- `ChangeCoverageSuretyEndorsement` → DEV ID `54`.
- `ChangeInsuredSumEndorsement` → DEV ID `57`.

Ambas vistas coincidieron con los archivos locales mediante longitud y hash SHA-256.

## Nueva sincronización de comandos y vistas — 15 de diciembre de 2026

- Comandos sincronizados: `cmdEndorsementPayPlanByPolicy` → DEV ID `994` y `cmdPolicyFilterLoteRenew` → DEV ID `678`.
- Vistas sincronizadas: `ChangeCoverageSuretyEndorsement` → DEV ID `54`, `ChangeInsuredSumEndorsement` → DEV ID `57` y `PolicyRenew` → DEV ID `34`.

La verificación confirmó coincidencia de longitud y hash SHA-256 entre DEV y los archivos locales.

## Nueva sincronización de vista — 15 de diciembre de 2026

Se sincronizó `HistoricalBillingView` desde UAT hacia DEV con ID `40`. La verificación confirmó coincidencia de longitud y hash SHA-256 entre DEV y el archivo local.

## Nueva sincronización de vista, formulario y tabla — 17 de diciembre de 2026

- Vista: `Fusion-de-Solicitudes` → DEV ID `65`, verificada con longitud y hash SHA-256.
- Formulario: `DT_RAMO_TECNICO` → objeto DEV ID `52`, formulario ID `663`, lógica normalizada coincidente con el archivo local.
- Tabla dinámica: `cfgReportesUsuarioConfig` → DEV ID `1473`, contenido coincidente con el archivo local.

No se detectaron comandos modificados en esta tanda.

## Nueva sincronización de comandos, vistas y tabla — 15 de diciembre de 2026

- Comandos sincronizados: `cmdImportClaimMassiveGeneric` → DEV ID `902`, `cmdPremiumCollectionCashier` → `824`, `cmdPremiumsPayment` → `825`, `cmdUpdatePayPlanOnGenericEndorsement` → `746` y `cmdEndorsementPayPlanByPolicy` → `994`.
- Vistas sincronizadas: `Administración de Contratos de Reaseguro` → DEV ID `77`, `Cashier` → `37`, `ChangeCoverageSuretyEndorsement` → `54` y `ChangeInsuredSumEndorsement` → `57`.
- Tabla dinámica sincronizada: `cfgEndosoCuotasIndependientes` → DEV ID `1490`.

La verificación confirmó coincidencia de longitud y hash SHA-256 para los comandos y vistas, y coincidencia de longitud y contenido para la tabla.

## Nueva sincronización de comandos y vistas

El **14 de diciembre de 2026** se sincronizaron desde UAT hacia DEV los cambios locales de:

- `cmdDocumentoRamoTecnicoDTO` → DEV ID `782`.
- `cmdGenertFormatoEmdoso` → DEV ID `740`.
- `ChangeCoverageSuretyEndorsement` → DEV ID `54`.
- `ChangeInsuredSumEndorsement` → DEV ID `57`.
- `LoadingEndorsementManager` → DEV ID `31`.

La verificación confirmó coincidencia de longitud y hash SHA-256 entre DEV y los archivos locales.

## Nueva sincronización de vistas

El **14 de diciembre de 2026** se sincronizaron y verificaron desde UAT hacia DEV:

- `Administración de Contratos de Reaseguro` → DEV ID `77`.
- `LoadingEndorsementManager` → DEV ID `31`.

Ambas vistas coincidieron con los archivos locales mediante longitud y hash SHA-256.

## Nueva sincronización de vista — 18 de diciembre de 2026

- Vista sincronizada: `ReportesUsuario` → UAT ID `87`, DEV ID `86`.
- Se trasladó el código local de la vista a DEV conservando el ID y la metadata propios de DEV.
- La vista incorpora la apertura del reporte nativo `EstadoCuentaCliente` y reintentos para guardar archivos Excel en el repositorio.
- No se detectaron comandos ni formularios modificados en esta tanda.
- Verificación: longitud `80,345` caracteres y hash SHA-256 coincidente entre DEV y el archivo local (`C5247B5692E941E0F3980AA423933E85078FA04FB7074A00F8714D44AAC5673E`).

## Nueva sincronización de comandos y vistas — 18 de diciembre de 2026

- Comando: `cmdGenertFormatoEmdoso` → UAT ID `722`, DEV ID `740`.
- Vistas: `ConsultaChequesTransferencias` → UAT/DEV ID `75` y `ControlDePago` → UAT/DEV ID `93`.
- Se reemplazó el código en DEV con el contenido de los archivos locales, conservando los IDs y la metadata propios de DEV.
- `cmdGenertFormatoEmdoso` incorpora la plantilla `EndosoOrdenProcederCAR` para órdenes de proceder CAR con vigencia nueva.
- `ConsultaChequesTransferencias` incorpora efectivo, estado Impresa y la impresión de fiel copia sobre hoja preimpresa.
- `ControlDePago` se sincronizó con sus cambios locales.
- No se detectaron formularios modificados en esta tanda.
- Verificación: los tres elementos coincidieron con los archivos locales mediante longitud y hash SHA-256.

## Nueva sincronización de comando y vistas — 18 de diciembre de 2026

- Comando: `cmdGenertFormatoEmdoso` → UAT ID `722`, DEV ID `740`.
- Vistas: `Cambio-De-Fecha-Acto-Publico` → UAT ID `67`, DEV ID `66`; `ProceedOrderEndorsement` → UAT/DEV ID `42`.
- Se trasladó el código local a DEV conservando los IDs y la metadata propios de DEV.
- `cmdGenertFormatoEmdoso` incorpora los cambios recientes de generación de documentos de endoso.
- `Cambio-De-Fecha-Acto-Publico` y `ProceedOrderEndorsement` incorporan los ajustes recientes de cuotas, reaseguro y endosos CAR.
- No se detectaron formularios modificados en esta tanda.
- Verificación: los tres elementos coincidieron con los archivos locales mediante longitud y hash SHA-256.

## Nueva sincronización de vistas — 18 de diciembre de 2026

- Vistas sincronizadas: `Cambio-De-Fecha-Acto-Publico` → UAT ID `67`, DEV ID `66`; `ProceedOrderEndorsement` → UAT/DEV ID `42`.
- Se trasladó el código local a DEV conservando los IDs y la metadata propios de DEV.
- Ambas vistas incorporan `MSN-000056`, que ordena visualmente las coberturas según el orden del producto, manteniendo sin cambios el orden guardado para cálculos y payloads.
- No se detectaron comandos ni formularios modificados en esta tanda.
- Verificación: ambas vistas coincidieron con los archivos locales mediante longitud y hash SHA-256.
