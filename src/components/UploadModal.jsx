import { useEffect, useState } from "react";
import { X } from "lucide-react";
import PhotoLibraryPicker from "./PhotoLibraryPicker";

const DRAFT_KEY = "nuestra-historia:draft:new-timeline";
const EMPTY_FORM = { title: "", description: "", month: "4", day: "1", year: "2026", songTitle: "", artist: "", spotifyUrl: "", youtubeUrl: "" };

export default function UploadModal({ onClose, onSubmit, busy, gallery=[] }) {
  const [draft] = useState(() => { try { return JSON.parse(localStorage.getItem(DRAFT_KEY) || "null"); } catch { return null; } });
  const [form, setForm] = useState(() => draft?.form || EMPTY_FORM);
  const [photoIds, setPhotoIds] = useState(() => draft?.photoIds || []);
  useEffect(() => {
    try { localStorage.setItem(DRAFT_KEY, JSON.stringify({ form, photoIds, updatedAt: Date.now() })); } catch (error) { console.warn("No se pudo guardar el borrador del recuerdo", error); }
  }, [form, photoIds]);
  const close = () => { localStorage.removeItem(DRAFT_KEY); onClose(); };
  const update = e => { const next={...form,[e.target.name]:e.target.value}; if(e.target.name==="month"||e.target.name==="year"){const max=new Date(Number(next.year)||2026,Number(next.month),0).getDate();next.day=String(Math.min(Number(next.day),max));} setForm(next); };
  const submit = e => { e.preventDefault(); onSubmit(form, photoIds); };
  return <div className="overlay form-overlay" onMouseDown={e => e.target === e.currentTarget && close()}>
    <form className="upload-panel" onSubmit={submit}>
      <button type="button" className="modal-close icon-button" onClick={close}><X/></button>
      <span className="eyebrow">AGREGAR A NUESTRA HISTORIA</span><h2>Un nuevo recuerdo</h2>
      <label>Título<input name="title" value={form.title} onChange={update} required placeholder="Un día especial..." /></label>
      <label>Descripción<textarea name="description" value={form.description} onChange={update} rows="3" placeholder="¿Qué queremos recordar?" /></label>
      <div className="form-row date-row">
        <label>Día<select name="day" value={form.day} onChange={update}>{Array.from({length:new Date(Number(form.year)||2026,Number(form.month),0).getDate()},(_,i)=>i+1).map(d=><option value={d} key={d}>{d}</option>)}</select></label>
        <label>Mes<select name="month" value={form.month} onChange={update}>{["Enero","Febrero","Marzo","Abril","Mayo","Junio","Julio","Agosto","Septiembre","Octubre","Noviembre","Diciembre"].map((m,i)=><option value={i+1} key={m}>{m}</option>)}</select></label>
        <label>Año<input name="year" type="number" min="2000" max="2100" value={form.year} onChange={update}/></label>
      </div>
      <PhotoLibraryPicker photos={gallery} selected={photoIds} onChange={setPhotoIds} title="Fotografías de este recuerdo"/>
      <div className="form-row">
        <label>Canción<input name="songTitle" value={form.songTitle} onChange={update} placeholder="Nombre de la canción"/></label>
        <label>Artista<input name="artist" value={form.artist} onChange={update} placeholder="Artista"/></label>
      </div>
      <label>Enlace Spotify<input name="spotifyUrl" type="url" value={form.spotifyUrl} onChange={update} placeholder="https://open.spotify.com/..."/></label>
      <label>Enlace YouTube Music<input name="youtubeUrl" type="url" value={form.youtubeUrl} onChange={update} placeholder="https://music.youtube.com/..."/></label>
      <div className="form-actions"><button type="button" className="button secondary" onClick={close}>Cancelar</button><button className="button" disabled={busy}>{busy ? "Guardando..." : "Guardar recuerdo"}</button></div>
    </form>
  </div>;
}