USE SisGlobal_AG01;
GO

-- Origen: conta/reportes.aspx.vb, Reportes.Reporte='BalanceCordobas'.
-- sqlini configurado en BD: SELECT * FROM dbo.vw_balcompro.
-- La vista no recibe parámetros de fecha; corte contable solicitado: 31/12/2025.
DECLARE @FechaCorte date = CONVERT(date,'20251231',112);

SELECT *
FROM dbo.vw_balcompro;
GO
