export type InformationStatus =
  | "confirmed"
  | "illustrative"
  | "to-be-confirmed";

export type SelectedUnit =
  | {
      kind: "apartment";
      floor: number;
      apartment: number;
    }
  | {
      kind: "penthouse";
      floor: number;
      apartment: number;
    };

type ApartmentType = {
  code: string;
  name: string;
  areaM2: number;
  bedrooms: number | string;
  bathrooms: number | string;
  balcony: string;
  balconyWidth: number;
  balconyDepth: number;
  balconyStyle: "juliet" | "standard" | "wide" | "corner";
  interiorScale: [number, number];
  windowWidth: number;
};

type PenthouseType = {
  number: number;
  code: string;
  name: string;
  areaM2: number;
  bedrooms: number | string;
  bathrooms: number | string;
  balcony: string;
  balconyWidth: number;
  balconyDepth: number;
  interiorScale: [number, number];
  windowWidth: number;
};

/* -------------------------------------------------------
   PROPERTY INFORMATION
------------------------------------------------------- */

export const property = {
  name: "The Gjakova Residence",
  shortName: "Gjakova Residence",
  slogan: "A new perspective on living.",
  location: "Gjakova, Kosovo",

  description:
    "The Gjakova Residence is a residential building concept designed around contemporary architecture, comfortable living spaces, and a modern residential experience in Gjakova.",

  longDescription:
    "Discover The Gjakova Residence through an interactive architectural experience. Explore the building, view the illustrative apartment layouts, and discover the proposed residential concept. Detailed plans, specifications, pricing, and availability will be published once officially confirmed.",

  price: "Price on request",
  currency: "EUR",

  project: {
    type: "Residential development",
    status: "To be confirmed",
    developer: "To be confirmed",
    architect: "To be confirmed",
    constructionStart: "To be confirmed",
    expectedCompletion: "To be confirmed",
    registration: "To be confirmed",
  },

  building: {
    floors: 10,
    rooftopApartments: 2,
    apartmentCount: 40,
    totalConceptHomes: 42,
    buildingType: "Multi-storey residential building",
    structure: "To be confirmed",
    facade: "Contemporary architectural concept",
    orientation: "Southeast-facing front façade (illustrative)",
    status: "Illustrative concept",
  },

  specifications: {
    totalFloors: {
      value: 10,
      status: "illustrative" as InformationStatus,
    },
    apartmentsPerFloor: {
      value: 4,
      status: "illustrative" as InformationStatus,
    },
    totalApartments: {
      value: 40,
      status: "illustrative" as InformationStatus,
    },
    penthouses: {
      value: 2,
      status: "illustrative" as InformationStatus,
    },
    parkingSpaces: {
      value: "To be confirmed",
      status: "to-be-confirmed" as InformationStatus,
    },
    elevators: {
      value: "To be confirmed",
      status: "to-be-confirmed" as InformationStatus,
    },
    heating: {
      value: "To be confirmed",
      status: "to-be-confirmed" as InformationStatus,
    },
    cooling: {
      value: "To be confirmed",
      status: "to-be-confirmed" as InformationStatus,
    },
    energyRating: {
      value: "To be confirmed",
      status: "to-be-confirmed" as InformationStatus,
    },
  },

  amenities: [
    {
      id: "parking",
      name: "Parking",
      description: "Parking arrangements to be confirmed.",
      icon: "car-front",
      status: "to-be-confirmed" as InformationStatus,
    },
    {
      id: "elevator",
      name: "Elevator",
      description: "Elevator facilities to be confirmed.",
      icon: "arrow-up-down",
      status: "to-be-confirmed" as InformationStatus,
    },
    {
      id: "balconies",
      name: "Private balconies",
      description:
        "Outdoor spaces included in the illustrative apartment concept.",
      icon: "sun",
      status: "illustrative" as InformationStatus,
    },
    {
      id: "security",
      name: "Building security",
      description: "Security systems and arrangements to be confirmed.",
      icon: "shield-check",
      status: "to-be-confirmed" as InformationStatus,
    },
    {
      id: "green-spaces",
      name: "Green spaces",
      description: "Landscaping shown in the illustrative 3D environment.",
      icon: "trees",
      status: "illustrative" as InformationStatus,
    },
    {
      id: "smart-home",
      name: "Smart home",
      description: "Smart home features to be confirmed.",
      icon: "house",
      status: "to-be-confirmed" as InformationStatus,
    },
  ],

  surroundings: {
    address: "To be confirmed",
    neighborhood: "To be confirmed",
    city: "Gjakova",
    country: "Kosovo",
    coordinates: null as { lat: number; lng: number } | null,
    nearbyPlaces: [] as {
      name: string;
      distance: string;
      category: string;
    }[],
  },

  pricing: {
    startingPrice: null as number | null,
    pricePerM2: null as number | null,
    currency: "EUR",
    paymentPlans: "To be confirmed",
    reservationFee: "To be confirmed",
    note: "Contact us for confirmed pricing and availability.",
  },

  contact: {
    phone: "",
    email: "",
    whatsapp: "",
    officeAddress: "To be confirmed",
    workingHours: "To be confirmed",
  },

  media: {
    logo: "/images/logo.svg",
    hero: "/images/residence-hero.jpg",
    gallery: [
      {
        id: "exterior",
        title: "Building exterior",
        image: "/images/residence-exterior.jpg",
        description: "Illustrative exterior visualization.",
      },
      {
        id: "entrance",
        title: "Main entrance",
        image: "/images/residence-entrance.jpg",
        description: "Illustrative entrance visualization.",
      },
      {
        id: "terrace",
        title: "Rooftop terraces",
        image: "/images/residence-rooftop.jpg",
        description: "Illustrative rooftop visualization.",
      },
      {
        id: "interior",
        title: "Apartment interior",
        image: "/images/residence-interior.jpg",
        description: "Illustrative apartment interior.",
      },
    ],
  },

  apartmentModelAvailable: false,

  informationNotice:
    "Some information and 3D visualizations represent an illustrative concept. Final architectural plans, measurements, prices, technical specifications, and availability must be confirmed by the property developer.",
};

/* -------------------------------------------------------
   BUILDING CONCEPT
   Used by ApartmentScene and ApartmentViewer.
------------------------------------------------------- */

export const buildingConcept = {
  floors: 10,
  apartmentsPerFloor: 4,
  frontAzimuth: 135,

  apartmentTypes: [
    {
      code: "A",
      name: "Classic Apartment",
      areaM2: 66,
      bedrooms: 1,
      bathrooms: 1,
      balcony: "Standard balcony",
      balconyWidth: 1.8,
      balconyDepth: 0.9,
      balconyStyle: "standard",
      interiorScale: [0.88, 0.9],
      windowWidth: 1.25,
    },
    {
      code: "B",
      name: "Comfort Apartment",
      areaM2: 76,
      bedrooms: 2,
      bathrooms: 1,
      balcony: "Standard balcony",
      balconyWidth: 2.0,
      balconyDepth: 1.0,
      balconyStyle: "standard",
      interiorScale: [1.0, 1.0],
      windowWidth: 1.4,
    },
    {
      code: "C",
      name: "Premium Apartment",
      areaM2: 94,
      bedrooms: 2,
      bathrooms: 2,
      balcony: "Wide balcony",
      balconyWidth: 2.5,
      balconyDepth: 1.15,
      balconyStyle: "wide",
      interiorScale: [1.12, 1.08],
      windowWidth: 1.65,
    },
    {
      code: "D",
      name: "Corner Apartment",
      areaM2: 88,
      bedrooms: 2,
      bathrooms: 2,
      balcony: "Corner balcony",
      balconyWidth: 2.3,
      balconyDepth: 1.1,
      balconyStyle: "corner",
      interiorScale: [1.08, 1.05],
      windowWidth: 1.55,
    },
  ] satisfies ApartmentType[],

  rooftopApartments: [
    {
      number: 1,
      code: "PH01",
      name: "Penthouse One",
      areaM2: 126,
      bedrooms: "To be confirmed",
      bathrooms: "To be confirmed",
      balcony: "Private rooftop terrace",
      balconyWidth: 5.0,
      balconyDepth: 2.6,
      interiorScale: [1.25, 1.2],
      windowWidth: 2.5,
    },
    {
      number: 2,
      code: "PH02",
      name: "Penthouse Two",
      areaM2: 148,
      bedrooms: "To be confirmed",
      bathrooms: "To be confirmed",
      balcony: "Private rooftop terrace",
      balconyWidth: 5.5,
      balconyDepth: 3.0,
      interiorScale: [1.4, 1.3],
      windowWidth: 2.8,
    },
  ] satisfies PenthouseType[],
};

/* -------------------------------------------------------
   APARTMENT HELPERS
------------------------------------------------------- */

export function getConceptHome(unit: SelectedUnit) {
  if (unit.kind === "penthouse") {
    return (
      buildingConcept.rooftopApartments.find(
        (home) => home.number === unit.apartment,
      ) ?? buildingConcept.rooftopApartments[0]
    );
  }

  return (
    buildingConcept.apartmentTypes[unit.apartment - 1] ??
    buildingConcept.apartmentTypes[0]
  );
}

export function getApartmentTypes() {
  return buildingConcept.apartmentTypes;
}

export function getAllConceptHomes() {
  return [
    ...buildingConcept.apartmentTypes,
    ...buildingConcept.rooftopApartments,
  ];
}

export function getConceptSummary() {
  return {
    floors: buildingConcept.floors,
    apartmentsPerFloor: buildingConcept.apartmentsPerFloor,
    apartments: buildingConcept.floors * buildingConcept.apartmentsPerFloor,
    penthouses: buildingConcept.rooftopApartments.length,
    totalHomes:
      buildingConcept.floors * buildingConcept.apartmentsPerFloor +
      buildingConcept.rooftopApartments.length,
  };
}
