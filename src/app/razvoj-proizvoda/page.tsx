import type { Metadata } from "next";
import { LandingFooter, LandingNav } from "@/features/landing/LandingChrome";
import { ProductRoadmap } from "@/features/landing/ProductRoadmap";
import "@/features/landing/landing.css";

export const metadata: Metadata = {
  title: "Razvoj proizvoda – Rezervo",
  description: "Šta Rezervo danas nudi salonima, šta pripremamo i kako možete predložiti novu funkciju.",
  alternates: { canonical: "/razvoj-proizvoda" },
};

export default function ProductRoadmapPage() {
  return <main className="landing-page landing-subpage">
    <LandingNav home="/" />
    <ProductRoadmap />
    <LandingFooter home="/" />
  </main>;
}
