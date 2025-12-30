import { motion } from "framer-motion";

interface Creator {
  name: string;
  rollNumber: string;
  image?: string;
  role?: string;
}

const creators: Creator[] = [
  { name: "Sarvesh Kuber", rollNumber: "ROLL001", image: "/creators/sarvesh-kuber.jpg", role: "Group Leader" },
  { name: "Team Member 2", rollNumber: "ROLL002", image: "/placeholder-user.jpg" },
  { name: "Team Member 3", rollNumber: "ROLL003", image: "/placeholder-user.jpg" },
  { name: "Team Member 4", rollNumber: "ROLL004", image: "/placeholder-user.jpg" },
];
export const CreatorsSection = () => {
  return (
    <section className="relative z-10 py-20 bg-slate-950/60 backdrop-blur-sm border-t border-white/5">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Section Header */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6 }}
          className="text-center mb-16"
        >
          <span className="inline-block px-4 py-1.5 rounded-full bg-amber-500/10 border border-amber-500/20 text-amber-400 text-sm font-medium mb-4">
            Meet The Team
          </span>
          <h2 className="text-3xl md:text-4xl font-bold text-white mb-4">
            The <span className="bg-gradient-to-r from-amber-400 to-yellow-400 bg-clip-text text-transparent">Creators</span>
          </h2>
          <p className="text-slate-400 max-w-2xl mx-auto">
            The brilliant minds behind EduLink who made peer-to-peer learning possible.
          </p>
        </motion.div>

        {/* Creators Grid */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-6 md:gap-8">
          {creators.map((creator, index) => (
            <motion.div
              key={index}
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.5, delay: index * 0.1 }}
              className="group"
            >
              <div className="relative bg-slate-900/50 rounded-2xl p-4 border border-white/5 hover:border-amber-500/30 transition-all duration-300 hover:shadow-lg hover:shadow-amber-500/5">
                {/* Glow Effect */}
                <div className="absolute inset-0 rounded-2xl bg-gradient-to-br from-amber-500/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
                
                {/* Image Container */}
                <div className="relative mb-4">
                  <div className="aspect-square rounded-xl overflow-hidden bg-slate-800 ring-2 ring-white/5 group-hover:ring-amber-500/20 transition-all duration-300">
                    <img
                      src={creator.image}
                      alt={creator.name}
                      className="w-full h-full object-cover grayscale group-hover:grayscale-0 transition-all duration-500"
                    />
                  </div>
                  {/* Decorative Corner */}
                  <div className="absolute -bottom-1 -right-1 w-6 h-6 bg-gradient-to-br from-amber-400 to-yellow-500 rounded-lg opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
                </div>

                {/* Info */}
                <div className="relative text-center">
                  <h3 className="font-semibold text-white group-hover:text-amber-400 transition-colors duration-300">
                    {creator.name}
                  </h3>
                  {creator.role && (
                    <span className="inline-block mt-1 px-2 py-0.5 text-xs font-medium bg-amber-500/20 text-amber-400 rounded-full">
                      {creator.role}
                    </span>
                  )}
                  <p className="text-sm text-slate-500 font-mono mt-1">
                    {creator.rollNumber}
                  </p>
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
};
