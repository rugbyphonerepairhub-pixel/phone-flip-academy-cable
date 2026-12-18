const { app, BrowserWindow, ipcMain, shell } = require("electron");
const path = require("path");
const { listDevices, readIphone, send, friendly } = require("./reader");
const { parseTestLink } = require("./link");

function createWindow() {
  const win = new BrowserWindow({
    width: 520, height: 760, minWidth: 420, title: "Phone Flip Academy Cable", backgroundColor: "#f4f3ef",
    webPreferences: { preload: path.join(__dirname, "preload.js"), contextIsolation: true, nodeIntegration: false, sandbox: true },
  });
  win.setMenuBarVisibility(false);
  win.loadFile(path.join(__dirname, "ui", "index.html"));
  // links open in the normal browser, never inside the app
  win.webContents.setWindowOpenHandler(({ url }) => { if (url.startsWith("https://")) shell.openExternal(url); return { action: "deny" }; });
  win.webContents.on("will-navigate", (e) => e.preventDefault());
}

ipcMain.handle("devices", async () => {
  try { return { devices: await listDevices() }; } catch (e) { return { devices: [], error: friendly(e) }; }
});
ipcMain.handle("check-link", (_e, link) => parseTestLink(link));
ipcMain.handle("read-and-send", async (_e, udid, link) => {
  const l = parseTestLink(link);
  if (l.error) return { error: l.error };
  try {
    const raw = await readIphone(udid);
    return await send(l.origin, l.token, raw);
  } catch (e) { return { error: friendly(e) }; }
});

app.whenReady().then(createWindow);
app.on("window-all-closed", () => app.quit());
