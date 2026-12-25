import {build} from "esbuild";
import {readFileSync as read,writeFileSync as write} from "node:fs";
const js=(await build({entryPoints:['src/app.js'],bundle:true,write:false,minify:true,legalComments:"inline",target:"es2020"})).outputFiles[0].text;
const html=read("src/page.html","utf8").replace("/*styles*/",()=>read('src/style.css','utf8')).replace("/*app*/",()=>js.replaceAll("</script","<\\/script"));
const notices=read('THIRD_PARTY_LICENSES.txt','utf8').replaceAll('--','- -');
write('index.html',html+'\n<!--\n'+notices+'\n-->\n');
