import { motion } from "framer-motion";
import { GraduationCap } from "lucide-react";
import { InteractiveButton } from "./InteractiveButton";
import { Link } from "react-router-dom";

export function CTASection() {
  return (
    <section className="relative py-24 overflow-hidden">
      <div className="absolute inset-0 bg-gradient-to-r from-amber-600/20 via-yellow-600/20 to-amber-600/20" />
      <div className="absolute inset-0 bg-slate-900/90" />

      {/* Animated Background Elements */}
      <motion.div
        className="absolute top-0 left-1/4 w-96 h-96 rounded-full bg-amber-500/10 blur-3xl"
        animate={{
          scale: [1, 1.2, 1],
          opacity: [0.2, 0.3, 0.2],
        }}
        transition={{ duration: 5, repeat: Infinity }}
      />

      <div className="relative z-10 max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
        <motion.div initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }}>
          <motion.div
            whileHover={{ rotate: 360 }}
            transition={{ duration: 0.5 }}
            className="w-20 h-20 mx-auto mb-8 rounded-2xl bg-gradient-to-br from-amber-500 to-yellow-500 flex items-center justify-center shadow-lg shadow-amber-500/30"
          >
            <GraduationCap className="w-10 h-10 text-slate-900" />
          </motion.div>

          <h2 className="text-3xl sm:text-4xl font-serif text-white mb-4 text-balance">
            Ready to Begin Your <span className="italic">Learning Journey?</span>
          </h2>
          <p className="text-slate-400 mb-8 max-w-2xl mx-auto text-pretty">
            Join thousands of students already benefiting from peer learning. Sign up today and start asking doubts!
          </p>

          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link to="/signup">
              <InteractiveButton size="lg">Start Free Today</InteractiveButton>
            </Link>
            <a href="#features">
              <InteractiveButton size="lg" variant="outline" icon={false}>
                Learn More
              </InteractiveButton>
            </a>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
