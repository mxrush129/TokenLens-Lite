import {readFileSync} from 'node:fs'
import {setTimeout as delay} from 'node:timers/promises'
const port=Number(process.argv[2])
if(!Number.isInteger(port)||port<1024||port>65535)throw Error('端口无效')
const code=readFileSync(new URL('./meter.js',import.meta.url),'utf8')
const timeout=setTimeout(()=>{console.error('加载超时，请退出此次启动的 Codex。');process.exit(1)},45000)
async function load(){
 for(let i=0;i<70;i++){
  let pages
  try{
   pages=await (await fetch('http://127.0.0.1:'+port+'/json/list',{redirect:'error',signal:AbortSignal.timeout(1200)})).json()
  }catch{await delay(500);continue}
  const page=pages.find(p=>p.type==='page'&&p.url.startsWith('app://-/'))
  if(!page){await delay(500);continue}
  const url=new URL(page.webSocketDebuggerUrl)
  if(url.protocol!=='ws:'||url.host!=='127.0.0.1:'+port||!url.pathname.startsWith('/devtools/page/'))throw Error('目标异常')
  const ws=new WebSocket(url)
  try{
   const result=await new Promise((resolve,reject)=>{
    ws.onopen=()=>ws.send(JSON.stringify({id:1,method:'Runtime.evaluate',params:{expression:"if(location.protocol==='app:'&&location.hostname==='-'&&document.body){"+code+"}",returnByValue:true}}))
    ws.onerror=()=>reject(Error('连接失败'))
    ws.onclose=()=>resolve(null)
    ws.onmessage=e=>{const r=JSON.parse(e.data);if(r.id===1){if(r.error||r.result?.exceptionDetails)reject(Error('页面无法加载脚本'));else resolve(r.result?.result?.value)}}
   })
   if(result==='ready'){console.log('TokenLens Lite 已加载。');return}
  }finally{ws.close()}
  await delay(500)
 }
 throw Error('未找到 Codex 主页面')
}
try{await load()}catch(e){console.error(e.message);process.exitCode=1}finally{clearTimeout(timeout)}
