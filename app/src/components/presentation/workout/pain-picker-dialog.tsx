import { spacing } from '@/hooks/useAppTheme';
import { useTranslate } from '@tolgee/react';
import { View } from 'react-native';
import { Chip, Dialog, Portal } from 'react-native-paper';

const painScores = Array.from({ length: 11 }, (_, i) => i);

/** Asks for a 0 to 10 pain score after a set. Dismissing records nothing. */
export default function PainPickerDialog(props: {
  visible: boolean;
  onPick: (pain: number) => void;
  onDismiss: () => void;
}) {
  const { t } = useTranslate();
  return (
    <Portal>
      <Dialog visible={props.visible} onDismiss={props.onDismiss}>
        <Dialog.Title>{t('injury.pain.question')}</Dialog.Title>
        <Dialog.Content>
          <View
            style={{
              flexDirection: 'row',
              flexWrap: 'wrap',
              gap: spacing[2],
            }}
          >
            {painScores.map((pain) => (
              <Chip
                key={pain}
                testID={`pain-${pain}`}
                onPress={() => props.onPick(pain)}
              >
                {pain}
              </Chip>
            ))}
          </View>
        </Dialog.Content>
      </Dialog>
    </Portal>
  );
}
