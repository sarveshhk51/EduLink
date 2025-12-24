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
    <div className="min-h-screen bg-background">
      <Navbar />
      <div className="container mx-auto px-4 py-8">
        <h1 className="text-3xl font-bold mb-2">All Sections</h1>
        <p className="text-muted-foreground mb-8">Choose a subject to explore doubts</p>
        {loading ? (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1,2,3,4,5,6].map(i => <div key={i} className="h-48 rounded-2xl bg-muted animate-pulse" />)}
          </div>
        ) : (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {sections.map(s => <SectionCard key={s.id} section={s} />)}
          </div>
        )}
      </div>
    </div>
  );
};

export default Sections;
