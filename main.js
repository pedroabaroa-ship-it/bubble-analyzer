const { app, BrowserWindow, ipcMain, dialog, shell, Menu, Tray } = require('electron')
const path = require('path')
const fs = require('fs')
// ── AUTO-UPDATE ────────────────────────────────────
const { autoUpdater } = require('electron-updater')
autoUpdater.autoDownload = true
autoUpdater.autoInstallOnAppQuit = false
// ───────────────────────────────────────────────────

let mainWindow

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1400,
    height: 900,
    minWidth: 1000,
    minHeight: 700,
    titleBarStyle: process.platform === 'darwin' ? 'hiddenInset' : 'default',
    backgroundColor: '#0f1117',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
    },
    icon: path.join(__dirname, 'assets', 'icon.png'),
    show: false,
    title: 'Bubble Analyzer',
  })

  mainWindow.loadFile(path.join(__dirname, 'src', 'index.html'))
  mainWindow.once('ready-to-show', () => { mainWindow.show() })

  // ── Revisar actualizaciones al abrir ──────────────
  autoUpdater.checkForUpdates()

  autoUpdater.on('update-downloaded', () => {
    dialog.showMessageBox(mainWindow, {
      type: 'info',
      title: 'Actualización lista',
      message: 'Hay una nueva versión de Bubble Analyzer.',
      detail: 'Se instalará al cerrar la aplicación. ¿Reiniciar ahora?',
      buttons: ['Reiniciar ahora', 'Después'],
      defaultId: 0,
    }).then(({ response }) => {
      if (response === 0) autoUpdater.quitAndInstall()
    })
  })
  // ─────────────────────────────────────────────────

  // Native menu with shortcut to open file
  const menu = Menu.buildFromTemplate([
    {
      label: 'Archivo',
      submenu: [
        {
          label: 'Abrir archivo .bubble…',
          accelerator: 'CmdOrCtrl+O',
          click: () => mainWindow.webContents.executeJavaScript('openFile()'),
        },
        { type: 'separator' },
        {
          label: 'Exportar TSV',
          accelerator: 'CmdOrCtrl+E',
          click: () => mainWindow.webContents.executeJavaScript('if(state.data) exportAllCSV()'),
        },
        {
          label: 'Descargar Auditoría',
          accelerator: 'CmdOrCtrl+D',
          click: () => mainWindow.webContents.executeJavaScript('if(state.data) generateAuditReport()'),
        },
        { type: 'separator' },
        { role: 'quit', label: 'Salir' },
      ],
    },
    {
      label: 'Ver',
      submenu: [
        { role: 'reload', label: 'Recargar' },
        { role: 'toggleDevTools', label: 'DevTools' },
        { type: 'separator' },
        { role: 'resetZoom', label: 'Zoom normal' },
        { role: 'zoomIn',    label: 'Acercar' },
        { role: 'zoomOut',   label: 'Alejar' },
        { type: 'separator' },
        { role: 'togglefullscreen', label: 'Pantalla completa' },
      ],
    },
  ])
  Menu.setApplicationMenu(menu)
}

app.whenReady().then(createWindow)
app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit() })
app.on('activate', () => { if (BrowserWindow.getAllWindows().length === 0) createWindow() })

ipcMain.handle('open-file-dialog', async () => {
  const result = await dialog.showOpenDialog(mainWindow, {
    title: 'Seleccionar archivo Bubble',
    filters: [{ name: 'Bubble App', extensions: ['bubble', 'json'] }],
    properties: ['openFile'],
  })
  if (result.canceled || !result.filePaths.length) return null
  const filePath = result.filePaths[0]
  const content = fs.readFileSync(filePath, 'utf-8')
  const stats = fs.statSync(filePath)
  return { content, name: path.basename(filePath), size: stats.size, path: filePath }
})

ipcMain.handle('save-file', async (event, { content, defaultName, filters }) => {
  const result = await dialog.showSaveDialog(mainWindow, {
    defaultPath: defaultName,
    filters: filters || [{ name: 'Archivo', extensions: ['html'] }],
  })
  if (result.canceled) return false
  fs.writeFileSync(result.filePath, content, 'utf-8')
  shell.showItemInFolder(result.filePath)
  return true
})
