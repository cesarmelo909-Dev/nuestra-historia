import { useState } from "react";
import { ExternalLink, Play, Pencil, Trash2 } from "lucide-react";
import PhotoViewer from "./PhotoViewer";

export default function TimelineCard({ item, isAdmin = false, onEdit, onDelete }) {
  const [open, setOpen] = useState(false);
  const photos = item.photos || [];
  const preview = photos.slice(0, 3);
  const remaining = Math.max(0, photos.length - 3);
  return <>
    <article className="timeline-card">
      <div className="month-pill"><span className="timeline-day">{item.day_number || 1}</span> {item.month || item.month_name} {item.year}</div>
      {isAdmin && <div className="timeline-admin-actions">
        <button type="button" onClick={() => onEdit(item)} title="Editar recuerdo"><Pencil size={15}/> Editar</button>
        <button type="button" className="delete-action" onClick={() => onDelete(item)} title="Eliminar recuerdo"><Trash2 size={15}/> Eliminar</button>
      </div>}
      <div className="timeline-copy"><h3>{item.title}</h3><p>{item.description}</p></div>
      {photos.length > 0 && <div className="preview-grid">
        {preview.map((src, i) => <button className="preview-photo" key={`${src}-${i}`} onClick={() => setOpen(true)} aria-label={`Abrir fotos de ${item.month || item.month_name}`}>
          <img src={src} alt={`Recuerdo ${i + 1}`} loading="lazy"/>
          {i === 2 && remaining > 0 && <span className="more-photos">+{remaining}</span>}
        </button>)}
      </div>}
      {photos.length > 0 && <button className="text-link view-photos" onClick={() => setOpen(true)}>Ver recuerdos <span>↗</span></button>}
      {(item.song_title || item.spotify_url || item.youtube_url) && <div className="timeline-song">
        <span className="play-mark"><Play size={15} fill="currentColor"/></span>
        <span className="song-info"><strong>{item.song_title || "Canción del recuerdo"}</strong><small>{item.artist || "Nuestra canción"}</small></span>
        <div className="inline-links">{item.spotify_url && <a href={item.spotify_url} target="_blank" rel="noreferrer">SP</a>}{item.youtube_url && <a href={item.youtube_url} target="_blank" rel="noreferrer">YT</a>}</div>
        {item.spotify_url && <a className="external-link" href={item.spotify_url} target="_blank" rel="noreferrer"><ExternalLink size={17}/></a>}
      </div>}
    </article>
    {open && <PhotoViewer photos={photos} onClose={() => setOpen(false)}/>}
  </>;
}