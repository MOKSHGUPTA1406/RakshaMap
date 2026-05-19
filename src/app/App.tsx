import { useState } from 'react';
import { HomeScreen }       from './components/HomeScreen';
import { ReportScreen }     from './components/ReportScreen';
import { SafeRouteScreen }  from './components/SafeRouteScreen';
import { EmergencyScreen }  from './components/EmergencyScreen';
import { ProfileScreen }    from './components/ProfileScreen';
import { Home, AlertTriangle, Route, Shield } from 'lucide-react';

type Screen = 'home' | 'report' | 'route' | 'emergency' | 'profile';

export default function App() {
  const [currentScreen, setCurrentScreen] = useState<Screen>('home');

  const renderScreen = () => {
    switch (currentScreen) {
      case 'home':      return <HomeScreen      onNavigate={setCurrentScreen} />;
      case 'report':    return <ReportScreen    onNavigate={setCurrentScreen} />;
      case 'route':     return <SafeRouteScreen onNavigate={setCurrentScreen} />;
      case 'emergency': return <EmergencyScreen onNavigate={setCurrentScreen} />;
      case 'profile':   return <ProfileScreen   onNavigate={setCurrentScreen} />;
      default:          return <HomeScreen      onNavigate={setCurrentScreen} />;
    }
  };

  const navItems = [
    { id: 'home',  label: 'Home',    Icon: Home },
    { id: 'route', label: 'Route',   Icon: Route },
    { id: 'report',label: 'Report',  Icon: AlertTriangle },
  ] as const;

  return (
    <div className="w-full h-full flex flex-col bg-[#0d0d0f] max-w-md mx-auto">
      <div className="flex-1 relative overflow-hidden">
        {renderScreen()}
      </div>

      {currentScreen !== 'emergency' && (
        <nav className="bg-[#16161a] border-t border-white/8 safe-area-inset-bottom">
          <div className="flex items-center justify-around py-2">
            {navItems.map(({ id, label, Icon }) => {
              const active = currentScreen === id;
              return (
                <button key={id} onClick={() => setCurrentScreen(id as Screen)}
                  className={`flex flex-col items-center gap-1 p-2 min-w-[60px] transition-colors ${active ? 'text-[#6c63ff]' : 'text-[#555565]'}`}
                  aria-label={label}>
                  <Icon className="w-6 h-6" />
                  <span className="text-xs font-semibold">{label}</span>
                </button>
              );
            })}

            {/* SOS — Center raised */}
            <button onClick={() => setCurrentScreen('emergency')}
              className="flex flex-col items-center gap-1 p-1 min-w-[60px] text-[#E63946]"
              aria-label="Emergency SOS">
              <div className="w-12 h-12 bg-[#E63946] rounded-full flex items-center justify-center -mt-4 shadow-lg shadow-[#E63946]/40">
                <Shield className="w-6 h-6 text-white" />
              </div>
              <span className="text-xs font-semibold">SOS</span>
            </button>
          </div>
        </nav>
      )}
    </div>
  );
}