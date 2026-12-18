USE GlobalSIS_AG01;
GO

-- Indicador 61: COBROS DE PRIMAS DE SEGUROS.
DECLARE @FechaInicio date = CONVERT(date,'20251201',112),
        @FechaFin    date = CONVERT(date,'20251231',112);

SELECT (SELECT UPPER(RTRIM(m.xdescripcion_l)) FROM dbo.maramos m WHERE m.cramo=pg.cramo) AS Ramo,
       pg.cnpoliza AS Póliza, RTRIM(cj.nlote) AS Asiento, cj.mcaja AS [Prima Cobrada],
       RTRIM(cj.fanomescont) AS AñoMes, cj.fcontab AS [F. Contable], cj.fingreso AS [F. Ingreso],
       ISNULL((SELECT RTRIM(ma.xcliente) FROM dbo.maentes ma
               WHERE ma.cci_rif IN (SELECT ads.ccorredorSeg FROM dbo.adpoliza ads
                                    WHERE ads.cproces IN (SELECT ar.cproces FROM dbo.adrecibos ar WHERE ar.crecibo=pg.crecibo)
                                      AND ads.cnpoliza IN (SELECT ar.cnpoliza FROM dbo.adrecibos ar WHERE ar.crecibo=pg.crecibo))), 'No tiene') AS [Corredor de Seguros]
FROM dbo.cbmovcaj_e cj
LEFT JOIN dbo.MAUTOCAJA_NET mau ON cj.ctransaccion=mau.NASIPRE
INNER JOIN dbo.cbrecpagos pg ON pg.cpago=cj.cpago AND pg.cestcta=cj.cestcta
    AND pg.csucur_caja=cj.csucur_caja AND pg.ccajero=cj.ccajero
WHERE cj.nlote>0
  AND cj.fingreso >= @FechaInicio AND cj.fingreso < DATEADD(day,1,@FechaFin)
GROUP BY pg.cramo,pg.cnpoliza,cj.nlote,cj.mcaja,cj.fanomescont,cj.fcontab,cj.fingreso,pg.crecibo;
GO
