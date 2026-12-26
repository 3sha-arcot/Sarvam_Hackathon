// Pakku on the Mac: the pet page of Kal Pakka in a clear window that floats over everything.
// The page (src/components/pet) does the thinking. This file only moves the window, listens for keys, and lets clicks through.
import AppKit
import Carbon.HIToolbox
import ServiceManagement
import WebKit

let site = URL(string: ProcessInfo.processInfo.environment["KAL_PAKKA_SITE"]
    ?? Bundle.main.object(forInfoDictionaryKey: "KalPakkaSite") as? String ?? "https://kal-pakka.vercel.app")!

/// The first click counts, even while you're working in another app.
final class PetView: WKWebView {
    override func acceptsFirstMouse(for event: NSEvent?) -> Bool { true }
}
/// Takes typing without bringing the app to the front, and may hang partly off the screen.
final class PetWindow: NSPanel {
    override var canBecomeKey: Bool { true }
    override func constrainFrameRect(_ frame: NSRect, to screen: NSScreen?) -> NSRect { frame }
}

@MainActor
final class Pakku: NSObject, NSApplicationDelegate, NSWindowDelegate, WKScriptMessageHandler, WKNavigationDelegate, WKUIDelegate {
    private let size = NSSize(width: 400, height: 760)
    private let store = UserDefaults.standard
    private var window: PetWindow!
    private var web: PetView!
    private var board: NSWindow?
    private var bar: NSStatusItem!
    private var barStatus = NSMenuItem(title: "", action: nil, keyEquivalent: "")
    private var showItem: NSMenuItem!

    /// Where the pet belongs. The window may step aside for a moment so that a box fits on the screen.
    private var home = NSPoint.zero
    private var solid: [NSRect] = []
    private var petHeight: CGFloat = 141
    private var held = false
    private var hidden = false
    private var pinned = false
    private var mover: Timer?
    private var waker: Timer?
    private var retry: Timer?
    private var lastLook = 0.0
    /// The app you were in before this one.
    private var before: NSRunningApplication?

    // MARK: Start

    func applicationDidFinishLaunching(_ note: Notification) {
        NSApp.mainMenu = editMenu()
        makeWindow()
        makeBar()
        listenForKeys()
        load()
        before = NSWorkspace.shared.frontmostApplication
        NSWorkspace.shared.notificationCenter.addObserver(forName: NSWorkspace.didActivateApplicationNotification, object: nil, queue: .main) { [weak self] note in
            guard let app = note.userInfo?[NSWorkspace.applicationUserInfoKey] as? NSRunningApplication, app != .current else { return }
            MainActor.assumeIsolated { self?.before = app }
        }
        NSEvent.addGlobalMonitorForEvents(matching: [.mouseMoved, .leftMouseDragged]) { [weak self] _ in MainActor.assumeIsolated { self?.mouseMoved() } }
        NSEvent.addLocalMonitorForEvents(matching: [.mouseMoved, .leftMouseDragged]) { [weak self] event in MainActor.assumeIsolated { self?.mouseMoved() }; return event }
        NotificationCenter.default.addObserver(forName: NSApplication.didChangeScreenParametersNotification, object: nil, queue: .main) { [weak self] _ in
            MainActor.assumeIsolated { self?.settle() }
        }
    }

    private func settings() -> WKWebViewConfiguration {
        let config = WKWebViewConfiguration()
        config.mediaTypesRequiringUserActionForPlayback = [] // so a reminder can ring
        return config
    }

    private func makeWindow() {
        let config = settings()
        config.userContentController.add(self, name: "pakku")
        web = PetView(frame: NSRect(origin: .zero, size: size), configuration: config)
        web.setValue(false, forKey: "drawsBackground")
        web.underPageBackgroundColor = .clear
        web.navigationDelegate = self
        web.uiDelegate = self

        window = PetWindow(contentRect: NSRect(origin: .zero, size: size), styleMask: [.borderless, .nonactivatingPanel], backing: .buffered, defer: false)
        window.contentView = web
        window.isOpaque = false
        window.backgroundColor = .clear
        window.hasShadow = false
        window.level = .floating
        window.hidesOnDeactivate = false
        window.isMovable = false
        window.animationBehavior = .none
        window.acceptsMouseMovedEvents = true
        window.collectionBehavior = [.canJoinAllSpaces, .fullScreenAuxiliary, .stationary, .ignoresCycle]
        window.ignoresMouseEvents = true

        let room = NSScreen.main?.visibleFrame ?? NSRect(x: 0, y: 0, width: 1200, height: 800)
        home = NSPoint(x: room.maxX - size.width / 2 - 110, y: room.minY)
        if store.object(forKey: "x") != nil { home = NSPoint(x: store.double(forKey: "x"), y: store.double(forKey: "y")) }
        pinned = store.bool(forKey: "pinned")
        settle()
        window.orderFrontRegardless()
    }

    private func load() {
        retry?.invalidate()
        web.load(URLRequest(url: site.appending(path: "pet/desk"), cachePolicy: .reloadRevalidatingCacheData, timeoutInterval: 20))
    }
    private func failed() {
        barStatus.title = "Can’t reach \(site.host() ?? "the site"). Trying again…"
        barStatus.isHidden = false
        bar.button?.title = ""
        retry?.invalidate()
        retry = .scheduledTimer(withTimeInterval: 15, repeats: false) { [weak self] _ in MainActor.assumeIsolated { self?.load() } }
    }

    // MARK: Where it is

    /// The screen that the pet is on.
    private var room: NSRect {
        let feet = NSPoint(x: home.x + size.width / 2, y: home.y + 20)
        let screen = NSScreen.screens.first { $0.frame.contains(feet) } ?? window.screen ?? NSScreen.main
        return screen?.visibleFrame ?? NSRect(x: 0, y: 0, width: 1200, height: 800)
    }
    /// Keeps the whole pet on the screen, standing on its floor or hanging above it.
    private func settle() {
        let room = room, half = petHeight / 2
        home.x = min(max(home.x, room.minX + half - size.width / 2), room.maxX - half - size.width / 2)
        home.y = pinned ? min(max(home.y, room.minY), room.maxY - petHeight) : room.minY
        home = NSPoint(x: home.x.rounded(), y: home.y.rounded()) // where macOS puts a window
        store.set(home.x, forKey: "x"); store.set(home.y, forKey: "y"); store.set(pinned, forKey: "pinned")
        place(animated: false)
    }
    /// Moves the window a little if a box above the pet would leave the screen, and back again afterwards.
    private func place(animated: Bool) {
        var to = home
        if let all = solid.first.map({ solid.dropFirst().reduce($0) { $0.union($1) } }), solid.count > 1 {
            let room = room.insetBy(dx: 6, dy: 6)
            let box = NSRect(x: home.x + all.minX, y: home.y + size.height - all.maxY, width: all.width, height: all.height)
            if box.maxX > room.maxX { to.x -= box.maxX - room.maxX } else if box.minX < room.minX { to.x += room.minX - box.minX }
            if box.maxY > room.maxY { to.y -= box.maxY - room.maxY }
        }
        guard window.frame.origin != to else { return }
        guard animated else { window.setFrameOrigin(to); return }
        NSAnimationContext.runAnimationGroup { context in
            context.duration = 0.18
            window.animator().setFrame(NSRect(origin: to, size: size), display: true)
        }
    }

    private func every(_ step: @escaping (Double) -> Bool) {
        mover?.invalidate()
        var last = CACurrentMediaTime()
        let timer = Timer(timeInterval: 1 / 120, repeats: true) { timer in
            MainActor.assumeIsolated {
                let now = CACurrentMediaTime()
                let more = step(min(now - last, 0.05))
                last = now
                if !more { timer.invalidate() }
            }
        }
        RunLoop.main.add(timer, forMode: .common)
        mover = timer
    }
    private func grab() {
        held = true
        home = window.frame.origin
        every { [weak self] dt in
            guard let self, self.held else { return false }
            guard NSEvent.pressedMouseButtons & 1 == 1 else { self.drop(); return false }
            let mouse = NSEvent.mouseLocation, pull = 1 - pow(0.0000001, dt * 2.2)
            self.home.x += (mouse.x - self.size.width / 2 - self.home.x) * pull
            self.home.y += (mouse.y - self.petHeight * 0.95 - self.home.y) * pull
            self.window.setFrameOrigin(self.home)
            return true
        }
    }
    /// High up it stays on its nail. Near the floor it falls the rest of the way.
    private func drop() {
        guard held else { return }
        held = false
        pinned = home.y - room.minY > 90
        if pinned { settle(); send(["do": "pinned"]); return }
        var speed = 0.0
        every { [weak self] dt in
            guard let self, !self.held else { return false }
            speed += 3200 * dt
            self.home.y -= speed * dt
            if self.home.y <= self.room.minY { self.settle(); self.send(["do": "standing"]); return false }
            self.window.setFrameOrigin(self.home)
            return true
        }
    }
    private func walk(by far: Double, seconds: Double) {
        let room = room, start = home.x, half = petHeight / 2
        let low = room.minX + half - size.width / 2, high = room.maxX - half - size.width / 2
        let to = (low...max(low, high)).contains(start + far) ? start + far : start - far
        var gone = 0.0
        every { [weak self] dt in
            guard let self, !self.held, !self.pinned else { return false }
            gone += dt
            self.home.x = min(max(start + (to - start) * min(gone / max(seconds, 0.1), 1), low), max(low, high))
            self.place(animated: false)
            if gone >= seconds { self.settle(); return false }
            return true
        }
    }

    /// Clicks land on the pet and its boxes. Everywhere else in the clear window they go to whatever is behind it.
    private func mouseMoved() {
        guard !hidden else { return }
        let mouse = NSEvent.mouseLocation, frame = window.frame
        let at = NSPoint(x: mouse.x - frame.minX, y: frame.maxY - mouse.y)
        let through = !held && !solid.contains { $0.insetBy(dx: -3, dy: -3).contains(at) }
        if window.ignoresMouseEvents != through { window.ignoresMouseEvents = through }
        let now = CACurrentMediaTime()
        if now - lastLook > 0.07 {
            lastLook = now
            send(["do": "look", "x": at.x - size.width / 2, "y": at.y - (size.height - petHeight * 0.44)])
        }
    }

    // MARK: Talking to the page

    private func send(_ message: [String: Any]) {
        guard let data = try? JSONSerialization.data(withJSONObject: message), let json = String(data: data, encoding: .utf8) else { return }
        web.evaluateJavaScript("window.dispatchEvent(new CustomEvent('pakku',{detail:\(json)}))")
    }

    func userContentController(_ controller: WKUserContentController, didReceive message: WKScriptMessage) {
        guard message.frameInfo.isMainFrame, message.frameInfo.securityOrigin.host == site.host(),
              let body = message.body as? [String: Any], let what = body["do"] as? String else { return }
        switch what {
        case "solid":
            solid = (body["rects"] as? [[Double]] ?? []).filter { $0.count == 4 }.map { NSRect(x: $0[0], y: $0[1], width: $0[2], height: $0[3]) }
            if !held && mover?.isValid != true { place(animated: true) }
        case "grab":
            petHeight = body["height"] as? Double ?? petHeight
            grab()
        case "drop": drop()
        case "walk": if !held && !pinned { walk(by: body["by"] as? Double ?? 0, seconds: body["seconds"] as? Double ?? 1) }
        case "focus": window.makeKeyAndOrderFront(nil); window.makeFirstResponder(web)
        case "blur": giveBack()
        case "show": show()
        case "hide": hide()
        case "open": openBoard(body["path"] as? String ?? "/board")
        case "label": bar.button?.title = " " + (body["text"] as? String ?? "")
        case "next":
            waker?.invalidate()
            guard let at = body["at"] as? Double else { return }
            let timer = Timer(fire: Date(timeIntervalSince1970: at / 1000 + 0.2), interval: 0, repeats: false) { [weak self] _ in
                MainActor.assumeIsolated { self?.show(); self?.send(["do": "tick"]) }
            }
            RunLoop.main.add(timer, forMode: .common)
            waker = timer
        default: break
        }
    }

    /// Typing goes back to the app you were in.
    private func giveBack() {
        guard window.isKeyWindow else { return }
        window.orderOut(nil)
        if !hidden { window.orderFrontRegardless() }
        if NSApp.isActive, board == nil, let before, !before.isTerminated {
            NSApp.yieldActivation(to: before)
            before.activate()
        }
    }

    private func show() {
        hidden = false
        showItem.title = "Hide"
        window.orderFrontRegardless()
    }
    private func hide() {
        hidden = true
        showItem.title = "Show"
        window.orderOut(nil)
    }

    // MARK: Menu bar and keys

    private let keys: [(name: String, key: Int, letter: String, what: String)] = [
        ("Talk to it, add something", kVK_ANSI_K, "k", "add"), ("The most urgent one is done", kVK_ANSI_D, "d", "done"),
        ("10 more minutes", kVK_ANSI_S, "s", "snooze"), ("Tickle it", kVK_ANSI_P, "p", "play"),
        ("Put it to bed, or wake it", kVK_ANSI_Z, "z", "sleep"), ("Hide", kVK_ANSI_H, "h", "hide"),
    ]

    private func makeBar() {
        bar = NSStatusBar.system.statusItem(withLength: NSStatusItem.variableLength)
        bar.button?.image = NSImage(systemSymbolName: "calendar", accessibilityDescription: "Pakku")
        bar.button?.imagePosition = .imageLeading
        let menu = NSMenu()
        menu.autoenablesItems = false
        barStatus.isEnabled = false
        barStatus.isHidden = true
        menu.addItem(barStatus)
        for (n, key) in keys.enumerated() {
            let item = NSMenuItem(title: key.name, action: #selector(pick), keyEquivalent: key.letter)
            item.keyEquivalentModifierMask = [.control, .option, .command]
            item.target = self
            item.tag = n
            menu.addItem(item)
            if key.what == "hide" { showItem = item }
        }
        menu.addItem(.separator())
        menu.addItem(item("Open the board", #selector(pickBoard)))
        menu.addItem(item("Put it back in the corner", #selector(comeBack)))
        let login = item("Open when I log in", #selector(pickLogin))
        login.state = SMAppService.mainApp.status == .enabled ? .on : .off
        menu.addItem(login)
        menu.addItem(.separator())
        menu.addItem(item("Quit Pakku", #selector(quit)))
        bar.menu = menu
    }
    private func item(_ title: String, _ action: Selector) -> NSMenuItem {
        let item = NSMenuItem(title: title, action: action, keyEquivalent: "")
        item.target = self
        return item
    }
    @objc private func pick(_ item: NSMenuItem) { press(item.tag) }
    @objc private func pickBoard() { openBoard("/board") }
    @objc private func comeBack() {
        let main = NSScreen.main?.visibleFrame ?? room
        pinned = false
        home = NSPoint(x: main.maxX - size.width / 2 - 110, y: main.minY)
        settle(); show(); send(["do": "standing"])
    }
    @objc private func pickLogin(_ item: NSMenuItem) {
        do {
            if item.state == .on { try SMAppService.mainApp.unregister() } else { try SMAppService.mainApp.register() }
            item.state = SMAppService.mainApp.status == .enabled ? .on : .off
        } catch { NSAlert(error: error).runModal() }
    }
    @objc private func quit() { NSApp.terminate(nil) }

    fileprivate func press(_ n: Int) {
        guard keys.indices.contains(n) else { return }
        let what = keys[n].what
        if what == "hide" { if hidden { show() } else { hide() }; return }
        show()
        send(["do": what])
    }

    /// Control, Option and Command together: macOS uses none of these six. No permission is needed for them.
    private func listenForKeys() {
        var kind = EventTypeSpec(eventClass: OSType(kEventClassKeyboard), eventKind: UInt32(kEventHotKeyPressed))
        InstallEventHandler(GetApplicationEventTarget(), { _, event, me in
            var id = EventHotKeyID()
            GetEventParameter(event, EventParamName(kEventParamDirectObject), EventParamType(typeEventHotKeyID), nil, MemoryLayout<EventHotKeyID>.size, nil, &id)
            let pet = Unmanaged<Pakku>.fromOpaque(me!).takeUnretainedValue(), n = Int(id.id)
            MainActor.assumeIsolated { pet.press(n) }
            return noErr
        }, 1, &kind, Unmanaged.passUnretained(self).toOpaque(), nil)
        for (n, key) in keys.enumerated() {
            var ref: EventHotKeyRef?
            let got = RegisterEventHotKey(UInt32(key.key), UInt32(controlKey | optionKey | cmdKey), EventHotKeyID(signature: OSType(0x504B4B55), id: UInt32(n)), GetApplicationEventTarget(), 0, &ref)
            if got != noErr { // macOS refused it, so don't promise it in the menu
                bar.menu?.items.first { $0.tag == n && $0.action == #selector(pick) }?.keyEquivalent = ""
            }
        }
    }

    /// Copy and paste need a menu, even when it's never shown.
    private func editMenu() -> NSMenu {
        let main = NSMenu(), holder = NSMenuItem(), edit = NSMenu(title: "Edit")
        edit.addItem(withTitle: "Undo", action: Selector(("undo:")), keyEquivalent: "z")
        edit.addItem(withTitle: "Cut", action: #selector(NSText.cut(_:)), keyEquivalent: "x")
        edit.addItem(withTitle: "Copy", action: #selector(NSText.copy(_:)), keyEquivalent: "c")
        edit.addItem(withTitle: "Paste", action: #selector(NSText.paste(_:)), keyEquivalent: "v")
        edit.addItem(withTitle: "Select All", action: #selector(NSText.selectAll(_:)), keyEquivalent: "a")
        edit.addItem(withTitle: "Close Window", action: #selector(NSWindow.performClose(_:)), keyEquivalent: "w")
        holder.submenu = edit
        main.addItem(holder)
        return main
    }

    // MARK: The board, in a normal window. It shares the pet's board

    private func openBoard(_ path: String) {
        guard path.hasPrefix("/"), !path.hasPrefix("//"), let url = URL(string: path, relativeTo: site) else { return }
        if board == nil {
            let view = WKWebView(frame: .zero, configuration: settings())
            view.navigationDelegate = self
            view.uiDelegate = self
            let frame = NSWindow(contentRect: NSRect(x: 0, y: 0, width: 1180, height: 800), styleMask: [.titled, .closable, .miniaturizable, .resizable], backing: .buffered, defer: false)
            frame.title = "Kal Pakka"
            frame.contentView = view
            frame.isReleasedWhenClosed = false
            frame.delegate = self
            frame.center()
            board = frame
        }
        (board?.contentView as? WKWebView)?.load(URLRequest(url: url))
        NSApp.activate()
        board?.makeKeyAndOrderFront(nil)
    }
    func windowWillClose(_ note: Notification) {
        board = nil
        web.evaluateJavaScript("window.dispatchEvent(new Event('focus'))") // read the board again
    }

    // MARK: WebKit

    private func ours(_ url: URL?) -> Bool { url?.host() == site.host() && url?.port == site.port }

    func webView(_ view: WKWebView, decidePolicyFor action: WKNavigationAction) async -> WKNavigationActionPolicy {
        guard let url = action.request.url, action.targetFrame?.isMainFrame != false else { return .allow }
        if ours(url) || url.scheme == "about" { return .allow }
        if url.scheme == "https" { NSWorkspace.shared.open(url) }
        return .cancel
    }
    func webView(_ view: WKWebView, decidePolicyFor response: WKNavigationResponse) async -> WKNavigationResponsePolicy {
        guard view === web, let code = (response.response as? HTTPURLResponse)?.statusCode, code >= 400 else { return .allow }
        failed()
        return .cancel
    }
    func webView(_ view: WKWebView, didFinish navigation: WKNavigation!) {
        guard view === web else { return }
        barStatus.isHidden = true
        // the page starts listening a moment after it has loaded
        DispatchQueue.main.asyncAfter(deadline: .now() + 0.8) { [weak self] in if let self { self.send(["do": self.pinned ? "pinned" : "standing"]) } }
    }
    func webView(_ view: WKWebView, didFailProvisionalNavigation navigation: WKNavigation!, withError error: Error) {
        if view === web && (error as NSError).code != NSURLErrorCancelled { failed() }
    }
    func webViewWebContentProcessDidTerminate(_ view: WKWebView) { view.reload() }
    func webView(_ view: WKWebView, createWebViewWith config: WKWebViewConfiguration, for action: WKNavigationAction, windowFeatures: WKWindowFeatures) -> WKWebView? {
        if let url = action.request.url, url.scheme == "https" || ours(url) { NSWorkspace.shared.open(url) }
        return nil
    }
    func webView(_ view: WKWebView, decideMediaCapturePermissionsFor origin: WKSecurityOrigin, initiatedBy frame: WKFrameInfo, type: WKMediaCaptureType) async -> WKPermissionDecision {
        type == .microphone && origin.host == site.host() ? .grant : .deny // macOS still asks you the first time
    }
    func webView(_ view: WKWebView, runOpenPanelWith parameters: WKOpenPanelParameters, initiatedByFrame frame: WKFrameInfo) async -> [URL]? {
        let panel = NSOpenPanel()
        panel.allowsMultipleSelection = parameters.allowsMultipleSelection
        NSApp.activate()
        return panel.runModal() == .OK ? panel.urls : nil
    }
}

let app = NSApplication.shared
app.setActivationPolicy(.accessory) // no Dock icon. It's in the menu bar
let pakku = MainActor.assumeIsolated { Pakku() }
app.delegate = pakku
app.run()
