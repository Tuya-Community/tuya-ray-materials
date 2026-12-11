import React from 'react';
import { getSystemInfoSync, Text, View } from '@ray-js/ray';
import strings from '@/i18n/strings';
import styles from './index.module.less';

interface Props {
  children: React.ReactNode;
}

function getFallbackCopy() {
  try {
    const language = getSystemInfoSync()?.language ?? '';
    return /^zh(?:[-_]|$)/i.test(language) ? strings.zh : strings.en;
  } catch {
    return strings.en;
  }
}

export default class PanelErrorBoundary extends React.Component<Props> {
  state = { hasError: false };

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  render() {
    if (!this.state.hasError) return this.props.children;

    const { errorTitle, errorText } = getFallbackCopy();
    return (
      <View className={styles.container}>
        <Text className={styles.title}>{errorTitle}</Text>
        <Text>{errorText}</Text>
      </View>
    );
  }
}
