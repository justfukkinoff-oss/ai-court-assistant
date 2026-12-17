import React from 'react';
import { View, Language } from '../types';
import { Home, MessageSquare, Scale, FileSearch, Settings } from 'lucide-react';

interface BottomNavProps {
  currentView: View;
  setView: (view: View) => void;
  language: Language;
}

const BottomNav: React.FC<BottomNavProps> = ({ currentView, setView, language }) => {
  const labels = {
    [View.HOME]: language === 'en' ? 'Home' : 'Inicio',
    [View.CHAT]: language === 'en' ? 'Chat' : 'Chat',
    [View.LAW_FINDER]: language === 'en' ? 'Statutes' : 'Leyes',
    [View.DOCUMENT_ANALYZER]: language === 'en' ? 'Analyze' : 'Analizar',
    [View.SETTINGS]: language === 'en' ? 'Keys' : 'Claves',
  };

  const navItems = [
    { view: View.HOME, icon: Home },
    { view: View.CHAT, icon: MessageSquare },
    { view: View.LAW_FINDER, icon: Scale },
    { view: View.DOCUMENT_ANALYZER, icon: FileSearch },
    { view: View.SETTINGS, icon: Settings },
  ];

  return (
    <div className="bg-cardbg border-t border-slate-700 pb-safe">
      <div className="flex justify-around items-center h-16">
        {navItems.map((item) => {
          const isActive = currentView === item.view;
          return (
            <button
              key={item.view}
              onClick={() => setView(item.view)}
              className={`flex flex-col items-center justify-center w-full h-full space-y-1 ${
                isActive ? 'text-blue-500' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <item.icon size={22} strokeWidth={isActive ? 2.5 : 2} />
              <span className="text-[11px] font-medium">{labels[item.view]}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
};

export default BottomNav;
