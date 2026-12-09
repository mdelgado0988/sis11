# Versión Migración

Registro de auditoría de vistas y comandos migrados entre ambientes. La clave única del registro es `Tipo + Nombre`; si una entidad vuelve a modificarse, se actualiza su fila y no se agrega una repetida.

## Reglas de registro

- `RepoChain` identifica comandos por `name`.
- `RepoLiveView` identifica vistas por `name`.
- Los IDs se conservan únicamente en el ambiente destino.
- Cada migración se verifica comparando el hash SHA-256 del código local o de origen contra el código remoto.
- Archivos auxiliares, reportes, Excel y YAML no se registran como vistas o comandos salvo que exista una instrucción específica.

## Registro consolidado

| Tipo | Nombre | Dirección | ID destino | Última integración |
|---|---|---:|---:|---|
| Comando | `cmdGeneraLoteCotizacionAniversario` | UAT → DEV | 715 | 2026-12-04 |
| Comando | `cmdPaginationBatchDetail` | UAT → DEV | 713 | 2026-12-04 |
| Comando | `cmdPlantillaScanSinCeros` | UAT → DEV | 980 | 2026-12-04 |
| Comando | `cmdQuotePreview` | UAT → DEV | 714 | 2026-12-04 |
| Comando | `cmdRemoveRenewalOfferFromBatch` | UAT → DEV | 981 | 2026-12-04 |
| Comando | `cmdRenewalPolicyIssuance` | UAT → DEV | 820 | 2026-12-04 |
| Comando | `cmdValidaComprobanteContabilizado` | UAT → DEV | 920 | 2026-12-04 |
| Comando | `cmdValidateRenewIssuePolicy` | UAT → DEV | 905 | 2026-12-04 |
| Comando | `cmdContabilizaPagoTesoreriaDTO` | UAT → DEV | 963 | 2026-12-04 |
| Comando | `cmdContabilizacionSolicitudDTO` | UAT → DEV | 718 | 2026-12-04 |
| Comando | `cmdCuentaPersonalBeneficiario` | UAT → DEV | 982 | 2026-12-04 |
| Comando | `cmdValidaAsientoSolicitudPago` | UAT → DEV | 983 | 2026-12-04 |
| Comando | `cmdGenertFormatoEmdoso` | UAT → DEV | 740 | 2026-12-09 |
| Comando | `cmdContabilizacionPagoReclamoDTO` | UAT → DEV | 716 | 2026-12-07 |
| Comando | `cmdBorderoMovimientos` | UAT → DEV | 844 | 2026-12-09 |
| Comando | `cmdBorderoMovimientosReaseguradores` | UAT → DEV | 893 | 2026-12-09 |
| Vista | `CLPagos` | UAT → DEV | 74 | 2026-12-04 |
| Vista | `PolicyRenew` | UAT → DEV | 34 | 2026-12-04 |
| Vista | `CLPlantillasDeTransacciones` | UAT → DEV | 76 | 2026-12-04 |
| Vista | `InformaciónResumenDelReclamo` | UAT → DEV | 48 | 2026-12-09 |
| Vista | `ChangeCoverageSuretyEndorsement` | UAT → DEV | 54 | 2026-12-07 |
| Vista | `ProceedOrderEndorsement` | UAT → DEV | 42 | 2026-12-07 |
| Vista | `BorderoMovimientos` | UAT → DEV | 45 | 2026-12-09 |
| Vista | `ControlDePago` | DEV → UAT | 93 | 2026-12-08 |

## Última ejecución

El **9 de diciembre de 2026** se sincronizaron y verificaron sin diferencias:

- `cmdBorderoMovimientos` → DEV ID `844`.
- `cmdBorderoMovimientosReaseguradores` → DEV ID `893`.
- `cmdGenertFormatoEmdoso` → DEV ID `740`.
- `BorderoMovimientos` → DEV ID `45`.
- `InformaciónResumenDelReclamo` → DEV ID `48`.

Los archivos de reportes locales (`.xlsx` y `.docx`) no forman parte de esta migración de vistas y comandos.
