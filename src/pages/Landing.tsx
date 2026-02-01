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
import { GlobalAIChatWidget } from "@/components/GlobalAIChatWidget";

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
            <div className="text-center">
              <p className="text-slate-400 text-sm">
                Exclusively for Vishwakarma Institute of Technology, Pune
              </p>
              <p className="text-slate-500 text-xs mt-1">
                © {new Date().getFullYear()} EduLink. All rights reserved.
              </p>
            </div>
          </div>
        </div>
      </footer>

      {/* AI Chat Widget */}
      <GlobalAIChatWidget />
    </div>
  );
};

export default Landing;
