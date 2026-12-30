"use strict";
(()=>{
 const q=new URLSearchParams(location.hash.slice(1)), search=new URLSearchParams(location.search)
 history.replaceState(null,"",location.pathname)
 const id=q.get('state')||search.get('state')
 const fail=()=>document.addEventListener('DOMContentLoaded',()=>{document.getElementById('message').textContent='Não foi possível confirmar a origem do pedido. Volte ao Studio e inicie a conexão novamente na mesma aba do Safari.'})
 try{
 const pending=JSON.parse(sessionStorage.getItem('max.pending'))
 sessionStorage.removeItem('max.pending')
 if(!pending||pending.id!==id||Date.now()-pending.time>600000)return fail()
 sessionStorage.setItem('max.return',JSON.stringify({...pending,token:q.get('access_token'),seconds:Number(q.get('expires_in'))}))
 location.replace('./#contas')
 }catch{fail()}
})()
