import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { Colors, Radii, Spacing, Typography } from '@/constants/theme';

export default function SplashScreen() {
  return (
    <View style={styles.container}>
      <View style={styles.logoBox}>
        <Ionicons name="barbell" size={38} color={Colors.primaryText} />
      </View>
      <Text style={styles.brand}>FitCore</Text>
      <Text style={styles.tagline}>Multi-Gym Management Platform</Text>
      <ActivityIndicator
        size="small"
        color={Colors.primary}
        style={styles.loader}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
    alignItems: 'center',
    justifyContent: 'center',
    padding: Spacing.xxl,
  },
  logoBox: {
    width: 76,
    height: 76,
    borderRadius: Radii.xl,
    backgroundColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.lg,
  },
  brand: {
    ...Typography.h1,
    color: Colors.text,
    letterSpacing: 0.5,
  },
  tagline: {
    ...Typography.caption,
    color: Colors.textSecondary,
    marginTop: Spacing.xs,
  },
  loader: {
    marginTop: Spacing.xxl,
  },
});
