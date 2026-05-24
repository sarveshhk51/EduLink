import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useNavigate } from "react-router-dom";
import { 
  GraduationCap, 
  Home, 
  MessageSquare, 
  Award, 
  LogOut, 
  Menu,
  X,
  ChevronLeft,
  ChevronRight,
  BookOpen,
  User,
  Sparkles,
  Coins,
  Shield,
  Bot,
  CreditCard,
  Upload,
  BadgeCheck,
  Brain,
  Calendar
} from "lucide-react";
import { NotificationsPanel } from "@/components/NotificationsPanel";
import { ProfileMenu } from "@/components/ProfileMenu";
import { IDCardViewer } from "@/components/IDCardViewer";
import { IDCardUpload } from "@/components/IDCardUpload";
import { GlobalAIChatWidget } from "@/components/GlobalAIChatWidget";
import { VerifiedBadge } from "@/components/VerifiedBadge";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { NavLink } from "react-router-dom";
import { Button } from "@/components/ui/button";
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
import { RedeemPoints } from "@/components/RedeemPoints";
import { GradientBackground } from "@/components/GradientBackground";

interface Section {
  id: string;
  name: string;
  color: string;
  icon: string;
  description: string | null;
}

interface Profile {
  full_name: string | null;
  email: string;
  points: number;
  id_card_url: string | null;
  prn_number: string | null;
  id_verified?: string;
}

// Module-level cache so sidebar data persists across page navigations
let cachedSections: Section[] = [];
let cachedProfile: Profile | null = null;
let cachedIsAdmin = false;

interface DashboardLayoutProps {
  children: React.ReactNode;
  activeRoute: string;
}

const DashboardLayout = ({ children, activeRoute }: DashboardLayoutProps) => {
  const { user, signOut } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [showLogoutDialog, setShowLogoutDialog] = useState(false);
  const [showIDCard, setShowIDCard] = useState(false);
  const [showIDCardUpload, setShowIDCardUpload] = useState(false);
  
  const [sections, setSections] = useState<Section[]>(() => cachedSections);
  const [userProfile, setUserProfile] = useState<Profile | null>(() => cachedProfile);
  const [isAdmin, setIsAdmin] = useState(() => cachedIsAdmin);

  useEffect(() => {
    if (cachedSections.length === 0) fetchSections();

    if (!user) {
      setUserProfile(null);
      setIsAdmin(false);
      cachedProfile = null;
      cachedIsAdmin = false;
      return;
    }

    if (!cachedProfile) fetchUserProfile();
    if (!cachedIsAdmin) checkAdminStatus();

    const profileChannel = supabase
      .channel('layout-profile')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'profiles', filter: `id=eq.${user.id}` },
        (payload) => {
          const next = payload.new as any;
          if (next && typeof next.points === 'number') {
            setUserProfile(prev => {
              const updated = prev ? {
                ...prev,
                full_name: next.full_name ?? prev.full_name ?? null,
                email: next.email ?? prev.email ?? user.email ?? '',
                points: next.points,
                id_card_url: next.id_card_url ?? prev.id_card_url ?? null,
                prn_number: next.prn_number ?? prev.prn_number ?? null,
              } : null;
              cachedProfile = updated;
              return updated;
            });
          } else {
            fetchUserProfile();
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(profileChannel);
    };
  }, [user]);

  const fetchSections = async () => {
    const { data } = await supabase
      .from("sections")
      .select("*")
      .order("name");
    if (data) {
      cachedSections = data;
      setSections(data);
    }
  };

  const fetchUserProfile = async () => {
    if (!user) return;
    const { data } = await supabase
      .from("profiles")
      .select("*")
      .eq("id", user.id)
      .maybeSingle() as { data: any };
    if (data) {
      cachedProfile = data as Profile;
      setUserProfile(data as Profile);
    }
  };

  const checkAdminStatus = async () => {
    if (!user) return;
    const { data } = await supabase
      .from("user_roles")
      .select("role")
      .eq("user_id", user.id)
      .eq("role", "admin")
      .maybeSingle();
    const adminFlag = !!data;
    cachedIsAdmin = adminFlag;
    setIsAdmin(adminFlag);
  };

  const handlePointsUpdate = () => {
    fetchUserProfile();
  };

  const handleSignOut = async () => {
    await signOut();
    toast({ title: "Signed out", description: "See you next time!" });
    navigate("/");
  };

  const getIconComponent = (iconName: string) => {
    switch (iconName) {
      case "BookOpen": return BookOpen;
      case "MessageSquare": return MessageSquare;
      case "User": return User;
      default: return Sparkles;
    }
  };

  const sidebarWidth = sidebarCollapsed ? "w-[70px]" : "w-[280px]";

  return (
    <div className="h-screen overflow-hidden bg-transparent flex relative">
      <GradientBackground />
      {/* Sidebar - static, no remount animation */}
      <aside
        className={`fixed lg:relative z-40 ${sidebarWidth} h-screen bg-slate-900/95 backdrop-blur-xl border-r border-white/10 flex flex-col transition-[width] duration-300 overflow-y-auto ${sidebarOpen ? "translate-x-0" : "-translate-x-full"} lg:translate-x-0`}
      >
        {/* Logo - Static, no navigation */}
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
        <nav className="flex-1 p-4 space-y-2">
          {/* Dashboard Link */}
          <NavLink
            to="/dashboard"
            className={`flex items-center gap-3 px-4 py-3 rounded-xl transition-all ${
              activeRoute === "/dashboard" && !showIDCard
                ? "bg-amber-500/20 text-amber-400"
                : "text-slate-400 hover:text-white hover:bg-white/5"
            } ${sidebarCollapsed ? "justify-center" : ""}`}
            title={sidebarCollapsed ? "Dashboard" : undefined}
          >
            <Home className="w-5 h-5 flex-shrink-0" />
            {!sidebarCollapsed && <span className="font-medium">Dashboard</span>}
          </NavLink>

          {/* Sections - Always Visible */}
          {!sidebarCollapsed ? (
            <div>
              <div className="flex items-center gap-3 px-4 py-3 text-slate-400">
                <BookOpen className="w-5 h-5 flex-shrink-0" />
                <span className="font-medium">Sections</span>
              </div>
              <div className="space-y-1 ml-4">
                {sections.map((section, index) => {
                  const IconComponent = getIconComponent(section.icon);
                  const isActive = activeRoute === `/section/${section.id}` && !showIDCard;
                  
                  return (
                    <motion.div
                      key={section.id}
                      initial={{ opacity: 0, x: -20 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: index * 0.05 }}
                    >
                      <NavLink
                        to={`/section/${section.id}`}
                        className={`flex items-center gap-3 px-4 py-2.5 rounded-xl transition-all ${
                          isActive
                            ? "bg-white/10 text-white"
                            : "text-slate-400 hover:text-white hover:bg-white/5"
                        }`}
                      >
                        <div 
                          className="w-2 h-2 rounded-full flex-shrink-0"
                          style={{ backgroundColor: section.color }}
                        />
                        <IconComponent className="w-4 h-4 flex-shrink-0" style={{ color: section.color }} />
                        <span className="text-sm font-medium">{section.name}</span>
                      </NavLink>
                    </motion.div>
                  );
                })}
              </div>
            </div>
          ) : null}

          {/* My Doubts */}
          <NavLink
            to="/my-doubts"
            className={`flex items-center gap-3 px-4 py-3 rounded-xl transition-all ${
              activeRoute === "/my-doubts" && !showIDCard
                ? "bg-amber-500/20 text-amber-400"
                : "text-slate-400 hover:text-white hover:bg-white/5"
            } ${sidebarCollapsed ? "justify-center" : ""}`}
            title={sidebarCollapsed ? "My Doubts" : undefined}
          >
            <MessageSquare className="w-5 h-5 flex-shrink-0" />
            {!sidebarCollapsed && <span className="font-medium">My Doubts</span>}
          </NavLink>

          {/* Leaderboard */}
          <NavLink
            to="/leaderboard"
            className={`flex items-center gap-3 px-4 py-3 rounded-xl transition-all ${
              activeRoute === "/leaderboard" && !showIDCard
                ? "bg-amber-500/20 text-amber-400"
                : "text-slate-400 hover:text-white hover:bg-white/5"
            } ${sidebarCollapsed ? "justify-center" : ""}`}
            title={sidebarCollapsed ? "Leaderboard" : undefined}
          >
            <Award className="w-5 h-5 flex-shrink-0" />
            {!sidebarCollapsed && <span className="font-medium">Leaderboard</span>}
          </NavLink>

          {/* Stats */}
          <NavLink
            to="/stats"
            className={`flex items-center gap-3 px-4 py-3 rounded-xl transition-all ${
              activeRoute === "/stats" && !showIDCard
                ? "bg-amber-500/20 text-amber-400"
                : "text-slate-400 hover:text-white hover:bg-white/5"
            } ${sidebarCollapsed ? "justify-center" : ""}`}
            title={sidebarCollapsed ? "FocusAI Stats" : undefined}
          >
            <Brain className="w-5 h-5 flex-shrink-0" />
            {!sidebarCollapsed && <span className="font-medium">FocusAI Stats</span>}
          </NavLink>

          {/* Subjects */}
          <NavLink
            to="/subjects"
            className={`flex items-center gap-3 px-4 py-3 rounded-xl transition-all ${
              activeRoute === "/subjects" && !showIDCard
                ? "bg-amber-500/20 text-amber-400"
                : "text-slate-400 hover:text-white hover:bg-white/5"
            } ${sidebarCollapsed ? "justify-center" : ""}`}
            title={sidebarCollapsed ? "Subjects" : undefined}
          >
            <BookOpen className="w-5 h-5 flex-shrink-0" />
            {!sidebarCollapsed && <span className="font-medium">Subjects</span>}
          </NavLink>

          {/* AI Timetable */}
          <NavLink
            to="/timetable"
            className={`flex items-center gap-3 px-4 py-3 rounded-xl transition-all ${
              activeRoute === "/timetable" && !showIDCard
                ? "bg-amber-500/20 text-amber-400"
                : "text-slate-400 hover:text-white hover:bg-white/5"
            } ${sidebarCollapsed ? "justify-center" : ""}`}
            title={sidebarCollapsed ? "AI Timetable" : undefined}
          >
            <Calendar className="w-5 h-5 flex-shrink-0" />
            {!sidebarCollapsed && <span className="font-medium">AI Timetable</span>}
          </NavLink>
          <button
            onClick={() => {
              if (userProfile?.id_card_url) {
                setShowIDCard(true);
              } else {
                setShowIDCardUpload(true);
              }
            }}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all ${
              showIDCard
                ? "bg-amber-500/20 text-amber-400"
                : "text-slate-400 hover:text-white hover:bg-white/5"
            } ${sidebarCollapsed ? "justify-center" : ""}`}
            title={sidebarCollapsed ? "View ID Card" : undefined}
          >
            <CreditCard className="w-5 h-5 flex-shrink-0" />
            {!sidebarCollapsed && <span className="font-medium">View ID Card</span>}
          </button>

          {/* Admin Panel - Only for admins */}
          {isAdmin && (
            <NavLink
              to="/admin"
              className={`flex items-center gap-3 px-4 py-3 rounded-xl transition-all ${
                activeRoute === "/admin" && !showIDCard
                  ? "bg-amber-500/20 text-amber-400"
                  : "text-slate-400 hover:text-white hover:bg-white/5"
              } ${sidebarCollapsed ? "justify-center" : ""}`}
              title={sidebarCollapsed ? "Admin Panel" : undefined}
            >
              <Shield className="w-5 h-5 flex-shrink-0" />
              {!sidebarCollapsed && <span className="font-medium">Admin Panel</span>}
            </NavLink>
          )}

          {/* Collapsed sections view */}
          {sidebarCollapsed && (
            <div className="mt-4 pt-4 border-t border-white/10 space-y-2">
              {sections.map((section) => {
                const IconComponent = getIconComponent(section.icon);
                const isActive = activeRoute === `/section/${section.id}`;
                
                return (
                  <NavLink
                    key={section.id}
                    to={`/section/${section.id}`}
                    className={`flex items-center justify-center p-3 rounded-xl transition-all ${
                      isActive
                        ? "bg-white/10"
                        : "hover:bg-white/5"
                    }`}
                    title={section.name}
                  >
                    <IconComponent 
                      className="w-5 h-5" 
                      style={{ color: section.color }} 
                    />
                  </NavLink>
                );
              })}
            </div>
          )}
        </nav>

        {/* User Section */}
        <div className="p-4 border-t border-white/10">
          {!sidebarCollapsed && (
            <>
              {/* Points Display */}
              <div className="mb-4 px-4 py-3 rounded-xl bg-gradient-to-r from-amber-500/10 to-yellow-500/10 border border-amber-500/20">
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-2">
                    <Coins className="w-5 h-5 text-amber-400" />
                    <span className="text-slate-300 text-sm">Your Points</span>
                  </div>
                  <motion.span 
                    key={userProfile?.points}
                    initial={{ scale: 1.2 }}
                    animate={{ scale: 1 }}
                    className="text-amber-400 font-bold text-lg"
                  >
                    {userProfile?.points || 0}
                  </motion.span>
                </div>
                <RedeemPoints 
                  points={userProfile?.points || 0} 
                  onPointsUpdate={handlePointsUpdate}
                />
              </div>

              {/* Clickable Profile Section */}
              <button
                onClick={() => setShowIDCardUpload(true)}
                className="w-full flex items-center gap-3 px-4 py-3 rounded-xl bg-slate-800/50 hover:bg-slate-700/50 transition-colors cursor-pointer group"
              >
                <div className="w-10 h-10 rounded-full bg-gradient-to-br from-amber-500/20 to-yellow-500/20 flex items-center justify-center flex-shrink-0 relative">
                  <span className="text-amber-400 font-bold">
                    {userProfile?.full_name?.charAt(0).toUpperCase() || user?.email?.charAt(0).toUpperCase() || "U"}
                  </span>
                  {userProfile?.id_verified === 'verified' && (
                    <div className="absolute -bottom-0.5 -right-0.5 bg-slate-800 rounded-full p-0.5">
                      <BadgeCheck className="w-3 h-3 text-green-400" />
                    </div>
                  )}
                </div>
                <div className="flex-1 min-w-0 text-left">
                  <p className="text-white font-medium truncate flex items-center gap-1">
                    {userProfile?.full_name || user?.email}
                    {userProfile?.id_verified === 'verified' && <VerifiedBadge size="sm" />}
                  </p>
                  <p className="text-slate-500 text-sm">
                    {userProfile?.id_verified === 'verified' ? 'Verified Student' : 'Student'}
                  </p>
                </div>
                <Upload className="w-4 h-4 text-slate-500 group-hover:text-amber-400 transition-colors" />
              </button>
            </>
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
                  {userProfile?.full_name?.charAt(0).toUpperCase() || user?.email?.charAt(0).toUpperCase() || "U"}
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
          <div className="flex items-center justify-between">
            <button
              onClick={() => setSidebarOpen(!sidebarOpen)}
              className="lg:hidden p-2 text-slate-400 hover:text-white"
            >
              {sidebarOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
            <div className="flex-1" />
            <div className="flex items-center gap-2">
              <NotificationsPanel />
              <ProfileMenu 
                onViewIDCard={() => setShowIDCard(true)}
                onSignOut={() => setShowLogoutDialog(true)}
              />
            </div>
          </div>
        </header>

        {/* Content - Either ID Card View or Normal Content */}
        <AnimatePresence mode="wait">
          {showIDCard && userProfile?.id_card_url ? (
            <IDCardViewer
              idCardUrl={userProfile.id_card_url}
              prnNumber={userProfile.prn_number || ""}
              userName={userProfile.full_name || user?.email || "Student"}
              isVerified={userProfile.id_verified === 'verified'}
              onBack={() => setShowIDCard(false)}
            />
          ) : (
            <main>
              {children}
            </main>
          )}
        </AnimatePresence>
      </div>

      {/* Mobile Overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-black/50 z-30 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* ID Card Upload Dialog */}
      <IDCardUpload
        isOpen={showIDCardUpload}
        onClose={() => setShowIDCardUpload(false)}
        onSuccess={fetchUserProfile}
      />

      {/* Global AI Chat Widget */}
      <GlobalAIChatWidget />
    </div>
  );
};

export default DashboardLayout;
