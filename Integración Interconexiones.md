# Integración de interconexiones SIS11

## Alcance

Este documento consolida la información técnica disponible para la integración de SIS11 con los servicios de Global Bank, principalmente para **Tableros** y el servicio de **réplica de datos**.

Los datos se tomaron de:

- El correo `Solicitud de habilitación de IP – Integración SIS11 con servicios de Global Bank.eml`.
- La documentación técnica de Servicio Réplica 1, 2, 3 y 4 para Tableros.

El contenido del correo se considera evidencia de configuración y estado de pruebas. Las solicitudes incluidas en el correo se registran como pendientes de coordinación; no se consideran habilitaciones ya ejecutadas.

## Resumen de endpoints

| Propósito | Ambiente / estado | Endpoint | Estado documentado |
|---|---|---|---|
| Obtener token OAuth2 | QA de Global Bank | `https://fr-qa.gbstageaws.com/am/oauth2/realms/alpha/access_token` | Host confirmado como el vigente para las pruebas del 22/12/2026 |
| Servicio de réplica para Tableros | DEV de Global Bank | `https://api-bc-dev.gbstageaws.com/v1/replicas/ebanking/replication/rp/execute` | Endpoint incluido en los cuatro PDFs técnicos |
| Host de autenticación alternativo | DEV / referencia inicial | `https://fr-dev.gbstageaws.com` | Mencionado en la solicitud inicial; no confirmado como host actualmente utilizado |

No se encontró en las fuentes revisadas un endpoint de producción. Debe solicitarse antes de configurar el pase a producción.

Todas las comunicaciones deben realizarse mediante HTTPS, normalmente sobre el puerto TCP 443.

## Identificadores de réplica para Tableros

El endpoint de réplica es común. El servicio que se ejecuta se selecciona mediante el campo `id` del cuerpo JSON.

| Réplica | Identificador |
|---|---|
| Servicio Réplica 1 | `SIS-REP-BAN-TA1-V1` |
| Servicio Réplica 2 | `SIS-REP-BAN-TA2-V1` |
| Servicio Réplica 3 | `SIS-REP-BAN-TA3-V1` |
| Servicio Réplica 4 | `SIS-REP-BAN-TA4-V1` |

Cada réplica tiene su propio conjunto de tablas y campos. No se debe reutilizar el esquema de una réplica en otra. Las definiciones completas están en:

- [Servicio Réplica 1](<Interconexiones info - Global (Pendiente)/Documentación Técnica - APi´s/Tableros de Aseguradora/Documentación - Estructura y Parámetros de Servicio Replica 1.pdf>)
- [Servicio Réplica 2](<Interconexiones info - Global (Pendiente)/Documentación Técnica - APi´s/Tableros de Aseguradora/Documentación - Estructura y Parámetros de Servicio Replica 2.pdf>)
- [Servicio Réplica 3](<Interconexiones info - Global (Pendiente)/Documentación Técnica - APi´s/Tableros de Aseguradora/Documentación - Estructura y Parámetros de Servicio Replica 3.pdf>)
- [Servicio Réplica 4](<Interconexiones info - Global (Pendiente)/Documentación Técnica - APi´s/Tableros de Aseguradora/Documentación - Estructura y Parámetros de Servicio Replica 4.pdf>)

## Autenticación

La autenticación se basa en OAuth2 con el flujo `client_credentials`.

### Endpoint de token

```http
POST https://fr-qa.gbstageaws.com/am/oauth2/realms/alpha/access_token
```

El correo confirma que SIS11 ya no debe utilizar el endpoint anterior de OpenAM y que las pruebas actuales están configuradas contra `fr-qa.gbstageaws.com`.

Parámetros que deben estar configurados por ambiente:

```text
grant_type=client_credentials
client_id=<CLIENT_ID>
client_secret=<CLIENT_SECRET>
scope=<SCOPE_SI_APLICA>
```

El correo solicita confirmar con Global Bank si el cliente tiene habilitado `client_credentials` y si requiere un scope adicional para consumir `SIS-REP-BAN-RO-V1`. El `client_id`, `client_secret` y el scope definitivo no están incluidos en las fuentes y no deben guardarse en este archivo.

### Uso del token

El token devuelto por el servicio de autenticación debe enviarse como token Bearer en la solicitud de réplica:

```http
Authorization: Bearer <ACCESS_TOKEN>
```

No se deben registrar tokens, secretos ni cuerpos con información sensible en logs, repositorios o documentación compartida.

## Solicitud al servicio de réplica

### Método y headers

```http
POST https://api-bc-dev.gbstageaws.com/v1/replicas/ebanking/replication/rp/execute
Accept-Language: es
Application: sis
Auth-Type: latest
Authorization: Bearer <ACCESS_TOKEN>
Content-Type: application/json
Message-Id: <UUID_UNICO_POR_SOLICITUD>
```

Según la documentación técnica de Global Bank:

- `Authorization` es requerido.
- `Application` es requerido y el ejemplo utiliza `sis`.
- `Message-Id` es requerido y debe permitir rastrear la solicitud de extremo a extremo.
- `Content-Type` es requerido y debe ser `application/json`.
- `Accept-Language` es opcional; se recomienda enviar `es`.
- `ClientIpAddress` es opcional y no debe enviarse salvo que Global Bank lo solicite.
- `Auth-Type: latest` aparece en los ejemplos de los cuatro PDFs. Conviene conservarlo y confirmar su obligatoriedad con Global Bank.

### Estructura mínima del body

```json
{
  "id": "SIS-REP-BAN-TA1-V1",
  "tables": [
    {
      "name": "<NOMBRE_TABLA>",
      "body": [
        {
          "<CAMPO_1>": "<VALOR>",
          "<CAMPO_2>": 0
        }
      ]
    }
  ]
}
```

Reglas importantes:

1. `id` debe ser uno de los cuatro identificadores de réplica autorizados.
2. `tables` debe contener sólo tablas pertenecientes a esa réplica.
3. `name` debe coincidir exactamente con el nombre definido por Global Bank.
4. `body` es una lista de registros; los tipos y campos dependen de cada tabla.
5. Las fechas se documentan en formato ISO 8601.
6. Los campos obligatorios y sus tipos deben validarse contra el PDF de la réplica correspondiente antes de enviar datos reales.
7. `Message-Id` debe ser único por solicitud; se recomienda usar un UUID v4.

### Ejemplo cURL sin credenciales reales

```bash
curl --request POST \
  --url 'https://api-bc-dev.gbstageaws.com/v1/replicas/ebanking/replication/rp/execute' \
  --header 'Accept-Language: es' \
  --header 'Application: sis' \
  --header 'Auth-Type: latest' \
  --header 'Authorization: Bearer <ACCESS_TOKEN>' \
  --header 'Content-Type: application/json' \
  --header 'Message-Id: <UUID_UNICO_POR_SOLICITUD>' \
  --data '{
    "id": "SIS-REP-BAN-TA1-V1",
    "tables": [
      {
        "name": "<NOMBRE_TABLA>",
        "body": []
      }
    ]
  }'
```

## Respuesta

Una respuesta exitosa tiene esta estructura general:

```json
{
  "success": true,
  "response": {
    "dbResponse": [
      {
        "Id": 1,
        "IdExterno": 0,
        "IDtransaccion": "<MESSAGE_ID>",
        "estado": 1,
        "resultado": "Registro actualizado correctamente.",
        "tabla": "<NOMBRE_TABLA>"
      }
    ]
  },
  "message-id": "<ID_GENERADO_POR_GLOBAL_BANK>"
}
```

Valores documentados para `estado`:

- `1`: registro agregado.
- `2`: registro actualizado.
- `3`: registro rechazado.

La integración debe validar tanto `success` como el `estado` de cada registro en `dbResponse`. Un HTTP exitoso no debe considerarse suficiente si algún registro fue rechazado.

## Errores documentados

| Código | Significado | Acción recomendada |
|---|---|---|
| `ERR-02` | Error inesperado durante el procesamiento; el ejemplo lo relaciona con un encabezado erróneo | Revisar headers, `Message-Id`, `Application`, `Auth-Type` y el formato JSON |
| `ERRREP_001` | Configuración de réplica no encontrada | Validar el `id` enviado y solicitar confirmación de la configuración habilitada |
| HTTP `403` | Solicitud bloqueada por el WAF o no autorizada | Revisar allowlist de IP, credenciales, scopes y reglas de Imperva |

## Red, WAF y conectividad

### IP de salida de SIS11 UAT

El correo del 22/12/2026 identifica como IP pública de salida de SIS11 UAT:

```text
4.233.184.57
```

Esa IP debe estar permitida en el WAF de Global Bank para los hosts y rutas requeridos. La habilitación debe confirmarse por separado; el correo reporta que las pruebas fueron bloqueadas por Imperva.

### Resultado de las pruebas reportadas

El 22/12/2026 se reportaron estas solicitudes desde SIS11 UAT hacia QA:

| Hora Panamá | Solicitud | Resultado |
|---|---|---|
| 13:57:09 | `GET /` | HTTP `403`; incidente Imperva `553000350474259016-628409657390074102` |
| 13:57:10 | `POST /am/oauth2/realms/alpha/access_token` | HTTP `403` |
| 13:57:11 | `POST /am/oauth2/realms/alpha/access_token` | HTTP `403` |

El correo indica que las tres solicitudes fueron rechazadas por el WAF, por lo que las credenciales no pudieron validarse en esa prueba.

### Cliente HTTP

SIS11 realiza las peticiones directamente mediante `HttpClient` de .NET. Ruby no forma parte de la integración. En la prueba reportada no se enviaba actualmente el header `User-Agent`; Global Bank debía confirmar si su ausencia estaba relacionada con la clasificación de Imperva como `Hacking Tool` y, si era necesario, indicar el valor requerido.

## Pendientes de coordinación

Estos puntos provienen del correo y deben confirmarse antes de considerar la interconexión lista:

- Confirmar la allowlist de la IP `4.233.184.57` en el WAF para el endpoint de autenticación QA.
- Confirmar la allowlist para `api-bc-dev.gbstageaws.com` y la ruta `/v1/replicas/ebanking/replication/rp/execute`.
- Confirmar el `client_id` y el `client_secret` por un canal seguro.
- Confirmar que el cliente tenga habilitado `client_credentials`.
- Confirmar si se requiere un scope adicional para `SIS-REP-BAN-RO-V1`.
- Confirmar si debe enviarse un `User-Agent` específico.
- Solicitar fecha, hora, URL e identificador de las peticiones que Imperva clasificó como Ruby, para compararlas con los logs de SIS11.
- Solicitar el endpoint y las credenciales de producción; no aparecen en la documentación revisada.

## Checklist de prueba

1. Verificar DNS y conectividad HTTPS desde el servidor real de SIS11 UAT.
2. Confirmar que la IP pública de salida sea `4.233.184.57`.
3. Obtener un token usando el cliente OAuth2 de UAT; no reutilizar secretos de otro ambiente.
4. Generar un `Message-Id` nuevo.
5. Enviar una réplica de prueba con datos controlados y el `id` correcto.
6. Registrar únicamente metadatos no sensibles: timestamp, `Message-Id`, réplica, tabla, HTTP status y resultado por registro.
7. Validar `success`, `dbResponse.estado` y el `message-id` de respuesta.
8. Repetir la prueba con cada réplica autorizada, si aplica.
9. Confirmar con Global Bank la recepción y resultado de la transacción.
10. Documentar cualquier rechazo con el código, mensaje, tabla y `ID_EXTERNO`, sin guardar tokens ni secretos.

## Separación respecto a la API interna de SISOS

La API de Global Bank para Tableros no es el mismo servicio que la API interna de SISOS documentada en [API-CONEXION-SISOS.md](API-CONEXION-SISOS.md). Esta última utiliza su propio endpoint, headers y autenticación para operar entidades de SISOS. No se deben intercambiar tokens, ambientes ni URLs entre ambas integraciones.

## Seguridad

- Mantener tokens, `client_secret` y cualquier API key fuera del repositorio.
- Usar variables de entorno o un gestor de secretos por ambiente.
- No copiar credenciales de QA/DEV a producción.
- No registrar el header `Authorization` en logs.
- Enmascarar identificadores personales y datos de pólizas en evidencias de prueba.
- Rotar inmediatamente cualquier secreto que haya sido compartido por correo, chat o documentación.

