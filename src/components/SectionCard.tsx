import React from 'react';
import { Link } from 'react-router-dom';
import { Section } from '@/lib/types';
import { 
  Calculator, Atom, FlaskConical, Code, Dna, BookOpen, HelpCircle, 
  MessageSquare, User, Beaker, Cpu, Database, Globe, Layers, 
  Lightbulb, Microscope, Palette, PenTool, Settings, Zap,
  LucideIcon
} from 'lucide-react';

interface SectionCardProps {
  section: Section;
}

const iconMap: Record<string, LucideIcon> = {
  Calculator, Atom, FlaskConical, Code, Dna, BookOpen, HelpCircle,
  MessageSquare, User, Beaker, Cpu, Database, Globe, Layers,
  Lightbulb, Microscope, Palette, PenTool, Settings, Zap
};

const getIconComponent = (iconName: string | null): LucideIcon => {
  if (!iconName) return BookOpen;
  return iconMap[iconName] || BookOpen;
};

export const SectionCard: React.FC<SectionCardProps> = ({ section }) => {
  const IconComponent = getIconComponent(section.icon);

  return (
    <Link
      to={`/section/${section.id}`}
      className="group block"
    >
      <div className="relative overflow-hidden rounded-2xl bg-card border border-border/50 p-6 transition-all duration-300 hover:shadow-lg hover:shadow-amber-500/20 hover:-translate-y-1 hover:border-amber-500/30">
        {/* Gradient background on hover */}
        <div className="absolute inset-0 bg-gradient-to-br from-amber-500 to-yellow-500 opacity-0 group-hover:opacity-5 transition-opacity duration-300" />
        
        {/* Icon - Always amber/yellow like EduLink */}
        <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-gradient-to-br from-amber-400 to-yellow-500 text-slate-900 mb-4 shadow-lg shadow-amber-500/30 group-hover:scale-110 transition-transform duration-300">
          <IconComponent className="w-8 h-8" />
        </div>
        
        {/* Content */}
        <h3 className="text-xl font-bold text-foreground mb-2 group-hover:text-amber-400 transition-colors">
          {section.name}
        </h3>
        <p className="text-muted-foreground text-sm mb-4 line-clamp-2">
          {section.description}
        </p>
        
        {/* Stats */}
        <div className="flex items-center gap-2 text-sm">
          <div className="flex items-center gap-1 px-3 py-1 rounded-full bg-amber-500/10 text-amber-400">
            <MessageSquare className="w-4 h-4" />
            <span className="font-medium">{section.doubt_count}</span>
            <span className="text-xs">doubts</span>
          </div>
        </div>
      </div>
    </Link>
  );
};
