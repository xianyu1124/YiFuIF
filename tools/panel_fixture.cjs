// Match the document assembled by panel() in src/main.rs, including its offline image.
const fs=require('node:fs'),path=require('node:path');
const {chromium}=require('playwright-core');
const read=(file,encoding='utf8')=>fs.readFileSync(path.resolve(__dirname,'../ui',file),encoding);
const html=read('index.html')
 .replace('/*STYLE*/',()=>read('style.css'))
 .replace('/*SURFACE*/',()=>read('studio.css'))
 .replace('__COAST__',()=>read('coast.webp','base64'))
 .replace('/*STUDIO*/',()=>read('studio.js'))
 .replace('<!--ICON-->',()=>read('icon.svg'))
 .replace('/*LANGUAGE*/',()=>read('locale.js'))
 .replace('/*EXAMPLES*/',()=>read('examples.json'))
 .replace('/*APP*/',()=>read('app.js'));
function launch(){
 return chromium.launch({headless:true,executablePath:process.env.EDGE_EXE||'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'})
}
module.exports={html,launch};
