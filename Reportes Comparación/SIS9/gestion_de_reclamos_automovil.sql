USE GlobalSIS_AG01;
GO

-- Indicador 49: RECLAMOS EN AUTOMÓVIL.
DECLARE @FechaInicio date = CONVERT(date,'20251201',112),
        @FechaFin    date = CONVERT(date,'20251231',112);

SELECT s.NSiniestro AS [Numero de siniestro], s.numepoli AS [Numero de poliza],
       s.xPlan AS [Nplan], s.fdesde AS [Fecha de apertura del siniestro],
       s.FSiniestro AS [Fecha del accidente],
       (SELECT xdescripcion_l FROM dbo.macodigos m WHERE m.xsinonimo='StatSin' AND s.StatSin=m.ccodigo) AS [Estado del siniestro],
       s.xCoberAfec AS [Coberturas afectadas], s.Reservado AS [Monto de la reserva],
       s.Pagado AS [Monto de pago], s.Asegurado AS [Nombre del asegurado],
       s.DescripcionSiniestro AS [Descripción del accidente],
       (SELECT e.xcliente FROM dbo.maentes e WHERE e.cci_rif=s.ajustador) AS [Nombre del ajustador],
       CAST(CASE WHEN s.Culpabilidad=1 THEN 'si' ELSE 'no' END AS nchar(2)) AS Culpable,
       s.Observaciones AS [Observaciones adicionales]
FROM dbo.v_siniestro s
WHERE s.cdgoramo=6
  AND s.FSiniestro >= @FechaInicio AND s.FSiniestro < DATEADD(day,1,@FechaFin);
GO
