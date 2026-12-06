import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.yddigital.santarush2027',
  appName: 'Santa Rush 2027',
  webDir: 'dist',
  server: {
    androidScheme: 'https'
  },
  plugins: {
    SplashScreen: {
      launchShowDuration: 1500,
      backgroundColor: '#070b1e',
      showSpinner: false
    }
  }
};

export default config;
