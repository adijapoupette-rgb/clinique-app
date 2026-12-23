; Programme d'installation « MEDIGEST Relais » pour Windows 10 / 11.
; Construit automatiquement par GitHub Actions (scripts/construire-relais.sh) et mis en ligne avec l'app :
;   https://adijapoupette-rgb.github.io/clinique-app/relais/MEDIGEST-Relais-Installation.exe
; Il copie relais.ps1 sur le PC, le lance (installation et réglage de CouchDB), puis crée l'icône
; « MEDIGEST Relais » sur le Bureau, qui réaffiche le QR code à tout moment.
Unicode true
!include "MUI2.nsh"

!ifndef SORTIE
  !define SORTIE "MEDIGEST-Relais-Installation.exe"
!endif

Name "MEDIGEST Relais"
OutFile "${SORTIE}"
InstallDir "$PROGRAMFILES64\MEDIGEST Relais"
RequestExecutionLevel admin
ShowInstDetails show
BrandingText "MEDIGEST"

!define MUI_ICON "medigest.ico"
!define MUI_UNICON "medigest.ico"
!define MUI_WELCOMEPAGE_TITLE "Installer le relais MEDIGEST"
!define MUI_WELCOMEPAGE_TEXT "Ce PC va devenir le relais de la clinique : il partage les patients, la file d'attente et la caisse entre tous les appareils, par le Wi-Fi, même sans Internet.$\r$\n$\r$\nAvant de continuer :$\r$\n  • ce PC est branché au Wi-Fi (ou à la box) de la clinique ;$\r$\n  • Internet marche (seulement pendant l'installation, pour télécharger CouchDB, environ 100 Mo).$\r$\n$\r$\nCliquer sur Suivant pour continuer."
!define MUI_FINISHPAGE_TITLE "Le relais est prêt"
!define MUI_FINISHPAGE_TEXT "Le QR code du relais s'est ouvert dans le navigateur. Scanne-le avec chaque tablette et téléphone (MEDIGEST → « Relier cet appareil au relais »).$\r$\n$\r$\nPour le revoir plus tard : icône « MEDIGEST Relais » sur le Bureau.$\r$\n$\r$\nLaisse ce PC allumé pendant les heures d'ouverture."

!insertmacro MUI_PAGE_WELCOME
!insertmacro MUI_PAGE_INSTFILES
!insertmacro MUI_PAGE_FINISH
!insertmacro MUI_UNPAGE_CONFIRM
!insertmacro MUI_UNPAGE_INSTFILES
!insertmacro MUI_LANGUAGE "French"

Section "Relais"
  SetShellVarContext all
  SetOutPath "$INSTDIR"
  File "relais.ps1"
  File "medigest.ico"
  WriteUninstaller "$INSTDIR\Desinstaller.exe"

  DetailPrint "Installation du relais (quelques minutes, ne pas fermer)..."
  nsExec::ExecToLog 'powershell.exe -NoProfile -ExecutionPolicy Bypass -File "$INSTDIR\relais.ps1"'
  Pop $0
  StrCmp $0 "0" reussi
    MessageBox MB_ICONEXCLAMATION "L'installation du relais n'a pas abouti. Lis le message en rouge (ERREUR) dans la liste, corrige le problème (souvent : pas d'Internet) puis relance ce programme."
    Abort
  reussi:

  CreateShortcut "$DESKTOP\MEDIGEST Relais.lnk" "powershell.exe" '-NoProfile -ExecutionPolicy Bypass -WindowStyle Hidden -File "$INSTDIR\relais.ps1" -Afficher' "$INSTDIR\medigest.ico"
  WriteRegStr HKLM "Software\Microsoft\Windows\CurrentVersion\Uninstall\MEDIGEST Relais" "DisplayName" "MEDIGEST Relais"
  WriteRegStr HKLM "Software\Microsoft\Windows\CurrentVersion\Uninstall\MEDIGEST Relais" "UninstallString" '"$INSTDIR\Desinstaller.exe"'
  WriteRegStr HKLM "Software\Microsoft\Windows\CurrentVersion\Uninstall\MEDIGEST Relais" "DisplayIcon" "$INSTDIR\medigest.ico"
SectionEnd

; La désinstallation enlève l'icône et le programme, mais garde CouchDB et les données de la clinique.
Section "Uninstall"
  SetShellVarContext all
  Delete "$DESKTOP\MEDIGEST Relais.lnk"
  Delete "$INSTDIR\relais.ps1"
  Delete "$INSTDIR\medigest.ico"
  Delete "$INSTDIR\Desinstaller.exe"
  RMDir "$INSTDIR"
  DeleteRegKey HKLM "Software\Microsoft\Windows\CurrentVersion\Uninstall\MEDIGEST Relais"
SectionEnd
