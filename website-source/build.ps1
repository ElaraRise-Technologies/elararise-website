# ElaraRise website build.
# Edit the files in this folder (site.json, team.json, pages\, static\), then run:
#   powershell -NoProfile -ExecutionPolicy Bypass -File build.ps1
# The finished site is written to ..\elararise-website (the folder you upload to Azure).
param(
  [string]$Out = (Join-Path (Split-Path $PSScriptRoot -Parent) "elararise-website"),
  [string]$SandboxApi
)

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

$values["sandboxNotice"] = ""
if ($SandboxApi) {
  $repo = [IO.Path]::GetFullPath((Split-Path $PSScriptRoot -Parent))
  $Out = [IO.Path]::GetFullPath($Out)
  $separator = [IO.Path]::DirectorySeparatorChar
  if ($Out.Equals($repo, [StringComparison]::OrdinalIgnoreCase) -or
      $Out.StartsWith("$repo$separator", [StringComparison]::OrdinalIgnoreCase)) {
    throw "PhonePe sandbox output must be outside the website repository. Pass -Out with a temporary directory."
  }

  $sandboxUri = $null
  if (-not [Uri]::TryCreate($SandboxApi, [UriKind]::Absolute, [ref]$sandboxUri) -or
      -not ($sandboxUri.Scheme -eq "https" -or ($sandboxUri.Scheme -eq "http" -and $sandboxUri.IsLoopback)) -or
      $sandboxUri.UserInfo -or $sandboxUri.Query -or $sandboxUri.Fragment -or
      $sandboxUri.AbsolutePath.TrimEnd('/') -ne "/api" -or $SandboxApi -match '["<>\s]') {
    throw "SandboxApi must be a sandbox backend URL ending in /api. Use HTTPS, or HTTP on loopback for local testing."
  }

  $values["paymentsApi"] = $sandboxUri.GetLeftPart([UriPartial]::Path).TrimEnd('/')
  $values["sandboxNotice"] = "`n        " + '<p class="lead"><strong>PhonePe sandbox.</strong> Use test quotes and test payment methods only.</p>'
  [void][IO.Directory]::CreateDirectory($Out)
}


# 1. (Team photos were removed on 19 December 2026: the team section is text only.)

# 2. Team section HTML from team.json.
$sb = New-Object Text.StringBuilder
foreach ($group in $team.groups) {
  [void]$sb.AppendLine("<h3 class=""group-title"">$(ConvertTo-Html $group.title)</h3>")
  [void]$sb.AppendLine("        <div class=""team-grid"">")
  foreach ($p in $group.people) {
    $name = ConvertTo-Html $p.name
    [void]$sb.AppendLine("          <article class=""member reveal"">")
    [void]$sb.Append("            <div class=""member-body""><h4>$name</h4><p class=""role"">$(ConvertTo-Html $p.role)</p>")
    if ($p.about) { [void]$sb.Append("<p>$(ConvertTo-Html $p.about)</p>") }
    if ($p.expertise) { [void]$sb.Append("<p class=""skill""><strong>Expertise:</strong> $(ConvertTo-Html $p.expertise)</p>") }
    if ($p.skills) { [void]$sb.Append("<p class=""skill""><strong>Skills:</strong> $(ConvertTo-Html $p.skills)</p>") }
    if ($p.qualification) { [void]$sb.Append("<p class=""qual"">$(ConvertTo-Html $p.qualification)</p>") }
    [void]$sb.AppendLine("</div>")
    [void]$sb.AppendLine("          </article>")
  }
  [void]$sb.AppendLine("        </div>")
  [void]$sb.Append("        ")
}
$values["team"] = $sb.ToString().TrimEnd()

# 2b. Security rule for the page template, taken from staticwebapp.config.json so there is one copy to edit.
#     GitHub Pages cannot send headers. Browsers ignore frame-ancestors in a tag, so only the header (Azure) stops framing.
$csp = ((Read-Utf8 (Join-Path $src "static/staticwebapp.config.json")) | ConvertFrom-Json).globalHeaders."Content-Security-Policy"
$csp = (($csp -split ';') | ForEach-Object { $_.Trim() } | Where-Object { $_ -and $_ -notmatch '^(frame-ancestors|upgrade-insecure-requests)' }) -join '; '
$apiUri = $null
if ($values["paymentsApi"] -and [Uri]::TryCreate($values["paymentsApi"], [UriKind]::Absolute, [ref]$apiUri)) {
  $csp = $csp.Replace("connect-src 'self'", "connect-src 'self' " + $apiUri.GetLeftPart([UriPartial]::Authority))
}
$values["csp"] = $csp

# 2c. Facts for search engines and shared links: address, preview picture, page trail and product name.
function ConvertTo-Attribute($t) { (ConvertTo-Html $t).Replace('"', "&quot;") }
function Get-Facts($meta, $path) {
  $url = "$($site.siteUrl)$path"; $org = @{ "@id" = "$($site.siteUrl)/#organization" }
  $t = ConvertTo-Attribute $meta["title"]; $d = ConvertTo-Attribute $meta["description"]
  $lines = @(
    "<link rel=""canonical"" href=""$url"" />"
    '<meta property="og:type" content="website" />'
    '<meta property="og:site_name" content="ElaraRise" />'
    "<meta property=""og:title"" content=""$t"" />"
    "<meta property=""og:description"" content=""$d"" />"
    "<meta property=""og:url"" content=""$url"" />"
    "<meta property=""og:image"" content=""$($site.siteUrl)/share.png"" />"
    '<meta property="og:image:width" content="1200" />'
    '<meta property="og:image:height" content="630" />'
    '<meta property="og:image:alt" content="ElaraRise. Billing, payments and a second pair of eyes for your counter." />'
    '<meta name="twitter:card" content="summary_large_image" />'
  )
  $graph = @()
  if ($path -eq "/") {
    $graph += [ordered]@{ "@type" = "WebSite"; name = "ElaraRise"; url = $url; publisher = $org }
  } else {
    $graph += [ordered]@{ "@type" = "BreadcrumbList"; itemListElement = @(
      [ordered]@{ "@type" = "ListItem"; position = 1; name = "Home"; item = "$($site.siteUrl)/" }
      [ordered]@{ "@type" = "ListItem"; position = 2; name = $meta["name"]; item = $url }) }
  }
  if ($meta["product"]) {
    $graph += [ordered]@{ "@type" = "Service"; name = $meta["product"]; description = $meta["description"]; url = $url; provider = $org }
  }
  $json = ([ordered]@{ "@context" = "https://schema.org"; "@graph" = $graph } | ConvertTo-Json -Depth 8 -Compress).Replace("<", "\u003c")
  $lines += "<script type=""application/ld+json"">$json</script>"
  ($lines -join "`n  ") + "`n  "
}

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
  foreach ($k in "title", "description", "name") { if (-not $meta[$k]) { $problems += "$($f.Name): needs a ${k}: line" } }
  $path = if ($f.BaseName -eq "index") { "/" } else { "/$($f.BaseName)" }
  $listed = $f.BaseName -ne "404" -and $meta["sitemap"] -ne "no"
  $facts = if ($listed) { Get-Facts $meta $path } else { "" }
  $page = $layout.Replace("{{facts}}", $facts).Replace("{{title}}", $meta["title"]).Replace("{{description}}", $meta["description"]).Replace("{{head}}", $parts[1].Trim()).Replace("{{main}}", $parts[2].Trim())
  $page = Set-Values $page
  foreach ($m in [regex]::Matches($page, '\{\{\w+\}\}')) { $problems += "$($f.Name): unknown $($m.Value)" }
  Write-Utf8 (Join-Path $Out $f.Name) $page
  if ($listed) {
    $urls += "  <url><loc>$($site.siteUrl)$path</loc><lastmod>$($f.LastWriteTime.ToString('yyyy-MM-dd'))</lastmod></url>"
  }
  "page   $($f.Name)"
}

# 4. Static files and sitemap.
Copy-Item (Join-Path $src "static\*") $Out -Recurse -Force
Write-Utf8 (Join-Path $Out "sitemap.xml") ("<?xml version=""1.0"" encoding=""UTF-8""?>`n<urlset xmlns=""http://www.sitemaps.org/schemas/sitemap/0.9"">`n" + ($urls -join "`n") + "`n</urlset>`n")

# 4b. Where to report a security weakness (RFC 9116). The date must stay in the future: check.ps1 warns a month before.
[void][IO.Directory]::CreateDirectory((Join-Path $Out ".well-known"))
Write-Utf8 (Join-Path $Out ".well-known/security.txt") ((@(
  "Contact: mailto:$($site.email)"
  "Contact: $($site.siteUrl)/grievance#report"
  "Expires: $($site.securityTxtExpires)T00:00:00Z"
  "Preferred-Languages: en"
  "Canonical: $($site.siteUrl)/.well-known/security.txt") -join "`n") + "`n")

# 5. Payments API (site.json "paymentsApi"): let the browser call it, and nothing else.
#    Empty = online payment is closed and /pay shows "opens soon".
$api = $values["paymentsApi"]
if ($api) {
  $u = $null
  if (-not [Uri]::TryCreate($api, [UriKind]::Absolute, [ref]$u)) { $problems += "site.json: paymentsApi is not a full address" }
  elseif (-not ($u.Scheme -eq "https" -or ($u.Scheme -eq "http" -and $u.IsLoopback))) {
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

# 6. Theme: the dark palette is written twice in styles.css (device setting, and the visitor's manual choice).
#    The two copies must be identical, or the site would look different in the two cases.
$cssText = Read-Utf8 (Join-Path $src "static\styles.css")
$auto = [regex]::Match($cssText, '@media \(prefers-color-scheme: dark\) \{\s*:root:not\(\[data-theme="light"\]\) \{(?<b>[^}]*)\}')
$manual = [regex]::Match($cssText, ':root\[data-theme="dark"\] \{(?<b>[^}]*)\}')
if (-not $auto.Success -or -not $manual.Success) { $problems += "styles.css: could not find both dark theme blocks" }
elseif (($auto.Groups["b"].Value -replace '\s+', ' ').Trim() -ne ($manual.Groups["b"].Value -replace '\s+', ' ').Trim()) {
  $problems += "styles.css: the two dark theme blocks differ. Change both."
}

""
"Built version $($site.version) ($($values.updated)) into $Out"
if ($problems.Count) { "PROBLEMS:"; $problems; exit 1 }

# 7. Check the finished site: links, pictures, outside files, security rule. GitHub runs the same check before publishing.
& (Join-Path $PSScriptRoot "check.ps1") -Site $Out
if (-not $?) { exit 1 }
exit $LASTEXITCODE
