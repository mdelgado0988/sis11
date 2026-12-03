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

## Nota de seguridad

Este archivo contiene un token de acceso en texto plano. No debe publicarse, compartirse ni confirmarse en un repositorio. Si el proyecto utiliza control de versiones, agregar este archivo al `.gitignore` o reemplazar el token por una variable de entorno.
