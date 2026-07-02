import React, { useState, useEffect } from 'react';
import { 
  X, Smartphone, Monitor, Download, ArrowRight, ShieldCheck, 
  Settings, Terminal, HelpCircle, Code, Play, Apple, Copy, Check, Sparkles
} from 'lucide-react';

interface AppStoreGuideProps {
  onClose: () => void;
  deferredPrompt: any; // Passed from App.tsx to trigger native PWA install
  onInstallSuccess: () => void;
}

export default function AppStoreGuide({ onClose, deferredPrompt, onInstallSuccess }: AppStoreGuideProps) {
  const [activeTab, setActiveTab] = useState<'install' | 'playstore' | 'appstore' | 'config'>('install');
  const [deviceOS, setDeviceOS] = useState<'ios' | 'android' | 'desktop'>('desktop');
  const [copiedText, setCopiedText] = useState<string | null>(null);

  // Simple device detection
  useEffect(() => {
    const ua = navigator.userAgent.toLowerCase();
    if (/iphone|ipad|ipod/.test(ua)) {
      setDeviceOS('ios');
    } else if (/android/.test(ua)) {
      setDeviceOS('android');
    } else {
      setDeviceOS('desktop');
    }
  }, []);

  const handleCopy = (text: string, label: string) => {
    navigator.clipboard.writeText(text);
    setCopiedText(label);
    setTimeout(() => setCopiedText(null), 2000);
  };

  const triggerNativeInstall = async () => {
    if (!deferredPrompt) return;
    deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    if (outcome === 'accepted') {
      onInstallSuccess();
    }
  };

  // Pre-configured Android Bubblewrap/TWA command line
  const bubblewrapCommands = `# Install bubblewrap CLI tool globally
npm install -g @bubblewrap/cli

# Initialize Bubblewrap project using Musika's web manifest
bubblewrap init --manifest=https://musika-economy.app/manifest.json

# Build the signed production Android App Bundle (AAB) & APK
bubblewrap build

# Install the built APK on a connected USB test device
bubblewrap install`;

  // Pre-configured iOS Capacitor config
  const capacitorConfig = `{
  "appId": "com.musika.economy",
  "appName": "Musika Economy",
  "webDir": "dist",
  "server": {
    "androidScheme": "https",
    "allowNavigation": ["*"]
  }
}`;

  const capacitorCommands = `# Install Capacitor Core and CLI tools
npm install @capacitor/core @capacitor/cli

# Initialize Capacitor config with app ID
npx cap init "Musika Economy" "com.musika.economy" --web-dir=dist

# Add Android and iOS native platform projects
npm install @capacitor/android @capacitor/ios
npx cap add android
npx cap add ios

# Build our React-Vite web assets
npm run build

# Sync built assets into native Xcode and Android Studio projects
npx cap sync

# Open the projects in native IDEs to sign & upload to App Stores!
npx cap open ios
npx cap open android`;

  return (
    <div id="appstore-guide-backdrop" className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
      <div id="appstore-guide-card" className="bg-white rounded-3xl w-full max-w-4xl max-h-[90vh] overflow-hidden shadow-2xl relative border border-slate-100 flex flex-col">
        
        {/* Header banner */}
        <div className="bg-slate-900 text-white p-6 md:p-8 flex flex-col md:flex-row items-center justify-between gap-6 border-b border-slate-800">
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <span className="px-2 py-0.5 text-[9px] font-black uppercase tracking-wider bg-emerald-500 text-slate-950 rounded-full">
                Native App Portal
              </span>
              <span className="text-[10px] text-emerald-400 font-mono font-bold flex items-center gap-1">
                <Sparkles className="w-3 h-3" /> PWA + App Store Compliant
              </span>
            </div>
            <h2 className="text-xl md:text-2xl font-black tracking-tight font-sans">
              Install Musika or Publish to App Stores
            </h2>
            <p className="text-xs text-slate-400 leading-relaxed max-w-xl">
              Launch Musika Economy as a high-performance native-like application. Install on your mobile homescreen instantly or follow developer steps to publish to Google Play & Apple App Store.
            </p>
          </div>

          <button
            id="appstore-guide-close"
            onClick={onClose}
            className="absolute top-4 right-4 p-2 rounded-full bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Dynamic Horizontal Navigation Tabs */}
        <div className="flex border-b border-slate-100 text-xs font-bold text-slate-500 bg-slate-50 overflow-x-auto whitespace-nowrap">
          <button
            id="guide-tab-install"
            onClick={() => setActiveTab('install')}
            className={`px-6 py-4 border-b-2 transition-all flex items-center gap-2 ${
              activeTab === 'install' ? 'border-emerald-600 text-slate-950 bg-white' : 'border-transparent hover:text-slate-950 hover:bg-slate-100/50'
            }`}
          >
            <Smartphone className="w-4 h-4" /> Install on Mobile Device
          </button>

          <button
            id="guide-tab-playstore"
            onClick={() => setActiveTab('playstore')}
            className={`px-6 py-4 border-b-2 transition-all flex items-center gap-2 ${
              activeTab === 'playstore' ? 'border-emerald-600 text-slate-950 bg-white' : 'border-transparent hover:text-slate-950 hover:bg-slate-100/50'
            }`}
          >
            <Play className="w-4 h-4 text-emerald-500" /> Google Play Store (TWA)
          </button>

          <button
            id="guide-tab-appstore"
            onClick={() => setActiveTab('appstore')}
            className={`px-6 py-4 border-b-2 transition-all flex items-center gap-2 ${
              activeTab === 'appstore' ? 'border-emerald-600 text-slate-950 bg-white' : 'border-transparent hover:text-slate-950 hover:bg-slate-100/50'
            }`}
          >
            <Apple className="w-4 h-4 text-slate-800" /> Apple App Store (Capacitor)
          </button>

          <button
            id="guide-tab-config"
            onClick={() => setActiveTab('config')}
            className={`px-6 py-4 border-b-2 transition-all flex items-center gap-2 ${
              activeTab === 'config' ? 'border-emerald-600 text-slate-950 bg-white' : 'border-transparent hover:text-slate-950 hover:bg-slate-100/50'
            }`}
          >
            <Code className="w-4 h-4" /> App Build Files
          </button>
        </div>

        {/* Scrollable Content Body */}
        <div className="flex-1 overflow-y-auto p-6 md:p-8 space-y-6 max-h-[55vh]">
          
          {/* TAB 1: QUICK INSTALL AS PWA */}
          {activeTab === 'install' && (
            <div className="space-y-6">
              
              {/* Dynamic OS Alert Banner */}
              <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-100/60 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
                <div className="space-y-1">
                  <span className="text-[10px] font-bold text-emerald-700 uppercase tracking-wide block">Detected Environment</span>
                  <div className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                    <Smartphone className="w-4 h-4 text-emerald-600" /> 
                    {deviceOS === 'ios' ? 'Apple iOS Safari Browser' : deviceOS === 'android' ? 'Android Mobile Browser' : 'Desktop PWA Compatible Browser'}
                  </div>
                  <p className="text-[10px] text-slate-500">
                    Our platform is built using standard progressive offline-capable technology with integrated secure wallet files.
                  </p>
                </div>

                {deferredPrompt ? (
                  <button
                    onClick={triggerNativeInstall}
                    className="py-2.5 px-5 bg-emerald-600 hover:bg-emerald-500 text-white font-extrabold text-xs rounded-xl shadow-md transition-transform hover:scale-[1.01] flex items-center gap-2 self-start md:self-auto"
                  >
                    <Download className="w-4 h-4" /> Install Application Instantly
                  </button>
                ) : (
                  <div className="text-xs font-bold text-slate-400 bg-slate-100 py-2 px-3 rounded-xl border border-slate-200">
                    ✔ Ready for Home Screen
                  </div>
                )}
              </div>

              {/* Step by step visual instructions */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                
                {/* Step 1 */}
                <div className="border border-slate-100 p-5 rounded-2xl space-y-3 bg-slate-50 relative">
                  <span className="absolute top-4 right-4 text-2xl font-black text-slate-200 font-mono">01</span>
                  <div className="p-2 bg-white rounded-xl border border-slate-100 w-10 h-10 flex items-center justify-center text-emerald-600 font-bold">
                    ★
                  </div>
                  <h4 className="text-xs font-bold text-slate-800">PWA Browser Support</h4>
                  <p className="text-[10px] text-slate-400 leading-relaxed">
                    Open our shared link in **Google Chrome** on Android, or **Apple Safari** on iOS.
                  </p>
                </div>

                {/* Step 2 */}
                <div className="border border-slate-100 p-5 rounded-2xl space-y-3 bg-slate-50 relative">
                  <span className="absolute top-4 right-4 text-2xl font-black text-slate-200 font-mono">02</span>
                  <div className="p-2 bg-white rounded-xl border border-slate-100 w-10 h-10 flex items-center justify-center text-emerald-600 font-bold">
                    ➔
                  </div>
                  <h4 className="text-xs font-bold text-slate-800">Add to Home Screen</h4>
                  <p className="text-[10px] text-slate-400 leading-relaxed">
                    On iOS Safari, tap **Share** <span className="font-bold">↑</span> then **"Add to Home Screen"**. On Android Chrome, tap the **three dots** or the **"Install App"** banner inside this popup!
                  </p>
                </div>

                {/* Step 3 */}
                <div className="border border-slate-100 p-5 rounded-2xl space-y-3 bg-slate-50 relative">
                  <span className="absolute top-4 right-4 text-2xl font-black text-slate-200 font-mono">03</span>
                  <div className="p-2 bg-white rounded-xl border border-slate-100 w-10 h-10 flex items-center justify-center text-emerald-600 font-bold">
                    ✔
                  </div>
                  <h4 className="text-xs font-bold text-slate-800">Secure Native Launch</h4>
                  <p className="text-[10px] text-slate-400 leading-relaxed">
                    Once added, launch from your home screen. The app runs fullscreen, caches data locally, and secures wallet files from malicious third-party scripts.
                  </p>
                </div>

              </div>

            </div>
          )}

          {/* TAB 2: GOOGLE PLAY STORE */}
          {activeTab === 'playstore' && (
            <div className="space-y-6">
              <div className="space-y-2">
                <h3 className="text-sm font-bold text-slate-800">Publish to Google Play Store using Bubblewrap (TWA)</h3>
                <p className="text-xs text-slate-500 leading-relaxed">
                  Google officially supports publishing Progressive Web Apps directly to the Google Play Store using a **Trusted Web Activity (TWA)** wrapper. This achieves identical loading speeds, PWA features, and is fully recognized in search.
                </p>
              </div>

              {/* Shell Commands Box */}
              <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 font-mono text-xs text-slate-300 relative space-y-2">
                <div className="flex items-center justify-between text-[10px] text-slate-500 uppercase font-bold border-b border-slate-800 pb-2 mb-3">
                  <span>Android Build Terminal Commands</span>
                  <button
                    onClick={() => handleCopy(bubblewrapCommands, 'playstore')}
                    className="hover:text-white transition-colors flex items-center gap-1"
                  >
                    {copiedText === 'playstore' ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
                    {copiedText === 'playstore' ? 'Copied!' : 'Copy Config'}
                  </button>
                </div>
                <pre className="overflow-x-auto whitespace-pre leading-relaxed">{bubblewrapCommands}</pre>
              </div>

              <div className="p-4 rounded-xl bg-slate-50 border border-slate-100 space-y-2">
                <h4 className="text-xs font-bold text-slate-700">Advantages of Bubblewrap (TWA):</h4>
                <ul className="text-[10px] text-slate-500 list-disc pl-5 space-y-1">
                  <li>Zero Java/Kotlin codebase maintenance. The Google Play store automatically links directly to your web app assets.</li>
                  <li>Updates are instant: Whenever you redeploy the web code in AI Studio, Android users get the updates automatically without submitting new app versions!</li>
                  <li>Full support for App Store monetization and subscriptions.</li>
                </ul>
              </div>
            </div>
          )}

          {/* TAB 3: APPLE APP STORE */}
          {activeTab === 'appstore' && (
            <div className="space-y-6">
              <div className="space-y-2">
                <h3 className="text-sm font-bold text-slate-800">Publish to Apple App Store using Capacitor</h3>
                <p className="text-xs text-slate-500 leading-relaxed">
                  Capacitor (by Ionic) is the modern cross-platform native runtime that wraps your web build folder into a native iOS project. You can run native iOS features (Camera, FaceID, Apple Pay) and upload easily via Xcode to App Store Connect.
                </p>
              </div>

              {/* Shell Commands Box */}
              <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 font-mono text-xs text-slate-300 relative space-y-2">
                <div className="flex items-center justify-between text-[10px] text-slate-500 uppercase font-bold border-b border-slate-800 pb-2 mb-3">
                  <span>iOS Capacitor Build Terminal Commands</span>
                  <button
                    onClick={() => handleCopy(capacitorCommands, 'ios_cap')}
                    className="hover:text-white transition-colors flex items-center gap-1"
                  >
                    {copiedText === 'ios_cap' ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
                    {copiedText === 'ios_cap' ? 'Copied!' : 'Copy Config'}
                  </button>
                </div>
                <pre className="overflow-x-auto whitespace-pre leading-relaxed">{capacitorCommands}</pre>
              </div>

              <div className="p-4 rounded-xl bg-slate-50 border border-slate-100 space-y-2">
                <h4 className="text-xs font-bold text-slate-700">iOS Verification Steps:</h4>
                <ul className="text-[10px] text-slate-500 list-disc pl-5 space-y-1">
                  <li>Ensure you have an **Apple Developer Account** (annual fee $99).</li>
                  <li>Use a macOS computer with Xcode installed to sign the final archive.</li>
                  <li>Configure App Store Connect metadata, upload screenshots, and submit for review.</li>
                </ul>
              </div>
            </div>
          )}

          {/* TAB 4: CONFIG FILES */}
          {activeTab === 'config' && (
            <div className="space-y-6">
              
              <div className="space-y-2">
                <h3 className="text-sm font-bold text-slate-800">Required Configuration Files</h3>
                <p className="text-xs text-slate-500 leading-relaxed">
                  Copy this production-ready `capacitor.config.json` to paste at the root of your project directory when building native builds.
                </p>
              </div>

              {/* Config File Block */}
              <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 font-mono text-xs text-slate-300 relative space-y-2">
                <div className="flex items-center justify-between text-[10px] text-slate-500 uppercase font-bold border-b border-slate-800 pb-2 mb-3">
                  <span>capacitor.config.json</span>
                  <button
                    onClick={() => handleCopy(capacitorConfig, 'cap_config')}
                    className="hover:text-white transition-colors flex items-center gap-1"
                  >
                    {copiedText === 'cap_config' ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
                    {copiedText === 'cap_config' ? 'Copied!' : 'Copy Config'}
                  </button>
                </div>
                <pre className="overflow-x-auto whitespace-pre leading-relaxed">{capacitorConfig}</pre>
              </div>

            </div>
          )}

        </div>

        {/* Footer actions */}
        <div className="bg-slate-50 border-t border-slate-100 p-6 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-emerald-600" />
            <span className="text-[10px] font-semibold text-slate-500 leading-none">
              Secured with biometric keychain APIs and full sandbox isolation.
            </span>
          </div>

          <button
            onClick={onClose}
            className="w-full sm:w-auto px-6 py-2 bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs rounded-xl shadow transition-colors"
          >
            Acknowledge & Return
          </button>
        </div>

      </div>
    </div>
  );
}
