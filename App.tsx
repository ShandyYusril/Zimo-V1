import React, { useEffect, useRef } from 'react';
import { Animated, AppState, Easing, StatusBar, View, useWindowDimensions } from 'react-native';
import { useFonts } from 'expo-font';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';

import { AppProvider, useApp } from './src/context';
import { muatBahasa } from './src/services/bahasa';
import { siapkanNotifikasi, sinkronkanPengingatStreak } from './src/services/pengingat';
import { bunyiSentuh, jedaMusik, lanjutMusik, mulaiMusik, siapkanKlik } from './src/services/suara';
import { W } from './src/theme';
import { AnemiaScreen, HasilGiziScreen, SalamScreen, SurveiScreen, TelurScreen } from './src/screens/survei';
import { BahasaScreen, LoginScreen, RegisterScreen, SplashScreen } from './src/screens/auth';
import { HomeScreen } from './src/screens/home';

// Transisi halaman: pudar + geser dari kanan 380ms
const Halaman = ({ children }: { children: React.ReactNode }) => {
  const { width } = useWindowDimensions();
  const anim = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.timing(anim, { toValue: 1, duration: 380, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start();
  }, [anim]);
  return (
    <Animated.View
      style={{
        flex: 1,
        opacity: anim,
        transform: [{ translateX: anim.interpolate({ inputRange: [0, 1], outputRange: [width * 0.12, 0] }) }],
      }}
    >
      {children}
    </Animated.View>
  );
};

const Isi = () => {
  const { route } = useApp();

  useEffect(() => {
    muatBahasa();
    siapkanKlik();
    siapkanNotifikasi().catch(() => {});
    mulaiMusik().catch(() => {});
  }, []);

  useEffect(() => {
    const sub = AppState.addEventListener('change', (s) => {
      if (s === 'active') {
        lanjutMusik();
        sinkronkanPengingatStreak().catch(() => {});
      } else jedaMusik();
    });
    return () => sub.remove();
  }, []);

  const halaman = () => {
    switch (route.name) {
      case 'splash':
        return <SplashScreen />;
      case 'bahasa':
        return <BahasaScreen />;
      case 'login':
        return <LoginScreen />;
      case 'register':
        return <RegisterScreen />;
      case 'salam':
        return <SalamScreen />;
      case 'survei':
        return <SurveiScreen sebelumnya={route.params} />;
      case 'anemia':
        return <AnemiaScreen {...route.params} />;
      case 'hasil':
        return <HasilGiziScreen {...route.params} />;
      case 'telur':
        return <TelurScreen />;
      default:
        return <HomeScreen />;
    }
  };

  return (
    <View
      style={{ flex: 1, backgroundColor: W.krem }}
      onStartShouldSetResponderCapture={() => {
        bunyiSentuh();
        return false;
      }}
    >
      <StatusBar barStyle="dark-content" translucent backgroundColor="transparent" />
      <Halaman key={route.key}>{halaman()}</Halaman>
    </View>
  );
};

export default function App() {
  const [fontSiap] = useFonts({
    'Poppins-Regular': require('./assets/fonts/Poppins-Regular.ttf'),
    'Poppins-Medium': require('./assets/fonts/Poppins-Medium.ttf'),
    'Poppins-SemiBold': require('./assets/fonts/Poppins-SemiBold.ttf'),
    'Poppins-Bold': require('./assets/fonts/Poppins-Bold.ttf'),
    'LilitaOne-Regular': require('./assets/fonts/LilitaOne-Regular.ttf'),
    ...((MaterialIcons as any).font ?? {}),
  });

  if (!fontSiap) return <View style={{ flex: 1, backgroundColor: W.krem }} />;

  return (
    <AppProvider>
      <Isi />
    </AppProvider>
  );
}
