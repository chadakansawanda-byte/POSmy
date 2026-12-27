const Q=new URLSearchParams(location.search),T=Q.get('t'),H=location.hash.slice(1),S=T?null:sessionStorage.getItem('s')
const db=supabase.createClient('https://yzcqvqqjubwnecadspge.supabase.co','sb_publishable_rHOf99bu1xvGiSlF5gD5Ig_x10CYHh7',{global:{headers:S?{'x-staff-key':S}:{}}})
const $=s=>document.querySelector(s),esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';'),B=n=>'฿'+(+n).toLocaleString('th-TH')
const q=async p=>{const r=await p;if(r.error){alert(r.error.message);throw r.error}return r.data},rpc=(f,a)=>q(db.rpc(f,a))
const ST={pending:'รอรับออเดอร์',accepted:'รับแล้ว',preparing:'กำลังปรุง',ready:'พร้อมเสิร์ฟ',served:'เสิร์ฟแล้ว',cancelled:'ยกเลิก'},NEXT={pending:['accepted','รับออเดอร์'],accepted:['preparing','เริ่มปรุง'],preparing:['ready','ปรุงเสร็จ'],ready:['served','เสิร์ฟแล้ว']}
const qr=(el,text)=>new QRCode(el,{text,width:180,height:180})
const pic=i=>`<div class="ph" ${/^https:\/\//.test(i.image)?`style="background-image:url('${esc(encodeURI(i.image).replace(/'/g,'%27'))}')"`:''}>${i.image?'':esc(i.emoji)}</div>`
const chips=(menu,cat)=>`<div class="r">${['ทั้งหมด',...new Set(menu.map(i=>i.category))].map(c=>`<button data-a="cat" data-v="${esc(c)}" class="${c===cat?'on':''}">${esc(c)}</button>`).join('')}</div>`
function promptpay(id,amt){id=id.replace(/\D/g,'');const f=(t,v)=>t+String(v.length).padStart(2,'0')+v
  let s=f('00','01')+f('01','12')+f('29',f('00','A000000677010111')+(id.length>12?f('02',id):f('01',('0000000000000'+id.replace(/^0/,'66')).slice(-13))))+f('53','764')+f('54',(+amt).toFixed(2))+f('58','TH')+'6304',c=65535
  for(const ch of s){c^=ch.charCodeAt(0)<<8;for(let k=0;k<8;k++)c=(c&32768?(c<<1)^4129:c<<1)&65535}
  return s+c.toString(16).toUpperCase().padStart(4,'0')}

