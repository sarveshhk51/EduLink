import { motion } from "framer-motion";
import { UserPlus, HelpCircle, MessageCircle, Trophy } from "lucide-react";

const steps = [
  {
    icon: UserPlus,
    step: "01",
    title: "Sign Up",
    description: "Register with your college email ID and set up your profile with your year of study.",
  },
  {
    icon: HelpCircle,
    step: "02",
    title: "Ask Doubts",
    description: "Post your academic or personal doubts in the appropriate category for seniors to see.",
  },
  {
    icon: MessageCircle,
    step: "03",
    title: "Get Answers",
    description: "Seniors respond with detailed answers and can attach helpful PDF documents.",
  },
  {
    icon: Trophy,
    step: "04",
    title: "Earn Rewards",
    description: "Seniors earn points for every answer. Reach 100 points for a free coffee voucher!",
  },
];

export function HowItWorksSection() {
  return (
    <section id="how-it-works" className="relative py-24 overflow-hidden">
      <div className="absolute inset-0 bg-gradient-to-b from-slate-900 to-slate-950" />

      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="text-center mb-16"
        >
          <span className="inline-block px-4 py-2 rounded-full bg-amber-500/10 border border-amber-500/30 text-amber-400 text-sm font-medium mb-4">
            How It Works
          </span>
          <h2 className="text-3xl sm:text-4xl font-serif text-white mb-4 text-balance">
            Simple Steps to
            <span className="bg-gradient-to-r from-amber-400 to-yellow-400 bg-clip-text text-transparent italic">
              {" "}
              Success
            </span>
          </h2>
          <p className="text-slate-400 max-w-2xl mx-auto text-pretty">
            Getting started with EduLink is easy. Follow these simple steps and join our thriving learning community.
          </p>
        </motion.div>

        <div className="relative">
          {/* Connection Line */}
          <div className="hidden lg:block absolute top-1/2 left-0 right-0 h-0.5 bg-gradient-to-r from-transparent via-amber-500/30 to-transparent -translate-y-1/2" />

          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-8">
            {steps.map((item, index) => (
              <motion.div
                key={item.step}
                initial={{ opacity: 0, y: 30 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: index * 0.15 }}
                className="relative"
              >
                <div className="bg-slate-800/50 backdrop-blur-sm rounded-2xl p-6 border border-white/5 text-center">
                  {/* Step Number */}
                  <div className="absolute -top-4 left-1/2 -translate-x-1/2 px-3 py-1 bg-gradient-to-r from-amber-500 to-yellow-500 rounded-full">
                    <span className="text-slate-900 font-bold text-sm">{item.step}</span>
                  </div>

                  <div className="w-16 h-16 mx-auto mt-4 mb-4 rounded-2xl bg-gradient-to-br from-slate-700 to-slate-800 flex items-center justify-center">
                    <item.icon className="w-8 h-8 text-amber-400" />
                  </div>

                  <h3 className="text-lg font-serif text-white mb-2">{item.title}</h3>
                  <p className="text-slate-400 text-sm">{item.description}</p>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
