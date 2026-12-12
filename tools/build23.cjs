/* 在專案根目錄執行 node tools/build23.cjs，重建本機資源及服務工作執行緒檔案表。 */
const fs=require('fs'),crypto=require('crypto'),path=require('path');
process.chdir(path.join(__dirname,'..'));
const files=fs.readdirSync('.').sort(),art={},audio={},hashes={};
for(const f of files){
 if(f==='sw.js'||!/[.](webp|jpg|png|mp3|js|css|html|webmanifest)$/.test(f))continue;
 const bytes=fs.readFileSync(f);
 hashes[f]=crypto.createHash('md5').update(bytes).digest('hex').slice(0,10);
 if(/^(?:(?:c|sm|tok|fx_|sleeve_)\d+|\w+_(?:board|pad_m|pad_s))\.webp$/.test(f))art[f]='data:image/webp;base64,'+bytes.toString('base64');
 if(f.endsWith('.mp3'))audio[f.slice(0,-4)]='data:audio/mpeg;base64,'+bytes.toString('base64');
}
fs.writeFileSync('tools/local23.js','window.FieldArt=window.LocalDuelArt='+JSON.stringify(art)+';window.DuelAudio23='+JSON.stringify(audio)+';');
const sw=fs.readFileSync('sw.js','utf8');
if(!sw.includes('/*END*/'))throw Error('sw manifest marker');
fs.writeFileSync('sw.js',sw.replace(/\/\*FILES\*\/.*?\/\*END\*\//s,'/*FILES*/const FILES = '+JSON.stringify(hashes)+';/*END*/'));
console.log(Object.keys(art).length,'images',Object.keys(audio).length,'audio',Object.keys(hashes).length,'manifest files');
