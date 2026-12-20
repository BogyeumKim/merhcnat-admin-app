package expo.modules.devicesecurity

import android.content.pm.PackageManager
import android.os.Build
import android.provider.Settings
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import java.io.File

/**
 * 클라이언트 루팅 탐지(최선 노력). 결과는 발견한 신호 이름 목록이며 비어 있으면 신호 없음이다.
 * USB·무선 디버깅은 루팅 신호와 따로 `isUsbDebuggingEnabled()`로 알려 준다(릴리스만 막는 판단은 JS `device-security.ts`).
 * 개발자 옵션(`DEVELOPMENT_SETTINGS_ENABLED`)은 의도적으로 보지 않는다(2026-12-20 결정: 개발자 옵션 허용, USB 디버깅 차단).
 * 숨김(Magisk DenyList·Zygisk·Shamiko, 패키지 이름 무작위화)은 앱 프로세스에서 막을 수 없어 서버 무결성(Play Integrity)이 보완한다.
 * 프로세스 실행(`which su`, `getprop`)은 하지 않는다: 느리고 일부 기기에서 멈출 수 있다. 파일 존재·패키지 조회·/proc 읽기만 한다.
 */
class DeviceSecurityModule : Module() {
  override fun definition() = ModuleDefinition {
    Name("DeviceSecurity")

    AsyncFunction("getCompromiseSignalsAsync") {
      val signals = mutableListOf<String>()
      if (hasSuBinary()) signals.add("su-binary")
      if (hasRootArtifacts()) signals.add("root-artifacts")
      if (hasRootManagerApp()) signals.add("root-manager-app")
      if (Build.TAGS?.contains("test-keys") == true) signals.add("test-keys")
      if (hasRootMounts()) signals.add("root-mounts")
      if (hasWritableSystem()) signals.add("writable-system")
      signals
    }

    // 설정 값 두 개만 읽는다(권한 불필요). 포그라운드 복귀마다 부르므로 동기 함수.
    Function("isUsbDebuggingEnabled") {
      val resolver = appContext.reactContext?.contentResolver ?: return@Function false
      Settings.Global.getInt(resolver, Settings.Global.ADB_ENABLED, 0) == 1 ||
        Settings.Global.getInt(resolver, ADB_WIFI_ENABLED, 0) == 1
    }
  }

  private fun exists(path: String): Boolean =
    try {
      File(path).exists()
    } catch (_: SecurityException) {
      false
    }

  /** 알려진 su 위치와 PATH의 모든 디렉터리. */
  private fun hasSuBinary(): Boolean {
    val pathDirs = System.getenv("PATH")?.split(':')?.filter { it.isNotBlank() }.orEmpty()
    return (SU_DIRS + pathDirs).toSet().any { exists("$it/su") }
  }

  /** Magisk·KernelSU·APatch·SuperSU가 남기는 파일. 대부분 /data/adb 아래라 일반 앱에는 보이지 않지만 오래된 구성·설정 실수는 잡는다. */
  private fun hasRootArtifacts(): Boolean = ROOT_ARTIFACT_PATHS.any { exists(it) }

  /**
   * 루팅 관리 앱. Android 11+ 패키지 가시성 때문에 모듈 매니페스트의 `<queries>`에 같은 목록을 선언한다(빌드 시 앱 매니페스트에 병합).
   * Magisk "앱 숨기기"는 무작위 이름의 스텁으로 다시 설치하므로 여기서는 잡히지 않는다.
   */
  private fun hasRootManagerApp(): Boolean {
    val pm = appContext.reactContext?.packageManager ?: return false
    return ROOT_MANAGER_PACKAGES.any { name ->
      try {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
          pm.getPackageInfo(name, PackageManager.PackageInfoFlags.of(0))
        } else {
          @Suppress("DEPRECATION")
          pm.getPackageInfo(name, 0)
        }
        true
      } catch (_: PackageManager.NameNotFoundException) {
        false
      }
    }
  }

  /** 이 프로세스에 보이는 마운트에 Magisk·KernelSU 흔적(DenyList 대상이면 언마운트되어 보이지 않는다). */
  private fun hasRootMounts(): Boolean =
    readLines("/proc/self/mounts").any { line ->
      val lower = line.lowercase()
      lower.substringBefore(' ') in MOUNT_SOURCES || MOUNT_MARKERS.any { lower.contains(it) }
    }

  /**
   * 시스템 파티션(디스크 파일 시스템)이 읽기·쓰기로 마운트됨(정상 기기는 항상 읽기 전용).
   * Android 9 이하 일부 기기는 `/`가 램 디스크(`rootfs`)라 원래 쓰기 가능하므로 파일 시스템 종류로 거른다.
   */
  private fun hasWritableSystem(): Boolean =
    readLines("/proc/self/mounts").any { line ->
      val fields = line.split(' ')
      if (fields.size < 4) return@any false
      fields[1] in SYSTEM_MOUNT_POINTS && fields[2] in DISK_FILE_SYSTEMS && "rw" in fields[3].split(',')
    }

  private fun readLines(path: String): List<String> =
    try {
      File(path).readLines()
    } catch (_: Exception) {
      emptyList()
    }

  private companion object {
    /** 무선 디버깅(Android 11+). AOSP `Settings.Global.ADB_WIFI_ENABLED`는 @hide라 키 문자열을 직접 쓴다. 이전 버전에는 값이 없어 0. */
    const val ADB_WIFI_ENABLED = "adb_wifi_enabled"

    val SU_DIRS = listOf(
      "/system/bin", "/system/xbin", "/system/sbin", "/sbin", "/vendor/bin", "/vendor/xbin", "/odm/bin", "/product/bin",
      "/system/bin/failsafe", "/system/bin/.ext", "/system_ext/bin", "/system/sd/xbin", "/su/bin", "/data/local", "/data/local/bin", "/data/local/xbin",
      "/cache", "/data", "/dev", "/debug_ramdisk",
    )

    val ROOT_ARTIFACT_PATHS = listOf(
      "/sbin/.magisk", "/sbin/.core", "/debug_ramdisk/.magisk", "/dev/.magisk.unblock", "/cache/.disable_magisk",
      "/data/adb/magisk", "/data/adb/magisk.db", "/data/adb/modules", "/data/adb/ksu", "/data/adb/ksud", "/data/adb/ap",
      "/system/app/Superuser.apk", "/system/app/SuperSU.apk", "/system/etc/init.d/99SuperSUDaemon", "/system/xbin/daemonsu",
    )

    val ROOT_MANAGER_PACKAGES = listOf(
      "com.topjohnwu.magisk", "io.github.vvb2060.magisk", "io.github.huskydg.magisk", "me.weishu.kernelsu",
      "me.bmax.apatch", "eu.chainfire.supersu", "com.noshufou.android.su", "com.noshufou.android.su.elite",
      "com.koushikdutta.superuser", "com.thirdparty.superuser", "com.yellowes.su", "com.kingroot.kinguser",
      "com.kingo.root", "com.smedialink.oneclickroot", "com.zhiqupk.root.global", "com.alephzain.framaroot",
    )

    /** 마운트 원본 이름(첫 필드)이 정확히 이 값인 경우. */
    val MOUNT_SOURCES = setOf("magisk", "ksu", "kernelsu", "apatch")

    /** 줄 어디에든 있으면 루팅 흔적. */
    val MOUNT_MARKERS = listOf("magisk", "/data/adb/", "kernelsu")

    val DISK_FILE_SYSTEMS = setOf("ext4", "erofs", "f2fs", "squashfs", "ext3", "ext2")

    val SYSTEM_MOUNT_POINTS = setOf("/", "/system", "/system_root", "/vendor", "/product")
  }
}
