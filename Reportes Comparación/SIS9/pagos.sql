USE GlobalSIS_AG01;
GO

-- Indicador 21: PAGOS.
DECLARE @FechaInicio date = CONVERT(date,'20251201',112),
        @FechaFin    date = CONVERT(date,'20251231',112);

SELECT 'PAGO' AS Tipo, pg.NSiniestro AS Siniestro, pg.Solicitud,
       pg.Pago, dsol.mnto_cheque AS [Monto del cheque],
       (SELECT RTRIM(m.xdescripcion_l) FROM dbo.macoberturas m
        WHERE m.cramo=ms.cdgoramo AND m.ccobertura=pg.Serie) AS Cobertura,
       CONVERT(char(10),pg.fingreso,103) AS Fingreso,
       RTRIM(ms.numepoli) AS Poliza
FROM dbo.MSiniestros ms
INNER JOIN SisGlobal_AG01.dbo.DPagosSin pg ON pg.NSiniestro=ms.NSiniestro
INNER JOIN SisGlobal_AG01.dbo.dsolicit dsol ON dsol.numesoli=pg.Solicitud
WHERE pg.solicitud<>0 AND pg.ESTATUS='V' AND dsol.statsoli<>'B'
  AND dsol.numesoli NOT IN (SELECT nuevonro FROM SisGlobal_AG01.dbo.usolicit)
  AND dsol.fingreso >= @FechaInicio AND dsol.fingreso < DATEADD(day,1,@FechaFin);
GO
