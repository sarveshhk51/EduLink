import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Link, useNavigate } from "react-router-dom";
import { 
  GraduationCap, 
  Home, 
  BookOpen, 
  MessageSquare, 
  Award, 
  Coffee, 
  LogOut, 
  Menu,
  X,
  Plus,
  Search,
  Filter,
  CheckCircle2,
  Clock
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { DoubtCard } from "@/components/DoubtCard";
import { useToast } from "@/hooks/use-toast";

interface Doubt {
  id: string;
  title: string;
  content: string;
  section_id: string;
  user_id: string;
  created_at: string;
  answer_count: number;
  logic_verified: string;
  sections?: { name: string; color: string } | null;
  profiles?: { full_name: string | null } | null;
}

const Dashboard = () => {
  const { user, signOut } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [doubts, setDoubts] = useState<Doubt[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [stats, setStats] = useState({ totalDoubts: 0, answeredDoubts: 0, points: 0 });

  useEffect(() => {
    if (!user) {
      navigate("/login");
      return;
    }
    fetchDoubts();
    fetchStats();
  }, [user, navigate]);

  const fetchDoubts = async () => {
    const { data, error } = await supabase
      .from("doubts")
      .select(`*, sections(name, color)`)
      .order("created_at", { ascending: false })
      .limit(20);

    if (data) setDoubts(data as Doubt[]);
    setLoading(false);
  };

  const fetchStats = async () => {
    const { count: totalDoubts } = await supabase
      .from("doubts")
      .select("*", { count: "exact", head: true });

    const { count: answeredDoubts } = await supabase
      .from("doubts")
      .select("*", { count: "exact", head: true })
      .gt("answer_count", 0);

    setStats({
      totalDoubts: totalDoubts || 0,
      answeredDoubts: answeredDoubts || 0,
      points: 0,
    });
  };

  const handleSignOut = async () => {
    await signOut();
    toast({ title: "Signed out", description: "See you next time!" });
    navigate("/");
  };

  const filteredDoubts = doubts.filter((doubt) =>
    doubt.title.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const sidebarItems = [
    { icon: Home, label: "Dashboard", path: "/dashboard", active: true },
    { icon: BookOpen, label: "Sections", path: "/sections" },
    { icon: MessageSquare, label: "My Doubts", path: "/my-doubts" },
    { icon: Award, label: "Leaderboard", path: "/leaderboard" },
  ];

  return (
    <div className="min-h-screen bg-slate-950 flex">
      {/* Sidebar */}
      <motion.aside
        initial={{ x: -280 }}
        animate={{ x: sidebarOpen ? 0 : -280 }}
        className={`fixed lg:relative z-40 w-[280px] h-screen bg-slate-900/95 backdrop-blur-xl border-r border-white/10 flex flex-col`}
      >
        {/* Logo */}
        <div className="p-6 border-b border-white/10">
          <Link to="/" className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-amber-400 to-yellow-500 flex items-center justify-center shadow-lg shadow-amber-500/30">
              <GraduationCap className="w-6 h-6 text-slate-900" />
            </div>
            <span className="text-xl font-bold bg-gradient-to-r from-amber-400 to-yellow-400 bg-clip-text text-transparent">
              EduLink
            </span>
          </Link>
        </div>

        {/* Navigation */}
        <nav className="flex-1 p-4 space-y-2">
          {sidebarItems.map((item) => (
            <Link
              key={item.label}
              to={item.path}
              className={`flex items-center gap-3 px-4 py-3 rounded-xl transition-all ${
                item.active
                  ? "bg-amber-500/20 text-amber-400"
                  : "text-slate-400 hover:text-white hover:bg-white/5"
              }`}
            >
              <item.icon className="w-5 h-5" />
              <span className="font-medium">{item.label}</span>
            </Link>
          ))}
        </nav>

        {/* User Section */}
        <div className="p-4 border-t border-white/10">
          <div className="flex items-center gap-3 px-4 py-3 rounded-xl bg-slate-800/50">
            <div className="w-10 h-10 rounded-full bg-gradient-to-br from-amber-500/20 to-yellow-500/20 flex items-center justify-center">
              <span className="text-amber-400 font-bold">
                {user?.email?.charAt(0).toUpperCase() || "U"}
              </span>
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-white font-medium truncate">{user?.email}</p>
              <p className="text-slate-500 text-sm">Student</p>
            </div>
          </div>
          <button
            onClick={handleSignOut}
            className="w-full mt-3 flex items-center gap-3 px-4 py-3 rounded-xl text-slate-400 hover:text-red-400 hover:bg-red-500/10 transition-all"
          >
            <LogOut className="w-5 h-5" />
            <span className="font-medium">Sign Out</span>
          </button>
        </div>
      </motion.aside>

      {/* Main Content */}
      <div className="flex-1 min-w-0">
        {/* Top Bar */}
        <header className="sticky top-0 z-30 bg-slate-950/95 backdrop-blur-xl border-b border-white/10 px-6 py-4">
          <div className="flex items-center justify-between gap-4">
            <button
              onClick={() => setSidebarOpen(!sidebarOpen)}
              className="lg:hidden p-2 text-slate-400 hover:text-white"
            >
              {sidebarOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>

            <div className="flex-1 max-w-xl">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-500" />
                <Input
                  placeholder="Search doubts..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-10 bg-slate-800/50 border-slate-700 text-white placeholder:text-slate-500"
                />
              </div>
            </div>

            <Button className="bg-gradient-to-r from-amber-500 to-yellow-500 hover:from-amber-600 hover:to-yellow-600 text-slate-900">
              <Plus className="w-5 h-5 mr-2" />
              Ask Doubt
            </Button>
          </div>
        </header>

        {/* Content */}
        <main className="p-6">
          {/* Stats */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="bg-slate-900/50 rounded-2xl p-6 border border-white/10"
            >
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-xl bg-blue-500/20 flex items-center justify-center">
                  <MessageSquare className="w-6 h-6 text-blue-400" />
                </div>
                <div>
                  <p className="text-slate-400 text-sm">Total Doubts</p>
                  <p className="text-2xl font-bold text-white">{stats.totalDoubts}</p>
                </div>
              </div>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 }}
              className="bg-slate-900/50 rounded-2xl p-6 border border-white/10"
            >
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-xl bg-green-500/20 flex items-center justify-center">
                  <CheckCircle2 className="w-6 h-6 text-green-400" />
                </div>
                <div>
                  <p className="text-slate-400 text-sm">Answered</p>
                  <p className="text-2xl font-bold text-white">{stats.answeredDoubts}</p>
                </div>
              </div>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 }}
              className="bg-slate-900/50 rounded-2xl p-6 border border-white/10"
            >
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-xl bg-amber-500/20 flex items-center justify-center">
                  <Coffee className="w-6 h-6 text-amber-400" />
                </div>
                <div>
                  <p className="text-slate-400 text-sm">Coffee Vouchers</p>
                  <p className="text-2xl font-bold text-white">0</p>
                </div>
              </div>
            </motion.div>
          </div>

          {/* Recent Doubts */}
          <div>
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-bold text-white">Recent Doubts</h2>
              <Link
                to="/sections"
                className="text-amber-400 hover:text-amber-300 text-sm font-medium"
              >
                View All
              </Link>
            </div>

            {loading ? (
              <div className="grid gap-4">
                {[1, 2, 3].map((i) => (
                  <div
                    key={i}
                    className="h-32 rounded-2xl bg-slate-800/50 animate-pulse"
                  />
                ))}
              </div>
            ) : filteredDoubts.length === 0 ? (
              <div className="text-center py-12">
                <MessageSquare className="w-16 h-16 text-slate-600 mx-auto mb-4" />
                <p className="text-slate-400">No doubts found. Be the first to ask!</p>
              </div>
            ) : (
              <div className="grid gap-4">
                {filteredDoubts.map((doubt) => (
                  <motion.div
                    key={doubt.id}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="bg-slate-900/50 rounded-2xl p-6 border border-white/10 hover:border-amber-500/30 transition-all cursor-pointer"
                  >
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-2">
                          <span
                            className="px-2 py-1 rounded-full text-xs font-medium"
                            style={{
                              backgroundColor: `${doubt.sections?.color}20`,
                              color: doubt.sections?.color || "#f59e0b",
                            }}
                          >
                            {doubt.sections?.name || "General"}
                          </span>
                          {doubt.logic_verified === "verified" && (
                            <span className="px-2 py-1 rounded-full text-xs font-medium bg-green-500/20 text-green-400">
                              Verified
                            </span>
                          )}
                        </div>
                        <h3 className="text-lg font-semibold text-white mb-2 line-clamp-1">
                          {doubt.title}
                        </h3>
                        <p className="text-slate-400 text-sm line-clamp-2">
                          {doubt.content}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="text-slate-500 text-sm">
                          {doubt.answer_count} answers
                        </p>
                        <p className="text-slate-600 text-xs mt-1">
                          <Clock className="w-3 h-3 inline mr-1" />
                          {new Date(doubt.created_at).toLocaleDateString()}
                        </p>
                      </div>
                    </div>
                  </motion.div>
                ))}
              </div>
            )}
          </div>
        </main>
      </div>

      {/* Mobile Overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-black/50 z-30 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}
    </div>
  );
};

export default Dashboard;
