import React, { useEffect, useRef } from 'react';
import { Animated, Pressable, StyleSheet, Text } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAppStore } from '@/store/useAppStore';
import { COLORS, FONTS, RADIUS, SHADOWS } from '@/theme';

export function ToastBanner() {
  const insets = useSafeAreaInsets();
  const toast = useAppStore((s) => s.toast);
  const dismissToast = useAppStore((s) => s.dismissToast);
  const anim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (!toast) return;
    anim.setValue(0);
    Animated.spring(anim, {
      toValue: 1,
      useNativeDriver: true,
      tension: 80,
      friction: 10,
    }).start();

    const timer = setTimeout(() => {
      Animated.timing(anim, {
        toValue: 0,
        duration: 220,
        useNativeDriver: true,
      }).start(() => dismissToast());
    }, 2800);

    return () => clearTimeout(timer);
  }, [toast, anim, dismissToast]);

  if (!toast) return null;

  return (
    <Animated.View
      pointerEvents="box-none"
      style={[
        styles.wrap,
        {
          top: Math.max(insets.top + 8, 16),
          opacity: anim,
          transform: [
            {
              translateY: anim.interpolate({
                inputRange: [0, 1],
                outputRange: [-18, 0],
              }),
            },
          ],
        },
      ]}
    >
      <Pressable
        style={[
          styles.pill,
          toast.tone === 'warning' && { backgroundColor: '#5B391E' },
        ]}
        onPress={dismissToast}
      >
        <Text style={styles.text}>
          {toast.emoji ? `${toast.emoji} ` : ''}
          {toast.message}
        </Text>
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    position: 'absolute',
    left: 20,
    right: 20,
    alignItems: 'center',
    zIndex: 999,
    elevation: 999,
  },
  pill: {
    backgroundColor: COLORS.toastBg,
    borderRadius: RADIUS.pill,
    paddingHorizontal: 18,
    paddingVertical: 11,
    ...SHADOWS.floating,
  },
  text: {
    fontFamily: FONTS.sansSemi,
    fontSize: 13,
    color: COLORS.white,
    textAlign: 'center',
  },
});
