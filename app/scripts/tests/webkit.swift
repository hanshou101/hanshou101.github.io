// Safari 内核实测：swift webkit.swift 地址 输出目录 宽 高。用系统自带 WebKit，屏幕外运行，只读不写。
import AppKit
import WebKit
let a = CommandLine.arguments, out = a[2], W = Double(a[3])!, H = Double(a[4])!
final class Probe: NSObject, WKNavigationDelegate, WKScriptMessageHandler {
  var web: WKWebView!, win: NSWindow!, errs: [String] = []
  let stops: [(String, String, Double)] = [("top", "scrollTo(0,0)", 2.2), ("works", "document.getElementById('works').scrollIntoView()", 0.9), ("tables", "document.querySelector('.prints').scrollIntoView()", 0.9), ("years0", "document.querySelector('.years-pin').scrollIntoView()", 3.2), ("years1", "(()=>{const p=document.querySelector('.years-pin');scrollTo(0,p.getBoundingClientRect().top+scrollY+p.offsetHeight-innerHeight)})()", 1.0), ("study", "document.querySelector('.shelf').scrollIntoView()", 0.9), ("night", "document.querySelector('.night-stage').scrollIntoView()", 3.4), ("rope", "document.getElementById('rope').scrollIntoView()", 0.9), ("summit", "document.querySelector('.top-two').scrollIntoView()", 1.4), ("foot", "scrollTo(0,1e7)", 1.2), ("read", "location.hash='#read/protective-belt'", 1.6)]
  func start() {
    let c = WKWebViewConfiguration()
    c.userContentController.add(self, name: "log")
    c.userContentController.addUserScript(WKUserScript(source: "addEventListener('error',e=>webkit.messageHandlers.log.postMessage('错误 '+(e.message||e.target?.src||'')),true);addEventListener('unhandledrejection',e=>webkit.messageHandlers.log.postMessage('未处理 '+e.reason));const E=console.error;console.error=(...x)=>{webkit.messageHandlers.log.postMessage('console '+x.join(' '));E(...x)}", injectionTime: .atDocumentStart, forMainFrameOnly: true))
    web = WKWebView(frame: NSRect(x: 0, y: 0, width: W, height: H), configuration: c)
    web.navigationDelegate = self
    let s = Selector(("_setWindowOcclusionDetectionEnabled:"))
    if web.responds(to: s) { web.perform(s, with: nil) }
    win = NSWindow(contentRect: NSRect(x: -6000, y: -6000, width: W, height: H), styleMask: [.borderless], backing: .buffered, defer: false)
    win.contentView = web
    win.orderFrontRegardless()
    web.load(URLRequest(url: URL(string: a[1])!))
  }
  func userContentController(_ u: WKUserContentController, didReceive m: WKScriptMessage) { errs.append("\(m.body)".prefix(160).description) }
  func webView(_ w: WKWebView, didFinish n: WKNavigation!) { w.evaluateJavaScript("document.documentElement.style.scrollBehavior='auto'"); step(0) }
  func step(_ i: Int) {
    if i == stops.count { finish(); return }
    web.evaluateJavaScript(stops[i].1 + ";0") { _, _ in
      DispatchQueue.main.asyncAfter(deadline: .now() + self.stops[i].2) {
        self.web.takeSnapshot(with: nil) { img, _ in
          if let t = img?.tiffRepresentation, let b = NSBitmapImageRep(data: t), let p = b.representation(using: .jpeg, properties: [.compressionFactor: 0.8]) { try? p.write(to: URL(fileURLWithPath: "\(out)/wk-\(self.stops[i].0)-\(Int(W)).jpg")) }
          self.step(i + 1)
        }
      }
    }
  }
  func finish() {
    web.evaluateJavaScript("JSON.stringify({内核:navigator.userAgent.match(/Version\\/[\\d.]+|AppleWebKit\\/[\\d.]+/)[0],溢出:document.documentElement.scrollWidth-document.documentElement.clientWidth,年图画布:!!document.querySelector('.years-stage[data-live]'),夜图画布:!!document.querySelector('.nhill[data-live]'),刀宋:document.fonts.check('40px \"Chongwen Knife Song\"'),已接管:document.querySelectorAll('[data-ready]').length,阅读器:!!document.querySelector('dialog.reader[open] h1')})") { r, _ in
      print("\(Int(W))×\(Int(H))", r ?? "无结果", "| 报错", self.errs.isEmpty ? "无" : self.errs.joined(separator: " ; "))
      exit(0)
    }
  }
}
let app = NSApplication.shared
app.setActivationPolicy(.prohibited)
let p = Probe()
p.start()
DispatchQueue.main.asyncAfter(deadline: .now() + 45) { print("超时"); exit(1) }
app.run()
