import { useEffect, useState } from "react";
import { X } from "lucide-react";
import PhotoLibraryPicker from "./PhotoLibraryPicker";
const monthNames = ["Enero","Febrero","Marzo","Abril","Mayo","Junio","Julio","Agosto","Septiembre","Octubre","Noviembre","Diciembre"];
export default function EditTimelineModal({ item, onClose, onSubmit, busy, gallery=[] }) {
  const draftKey = `nuestra-historia:draft:edit-timeline:${item.id}`;
  const [draft] = useState(() => { try { return JSON.parse(localStorage.getItem(draftKey) || "null"); } catch { return null; } });
  const [form, setForm] = useState(() => draft?.form || ({ title:item.title||"", description:item.description||"", month:String(item.month_number||4), day:String(item.day_number||1), year:String(item.year||2026), songTitle:item.song_title||"", artist:item.artist||"", spotifyUrl:item.spotify_url||"", youtubeUrl:item.youtube_url||"" }));
  const [photoIds,setPhotoIds] = useState(() => draft?.photoIds || item.photo_ids || []);
  useEffect(() => { try { localStorage.setItem(draftKey, JSON.stringify({ form, photoIds, updatedAt: Date.now() })); } catch (error) { console.warn("No se pudo guardar el borrador", error); } }, [form, photoIds]);
  const close = () => { localStorage.removeItem(draftKey); onClose(); };
  const update = e => { const next={...form,[e.target.name]:e.target.value}; if(e.target.name==="month"||e.target.name==="year"){const max=new Date(Number(next.year)||2026,Number(next.month),0).getDate();next.day=String(Math.min(Number(next.day),max));} setForm(next); };
  return <div className="overlay form-overlay" onMouseDown={e=>e.target===e.currentTarget&&close()}>
    <form className="upload-panel" onSubmit={e=>{e.preventDefault();onSubmit(form,photoIds);}}>
      <button type="button" className="modal-close icon-button" onClick={close} aria-label="Cerrar"><X/></button>
      <span className="eyebrow">ADMINISTRAR NUESTRA HISTORIA</span><h2>Editar recuerdo</h2>
      <label>Título<input name="title" value={form.title} onChange={update} required/></label>
      <label>Descripción<textarea name="description" value={form.description} onChange={update} rows="3"/></label>
      <div className="form-row date-row"><label>Día<select name="day" value={form.day} onChange={update}>{Array.from({length:new Date(Number(form.year)||2026,Number(form.month),0).getDate()},(_,i)=>i+1).map(d=><option value={d} key={d}>{d}</option>)}</select></label><label>Mes<select name="month" value={form.month} onChange={update}>{monthNames.map((m,i)=><option value={i+1} key={m}>{m}</option>)}</select></label><label>Año<input name="year" type="number" min="2000" max="2100" value={form.year} onChange={update}/></label></div>
      <PhotoLibraryPicker photos={gallery} selected={photoIds} onChange={setPhotoIds} title="Fotografías del recuerdo"/>
      <div className="form-row"><label>Canción<input name="songTitle" value={form.songTitle} onChange={update}/></label><label>Artista<input name="artist" value={form.artist} onChange={update}/></label></div>
      <label>Enlace Spotify<input name="spotifyUrl" type="url" value={form.spotifyUrl} onChange={update}/></label>
      <label>Enlace YouTube Music<input name="youtubeUrl" type="url" value={form.youtubeUrl} onChange={update}/></label>
      <div className="form-actions"><button type="button" className="button secondary" onClick={close}>Cancelar</button><button className="button" disabled={busy}>{busy?"Guardando…":"Guardar cambios"}</button></div>
    </form>
  </div>;
}