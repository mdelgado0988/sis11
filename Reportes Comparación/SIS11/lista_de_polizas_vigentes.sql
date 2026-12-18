/* POLIZASVIGENTES | período/corte configurado para diciembre de 2025 */
SET NOCOUNT ON;

-- @ramo es obligatorio en la configuración; se deja NULL para no inventar un filtro.
DECLARE @fecha datetime = '2025-12-31';
DECLARE @fechaFinal datetime = NULL;
DECLARE @ramo nvarchar(4000) = NULL;
DECLARE @sucursal nvarchar(4000) = N'0';
DECLARE @corredor nvarchar(4000) = N'0';
DECLARE @estadoFianza nvarchar(4000) = N'A';
DECLARE @Configuracion nvarchar(max), @Sql nvarchar(max);
SELECT TOP (1) @Configuracion = [data] FROM dbo.[Table]
WHERE [name] = N'cfgReportesUsuarioConfig' ORDER BY id;

SELECT @Sql = cfg.consulta FROM OPENJSON(@Configuracion)
WITH (codigo nvarchar(200) '$[0]', consulta nvarchar(max) '$[5]') AS cfg
WHERE cfg.codigo = N'POLIZASVIGENTES';

IF @Sql IS NULL THROW 50000, 'No existe el reporte en cfgReportesUsuarioConfig.', 1;

EXEC sys.sp_executesql @Sql,
    N'@fecha datetime, @fechaFinal datetime, @ramo nvarchar(4000), @sucursal nvarchar(4000), @corredor nvarchar(4000), @estadoFianza nvarchar(4000)',
    @fecha=@fecha,
    @fechaFinal=@fechaFinal,
    @ramo=@ramo,
    @sucursal=@sucursal,
    @corredor=@corredor,
    @estadoFianza=@estadoFianza;

