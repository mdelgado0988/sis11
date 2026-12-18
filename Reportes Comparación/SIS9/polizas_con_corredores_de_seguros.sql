USE GlobalSIS_AG01;
GO

-- Consulta configurada para el indicador POLIZAS CON CORREDORES.
-- La configuración original no define filtro de fecha; se aplica el corte
-- sobre la fecha de ingreso de la póliza para satisfacer el rango solicitado.
DECLARE @FechaInicio date = CONVERT(date,'20251201',112),
        @FechaFin    date = CONVERT(date,'20251231',112);

SELECT ad.cproces,
       ad.fmespol AS Mes,
       ad.fanopol AS Año,
       re.crecibo,
       ad.cnpoliza AS Póliza,
       ad.cramo,
       (SELECT RTRIM(mr.xdescripcion_l) FROM dbo.maramos mr WHERE mr.cramo=ad.cramo) AS Ramo,
       ad.casegurado,
       (SELECT RTRIM(mae.xcliente) FROM dbo.maentes mae WHERE mae.cci_rif=ad.casegurado) AS Aseguradora,
       ad.ccorredorSeg,
       (SELECT RTRIM(mae.xcliente) FROM dbo.maentes mae WHERE mae.cci_rif=ad.ccorredorSeg) AS Corredor,
       CASE WHEN ad.istatpol='C' THEN 'Cancelada' ELSE
            (SELECT CASE WHEN r1.itiporec IN ('P','N') THEN 'Nueva'
                        WHEN r1.itiporec='R' THEN 'Renovación' ELSE '' END
             FROM dbo.adrecibos r1 WHERE r1.crecibo=re.crecibo) END AS TipoEmision,
       (SELECT xdescripcion_l FROM dbo.macodigos m1
        INNER JOIN dbo.adrecibos r1 ON r1.cforcob=m1.ccodigo
        WHERE r1.crecibo=re.crecibo AND m1.xsinonimo='recursopago') AS FormaPago,
       (SELECT ISNULL(MAX(ccuota),0) FROM dbo.adrecfpago q WHERE q.crecibo=re.crecibo) AS NumeroCuotas,
       (SELECT xdescripcion_l FROM dbo.macodigos m1
        INNER JOIN dbo.adrecibos r1 ON r1.ifrecuencia=m1.ccodigo
        WHERE r1.crecibo=re.crecibo AND m1.xsinonimo='ifrecuencia') AS FrecuenciaPago,
       re.mprima, re.mpagado, re.mpendiente
FROM dbo.adpoliza ad
INNER JOIN dbo.adrecibos re ON ad.cproces=re.cproces
    AND re.fmespol=ad.fmespol AND re.fanopol=ad.fanopol
WHERE ad.ccorredorSeg>0
  AND re.itiporec IN ('N','P','R')
  AND ad.fingreso >= @FechaInicio
  AND ad.fingreso < DATEADD(day,1,@FechaFin)
ORDER BY ad.fanopol DESC, ad.fmespol DESC;
GO
