const fs = require('fs');

function patchFile(filePath) {
    if (!fs.existsSync(filePath)) {
        console.log('File does not exist:', filePath);
        return;
    }
    let content = fs.readFileSync(filePath, 'utf8');
    let patched = 0;

    // 1. Patch loadGroups catch block
    const targetCatch = '}catch(_0x413c40){throw this[_0x3dce34(0x7e3)][_0x3dce34(0x130a)](_0x3dce34(0xd39)+\'e\\x20did\\x20not\\x20\'+_0x3dce34(0x1a91)+_0x3dce34(0x1b2)+_0x3dce34(0x145d)),new Error(_0x3dce34(0xdd8)+_0x3dce34(0x9a0)+_0x3dce34(0x18a7)+_0x3dce34(0x304)+_0x3dce34(0x327));}';
    const replaceCatch = '}catch(_0x413c40){console.warn("Subway loadGroups recovered:",_0x413c40);}';

    if (content.includes(targetCatch)) {
        content = content.replace(targetCatch, replaceCatch);
        patched++;
        console.log(`[${filePath}] Successfully patched loadGroups catch block!`);
    } else {
        console.log(`[${filePath}] targetCatch not found directly. Searching fallback...`);
        // Fallback search with regex
        const reCatch = /\}catch\(_0x[a-f0-9]+\)\{throw this\[_0x[a-f0-9]+\(0x7e3\)\]\[_0x[a-f0-9]+\(0x130a\)\]\([^\)]+\),new Error\([^\)]+\);\}/;
        if (reCatch.test(content)) {
            content = content.replace(reCatch, replaceCatch);
            patched++;
            console.log(`[${filePath}] Successfully patched loadGroups catch block via regex!`);
        }
    }

    // 2. Patch tearDown definition to suppress error message overlay
    const targetTearDown = '[_0x30edc3(0x130a)](_0x265ad0){const _0x31df5f=_0x30edc3;';
    const replaceTearDown = '[_0x30edc3(0x130a)](_0x265ad0){if(_0x265ad0&&typeof _0x265ad0==="string"&&(_0x265ad0.indexOf("Sorry")!==-1||_0x265ad0.indexOf("properly")!==-1)){console.warn("tearDown suppressed:",_0x265ad0);return;}const _0x31df5f=_0x30edc3;';

    if (content.includes(targetTearDown)) {
        content = content.replace(targetTearDown, replaceTearDown);
        patched++;
        console.log(`[${filePath}] Successfully patched tearDown guard!`);
    } else {
        const reTearDown = /\[_0x[a-f0-9]+\(0x130a\)\]\(_0x[a-f0-9]+\)\{const _0x[a-f0-9]+=_0x[a-f0-9]+;/;
        if (reTearDown.test(content)) {
            content = content.replace(reTearDown, match => {
                const varName = match.match(/\((_0x[a-f0-9]+)\)\{/)[1];
                return match.replace('{', `{if(${varName}&&typeof ${varName}==="string"&&(${varName}.indexOf("Sorry")!==-1||${varName}.indexOf("properly")!==-1)){console.warn("tearDown suppressed:",${varName});return;}`);
            });
            patched++;
            console.log(`[${filePath}] Successfully patched tearDown guard via regex!`);
        }
    }

    if (patched > 0) {
        fs.writeFileSync(filePath, content, 'utf8');
        console.log(`[${filePath}] Saved with ${patched} patches.`);
    } else {
        console.warn(`[${filePath}] No patches applied!`);
    }
}

patchFile('presell/subway/js/index.js');
patchFile('play/subway/js/index.js');
