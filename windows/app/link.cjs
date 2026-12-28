// 창과 본체를 잇는 좁은 통로. 정해진 말만 오간다.
const {contextBridge,ipcRenderer}=require('electron');
ipcRenderer.on('port',(e,name)=>window.postMessage({port:name},'*',e.ports));
contextBridge.exposeInMainWorld('bichum',{
  say:(name,value)=>ipcRenderer.send('say',name,value),
  ask:(name,value)=>ipcRenderer.invoke('ask',name,value),
  hear:f=>ipcRenderer.on('hear',(_,name,value)=>f(name,value))
});
