import React, { useEffect, useState } from 'react';
import { Navbar } from '@/components/Navbar';
import { SectionCard } from '@/components/SectionCard';
import { Section } from '@/lib/types';
import { supabase } from '@/integrations/supabase/client';

const Sections: React.FC = () => {
  const [sections, setSections] = useState<Section[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchSections();
    const channel = supabase.channel('sections-page').on('postgres_changes', { event: '*', schema: 'public', table: 'sections' }, fetchSections).subscribe();
    return () => { supabase.removeChannel(channel); };
  }, []);

  const fetchSections = async () => {
    const { data } = await supabase.from('sections').select('*').order('name');
    if (data) setSections(data as Section[]);
    setLoading(false);
  };

  return (
    <div className="min-h-screen bg-transparent relative overflow-hidden">
      {/* Gradient Background */}
      <div className="fixed inset-0 -z-10 pointer-events-none">
        <div className="absolute inset-0 bg-gradient-to-b from-blue-950 via-slate-950 to-slate-950" />
        <div className="absolute top-0 left-1/4 w-[600px] h-[600px] bg-blue-600/15 rounded-full blur-[150px]" />
        <div className="absolute top-1/4 right-1/4 w-[500px] h-[500px] bg-blue-500/10 rounded-full blur-[120px]" />
        <div className="absolute bottom-1/3 left-1/3 w-[400px] h-[400px] bg-amber-500/8 rounded-full blur-[100px]" />
        <div className="absolute inset-0 bg-gradient-to-t from-slate-950/50 via-transparent to-blue-950/30" />
      </div>
      
      <Navbar />
      <div className="container mx-auto px-4 py-8 relative z-10">
        <h1 className="text-3xl font-bold mb-2 text-foreground">All Sections</h1>
        <p className="text-muted-foreground mb-8">Choose a subject to explore doubts</p>
        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
            {[1,2,3,4,5,6].map(i => <div key={i} className="h-48 rounded-2xl bg-muted animate-pulse" />)}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
            {sections.map(s => <SectionCard key={s.id} section={s} />)}
          </div>
        )}
      </div>
    </div>
  );
};

export default Sections;
