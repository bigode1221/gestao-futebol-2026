import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.gestaofutebol.manager',
  appName: 'Gestão de Futebol',
  webDir: 'dist',
  android: {
    backgroundColor: '#090D16',
    allowMixedContent: true,
  },
};

export default config;
