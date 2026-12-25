import http from 'node:http';
import {readFileSync} from 'node:fs';
const port=Number(process.env.PORT||18768);
const page=new URL('./index.html',import.meta.url);
http.createServer((req,res)=>{
 if(!['/','/index.html'].includes(req.url.split('?')[0])){res.writeHead(404);return res.end();}
 res.writeHead(200,{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store'});res.end(readFileSync(page));
}).listen(port,'127.0.0.1',()=>console.log('http://127.0.0.1:'+port+'/'));
