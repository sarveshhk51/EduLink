import { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import { Link, useNavigate } from "react-router-dom";
import { 
  GraduationCap, 
  Home, 
  BookOpen, 
  MessageSquare, 
  Award,
  Coins,
  LogOut, 
  Menu,
  X,
  Plus,
  Search,
  CheckCircle2,
  Clock,
  ChevronLeft,
  ChevronRight,
  List,
  Beaker,
  Calculator,
  Code,
  Cpu,
  Database,
  Globe,
  Layers,
  Lightbulb,
  Microscope,
  Palette,
  PenTool,
  Settings,
  Zap,
  LucideIcon,
  Send,
  FileText,
  Upload,
  CreditCard,
  Shield,
  Brain
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { RedeemPoints } from "@/components/RedeemPoints";
import { useToast } from "@/hooks/use-toast";
import { GradientBackground } from "@/components/GradientBackground";
import { PullToRefresh } from "@/components/PullToRefresh";
import { SuccessPopup } from "@/components/SuccessPopup";
import { NotificationsPanel } from "@/components/NotificationsPanel";
import { FileUpload } from "@/components/FileUpload";
import { GlobalAIChatWidget } from "@/components/GlobalAIChatWidget";
import { IDCardUpload } from "@/components/IDCardUpload";
import { IDCardViewer } from "@/components/IDCardViewer";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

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

interface Section {
  id: string;
  name: string;
  color: string;
  icon: string;
}

const iconMap: Record<string, LucideIcon> = {
  BookOpen, Beaker, Calculator, Code, Cpu, Database, Globe, 
  Layers, Lightbulb, Microscope, Palette, PenTool, Settings, Zap
};

const getIconComponent = (iconName: string | null): LucideIcon => {
  if (!iconName) return BookOpen;
  return iconMap[iconName] || BookOpen;
};

const Dashboard = () => {
  const { user, signOut, isAdmin } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [doubts, setDoubts] = useState<Doubt[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [stats, setStats] = useState({ totalDoubts: 0, answeredDoubts: 0 });
  const [userPoints, setUserPoints] = useState(0);
  const [showLogoutDialog, setShowLogoutDialog] = useState(false);
  const [sections, setSections] = useState<Section[]>([]);
  
  // New doubt dialog state
  const [showNewDoubt, setShowNewDoubt] = useState(false);
  const [newDoubtTitle, setNewDoubtTitle] = useState("");
  const [newDoubtContent, setNewDoubtContent] = useState("");
  const [selectedSectionId, setSelectedSectionId] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);
  const [successMessage, setSuccessMessage] = useState("");
  const [notesUrl, setNotesUrl] = useState<string | null>(null);
  const [showIDCardUpload, setShowIDCardUpload] = useState(false);
  const [userFullName, setUserFullName] = useState<string | null>(null);
  const [userIdCardUrl, setUserIdCardUrl] = useState<string | null>(null);
  const [showIDCardViewer, setShowIDCardViewer] = useState(false);

  const userIdRef = useRef<string | null>(null);


  useEffect(() => {
    let doubtsChannel: ReturnType<typeof supabase.channel> | null = null;
    let profilesChannel: ReturnType<typeof supabase.channel> | null = null;

    const init = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        navigate("/login");
        return;
      }

      userIdRef.current = session.user.id;

      await Promise.all([
        fetchDoubts(),
        fetchStats(),
        fetchUserPoints(session.user.id),
        fetchSections(),
      ]);

      // Real-time subscriptions
      doubtsChannel = supabase
        .channel('dashboard-doubts')
        .on(
          'postgres_changes',
          { event: '*', schema: 'public', table: 'doubts' },
          () => {
            fetchDoubts();
            fetchStats();
          }
        )
        .subscribe();

      profilesChannel = supabase
        .channel('dashboard-profile')
        .on(
          'postgres_changes',
          { event: '*', schema: 'public', table: 'profiles', filter: `id=eq.${session.user.id}` },
          (payload) => {
            const nextPoints = (payload.new as any)?.points;
            if (typeof nextPoints === 'number') {
              setUserPoints(nextPoints);
            } else {
              fetchUserPoints(session.user.id);
            }
          }
        )
        .subscribe();
    };

    init();

    return () => {
      if (doubtsChannel) supabase.removeChannel(doubtsChannel);
      if (profilesChannel) supabase.removeChannel(profilesChannel);
    };
  }, [navigate]);

  const fetchSections = async () => {
    const { data } = await supabase
      .from("sections")
      .select("*")
      .order("name");
    if (data) setSections(data);
  };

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
    });
  };

  const fetchUserPoints = async (userId?: string) => {
    const id = userId || userIdRef.current;
    if (!id) return;
    const { data } = await supabase
      .from("profiles")
      .select("points, full_name, id_card_url")
      .eq("id", id)
      .maybeSingle();
    if (data) {
      setUserPoints(data.points);
      setUserFullName(data.full_name);
      setUserIdCardUrl(data.id_card_url);
    }
  };

  const handleSignOut = async () => {
    await signOut();
    toast({ title: "Signed out", description: "See you next time!" });
    navigate("/");
  };

  const handleSubmitDoubt = async () => {
    if (!user || !newDoubtTitle.trim() || !newDoubtContent.trim() || !selectedSectionId) return;
    
    setSubmitting(true);
    
    const { error } = await supabase
      .from("doubts")
      .insert({
        title: newDoubtTitle.trim(),
        content: newDoubtContent.trim(),
        section_id: selectedSectionId,
        user_id: user.id,
        notes_url: notesUrl
      });

    if (error) {
      toast({
        title: "Error",
        description: "Failed to post your doubt. Please try again.",
        variant: "destructive"
      });
    } else {
      setSuccessMessage("Doubt posted successfully!");
      setShowSuccess(true);
      setNewDoubtTitle("");
      setNewDoubtContent("");
      setSelectedSectionId("");
      setNotesUrl(null);
      setShowNewDoubt(false);
    }
    
    setSubmitting(false);
  };

  const filteredDoubts = doubts.filter((doubt) =>
    doubt.title.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const sidebarItems = [
    { icon: Home, label: "Dashboard", path: "/dashboard", active: true },
    { icon: MessageSquare, label: "My Doubts", path: "/my-doubts" },
    { icon: Award, label: "Leaderboard", path: "/leaderboard" },
  ];

  const sidebarWidth = sidebarCollapsed ? "w-[70px]" : "w-[280px]";

  return (
    <div className="h-screen overflow-hidden bg-transparent flex relative">
      <GradientBackground />
      {/* Sidebar */}
      <motion.aside
        initial={{ x: -280 }}
        animate={{ x: sidebarOpen ? 0 : -280 }}
        className={`fixed lg:relative z-40 ${sidebarWidth} h-screen bg-slate-900/95 backdrop-blur-xl border-r border-white/10 flex flex-col transition-all duration-300 overflow-y-auto`}
      >
        {/* Logo */}
        <div className="p-4 border-b border-white/10">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-amber-400 to-yellow-500 flex items-center justify-center shadow-lg shadow-amber-500/30 flex-shrink-0">
              <GraduationCap className="w-6 h-6 text-slate-900" />
            </div>
            {!sidebarCollapsed && (
              <span className="text-xl font-bold bg-gradient-to-r from-amber-400 to-yellow-400 bg-clip-text text-transparent">
                EduLink
              </span>
            )}
          </div>
        </div>

        {/* Collapse Toggle Button - Desktop */}
        <button
          onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
          className="hidden lg:flex absolute -right-3 top-20 w-6 h-6 bg-slate-800 border border-white/10 rounded-full items-center justify-center text-slate-400 hover:text-white hover:bg-slate-700 transition-colors z-50"
        >
          {sidebarCollapsed ? (
            <ChevronRight className="w-4 h-4" />
          ) : (
            <ChevronLeft className="w-4 h-4" />
          )}
        </button>

        {/* Navigation */}
        <nav className="flex-1 p-4 space-y-2 overflow-y-auto">
          {/* Dashboard */}
          <Link
            to="/dashboard"
            className="flex items-center gap-3 px-4 py-3 rounded-xl transition-all bg-amber-500/20 text-amber-400"
            title={sidebarCollapsed ? "Dashboard" : undefined}
          >
            <Home className="w-5 h-5 flex-shrink-0" />
            {!sidebarCollapsed && <span className="font-medium">Dashboard</span>}
          </Link>

          {/* Sections - Always Visible */}
          {!sidebarCollapsed && (
            <div>
              <div className="flex items-center gap-3 px-4 py-3 text-slate-400">
                <BookOpen className="w-5 h-5 flex-shrink-0" />
                <span className="font-medium">Sections</span>
              </div>
              <div className="space-y-1 ml-4">
                {sections.map((section) => {
                  const IconComponent = getIconComponent(section.icon);
                  return (
                    <Link
                      key={section.id}
                      to={`/section/${section.id}`}
                      className="flex items-center gap-3 px-4 py-2.5 rounded-xl transition-all text-slate-400 hover:text-white hover:bg-white/5"
                    >
                      <div 
                        className="w-2 h-2 rounded-full flex-shrink-0"
                        style={{ backgroundColor: section.color }}
                      />
                      <IconComponent className="w-4 h-4 flex-shrink-0" style={{ color: section.color }} />
                      <span className="text-sm font-medium">{section.name}</span>
                    </Link>
                  );
                })}
              </div>
            </div>
          )}

          {/* All Doubts */}
          <Link
            to="/sections"
            className="flex items-center gap-3 px-4 py-3 rounded-xl transition-all text-slate-400 hover:text-white hover:bg-white/5"
            title={sidebarCollapsed ? "All Doubts" : undefined}
          >
            <List className="w-5 h-5 flex-shrink-0" />
            {!sidebarCollapsed && <span className="font-medium">All Doubts</span>}
          </Link>

          {/* My Doubts */}
          <Link
            to="/my-doubts"
            className="flex items-center gap-3 px-4 py-3 rounded-xl transition-all text-slate-400 hover:text-white hover:bg-white/5"
            title={sidebarCollapsed ? "My Doubts" : undefined}
          >
            <MessageSquare className="w-5 h-5 flex-shrink-0" />
            {!sidebarCollapsed && <span className="font-medium">My Doubts</span>}
          </Link>

          {/* Leaderboard */}
          <Link
            to="/leaderboard"
            className="flex items-center gap-3 px-4 py-3 rounded-xl transition-all text-slate-400 hover:text-white hover:bg-white/5"
            title={sidebarCollapsed ? "Leaderboard" : undefined}
          >
            <Award className="w-5 h-5 flex-shrink-0" />
            {!sidebarCollapsed && <span className="font-medium">Leaderboard</span>}
          </Link>

          {/* Stats */}
          <Link
            to="/stats"
            className="flex items-center gap-3 px-4 py-3 rounded-xl transition-all text-slate-400 hover:text-white hover:bg-white/5"
            title={sidebarCollapsed ? "Stats" : undefined}
          >
            <Brain className="w-5 h-5 flex-shrink-0" />
            {!sidebarCollapsed && <span className="font-medium">FocusAI Stats</span>}
          </Link>

          {/* View ID Card - Always visible */}
          <button
            onClick={() => {
              if (userIdCardUrl) {
                setShowIDCardViewer(true);
              } else {
                setShowIDCardUpload(true);
              }
            }}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all text-slate-400 hover:text-white hover:bg-white/5 ${sidebarCollapsed ? "justify-center" : ""}`}
            title={sidebarCollapsed ? "View ID Card" : undefined}
          >
            <CreditCard className="w-5 h-5 flex-shrink-0" />
            {!sidebarCollapsed && <span className="font-medium">View ID Card</span>}
          </button>

          {/* Admin Panel - Only for admins */}
          {isAdmin && (
            <Link
              to="/admin"
              className="flex items-center gap-3 px-4 py-3 rounded-xl transition-all text-slate-400 hover:text-white hover:bg-white/5"
              title={sidebarCollapsed ? "Admin Panel" : undefined}
            >
              <Shield className="w-5 h-5 flex-shrink-0" />
              {!sidebarCollapsed && <span className="font-medium">Admin Panel</span>}
            </Link>
          )}
        </nav>

        {/* User Section */}
        <div className="p-4 border-t border-white/10">
          {!sidebarCollapsed && (
            <button
              onClick={() => setShowIDCardUpload(true)}
              className="w-full flex items-center gap-3 px-4 py-3 rounded-xl bg-slate-800/50 hover:bg-slate-700/50 transition-colors cursor-pointer group"
            >
              <div className="w-10 h-10 rounded-full bg-gradient-to-br from-amber-500/20 to-yellow-500/20 flex items-center justify-center flex-shrink-0">
                <span className="text-amber-400 font-bold">
                  {userFullName?.charAt(0).toUpperCase() || user?.email?.charAt(0).toUpperCase() || "U"}
                </span>
              </div>
              <div className="flex-1 min-w-0 text-left">
                <p className="text-white font-medium truncate">{userFullName || user?.email}</p>
                <p className="text-slate-500 text-sm">Student</p>
              </div>
              <Upload className="w-4 h-4 text-slate-500 group-hover:text-amber-400 transition-colors" />
            </button>
          )}
          
          {/* Collapsed state - clickable avatar */}
          {sidebarCollapsed && (
            <button
              onClick={() => setShowIDCardUpload(true)}
              className="w-full flex items-center justify-center p-3 rounded-xl hover:bg-slate-800/50 transition-colors"
              title="Upload/Update ID Card"
            >
              <div className="w-10 h-10 rounded-full bg-gradient-to-br from-amber-500/20 to-yellow-500/20 flex items-center justify-center">
                <span className="text-amber-400 font-bold">
                  {userFullName?.charAt(0).toUpperCase() || user?.email?.charAt(0).toUpperCase() || "U"}
                </span>
              </div>
            </button>
          )}
          
          <button
            onClick={() => setShowLogoutDialog(true)}
            className={`w-full mt-3 flex items-center gap-3 px-4 py-3 rounded-xl text-slate-400 hover:text-red-400 hover:bg-red-500/10 transition-all ${sidebarCollapsed ? 'justify-center' : ''}`}
            title={sidebarCollapsed ? "Sign Out" : undefined}
          >
            <LogOut className="w-5 h-5 flex-shrink-0" />
            {!sidebarCollapsed && <span className="font-medium">Sign Out</span>}
          </button>
        </div>
      </motion.aside>

      {/* Logout Confirmation Dialog */}
      <AlertDialog open={showLogoutDialog} onOpenChange={setShowLogoutDialog}>
        <AlertDialogContent className="bg-slate-900 border-slate-700">
          <AlertDialogHeader>
            <AlertDialogTitle className="text-white">Confirm Logout</AlertDialogTitle>
            <AlertDialogDescription className="text-slate-400">
              Are you sure you want to sign out? You will need to sign in again to access your account.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="bg-slate-800 text-white border-slate-700 hover:bg-slate-700">
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={handleSignOut}
              className="bg-red-600 hover:bg-red-700 text-white"
            >
              Sign Out
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Main Content */}
      <div className="flex-1 min-w-0 h-screen overflow-y-auto">
        {/* Top Bar */}
        <header className="sticky top-0 z-30 bg-slate-950/80 backdrop-blur-xl border-b border-white/10 px-6 py-4">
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

            <div className="flex items-center gap-3">
              <NotificationsPanel />
              <Dialog open={showNewDoubt} onOpenChange={setShowNewDoubt}>
                <DialogTrigger asChild>
                  <Button className="bg-gradient-to-r from-amber-500 to-yellow-500 hover:from-amber-600 hover:to-yellow-600 text-slate-900">
                    <Plus className="w-5 h-5 mr-2" />
                    Ask Doubt
                  </Button>
                </DialogTrigger>
              <DialogContent className="bg-slate-900 border-slate-700">
                <DialogHeader>
                  <DialogTitle className="text-white">Ask a New Doubt</DialogTitle>
                </DialogHeader>
                <div className="space-y-4 mt-4">
                  <div>
                    <Select value={selectedSectionId} onValueChange={setSelectedSectionId}>
                      <SelectTrigger className="bg-slate-800/50 border-slate-700 text-white">
                        <SelectValue placeholder="Select a section" />
                      </SelectTrigger>
                      <SelectContent className="bg-slate-800 border-slate-700">
                        {sections.map((section) => (
                          <SelectItem 
                            key={section.id} 
                            value={section.id}
                            className="text-white hover:bg-slate-700 focus:bg-slate-700"
                          >
                            <div className="flex items-center gap-2">
                              <div 
                                className="w-2 h-2 rounded-full"
                                style={{ backgroundColor: section.color }}
                              />
                              {section.name}
                            </div>
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Input
                      placeholder="What's your question?"
                      value={newDoubtTitle}
                      onChange={(e) => setNewDoubtTitle(e.target.value)}
                      className="bg-slate-800/50 border-slate-700 text-white placeholder:text-slate-500"
                    />
                  </div>
                  <div>
                    <Textarea
                      placeholder="Describe your doubt in detail..."
                      value={newDoubtContent}
                      onChange={(e) => setNewDoubtContent(e.target.value)}
                      className="bg-slate-800/50 border-slate-700 text-white placeholder:text-slate-500 min-h-32"
                    />
                  </div>
                  <FileUpload
                    onFileUploaded={(url) => setNotesUrl(url)}
                    currentFile={notesUrl}
                    onRemove={() => setNotesUrl(null)}
                  />
                  <Button
                    onClick={handleSubmitDoubt}
                    disabled={submitting || !newDoubtTitle.trim() || !newDoubtContent.trim() || !selectedSectionId}
                    className="w-full bg-gradient-to-r from-amber-500 to-yellow-500 hover:from-amber-600 hover:to-yellow-600 text-slate-900"
                  >
                    {submitting ? "Posting..." : "Post Doubt"}
                    <Send className="w-4 h-4 ml-2" />
                  </Button>
                </div>
              </DialogContent>
              </Dialog>
            </div>
          </div>
        </header>

        {/* Content */}
        <PullToRefresh onRefresh={async () => { await fetchDoubts(); await fetchStats(); await fetchUserPoints(); }} className="flex-1">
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
              <div className="flex items-center justify-between gap-4 mb-4">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 rounded-xl bg-amber-500/20 flex items-center justify-center">
                    <Coins className="w-6 h-6 text-amber-400" />
                  </div>
                  <div>
                    <p className="text-slate-400 text-sm">Your Points</p>
                    <p className="text-2xl font-bold text-white">{userPoints}</p>
                  </div>
                </div>
              </div>
              <RedeemPoints points={userPoints} onPointsUpdate={fetchUserPoints} />
            </motion.div>
          </div>

          {/* Recent Doubts */}
          <div>
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-bold text-white">Recent Doubts</h2>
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
        </PullToRefresh>
      </div>

      {/* Mobile Overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-black/50 z-30 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Success Popup */}
      <SuccessPopup
        isOpen={showSuccess}
        onClose={() => setShowSuccess(false)}
        title="Success!"
        message={successMessage}
        type="doubt"
      />

      {/* ID Card Upload Dialog */}
      <IDCardUpload
        isOpen={showIDCardUpload}
        onClose={() => setShowIDCardUpload(false)}
        onSuccess={() => fetchUserPoints()}
      />

      {/* ID Card Viewer */}
      {showIDCardViewer && userIdCardUrl && (
        <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4">
          <IDCardViewer
            idCardUrl={userIdCardUrl}
            prnNumber=""
            userName={userFullName || user?.email || "Student"}
            isVerified={false}
            onBack={() => setShowIDCardViewer(false)}
          />
        </div>
      )}

      {/* Global AI Chat Widget */}
      <GlobalAIChatWidget />
    </div>
  );
};

export default Dashboard;
