Pod::Spec.new do |s|
  s.name           = 'CubbiGlassDock'
  s.version        = '1.0.0'
  s.summary        = 'Barra de busca e abas em vidro do Cubbi'
  s.description    = 'Barra de busca e abas em vidro do Cubbi, com Liquid Glass no iOS 26'
  s.author         = ''
  s.homepage       = 'https://github.com/vitorGabr/cubbi-app'
  s.platforms      = {
    :ios => '15.1'
  }
  s.source         = { git: '' }
  s.static_framework = true

  s.dependency 'ExpoModulesCore'

  s.pod_target_xcconfig = {
    'DEFINES_MODULE' => 'YES'
  }

  s.source_files = "**/*.{h,m,mm,swift}"
end
