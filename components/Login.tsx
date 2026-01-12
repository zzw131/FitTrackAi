import React, { useState } from 'react';
import { Lock, User, ArrowRight, ShieldCheck } from 'lucide-react';

interface LoginProps {
  onLogin: (mode: 'admin' | 'guest') => void;
}

const Login: React.FC<LoginProps> = ({ onLogin }) => {
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleVerify = (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    // 简单的模拟延迟，增加仪式感
    setTimeout(() => {
      if (code === 'zzw0627') {
        onLogin('admin');
      } else {
        setError('授权码错误，请重试');
        setLoading(false);
      }
    }, 600);
  };

  const handleGuest = () => {
    onLogin('guest');
  };

  return (
    <div className="min-h-screen w-full flex items-center justify-center p-4 relative overflow-hidden">
       {/* Background Decoration */}
       <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-blue-400/20 rounded-full blur-[120px] pointer-events-none animate-pulse"></div>

       <div className="glass-panel w-full max-w-md p-8 md:p-12 rounded-[2.5rem] shadow-2xl relative z-10 flex flex-col items-center animate-in fade-in zoom-in-95 duration-500">
          
          <div className="w-20 h-20 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-3xl flex items-center justify-center shadow-lg shadow-blue-500/30 mb-8 rotate-3 transform hover:rotate-6 transition-all duration-500">
              <ShieldCheck className="text-white w-10 h-10" />
          </div>

          <h1 className="text-3xl font-bold text-slate-800 mb-2">欢迎回来</h1>
          <p className="text-slate-500 mb-8 text-center">请输入授权码访问完整数据库，<br/>或以访客身份体验基础功能。</p>

          <form onSubmit={handleVerify} className="w-full space-y-4">
              <div className="space-y-2">
                  <div className={`relative flex items-center bg-white/60 border ${error ? 'border-rose-400 ring-4 ring-rose-100' : 'border-slate-200 focus-within:border-blue-500 focus-within:ring-4 focus-within:ring-blue-100'} rounded-2xl transition-all duration-300`}>
                      <div className="pl-4 text-slate-400">
                          <Lock size={20} />
                      </div>
                      <input 
                        type="password" 
                        value={code}
                        onChange={(e) => {
                            setCode(e.target.value);
                            setError('');
                        }}
                        placeholder="请输入授权码"
                        className="w-full bg-transparent border-none focus:ring-0 text-slate-800 placeholder-slate-400 h-14 pl-3 pr-4 outline-none text-lg"
                        autoFocus
                      />
                  </div>
                  {error && <p className="text-rose-500 text-sm font-medium pl-1 animate-in slide-in-from-left-2">{error}</p>}
              </div>

              <button 
                type="submit" 
                disabled={loading || !code}
                className="w-full bg-slate-900 hover:bg-slate-800 text-white font-bold h-14 rounded-2xl shadow-xl shadow-slate-900/20 hover:shadow-slate-900/30 active:scale-95 transition-all flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                  {loading ? '验证中...' : '验证登录'} <ArrowRight size={18} />
              </button>
          </form>

          <div className="mt-8 pt-6 border-t border-slate-200/60 w-full flex flex-col items-center">
              <p className="text-xs text-slate-400 uppercase tracking-widest font-bold mb-4">或者</p>
              <button 
                onClick={handleGuest}
                className="group flex items-center gap-2 px-6 py-3 rounded-2xl text-slate-500 hover:text-blue-600 hover:bg-blue-50 transition-all font-medium"
              >
                  <User size={18} />
                  <span>以访客身份进入 (本地缓存模式)</span>
              </button>
          </div>

       </div>
    </div>
  );
};

export default Login;