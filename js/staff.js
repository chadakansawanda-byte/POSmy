async function staff(){
  const role=await rpc('my_role');if(!role){sessionStorage.removeItem('s');return location.reload()}
  const money=role!=='kitchen',owner=role==='owner',today=()=>new Date().toLocaleDateString('en-CA',{timeZone:'Asia/Bangkok'})
  let view=owner?'dash':'tables',sel,shop,tables=[],orders=[],menu=[],seen,ctx,month=today().slice(0,7),rep
  const live=o=>o.status!=='cancelled',paid=o=>[].concat(o.payments||[]).length>0,bill=id=>orders.filter(o=>o.table_id===id&&live(o)&&!paid(o))
  const beep=()=>{if(!ctx)return;const o=ctx.createOscillator();o.connect(ctx.destination);o.frequency.value=880;o.start();o.stop(ctx.currentTime+.4)}
  const load=async()=>{[shop,tables,orders]=await Promise.all([q(db.from('shop').select().single()),q(db.from('shop_tables').select().order('id')),q(db.from('orders').select('*,order_items(*),payments(*)').order('id',{ascending:false}).limit(200))])
    const ids=[...orders.filter(o=>o.status==='pending').map(o=>'o'+o.id),...tables.filter(t=>t.called_at).map(t=>'c'+t.called_at)];if(seen&&ids.some(i=>!seen.has(i)))beep();seen=new Set(ids)}
  const items=o=>o.order_items.map(i=>`<div>${i.qty} × ${esc(i.name)} <b>${esc(i.note)}</b></div>`).join('')
  const views={
    tables:()=>`<h2>ผังโต๊ะ</h2><p class="mu">เขียว ว่าง · แดง มีลูกค้า · เหลือง เรียกพนักงาน</p><div class="floor">${tables.filter(t=>t.active).map(t=>`<button class="tb ${t.called_at?'call':t.opened_at?'busy':''} ${sel===t.id?'sel':''}" data-a="sel" data-v="${t.id}">${esc(t.label)}<br><small>${t.opened_at?B(bill(t.id).reduce((a,o)=>a+ +o.total,0)):'ว่าง'}</small></button>`).join('')}</div>`,
    orders:()=>`<h2>ออเดอร์ในครัว</h2><div class="g">${orders.filter(o=>NEXT[o.status]).reverse().map(o=>`<div class="c"><div class="r sp"><b>#${o.id} ${esc(tables.find(t=>t.id===o.table_id)?.label)}</b><span class="tag">${ST[o.status]}</span></div>${o.takeaway?'<b>กลับบ้าน</b>':''}${items(o)}<div class="r"><button class="p" data-a="st" data-v="${o.id}" data-s="${NEXT[o.status][0]}">${NEXT[o.status][1]}</button>${money&&!paid(o)&&['pending','accepted'].includes(o.status)?`<button data-a="st" data-v="${o.id}" data-s="cancelled">ยกเลิก</button>`:''}</div></div>`).join('')||'<p>ไม่มีออเดอร์ค้าง</p>'}</div>`,
    dash:()=>{const d=rep.days,t=d.find(x=>x.day===today())||{},max=Math.max(1,...d.map(x=>x.total)),sum=d.reduce((a,x)=>a+x.total,0)
      return`<h2>ยอดขาย</h2><div class="r"><input type="month" id="mo" value="${month}"><button data-a="xls">Export Excel</button></div><div class="g">${[['วันนี้',t.total||0],['เงินสดวันนี้',t.cash||0],['พร้อมเพย์วันนี้',t.promptpay||0],['ทั้งเดือน',sum]].map(([l,v])=>`<div class="c">${l}<div class="tot">${B(v)}</div></div>`).join('')}</div><h2>รายวัน</h2><div class="c">${d.map(x=>`<div class="r sp"><span>${x.day} · ${x.bills} บิล</span><b>${B(x.total)}</b></div><div class="bar" style="width:${x.total/max*100}%"></div>`).join('')||'ไม่มียอดขายในเดือนนี้'}</div><h2>เมนูขายดี</h2><div class="c"><table>${rep.items.slice(0,5).map(i=>`<tr><td>${esc(i.name)}<td>${i.qty} จาน<td>${B(i.total)}`).join('')}</table></div>`},
    menu:()=>`<h2>เมนู</h2><div class="r"><input id="mc" placeholder="หมวด"><input id="mn" placeholder="ชื่อเมนู"><input id="mp" type="number" min="0" placeholder="ราคา"><input id="mi" placeholder="ลิงก์รูป https://"><input id="mx" placeholder="ตัวเลือก เช่น พิเศษ:10, ไม่เผ็ด:0"><button class="p" data-a="addm">เพิ่มเมนู</button></div><div class="g">${menu.map(i=>`<div class="c">${pic(i)}<b>${esc(i.name)}</b><div class="price">${B(i.price)}</div><div class="r"><button data-a="price" data-v="${i.id}">แก้ราคา</button><button data-a="img" data-v="${i.id}">ใส่รูป</button><button data-a="avail" data-v="${i.id}" class="${i.available?'on':''}">${i.available?'ขายอยู่':'ปิดขาย'}</button></div></div>`).join('')}</div>`,
    set:()=>`<h2>ลิงก์เข้าสู่ระบบ (ลับ)</h2><div class="c" style="word-break:break-all">${location.origin}${location.pathname}#${esc(H)}</div><h2>ตั้งค่าร้าน</h2><div class="r"><input id="sn" value="${esc(shop.name)}" aria-label="ชื่อร้าน"><input id="pp" value="${esc(shop.promptpay)}" placeholder="เบอร์ / เลขพร้อมเพย์"><button class="p" data-a="shop">บันทึก</button></div><h2>โต๊ะและ QR</h2><div class="r"><input id="tl" placeholder="ชื่อโต๊ะ"><button data-a="addt">เพิ่มโต๊ะ</button></div><div class="g">${tables.map(t=>`<div class="c"><b>${esc(t.label)}</b><div data-qr="${t.token}"></div></div>`).join('')}</div>`}
  const side=()=>{const t=tables.find(x=>x.id===sel);if(!t){$('aside').innerHTML='<p class="mu">เลือกโต๊ะในผังเพื่อดูบิล</p>';return}
    const l=bill(t.id),total=l.reduce((a,o)=>a+ +o.total,0),to=$('#to')?.value
    $('aside').innerHTML=`<h2>${esc(t.label)}</h2>${t.called_at?'<button data-a="tb" data-v="ack">รับทราบการเรียก</button>':''}${l.map(o=>`<div class="c">#${o.id} <span class="tag">${ST[o.status]}</span>${items(o)}<b>${B(o.total)}</b></div>`).join('')}<div class="tot r sp"><span>ยอดรวม</span><span>${B(total)}</span></div>${!t.opened_at?'<button class="p" data-a="tb" data-v="open">เปิดโต๊ะ</button>':`<div class="r"><select id="to">${tables.filter(x=>x.active&&!x.opened_at).map(x=>`<option value="${x.id}">${esc(x.label)}</option>`).join('')}</select><button data-a="tb" data-v="move">ย้ายโต๊ะ</button></div>`+(!l.length?'<button data-a="tb" data-v="close">ปิดโต๊ะ</button>':money?'<div class="r"><button class="p" data-a="pay" data-v="cash">เงินสด</button><button class="p" data-a="pay" data-v="promptpay">พร้อมเพย์</button><button data-a="print">พิมพ์ใบแจ้งยอด</button></div>':'')}`
    if(to&&$('#to'))$('#to').value=to}
  const receipt=(t,l,how)=>{$('#rc').innerHTML=`<h3>${esc(shop.name)}</h3><p>${how?'ใบเสร็จรับเงิน':'ใบแจ้งยอด'} · ${esc(t.label)}<br>${new Date().toLocaleString('th-TH')}</p>${l.map(o=>o.order_items.map(i=>`<div class="r sp"><span>${i.qty} × ${esc(i.name)}</span><span>${B(i.qty*i.price)}</span></div>`).join('')).join('')}<hr><b>รวม ${B(l.reduce((a,o)=>a+ +o.total,0))}</b> ${how||''}`;print()}
  const draw=()=>{$('nav').innerHTML=`<div class="role">${owner?'เจ้าของร้าน':'พนักงาน'}</div>`+(owner?[['dash','ยอดขาย'],['menu','เมนู'],['set','ตั้งค่า / QR']]:[['tables','โต๊ะ'],['orders',`ออเดอร์ (${orders.filter(o=>o.status==='pending').length})`]]).map(([v,l])=>`<button data-a="go" data-v="${v}" class="${v===view?'on':''}">${l}</button>`).join('')+(owner?'':`<button data-a="snd" class="${ctx?'on':''}">🔊 ${ctx?'เปิดเสียงแล้ว':'เปิดเสียง'}</button>${money?'<button data-a="close">ปิดวัน</button>':''}`)
    $('nav').insertAdjacentHTML('beforeend','<button data-a="out">ออกจากระบบ</button>')
    $('#app').className=owner?'ow':''
    $('main').innerHTML=views[view]();side();document.querySelectorAll('[data-qr]').forEach(e=>qr(e,`${location.origin}${location.pathname}?t=${e.dataset.qr}`))}
  const go=async()=>{await load();if(view==='dash')rep=await rpc('report',{mon:month+'-01'});if(view==='menu')menu=await q(db.from('menu_items').select().order('id'));draw()}
  document.onchange=e=>{if(e.target.id==='mo'&&e.target.value){month=e.target.value;go()}}
  document.onclick=async e=>{const b=e.target.closest('[data-a]');if(!b)return;const{a,v,s}=b.dataset,upd=(t,o,id)=>q(db.from(t).update(o).eq('id',id)),t=tables.find(x=>x.id===sel),d=$('dialog')
    if(a==='out'){sessionStorage.removeItem('s');return location.reload()}
    else if(a==='go')view=v
    else if(a==='sel')sel=+v
    else if(a==='snd'){ctx=new AudioContext();beep()}
    else if(a==='st'){const reason=s==='cancelled'?prompt('เหตุผลที่ยกเลิก'):null;if(s==='cancelled'&&!reason)return;await rpc('set_status',{oid:+v,s,reason})}
    else if(a==='tb')await rpc('table_action',{tid:sel,a:v,dest:v==='move'?+$('#to').value||null:null})
    else if(a==='print')return receipt(t,bill(sel))
    else if(a==='pay'){const l=bill(sel),total=l.reduce((x,o)=>x+ +o.total,0),pp=v==='promptpay';if(pp&&!shop.promptpay)return alert('ยังไม่ได้ตั้งเลขพร้อมเพย์ ไปที่ ตั้งค่า / QR')
      d.innerHTML=`<h2>${pp?'สแกนจ่าย':'รับเงินสด'} ${B(total)}</h2><div id="pq"></div><p>ตรวจว่าได้รับเงินแล้วจึงยืนยัน</p><div class="r sp"><button data-a="x">ยกเลิก</button><button class="p" data-a="ok">ยืนยันและพิมพ์ใบเสร็จ</button></div>`;if(pp)qr($('#pq'),promptpay(shop.promptpay,total));d.paying={t,l,v};return d.showModal()}
    else if(a==='x')return d.close()
    else if(a==='ok'){const p=d.paying;d.close();await rpc('pay_table',{tid:p.t.id,m:p.v,ids:p.l.map(o=>o.id)});await go();return receipt(p.t,p.l,p.v==='cash'?'เงินสด':'พร้อมเพย์')}
    else if(a==='close'){if(!confirm('ปิดยอดของวันนี้?'))return;await rpc('close_day');alert('ปิดวันแล้ว')}
    else if(a==='xls'){const w=XLSX.utils.book_new();XLSX.utils.book_append_sheet(w,XLSX.utils.json_to_sheet(rep.days),'รายวัน');XLSX.utils.book_append_sheet(w,XLSX.utils.json_to_sheet(rep.items),'เมนู');return XLSX.writeFile(w,`sales-${month}.xlsx`)}
    else if(a==='addm'){const n=$('#mn').value.trim(),c=$('#mc').value.trim(),price=$('#mp').value;if(!n||!c||!price)return alert('กรอกหมวด ชื่อ และราคา');await q(db.from('menu_items').insert({name:n,category:c,price,image:$('#mi').value||null,options:$('#mx').value.split(',').filter(x=>x.trim()).map(x=>{const[k,p]=x.split(':');return{n:k.trim(),p:+p||0}})}))}
    else if(a==='price'||a==='img'){const x=prompt(a==='price'?'ราคาใหม่':'ลิงก์รูป https://');if(!x)return;await upd('menu_items',a==='price'?{price:x}:{image:x},v)}
    else if(a==='avail')await upd('menu_items',{available:!menu.find(i=>i.id==v).available},v)
    else if(a==='shop')await upd('shop',{name:$('#sn').value,promptpay:$('#pp').value||null},1)
    else if(a==='addt'){if(!$('#tl').value)return;await q(db.from('shop_tables').insert({label:$('#tl').value}))}
    else return
    await go()}
  await go();setInterval(async()=>{await load();if(view==='tables'||view==='orders')draw()},5000)
}
