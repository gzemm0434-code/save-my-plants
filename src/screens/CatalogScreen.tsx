import React, { memo, useCallback, useEffect, useMemo, useState } from 'react';
import {
  FlatList,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAppStore } from '@/store/useAppStore';
import { ALL_SPECIES, getSpeciesCountByCategory } from '@/data/species';
import { getDict, interpolate } from '@/i18n';
import { matchesSearch } from '@/utils/search';
import { COLORS, FONTS, RADIUS } from '@/theme';
import type { Language, PlantCategory, Species } from '@/types/models';
import { PlantIllustration } from '@/components/illustrations/PlantIllustration';
import { OverlayContainer } from '@/components/ui/OverlayContainer';
import { triggerLightHaptic } from '@/services/haptics';

interface CardProps {
  item: Species;
  language: Language;
  difficultyLabel: string;
  onSelect: (speciesId: string) => void;
}

const SpeciesGridCard = memo(function SpeciesGridCard({
  item,
  language,
  difficultyLabel,
  onSelect,
}: CardProps) {
  return (
    <Pressable style={styles.card} onPress={() => onSelect(item.id)}>
      <View style={styles.thumbBox}>
        <PlantIllustration
          archetype={item.visualArchetype}
          potColor={item.defaultPotColor}
          bloomColor={item.bloomColor}
          size={74}
        />
      </View>
      <Text style={styles.name} numberOfLines={2}>
        {item.commonName[language]}
      </Text>
      <Text style={styles.meta} numberOfLines={1}>
        💧 {item.wateringDays}d · {difficultyLabel}
      </Text>
    </Pressable>
  );
});

export function CatalogScreen() {
  const insets = useSafeAreaInsets();
  const open = useAppStore((s) => s.catalogModalOpen);
  const language = useAppStore((s) => s.language);
  const closeCatalogModal = useAppStore((s) => s.closeCatalogModal);
  const openPlantSetup = useAppStore((s) => s.openPlantSetup);

  const [query, setQuery] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const [category, setCategory] = useState<'all' | PlantCategory>('all');

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedQuery(query), 150);
    return () => clearTimeout(timer);
  }, [query]);

  const t = getDict(language);
  const counts = useMemo(() => getSpeciesCountByCategory(), []);

  const filtered = useMemo(() => {
    return ALL_SPECIES.filter((s) => {
      if (category !== 'all' && s.category !== category) return false;
      if (!debouncedQuery.trim()) return true;
      return matchesSearch(
        [s.commonName.en, s.commonName.tr, s.commonName.es, s.commonName.de, s.botanicalName, ...s.searchTags],
        debouncedQuery,
      );
    });
  }, [category, debouncedQuery]);

  const handleSelectSpecies = useCallback(
    (speciesId: string) => {
      triggerLightHaptic();
      openPlantSetup(speciesId);
    },
    [openPlantSetup],
  );

  const handleCustomAdd = useCallback(() => {
    const clean = query.trim();
    if (!clean) return;
    triggerLightHaptic();
    openPlantSetup('custom', clean);
    setQuery('');
  }, [query, openPlantSetup]);

  const keyExtractor = useCallback((item: Species) => item.id, []);

  const renderItem = useCallback(
    ({ item }: { item: Species }) => (
      <SpeciesGridCard
        item={item}
        language={language}
        difficultyLabel={t.options.difficulty[item.difficulty]}
        onSelect={handleSelectSpecies}
      />
    ),
    [language, t.options.difficulty, handleSelectSpecies],
  );

  return (
    <OverlayContainer visible={open} zIndex={130} animation="slide" onRequestClose={closeCatalogModal}>
      <View style={[styles.container, { paddingTop: Math.max(insets.top, 12) }]}>
        <View style={styles.header}>
          <Pressable style={styles.closeBtn} onPress={closeCatalogModal}>
            <Ionicons name="close" size={20} color={COLORS.text} />
          </Pressable>
          <Text style={[styles.title, { flexShrink: 1, textAlign: 'center' }]} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.82}>
            {t.catalog.title}
          </Text>
          <View style={{ width: 38 }} />
        </View>

        <View style={styles.searchWrap}>
          <Ionicons name="search" size={16} color={COLORS.textMuted} />
          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder={t.catalog.searchPlaceholder}
            placeholderTextColor={COLORS.textMuted}
            style={styles.searchInput}
            returnKeyType="search"
            autoCorrect={false}
          />
          {query.length > 0 && (
            <Pressable hitSlop={8} onPress={() => setQuery('')}>
              <Ionicons name="close-circle" size={18} color={COLORS.textMuted} />
            </Pressable>
          )}
        </View>

        <View style={styles.filters}>
          {(
            [
              ['all', interpolate(t.catalog.all, { n: counts.all })],
              ['plant', `🌿 ${interpolate(t.catalog.plants, { n: counts.plant })}`],
              ['flower', `🌸 ${interpolate(t.catalog.flowers, { n: counts.flower })}`],
            ] as const
          ).map(([key, label]) => {
            const active = category === key;
            return (
              <Pressable
                key={key}
                style={[styles.filterPill, active && styles.filterPillActive]}
                onPress={() => {
                  triggerLightHaptic();
                  setCategory(key);
                }}
              >
                <Text style={[styles.filterText, active && styles.filterTextActive]} numberOfLines={1}>
                  {label}
                </Text>
              </Pressable>
            );
          })}
        </View>

        <FlatList
          data={filtered}
          keyExtractor={keyExtractor}
          numColumns={2}
          showsVerticalScrollIndicator={false}
          style={{ flex: 1 }}
          contentContainerStyle={[
            styles.gridContent,
            { paddingBottom: 32 + Math.max(insets.bottom, 12) },
          ]}
          columnWrapperStyle={styles.columnWrap}
          renderItem={renderItem}
          initialNumToRender={10}
          maxToRenderPerBatch={10}
          windowSize={5}
          removeClippedSubviews={Platform.OS === 'android'}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          ListFooterComponent={
            query.trim().length > 1 ? (
              <Pressable style={styles.customCard} onPress={handleCustomAdd}>
                <Text style={styles.customTitle}>
                  {interpolate(t.catalog.customCardTitle, { query: query.trim() })}
                </Text>
                <Text style={styles.customSub}>{t.catalog.customCardSub}</Text>
                <View style={styles.customBtn}>
                  <Text style={styles.customBtnText}>{t.catalog.customAddBtn}</Text>
                </View>
              </Pressable>
            ) : null
          }
          ListEmptyComponent={
            <View style={styles.emptyWrap}>
              <Text style={styles.emptyText}>{t.catalog.noResults}</Text>
            </View>
          }
        />
      </View>
    </OverlayContainer>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.bg,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingBottom: 12,
  },
  closeBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: COLORS.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontFamily: FONTS.serifBold,
    fontSize: 22,
    color: COLORS.text,
  },
  searchWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: COLORS.card,
    borderRadius: RADIUS.pill,
    marginHorizontal: 20,
    paddingHorizontal: 14,
    paddingVertical: 11,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  searchInput: {
    flex: 1,
    fontFamily: FONTS.sans,
    fontSize: 14,
    color: COLORS.text,
    padding: 0,
  },
  filters: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    paddingHorizontal: 20,
    paddingVertical: 12,
  },
  filterPill: {
    backgroundColor: COLORS.card,
    borderRadius: RADIUS.pill,
    paddingHorizontal: 13,
    paddingVertical: 8,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  filterPillActive: {
    backgroundColor: COLORS.primaryDark,
    borderColor: COLORS.primaryDark,
  },
  filterText: {
    fontFamily: FONTS.sansBold,
    fontSize: 12,
    color: COLORS.text,
  },
  filterTextActive: {
    color: COLORS.white,
  },
  gridContent: {
    paddingHorizontal: 20,
    gap: 12,
  },
  columnWrap: {
    justifyContent: 'space-between',
    gap: 12,
  },
  card: {
    flex: 1,
    maxWidth: '48.3%',
    backgroundColor: COLORS.card,
    borderRadius: 22,
    padding: 12,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: 6,
  },
  thumbBox: {
    width: 88,
    height: 88,
    borderRadius: 20,
    backgroundColor: COLORS.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  name: {
    fontFamily: FONTS.sansBold,
    fontSize: 13.5,
    color: COLORS.text,
    textAlign: 'center',
  },
  meta: {
    fontFamily: FONTS.sans,
    fontSize: 11.5,
    color: COLORS.textSecondary,
  },
  customCard: {
    backgroundColor: COLORS.cardCream,
    borderRadius: 20,
    padding: 16,
    marginTop: 8,
    borderWidth: 1,
    borderColor: '#E5DCC6',
    alignItems: 'center',
    gap: 6,
  },
  customTitle: {
    fontFamily: FONTS.sansBold,
    fontSize: 14,
    color: COLORS.text,
  },
  customSub: {
    fontFamily: FONTS.sans,
    fontSize: 12,
    color: COLORS.textSecondary,
  },
  customBtn: {
    marginTop: 6,
    backgroundColor: COLORS.primaryDark,
    borderRadius: RADIUS.pill,
    paddingHorizontal: 18,
    paddingVertical: 10,
  },
  customBtnText: {
    fontFamily: FONTS.sansBold,
    fontSize: 13,
    color: COLORS.white,
  },
  emptyWrap: {
    paddingVertical: 28,
    alignItems: 'center',
  },
  emptyText: {
    fontFamily: FONTS.sans,
    color: COLORS.textMuted,
  },
});
