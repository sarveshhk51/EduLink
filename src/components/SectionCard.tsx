import React from 'react';
import { Link } from 'react-router-dom';
import { Section } from '@/lib/types';
import { Calculator, Atom, FlaskConical, Code, Dna, BookOpen, HelpCircle, MessageSquare } from 'lucide-react';

interface SectionCardProps {
  section: Section;
}

const iconMap: Record<string, React.ReactNode> = {
  Calculator: <Calculator className="w-8 h-8" />,
  Atom: <Atom className="w-8 h-8" />,
  FlaskConical: <FlaskConical className="w-8 h-8" />,
  Code: <Code className="w-8 h-8" />,
  Dna: <Dna className="w-8 h-8" />,
  BookOpen: <BookOpen className="w-8 h-8" />,
};

const colorMap: Record<string, string> = {
  indigo: 'from-indigo-500 to-purple-600',
  blue: 'from-blue-500 to-cyan-500',
  green: 'from-green-500 to-emerald-500',
  purple: 'from-purple-500 to-pink-500',
  emerald: 'from-emerald-500 to-teal-500',
  amber: 'from-amber-500 to-orange-500',
};

export const SectionCard: React.FC<SectionCardProps> = ({ section }) => {
  const icon = section.icon ? iconMap[section.icon] : <HelpCircle className="w-8 h-8" />;
  const gradientClass = section.color ? colorMap[section.color] : 'from-primary to-accent';

  return (
    <Link
      to={`/section/${section.id}`}
      className="group block"
    >
      <div className="relative overflow-hidden rounded-2xl bg-card border border-border/50 p-6 transition-all duration-300 hover:shadow-lg hover:shadow-primary/10 hover:-translate-y-1 hover:border-primary/30">
        {/* Gradient background on hover */}
        <div className={`absolute inset-0 bg-gradient-to-br ${gradientClass} opacity-0 group-hover:opacity-5 transition-opacity duration-300`} />
        
        {/* Icon */}
        <div className={`inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-gradient-to-br ${gradientClass} text-primary-foreground mb-4 shadow-lg group-hover:scale-110 transition-transform duration-300`}>
          {icon}
        </div>
        
        {/* Content */}
        <h3 className="text-xl font-bold text-foreground mb-2 group-hover:text-primary transition-colors">
          {section.name}
        </h3>
        <p className="text-muted-foreground text-sm mb-4 line-clamp-2">
          {section.description}
        </p>
        
        {/* Stats */}
        <div className="flex items-center gap-2 text-sm">
          <div className="flex items-center gap-1 px-3 py-1 rounded-full bg-muted text-muted-foreground">
            <MessageSquare className="w-4 h-4" />
            <span className="font-medium">{section.doubt_count}</span>
            <span className="text-xs">doubts</span>
          </div>
        </div>
      </div>
    </Link>
  );
};
