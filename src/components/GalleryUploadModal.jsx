import {useEffect,useState} from "react";
import {X,Upload,Trash2} from "lucide-react";
export default function GalleryUploadModal({files,onClose,onUpload,busy}){
 const [items,setItems]=useState(files.map(file=>({file,url:URL.createObjectURL(file)})));
 useEffect(()=>()=>items.forEach(x=>URL.revokeObjectURL(x.url)),[items]);
 const remove=i=>setItems(old=>old.filter((_,n)=>n!==i));
 return <div className="overlay form-overlay" onMouseDown={e=>e.target===e.currentTarget&&onClose()}><div className="upload-panel"><button className="modal-close icon-button" onClick={onClose}><X/></button><span className="eyebrow">BIBLIOTECA CENTRAL</span><h2>Agregar fotografías</h2><p className="section-intro">Revisa la selección antes de guardar. Cada imagen se almacenará una sola vez y podrás reutilizarla en cualquier sección.</p><div className="upload-preview-grid">{items.map((x,i)=><div className="upload-preview" key={`${x.file.name}-${i}`}><img src={x.url} alt={x.file.name}/><button type="button" onClick={()=>remove(i)} aria-label="Quitar de la selección"><Trash2 size={15}/></button><small>{x.file.name}</small></div>)}</div><p className="hint">{items.length} archivo(s) · Máximo 40 MB por imagen. Se conservará el original y se generará una versión ligera para la web.</p><div className="form-actions"><button className="button secondary" onClick={onClose}>Cancelar</button><button className="button" disabled={!items.length||busy} onClick={()=>onUpload(items.map(x=>x.file))}><Upload size={15}/>&nbsp;{busy?"Subiendo…":"Guardar en galería"}</button></div></div></div>
}
