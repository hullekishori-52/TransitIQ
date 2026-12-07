import { useState, useEffect } from "react";
import { Download, X, Smartphone } from "lucide-react";

export default function InstallPrompt() {
  const [deferredPrompt, setDeferredPrompt] = useState(null);
  const [showPrompt, setShowPrompt] = useState(false);
  const [isStandalone, setIsStandalone] = useState(false);

  useEffect(() => {
    // Check if app is already running in standalone PWA mode
    const inStandalone =
      window.matchMedia("(display-mode: standalone)").matches ||
      window.navigator.standalone === true;
    setIsStandalone(inStandalone);

    if (inStandalone) return;

    const handleBeforeInstall = (e) => {
      e.preventDefault();
      setDeferredPrompt(e);
      setShowPrompt(true);
    };

    window.addEventListener("beforeinstallprompt", handleBeforeInstall);

    return () => {
      window.removeEventListener("beforeinstallprompt", handleBeforeInstall);
    };
  }, []);

  const handleInstallClick = async () => {
    if (!deferredPrompt) {
      alert("To install TransitIQ on Android: Tap the Chrome menu (⋮) -> 'Add to Home screen' or 'Install app'. On iPhone: Tap Share -> 'Add to Home Screen'.");
      return;
    }

    deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    if (outcome === "accepted") {
      setShowPrompt(false);
    }
    setDeferredPrompt(null);
  };

  if (isStandalone || !showPrompt) return null;

  return (
    <div className="pwa-install-banner">
      <div className="install-banner-content">
        <Smartphone size={20} color="#38bdf8" />
        <div>
          <strong>Install TransitIQ App</strong>
          <small>Add to home screen for faster tracking and offline layout</small>
        </div>
      </div>
      <div className="install-banner-actions">
        <button className="btn btn-primary btn-sm" onClick={handleInstallClick}>
          <Download size={14} /> Install
        </button>
        <button className="btn-icon-dismiss" onClick={() => setShowPrompt(false)} aria-label="Dismiss">
          <X size={16} />
        </button>
      </div>
    </div>
  );
}
