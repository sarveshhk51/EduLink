import { motion } from "framer-motion";
import { MessageSquare, FileText, Gift, Shield, Clock, Users, Bot } from "lucide-react";

const features = [
  {
    icon: MessageSquare,
    title: "Ask Doubts Instantly",
    description: "Post your academic or personal doubts and get answers from experienced seniors in your college.",
    color: "from-blue-500 to-cyan-500",
  },
  {
    icon: Bot,
    title: "AI Assistant",
    description: "Meet EduLink AI - your 24/7 personal study companion! Ask anything and get instant, helpful responses.",
    color: "from-amber-500 to-yellow-500",
  },
  {
    icon: Gift,
    title: "Earn Rewards",
    description: "Get 10 points per answer. Answer 10 questions and earn a free coffee voucher from the canteen!",
    color: "from-green-500 to-emerald-500",
  },
  {
    icon: Shield,
    title: "VIT Pune Exclusive",
    description: "Only students with valid VIT Pune email IDs can join, ensuring a trusted learning environment.",
    color: "from-purple-500 to-pink-500",
  },
  {
    icon: FileText,
    title: "PDF Attachments",
    description: "Seniors can upload PDF files with detailed explanations, notes, and study materials.",
    color: "from-red-500 to-orange-500",
  },
  {
    icon: Users,
    title: "Year-wise Network",
    description: "Connect with students from FY to Final Year. Build lasting academic relationships.",
    color: "from-indigo-500 to-violet-500",
  },
];

export function FeaturesSection() {
  return (
    <section id="features" className="relative py-24 overflow-hidden">
      {/* Background Elements */}
      <div className="absolute inset-0 bg-gradient-to-b from-slate-900 via-slate-900/95 to-slate-900" />

      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="text-center mb-16"
        >
          <span className="inline-block px-4 py-2 rounded-full bg-blue-500/10 border border-blue-500/30 text-blue-400 text-sm font-medium mb-4">
            Why Choose EduLink
          </span>
          <h2 className="text-3xl sm:text-4xl font-serif text-white mb-4 text-balance">
            Everything You Need to
            <span className="bg-gradient-to-r from-amber-400 to-yellow-400 bg-clip-text text-transparent italic"> Excel</span>
          </h2>
          <p className="text-slate-400 max-w-2xl mx-auto text-pretty">
            A comprehensive peer learning platform designed to make your college journey smoother and more rewarding.
          </p>
        </motion.div>

        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {features.map((feature, index) => (
            <motion.div
              key={feature.title}
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: index * 0.1 }}
              whileHover={{ y: -5 }}
              className="group relative bg-slate-800/50 backdrop-blur-sm rounded-2xl p-6 border border-white/5 hover:border-white/10 transition-all duration-300"
            >
              <div
                className={`w-12 h-12 rounded-xl bg-gradient-to-br ${feature.color} flex items-center justify-center mb-4 group-hover:scale-110 transition-transform duration-300`}
              >
                <feature.icon className="w-6 h-6 text-white" />
              </div>

              <h3 className="text-xl font-serif text-white mb-2">{feature.title}</h3>
              <p className="text-slate-400 text-sm leading-relaxed">{feature.description}</p>

              {/* Hover glow effect */}
              <div
                className={`absolute inset-0 rounded-2xl bg-gradient-to-br ${feature.color} opacity-0 group-hover:opacity-5 transition-opacity duration-300`}
              />
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
