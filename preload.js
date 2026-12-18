const { contextBridge, ipcRenderer } = require("electron");
contextBridge.exposeInMainWorld("cable", {
  devices: () => ipcRenderer.invoke("devices"),
  readAndSend: (udid, link) => ipcRenderer.invoke("read-and-send", udid, link),
  checkLink: (link) => ipcRenderer.invoke("check-link", link),
});
