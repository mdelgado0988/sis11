# Conexión API SISOS

## Endpoint

```text
https://sisos-api-iconx-latest.axxis-systems.net/int/cmd
```

## Entorno

Ambiente: **UAT de GLOBAL**.

Header requerido:

```http
X-Environment: globaluat
```

## Autenticación

API key correspondiente al ambiente **UAT de GLOBAL**:

Header requerido:

```http
Authorization: Bearer sisos_ak_AOKTKsrGtdbY1deeO12uRKQFEcFla9n04ZbDn1WU92UJRr9B2Jl83ZKu9ppFvELd
```

## Ambiente DEV de GLOBAL

El ambiente DEV de GLOBAL utiliza el mismo endpoint:

```text
https://sisos-api-iconx-latest.axxis-systems.net/int/cmd
```

Header de entorno requerido:

```http
X-Environment: global1
```

API key correspondiente al ambiente **DEV de GLOBAL**:

```http
Authorization: Bearer sisos_ak_mz8UedQkaHKIMS2eV4Xj790tBEccxTApEU2bSA6zH02jX6sn3OBQ1G04ekLAYF5y
```

## Content-Type

```http
Content-Type: application/json
```

## Estructura general de la solicitud

```json
{
  "cmd": "NombreDelComando",
  "data": {
    "parametro": "valor"
  }
}
```

## Sincronización de productos UAT a DEV

Para sincronizar la configuración completa de productos entre ambientes:

1. Leer los productos origen en UAT mediante `LoadEntities` sobre `Product`.
2. Comparar los productos contra DEV usando el código `code`.
3. Para productos existentes en DEV, enviar `RepoProduct` con operación `UPDATE` y la entidad completa leída desde UAT.
4. Para productos faltantes, validar previamente el payload de creación (`ADD`) antes de ejecutarlo.
5. Volver a leer los productos en DEV y verificar que `name`, `lobCode`, `parentCode`, `selfService`, `config`, `configJson` y `configJsonOwn` coincidan con UAT.

Payload de actualización:

```json
{
  "cmd": "RepoProduct",
  "data": {
    "operation": "UPDATE",
    "entity": {
      "code": "<codigoProducto>",
      "name": "<nombre>",
      "lobCode": "<codigoRamo>",
      "parentCode": null,
      "selfService": false,
      "config": "<configuracion textual>",
      "configJson": "<configuracion JSON serializada>",
      "configJsonOwn": "<configuracion JSON serializada>"
    }
  }
}
```

### Sincronización realizada: ramo 96

El **3 de diciembre de 2026** se sincronizó la configuración completa desde UAT (`globaluat`) hacia DEV (`global1`) para los siguientes productos:

- `CAR`
- `EE`
- `MQ`
- `RM`

Los cuatro productos ya existían en DEV. La operación `RepoProduct UPDATE` respondió `Record updated` para cada uno y la verificación posterior confirmó que sus configuraciones coincidían con UAT.

Nota: las referencias de ramos, coberturas y demás catálogos deben ser compatibles entre ambientes antes de ejecutar una sincronización.

## Sincronización de sucursales (`RepoBranch`)

Para trasladar sucursales entre ambientes se debe comparar por el campo `code`, que es la clave de la sucursal. La entidad utiliza los siguientes campos:

```json
{
  "code": "<codigoSucursal>",
  "name": "<nombreSucursal>",
  "active": true,
  "organizationId": null,
  "groupId": null
}
```

Procedimiento recomendado:

1. Consultar ambos ambientes con `RepoBranch` y operación `GET`.
2. Comparar las sucursales por `code`, no por nombre.
3. Usar `RepoBranch` con operación `UPDATE` para códigos existentes.
4. Usar `RepoBranch` con operación `ADD` para códigos que no existan en DEV.
5. No eliminar automáticamente sucursales exclusivas de DEV.
6. Consultar nuevamente DEV y verificar que `code`, `name`, `active`, `organizationId` y `groupId` coincidan con UAT.

Payload de escritura:

```json
{
  "cmd": "RepoBranch",
  "data": {
    "operation": "UPDATE",
    "entity": {
      "code": "<codigoSucursal>",
      "name": "<nombreSucursal>",
      "active": true,
      "organizationId": null,
      "groupId": null
    }
  }
}
```

Para una sucursal nueva se cambia `UPDATE` por `ADD`. No se debe enviar nuevamente `ADD` para un código que ya exista, porque el servicio puede responder con un error genérico de procesamiento.

### Sincronización realizada: sucursales

Se sincronizó el listado completo de `RepoBranch` desde UAT (`globaluat`) hacia DEV (`global1`). El resultado final fue:

- UAT: 100 sucursales.
- DEV: 100 sucursales.
- Coincidencias verificadas: 100.
- Diferencias: 0.
- Faltantes: 0.
- Registros eliminados: ninguno.

## Sincronización completa de productos

Para sincronizar todos los productos de UAT hacia DEV se debe trabajar con `LoadEntities` sobre `Product`, usando como campos de configuración:

```text
code,name,lobCode,parentCode,selfService,config,configJson,configJsonOwn
```

Reglas aplicadas:

1. Comparar productos por `code`, nunca por nombre.
2. Usar `RepoProduct UPDATE` para productos existentes en DEV.
3. Usar `RepoProduct ADD` para productos que no existan en DEV.
4. Conservar productos exclusivos de DEV; no eliminarlos automáticamente.
5. Enviar la entidad completa de UAT, manteniendo el formato textual de `config` y los JSON serializados.
6. Ejecutar la sincronización en lotes pequeños para evitar cortes por tiempo de ejecución.
7. Leer nuevamente DEV y verificar conteos, códigos y configuración.

### Sincronización realizada: catálogo completo

El **3 de diciembre de 2026** se sincronizaron todos los productos de UAT (`globaluat`) hacia DEV (`global1`):

- Productos en UAT: 127.
- Productos en DEV después de la sincronización: 131.
- Productos UAT actualizados o creados: 127.
- Productos creados en DEV: 3.
- Productos exclusivos de DEV conservados: 4 (`AM1`, `AP`, `APFP`, `TEST_MAD`).
- Productos UAT faltantes en DEV: 0.

La verificación confirmó coincidencia completa de `config`, `configJson` y los campos principales. En `FIAMIS1`, la API normalizó `configJsonOwn` en DEV para que coincidiera con `configJson`; por ello ese campo puede no conservar exactamente el formato interno de UAT aunque la configuración efectiva sí coincida.

## Sincronización de RepoImportConfig

Para trasladar un import entre ambientes se debe consultar primero el registro con `RepoImportConfig` y verificar que las referencias a cadenas (`Chain`) existan en el ambiente destino.

El **3 de diciembre de 2026** se trasladó el import UAT `85`, **Finalización Masiva de Reclamos**, hacia DEV como un registro nuevo.

### Dependencia de cadena

En UAT el import apuntaba a la cadena `cmdImportClaimMassiveFinalization`, con ID `939`. Ese ID no podía copiarse directamente porque en DEV correspondía a otra cadena. La misma cadena se encontró en DEV con ID `976`.

### Resultado

- Import origen UAT: `85`.
- Import creado en DEV: `89`.
- Nombre: `Finalización Masiva de Reclamos`.
- Categoría: `FinalizacionReclamos`.
- Operación/cadena en DEV: `976` (`cmdImportClaimMassiveFinalization`).
- Mapeos conservados: `Id Reclamo → claimId` y `Reclamo → code`.
- Import DEV existente con ID `85`: conservado sin modificaciones.

Payload conceptual usado para el nuevo registro:

```json
{
  "cmd": "RepoImportConfig",
  "data": {
    "operation": "ADD",
    "entity": {
      "id": 0,
      "name": "Finalización Masiva de Reclamos",
      "category": "FinalizacionReclamos",
      "jMappings": "[[\"Id Reclamo\",\"\",\"claimId\"],[\"Reclamo\",\"\",\"code\"]]",
      "operation": 976,
      "bulk": false
    }
  }
}
```

Regla importante: no copiar el ID del import ni el ID de la cadena sin validarlos en DEV. Los IDs pueden estar ocupados o referir a entidades distintas; se debe mapear por nombre/código y usar los IDs propios del ambiente destino.

## Sincronización de tablas dinámicas

Para trasladar una tabla dinámica se debe consultar `GetTables` por nombre y actualizar el registro existente en DEV mediante `AddOrUpdateTable`. Los IDs de tabla son propios de cada ambiente.

El **4 de diciembre de 2026** se sincronizó `tarificacionSIS9Auto`:

- UAT: ID `1454`.
- DEV: ID `1472`, actualizado sin crear duplicados.
- El contenido completo de `data` fue copiado desde UAT.
- La longitud final y el hash SHA-256 coincidieron entre ambos ambientes.

## Sincronización de vistas LiveView

Las vistas se registran mediante `RepoLiveView`. El campo `id` es `IDENTITY`, por lo que normalmente se debe crear con ID automático. Para una vista que requiera un ID específico, se utilizó `DoQuery` con una transacción e `IDENTITY_INSERT`, seguido de una validación con `RepoLiveView`.

La vista **Administración de Contratos de Reaseguro bk** quedó registrada en UAT con ID `77`, categoría `REINSURANCE` y `multiComponent=false`.

## Sincronización de RepoContactRole

`RepoContactRole` representa asociaciones entre `contactId` y `role`; no debe confundirse con `RoleCatalog`. Los `contactId` de UAT y DEV no deben intercambiarse automáticamente, porque pueden representar contactos diferentes.

El rol Cliente corresponde al código `PRE`. En DEV se corrigieron cuatro asociaciones con rol `COR` a `BRO`, conservando sus `contactId` de DEV. No se modificaron entidades `Contact`.

Regla para futuras sincronizaciones:

1. Mantener los `contactId` propios de DEV.
2. Actualizar únicamente el campo `role` de las asociaciones necesarias.
3. Si una asociación usa un rol que será retirado, cambiarla primero a `PRE` (Cliente) y luego retirar el rol para evitar referencias inválidas.
4. No mapear asociaciones por ID de contacto UAT sin una clave de correspondencia validada.

## Sincronización de productos del ramo 6

El **4 de diciembre de 2026** se sincronizó la configuración completa de los productos con `lobCode = '6'` desde UAT (`globaluat`) hacia DEV (`global1`).

- Productos en UAT: 51.
- Productos en DEV: 51.
- Faltantes en DEV: 0.
- Productos exclusivos de DEV dentro del filtro: 0.
- Productos actualizados: 51.
- Diferencias posteriores en campos principales y configuración: 0.

Se utilizó `RepoProduct UPDATE` por `code`, enviando la entidad completa con `config`, `configJson` y `configJsonOwn`. Las actualizaciones se ejecutaron en lotes pequeños para evitar tiempos de espera del endpoint.

## Sincronización de cambios locales: comandos y vistas

El flujo para integrar cambios locales hacia DEV se mantiene actualmente mediante prompts; no existe un pipeline CI/CD automático para esta operación.

### Clasificación

1. Revisar `git status` y `git diff`.
2. Clasificar únicamente archivos `cadena/*.js` como comandos (`RepoChain`) y `vistas/*.jsx` como vistas (`RepoLiveView`).
3. No trasladar automáticamente JSON auxiliares, hojas Excel u otros archivos de soporte: sólo deben incluirse si existe una instrucción y un mapeo explícito a una entidad de SISOS.

### Comandos (`RepoChain`)

- Buscar por `name`, nunca por el ID de UAT.
- Si existe en DEV, usar `UPDATE` conservando el ID, categoría y descripción de operación propios de DEV; reemplazar `code` con el contenido del archivo local.
- Si no existe, buscar la metadata en UAT y usar `ADD` con `id: 0`, el nombre, el contenido local (`code`), categoría y descripción de operación.
- Verificar después de escribir que el `code` remoto tenga el mismo hash SHA-256 que el archivo local.

### Vistas (`RepoLiveView`)

- Buscar por `name`.
- Para una vista existente en DEV, usar `UPDATE` conservando el ID, categoría, operación y `multiComponent` de DEV; reemplazar `code` con el JSX local.
- No copiar IDs de UAT, porque los IDs de vistas son propios de cada ambiente.
- Confirmar con hash SHA-256 y longitud del código que DEV coincide con el archivo local.

Payload conceptual de actualización:

```json
{
  "cmd": "RepoChain",
  "data": {
    "operation": "UPDATE",
    "entity": {
      "id": 0,
      "name": "<nombre>",
      "code": "<contenido local>",
      "category": "<categoria DEV>",
      "operation": "<descripcion DEV>"
    }
  }
}
```

Para `RepoLiveView` se utiliza la misma estructura de repositorio, agregando `multiComponent` y usando el código JSX en `code`.

### Última integración registrada

El **4 de diciembre de 2026** se integraron y verificaron 4 comandos y 3 vistas:

- Comandos actualizados en DEV: `cmdContabilizaPagoTesoreriaDTO` (ID `963`) y `cmdContabilizacionSolicitudDTO` (ID `718`).
- Comandos creados en DEV: `cmdCuentaPersonalBeneficiario` (ID `982`) y `cmdValidaAsientoSolicitudPago` (ID `983`).
- Vistas actualizadas: `CLPagos` (ID `74`), `CLPlantillasDeTransacciones` (ID `76`) e `InformaciónResumenDelReclamo` (ID `48`).
- Verificación: 7 de 7 contenidos coincidieron con los archivos locales.
- Commit y push: `0c2f828 Sync payment commands and views to DEV` en `origin/main`.

## Sincronización de catálogos de eventos

`RepoEventReasonCatalog` y `RepoInsuredEventCatalog` se comparan por `code`, no por ID.

- Usar `UPDATE` para códigos existentes y `ADD` para códigos faltantes en DEV.
- Conservar `name` y `disabled` en razones.
- Conservar `name`, `mode`, `disabled` y `hasHealthProcedures` en eventos asegurados.
- El resultado debe verificarse con conteos, códigos faltantes, códigos exclusivos y diferencias de campos.

En la sincronización registrada se verificaron 14 razones y 62 eventos asegurados, con cero faltantes, exclusivos o diferencias en DEV.

## Sincronización controlada de impuestos (`RepoValueAddedCatalog`)

Para reducir el catálogo con `taxType = 'TAX'`, primero deben migrarse las referencias de pagos y después eliminarse los registros del catálogo.

En la operación registrada:

1. Se localizaron los `PaymentTax` con `valueAddedCode = '2'` y `taxType = 'TAX'`.
2. En UAT, 4 pagos fueron cambiados de código `2` (`ISC 5%`) a código `13` (`ITBMS 5%`), incluyendo el nombre `ITBMS 5%`; la tasa e importes permanecieron en 5%.
3. Se eliminaron del catálogo los códigos adicionales `1`, `2`, `6` y `7`.
4. Se comprobó que no quedaran pagos `TAX` referenciando esos códigos.
5. En DEV no había pagos asociados a esos códigos; se agregaron los cinco impuestos objetivo y se eliminaron los cuatro adicionales.

El catálogo final en ambos ambientes quedó con los códigos `13`, `14`, `15`, `16` y `99`:

- `13`: ITBMS 5%.
- `14`: Auto 1%.
- `15`: ITBMS 2%.
- `16`: Sobre Primas 5%.
- `99`: Sobre Primas 2%.

Regla: antes de eliminar un impuesto, consultar `PaymentTax` filtrando por `taxType = 'TAX'`. Si existen referencias, migrarlas a un código compatible y verificar que la tasa, el importe y el nombre queden correctos.

## Tabla dinámica de eventos asegurados

El **4 de diciembre de 2026** se sincronizó `SysInsuredEventsPerCoverage` mediante `GetTables` y `AddOrUpdateTable`.

- UAT y DEV usaban el ID `1038`.
- Se copió el `data` completo de UAT a DEV.
- Resultado: 323 filas en ambos ambientes y hash SHA-256 idéntico.

## Nota de seguridad

Este archivo contiene un token de acceso en texto plano. No debe publicarse, compartirse ni confirmarse en un repositorio. Si el proyecto utiliza control de versiones, agregar este archivo al `.gitignore` o reemplazar el token por una variable de entorno.
