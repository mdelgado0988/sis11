/* POLIZASCONCORREDORESSEGUROS | período/corte configurado para diciembre de 2025 */
SET NOCOUNT ON;


DECLARE @Configuracion nvarchar(max), @Sql nvarchar(max);
SELECT TOP (1) @Configuracion = [data] FROM dbo.[Table]
WHERE [name] = N'cfgReportesUsuarioConfig' ORDER BY id;

SELECT @Sql = cfg.consulta FROM OPENJSON(@Configuracion)
WITH (codigo nvarchar(200) '$[0]', consulta nvarchar(max) '$[5]') AS cfg
WHERE cfg.codigo = N'POLIZASCONCORREDORESSEGUROS';

IF @Sql IS NULL THROW 50000, 'No existe el reporte en cfgReportesUsuarioConfig.', 1;

EXEC sys.sp_executesql @Sql;

