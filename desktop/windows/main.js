const { app, BrowserWindow, Menu, shell } = require('electron');
const { fileURLToPath } = require('url');
const path = require('path');

const APP_ID = 'com.zhou.virtualchemistrylab';
const APP_TITLE = '虚拟化学实验室';
const WEB_ROOT = path.join(__dirname, 'web');
const INDEX_FILE = path.join(WEB_ROOT, 'index.html');

/* Windows 桌面版默认强制 ANGLE 走 Vulkan 渲染后端，并开启 Vulkan 特性与
   GPU 光栅化。若旧显卡驱动无法初始化 Vulkan，可用
   `VirtualChemistryLab.exe --vcl-angle=d3d11` 启动回到 D3D11 后端，
   也支持 --vcl-angle=gl / swiftshader 做兼容对照；PWA / 离线 HTML /
   Android WebView 的 GPU 后端由浏览器和系统决定，网页本身没有强制
   Vulkan 的 API。 */
const ANGLE_BACKENDS = new Set(['vulkan', 'd3d11', 'gl', 'swiftshader']);
const angleArg = process.argv.find(value => value.startsWith('--vcl-angle='));
const requestedAngle = (angleArg ? angleArg.slice('--vcl-angle='.length) : (process.env.VCL_ANGLE || 'vulkan')).toLowerCase();
if (process.platform === 'win32' && ANGLE_BACKENDS.has(requestedAngle)) {
  app.commandLine.appendSwitch('use-angle', requestedAngle);
  if (requestedAngle === 'vulkan') {
    app.commandLine.appendSwitch('enable-features', 'Vulkan');
    app.commandLine.appendSwitch('ignore-gpu-blocklist');
    app.commandLine.appendSwitch('enable-gpu-rasterization');
  }
}

function isExternal(url) {
  return /^https?:/i.test(url);
}

function isLocalPage(url) {
  if (!url.startsWith('file://')) return false;
  try {
    const file = path.resolve(fileURLToPath(url));
    return file === path.resolve(INDEX_FILE) || file.startsWith(path.resolve(WEB_ROOT) + path.sep);
  } catch {
    return false;
  }
}

function openExternal(url) {
  if (isExternal(url)) shell.openExternal(url).catch(() => {});
}

function createWindow() {
  const win = new BrowserWindow({
    width: 1440,
    height: 900,
    minWidth: 1100,
    minHeight: 700,
    show: false,
    title: APP_TITLE,
    backgroundColor: '#070d12',
    autoHideMenuBar: true,
    icon: path.join(__dirname, 'app-icon.ico'),
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      backgroundThrottling: false
    }
  });

  win.once('ready-to-show', () => win.show());
  win.webContents.setWindowOpenHandler(({ url }) => {
    openExternal(url);
    return { action: 'deny' };
  });
  win.webContents.on('will-navigate', (event, url) => {
    if (isLocalPage(url)) return;
    event.preventDefault();
    openExternal(url);
  });
  win.webContents.on('render-process-gone', (_event, details) => {
    console.error('renderer gone:', details.reason);
  });

  win.loadFile(INDEX_FILE).catch((error) => console.error('load failed:', error));
  return win;
}

Menu.setApplicationMenu(null);
app.setAppUserModelId(APP_ID);

const hasLock = app.requestSingleInstanceLock();
if (!hasLock) {
  app.quit();
} else {
  app.on('second-instance', () => {
    const [win] = BrowserWindow.getAllWindows();
    if (!win) return;
    if (win.isMinimized()) win.restore();
    win.focus();
  });

  app.whenReady().then(() => {
    createWindow();
    app.on('activate', () => {
      if (BrowserWindow.getAllWindows().length === 0) createWindow();
    });
  });
}

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});