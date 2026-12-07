Pod::Spec.new do |s|
  s.name           = 'DeviceSecurity'
  s.version        = '1.0.0'
  s.summary        = 'Best-effort client-side jailbreak signals for the app start gate'
  s.description    = 'Local Expo module: reports jailbreak indicators (paths, sandbox escape, injected libraries, URL schemes).'
  s.author         = ''
  s.homepage       = 'https://docs.expo.dev/modules/'
  s.platforms      = {
    :ios => '16.4'
  }
  s.source         = { git: '' }
  s.static_framework = true

  s.dependency 'ExpoModulesCore'

  # Swift/Objective-C compatibility
  s.pod_target_xcconfig = {
    'DEFINES_MODULE' => 'YES',
  }

  s.source_files = "**/*.{h,m,mm,swift,hpp,cpp}"
end
