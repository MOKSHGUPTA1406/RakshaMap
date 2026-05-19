import { useState } from 'react';
import { ArrowLeft, UserCircle, Users, Bell, Shield, ChevronRight, CheckCircle } from 'lucide-react';

export function ProfileScreen({ onNavigate }: { onNavigate: (screen: string) => void }) {
  const [locationSharing, setLocationSharing] = useState(true);
  const [notifications, setNotifications] = useState(true);

  const emergencyContacts = [
    { id: 1, name: 'Mom', phone: '+91 98765 43210', relation: 'Mother' },
    { id: 2, name: 'Dad', phone: '+91 98765 43211', relation: 'Father' },
    { id: 3, name: 'Best Friend', phone: '+91 98765 43212', relation: 'Friend' },
  ];

  return (
    <div className="w-full h-full bg-[#0d0d0f] flex flex-col">
      {/* Header */}
      <div className="bg-[#16161a] border-b border-white/8 p-4 flex items-center gap-3">
        <button
          onClick={() => onNavigate('home')}
          className="w-10 h-10 flex items-center justify-center rounded-xl bg-white/5 active:scale-95 transition-transform"
          aria-label="Go back"
        >
          <ArrowLeft className="w-5 h-5 text-white" />
        </button>
        <h1 className="font-bold text-white text-lg">Profile & Settings</h1>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto p-4 space-y-5">
        {/* User Profile */}
        <div className="bg-[#16161a] border border-white/8 rounded-3xl p-6 text-center shadow-lg">
          <div className="relative inline-block mb-3">
            <UserCircle className="w-20 h-20 text-[#6c63ff]" />
            <div className="absolute bottom-1 right-1 w-5 h-5 bg-[#2A9D8F] border-2 border-[#16161a] rounded-full flex items-center justify-center">
              <CheckCircle className="w-3 h-3 text-white" />
            </div>
          </div>
          <h2 className="font-bold text-white text-lg mb-1">Priya Sharma</h2>
          <p className="text-sm text-[#8a8a99]">priya.sharma@email.com</p>
          <div className="mt-4 flex items-center justify-center gap-2">
            <div className="px-3 py-1 bg-[#6c63ff]/10 border border-[#6c63ff]/20 rounded-full">
              <span className="text-xs font-semibold text-[#6c63ff]">Verified User</span>
            </div>
            <div className="px-3 py-1 bg-[#2A9D8F]/10 border border-[#2A9D8F]/20 rounded-full">
              <span className="text-xs font-semibold text-[#2A9D8F]">12 Reports</span>
            </div>
          </div>
        </div>

        {/* Emergency Contacts */}
        <div className="bg-[#16161a] border border-white/8 rounded-3xl p-5 shadow-lg">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-full bg-[#E63946]/10 flex items-center justify-center">
                <Users className="w-4 h-4 text-[#E63946]" />
              </div>
              <h3 className="font-bold text-white">Emergency Contacts</h3>
            </div>
            <button className="text-sm text-[#6c63ff] font-semibold">Edit</button>
          </div>

          <div className="space-y-3">
            {emergencyContacts.map((contact) => (
              <div
                key={contact.id}
                className="p-3 bg-[#0d0d0f] border border-white/5 rounded-2xl flex items-center justify-between"
              >
                <div>
                  <p className="font-semibold text-white text-sm">{contact.name}</p>
                  <p className="text-xs text-[#8a8a99] mt-0.5">{contact.phone}</p>
                </div>
                <span className="text-xs font-semibold text-[#E63946] bg-[#E63946]/10 px-3 py-1.5 rounded-full border border-[#E63946]/20">
                  {contact.relation}
                </span>
              </div>
            ))}

            <button className="w-full py-3.5 mt-2 bg-white/5 border border-dashed border-white/20 rounded-2xl text-sm text-[#8a8a99] font-bold active:scale-[0.98] transition-all hover:border-[#6c63ff]/50 hover:text-[#6c63ff]">
              + Add Contact
            </button>
          </div>
        </div>

        {/* Privacy & Safety Settings */}
        <div className="bg-[#16161a] border border-white/8 rounded-3xl p-5 shadow-lg">
          <div className="flex items-center gap-2 mb-5">
            <div className="w-8 h-8 rounded-full bg-[#2A9D8F]/10 flex items-center justify-center">
              <Shield className="w-4 h-4 text-[#2A9D8F]" />
            </div>
            <h3 className="font-bold text-white">Privacy & Safety</h3>
          </div>

          <div className="space-y-4">
            {/* Location Sharing Toggle */}
            <div className="flex items-center justify-between">
              <div>
                <p className="font-semibold text-white text-sm">Share Location</p>
                <p className="text-xs text-[#8a8a99] mt-1">Live location with emergency contacts</p>
              </div>
              <button
                onClick={() => setLocationSharing(!locationSharing)}
                className={`w-12 h-7 rounded-full transition-colors ${
                  locationSharing ? 'bg-[#2A9D8F]' : 'bg-white/10'
                }`}
                aria-label="Toggle location sharing"
              >
                <div
                  className={`w-5 h-5 bg-white rounded-full shadow-md transition-transform ${
                    locationSharing ? 'translate-x-6' : 'translate-x-1'
                  }`}
                />
              </button>
            </div>

            <div className="h-px bg-white/5" />

            {/* Notifications Toggle */}
            <div className="flex items-center justify-between">
              <div>
                <p className="font-semibold text-white text-sm">Safety Alerts</p>
                <p className="text-xs text-[#8a8a99] mt-1">Push notifications for nearby risks</p>
              </div>
              <button
                onClick={() => setNotifications(!notifications)}
                className={`w-12 h-7 rounded-full transition-colors ${
                  notifications ? 'bg-[#6c63ff]' : 'bg-white/10'
                }`}
                aria-label="Toggle notifications"
              >
                <div
                  className={`w-5 h-5 bg-white rounded-full shadow-md transition-transform ${
                    notifications ? 'translate-x-6' : 'translate-x-1'
                  }`}
                />
              </button>
            </div>
          </div>
        </div>

        {/* Additional Settings */}
        <div className="bg-[#16161a] border border-white/8 rounded-3xl p-3 shadow-lg">
          <div className="space-y-1">
            <button className="w-full flex items-center justify-between p-3 hover:bg-white/5 rounded-2xl transition-colors">
              <div className="flex items-center gap-3">
                <Bell className="w-5 h-5 text-[#8a8a99]" />
                <span className="text-sm font-semibold text-white">Notification Preferences</span>
              </div>
              <ChevronRight className="w-5 h-5 text-[#555565]" />
            </button>

            <button className="w-full flex items-center justify-between p-3 hover:bg-white/5 rounded-2xl transition-colors">
              <div className="flex items-center gap-3">
                <Shield className="w-5 h-5 text-[#8a8a99]" />
                <span className="text-sm font-semibold text-white">Privacy Policy</span>
              </div>
              <ChevronRight className="w-5 h-5 text-[#555565]" />
            </button>

            <button className="w-full flex items-center justify-between p-3 hover:bg-white/5 rounded-2xl transition-colors">
              <div className="flex items-center gap-3">
                <Users className="w-5 h-5 text-[#8a8a99]" />
                <span className="text-sm font-semibold text-white">About Raksha Map</span>
              </div>
              <ChevronRight className="w-5 h-5 text-[#555565]" />
            </button>
          </div>
        </div>
        
        {/* Padding for bottom nav */}
        <div className="h-6" />
      </div>
    </div>
  );
}
