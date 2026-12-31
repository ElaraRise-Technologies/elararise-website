# Checks a finished site folder before it goes live. Run by build.ps1, and by GitHub before publishing.
#   pwsh -NoProfile -File check.ps1 -Site ../elararise-website
param([string]$Site = (Join-Path (Split-Path $PSScriptRoot -Parent) "elararise-website"))

$ErrorActionPreference = "Stop"
$root = [IO.Path]::GetFullPath($Site)
$siteUrl = "https://elararise.in"
$allowedHosts = @("fonts.googleapis.com", "fonts.gstatic.com")   # the only other websites a page may load files from
$problems = New-Object Collections.Generic.List[string]
$i = [Text.RegularExpressions.RegexOptions]"IgnoreCase, Singleline"
function Read-Utf8($p) { [IO.File]::ReadAllText($p, [Text.Encoding]::UTF8) }
function Test-File($rel) { [IO.File]::Exists((Join-Path $root $rel)) }

$pages = @{}
foreach ($f in Get-ChildItem $root -Filter *.html) { $pages[$f.Name] = Read-Utf8 $f.FullName }
if (-not $pages.Count) { "PROBLEMS:"; "no pages found in $root"; exit 1 }

$config = (Read-Utf8 (Join-Path $root "staticwebapp.config.json")) | ConvertFrom-Json
$routes = @{}
foreach ($r in $config.routes) { if ($r.rewrite) { $routes[$r.route] = $r.rewrite.TrimStart("/") } }
foreach ($r in $routes.Keys) { if (-not (Test-File $routes[$r])) { $problems.Add("staticwebapp.config.json: $r points to a missing file") } }
foreach ($n in $pages.Keys) {
  if ($n -notin "index.html", "404.html" -and $n -notin $routes.Values) { $problems.Add("${n}: has no address in staticwebapp.config.json") }
}

# The file a site address opens, or nothing if there is none.
function Resolve-Address($path) {
  $p = [Uri]::UnescapeDataString($path)
  if ($p -eq "/") { return "index.html" }
  if ($routes.ContainsKey($p)) { return $routes[$p] }
  $rel = $p.TrimStart("/")
  if ($rel -and -not $rel.Contains("..") -and (Test-File $rel)) { return $rel }
}
# One link or file name found in $from. $loads: the browser fetches it by itself.
function Test-Address($from, $value, $loads) {
  $v = [Net.WebUtility]::HtmlDecode($value).Trim()
  if ($v -match '^(mailto:|tel:|data:)') { return }
  if ($v -match '^javascript:') { $problems.Add("${from}: script inside a link"); return }
  if ($v -match '^//') { $v = "https:$v" }
  if ($v -match '^https?://') {
    $u = [Uri]$v
    if ("$($u.Scheme)://$($u.Authority)" -eq $siteUrl) { $v = $u.PathAndQuery + $u.Fragment }
    else {
      if ($u.Scheme -ne "https") { $problems.Add("${from}: not https: $v") }
      if ($loads -and $u.Host -notin $allowedHosts) { $problems.Add("${from}: loads a file from another website: $v") }
      return
    }
  }
  $hash = ""
  if ($v.Contains("#")) { $hash = $v.Substring($v.IndexOf("#") + 1); $v = $v.Substring(0, $v.IndexOf("#")) }
  $v = ($v -split '\?')[0]
  if ($v -and -not $v.StartsWith("/")) { $problems.Add("${from}: address must start with /: $value"); return }
  $target = if ($v) { Resolve-Address $v } else { $from }
  if (-not $target) { $problems.Add("${from}: broken link or missing file: $value"); return }
  if ($hash -and $pages.ContainsKey($target) -and $pages[$target] -notmatch "\sid=""$([regex]::Escape($hash))""") {
    $problems.Add("${from}: no such place on the page: $value")
  }
}

$directives = { param($c) (($c -split ';') | ForEach-Object { $_.Trim() } | Where-Object { $_ -and $_ -notmatch '^(frame-ancestors|upgrade-insecure-requests)' }) -join '; ' }
$wantedCsp = & $directives $config.globalHeaders."Content-Security-Policy"
$seen = @{ title = @{}; description = @{} }

foreach ($n in $pages.Keys | Sort-Object) {
  $raw = $pages[$n]
  $h = [regex]::Replace($raw, '<!--.*?-->', '', $i)
  if ($h -match '\{\{\w+\}\}') { $problems.Add("${n}: unfilled $($Matches[0])") }

  foreach ($m in [regex]::Matches($h, '<(\w+)\b([^>]*)>', $i)) {
    $tag = $m.Groups[1].Value.ToLowerInvariant(); $attributes = $m.Groups[2].Value
    if ($attributes -match '\sstyle\s*=') { $problems.Add("${n}: style written inside <$tag>") }
    if ($attributes -match '\son\w+\s*=') { $problems.Add("${n}: script written inside <$tag>") }
    if ($tag -eq "style") { $problems.Add("${n}: styles written inside the page") }
    if ($tag -eq "img" -and $attributes -notmatch '\salt\s*=') { $problems.Add("${n}: picture without an alt text") }
    foreach ($a in [regex]::Matches($attributes, '\s(href|src|srcset|action|poster)\s*=\s*"([^"]*)"', $i)) {
      $kind = $a.Groups[1].Value.ToLowerInvariant(); $value = $a.Groups[2].Value
      $loads = $kind -in "src", "srcset", "poster" -or ($tag -eq "link" -and $attributes -notmatch 'rel="canonical"')
      # Only a picture's srcset is a list: "/a.png 1x, /b.png 2x".
      $values = if ($kind -eq "srcset") { $value -split ',' | ForEach-Object { ($_.Trim() -split '\s+')[0] } } else { @($value) }
      foreach ($x in $values) {
        # A preconnect names a website, not a file.
        if ($tag -eq "link" -and $attributes -match 'rel="preconnect"') { if (([Uri]$x).Host -notin $allowedHosts) { $problems.Add("${n}: connects to another website: $x") } }
        else { Test-Address $n $x $loads }
      }
    }
  }

  foreach ($m in [regex]::Matches($h, '<script\b([^>]*)>(.*?)</script>', $i)) {
    if ($m.Groups[1].Value -match 'application/ld\+json') {
      try { [void]($m.Groups[2].Value | ConvertFrom-Json) } catch { $problems.Add("${n}: the search engine facts are not valid JSON") }
    } elseif ($m.Groups[2].Value.Trim()) { $problems.Add("${n}: script written inside the page") }
  }
  foreach ($m in [regex]::Matches($h, 'property="og:image" content="([^"]*)"', $i)) { Test-Address $n $m.Groups[1].Value $true }

  # The security rule must match the one for Azure, and come before anything that loads.
  $csp = [regex]::Match($h, '<meta http-equiv="Content-Security-Policy" content="([^"]*)"', $i)
  if (-not $csp.Success) { $problems.Add("${n}: the security rule is missing") }
  else {
    if ($csp.Groups[1].Value -ne $wantedCsp) { $problems.Add("${n}: the security rule differs from staticwebapp.config.json") }
    if ([regex]::Match($h, '<(script|link)\b', $i).Index -lt $csp.Index) { $problems.Add("${n}: the security rule must come before scripts and links") }
  }

  foreach ($k in "title", "description") {
    $pattern = if ($k -eq "title") { '<title>([^<]+)</title>' } else { '<meta name="description" content="([^"]+)"' }
    $text = [regex]::Match($h, $pattern, $i).Groups[1].Value
    if (-not $text) { $problems.Add("${n}: no $k") }
    elseif ($seen[$k].ContainsKey($text)) { $problems.Add("${n}: same $k as $($seen[$k][$text])") }
    else { $seen[$k][$text] = $n }
  }
}

foreach ($f in Get-ChildItem $root -Filter *.css) {
  $css = [regex]::Replace((Read-Utf8 $f.FullName), '/\*.*?\*/', '', $i)
  foreach ($m in [regex]::Matches($css, '(?:url\(|@import)\s*["'']?([^"'')\s;]+)', $i)) {
    if ($m.Groups[1].Value -notmatch '^#' -and $m.Groups[1].Value -ne "url(") { Test-Address $f.Name $m.Groups[1].Value $true }
  }
}

$sitemap = Join-Path $root "sitemap.xml"
foreach ($m in [regex]::Matches((Read-Utf8 $sitemap), '<loc>([^<]+)</loc>')) { Test-Address "sitemap.xml" $m.Groups[1].Value $false }
$manifest = (Read-Utf8 (Join-Path $root "site.webmanifest")) | ConvertFrom-Json
foreach ($x in $manifest.icons) { Test-Address "site.webmanifest" $x.src $true }

$security = Join-Path $root ".well-known/security.txt"
if (-not [IO.File]::Exists($security)) { $problems.Add("security.txt is missing") }
else {
  $m = [regex]::Match((Read-Utf8 $security), '(?m)^Expires: (\d{4}-\d\d-\d\d)T00:00:00Z$')
  if (-not $m.Success) { $problems.Add("security.txt: no valid Expires date") }
  else {
    $days = ([datetime]::ParseExact($m.Groups[1].Value, "yyyy-MM-dd", [Globalization.CultureInfo]::InvariantCulture) - [datetime]::UtcNow).TotalDays
    # A passed date is a warning, not a problem: it must never stop an urgent fix going live.
    if ($days -lt 31) { "WARNING: security.txt expires on $($m.Groups[1].Value). Move securityTxtExpires in site.json forward." }
    if ($days -gt 366) { $problems.Add("security.txt: Expires must be within a year") }
  }
}

if ($problems.Count) { "PROBLEMS:"; $problems; exit 1 }
"Site check passed: $($pages.Count) pages"
exit 0
