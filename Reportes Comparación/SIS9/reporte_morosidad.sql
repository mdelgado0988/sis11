USE GlobalSIS_AG01;
GO

-- Indicador configurado como MOROSIDAD GENERAL (MOROSIDAD GENERAL V2 en la
-- solicitud). La configuración trae WHERE 1=1; el corte se aplica a fingreso.
DECLARE @FechaInicio date = CONVERT(date,'20251201',112),
        @FechaFin    date = CONVERT(date,'20251231',112);

SELECT RTRIM(v.crecibo) AS Recibo, v.cnpoliza AS Póliza, v.NoRefBanco AS Ref_Banco,
       RTRIM(r.xdescripcion_l) AS Ramo, v.xplan AS Plan,
       v.fingreso AS [F. Ingreso], v.fdesde AS Desde, v.fhasta AS Hasta,
       RTRIM(v.ctenedor) AS [Cod. Tenedor], e.ccirif_fox AS Cobis, e.xcliente AS Cliente,
       v.qcuotas AS Cuotas, v.cforcob AS [Forma cobro], v.ifrecuencia AS Frecuencia,
       v.mmontorec AS Facturado, v.mpagado AS Pagado, v.mpendiente AS Pendiente,
       v.mcorriente AS Corriente, v.m30a60 AS [30-60], v.m60a90 AS [60-90],
       v.m90a120 AS [90-120], v.mmas120 AS [+120], v.mporvencer AS [Por vencer],
       v.mvencido AS Vencido, v.cramo AS [Codigo Ramo], v.istatpol AS Estatus,
       v.itiporec AS [Tipo Operacion]
FROM dbo.v_adrec_saldos v
INNER JOIN dbo.maramos r ON v.cramo=r.cramo
INNER JOIN dbo.maentes e ON v.ctenedor=e.cci_rif
WHERE v.fingreso >= @FechaInicio
  AND v.fingreso < DATEADD(day,1,@FechaFin);
GO
