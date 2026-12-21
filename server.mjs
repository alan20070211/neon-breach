import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createReadStream } from 'node:fs';
import { stat } from 'node:fs/promises';
import { spawn } from 'node:child_process';

const root=path.dirname(fileURLToPath(import.meta.url));
const basePort=Number(process.env.PORT||8787),host='127.0.0.1';
const types={'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'text/javascript; charset=utf-8','.json':'application/json; charset=utf-8','.png':'image/png','.svg':'image/svg+xml','.ico':'image/x-icon'};
function openBrowser(url){
  if(process.platform==='win32'){spawn('rundll32.exe',['url.dll,FileProtocolHandler',url],{detached:true,stdio:'ignore',windowsHide:true}).unref();}
  else{const cmd=process.platform==='darwin'?'open':'xdg-open';spawn(cmd,[url],{detached:true,stdio:'ignore'}).unref();}
}
const server=http.createServer(async(req,res)=>{
  try{
    const url=new URL(req.url,`http://${host}`);
    if(url.pathname==='/health'){res.writeHead(200,{'Content-Type':'application/json'});res.end(JSON.stringify({app:'neon-breach',version:'1.0.0'}));return;}
    if(!['GET','HEAD'].includes(req.method)){res.writeHead(405);res.end();return;}
    const requested=decodeURIComponent(url.pathname),relative=requested==='/'?'index.html':requested.replace(/^\//,'');
    const filename=path.resolve(root,relative);
    if(!filename.startsWith(root+path.sep)||relative.split(/[\\/]/).some(p=>p.startsWith('.'))){res.writeHead(403);res.end('Forbidden');return;}
    if(!types[path.extname(filename)]){res.writeHead(404);res.end('Not found');return;}
    const info=await stat(filename);if(!info.isFile())throw new Error('not-file');
    res.writeHead(200,{'Content-Type':types[path.extname(filename)],'Content-Length':info.size,'Cache-Control':'no-cache','X-Content-Type-Options':'nosniff'});
    if(req.method==='HEAD')res.end();else createReadStream(filename).pipe(res);
  }catch{res.writeHead(404);res.end('Not found');}
});
let port=basePort;
server.on('error',async error=>{
  if(error.code==='EADDRINUSE'&&port<basePort+10){
    try{const response=await fetch(`http://${host}:${port}/health`,{signal:AbortSignal.timeout(1200)});const app=await response.json();if(app.app==='neon-breach'){console.log(`Already running: http://${host}:${port}`);if(process.argv.includes('--open'))openBrowser(`http://${host}:${port}`);process.exit(0);}}
    catch{}
    port++;server.listen(port,host);
  }else{console.error('Server could not start:',error.message);process.exitCode=1;}
});
server.listen(port,host,()=>{port=server.address().port;const url=`http://${host}:${port}`;console.log(`NEON BREACH ready\nLocal: ${url}\nKeep this window open while playing. Ctrl+C stops the server.`);if(process.argv.includes('--open'))openBrowser(url);});
