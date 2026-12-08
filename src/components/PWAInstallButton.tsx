import React, { useState, useEffect } from 'react';
import { Download, Smartphone, Share, X, Check } from 'lucide-react';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

export const PWAInstallButton: React.FC = () => {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isIOS, setIsIOS] = useState(false);
  const [isStandalone, setIsStandalone] = useState(false);
  const [showModal, setShowModal] = useState(false);

  useEffect(() => {
    const standalone =
      window.matchMedia('(display-mode: standalone)').matches ||
      (window.navigator as unknown as { standalone?: boolean }).standalone === true;
    setIsStandalone(standalone);

    const ua = window.navigator.userAgent.toLowerCase();
    const iosDetected = /iphone|ipad|ipod/.test(ua);
    setIsIOS(iosDetected);

    const handler = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };

    window.addEventListener('beforeinstallprompt', handler);
    return () => window.removeEventListener('beforeinstallprompt', handler);
  }, []);

  if (isStandalone) return null;

  const handleInstallClick = async () => {
    if (deferredPrompt) {
      await deferredPrompt.prompt();
      const { outcome } = await deferredPrompt.userChoice;
      if (outcome === 'accepted') {
        setDeferredPrompt(null);
      }
      return;
    }
    setShowModal(true);
  };

  return (
    <>
      <button
        onClick={handleInstallClick}
        className="hidden 2xl:flex items-center gap-1.5 border border-[#55CDFF]/80 bg-[#151e3d] px-2.5 py-1 text-xs font-semibold text-[#55CDFF] hover:bg-[#2C3A67] transition-colors whitespace-nowrap shrink-0"
        title="Install Offline Web App (PWA) on ChromeOS, iOS/iPadOS, macOS, Windows, or Linux"
      >
        <Download className="h-3.5 w-3.5" />
        <span>Install PWA</span>
      </button>

      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4">
          <div className="w-full max-w-md border border-[#3e6184] bg-[#171e26] text-[#f2f2f2] shadow-2xl p-5 space-y-4 text-xs">
            <div className="flex items-center justify-between border-b border-[#2C3A67] pb-2.5">
              <div className="flex items-center gap-2 font-semibold text-sm text-[#55CDFF]">
                <Smartphone className="h-4 w-4" />
                <span>Install PlayniteGemiZite Offline PWA</span>
              </div>
              <button
                onClick={() => setShowModal(false)}
                className="text-[#a3a3a3] hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <p className="text-[#a3a3a3] leading-relaxed">
              PlayniteGemiZite includes an offline-cached Service Worker and Web App Manifest so you can install it directly as a standalone app on <strong className="text-white">ChromeOS, iOS / iPadOS, macOS, Windows, and Linux</strong>.
            </p>

            {isIOS ? (
              <div className="border border-[#55CDFF]/50 bg-[#0D1225] p-3 space-y-2">
                <div className="font-semibold text-[#55CDFF] flex items-center gap-1.5">
                  <Share className="h-3.5 w-3.5" />
                  <span>iOS / iPadOS Safari Installation:</span>
                </div>
                <ol className="list-decimal list-inside space-y-1 text-[#f2f2f2]">
                  <li>Tap the <strong>Share</strong> icon in Safari&apos;s toolbar.</li>
                  <li>Scroll down and tap <strong>Add to Home Screen</strong>.</li>
                  <li>Launch PlayniteGemiZite from your Home Screen in full-screen standalone mode.</li>
                </ol>
              </div>
            ) : (
              <div className="border border-[#78ffa0]/50 bg-[#0D1225] p-3 space-y-2">
                <div className="font-semibold text-[#78ffa0] flex items-center gap-1.5">
                  <Check className="h-3.5 w-3.5" />
                  <span>ChromeOS / Desktop Browser Installation:</span>
                </div>
                <ol className="list-decimal list-inside space-y-1 text-[#f2f2f2]">
                  <li>Click the <strong>Install App</strong> icon on the right side of your browser&apos;s address bar (or open the browser menu ⋮ &rarr; <strong>Install PlayniteGemiZite</strong>).</li>
                  <li>If you are running Inside AI Studio&apos;s preview iframe, open the app in a new tab first to trigger the native OS install prompt.</li>
                </ol>
              </div>
            )}

            <div className="flex justify-end pt-1">
              <button
                onClick={() => setShowModal(false)}
                className="border border-[#55CDFF] bg-[#2C3A67] px-4 py-1.5 font-semibold text-white hover:bg-[#247BA0]"
              >
                Got It
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
