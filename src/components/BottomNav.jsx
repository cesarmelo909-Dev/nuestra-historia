import { House, Layers, Music2, Camera, BookHeart } from "lucide-react";
const items = [
  ["home", House, "Inicio"], ["timeline", Layers, "Línea del tiempo"],
  ["music", Music2, "Álbumes musicales"], ["gallery", Camera, "Galería"], ["diary", BookHeart, "Nuestro Diario"]
];
export default function BottomNav({ active, onChange }) {
  return <nav className="bottom-nav" aria-label="Navegación principal">
    {items.map(([id, Icon, label]) => <button key={id} className={active === id ? "active" : ""} onClick={() => onChange(id)} aria-label={label} title={label}><Icon strokeWidth={1.6}/></button>)}
  </nav>;
}
