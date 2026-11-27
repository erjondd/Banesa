import { ArrowUpRight, MapPin } from "lucide-react";
import { property } from "@/data/property";

export function Location() {
  return (
    <section className="location-section section-pad" id="location">
      <div className="location-content">
        <div className="eyebrow"><span className="eyebrow-line" /> Rooted in Gjakova</div>
        <h2>A city with<br /><em>a story.</em></h2>
        <p>
          Gjakova is known for its old bazaar, historic streets, and close-knit
          spirit. The exact apartment address and nearby amenities will be
          provided once confirmed.
        </p>
        <div className="location-pin"><MapPin size={17} strokeWidth={1.5} /><span>{property.location}</span></div>
        <a
          className="text-link"
          href="https://www.openstreetmap.org/search?query=Gjakova%2C%20Kosovo"
          target="_blank"
          rel="noreferrer"
        >
          Discover the city <ArrowUpRight size={15} />
        </a>
      </div>
      <div className="map-panel">
        <iframe
          title="Map showing the general area of Gjakova, Kosovo"
          src="https://www.openstreetmap.org/export/embed.html?bbox=20.414%2C42.365%2C20.445%2C42.392&layer=mapnik"
          loading="lazy"
          referrerPolicy="no-referrer"
        />
        <div className="map-note"><MapPin size={14} /> City area only · no property address shown</div>
        <div className="map-place-label"><span className="map-pulse" /> GJAKOVA, KOSOVO</div>
      </div>
    </section>
  );
}
