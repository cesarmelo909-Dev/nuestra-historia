import { Check, ImagePlus } from "lucide-react";
export default function PhotoLibraryPicker({photos=[],selected=[],onChange,title="Selecciona fotografías"}){
 const toggle=id=>onChange(selected.includes(id)?selected.filter(x=>x!==id):[...selected,id]);
 return <div className="library-picker"><div className="library-picker-heading"><ImagePlus size={17}/><strong>{title}</strong><small>{selected.length} seleccionada(s)</small></div>{photos.length?<div className="library-picker-grid">{photos.map(p=>{const n=selected.indexOf(p.id);return <button type="button" key={p.id} className={`library-pick ${n>=0?"picked":""}`} onClick={()=>toggle(p.id)}><img src={p.url} alt={p.caption||"Fotografía"}/>{n>=0&&<span className="pick-number"><Check size={12}/>{n+1}</span>}</button>})}</div>:<p className="empty-state">La galería todavía está vacía. Agrega primero las fotografías desde la pestaña Fotos.</p>}</div>
}
