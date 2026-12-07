import ExpoModulesCore
import MachO
import UIKit

/**
 * 클라이언트 탈옥 탐지(최선 노력). 결과는 발견한 신호 이름 목록이며 비어 있으면 신호 없음이다.
 * 시뮬레이터는 탈옥 개념이 없어 항상 빈 목록. 개발자 모드(iOS 16+ Developer Mode)는 보지 않는다.
 * 후킹 트윅(Shadow, xCon 등)이 파일·URL·dyld 조회 자체를 속이면 막을 수 없어 서버 무결성(App Attest)이 보완한다.
 */
public class DeviceSecurityModule: Module {
  public func definition() -> ModuleDefinition {
    Name("DeviceSecurity")

    // `canOpenURL`은 메인 스레드 API라 메인 큐에서 실행한다(전체 검사는 수 밀리초).
    AsyncFunction("getCompromiseSignalsAsync") { () -> [String] in
      #if targetEnvironment(simulator)
      return []
      #else
      var signals: [String] = []
      if Self.hasJailbreakPaths() { signals.append("jailbreak-paths") }
      if Self.canWriteOutsideSandbox() { signals.append("writable-outside-sandbox") }
      if Self.hasInjectedLibraries() { signals.append("injected-libraries") }
      if Self.canOpenJailbreakSchemes() { signals.append("jailbreak-url-schemes") }
      return signals
      #endif
    }.runOnQueue(.main)
  }

  /** 패키지 관리자 앱, 루트리스 탈옥(/var/jb) 경로, 후킹 프레임워크, 일반 iOS에 없는 바이너리. */
  private static let jailbreakPaths = [
    "/Applications/Cydia.app", "/Applications/Sileo.app", "/Applications/Zebra.app", "/Applications/Installer.app",
    "/Applications/Filza.app", "/var/jb", "/private/var/jb", "/var/binpack", "/private/preboot/jb",
    "/Library/MobileSubstrate/MobileSubstrate.dylib", "/Library/MobileSubstrate/DynamicLibraries",
    "/usr/lib/libsubstitute.dylib", "/usr/lib/substrate", "/usr/lib/TweakInject", "/usr/lib/libhooker.dylib",
    "/usr/libexec/cydia", "/usr/sbin/sshd", "/usr/bin/ssh", "/bin/bash", "/etc/apt",
    "/private/var/lib/apt", "/private/var/lib/cydia", "/private/var/stash", "/.installed_unc0ver",
    "/.bootstrapped_electra",
  ]

  /** 이미 메모리에 올라온 라이브러리 이름의 일부(소문자). */
  private static let injectedLibraryMarkers = [
    "mobilesubstrate", "substrate", "substitute", "tweakinject", "libhooker", "ellekit", "cephei",
    "rocketbootstrap", "fridagadget", "frida-agent", "cynject", "libcycript", "systemhook",
  ]

  /** Info.plist `LSApplicationQueriesSchemes`에 같은 목록을 선언한다(app.json). 선언하지 않은 스킴은 항상 false다. */
  private static let jailbreakSchemes = ["cydia", "sileo", "zbra", "filza", "undecimus", "activator"]

  private static func hasJailbreakPaths() -> Bool {
    jailbreakPaths.contains { FileManager.default.fileExists(atPath: $0) }
  }

  /** 샌드박스 밖 쓰기는 정상 기기에서 항상 실패한다. 성공하면 바로 지운다. */
  private static func canWriteOutsideSandbox() -> Bool {
    let path = "/private/\(UUID().uuidString).txt"
    do {
      try "x".write(toFile: path, atomically: false, encoding: .utf8)
      try? FileManager.default.removeItem(atPath: path)
      return true
    } catch {
      return false
    }
  }

  private static func hasInjectedLibraries() -> Bool {
    for index in 0..<_dyld_image_count() {
      guard let cName = _dyld_get_image_name(index) else { continue }
      let name = String(cString: cName).lowercased()
      if injectedLibraryMarkers.contains(where: { name.contains($0) }) { return true }
    }
    return false
  }

  private static func canOpenJailbreakSchemes() -> Bool {
    jailbreakSchemes.contains { scheme in
      guard let url = URL(string: "\(scheme)://") else { return false }
      return UIApplication.shared.canOpenURL(url)
    }
  }
}
