import {createServer} from 'node:http'
import {readFileSync} from 'node:fs'

const args=process.argv.slice(2)
const dev=args.includes('--dev')
const port=Number(args.find(arg=>arg!=='--dev')??4173)
if(!Number.isInteger(port)||port<1||port>65535)throw Error('Choose a port between 1 and 65535.')

// Keep npm start usable on a fresh clone without node_modules.
const render=dev?(await import('./build.mjs')).buildGame:
  ()=>readFileSync(new URL('./Wanapitei.html',import.meta.url))

createServer(async (req,res)=>{
  if(!['/','/Wanapitei.html'].includes(req.url)){res.writeHead(404);res.end();return}
  try{
    const contents=await render()
    res.writeHead(200,{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store'})
    res.end(contents)
  }catch(error){
    console.error(error)
    res.writeHead(500,{'Content-Type':'text/plain; charset=utf-8','Cache-Control':'no-store'})
    res.end('Could not build the game. Check the terminal, then refresh this page.')
  }
}).listen(port,'127.0.0.1',()=>{
  console.log('Open http://127.0.0.1:'+port+' in Chrome. Ctrl+C to close.')
  if(dev)console.log('Refresh to rebuild from source. The offline file stays untouched.')
})
