# Conexión local BD

## Base de datos

Configuración validada para la conexión local a SIS11:

| Parámetro | Variable de entorno | Valor |
|---|---|---|
| Servidor | `SIS11_DB_SERVER` | `DESKTOP-KALTDS0\\MADSQLSERVER` |
| Puerto | `SIS11_DB_PORT` | `1433` |
| Base de datos | `SIS11_DB_NAME` | `SIS11` |
| Usuario | `SIS11_DB_USER` | `sa` |
| Contraseña | `SIS11_DB_PASSWORD` | Definida en `.env.local` |

Los valores reales se guardan en `.env.local`, que está excluido de Git. No copiar la contraseña a documentación, scripts versionados o logs.

## Cadena de conexión

```text
Server=${SIS11_DB_SERVER},${SIS11_DB_PORT};Database=${SIS11_DB_NAME};User Id=${SIS11_DB_USER};Password=${SIS11_DB_PASSWORD};TrustServerCertificate=True;
```

## Prueba con `sqlcmd`

En PowerShell, cargar las variables del archivo `.env.local` y ejecutar una consulta de solo lectura:

```powershell
$env:SIS11_DB_SERVER = 'DESKTOP-KALTDS0\\MADSQLSERVER'
$env:SIS11_DB_PORT = '1433'
$env:SIS11_DB_NAME = 'SIS11'
$env:SIS11_DB_USER = 'sa'
$env:SIS11_DB_PASSWORD = '<contraseña-local>'

sqlcmd -S "$env:SIS11_DB_SERVER,$env:SIS11_DB_PORT" `
  -U $env:SIS11_DB_USER `
  -P $env:SIS11_DB_PASSWORD `
  -d $env:SIS11_DB_NAME `
  -Q "SELECT DB_NAME() AS database_name, SUSER_SNAME() AS login_name;"
```

## Verificación realizada

La conexión fue probada con `sqlcmd` y autenticación SQL. La consulta se ejecutó contra `SIS11` y se inspeccionó la estructura real de `dbo.LifePolicy` mediante las vistas de sistema de SQL Server.

## Seguridad

- `.env.local` está ignorado por Git y contiene credenciales sensibles.
- El usuario `sa` debe utilizarse solo para administración o diagnóstico controlado.
- Se recomienda rotar la contraseña y preferir un usuario con permisos mínimos para las aplicaciones.
