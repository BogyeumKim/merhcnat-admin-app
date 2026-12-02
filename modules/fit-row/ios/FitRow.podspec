Pod::Spec.new do |s|
  s.name           = 'FitRow'
  s.version        = '1.0.0'
  s.summary        = 'Row that stacks its children vertically when they do not fit horizontally'
  s.description    = 'Local Expo module: an @expo/ui SwiftUI view built on ViewThatFits (HStack, else VStack).'
  s.author         = ''
  s.homepage       = 'https://docs.expo.dev/guides/expo-ui-swift-ui/extending/'
  s.platforms      = {
    :ios => '16.4'
  }
  s.source         = { git: '' }
  s.static_framework = true

  s.dependency 'ExpoModulesCore'
  # @expo/ui 확장 뷰: UIBaseViewProps(modifiers, testID)와 ExpoUIView 등록 함수를 쓴다.
  s.dependency 'ExpoUI'

  # Swift/Objective-C compatibility
  s.pod_target_xcconfig = {
    'DEFINES_MODULE' => 'YES',
  }

  s.source_files = "**/*.{h,m,mm,swift,hpp,cpp}"
end
