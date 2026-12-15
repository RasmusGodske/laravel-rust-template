import Capacitor

/// Capacitor's bridge view controller with the shell's own plugin registered (Main.storyboard names this class).
class AppShellViewController: CAPBridgeViewController {
    override open func capacitorDidLoad() {
        bridge?.registerPluginInstance(AppShellPlugin())
    }
}
