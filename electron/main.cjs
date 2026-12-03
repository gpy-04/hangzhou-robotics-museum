const path = require('node:path');
const {app, BrowserWindow, dialog, shell, screen} = require('electron');

const exhibitFile = '机关与机器人_三章交互展馆.html';
let mainWindow;

function openExternal(url) {
  if (!/^https?:\/\//i.test(url)) return;
  void shell.openExternal(url).catch(error => console.error('Unable to open reference:', error));
}

function createWindow() {
  const {workArea} = screen.getPrimaryDisplay();
  const width = Math.min(1480, workArea.width);
  const height = Math.min(980, workArea.height);
  mainWindow = new BrowserWindow({
    width,
    height,
    minWidth: Math.min(960, workArea.width),
    minHeight: Math.min(640, workArea.height),
    show: false,
    autoHideMenuBar: true,
    backgroundColor: '#171029',
    title: '机关与机器人 · 三章交互展馆',
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      webSecurity: true,
      spellcheck: false,
    },
  });

  mainWindow.removeMenu();
  mainWindow.webContents.setWindowOpenHandler(({url}) => {
    openExternal(url);
    return {action: 'deny'};
  });
  mainWindow.webContents.on('will-navigate', (event, url) => {
    if (url.startsWith('file://')) return;
    event.preventDefault();
    openExternal(url);
  });
  mainWindow.once('ready-to-show', () => mainWindow.show());
  mainWindow.on('closed', () => { mainWindow = null; });

  const exhibitPath = path.join(app.getAppPath(), 'dist', exhibitFile);
  void mainWindow.loadFile(exhibitPath).catch(error => {
    dialog.showErrorBox('展馆无法启动', `没有找到离线展馆文件。\n\n${error.message}`);
    app.quit();
  });
}

const hasLock = app.requestSingleInstanceLock();
if (!hasLock) {
  app.quit();
} else {
  app.on('second-instance', () => {
    if (!mainWindow) return;
    if (mainWindow.isMinimized()) mainWindow.restore();
    mainWindow.focus();
  });
  app.whenReady().then(() => {
    createWindow();
    app.on('activate', () => { if (BrowserWindow.getAllWindows().length === 0) createWindow(); });
  }).catch(error => {
    dialog.showErrorBox('展馆无法启动', error.message);
    app.quit();
  });
}

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});
