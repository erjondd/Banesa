"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  Expand,
  Moon,
  Pause,
  Play,
  RotateCcw,
  Sun,
  Sunset,
  X,
} from "lucide-react";
import { buildingConcept, getConceptHome, property } from "@/data/property";
import { getIllustrativeSun } from "@/data/solar";
import type { SelectedUnit, TimeOfDay } from "./ApartmentScene";

const ApartmentScene = dynamic(() => import("./ApartmentScene"), {
  ssr: false,
  loading: () => <div className="scene-loading">Preparing the 3D experience…</div>,
});

const TIME_OPTIONS = [
  { id: "day", label: "Day", Icon: Sun },
  { id: "dusk", label: "Dusk", Icon: Sunset },
  { id: "night", label: "Night", Icon: Moon },
] as const satisfies ReadonlyArray<{ id: TimeOfDay; label: string; Icon: typeof Sun }>;

const TOUR_STOPS = [
  {
    rotation: 0,
    title: "Front perspective",
    caption: "Start at the concept's southeast-facing front. The sun arrow follows its direction as you orbit.",
  },
  {
    rotation: 2,
    title: "Side perspective",
    caption: "See how the illustrative building massing continues around the side.",
  },
  {
    rotation: 4,
    title: "Opposite face",
    caption: "Take in the other side of the concept building.",
  },
  {
    rotation: 6,
    title: "Complete the orbit",
    caption: "The camera moves around the final side toward the starting view.",
  },
  {
    rotation: 0,
    title: "Back at the front",
    caption: "Tour complete. Choose a floor or select a window to explore further.",
  },
] as const;

const TOUR_STOP_DURATION = 4200;

export function ApartmentViewer() {
  const [resetKey, setResetKey] = useState(0);
  const [fullscreen, setFullscreen] = useState(false);
  const [selectedUnit, setSelectedUnit] = useState<SelectedUnit | null>(null);
  const [viewRotation, setViewRotation] = useState(0);
  const [timeOfDay, setTimeOfDay] = useState<TimeOfDay>("day");
  const [sunHour, setSunHour] = useState(9);
  const [autoRotate, setAutoRotate] = useState(true);
  const [tourStep, setTourStep] = useState<number | null>(null);
  const [tourPlaying, setTourPlaying] = useState(false);
  const sunArrowRef = useRef<HTMLSpanElement>(null);
  const autoRotateBeforeTour = useRef(false);
  const activeFloor = selectedUnit?.kind === "apartment" ? selectedUnit.floor : null;
  const selectedHome = selectedUnit ? getConceptHome(selectedUnit) : null;
  const sunReading = getIllustrativeSun(sunHour);
  const tourActive = tourStep !== null;
  const updateSunDirection = useCallback((angle: number) => {
    if (sunArrowRef.current) {
      sunArrowRef.current.style.transform = `rotate(${angle}rad)`;
    }
  }, []);
  const endTour = useCallback(() => {
    setTourStep(null);
    setTourPlaying(false);
    setAutoRotate(autoRotateBeforeTour.current);
  }, []);
  const handleSceneInteraction = useCallback(() => {
    if (tourStep !== null && tourPlaying) setTourPlaying(false);
  }, [tourPlaying, tourStep]);

  function formatSunHour(hour: number) {
    const wholeHour = Math.floor(hour);
    const minutes = hour % 1 === 0 ? "00" : "30";
    return `${String(wholeHour).padStart(2, "0")}:${minutes}`;
  }

  function selectTimeOfDay(value: TimeOfDay) {
    setTimeOfDay(value);
    if (value === "day") setSunHour(9);
    if (value === "dusk") setSunHour(17);
  }

  useEffect(() => {
    const sync = () => setFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener("fullscreenchange", sync);
    return () => document.removeEventListener("fullscreenchange", sync);
  }, []);

  useEffect(() => {
    if (!tourPlaying || tourStep === null || selectedUnit) return;
    const timer = window.setTimeout(() => {
      const nextStep = tourStep + 1;
      if (nextStep >= TOUR_STOPS.length) {
        setViewRotation(0);
        endTour();
        return;
      }
      setTourStep(nextStep);
      setViewRotation(TOUR_STOPS[nextStep].rotation);
    }, TOUR_STOP_DURATION);
    return () => window.clearTimeout(timer);
  }, [endTour, selectedUnit, tourPlaying, tourStep]);

  function startTour() {
    if (selectedUnit) return;
    autoRotateBeforeTour.current = autoRotate;
    setAutoRotate(false);
    setSelectedUnit(null);
    setViewRotation(0);
    setResetKey((key) => key + 1);
    setTourStep(0);
    setTourPlaying(true);
  }

  function selectUnit(unit: SelectedUnit) {
    if (tourActive) endTour();
    setSelectedUnit(unit);
  }

  function advanceTour() {
    if (tourStep === null) return;
    const nextStep = tourStep + 1;
    if (nextStep >= TOUR_STOPS.length) {
      setViewRotation(0);
      endTour();
      return;
    }
    setTourStep(nextStep);
    setViewRotation(TOUR_STOPS[nextStep].rotation);
  }

  function resetViewer() {
    if (tourActive) endTour();
    setSelectedUnit(null);
    setViewRotation(0);
    setResetKey((key) => key + 1);
  }

  function rotateView(direction: -1 | 1) {
    if (tourActive) endTour();
    setViewRotation((rotation) => (rotation + direction + 8) % 8);
  }

  function toggleFullscreen() {
    const viewer = document.getElementById("apartment-viewer");
    if (!viewer) return;
    if (!document.fullscreenElement) {
      void viewer.requestFullscreen();
    } else {
      void document.exitFullscreen();
    }
  }

  function handleKeyDown(event: React.KeyboardEvent<HTMLDivElement>) {
    if (event.key === "Escape" && tourActive) {
      event.preventDefault();
      endTour();
      return;
    }

    if (event.key === "Escape" && selectedUnit) {
      event.preventDefault();
      resetViewer();
      return;
    }

    if (
      event.target instanceof HTMLElement &&
      event.target.closest("button, input, select, textarea, a")
    ) {
      return;
    }

    if (event.key === "ArrowLeft") {
      event.preventDefault();
      rotateView(-1);
    } else if (event.key === "ArrowRight") {
      event.preventDefault();
      rotateView(1);
    }
  }

  return (
    <section className="viewer-section section-pad" id="apartment" aria-labelledby="viewer-title">
      <div className="viewer-section-heading">
        <div>
          <div className="eyebrow"><span className="eyebrow-line" /> THE RESIDENCE · 3D EXPERIENCE</div>
          <h2 id="viewer-title">Explore every <em>angle.</em></h2>
        </div>
        <p>Explore the building, preview the approximate sun path, choose a floor, and select a home to open its interior. The building layout remains illustrative until verified plans are provided.</p>
      </div>
      <div
        className={`viewer-experience${fullscreen ? " viewer-experience--fullscreen" : ""}`}
        id="apartment-viewer"
        tabIndex={0}
        onKeyDown={handleKeyDown}
      >
        <div className="viewer-stage">
          <ApartmentScene
            resetKey={resetKey}
            viewRotation={viewRotation}
            apartmentModelAvailable={property.apartmentModelAvailable}
            selectedUnit={selectedUnit}
            onSelectUnit={selectUnit}
            onSunDirectionChange={updateSunDirection}
            onUserInteraction={handleSceneInteraction}
            timeOfDay={timeOfDay}
            sunHour={sunHour}
            autoRotate={autoRotate && !selectedUnit}
          />
          <div className="viewer-badge">
            <span className="viewer-live-dot" />
            {selectedUnit && property.apartmentModelAvailable
              ? "ARCHITECT APARTMENT MODEL"
              : "ILLUSTRATIVE CONCEPT · NOT TO SCALE"}
          </div>
          <div className="viewer-time" role="group" aria-label="Lighting preset">
            {TIME_OPTIONS.map(({ id, label, Icon }) => (
              <button
                type="button"
                key={id}
                aria-pressed={timeOfDay === id}
                onClick={() => selectTimeOfDay(id)}
              >
                <Icon size={14} />
                <span>{label}</span>
              </button>
            ))}
          </div>
          {timeOfDay !== "night" && !selectedUnit && (
            <div className="viewer-sun-finder" aria-label="Sun direction indicator">
              <span className="viewer-sun-finder-arrow" ref={sunArrowRef} aria-hidden="true">↑</span>
              <span>TURN TO SUN</span>
            </div>
          )}
          {tourActive && tourStep !== null && (
            <div className="viewer-tour-card" role="status" aria-live="polite">
              <div className="viewer-tour-copy">
                <span>GUIDED TOUR · {String(tourStep + 1).padStart(2, "0")} / {String(TOUR_STOPS.length).padStart(2, "0")}</span>
                <strong>{TOUR_STOPS[tourStep].title}</strong>
                <p>{TOUR_STOPS[tourStep].caption}</p>
                {!tourPlaying && <small>Paused · drag to look around, then resume when ready.</small>}
              </div>
              <div className="viewer-tour-actions">
                <button
                  type="button"
                  aria-label={tourPlaying ? "Pause guided tour" : "Resume guided tour"}
                  onClick={() => setTourPlaying((playing) => !playing)}
                >
                  {tourPlaying ? <Pause size={15} /> : <Play size={15} />}
                </button>
                <button type="button" aria-label="Next guided tour view" onClick={advanceTour}>
                  <ArrowRight size={16} />
                </button>
                <button type="button" aria-label="End guided tour" onClick={endTour}>
                  <X size={15} />
                </button>
              </div>
            </div>
          )}
          <div className="viewer-controls" aria-label="3D viewer controls">
            {selectedUnit && (
              <button type="button" className="viewer-back" onClick={resetViewer}>
                <X size={15} /> Building view
              </button>
            )}
            {!selectedUnit && !tourActive && (
              <button
                type="button"
                onClick={() => setAutoRotate((value) => !value)}
                aria-label={autoRotate ? "Pause auto-rotation" : "Start auto-rotation"}
                aria-pressed={autoRotate}
              >
                {autoRotate ? <Pause size={16} /> : <Play size={16} />}
              </button>
            )}
            <button type="button" onClick={() => rotateView(-1)} aria-label="Rotate view left">
              <ArrowLeft size={16} />
            </button>
            <button type="button" onClick={() => rotateView(1)} aria-label="Rotate view right">
              <ArrowRight size={16} />
            </button>
            <button type="button" onClick={resetViewer} aria-label="Reset camera">
              <RotateCcw size={17} />
            </button>
            <button type="button" onClick={toggleFullscreen} aria-label="Toggle fullscreen">
              <Expand size={17} />
            </button>
          </div>
          <div className="viewer-stage-hint">
            {selectedUnit
              ? selectedUnit.kind === "penthouse"
                ? `ROOFTOP · ${selectedHome?.code}`
                : `FLOOR ${String(selectedUnit.floor).padStart(2, "0")} · HOME ${selectedHome?.code}`
              : "DRAG TO ORBIT · USE ARROWS TO TURN · CLICK A WINDOW"}
          </div>
          <span className="viewer-stage-number">10 FLOORS + ROOF</span>
        </div>
        <aside className="viewer-navigator" aria-label="Apartment selector">
          <div className="navigator-title">
            <span className="navigator-icon"><Building2 size={17} strokeWidth={1.5} /></span>
            <div><span>THE BUILDING</span><strong>Find your floor</strong></div>
          </div>
          <p className="navigator-copy">Choose a floor home or select a rooftop penthouse to explore its illustrative interior.</p>
          {!selectedUnit && !tourActive && (
            <button type="button" className="navigator-tour-button" onClick={startTour}>
              <Play size={14} fill="currentColor" />
              <span>Take a guided tour</span>
              <ArrowRight size={14} />
            </button>
          )}
          <div className="floor-picker">
            {Array.from({ length: buildingConcept.floors }, (_, index) => {
              const floor = buildingConcept.floors - index;
              return (
                <button
                  type="button"
                  key={floor}
                  className={activeFloor === floor ? "floor-button floor-button--active" : "floor-button"}
                  aria-label={`Explore floor ${floor}`}
                  aria-pressed={activeFloor === floor}
                  onClick={() => selectUnit({ floor, apartment: 1, kind: "apartment" })}
                >
                  {String(floor).padStart(2, "0")}
                </button>
              );
            })}
          </div>
          <div className="home-picker">
            <span className="picker-label">{activeFloor ? `HOMES ON FLOOR ${String(activeFloor).padStart(2, "0")}` : "CHOOSE A FLOOR FIRST"}</span>
            <div className="home-picker-options">
              {Array.from({ length: buildingConcept.apartmentsPerFloor }, (_, index) => {
                const apartment = index + 1;
                const home = buildingConcept.apartmentTypes[index];
                const active = selectedUnit?.kind === "apartment" &&
                  selectedUnit.floor === activeFloor &&
                  selectedUnit.apartment === apartment;
                return (
                  <button
                    type="button"
                    key={apartment}
                    className={active ? "home-button home-button--active" : "home-button"}
                    aria-label={`Select Type ${home.code}, ${home.name}${activeFloor ? ` on floor ${activeFloor}` : ""}`}
                    aria-pressed={active}
                    disabled={!activeFloor}
                    onClick={() => activeFloor && selectUnit({ floor: activeFloor, apartment, kind: "apartment" })}
                  >
                    {home.code}
                  </button>
                );
              })}
            </div>
          </div>
          <div className="penthouse-picker">
            <span className="picker-label">ROOFTOP PENTHOUSES</span>
            <div className="home-picker-options">
              {buildingConcept.rooftopApartments.map((home) => {
                const active = selectedUnit?.kind === "penthouse" &&
                  selectedUnit.apartment === home.number;
                return (
                  <button
                    type="button"
                    key={home.code}
                    className={active ? "home-button home-button--active" : "home-button"}
                    aria-label={`Explore ${home.code}, ${home.name}`}
                    aria-pressed={active}
                    onClick={() => selectUnit({
                      floor: buildingConcept.floors,
                      apartment: home.number,
                      kind: "penthouse",
                    })}
                  >
                    {home.code}
                  </button>
                );
              })}
            </div>
          </div>
          {selectedUnit && (
            <section className="selected-home-panel" aria-label="Selected home details">
              <div className="selected-home-panel-heading">
                <span>ILLUSTRATIVE {selectedUnit.kind === "penthouse" ? "PENTHOUSE" : "HOME"} · {selectedHome?.name}</span>
                <strong>
                  {selectedUnit.kind === "penthouse"
                    ? selectedHome?.code
                    : `FLOOR ${String(selectedUnit.floor).padStart(2, "0")} · HOME ${selectedHome?.code}`}
                </strong>
              </div>
              <div className="selected-home-facts">
                <div><span>Area · concept</span><strong>{selectedHome?.areaM2} m²</strong></div>
                <div><span>Bedrooms · concept</span><strong>{selectedHome?.bedrooms}</strong></div>
                <div><span>Bathrooms · concept</span><strong>{selectedHome?.bathrooms}</strong></div>
                <div><span>Outdoor space · concept</span><strong>{selectedHome?.balcony}</strong></div>
              </div>
              <p className="selected-home-orientation">Front façade · southeast-facing (illustrative)</p>
              <p className="selected-home-exposure">
                <Sun size={13} aria-hidden="true" />
                <span>
                  {timeOfDay === "night"
                    ? "Night view · no direct sunlight"
                    : `${formatSunHour(sunHour)} · ${sunReading.exposure}`}
                </span>
              </p>
              <div className="selected-home-price">
                <span>Price</span>
                <strong>{property.price}</strong>
              </div>
              <p className="selected-home-note">Plans, measurements, price, and availability are placeholders until confirmed.</p>
            </section>
          )}
          <div className="sun-path-control">
            <div className="sun-path-heading">
              <span>ILLUSTRATIVE SUN PATH</span>
              <strong>{timeOfDay === "night" ? "Below horizon" : formatSunHour(sunHour)}</strong>
            </div>
            <label htmlFor="sun-path-range">Move sunlight through the day</label>
            <input
              id="sun-path-range"
              type="range"
              min={6}
              max={18}
              step={0.5}
              value={sunHour}
              disabled={timeOfDay === "night"}
              aria-valuetext={
                timeOfDay === "night"
                  ? "Night, sun below the horizon"
                  : `${formatSunHour(sunHour)}. ${sunReading.exposure}`
              }
              onChange={(event) => setSunHour(Number(event.target.value))}
            />
            <div className="sun-path-scale" aria-hidden="true">
              <span>06:00</span><span>12:00</span><span>18:00</span>
            </div>
            <p className="sun-path-exposure">
              <Sun size={14} aria-hidden="true" />
              {timeOfDay === "night" ? "Night view · no direct sunlight" : sunReading.exposure}
            </p>
            <p className="sun-path-note">Approximate only; season and surrounding buildings affect real sunlight.</p>
          </div>
          <div className="navigator-note">
            <span>i</span>
            <p>Floor and home positions are illustrative placeholders, not actual availability.</p>
          </div>
        </aside>
      </div>
      <div className="viewer-caption">
        <span><span className="caption-dot" /> {selectedUnit ? selectedUnit.kind === "penthouse" ? `Exploring rooftop ${selectedHome?.code}` : `Exploring floor ${selectedUnit.floor}, home ${selectedHome?.code}` : "40 illustrative homes + 2 rooftop homes · select a highlighted window"} <span className="caption-separator">·</span> Scroll to zoom</span>
        <span>CONCEPT BUILDING · DETAILS TO BE CONFIRMED</span>
      </div>
    </section>
  );
}
