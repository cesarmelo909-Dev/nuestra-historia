import { useEffect, useMemo, useRef, useState } from "react";
import { Plus, ArrowDown, ArrowUpRight, Disc3, ImagePlus, Layers, X, Heart, LogOut, LockKeyhole, Trash2, Pencil, BookHeart } from "lucide-react";
import BottomNav from "./components/BottomNav";
import TimelineCard from "./components/TimelineCard";
import PhotoViewer from "./components/PhotoViewer";
import UploadModal from "./components/UploadModal";
import EditTimelineModal from "./components/EditTimelineModal";
import { demoTimeline, demoMusic, demoGallery } from "./data/demo";
import { isSupabaseConfigured, supabase } from "./lib/supabase";
import { loadAll, addTimelineEntry, updateTimelineEntry, deleteTimelineEntry, addGalleryPhotos, deleteGalleryPhoto, addMusicAlbum, updateMusicAlbum, deleteMusicAlbum, updateMusicAlbumCover, createPhotoAlbum, updatePhotoAlbum, deletePhotoAlbum, setPhotoAlbumPhotos, setSiteImage } from "./lib/data";
import PhotoLibraryPicker from "./components/PhotoLibraryPicker";
import GalleryUploadModal from "./components/GalleryUploadModal";
import DiarySection from "./components/DiarySection";

const ADMIN_ID = "2357d434-cdc2-471a-b56e-3e5ebd4fbc66";
const months = ["Enero","Febrero","Marzo","Abril","Mayo","Junio","Julio","Agosto","Septiembre","Octubre","Noviembre","Diciembre"];

export default function App() {
  const [session, setSession] = useState(null);
  const [authReady, setAuthReady] = useState(!isSupabaseConfigured);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loginBusy, setLoginBusy] = useState(false);
  const [loginError, setLoginError] = useState("");
  const [active, setActive] = useState("home");
  const [data, setData] = useState({ timeline: [], music: [], gallery: [], photoAlbums: [], siteImages: {} });
  const [contentLoading, setContentLoading] = useState(false);
  const [loadingPhrase, setLoadingPhrase] = useState(0);
  const [modal, setModal] = useState(() => { try { return Boolean(localStorage.getItem("nuestra-historia:draft:new-timeline")); } catch { return false; } });
  const [editingItem, setEditingItem] = useState(null);
  const [viewer, setViewer] = useState(null);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [galleryTab, setGalleryTab] = useState("photos");
  const [albumForm, setAlbumForm] = useState(() => { try { return Boolean(localStorage.getItem("nuestra-historia:draft:photo-album")); } catch { return false; } });
  const [albumTitle, setAlbumTitle] = useState(() => { try { return JSON.parse(localStorage.getItem("nuestra-historia:draft:photo-album")||"null")?.title || ""; } catch { return ""; } });
  const [albumDescription, setAlbumDescription] = useState(() => { try { return JSON.parse(localStorage.getItem("nuestra-historia:draft:photo-album")||"null")?.description || ""; } catch { return ""; } });
  const [musicForm, setMusicForm] = useState(() => { try { return Boolean(localStorage.getItem("nuestra-historia:draft:music-new")); } catch { return false; } });
  const [albumEditing, setAlbumEditing] = useState(null);
  const [heroPicker, setHeroPicker] = useState(false);
  const [heroSelection, setHeroSelection] = useState([]);
  const [photoAlbumEditing, setPhotoAlbumEditing] = useState(null);
  const [photoAlbumDetailsId, setPhotoAlbumDetailsId] = useState(null);
  const [pendingFiles, setPendingFiles] = useState(null);
  const [photoAlbumForm, setPhotoAlbumForm] = useState(null);
  const noticeTimer = useRef(null);
  const [musicEditing, setMusicEditing] = useState(null);
  const isAdmin = session?.user?.id === ADMIN_ID;

  useEffect(() => {
    if (!isSupabaseConfigured) return;
    supabase.auth.getSession().then(({ data }) => { setSession(data.session); setAuthReady(true); });
    const { data: listener } = supabase.auth.onAuthStateChange((_event, nextSession) => { setSession(nextSession); setAuthReady(true); });
    return () => listener.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (!notice) return;
    if (noticeTimer.current) clearTimeout(noticeTimer.current);
    noticeTimer.current = setTimeout(() => setNotice(""), 5000);
    return () => { if (noticeTimer.current) clearTimeout(noticeTimer.current); };
  }, [notice]);

  // No restauramos la posición de scroll ni el estado global de la página.
  // Cada formulario conserva su propio borrador en localStorage, igual que
  // el formulario de línea de tiempo. Esto evita dejar la página bloqueada
  // en una posición antigua al volver desde otra aplicación.
  useEffect(() => {
    try { sessionStorage.removeItem("nuestra-historia:page-state"); } catch {}
  }, []);

  async function login(e) {
    e.preventDefault(); setLoginBusy(true); setLoginError("");
    const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
    if (error) setLoginError("No pudimos validar el acceso. Revisa el correo y la contraseña.");
    setLoginBusy(false);
  }
  async function logout() { await supabase.auth.signOut(); setData({ timeline: [], music: [], gallery: [], photoAlbums: [] }); }

  async function refresh() {
    if (!isSupabaseConfigured || !session) return;
    setContentLoading(true);
    try { setData(await loadAll()); }
    catch (e) { setNotice("No se pudieron cargar los datos. Verifica las políticas RLS y la migración SQL."); console.error(e); }
    finally { setContentLoading(false); }
  }
  useEffect(() => { if (session) refresh(); }, [session]);
  useEffect(() => {
    if (!session || !data.timeline.length || editingItem) return;
    try {
      const id = localStorage.getItem("nuestra-historia:draft:active-edit-id");
      if (id) {
        const item = data.timeline.find(entry => String(entry.id) === id);
        if (item) setEditingItem(item);
        else localStorage.removeItem("nuestra-historia:draft:active-edit-id");
      }
    } catch (error) { console.warn("No se pudo recuperar el borrador de edición", error); }
  }, [session, data.timeline, editingItem]);


  useEffect(() => {
    if (!contentLoading) return;
    const phrases = ["Cargando nuestros recuerdos…", "Revelando imágenes del rollo…", "Escuchando el último álbum…", "Guardando un lugar para cada momento…", "Volviendo a recorrer nuestra historia…"];
    const timer = setInterval(() => setLoadingPhrase(value => (value + 1) % phrases.length), 1900);
    return () => clearInterval(timer);
  }, [contentLoading]);
  useEffect(() => {
    if (!session || contentLoading) return;
    const sections = ["home", "timeline", "music", "gallery", "diary"].map(id => document.getElementById(id)).filter(Boolean);
    let frame = 0;
    const updateActive = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const marker = window.innerHeight * 0.34;
        let current = sections[0];
        for (const section of sections) {
          if (section.getBoundingClientRect().top <= marker) current = section;
        }
        if (current) setActive(current.id);
      });
    };
    window.addEventListener("scroll", updateActive, { passive: true });
    window.addEventListener("resize", updateActive);
    updateActive();
    return () => { cancelAnimationFrame(frame); window.removeEventListener("scroll", updateActive); window.removeEventListener("resize", updateActive); };
  }, [session, contentLoading]);

  async function removeMusicAlbum(album) {
    if (!window.confirm(`¿Eliminar el álbum musical “${album.title}”? Esta acción no se puede deshacer.`)) return;
    await runAdminAction(() => deleteMusicAlbum(album.id), "Álbum musical eliminado.");
  }
  async function removePhotoAlbum(album) {
    if (!window.confirm(`¿Eliminar el álbum fotográfico “${album.title}”? Las fotografías permanecerán en la biblioteca.`)) return;
    await runAdminAction(() => deletePhotoAlbum(album.id), "Álbum fotográfico eliminado.");
  }

  const sortedTimeline = useMemo(() => [...data.timeline].sort((a,b) => (a.year-b.year) || ((a.month_number || months.indexOf(a.month)+1)-(b.month_number || months.indexOf(b.month)+1)) || ((a.day_number||1)-(b.day_number||1))), [data.timeline]);
  const scrollTo = id => { setActive(id); if (id === "home") window.scrollTo({top:0,behavior:"smooth"}); else document.getElementById(id)?.scrollIntoView({behavior:"smooth",block:"start"}); };

  async function runAdminAction(action, success) {
    setBusy(true);
    try { await action(); await refresh(); setNotice(success); return true; }
    catch (e) { console.error(e); setNotice(e?.message || "No se pudo completar la acción. Comprueba los permisos y la configuración de Supabase."); return false; }
    finally { setBusy(false); }
  }
  async function saveTimeline(form, photoIds) {
    const saved = await runAdminAction(() => addTimelineEntry({ ...form, photoIds }), "Recuerdo guardado."); if (saved) { try { localStorage.removeItem("nuestra-historia:draft:new-timeline"); } catch {} setModal(false); }
  }
  async function saveTimelineEdit(form, photoIds) {
    const saved = await runAdminAction(() => updateTimelineEntry(editingItem.id, { ...form, photoIds }), "Recuerdo actualizado.");
    if (saved) { try { localStorage.removeItem("nuestra-historia:draft:active-edit-id"); localStorage.removeItem(`nuestra-historia:draft:edit-timeline:${editingItem.id}`); } catch {} setEditingItem(null); }
  }
  async function removeTimelineItem(item) {
    const confirmed = window.confirm(`¿Eliminar definitivamente “${item.title}” y sus fotografías? Esta acción no se puede deshacer.`);
    if (!confirmed) return;
    await runAdminAction(() => deleteTimelineEntry(item.id), "Recuerdo eliminado.");
  }
  async function saveGalleryPhoto(e) {
    const files = [...(e.target.files || [])]; if (!files.length) return;
    setPendingFiles(files); e.target.value = "";
  }
  async function savePhotoAlbum(e) {
    e.preventDefault();
    const ok = await runAdminAction(() => photoAlbumDetailsId ? updatePhotoAlbum(photoAlbumDetailsId, albumTitle, albumDescription) : createPhotoAlbum(albumTitle, albumDescription), photoAlbumDetailsId ? "Álbum actualizado." : "Álbum creado.");
    if (ok) { setAlbumForm(false); setPhotoAlbumDetailsId(null); setAlbumTitle(""); setAlbumDescription(""); localStorage.removeItem("nuestra-historia:draft:photo-album"); }
  }

  if (!isSupabaseConfigured) return <LoginShell><div className="login-card"><span className="eyebrow">UN PEQUEÑO UNIVERSO NUESTRO</span><h1>Nuestra<br/><em>historia.</em></h1><p>Configura las variables de Supabase en el archivo .env para habilitar el acceso privado.</p></div></LoginShell>;
  if (!authReady) return <LoginShell><div className="login-card"><span className="eyebrow">NUESTRA HISTORIA</span><h2>Preparando nuestro espacio…</h2></div></LoginShell>;
  if (!session) return <LoginShell><form className="login-card" onSubmit={login}>
    <span className="login-icon"><LockKeyhole size={22}/></span><span className="eyebrow">UN ESPACIO SOLO NUESTRO</span>
    <h1>Nuestra<br/><em>historia.</em></h1><p>Un lugar privado para volver a nuestros recuerdos.</p>
    <label>Correo electrónico<input type="email" autoComplete="username" value={email} onChange={e=>setEmail(e.target.value)} required placeholder="Tu correo"/></label>
    <label>Contraseña<input type="password" autoComplete="current-password" value={password} onChange={e=>setPassword(e.target.value)} required placeholder="Tu contraseña"/></label>
    {loginError && <p className="login-error" role="alert">{loginError}</p>}
    <button className="button login-submit" disabled={loginBusy}>{loginBusy ? "Ingresando…" : "Entrar a nuestra historia"}</button>
    <small>Acceso privado · Solo personas autorizadas</small>
  </form></LoginShell>;

  if (contentLoading) return <LoadingScreen phraseIndex={loadingPhrase}/>;

  return <div className="app-shell">
    <header className="topbar"><a className="wordmark" href="#home" onClick={e=>{e.preventDefault();scrollTo("home")}}>nuestra historia<span>♥</span></a><span className="topbar-note">AMÁNDONOS DESDE EL 2026 <Heart size={11}/></span><div className="account-tools"><span>{isAdmin ? "ADMINISTRADOR" : "NUESTRO ESPACIO"}</span><button onClick={logout} title="Cerrar sesión" aria-label="Cerrar sesión"><LogOut size={16}/></button></div></header>
    <main>
      <section id="home" className="hero section-anchor"><div className="hero-content"><span className="eyebrow">UN PEQUEÑO UNIVERSO NUESTRO</span><h1>Nuestra<br/><em>historia.</em></h1><p>Un lugar para guardar los momentos, las canciones y todo lo que hemos vivido juntos.</p><button className="scroll-cue" onClick={()=>scrollTo("timeline")}><span>Desliza para recordar</span><ArrowDown size={19}/></button></div><div className="hero-image-wrap">{data.siteImages?.hero_main ? <img className="hero-image" src={data.siteImages.hero_main} alt="Nuestra fotografía principal"/> : <div className="hero-image hero-image-empty" aria-label="Nuestra fotografía principal"/>}{isAdmin && <button className="hero-image-edit" onClick={()=>{setHeroSelection([]);setHeroPicker(true);}}>Cambiar fotografía</button>}<div className="hero-image-caption">cada momento tiene su lugar <Heart size={14}/></div></div><div className="hero-bottom">ABRIL 2026 <span>—</span> DICIEMBRE 2026</div></section>
      <section id="timeline" className="content-section section-anchor"><div className="section-heading"><div><span className="eyebrow">CAPÍTULO A CAPÍTULO</span><h2>Nuestra línea<br/><em>del tiempo.</em></h2></div>{isAdmin && <button className="round-add" onClick={()=>setModal(true)} aria-label="Agregar recuerdo"><Plus/></button>}</div><div className="timeline-list">{sortedTimeline.map(item=><TimelineCard key={item.id} item={item} isAdmin={isAdmin} onEdit={item=>{try{localStorage.setItem("nuestra-historia:draft:active-edit-id",String(item.id));}catch{} setEditingItem(item);}} onDelete={removeTimelineItem}/>)}</div>{!sortedTimeline.length && <p className="empty-state">Pronto comenzaremos a llenar esta línea del tiempo.</p>}<p className="section-footnote">Hay momentos que merecen quedarse un poquito más.</p></section>
      <section id="music" className="content-section music-section section-anchor"><div className="section-heading"><div><span className="eyebrow">CANCIONES QUE NOS ENCUENTRAN</span><h2>Nuestros álbumes<br/><em>musicales.</em></h2></div><Disc3 className="heading-art" strokeWidth={1}/></div><p className="section-intro">Canciones que guardan un lugar, una fecha o una versión de nosotros.</p><div className="music-grid">{data.music.map((album,i)=><article className="music-card" key={album.id}><img src={album.cover_url || album.image_url} alt={`Portada de ${album.title}`} loading="lazy"/>{isAdmin && <div className="music-admin-actions"><button className="card-image-edit" onClick={()=>{setHeroSelection([]);setAlbumEditing(album.id);}}>Cambiar portada</button><button type="button" onClick={e=>{e.preventDefault();e.stopPropagation();setMusicEditing(album);}} aria-label={`Editar álbum ${album.title}`} title="Editar álbum"><Pencil size={14}/></button></div>}<div className="music-card-shade"/><div className="music-card-copy"><span className="eyebrow">COLECCIÓN 0{i+1}</span><h3>{album.title}</h3><p>{album.description}</p><div className="music-links">{album.spotify_url && <a href={album.spotify_url} target="_blank" rel="noreferrer">Spotify <ArrowUpRight size={14}/></a>}{album.youtube_url && <a href={album.youtube_url} target="_blank" rel="noreferrer">YouTube Music <ArrowUpRight size={14}/></a>}</div>{isAdmin && <button className="music-delete" title="Eliminar álbum" aria-label={`Eliminar ${album.title}`} onClick={()=>removeMusicAlbum(album)}><Trash2 size={15}/></button>}</div></article>)}</div>{isAdmin && <><button className="text-link admin-link" onClick={()=>setMusicForm(v=>!v)}>{musicForm ? "Cerrar formulario" : "＋ Agregar álbum musical"}</button>{musicForm && <MusicAlbumForm draftKey="nuestra-historia:draft:music-new" onSave={(values,photoId)=>runAdminAction(()=>addMusicAlbum(values,photoId),"Álbum musical agregado.").then(ok=>{if(ok)setMusicForm(false);})} gallery={data.gallery} busy={busy}/>}</>}</section>
      <section id="gallery" className="content-section gallery-section section-anchor"><div className="section-heading"><div><span className="eyebrow">PEQUEÑOS INSTANTES, GRANDES RECUERDOS</span><h2>Nuestra<br/><em>galería.</em></h2></div><ImagePlus className="heading-art" strokeWidth={1}/></div><div className="tabs" role="tablist"><button className={galleryTab==="photos"?"selected":""} onClick={()=>setGalleryTab("photos")} role="tab">Fotos</button><button className={galleryTab==="albums"?"selected":""} onClick={()=>setGalleryTab("albums")} role="tab">Álbumes</button></div>
        {galleryTab==="photos" ? <><div className="masonry">{data.gallery.map(photo=><button className="masonry-item" key={photo.id} onClick={()=>setViewer({photos:data.gallery.map(p=>p.url),start:data.gallery.findIndex(p=>p.id===photo.id)})}><img src={photo.url} alt={photo.alt || photo.caption || "Recuerdo compartido"} loading="lazy"/>{isAdmin && <span className="gallery-delete" onClick={e=>{e.stopPropagation();if(window.confirm("¿Eliminar esta imagen de la biblioteca?"))runAdminAction(()=>deleteGalleryPhoto(photo),"Imagen eliminada de la galería.");}}><Trash2 size={15}/></span>}</button>)}</div>{isAdmin && <label className="round-add gallery-add" title="Agregar fotografía"><Plus/><input type="file" accept="image/*" multiple onChange={saveGalleryPhoto} aria-label="Subir fotografía"/></label>}</> : <div className="photo-albums">{isAdmin && <button className="album-create" onClick={()=>setAlbumForm(v=>!v)}><Plus/><span>Crear un álbum</span></button>}{albumForm && <PhotoAlbumDetailsForm title={albumTitle} description={albumDescription} onTitle={setAlbumTitle} onDescription={setAlbumDescription} onSubmit={savePhotoAlbum} busy={busy} editing={Boolean(photoAlbumDetailsId)}/> }<div className="album-list">{data.photoAlbums.map(album=><article className="photo-album-card" key={album.id}><Layers/><div><h3>{album.title}</h3><p>{album.description}</p>{isAdmin && <div className="album-actions"><button className="text-link" onClick={()=>setPhotoAlbumEditing(album.id)}>Administrar fotografías</button><button className="text-link" onClick={()=>{setPhotoAlbumDetailsId(album.id);setAlbumTitle(album.title);setAlbumDescription(album.description||"");setAlbumForm(true);}}>Editar álbum</button><button className="text-link danger-link" onClick={()=>removePhotoAlbum(album)}>Eliminar álbum</button></div>}{album.photos?.length>0 && <div className="album-mini-grid">{album.photos.map((p,i)=><img key={p.id||i} src={p.url} alt=""/> )}</div>}</div></article>)}</div></div>}
      </section>
      <DiarySection isAdmin={isAdmin} gallery={data.gallery} notify={setNotice}/>
    </main>
    <footer className="footer"><span>AMÁNDONOS DESDE EL 2026</span><Heart size={16}/></footer><BottomNav active={active} onChange={scrollTo}/>
    {modal && isAdmin && <UploadModal onClose={()=>setModal(false)} onSubmit={saveTimeline} busy={busy} gallery={data.gallery}/>} {editingItem && isAdmin && <EditTimelineModal item={editingItem} onClose={()=>{try{localStorage.removeItem("nuestra-historia:draft:active-edit-id");}catch{} setEditingItem(null);}} onSubmit={saveTimelineEdit} busy={busy} gallery={data.gallery}/>} {viewer && <PhotoViewer photos={viewer.photos} start={viewer.start} onClose={()=>setViewer(null)}/>}
    {pendingFiles && <GalleryUploadModal files={pendingFiles} onClose={()=>setPendingFiles(null)} busy={busy} onUpload={files=>runAdminAction(()=>addGalleryPhotos(files),`${files.length} fotografía(s) agregada(s) a la galería.`).then(()=>setPendingFiles(null))}/>}
    {heroPicker && <div className="overlay form-overlay"><div className="upload-panel"><button className="modal-close icon-button" onClick={()=>setHeroPicker(false)}><X/></button><h2>Imagen principal</h2><PhotoLibraryPicker photos={data.gallery} selected={heroSelection} onChange={setHeroSelection} title="Selecciona una imagen"/><div className="form-actions"><button className="button secondary" onClick={()=>setHeroPicker(false)}>Cancelar</button><button className="button" disabled={!heroSelection.length||busy} onClick={()=>runAdminAction(()=>setSiteImage("hero_main","Intro / imagen principal",heroSelection[0]),"Imagen principal actualizada.").then(()=>setHeroPicker(false))}>Guardar</button></div></div></div>}
    {albumEditing && <div className="overlay form-overlay"><div className="upload-panel"><button className="modal-close icon-button" onClick={()=>setAlbumEditing(null)}><X/></button><h2>Portada musical</h2><PhotoLibraryPicker photos={data.gallery} selected={data.music.find(x=>x.id===albumEditing)?.cover_gallery_photo_id?[data.music.find(x=>x.id===albumEditing).cover_gallery_photo_id]:[]} onChange={ids=>setHeroSelection(ids.slice(-1))} title="Selecciona una portada"/><div className="form-actions"><button className="button secondary" onClick={()=>setAlbumEditing(null)}>Cancelar</button><button className="button" disabled={!heroSelection.length||busy} onClick={()=>runAdminAction(()=>updateMusicAlbumCover(albumEditing,heroSelection[0]),"Portada actualizada.").then(()=>setAlbumEditing(null))}>Guardar portada</button></div></div></div>}
    {musicEditing && <div className="overlay form-overlay music-edit-overlay" onMouseDown={e=>{if(e.target===e.currentTarget)setMusicEditing(null);}}><div className="upload-panel music-edit-panel"><button type="button" className="modal-close icon-button" onClick={()=>setMusicEditing(null)} aria-label="Cerrar edición"><X/></button><h2>Editar álbum musical</h2><MusicAlbumForm key={musicEditing.id} initial={musicEditing} draftKey={`nuestra-historia:draft:music-edit:${musicEditing.id}`} gallery={data.gallery} busy={busy} onCancel={()=>setMusicEditing(null)} onSave={(values,photoId)=>runAdminAction(()=>updateMusicAlbum(musicEditing.id,values,photoId),"Álbum musical actualizado.").then(ok=>{if(ok){localStorage.removeItem(`nuestra-historia:draft:music-edit:${musicEditing.id}`);setMusicEditing(null);}})}/></div></div>}{photoAlbumEditing && <PhotoAlbumEditor album={data.photoAlbums.find(x=>x.id===photoAlbumEditing)} gallery={data.gallery} busy={busy} onClose={()=>setPhotoAlbumEditing(null)} onSave={ids=>runAdminAction(()=>setPhotoAlbumPhotos(photoAlbumEditing,ids),"Álbum fotográfico actualizado.").then(ok=>{if(ok){localStorage.removeItem(`nuestra-historia:draft:photo-album-photos:${photoAlbumEditing}`);setPhotoAlbumEditing(null);}})}/>}
    {notice && <div className="toast" role="status"><span>{notice}</span><button onClick={()=>setNotice("")} aria-label="Cerrar aviso"><X size={16}/></button></div>}
  </div>;
}
function LoadingScreen({phraseIndex}) {
  const phrases = ["Cargando nuestros recuerdos…", "Revelando imágenes del rollo…", "Escuchando el último álbum…", "Guardando un lugar para cada momento…", "Volviendo a recorrer nuestra historia…"];
  return <div className="loading-screen"><div className="loading-heart"><Heart size={25}/></div><span className="eyebrow">UN PEQUEÑO UNIVERSO NUESTRO</span><h2>Nuestra <em>historia.</em></h2><p key={phraseIndex}>{phrases[phraseIndex]}</p><div className="loading-line"><span/></div></div>;
}
function LoginShell({children}) { return <div className="login-screen"><div className="login-decoration login-decoration-one"/><div className="login-decoration login-decoration-two"/>{children}<span className="login-footer">HECHO DE RECUERDOS Y CARIÑO <Heart size={13}/></span></div>; }
function MusicAlbumForm({onSave,busy,gallery=[],initial=null,draftKey="nuestra-historia:draft:music-new",onCancel}) {
  const [draft] = useState(()=>{try{return JSON.parse(localStorage.getItem(draftKey)||"null")}catch{return null}});
  const [values,setValues]=useState(()=>draft?.values||{title:initial?.title||"",description:initial?.description||"",spotify_url:initial?.spotify_url||"",youtube_url:initial?.youtube_url||""});
  const [selected,setSelected]=useState(()=>draft?.selected??(initial?.cover_gallery_photo_id?[initial.cover_gallery_photo_id]:[]));
  useEffect(()=>{try{localStorage.setItem(draftKey,JSON.stringify({values,selected,updatedAt:Date.now()}))}catch{}},[values,selected,draftKey]);
  const update=e=>setValues({...values,[e.target.name]:e.target.value});
  return <form className="album-form" onSubmit={e=>{e.preventDefault();onSave(values,selected[0]||null);}}>
    <label>Título<input name="title" value={values.title} onChange={update} required/></label><label>Descripción<textarea name="description" value={values.description} onChange={update} rows="2"/></label>
    <PhotoLibraryPicker photos={gallery} selected={selected} onChange={ids=>setSelected(ids.slice(-1))} title="Portada desde la galería"/>
    <label>Enlace Spotify<input name="spotify_url" type="url" value={values.spotify_url} onChange={update}/></label><label>Enlace YouTube Music<input name="youtube_url" type="url" value={values.youtube_url} onChange={update}/></label>
    <div className="form-actions">{onCancel&&<button type="button" className="button secondary" onClick={onCancel}>Cancelar</button>}<button className="button" disabled={busy}>{busy?"Guardando…":initial?"Guardar cambios":"Guardar álbum"}</button></div>
  </form>;
}
function PhotoAlbumDetailsForm({title,description,onTitle,onDescription,onSubmit,busy,editing}) {
  useEffect(()=>{try{localStorage.setItem("nuestra-historia:draft:photo-album",JSON.stringify({title,description,updatedAt:Date.now()}))}catch{}},[title,description]);
  return <form className="album-form" onSubmit={onSubmit}><label>Nombre del álbum<input value={title} onChange={e=>onTitle(e.target.value)} required placeholder="Nuestros viajes"/></label><label>Descripción<textarea value={description} onChange={e=>onDescription(e.target.value)} rows="2"/></label><div className="form-actions"><button type="submit" className="button" disabled={busy}>{editing?"Guardar cambios":"Crear álbum"}</button></div></form>;
}
function PhotoAlbumEditor({album,gallery,busy,onClose,onSave}) {
  const key=`nuestra-historia:draft:photo-album-photos:${album?.id}`;
  const [ids,setIds]=useState(()=>{try{return JSON.parse(localStorage.getItem(key)||"null")||album?.photos?.map(x=>x.id)||[]}catch{return album?.photos?.map(x=>x.id)||[]}});
  useEffect(()=>{try{localStorage.setItem(key,JSON.stringify(ids))}catch{}},[ids,key]);
  return <div className="overlay form-overlay"><div className="upload-panel"><button className="modal-close icon-button" onClick={onClose}><X/></button><h2>{album?.title||"Álbum"}</h2><PhotoLibraryPicker photos={gallery} selected={ids} onChange={setIds} title="Fotografías del álbum"/><div className="form-actions"><button className="button secondary" onClick={onClose}>Cancelar</button><button className="button" disabled={busy} onClick={()=>onSave(ids)}>Guardar selección</button></div></div></div>;
}
