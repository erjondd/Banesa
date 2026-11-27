# Gjakova Residence

A Next.js and React Three Fiber website for the **Gjakova Residence** residential property concept in Gjakova, Kosovo.

The project includes a responsive property presentation, a 3D building concept, floor and home selection, approximate day/night lighting, and a guided tour.

> **Concept notice:** Most property details and 3D layouts are illustrative placeholders. Confirm all prices, measurements, specifications, availability, and architectural plans before publishing or using the site commercially.

## Requirements

- Node.js 18 or newer
- npm 9 or newer

## Installation

```bash
npm install
```

## Run locally

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in a browser.

## Available scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start the Next.js development server |
| `npm run build` | Create a production build |
| `npm run start` | Start the production build |
| `npm run lint` | Run ESLint |

Before deployment, run:

```bash
npm run lint
npm run build
```

## Customize the property

Update property content, building values, apartment types, contact details, and media paths in [`data/property.ts`](data/property.ts).

Important fields include:

- `property.name`, `property.location`, and `property.description`
- `property.project`
- `property.building`
- `property.specifications`
- `property.pricing`
- `property.contact`
- `property.media`
- `buildingConcept.apartmentTypes`
- `buildingConcept.rooftopApartments`

Keep placeholder information clearly marked until it has been verified.

## Add an architect apartment model

1. Obtain an approved, optimized GLB model from the architect.
2. Copy the model to `public/models/apartment.glb`.
3. Set `property.apartmentModelAvailable` to `true` in [`data/property.ts`](data/property.ts).

The viewer will continue to use the built-in illustrative building until an approved apartment model is added.

See [`public/models/README.md`](public/models/README.md) for the model filename and activation flag.

## Add images

Place website images in `public/`, preferably in `public/images/`.

Then update the image paths in [`data/property.ts`](data/property.ts). The current media fields use paths such as:

```text
/images/residence-hero.jpg
/images/residence-exterior.jpg
/images/residence-entrance.jpg
/images/residence-rooftop.jpg
/images/residence-interior.jpg
```

## Main project structure

```text
app/                  Next.js pages, layout, and global styles
components/layout/    Navbar and footer
components/sections/  Property sections and 3D viewer
data/property.ts      Property content and building configuration
data/solar.ts         Illustrative sun-path calculations
public/               Static images and 3D models
```

## Deployment

Build and deploy the project as a standard Next.js application. It can be hosted on Vercel or another Node.js hosting platform that supports Next.js.
