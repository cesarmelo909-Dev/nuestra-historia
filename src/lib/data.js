import { supabase, STORAGE_BUCKET } from "./supabase";
import * as tus from "tus-js-client";

// crypto.randomUUID() solo está disponible en contextos seguros (HTTPS o localhost).
// La web de pruebas abierta desde el teléfono usa HTTP + IP local, así que
// generamos un UUID compatible con ese entorno mediante getRandomValues().
function createUploadId(){
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") return crypto.randomUUID();
  if (typeof crypto !== "undefined" && typeof crypto.getRandomValues === "function") {
    const bytes = new Uint8Array(16);
    crypto.getRandomValues(bytes);
    bytes[6] = (bytes[6] & 0x0f) | 0x40;
    bytes[8] = (bytes[8] & 0x3f) | 0x80;
    const hex = [...bytes].map((b) => b.toString(16).padStart(2, "0"));
    return `${hex.slice(0,4).join("")}-${hex.slice(4,6).join("")}-${hex.slice(6,8).join("")}-${hex.slice(8,10).join("")}-${hex.slice(10,16).join("")}`;
  }
  // Último recurso para navegadores antiguos sin Web Crypto.
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
    const r = Math.random() * 16 | 0;
    return (c === "x" ? r : (r & 0x3 | 0x8)).toString(16);
  });
}
async function signed(path){
  if(!path)return null;
  const key=`nh:signed:${path}`;
  try {
    const cached=JSON.parse(localStorage.getItem(key)||"null");
    if(cached?.url && cached.expiresAt>Date.now()+60*60*1000) return cached.url;
  } catch {}
  const {data,error}=await supabase.storage.from(STORAGE_BUCKET).createSignedUrl(path,60*60*24*30);
  if(error)throw error;
  const url=data?.signedUrl||null;
  if(url) try { localStorage.setItem(key,JSON.stringify({url,expiresAt:Date.now()+29*24*60*60*1000})); } catch {}
  return url;
}
async function photo(row){
  if(!row)return null;
  const source=row.gallery_photos||row;
  const paths=[source.optimized_storage_path,source.storage_path].filter((value,index,array)=>value&&array.indexOf(value)===index);
  let url=null;
  let lastError=null;
  // Una ruta ausente no debe impedir que se cargue toda la aplicación.
  // Primero intenta la versión optimizada y, si no existe, el original.
  for(const path of paths){
    try{url=await signed(path);if(url)break;}catch(error){lastError=error;}
  }
  if(!url)url=row.url||source.url||null;
  if(!url&&lastError)console.warn("No se pudo generar una URL para la fotografía",{id:source.id,optimized_storage_path:source.optimized_storage_path,storage_path:source.storage_path,error:lastError});
  return {...row,original_storage_path:source.storage_path||null,url};
}
export async function loadAll(){const [t,m,g,a,s]=await Promise.all([supabase.from("timeline_entries").select("*,timeline_photos(*,gallery_photos(*))").order("year").order("month_number").order("day_number"),supabase.from("music_albums").select("*,gallery_photos:gallery_photos!music_albums_cover_gallery_photo_id_fkey(*)").order("created_at"),supabase.from("gallery_photos").select("*").order("created_at",{ascending:false}),supabase.from("photo_albums").select("*,photo_album_items(*,gallery_photos(*))").order("created_at",{ascending:false}),supabase.from("site_images").select("*,gallery_photos(*)")]);const err=t.error||m.error||g.error||a.error||s.error;if(err)throw err;const timeline=await Promise.all((t.data||[]).map(async e=>{const rows=(e.timeline_photos||[]).sort((x,y)=>x.position-y.position);const ps=await Promise.all(rows.map(photo));return {...e,photos:ps.map(x=>x?.url).filter(Boolean),photo_ids:rows.map(x=>x.gallery_photo_id).filter(Boolean)}}));const gallery=await Promise.all((g.data||[]).map(photo));const music=await Promise.all((m.data||[]).map(async x=>({...x,cover_url:x.cover_gallery_photo_id?(await photo(x.gallery_photos))?.url:(x.cover_path?await signed(x.cover_path):x.cover_url)})));const photoAlbums=await Promise.all((a.data||[]).map(async x=>({...x,photos:await Promise.all((x.photo_album_items||[]).sort((p,q)=>(p.position||0)-(q.position||0)).map(i=>photo(i.gallery_photos)))})));const siteImages={};for(const x of s.data||[])siteImages[x.section_key]=(await photo(x.gallery_photos))?.url;return {timeline,music,gallery,photoAlbums,siteImages};}
async function normalizeImageFile(file){
  const originalName=file.name||"fotografia";
  const name=originalName.toLowerCase();
  const type=(file.type||"").toLowerCase();
  const hasHeicExtension=/\.(heic|heif)$/i.test(name);
  const hasHeicMime=type==="image/heic"||type==="image/heif"||type==="image/heic-sequence"||type==="image/heif-sequence";

  // Algunos iPhone/navegadores entregan un archivo con extensión .heic,
  // pero cuyo contenido ya fue convertido/entregado como JPEG.
  if(hasHeicExtension && type==="image/jpeg"){
    return new File([file],originalName.replace(/\.(heic|heif)$/i,".jpg"),{type:"image/jpeg",lastModified:file.lastModified||Date.now()});
  }
  if(!hasHeicExtension&&!hasHeicMime)return file;

  try{
    const module=await import("heic2any");
    const heic2any=module.default||module;
    const converted=await heic2any({blob:file,toType:"image/jpeg",quality:0.88});
    const blob=Array.isArray(converted)?converted[0]:converted;
    const safeName=originalName.replace(/\.(heic|heif)$/i,"")||"fotografia";
    return new File([blob],`${safeName}.jpg`,{type:"image/jpeg",lastModified:Date.now()});
  }catch(error){
    // heic2any devuelve ERR_USER cuando el navegador ya puede leer el
    // contenido como JPEG. En ese caso basta con corregir nombre y MIME.
    const message=String(error?.message||error||"");
    if(/already browser readable.*image\/jpeg/i.test(message)){
      return new File([file],originalName.replace(/\.(heic|heif)$/i,".jpg"),{type:"image/jpeg",lastModified:file.lastModified||Date.now()});
    }
    throw new Error(`No se pudo convertir “${originalName}” desde HEIC a JPG. Detalle: ${message||"formato no compatible"}`);
  }
}
export async function uploadImage(file){
  const normalized=await normalizeImageFile(file);
  const ext=(normalized.name.split(".").pop()||"jpg").toLowerCase().replace(/[^a-z0-9]/g,"")||"jpg";
  const path=`${createUploadId()}.${ext}`;
  const {error}=await supabase.storage.from(STORAGE_BUCKET).upload(path,normalized,{upsert:false,contentType:normalized.type||"image/jpeg"});
  if(error)throw error;
  return path;
}
const MAX_IMAGE_BYTES=40*1024*1024;
async function resumableUpload(path,file){
  const {data:{session},error}=await supabase.auth.getSession();
  if(error)throw error;
  if(!session?.access_token)throw new Error("Tu sesión expiró. Inicia sesión nuevamente.");
  const projectUrl=import.meta.env.VITE_SUPABASE_URL;
  const projectRef=new URL(projectUrl).hostname.split(".")[0];
  return new Promise((resolve,reject)=>{
    const upload=new tus.Upload(file,{endpoint:`https://${projectRef}.storage.supabase.co/storage/v1/upload/resumable`,retryDelays:[0,1000,3000,5000,10000,20000],chunkSize:6*1024*1024,headers:{authorization:`Bearer ${session.access_token}`,"x-upsert":"false"},metadata:{bucketName:STORAGE_BUCKET,objectName:path,contentType:file.type||"application/octet-stream",cacheControl:"3600"},onError:reject,onSuccess:resolve});
    upload.findPreviousUploads().then(previous=>{if(previous.length)upload.resumeFromPreviousUpload(previous[0]);upload.start();}).catch(reject);
  });
}
async function makeOptimizedImage(file){
  if(!file.type.startsWith("image/"))return file;
  const bitmap=await createImageBitmap(file);
  const max=2200,scale=Math.min(1,max/Math.max(bitmap.width,bitmap.height));
  if(scale===1&&file.size<2*1024*1024){bitmap.close();return file;}
  const canvas=document.createElement("canvas");canvas.width=Math.round(bitmap.width*scale);canvas.height=Math.round(bitmap.height*scale);
  canvas.getContext("2d",{alpha:false}).drawImage(bitmap,0,0,canvas.width,canvas.height);bitmap.close();
  const blob=await new Promise(resolve=>canvas.toBlob(resolve,"image/jpeg",0.84));
  if(!blob)throw new Error(`No se pudo optimizar ${file.name}.`);
  return new File([blob],`${file.name.replace(/\.[^.]+$/," ").trim()||"fotografia"}-web.jpg`,{type:"image/jpeg",lastModified:Date.now()});
}
export async function addGalleryPhotos(files){
  const rows=[];
  for(const file of files){
    if(!file.type.startsWith("image/")&&!/\.(heic|heif)$/i.test(file.name||""))throw new Error(`“${file.name}” no parece ser una imagen compatible.`);
    if(file.size>MAX_IMAGE_BYTES)throw new Error(`${file.name} supera el límite de 40 MB.`);
    const normalized=await normalizeImageFile(file);
    const optimized=await makeOptimizedImage(normalized);
    const originalPath=`${createUploadId()}.${(normalized.name.split(".").pop()||"jpg").toLowerCase()}`;
    const optimizedPath=`${createUploadId()}.jpg`;
    await resumableUpload(originalPath,normalized);
    try{await resumableUpload(optimizedPath,optimized);}catch(error){await supabase.storage.from(STORAGE_BUCKET).remove([originalPath]);throw error;}
    rows.push({storage_path:originalPath,optimized_storage_path:optimizedPath,url:null,caption:file.name.replace(/\.[^.]+$/," ").trim()});
  }
  const {error}=await supabase.from("gallery_photos").insert(rows);
  if(error)throw error;
}
export async function addTimelineEntry({title,description,month,day,year,photoIds=[],songTitle,artist,spotifyUrl,youtubeUrl}){const n=Number(month),{data,error}=await supabase.from("timeline_entries").insert({title,description,month_number:n,day_number:Number(day)||1,month_name:new Date(Number(year),n-1).toLocaleString("es",{month:"long"}),year:Number(year),song_title:songTitle||null,artist:artist||null,spotify_url:spotifyUrl||null,youtube_url:youtubeUrl||null}).select().single();if(error)throw error;if(photoIds.length){const {error:e}=await supabase.from("timeline_photos").insert(photoIds.map((gallery_photo_id,position)=>({timeline_entry_id:data.id,gallery_photo_id,position,url:null,storage_path:null})));if(e)throw e;}}
export async function updateTimelineEntry(id,{title,description,month,day,year,photoIds,songTitle,artist,spotifyUrl,youtubeUrl}){const n=Number(month),{error}=await supabase.from("timeline_entries").update({title,description,month_number:n,day_number:Number(day)||1,month_name:new Date(Number(year),n-1).toLocaleString("es",{month:"long"}),year:Number(year),song_title:songTitle||null,artist:artist||null,spotify_url:spotifyUrl||null,youtube_url:youtubeUrl||null}).eq("id",id);if(error)throw error;if(photoIds){const {error:d}=await supabase.from("timeline_photos").delete().eq("timeline_entry_id",id);if(d)throw d;if(photoIds.length){const {error:e}=await supabase.from("timeline_photos").insert(photoIds.map((gallery_photo_id,position)=>({timeline_entry_id:id,gallery_photo_id,position,url:null,storage_path:null})));if(e)throw e;}}}
export async function deleteTimelineEntry(id){const {error}=await supabase.from("timeline_entries").delete().eq("id",id);if(error)throw error;}
export async function deleteGalleryPhoto(p){const q=await Promise.all([supabase.from("timeline_photos").select("timeline_entries(title)").eq("gallery_photo_id",p.id),supabase.from("photo_album_items").select("photo_albums(title)").eq("gallery_photo_id",p.id),supabase.from("music_albums").select("title").eq("cover_gallery_photo_id",p.id),supabase.from("site_images").select("label").eq("gallery_photo_id",p.id)]);const e=q.find(x=>x.error)?.error;if(e)throw e;const refs=[];q[0].data?.forEach(x=>refs.push(`Recuerdo: ${x.timeline_entries?.title}`));q[1].data?.forEach(x=>refs.push(`Álbum fotográfico: ${x.photo_albums?.title}`));q[2].data?.forEach(x=>refs.push(`Álbum musical: ${x.title}`));q[3].data?.forEach(x=>refs.push(x.label));if(refs.length)throw new Error(`No se puede eliminar. Esta imagen está en uso: ${refs.join("; ")}. Sustituye o quita las referencias primero.`);const paths=[p.storage_path,p.optimized_storage_path].filter(Boolean);if(paths.length){const {error:x}=await supabase.storage.from(STORAGE_BUCKET).remove(paths);if(x)throw x;}const {error}=await supabase.from("gallery_photos").delete().eq("id",p.id);if(error)throw error;}
export async function addMusicAlbum(values,photoId){const {error}=await supabase.from("music_albums").insert({...values,cover_gallery_photo_id:photoId||null,cover_path:null,cover_url:null});if(error)throw error;}
export async function updateMusicAlbum(id,values,photoId){const payload={...values};if(photoId!==undefined){payload.cover_gallery_photo_id=photoId||null;payload.cover_path=null;payload.cover_url=null;}const {error}=await supabase.from("music_albums").update(payload).eq("id",id);if(error)throw error;}
export async function updateMusicAlbumCover(id,photoId){const {error}=await supabase.from("music_albums").update({cover_gallery_photo_id:photoId,cover_path:null,cover_url:null}).eq("id",id);if(error)throw error;}
export async function createPhotoAlbum(title,description){const {error}=await supabase.from("photo_albums").insert({title,description});if(error)throw error;}
export async function updatePhotoAlbum(id,title,description){const {error}=await supabase.from("photo_albums").update({title,description}).eq("id",id);if(error)throw error;}
export async function deletePhotoAlbum(id){const {error}=await supabase.from("photo_albums").delete().eq("id",id);if(error)throw error;}
export async function setPhotoAlbumPhotos(id,ids){const {error}=await supabase.from("photo_album_items").delete().eq("photo_album_id",id);if(error)throw error;if(ids.length){const {error:e}=await supabase.from("photo_album_items").insert(ids.map((gallery_photo_id,position)=>({photo_album_id:id,gallery_photo_id,position})));if(e)throw e;}}
export async function setSiteImage(key,label,id){const {error}=await supabase.from("site_images").upsert({section_key:key,label,gallery_photo_id:id},{onConflict:"section_key"});if(error)throw error;}

export async function deleteMusicAlbum(id){const {error}=await supabase.from("music_albums").delete().eq("id",id);if(error)throw error;}


// Diario privado: las fotografías se reutilizan desde la biblioteca central.
export async function loadDiaryEntries(){
  const {data,error}=await supabase.from("diary_entries").select("*,gallery_photos(*)").order("entry_date",{ascending:true}).order("entry_number",{ascending:true});
  if(error)throw error;
  return Promise.all((data||[]).map(async row=>({...row,photo:row.gallery_photos?await photo(row.gallery_photos):null})));
}
export async function createDiaryEntry(payload){
  const {error}=await supabase.from("diary_entries").insert(payload);
  if(error)throw error;
}
export async function updateDiaryEntry(id,payload){
  const {error}=await supabase.from("diary_entries").update(payload).eq("id",id);
  if(error)throw error;
}
export async function deleteDiaryEntry(id){
  const {error}=await supabase.from("diary_entries").delete().eq("id",id);
  if(error)throw error;
}
