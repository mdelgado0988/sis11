# Origen y validación de reportes

## Alcance

Este documento identifica de dónde proviene cada reporte comparado entre SIS9 y SIS11. Los nombres de los archivos de `SIS9` fueron normalizados para coincidir con los nombres de `SIS11`.

Período solicitado: **01/12/2025 al 31/12/2025**. Cuando el reporte maneja fecha de corte, se utiliza **31/12/2025**.

## Regla de origen SIS11

Los reportes de detalle de SIS11 se configuran en la tabla dinámica `cfgReportesUsuarioConfig` y se ejecutan mediante la cadena `cmdReporteUsuario`.

El archivo SQL de SIS11 obtiene el campo `consulta` desde `dbo.[Table]`, busca el código del reporte y lo ejecuta con `sys.sp_executesql`. Los códigos utilizados son los siguientes:

| Archivo SIS11 | Código en `cfgReportesUsuarioConfig` | Origen funcional |
|---|---|---|
| `reporte_facturacion_historica.sql` | `FACTURACIONHISTORICAV2` | `Gestor_Reportes.aspx` / Facturación histórica V2 |
| `polizas_con_corredores_de_seguros.sql` | `POLIZASCONCORREDORESSEGUROS` | `inteligencia_negocios.aspx` |
| `lista_de_polizas_vigentes.sql` | `POLIZASVIGENTES` | `Gestor_Reportes.aspx` |
| `lista_de_clientes_vigentes.sql` | `LISTADO_DE_CLIENTES` | `Gestor_Reportes.aspx` |
| `reporte_de_cancelaciones_de_polizas.sql` | `REPORTE_DE_CANCELACIONES_DE_POLIZAS` | `Gestor_Reportes.aspx` |
| `reporte_morosidad.sql` | `REPORTEMOROSIDADV2` | `inteligencia_negocios.aspx` / Morosidad General V2 |
| `balanza_de_comprobacion.sql` | `BALANZACOMPROBACION` | `Codigo_Fuente\SISNET\conta` |
| `cobros_de_primas_de_seguros.sql` | `COBROS_DE_PRIMAS_DE_SEGUROS` | `inteligencia_negocios.aspx` |
| `reporte_de_cheques.sql` | `REPORTE_DE_CHEQUES` | `inteligencia_negocios.aspx` |
| `gestion_de_siniestro.sql` | `GESTION_DE_SINIESTRO` | `inteligencia_negocios.aspx` |
| `gestion_de_reclamos_automovil.sql` | `GESTION_DE_RECLAMOS_AUTOMOVIL` | `inteligencia_negocios.aspx` |
| `listado_de_fallecidos_pagados_colectivo_de_vida.sql` | `LISTADOFALLECIDOSPAGADOSCOLECTIVOVIDA` | `inteligencia_negocios.aspx` |
| `listado_de_fallecidos_cv.sql` | `LISTADOFALLECIDOSCV` | `inteligencia_negocios.aspx` |
| `movimiento_de_reserva.sql` | `MOVIMIENTODERESERVA` | `inteligencia_negocios.aspx` |
| `pagos.sql` | `PAGOS` | `inteligencia_negocios.aspx` |
| `saldo_de_reserva.sql` | `SALDODERESERVA` | `inteligencia_negocios.aspx` |
| `facturacion_historica_por_mes.sql` | `FACTURACIONHISTORICA` | `Gestor_Reportes.aspx` |
| `soat.sql` | `SOAT` | `inteligencia_negocios.aspx` |

Los reportes de reaseguro no pertenecen a `cfgReportesUsuarioConfig`; provienen de la vista/cadena de reaseguro:

| Archivo SIS11 | Origen API SIS11 | Origen heredado SIS9 |
|---|---|---|
| `polizas_vigentes_reaseguro.sql` | `reaInformesEXT.aspx` / `cmdInformaReaseguroPolizasVigentes` | `dbo.spRea_Polizas_Vigentes` |
| `bordero_de_reaseguro.sql` | `reaInformesEXT.aspx` / `cmdBorderoMovimientosReaseguradores` | `dbo.spRea_Bordero` |
| `cumulos.sql` | `reaInformesEXT.aspx` / `cmdInformaReaseguroCumulos` | `dbo.spRea_Cumulos` |
| `perfil_de_cartera.sql` | `reaInformesEXT.aspx` / `cmdInformaReaseguroPerfilCartera` | `dbo.spRea_Perfil_Cartera` |

## Origen detallado SIS9

| Nombre estándar | Archivo SIS9 normalizado | Base SIS9 | Objeto o consulta de origen |
|---|---|---|---|
| Balanza de Comprobación | `balanza_de_comprobacion.sql` | `SisGlobal_AG01` | `dbo.vw_balcompro`; origen funcional `conta/reportes.aspx.vb`, reporte `BalanceCordobas` |
| Borderó de reaseguro | `bordero_de_reaseguro.sql` | `GlobalSIS_AG01` | `dbo.spRea_Bordero` |
| COBROS DE PRIMAS DE SEGUROS | `cobros_de_primas_de_seguros.sql` | `GlobalSIS_AG01` | `cbmovcaj_e`, `cbrecpagos`, `MAUTOCAJA_NET`, `adpoliza`, `adrecibos` |
| Cúmulos | `cumulos.sql` | `GlobalSIS_AG01` | `dbo.spRea_Cumulos` |
| Facturación histórica por mes | `facturacion_historica_por_mes.sql` | `GlobalSIS_AG01` | `dbo.sp_facturacion_auto` |
| GESTION DE RECLAMOS AUTOMOVIL | `gestion_de_reclamos_automovil.sql` | `GlobalSIS_AG01` | `dbo.v_siniestro`, filtro `cdgoramo = 6` |
| GESTION DE SINIESTRO | `gestion_de_siniestro.sql` | `SisGlobal_AG01` | `dbo.Proc_GestionSiniestro` |
| Lista de Clientes Vigentes | `lista_de_clientes_vigentes.sql` | `GlobalSIS_AG01` | `dbo.sp_rpt_ListaClientesVigentes` |
| Lista de Pólizas Vigentes | `lista_de_polizas_vigentes.sql` | `GlobalSIS_AG01` | `dbo.sp_rpt_ListaPolizasVigentes` |
| LISTADO DE FALLECIDOS CV | `listado_de_fallecidos_cv.sql` | `GlobalSIS_AG01` | `dbo.v_siniestro`, ramo `20` |
| LISTADO DE FALLECIDOS PAGADOS COLECTIVO DE VIDA | `listado_de_fallecidos_pagados_colectivo_de_vida.sql` | `GlobalSIS_AG01` | `dbo.v_siniestro` y `dsolicit`, solicitudes no rechazadas/anuladas |
| MOVIMIENTO DE RESERVA | `movimiento_de_reserva.sql` | `SisGlobal_AG01` | `dbo.movimientoReserva2` |
| PAGOS | `pagos.sql` | `GlobalSIS_AG01` | `MSiniestros`, `DPagosSin`, `dsolicit`, `macoberturas` |
| Perfil de Cartera | `perfil_de_cartera.sql` | `GlobalSIS_AG01` | `dbo.spRea_Perfil_Cartera` |
| Pólizas con corredores de seguros | `polizas_con_corredores_de_seguros.sql` | `GlobalSIS_AG01` | `adpoliza`, `adrecibos`, `maentes`, `maramos`, `macodigos`, `adrecfpago` |
| Pólizas vigentes de reaseguro | `polizas_vigentes_reaseguro.sql` | `GlobalSIS_AG01` | `dbo.spRea_Polizas_Vigentes` |
| Reporte de Cancelaciones de Pólizas | `reporte_de_cancelaciones_de_polizas.sql` | `GlobalSIS_AG01` | `dbo.sp_rpt_Cancelacion_polizas` |
| REPORTE DE CHEQUES | `reporte_de_cheques.sql` | `GlobalSIS_AG01` | `dsolicit` |
| Reporte de Facturación histórica | `reporte_facturacion_historica.sql` | `GlobalSIS_AG01` | `dbo.sp_Reporte_Factorizacion_Historica` |
| Reporte Morosidad | `reporte_morosidad.sql` | `GlobalSIS_AG01` | `dbo.v_adrec_saldos`, `maramos`, `maentes` |
| Saldo de Reserva | `saldo_de_reserva.sql` | `SisGlobal_AG01` | `dbo.SaldoReserva` |
| SOAT | `soat.sql` | `SisGlobal_AG01` | `dbo.Proc_AutoPolVig` |

## Parámetros de fecha aplicados

| Tipo | Valor |
|---|---|
| Rango de fechas | `2025-12-01` a `2025-12-31` |
| Fecha de corte | `2025-12-31` |
| Mes contable de Balanza | `2025-12-01` / diciembre 2025 |
| Ramo obligatorio | Se conserva como parámetro requerido; no se inventa un filtro |

## Resultado de validación ejecutada

La validación se realizó contra SQL Server local usando las bases `SIS11`, `GlobalSIS_AG01` y `SisGlobal_AG01`.

### Ejecutaron correctamente

- SIS9: Cobros de Primas, Gestión de Reclamos Automóvil, Fallecidos CV, Fallecidos Pagados Colectivo, Pagos, Pólizas con Corredores, Cheques.
- SIS9: Facturación histórica por mes, Facturación histórica y Saldo de Reserva mediante procedimientos.
- La consulta de Morosidad ejecuta después de cambiar el alias reservado `Plan` por `[Plan]`; devolvió 2,713 filas en la prueba.
- La llamada de Cancelaciones ejecuta al declarar previamente las variables de fecha.

### Pendientes o con observaciones

- `reporte_morosidad.sql`: el archivo actual conserva `AS Plan`, que produce error de sintaxis en SQL Server; debe ser `AS [Plan]`.
- `reporte_de_cancelaciones_de_polizas.sql`: no debe usar `CONVERT()` directamente como valor de un parámetro en `EXEC`; declarar `@FechaInicio` y `@FechaFinal` antes de ejecutar.
- `lista_de_clientes_vigentes.sql` y `lista_de_polizas_vigentes.sql`: los procedimientos heredados generan error de conversión de fecha internamente con los valores probados.
- Balanza compila y devuelve filas, pero `vw_balcompro` mostró período de noviembre de 2025; la vista no utiliza el parámetro `@FechaCorte` del archivo.
- Los scripts SIS11 dinámicos requieren que `dbo.[Table]` contenga datos de `cfgReportesUsuarioConfig`. La tabla existe en la base local, pero está vacía; por eso no se pudo ejecutar localmente la consulta configurada.
- Los procedimientos de reaseguro contienen operaciones de actualización internas y no se ejecutaron durante esta validación para evitar modificar datos. Sus objetos y firmas sí fueron verificados.

## Archivos comparados

- SIS11: `C:\Proyectos\Global\Reportes Comparación\SIS11`
- SIS9: `C:\Proyectos\Global\Reportes Comparación\SIS9`
- Configuración de reportes: `tablas sis\cfgReportesUsuarioConfig.json`
- Código de reportes SIS11: `cadena\cmdReporteUsuario.js`
- Código de reaseguro SIS11: `cadena\cmdInformaReaseguro*.js` y `cadena\cmdBorderoMovimientos*.js`
- Procedimientos heredados de reaseguro: `scripts\Scripts Vista Informes Reaseguro\SQL`
