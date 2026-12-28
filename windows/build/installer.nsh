!macro customUnInstall
  ; 새 판을 깔 때도 앞 판의 지우기가 돌므로, 정말 지울 때만 설정까지 지운다
  ${ifNot} ${isUpdated}
    DeleteRegValue HKCU "Software\Microsoft\Windows\CurrentVersion\Run" "kr.bichum.filter"
    SetShellVarContext current
    RMDir /r "$APPDATA\${PRODUCT_NAME}"
  ${endIf}
!macroend
