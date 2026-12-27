async function customer(){
  const label=await rpc('table_label',{t:T});if(!label){$('main').textContent='QR นี้ใช้ไม่ได้ กรุณาแจ้งพนักงาน';return}
  const shop=await q(db.from('shop').select().single()),menu=await q(db.from('menu_items').select().eq('available',true).order('id'))
  let cat='ทั้งหมด',cart=[],away=false,key=crypto.randomUUID(),orders=[],busy=false,pickItem
  const keys=()=>{try{return JSON.parse(localStorage.getItem('k'+T))||[]}catch{return[]}}
  $('#app').className='cu'
  const left=()=>$('main').innerHTML=`<div class="r sp"><h2>${esc(shop.name)} · ${esc(label)}</h2><button data-a="call">🔔 เรียกพนักงาน</button></div>${chips(menu,cat)}<div class="g">${menu.filter(i=>cat==='ทั้งหมด'||i.category===cat).map(i=>`<div class="c">${pic(i)}<b>${esc(i.name)}</b><div class="r sp"><span class="price">${B(i.price)}</span><button class="p" data-a="pick" data-v="${i.id}">เพิ่ม</button></div></div>`).join('')}</div>`
  const right=()=>{const sum=cart.reduce((a,c)=>a+c.price*c.qty,0);$('aside').innerHTML=`<h2>รายการของคุณ</h2><div class="r"><button data-a="away" data-v="" class="${away?'':'on'}">ทานที่ร้าน</button><button data-a="away" data-v="1" class="${away?'on':''}">กลับบ้าน</button></div>${cart.map((c,n)=>`<div class="r sp"><span>${c.qty} × ${esc(c.text)}<div class="mu">${esc(c.note)}</div></span><span>${B(c.price*c.qty)} <button data-a="rm" data-v="${n}" aria-label="ลบ">✕</button></span></div>`).join('')||'<p class="mu">ยังไม่ได้เลือกเมนู</p>'}<div class="tot r sp"><span>รวม</span><span>${B(sum)}</span></div><button class="p" style="width:100%" data-a="send" ${cart.length&&!busy?'':'disabled'}>ส่งเข้าครัว</button><h2>สถานะออเดอร์</h2>${orders.map(o=>`<div class="r sp"><span>#${o.id} · ${B(o.total)}</span><span class="tag">${ST[o.status]}</span></div>`).join('')||'<p class="mu">ยังไม่มีออเดอร์</p>'}`}
  const poll=async()=>{orders=await rpc('my_orders',{keys:keys()});right()}
  document.onclick=async e=>{const b=e.target.closest('[data-a]');if(!b)return;const{a,v}=b.dataset,d=$('dialog')
    if(a==='cat'){cat=v;left()}
    else if(a==='pick'){pickItem=menu.find(i=>i.id==v);d.innerHTML=`<h2>${esc(pickItem.name)}</h2>${pickItem.options.map(o=>`<label class="r"><input type="checkbox" value="${esc(o.n)}">${esc(o.n)}${o.p?' +'+B(o.p):''}</label>`).join('')}<div class="r">จำนวน <input id="n" type="number" min="1" max="50" value="1"></div><div class="r"><input id="note" maxlength="200" placeholder="หมายเหตุถึงครัว"></div><div class="r sp"><button data-a="x">ยกเลิก</button><button class="p" data-a="add">ใส่รายการ</button></div>`;d.showModal()}
    else if(a==='x')d.close()
    else if(a==='add'){const opts=[...d.querySelectorAll(':checked')].map(x=>x.value),i=pickItem;cart.push({id:i.id,opts,note:$('#note').value,qty:Math.min(50,Math.max(1,Math.floor(+$('#n').value)||1)),text:i.name+(opts.length?` (${opts.join(', ')})`:''),price:+i.price+i.options.filter(o=>opts.includes(o.n)).reduce((s,o)=>s+o.p,0)});d.close();right()}
    else if(a==='rm'){cart.splice(v,1);right()}
    else if(a==='away'){away=!!v;right()}
    else if(a==='call'){await rpc('call_staff',{t:T});alert('เรียกพนักงานแล้ว')}
    else if(a==='send'&&!busy){busy=true;right();try{await rpc('place_order',{t:T,k:key,items:cart.map(({id,qty,note,opts})=>({id,qty,note,opts})),away});try{localStorage.setItem('k'+T,JSON.stringify([...keys(),key]))}catch{}key=crypto.randomUUID();cart=[];await poll()}finally{busy=false;right()}}}
  left();right();poll();setInterval(poll,5000)
}

