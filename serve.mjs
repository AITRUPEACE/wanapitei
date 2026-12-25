import {createServer} from 'node:http'
import {readFileSync} from 'node:fs'
const contents=readFileSync(new URL('./Wanapitei-v0.2.html',import.meta.url))
createServer((req,res)=>{
 if(!['/','/Wanapitei-v0.2.html'].includes(req.url)){res.writeHead(404);res.end();return}
 res.writeHead(200,{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store'})
 res.end(contents)
}).listen(4173,'127.0.0.1',()=>console.log('Open http://127.0.0.1:4173 in Chrome. Ctrl+C to close.'))
