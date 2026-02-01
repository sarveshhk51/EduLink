import { 
  Header, 
  HeroSection, 
  FeaturesSection, 
  HowItWorksSection, 
  TestimonialsSection, 
  CTASection, 
  AdBanner,
  NeuralNetworkBackground,
  CreatorsSection 
} from "@/components/landing";
import { AIChatWidget } from "@/components/ai-chat";

const Landing = () => {
  return (
    <div className="min-h-screen relative overflow-hidden">
      <NeuralNetworkBackground />
      <Header />
      <main>
        <HeroSection />
        <FeaturesSection />
        <HowItWorksSection />
        <TestimonialsSection />
        <CTASection />
        <CreatorsSection />
        <AdBanner />
      </main>
      
      {/* Footer */}
      <footer className="relative z-10 border-t border-white/10 py-12 bg-slate-950/80 backdrop-blur-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-amber-400 to-yellow-500 flex items-center justify-center">
                <svg
                  className="w-5 h-5 text-slate-900"
                  xmlns="http://www.w3.org/2000/svg"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M22 10v6M2 10l10-5 10 5-10 5z" />
                  <path d="M6 12v5c3 3 9 3 12 0v-5" />
                </svg>
              </div>
              <span className="text-xl font-bold bg-gradient-to-r from-amber-400 to-yellow-400 bg-clip-text text-transparent">
                EduLink
              </span>
            </div>
            <p className="text-slate-500 text-sm">
              © {new Date().getFullYear()} EduLink. All rights reserved.
            </p>
          </div>
        </div>
      </footer>

      {/* AI Chat Widget */}
      <AIChatWidget />
    </div>
  );
};

export default Landing;
