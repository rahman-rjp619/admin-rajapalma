'use strict';
/* Payroll Control Center + HR Analytics. Menggunakan endpoint Code.gs yang sudah terdaftar. */
const csvCell=v=>'"'+String(v==null?'':v).replace(/"/g,'""')+'"';
function unduhCSV(nama,header,rows){
 const isi='\uFEFF'+[header,...rows].map(r=>r.map(csvCell).join(';')).join('\r\n');
 const blob=new Blob([isi],{type:'text/csv;charset=utf-8;'}),url=URL.createObjectURL(blob),a=h('a',{href:url,download:nama});
 document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);
}
const arrData=r=>Array.isArray(r)?r:(r&&Array.isArray(r.data)?r.data:(r&&Array.isArray(r.daftar)?r.daftar:(r&&Array.isArray(r.riwayat)?r.riwayat:[])));
const angka=v=>{const n=Number(v);return Number.isFinite(n)?n:0};
const nominal=x=>angka(x.total_nominal!=null?x.total_nominal:angka(x.nominal_gaji)+angka(x.nominal_lembur));
const namaOrang=x=>x.nama||x.namaKaryawan||x.karyawan||x.noAbsen||x.no_absen||'Tanpa nama';

R.rekapan=async v=>{
 const [a,b]=bulan(),range=rentang(a,b),root=h('div'),tabs=h('div',{class:'tb tabs'}),calc=h('div'),hist=h('div');
 let preview=[],validasi=[],periodeLabel='';
 const btnHitung=h('button',{class:'b p',on:{click:muatPreview}},'Hitung preview');
 const btnSimpan=h('button',{class:'b',disabled:true,on:{click:simpanSnapshot}},'Simpan snapshot');
 const btnCSV=h('button',{class:'b',disabled:true,on:{click:()=>eksporPreview()}},'Ekspor CSV');
 const summary=h('div'),detail=h('div');
 function tabAktif(k){tabAktifState=k;calc.hidden=k!=='hitung';hist.hidden=k!=='riwayat';tabs.replaceChildren(...[['hitung','Kalkulasi'],['riwayat','Riwayat snapshot']].map(([id,label])=>h('button',{class:'b '+(k===id?'p':''),on:{click:()=>{tabAktif(id);if(id==='riwayat')muatRiwayat()}},label})));}
 let tabAktifState='hitung';
 function auditBaris(rows){const out=[],seen=new Set();let duplikat=0,nominalInvalid=0,identitasKosong=0,totalMismatch=0;
  rows.forEach((x,i)=>{const id=String(x.id_karyawan||x.noAbsen||x.no_absen||x.nip||x.nama||'').trim().toLowerCase();if(!id)identitasKosong++;else if(seen.has(id))duplikat++;else seen.add(id);
   ['nominal_gaji','nominal_lembur','total_nominal'].forEach(k=>{if(x[k]!=null&&x[k]!==''&&(!Number.isFinite(Number(x[k]))||Number(x[k])<0))nominalInvalid++});
   if(x.total_nominal!=null&&Math.abs(angka(x.total_nominal)-(angka(x.nominal_gaji)+angka(x.nominal_lembur)))>1)totalMismatch++;
  });
  if(!rows.length)out.push({level:'bad',msg:'Preview kosong. Tidak ada data untuk disimpan.'});
  if(identitasKosong)out.push({level:'bad',msg:identitasKosong+' baris tidak memiliki identitas karyawan yang dapat dikenali.'});
  if(duplikat)out.push({level:'bad',msg:duplikat+' identitas karyawan terduplikasi pada hasil preview.'});
  if(nominalInvalid)out.push({level:'bad',msg:nominalInvalid+' nilai nominal tidak valid atau negatif.'});
  if(totalMismatch)out.push({level:'wr',msg:totalMismatch+' baris memiliki total yang berbeda dari gaji + lembur.'});
  if(!out.length)out.push({level:'ok',msg:'Pemeriksaan dasar lolos: identitas, duplikasi, dan nominal.'});
  return out;
 }
 async function muatPreview(){
  if(!range.i1.value||!range.i2.value||range.i1.value>range.i2.value)return toast('Rentang tanggal tidak valid.',1);
  periodeLabel=range.i1.value+' s.d. '+range.i2.value;btnHitung.disabled=true;btnSimpan.disabled=true;btnCSV.disabled=true;
  summary.replaceChildren(h('p',{class:'mut'},' > MENGHITUNG KOMPONEN PAYROLL...'));
  try{const r=await api('portalRekapanPreview',{dari:range.i1.value,sampai:range.i2.value});preview=arrData(r);validasi=auditBaris(preview);
   const g=preview.reduce((s,x)=>s+angka(x.nominal_gaji),0),le=preview.reduce((s,x)=>s+angka(x.nominal_lembur),0),grand=preview.reduce((s,x)=>s+nominal(x),0);
   const masalah=validasi.filter(x=>x.level==='bad').length;
   summary.replaceChildren(h('div',{class:'kp'},kpi('Karyawan',preview.length),kpi('Total gaji',rp(g)),kpi('Total lembur',rp(le)),kpi('Estimasi payroll',rp(grand))),
    card('Pemeriksaan sebelum pengesahan',h('p',{class:'mut'},'Periode: '+periodeLabel),...validasi.map(x=>h('p',{class:x.level==='bad'?'bad':x.level==='wr'?'wr':'ok'},(x.level==='ok'?'[PASS] ':x.level==='bad'?'[BLOCKER] ':'[WARN] ')+x.msg)),
     h('p',{class:'mut'},'Pemeriksaan ini berbasis kolom yang dikembalikan preview. Kelengkapan fingerprint dan absensi sumber belum dapat dipastikan jika backend tidak mengirimkan indikatornya.')));
   detail.replaceChildren(tbl(['Nama','Divisi','Status','Hari dibayar','Gaji pokok','Jam lembur','Nominal lembur','Total'],preview.map(x=>[namaOrang(x),x.divisi,x.status,x.tanpa_gaji_harian?'—':x.hari_dibayar,rp(x.nominal_gaji),angka(x.jam_lembur).toFixed(2),rp(x.nominal_lembur),rp(nominal(x))])));
   btnSimpan.disabled=!preview.length;btnCSV.disabled=!preview.length;
  }catch(e){summary.replaceChildren(h('p',{class:'err'},e.message))}finally{btnHitung.disabled=false}
 }
 function eksporPreview(){unduhCSV('RJP-payroll-preview-'+range.i1.value+'_'+range.i2.value+'.csv',['Nama','Divisi','Status','Hari dibayar','Gaji pokok','Jam lembur','Nominal lembur','Total'],preview.map(x=>[namaOrang(x),x.divisi,x.status,x.hari_dibayar,x.nominal_gaji,x.jam_lembur,x.nominal_lembur,nominal(x)]));}
 async function simpanSnapshot(){if(!preview.length)return;if(validasi.some(x=>x.level==='bad')&&!confirm('Masih ada blocker pada pemeriksaan dasar. Tetap lanjutkan hanya jika sudah diverifikasi di sumber data. Lanjut?'))return;
  if(!confirm('Simpan snapshot payroll '+periodeLabel+'? Data akan tersedia untuk karyawan sesuai mekanisme backend.'))return;
  btnSimpan.disabled=true;try{const r=await api('portalRekapanHitungSimpan',{dari:range.i1.value,sampai:range.i2.value});toast(r.pesan||'Snapshot payroll tersimpan.');await muatRiwayat()}catch(e){toast(e.message,1)}finally{btnSimpan.disabled=false}
 }
 async function muatRiwayat(){hist.replaceChildren(h('p',{class:'mut'},'> MENGAMBIL ARSIP SNAPSHOT...'));
  try{const r=await api('portalRekapanRiwayatList'),rows=arrData(r);const keys=rows.length?Object.keys(rows[0]):[];
   if(!rows.length){hist.replaceChildren(h('p',{class:'mut'},'Belum ada riwayat snapshot atau backend mengembalikan daftar kosong.'));return}
   const idKey=['id','id_run','runId','idRun','run_id'].find(k=>keys.includes(k));
   const cols=['periode','dari','sampai','bulan','tahun','dibuat','tanggal','jumlahKaryawan','jumlah_karyawan','total','grandTotal','grand_total','status'].filter(k=>keys.includes(k));
   const rowsUI=rows.map(x=>{const cells=cols.map(k=>/total|nominal/i.test(k)?rp(x[k]):(x[k] instanceof Object?JSON.stringify(x[k]):x[k]));if(idKey)cells.push(h('button',{class:'b s',on:{click:()=>detailSnapshot(x[idKey])}},'Detail'));return cells});
   hist.replaceChildren(h('p',{class:'mut'},rows.length+' snapshot ditemukan. Kolom ditampilkan mengikuti struktur respons backend.'),tbl([...cols,...(idKey?['Aksi']:[])],rowsUI),h('button',{class:'b',on:{click:muatRiwayat}},'Muat ulang'));
  }catch(e){hist.replaceChildren(h('p',{class:'err'},'Riwayat snapshot tidak dapat dimuat: '+e.message),h('button',{class:'b',on:{click:muatRiwayat}},'Coba lagi'))}
 }
 async function detailSnapshot(id){try{const r=await api('portalRekapanRiwayatDetail',{id});const payload=r.data||r.detail||r;const pre=h('pre',{style:'white-space:pre-wrap;overflow-wrap:anywhere;max-height:55vh;overflow:auto;font-size:12px'},JSON.stringify(payload,null,2));modal('Detail snapshot · '+id,pre)}catch(e){toast('Detail snapshot gagal dibuka: '+e.message,1)}}
 tabAktif('hitung');calc.append(h('div',{class:'tb'},range.i1,range.i2,btnHitung,btnSimpan,btnCSV),summary,detail);hist.hidden=true;
 root.append(tabs,calc,hist);v.append(root);await muatPreview();
};

R.analytics=async v=>{
 const [a,b]=bulan(),range=rentang(a,b),qDiv=h('select',{},h('option',{value:''},'Semua divisi')),box=h('div'),controls=h('div',{class:'tb'}),reload=h('button',{class:'b p',on:{click:muat}},'Refresh analitik'),exportBtn=h('button',{class:'b',on:{click:ekspor},disabled:true},'Ekspor CSV');
 let abs=[],lembur=[],pegawai=[],pay=[],divisi=[];
 try{const d=await api('portalDivisiDaftar');divisi=d.divisi||[]}catch(e){}
 qDiv.replaceChildren(h('option',{value:''},'Semua divisi'),...divisi.map(d=>h('option',{value:d},d)));
 function filterPeg(x){return !qDiv.value||String(x.divisi||'').toLowerCase()===qDiv.value.toLowerCase()}
 function muat(){return load()}
 async function load(){if(!range.i1.value||!range.i2.value||range.i1.value>range.i2.value)return toast('Rentang tanggal tidak valid.',1);
  box.replaceChildren(h('p',{class:'mut'},'> ANALYZING HR DATA STREAM...'));reload.disabled=true;exportBtn.disabled=true;
  const req=await Promise.allSettled([
   api('portalAbsensiAdminDaftar',{dari:range.i1.value,sampai:range.i2.value,cari:''}),
   api('portalLemburDaftar',{cari:'',divisi:'',dari:range.i1.value,sampai:range.i2.value}),
   api('karyawanDaftar'),api('portalRekapanPreview',{dari:range.i1.value,sampai:range.i2.value}),api('approvalJumlahMenunggu')
  ]);
  const val=i=>req[i].status==='fulfilled'?req[i].value:{};
  abs=arrData(val(0));lembur=arrData(val(1));pegawai=arrData(val(2).daftar||val(2));pay=arrData(val(3));
  const approval=val(4).jumlah||0,active=pegawai.filter(x=>x.aktif).filter(filterPeg),att=abs.filter(filterPeg),status={};
  att.forEach(x=>{const s=String(x.status||'Tidak diketahui');status[s]=(status[s]||0)+1});
  const byDiv={};active.forEach(x=>{const d=x.divisi||'Tanpa divisi';byDiv[d]=(byDiv[d]||0)+1});
  const overtime={};lembur.forEach(x=>{if(!filterPeg(x))return;const key=x.no_absen||x.noAbsen||x.nama,o=overtime[key]||(overtime[key]={nama:namaOrang(x),divisi:x.divisi,jam:0,hari:0});(x.rincian_harian||[]).forEach(y=>{const t=dt(y.tanggal),j=angka(y.jam);if(t>=range.i1.value&&t<=range.i2.value&&j>0){o.jam+=j;o.hari++}})});
  const top=Object.values(overtime).filter(x=>x.jam>0).sort((x,y)=>y.jam-x.jam),pg=pay.filter(filterPeg),totalGaji=pg.reduce((s,x)=>s+angka(x.nominal_gaji),0),totalLembur=pg.reduce((s,x)=>s+angka(x.nominal_lembur),0);
  const rejected=req.map((x,i)=>x.status==='rejected'?['Absensi','Lembur','Karyawan','Preview payroll','Approval'][i]+': '+(x.reason&&x.reason.message||'gagal dimuat'):null).filter(Boolean);
  box.replaceChildren(h('div',{class:'kp'},kpi('Karyawan aktif',active.length),kpi('Catatan absensi',att.length),kpi('Jam lembur',top.reduce((s,x)=>s+x.jam,0).toFixed(1)),kpi('Approval menunggu',approval),kpi('Estimasi payroll',rp(totalGaji+totalLembur))),
   h('div',{class:'g2'},card('Komposisi status absensi',donut(Object.entries(status).map(([l,n],i)=>({l,v:n,c:['var(--ac)','var(--wr)','var(--c2)','var(--er)'][i%4]})))),card('Headcount per divisi',bars(Object.entries(byDiv).sort((x,y)=>y[1]-x[1]).slice(0,10).map(([l,n])=>({l:l.slice(0,9),v:n}))))),
   card('Lembur tertinggi',tbl(['Nama','Divisi','Hari lembur','Jam'],top.slice(0,20).map(x=>[x.nama,x.divisi,x.hari,x.jam.toFixed(2)]))),
   card('Catatan interpretasi',h('p',{class:'mut'},'Analitik dihitung dari data yang dikembalikan endpoint untuk periode terpilih. Keterlambatan, tingkat kehadiran per hari kerja, dan biaya lembur per divisi belum dihitung karena definisi jadwal/kalender dan skema nominal sumber belum tersedia secara eksplisit pada kontrak frontend ini.')),
   rejected.length?h('p',{class:'wr'},'Sebagian sumber gagal dimuat: '+rejected.join(' | ')):null);
  exportBtn.disabled=!att.length&&!top.length;reload.disabled=false;
 }
 function ekspor(){unduhCSV('RJP-HR-Analytics-'+range.i1.value+'_'+range.i2.value+'.csv',['Jenis','Nama','Divisi','Tanggal / Hari','Status / Jam'],[
  ...abs.map(x=>['Absensi',namaOrang(x),x.divisi,x.tanggal,x.status]),
  ...Object.values((()=>{const o={};lembur.forEach(x=>{const k=x.no_absen||x.noAbsen||x.nama;o[k]||(o[k]={nama:namaOrang(x),divisi:x.divisi,jam:0,hari:0});(x.rincian_harian||[]).forEach(y=>{const j=angka(y.jam);if(j>0){o[k].jam+=j;o[k].hari++}})});return o})()).map(x=>['Lembur',x.nama,x.divisi,x.hari,x.jam.toFixed(2)])
 ]);}
 controls.append(range.i1,range.i2,qDiv,reload,exportBtn);[range.i1,range.i2,qDiv].forEach(x=>x.addEventListener('change',load));v.append(controls,box);await load();
};
