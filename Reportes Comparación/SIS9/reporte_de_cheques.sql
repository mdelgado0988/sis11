USE GlobalSIS_AG01;
GO

DECLARE @FechaInicio date = CONVERT(date,'20251201',112),
        @FechaFin    date = CONVERT(date,'20251231',112);

SELECT solt.numeamessol AS Año_Mes_Solicitud, solt.numesoli AS N_Solicitud,
       solt.casegurado AS Id_Asegurado, solt.xbeneficiario AS Beneficiario,
       solt.cdgotran AS Id_Transaccion, solt.tipo_mov AS Tipo_Movimiento,
       solt.concepto AS Concepto, CONVERT(char(10),solt.fechimpr,103) AS F_Impresion,
       solt.statsoli AS E_Solicitud, solt.mnto_pago AS Monto_Pago,
       solt.mnto_ret AS Monto_Retenido, solt.mnto_imp AS Monto_Impuesto,
       solt.mnto_ded AS Monto_Deducible, solt.mnto_cheque AS Monto_Cheque,
       solt.cnpoliza AS Poliza, solt.numesini AS N_Siniestro,
       solt.ccuentaban AS Id_Cuenta_Banco, solt.numecheq AS Numero_Cheque,
       solt.xcuentabanc_des AS Cuenta_Banco_Descripcion, solt.numecomp AS N_Comprobante,
       CONVERT(char(10),solt.fingreso,112) AS F_Ingreso
FROM SisGlobal_AG01.dbo.dsolicit solt
WHERE solt.statimpr='I'
  AND solt.fechimpr >= @FechaInicio AND solt.fechimpr < DATEADD(day,1,@FechaFin);
GO
