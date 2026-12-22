const express = require('express');
const path = require('path');

const app = express();
const PORT = Number(process.env.PORT) || 3000;
const HOST = '0.0.0.0';
const staticDir = path.join(__dirname, 'www');

app.use(express.static(staticDir, {
  etag: false,
  lastModified: false,
  setHeaders: (res) => {
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
    res.setHeader('Pragma', 'no-cache');
    res.setHeader('Expires', '0');
  }
}));

app.use((req, res) => {
  if (req.method === 'GET' || req.method === 'HEAD') {
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
    res.sendFile(path.join(staticDir, 'index.html'));
    return;
  }
  res.status(404).end();
});

app.listen(PORT, HOST, () => {
  console.log(`Konten Manajemen listening on http://${HOST}:${PORT}`);
  if (process.platform === 'win32' && !process.env.NO_OPEN) {
    require('child_process').exec(`start http://localhost:${PORT}`);
  }
});
