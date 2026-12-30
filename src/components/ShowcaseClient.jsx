"use client";

import { useState } from "react";
import { MotionConfig } from "motion/react";
import { useLenis } from "lenis/react";
import { toast } from "sonner";
import FloatingHeader from "@/components/FloatingHeader";
import ZoomHero from "@/components/ZoomHero";
import KineticTapes from "@/components/KineticTapes";
import StorySection from "@/components/StorySection";
import FlavorShowcase from "@/components/FlavorShowcase";
import FlavorWheel from "@/components/FlavorWheel";
import OrderFlowSection from "@/components/OrderFlowSection";
import WhatsAppBuilder from "@/components/WhatsAppBuilder";
import ShowcaseFooter from "@/components/ShowcaseFooter";

export default function ShowcaseClient() {
  const [selectedFlavorIds, setSelectedFlavorIds] = useState(["original"]);
  const [hasCustomizedFlavors, setHasCustomizedFlavors] = useState(false);
  const [highlightPulse, setHighlightPulse] = useState(0);
  const lenis = useLenis();

  const handleToggleFlavor = (flavorId) => {
    setHasCustomizedFlavors(true);
    setSelectedFlavorIds((prev) => {
      if (prev.includes(flavorId)) {
        if (prev.length === 1) return prev;
        return prev.filter((id) => id !== flavorId);
      }
      return [...prev, flavorId];
    });
  };

  const handleSelectForWhatsApp = (flavor, options = {}) => {
    const shouldReplace = options.replace || !hasCustomizedFlavors;

    setSelectedFlavorIds((prev) => {
      if (shouldReplace) return [flavor.id];
      return prev.includes(flavor.id) ? prev : [...prev, flavor.id];
    });

    if (options.replace) {
      setHasCustomizedFlavors(false);
    }

    setHighlightPulse((n) => n + 1);
    toast.success(`Rasa ${flavor.name} masuk ke draft WhatsApp!`);

    const contactEl = document.querySelector("#kontak");
    if (contactEl) {
      if (lenis) {
        lenis.scrollTo(contactEl, { offset: -76, duration: 1.2 });
      } else {
        contactEl.scrollIntoView({ behavior: "smooth" });
      }
    }
  };

  return (
    <MotionConfig reducedMotion="user">
      <FloatingHeader />
      <main>
        <ZoomHero />
        <KineticTapes />
        <StorySection />
        <FlavorShowcase onSelectForWhatsApp={handleSelectForWhatsApp} />
        <FlavorWheel onSelectForWhatsApp={handleSelectForWhatsApp} />
        <OrderFlowSection />
        <WhatsAppBuilder
          selectedFlavorIds={selectedFlavorIds}
          onToggleFlavor={handleToggleFlavor}
          highlightPulse={highlightPulse}
        />
      </main>
      <ShowcaseFooter />
    </MotionConfig>
  );
}
