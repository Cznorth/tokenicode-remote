import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.cznorth.tokenicode.remote',
  appName: 'Tokenicode Remote',
  webDir: 'dist',
  android: {
    allowMixedContent: true,
  },
  server: {
    // 局域网 HTTP（tokenicode-server）需允许明文；生产包内为静态资源，API 走用户填的 http://IP:8787
    cleartext: true,
  },
};

export default config;