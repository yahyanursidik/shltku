// Naskah kerja untuk diperiksa guru. Setiap kartu menyimpan satu riwayat.
export interface Reading {
  title: string
  arab: string
  latin: string
  arti: string
  ref: string
}
function entry(title: string, arab: string, latin: string, arti: string, ref: string): Reading {
  return { title, arab, latin, arti, ref }
}
const basmalah = 'بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ'
export const readings: Record<string, Reading> = {
  basmalah: entry('Basmalah', 'بِسْمِ اللَّهِ', 'Bismillāh', 'Dengan nama Allah.', 'An-Nasa’i 78'),
  syahadat: entry(
    'Setelah wudhu',
    'أَشْهَدُ أَنْ لَا إِلَٰهَ إِلَّا اللَّهُ وَأَنَّ مُحَمَّدًا عَبْدُ اللَّهِ وَرَسُولُهُ',
    'Asyhadu an lā ilāha illallāh, wa anna Muḥammadan ‘abdullāhi wa rasūluh.',
    'Aku bersaksi bahwa hanya Allah yang berhak disembah dan Muhammad adalah hamba dan utusan Allah.',
    'Muslim 234a',
  ),
  syahadatPanjang: entry(
    'Setelah wudhu',
    'أَشْهَدُ أَنْ لَا إِلَٰهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ وَأَشْهَدُ أَنَّ مُحَمَّدًا عَبْدُهُ وَرَسُولُهُ',
    'Asyhadu an lā ilāha illallāhu waḥdahū lā syarīka lah, wa asyhadu anna Muḥammadan ‘abduhū wa rasūluh.',
    'Aku bersaksi bahwa hanya Allah yang berhak disembah. Dia Maha Esa, tiada sekutu bagi-Nya. Aku bersaksi bahwa Muhammad adalah hamba dan utusan-Nya.',
    'Muslim 234b',
  ),
  takbir: entry('Takbir', 'اللَّهُ أَكْبَرُ', 'Allāhu akbar', 'Allah Mahabesar.', 'Abu Dawud 857'),
  istiftah: entry(
    'Doa istiftah',
    'اللَّهُمَّ بَاعِدْ بَيْنِي وَبَيْنَ خَطَايَايَ كَمَا بَاعَدْتَ بَيْنَ الْمَشْرِقِ وَالْمَغْرِبِ، اللَّهُمَّ نَقِّنِي مِنَ الْخَطَايَا كَمَا يُنَقَّى الثَّوْبُ الْأَبْيَضُ مِنَ الدَّنَسِ، اللَّهُمَّ اغْسِلْ خَطَايَايَ بِالْمَاءِ وَالثَّلْجِ وَالْبَرَدِ',
    'Allāhumma bā‘id bainī wa baina khaṭāyāya kamā bā‘adta bainal-masyriqi wal-maghrib. Allāhumma naqqinī minal-khaṭāyā kamā yunaqqats-tsaubul-abyaḍu minad-danas. Allāhummaghsil khaṭāyāya bil-mā’i wats-tsalji wal-barad.',
    'Ya Allah, jauhkan aku dari kesalahanku sejauh timur dari barat. Bersihkan aku dari kesalahan seperti kain putih dibersihkan dari kotoran. Cucilah kesalahanku dengan air, salju, dan es.',
    'Al-Bukhari 744',
  ),
  istiftahPujian: entry(
    'Doa istiftah',
    'اللَّهُ أَكْبَرُ كَبِيرًا، وَالْحَمْدُ لِلَّهِ كَثِيرًا، وَسُبْحَانَ اللَّهِ بُكْرَةً وَأَصِيلًا',
    'Allāhu akbaru kabīrā, wal-ḥamdu lillāhi kaṡīrā, wa subḥānallāhi bukratan wa aṣīlā.',
    'Allah Mahabesar dengan segala kebesaran-Nya. Segala puji yang berlimpah bagi Allah. Mahasuci Allah pada pagi dan petang.',
    'Muslim 601',
  ),
  taawuz: entry(
    'Taawuz',
    'أَعُوذُ بِاللَّهِ مِنَ الشَّيْطَانِ الرَّجِيمِ',
    'A‘ūdzu billāhi minasy-syaiṭānir-rajīm.',
    'Aku berlindung kepada Allah dari setan yang terkutuk.',
    'An-Nahl 98',
  ),
  fatihah: entry(
    'Al-Fatihah',
    basmalah +
      ' ۝١ الْحَمْدُ لِلَّهِ رَبِّ الْعَالَمِينَ ۝٢ الرَّحْمَٰنِ الرَّحِيمِ ۝٣ مَالِكِ يَوْمِ الدِّينِ ۝٤ إِيَّاكَ نَعْبُدُ وَإِيَّاكَ نَسْتَعِينُ ۝٥ اهْدِنَا الصِّرَاطَ الْمُسْتَقِيمَ ۝٦ صِرَاطَ الَّذِينَ أَنْعَمْتَ عَلَيْهِمْ غَيْرِ الْمَغْضُوبِ عَلَيْهِمْ وَلَا الضَّالِّينَ ۝٧',
    'Bismillāhir-raḥmānir-raḥīm. Al-ḥamdu lillāhi rabbil-‘ālamīn. Ar-raḥmānir-raḥīm. Māliki yaumid-dīn. Iyyāka na‘budu wa iyyāka nasta‘īn. Ihdinaṣ-ṣirāṭal-mustaqīm. Ṣirāṭallażīna an‘amta ‘alaihim ghairil-maghḍūbi ‘alaihim wa laḍ-ḍāllīn.',
    'Dengan nama Allah Yang Maha Pengasih, Maha Penyayang. Segala puji bagi Allah, Tuhan seluruh alam. Yang Maha Pengasih, Maha Penyayang. Pemilik hari pembalasan. Hanya kepada-Mu kami beribadah dan meminta pertolongan. Tunjukilah kami jalan yang lurus, jalan mereka yang Engkau beri nikmat, bukan jalan mereka yang dimurkai dan bukan pula yang sesat.',
    'Al-Fatihah',
  ),
  amin: entry('Amin', 'آمِينَ', 'Āmīn', 'Ya Allah, kabulkanlah.', 'Al-Bukhari 780'),
  pembuka: entry(
    'Basmalah sebelum surah',
    basmalah,
    'Bismillāhir-raḥmānir-raḥīm.',
    'Dengan nama Allah Yang Maha Pengasih, Maha Penyayang.',
    'Al-Fatihah 1',
  ),
  Ikhlas: entry(
    'Al-Ikhlas',
    'قُلْ هُوَ اللَّهُ أَحَدٌ ۝١ اللَّهُ الصَّمَدُ ۝٢ لَمْ يَلِدْ وَلَمْ يُولَدْ ۝٣ وَلَمْ يَكُنْ لَهُ كُفُوًا أَحَدٌ ۝٤',
    'Qul huwallāhu aḥad. Allāhuṣ-ṣamad. Lam yalid wa lam yūlad. Wa lam yakul lahū kufuwan aḥad.',
    'Katakanlah, Dia Allah Yang Maha Esa. Allah tempat meminta. Dia tidak beranak dan tidak diperanakkan. Tidak ada yang setara dengan-Nya.',
    'Al-Ikhlas',
  ),
  Falaq: entry(
    'Al-Falaq',
    'قُلْ أَعُوذُ بِرَبِّ الْفَلَقِ ۝١ مِنْ شَرِّ مَا خَلَقَ ۝٢ وَمِنْ شَرِّ غَاسِقٍ إِذَا وَقَبَ ۝٣ وَمِنْ شَرِّ النَّفَّاثَاتِ فِي الْعُقَدِ ۝٤ وَمِنْ شَرِّ حَاسِدٍ إِذَا حَسَدَ ۝٥',
    'Qul a‘ūdzu birabbil-falaq. Min syarri mā khalaq. Wa min syarri ghāsiqin iżā waqab. Wa min syarrin-naffātsāti fil-‘uqad. Wa min syarri ḥāsidin iżā ḥasad.',
    'Katakanlah, aku berlindung kepada Tuhan yang menguasai subuh, dari kejahatan makhluk-Nya, dari kejahatan malam yang gelap, dari kejahatan para peniup pada buhul, dan dari kejahatan orang yang dengki ketika ia dengki.',
    'Al-Falaq',
  ),
  Nas: entry(
    'An-Nas',
    'قُلْ أَعُوذُ بِرَبِّ النَّاسِ ۝١ مَلِكِ النَّاسِ ۝٢ إِلَٰهِ النَّاسِ ۝٣ مِنْ شَرِّ الْوَسْوَاسِ الْخَنَّاسِ ۝٤ الَّذِي يُوَسْوِسُ فِي صُدُورِ النَّاسِ ۝٥ مِنَ الْجِنَّةِ وَالنَّاسِ ۝٦',
    'Qul a‘ūdzu birabbin-nās. Malikin-nās. Ilāhin-nās. Min syarril-waswāsil-khannās. Allażī yuwaswisu fī ṣudūrin-nās. Minal-jinnati wan-nās.',
    'Katakanlah, aku berlindung kepada Tuhan manusia, Raja manusia, sembahan manusia, dari kejahatan pembisik yang bersembunyi, yang membisikkan kejahatan ke dalam dada manusia, dari golongan jin dan manusia.',
    'An-Nas',
  ),
  ruku: entry(
    'Dzikir ruku’',
    'سُبْحَانَ رَبِّيَ الْعَظِيمِ',
    'Subḥāna rabbiyal-‘aẓīm',
    'Mahasuci Rabbku Yang Mahaagung.',
    'Muslim 772',
  ),
  tasmi: entry(
    'Bangkit dari ruku’',
    'سَمِعَ اللَّهُ لِمَنْ حَمِدَهُ',
    'Sami‘allāhu liman ḥamidah',
    'Allah mendengar orang yang memuji-Nya.',
    'Al-Bukhari 789',
  ),
  tahmid: entry(
    'Saat berdiri tegak',
    'رَبَّنَا لَكَ الْحَمْدُ',
    'Rabbanā lakal-ḥamd',
    'Wahai Rabb kami, bagi-Mu segala puji.',
    'Al-Bukhari 789',
  ),
  tahmidWa: entry(
    'Saat berdiri tegak',
    'رَبَّنَا وَلَكَ الْحَمْدُ',
    'Rabbanā wa lakal-ḥamd.',
    'Wahai Rabb kami, dan bagi-Mu segala puji.',
    'Al-Bukhari 735',
  ),
  tahmidPanjang: entry(
    'Saat berdiri tegak',
    'رَبَّنَا وَلَكَ الْحَمْدُ، حَمْدًا كَثِيرًا طَيِّبًا مُبَارَكًا فِيهِ',
    'Rabbanā wa lakal-ḥamd, ḥamdan kaṡīran ṭayyiban mubārakan fīh.',
    'Wahai Rabb kami, bagi-Mu segala puji, pujian yang banyak, baik, dan penuh berkah.',
    'Al-Bukhari 799',
  ),
  sujud: entry(
    'Dzikir sujud',
    'سُبْحَانَ رَبِّيَ الْأَعْلَى',
    'Subḥāna rabbiyal-a‘lā',
    'Mahasuci Rabbku Yang Mahatinggi.',
    'Muslim 772',
  ),
  doaSujud: entry(
    'Doa saat sujud',
    'اللَّهُمَّ اغْفِرْ لِي ذَنْبِي كُلَّهُ، دِقَّهُ وَجِلَّهُ، وَأَوَّلَهُ وَآخِرَهُ، وَعَلَانِيَتَهُ وَسِرَّهُ',
    'Allāhummaghfir lī żanbī kullah, diqqahū wa jillah, wa awwalahū wa ākhirah, wa ‘alāniyatahū wa sirrah.',
    'Ya Allah, ampunilah semua dosaku, yang kecil dan yang besar, yang awal dan yang akhir, yang tampak dan yang tersembunyi.',
    'Muslim 483',
  ),
  ampun: entry(
    'Di antara dua sujud',
    'رَبِّ اغْفِرْ لِي، رَبِّ اغْفِرْ لِي',
    'Rabbighfir lī, rabbighfir lī',
    'Wahai Rabbku, ampunilah aku. Wahai Rabbku, ampunilah aku.',
    'Abu Dawud 874',
  ),
  lain1: entry(
    'Ruku’ atau sujud',
    'سُبْحَانَكَ اللَّهُمَّ رَبَّنَا وَبِحَمْدِكَ، اللَّهُمَّ اغْفِرْ لِي',
    'Subḥānakallāhumma rabbanā wa biḥamdika, Allāhummaghfir lī',
    'Mahasuci Engkau, ya Allah, Rabb kami. Kami memuji-Mu. Ya Allah, ampunilah aku.',
    'Al-Bukhari 794',
  ),
  lain2: entry(
    'Ruku’ atau sujud',
    'سُبُّوحٌ قُدُّوسٌ رَبُّ الْمَلَائِكَةِ وَالرُّوحِ',
    'Subbūḥun quddūsun rabbul-malā’ikati war-rūḥ',
    'Mahasuci, Mahakudus, Tuhan para malaikat dan Jibril.',
    'Muslim 487a',
  ),
  tasyahud: entry(
    'Tasyahud',
    'التَّحِيَّاتُ لِلَّهِ وَالصَّلَوَاتُ وَالطَّيِّبَاتُ، السَّلَامُ عَلَيْكَ أَيُّهَا النَّبِيُّ وَرَحْمَةُ اللَّهِ وَبَرَكَاتُهُ، السَّلَامُ عَلَيْنَا وَعَلَى عِبَادِ اللَّهِ الصَّالِحِينَ، أَشْهَدُ أَنْ لَا إِلَٰهَ إِلَّا اللَّهُ، وَأَشْهَدُ أَنَّ مُحَمَّدًا عَبْدُهُ وَرَسُولُهُ',
    'At-taḥiyyātu lillāhi waṣ-ṣalawātu waṭ-ṭayyibāt. As-salāmu ‘alaika ayyuhan-nabiyyu wa raḥmatullāhi wa barakātuh. As-salāmu ‘alainā wa ‘alā ‘ibādillāhiṣ-ṣāliḥīn. Asyhadu an lā ilāha illallāh, wa asyhadu anna Muḥammadan ‘abduhū wa rasūluh.',
    'Segala penghormatan, shalat, dan kebaikan bagi Allah. Semoga keselamatan, rahmat, dan berkah Allah bagimu, wahai Nabi. Semoga keselamatan bagi kita dan para hamba Allah yang saleh. Aku bersaksi hanya Allah yang berhak disembah dan Muhammad adalah hamba dan utusan-Nya.',
    'Muslim 402a',
  ),
  tasyahudAbbas: entry(
    'Tasyahud',
    'التَّحِيَّاتُ الْمُبَارَكَاتُ الصَّلَوَاتُ الطَّيِّبَاتُ لِلَّهِ، السَّلَامُ عَلَيْكَ أَيُّهَا النَّبِيُّ وَرَحْمَةُ اللَّهِ وَبَرَكَاتُهُ، السَّلَامُ عَلَيْنَا وَعَلَى عِبَادِ اللَّهِ الصَّالِحِينَ، أَشْهَدُ أَنْ لَا إِلَٰهَ إِلَّا اللَّهُ، وَأَشْهَدُ أَنَّ مُحَمَّدًا رَسُولُ اللَّهِ',
    'At-taḥiyyātul-mubārakātuṣ-ṣalawātuṭ-ṭayyibātu lillāh. As-salāmu ‘alaika ayyuhan-nabiyyu wa raḥmatullāhi wa barakātuh. As-salāmu ‘alainā wa ‘alā ‘ibādillāhiṣ-ṣāliḥīn. Asyhadu an lā ilāha illallāh, wa asyhadu anna Muḥammadan rasūlullāh.',
    'Segala penghormatan yang penuh berkah, segala shalat, dan kebaikan adalah milik Allah. Semoga keselamatan, rahmat, dan berkah Allah bagimu, wahai Nabi. Semoga keselamatan bagi kita dan para hamba Allah yang saleh. Aku bersaksi bahwa hanya Allah yang berhak disembah dan Muhammad adalah utusan Allah.',
    'Muslim 403a',
  ),
  shalawat: entry(
    'Shalawat Ibrahimiyah',
    'اللَّهُمَّ صَلِّ عَلَى مُحَمَّدٍ وَعَلَى آلِ مُحَمَّدٍ، كَمَا صَلَّيْتَ عَلَى آلِ إِبْرَاهِيمَ، إِنَّكَ حَمِيدٌ مَجِيدٌ، اللَّهُمَّ بَارِكْ عَلَى مُحَمَّدٍ وَعَلَى آلِ مُحَمَّدٍ، كَمَا بَارَكْتَ عَلَى آلِ إِبْرَاهِيمَ، إِنَّكَ حَمِيدٌ مَجِيدٌ',
    'Allāhumma ṣalli ‘alā Muḥammadin wa ‘alā āli Muḥammad, kamā ṣallaita ‘alā āli Ibrāhīm, innaka ḥamīdun majīd. Allāhumma bārik ‘alā Muḥammadin wa ‘alā āli Muḥammad, kamā bārakta ‘alā āli Ibrāhīm, innaka ḥamīdun majīd.',
    'Ya Allah, limpahkan shalawat dan berkah kepada Muhammad dan keluarganya sebagaimana Engkau melimpahkan shalawat dan berkah kepada keluarga Ibrahim. Engkau Maha Terpuji, Mahamulia.',
    'Al-Bukhari 6357',
  ),
  shalawatPanjang: entry(
    'Shalawat Ibrahimiyah',
    'اللَّهُمَّ صَلِّ عَلَى مُحَمَّدٍ وَعَلَى آلِ مُحَمَّدٍ، كَمَا صَلَّيْتَ عَلَى إِبْرَاهِيمَ وَعَلَى آلِ إِبْرَاهِيمَ، إِنَّكَ حَمِيدٌ مَجِيدٌ، اللَّهُمَّ بَارِكْ عَلَى مُحَمَّدٍ وَعَلَى آلِ مُحَمَّدٍ، كَمَا بَارَكْتَ عَلَى إِبْرَاهِيمَ وَعَلَى آلِ إِبْرَاهِيمَ، إِنَّكَ حَمِيدٌ مَجِيدٌ',
    'Allāhumma ṣalli ‘alā Muḥammadin wa ‘alā āli Muḥammad, kamā ṣallaita ‘alā Ibrāhīma wa ‘alā āli Ibrāhīm, innaka ḥamīdun majīd. Allāhumma bārik ‘alā Muḥammadin wa ‘alā āli Muḥammad, kamā bārakta ‘alā Ibrāhīma wa ‘alā āli Ibrāhīm, innaka ḥamīdun majīd.',
    'Ya Allah, limpahkan shalawat kepada Muhammad dan keluarga Muhammad sebagaimana Engkau melimpahkannya kepada Ibrahim dan keluarga Ibrahim. Engkau Maha Terpuji, Mahamulia. Ya Allah, berkahilah Muhammad dan keluarga Muhammad sebagaimana Engkau memberkahi Ibrahim dan keluarga Ibrahim. Engkau Maha Terpuji, Mahamulia.',
    'Al-Bukhari 3370',
  ),
  doa: entry(
    'Doa sebelum salam',
    'اللَّهُمَّ إِنِّي أَعُوذُ بِكَ مِنْ عَذَابِ جَهَنَّمَ وَمِنْ عَذَابِ الْقَبْرِ وَمِنْ فِتْنَةِ الْمَحْيَا وَالْمَمَاتِ وَمِنْ شَرِّ فِتْنَةِ الْمَسِيحِ الدَّجَّالِ',
    'Allāhumma innī a‘ūdzu bika min ‘ażābi jahannama wa min ‘ażābil-qabri wa min fitnatil-maḥyā wal-mamāti wa min syarri fitnatil-masīḥid-dajjāl.',
    'Ya Allah, aku berlindung kepada-Mu dari siksa Jahanam, siksa kubur, ujian hidup dan mati, serta keburukan fitnah Dajjal.',
    'Muslim 588a',
  ),
  doaAmpunan: entry(
    'Doa sebelum salam',
    'اللَّهُمَّ إِنِّي ظَلَمْتُ نَفْسِي ظُلْمًا كَثِيرًا، وَلَا يَغْفِرُ الذُّنُوبَ إِلَّا أَنْتَ، فَاغْفِرْ لِي مَغْفِرَةً مِنْ عِنْدِكَ، وَارْحَمْنِي، إِنَّكَ أَنْتَ الْغَفُورُ الرَّحِيمُ',
    'Allāhumma innī ẓalamtu nafsī ẓulman kaṡīrā, wa lā yaghfiruż-żunūba illā anta, faghfir lī maghfiratan min ‘indika, warḥamnī, innaka antal-ghafūrur-raḥīm.',
    'Ya Allah, aku telah banyak menzalimi diriku. Hanya Engkau yang mengampuni dosa. Berilah aku ampunan dari sisi-Mu dan rahmatilah aku. Engkau Maha Pengampun, Maha Penyayang.',
    'Al-Bukhari 834',
  ),
  salam: entry(
    'Salam',
    'السَّلَامُ عَلَيْكُمْ وَرَحْمَةُ اللَّهِ',
    'As-salāmu ‘alaikum wa raḥmatullāh',
    'Semoga keselamatan dan rahmat Allah tercurah kepada kalian.',
    'Abu Dawud 996',
  ),
  istighfar: entry(
    'Istighfar sesudah shalat',
    'أَسْتَغْفِرُ اللَّهَ',
    'Astaghfirullāh',
    'Aku memohon ampun kepada Allah.',
    'Muslim 591',
  ),
  damai: entry(
    'Sesudah istighfar',
    'اللَّهُمَّ أَنْتَ السَّلَامُ وَمِنْكَ السَّلَامُ تَبَارَكْتَ ذَا الْجَلَالِ وَالْإِكْرَامِ',
    'Allāhumma antas-salām, wa minkas-salām, tabārakta żal-jalāli wal-ikrām.',
    'Ya Allah, Engkaulah sumber keselamatan dan dari-Mu keselamatan. Mahaberkah Engkau, Pemilik keagungan dan kemuliaan.',
    'Muslim 591',
  ),
  tasbih: entry('Tasbih', 'سُبْحَانَ اللَّهِ', 'Subḥānallāh', 'Mahasuci Allah.', 'Muslim 597a'),
  hamd: entry(
    'Tahmid',
    'الْحَمْدُ لِلَّهِ',
    'Al-ḥamdu lillāh',
    'Segala puji bagi Allah.',
    'Muslim 597a',
  ),
  tahlil: entry(
    'Tahlil',
    'لَا إِلَٰهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ، لَهُ الْمُلْكُ وَلَهُ الْحَمْدُ وَهُوَ عَلَى كُلِّ شَيْءٍ قَدِيرٌ',
    'Lā ilāha illallāhu waḥdahū lā syarīka lah, lahul-mulku wa lahul-ḥamdu wa huwa ‘alā kulli syai’in qadīr.',
    'Hanya Allah yang berhak disembah. Dia sendiri, tiada sekutu bagi-Nya. Milik-Nya kerajaan dan segala pujian. Dia Mahakuasa atas segala sesuatu.',
    'Muslim 597a',
  ),
}
export const afterWudu = [
  ['syahadat', 'Singkat'],
  ['syahadatPanjang', 'Lebih panjang'],
] as const
type Options = readonly (readonly [string, string])[]
// Alternatives belong to a card. They never change the number of steps,
// append another recitation, or turn an opening supplication into takbir.
const sharedDhikr = [
  ['lain1', 'Subḥānaka'],
  ['lain2', 'Subbūḥun'],
] as const
export const alternatives: Record<string, Options> = {
  syahadat: afterWudu,
  istiftah: [
    ['istiftah', 'Mohon dijauhkan dari dosa'],
    ['istiftahPujian', 'Pujian kepada Allah'],
  ],
  ruku: [['ruku', 'Tasbih rukuk'], ...sharedDhikr],
  sujud: [['sujud', 'Tasbih sujud'], ...sharedDhikr, ['doaSujud', 'Doa ampunan']],
  tahmid: [
    ['tahmid', 'Rabbanā laka'],
    ['tahmidWa', 'Rabbanā wa laka'],
    ['tahmidPanjang', 'Pujian panjang'],
  ],
  tasyahud: [
    ['tasyahud', 'Ibnu Mas‘ud'],
    ['tasyahudAbbas', 'Ibnu Abbas'],
  ],
  shalawat: [
    ['shalawat', 'Keluarga Ibrahim'],
    ['shalawatPanjang', 'Ibrahim dan keluarganya'],
  ],
  doa: [
    ['doa', 'Mohon perlindungan'],
    ['doaAmpunan', 'Mohon ampunan'],
  ],
}
export const readingGuide: Record<string, string> = {
  syahadat: 'Pilih satu lafaz syahadat.',
  istiftah: 'Setelah takbir pembuka, sebelum membaca Al-Fatihah.',
  tahmid: 'Saat berdiri tegak setelah rukuk.',
  ruku: 'Pelajari satu bacaan saat rukuk.',
  sujud: 'Pelajari satu bacaan saat sujud.',
  tasyahud: 'Pilih riwayat bersama guru.',
  shalawat: 'Setelah membaca tasyahud akhir.',
  doa: 'Pelajari doa ini setelah shalawat, sebelum salam.',
}
export const groups: Record<string, string[]> = {
  Wudhu: ['basmalah', 'syahadat'],
  Berdiri: ['takbir', 'istiftah', 'taawuz', 'fatihah', 'amin', 'pembuka', 'Ikhlas', 'Falaq', 'Nas'],
  'Ruku’ dan sujud': ['ruku', 'tasmi', 'tahmid', 'sujud', 'ampun'],
  'Tasyahud dan salam': ['tasyahud', 'shalawat', 'doa', 'salam'],
  'Setelah shalat': ['istighfar', 'damai'],
  'Bacaan lain': ['lain1', 'lain2'],
}
