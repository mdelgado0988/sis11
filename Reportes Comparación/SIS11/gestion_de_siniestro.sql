/* GESTION_DE_SINIESTRO | período/corte configurado para diciembre de 2025 */
SET NOCOUNT ON;

DECLARE @estado int = 1;
DECLARE @fechaDesde nvarchar(4000) = N'2025-12-01';
DECLARE @fechaHasta nvarchar(4000) = N'2025-12-31';
DECLARE @Configuracion nvarchar(max), @Sql nvarchar(max);
SELECT TOP (1) @Configuracion = [data] FROM dbo.[Table]
WHERE [name] = N'cfgReportesUsuarioConfig' ORDER BY id;

SELECT @Sql = cfg.consulta FROM OPENJSON(@Configuracion)
WITH (codigo nvarchar(200) '$[0]', consulta nvarchar(max) '$[5]') AS cfg
WHERE cfg.codigo = N'GESTION_DE_SINIESTRO';

IF @Sql IS NULL THROW 50000, 'No existe el reporte en cfgReportesUsuarioConfig.', 1;

EXEC sys.sp_executesql @Sql,
    N'@estado int, @fechaDesde nvarchar(4000), @fechaHasta nvarchar(4000)',
    @estado=@estado,
    @fechaDesde=@fechaDesde,
    @fechaHasta=@fechaHasta;

