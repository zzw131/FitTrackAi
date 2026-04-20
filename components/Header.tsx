import React, { useState, useEffect } from 'react';
import { Moon, Sun, Menu, X, User, Phone, MessageCircle, Mail, Briefcase, Check, Copy } from 'lucide-react';
import { Logo } from './Logo';
import { getAssetUrl } from '../config/assets';

interface HeaderProps {
  onNavigateHome?: () => void;
  onNavigatePortfolio?: () => void;
  onNavigateBlog?: () => void;
  activeTab?: 'home' | 'portfolio' | 'blog';
  isDarkMode?: boolean;
  onToggleTheme?: () => void;
}

// 简历数据配置
const CAREER_DATA = [
  {
    company: '华夏基金管理有限公司',
    role: '用户体验设计师',
    date: '2023.1.28 - 至今',
    logo: 'red', // 简易标识颜色
    desc: '主要协助管理层负责公司的产品设计和三方平台合作设计素材，帮助公司完成产品从0到1的多端设计和运营，长期与腾讯理财通、蚂蚁财富、京东金融、天天基金、微众进行合作产出运营单页项目。主导华夏基金App 6.0版本的全链路体验升级，针对首页核心转化路径进行可用性测试与迭代，成功解决用户“盲盒式”选基痛点。'
  },
  {
    company: '医百顺（北京）医疗科技有限公司',
    role: '设计师工程师',
    date: '2021.12.29 - 2022.12.25',
    logo: 'blue',
    desc: '在任职过程中，主要输出医百顺APP多端设计以及后期维护物料，帮助公司完成产品从0到1的落地开发，后期活动物料以及视觉层面的设计。'
  },
  {
    company: '北京粉笔蓝天科技有限公司',
    role: 'UI设计师',
    date: '2020.09.15 - 2021.12.25',
    logo: 'indigo',
    desc: '负责公司产品的视觉设计、用户交互设计及运营设计，制定 UI 设计规范与风格、把控产品设计优化方向，统筹公众号设计运营，参与产品前期规划与创意构思，助力产品迭代及用户交互体验提升。'
  }
];

export const Header: React.FC<HeaderProps> = ({
  onNavigateHome,
  isDarkMode,
  onToggleTheme,
}) => {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isContactOpen, setIsContactOpen] = useState(false);
  
  // 复制功能状态
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const handleCopy = (text: string, key: string) => {
    navigator.clipboard.writeText(text).then(() => {
      setCopiedKey(key);
      // 2秒后重置复制状态
      setTimeout(() => setCopiedKey(null), 2000);
    });
  };

  const handleHomeClick = (e: React.MouseEvent) => {
    e.preventDefault();
    if (onNavigateHome) {
      onNavigateHome();
    }
    setTimeout(() => {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }, 10);
    setIsMenuOpen(false);
  };

  const toggleMenu = () => {
    setIsMenuOpen(!isMenuOpen);
  };

  const toggleContact = () => {
    setIsContactOpen(!isContactOpen);
    setIsMenuOpen(false);
  };

  // Prevent scrolling when menu is open
  useEffect(() => {
    if (isMenuOpen || isContactOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = 'unset';
    }
    return () => {
      document.body.style.overflow = 'unset';
    };
  }, [isMenuOpen, isContactOpen]);

  // Helper for mobile navigation item classes
  const getMobileNavItemClass = (isActive: boolean) => {
    return `px-8 py-2.5 rounded-full font-medium text-base transition-colors ${
      isActive
        ? 'bg-black text-white dark:bg-white dark:text-black'
        : 'text-zinc-500 dark:text-zinc-400 hover:text-black dark:hover:text-white'
    }`;
  };

  return (
    <>
      <header className="fixed top-0 left-0 right-0 z-[60] bg-white/70 dark:bg-black/70 backdrop-blur-xl border-b border-zinc-200/50 dark:border-white/5 transition-colors duration-300 h-20">
        <div className="md:w-[92%] lg:w-[92%] xl:w-[61.1%] mx-auto h-full flex items-center justify-between px-6">
          {/* Left: Branding */}
          <div className="flex items-center z-10 min-w-max">
            <div className="flex items-center space-x-2 cursor-pointer group" onClick={handleHomeClick}>
              <Logo className="w-8 h-8 rounded-md text-zinc-900 dark:text-white shrink-0" />
              <span className="font-semibold text-sm tracking-wide text-zinc-800 dark:text-gray-200 hidden md:block whitespace-nowrap">
                  Zzw Design
              </span>
            </div>
          </div>

          {/* Center: Title & Slogan */}
          <div className="absolute left-1/2 top-1/2 transform -translate-x-1/2 -translate-y-1/2 text-center w-full max-w-[60%] md:max-w-md pointer-events-none md:pointer-events-auto">
            <h1 className="text-xl md:text-2xl font-bold text-slate-800 dark:text-white tracking-tight leading-none">
              FitTrack AI
            </h1>
            <p className="text-[10px] md:text-xs text-slate-500 dark:text-zinc-400 font-medium tracking-wide mt-0.5 opacity-80">
              为您记录您的自律生活
            </p>
          </div>

          {/* Right: Desktop Actions */}
          <div className="hidden md:flex items-center space-x-3 z-10 w-auto justify-end">
            {/* Contact Me Button with Sweep Light Effect */}
            <button
              onClick={toggleContact}
              className="group relative p-2.5 rounded-full bg-zinc-900 dark:bg-white border border-transparent hover:scale-105 active:scale-95 transition-all duration-300 flex items-center gap-2 px-5 shadow-lg shadow-zinc-500/20 dark:shadow-white/20 overflow-hidden"
              title="联系我"
            >
               {/* Sweep Light Animation Layer */}
              <div className="absolute top-0 -left-[100%] w-full h-full bg-gradient-to-r from-transparent via-white/50 dark:via-zinc-300/50 to-transparent skew-x-[-25deg] animate-[shine_3s_ease-in-out_infinite] pointer-events-none"></div>

              <User className="w-4 h-4 text-white dark:text-zinc-900 relative z-10" />
              <span className="text-xs font-bold text-white dark:text-zinc-900 relative z-10 tracking-wide">
                联系我
              </span>
            </button>

            {/* Theme Toggle */}
            <button
              onClick={onToggleTheme}
              className="group p-2.5 rounded-full bg-zinc-100 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 hover:bg-zinc-200 dark:hover:bg-zinc-700 transition-all duration-300"
              title={isDarkMode ? "切换到浅色模式" : "切换到深色模式"}
              aria-label="Toggle theme"
            >
              {isDarkMode ? (
                <Sun className="w-5 h-5 text-amber-500 fill-amber-500/20 group-hover:rotate-90 transition-transform duration-500" />
              ) : (
                <Moon className="w-5 h-5 text-indigo-500 fill-indigo-500/20 group-hover:-rotate-12 transition-transform duration-500" />
              )}
            </button>
          </div>

          {/* Right: Mobile Hamburger Button */}
          <div className="md:hidden z-10 flex items-center gap-2">
            <button
              onClick={toggleMenu}
              className="p-2 text-zinc-800 dark:text-white border border-zinc-200 dark:border-zinc-800 rounded-full hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
            >
              <Menu className="w-5 h-5" />
            </button>
          </div>
        </div>
      </header>

      {/* Contact Modal Overlay - Fully Themed */}
      {isContactOpen && (
        <div className="fixed inset-0 z-[100] flex items-end md:items-center justify-center md:p-4 sm:p-6 animate-in fade-in duration-300">
          {/* Backdrop */}
          <div 
            className="absolute inset-0 bg-white/60 dark:bg-black/80 backdrop-blur-sm transition-colors duration-300"
            onClick={toggleContact}
          ></div>
          
          {/* Modal Card */}
          <div className="relative w-full max-w-[640px] bg-white dark:bg-[#111111] border border-zinc-200 dark:border-zinc-800 rounded-t-3xl md:rounded-3xl shadow-2xl overflow-hidden max-h-[90vh] flex flex-col animate-in slide-in-from-bottom-4 md:slide-in-from-bottom-0 md:zoom-in-95 duration-300 transition-colors">
             
             {/* Close Button */}
             <button 
                onClick={toggleContact}
                className="absolute top-5 right-5 p-2 bg-zinc-100 hover:bg-zinc-200 text-zinc-500 hover:text-black dark:bg-zinc-800 dark:hover:bg-zinc-700 dark:text-zinc-400 dark:hover:text-white rounded-full transition-colors z-50"
             >
               <X className="w-5 h-5" />
             </button>

            {/* Scrollable Content */}
            <div className="w-full h-full overflow-y-auto custom-scrollbar p-8">
              
              {/* Profile Header */}
              <div className="flex flex-col sm:flex-row gap-6 items-start mb-8">
                 {/* Avatar */}
                 <div className="w-24 h-24 rounded-full border-4 border-white dark:border-[#222] shadow-xl overflow-hidden bg-zinc-100 dark:bg-zinc-800 shrink-0 transition-colors">
                    <img 
                      src={getAssetUrl('avatar.png')}
                      alt="邹志伟" 
                      className="w-full h-full object-cover"
                    />
                 </div>
                 
                 <div className="flex-1 w-full">
                   <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-2">
                       <h2 className="text-2xl font-bold text-zinc-900 dark:text-white tracking-tight transition-colors">
                         你好，这里是邹志伟
                       </h2>
                   </div>

                   <div className="flex flex-wrap items-center gap-3 mt-3 mb-5">
                     <span className="text-xs font-semibold text-indigo-600 bg-indigo-50 border border-indigo-100 dark:text-indigo-400 dark:bg-indigo-500/10 dark:border-indigo-500/20 px-2 py-1 rounded-md transition-colors">
                        资深产品/UX设计师
                     </span>
                     <div className="flex items-center gap-1.5 px-2 py-1 rounded-full bg-zinc-100 border border-zinc-200 dark:bg-zinc-800 dark:border-zinc-700 transition-colors">
                        <span className="relative flex h-2 w-2">
                          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75"></span>
                          <span className="relative inline-flex rounded-full h-2 w-2 bg-green-500"></span>
                        </span>
                        <span className="text-xs font-medium text-zinc-600 dark:text-zinc-300">离职待业</span>
                     </div>
                   </div>

                   {/* Contact Buttons Row */}
                   <div className="flex flex-wrap gap-2">
                      <button 
                         onClick={() => handleCopy('134 7003 0630', 'phone')}
                         className={`group flex items-center gap-2 px-4 py-2 rounded-full border text-xs font-medium transition-all active:scale-95 ${
                           copiedKey === 'phone'
                             ? 'bg-green-50 border-green-200 text-green-600 dark:bg-green-500/20 dark:border-green-500/30 dark:text-green-400'
                             : 'bg-white border-zinc-200 text-zinc-600 hover:border-zinc-400 hover:text-black dark:bg-[#000] dark:border-zinc-700 dark:text-zinc-300 dark:hover:border-zinc-500 dark:hover:text-white'
                         }`}
                      >
                         {copiedKey === 'phone' ? <Check className="w-3.5 h-3.5" /> : <Phone className="w-3.5 h-3.5 text-green-500" />}
                         {copiedKey === 'phone' ? '已复制' : '134 7003 0630'}
                      </button>

                      <button 
                         onClick={() => handleCopy('zzw0627112233', 'wechat')}
                         className={`group flex items-center gap-2 px-4 py-2 rounded-full border text-xs font-medium transition-all active:scale-95 ${
                           copiedKey === 'wechat'
                             ? 'bg-green-50 border-green-200 text-green-600 dark:bg-green-500/20 dark:border-green-500/30 dark:text-green-400'
                             : 'bg-white border-zinc-200 text-zinc-600 hover:border-zinc-400 hover:text-black dark:bg-[#000] dark:border-zinc-700 dark:text-zinc-300 dark:hover:border-zinc-500 dark:hover:text-white'
                         }`}
                      >
                         {copiedKey === 'wechat' ? <Check className="w-3.5 h-3.5" /> : <MessageCircle className="w-3.5 h-3.5 text-green-500" />}
                         {copiedKey === 'wechat' ? '已复制' : 'zzw0627112233'}
                      </button>

                      <button 
                         onClick={() => handleCopy('13470030630@sina.cn', 'email')}
                         className={`group flex items-center gap-2 px-4 py-2 rounded-full border text-xs font-medium transition-all active:scale-95 ${
                           copiedKey === 'email'
                             ? 'bg-green-50 border-green-200 text-green-600 dark:bg-green-500/20 dark:border-green-500/30 dark:text-green-400'
                             : 'bg-white border-zinc-200 text-zinc-600 hover:border-zinc-400 hover:text-black dark:bg-[#000] dark:border-zinc-700 dark:text-zinc-300 dark:hover:border-zinc-500 dark:hover:text-white'
                         }`}
                      >
                         {copiedKey === 'email' ? <Check className="w-3.5 h-3.5" /> : <Mail className="w-3.5 h-3.5 text-green-500" />}
                         {copiedKey === 'email' ? '已复制' : '13470030630@sina.cn'}
                      </button>
                   </div>
                 </div>
              </div>

              {/* Bio Box */}
              <div className="bg-zinc-50 border border-zinc-100 dark:bg-[#1c1c1e] dark:border-white/5 p-5 rounded-xl mb-8 relative overflow-hidden transition-colors">
                 <p className="text-sm leading-relaxed text-zinc-600 dark:text-zinc-300 text-justify relative z-10">
                   <span className="font-bold text-zinc-900 dark:text-white">专注于金融与医疗领域。</span> 擅长解决复杂业务场景下的数据可视化与合规体验设计。不仅关注视觉表现，更致力于通过全渠道设计解决核心痛点。
                 </p>
              </div>

              {/* Timeline Section */}
              <div className="space-y-6">
                 <div className="flex items-center space-x-2 mb-2">
                   <Briefcase className="w-4 h-4 text-zinc-400 dark:text-zinc-500" />
                   <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-500">
                     工作经历
                   </h3>
                 </div>

                 <div className="relative border-l-2 border-zinc-200 dark:border-zinc-800 ml-2 space-y-10 pb-2 transition-colors">
                   {CAREER_DATA.map((job, index) => (
                     <div key={index} className="pl-6 relative group">
                       {/* Timeline Dot */}
                       <div className={`absolute -left-[7px] top-1.5 w-3.5 h-3.5 rounded-full border-2 border-white dark:border-[#111] ${
                         job.logo === 'red' ? 'bg-red-500' : 
                         job.logo === 'blue' ? 'bg-blue-500' : 'bg-indigo-500'
                       } shadow-md`}></div>

                       {/* Header */}
                       <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-2">
                          <div>
                            <h4 className="text-lg font-bold text-zinc-900 dark:text-white group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors">
                              {job.company}
                            </h4>
                            <span className="text-sm font-medium text-indigo-600 dark:text-indigo-400">
                              {job.role}
                            </span>
                          </div>
                          <span className="text-xs font-mono text-zinc-500 mt-1 sm:mt-0 bg-zinc-100 border border-zinc-200 dark:bg-zinc-900 dark:border-zinc-800 px-2 py-1 rounded inline-block self-start sm:self-center transition-colors">
                             {job.date}
                          </span>
                       </div>

                       {/* Description */}
                       <p className="text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed text-justify border-b border-dashed border-zinc-200 dark:border-zinc-800 pb-4 group-last:border-none group-last:pb-0 transition-colors">
                         {job.desc}
                       </p>
                     </div>
                   ))}
                 </div>
              </div>

              {/* Footer Close */}
              <div className="mt-8 pt-4 border-t border-zinc-100 dark:border-zinc-800 flex justify-center transition-colors">
                <button 
                  onClick={toggleContact}
                  className="text-xs text-zinc-400 hover:text-zinc-900 dark:text-zinc-500 dark:hover:text-white transition-colors flex items-center gap-1"
                >
                  关闭窗口
                </button>
              </div>

            </div>
          </div>
        </div>
      )}

      {/* Mobile Menu Overlay */}
      {isMenuOpen && (
        <div className="fixed inset-0 z-[60] bg-zinc-50/95 dark:bg-black/95 backdrop-blur-xl flex flex-col animate-in slide-in-from-top-[100%] duration-500 ease-out">
          {/* Mobile Header Bar */}
          <div className="flex items-center justify-between px-6 py-6 border-b border-zinc-200 dark:border-zinc-800/50">
            {/* Branding */}
            <div className="flex items-center space-x-2">
              <Logo className="w-8 h-8 rounded-md text-zinc-900 dark:text-white" />
              <span className="font-semibold text-sm tracking-wide text-zinc-800 dark:text-gray-200">
                Zzw Design
              </span>
            </div>

            {/* Close Button */}
            <button
              onClick={toggleMenu}
              className="p-2 text-zinc-500 dark:text-zinc-400 border border-zinc-200 dark:border-zinc-800 rounded-full hover:bg-white dark:hover:bg-zinc-800 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Menu Content */}
          <div className="flex-1 flex flex-col items-center justify-center space-y-12">
            <nav className="flex flex-col items-center space-y-6">
              <button
                 onClick={toggleContact}
                 className={getMobileNavItemClass(false)}
              >
                联系我
              </button>
            </nav>

            {/* Mobile Actions Row */}
            <div className="flex items-center space-x-6">
              <button
                onClick={onToggleTheme}
                className="group p-3.5 rounded-full bg-zinc-100 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 active:scale-95 transition-all duration-200"
                aria-label="Toggle theme"
              >
                {isDarkMode ? (
                  <Sun className="w-6 h-6 text-amber-500 fill-amber-500/20" />
                ) : (
                  <Moon className="w-6 h-6 text-indigo-500 fill-indigo-500/20" />
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};