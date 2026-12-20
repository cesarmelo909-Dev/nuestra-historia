import { useEffect, useState } from "react";
import { X, ChevronLeft, ChevronRight } from "lucide-react";

export default function PhotoViewer({ photos, start = 0, onClose }) {
  const [index, setIndex] = useState(start);
  const prev = () => setIndex(i => (i - 1 + photos.length) % photos.length);
  const next = () => setIndex(i => (i + 1) % photos.length);

  useEffect(() => {
    const onKey = e => {
      if (e.key === "Escape") onClose();
      if (e.key === "ArrowLeft") prev();
      if (e.key === "ArrowRight") next();
    };
    window.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => { window.removeEventListener("keydown", onKey); document.body.style.overflow = ""; };
  }, [photos.length]);

  return <div className="overlay" role="dialog" aria-modal="true" onMouseDown={e => e.target === e.currentTarget && onClose()}>
    <button className="viewer-close icon-button" onClick={onClose} aria-label="Cerrar"><X /></button>
    <button className="viewer-arrow left icon-button" onClick={prev} aria-label="Anterior"><ChevronLeft /></button>
    <figure className="viewer-figure">
      <img src={photos[index]} alt={`Recuerdo ${index + 1}`} />
      <figcaption>{index + 1} / {photos.length}</figcaption>
    </figure>
    <button className="viewer-arrow right icon-button" onClick={next} aria-label="Siguiente"><ChevronRight /></button>
  </div>;
}