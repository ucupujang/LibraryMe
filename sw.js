/* Service worker Rak-nobe: halaman dan ikon tersimpan di HP, sampul Drive disimpan saat pertama dilihat. */
const VERSI="rak-nobe-v1";
const INTI=["./","index.html","manifest.json","ikon/icon-192.png","ikon/icon-512.png","ikon/icon-maskable-512.png","ikon/apple-touch-icon-180.png"];
const GAMBAR="rak-nobe-gambar-v1";
const BATAS_GAMBAR=200;

self.addEventListener("install",e=>{
  e.waitUntil(caches.open(VERSI).then(c=>c.addAll(INTI)).then(()=>self.skipWaiting()));
});
self.addEventListener("activate",e=>{
  e.waitUntil(
    caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==VERSI&&k!==GAMBAR).map(k=>caches.delete(k))))
      .then(()=>self.clients.claim())
  );
});

async function pangkas(cache){
  const ks=await cache.keys();
  for(let i=0;i<ks.length-BATAS_GAMBAR;i++) await cache.delete(ks[i]);
}

self.addEventListener("fetch",e=>{
  const r=e.request;
  if(r.method!=="GET") return;
  const u=new URL(r.url);

  /* Halaman sendiri: tampil dari simpanan, diperbarui di belakang layar */
  if(u.origin===location.origin){
    e.respondWith(
      caches.open(VERSI).then(async c=>{
        const ada=await c.match(r,{ignoreSearch:true});
        const jaringan=fetch(r).then(res=>{ if(res&&res.ok) c.put(r,res.clone()); return res; }).catch(()=>null);
        if(ada){ e.waitUntil(jaringan); return ada; }
        const res=await jaringan;
        return res||(r.mode==="navigate"?c.match("./"):Response.error());
      })
    );
    return;
  }

  /* Sampul (gambar) dari luar: simpan saat pertama dimuat, pakai simpanan jika ada */
  if(r.destination==="image"){
    e.respondWith(
      caches.open(GAMBAR).then(async c=>{
        const ada=await c.match(r);
        if(ada) return ada;
        try{
          const res=await fetch(r);
          if(res&&(res.ok||res.type==="opaque")){ await c.put(r,res.clone()); e.waitUntil(pangkas(c)); }
          return res;
        }catch(err){ return Response.error(); }
      })
    );
  }
  /* Data CSV tidak ditangani di sini: halaman menyimpannya sendiri agar bisa dibandingkan dan diperbarui */
});
