const fs = require('fs');
const path = require('path');

const src = __dirname;
const dist = path.join(__dirname, 'dist');

console.log('Cleaning old dist...');
fs.rmSync(dist, { recursive: true, force: true });
fs.mkdirSync(dist, { recursive: true });

function copyRecursiveSync(srcDir, destDir, filterFn) {
    if (!fs.existsSync(srcDir)) return;
    fs.mkdirSync(destDir, { recursive: true });
    for (const item of fs.readdirSync(srcDir)) {
        if (item === '.git' || item === 'node_modules' || item === 'dist' || item.startsWith('chrome-profile')) continue;
        const srcPath = path.join(srcDir, item);
        const destPath = path.join(destDir, item);
        if (filterFn && !filterFn(srcPath, item)) continue;
        const stat = fs.statSync(srcPath);
        if (stat.isDirectory()) {
            copyRecursiveSync(srcPath, destPath, filterFn);
        } else {
            fs.copyFileSync(srcPath, destPath);
        }
    }
}

console.log('Copying root files...');
const rootFiles = ['index.html', 'favicon.ico', '_redirects', '_headers', 'supabase_schema.sql'];
for (const f of rootFiles) {
    const srcFile = path.join(src, f);
    if (fs.existsSync(srcFile)) {
        fs.copyFileSync(srcFile, path.join(dist, f));
    }
}

console.log('Copying assets, build, fonts, js, api...');
copyRecursiveSync(path.join(src, 'assets'), path.join(dist, 'assets'));
copyRecursiveSync(path.join(src, 'build'), path.join(dist, 'build'));
copyRecursiveSync(path.join(src, 'fonts'), path.join(dist, 'fonts'));
copyRecursiveSync(path.join(src, 'js'), path.join(dist, 'js'));
copyRecursiveSync(path.join(src, 'api'), path.join(dist, 'api'));

// Copy play/subway/game-i18n.js
const playDir = path.join(dist, 'play/subway');
fs.mkdirSync(playDir, { recursive: true });
fs.copyFileSync(path.join(src, 'play/subway/game-i18n.js'), path.join(playDir, 'game-i18n.js'));

// For presell:
console.log('Copying presell with smart asset inclusion...');
copyRecursiveSync(path.join(src, 'presell'), path.join(dist, 'presell'), (fullPath, name) => {
    // Inside characters-idle, only keep jake!
    if (fullPath.includes('characters-idle')) {
        if (!name.startsWith('jake') && !name.endsWith('characters-idle')) return false;
    }
    // Inside characters-basic, only keep jake!
    if (fullPath.includes('characters-basic')) {
        if (!name.startsWith('jake') && !name.endsWith('characters-basic')) return false;
    }
    // Inside boards, keep default hoverboard and skullfire
    if (fullPath.includes('assets' + path.sep + 'boards') || fullPath.includes('assets/boards')) {
        const isBoardKeep = name.includes('hoverboard') || name.includes('skullfire') || name === 'boards';
        if (!isBoardKeep) return false;
    }
    // Inside images, keep essential box and jake icons
    if (fullPath.includes('assets' + path.sep + 'images') || fullPath.includes('assets/images')) {
        const isImgKeep = name.includes('jake') || name.includes('box') || name.includes('base') || name === 'images';
        if (!isImgKeep) return false;
    }
    return true;
});

function getStats(dir) {
    let count = 0;
    let size = 0;
    for (const item of fs.readdirSync(dir)) {
        const full = path.join(dir, item);
        const stat = fs.statSync(full);
        if (stat.isDirectory()) {
            const sub = getStats(full);
            count += sub.count;
            size += sub.size;
        } else {
            count++;
            size += stat.size;
        }
    }
    return { count, size };
}

const stats = getStats(dist);
const sizeMB = (stats.size / (1024 * 1024)).toFixed(2);
console.log(`\n=== DIST STATS ===`);
console.log(`Total Files: ${stats.count} (ShipStatic limit: 500)`);
console.log(`Total Size:  ${sizeMB} MB (ShipStatic limit: 50 MB)`);
console.log(`>>> READY FOR SHIPSTATIC DEPLOYMENT! <<<`);
