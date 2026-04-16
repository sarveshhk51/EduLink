import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { AuthProvider } from "@/contexts/AuthContext";
import Landing from "./pages/Landing";
import Login from "./pages/Login";
import Signup from "./pages/Signup";
import Dashboard from "./pages/Dashboard";
import Sections from "./pages/Sections";
import MyDoubts from "./pages/MyDoubts";
import Leaderboard from "./pages/Leaderboard";
import SectionDoubts from "./pages/SectionDoubts";
import VendorScan from "./pages/VendorScan";
import AdminPanel from "./pages/AdminPanel";
import Stats from "./pages/Stats";
import Subjects from "./pages/Subjects";
import Timetable from "./pages/Timetable";
import NotFound from "./pages/NotFound";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <AuthProvider>
      <TooltipProvider>
        <Toaster />
        <Sonner />
        <BrowserRouter>
          <Routes>
            <Route path="/" element={<Landing />} />
            <Route path="/login" element={<Login />} />
            <Route path="/signup" element={<Signup />} />
            <Route path="/dashboard" element={<Dashboard />} />
            <Route path="/sections" element={<Sections />} />
            <Route path="/my-doubts" element={<MyDoubts />} />
            <Route path="/leaderboard" element={<Leaderboard />} />
            <Route path="/section/:sectionId" element={<SectionDoubts />} />
            <Route path="/vendor-scan" element={<VendorScan />} />
            <Route path="/admin" element={<AdminPanel />} />
            <Route path="/stats" element={<Stats />} />
            <Route path="/subjects" element={<Subjects />} />
            <Route path="/timetable" element={<Timetable />} />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </BrowserRouter>
      </TooltipProvider>
    </AuthProvider>
  </QueryClientProvider>
);

export default App;
