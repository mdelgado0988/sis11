/* REPORTEMOROSIDADV2 | período/corte configurado para diciembre de 2025 */
SET NOCOUNT ON;

-- @ramo es obligatorio en la configuración; se deja NULL para no inventar un filtro.
DECLARE @Fecha datetime = '2025-12-31';
DECLARE @ramo nvarchar(4000) = NULL;
DECLARE @producto nvarchar(4000) = NULL;
DECLARE @poliza nvarchar(4000) = NULL;
DECLARE @contratante nvarchar(4000) = NULL;
DECLARE @Configuracion nvarchar(max), @Sql nvarchar(max);
SELECT TOP (1) @Configuracion = [data] FROM dbo.[Table]
WHERE [name] = N'cfgReportesUsuarioConfig' ORDER BY id;

SELECT @Sql = cfg.consulta FROM OPENJSON(@Configuracion)
WITH (codigo nvarchar(200) '$[0]', consulta nvarchar(max) '$[5]') AS cfg
WHERE cfg.codigo = N'REPORTEMOROSIDADV2';

IF @Sql IS NULL THROW 50000, 'No existe el reporte en cfgReportesUsuarioConfig.', 1;

EXEC sys.sp_executesql @Sql,
    N'@Fecha datetime, @ramo nvarchar(4000), @producto nvarchar(4000), @poliza nvarchar(4000), @contratante nvarchar(4000)',
    @Fecha=@Fecha,
    @ramo=@ramo,
    @producto=@producto,
    @poliza=@poliza,
    @contratante=@contratante;

