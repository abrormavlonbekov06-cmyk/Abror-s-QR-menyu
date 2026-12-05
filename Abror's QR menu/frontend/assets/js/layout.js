function renderLayout(options={}) {
 const u=user();if(!u){location.replace('/pages/login.html');return;}
 const page=location.pathname.split('/').pop();
 const links=[['dashboard.html','Bosh sahifa'],['restaurants.html','Restoranlar'],['categories.html','Kategoriyalar'],['menu-items.html','Taomlar'],['qr-view.html','QR kod']];
 if(u.role==='superadmin') links.push(['admins.html','Adminlar']);
 document.querySelector('.sidebar').innerHTML='<div class="brand"><div><h2>QR Menyu</h2><p>Boshqaruv paneli</p></div></div><nav class="nav">'+links.map(([url,label])=>'<a class="'+(url===page?'active':'')+'" href="/pages/'+url+'">'+label+'</a>').join('')+'<a href="/" target="_blank">Menyuni ko‘rish ↗</a><a href="#" id="logoutLink">Chiqish</a></nav>';
 document.getElementById('logoutLink').onclick=e=>{e.preventDefault();logout();};
 const title=links.find(([url])=>url===page)?.[1]||options.title;
 const help={'dashboard.html':'Menyuni tayyorlashni quyidagi bosqichlardan boshlang.','restaurants.html':'Restoran ma’lumotlarini kiriting. Bosh admin mas’ul adminni shu yerda biriktiradi.','categories.html':'Taomlarni guruhlarga ajrating: masalan, Milliy taomlar, Salatlar, Ichimliklar.','menu-items.html':'Kategoriya tanlang, taom nomi va narxini kiriting. Tugagan taomni vaqtincha yashirishingiz mumkin.','qr-view.html':'Restoranni tanlab QR kod yarating. Uni yuklab oling va stolga joylashtiring.','admins.html':'Yangi admin yarating, so‘ng Restoranlar bo‘limida unga restoran biriktiring. Yangi admin birinchi kirishda parolini yangilaydi.'};
 document.querySelector('.top').innerHTML='<div><p>'+esc(u.full_name)+' · '+(u.role==='superadmin'?'Bosh administrator':'Administrator')+'</p><h1>'+esc(title)+'</h1><p>'+esc(help[page]||'')+'</p></div>';
 document.querySelectorAll('input[placeholder],textarea[placeholder]').forEach((el,i)=>{if(el.previousElementSibling?.tagName==='LABEL')return;el.id=el.id||'field-'+i;const l=document.createElement('label');l.htmlFor=el.id;l.textContent=el.placeholder;el.before(l);});
 document.querySelectorAll('input[type=file]').forEach(el=>{el.accept='image/jpeg,image/png,image/webp';const hint=document.createElement('small');hint.className='muted';hint.textContent='JPG, PNG yoki WebP. Eng ko‘pi 2 MB.';el.after(hint);});
 if(page==='admins.html'&&u.role!=='superadmin')location.replace('/pages/dashboard.html');
 protect();
}
