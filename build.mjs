import { build } from 'esbuild'
import {readFileSync as read,writeFileSync as write,existsSync} from 'node:fs'
const result=await build({entryPoints:['src/main.ts'],bundle:true,minify:true,format:'iife',target:'es2021',write:false,legalComments:'none',define:{__TEST__:String(process.argv.includes('--test'))}})
const data=p=>read(p).toString('base64')
const models={}
for (const k of ['chair','wood','tent-ochre','tent-spruce','dinghy','paddle','fire-ring','granite','dock','pine']) models[k]=data('assets/glb/'+k+'.glb')
let css=read('src/theme.css','utf8')
for(const [f,w] of [['nunito',800],['fraunces',700]]) css=css.replace('FONT_'+f, data('node_modules/@fontsource/'+f+'/files/'+f+'-latin-'+w+'-normal.woff2'))
const license=['three','@fontsource/fraunces','@fontsource/nunito'].map(k=>read('node_modules/'+k+'/LICENSE','utf8')).join('\n\n')
const html=read('src/index.html','utf8').replace('STYLE_INJECT',()=>css).replace('MODEL_INJECT',()=>JSON.stringify(models)).replace('SOUND_INJECT',()=>data('assets/river.mp3')).replace('JS_INJECT',()=>result.outputFiles[0].text.replace(/<\/script/gi,'<\\/script')).replace('LICENSE_INJECT',()=>license.replaceAll('--','—'))
write(process.argv.includes('--test')?'test.html':'Wanapitei.html',html)
console.log('Offline build', Buffer.byteLength(html),'bytes')
