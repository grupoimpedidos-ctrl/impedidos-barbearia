function appPushButton(registration){
 if(!/^(\/admin(?:\/|$)|\/equipe(?:\/|$)|\/colaborador\/)/.test(location.pathname)||!('PushManager' in window)||!('Notification' in window))return;
 const api='/api/notificacoes-app';
 fetch(api,{cache:'no-store'}).then(async response=>{
  if(!response.ok)throw Error('Sua sessão não permitiu ativar as notificações. Entre novamente no sistema.');
  const {key}=await response.json();
  const button=document.createElement('button');
  button.type='button';button.className='pwa-install';button.textContent='Ativar notificações neste celular';
  (document.querySelector('.site-command-inner,.team-command-panel,main')||document.body).append(button);
  const status=document.createElement('span');status.className='pwa-notification-status';status.setAttribute('role','status');status.setAttribute('aria-live','assertive');button.after(status);
  const decode=value=>{
   const normalized=value.replace(/-/g,'+').replace(/_/g,'/');
   const padded=normalized+'='.repeat((4-normalized.length%4)%4);
   return Uint8Array.from(atob(padded),c=>c.charCodeAt(0));
  };
  const applicationKey=decode(key);
  const sameKey=subscription=>{
   const current=subscription?.options?.applicationServerKey;
   if(!current)return true;
   const bytes=new Uint8Array(current);
   return bytes.length===applicationKey.length&&bytes.every((value,index)=>value===applicationKey[index]);
  };
  const current=await registration.pushManager.getSubscription();
  if(current){button.textContent='Testar notificações neste celular';status.textContent='Este celular já possui uma ativação. Toque para testar ou renovar.';}
  button.onclick=async()=>{
   button.disabled=true;button.textContent='Ativando…';status.textContent='Verificando a permissão do celular…';
   try{
    const permission=Notification.permission==='granted'?'granted':await Notification.requestPermission();
    if(permission!=='granted')throw Error(permission==='denied'?'As notificações estão bloqueadas. Abra as configurações deste site no navegador, permita Notificações e tente novamente.':'A permissão não foi confirmada. Toque novamente e escolha Permitir.');
    status.textContent='Registrando este celular…';
    let subscription=await registration.pushManager.getSubscription();
    if(subscription&&!sameKey(subscription)){await subscription.unsubscribe();subscription=null;}
    subscription||=await registration.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:applicationKey});
    const result=await fetch(api,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(subscription)});
    if(!result.ok){const problem=await result.json().catch(()=>null);throw Error(problem?.error||'O sistema não conseguiu registrar este celular.');}
    await registration.showNotification('Notificações ativadas',{body:'Este celular receberá os avisos do app da Barbearia Impedidos.',icon:'/icon-192.png',tag:'app-push-test',data:{path:location.pathname}});
    status.textContent='Notificações ativadas e testadas com sucesso neste celular.';button.textContent='Testar notificações novamente';
   }catch(error){status.textContent=error.message||'Não foi possível ativar as notificações. Tente novamente.';button.textContent='Tentar ativar notificações novamente';}
   finally{button.disabled=false;}
  };
 }).catch(error=>{
  const target=document.querySelector('.site-command-inner,.team-command-panel,main')||document.body;
  const status=document.createElement('span');status.className='pwa-notification-status';status.setAttribute('role','alert');status.textContent=error.message||'As notificações não estão disponíveis neste celular.';target.append(status);
 });
};(function installApp(){
 if('serviceWorker' in navigator){
  navigator.serviceWorker.register('/service-worker.js',{updateViaCache:'none'}).then(registration=>{
   appPushButton(registration);
   const check=()=>{if(document.visibilityState==='visible')registration.update().catch(()=>{});};
   document.addEventListener('visibilitychange',check);
   setInterval(check,60000);
  }).catch(error=>{console.error(error);appPushButton(null);});
 }else appPushButton(null);
 if(matchMedia('(display-mode: standalone)').matches||navigator.standalone)return;
 const ios=/iPad|iPhone|iPod/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
 const button=document.createElement('button');
 button.type='button';button.className='pwa-install';button.textContent='Instalar App no Celular';button.hidden=!ios;
 const header=document.querySelector('.site-command-inner');
 if(header)header.append(button);
 else (document.querySelector('.team-command-panel,main')||document.body).prepend(button);
 let promptEvent;
 window.addEventListener('beforeinstallprompt',event=>{event.preventDefault();promptEvent=event;button.hidden=false;});
 window.addEventListener('appinstalled',()=>{button.hidden=true;});
 button.onclick=async()=>{
  if(promptEvent){
   const event=promptEvent;promptEvent=null;
   try{await event.prompt();await event.userChoice;}finally{button.hidden=!ios;}
   return;
  }
  const dialog=document.createElement('dialog');dialog.className='pwa-instructions';
  const note=document.createElement('p');note.textContent='No Safari, toque em Compartilhar, escolha Adicionar à Tela de Início e toque em Adicionar.';
  const close=document.createElement('button');close.textContent='Fechar';close.onclick=()=>dialog.close();
  dialog.append(note,close);dialog.onclose=()=>dialog.remove();document.body.append(dialog);dialog.showModal();
 };
})();