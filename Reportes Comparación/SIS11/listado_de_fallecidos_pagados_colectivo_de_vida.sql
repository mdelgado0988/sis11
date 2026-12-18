/* LISTADOFALLECIDOSPAGADOSCOLECTIVOVIDA | período/corte configurado para diciembre de 2025 */
SET NOCOUNT ON;

DECLARE @fechaDesde datetime = '2025-12-01';
DECLARE @fechaHasta datetime = '2025-12-31';
DECLARE @ramo nvarchar(4000) = N'20';
DECLARE @poliza nvarchar(4000) = NULL;
DECLARE @Configuracion nvarchar(max), @Sql nvarchar(max);
SELECT TOP (1) @Configuracion = [data] FROM dbo.[Table]
WHERE [name] = N'cfgReportesUsuarioConfig' ORDER BY id;

SELECT @Sql = cfg.consulta FROM OPENJSON(@Configuracion)
WITH (codigo nvarchar(200) '$[0]', consulta nvarchar(max) '$[5]') AS cfg
WHERE cfg.codigo = N'LISTADOFALLECIDOSPAGADOSCOLECTIVOVIDA';

IF @Sql IS NULL THROW 50000, 'No existe el reporte en cfgReportesUsuarioConfig.', 1;

EXEC sys.sp_executesql @Sql,
    N'@fechaDesde datetime, @fechaHasta datetime, @ramo nvarchar(4000), @poliza nvarchar(4000)',
    @fechaDesde=@fechaDesde,
    @fechaHasta=@fechaHasta,
    @ramo=@ramo,
    @poliza=@poliza;

