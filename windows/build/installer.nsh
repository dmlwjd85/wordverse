!macro customUnInstall
  ; 윈도우를 켤 때 함께 시작하던 설정을 지운다
  DeleteRegValue HKCU "Software\Microsoft\Windows\CurrentVersion\Run" "kr.bichum.filter"
  DeleteRegValue HKCU "Software\Microsoft\Windows\CurrentVersion\Run" "electron.app.비춤 필터"
!macroend
