/**
 * A deliberately small, dependency-free code editor for the Tutor screen's
 * `python_check` field (the assertion string the backend's sandbox —
 * tarbiya/sandbox/executor.py — runs under AST-allowlist + bwrap + rlimit
 * containment). It is a monospace multiline TextInput with a line-number
 * gutter, NOT a full IDE: no syntax highlighting, no bracket matching, no
 * Tab-to-indent. That's an intentional scope decision (documented in this
 * project's README) rather than an oversight — a Monaco/CodeMirror
 * embedding would need a WebView shim on native and a much heavier bundle
 * on web, for a feature whose whole payload is a one-line Python assertion.
 * If richer editing is needed later, swap this component's internals
 * without touching any of its callers (the props surface is intentionally
 * editor-agnostic: value/onChangeText/placeholder).
 *
 * Known limitation: the gutter counts `\n`-separated lines, so a very long
 * single line that soft-wraps on screen will show one gutter number for
 * what visually spans multiple rows. Fine for short assertions; would need
 * `whiteSpace: 'pre'`-style no-wrap handling to fix properly cross-platform.
 */

import { useState } from 'react';
import { Platform, StyleSheet, Text, TextInput, View, type TextInputProps } from 'react-native';

import { useTheme } from '@/hooks/use-theme';
import { Fonts, Spacing } from '@/constants/theme';

interface CodeEditorProps extends Omit<TextInputProps, 'style' | 'multiline'> {
  value: string;
  onChangeText?: (text: string) => void;
  minLines?: number;
}

export function CodeEditor({ value, onChangeText, minLines = 4, ...rest }: CodeEditorProps) {
  const theme = useTheme();
  const [contentHeight, setContentHeight] = useState(0);

  const lineCount = Math.max(value.split('\n').length, minLines);
  const lineHeight = 22;
  const minHeight = minLines * lineHeight + Spacing.three;
  const height = Math.max(minHeight, contentHeight + Spacing.two);

  return (
    <View
      style={[
        styles.container,
        { backgroundColor: theme.backgroundElement, borderColor: theme.border },
      ]}>
      <View style={[styles.gutter, { height, borderColor: theme.border }]}>
        {Array.from({ length: lineCount }, (_, i) => (
          <Text key={i} style={[styles.gutterText, { color: theme.muted, lineHeight }]}>
            {i + 1}
          </Text>
        ))}
      </View>
      <TextInput
        multiline
        autoCapitalize="none"
        autoCorrect={false}
        spellCheck={false}
        textContentType="none"
        textAlignVertical="top"
        onContentSizeChange={(e) => setContentHeight(e.nativeEvent.contentSize.height)}
        style={[
          styles.input,
          {
            color: theme.text,
            height,
            lineHeight,
            fontFamily: Fonts?.mono,
          },
        ]}
        value={value}
        onChangeText={onChangeText}
        placeholderTextColor={theme.muted}
        {...rest}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    borderWidth: 1,
    borderRadius: Spacing.two,
    overflow: 'hidden',
  },
  gutter: {
    paddingVertical: Spacing.two,
    paddingHorizontal: Spacing.one,
    borderRightWidth: 1,
    alignItems: 'flex-end',
    minWidth: 36,
  },
  gutterText: {
    fontSize: 13,
    fontVariant: ['tabular-nums'],
  },
  input: {
    flex: 1,
    fontSize: 14,
    paddingVertical: Spacing.two,
    paddingHorizontal: Spacing.two,
    ...(Platform.OS === 'web' ? ({ outlineStyle: 'none' } as object) : null),
  },
});
