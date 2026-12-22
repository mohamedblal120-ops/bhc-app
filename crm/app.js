/* BHC نسخة تجربة أبليكيشن الشخص المسؤول. كل البيانات بتتحفظ على الجهاز بس. */
{
const D=window.BHC_DATA,KEY='bhcCrmTrial1';
const $=s=>document.querySelector(s);
const esc=v=>String(v==null?'':v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const money=n=>(Math.round(n*100)/100).toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2});
const pad=n=>String(n).padStart(2,'0');
const today=()=>{const d=new Date();return d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate())};
const hm=t=>{if(!t)return '';const d=new Date(t);let h=d.getHours(),m=pad(d.getMinutes()),s=h<12?'ص':'م';h=h%12||12;return h+':'+m+' '+s};
const dmy=t=>{const d=new Date(t);return d.getDate()+'/'+(d.getMonth()+1)};
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,6);

/* عملاء تجريبيين لكل منطقة، بمواقع حوالين مركز المنطقة */
function seedClients(r){
  let k=r.id.length*7,rnd=()=>{k=(k*9301+49297)%233280;return k/233280};
  const near=()=>[r.c[0]+(rnd()-.5)*.04,r.c[1]+(rnd()-.5)*.04];
  const out=[];
  D.docs.forEach((x,i)=>{const[n,s]=x.split('|');out.push({id:r.id+'d'+i,n,type:'clinic',spec:s,rank:1+(i%3),loc:near()})});
  D.phs.forEach((n,i)=>out.push({id:r.id+'p'+i,n,type:'ph',spec:'Pharmacy',rank:1+(i%2),loc:near(),late:i===2}));
  D.accs.forEach((n,i)=>out.push({id:r.id+'a'+i,n,type:'am',spec:'AM account',rank:1,loc:near()}));
  return out;
}
function seedWhs(r){
  let k=r.id.length*13,rnd=()=>{k=(k*9301+49297)%233280;return k/233280};
  return D.whs.map((n,i)=>{const stock={},sold={};D.items.forEach((it,j)=>{const z=rnd()<.12;stock[it.n]=z?0:Math.round(rnd()*60);sold[it.n]=Math.round(rnd()*40)});
    const last=new Date(Date.now()-(i===2?16:3+i)*864e5).toISOString();
    return {id:r.id+'w'+i,n,stock,sold,last,lateStock:i===2}});
}
const REPS=D.reps.map(r=>({...r,clients:seedClients(r),whs:seedWhs(r)}));

/* الحالة المحفوظة */
let S={rep:REPS[0].id,tab:'home',db:{}};
try{const s=JSON.parse(localStorage.getItem(KEY)||'null');if(s)S={...S,...s}}catch(e){}
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify({rep:S.rep,tab:S.tab,db:S.db}))}catch(e){}};
const rep=()=>REPS.find(r=>r.id===S.rep)||REPS[0];
const my=()=>{const k=S.rep;S.db[k]=S.db[k]||{days:{},visits:[],orders:[],stocks:[],urges:[]};return S.db[k]};
const client=id=>rep().clients.find(c=>c.id===id);
const typeName={clinic:'عيادة',ph:'صيدلية',am:'أكونت AM'};

/* اللوكيشن */
function getGPS(){return new Promise(res=>{
  if(!navigator.geolocation)return res({err:'الجهاز ده مش بيدي لوكيشن'});
  navigator.geolocation.getCurrentPosition(p=>res({lat:p.coords.latitude,lng:p.coords.longitude,acc:Math.round(p.coords.accuracy),t:Date.now()}),
    e=>res({err:e.code===1?'اللوكيشن مقفول، افتحه من الإعدادات':'اللوكيشن مجاش، جرّب تاني في مكان مفتوح'}),{enableHighAccuracy:true,timeout:15000,maximumAge:0});
})}
function dist(a,b){const R=6371e3,r=x=>x*Math.PI/180,dl=r(b[0]-a[0]),dn=r(b[1]-a[1]);const h=Math.sin(dl/2)**2+Math.cos(r(a[0]))*Math.cos(r(b[0]))*Math.sin(dn/2)**2;return Math.round(2*R*Math.asin(Math.sqrt(h)))}
function distClass(m){if(m==null)return['p-gr','مفيش لوكيشن'];if(m<=50)return['p-ok','ممتاز'];if(m<=100)return['p-ok','كويس'];if(m<=150)return['p-warn','مقبول'];if(m<=200)return['p-warn','بعيد'];return['p-bad','برة اللوكيشن']}
function distTxt(m){if(m==null)return '';return m>=1000?(m/1000).toFixed(2)+' كم':m+' م'}

/* أيقونات */
const I={
 home:'<path d="M3 11l9-8 9 8"/><path d="M5 10v10h14V10"/>',
 visit:'<path d="M12 21s-7-6.2-7-11a7 7 0 0 1 14 0c0 4.8-7 11-7 11z"/><circle cx="12" cy="10" r="2.5"/>',
 order:'<path d="M6 7h12l-1 13H7z"/><path d="M9 7a3 3 0 0 1 6 0"/>',
 wh:'<path d="M3 9l9-5 9 5v11H3z"/><path d="M8 20v-6h8v6"/>',
 log:'<path d="M8 6h12M8 12h12M8 18h12"/><circle cx="4" cy="6" r="1"/><circle cx="4" cy="12" r="1"/><circle cx="4" cy="18" r="1"/>',
 ref:'<path d="M20 11a8 8 0 1 0-2.3 5.7"/><path d="M20 4v7h-7"/>'};
const ic=n=>'<svg viewBox="0 0 24 24" aria-hidden="true">'+I[n]+'</svg>';
const TABS=[['home','الرئيسية'],['visit','زيارة'],['order','أوردر صيدلية'],['wh','مخازن منطقتي'],['log','سجلي']];

/* حالة شاشات مؤقتة (مش بتتحفظ) */
const V={q:'',cur:null,pick:null,prods:[],samples:{},comment:'',busy:false,ord:null,stk:null,whOpen:null};

function render(){
  const r=rep(),m=my(),d=m.days[today()],pend=m.visits.length+m.orders.length+m.stocks.length;
  const online=navigator.onLine;
  $('#app').innerHTML=
  '<div class="trial">نسخة تجربة بأسماء تجريبية، واللي بتسجله بيتحفظ على الجهاز ده بس</div>'+
  '<header><img src="logo.png" alt="BHC"><div class="who"><b>'+esc(r.n)+'</b><span>'+esc(r.area)+' · Medical Representative</span></div>'+
  '<span class="pill '+(online?'p-ok':'p-warn')+'" data-k="net">'+(online?'فيه نت':'من غير نت')+'</span>'+
  '<button class="ib" data-a="reload" aria-label="تحديث">'+ic('ref')+'</button></header>'+
  '<div class="wrap"><nav class="tabs">'+TABS.map(([k,n])=>'<button data-tab="'+k+'" class="'+(S.tab===k?'on':'')+'">'+ic(k)+'<span>'+n+'</span></button>').join('')+'</nav>'+
  '<main id="main">'+page()+'</main></div>';
}
function page(){return ({home:pHome,visit:pVisit,order:pOrder,wh:pWh,log:pLog}[S.tab]||pHome)()}

/* الرئيسية */
function counts(){const m=my(),t=today(),c={clinic:0,ph:0,am:0};m.visits.filter(v=>v.day===t&&v.end).forEach(v=>{const cl=client(v.cid);if(cl)c[cl.type]++});return c}
function pHome(){
  const r=rep(),m=my(),d=m.days[today()],c=counts(),T=D.targets;
  const k=(n,x,t,key)=>'<button class="kpi" data-pop="'+key+'"><span class="sub">'+n+'</span><b>'+x+' من '+t+'</b><div class="bar"><i style="width:'+Math.min(100,Math.round(x/t*100))+'%"></i></div></button>';
  const ords=m.orders.filter(o=>o.day===today()).length;
  let start;
  if(!d)start='<div class="card"><h3>بداية اليوم</h3><span class="sub">بياخد الوقت واللوكيشن، وبيشتغل من غير نت</span><button class="btn" data-a="start">ابدأ اليوم</button></div>';
  else start='<button class="card" data-pop="day" style="text-align:start"><h3>بدأت '+hm(d.t)+'</h3><span class="sub">'+(d.gps&&!d.gps.err?'اللوكيشن اتسجل، دقته '+d.gps.acc+' م':esc(d.gps&&d.gps.err||''))+'</span></button>';
  const next=r.clients.filter(x=>!m.visits.some(v=>v.cid===x.id&&v.day===today())).slice(0,4);
  return start+
  '<div class="grid">'+k('عيادات',c.clinic,T.clinic,'kc')+k('أكونت AM',c.am,T.am,'ka')+k('صيدليات',c.ph,T.ph,'kp')+
  '<button class="kpi" data-tab="log"><span class="sub">أوردرات النهارده</span><b>'+ords+'</b><span class="sub">مستنية موافقة الـ District Manager</span></button></div>'+
  '<div class="card"><div class="row"><h3>زيارات جاية</h3><span class="sp"></span><button class="btn ghost" data-tab="visit" style="min-height:40px">كل العملاء</button></div><div class="list">'+
  next.map(liClient).join('')+'</div></div>'+
  '<p class="note">التارجت اليومي هنا: 12 عيادة و 2 أكونت AM و 7 صيدليات.</p>';
}
function liClient(x){const m=my(),done=m.visits.find(v=>v.cid===x.id&&v.day===today()&&v.end);
  return '<button class="li" data-go="'+x.id+'"><div class="t"><b>'+esc(x.n)+'</b><span>'+typeName[x.type]+' · '+esc(x.spec)+' · رانك '+x.rank+'</span></div>'+
  (done?'<span class="pill p-ok">اتزار</span>':x.late?'<span class="pill p-bad">عليها متأخر</span>':'')+'</button>'}

/* الزيارة */
function pVisit(){
  const m=my(),cur=m.visits.find(v=>!v.end);
  if(cur)return visitRun(cur);
  if(V.pick){const x=client(V.pick);return '<div class="card"><div class="row"><h3>'+esc(x.n)+'</h3><span class="sp"></span><span class="pill p-pri">'+typeName[x.type]+'</span></div>'+
    '<span class="sub">'+esc(x.spec)+' · رانك '+x.rank+'</span>'+lastVisitLine(x.id)+
    '<button class="btn" data-a="vstart" '+(V.busy?'disabled':'')+'>'+(V.busy?'بياخد اللوكيشن…':'ابدأ الزيارة')+'</button>'+
    '<button class="btn ghost" data-a="unpick">اختار عميل تاني</button></div>'}
  const q=V.q.trim(),r=rep();
  const list=r.clients.filter(x=>!q||x.n.includes(q)||x.spec.toLowerCase().includes(q.toLowerCase()));
  return '<div class="card"><h3>اختار العميل</h3><input type="search" id="vq" placeholder="دوّر بالاسم أو التخصص" value="'+esc(V.q)+'" autocomplete="off"></div>'+
  '<div class="list" id="vlist">'+list.map(liClient).join('')+'</div>';
}
function lastVisitLine(cid){const v=my().visits.filter(v=>v.cid===cid&&v.end).pop();return v?'<span class="sub">آخر زيارة '+dmy(v.start)+'</span>':''}
function visitRun(v){
  const x=client(v.cid),[cls,lab]=distClass(v.dist);
  return '<div class="card"><div class="row"><h3>'+esc(x.n)+'</h3><span class="sp"></span><span class="pill p-pri">'+typeName[x.type]+'</span></div>'+
  '<div class="row"><span class="sub">بدأت '+hm(v.start)+'</span><button class="pill '+cls+'" data-pop="vgps" style="border:0">'+(v.dist!=null?distTxt(v.dist)+' · ':'')+lab+'</button></div></div>'+
  '<div class="card"><h3>المنتجات اللي اتكلمت فيها</h3><div class="chips">'+D.items.map(it=>'<button class="chip '+(V.prods.includes(it.n)?'on':'')+'" data-prod="'+esc(it.n)+'">'+esc(it.n)+'</button>').join('')+'</div></div>'+
  (V.prods.length?'<div class="card"><h3>العينات بالعلب</h3>'+V.prods.map(n=>'<div class="row"><span class="sp">'+esc(n)+'</span><div class="qty"><button data-s="'+esc(n)+'" data-d="-1" aria-label="أقل">−</button><input type="number" inputmode="numeric" min="0" value="'+(V.samples[n]||0)+'" data-si="'+esc(n)+'" aria-label="عينات '+esc(n)+'"><button data-s="'+esc(n)+'" data-d="1" aria-label="أكتر">+</button></div></div>').join('')+'</div>':'')+
  '<div class="card"><label class="f">الكومنت<textarea id="vc" placeholder="الدكتور قال إيه، طلب إيه">'+esc(V.comment)+'</textarea></label></div>'+
  '<button class="btn gold" data-a="vend">خلّصت الزيارة</button>'+
  '<button class="btn ghost" data-a="vcancel">إلغاء الزيارة</button>';
}

/* أوردر صيدلية */
function newOrd(){return {pid:'',lines:{},bonus:{},pay:'آجل',date:'',note:''}}
function pOrder(){
  const r=rep(),o=V.ord||(V.ord=newOrd());
  const phs=r.clients.filter(x=>x.type==='ph');
  let tot=0,box=0;D.items.forEach(it=>{const q=+o.lines[it.n]||0;tot+=q*it.p;box+=q+(+o.bonus[it.n]||0)});
  const ph=client(o.pid);
  return '<div class="card"><h3>أوردر صيدلية جديد</h3><label class="f">الصيدلية<select id="op"><option value="">اختار الصيدلية</option>'+phs.map(p=>'<option value="'+p.id+'" '+(p.id===o.pid?'selected':'')+'>'+esc(p.n)+'</option>').join('')+'</select></label>'+
  (ph&&ph.late?'<span class="pill p-bad">الصيدلية دي عليها فاتورة متأخرة</span>':'')+'</div>'+
  '<div class="card"><h3>الأصناف بالعلب</h3><div class="scroll"><table><thead><tr><th>الصنف</th><th>علب</th><th>بونص</th><th>السعر</th></tr></thead><tbody>'+
  D.items.map(it=>'<tr><td>'+esc(it.n)+'</td><td><input type="number" inputmode="numeric" min="0" data-ol="'+esc(it.n)+'" value="'+(o.lines[it.n]||'')+'" aria-label="علب '+esc(it.n)+'" style="width:76px"></td><td><input type="number" inputmode="numeric" min="0" data-ob="'+esc(it.n)+'" value="'+(o.bonus[it.n]||'')+'" aria-label="بونص '+esc(it.n)+'" style="width:70px"></td><td>'+money(it.p)+'</td></tr>').join('')+
  '</tbody></table></div><span class="note">السعر والخصم بييجوا من البرنامج ومش بيتعدلوا. الأسعار هنا تجريبية.</span></div>'+
  '<div class="card"><div class="seg"><button data-pay="آجل" class="'+(o.pay==='آجل'?'on':'')+'">آجل 30 يوم</button><button data-pay="كاش" class="'+(o.pay==='كاش'?'on':'')+'">كاش</button></div>'+
  '<label class="f">ميعاد التسليم المطلوب<input type="date" id="od" value="'+esc(o.date)+'"></label>'+
  '<label class="f">ملاحظة<textarea id="on">'+esc(o.note)+'</textarea></label></div>'+
  '<div class="card"><div class="row"><span class="sub">الإجمالي</span><span class="sp"></span><b id="otot">'+box+' علبة · '+money(tot)+' ج</b></div>'+
  '<button class="btn" data-a="osend">ابعت للموافقة</button></div>';
}

/* مخازن المنطقة */
function pWh(){
  const r=rep(),m=my();
  if(V.stk){const w=r.whs.find(x=>x.id===V.stk.wid);
    return '<div class="card"><h3>استوك '+esc(w.n)+'</h3><span class="sub">اكتب كل صنف بالعلب. اللي مفيش منه اكتبه 0.</span><div class="list">'+
    D.items.map(it=>'<label class="row" style="gap:8px"><span class="sp">'+esc(it.n)+'</span><input type="number" inputmode="numeric" min="0" data-st="'+esc(it.n)+'" value="'+(V.stk.v[it.n]??'')+'" style="width:96px" aria-label="'+esc(it.n)+'"></label>').join('')+
    '</div><button class="btn" data-a="stsave">ابعته للـ Sales Manager تراجعه</button><button class="btn ghost" data-a="stcancel">رجوع</button></div>'}
  return r.whs.map(w=>{const zeros=D.items.filter(it=>w.stock[it.n]===0),sold=D.items.reduce((a,it)=>a+w.sold[it.n],0),
    pend=m.stocks.find(s=>s.wid===w.id),open=V.whOpen===w.id;
    return '<div class="card"><button class="row" data-wo="'+w.id+'" style="border:0;background:none;padding:0;text-align:start"><div class="t" style="flex:1;display:flex;flex-direction:column"><h3>'+esc(w.n)+'</h3><span class="sub">آخر استوك '+dmy(w.last)+' · بيع الشهر '+sold+' علبة</span></div>'+
    (w.lateStock?'<span class="pill p-bad">استوك متأخر</span>':'')+(zeros.length?'<span class="pill p-warn">'+zeros.length+' صنف صفّر</span>':'')+'</button>'+
    (pend?'<span class="pill p-pri">فيه استوك مستني الـ Sales Manager</span>':'')+
    (open?'<div class="scroll"><table><thead><tr><th>الصنف</th><th>الرصيد</th><th>بيع الشهر</th><th></th></tr></thead><tbody>'+
      D.items.map(it=>{const z=w.stock[it.n]===0,u=m.urges.some(x=>x.wid===w.id&&x.item===it.n);
        return '<tr><td>'+esc(it.n)+'</td><td class="'+(z?'zero':'')+'">'+w.stock[it.n]+'</td><td>'+w.sold[it.n]+'</td><td>'+(z?(u?'<span class="pill p-pri">اتبعت</span>':'<button class="chip" data-urge="'+w.id+'|'+esc(it.n)+'">استعجل</button>'):'')+'</td></tr>'}).join('')+
      '</tbody></table></div><button class="btn ghost" data-stk="'+w.id+'">سجّل استوك جديد</button>':'')+'</div>'}).join('')+
  '<p class="note">البيع والاستوك بالعلب بس، من غير مديونيات ولا تحصيلات.</p>';
}

/* سجلي */
function pLog(){
  const m=my();
  const vs=m.visits.filter(v=>v.end).slice().reverse(),os=m.orders.slice().reverse(),ss=m.stocks.slice().reverse();
  const n=vs.length+os.length+ss.length;
  return '<div class="card"><h3>مستني يتبعت</h3><span class="sub">'+(n?n+' حاجة محفوظة على الجهاز، هتتبعت لوحدها لما نربط السيرفر':'مفيش حاجة')+'</span></div>'+
  (vs.length?'<div class="card"><h3>الزيارات</h3><div class="list">'+vs.map(v=>{const x=client(v.cid),[c,l]=distClass(v.dist);return '<button class="li" data-pv="'+v.id+'"><div class="t"><b>'+esc(x?x.n:'')+'</b><span>'+dmy(v.start)+' · '+hm(v.start)+' · '+v.min+' دقيقة</span></div><span class="pill '+c+'">'+l+'</span></button>'}).join('')+'</div></div>':'')+
  (os.length?'<div class="card"><h3>الأوردرات</h3><div class="list">'+os.map(o=>{const x=client(o.pid);return '<button class="li" data-po="'+o.id+'"><div class="t"><b>'+esc(x?x.n:'')+'</b><span>'+dmy(o.t)+' · '+o.box+' علبة · '+money(o.tot)+' ج · '+o.pay+'</span></div><span class="pill p-warn">مستني موافقة</span></button>'}).join('')+'</div></div>':'')+
  (ss.length?'<div class="card"><h3>الاستوكات</h3><div class="list">'+ss.map(s=>{const w=rep().whs.find(x=>x.id===s.wid);return '<div class="li"><div class="t"><b>'+esc(w?w.n:'')+'</b><span>'+dmy(s.t)+' · '+hm(s.t)+'</span></div><span class="pill p-warn">مستني الـ Sales Manager</span></div>'}).join('')+'</div></div>':'')+
  '<div class="card"><h3>شوف كأنك</h3><span class="sub">للتجربة بس: تشوف الأبليكيشن زي أي شخص مسؤول</span><select id="rp">'+REPS.map(r=>'<option value="'+r.id+'" '+(r.id===S.rep?'selected':'')+'>'+esc(r.n)+' · '+esc(r.area)+'</option>').join('')+'</select>'+
  '<button class="btn red" data-a="wipe">امسح بيانات التجربة</button></div>';
}

/* نوافذ التفاصيل */
function pop(html){close();const p=document.createElement('div');p.className='pop';p.innerHTML='<div class="sheet" role="dialog" aria-modal="true">'+html+'<button class="btn ghost" data-a="close">قفل</button></div>';document.body.appendChild(p);p.addEventListener('click',e=>{if(e.target===p)close()})}
function close(){document.querySelectorAll('.pop').forEach(x=>x.remove())}
function toast(t){const e=document.createElement('div');e.className='toast';e.textContent=t;document.body.appendChild(e);setTimeout(()=>e.remove(),2600)}
function popKey(k){
  const m=my(),t=today();
  if(k==='day'){const d=m.days[t];pop('<h3>بداية اليوم</h3><div class="kv"><span>الوقت</span><b>'+hm(d.t)+'</b><span>اللوكيشن</span><b>'+(d.gps&&!d.gps.err?d.gps.lat.toFixed(5)+' , '+d.gps.lng.toFixed(5):esc(d.gps&&d.gps.err||''))+'</b><span>الدقة</span><b>'+(d.gps&&d.gps.acc?d.gps.acc+' م':'')+'</b></div><p class="note">في الأبليكيشن الحقيقي، المدير بيشوف التأخير عن البلان لو أكتر من 15 دقيقة.</p>');return}
  if(k==='kc'||k==='ka'||k==='kp'){const ty={kc:'clinic',ka:'am',kp:'ph'}[k],vs=m.visits.filter(v=>v.day===t&&v.end&&client(v.cid)&&client(v.cid).type===ty);
    pop('<h3>'+typeName[ty]+' النهارده</h3>'+(vs.length?'<div class="list">'+vs.map(v=>'<div class="li"><div class="t"><b>'+esc(client(v.cid).n)+'</b><span>'+hm(v.start)+' · '+v.min+' دقيقة</span></div></div>').join('')+'</div>':'<p class="sub">لسه مفيش</p>'));return}
  if(k==='vgps'){const v=m.visits.find(v=>!v.end);pop('<h3>لوكيشن الزيارة</h3><div class="kv"><span>المسافة عن العميل</span><b>'+(v.dist!=null?distTxt(v.dist):'—')+'</b><span>الدقة</span><b>'+(v.gps&&v.gps.acc?v.gps.acc+' م':esc(v.gps&&v.gps.err||''))+'</b></div><p class="note">0 لـ 50 م ممتاز، لـ 100 كويس، لـ 150 مقبول، لـ 200 بعيد، وأكتر من 200 برة اللوكيشن. العملاء هنا تجريبيين، فالمسافة هتبان كبيرة لو انت مش في منطقتهم. كشف اللوكيشن المزيف بييجي في الأبليكيشن الحقيقي.</p>');return}
}
function popVisit(id){const v=my().visits.find(x=>x.id===id),x=client(v.cid),[c,l]=distClass(v.dist);
  pop('<h3>'+esc(x.n)+'</h3><div class="kv"><span>اليوم</span><b>'+dmy(v.start)+'</b><span>من</span><b>'+hm(v.start)+'</b><span>لـ</span><b>'+hm(v.end)+'</b><span>المدة</span><b>'+v.min+' دقيقة</b><span>اللوكيشن</span><b><span class="pill '+c+'">'+(v.dist!=null?distTxt(v.dist)+' · ':'')+l+'</span></b><span>المنتجات</span><b>'+(v.prods.map(esc).join('، ')||'—')+'</b><span>العينات</span><b>'+(Object.entries(v.samples).filter(e=>e[1]>0).map(e=>esc(e[0])+' '+e[1]+' علبة').join('، ')||'—')+'</b><span>الكومنت</span><b>'+(esc(v.comment)||'—')+'</b></div>'+(v.min<=1?'<span class="pill p-bad">زيارة دقيقة أو أقل</span>':''))}
function popOrder(id){const o=my().orders.find(x=>x.id===id),x=client(o.pid);
  pop('<h3>أوردر '+esc(x.n)+'</h3><div class="scroll"><table><thead><tr><th>الصنف</th><th>علب</th><th>بونص</th></tr></thead><tbody>'+Object.keys(o.lines).filter(n=>o.lines[n]>0||o.bonus[n]>0).map(n=>'<tr><td>'+esc(n)+'</td><td>'+(o.lines[n]||0)+'</td><td>'+(o.bonus[n]||0)+'</td></tr>').join('')+'</tbody></table></div><div class="kv"><span>الإجمالي</span><b>'+money(o.tot)+' ج</b><span>الدفع</span><b>'+o.pay+'</b><span>التسليم</span><b>'+esc(o.date||'—')+'</b><span>الحالة</span><b>مستني موافقة الـ District Manager</b></div>')}

/* الأفعال */
async function act(a){
  const m=my(),t=today();
  if(a==='reload'){location.reload();return}
  if(a==='close'){close();return}
  if(a==='start'){toast('بياخد اللوكيشن…');const g=await getGPS();m.days[t]={t:Date.now(),gps:g};save();render();toast(g.err?g.err:'اليوم بدأ واللوكيشن اتسجل');return}
  if(a==='unpick'){V.pick=null;render();return}
  if(a==='vstart'){V.busy=true;render();const g=await getGPS(),x=client(V.pick);V.busy=false;
    const dd=g.err?null:dist([g.lat,g.lng],x.loc);
    m.visits.push({id:uid(),cid:x.id,day:t,start:Date.now(),gps:g,dist:dd,prods:[],samples:{},comment:''});
    V.prods=[];V.samples={};V.comment='';V.pick=null;save();render();if(g.err)toast(g.err);return}
  if(a==='vend'){const v=m.visits.find(v=>!v.end);v.end=Date.now();v.min=Math.max(0,Math.round((v.end-v.start)/6e4));v.prods=V.prods.slice();v.samples={...V.samples};v.comment=V.comment;
    V.prods=[];V.samples={};V.comment='';save();S.tab='home';render();toast('الزيارة اتحفظت على الجهاز · '+v.min+' دقيقة');return}
  if(a==='vcancel'){m.visits=m.visits.filter(v=>v.end);V.prods=[];V.samples={};V.comment='';save();render();return}
  if(a==='osend'){const o=V.ord;if(!o.pid){toast('اختار الصيدلية الأول');return}
    let tot=0,box=0;D.items.forEach(it=>{const q=+o.lines[it.n]||0;tot+=q*it.p;box+=q+(+o.bonus[it.n]||0)});
    if(!box){toast('اكتب صنف واحد على الأقل');return}
    m.orders.push({...o,id:uid(),t:Date.now(),day:t,tot,box});V.ord=newOrd();save();S.tab='log';render();toast('الأوردر اتحفظ، ومستني موافقة الـ District Manager');return}
  if(a==='stsave'){const miss=D.items.filter(it=>V.stk.v[it.n]===undefined||V.stk.v[it.n]==='');if(miss.length){toast('فاضل '+miss.length+' صنف، اكتب 0 لو مفيش');return}
    m.stocks.push({id:uid(),wid:V.stk.wid,v:V.stk.v,t:Date.now()});V.stk=null;save();render();toast('الاستوك اتحفظ، ومستني مراجعة الـ Sales Manager');return}
  if(a==='stcancel'){V.stk=null;render();return}
  if(a==='wipe'){pop('<h3>تمسح بيانات التجربة؟</h3><p class="sub">كل الزيارات والأوردرات والاستوكات اللي سجلتها لـ '+esc(rep().n)+' هتتمسح من الجهاز ده.</p><button class="btn red" data-a="wipeok">امسح</button>');return}
  if(a==='wipeok'){delete S.db[S.rep];save();close();render();toast('اتمسحت');return}
}

document.addEventListener('click',e=>{
  const b=e.target.closest('button,[data-go]');if(!b)return;const ds=b.dataset;
  if(ds.tab){S.tab=ds.tab;V.pick=null;save();render();scrollTo(0,0);return}
  if(ds.a){act(ds.a);return}
  if(ds.pop){popKey(ds.pop);return}
  if(ds.go){if(my().visits.some(v=>!v.end)){S.tab='visit';render();toast('خلّص الزيارة المفتوحة الأول');return}V.pick=ds.go;S.tab='visit';save();render();scrollTo(0,0);return}
  if(ds.prod){const n=ds.prod,i=V.prods.indexOf(n);i<0?V.prods.push(n):(V.prods.splice(i,1),delete V.samples[n]);render();return}
  if(ds.s){V.samples[ds.s]=Math.max(0,(+V.samples[ds.s]||0)+ +ds.d);const inp=document.querySelector('[data-si="'+CSS.escape(ds.s)+'"]');if(inp)inp.value=V.samples[ds.s];return}
  if(ds.pay){V.ord.pay=ds.pay;document.querySelectorAll('[data-pay]').forEach(x=>x.classList.toggle('on',x.dataset.pay===ds.pay));return}
  if(ds.wo){V.whOpen=V.whOpen===ds.wo?null:ds.wo;render();return}
  if(ds.urge){const[w,it]=ds.urge.split('|');my().urges.push({wid:w,item:it,t:Date.now()});save();b.outerHTML='<span class="pill p-pri">اتبعت</span>';toast('الاستعجال اتسجل، وهيروح للـ Sales Manager');return}
  if(ds.stk){V.stk={wid:ds.stk,v:{}};render();scrollTo(0,0);return}
  if(ds.pv){popVisit(ds.pv);return}
  if(ds.po){popOrder(ds.po);return}
});
document.addEventListener('input',e=>{
  const t=e.target,ds=t.dataset;
  if(t.id==='vq'){V.q=t.value;const q=V.q.trim(),list=rep().clients.filter(x=>!q||x.n.includes(q)||x.spec.toLowerCase().includes(q.toLowerCase()));$('#vlist').innerHTML=list.map(liClient).join('');return}
  if(t.id==='vc'){V.comment=t.value;return}
  if(ds.si){V.samples[ds.si]=Math.max(0,+t.value||0);return}
  if(ds.ol||ds.ob){const o=V.ord;if(ds.ol)o.lines[ds.ol]=t.value;else o.bonus[ds.ob]=t.value;
    let tot=0,box=0;D.items.forEach(it=>{const q=+o.lines[it.n]||0;tot+=q*it.p;box+=q+(+o.bonus[it.n]||0)});$('#otot').textContent=box+' علبة · '+money(tot)+' ج';return}
  if(t.id==='od'){V.ord.date=t.value;return}
  if(t.id==='on'){V.ord.note=t.value;return}
  if(ds.st){V.stk.v[ds.st]=t.value;return}
});
document.addEventListener('change',e=>{
  const t=e.target;
  if(t.id==='op'){V.ord.pid=t.value;render();return}
  if(t.id==='rp'){S.rep=t.value;V.pick=null;V.ord=null;V.stk=null;save();render();toast('بتشوف دلوقتي كأنك '+rep().n);return}
});
const net=()=>{const p=document.querySelector('[data-k="net"]');if(p){p.className='pill '+(navigator.onLine?'p-ok':'p-warn');p.textContent=navigator.onLine?'فيه نت':'من غير نت'}};
addEventListener('online',net);addEventListener('offline',net);

render();
setTimeout(()=>{const s=$('#spl');s.classList.add('out');setTimeout(()=>s.remove(),400)},900);
if('serviceWorker' in navigator&&location.protocol==='https:'){try{navigator.serviceWorker.register('sw.js').catch(()=>{})}catch(e){}}
}
