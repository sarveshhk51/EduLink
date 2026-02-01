import { motion } from "framer-motion";
import { Award, Coffee } from "lucide-react";
import { TypedText } from "./TypedText";
import { InteractiveButton } from "./InteractiveButton";
import { Link } from "react-router-dom";

export function HeroSection() {
  return (
    <section className="relative min-h-screen flex items-center justify-center pt-20 overflow-hidden">
      {/* Gradient Overlays - more transparent to show neural network */}
      <div className="absolute inset-0 bg-gradient-to-b from-transparent via-slate-900/20 to-slate-900/50 pointer-events-none" />

      {/* Animated Shapes */}
      <motion.div
        className="absolute top-1/4 left-10 w-64 h-64 rounded-full bg-amber-500/10 blur-3xl"
        animate={{
          scale: [1, 1.2, 1],
          opacity: [0.3, 0.5, 0.3],
        }}
        transition={{ duration: 5, repeat: Infinity }}
      />
      <motion.div
        className="absolute bottom-1/4 right-10 w-80 h-80 rounded-full bg-blue-500/10 blur-3xl"
        animate={{
          scale: [1.2, 1, 1.2],
          opacity: [0.3, 0.5, 0.3],
        }}
        transition={{ duration: 6, repeat: Infinity }}
      />

      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid lg:grid-cols-2 gap-12 items-center">
          {/* Text Content with blur backdrop */}
          <motion.div
            initial={{ opacity: 0, x: -50 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.8 }}
            className="text-center lg:text-left relative"
          >
            {/* Blur backdrop behind text */}
            <div className="absolute -inset-8 bg-slate-950/40 backdrop-blur-md rounded-3xl -z-10" />
            <motion.span
              initial={{ opacity: 0, y: -20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 }}
              className="inline-block px-4 py-2 rounded-full bg-amber-500/10 border border-amber-500/30 text-amber-400 text-sm font-medium mb-6"
            >
              Welcome to EduLink
            </motion.span>

            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-serif text-white leading-tight mb-6">
              <span className="text-balance">Your Learning Journey</span>
              <br />
              <span className="bg-gradient-to-r from-amber-400 via-yellow-400 to-amber-500 bg-clip-text text-transparent italic">
                <TypedText
                  texts={["Begins Here", "Gets Easier", "Is Connected", "Grows Together"]}
                  speed={80}
                  delay={2500}
                />
              </span>
            </h1>

            <p className="text-lg text-slate-400 mb-4 max-w-xl mx-auto lg:mx-0 text-pretty">
              Connect with seniors, ask doubts, and earn rewards while helping fellow students succeed. Your peer
              learning community awaits.
            </p>
            
            <p className="text-sm text-amber-400/80 mb-8 max-w-xl mx-auto lg:mx-0 flex items-center gap-2 justify-center lg:justify-start">
              <span className="w-2 h-2 bg-amber-400 rounded-full animate-pulse" />
              Exclusively designed for students of Vishwakarma Institute of Technology, Pune
            </p>

            <div className="flex flex-col sm:flex-row gap-4 justify-center lg:justify-start">
              <Link to="/signup">
                <InteractiveButton size="lg" variant="primary">
                  Get Started - It's Free
                </InteractiveButton>
              </Link>
              <a href="#features">
                <InteractiveButton size="lg" variant="outline" icon={false}>
                  Explore Features
                </InteractiveButton>
              </a>
            </div>
          </motion.div>

          {/* Hero Image */}
          <motion.div
            initial={{ opacity: 0, x: 50 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.8, delay: 0.3 }}
            className="relative hidden lg:block"
          >
            <div className="relative">
              {/* Floating Cards */}
              <motion.div
                animate={{ y: [0, -10, 0] }}
                transition={{ duration: 3, repeat: Infinity }}
                className="absolute -top-4 -left-4 z-20 bg-gradient-to-br from-slate-800 to-slate-900 rounded-xl p-4 shadow-2xl border border-white/10"
              >
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-green-500/20 flex items-center justify-center">
                    <Award className="w-5 h-5 text-green-400" />
                  </div>
                  <div>
                    <div className="text-white font-semibold text-sm">+10 Points</div>
                    <div className="text-slate-400 text-xs">Answer Accepted!</div>
                  </div>
                </div>
              </motion.div>

              <motion.div
                animate={{ y: [0, 10, 0] }}
                transition={{ duration: 4, repeat: Infinity }}
                className="absolute -bottom-4 -right-4 z-20 bg-gradient-to-br from-slate-800 to-slate-900 rounded-xl p-4 shadow-2xl border border-white/10"
              >
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-amber-500/20 flex items-center justify-center">
                    <Coffee className="w-5 h-5 text-amber-400" />
                  </div>
                  <div>
                    <div className="text-white font-semibold text-sm">Free Coffee!</div>
                    <div className="text-slate-400 text-xs">Voucher Earned</div>
                  </div>
                </div>
              </motion.div>

              {/* Main Image Container */}
              <div className="relative rounded-2xl overflow-hidden border border-white/10 shadow-2xl">
                <div className="aspect-[4/3]">
                  <img
                    src="/college-students-studying.jpg"
                    alt="Students collaborating and studying together"
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="absolute inset-0 bg-gradient-to-t from-slate-900 via-transparent to-transparent" />
              </div>
            </div>
          </motion.div>
        </div>
      </div>

      {/* Scroll Indicator */}
      <motion.div
        className="absolute bottom-8 left-1/2 -translate-x-1/2"
        animate={{ y: [0, 10, 0] }}
        transition={{ duration: 1.5, repeat: Infinity }}
      >
        <div className="w-6 h-10 rounded-full border-2 border-white/30 flex items-start justify-center p-2">
          <motion.div
            className="w-1.5 h-1.5 rounded-full bg-amber-400"
            animate={{ y: [0, 12, 0] }}
            transition={{ duration: 1.5, repeat: Infinity }}
          />
        </div>
      </motion.div>
    </section>
  );
}

function GraduationCap(props: React.SVGProps<SVGSVGElement> & { className?: string }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      {...props}
    >
      <path d="M22 10v6M2 10l10-5 10 5-10 5z" />
      <path d="M6 12v5c3 3 9 3 12 0v-5" />
    </svg>
  );
}
