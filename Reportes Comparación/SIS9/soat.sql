USE SisGlobal_AG01;
GO

-- Indicador SOAT (Proc_AutoPolVig). La consulta no recibe fechas; el corte
-- solicitado se deja documentado y el SP devuelve su universo vigente.
-- Fecha de corte: 31/12/2025.
DECLARE @FechaCorte date = CONVERT(date,'20251231',112);

EXEC dbo.Proc_AutoPolVig
     @p_ini = 0,
     @p_fin = 10000000,
     @p_export = 1;
GO
