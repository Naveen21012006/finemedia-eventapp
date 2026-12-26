import { StyleSheet, View } from 'react-native';

import { AppText, Button, colors, IconButton, spacing, TextField } from '@/ui';

interface CategoryEditorProps {
  categories: string[];
  onChange: (categories: string[]) => void;
  /** The category that is being typed. */
  draft: string;
  onDraft: (text: string) => void;
  onAdd: () => void;
  error?: string;
}

export function CategoryEditor({ categories, onChange, draft, onDraft, onAdd, error }: CategoryEditorProps) {
  return (
    <View style={{ gap: spacing.sm }}>
      {categories.map((category, index) => (
        <View key={`${index} ${category}`} style={styles.row}>
          <AppText style={styles.name}>{category}</AppText>
          <IconButton
            icon="close"
            label={`Remove ${category}`}
            color={colors.textMuted}
            onPress={() => onChange(categories.filter((_, other) => other !== index))}
          />
        </View>
      ))}
      <TextField label="New category" value={draft} onChangeText={onDraft} onSubmitEditing={onAdd} error={error} />
      <Button label="Add category" variant="secondary" onPress={onAdd} />
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  name: { flex: 1 },
});
