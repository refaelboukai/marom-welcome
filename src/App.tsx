import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Route, Routes } from "react-router-dom";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { useAutoUpdate } from "./hooks/useAutoUpdate";
import Login from "./pages/Login";
import StudentFlow from "./pages/StudentFlow";
import ParentFlow from "./pages/ParentFlow";
import StaffFlow from "./pages/StaffFlow";
import Enrollment from "./pages/Enrollment";
import DigitalForms from "./pages/DigitalForms";
import ShortDayRequest from "./pages/ShortDayRequest";
import StaffSelfAssessment from "./pages/StaffSelfAssessment";
import StaffQolAssessment from "./pages/StaffQolAssessment";
import PersonalQolAssessment from "./pages/PersonalQolAssessment";
import ParentCoach from "./pages/ParentCoach";
import InclusionConsent from "./pages/InclusionConsent";
import IndependentExit from "./pages/IndependentExit";
import TripConsentPage from "./pages/TripConsent";
import Dashboard from "./pages/admin/Dashboard";
import StudentProfile from "./pages/admin/StudentProfile";
import NewIntake from "./pages/admin/NewIntake";
import ClassInsights from "./pages/admin/ClassInsights";
import PlacementEngine from "./pages/admin/PlacementEngine";
import SmartPlacement from "./pages/admin/SmartPlacement";
import ClassBoard from "./pages/admin/ClassBoard";
import TeacherProfiles from "./pages/admin/TeacherProfiles";
import ClassVisual from "./pages/admin/ClassVisual";
import ViewerDashboard from "./pages/viewer/ViewerDashboard";
import NotFound from "./pages/NotFound";

const queryClient = new QueryClient();

const App = () => {
  useAutoUpdate(10000);

  return (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<Login />} />
          <Route path="/student/:sessionId" element={<StudentFlow />} />
          <Route path="/parent/:sessionId" element={<ParentFlow />} />
          <Route path="/staff" element={<StaffFlow />} />
          <Route path="/enroll" element={<Enrollment />} />
          <Route path="/forms" element={<DigitalForms />} />
          <Route path="/forms/short-day" element={<ShortDayRequest />} />
          <Route path="/forms/staff-reflection" element={<StaffSelfAssessment />} />
          <Route path="/forms/staff-qol" element={<StaffQolAssessment />} />
          <Route path="/forms/personal-qol" element={<PersonalQolAssessment />} />
          <Route path="/forms/parent-coach" element={<ParentCoach />} />
          <Route path="/forms/staff-student-qol" element={<StaffQolAssessment studentMode />} />
          <Route path="/forms/inclusion-consent" element={<InclusionConsent />} />
          <Route path="/forms/independent-exit" element={<IndependentExit />} />
          <Route path="/forms/trip-consent" element={<TripConsentPage />} />
          <Route path="/staff/:sessionId" element={<StaffFlow />} />
          <Route path="/admin" element={<Dashboard />} />
          <Route path="/admin/student/:sessionId" element={<StudentProfile />} />
          <Route path="/admin/new" element={<NewIntake />} />
          <Route path="/admin/class/:classKey" element={<ClassInsights />} />
          <Route path="/admin/class/:classKey/visual" element={<ClassVisual />} />
          <Route path="/admin/placement" element={<PlacementEngine />} />
          <Route path="/admin/placement/smart" element={<SmartPlacement />} />
          <Route path="/admin/placement/board" element={<ClassBoard />} />
          <Route path="/admin/teachers" element={<TeacherProfiles />} />
          <Route path="/viewer" element={<ViewerDashboard />} />
          <Route path="/viewer/student/:sessionId" element={<StudentProfile />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
  );
};

export default App;
