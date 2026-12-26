import React, { useEffect, useRef } from 'react';
import { Animated, BackHandler, StyleSheet } from 'react-native';

interface Props {
  visible: boolean;
  onRequestClose: () => void;
  animation?: 'fade' | 'slide';
  zIndex?: number;
  children: React.ReactNode;
}

/**
 * Single-window overlay wrapper that avoids iOS UIKit's nested <Modal>
 * presentation conflicts (e.g. PaywallGateModal appearing above ScanScreen,
 * PlantSetupScreen, or PlantDetailSheet) while supporting Android BackHandler.
 */
export function OverlayContainer({
  visible,
  onRequestClose,
  animation = 'fade',
  zIndex = 50,
  children,
}: Props) {
  const anim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (!visible) return;
    anim.setValue(0);
    Animated.timing(anim, {
      toValue: 1,
      duration: 210,
      useNativeDriver: true,
    }).start();

    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      onRequestClose();
      return true;
    });
    return () => sub.remove();
  }, [visible, onRequestClose, anim]);

  if (!visible) return null;

  const animatedStyle =
    animation === 'slide'
      ? {
          opacity: anim.interpolate({ inputRange: [0, 1], outputRange: [0.4, 1] }),
          transform: [
            {
              translateY: anim.interpolate({ inputRange: [0, 1], outputRange: [48, 0] }),
            },
          ],
        }
      : { opacity: anim };

  return (
    <Animated.View style={[styles.overlay, { zIndex, elevation: zIndex }, animatedStyle]}>
      {children}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    ...StyleSheet.absoluteFillObject,
  },
});
