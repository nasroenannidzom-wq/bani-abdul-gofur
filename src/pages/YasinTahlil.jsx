import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import { BookOpen, Copy, Check, Plus, Minus, RotateCcw, Users, ScrollText } from 'lucide-react'

const AYAT_YASIN = [
  'يٰسٓ',
  'وَالْقُرْاٰنِ الْحَكِيْمِ',
  'اِنَّكَ لَمِنَ الْمُرْسَلِيْنَ',
  'عَلٰى صِرَاطٍ مُّسْتَقِيْمٍ',
  'تَنْزِيْلَ الْعَزِيْزِ الرَّحِيْمِ',
  'لِتُنْذِرَ قَوْمًا مَّآ اُنْذِرَ اٰبَاۤؤُهُمْ فَهُمْ غٰفِلُوْنَ',
  'لَقَدْ حَقَّ الْقَوْلُ عَلٰٓى اَكْثَرِهِمْ فَهُمْ لَا يُؤْمِنُوْنَ',
  'اِنَّا جَعَلْنَا فِيْٓ اَعْنَاقِهِمْ اَغْلٰلًا فَهِيَ اِلَى الْاَذْقَانِ فَهُمْ مُّقْمَحُوْنَ',
  'وَجَعَلْنَا مِنْۢ بَيْنِ اَيْدِيْهِمْ سَدًّا وَّمِنْ خَلْفِهِمْ سَدًّا فَاَغْشَيْنٰهُمْ فَهُمْ لَا يُبْصِرُوْنَ',
  'وَسَوَاۤءٌ عَلَيْهِمْ ءَاَنْذَرْتَهُمْ اَمْ لَمْ تُنْذِرْهُمْ لَا يُؤْمِنُوْنَ',
  'اِنَّمَا تُنْذِرُ مَنِ اتَّبَعَ الذِّكْرَ وَخَشِيَ الرَّحْمٰنَ بِالْغَيْبِ فَبَشِّرْهُ بِمَغْفِرَةٍ وَّاَجْرٍ كَرِيْمٍ',
  'اِنَّا نَحْنُ نُحْيِ الْمَوْتٰى وَنَكْتُبُ مَا قَدَّمُوْا وَاٰثَارَهُمْ وَكُلَّ شَيْءٍ اَحْصَيْنٰهُ فِيْٓ اِمَامٍ مُّبِيْنٍ',
  'وَاضْرِبْ لَهُمْ مَّثَلًا اَصْحٰبَ الْقَرْيَةِ اِذْ جَاۤءَهَا الْمُرْسَلُوْنَ',
  'اِذْ اَرْسَلْنَآ اِلَيْهِمُ اثْنَيْنِ فَكَذَّبُوْهُمَا فَعَزَّزْنَا بِثَالِثٍ فَقَالُوْٓا اِنَّآ اِلَيْكُمْ مُّرْسَلُوْنَ',
  'قَالُوْا مَآ اَنْتُمْ اِلَّا بَشَرٌ مِّثْلُنَا وَمَآ اَنْزَلَ الرَّحْمٰنُ مِنْ شَيْءٍ اِنْ اَنْتُمْ اِلَّا تَكْذِبُوْنَ',
  'قَالُوْا رَبُّنَا يَعْلَمُ اِنَّآ اِلَيْكُمْ لَمُرْسَلُوْنَ',
  'وَمَا عَلَيْنَآ اِلَّا الْبَلٰغُ الْمُبِيْنُ',
  'قَالُوْٓا اِنَّا تَطَيَّرْنَا بِكُمْ لَىِٕنْ لَّمْ تَنْتَهُوْا لَنَرْجُمَنَّكُمْ وَلَيَمَسَّنَّكُمْ مِّنَّا عَذَابٌ اَلِيْمٌ',
  'قَالُوْا طَاۤىِٕرُكُمْ مَّعَكُمْ اَىِٕنْ ذُكِّرْتُمْ بَلْ اَنْتُمْ قَوْمٌ مُّسْرِفُوْنَ',
  'وَجَاۤءَ مِنْ اَقْصَا الْمَدِيْنَةِ رَجُلٌ يَّسْعٰى قَالَ يٰقَوْمِ اتَّبِعُوا الْمُرْسَلِيْنَ',
  'اتَّبِعُوْا مَنْ لَّا يَسْـَٔلُكُمْ اَجْرًا وَّهُمْ مُّهْتَدُوْنَ',
  'وَمَا لِيَ لَآ اَعْبُدُ الَّذِيْ فَطَرَنِيْ وَاِلَيْهِ تُرْجَعُوْنَ',
  'ءَاَتَّخِذُ مِنْ دُوْنِهٖٓ اٰلِهَةً اِنْ يُّرِدْنِ الرَّحْمٰنُ بِضُرٍّ لَّا تُغْنِ عَنِّيْ شَفَاعَتُهُمْ شَيْـًٔا وَّلَا يُنْقِذُوْنِ',
  'اِنِّيْٓ اِذًا لَّفِيْ ضَلٰلٍ مُّبِيْنٍ',
  'اِنِّيْٓ اٰمَنْتُ بِرَبِّكُمْ فَاسْمَعُوْنِ',
  'قِيْلَ ادْخُلِ الْجَنَّةَ قَالَ يٰلَيْتَ قَوْمِيْ يَعْلَمُوْنَ',
  'بِمَا غَفَرَ لِيْ رَبِّيْ وَجَعَلَنِيْ مِنَ الْمُكْرَمِيْنَ',
  'وَمَآ اَنْزَلْنَا عَلٰى قَوْمِهٖ مِنْۢ بَعْدِهٖ مِنْ جُنْدٍ مِّنَ السَّمَاۤءِ وَمَا كُنَّا مُنْزِلِيْنَ',
  'اِنْ كَانَتْ اِلَّا صَيْحَةً وَّاحِدَةً فَاِذَا هُمْ خٰمِدُوْنَ',
  'يٰحَسْرَةً عَلَى الْعِبَادِ مَا يَأْتِيْهِمْ مِّنْ رَّسُوْلٍ اِلَّا كَانُوْا بِهٖ يَسْتَهْزِءُوْنَ',
  'اَلَمْ يَرَوْا كَمْ اَهْلَكْنَا قَبْلَهُمْ مِّنَ الْقُرُوْنِ اَنَّهُمْ اِلَيْهِمْ لَا يَرْجِعُوْنَ',
  'وَاِنْ كُلٌّ لَّمَّا جَمِيْعٌ لَّدَيْنَا مُحْضَرُوْنَ',
  'وَاٰيَةٌ لَّهُمُ الْاَرْضُ الْمَيْتَةُ اَحْيَيْنٰهَا وَاَخْرَجْنَا مِنْهَا حَبًّا فَمِنْهُ يَأْكُلُوْنَ',
  'وَجَعَلْنَا فِيْهَا جَنّٰتٍ مِّنْ نَّخِيْلٍ وَّاَعْنَابٍ وَّفَجَّرْنَا فِيْهَا مِنَ الْعُيُوْنِ',
  'لِيَأْكُلُوْا مِنْ ثَمَرِهٖ وَمَا عَمِلَتْهُ اَيْدِيْهِمْ اَفَلَا يَشْكُرُوْنَ',
  'سُبْحٰنَ الَّذِيْ خَلَقَ الْاَزْوَاجَ كُلَّهَا مِمَّا تُنْۢبِتُ الْاَرْضُ وَمِنْ اَنْفُسِهِمْ وَمِمَّا لَا يَعْلَمُوْنَ',
  'وَاٰيَةٌ لَّهُمُ الَّيْلُ نَسْلَخُ مِنْهُ النَّهَارَ فَاِذَا هُمْ مُّظْلِمُوْنَ',
  'وَالشَّمْسُ تَجْرِيْ لِمُسْتَقَرٍّ لَّهَا ذٰلِكَ تَقْدِيْرُ الْعَزِيْزِ الْعَلِيْمِ',
  'وَالْقَمَرَ قَدَّرْنٰهُ مَنَازِلَ حَتّٰى عَادَ كَالْعُرْجُوْنِ الْقَدِيْمِ',
  'لَا الشَّمْسُ يَنْۢبَغِيْ لَهَآ اَنْ تُدْرِكَ الْقَمَرَ وَلَا الَّيْلُ سَابِقُ النَّهَارِ وَكُلٌّ فِيْ فَلَكٍ يَّسْبَحُوْنَ',
  'وَاٰيَةٌ لَّهُمْ اَنَّا حَمَلْنَا ذُرِّيَّتَهُمْ فِى الْفُلْكِ الْمَشْحُوْنِ',
  'وَخَلَقْنَا لَهُمْ مِّنْ مِّثْلِهٖ مَا يَرْكَبُوْنَ',
  'وَاِنْ نَّشَأْ نُغْرِقْهُمْ فَلَا صَرِيْخَ لَهُمْ وَلَا هُمْ يُنْقَذُوْنَ',
  'اِلَّا رَحْمَةً مِّنَّا وَمَتَاعًا اِلٰى حِيْنٍ',
  'وَاِذَا قِيْلَ لَهُمُ اتَّقُوْا مَا بَيْنَ اَيْدِيْكُمْ وَمَا خَلْفَكُمْ لَعَلَّكُمْ تُرْحَمُوْنَ',
  'وَمَا تَأْتِيْهِمْ مِّنْ اٰيَةٍ مِّنْ اٰيٰتِ رَبِّهِمْ اِلَّا كَانُوْا عَنْهَا مُعْرِضِيْنَ',
  'وَاِذَا قِيْلَ لَهُمْ اَنْفِقُوْا مِمَّا رَزَقَكُمُ اللّٰهُ قَالَ الَّذِيْنَ كَفَرُوْا لِلَّذِيْنَ اٰمَنُوْٓا اَنُطْعِمُ مَنْ لَّوْ يَشَاۤءُ اللّٰهُ اَطْعَمَهٗٓ اِنْ اَنْتُمْ اِلَّا فِيْ ضَلٰلٍ مُّبِيْنٍ',
  'وَيَقُوْلُوْنَ مَتٰى هٰذَا الْوَعْدُ اِنْ كُنْتُمْ صٰدِقِيْنَ',
  'مَا يَنْظُرُوْنَ اِلَّا صَيْحَةً وَّاحِدَةً تَأْخُذُهُمْ وَهُمْ يَخِصِّمُوْنَ',
  'فَلَا يَسْتَطِيْعُوْنَ تَوْصِيَةً وَّلَآ اِلٰٓى اَهْلِهِمْ يَرْجِعُوْنَ',
  'وَنُفِخَ فِى الصُّوْرِ فَاِذَا هُمْ مِّنَ الْاَجْدَاثِ اِلٰى رَبِّهِمْ يَنْسِلُوْنَ',
  'قَالُوْا يٰوَيْلَنَا مَنْۢ بَعَثَنَا مِنْ مَّرْقَدِنَا هٰذَا مَا وَعَدَ الرَّحْمٰنُ وَصَدَقَ الْمُرْسَلُوْنَ',
  'اِنْ كَانَتْ اِلَّا صَيْحَةً وَّاحِدَةً فَاِذَا هُمْ جَمِيْعٌ لَّدَيْنَا مُحْضَرُوْنَ',
  'فَالْيَوْمَ لَا تُظْلَمُ نَفْسٌ شَيْـًٔا وَّلَا تُجْزَوْنَ اِلَّا مَا كُنْتُمْ تَعْمَلُوْنَ',
  'اِنَّ اَصْحٰبَ الْجَنَّةِ الْيَوْمَ فِيْ شُغُلٍ فٰكِهُوْنَ',
  'هُمْ وَاَزْوَاجُهُمْ فِيْ ظِلٰلٍ عَلَى الْاَرَاۤىِٕكِ مُتَّكِـُٔوْنَ',
  'لَهُمْ فِيْهَا فَاكِهَةٌ وَّلَهُمْ مَّا يَدَّعُوْنَ',
  'سَلٰمٌ قَوْلًا مِّنْ رَّبٍّ رَّحِيْمٍ',
  'وَامْتَازُوا الْيَوْمَ اَيُّهَا الْمُجْرِمُوْنَ',
  'اَلَمْ اَعْهَدْ اِلَيْكُمْ يٰبَنِيْٓ اٰدَمَ اَنْ لَّا تَعْبُدُوا الشَّيْطٰنَ اِنَّهٗ لَكُمْ عَدُوٌّ مُّبِيْنٌ',
  'وَاَنِ اعْبُدُوْنِيْ هٰذَا صِرَاطٌ مُّسْتَقِيْمٌ',
  'وَلَقَدْ اَضَلَّ مِنْكُمْ جِبِلًّا كَثِيْرًا اَفَلَمْ تَكُوْنُوْا تَعْقِلُوْنَ',
  'هٰذِهٖ جَهَنَّمُ الَّتِيْ كُنْتُمْ تُوْعَدُوْنَ',
  'اِصْلَوْهَا الْيَوْمَ بِمَا كُنْتُمْ تَكْفُرُوْنَ',
  'اَلْيَوْمَ نَخْتِمُ عَلٰٓى اَفْوَاهِهِمْ وَتُكَلِّمُنَآ اَيْدِيْهِمْ وَتَشْهَدُ اَرْجُلُهُمْ بِمَا كَانُوْا يَكْسِبُوْنَ',
  'وَلَوْ نَشَاۤءُ لَطَمَسْنَا عَلٰٓى اَعْيُنِهِمْ فَاسْتَبَقُوا الصِّرَاطَ فَاَنّٰى يُبْصِرُوْنَ',
  'وَلَوْ نَشَاۤءُ لَمَسَخْنٰهُمْ عَلٰى مَكَانَتِهِمْ فَمَا اسْتَطَاعُوْا مُضِيًّا وَّلَا يَرْجِعُوْنَ',
  'وَمَنْ نُّعَمِّرْهُ نُنَكِّسْهُ فِى الْخَلْقِ اَفَلَا يَعْقِلُوْنَ',
  'وَمَا عَلَّمْنٰهُ الشِّعْرَ وَمَا يَنْۢبَغِيْ لَهٗ اِنْ هُوَ اِلَّا ذِكْرٌ وَّقُرْاٰنٌ مُّبِيْنٌ',
  'لِّيُنْذِرَ مَنْ كَانَ حَيًّا وَّيَحِقَّ الْقَوْلُ عَلَى الْكٰفِرِيْنَ',
  'اَوَلَمْ يَرَوْا اَنَّا خَلَقْنَا لَهُمْ مِّمَّا عَمِلَتْ اَيْدِيْنَآ اَنْعَامًا فَهُمْ لَهَا مٰلِكُوْنَ',
  'وَذَلَّلْنٰهَا لَهُمْ فَمِنْهَا رَكُوْبُهُمْ وَمِنْهَا يَأْكُلُوْنَ',
  'وَلَهُمْ فِيْهَا مَنَافِعُ وَمَشَارِبُ اَفَلَا يَشْكُرُوْنَ',
  'وَاتَّخَذُوْا مِنْ دُوْنِ اللّٰهِ اٰلِهَةً لَّعَلَّهُمْ يُنْصَرُوْنَ',
  'لَا يَسْتَطِيْعُوْنَ نَصْرَهُمْ وَهُمْ لَهُمْ جُنْدٌ مُّحْضَرُوْنَ',
  'فَلَا يَحْزُنْكَ قَوْلُهُمْ اِنَّا نَعْلَمُ مَا يُسِرُّوْنَ وَمَا يُعْلِنُوْنَ',
  'اَوَلَمْ يَرَ الْاِنْسَانُ اَنَّا خَلَقْنٰهُ مِنْ نُّطْفَةٍ فَاِذَا هُوَ خَصِيْمٌ مُّبِيْنٌ',
  'وَضَرَبَ لَنَا مَثَلًا وَّنَسِيَ خَلْقَهٗ قَالَ مَنْ يُّحْيِ الْعِظَامَ وَهِيَ رَمِيْمٌ',
  'قُلْ يُحْيِيْهَا الَّذِيْٓ اَنْشَاَهَآ اَوَّلَ مَرَّةٍ وَهُوَ بِكُلِّ خَلْقٍ عَلِيْمٌ',
  'الَّذِيْ جَعَلَ لَكُمْ مِّنَ الشَّجَرِ الْاَخْضَرِ نَارًا فَاِذَآ اَنْتُمْ مِّنْهُ تُوْقِدُوْنَ',
  'اَوَلَيْسَ الَّذِيْ خَلَقَ السَّمٰوٰتِ وَالْاَرْضَ بِقٰدِرٍ عَلٰٓى اَنْ يَّخْلُقَ مِثْلَهُمْ بَلٰى وَهُوَ الْخَلّٰقُ الْعَلِيْمُ',
  'اِنَّمَآ اَمْرُهٗٓ اِذَآ اَرَادَ شَيْـًٔا اَنْ يَّقُوْلَ لَهٗ كُنْ فَيَكُوْنُ',
  'فَسُبْحٰنَ الَّذِيْ بِيَدِهٖ مَلَكُوْتُ كُلِّ شَيْءٍ وَّاِلَيْهِ تُرْجَعُوْنَ',
]

function keAngkaArab(angka) {
  const digitArab = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩']
  return String(angka)
    .split('')
    .map((d) => digitArab[Number(d)])
    .join('')
}

const SUSUNAN_TAHLIL = [
  {
    judul: '1. Hadhoroh & Surat Al-Fatihah',
    arab: 'إِلَى حَضْرَةِ النَّبِيِّ الْمُصْطَفَى صَلَّى اللّٰهُ عَلَيْهِ وَسَلَّمَ وَعَلَى آلِهِ وَصَحْبِهِ أَجْمَعِينَ، ثُمَّ إِلَى أَرْوَاحِ أَهْلِ بَيْتِ بَنِي عَبْدِ الْغَفُوْرِ... الْفَاتِحَةُ',
    keterangan: 'Membaca Surat Al-Fatihah 1x setelah menyebutkan daftar nama arwah keluarga.',
  },
  {
    judul: '2. Surat Al-Ikhlas (3x), Al-Falaq (1x), An-Nas (1x)',
    arab: 'بِسْمِ اللّٰهِ الرَّحْمٰنِ الرَّحِيْمِ ۝ قُلْ هُوَ اللّٰهُ أَحَدٌ ۝ اَللّٰهُ الصَّمَدُ ۝ لَمْ يَلِدْ وَلَمْ يُوْلَدْ ۝ وَلَمْ يَكُنْ لَّهُ كُفُوًا أَحَدٌ',
    keterangan: 'Diselingi Tahlil & Takbir (لَا إِلٰهَ إِلَّا اللّٰهُ وَاللّٰهُ أَكْبَرُ) di setiap pergantian surat.',
  },
  {
    judul: '3. Awal Surat Al-Baqarah (Ayat 1–5) & Ayat Kursi',
    arab: 'الٓمٓ ۝ ذٰلِكَ الْكِتَابُ لَا رَيْبَ فِيْهِ هُدًى لِّلْمُتَّقِيْنَ ۝ ... اللّٰهُ لَا إِلٰهَ إِلَّا هُوَ الْحَيُّ الْقَيُّوْمُ',
    keterangan: 'Membaca Al-Baqarah ayat 1–5, Ayat Kursi (Al-Baqarah: 255), dan akhir Al-Baqarah (284–286).',
  },
  {
    judul: '4. Istighfar, Shalawat & Dzikir Tahlil',
    arab: 'أَسْتَغْفِرُ اللّٰهَ الْعَظِيْمَ (٣×) • أَفْضَلُ الذِّكْرِ فَاعْلَمْ أَنَّهُ لَا إِلٰهَ إِلَّا اللّٰهُ',
    keterangan: 'Membaca kalimat thayyibah لَا إِلٰهَ إِلَّا اللّٰهُ (33x atau 100x), ditutup kalimat syahadat & shalawat.',
  },
  {
    judul: '5. Doa Wahbah & Doa Arwah Tahlil',
    arab: 'اَللّٰهُمَّ اجْعَلْ وَأَوْصِلْ ثَوَابَ مَا قَرَأْنَاهُ مِنَ الْقُرْآنِ الْعَظِيْمِ وَمَا هَلَّلْنَاهُ وَمَا سَبَّحْنَاهُ هَدِيَّةً وَاصِلَةً وَرَحْمَةً نَازِلَةً إِلَى أَرْوَاحِ آبَائِنَا وَأُمَّهَاتِنَا وَأَجْدَادِنَا خُصُوْصًا بَنِي عَبْدِ الْغَفُوْرِ',
    keterangan: 'Doa penutup memohonkan ampunan dan rahmat bagi seluruh leluhur Bani Abdul Gofur.',
  },
]

export default function YasinTahlil() {
  const [daftarArwah, setDaftarArwah] = useState([])
  const [daftarCabang, setDaftarCabang] = useState([])
  const [tabBacaan, setTabBacaan] = useState('arwah')
  const [filterCabang, setFilterCabang] = useState('semua')
  const [ukuranArab, setUkuranArab] = useState(24)
  const [hitunganDzikir, setHitunganDzikir] = useState(0)
  const [tersalin, setTersalin] = useState(false)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    // Memuat Google Font Arab (Amiri) agar harakat & huruf Arab selalu jelas di semua HP
    const linkFont = document.createElement('link')
    linkFont.rel = 'stylesheet'
    linkFont.href = 'https://fonts.googleapis.com/css2?family=Amiri:wght@400;700&display=swap'
    document.head.appendChild(linkFont)

    muatDataArwah()
  }, [])

  async function muatDataArwah() {
    setLoading(true)
    const { data: cabang } = await supabase
      .from('cabang_keluarga')
      .select('id, nama_cabang')
      .order('urutan_anak', { ascending: true })
    if (cabang) setDaftarCabang(cabang)

    const { data: arwah } = await supabase
      .from('daftar_arwah_otomatis')
      .select('*')
      .eq('ikut_arwah_pusat', true)
    if (arwah) setDaftarArwah(arwah)
    setLoading(false)
  }

  const arwahTampil = daftarArwah.filter((item) => {
    if (filterCabang === 'semua') return true
    return item.cabang_id === filterCabang
  })

  function salinDaftarArwah() {
    if (arwahTampil.length === 0) return
    const teks =
      'Khususon ila arwahi keluarga besar Bani Abdul Gofur:\n' +
      arwahTampil
        .map(
          (a, idx) =>
            `${idx + 1}. ${a.jenis_kelamin === 'L' ? 'Alm. ' : 'Almh. '}${a.nama_almarhum} ${
              a.kata_sambung
            } ${a.nama_ayah}${a.tahun_wafat ? ` (w. ${a.tahun_wafat})` : ''}`
        )
        .join('\n')

    navigator.clipboard.writeText(teks)
    setTersalin(true)
    setTimeout(() => setTersalin(false), 2500)
  }

  return (
    <div className="space-y-4 pb-6">
      {/* Header & 3 Tab Navigasi Bacaan */}
      <div className="rounded-2xl bg-gradient-to-br from-emerald-800 to-emerald-950 p-4 text-white shadow-md">
        <div className="flex items-center gap-2">
          <BookOpen className="h-5 w-5 text-emerald-300" />
          <h1 className="text-lg font-bold">Yasin, Tahlil & Daftar Arwah</h1>
        </div>
        <p className="mt-0.5 text-xs text-emerald-100">
          Panduan lengkap Haul & tahlilan keluarga besar Bani Abdul Gofur.
        </p>

        <div className="mt-3 grid grid-cols-3 gap-1 rounded-xl bg-emerald-950/70 p-1 text-xs font-semibold">
          <button
            onClick={() => setTabBacaan('arwah')}
            className={`rounded-lg py-2 transition ${
              tabBacaan === 'arwah' ? 'bg-white text-emerald-900 shadow' : 'text-emerald-100'
            }`}
          >
            Daftar Arwah
          </button>
          <button
            onClick={() => setTabBacaan('yasin')}
            className={`rounded-lg py-2 transition ${
              tabBacaan === 'yasin' ? 'bg-white text-emerald-900 shadow' : 'text-emerald-100'
            }`}
          >
            Surat Yasin
          </button>
          <button
            onClick={() => setTabBacaan('tahlil')}
            className={`rounded-lg py-2 transition ${
              tabBacaan === 'tahlil' ? 'bg-white text-emerald-900 shadow' : 'text-emerald-100'
            }`}
          >
            Tahlil & Doa
          </button>
        </div>
      </div>

      {/* Pengatur Ukuran Huruf Arab */}
      {(tabBacaan === 'yasin' || tabBacaan === 'tahlil') && (
        <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-white px-3.5 py-2 shadow-2xs">
          <span className="text-xs font-semibold text-slate-600">Ukuran Tulisan Arab</span>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setUkuranArab((u) => Math.max(18, u - 2))}
              className="rounded-lg bg-slate-100 p-1.5 text-slate-700 hover:bg-slate-200"
            >
              <Minus className="h-4 w-4" />
            </button>
            <span className="text-xs font-bold text-emerald-800">{ukuranArab}px</span>
            <button
              onClick={() => setUkuranArab((u) => Math.min(36, u + 2))}
              className="rounded-lg bg-slate-100 p-1.5 text-slate-700 hover:bg-slate-200"
            >
              <Plus className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      {/* TAB 1: DAFTAR ARWAH OTOMATIS */}
      {tabBacaan === 'arwah' && (
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
            <div className="flex items-center gap-1.5">
              <Users className="h-4 w-4 text-emerald-700" />
              <h2 className="text-sm font-bold text-emerald-950">
                Khususon Ila Arwahi ({arwahTampil.length})
              </h2>
            </div>

            <button
              onClick={salinDaftarArwah}
              className="flex items-center gap-1 rounded-lg bg-emerald-50 px-2.5 py-1 text-xs font-bold text-emerald-800 hover:bg-emerald-100"
            >
              {tersalin ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
              {tersalin ? 'Tersalin!' : 'Salin Daftar'}
            </button>
          </div>

          <div className="mt-2.5">
            <select
              value={filterCabang}
              onChange={(e) => setFilterCabang(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700"
            >
              <option value="semua">Semua Jalur Bani Abdul Gofur (Haul Pusat)</option>
              {daftarCabang.map((c) => (
                <option key={c.id} value={c.id}>
                  Khusus {c.nama_cabang}
                </option>
              ))}
            </select>
          </div>

          {loading ? (
            <p className="py-6 text-center text-xs text-slate-400">Memuat daftar arwah...</p>
          ) : arwahTampil.length === 0 ? (
            <p className="py-6 text-center text-xs text-slate-400">
              Belum ada data berstatus wafat pada jalur ini.
            </p>
          ) : (
            <ol className="mt-3 list-decimal space-y-2 pl-5 text-xs text-slate-700">
              {arwahTampil.map((item) => (
                <li key={item.id} className="leading-relaxed">
                  <span className="font-bold text-slate-900">
                    {item.jenis_kelamin === 'L' ? 'Alm. ' : 'Almh. '}
                    {item.nama_almarhum}
                  </span>{' '}
                  <span className="text-slate-500">
                    {item.kata_sambung} {item.nama_ayah}
                  </span>
                  {item.tahun_wafat && (
                    <span className="ml-1.5 rounded bg-slate-100 px-1.5 py-0.5 text-[10px] text-slate-500">
                      w. {item.tahun_wafat}
                    </span>
                  )}
                </li>
              ))}
            </ol>
          )}
        </div>
      )}

      {/* TAB 2: SURAT YASIN LENGKAP (83 AYAT) */}
      {tabBacaan === 'yasin' && (
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="mb-4 border-b border-slate-100 pb-3 text-center">
            <div className="flex items-center justify-center gap-1.5 text-emerald-800">
              <ScrollText className="h-4 w-4" />
              <span className="text-xs font-extrabold uppercase tracking-wider">
                Surat Yasin (83 Ayat)
              </span>
            </div>
            <p
              dir="rtl"
              style={{ fontFamily: "'Amiri', serif" }}
              className="mt-2 text-2xl font-bold text-emerald-950"
            >
              بِسْمِ اللّٰهِ الرَّحْمٰنِ الرَّحِيْمِ
            </p>
          </div>

          <div
            dir="rtl"
            style={{ fontSize: `${ukuranArab}px`, fontFamily: "'Amiri', serif" }}
            className="space-y-4 text-right leading-[2.4] text-slate-900"
          >
            {AYAT_YASIN.map((ayat, index) => (
              <p
                key={index}
                className="border-b border-slate-100/80 pb-3 last:border-b-0"
              >
                {ayat}{' '}
                <span className="inline-block px-1 text-[0.85em] font-bold text-emerald-800">
                  ({keAngkaArab(index + 1)})
                </span>
              </p>
            ))}
          </div>
        </div>
      )}

      {/* TAB 3: SUSUNAN TAHLIL & TASBIH DIGITAL */}
      {tabBacaan === 'tahlil' && (
        <div className="space-y-3">
          {/* Tasbih Digital Dzikir Tahlil */}
          <div className="flex items-center justify-between rounded-2xl border border-emerald-200 bg-emerald-50/80 p-3.5">
            <div>
              <p className="text-[11px] font-semibold text-emerald-800">
                Penghitung Dzikir Tahlil (33x / 100x)
              </p>
              <p className="text-xl font-extrabold text-emerald-950">{hitunganDzikir}x</p>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={() => setHitunganDzikir((h) => h + 1)}
                className="rounded-xl bg-emerald-700 px-4 py-2.5 text-xs font-bold text-white shadow active:scale-95"
              >
                + Hitung
              </button>
              <button
                onClick={() => setHitunganDzikir(0)}
                className="rounded-xl border border-slate-200 bg-white p-2.5 text-slate-500"
                title="Reset"
              >
                <RotateCcw className="h-4 w-4" />
              </button>
            </div>
          </div>

          {SUSUNAN_TAHLIL.map((bab, index) => (
            <div
              key={index}
              className="space-y-2.5 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs"
            >
              <h3 className="text-xs font-extrabold text-emerald-800">{bab.judul}</h3>
              <p
                dir="rtl"
                style={{ fontSize: `${ukuranArab}px`, fontFamily: "'Amiri', serif" }}
                className="text-right leading-[2.2] text-slate-900"
              >
                {bab.arab}
              </p>
              <p className="border-t border-slate-100 pt-2 text-[11px] text-slate-500">
                {bab.keterangan}
              </p>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
