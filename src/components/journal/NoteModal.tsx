import { Modal, TextInput, TouchableOpacity, View } from 'react-native';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { MysticText } from '../ui/MysticText';
import { GoldButton } from '../ui/GoldButton';
import { MoodPicker } from '../ui/MoodPicker';
import { colors } from '../../constants/colors';

interface NoteModalProps {
  visible: boolean;
  onClose: () => void;
  onSave: (note: string, mood: string | null) => Promise<void>;
}

/** Bottom sheet for adding a note and mood to a saved journal reading. */
export function NoteModal({ visible, onClose, onSave }: NoteModalProps) {
  const { t } = useTranslation();
  const [note, setNote] = useState('');
  const [mood, setMood] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  async function handleSave() {
    setSaving(true);
    try {
      await onSave(note.trim(), mood);
      setNote('');
      setMood(null);
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
      accessibilityViewIsModal
    >
      <View className="flex-1 bg-background/90 justify-end">
        <View className="bg-surface rounded-t-3xl border-t border-border p-6 gap-4">
          <MysticText variant="gold" size="lg" className="text-center">
            {t('journal.add_note')}
          </MysticText>
          <MoodPicker selected={mood} onSelect={setMood} />
          <TextInput
            value={note}
            onChangeText={setNote}
            placeholder={t('journal.note_placeholder')}
            placeholderTextColor={colors.textMuted}
            multiline
            maxLength={1000}
            style={{
              minHeight: 80,
              backgroundColor: colors.background,
              borderColor: colors.border,
              borderWidth: 1,
              borderRadius: 12,
              padding: 16,
              color: colors.text,
              fontFamily: 'Lato_400Regular',
              fontSize: 14,
              textAlignVertical: 'top',
              textAlign: 'auto',
            }}
          />
          <GoldButton label={t('journal.save_entry')} onPress={handleSave} loading={saving} />
          <TouchableOpacity onPress={onClose} className="items-center py-2">
            <MysticText variant="muted" size="sm">{t('common.cancel')}</MysticText>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
}
