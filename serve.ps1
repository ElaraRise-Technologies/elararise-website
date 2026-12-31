# Minimal static file server for previewing the site at http://localhost:8765/
# Serves clean addresses the same way Azure Static Web Apps will: /pos -> pos.html
param([string]$Root = (Join-Path $PSScriptRoot "elararise-website"), [int]$Port = 8765)
$types = @{ ".html"="text/html; charset=utf-8"; ".css"="text/css; charset=utf-8"; ".js"="application/javascript; charset=utf-8"; ".json"="application/json"; ".xml"="application/xml"; ".txt"="text/plain; charset=utf-8"; ".svg"="image/svg+xml"; ".png"="image/png"; ".jpg"="image/jpeg"; ".ico"="image/x-icon"; ".webmanifest"="application/manifest+json" }
$rootFull = [IO.Path]::GetFullPath($Root)
# Send the same security headers Azure will (from staticwebapp.config.json), minus the HTTPS-only ones.
$headers = @{}
$rewrites = @{}
$cfgPath = Join-Path $rootFull "staticwebapp.config.json"
if (Test-Path $cfgPath) {
  $cfg = [IO.File]::ReadAllText($cfgPath) | ConvertFrom-Json
  # Same "route" -> "rewrite" mapping Azure applies, e.g. /pay/status -> /pay-status.html
  foreach ($r in $cfg.routes) { if ($r.rewrite -and $r.route -notmatch '\*') { $rewrites[$r.route] = $r.rewrite.TrimStart('/') } }
  foreach ($h in $cfg.globalHeaders.PSObject.Properties) {
    if ($h.Name -eq "Strict-Transport-Security") { continue }
    $headers[$h.Name] = ($h.Value -replace ';\s*upgrade-insecure-requests', '')
  }
}
$listener = [System.Net.HttpListener]::new()
$listener.Prefixes.Add("http://localhost:$Port/")
$listener.Start()
Write-Host "Serving $Root on http://localhost:$Port/"
function Send-File($ctx, $path, $status) {
  $bytes = [IO.File]::ReadAllBytes($path)
  $ext = [IO.Path]::GetExtension($path).ToLower()
  $ctx.Response.StatusCode = $status
  foreach ($k in $headers.Keys) { $ctx.Response.Headers[$k] = $headers[$k] }
  $ctx.Response.ContentType = $(if ($types[$ext]) { $types[$ext] } else { "application/octet-stream" })
  $ctx.Response.OutputStream.Write($bytes, 0, $bytes.Length)
}
while ($listener.IsListening) {
  $ctx = $listener.GetContext()
  try {
    $rel = [Uri]::UnescapeDataString($ctx.Request.Url.AbsolutePath.TrimStart('/'))
    $routeKey = "/" + $rel.TrimEnd('/')
    if ($rewrites.ContainsKey($routeKey)) { $rel = $rewrites[$routeKey] }
    if ($rel -eq "" -or $rel.EndsWith("/")) { $rel = $rel + "index.html" }
    $candidates = @($rel, "$rel.html")
    $found = $null
    foreach ($c in $candidates) {
      $p = [IO.Path]::GetFullPath((Join-Path $rootFull $c))
      if ($p.StartsWith($rootFull) -and (Test-Path $p -PathType Leaf)) { $found = $p; break }
    }
    if ($found) { Send-File $ctx $found 200 }
    elseif (Test-Path (Join-Path $rootFull "404.html")) { Send-File $ctx (Join-Path $rootFull "404.html") 404 }
    else { $ctx.Response.StatusCode = 404 }
  } catch { $ctx.Response.StatusCode = 500 }
  $ctx.Response.Close()
}
