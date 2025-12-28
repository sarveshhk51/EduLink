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
  ChevronDown,
  BookOpen,
  User,
  Sparkles,
  Coins,
  Shield
} from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { NavLink } from "react-router-dom";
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
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import { RedeemPoints } from "@/components/RedeemPoints";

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
}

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
  const [dashboardOpen, setDashboardOpen] = useState(true);
  const [sections, setSections] = useState<Section[]>([]);
  const [userProfile, setUserProfile] = useState<Profile | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);

  useEffect(() => {
    fetchSections();
    if (user) {
      fetchUserProfile();
      checkAdminStatus();
    }
  }, [user]);

  const fetchSections = async () => {
    const { data } = await supabase
      .from("sections")
      .select("*")
      .order("name");
    
    if (data) setSections(data);
  };

  const fetchUserProfile = async () => {
    if (!user) return;
    const { data } = await supabase
      .from("profiles")
      .select("full_name, email, points")
      .eq("id", user.id)
      .maybeSingle();
    
    if (data) setUserProfile(data);
  };

  const checkAdminStatus = async () => {
    if (!user) return;
    const { data } = await supabase
      .from("user_roles")
      .select("role")
      .eq("user_id", user.id)
      .eq("role", "admin")
      .maybeSingle();
    setIsAdmin(!!data);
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
    <div className="min-h-screen bg-slate-950 flex">
      {/* Sidebar */}
      <motion.aside
        initial={{ x: -280 }}
        animate={{ x: sidebarOpen ? 0 : -280 }}
        className={`fixed lg:relative z-40 ${sidebarWidth} h-screen bg-slate-900/95 backdrop-blur-xl border-r border-white/10 flex flex-col transition-all duration-300 overflow-y-auto`}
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
              activeRoute === "/dashboard"
                ? "bg-amber-500/20 text-amber-400"
                : "text-slate-400 hover:text-white hover:bg-white/5"
            } ${sidebarCollapsed ? "justify-center" : ""}`}
            title={sidebarCollapsed ? "Dashboard" : undefined}
          >
            <Home className="w-5 h-5 flex-shrink-0" />
            {!sidebarCollapsed && <span className="font-medium">Dashboard</span>}
          </NavLink>

          {/* Sections Collapsible */}
          {!sidebarCollapsed ? (
            <Collapsible open={dashboardOpen} onOpenChange={setDashboardOpen}>
              <CollapsibleTrigger className="w-full">
                <div className="flex items-center justify-between gap-3 px-4 py-3 rounded-xl transition-all text-slate-400 hover:text-white hover:bg-white/5">
                  <div className="flex items-center gap-3">
                    <BookOpen className="w-5 h-5 flex-shrink-0" />
                    <span className="font-medium">Sections</span>
                  </div>
                  <motion.div
                    animate={{ rotate: dashboardOpen ? 180 : 0 }}
                    transition={{ duration: 0.2 }}
                  >
                    <ChevronDown className="w-4 h-4" />
                  </motion.div>
                </div>
              </CollapsibleTrigger>
              <CollapsibleContent>
                <AnimatePresence>
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: "auto" }}
                    exit={{ opacity: 0, height: 0 }}
                    className="space-y-1 mt-2 ml-4"
                  >
                    {sections.map((section, index) => {
                      const IconComponent = getIconComponent(section.icon);
                      const isActive = activeRoute === `/section/${section.id}`;
                      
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
                  </motion.div>
                </AnimatePresence>
              </CollapsibleContent>
            </Collapsible>
          ) : null}

          {/* My Doubts */}
          <NavLink
            to="/my-doubts"
            className={`flex items-center gap-3 px-4 py-3 rounded-xl transition-all ${
              activeRoute === "/my-doubts"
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
              activeRoute === "/leaderboard"
                ? "bg-amber-500/20 text-amber-400"
                : "text-slate-400 hover:text-white hover:bg-white/5"
            } ${sidebarCollapsed ? "justify-center" : ""}`}
            title={sidebarCollapsed ? "Leaderboard" : undefined}
          >
            <Award className="w-5 h-5 flex-shrink-0" />
            {!sidebarCollapsed && <span className="font-medium">Leaderboard</span>}
          </NavLink>

          {/* Admin Panel - Only for admins */}
          {isAdmin && (
            <NavLink
              to="/admin"
              className={`flex items-center gap-3 px-4 py-3 rounded-xl transition-all ${
                activeRoute === "/admin"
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

              <div className="flex items-center gap-3 px-4 py-3 rounded-xl bg-slate-800/50">
                <div className="w-10 h-10 rounded-full bg-gradient-to-br from-amber-500/20 to-yellow-500/20 flex items-center justify-center flex-shrink-0">
                  <span className="text-amber-400 font-bold">
                    {userProfile?.full_name?.charAt(0).toUpperCase() || user?.email?.charAt(0).toUpperCase() || "U"}
                  </span>
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-white font-medium truncate">{userProfile?.full_name || user?.email}</p>
                  <p className="text-slate-500 text-sm">Student</p>
                </div>
              </div>
            </>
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
      <div className="flex-1 min-w-0">
        {/* Top Bar */}
        <header className="sticky top-0 z-30 bg-slate-950/95 backdrop-blur-xl border-b border-white/10 px-6 py-4">
          <div className="flex items-center gap-4">
            <button
              onClick={() => setSidebarOpen(!sidebarOpen)}
              className="lg:hidden p-2 text-slate-400 hover:text-white"
            >
              {sidebarOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>
        </header>

        {/* Content */}
        <main>
          {children}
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

export default DashboardLayout;
