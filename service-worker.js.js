(function appServiceWorker(){
 const cacheName='impedidos-public-pwa-v1';
 const publicFiles=['/manifest.json','/icon-192.png','/icon-512.png','/maskable-512.png','/apple-touch-icon.png','/install-app.js'];
 self.addEventListener('install',event=>event.waitUntil(self.skipWaiting()));
 self.addEventListener('activate',event=>event.waitUntil((async()=>{
  for(const key of await caches.keys())if(key.startsWith('impedidos-public-pwa-')&&key!==cacheName)await caches.delete(key);
  await self.clients.claim();
 })()));
 self.addEventListener('push',event=>{
  let payload;
  try{payload=event.data?.json();}catch{return;}
  const notices={
   withdrawal:['Pedido de retirada de caixa','Abra o pedido para autorizar ou recusar.','/admin/caixa/retiradas?pedido='+encodeURIComponent(payload?.id||'')],
   urgent:['Pendência urgente','Abra o app para consultar e responder.','/equipe'],
   'withdrawal-approved':['Retirada autorizada','Consulte o valor e os detalhes no app.','/equipe#situacao-retiradas'],
   'withdrawal-denied':['Retirada não autorizada','Consulte a justificativa no app.','/equipe#situacao-retiradas']
  };
  if(!Object.hasOwn(notices,payload?.kind))return;
  const [title,body,path]=notices[payload.kind];
  event.waitUntil(self.registration.showNotification(title,{body,icon:'/icon-192.png',tag:payload.kind+':'+payload.id,data:{path}}));
 });
 self.addEventListener('notificationclick',event=>{
  event.notification.close();
  const path=event.notification.data?.path;
  if(typeof path==='string'&&(path==='/admin/caixa'||path==='/equipe'||path==='/equipe#situacao-retiradas'||path.startsWith('/admin/caixa/retiradas?pedido=')))event.waitUntil(self.clients.openWindow(path));
 });
 self.addEventListener('fetch',event=>{
  const {request}=event, url=new URL(request.url);
  if(request.method!=='GET'||url.origin!==self.location.origin||url.pathname.startsWith('/api/'))return;
  if(request.mode==='navigate'){
   event.respondWith(fetch(request,{cache:'no-store'}).catch(()=>new Response('<!doctype html><html lang="pt-BR"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Sem conexão</title><body style="background:#111315;color:white;font:16px system-ui;padding:20px"><h1>Você está sem conexão</h1><p>Reconecte-se para consultar ou registrar operações com os dados atualizados.</p><button onclick="location.reload()">Tentar novamente</button></body></html>',{status:503,headers:{'Content-Type':'text/html;charset=utf-8','Cache-Control':'no-store'}})));
   return;
  }
  if(!publicFiles.includes(url.pathname)||url.search)return;
  event.respondWith((async()=>{
   try{
    const response=await fetch(request,{cache:'no-cache'});
    if(response.ok){const copy=response.clone();try{await (await caches.open(cacheName)).put(request,copy);}catch{}}
    return response;
   }catch(error){return (await caches.match(request))||Response.error();}
  })());
 });
})();