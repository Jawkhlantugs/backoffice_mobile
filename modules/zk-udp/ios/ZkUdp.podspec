Pod::Spec.new do |s|
  s.name           = 'ZkUdp'
  s.version        = '1.0.0'
  s.summary        = 'Local network UDP socket for the attendance device'
  s.description    = s.summary
  s.license        = 'UNLICENSED'
  s.author         = 'X-Meta'
  s.homepage       = 'https://x-meta.com'
  s.platforms      = { :ios => '16.4' }
  s.swift_version  = '5.9'
  s.source         = { :git => '' }
  s.static_framework = true

  s.dependency 'ExpoModulesCore'

  s.source_files = '**/*.{h,m,swift}'
  s.pod_target_xcconfig = { 'DEFINES_MODULE' => 'YES' }
end
