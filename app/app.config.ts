import type { ConfigContext, ExpoConfig } from 'expo/config'

// O caminho /app só existe na versão web, servida junto do site. O Android nunca recebe este valor.
const baseWeb = process.env.VRAU_BASE_WEB
const projeto = process.env.EAS_PROJECT_ID
const VERDE = '#0A6B4A'

export default ({ config }: ConfigContext): ExpoConfig => ({
  ...config,
  name: 'Vrau', slug: 'vrau', version: '1.0.0', scheme: 'vrau', orientation: 'portrait', userInterfaceStyle: 'light', icon: './assets/marca/icone.png', platforms: ['android', 'web'],
  android: {
    package: 'br.com.vrau.trabalhador', versionCode: 1, allowBackup: false, softwareKeyboardLayoutMode: 'resize',
    adaptiveIcon: { foregroundImage: './assets/marca/icone-frente.png', monochromeImage: './assets/marca/icone-mono.png', backgroundColor: VERDE },
    permissions: ['android.permission.ACCESS_COARSE_LOCATION', 'android.permission.ACCESS_FINE_LOCATION', 'android.permission.CAMERA', 'android.permission.POST_NOTIFICATIONS'],
    blockedPermissions: ['RECORD_AUDIO', 'READ_EXTERNAL_STORAGE', 'WRITE_EXTERNAL_STORAGE', 'READ_MEDIA_IMAGES', 'READ_MEDIA_VIDEO', 'READ_MEDIA_AUDIO', 'READ_MEDIA_VISUAL_USER_SELECTED', 'ACCESS_BACKGROUND_LOCATION', 'FOREGROUND_SERVICE', 'FOREGROUND_SERVICE_LOCATION', 'ACTIVITY_RECOGNITION', 'SYSTEM_ALERT_WINDOW'].map((p) => `android.permission.${p}`),
    // Baixe do Firebase para ligar as notificações (docs/PUBLICAR.md)
    ...(process.env.GOOGLE_SERVICES_JSON ? { googleServicesFile: process.env.GOOGLE_SERVICES_JSON } : {}),
  },
  web: { bundler: 'metro', output: 'single', favicon: './assets/marca/favicon.png', name: 'Vrau', lang: 'pt-BR', themeColor: VERDE, backgroundColor: '#F3F5F2' },
  plugins: [
    'expo-router', 'expo-font', 'expo-image', 'expo-sharing',
    ['expo-splash-screen', { backgroundColor: VERDE, image: './assets/marca/abertura.png', imageWidth: 170 }],
    ['expo-secure-store', { configureAndroidBackup: false, faceIDPermission: false }],
    ['expo-local-authentication', { faceIDPermission: false }],
    ['expo-location', { locationWhenInUsePermission: 'O Vrau usa sua localização para mostrar vagas perto e confirmar sua chegada ao turno.', locationAlwaysPermission: false, locationAlwaysAndWhenInUsePermission: false, isAndroidBackgroundLocationEnabled: false, isAndroidForegroundServiceEnabled: false }],
    ['expo-image-picker', { cameraPermission: 'O Vrau usa a câmera para fotografar seus documentos e sua foto de perfil.', photosPermission: 'O Vrau abre a galeria quando você escolhe uma foto.', microphonePermission: false }],
    ['expo-notifications', { icon: './assets/marca/notificacao.png', color: VERDE, defaultChannel: 'padrao' }],
    ['expo-build-properties', { android: { usesCleartextTraffic: false } }],
  ],
  experiments: { typedRoutes: true, ...(baseWeb ? { baseUrl: baseWeb } : {}) },
  extra: { ...config.extra, ...(projeto ? { eas: { projectId: projeto } } : {}) },
})
