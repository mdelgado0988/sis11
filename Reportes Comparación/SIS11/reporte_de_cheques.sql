/* REPORTE_DE_CHEQUES | período/corte configurado para diciembre de 2025 */
SET NOCOUNT ON;

DECLARE @numeroCheque nvarchar(4000) = NULL;
DECLARE @fechaImpresion_Start datetime = '2025-12-01';
DECLARE @fechaImpresion_End datetime = '2025-12-31';
DECLARE @anioMes nvarchar(4000) = N'0';
DECLARE @Configuracion nvarchar(max), @Sql nvarchar(max);
SELECT TOP (1) @Configuracion = [data] FROM dbo.[Table]
WHERE [name] = N'cfgReportesUsuarioConfig' ORDER BY id;

SELECT @Sql = cfg.consulta FROM OPENJSON(@Configuracion)
WITH (codigo nvarchar(200) '$[0]', consulta nvarchar(max) '$[5]') AS cfg
WHERE cfg.codigo = N'REPORTE_DE_CHEQUES';

IF @Sql IS NULL THROW 50000, 'No existe el reporte en cfgReportesUsuarioConfig.', 1;

EXEC sys.sp_executesql @Sql,
    N'@numeroCheque nvarchar(4000), @fechaImpresion_Start datetime, @fechaImpresion_End datetime, @anioMes nvarchar(4000)',
    @numeroCheque=@numeroCheque,
    @fechaImpresion_Start=@fechaImpresion_Start,
    @fechaImpresion_End=@fechaImpresion_End,
    @anioMes=@anioMes;

