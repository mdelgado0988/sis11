USE GlobalSIS_AG01;
GO

-- reaInformesEXT.aspx / spRea_Bordero.
DECLARE @Ramos nvarchar(max) = N'1,6,20,31,52,71,81,82,83,84,96',
        @Total int = 0;

EXEC dbo.spRea_Bordero
     @fdesde = '20251201', @fhasta = '20251231',
     @cramo = @Ramos, @ctipo = 1,
     @p_export = 1, @p_ini = 0, @p_fin = 10000000,
     @p_total = @Total OUTPUT;
SELECT @Total AS p_total;
GO
