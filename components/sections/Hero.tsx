import { ArrowDownRight } from "lucide-react";
import { property } from "@/data/property";

export function Hero() {
  return (
    <section className="hero hero--experience" id="overview">
      <div className="hero-copy">
        <div className="eyebrow"><span className="eyebrow-line" /> A new perspective on home</div>
        <h1>Find your place<br />in <em>Gjakova.</em></h1>
        <p className="hero-intro">
          Step inside a residential concept for Gjakova. Explore the building,
          choose a floor, and take a closer look at a home.
        </p>
        <a className="hero-explore" href="#apartment">
          Explore the 3D building <ArrowDownRight size={16} strokeWidth={1.7} />
        </a>
      </div>
      <div className="hero-side">
        <div className="hero-side-note">
          <span className="hero-side-index">01 <span>/ EXPERIENCE</span></span>
          <p>A home is more than a plan. It’s a feeling you can start exploring right here.</p>
        </div>
        <div className="hero-facts">
          <div><small>LOCATION</small><span>{property.location}</span></div>
          <div><small>SALE DETAILS</small><span>{property.price}</span></div>
          <div><small>MODEL</small><span>Interactive concept</span></div>
        </div>
      </div>
    </section>
  );
}
