import React, { useState, useEffect } from 'react';
import { UserProfile, FoodItem } from './types';
import PlanSetup from './components/PlanSetup';
import Tracker from './components/Tracker';
import Login from './components/Login';
import { Phone, MessageSquare, Mail } from 'lucide-react';

const BrandLogo = ({ className }: { className?: string }) => (
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 327.68 240.64" className={className} fill="currentColor">
    <g>
      <g>
        <path d="M204.80002,35.397717L204.80002,8.594286C204.80002,3.8477917,200.97951,0,196.26668,0L8.5333366,0C3.8205054,-0.000001311384,0.0000026041666,3.8477917,0.0000026041666,8.594286L0.0000026041666,77.348579C0.0000026041666,82.095062,3.8205054,85.942856,8.5333366,85.942856L69.70401,85.942856L5.4213367,186.65714C1.8793126,192.1992,-0.0028177083,198.65143,0.0000026041666,205.24231L0.0000026041666,232.04573C0.0000026041666,236.79224,3.8205054,240.64001,8.5333366,240.64001L196.26668,240.64001C200.97951,240.64001,204.80002,236.79224,204.80002,232.04573L204.80002,163.29143C204.80002,158.54494,200.97951,154.69716,196.26668,154.69716L135.09602,154.69716L199.37868,53.982857C202.9207,48.440834,204.80286,41.988602,204.80002,35.397717ZM187.73335,17.188572L187.73335,34.377144L17.066669,34.377144L17.066669,17.188572L187.73335,17.188572ZM17.066669,223.45143L17.066669,205.24231C17.063705,201.94557,18.005375,198.71805,19.778671,195.94704L89.992012,85.942856L112.37068,85.942856L44.021336,193.02231C42.333889,195.66685,42.214725,199.02832,43.710609,201.7874C45.206566,204.54648,48.078781,206.26285,51.200005,206.26285L187.73335,206.26285L187.73335,223.45143L17.066669,223.45143ZM187.73335,189.0743L66.829338,189.0743L77.802666,171.88571L187.73335,171.88571L187.73335,189.0743ZM88.773338,154.69716L135.17334,81.994858C136.86026,79.351089,136.9799,75.990799,135.48534,73.232117C133.99077,70.473434,131.12033,68.756302,128.00002,68.754288L17.066669,68.754288L17.066669,51.565712L180.63734,51.565712L114.80802,154.69716L88.773338,154.69716Z" />
      </g>
      <g>
        <path d="M327.68014571875,197.1205899375Q327.68014571875,198.1889499375,327.62773171875,199.2560199375Q327.57530171875,200.32308993750001,327.47058871875,201.3862989375Q327.36587571875,202.4495089375,327.20911371875,203.5062979375Q327.05235271875,204.5630879375,326.84391771875,205.6109159375Q326.63549771875,206.6587449375,326.37590771875,207.6950839375Q326.11631771875,208.7314219375,325.80619071875003,209.7537769375Q325.49606371875,210.7761309375,325.13613871875,211.7820319375Q324.77622271875,212.7879409375,324.36737871875,213.7749709375Q323.95854171875,214.7620009375,323.50176271875,215.7277869375Q323.04498271875,216.6935649375,322.54136671875,217.6357729375Q322.03774271875,218.5779799375,321.48849471875,219.4943389375Q320.93924671875,220.4106979375,320.34570271875,221.2990039375Q319.75215171875,222.1873089375,319.11573771875,223.0454249375Q318.47932471875,223.90353393750001,317.80155971875,224.72938493750001Q317.12379471875,225.5552369375,316.40632671875,226.34683193749999Q315.68886571875,227.1384279375,314.93342571875,227.89387493750002Q314.17797871875,228.64931493749998,313.38638271875,229.3667829375Q312.59478771875,230.0842439375,311.76893571875,230.7620089375Q310.94308471875,231.4397659375,310.08497571875,232.07618693749998Q309.22685971875,232.71260093749999,308.33855471875,233.3061449375Q307.45024871875,233.8996889375,306.53388971875,234.44893693749998Q305.61753071875,234.99818393750002,304.67532371875,235.50180793750002Q303.73311571875,236.00543193750002,302.76733371875,236.46220393750002Q301.80155171875,236.9189839375,300.81451771875,237.3278199375Q299.82748771875,237.7366639375,298.82158271875,238.0965879375Q297.81568171875,238.4565129375,296.79332771875,238.7666399375Q295.77097271875,239.0767669375,294.73463471875,239.33634993750002Q293.69829571875,239.59593993750002,292.65046671875,239.8043589375Q291.60263871875,240.01278693749998,290.54584871875,240.16955593749998Q289.48905971875,240.3263169375,288.42584971875,240.43103793749998Q287.36264071875,240.53575093749998,286.29557071875,240.58817293750002Q285.22850071875,240.6405949375,284.16014071875,240.6405949375Q283.09178571875,240.6405949375,282.02471571875003,240.58817293750002Q280.95764971875,240.53575093749998,279.89443571875,240.43103793749998Q278.83122271875,240.3263249375,277.77442971875,240.16956293750002Q276.71763571875,240.0128019375,275.66980771875,239.8043669375Q274.62197871875003,239.5959469375,273.58563971875003,239.3363569375Q272.54930271875,239.0767669375,271.52695071875,238.7666399375Q270.50459671875,238.4565129375,269.49869171875,238.0965879375Q268.49278671875,237.7366719375,267.50575471875,237.3278279375Q266.51872271875,236.91899093749998,265.55293871875,236.4622119375Q264.58715671875,236.00543193750002,263.64495071875,235.5018159375Q262.70274371875,234.9981919375,261.78638471875,234.44894393750002Q260.87002571875,233.89969593749998,259.98171971875,233.3061519375Q259.09341471875,232.71260093749999,258.23530171875,232.07618693749998Q257.37719171875,231.43977393749998,256.55134171875,230.7620089375Q255.72549171875,230.0842439375,254.93389171875,229.3667759375Q254.14229171875,228.64931493749998,253.38685071875,227.89387493750002Q252.63140871875,227.1384279375,251.91394471875,226.34683193749999Q251.19647971875,225.5552369375,250.51872251875,224.72938493750001Q249.84096431875,223.90353393750001,249.20454501875,223.0454249375Q248.56812621875,222.1873089375,247.97457931875,221.2990039375Q247.38103201875,220.4106979375,246.83178761875,219.4943389375Q246.28254321875,218.5779799375,245.77892401875,217.6357729375Q245.27530381875,216.6935649375,244.81852291875,215.7277829375Q244.36174151875,214.7620009375,243.95289941875,213.77496693749998Q243.54405741875,212.7879369375,243.18413901875,211.7820319375Q242.82422061875,210.7761309375,242.51409341875,209.7537769375Q242.20396591875,208.7314219375,241.94437661875,207.6950839375Q241.68478731875,206.6587449375,241.47636127875,205.6109159375Q241.26793533875,204.5630879375,241.11117499875,203.5062979375Q240.95441460875,202.4495089375,240.84969740875,201.3862989375Q240.74498020875,200.32308993750001,240.69255846375,199.2560199375Q240.64013671875,198.1889499375,240.64013671875,197.1205899375Z" />
      </g>
      <g>
        <ellipse cx="291.83972692489624" cy="194.55945348739624" rx="5.12000036239624" ry="5.12000036239624" />
      </g>
    </g>
  </svg>
)

type AuthMode = 'admin' | 'guest' | null;

const App: React.FC = () => {
  // Use lazy initialization for state to ensure data is read from localStorage immediately
  // before the first render, preventing any "blank" state from overwriting persistence.
  
  // Auth state persistence
  const [authMode, setAuthMode] = useState<AuthMode>(() => {
    if (typeof window !== 'undefined') {
      return localStorage.getItem('fitTrack_auth') as AuthMode || null;
    }
    return null;
  });

  const [profile, setProfile] = useState<UserProfile | null>(() => {
    if (typeof window !== 'undefined') {
      const savedProfile = localStorage.getItem('fitTrack_profile');
      return savedProfile ? JSON.parse(savedProfile) : null;
    }
    return null;
  });

  const [foodLog, setFoodLog] = useState<FoodItem[]>(() => {
    if (typeof window !== 'undefined') {
      const savedLog = localStorage.getItem('fitTrack_log');
      const savedDate = localStorage.getItem('fitTrack_date');
      // Standardize date format to match Export and visual display
      const today = new Date().toLocaleDateString('zh-CN');

      if (savedLog && savedDate === today) {
        return JSON.parse(savedLog);
      } else {
        // If it's a new day (or no date saved), we don't return the old log
        // But we do NOT clear localStorage here, we just return empty state.
        // The useEffect below will handle updating localStorage with the new date/empty log.
        return [];
      }
    }
    return [];
  });

  // Save auth state
  useEffect(() => {
    if (authMode) {
      localStorage.setItem('fitTrack_auth', authMode);
    } else {
      localStorage.removeItem('fitTrack_auth');
    }
  }, [authMode]);

  // Save changes to local storage whenever profile changes
  useEffect(() => {
    if (profile) {
      localStorage.setItem('fitTrack_profile', JSON.stringify(profile));
    } else {
      localStorage.removeItem('fitTrack_profile');
    }
  }, [profile]);

  // Save changes to local storage whenever foodLog changes
  // Also updates the date key to ensure we know "when" this log belongs to.
  useEffect(() => {
    const today = new Date().toLocaleDateString('zh-CN');
    localStorage.setItem('fitTrack_log', JSON.stringify(foodLog));
    localStorage.setItem('fitTrack_date', today);
  }, [foodLog]);

  const handleLogin = (mode: AuthMode) => {
    setAuthMode(mode);
  };

  const handlePlanCreated = (newProfile: UserProfile) => {
    setProfile(newProfile);
  };

  const handleAddFood = (item: FoodItem) => {
    setFoodLog(prev => [...prev, item]);
  };

  const handleRemoveFood = (id: string) => {
    setFoodLog(prev => prev.filter(item => item.id !== id));
  };
  
  const handleClearLog = () => {
    setFoodLog([]);
  };

  // Back button functionality: Returns to Setup screen AND clears data
  const handleBack = () => {
    // Logic updated to immediately clear data and return to PlanSetup as requested.
    // 1. Clear State
    setProfile(null);
    setFoodLog([]);
    
    // 2. Clear Persistence
    localStorage.removeItem('fitTrack_profile');
    localStorage.removeItem('fitTrack_log');
    localStorage.removeItem('fitTrack_date');
  };

  const handleReset = () => {
    if(window.confirm("确定要重置您的个人资料和记录吗？此操作无法撤销。")) {
      setProfile(null);
      setFoodLog([]);
      setAuthMode(null); // Optional: also logout? Let's keep logged in but clear data
      // Clear all related keys from localStorage
      localStorage.removeItem('fitTrack_profile');
      localStorage.removeItem('fitTrack_log');
      localStorage.removeItem('fitTrack_date');
    }
  }

  const handleLogout = () => {
    // Removed confirmation to address "no reaction" issue.
    // Immediate logout improves UX if alert/confirm is blocked.
    setAuthMode(null);
  }

  // Render Logic
  if (!authMode) {
      return <Login onLogin={handleLogin} />;
  }

  return (
    <div className="min-h-screen font-sans selection:bg-blue-200 selection:text-slate-900 flex flex-col">
      <div className="flex-grow">
        {!profile ? (
          <div className="min-h-screen flex items-center justify-center p-0 md:p-8">
            <PlanSetup onPlanCreated={handlePlanCreated} />
          </div>
        ) : (
          <Tracker 
            isGuest={authMode === 'guest'}
            userProfile={profile} 
            foodLog={foodLog} 
            onAddFood={handleAddFood} 
            onRemoveFood={handleRemoveFood}
            onClearLog={handleClearLog}
            onResetProfile={handleReset}
            onBack={handleBack}
          />
        )}
      </div>

      {/* Footer - Added padding bottom and z-index to avoid overlap with sticky input on mobile */}
      {/* Increased z-index from 40 to 60 to ensure it is clickable over sticky elements */}
      <footer className="w-full max-w-7xl mx-auto px-6 py-12 pb-32 md:pb-16 mt-12 border-t border-slate-200/60 text-slate-500 relative z-[60]">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-8">
          <div className="flex flex-col gap-4">
            {/* Logo, Name, Title, Status - Balanced Layout */}
            <a 
              href="https://www.mywebzzw.top/" 
              target="_blank" 
              rel="noopener noreferrer" 
              className="group flex items-start gap-4 hover:bg-slate-50 p-4 -ml-4 rounded-2xl transition-all duration-300"
            >
              <BrandLogo className="w-10 h-auto text-slate-800 group-hover:text-blue-600 transition-colors shrink-0 mt-1" />
              <div className="flex flex-col gap-1">
                  <div className="flex items-center gap-2 flex-wrap">
                      <h3 className="text-slate-900 font-bold text-lg group-hover:text-blue-600 transition-colors">邹志伟</h3>
                      <p className="text-xs font-medium bg-blue-100 text-blue-700 px-2 py-0.5 rounded-full">资深产品/UX设计师</p>
                  </div>
                  <p className="text-sm text-slate-500">状态: <span className="text-emerald-600 font-semibold">离职待业</span></p>
              </div>
            </a>
          </div>

          {/* Contact Info */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-x-12 gap-y-3 text-sm">
            <a href="tel:13470030630" className="hover:text-blue-600 transition-colors flex items-center gap-2">
              <Phone size={16}/> 134 7003 0630
            </a>
            <div className="flex items-center gap-2">
              <MessageSquare size={16}/> 微信: zzw0627112233
            </div>
            <a href="mailto:13470030630@sina.com" className="hover:text-blue-600 transition-colors flex items-center gap-2">
              <Mail size={16}/> 13470030630@sina.com
            </a>
          </div>
        </div>
        
        <div className="mt-8 pt-4 border-t border-slate-100 flex justify-end">
            <button 
              onClick={handleLogout} 
              className="text-xs text-slate-400 hover:text-slate-600 underline cursor-pointer p-2 -mr-2"
              title="退出登录"
            >
                退出登录 ({authMode === 'admin' ? '管理员' : '访客'})
            </button>
        </div>

        <div className="mt-4 pt-4 border-t border-slate-200/50 flex flex-col md:flex-row justify-between items-center gap-4 text-xs opacity-80">
          <p>© 2026 | All rights reserved</p>
          <p>号京ICP备2024079239号-1</p>
        </div>
      </footer>
    </div>
  );
};

export default App;