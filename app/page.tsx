import { Navbar } from "@/components/layout/Navbar";
import { Hero } from "@/components/sections/Hero";
import { ApartmentViewer } from "@/components/sections/ApartmentViewer";
import { ApartmentDetails } from "@/components/sections/ApartmentDetails";
import { Gallery } from "@/components/sections/Gallery";
import { Location } from "@/components/sections/Location";
import { Contact } from "@/components/sections/Contact";
import { Footer } from "@/components/layout/Footer";

export default function Home() {
  return (
    <>
      <Navbar />
      <main>
        <Hero />
        <ApartmentViewer />
        <ApartmentDetails />
        <Gallery />
        <Location />
        <Contact />
      </main>
      <Footer />
    </>
  );
}
