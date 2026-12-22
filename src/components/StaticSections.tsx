import React, { useState } from 'react';
import { 
  HeartPulse, 
  Mail, 
  Phone, 
  MapPin, 
  CheckCircle2, 
  Send, 
  MessageSquare, 
  ShieldCheck,
  Stethoscope,
  Sparkles,
  ArrowRight
} from 'lucide-react';

export const AboutSection: React.FC = () => {
  return (
    <div className="py-20 bg-white">
      <div className="max-w-7xl mx-auto px-6 sm:px-8 space-y-16">
        
        <div className="max-w-3xl space-y-4">
          <span className="px-3 py-1 rounded-full bg-[#8BC43F]/20 text-[#3E754B] text-xs font-bold uppercase tracking-wider">
            Our Mission & Philosophy
          </span>
          <h2 className="text-4xl font-bold text-[#17324D] tracking-tight">
            Bridging the Gap Between Clinical Records and Everyday Patient Life
          </h2>
          <p className="text-base text-[#343B38]/85 leading-relaxed">
            Traditional healthcare is fragmented across disconnected portals, cryptic lab PDFs, and stressful visits. CareBridge AI was designed from the ground up as a gentle, intelligent companion that transforms complex health data into clear, proactive daily actions.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          <div className="p-8 rounded-3xl bg-[#F7F9F4] border border-gray-100 space-y-3">
            <div className="w-12 h-12 rounded-2xl bg-[#8BC43F] text-white flex items-center justify-center font-bold">
              01
            </div>
            <h3 className="text-xl font-bold text-[#17324D]">Absolute Clarity</h3>
            <p className="text-xs text-[#343B38]/80 leading-relaxed">
              We translate impenetrable pathology values and medical jargon into plain English so you always know what your tests actually mean.
            </p>
          </div>

          <div className="p-8 rounded-3xl bg-[#F7F9F4] border border-gray-100 space-y-3">
            <div className="w-12 h-12 rounded-2xl bg-[#3E754B] text-white flex items-center justify-center font-bold">
              02
            </div>
            <h3 className="text-xl font-bold text-[#17324D]">Continuous Vigilance</h3>
            <p className="text-xs text-[#343B38]/80 leading-relaxed">
              Instead of waiting for an annual checkup to find an issue, our biometric analytics catch shifts in blood pressure, sleep, and glucose early.
            </p>
          </div>

          <div className="p-8 rounded-3xl bg-[#F7F9F4] border border-gray-100 space-y-3">
            <div className="w-12 h-12 rounded-2xl bg-[#17324D] text-white flex items-center justify-center font-bold">
              03
            </div>
            <h3 className="text-xl font-bold text-[#17324D]">Unified Orchestration</h3>
            <p className="text-xs text-[#343B38]/80 leading-relaxed">
              From appointment scheduling to daily medications and emergency dispatch, everything coordinates through a single, serene interface.
            </p>
          </div>
        </div>

      </div>
    </div>
  );
};

export const HowItWorksSection: React.FC<{ onExplore: () => void }> = ({ onExplore }) => {
  return (
    <div className="py-20 bg-[#F7F9F4] border-t border-gray-200/60">
      <div className="max-w-7xl mx-auto px-6 sm:px-8 space-y-16">
        
        <div className="text-center max-w-2xl mx-auto space-y-3">
          <span className="px-3 py-1 rounded-full bg-white text-[#3E754B] text-xs font-bold uppercase tracking-wider border border-gray-200">
            Effortless Onboarding
          </span>
          <h2 className="text-3xl sm:text-4xl font-bold text-[#17324D]">
            How CareBridge Works
          </h2>
          <p className="text-sm text-[#343B38]/80">
            Three straightforward steps to take full control of your medical story.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 relative">
          <div className="bg-white p-8 rounded-3xl border border-gray-200/80 shadow-xs space-y-4">
            <div className="text-4xl font-black text-[#8BC43F]">1</div>
            <h3 className="text-lg font-bold text-[#17324D]">Upload or Connect Records</h3>
            <p className="text-xs text-[#343B38]/80 leading-relaxed">
              Add prior blood work, prescriptions, or discharge summaries to your record list and keep them with your profile.
            </p>
          </div>

          <div className="bg-white p-8 rounded-3xl border border-gray-200/80 shadow-xs space-y-4">
            <div className="text-4xl font-black text-[#3E754B]">2</div>
            <h3 className="text-lg font-bold text-[#17324D]">Receive Tailored Care Tasks</h3>
            <p className="text-xs text-[#343B38]/80 leading-relaxed">
              Your care plan automatically populates with medication timings, blood pressure checks, and doctor visit reminders.
            </p>
          </div>

          <div className="bg-white p-8 rounded-3xl border border-gray-200/80 shadow-xs space-y-4">
            <div className="text-4xl font-black text-[#17324D]">3</div>
            <h3 className="text-lg font-bold text-[#17324D]">Gain Actionable Peace of Mind</h3>
            <p className="text-xs text-[#343B38]/80 leading-relaxed">
              Spot wellness patterns with longitudinal trends, and have 24/7 one-tap emergency triage always in your pocket.
            </p>
          </div>
        </div>

        <div className="text-center">
          <button
            onClick={onExplore}
            className="px-8 py-3.5 rounded-full bg-[#8BC43F] hover:bg-[#7cb435] text-white font-semibold text-sm shadow-sm transition-all"
          >
            Experience Live Interactive Demo
          </button>
        </div>

      </div>
    </div>
  );
};

export const ContactSection: React.FC = () => {
  const [submitted, setSubmitted] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const subject = encodeURIComponent(`CareBridge inquiry from ${name}`);
    const body = encodeURIComponent(`${message}\n\nFrom: ${name} (${email})`);
    window.location.href = `mailto:support@carebridge.ai?subject=${subject}&body=${body}`;
    setSubmitted(true);
  };

  return (
    <div className="py-20 bg-white">
      <div className="max-w-7xl mx-auto px-6 sm:px-8 space-y-12">
        
        <div className="max-w-2xl space-y-3">
          <span className="px-3 py-1 rounded-full bg-[#8BC43F]/20 text-[#3E754B] text-xs font-bold uppercase tracking-wider">
            Health Support & Inquiries
          </span>
          <h2 className="text-3xl sm:text-4xl font-bold text-[#17324D]">
            Get In Touch With Our Clinical Care Team
          </h2>
          <p className="text-sm text-[#343B38]/80">
            Have questions about clinical data integrations, enterprise hospital networks, or patient security? We are here to help.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          
          <div className="lg:col-span-5 bg-[#F7F9F4] rounded-3xl p-8 border border-gray-200/80 space-y-6">
            <h3 className="text-lg font-bold text-[#17324D]">CareBridge Headquarters</h3>
            
            <div className="space-y-4 text-xs text-[#343B38]/85">
              <div className="flex items-start gap-3">
                <MapPin className="w-4 h-4 text-[#3E754B] shrink-0 mt-0.5" />
                <span>500 Innovation Way, Suite 700, San Francisco, CA 94105</span>
              </div>
              <div className="flex items-center gap-3">
                <Phone className="w-4 h-4 text-[#3E754B] shrink-0" />
                <span>+1 (800) 555-CARE (2273)</span>
              </div>
              <div className="flex items-center gap-3">
                <Mail className="w-4 h-4 text-[#3E754B] shrink-0" />
                <span>support@carebridge.ai</span>
              </div>
            </div>

            <div className="pt-4 border-t border-gray-200/80">
              <p className="text-xs font-bold text-[#17324D] mb-1">Clinical Support Hours</p>
              <p className="text-xs text-gray-500">24/7/365 Emergency Routing & Triage</p>
              <p className="text-xs text-gray-500">Mon - Fri: 8:00 AM - 8:00 PM EST (General Support)</p>
            </div>
          </div>

          <div className="lg:col-span-7 bg-white rounded-3xl p-8 border border-gray-200/80 shadow-xs">
            {submitted ? (
              <div className="py-12 text-center space-y-3">
                <div className="w-12 h-12 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto">
                  <CheckCircle2 className="w-6 h-6" />
                </div>
                <h3 className="text-xl font-bold text-[#17324D]">Email draft opened</h3>
                <p className="text-xs text-gray-500 max-w-sm mx-auto">
                  Thank you, {name}. Your email app should open with the message ready to send. If it does not open, email support@carebridge.ai directly.
                </p>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-1">
                      Full Name
                    </label>
                    <input
                      type="text"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="e.g. Eleanor Vance"
                      className="w-full px-3.5 py-2.5 bg-[#F7F9F4] rounded-xl border border-gray-200 text-xs focus:outline-none focus:border-[#8BC43F]"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-1">
                      Email Address
                    </label>
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="e.g. eleanor@example.com"
                      className="w-full px-3.5 py-2.5 bg-[#F7F9F4] rounded-xl border border-gray-200 text-xs focus:outline-none focus:border-[#8BC43F]"
                      required
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-1">
                    Subject or Inquiry Type
                  </label>
                  <select className="w-full px-3.5 py-2.5 bg-[#F7F9F4] rounded-xl border border-gray-200 text-xs focus:outline-none focus:border-[#8BC43F]">
                    <option>Patient Support & Health Records</option>
                    <option>Physician & Practice Partnership</option>
                    <option>Security, Privacy & HIPAA Inquiries</option>
                    <option>General Information</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-1">
                    Message
                  </label>
                  <textarea
                    rows={4}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="How can our clinical support team assist you today?"
                    className="w-full p-3.5 bg-[#F7F9F4] rounded-xl border border-gray-200 text-xs focus:outline-none focus:border-[#8BC43F]"
                    required
                  />
                </div>

                <button
                  type="submit"
                  className="px-6 py-3 rounded-full bg-[#17324D] hover:bg-black text-white text-xs font-semibold shadow-xs transition-colors flex items-center gap-2"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>Send Inquiry</span>
                </button>
              </form>
            )}
          </div>

        </div>

      </div>
    </div>
  );
};
