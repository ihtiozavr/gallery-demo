const http = require('node:http')
const fs = require('node:fs')
const path = require('node:path')
const port = Number(process.argv[2] || 5177)
const types = {'.html':'text/html','.js':'text/javascript','.css':'text/css','.png':'image/png','.jpg':'image/jpeg','.svg':'image/svg+xml','.woff2':'font/woff2','.ttf':'font/ttf'}
http.createServer((req,res)=>{
 let file
 try { file=path.resolve(__dirname,'.'+decodeURIComponent(new URL(req.url,'http://localhost').pathname)) } catch {return res.writeHead(400).end()}
 if(file===__dirname)file=path.join(file,'index.html')
 const type=types[path.extname(file)]
 if(!file.startsWith(__dirname+path.sep)||!type)return res.writeHead(404).end()
 fs.readFile(file,(err,data)=>err?res.writeHead(404).end():res.writeHead(200,{'Content-Type':type}).end(data))
}).listen(port,'127.0.0.1',()=>console.log('http://127.0.0.1:'+port))
