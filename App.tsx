import React, { useEffect } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import {
  useFonts,
  PlayfairDisplay_600SemiBold,
  PlayfairDisplay_700Bold,
} from '@expo-google-fonts/playfair-display';
import {
  PlusJakartaSans_400Regular,
  PlusJakartaSans_500Medium,
  PlusJakartaSans_600SemiBold,
  PlusJakartaSans_700Bold,
} from '@expo-google-fonts/plus-jakarta-sans';
import { COLORS } from '@/theme';
import { useAppStore } from '@/store/useAppStore';
import { configureLocalNotifications } from '@/services/notifications';
import { checkProEntitlement, initializeSubscriptions } from '@/services/subscription';
import { AppHeader } from '@/components/layout/AppHeader';
import { FloatingTabBar } from '@/components/layout/FloatingTabBar';
import { ShelfScreen } from '@/screens/ShelfScreen';
import { CareScreen } from '@/screens/CareScreen';
import { GuideScreen } from '@/screens/GuideScreen';
import { ProScreen } from '@/screens/ProScreen';
import { ScanScreen } from '@/screens/ScanScreen';
import { CatalogScreen } from '@/screens/CatalogScreen';
import { PlantSetupScreen } from '@/screens/PlantSetupScreen';
import { PlantDetailSheet } from '@/components/shelf/PlantDetailSheet';
import { AddActionSheet } from '@/components/modals/AddActionSheet';
import { LanguageSheet } from '@/components/modals/LanguageSheet';
import { PaywallGateModal } from '@/components/modals/PaywallGateModal';
import { CheckoutSheet } from '@/components/modals/CheckoutSheet';
import { ToastBanner } from '@/components/modals/ToastBanner';

function AppContent() {
  const activeTab = useAppStore((s) => s.activeTab);
  const setDevPro = useAppStore((s) => s.setDevPro);

  useEffect(() => {
    configureLocalNotifications();
    initializeSubscriptions().then(async () => {
      const livePro = await checkProEntitlement();
      if (livePro) setDevPro(true);
    });
  }, [setDevPro]);

  return (
    <View style={styles.root}>
      <SafeAreaView style={styles.root} edges={['top']}>
        <StatusBar style="dark" />
        <AppHeader />

        <View style={styles.screenArea}>
          {activeTab === 'shelf' && <ShelfScreen />}
          {activeTab === 'care' && <CareScreen />}
          {activeTab === 'guide' && <GuideScreen />}
          {activeTab === 'pro' && <ProScreen />}
        </View>

        <FloatingTabBar />
      </SafeAreaView>

      {/* Single-window overlay stack (avoids iOS UIKit nested Modal conflicts) */}
      <PlantDetailSheet />
      <AddActionSheet />
      <ScanScreen />
      <CatalogScreen />
      <PlantSetupScreen />
      <LanguageSheet />
      <CheckoutSheet />
      <PaywallGateModal />
      <ToastBanner />
    </View>
  );
}

export default function App() {
  const [fontsLoaded] = useFonts({
    PlayfairDisplay_600SemiBold,
    PlayfairDisplay_700Bold,
    PlusJakartaSans_400Regular,
    PlusJakartaSans_500Medium,
    PlusJakartaSans_600SemiBold,
    PlusJakartaSans_700Bold,
  });

  if (!fontsLoaded) {
    return (
      <View style={styles.loading}>
        <ActivityIndicator color={COLORS.primary} size="large" />
      </View>
    );
  }

  return (
    <SafeAreaProvider>
      <AppContent />
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: COLORS.bg,
  },
  screenArea: {
    flex: 1,
  },
  loading: {
    flex: 1,
    backgroundColor: COLORS.bg,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
