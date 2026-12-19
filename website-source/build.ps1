# ElaraRise website build.
# Edit the files in this folder (site.json, team.json, pages\, static\, photos\), then run:
#   powershell -NoProfile -ExecutionPolicy Bypass -File build.ps1
# The finished site is written to ..\elararise-website (the folder you upload to Azure).
param([string]$Out = (Join-Path (Split-Path $PSScriptRoot -Parent) "elararise-website"))

$ErrorActionPreference = "Stop"
$src = $PSScriptRoot
$enc = New-Object Text.UTF8Encoding $false
function Read-Utf8($p) { [IO.File]::ReadAllText($p, [Text.Encoding]::UTF8) }
function Write-Utf8($p, $t) { [IO.File]::WriteAllText($p, $t, $enc) }
function ConvertTo-Html($t) { if ($null -eq $t) { return "" }; $t.Replace("&", "&amp;").Replace("<", "&lt;").Replace(">", "&gt;") }

$site = (Read-Utf8 (Join-Path $src "site.json")) | ConvertFrom-Json
$team = (Read-Utf8 (Join-Path $src "team.json")) | ConvertFrom-Json
$layout = Read-Utf8 (Join-Path $src "layout.html")
$today = Get-Date
$values = @{ year = $today.Year.ToString(); updated = $today.ToString("d MMMM yyyy", [Globalization.CultureInfo]::InvariantCulture) }
foreach ($p in $site.PSObject.Properties) { $values[$p.Name] = [string]$p.Value }

New-Item -ItemType Directory -Force (Join-Path $Out "images\team") | Out-Null

# 1. Team photos: same square head-and-shoulders crop for everyone.
#    Windows uses GDI+ (System.Drawing). Elsewhere (Linux, macOS) GDI+ is missing,
#    so tools\crop-photo.py does the same crop with Python and Pillow.
$useGdi = $true
try {
  Add-Type -AssemblyName System.Drawing
  $codec = [Drawing.Imaging.ImageCodecInfo]::GetImageEncoders() | Where-Object { $_.MimeType -eq "image/jpeg" }
  $ep = New-Object Drawing.Imaging.EncoderParameters 1
  $ep.Param[0] = New-Object Drawing.Imaging.EncoderParameter ([Drawing.Imaging.Encoder]::Quality), ([long]88)
} catch { $useGdi = $false; "photos  GDI+ not available, using tools/crop-photo.py" }
$python = if (Get-Command python3 -ErrorAction SilentlyContinue) { "python3" } else { "python" }
function New-TeamPhoto($person) {
  if (-not $useGdi) {
    $cropArgs = @((Join-Path $src "tools/crop-photo.py"), (Join-Path $src "photos/$($person.photo)"), (Join-Path $Out "images/team/$($person.photo)"))
    if ($person.face -and $person.face.Count -eq 3) { $cropArgs += $person.face | ForEach-Object { [string]$_ } }
    & $python @cropArgs
    if ($LASTEXITCODE -ne 0) { throw "Photo crop failed for $($person.photo). Install Pillow: pip install pillow" }
    return
  }
  $img = [Drawing.Image]::FromFile((Join-Path $src "photos\$($person.photo)"))
  try {
    if ($person.face -and $person.face.Count -eq 3) { $cx, $ey, $fw = $person.face }
    else { $cx = $img.Width / 2; $ey = $img.Height * 0.38; $fw = [Math]::Min($img.Width, $img.Height) / 2 }
    $c = [Math]::Min([Math]::Min($fw * 2.0, $img.Width), $img.Height)
    $left = [Math]::Max(0, [Math]::Min($cx - $c / 2, $img.Width - $c))
    $top = [Math]::Max(0, [Math]::Min($ey - 0.42 * $c, $img.Height - $c))
    $bmp = New-Object Drawing.Bitmap 600, 600
    $g = [Drawing.Graphics]::FromImage($bmp)
    $g.InterpolationMode = "HighQualityBicubic"; $g.SmoothingMode = "HighQuality"; $g.PixelOffsetMode = "HighQuality"; $g.CompositingQuality = "HighQuality"
    $g.DrawImage($img, (New-Object Drawing.Rectangle 0, 0, 600, 600), (New-Object Drawing.Rectangle ([int]$left), ([int]$top), ([int]$c), ([int]$c)), [Drawing.GraphicsUnit]::Pixel)
    $bmp.Save((Join-Path $Out "images\team\$($person.photo)"), $codec, $ep)
    $g.Dispose(); $bmp.Dispose()
  } finally { $img.Dispose() }
}

# 2. Team section HTML from team.json.
$sb = New-Object Text.StringBuilder
foreach ($group in $team.groups) {
  [void]$sb.AppendLine("<h3 class=""group-title"">$(ConvertTo-Html $group.title)</h3>")
  [void]$sb.AppendLine("        <div class=""team-grid"">")
  foreach ($p in $group.people) {
    New-TeamPhoto $p
    $name = ConvertTo-Html $p.name
    [void]$sb.AppendLine("          <article class=""member reveal"">")
    [void]$sb.AppendLine("            <div class=""member-photo""><img src=""/images/team/$($p.photo)"" alt=""$name"" width=""600"" height=""600"" loading=""lazy"" /></div>")
    [void]$sb.Append("            <div class=""member-body""><h4>$name</h4><p class=""role"">$(ConvertTo-Html $p.role)</p>")
    if ($p.about) { [void]$sb.Append("<p>$(ConvertTo-Html $p.about)</p>") }
    if ($p.qualification) { [void]$sb.Append("<p class=""qual"">$(ConvertTo-Html $p.qualification)</p>") }
    [void]$sb.AppendLine("</div>")
    [void]$sb.AppendLine("          </article>")
  }
  [void]$sb.AppendLine("        </div>")
  [void]$sb.Append("        ")
}
$values["team"] = $sb.ToString().TrimEnd()

# 3. Pages: pages\name.html = "title:", "description:", ---, extra head, ---, <main>.
function Set-Values($text) {
  [regex]::Replace($text, '\{\{(\w+)\}\}', { param($m) $k = $m.Groups[1].Value; if ($values.ContainsKey($k)) { $values[$k] } else { $m.Value } })
}
$problems = @()
$urls = @()
foreach ($f in Get-ChildItem (Join-Path $src "pages") -Filter *.html) {
  $parts = (Read-Utf8 $f.FullName) -split '(?m)^---\s*$', 3
  if ($parts.Count -ne 3) { $problems += "$($f.Name): needs two --- lines"; continue }
  $meta = @{}
  foreach ($line in ($parts[0] -split "`n")) { if ($line -match '^\s*(\w+):\s*(.*?)\s*$') { $meta[$Matches[1]] = $Matches[2] } }
  $page = $layout.Replace("{{title}}", $meta["title"]).Replace("{{description}}", $meta["description"]).Replace("{{head}}", $parts[1].Trim()).Replace("{{main}}", $parts[2].Trim())
  $page = Set-Values $page
  foreach ($m in [regex]::Matches($page, '\{\{\w+\}\}')) { $problems += "$($f.Name): unknown $($m.Value)" }
  Write-Utf8 (Join-Path $Out $f.Name) $page
  if ($f.BaseName -ne "404" -and $meta["sitemap"] -ne "no") {
    $path = if ($f.BaseName -eq "index") { "/" } else { "/$($f.BaseName)" }
    $urls += "  <url><loc>$($site.siteUrl)$path</loc><lastmod>$($f.LastWriteTime.ToString('yyyy-MM-dd'))</lastmod></url>"
  }
  "page   $($f.Name)"
}

# 4. Static files and sitemap.
Copy-Item (Join-Path $src "static\*") $Out -Recurse -Force
Write-Utf8 (Join-Path $Out "sitemap.xml") ("<?xml version=""1.0"" encoding=""UTF-8""?>`n<urlset xmlns=""http://www.sitemaps.org/schemas/sitemap/0.9"">`n" + ($urls -join "`n") + "`n</urlset>`n")

# 5. Payments API (site.json "paymentsApi"): let the browser call it, and nothing else.
#    Empty = online payment is closed and /pay shows "opens soon".
$api = [string]$site.paymentsApi
if ($api) {
  $u = $null
  if (-not [Uri]::TryCreate($api, [UriKind]::Absolute, [ref]$u)) { $problems += "site.json: paymentsApi is not a full address" }
  elseif (-not ($u.Scheme -eq "https" -or ($u.Scheme -eq "http" -and $u.Host -in @("localhost", "127.0.0.1")))) {
    $problems += "site.json: paymentsApi must start with https:// (http is allowed only for localhost testing)"
  } else {
    $origin = $u.GetLeftPart([UriPartial]::Authority)
    $cfgOut = Join-Path $Out "staticwebapp.config.json"
    $cfgText = Read-Utf8 $cfgOut
    if (-not $cfgText.Contains("connect-src 'self';")) { $problems += "staticwebapp.config.json: expected connect-src 'self'; in the Content-Security-Policy" }
    else {
      Write-Utf8 $cfgOut $cfgText.Replace("connect-src 'self';", "connect-src 'self' $origin;")
      "payments API allowed: $origin"
      if ($u.Scheme -eq "http") { "WARNING: paymentsApi is http (local testing only). Do not upload this build." }
    }
  }
} else { "payments API not set: /pay shows 'Online payment opens soon'" }

""
"Built version $($site.version) ($($values.updated)) into $Out"
if ($problems.Count) { "PROBLEMS:"; $problems; exit 1 }
