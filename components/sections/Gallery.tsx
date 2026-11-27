"use client";

import { useEffect, useState } from "react";
import { ArrowLeft, ArrowRight, X } from "lucide-react";
import { property } from "@/data/property";

const galleryImages = property.media.gallery;

export function Gallery() {
  const [activeImage, setActiveImage] = useState<number | null>(null);

  useEffect(() => {
    if (activeImage === null) return;
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setActiveImage(null);
      if (event.key === "ArrowRight") setActiveImage((current) => current === null ? 0 : (current + 1) % galleryImages.length);
      if (event.key === "ArrowLeft") setActiveImage((current) => current === null ? 0 : (current - 1 + galleryImages.length) % galleryImages.length);
    }
    document.addEventListener("keydown", onKeyDown);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = "";
    };
  }, [activeImage]);

  return (
    <section className="gallery-section section-pad" id="gallery">
      <div className="section-heading section-heading--gallery">
        <div>
          <div className="eyebrow"><span className="eyebrow-line" /> A sense of place</div>
          <h2>Imagine your<br /><em>everyday.</em></h2>
        </div>
        <p className="section-lead">A first impression of the feeling we’re looking for. Actual apartment photography will be shared when available.</p>
      </div>
      <div className="gallery-grid">
        {galleryImages.map((image, index) => (
          <button
            type="button"
            className={`gallery-image ${image.id === "exterior" ? "gallery-image--large" : image.id === "terrace" ? "gallery-image--wide" : ""}`}
            key={image.id}
            onClick={() => setActiveImage(index)}
            aria-label={`Open illustrative ${image.title.toLowerCase()} image`}
          >
            <span
              className="gallery-photo"
              style={{ backgroundImage: `url("${image.image}")` }}
              role="img"
              aria-label={image.description}
            />
            <span className="gallery-image-wash" />
            <span className="gallery-label">
              <span><small>{image.id.toUpperCase()}</small>{image.title}</span>
              <span className="gallery-open" aria-hidden="true">↗</span>
            </span>
          </button>
        ))}
      </div>
      <p className="gallery-disclaimer">All images are illustrative references and are not photographs of the actual property.</p>
      {activeImage !== null && (
        <div className="lightbox" role="dialog" aria-modal="true" aria-label="Image gallery" onClick={() => setActiveImage(null)}>
          <button type="button" className="lightbox-close" onClick={() => setActiveImage(null)} aria-label="Close gallery"><X size={22} /></button>
          <button
            type="button"
            className="lightbox-arrow lightbox-arrow--prev"
            onClick={(event) => { event.stopPropagation(); setActiveImage((activeImage - 1 + galleryImages.length) % galleryImages.length); }}
            aria-label="Previous image"
          ><ArrowLeft size={20} /></button>
          <div className="lightbox-content" onClick={(event) => event.stopPropagation()}>
            <div className="lightbox-photo" style={{ backgroundImage: `url("${galleryImages[activeImage].image}")` }} />
            <p>{galleryImages[activeImage].title} <span>— illustrative image</span></p>
          </div>
          <button
            type="button"
            className="lightbox-arrow lightbox-arrow--next"
            onClick={(event) => { event.stopPropagation(); setActiveImage((activeImage + 1) % galleryImages.length); }}
            aria-label="Next image"
          ><ArrowRight size={20} /></button>
        </div>
      )}
    </section>
  );
}
