import { HeaderHeightContext } from 'expo-router/react-navigation';
import { useContext, type ReactElement, type ReactNode } from 'react';
import { KeyboardAvoidingView, ScrollView, SectionList, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { colors, maxContentWidth, spacing } from '../theme/tokens';
import { AppText } from './AppText';

interface PageProps {
  /** Set to false on screens without a navigation header, so content clears the status bar. */
  hasHeader?: boolean;
}

/** Pads for the system bars, because Android draws edge to edge. */
function usePagePadding(hasHeader: boolean) {
  const insets = useSafeAreaInsets();
  return {
    paddingTop: (hasHeader ? 0 : insets.top) + spacing.lg,
    paddingBottom: insets.bottom + spacing.xl,
    paddingLeft: insets.left + spacing.lg,
    paddingRight: insets.right + spacing.lg,
  };
}

/** Makes room for the keyboard, which would otherwise cover the lower part of the page. */
function KeyboardSpace({ children, hasHeader }: { children: ReactNode; hasHeader: boolean }) {
  const headerHeight = useContext(HeaderHeightContext) ?? 0;
  return (
    <KeyboardAvoidingView
      behavior="padding"
      keyboardVerticalOffset={hasHeader ? headerHeight : 0}
      style={styles.screen}
    >
      {children}
    </KeyboardAvoidingView>
  );
}

/** Scrollable page body. */
export function Screen({ children, hasHeader = true }: PageProps & { children: ReactNode }) {
  const padding = usePagePadding(hasHeader);

  return (
    <KeyboardSpace hasHeader={hasHeader}>
      <ScrollView
        style={styles.screen}
        contentContainerStyle={[styles.content, padding]}
        keyboardShouldPersistTaps="handled"
      >
        {children}
      </ScrollView>
    </KeyboardSpace>
  );
}

export interface ListSection<T> {
  /** Shown above the section. Empty for a list without headings. */
  title: string;
  data: T[];
}

interface ListScreenProps<T> extends PageProps {
  sections: ListSection<T>[];
  keyOf: (item: T) => string;
  renderItem: (item: T) => ReactElement;
  /** Scrolls away together with the list. */
  header?: ReactElement;
  /** Shown when there is nothing to list. */
  empty: ReactElement;
  /** Stands below the last row. */
  footer?: ReactElement;
}

/** Page body for lists of any length. Only the rows near the screen are drawn. */
export function ListScreen<T>({
  sections,
  keyOf,
  renderItem,
  header,
  empty,
  footer,
  hasHeader = true,
}: ListScreenProps<T>) {
  const padding = usePagePadding(hasHeader);

  return (
    <KeyboardSpace hasHeader={hasHeader}>
      <SectionList
        style={styles.screen}
        contentContainerStyle={[styles.listContent, padding]}
        keyboardShouldPersistTaps="handled"
        stickySectionHeadersEnabled={false}
        sections={sections.filter((section) => section.data.length > 0)}
        keyExtractor={keyOf}
        ListHeaderComponent={header ? <View style={styles.listHeader}>{header}</View> : undefined}
        ListEmptyComponent={empty}
        ListFooterComponent={footer}
        renderSectionHeader={({ section }) =>
          section.title ? (
            <AppText variant="label" color={colors.textMuted} accessibilityRole="header" style={styles.sectionTitle}>
              {section.title}
            </AppText>
          ) : null
        }
        renderItem={({ item }) => <View style={styles.item}>{renderItem(item)}</View>}
      />
    </KeyboardSpace>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  content: { alignSelf: 'center', width: '100%', maxWidth: maxContentWidth, gap: spacing.lg },
  listContent: { alignSelf: 'center', width: '100%', maxWidth: maxContentWidth },
  listHeader: { gap: spacing.lg, paddingBottom: spacing.lg },
  sectionTitle: { paddingTop: spacing.sm, paddingBottom: spacing.sm },
  item: { paddingBottom: spacing.md },
});
