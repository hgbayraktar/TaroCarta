import { forwardRef } from 'react';
import { Image, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { MysticText } from '../ui/MysticText';
import { CARD_IMAGES } from '../../constants/cardImages';
import { colors } from '../../constants/colors';
import type { DrawnCard } from '../../domain/entities/Reading';

export const STORY_WIDTH = 360;
export const STORY_HEIGHT = 640;

interface ShareStoryCardProps {
  cards: DrawnCard[];
  title: string;
  interpretation: string;
}

function excerpt(text: string, max = 260): string {
  const firstParagraph = text.split(/\n\s*\n/)[0] ?? text;
  if (firstParagraph.length <= max) return firstParagraph;
  const cut = firstParagraph.slice(0, max);
  return `${cut.slice(0, cut.lastIndexOf(' '))}…`;
}

/** 9:16 story image, rendered off-screen and captured with react-native-view-shot. */
export const ShareStoryCard = forwardRef<View, ShareStoryCardProps>(function ShareStoryCard(
  { cards, title, interpretation },
  ref
) {
  const { t } = useTranslation();
  const shown = cards.slice(0, 3);
  const cardW = shown.length === 1 ? 150 : 96;

  return (
    <View
      ref={ref}
      collapsable={false}
      style={{
        width: STORY_WIDTH,
        height: STORY_HEIGHT,
        backgroundColor: colors.background,
        padding: 24,
        justifyContent: 'space-between',
        borderWidth: 1,
        borderColor: colors.gold + '60',
      }}
    >
      <View style={{ alignItems: 'center', gap: 4 }}>
        <MysticText variant="gold" size="xs" className="tracking-widest uppercase">
          ☽ TaroCarta ☾
        </MysticText>
        <MysticText variant="heading" size="lg" style={{ textAlign: 'center' }}>
          {title}
        </MysticText>
      </View>

      <View style={{ flexDirection: 'row', justifyContent: 'center', gap: 10 }}>
        {shown.map((dc, i) => {
          const image = CARD_IMAGES[dc.card.id];
          return (
            <View key={`${dc.card.id}-${i}`} style={{ alignItems: 'center', gap: 6, width: cardW }}>
              {image ? (
                <Image
                  source={image}
                  style={{
                    width: cardW,
                    height: cardW * 1.68,
                    borderRadius: 8,
                    borderWidth: 1,
                    borderColor: colors.gold,
                    transform: dc.isReversed ? [{ rotate: '180deg' }] : [],
                  }}
                />
              ) : null}
              <MysticText variant="gold" size="xs" numberOfLines={2} style={{ textAlign: 'center', fontSize: 10 }}>
                {t(dc.card.nameKey)}
                {dc.isReversed ? ` · ${t('card.reversed')}` : ''}
              </MysticText>
            </View>
          );
        })}
      </View>

      <MysticText variant="body" size="sm" style={{ lineHeight: 20, textAlign: 'center' }}>
        “{excerpt(interpretation)}”
      </MysticText>

      <MysticText variant="muted" size="xs" style={{ textAlign: 'center' }}>
        {t('share.footer')}
      </MysticText>
    </View>
  );
});
