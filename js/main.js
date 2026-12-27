async function login(){
  if(!H||!await rpc('gate_ok',{g:H}))return scan()
  $('#app').style.display='block'
  $('#app').innerHTML='<form class="c" style="max-width:320px;margin:15vh auto"><h2>เข้าสู่ระบบ</h2><div class="r"><input id="pw" type="password" placeholder="รหัสผ่าน" autocomplete="current-password" required style="width:100%"></div><button class="p" style="width:100%">เข้าใช้งาน</button></form>'
  $('form').onsubmit=async e=>{e.preventDefault();const k=await rpc('login',{g:H,p:$('#pw').value});if(!k)return alert('รหัสผ่านไม่ถูกต้อง');sessionStorage.setItem('s',k);location.reload()}
}
function scan(){$('#app').textContent='กรุณาสแกน QR ที่โต๊ะ'}
window.onhashchange=()=>location.reload()
T?customer():S?staff():login()
