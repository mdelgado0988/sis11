# Versión Migración

## Nuevo punto de partida

Este registro inicia el **23 de diciembre de 2026**. El historial anterior permanece disponible en Git, pero fue retirado de este archivo para comenzar una nueva etapa de auditoría.

## Reglas vigentes

- Los comandos se identifican por `name` mediante `RepoChain`.
- Las vistas se identifican por `name` mediante `RepoLiveView`.
- Los formularios se identifican mediante su entidad SISOS correspondiente.
- Para sincronizar de UAT a DEV se conserva el ID y la metadata propios de DEV cuando el registro existe.
- Si el comando no existe en DEV, se crea con la metadata de UAT y el código local.
- Cada código se verifica mediante longitud y hash SHA-256.
- Los archivos que contienen secretos, llaves o credenciales no se trasladan ni se versionan.

## Registro vigente

| Tipo | Nombre | Dirección | ID UAT | ID DEV | Operación | Fecha |
|---|---|---|---:|---:|---|---|
| Comando | `cmdFacturacionElectronicaInterconexion` | UAT → DEV | 991 | 1007 | ADD | 2026-12-23 |
| Comando | `cmdInterconexionBase` | UAT → DEV | 985 | 1008 | ADD | 2026-12-23 |
| Comando | `cmdRegistroOroInterconexion` | UAT → DEV | 990 | 1009 | ADD | 2026-12-23 |
| Comando | `cmdReplica1Interconexion` | UAT → DEV | 986 | 1010 | ADD | 2026-12-23 |
| Comando | `cmdReplica2Interconexion` | UAT → DEV | 987 | 1011 | ADD | 2026-12-23 |
| Comando | `cmdReplica3Interconexion` | UAT → DEV | 988 | 1012 | ADD | 2026-12-23 |
| Comando | `cmdReplica4Interconexion` | UAT → DEV | 989 | 1013 | ADD | 2026-12-23 |

## Detalle de la sincronización

Se crearon en DEV los siete comandos locales de interconexiones de Global Bank:

- `cmdFacturacionElectronicaInterconexion`: facturación electrónica.
- `cmdInterconexionBase`: validación, autenticación y envío común a los servicios de interconexión.
- `cmdRegistroOroInterconexion`: maestro de clientes del Registro de Oro.
- `cmdReplica1Interconexion` a `cmdReplica4Interconexion`: servicios de réplica para Tableros.

No se detectaron vistas ni formularios modificados en esta tanda.

## Verificación

Los siete comandos coincidieron con sus archivos locales mediante longitud y hash SHA-256:

- `cmdFacturacionElectronicaInterconexion`: 5,633 caracteres.
- `cmdInterconexionBase`: 17,391 caracteres.
- `cmdRegistroOroInterconexion`: 6,414 caracteres.
- `cmdReplica1Interconexion`: 13,300 caracteres.
- `cmdReplica2Interconexion`: 30,705 caracteres.
- `cmdReplica3Interconexion`: 11,905 caracteres.
- `cmdReplica4Interconexion`: 17,104 caracteres.

## Exclusión de seguridad

El archivo local `cadena/sysKeys.js` no se sincronizó ni se incluyó en el commit porque contiene valores que pueden ser secretos, incluyendo API keys. Debe mantenerse fuera del repositorio y gestionarse mediante variables de entorno o un gestor de secretos.

## Nueva sincronización de comandos y vista — 23 de diciembre de 2026

- Comandos sincronizados: `cmdCalcChangeCoverageSurety` → DEV ID `853` y `cmdGenertFormatoEmdoso` → DEV ID `740`.
- Vista sincronizada: `ProceedOrderEndorsement` → DEV ID `42`.
- `cmdCalcChangeCoverageSurety` incorpora el cálculo del período de mantenimiento CAR considerando el tramo posterior al fin de la cobertura principal y años calendario exactos.
- `cmdGenertFormatoEmdoso` incorpora los formatos CAR de vigencia/mantenimiento y los formatos con y sin prima para cambios de objeto, acreedor y recargos/descuentos.
- `ProceedOrderEndorsement` envía los términos de vigencia de las coberturas A y D para que el documento muestre por separado la vigencia principal y el mantenimiento.
- No se detectaron formularios modificados en esta tanda.
- Verificación: los tres elementos coincidieron con los archivos locales mediante longitud y hash SHA-256.

## Nueva sincronización de facturación electrónica — 24 de diciembre de 2026

- Comando actualizado: `cmdFacturacionElectronicaInterconexion` → UAT ID `991`, DEV ID `1007`.
- Comando creado: `cmdCargaFacturacionElectronica` → UAT ID `992`, DEV ID `1014`.
- Vista creada: `FacturacionElectronica` → UAT ID `95`, DEV ID `97`.
- Import creado: `CargaFacturacionElectronica` → UAT ID `93`, DEV ID `92`.
- El import conserva sus 29 mapeos y apunta al comando emisor de DEV `cmdFacturacionElectronicaInterconexion` (ID `1007`).
- Contador creado: `FACTURA-ELECTRONICA`, con `digits = 10` y `last = 0`.
- No se modificó la configuración del menú ni se trasladaron cargas existentes.
- No se detectaron formularios modificados en esta tanda.
- Verificación: los comandos y la vista coincidieron con sus archivos locales mediante longitud y hash SHA-256; el import y el contador fueron verificados por contenido y referencias.

### Exclusiones de esta tanda

- `cmdDocumentoRamoTecnicoDTO` y `cmdGenertFormatoEmdoso` tienen cambios locales, pero no pertenecen a la tarea de facturación electrónica y no se sincronizaron ni se incluyeron en el commit.
- `cadena/sysKeys.js` no se sincronizó ni se incluyó porque contiene secretos y API keys.

## Nueva sincronización de comandos — 24 de diciembre de 2026

- Comandos actualizados: `cmdDocumentoRamoTecnicoDTO` → UAT ID `762`, DEV ID `782`; `cmdGenertFormatoEmdoso` → UAT ID `722`, DEV ID `740`.
- Comando creado: `cmdSyncIssuedPolicyStepMSN62` → UAT ID `993`, DEV ID `1015`.
- `cmdDocumentoRamoTecnicoDTO` incorpora los ajustes de documentos CAR, incluyendo corredor, orden de coberturas y datos de endosos.
- `cmdGenertFormatoEmdoso` incorpora la licencia del corredor nuevo en documentos de endoso CAR.
- `cmdSyncIssuedPolicyStepMSN62` lleva al flujo de una póliza emitida al paso `Activa` cuando corresponde, sin volver a emitirla.
- No se detectaron vistas ni formularios modificados en esta tanda.
- Verificación: los tres comandos coincidieron con sus archivos locales mediante longitud y hash SHA-256.
