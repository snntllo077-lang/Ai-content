// server/public -> www (APK ichidagi veb fayllar)
const fs = require('fs'), path = require('path');
fs.rmSync('www', { recursive: true, force: true });
fs.cpSync('../server/public', 'www', { recursive: true });
['admin.html', 'admin.js', 'icon-512.png'].forEach((f) => fs.rmSync(path.join('www', f), { force: true }));
fs.copyFileSync('node_modules/@capacitor/core/dist/capacitor.js', 'www/vendor/capacitor.js');
const idx = 'www/index.html';
fs.writeFileSync(idx, fs.readFileSync(idx, 'utf8').replace('<script src="app.js"></script>', '<script src="vendor/capacitor.js"></script>\n  <script src="app.js"></script>'));
console.log('www tayyor');
