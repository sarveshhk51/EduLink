import { motion } from "framer-motion";
import { Quote, Star } from "lucide-react";

const testimonials = [
  {
    name: "Priya Sharma",
    year: "Final Year - CSE",
    content:
      "EduLink helped me clear my placement doubts. The seniors were incredibly helpful and their PDF notes were gold!",
    rating: 5,
    image: "/indian-female-college-student-portrait.jpg",
  },
  {
    name: "Rahul Verma",
    year: "TY - Mechanical",
    content: "I earned 5 free coffee vouchers by helping juniors. It feels great to contribute while getting rewarded!",
    rating: 5,
    image: "/indian-male-college-student.png",
  },
  {
    name: "Ananya Patel",
    year: "SY - Electronics",
    content: "The categorized doubt sections make it so easy to find relevant help. Best peer learning platform ever!",
    rating: 5,
    image: "/indian-female-engineering-student-portrait.jpg",
  },
];

export function TestimonialsSection() {
  return (
    <section id="testimonials" className="relative py-24 overflow-hidden">
      <div className="absolute inset-0 bg-gradient-to-b from-slate-950 to-slate-900" />

      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="text-center mb-16"
        >
          <span className="inline-block px-4 py-2 rounded-full bg-green-500/10 border border-green-500/30 text-green-400 text-sm font-medium mb-4">
            Student Success Stories
          </span>
          <h2 className="text-3xl sm:text-4xl font-serif text-white mb-4 text-balance">
            Transforming Lives,
            <span className="bg-gradient-to-r from-amber-400 to-yellow-400 bg-clip-text text-transparent italic">
              {" "}
              One Lesson at a Time
            </span>
          </h2>
          <p className="text-slate-400 max-w-2xl mx-auto text-pretty">
            Hear from our students and lifelong learners about their EduLink experience.
          </p>
        </motion.div>

        <div className="grid md:grid-cols-3 gap-6">
          {testimonials.map((testimonial, index) => (
            <motion.div
              key={testimonial.name}
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: index * 0.1 }}
              whileHover={{ y: -5 }}
              className="relative bg-slate-800/50 backdrop-blur-sm rounded-2xl p-6 border border-white/5"
            >
              {/* Quote Icon */}
              <Quote className="w-10 h-10 text-amber-500/20 mb-4" />

              {/* Stars */}
              <div className="flex gap-1 mb-4">
                {Array.from({ length: testimonial.rating }).map((_, i) => (
                  <Star key={i} className="w-4 h-4 fill-amber-400 text-amber-400" />
                ))}
              </div>

              {/* Content */}
              <p className="text-slate-300 mb-6 leading-relaxed italic">"{testimonial.content}"</p>

              {/* Author */}
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-full overflow-hidden border-2 border-amber-500/30">
                  <img
                    src={testimonial.image}
                    alt={testimonial.name}
                    className="w-full h-full object-cover"
                  />
                </div>
                <div>
                  <p className="text-white font-medium">{testimonial.name}</p>
                  <p className="text-slate-500 text-sm">{testimonial.year}</p>
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
