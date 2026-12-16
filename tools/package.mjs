import {readFileSync as read, writeFileSync as write, mkdirSync} from 'node:fs'
const data=(name,ext='png')=>'data:'+(ext==='png'?'image/png':'audio/mpeg')+';base64,'+read('assets/'+name+'.'+ext).toString('base64')
const embedded={memory:data('memory'),last:data('last','mp3')}
for(let i=0;i<7;i++)embedded['v'+i]=data('v'+i,'mp3')
const css=read('style.css','utf8').replace('assets/cover.png',()=>data('cover'))
const js=read('game.js','utf8').replace(/<\/script/gi,'<\\/script')
const html=read('index.html','utf8')
  .replace('<link rel="stylesheet" href="style.css">',()=>'<style>'+css+'</style>')
  .replace('<script src="game.js"></script>',()=>'<script>globalThis.embedded='+JSON.stringify(embedded)+';\n'+js+'\n</script>')
mkdirSync('release',{recursive:true})
write('release/赛博朋克2084.html',html+'\n<!--\n'+read('THREE-LICENSE.txt','utf8')+'\n'+read('game.js.LEGAL.txt','utf8')+'\n-->')
