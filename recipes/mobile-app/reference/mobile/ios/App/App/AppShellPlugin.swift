import Capacitor
import FirebaseCore
import FirebaseMessaging
import LocalAuthentication
import Security
import UIKit
import UserNotifications

/// The page's door to the phone: `window.Capacitor.Plugins.AppShell`. The contract is the same on Android (AppShellPlugin.java):
///
///   getInfo()                 {version, platform: 'ios', biometricAvailable, pushConfigured}
///   saveSignInKey({key})      keeps the key in the Keychain, readable only after Face ID or Touch ID
///   readSignInKey()           {key} after Face ID or Touch ID; {key: null} when none is kept or the person cancels
///   clearSignInKey()          forgets it
///   requestPushPermission()   {granted}
///   getPushToken()            {token}: Firebase's (FCM) token, or null when the app has no GoogleService-Info.plist
///   events                    pushOpened {url} (a tap; url is a path on the server) and pushReceived {title, body, url, data} (app open)
@objc(AppShellPlugin)
public class AppShellPlugin: CAPPlugin, CAPBridgedPlugin, UNUserNotificationCenterDelegate {
    public let identifier = "AppShellPlugin"
    public let jsName = "AppShell"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "getInfo", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "saveSignInKey", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "readSignInKey", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "clearSignInKey", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "requestPushPermission", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "getPushToken", returnType: CAPPluginReturnPromise),
    ]

    private static let service = "app.shell.sign-in-key"
    private static let account = "sign-in-key"

    private var apnsReady = false
    private var waitingForToken: [CAPPluginCall] = []

    override public func load() {
        UNUserNotificationCenter.current().delegate = self
        NotificationCenter.default.addObserver(self, selector: #selector(didRegister(_:)), name: .capacitorDidRegisterForRemoteNotifications, object: nil)
        NotificationCenter.default.addObserver(self, selector: #selector(didFailToRegister(_:)), name: .capacitorDidFailToRegisterForRemoteNotifications, object: nil)
    }

    /// Firebase is started by AppDelegate only when GoogleService-Info.plist is in the app; without it no Firebase call is made.
    private var pushEnabled: Bool {
        FirebaseApp.app() != nil
    }

    private var serverOrigin: URL? {
        bridge?.config.serverURL
    }

    // MARK: Info

    @objc func getInfo(_ call: CAPPluginCall) {
        let version = Bundle.main.object(forInfoDictionaryKey: "AppShellVersion") as? String
            ?? (Bundle.main.object(forInfoDictionaryKey: "CFBundleShortVersionString") as? String ?? "")
        call.resolve([
            "version": version,
            "platform": "ios",
            "biometricAvailable": biometricAvailable(),
            "pushConfigured": pushEnabled,
        ])
    }

    private func biometricAvailable() -> Bool {
        var error: NSError?
        return LAContext().canEvaluatePolicy(.deviceOwnerAuthenticationWithBiometrics, error: &error)
    }

    // MARK: The sign-in key

    @objc func saveSignInKey(_ call: CAPPluginCall) {
        guard let key = call.getString("key"), !key.isEmpty, let data = key.data(using: .utf8) else {
            call.reject("key is required")
            return
        }
        guard biometricAvailable() else {
            call.reject("biometrics are not available")
            return
        }
        // Only this phone, only with a passcode set, and only for the biometrics enrolled now: a new face or finger invalidates it.
        var accessError: Unmanaged<CFError>?
        guard let access = SecAccessControlCreateWithFlags(nil, kSecAttrAccessibleWhenPasscodeSetThisDeviceOnly, .biometryCurrentSet, &accessError) else {
            call.reject("the key could not be saved")
            return
        }
        removeKey()
        let status = SecItemAdd([
            kSecClass: kSecClassGenericPassword,
            kSecAttrService: Self.service,
            kSecAttrAccount: Self.account,
            kSecValueData: data,
            kSecAttrAccessControl: access,
        ] as CFDictionary, nil)
        if status == errSecSuccess {
            call.resolve()
        } else {
            call.reject("the key could not be saved")
        }
    }

    @objc func readSignInKey(_ call: CAPPluginCall) {
        let context = LAContext()
        context.localizedReason = Bundle.main.object(forInfoDictionaryKey: "CFBundleDisplayName") as? String ?? "Sign in"
        // The Keychain asks for Face ID or Touch ID itself and blocks until the person answers: not on the main thread.
        DispatchQueue.global(qos: .userInitiated).async {
            var result: CFTypeRef?
            let status = SecItemCopyMatching([
                kSecClass: kSecClassGenericPassword,
                kSecAttrService: Self.service,
                kSecAttrAccount: Self.account,
                kSecReturnData: true,
                kSecMatchLimit: kSecMatchLimitOne,
                kSecUseAuthenticationContext: context,
            ] as CFDictionary, &result)
            if status == errSecSuccess, let data = result as? Data, let key = String(data: data, encoding: .utf8) {
                call.resolve(["key": key])
            } else {
                // Cancelled, a wrong face, or nothing kept (a changed enrolment makes the item unreadable): "no key".
                if status == errSecItemNotFound { self.removeKey() }
                call.resolve(["key": NSNull()])
            }
        }
    }

    @objc func clearSignInKey(_ call: CAPPluginCall) {
        removeKey()
        call.resolve()
    }

    private func removeKey() {
        SecItemDelete([
            kSecClass: kSecClassGenericPassword,
            kSecAttrService: Self.service,
            kSecAttrAccount: Self.account,
        ] as CFDictionary)
    }

    // MARK: Push

    @objc func requestPushPermission(_ call: CAPPluginCall) {
        guard pushEnabled else {
            call.resolve(["granted": false])
            return
        }
        UNUserNotificationCenter.current().requestAuthorization(options: [.alert, .sound, .badge]) { granted, _ in
            if granted {
                DispatchQueue.main.async { UIApplication.shared.registerForRemoteNotifications() }
            }
            call.resolve(["granted": granted])
        }
    }

    @objc func getPushToken(_ call: CAPPluginCall) {
        guard pushEnabled else {
            call.resolve(["token": NSNull()])
            return
        }
        if apnsReady {
            resolveFirebaseToken(call)
            return
        }
        waitingForToken.append(call)
        DispatchQueue.main.async { UIApplication.shared.registerForRemoteNotifications() }
        // Firebase's token needs Apple's first, which the system hands over a moment after registering; without it in ten seconds the answer is "none".
        DispatchQueue.main.asyncAfter(deadline: .now() + 10) { [weak self] in self?.answerWaiting(token: nil) }
    }

    @objc private func didRegister(_ notification: Notification) {
        guard pushEnabled, let data = notification.object as? Data else { return }
        // The one mapping Firebase needs: Apple's device token goes to Firebase, which answers with its own.
        Messaging.messaging().apnsToken = data
        apnsReady = true
        let calls = waitingForToken
        waitingForToken = []
        for call in calls { resolveFirebaseToken(call) }
    }

    @objc private func didFailToRegister(_ notification: Notification) {
        answerWaiting(token: nil)
    }

    private func resolveFirebaseToken(_ call: CAPPluginCall) {
        Messaging.messaging().token { token, _ in
            call.resolve(["token": token as Any? ?? NSNull()])
        }
    }

    private func answerWaiting(token: String?) {
        let calls = waitingForToken
        waitingForToken = []
        for call in calls { call.resolve(["token": token as Any? ?? NSNull()]) }
    }

    // MARK: A push while the app is open, and a tap on one

    public func userNotificationCenter(_ center: UNUserNotificationCenter, willPresent notification: UNNotification, withCompletionHandler completionHandler: @escaping (UNNotificationPresentationOptions) -> Void) {
        let content = notification.request.content
        let url = ServerOrigin.path(of: content.userInfo["url"] as? String, server: serverOrigin) ?? ""
        notifyListeners("pushReceived", data: [
            "title": content.title,
            "body": content.body,
            "url": url,
            "data": Self.stringMap(content.userInfo),
        ], retainUntilConsumed: true)
        // The page decides what to show: no banner from the system while the app is open.
        completionHandler([])
    }

    public func userNotificationCenter(_ center: UNUserNotificationCenter, didReceive response: UNNotificationResponse, withCompletionHandler completionHandler: @escaping () -> Void) {
        if let path = ServerOrigin.path(of: response.notification.request.content.userInfo["url"] as? String, server: serverOrigin) {
            // Kept until the page has a listener: a tap that starts the app arrives before the page is ready.
            notifyListeners("pushOpened", data: ["url": path], retainUntilConsumed: true)
        }
        completionHandler()
    }

    private static func stringMap(_ userInfo: [AnyHashable: Any]) -> [String: String] {
        var map: [String: String] = [:]
        for (key, value) in userInfo {
            if let key = key as? String, let value = value as? String { map[key] = value }
        }
        return map
    }
}

/// What may be opened because a push said so: a path on the shell's own server, nothing else.
enum ServerOrigin {
    /// The path (with its query) a push's `url` stands for, or nil when it points anywhere but the server the shell loads.
    static func path(of raw: String?, server: URL?) -> String? {
        guard let raw, !raw.isEmpty, raw.count <= 2048 else { return nil }
        if raw.hasPrefix("/") {
            // "//host" and "/\host" are addresses on another host, not paths.
            if raw.hasPrefix("//") || raw.hasPrefix("/\\") { return nil }
            guard let url = URLComponents(string: raw) else { return nil }
            return clean(url)
        }
        guard let server, let url = URLComponents(string: raw), let scheme = url.scheme, let host = url.host else { return nil }
        guard scheme.lowercased() == server.scheme?.lowercased(), host.lowercased() == server.host?.lowercased() else { return nil }
        guard port(url.port, scheme) == port(server.port, server.scheme ?? "") else { return nil }
        return clean(url)
    }

    private static func clean(_ url: URLComponents) -> String {
        let path = url.percentEncodedPath.isEmpty ? "/" : url.percentEncodedPath
        guard let query = url.percentEncodedQuery else { return path }
        return "\(path)?\(query)"
    }

    private static func port(_ port: Int?, _ scheme: String) -> Int {
        port ?? (scheme.lowercased() == "https" ? 443 : 80)
    }
}
