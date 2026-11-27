import {
  ArrowUpRight,
  Building2,
  CarFront,
  DoorOpen,
  Flame,
  House,
  Layers3,
  Snowflake,
  Sun,
} from "lucide-react";
import { property } from "@/data/property";
import type { InformationStatus } from "@/data/property";

const iconMap = {
  floors: Layers3,
  homes: Building2,
  penthouses: House,
  parking: CarFront,
  elevators: DoorOpen,
  heating: Flame,
  cooling: Snowflake,
  energy: Sun,
} as const;

const statusLabels: Record<InformationStatus, string> = {
  confirmed: "Confirmed",
  illustrative: "Illustrative",
  "to-be-confirmed": "To be confirmed",
};

const specifications = [
  { label: "Floors", ...property.specifications.totalFloors, icon: "floors" },
  { label: "Homes per floor", ...property.specifications.apartmentsPerFloor, icon: "homes" },
  { label: "Total apartments", ...property.specifications.totalApartments, icon: "homes" },
  { label: "Rooftop homes", ...property.specifications.penthouses, icon: "penthouses" },
  { label: "Parking spaces", ...property.specifications.parkingSpaces, icon: "parking" },
  { label: "Elevators", ...property.specifications.elevators, icon: "elevators" },
  { label: "Heating", ...property.specifications.heating, icon: "heating" },
  { label: "Cooling", ...property.specifications.cooling, icon: "cooling" },
  { label: "Energy rating", ...property.specifications.energyRating, icon: "energy" },
] as const;

export function ApartmentDetails() {
  return (
    <section className="details-section section-pad">
      <div className="details-intro">
        <div className="eyebrow"><span className="eyebrow-line" /> The details</div>
        <h2>Space for the<br /><em>life you live.</em></h2>
        <p>Every detail matters. We’re gathering the final property information and will share confirmed specifications soon.</p>
        <a className="text-link" href="#contact">Ask us a question <ArrowUpRight size={15} /></a>
      </div>
      <div className="spec-grid" aria-label="Apartment specifications">
        {specifications.map((spec, index) => {
          const Icon = iconMap[spec.icon];
          return (
            <article className="spec-card" key={spec.label} data-status={spec.status} style={{ animationDelay: `${index * 45}ms` }}>
              <div className="spec-icon"><Icon size={20} strokeWidth={1.4} /></div>
              <span className="spec-label">{spec.label}</span>
              <strong>{spec.value}</strong>
              <small className="spec-status">{statusLabels[spec.status]}</small>
            </article>
          );
        })}
        <div className="spec-footnote">
          <span className="spec-footnote-mark">i</span>
          <span>{property.informationNotice}</span>
        </div>
      </div>
      <div className="details-stamp" aria-hidden="true">{property.building.status}</div>
    </section>
  );
}
