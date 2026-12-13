package expo.modules.playintegrity

import com.google.android.play.core.integrity.IntegrityManagerFactory
import com.google.android.play.core.integrity.IntegrityServiceException
import com.google.android.play.core.integrity.IntegrityTokenRequest
import expo.modules.kotlin.Promise
import expo.modules.kotlin.exception.CodedException
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

/**
 * Play Integrity classic request. 서버 계약(로그인 `device.integrity`)이 서버가 준 nonce를 토큰의 `requestDetails.nonce`로
 * 확인하므로 standard request(`requestHash`, `@expo/app-integrity`)가 아니라 classic을 쓴다.
 * 실패는 Play Integrity 오류 코드(`IntegrityErrorCode`, 예: -1 API_NOT_AVAILABLE)를 담아 거부한다. 앱은 필드를 생략한다.
 */
class PlayIntegrityModule : Module() {
  override fun definition() = ModuleDefinition {
    Name("PlayIntegrity")

    AsyncFunction("requestIntegrityTokenAsync") { nonce: String, cloudProjectNumber: String?, promise: Promise ->
      val context = appContext.reactContext?.applicationContext
      if (context == null) {
        promise.reject(CodedException("ERR_PLAY_INTEGRITY_NO_CONTEXT", "React context is not available", null))
        return@AsyncFunction
      }
      val request = IntegrityTokenRequest.builder().setNonce(nonce)
      cloudProjectNumber?.toLongOrNull()?.let { request.setCloudProjectNumber(it) }
      IntegrityManagerFactory.create(context)
        .requestIntegrityToken(request.build())
        .addOnSuccessListener { promise.resolve(it.token()) }
        .addOnFailureListener { error ->
          val code = (error as? IntegrityServiceException)?.errorCode
          promise.reject(CodedException("ERR_PLAY_INTEGRITY_${code ?: "UNKNOWN"}", error.message, error))
        }
        .addOnCanceledListener { promise.reject(CodedException("ERR_PLAY_INTEGRITY_CANCELLED", "Request cancelled", null)) }
    }
  }
}
