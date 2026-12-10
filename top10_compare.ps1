Add-Type -AssemblyName System.IO.Compression.FileSystem

function Get-ColIndex([string]$ref) {
  $letters = ($ref -replace '\d','').ToUpperInvariant(); $n=0
  foreach ($ch in $letters.ToCharArray()) { $n = $n*26 + ([int][char]$ch - 64) }
  return $n-1
}
function Read-ZipText($zip, $name) {
  $entry=$zip.GetEntry($name); if (-not $entry) { return $null }
  $sr=[IO.StreamReader]::new($entry.Open()); try { return $sr.ReadToEnd() } finally { $sr.Dispose() }
}
function Read-XlsxRows($path) {
  $zip=[IO.Compression.ZipFile]::OpenRead($path)
  try {
    $ss=@(); $sst=Read-ZipText $zip 'xl/sharedStrings.xml'
    $ss=[Collections.ArrayList]::new(); if ($sst) { $sx=[xml]$sst; foreach($si in $sx.GetElementsByTagName('si')){ $parts=$si.GetElementsByTagName('t'); [void]$ss.Add((($parts | ForEach-Object {$_.InnerText}) -join '')) } }
    $wb=[xml](Read-ZipText $zip 'xl/workbook.xml'); $sheet=$wb.GetElementsByTagName('sheet')[0]
    $rid=(($sheet.Attributes | Where-Object LocalName -eq 'id').Value)
    $rels=[xml](Read-ZipText $zip 'xl/_rels/workbook.xml.rels'); $rel=$rels.GetElementsByTagName('Relationship') | Where-Object Id -eq $rid
    $target=$rel.Target; if ($target -notmatch '^xl/') { $target='xl/'+$target }
    $ws=[xml](Read-ZipText $zip $target); $rows=[Collections.ArrayList]::new(); $sheetData=$ws.GetElementsByTagName('sheetData')[0]
    foreach($row in $sheetData.GetElementsByTagName('row')) { $arr=@(); foreach($c in $row.GetElementsByTagName('c')) {
        $i=Get-ColIndex $c.r; while($arr.Count -le $i){$arr += ''}; $v=''
        if($c.t -eq 's'){ $v=$ss[[int]$c.v] } elseif($c.t -eq 'inlineStr'){ $v=(($c.GetElementsByTagName('t') | ForEach-Object {$_.InnerText}) -join '') } elseif($c.v -ne $null){$v=[string]$c.v}
        $arr[$i]=$v
      }; [void]$rows.Add($arr) }
    return $rows
  } finally { $zip.Dispose() }
}
function Txt($v){ if($null -eq $v){return ''}; return ([string]$v).Trim() }
function Num($v){ $s=Txt $v; if(!$s){return $null}; $d=0.0; if([double]::TryParse($s,[Globalization.NumberStyles]::Any,[Globalization.CultureInfo]::InvariantCulture,[ref]$d)){return $d}; if([double]::TryParse($s,[Globalization.NumberStyles]::Any,[Globalization.CultureInfo]::CurrentCulture,[ref]$d)){return $d}; return $null }
function DateKey($v){ $s=Txt $v; if(!$s){return [datetime]::MinValue}; $d=[datetime]::MinValue; if([datetime]::TryParse($s,[Globalization.CultureInfo]::InvariantCulture,[Globalization.DateTimeStyles]::None,[ref]$d)){return $d}; if([datetime]::TryParse($s,[Globalization.CultureInfo]::GetCultureInfo('es-NI'),[Globalization.DateTimeStyles]::None,[ref]$d)){return $d}; $x=Num $s; if($x -ne $null){return [datetime]'1899-12-30' + [timespan]::FromDays($x)}; return [datetime]::MinValue }
function Norm($v,$zeroBlank=$false){ $s=(Txt $v).Normalize([Text.NormalizationForm]::FormD) -replace '\p{Mn}',''; $s=$s.ToUpperInvariant(); if($zeroBlank -and @('','0','NAN','NONE') -contains $s){return ''}; return $s }
function SameNum($a,$b){ if($null -eq $a -and $null -eq $b){return $true}; if($null -eq $a -or $null -eq $b){return $false}; return ([math]::Abs($a-$b) -lt 0.005) }

$xlsxRows=Read-XlsxRows 'C:\Proyectos\Global\MorosidadSis11_work.xlsx'
$csvRows=Import-Csv 'C:\Proyectos\Global\MorosidadSis9_export_tmp.csv' -Header (0..32 | ForEach-Object {"c$_"}) | Select-Object -Skip 2
function Make11($r){ return [pscustomobject]@{ code=Txt $r[2]; emision=DateKey $r[6]; desde=DateKey $r[7]; hasta=DateKey $r[8]; plan=Txt $r[5]; cuotas=Num $r[16]; forma=Txt $r[17]; prestamo=Txt $r[19]; facturado=Num $r[21]; pagado=Num $r[22]; pendiente=Num $r[24]; corriente=Num $r[25]; m30=Num $r[26]; m60=Num $r[27]; m90=Num $r[28]; m120=Num $r[29]; porvencer=Num $r[30]; vencido=Num $r[31]; estatus=Txt $r[35] } }
function Make9($r){ return [pscustomobject]@{ code=Txt $r.c0; emision=DateKey $r.c4; desde=DateKey $r.c8; hasta=DateKey $r.c9; plan=Txt $r.c12; cuotas=Num $r.c10; forma=Txt $r.c18; prestamo=Txt $r.c19; facturado=Num $r.c21; pagado=Num $r.c22; pendiente=Num $r.c23; corriente=Num $r.c24; m30=Num $r.c25; m60=Num $r.c26; m90=Num $r.c27; m120=Num $r.c28; porvencer=Num $r.c29; vencido=Num $r.c30; estatus=Txt $r.c6 } }
function Latest($items){ return $items | Sort-Object desde,emision | Select-Object -Last 1 }
$a=@{}; foreach($r in $xlsxRows | Select-Object -Skip 6){$o=Make11 $r; if($o.code){if(!$a.ContainsKey($o.code)){$a[$o.code]=@()} ; $a[$o.code]+=$o}}
$b=@{}; foreach($r in $csvRows){$o=Make9 $r; if($o.code){if(!$b.ContainsKey($o.code)){$b[$o.code]=@()} ; $b[$o.code]+=$o}}
Write-Output "COUNTS A=$($a.Count) B=$($b.Count)"
$fields=@('emision','desde','hasta','plan','cuotas','forma','prestamo','facturado','pagado','pendiente','corriente','m30','m60','m90','m120','porvencer','vencido','estatus')
$out=@()
foreach($code in ($a.Keys | Where-Object {$b.ContainsKey($_)})){
  $x=Latest $a[$code]; $y=Latest $b[$code]; $diff=[ordered]@{}
  foreach($f in $fields){$av=$x.$f;$bv=$y.$f; $same= if($f -in @('cuotas','facturado','pagado','pendiente','corriente','m30','m60','m90','m120','porvencer','vencido')){SameNum $av $bv} elseif($f -in @('emision','desde','hasta')){ $av -eq $bv } elseif($f -eq 'prestamo') { (Norm $av $true) -eq (Norm $bv $true) } else { (Norm $av) -eq (Norm $bv) }; if(!$same){$diff[$f]=[ordered]@{sis9=$bv;sis11=$av}} }
  if($diff.Count){$out += [pscustomobject]@{code=$code; recent=$x.desde.ToString('yyyy-MM-dd'); differences=$diff}}
}
$top=$out | Sort-Object recent -Descending | Select-Object -First 10
$top | ConvertTo-Json -Depth 6
