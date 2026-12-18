USE GlobalSIS_AG01;
GO

-- Indicador 78: LISTADO DE FALLECIDOS CV. Se conserva el origen configurado
-- y se filtra por la fecha de ingreso del siniestro para el rango solicitado.
DECLARE @FechaInicio date = CONVERT(date,'20251201',112),
        @FechaFin    date = CONVERT(date,'20251231',112);

SELECT nsini.cproces AS CODIGO, nsini.cdgoramo AS cramo, nsini.Ramo,
       nsini.numepoli AS POLIZA, nsini.numecedu_ase AS COBIS,
       nsini.Asegurado AS CLIENTE, nsini.xacreedor AS ACREEDOR,
       nsini.NSiniestro AS NSINIESTRO, nsini.FSiniestro AS FSINIESTRO,
       nsini.StatSin AS Estado, nsini.Reservado AS RESERVA,
       nsini.Pagado AS [R. PAGO], nsini.DescripcionSiniestro AS [Razon Fallecimiento]
FROM dbo.v_siniestro nsini
WHERE nsini.cdgoramo=20
  AND nsini.fingreso >= @FechaInicio AND nsini.fingreso < DATEADD(day,1,@FechaFin);
GO
