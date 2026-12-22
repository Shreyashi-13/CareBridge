import React from 'react';
import { 
  FileText, 
  Calendar, 
  TrendingUp, 
  AlertTriangle, 
  BookOpen, 
  CheckCircle2, 
  ShieldCheck, 
  Sparkles,
  ArrowRight,
  Clock,
  Heart,
  PhoneCall
} from 'lucide-react';

interface EditorialShowcaseProps {
  onSelectFeature: (tab: string) => void;
}

export const EditorialShowcase: React.FC<EditorialShowcaseProps> = ({ onSelectFeature }) => {
  return (
    <div className="bg-[#F7F9F4] py-20 border-t border-gray-100">
      <div className="max-w-7xl mx-auto px-6 sm:px-8 space-y-16">
        
        {/* Section Heading: Minimal Editorial Style */}
        <div className="max-w-2xl text-left">
          <p className="text-xs font-bold uppercase tracking-wider text-[#3E754B] mb-2">Designed For Patient Peace of Mind</p>
          <h2 className="text-3xl sm:text-4xl font-bold text-[#17324D] tracking-tight">
            Comprehensive Care Coordination in Four Seamless Modules
          </h2>
          <p className="mt-3 text-base text-[#343B38]/80">
            No clutter. No confusing medical jargon. Just clear insights, actionable timelines, and rapid emergency responses when every second counts.
          </p>
        </div>

        {/* Asymmetrical 4-Card / Clean Flow Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          
          {/* Card 1: Medical Records */}
          <div 
            onClick={() => onSelectFeature('records')}
            className="group cursor-pointer bg-white p-7 rounded-3xl border border-gray-200/60 shadow-sm hover:shadow-md hover:border-[#8BC43F] transition-all flex flex-col justify-between"
          >
            <div>
              <div className="w-12 h-12 rounded-2xl bg-[#8BC43F]/15 text-[#3E754B] flex items-center justify-center mb-6 group-hover:scale-110 transition-transform">
                <FileText className="w-6 h-6 text-[#3E754B]" />
              </div>
              <h3 className="text-xl font-bold text-[#17324D] mb-2 group-hover:text-[#3E754B] transition-colors">
                Medical Records
              </h3>
              <p className="text-sm text-[#343B38]/75 leading-relaxed">
                Centralize lab results, prescriptions, and radiology reports. AI provides plain-English summaries and highlights vital changes.
              </p>
            </div>
            <div className="mt-6 pt-4 border-t border-gray-100 flex items-center justify-between text-xs font-semibold text-[#3E754B]">
              <span>View Records System</span>
              <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
            </div>
          </div>

          {/* Card 2: Daily Journal & Trends */}
          <div 
            onClick={() => onSelectFeature('journal')}
            className="group cursor-pointer bg-white p-7 rounded-3xl border border-gray-200/60 shadow-sm hover:shadow-md hover:border-[#8BC43F] transition-all flex flex-col justify-between"
          >
            <div>
              <div className="w-12 h-12 rounded-2xl bg-[#17324D]/10 text-[#17324D] flex items-center justify-center mb-6 group-hover:scale-110 transition-transform">
                <TrendingUp className="w-6 h-6 text-[#17324D]" />
              </div>
              <h3 className="text-xl font-bold text-[#17324D] mb-2 group-hover:text-[#3E754B] transition-colors">
                Journal & Trends
              </h3>
              <p className="text-sm text-[#343B38]/75 leading-relaxed">
                Log symptoms, blood pressure, glucose, and daily wellbeing. Longitudinal trend charts spot patterns before they turn into emergencies.
              </p>
            </div>
            <div className="mt-6 pt-4 border-t border-gray-100 flex items-center justify-between text-xs font-semibold text-[#17324D]">
              <span>Explore Journal</span>
              <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
            </div>
          </div>

          {/* Card 3: Care Plan & Tasks */}
          <div 
            onClick={() => onSelectFeature('care-plan')}
            className="group cursor-pointer bg-white p-7 rounded-3xl border border-gray-200/60 shadow-sm hover:shadow-md hover:border-[#8BC43F] transition-all flex flex-col justify-between"
          >
            <div>
              <div className="w-12 h-12 rounded-2xl bg-[#8BC43F]/15 text-[#3E754B] flex items-center justify-center mb-6 group-hover:scale-110 transition-transform">
                <CheckCircle2 className="w-6 h-6 text-[#3E754B]" />
              </div>
              <h3 className="text-xl font-bold text-[#17324D] mb-2 group-hover:text-[#3E754B] transition-colors">
                Personalized Care Plan
              </h3>
              <p className="text-sm text-[#343B38]/75 leading-relaxed">
                Structured daily checklists for medications, vital checks, physical recovery routines, and scheduled specialist check-ins.
              </p>
            </div>
            <div className="mt-6 pt-4 border-t border-gray-100 flex items-center justify-between text-xs font-semibold text-[#3E754B]">
              <span>Open Care Schedule</span>
              <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
            </div>
          </div>

          {/* Card 4: Emergency Triage */}
          <div 
            onClick={() => onSelectFeature('emergency')}
            className="group cursor-pointer bg-white p-7 rounded-3xl border border-red-100 shadow-sm hover:shadow-md hover:border-red-400 transition-all flex flex-col justify-between"
          >
            <div>
              <div className="w-12 h-12 rounded-2xl bg-red-50 text-red-600 flex items-center justify-center mb-6 group-hover:scale-110 transition-transform">
                <AlertTriangle className="w-6 h-6 text-red-600" />
              </div>
              <h3 className="text-xl font-bold text-[#17324D] mb-2 group-hover:text-red-600 transition-colors">
                Emergency Support
              </h3>
              <p className="text-sm text-[#343B38]/75 leading-relaxed">
                One-tap emergency broadcast, instant triage recommendations, nearby trauma center discovery, and live SOS protocol guidelines.
              </p>
            </div>
            <div className="mt-6 pt-4 border-t border-gray-100 flex items-center justify-between text-xs font-semibold text-red-600">
              <span>Emergency Center</span>
              <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
            </div>
          </div>

        </div>

        {/* Editorial Feature Highlight Banner */}
        <div className="bg-white rounded-3xl p-8 sm:p-12 border border-gray-200/80 shadow-sm grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-7 space-y-4">
            <span className="px-3 py-1 rounded-full bg-[#8BC43F]/20 text-[#3E754B] text-xs font-bold tracking-wide uppercase">
              Physician-Validated Architecture
            </span>
            <h3 className="text-2xl sm:text-3xl font-bold text-[#17324D]">
              Connecting Doctors and Patients in One Seamless Loop
            </h3>
            <p className="text-sm sm:text-base text-[#343B38]/80 leading-relaxed">
              CareBridge AI parses dense clinical PDFs and blood test values into an intuitive timeline. Patients arrive prepared, and physicians review clear trend histories in seconds.
            </p>
            <div className="flex flex-wrap gap-4 pt-2">
              <div className="flex items-center gap-2 text-sm text-[#17324D] font-medium">
                <CheckCircle2 className="w-4 h-4 text-[#8BC43F]" />
                Automated Medical Translation
              </div>
              <div className="flex items-center gap-2 text-sm text-[#17324D] font-medium">
                <CheckCircle2 className="w-4 h-4 text-[#8BC43F]" />
                Proactive Health Alerts
              </div>
              <div className="flex items-center gap-2 text-sm text-[#17324D] font-medium">
                <CheckCircle2 className="w-4 h-4 text-[#8BC43F]" />
                Zero Jargon Summaries
              </div>
            </div>
          </div>

          <div className="lg:col-span-5 flex justify-center">
            <div className="relative w-full max-w-sm rounded-2xl overflow-hidden shadow-lg border-2 border-white">
              <img 
                src="https://images.unsplash.com/photo-1576091160399-112ba8d25d1d?auto=format&fit=crop&w=700&q=80" 
                alt="Medical practitioner reviewing health data" 
                className="w-full h-56 object-cover"
              />
              <div className="p-4 bg-white border-t border-gray-100 flex items-center justify-between">
                <div>
                  <p className="text-xs text-gray-400 uppercase font-semibold">Active Monitoring</p>
                  <p className="text-sm font-bold text-[#17324D]">Metro Regional Health Network</p>
                </div>
                <div className="w-3 h-3 rounded-full bg-[#8BC43F] animate-ping" />
              </div>
            </div>
          </div>
        </div>

      </div>
    </div>
  );
};
