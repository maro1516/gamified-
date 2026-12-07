import type { ClimateZone, TimeOfDayId } from './weatherLogic';

export interface DiscoveryAction {
  id: string;
  keyBinding: 'Space' | 'E' | 'Q';
  label: string;
  shortHint: string;
  steerPrompt: string;
  xpReward: number;
}

export interface DarijaPhrase {
  latin: string;
  arabic: string;
  meaning: string;
  phonetic: string;
}

export interface MoroccanRegionInfo {
  id: string;
  name: string;
  arabicName: string;
  tagline: string;
  accentHex: string;
}

export interface PhotoStepWaypoint {
  id: string;
  title: string;
  caption: string;
  imagePath: string;
  recommendedTod?: TimeOfDayId;
  hotspotX: number;
  hotspotY: number;
  discoverySlot?: 0 | 1 | 2;
}

export interface MoroccanRealm {
  id: string;
  name: string;
  subtitle: string;
  regionId: string;
  region: string;
  category: 'Dunes' | 'Medinas' | 'Mountains' | 'Ocean' | 'Riads' | 'Kasbahs';
  coordinates: { lat: number; lng: number };
  climateZone: ClimateZone;
  bestTimeOfDay: TimeOfDayId;
  bestMonths: string;
  foundedEra: string;
  historicalFacts: [string, string, string];
  imagePath: string;
  panoramaPath: string;
  photoSteps: PhotoStepWaypoint[];
  accentHex: string;
  stampTitle: string;
  stampBadgeCode: string;
  localTip: string;
  itinerarySlug: string;
  darija: DarijaPhrase;
  worldPrompt: string;
  discoveries: [DiscoveryAction, DiscoveryAction, DiscoveryAction];
}

export const MOROCCAN_REGIONS: MoroccanRegionInfo[] = [
  {
    id: 'draa-tafilalet',
    name: 'Drâa-Tafilalet',
    arabicName: 'درعة تافيلالت',
    tagline: 'Sahara Dunes & Caravan Kasbahs',
    accentHex: '#B45309',
  },
  {
    id: 'marrakech-safi',
    name: 'Marrakech-Safi',
    arabicName: 'مراكش آسفي',
    tagline: 'Imperial Red Medina & Atlantic Ramparts',
    accentHex: '#9A3412',
  },
  {
    id: 'tanger-tetouan',
    name: 'Tanger-Tétouan-Al Hoceïma',
    arabicName: 'طنجة تطوان الحسيمة',
    tagline: 'Indigo Rif Peaks & Mediterranean Gate',
    accentHex: '#1D4ED8',
  },
  {
    id: 'fes-meknes',
    name: 'Fès-Meknès',
    arabicName: 'فاس مكناس',
    tagline: 'Zellige Artisans & Ancient Scholarship',
    accentHex: '#0F4C3A',
  },
  {
    id: 'rabat-sale',
    name: 'Rabat-Salé-Kénitra',
    arabicName: 'الرباط سلا القنيطرة',
    tagline: 'Royal Capital & Andalusian Citadels',
    accentHex: '#0E7490',
  },
  {
    id: 'souss-massa',
    name: 'Souss-Massa',
    arabicName: 'سوس ماسة',
    tagline: 'Argan Valleys & Crescent Atlantic Bay',
    accentHex: '#8C6A1C',
  },
];

export const MOROCCAN_REALMS: MoroccanRealm[] = [
  {
    id: 'sahara-merzouga',
    name: 'Erg Chebbi Dunes',
    subtitle: 'Merzouga · Sahara Gold',
    regionId: 'draa-tafilalet',
    region: 'Drâa-Tafilalet',
    category: 'Dunes',
    coordinates: { lat: 31.1497, lng: -3.9736 },
    climateZone: 'sahara',
    bestTimeOfDay: 'golden',
    bestMonths: 'October – April',
    foundedEra: '8th-Century Trans-Saharan Caravan Route',
    historicalFacts: [
      'Erg Chebbi rises up to 150 meters above the Tafilalet plains and served as a vital eastern landmark on medieval trans-Saharan gold and salt trails through Sijilmasa.',
      'Mineral-rich iron oxide coats each quartz grain, shifting the dune faces from pale saffron at dawn to burnt copper at sunset.',
      'Surrounding oasis villages such as Khamlia preserve Gnawa spiritual rhythms carried across desert routes centuries ago.',
    ],
    imagePath: '/src/assets/images/sahara_erg_chebbi_1796591706576.jpg',
    panoramaPath: '/src/assets/images/pano_sahara_dunes_1796596818664.jpg',
    photoSteps: [
      {
        id: 'sahara-step-0',
        title: 'Erg Chebbi Dune Crest',
        caption: 'Wind-rippled quartz sand ridge catching warm amber Sahara sunlight.',
        imagePath: '/src/assets/images/sahara_erg_chebbi_1796591706576.jpg',
        hotspotX: 52,
        hotspotY: 56,
      },
      {
        id: 'sahara-step-1',
        title: 'Lantern-Lit Berber Camp',
        caption: 'Woven red Moroccan carpets and pierced brass lanterns nestled inside the dune hollow.',
        imagePath: '/src/assets/images/step_sahara_berber_camp_1796597501865.jpg',
        hotspotX: 50,
        hotspotY: 58,
        discoverySlot: 0,
      },
      {
        id: 'sahara-step-2',
        title: 'Endless Sahara Horizon',
        caption: 'Sweeping sea of golden dunes stretching toward the Algerian border ridge.',
        imagePath: '/src/assets/images/pano_sahara_dunes_1796596818664.jpg',
        hotspotX: 64,
        hotspotY: 48,
        discoverySlot: 1,
      },
      {
        id: 'sahara-step-3',
        title: 'Starlight Desert Twilight',
        caption: 'Cooling sand under deep sapphire dusk skies.',
        imagePath: '/src/assets/images/step_sahara_berber_camp_1796597501865.jpg',
        recommendedTod: 'night',
        hotspotX: 38,
        hotspotY: 44,
        discoverySlot: 2,
      },
    ],
    accentHex: '#B45309',
    stampTitle: 'Star of Merzouga',
    stampBadgeCode: 'DRT-01',
    localTip:
      'Climb the eastern dune crest 30 minutes before sunset when sand cools underfoot.',
    itinerarySlug: 'https://moroccoaitour.com/guides/sahara-desert-trip',
    darija: {
      latin: 'Marhba bik',
      arabic: 'مرحبا بيك',
      meaning: 'Welcome to you',
      phonetic: 'MAR-hba beek',
    },
    worldPrompt:
      'Continuous first-person walking POV moving steadily forward along a sunlit golden-orange sand dune ridge in Erg Chebbi, Merzouga, Morocco at sunset. Crisp wind-rippled sand grains shift beneath each step, warm golden horizon ahead, natural physical footsteps in soft sand and desert breeze Foley only.',
    discoveries: [
      {
        id: 'sahara-camp',
        keyBinding: 'Space',
        label: 'Spot Berber Camp',
        shortHint: 'Reveal lantern-lit desert tents ahead',
        steerPrompt:
          'Walk forward over the dune crest revealing a warm lantern-lit Berber luxury camp nestled in the sandy hollow ahead with woven carpets.',
        xpReward: 60,
      },
      {
        id: 'sahara-caravan',
        keyBinding: 'E',
        label: 'Camel Caravan',
        shortHint: 'Guide a camel train along the ridge',
        steerPrompt:
          'A gentle caravan of dromedary camels walks peacefully across the adjacent golden sand ridge casting long sunset shadows.',
        xpReward: 50,
      },
      {
        id: 'sahara-twilight',
        keyBinding: 'Q',
        label: 'Dusk Starlight',
        shortHint: 'Shift sky into deep indigo twilight',
        steerPrompt:
          'Transition lighting smoothly into deep amber-indigo Sahara twilight with crisp desert stars emerging above the dunes.',
        xpReward: 50,
      },
    ],
  },
  {
    id: 'marrakech-medina',
    name: 'Marrakech Red Souk',
    subtitle: 'Jemaa el-Fnaa & Semmarine',
    regionId: 'marrakech-safi',
    region: 'Marrakech-Safi',
    category: 'Medinas',
    coordinates: { lat: 31.6295, lng: -7.9811 },
    climateZone: 'imperial',
    bestTimeOfDay: 'morning',
    bestMonths: 'March – May & Sept – Nov',
    foundedEra: 'Founded 1070 CE · Almoravid Capital',
    historicalFacts: [
      'Established in 1070 CE by Abu Bakr ibn Umar, Marrakech earned the title "Al-Hamra" (The Red City) from the sun-baked iron-rich rammed earth used in its 19-kilometer ramparts.',
      'The Koutoubia Mosque minaret (1195 CE) set the architectural blueprint for Almohad towers across Morocco and Andalusia, including Seville’s Giralda.',
      'Jemaa el-Fnaa’s evening storytelling, Gnawa music, and medicinal herb stalls were inscribed by UNESCO as Intangible Cultural Heritage in 2001.',
    ],
    imagePath: '/src/assets/images/marrakech_medina_souk_1796591708730.jpg',
    panoramaPath: '/src/assets/images/pano_medina_skyline_1796596819841.jpg',
    photoSteps: [
      {
        id: 'marrakech-step-0',
        title: 'Semmarine Reed Pergola',
        caption: 'Sunbeams slice through overhead cedarwood slats into the bustling red souk.',
        imagePath: '/src/assets/images/marrakech_medina_souk_1796591708730.jpg',
        hotspotX: 50,
        hotspotY: 52,
      },
      {
        id: 'marrakech-step-1',
        title: 'Brass Lanterns & Spice Cones',
        caption: 'Pierced brass filigree lamps illuminate woven baskets of saffron, paprika, and cumin.',
        imagePath: '/src/assets/images/step_marrakech_spices_lanterns_1796597503637.jpg',
        hotspotX: 32,
        hotspotY: 42,
        discoverySlot: 0,
      },
      {
        id: 'marrakech-step-2',
        title: 'Rahba Kedima Spice Market',
        caption: 'Warm terracotta walls lined with artisan copperware and handwoven Berber textiles.',
        imagePath: '/src/assets/images/step_marrakech_spices_lanterns_1796597503637.jpg',
        hotspotX: 28,
        hotspotY: 66,
        discoverySlot: 1,
      },
      {
        id: 'marrakech-step-3',
        title: 'Koutoubia & High Atlas Vista',
        caption: 'Terracotta medina rooftops stretching toward snow-capped High Atlas peaks.',
        imagePath: '/src/assets/images/pano_medina_skyline_1796596819841.jpg',
        hotspotX: 66,
        hotspotY: 38,
        discoverySlot: 2,
      },
    ],
    accentHex: '#9A3412',
    stampTitle: 'Lantern of Koutoubia',
    stampBadgeCode: 'MRS-02',
    localTip:
      'Follow the scent of cedarwood shavings north of Semmarine to watch master brass engravers at work.',
    itinerarySlug: 'https://moroccoaitour.com/guides/marrakech-in-3-days',
    darija: {
      latin: 'Shukran bzaf',
      arabic: 'شكرا بزاف',
      meaning: 'Thank you very much',
      phonetic: 'SHOO-kran b-ZAF',
    },
    worldPrompt:
      'Continuous first-person walking POV striding smoothly forward through a sunlit terracotta Marrakech medina souk passageway. Overhead latticed reed pergolas cast crisp geometric sunlight across hand-hammered brass lanterns, colorful Berber rugs, and stone cobbles, with natural footsteps on stone and quiet artisan metal-tapping Foley.',
    discoveries: [
      {
        id: 'marrakech-lanterns',
        keyBinding: 'Space',
        label: 'Illuminate Lanterns',
        shortHint: 'Kindle warm filigree brass lamps',
        steerPrompt:
          'Approach an alcove overflowing with pierced Moroccan brass lanterns glowing with warm golden filigree patterns across the clay walls.',
        xpReward: 60,
      },
      {
        id: 'marrakech-spices',
        keyBinding: 'E',
        label: 'Spice Bazaar',
        shortHint: 'Turn into Rahba Kedima spice cones',
        steerPrompt:
          'Walk into an open sunlit spice square lined with vibrant saffron, cumin, and rosebud cones in woven baskets.',
        xpReward: 50,
      },
      {
        id: 'marrakech-archway',
        keyBinding: 'Q',
        label: 'Cedar Archway',
        shortHint: 'Pass beneath carved horseshoe gate',
        steerPrompt:
          'Pass through a monumental carved cedarwood and plaster horseshoe archway opening onto a sunlit terracotta courtyard.',
        xpReward: 50,
      },
    ],
  },
  {
    id: 'chefchaouen-blue',
    name: 'Chefchaouen Alleys',
    subtitle: 'The Blue Pearl · Rif Mountains',
    regionId: 'tanger-tetouan',
    region: 'Tanger-Tétouan-Al Hoceïma',
    category: 'Mountains',
    coordinates: { lat: 35.1716, lng: -5.2697 },
    climateZone: 'rif',
    bestTimeOfDay: 'morning',
    bestMonths: 'April – June & Sept – Oct',
    foundedEra: 'Founded 1471 CE · Rif Mountain Kasbah',
    historicalFacts: [
      'Founded in 1471 by Moulay Ali ibn Rashid al-Alami as a mountain fortress, Chefchaouen takes its Amazigh name from the twin Rif peaks ("Chaouen" — the two horns) rising above town.',
      'Andalusian refugees settled here in the late 15th century, bringing whitewashed courtyards, terracotta roof tiles, and wrought-iron balconies.',
      'Walls are seasonally refreshed in limewash tinted with cobalt and ultramarine pigments, reflecting mountain light and cooling stone lanes.',
    ],
    imagePath: '/src/assets/images/chefchaouen_blue_alley_1796591710032.jpg',
    panoramaPath: '/src/assets/images/pano_rif_mountains_1796596818958.jpg',
    photoSteps: [
      {
        id: 'chaouen-step-0',
        title: 'Cobalt Medina Steps',
        caption: 'Powder-blue and ultramarine limewashed steps winding upward into the Rif.',
        imagePath: '/src/assets/images/chefchaouen_blue_alley_1796591710032.jpg',
        hotspotX: 50,
        hotspotY: 54,
      },
      {
        id: 'chaouen-step-1',
        title: 'Zellige Wall Fountain',
        caption: 'Traditional geometric tilework spring framed by terracotta pots of red geraniums.',
        imagePath: '/src/assets/images/step_chefchaouen_fountain_1796597503523.jpg',
        hotspotX: 52,
        hotspotY: 52,
        discoverySlot: 0,
      },
      {
        id: 'chaouen-step-2',
        title: 'Rif Peaks Terrace Overlook',
        caption: 'Emerald Rif mountain ridges misted above the blue-washed medina rooftops.',
        imagePath: '/src/assets/images/pano_rif_mountains_1796596818958.jpg',
        hotspotX: 68,
        hotspotY: 46,
        discoverySlot: 1,
      },
      {
        id: 'chaouen-step-3',
        title: 'Artisan Doorway & Blooms',
        caption: 'Studded cedar doors and hand-painted blue alcoves glowing in mountain light.',
        imagePath: '/src/assets/images/step_chefchaouen_fountain_1796597503523.jpg',
        hotspotX: 76,
        hotspotY: 58,
        discoverySlot: 2,
      },
    ],
    accentHex: '#1D4ED8',
    stampTitle: 'Indigo Arch of Chaouen',
    stampBadgeCode: 'TTA-03',
    localTip:
      'Visit Callejon El Asri right after 8:00 am for quiet cobalt steps and fresh mountain bread.',
    itinerarySlug: 'https://moroccoaitour.com/destinations',
    darija: {
      latin: 'Sbah lkhir',
      arabic: 'صباح الخير',
      meaning: 'Good morning',
      phonetic: 'SBAH el-KHEER',
    },
    worldPrompt:
      'Continuous first-person walking POV ascending a serene cobalt and powder-blue washed stone stepped alleyway in Chefchaouen, Morocco. Terracotta flowerpots with blooming geraniums line the blue walls, crisp Rif mountain morning light ahead, natural stone footsteps and trickling fountain water Foley.',
    discoveries: [
      {
        id: 'chaouen-fountain',
        keyBinding: 'Space',
        label: 'Zellige Wall Fountain',
        shortHint: 'Discover tiled mountain spring',
        steerPrompt:
          'Approach a traditional blue-and-white zellige tiled wall fountain with clear mountain spring water pouring into a stone basin.',
        xpReward: 60,
      },
      {
        id: 'chaouen-vista',
        keyBinding: 'E',
        label: 'Rif Terrace View',
        shortHint: 'Open onto panoramic mountain terrace',
        steerPrompt:
          'Step out onto an open blue-washed terrace overlooking terracotta rooftops and misty green Rif Mountain peaks.',
        xpReward: 50,
      },
      {
        id: 'chaouen-weavers',
        keyBinding: 'Q',
        label: 'Woven Djellabas',
        shortHint: 'Browse handloomed mountain textiles',
        steerPrompt:
          'Pass beside an artisan doorway displaying colorful handwoven Rif striped blankets and indigo wool textiles fluttering gently.',
        xpReward: 50,
      },
    ],
  },
  {
    id: 'essaouira-ramparts',
    name: 'Essaouira Ramparts',
    subtitle: 'Skala de la Ville · Atlantic Breeze',
    regionId: 'marrakech-safi',
    region: 'Marrakech-Safi',
    category: 'Ocean',
    coordinates: { lat: 31.5085, lng: -9.7595 },
    climateZone: 'atlantic-north',
    bestTimeOfDay: 'golden',
    bestMonths: 'April – October',
    foundedEra: 'Redesigned 1765 CE · Sultan Mohammed ben Abdallah',
    historicalFacts: [
      'Known historically as Mogador, Essaouira was commissioned in 1765 by Sultan Sidi Mohammed ben Abdallah with a fortified Vauban-inspired grid designed by architect Théodore Cornut.',
      'Its sandstone Skala de la Ville bastion houses a line of 18th-century bronze cannons crafted in Seville and Amsterdam.',
      'Steady Atlantic trade winds ("Alizee") shaped Essaouira into Morocco’s Gnaoua music sanctuary and wood-inlay (thuya burl) craft center.',
    ],
    imagePath: '/src/assets/images/essaouira_coastal_ramparts_1796591710693.jpg',
    panoramaPath: '/src/assets/images/pano_atlantic_coast_1796596819231.jpg',
    photoSteps: [
      {
        id: 'essaouira-step-0',
        title: 'Skala Sea Ramparts',
        caption: 'Golden sandstone battlements overlooking Mogador island and the Atlantic.',
        imagePath: '/src/assets/images/essaouira_coastal_ramparts_1796591710693.jpg',
        hotspotX: 48,
        hotspotY: 54,
      },
      {
        id: 'essaouira-step-1',
        title: 'Blue Boat Harbor & Bronze Cannons',
        caption: 'Historic 18th-century cannons guard the cobalt-blue wooden fishing fleet.',
        imagePath: '/src/assets/images/step_essaouira_harbor_fleet_1796597504436.jpg',
        hotspotX: 54,
        hotspotY: 60,
        discoverySlot: 0,
      },
      {
        id: 'essaouira-step-2',
        title: 'Atlantic Swell & Islets',
        caption: 'Trade-wind surf breaking along the fortified Mogador islets.',
        imagePath: '/src/assets/images/pano_atlantic_coast_1796596819231.jpg',
        hotspotX: 34,
        hotspotY: 56,
        discoverySlot: 1,
      },
      {
        id: 'essaouira-step-3',
        title: 'Whitewashed Harbor Gate',
        caption: 'Cobalt-shuttered medina walls catching amber golden-hour reflections.',
        imagePath: '/src/assets/images/essaouira_coastal_ramparts_1796591710693.jpg',
        hotspotX: 70,
        hotspotY: 42,
        discoverySlot: 2,
      },
    ],
    accentHex: '#0369A1',
    stampTitle: 'Trade Wind Astrolabe',
    stampBadgeCode: 'MRS-04',
    localTip:
      'Walk from Skala du Port to the northern bastion at low tide when gulls wheel above the blue fleet.',
    itinerarySlug: 'https://moroccoaitour.com/destinations',
    darija: {
      latin: 'Yallah نمشيو',
      arabic: 'يالله نمشيو',
      meaning: "Let's go explore",
      phonetic: 'YAL-lah nem-SHEEW',
    },
    worldPrompt:
      'Continuous first-person walking POV moving forward along the golden ochre stone crenellated sea ramparts of Essaouira, Morocco at golden hour. White Atlantic Ocean waves crash dramatically against coastal rocks on the left while cobalt-blue wooden fishing boats bob in the harbor ahead, crisp footsteps on stone and natural ocean surf Foley.',
    discoveries: [
      {
        id: 'essaouira-harbor',
        keyBinding: 'Space',
        label: 'Blue Boat Harbor',
        shortHint: 'Look out over wooden fishing fleet',
        steerPrompt:
          'Approach a circular stone watchtower overlooking dozens of vibrant cobalt-blue wooden fishing boats moored in the sunlit harbor.',
        xpReward: 60,
      },
      {
        id: 'essaouira-surf',
        keyBinding: 'E',
        label: 'Atlantic Spray',
        shortHint: 'Send golden sea spray across rocks',
        steerPrompt:
          'A powerful Atlantic swell breaks against the offshore sandstone islets sending sunlit sea mist rising past the ramparts.',
        xpReward: 50,
      },
      {
        id: 'essaouira-medina',
        keyBinding: 'Q',
        label: 'Whitewashed Gate',
        shortHint: 'Enter white-and-blue coastal medina',
        steerPrompt:
          'Turn through an arched sandstone fortress portal into a breezy whitewashed street with cobalt shutters.',
        xpReward: 50,
      },
    ],
  },
  {
    id: 'fes-riad',
    name: 'Fès Zellige Riad',
    subtitle: 'Fès el-Bali · Courtyard Sanctuary',
    regionId: 'fes-meknes',
    region: 'Fès-Meknès',
    category: 'Riads',
    coordinates: { lat: 34.0631, lng: -4.9778 },
    climateZone: 'imperial',
    bestTimeOfDay: 'morning',
    bestMonths: 'March – May & Sept – Nov',
    foundedEra: 'Founded 789 CE · Idriss I & Al-Qarawiyyin (859 CE)',
    historicalFacts: [
      'Fès el-Bali houses the University of al-Qarawiyyin, founded in 859 CE by Fatima al-Fihri and recognized as the world’s oldest continually operating degree-granting institution.',
      'Master maâlems cut hand-glazed clay tiles ("zellige") into stars and polygons using a traditional hammer (menqach), assembling geometric patterns face-down.',
      'With over 9,000 car-free alleys, Fès preserves medieval water-powered clocks, Chouara leather dye pits, and inward-facing cedar riads.',
    ],
    imagePath: '/src/assets/images/fes_riad_courtyard_1796591711383.jpg',
    panoramaPath: '/src/assets/images/pano_fes_courtyard_1796596819402.jpg',
    photoSteps: [
      {
        id: 'fes-step-0',
        title: 'Emerald Zellige Sanctuary',
        caption: 'Cool carved stucco arches framing a peaceful interior riad courtyard.',
        imagePath: '/src/assets/images/fes_riad_courtyard_1796591711383.jpg',
        hotspotX: 50,
        hotspotY: 54,
      },
      {
        id: 'fes-step-1',
        title: 'Silver Mint Tea & Marble Fountain',
        caption: 'Engraved Moroccan silver teapot beside the octagonal zellige marble basin.',
        imagePath: '/src/assets/images/step_fes_mint_tea_riad_1796597504197.jpg',
        hotspotX: 76,
        hotspotY: 56,
        discoverySlot: 0,
      },
      {
        id: 'fes-step-2',
        title: 'Fès el-Bali Roofs & Minarets',
        caption: 'Emerald glazed rooftops of al-Qarawiyyin rising across the ancient medina.',
        imagePath: '/src/assets/images/pano_fes_courtyard_1796596819402.jpg',
        hotspotX: 46,
        hotspotY: 44,
        discoverySlot: 1,
      },
      {
        id: 'fes-step-3',
        title: 'Carved Cedarwood Colonnade',
        caption: 'Intricate plasterwork and citrus planters glowing in afternoon atrium rays.',
        imagePath: '/src/assets/images/step_fes_mint_tea_riad_1796597504197.jpg',
        hotspotX: 28,
        hotspotY: 44,
        discoverySlot: 2,
      },
    ],
    accentHex: '#0F4C3A',
    stampTitle: 'Fountain of Qarawiyyin',
    stampBadgeCode: 'FMK-05',
    localTip:
      'Traditional riads face inward around a citrus courtyard, keeping rooms cool even in midsummer.',
    itinerarySlug: 'https://moroccoaitour.com',
    darija: {
      latin: 'Atay b naanaa',
      arabic: 'أتاي بالنعناع',
      meaning: 'Mint tea',
      phonetic: 'ah-TAY b-naa-NAA',
    },
    worldPrompt:
      'Continuous first-person walking POV stepping smoothly across a tranquil traditional Moroccan riad courtyard in Fes. Intricate emerald green and ochre geometric zellige tilework, carved stucco arches, cedarwood mashrabiya balconies, and a central marble fountain with rippling water, crisp footsteps on marble tile and gentle fountain water Foley.',
    discoveries: [
      {
        id: 'fes-mint-tea',
        keyBinding: 'Space',
        label: 'Silver Mint Tea Tray',
        shortHint: 'Reveal engraved teapot by fountain',
        steerPrompt:
          'Walk toward a low carved cedar table beside the marble fountain set with a gleaming silver Moroccan teapot and colorful tea glasses.',
        xpReward: 60,
      },
      {
        id: 'fes-rooftop',
        keyBinding: 'E',
        label: 'Sunlight Beams',
        shortHint: 'Cast warm afternoon rays into patio',
        steerPrompt:
          'Warm golden afternoon sunbeams angle down through the open riad atrium illuminating the emerald zellige tiles and orange blossoms.',
        xpReward: 50,
      },
      {
        id: 'fes-salon',
        keyBinding: 'Q',
        label: 'Carved Cedar Salon',
        shortHint: 'Step toward ornate stucco archway',
        steerPrompt:
          'Advance through the grand horseshoe archway into a sunlit courtyard gallery adorned with intricate carved plaster and brass lamps.',
        xpReward: 50,
      },
    ],
  },
  {
    id: 'ait-benhaddou',
    name: 'Aït Benhaddou Ksar',
    subtitle: 'Ounila Valley · Earthen Citadel',
    regionId: 'draa-tafilalet',
    region: 'Drâa-Tafilalet',
    category: 'Kasbahs',
    coordinates: { lat: 31.047, lng: -7.1319 },
    climateZone: 'sahara',
    bestTimeOfDay: 'dawn',
    bestMonths: 'March – May & Oct – Nov',
    foundedEra: '11th–17th Century Pre-Saharan Fortified Village',
    historicalFacts: [
      'Positioned along the ancient caravan trail linking the Sahara to Marrakech via the Tizi n’Tichka pass, this UNESCO World Heritage ksar is built entirely from compacted earth, straw, and wood.',
      'Corner watchtowers feature geometric mudbrick relief motifs designed both to cast cooling shade and signify family lineages.',
      'At the summit stands the collective granary (agadir), where oasis communities stored grain, almonds, and deeds safely above flood plains.',
    ],
    imagePath: '/src/assets/images/ait_benhaddou_kasbah_1796595542084.jpg',
    panoramaPath: '/src/assets/images/pano_kasbah_valley_1796596820279.jpg',
    photoSteps: [
      {
        id: 'ait-step-0',
        title: 'Earthen Ksar Approach',
        caption: 'UNESCO fortified mudbrick towers rising above the pre-Saharan plains.',
        imagePath: '/src/assets/images/ait_benhaddou_kasbah_1796595542084.jpg',
        hotspotX: 50,
        hotspotY: 50,
      },
      {
        id: 'ait-step-1',
        title: 'Summit Agadir Archway',
        caption: 'Sun-baked earthen steps climbing past geometric mudbrick reliefs to the granary.',
        imagePath: '/src/assets/images/step_ait_kasbah_summit_1796597505202.jpg',
        hotspotX: 68,
        hotspotY: 36,
        discoverySlot: 0,
      },
      {
        id: 'ait-step-2',
        title: 'Ounila Valley Date Palm Oasis',
        caption: 'Lush green palm groves winding beside desert mesas and ancient caravan tracks.',
        imagePath: '/src/assets/images/pano_kasbah_valley_1796596820279.jpg',
        hotspotX: 44,
        hotspotY: 56,
        discoverySlot: 1,
      },
      {
        id: 'ait-step-3',
        title: 'Geometric Mudbrick Watchtowers',
        caption: 'Hand-pressed clay and straw relief bands casting sharp sunrise shadows.',
        imagePath: '/src/assets/images/step_ait_kasbah_summit_1796597505202.jpg',
        hotspotX: 28,
        hotspotY: 38,
        discoverySlot: 2,
      },
    ],
    accentHex: '#B45309',
    stampTitle: 'Agadir Crest of Ounila',
    stampBadgeCode: 'DRT-06',
    localTip:
      'Cross the stepping-stone river footbridge at sunrise to watch clay towers ignite in warm amber light.',
    itinerarySlug: 'https://moroccoaitour.com/guides/ait-benhaddou',
    darija: {
      latin: 'Bsaha',
      arabic: 'بالصحة',
      meaning: 'To your health / Enjoy',
      phonetic: 'b-SAH-ha',
    },
    worldPrompt:
      'Continuous first-person walking POV ascending a sun-warmed earthen stone pathway through the terraced mudbrick towers of Ait Benhaddou ksar overlooking palm groves and the Ounila river valley in Morocco at sunrise, realistic gravel footsteps and desert wind Foley only.',
    discoveries: [
      {
        id: 'ait-agadir',
        keyBinding: 'Space',
        label: 'Summit Agadir Gate',
        shortHint: 'Reach the hilltop fortified granary',
        steerPrompt:
          'Climb to the sunlit summit earthen granary gateway revealing panoramic views across the palm oasis and Atlas foothills.',
        xpReward: 60,
      },
      {
        id: 'ait-caravan-bridge',
        keyBinding: 'E',
        label: 'Ounila River Crossing',
        shortHint: 'Look across palm-lined valley bridge',
        steerPrompt:
          'Look down toward the sunlit stone river crossing lined with date palms and ochre clay kasbah walls.',
        xpReward: 50,
      },
      {
        id: 'ait-relief',
        keyBinding: 'Q',
        label: 'Mudbrick Reliefs',
        shortHint: 'Inspect geometric earthen towers',
        steerPrompt:
          'Walk beside towering mudbrick kasbah facades patterned with traditional geometric reliefs catching warm angled sunlight.',
        xpReward: 50,
      },
    ],
  },
  {
    id: 'rabat-oudayas',
    name: 'Kasbah of the Udayas',
    subtitle: 'Rabat · Hassan Tower Estuary',
    regionId: 'rabat-sale',
    region: 'Rabat-Salé-Kénitra',
    category: 'Ocean',
    coordinates: { lat: 34.0315, lng: -6.8361 },
    climateZone: 'atlantic-north',
    bestTimeOfDay: 'morning',
    bestMonths: 'April – June & Sept – Nov',
    foundedEra: '1150 CE Almohad Ribat & 12th-Century Hassan Tower',
    historicalFacts: [
      'Built by the Almohad dynasty in the 12th century over the Bou Regreg river mouth, the Kasbah of the Udayas takes its name from an Arab-Berber garrison stationed under Sultan Moulay Ismail.',
      'Its monumental Bab Oudaia sandstone gate displays scalloped floral arabesques carved in 1195 CE by the same master masons behind Hassan Tower.',
      'Inside the citadel, indigo-and-white Andalusian alleys lead to Morocco’s oldest café terrace overlooking the Atlantic surf.',
    ],
    imagePath: '/src/assets/images/rabat_udayas_tower_1796595541616.jpg',
    panoramaPath: '/src/assets/images/pano_atlantic_coast_1796596819231.jpg',
    photoSteps: [
      {
        id: 'rabat-step-0',
        title: 'Andalusian Citadel Lane',
        caption: 'Indigo-and-whitewashed cobbles framed by bougainvillea in the 12th-century citadel.',
        imagePath: '/src/assets/images/rabat_udayas_tower_1796595541616.jpg',
        hotspotX: 50,
        hotspotY: 50,
      },
      {
        id: 'rabat-step-1',
        title: 'Estuary & Atlantic Terrace',
        caption: 'Overlooking the Bou Regreg river mouth meeting crisp Atlantic breakers.',
        imagePath: '/src/assets/images/pano_atlantic_coast_1796596819231.jpg',
        hotspotX: 48,
        hotspotY: 54,
        discoverySlot: 0,
      },
      {
        id: 'rabat-step-2',
        title: 'Zellige Spring Courtyard',
        caption: 'Cool Andalusian blue stone steps and fountain courtyard tucked inside the walls.',
        imagePath: '/src/assets/images/step_chefchaouen_fountain_1796597503523.jpg',
        hotspotX: 52,
        hotspotY: 52,
        discoverySlot: 1,
      },
      {
        id: 'rabat-step-3',
        title: 'Almohad Sandstone Bastion',
        caption: 'Warm carved sandstone overlooking the royal estuary at dusk.',
        imagePath: '/src/assets/images/step_essaouira_harbor_fleet_1796597504436.jpg',
        hotspotX: 36,
        hotspotY: 48,
        discoverySlot: 2,
      },
    ],
    accentHex: '#0E7490',
    stampTitle: 'Estuary Seal of Rabat',
    stampBadgeCode: 'RSK-07',
    localTip:
      'Sip mint tea with almond kaab el ghazal pastries on Café Maure terrace overlooking Salé.',
    itinerarySlug: 'https://moroccoaitour.com/destinations',
    darija: {
      latin: 'Labas alik',
      arabic: 'لاباس عليك',
      meaning: 'How are you doing?',
      phonetic: 'la-BAS ah-LEEK',
    },
    worldPrompt:
      'Continuous first-person walking POV strolling down a bright white-and-blue painted cobblestone alleyway inside the Kasbah of the Udayas in Rabat Morocco framed by pink bougainvillea blossoms toward the sunlit Atlantic estuary and distant Hassan Tower, gentle stone footsteps and ocean breeze Foley.',
    discoveries: [
      {
        id: 'rabat-terrace',
        keyBinding: 'Space',
        label: 'Andalusian Sea Terrace',
        shortHint: 'Open onto river-mouth ocean overlook',
        steerPrompt:
          'Step onto a sunlit sandstone terrace overlooking the Atlantic surf meeting the Bou Regreg estuary and Hassan Tower skyline.',
        xpReward: 60,
      },
      {
        id: 'rabat-garden',
        keyBinding: 'E',
        label: 'Bitter Orange Courtyard',
        shortHint: 'Enter Andalusian citadel gardens',
        steerPrompt:
          'Turn through a carved horseshoe archway into a tranquil Andalusian courtyard filled with fragrant bitter-orange trees and zellige paths.',
        xpReward: 50,
      },
      {
        id: 'rabat-gate',
        keyBinding: 'Q',
        label: 'Bab Oudaia Arch',
        shortHint: 'Admire Almohad carved stone portal',
        steerPrompt:
          'Approach the monumental ochre sandstone Almohad archway covered in intricate geometric sebka stone carvings.',
        xpReward: 50,
      },
    ],
  },
  {
    id: 'agadir-oufella',
    name: 'Agadir Oufella & Bay',
    subtitle: 'Souss-Massa · Crescent Coastline',
    regionId: 'souss-massa',
    region: 'Souss-Massa',
    category: 'Ocean',
    coordinates: { lat: 30.4278, lng: -9.6197 },
    climateZone: 'atlantic-south',
    bestTimeOfDay: 'golden',
    bestMonths: 'Year-Round · Peak Mar – Nov',
    foundedEra: '1540 CE Saadian Hilltop Citadel',
    historicalFacts: [
      'Constructed in 1540 CE by Sultan Mohammed ech-Cheikh of the Saadian dynasty atop a 236-meter limestone promontory to overlook the Souss harbor.',
      'Agadir Oufella stands at the western edge of the UNESCO-protected Argan Biosphere Reserve, the only native habitat of the argan tree on Earth.',
      'The bay enjoys over 300 sunlit days annually, sheltered by the foothills of the Anti-Atlas.',
    ],
    imagePath: '/src/assets/images/agadir_oufella_coast_1796595541970.jpg',
    panoramaPath: '/src/assets/images/pano_atlantic_coast_1796596819231.jpg',
    photoSteps: [
      {
        id: 'agadir-step-0',
        title: 'Saadian Hilltop Citadel',
        caption: 'Crenellated 1540 CE limestone ramparts above the nine-kilometer golden bay.',
        imagePath: '/src/assets/images/agadir_oufella_coast_1796595541970.jpg',
        hotspotX: 50,
        hotspotY: 52,
      },
      {
        id: 'agadir-step-1',
        title: 'Souss Marina & Fishing Fleet',
        caption: 'Cobalt-blue boats anchored below ancient sandstone fortress walls.',
        imagePath: '/src/assets/images/step_essaouira_harbor_fleet_1796597504436.jpg',
        hotspotX: 56,
        hotspotY: 60,
        discoverySlot: 0,
      },
      {
        id: 'agadir-step-2',
        title: 'Argan Coast Horizon',
        caption: 'Anti-Atlas headland meeting sparkling turquoise Atlantic swells.',
        imagePath: '/src/assets/images/pano_atlantic_coast_1796596819231.jpg',
        hotspotX: 38,
        hotspotY: 52,
        discoverySlot: 1,
      },
      {
        id: 'agadir-step-3',
        title: 'Amber Citadel Sunset',
        caption: 'Warm golden light across the restored Agadir Oufella battlements.',
        imagePath: '/src/assets/images/agadir_oufella_coast_1796595541970.jpg',
        recommendedTod: 'golden',
        hotspotX: 46,
        hotspotY: 44,
        discoverySlot: 2,
      },
    ],
    accentHex: '#8C6A1C',
    stampTitle: 'Crest of Souss-Massa',
    stampBadgeCode: 'SSM-08',
    localTip:
      'Ride up before golden hour to watch the nine-kilometer crescent beach curve into the Atlantic mist.',
    itinerarySlug: 'https://moroccoaitour.com/destinations',
    darija: {
      latin: 'Zwin bzaf',
      arabic: 'زوين بزاف',
      meaning: 'Very beautiful',
      phonetic: 'ZWEEN b-ZAF',
    },
    worldPrompt:
      'Continuous first-person walking POV walking along the restored crenellated sandstone battlements of Agadir Oufella hilltop kasbah overlooking the sweeping golden crescent beach and sparkling blue Atlantic bay in Morocco at late afternoon, stone footsteps and coastal breeze Foley.',
    discoveries: [
      {
        id: 'agadir-bastion',
        keyBinding: 'Space',
        label: 'Saadian Bay Overlook',
        shortHint: 'Survey the 9km golden crescent shore',
        steerPrompt:
          'Walk to the western crenellated bastion overlooking the sweeping crescent bay and fishing marina glistening below.',
        xpReward: 60,
      },
      {
        id: 'agadir-argan',
        keyBinding: 'E',
        label: 'Argan Coast Horizon',
        shortHint: 'Gaze north toward Anti-Atlas coves',
        steerPrompt:
          'Turn along the sunlit fortress ridge toward dramatic coastal cliffs meeting turquoise Atlantic swells.',
        xpReward: 50,
      },
      {
        id: 'agadir-lantern',
        keyBinding: 'Q',
        label: 'Sunset Citadel Light',
        shortHint: 'Bathe limestone walls in amber dusk',
        steerPrompt:
          'Warm amber sunset light bathes the crenellated kasbah towers as harbor lights begin twinkling along the bay below.',
        xpReward: 50,
      },
    ],
  },
];
