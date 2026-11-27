const fs = require('fs');
const path = require('path');

// 1. Transparent 1x1 PNG and WebP buffers
const png1x1 = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=', 'base64');
const webp1x1 = Buffer.from('UklGRiQAAABXRUJQVlA4IBgAAAAwAQCdASoBAAEAAwA0JaQAA3AA/vuUAAA=', 'base64');

// 2. Clean bloated images in presell/subway/assets/images
const imgDir = path.join(__dirname, 'presell/subway/assets/images');
if (fs.existsSync(imgDir)) {
    for (const f of fs.readdirSync(imgDir)) {
        const full = path.join(imgDir, f);
        const stat = fs.statSync(full);
        if (stat.isFile() && stat.size > 100000) {
            // It was a copy of favicon.ico (387 KB)
            if (f.endsWith('.webp')) {
                fs.writeFileSync(full, webp1x1);
            } else if (f.endsWith('.png')) {
                fs.writeFileSync(full, png1x1);
            }
        }
    }
}

// 3. Clean bloated textures in presell/subway/assets/characters-idle (exclude jake!)
const charIdleDir = path.join(__dirname, 'presell/subway/assets/characters-idle');
if (fs.existsSync(charIdleDir)) {
    for (const f of fs.readdirSync(charIdleDir)) {
        if (f.startsWith('jake')) continue; // Keep jake textures intact!
        const full = path.join(charIdleDir, f);
        const stat = fs.statSync(full);
        if (stat.isFile() && stat.size > 100000) {
            if (f.endsWith('.webp')) {
                fs.writeFileSync(full, webp1x1);
            } else if (f.endsWith('.png')) {
                fs.writeFileSync(full, png1x1);
            }
        }
    }
}

// 4. In characters-basic, keep jake-game.gb intact, zero the other 11 characters
const charBasicDir = path.join(__dirname, 'presell/subway/assets/characters-basic');
if (fs.existsSync(charBasicDir)) {
    for (const f of fs.readdirSync(charBasicDir)) {
        if (f.startsWith('jake')) continue; // Keep jake!
        const full = path.join(charBasicDir, f);
        fs.writeFileSync(full, ''); // 0 bytes dummy
    }
}

console.log('Optimized placeholder assets successfully.');
