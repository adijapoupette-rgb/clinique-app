# MEDIGEST Relais : installe et regle le relais Wi-Fi sur un PC Windows de la clinique.
# Lance par le programme d'installation (MEDIGEST-Relais-Installation.exe), en administrateur.
#   relais.ps1             installe CouchDB si besoin, le regle, puis ouvre l'ecran du QR code
#   relais.ps1 -Afficher   ouvre seulement l'ecran du QR code (raccourci "MEDIGEST Relais" du Bureau)
# Fichier en ASCII volontairement (Windows PowerShell 5 lit mal les accents sans BOM).
param([switch]$Afficher)

$ErrorActionPreference = 'Stop'
$ProgressPreference = 'SilentlyContinue' # telechargement beaucoup plus rapide sans barre de progression
[Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12

$App = 'https://adijapoupette-rgb.github.io/clinique-app/'
$Couch = 'http://127.0.0.1:5984'
$Dossier = Join-Path $env:ProgramData 'MEDIGEST Relais'
$FichierReglages = Join-Path $Dossier 'reglages.json'
# Meme alphabet que src/relais.ts (sans I, L, O, 0, 1)
$Alphabet = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'
# Version conseillee par le site officiel de CouchDB, puis la version de secours sur le site Apache.
$Installateurs = @(
  'https://couchdb.neighbourhood.ie/downloads/3.5.4-2/win/apache-couchdb-3.5.4-2.msi',
  'https://archive.apache.org/dist/couchdb/binary/win/3.3.0/apache-couchdb-3.3.0.msi'
)

function Etape($texte) { Write-Output $texte }

function Hasard($longueur, $lettres) {
  $rng = [Security.Cryptography.RandomNumberGenerator]::Create()
  $octets = New-Object byte[] $longueur
  $rng.GetBytes($octets)
  -join ($octets | ForEach-Object { $lettres[$_ % $lettres.Length] })
}

function AdresseWifi {
  # L'adresse de ce PC sur le reseau de la clinique : la carte reseau qui a une passerelle (la box).
  $cfg = Get-NetIPConfiguration | Where-Object { $_.IPv4DefaultGateway -and $_.NetAdapter.Status -eq 'Up' } | Select-Object -First 1
  if ($cfg) { return ($cfg.IPv4Address | Select-Object -First 1).IPAddress }
  $ip = Get-NetIPAddress -AddressFamily IPv4 | Where-Object { $_.IPAddress -notlike '127.*' -and $_.IPAddress -notlike '169.254.*' } | Select-Object -First 1
  if ($ip) { return $ip.IPAddress }
  return '127.0.0.1'
}

function AfficherQr($reglages) {
  $ip = AdresseWifi
  $url = $App + '#/relais-ecran?r=' + $ip + '&c=' + $reglages.code
  Start-Process $url
  Etape ('Adresse du relais : ' + $ip)
  Etape ('Code du relais    : ' + $reglages.code.Substring(0, 4) + '-' + $reglages.code.Substring(4))
}

function Couch($methode, $chemin, $corps) {
  $jeton = [Convert]::ToBase64String([Text.Encoding]::ASCII.GetBytes('admin:' + $script:reglages.admin))
  $params = @{ Method = $methode; Uri = $Couch + $chemin; Headers = @{ Authorization = 'Basic ' + $jeton }; ContentType = 'application/json'; UseBasicParsing = $true }
  if ($null -ne $corps) { $params.Body = ($corps | ConvertTo-Json -Compress -Depth 5) }
  Invoke-RestMethod @params
}

function CouchSansErreur($methode, $chemin, $corps) {
  try { Couch $methode $chemin $corps | Out-Null } catch { }
}

function AttendreCouch {
  for ($i = 0; $i -lt 90; $i++) {
    try { Invoke-RestMethod -Uri ($Couch + '/') -UseBasicParsing | Out-Null; return } catch { Start-Sleep -Seconds 2 }
  }
  throw 'CouchDB ne demarre pas.'
}

function ServiceCouch { Get-Service | Where-Object { $_.Name -like '*couchdb*' -or $_.DisplayName -like '*CouchDB*' } | Select-Object -First 1 }

# ---------------------------------------------------------------------------

New-Item -ItemType Directory -Force -Path $Dossier | Out-Null
if (Test-Path $FichierReglages) {
  $script:reglages = Get-Content $FichierReglages -Raw | ConvertFrom-Json
} else {
  $script:reglages = [pscustomobject]@{ admin = (Hasard 24 ($Alphabet + 'abcdefghjkmnpqrstuvwxyz')); code = (Hasard 8 $Alphabet) }
}

if ($Afficher) { AfficherQr $script:reglages; exit 0 }

try {
  Etape 'Etape 1/6 : CouchDB (le logiciel gratuit qui garde les donnees du relais)'
  if (-not (ServiceCouch)) {
    $msi = Join-Path $env:TEMP 'couchdb-medigest.msi'
    $ok = $false
    foreach ($lien in $Installateurs) {
      try {
        Etape ('  Telechargement depuis ' + ([Uri]$lien).Host + ' (quelques minutes, il faut Internet)...')
        Invoke-WebRequest -Uri $lien -OutFile $msi -UseBasicParsing
        $ok = $true
        break
      } catch { Etape '  Echec, essai suivant...' }
    }
    if (-not $ok) { throw 'Telechargement impossible. Verifie la connexion Internet puis relance le programme.' }
    Etape '  Installation de CouchDB...'
    $arguments = @('/i', "`"$msi`"", '/quiet', '/norestart', 'INSTALLSERVICE=1', 'ADMINUSER=admin', "ADMINPASSWORD=$($script:reglages.admin)")
    $p = Start-Process msiexec.exe -ArgumentList $arguments -Wait -PassThru
    if ($p.ExitCode -ne 0 -and $p.ExitCode -ne 3010) { throw ('Installation de CouchDB impossible (code ' + $p.ExitCode + ').') }
    Remove-Item $msi -ErrorAction SilentlyContinue
  } else {
    Etape '  Deja installe.'
  }

  Etape 'Etape 2/6 : demarrage de CouchDB...'
  $svc = ServiceCouch
  if ($svc -and $svc.Status -ne 'Running') { Start-Service $svc.Name }
  AttendreCouch
  try { Couch GET '/_all_dbs' $null | Out-Null }
  catch {
    # CouchDB etait deja installe avant MEDIGEST, avec un autre mot de passe administrateur.
    Add-Type -AssemblyName Microsoft.VisualBasic
    $mdp = [Microsoft.VisualBasic.Interaction]::InputBox("CouchDB est deja installe sur ce PC.`nTape le mot de passe administrateur (admin) choisi a son installation :", 'MEDIGEST Relais', '')
    if (-not $mdp) { throw 'Mot de passe administrateur de CouchDB manquant.' }
    $script:reglages.admin = $mdp
    Couch GET '/_all_dbs' $null | Out-Null
  }

  # Reglages gardes sur ce PC, lisibles seulement par les administrateurs de Windows.
  $script:reglages | ConvertTo-Json | Set-Content -Path $FichierReglages -Encoding ASCII
  icacls $FichierReglages /inheritance:r /grant:r '*S-1-5-32-544:F' '*S-1-5-18:F' | Out-Null

  Etape 'Etape 3/6 : preparation de la base MEDIGEST...'
  CouchSansErreur PUT '/_users' $null
  CouchSansErreur PUT '/_replicator' $null
  CouchSansErreur PUT '/medigest' $null
  $idUtilisateur = '/_users/org.couchdb.user:medigest'
  $utilisateur = @{ _id = 'org.couchdb.user:medigest'; name = 'medigest'; password = $script:reglages.code; roles = @(); type = 'user' }
  try { $existant = Couch GET $idUtilisateur $null; $utilisateur._rev = $existant._rev } catch { }
  Couch PUT $idUtilisateur $utilisateur | Out-Null
  Couch PUT '/medigest/_security' @{ admins = @{ names = @(); roles = @() }; members = @{ names = @('medigest'); roles = @() } } | Out-Null

  Etape 'Etape 4/6 : acces depuis le Wi-Fi pour l''application MEDIGEST...'
  Couch PUT '/_node/_local/_config/chttpd/enable_cors' 'true' | Out-Null
  Couch PUT '/_node/_local/_config/cors/origins' 'https://adijapoupette-rgb.github.io, http://localhost:5173' | Out-Null
  Couch PUT '/_node/_local/_config/cors/credentials' 'true' | Out-Null
  Couch PUT '/_node/_local/_config/cors/methods' 'GET, PUT, POST, HEAD, DELETE' | Out-Null
  Couch PUT '/_node/_local/_config/cors/headers' 'accept, authorization, content-type, origin, referer' | Out-Null
  Couch PUT '/_node/_local/_config/chttpd/bind_address' '0.0.0.0' | Out-Null

  Etape 'Etape 5/6 : pare-feu Windows (port 5984)...'
  if (-not (Get-NetFirewallRule -DisplayName 'MEDIGEST relais' -ErrorAction SilentlyContinue)) {
    New-NetFirewallRule -DisplayName 'MEDIGEST relais' -Direction Inbound -Action Allow -Protocol TCP -LocalPort 5984 -Profile Any | Out-Null
  }

  Etape 'Etape 6/6 : redemarrage de CouchDB...'
  $svc = ServiceCouch
  if ($svc) { Restart-Service $svc.Name -Force }
  AttendreCouch

  Etape 'Termine : le relais est pret.'
  AfficherQr $script:reglages
  exit 0
} catch {
  Etape ('ERREUR : ' + $_.Exception.Message)
  exit 1
}
