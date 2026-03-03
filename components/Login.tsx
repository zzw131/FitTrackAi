import React, { useState } from 'react';
import { ArrowRight, ShieldCheck, KeyRound, User } from 'lucide-react';
import { loginUser } from '../services/apiService';

interface LoginProps {
  onLogin: (mode: 'admin' | 'guest') => void;
}

const Login: React.FC<LoginProps> = ({ onLogin }) => {
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!code.trim()) return;

    // 🛑 STRICT AUTH CHECK
    if (code !== 'zzw0627') {
        setError('无效的授权码 (仅限管理员)');
        return;
    }

    setLoading(true);
    setError('');

    try {
      // 调用新的 loginUser 接口
      const result = await loginUser(code);
      
      // 登录成功，保存 auth_code
      localStorage.setItem('fitTrack_auth_code', code);
      
      // 通知 App 组件
      onLogin('admin');
    } catch (err: any) {
      setError(err.message || '授权码验证失败');
      setLoading(false);
    }
  };

  const handleGuestLogin = () => {
    // 游客模式直接进入，清除旧的 auth code
    localStorage.removeItem('fitTrack_auth_code');
    onLogin('guest');
  };

  return (
    <div className="min-h-screen w-full flex items-center justify-center p-0 md:p-4 relative overflow-hidden bg-white dark:bg-black md:bg-transparent">
       {/* Background Decoration - Visible mostly on Desktop or as subtle glow */}
       <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-indigo-400/20 rounded-full blur-[120px] pointer-events-none animate-pulse"></div>

       <div className="w-full h-screen md:h-auto md:max-w-md bg-white dark:bg-[#111] md:bg-white/80 md:dark:bg-black/60 md:backdrop-blur-xl md:border border-white/60 dark:border-white/10 p-8 md:p-12 md:rounded-[2.5rem] md:shadow-2xl relative z-10 flex flex-col items-center justify-center md:justify-start animate-in fade-in zoom-in-95 duration-500">
          
          <div className="w-20 h-20 bg-gradient-to-br from-slate-800 to-slate-900 dark:from-white dark:to-zinc-200 rounded-3xl flex items-center justify-center shadow-lg shadow-slate-900/30 dark:shadow-white/10 mb-8 rotate-3 transform hover:rotate-6 transition-all duration-500">
              <KeyRound className="text-white dark:text-black w-10 h-10" />
          </div>

          <h1 className="text-3xl font-bold text-slate-800 dark:text-white mb-3">身份验证</h1>
          <p className="text-slate-500 dark:text-zinc-400 mb-10 text-center text-sm leading-relaxed">
            FitTrack AI 智能饮食追踪
          </p>

          <form onSubmit={handleVerify} className="w-full space-y-6">
              <div className="space-y-2">
                  <div className={`relative flex items-center bg-zinc-50 dark:bg-black/40 border ${error ? 'border-rose-400 ring-4 ring-rose-100 dark:ring-rose-900/30' : 'border-zinc-200 dark:border-zinc-800 focus-within:border-slate-800 dark:focus-within:border-white focus-within:ring-4 focus-within:ring-slate-100 dark:focus-within:ring-white/10'} rounded-2xl transition-all duration-300 overflow-hidden`}>
                      <input 
                        type="password" 
                        value={code}
                        onChange={(e) => {
                            setCode(e.target.value);
                            setError('');
                        }}
                        placeholder="在此输入授权码"
                        className="w-full bg-transparent border-none focus:ring-0 text-slate-600 dark:text-zinc-300 font-medium placeholder-slate-400/70 dark:placeholder-zinc-600/70 h-16 px-6 outline-none text-lg tracking-widest text-center"
                        autoFocus
                      />
                  </div>
                  {error && (
                    <div className="flex items-center gap-1.5 text-rose-500 dark:text-rose-400 pl-2 animate-in slide-in-from-left-2 justify-center">
                      <ShieldCheck size={14} />
                      <p className="text-sm font-bold">{error}</p>
                    </div>
                  )}
              </div>

              <button 
                type="submit" 
                disabled={loading || !code}
                className="w-full bg-slate-900 hover:bg-slate-800 dark:bg-white dark:hover:bg-zinc-200 text-white dark:text-black font-bold h-14 rounded-2xl shadow-lg shadow-slate-900/20 dark:shadow-white/10 hover:shadow-slate-900/30 hover:-translate-y-1 active:scale-95 transition-all flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none"
              >
                  {loading ? '验证中...' : '进入系统'} <ArrowRight size={20} />
              </button>
          </form>

          {/* Guest Login Divider */}
          <div className="w-full flex items-center gap-4 my-6">
             <div className="h-px bg-slate-200 dark:bg-zinc-800 flex-1"></div>
             <span className="text-xs text-slate-400 dark:text-zinc-600">或者</span>
             <div className="h-px bg-slate-200 dark:bg-zinc-800 flex-1"></div>
          </div>

          {/* Guest Button */}
          <button 
            type="button"
            onClick={handleGuestLogin}
            className="w-full bg-white dark:bg-zinc-900 hover:bg-slate-50 dark:hover:bg-zinc-800 text-slate-600 dark:text-zinc-300 border border-slate-200 dark:border-zinc-800 font-medium h-14 rounded-2xl transition-all active:scale-95 flex items-center justify-center gap-2"
          >
             <User size={18} /> 游客试用 (本地存储)
          </button>

          <div className="mt-8">
            <p className="text-xs text-slate-400 dark:text-zinc-600 font-medium">FitTrack AI v2.0</p>
          </div>
       </div>
    </div>
  );
};

export default Login;