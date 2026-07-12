import { Footer } from "@/components/footer";
import { Hero } from "@/components/hero";
import { LiveOverview } from "@/components/home/live-overview";
import { AIPicksPreview } from "@/components/home/ai-picks-preview";
import { FeaturesSection } from "@/components/home/features-section";
import { WhySection } from "@/components/home/why-section";

export default function Home() {
  return (
    <div className="relative min-h-screen overflow-x-hidden">
      <div className="pointer-events-none fixed inset-0 grid-bg" />
      <main>
        <Hero />
        <LiveOverview />
        <AIPicksPreview />
        <FeaturesSection />
        <WhySection />
      </main>
      <Footer />
    </div>
  );
}
