import React from 'react';
import { 
  ArrowRight, 
  ShieldCheck, 
  FileText, 
  HeartPulse, 
  CheckCircle2, 
  Calendar, 
  TrendingUp,
  Activity,
  UserCheck,
  Stethoscope
} from 'lucide-react';

interface HeroSectionProps {
  onExplore: () => void;
  onLearnMore: () => void;
}

export const HeroSection: React.FC<HeroSectionProps> = ({ onExplore, onLearnMore }) => {
  return (
    <section className="relative overflow-hidden pt-8 pb-20 md:py-24 bg-white">
      {/* Decorative subtle organic shape in upper left background like the reference */}
      <div 
        className="absolute -top-24 -left-24 w-96 h-96 rounded-full bg-[#8BC43F]/10 blur-3xl pointer-events-none" 
        aria-hidden="true"
      />

      <div className="max-w-7xl mx-auto px-6 sm:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-8 items-center min-h-[540px]">
          
          {/* LEFT SIDE: Confident Typography & Minimal Editorial Layout */}
          <div className="lg:col-span-6 z-10 space-y-8 pr-0 lg:pr-4">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#F7F9F4] border border-[#8BC43F]/30 text-xs font-semibold text-[#3E754B]">
              <span className="w-2 h-2 rounded-full bg-[#8BC43F] animate-pulse" />
              Intelligent Healthcare Orchestration
            </div>

            <h1 className="text-4xl sm:text-5xl lg:text-[3.5rem] font-bold text-[#17324D] leading-[1.12] tracking-tight">
              Your Health Journey, <br />
              <span className="text-[#3E754B]">Connected</span> and <br />
              Organized.
            </h1>

            <p className="text-lg text-[#343B38]/85 leading-relaxed max-w-lg font-normal">
              Manage medical records, monitor personal health changes and coordinate timely care — all in one place.
            </p>

            {/* CTA Buttons */}
            <div className="flex flex-wrap items-center gap-4 pt-2">
              <button
                onClick={onExplore}
                className="px-8 py-3.5 rounded-full bg-[#8BC43F] hover:bg-[#7cb435] text-white font-semibold text-base shadow-sm transition-all transform hover:-translate-y-0.5 active:translate-y-0 flex items-center gap-2.5"
              >
                <span>Explore CareBridge</span>
                <ArrowRight className="w-4 h-4" />
              </button>

              <button
                onClick={onLearnMore}
                className="px-7 py-3.5 rounded-full bg-white hover:bg-[#F7F9F4] text-[#17324D] font-semibold text-base border border-gray-200 transition-all hover:border-gray-300"
              >
                Learn More
              </button>
            </div>

            {/* Quick Proof Badges */}
            <div className="pt-6 border-t border-gray-100 grid grid-cols-3 gap-4 text-left">
              <div>
                <p className="text-2xl font-bold text-[#17324D]">OpenFDA</p>
                <p className="text-xs text-[#343B38]/70 font-medium">Drug Label Checks</p>
              </div>
              <div>
                <p className="text-2xl font-bold text-[#3E754B]">24/7</p>
                <p className="text-xs text-[#343B38]/70 font-medium">Emergency Triage</p>
              </div>
              <div>
                <p className="text-2xl font-bold text-[#17324D]">AI Assistant</p>
                <p className="text-xs text-[#343B38]/70 font-medium">Dr. Priya Triage</p>
              </div>
            </div>
          </div>

          {/* RIGHT SIDE: Large Organic Green Abstract Shape + Circular Healthcare Visual */}
          <div className="lg:col-span-6 relative flex justify-center lg:justify-end items-center">
            
            {/* The Massive Organic Green Crescent/Shape matching the exact reference */}
            <div 
              className="absolute -right-20 lg:-right-36 top-1/2 -translate-y-1/2 w-[480px] h-[480px] sm:w-[580px] sm:h-[580px] lg:w-[640px] lg:h-[640px] rounded-full bg-[#8BC43F] z-0 transition-transform duration-700"
              style={{
                clipPath: 'polygon(0% 0%, 100% 0%, 100% 100%, 15% 100%, 0% 50%)'
              }}
            />

            {/* Secondary soft olive accent aura */}
            <div 
              className="absolute -right-10 top-10 w-72 h-72 rounded-full bg-[#3E754B]/20 blur-2xl z-0" 
              aria-hidden="true"
            />

            {/* The Main Round Healthcare Focal Visual (Doctor-Patient Consultation) */}
            <div className="relative z-10 w-[320px] h-[320px] sm:w-[420px] sm:h-[420px] lg:w-[460px] lg:h-[460px] rounded-full p-2 bg-white shadow-2xl shadow-emerald-950/10">
              <div className="w-full h-full rounded-full overflow-hidden relative border-4 border-white">
                <img 
                  src="https://images.unsplash.com/photo-1622253692010-333f2da6031d?auto=format&fit=crop&w=1000&q=80" 
                  alt="Doctor consulting patient in bright modern clinic" 
                  className="w-full h-full object-cover object-center transform hover:scale-105 transition-transform duration-500"
                  loading="eager"
                />

                {/* Subtle gradient overlay on bottom of circle for legibility */}
                <div className="absolute inset-0 bg-gradient-to-t from-black/40 via-transparent to-transparent pointer-events-none" />

                <div className="absolute bottom-6 left-1/2 -translate-x-1/2 text-center text-white w-4/5">
                  <p className="text-xs font-semibold tracking-wider uppercase text-emerald-200">Patient-Centered Care</p>
                  <p className="text-sm font-medium drop-shadow-sm">Direct Collaboration & Precision Insights</p>
                </div>
              </div>
            </div>

            {/* Decorative Healthcare Floating Elements (Report, Cross, Vitals) */}
            
            {/* Element 1: Medical Cross Icon Tag (Top Left of Image) */}
            <div className="absolute -top-3 left-4 sm:left-12 z-20 bg-white p-3.5 rounded-2xl shadow-lg border border-gray-100 flex items-center gap-3 animate-float">
              <div className="w-10 h-10 rounded-xl bg-[#8BC43F]/20 text-[#3E754B] flex items-center justify-center font-bold">
                <Stethoscope className="w-5 h-5 text-[#3E754B]" />
              </div>
              <div>
                <p className="text-xs font-bold text-[#17324D]">Vitals Synced</p>
                <p className="text-[11px] text-[#343B38]/70">Blood Pressure 120/80</p>
              </div>
            </div>

            {/* Element 2: Lab Report Icon Badge (Bottom Left of Circle) */}
            <div 
              className="absolute -bottom-4 left-0 sm:left-8 z-20 bg-white p-3.5 rounded-2xl shadow-xl border border-gray-100 flex items-center gap-3.5 animate-float"
              style={{ animationDelay: '2s' }}
            >
              <div className="w-10 h-10 rounded-xl bg-[#17324D] text-white flex items-center justify-center">
                <FileText className="w-5 h-5 text-[#8BC43F]" />
              </div>
              <div>
                <p className="text-xs font-bold text-[#17324D]">Care Plan Synced</p>
                <p className="text-[11px] text-emerald-600 font-medium">Daily tasks tracked</p>
              </div>
            </div>

            {/* Element 3: Verified Care Plan (Floating Top Right over green crescent) */}
            <div 
              className="hidden sm:flex absolute top-6 right-0 sm:-right-4 z-20 bg-white/95 backdrop-blur-sm px-4 py-2.5 rounded-full shadow-md border border-gray-100 items-center gap-2"
            >
              <CheckCircle2 className="w-4 h-4 text-[#8BC43F]" />
              <span className="text-xs font-semibold text-[#17324D]">Care Plan Active</span>
            </div>

          </div>

        </div>
      </div>
    </section>
  );
};
