import { build } from 'esbuild'
import {resolve} from 'node:path'
import {readFileSync as read, writeFileSync as write} from 'node:fs'
import {pathToFileURL} from 'node:url'

const data = path => read(path).toString('base64')
const source = path => read(path,'utf8').replaceAll('\r\n','\n')

// Both release builds and local previews use the same offline bundle.
export async function buildGame(test = false, personal = false) {
  const result = await build({
    plugins: personal ? [{name:'local-keepsake',setup(plugin){
      plugin.onResolve({filter:/\/lines\.ts$/},()=>({path:resolve('private/lines.ts')}))
      plugin.onResolve({filter:/\/token\.ts$/},()=>({path:resolve('private/token.ts')}))
    }}] : [],
    entryPoints:['src/main.ts'], bundle:true, minify:true, format:'iife', target:'es2021',
    write:false, legalComments:'none', define:{__TEST__:String(test)}
  })
  const models = {}
  for (const k of ['chair','wood','tent-ochre','tent-spruce','dinghy','paddle','fire-ring','granite','dock','pine']) {
    models[k]=data('assets/glb/'+k+'.glb')
  }
  let css=source('src/theme.css')
  for(const [f,w] of [['nunito',800],['fraunces',700]]){
    css=css.replace('FONT_'+f,data('node_modules/@fontsource/'+f+'/files/'+f+'-latin-'+w+'-normal.woff2'))
  }
  const license=['three','@fontsource/fraunces','@fontsource/nunito']
    .map(k=>source('node_modules/'+k+'/LICENSE')).join('\n\n')
  return source('src/index.html')
    .replace('STYLE_INJECT',()=>css)
    .replace('MODEL_INJECT',()=>JSON.stringify(models))
    .replace('SOUND_INJECT',()=>data('assets/river.mp3'))
    .replace('JS_INJECT',()=>result.outputFiles[0].text.replace(/<\/script/gi,'<\\/script'))
    .replace('LICENSE_INJECT',()=>license.replaceAll('--','—'))
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const test=process.argv.includes('--test')
  const personal=process.argv.includes('--personal')
  const html=await buildGame(test,personal)
  write(personal?(test?'private/test.html':'private/Wanapitei-Christmas.html'):test?'test.html':'Wanapitei.html',html)
  console.log('Offline build', Buffer.byteLength(html),'bytes')
}
