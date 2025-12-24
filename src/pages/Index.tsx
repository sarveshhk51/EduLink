import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Navbar } from '@/components/Navbar';
import { SectionCard } from '@/components/SectionCard';
import { Section } from '@/lib/types';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/button';
import { GraduationCap, Users, MessageSquare, Shield, ArrowRight, Sparkles } from 'lucide-react';

const Index: React.FC = () => {
  const { user } = useAuth();
  const [sections, setSections] = useState<Section[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchSections();
    const channel = supabase
      .channel('sections-realtime')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'sections' }, () => {
        fetchSections();
      })
      .subscribe();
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
      
      {/* Hero Section */}
      <section className="relative overflow-hidden py-20 lg:py-32">
        <div className="absolute inset-0 gradient-hero opacity-5" />
        <div className="container mx-auto px-4 relative z-10">
          <div className="max-w-3xl mx-auto text-center animate-slide-up">
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-primary/10 text-primary text-sm font-medium mb-6">
              <Sparkles className="w-4 h-4" />
              Peer Learning Made Easy
            </div>
            <h1 className="text-4xl md:text-6xl font-bold mb-6">
              Learn Together with{' '}
              <span className="text-gradient">EduLink</span>
            </h1>
            <p className="text-xl text-muted-foreground mb-8">
              Post your doubts, get answers from peers, and grow together. Join thousands of students helping each other succeed.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              {user ? (
                <Button asChild size="lg" className="gradient-primary text-primary-foreground shadow-glow">
                  <Link to="/sections">Browse Sections <ArrowRight className="ml-2 w-5 h-5" /></Link>
                </Button>
              ) : (
                <>
                  <Button asChild size="lg" className="gradient-primary text-primary-foreground shadow-glow">
                    <Link to="/auth?tab=signup">Get Started Free <ArrowRight className="ml-2 w-5 h-5" /></Link>
                  </Button>
                  <Button asChild size="lg" variant="outline">
                    <Link to="/auth">Sign In</Link>
                  </Button>
                </>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="py-16 bg-muted/30">
        <div className="container mx-auto px-4">
          <div className="grid md:grid-cols-3 gap-8">
            {[
              { icon: MessageSquare, title: 'Ask Doubts', desc: 'Post your questions and get help from peers instantly.' },
              { icon: Users, title: 'Peer Learning', desc: 'Learn from and teach others in your community.' },
              { icon: Shield, title: 'Verified Answers', desc: 'Admin-verified answers ensure quality learning.' },
            ].map((f, i) => (
              <div key={i} className="text-center p-6 rounded-2xl bg-card border border-border/50 animate-slide-up" style={{ animationDelay: `${i * 0.1}s` }}>
                <div className="w-14 h-14 mx-auto mb-4 rounded-xl gradient-primary flex items-center justify-center">
                  <f.icon className="w-7 h-7 text-primary-foreground" />
                </div>
                <h3 className="text-xl font-bold mb-2">{f.title}</h3>
                <p className="text-muted-foreground">{f.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Sections Preview */}
      <section className="py-16">
        <div className="container mx-auto px-4">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold mb-4">Explore Subjects</h2>
            <p className="text-muted-foreground">Choose a subject to view and post doubts</p>
          </div>
          {loading ? (
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
              {[1,2,3].map(i => <div key={i} className="h-48 rounded-2xl bg-muted animate-pulse" />)}
            </div>
          ) : (
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
              {sections.slice(0, 6).map(s => <SectionCard key={s.id} section={s} />)}
            </div>
          )}
          <div className="text-center mt-8">
            <Button asChild variant="outline" size="lg">
              <Link to="/sections">View All Sections <ArrowRight className="ml-2 w-4 h-4" /></Link>
            </Button>
          </div>
        </div>
      </section>
    </div>
  );
};

export default Index;
