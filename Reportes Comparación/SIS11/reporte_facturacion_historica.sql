/* FACTURACIONHISTORICAV2 | diciembre 2025 */
SET NOCOUNT ON;

DECLARE @fecha_Start nvarchar(4000) = N'2025-12-01';
DECLARE @fecha_End nvarchar(4000) = N'2025-12-31';
DECLARE @ramo nvarchar(4000) = NULL;
DECLARE @producto nvarchar(4000) = NULL;
DECLARE @poliza nvarchar(4000) = NULL;

DECLARE @Configuracion nvarchar(max), @Sql nvarchar(max);
SELECT TOP (1) @Configuracion = [data]
FROM dbo.[Table]
WHERE [name] = N'cfgReportesUsuarioConfig'
ORDER BY id;

SELECT @Sql = cfg.consulta
FROM OPENJSON(@Configuracion)
WITH (codigo nvarchar(200) '$[0]', consulta nvarchar(max) '$[5]') AS cfg
WHERE cfg.codigo = N'FACTURACIONHISTORICAV2';

IF @Sql IS NULL THROW 50000, 'No existe el reporte en cfgReportesUsuarioConfig.', 1;

EXEC sys.sp_executesql @Sql,
    N'@fecha_Start nvarchar(4000), @fecha_End nvarchar(4000), @ramo nvarchar(4000), @producto nvarchar(4000), @poliza nvarchar(4000)',
    @fecha_Start=@fecha_Start, @fecha_End=@fecha_End, @ramo=@ramo, @producto=@producto, @poliza=@poliza;
