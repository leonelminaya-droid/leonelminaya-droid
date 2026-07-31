import SmoothScroll from "@/components/landing/SmoothScroll";
import Navbar from "@/components/landing/Navbar";
import Hero from "@/components/landing/Hero";
import Marquee from "@/components/landing/Marquee";
import Manifesto from "@/components/landing/Manifesto";
import BentoModules from "@/components/landing/BentoModules";
import ParrakeAI from "@/components/landing/ParrakeAI";
import Waitlist from "@/components/landing/Waitlist";
import FAQ from "@/components/landing/FAQ";
import Footer from "@/components/landing/Footer";

export default function Landing() {
  return (
    <SmoothScroll>
      <main data-testid="landing-page" className="relative bg-background text-foreground grain">
        <Navbar />
        <Hero />
        <Marquee />
        <Manifesto />
        <BentoModules />
        <ParrakeAI />
        <Waitlist />
        <FAQ />
        <Footer />
      </main>
    </SmoothScroll>
  );
}
