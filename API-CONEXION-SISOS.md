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

## Nota de seguridad

Este archivo contiene un token de acceso en texto plano. No debe publicarse, compartirse ni confirmarse en un repositorio. Si el proyecto utiliza control de versiones, agregar este archivo al `.gitignore` o reemplazar el token por una variable de entorno.
