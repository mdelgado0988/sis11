/* LISTADO_DE_CLIENTES | período/corte configurado para diciembre de 2025 */
SET NOCOUNT ON;

DECLARE @FechaInicio datetime = '2025-12-31';
DECLARE @FechaFinal datetime = NULL;
DECLARE @Ramos nvarchar(4000) = N'0';
DECLARE @Sucursal nvarchar(4000) = N'0';
DECLARE @Configuracion nvarchar(max), @Sql nvarchar(max);
SELECT TOP (1) @Configuracion = [data] FROM dbo.[Table]
WHERE [name] = N'cfgReportesUsuarioConfig' ORDER BY id;

SELECT @Sql = cfg.consulta FROM OPENJSON(@Configuracion)
WITH (codigo nvarchar(200) '$[0]', consulta nvarchar(max) '$[5]') AS cfg
WHERE cfg.codigo = N'LISTADO_DE_CLIENTES';

IF @Sql IS NULL THROW 50000, 'No existe el reporte en cfgReportesUsuarioConfig.', 1;

EXEC sys.sp_executesql @Sql,
    N'@FechaInicio datetime, @FechaFinal datetime, @Ramos nvarchar(4000), @Sucursal nvarchar(4000)',
    @FechaInicio=@FechaInicio,
    @FechaFinal=@FechaFinal,
    @Ramos=@Ramos,
    @Sucursal=@Sucursal;

