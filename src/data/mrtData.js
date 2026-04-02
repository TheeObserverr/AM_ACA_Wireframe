// Singapore MRT Data
// Lines, Stations, Segments

export const LINES = [
  { id: 'ewl', name: 'East West Line', color: '#009645', code: 'EWL' },
  { id: 'nsl', name: 'North South Line', color: '#d42e12', code: 'NSL' },
  { id: 'nel', name: 'North East Line', color: '#8f4199', code: 'NEL' },
  { id: 'ccl', name: 'Circle Line', color: '#fa9e0d', code: 'CCL' },
  { id: 'dtl', name: 'Downtown Line', color: '#005ec4', code: 'DTL' },
  { id: 'tel', name: 'Thomson-East Coast Line', color: '#9d5b25', code: 'TEL' },
]

// STATIONS keyed by stationId
export const STATIONS = {
  // ─── EWL ───────────────────────────────────────────
  EW1:  { id: 'EW1',  code: 'EW1',  name: 'Pasir Ris',         lineIds: ['ewl'],             coords: [1.3731, 103.9493] },
  EW2:  { id: 'EW2',  code: 'EW2',  name: 'Tampines',          lineIds: ['ewl','dtl'],       coords: [1.3536, 103.9453] },
  EW3:  { id: 'EW3',  code: 'EW3',  name: 'Simei',             lineIds: ['ewl'],             coords: [1.3434, 103.9527] },
  EW4:  { id: 'EW4',  code: 'EW4',  name: 'Tanah Merah',       lineIds: ['ewl'],             coords: [1.3273, 103.9462] },
  EW5:  { id: 'EW5',  code: 'EW5',  name: 'Bedok',             lineIds: ['ewl'],             coords: [1.3240, 103.9301] },
  EW6:  { id: 'EW6',  code: 'EW6',  name: 'Kembangan',         lineIds: ['ewl'],             coords: [1.3209, 103.9160] },
  EW7:  { id: 'EW7',  code: 'EW7',  name: 'Eunos',             lineIds: ['ewl'],             coords: [1.3197, 103.9028] },
  EW8:  { id: 'EW8',  code: 'EW8',  name: 'Paya Lebar',        lineIds: ['ewl','ccl'],       coords: [1.3180, 103.8924] },
  EW9:  { id: 'EW9',  code: 'EW9',  name: 'Aljunied',          lineIds: ['ewl'],             coords: [1.3161, 103.8829] },
  EW10: { id: 'EW10', code: 'EW10', name: 'Kallang',           lineIds: ['ewl'],             coords: [1.3114, 103.8712] },
  EW11: { id: 'EW11', code: 'EW11', name: 'Lavender',          lineIds: ['ewl'],             coords: [1.3073, 103.8629] },
  EW12: { id: 'EW12', code: 'EW12', name: 'Bugis',             lineIds: ['ewl','dtl'],       coords: [1.3009, 103.8566] },
  EW13: { id: 'EW13', code: 'EW13', name: 'City Hall',         lineIds: ['ewl','nsl'],       coords: [1.2930, 103.8521] },
  EW14: { id: 'EW14', code: 'EW14', name: 'Raffles Place',     lineIds: ['ewl','nsl'],       coords: [1.2837, 103.8516] },
  EW15: { id: 'EW15', code: 'EW15', name: 'Tanjong Pagar',     lineIds: ['ewl'],             coords: [1.2765, 103.8459] },
  EW16: { id: 'EW16', code: 'EW16', name: 'Outram Park',       lineIds: ['ewl','nel','tel'], coords: [1.2802, 103.8393] },
  EW17: { id: 'EW17', code: 'EW17', name: 'Tiong Bahru',       lineIds: ['ewl'],             coords: [1.2862, 103.8276] },
  EW18: { id: 'EW18', code: 'EW18', name: 'Redhill',           lineIds: ['ewl'],             coords: [1.2894, 103.8163] },
  EW19: { id: 'EW19', code: 'EW19', name: 'Queenstown',        lineIds: ['ewl'],             coords: [1.2945, 103.8061] },
  EW20: { id: 'EW20', code: 'EW20', name: 'Commonwealth',      lineIds: ['ewl'],             coords: [1.3026, 103.7985] },
  EW21: { id: 'EW21', code: 'EW21', name: 'Buona Vista',       lineIds: ['ewl','ccl'],       coords: [1.3071, 103.7900] },
  EW22: { id: 'EW22', code: 'EW22', name: 'Dover',             lineIds: ['ewl'],             coords: [1.3115, 103.7786] },
  EW23: { id: 'EW23', code: 'EW23', name: 'Clementi',          lineIds: ['ewl'],             coords: [1.3152, 103.7649] },
  EW24: { id: 'EW24', code: 'EW24', name: 'Jurong East',       lineIds: ['ewl','nsl'],       coords: [1.3333, 103.7423] },
  EW25: { id: 'EW25', code: 'EW25', name: 'Chinese Garden',    lineIds: ['ewl'],             coords: [1.3424, 103.7370] },
  EW26: { id: 'EW26', code: 'EW26', name: 'Lakeside',          lineIds: ['ewl'],             coords: [1.3443, 103.7212] },
  EW27: { id: 'EW27', code: 'EW27', name: 'Boon Lay',          lineIds: ['ewl'],             coords: [1.3385, 103.7060] },
  EW28: { id: 'EW28', code: 'EW28', name: 'Pioneer',           lineIds: ['ewl'],             coords: [1.3371, 103.6972] },
  EW29: { id: 'EW29', code: 'EW29', name: 'Joo Koon',          lineIds: ['ewl'],             coords: [1.3275, 103.6784] },

  // ─── NSL ───────────────────────────────────────────
  NS1:  { id: 'NS1',  code: 'NS1',  name: 'Jurong East',       lineIds: ['nsl','ewl'],       coords: [1.3333, 103.7423] },
  NS2:  { id: 'NS2',  code: 'NS2',  name: 'Bukit Batok',       lineIds: ['nsl'],             coords: [1.3495, 103.7497] },
  NS3:  { id: 'NS3',  code: 'NS3',  name: 'Bukit Gombak',      lineIds: ['nsl'],             coords: [1.3583, 103.7516] },
  NS4:  { id: 'NS4',  code: 'NS4',  name: 'Choa Chu Kang',     lineIds: ['nsl'],             coords: [1.3851, 103.7447] },
  NS5:  { id: 'NS5',  code: 'NS5',  name: 'Yew Tee',           lineIds: ['nsl'],             coords: [1.3969, 103.7473] },
  NS7:  { id: 'NS7',  code: 'NS7',  name: 'Kranji',            lineIds: ['nsl'],             coords: [1.4254, 103.7621] },
  NS8:  { id: 'NS8',  code: 'NS8',  name: 'Marsiling',         lineIds: ['nsl'],             coords: [1.4327, 103.7745] },
  NS9:  { id: 'NS9',  code: 'NS9',  name: 'Woodlands',         lineIds: ['nsl','tel'],       coords: [1.4369, 103.7866] },
  NS10: { id: 'NS10', code: 'NS10', name: 'Admiralty',         lineIds: ['nsl'],             coords: [1.4408, 103.8004] },
  NS11: { id: 'NS11', code: 'NS11', name: 'Sembawang',         lineIds: ['nsl'],             coords: [1.4493, 103.8195] },
  NS12: { id: 'NS12', code: 'NS12', name: 'Canberra',          lineIds: ['nsl'],             coords: [1.4430, 103.8295] },
  NS13: { id: 'NS13', code: 'NS13', name: 'Yishun',            lineIds: ['nsl'],             coords: [1.4294, 103.8352] },
  NS14: { id: 'NS14', code: 'NS14', name: 'Khatib',            lineIds: ['nsl'],             coords: [1.4173, 103.8329] },
  NS15: { id: 'NS15', code: 'NS15', name: 'Yio Chu Kang',      lineIds: ['nsl'],             coords: [1.3816, 103.8449] },
  NS16: { id: 'NS16', code: 'NS16', name: 'Ang Mo Kio',        lineIds: ['nsl'],             coords: [1.3700, 103.8499] },
  NS17: { id: 'NS17', code: 'NS17', name: 'Bishan',            lineIds: ['nsl','ccl'],       coords: [1.3510, 103.8487] },
  NS18: { id: 'NS18', code: 'NS18', name: 'Braddell',          lineIds: ['nsl'],             coords: [1.3403, 103.8468] },
  NS19: { id: 'NS19', code: 'NS19', name: 'Toa Payoh',         lineIds: ['nsl'],             coords: [1.3327, 103.8467] },
  NS20: { id: 'NS20', code: 'NS20', name: 'Novena',            lineIds: ['nsl'],             coords: [1.3204, 103.8437] },
  NS21: { id: 'NS21', code: 'NS21', name: 'Newton',            lineIds: ['nsl','dtl'],       coords: [1.3128, 103.8390] },
  NS22: { id: 'NS22', code: 'NS22', name: 'Orchard',           lineIds: ['nsl','tel'],       coords: [1.3043, 103.8320] },
  NS23: { id: 'NS23', code: 'NS23', name: 'Somerset',          lineIds: ['nsl'],             coords: [1.3003, 103.8388] },
  NS24: { id: 'NS24', code: 'NS24', name: 'Dhoby Ghaut',       lineIds: ['nsl','nel','ccl'], coords: [1.2985, 103.8459] },
  NS25: { id: 'NS25', code: 'NS25', name: 'City Hall',         lineIds: ['nsl','ewl'],       coords: [1.2930, 103.8521] },
  NS26: { id: 'NS26', code: 'NS26', name: 'Raffles Place',     lineIds: ['nsl','ewl'],       coords: [1.2837, 103.8516] },
  NS27: { id: 'NS27', code: 'NS27', name: 'Marina Bay',        lineIds: ['nsl','tel'],       coords: [1.2762, 103.8549] },
  NS28: { id: 'NS28', code: 'NS28', name: 'Marina South Pier', lineIds: ['nsl'],             coords: [1.2707, 103.8630] },

  // ─── NEL ───────────────────────────────────────────
  NE1:  { id: 'NE1',  code: 'NE1',  name: 'HarbourFront',      lineIds: ['nel','ccl'],       coords: [1.2653, 103.8203] },
  NE3:  { id: 'NE3',  code: 'NE3',  name: 'Outram Park',       lineIds: ['nel','ewl','tel'], coords: [1.2802, 103.8393] },
  NE4:  { id: 'NE4',  code: 'NE4',  name: 'Chinatown',         lineIds: ['nel','dtl'],       coords: [1.2846, 103.8434] },
  NE5:  { id: 'NE5',  code: 'NE5',  name: 'Clarke Quay',       lineIds: ['nel'],             coords: [1.2884, 103.8465] },
  NE6:  { id: 'NE6',  code: 'NE6',  name: 'Dhoby Ghaut',       lineIds: ['nel','nsl','ccl'], coords: [1.2985, 103.8459] },
  NE7:  { id: 'NE7',  code: 'NE7',  name: 'Little India',      lineIds: ['nel','dtl'],       coords: [1.3065, 103.8493] },
  NE8:  { id: 'NE8',  code: 'NE8',  name: 'Farrer Park',       lineIds: ['nel'],             coords: [1.3127, 103.8539] },
  NE9:  { id: 'NE9',  code: 'NE9',  name: 'Boon Keng',         lineIds: ['nel'],             coords: [1.3196, 103.8613] },
  NE10: { id: 'NE10', code: 'NE10', name: 'Potong Pasir',      lineIds: ['nel'],             coords: [1.3312, 103.8686] },
  NE11: { id: 'NE11', code: 'NE11', name: 'Woodleigh',         lineIds: ['nel'],             coords: [1.3395, 103.8710] },
  NE12: { id: 'NE12', code: 'NE12', name: 'Serangoon',         lineIds: ['nel','ccl'],       coords: [1.3495, 103.8733] },
  NE13: { id: 'NE13', code: 'NE13', name: 'Kovan',             lineIds: ['nel'],             coords: [1.3594, 103.8851] },
  NE14: { id: 'NE14', code: 'NE14', name: 'Hougang',           lineIds: ['nel'],             coords: [1.3714, 103.8926] },
  NE15: { id: 'NE15', code: 'NE15', name: 'Buangkok',          lineIds: ['nel'],             coords: [1.3830, 103.8938] },
  NE16: { id: 'NE16', code: 'NE16', name: 'Sengkang',          lineIds: ['nel'],             coords: [1.3915, 103.8954] },
  NE17: { id: 'NE17', code: 'NE17', name: 'Punggol',           lineIds: ['nel'],             coords: [1.4044, 103.9022] },

  // ─── CCL ───────────────────────────────────────────
  CC1:  { id: 'CC1',  code: 'CC1',  name: 'Dhoby Ghaut',       lineIds: ['ccl','nel','nsl'], coords: [1.2985, 103.8459] },
  CC2:  { id: 'CC2',  code: 'CC2',  name: 'Bras Basah',        lineIds: ['ccl'],             coords: [1.2967, 103.8502] },
  CC3:  { id: 'CC3',  code: 'CC3',  name: 'Esplanade',         lineIds: ['ccl'],             coords: [1.2934, 103.8556] },
  CC4:  { id: 'CC4',  code: 'CC4',  name: 'Promenade',         lineIds: ['ccl','dtl'],       coords: [1.2936, 103.8623] },
  CC5:  { id: 'CC5',  code: 'CC5',  name: 'Nicoll Highway',    lineIds: ['ccl'],             coords: [1.2996, 103.8636] },
  CC6:  { id: 'CC6',  code: 'CC6',  name: 'Stadium',           lineIds: ['ccl'],             coords: [1.3024, 103.8746] },
  CC7:  { id: 'CC7',  code: 'CC7',  name: 'Mountbatten',       lineIds: ['ccl'],             coords: [1.3065, 103.8829] },
  CC8:  { id: 'CC8',  code: 'CC8',  name: 'Dakota',            lineIds: ['ccl'],             coords: [1.3077, 103.8896] },
  CC9:  { id: 'CC9',  code: 'CC9',  name: 'Paya Lebar',        lineIds: ['ccl','ewl'],       coords: [1.3180, 103.8924] },
  CC10: { id: 'CC10', code: 'CC10', name: 'MacPherson',        lineIds: ['ccl','dtl'],       coords: [1.3263, 103.8887] },
  CC11: { id: 'CC11', code: 'CC11', name: 'Tai Seng',          lineIds: ['ccl'],             coords: [1.3351, 103.8871] },
  CC12: { id: 'CC12', code: 'CC12', name: 'Bartley',           lineIds: ['ccl'],             coords: [1.3408, 103.8804] },
  CC13: { id: 'CC13', code: 'CC13', name: 'Serangoon',         lineIds: ['ccl','nel'],       coords: [1.3495, 103.8733] },
  CC14: { id: 'CC14', code: 'CC14', name: 'Lorong Chuan',      lineIds: ['ccl'],             coords: [1.3514, 103.8637] },
  CC15: { id: 'CC15', code: 'CC15', name: 'Bishan',            lineIds: ['ccl','nsl'],       coords: [1.3510, 103.8487] },
  CC16: { id: 'CC16', code: 'CC16', name: 'Marymount',         lineIds: ['ccl'],             coords: [1.3480, 103.8390] },
  CC17: { id: 'CC17', code: 'CC17', name: 'Caldecott',         lineIds: ['ccl','tel'],       coords: [1.3371, 103.8325] },
  CC19: { id: 'CC19', code: 'CC19', name: 'Botanic Gardens',   lineIds: ['ccl','dtl'],       coords: [1.3224, 103.8157] },
  CC20: { id: 'CC20', code: 'CC20', name: 'Farrer Road',       lineIds: ['ccl'],             coords: [1.3173, 103.8073] },
  CC21: { id: 'CC21', code: 'CC21', name: 'Holland Village',   lineIds: ['ccl'],             coords: [1.3113, 103.7964] },
  CC22: { id: 'CC22', code: 'CC22', name: 'Buona Vista',       lineIds: ['ccl','ewl'],       coords: [1.3071, 103.7900] },
  CC23: { id: 'CC23', code: 'CC23', name: 'one-north',         lineIds: ['ccl'],             coords: [1.2993, 103.7869] },
  CC24: { id: 'CC24', code: 'CC24', name: 'Kent Ridge',        lineIds: ['ccl'],             coords: [1.2945, 103.7840] },
  CC25: { id: 'CC25', code: 'CC25', name: 'Haw Par Villa',     lineIds: ['ccl'],             coords: [1.2827, 103.7819] },
  CC26: { id: 'CC26', code: 'CC26', name: 'Pasir Panjang',     lineIds: ['ccl'],             coords: [1.2766, 103.7919] },
  CC27: { id: 'CC27', code: 'CC27', name: 'Labrador Park',     lineIds: ['ccl'],             coords: [1.2720, 103.8025] },
  CC28: { id: 'CC28', code: 'CC28', name: 'Telok Blangah',     lineIds: ['ccl'],             coords: [1.2729, 103.8095] },
  CC29: { id: 'CC29', code: 'CC29', name: 'HarbourFront',      lineIds: ['ccl','nel'],       coords: [1.2653, 103.8203] },

  // ─── DTL ───────────────────────────────────────────
  DT1:  { id: 'DT1',  code: 'DT1',  name: 'Bukit Panjang',     lineIds: ['dtl'],             coords: [1.3791, 103.7759] },
  DT2:  { id: 'DT2',  code: 'DT2',  name: 'Cashew',            lineIds: ['dtl'],             coords: [1.3699, 103.7766] },
  DT3:  { id: 'DT3',  code: 'DT3',  name: 'Hillview',          lineIds: ['dtl'],             coords: [1.3627, 103.7671] },
  DT5:  { id: 'DT5',  code: 'DT5',  name: 'Beauty World',      lineIds: ['dtl'],             coords: [1.3412, 103.7759] },
  DT6:  { id: 'DT6',  code: 'DT6',  name: 'King Albert Park',  lineIds: ['dtl'],             coords: [1.3347, 103.7834] },
  DT7:  { id: 'DT7',  code: 'DT7',  name: 'Sixth Avenue',      lineIds: ['dtl'],             coords: [1.3299, 103.7983] },
  DT8:  { id: 'DT8',  code: 'DT8',  name: 'Tan Kah Kee',       lineIds: ['dtl'],             coords: [1.3254, 103.8070] },
  DT9:  { id: 'DT9',  code: 'DT9',  name: 'Botanic Gardens',   lineIds: ['dtl','ccl'],       coords: [1.3224, 103.8157] },
  DT10: { id: 'DT10', code: 'DT10', name: 'Stevens',           lineIds: ['dtl','tel'],       coords: [1.3193, 103.8263] },
  DT11: { id: 'DT11', code: 'DT11', name: 'Newton',            lineIds: ['dtl','nsl'],       coords: [1.3128, 103.8390] },
  DT12: { id: 'DT12', code: 'DT12', name: 'Little India',      lineIds: ['dtl','nel'],       coords: [1.3065, 103.8493] },
  DT13: { id: 'DT13', code: 'DT13', name: 'Rochor',            lineIds: ['dtl'],             coords: [1.3031, 103.8543] },
  DT14: { id: 'DT14', code: 'DT14', name: 'Bugis',             lineIds: ['dtl','ewl'],       coords: [1.3009, 103.8566] },
  DT15: { id: 'DT15', code: 'DT15', name: 'Promenade',         lineIds: ['dtl','ccl'],       coords: [1.2936, 103.8623] },
  DT16: { id: 'DT16', code: 'DT16', name: 'Bayfront',          lineIds: ['dtl'],             coords: [1.2818, 103.8592] },
  DT17: { id: 'DT17', code: 'DT17', name: 'Downtown',          lineIds: ['dtl'],             coords: [1.2793, 103.8531] },
  DT18: { id: 'DT18', code: 'DT18', name: 'Telok Ayer',        lineIds: ['dtl'],             coords: [1.2822, 103.8473] },
  DT19: { id: 'DT19', code: 'DT19', name: 'Chinatown',         lineIds: ['dtl','nel'],       coords: [1.2846, 103.8434] },
  DT20: { id: 'DT20', code: 'DT20', name: 'Fort Canning',      lineIds: ['dtl'],             coords: [1.2905, 103.8443] },
  DT21: { id: 'DT21', code: 'DT21', name: 'Bencoolen',         lineIds: ['dtl'],             coords: [1.2975, 103.8499] },
  DT22: { id: 'DT22', code: 'DT22', name: 'Jalan Besar',       lineIds: ['dtl'],             coords: [1.3049, 103.8562] },
  DT23: { id: 'DT23', code: 'DT23', name: 'Bendemeer',         lineIds: ['dtl'],             coords: [1.3119, 103.8617] },
  DT24: { id: 'DT24', code: 'DT24', name: 'Geylang Bahru',     lineIds: ['dtl'],             coords: [1.3210, 103.8717] },
  DT25: { id: 'DT25', code: 'DT25', name: 'Mattar',            lineIds: ['dtl'],             coords: [1.3267, 103.8807] },
  DT26: { id: 'DT26', code: 'DT26', name: 'MacPherson',        lineIds: ['dtl','ccl'],       coords: [1.3263, 103.8887] },
  DT27: { id: 'DT27', code: 'DT27', name: 'Ubi',               lineIds: ['dtl'],             coords: [1.3243, 103.8967] },
  DT28: { id: 'DT28', code: 'DT28', name: 'Kaki Bukit',        lineIds: ['dtl'],             coords: [1.3348, 103.9036] },
  DT29: { id: 'DT29', code: 'DT29', name: 'Bedok North',       lineIds: ['dtl'],             coords: [1.3336, 103.9139] },
  DT30: { id: 'DT30', code: 'DT30', name: 'Bedok Reservoir',   lineIds: ['dtl'],             coords: [1.3333, 103.9280] },
  DT31: { id: 'DT31', code: 'DT31', name: 'Tampines West',     lineIds: ['dtl'],             coords: [1.3452, 103.9373] },
  DT32: { id: 'DT32', code: 'DT32', name: 'Tampines',          lineIds: ['dtl','ewl'],       coords: [1.3536, 103.9453] },
  DT33: { id: 'DT33', code: 'DT33', name: 'Tampines East',     lineIds: ['dtl'],             coords: [1.3571, 103.9560] },
  DT34: { id: 'DT34', code: 'DT34', name: 'Upper Changi',      lineIds: ['dtl'],             coords: [1.3419, 103.9616] },
  DT35: { id: 'DT35', code: 'DT35', name: 'Expo',              lineIds: ['dtl'],             coords: [1.3353, 103.9619] },

  // ─── TEL ───────────────────────────────────────────
  TE1:  { id: 'TE1',  code: 'TE1',  name: 'Woodlands North',   lineIds: ['tel'],             coords: [1.4481, 103.7827] },
  TE2:  { id: 'TE2',  code: 'TE2',  name: 'Woodlands',         lineIds: ['tel','nsl'],       coords: [1.4369, 103.7866] },
  TE3:  { id: 'TE3',  code: 'TE3',  name: 'Woodlands South',   lineIds: ['tel'],             coords: [1.4258, 103.7934] },
  TE4:  { id: 'TE4',  code: 'TE4',  name: 'Springleaf',        lineIds: ['tel'],             coords: [1.3999, 103.8117] },
  TE5:  { id: 'TE5',  code: 'TE5',  name: 'Lentor',            lineIds: ['tel'],             coords: [1.3892, 103.8220] },
  TE6:  { id: 'TE6',  code: 'TE6',  name: 'Mayflower',         lineIds: ['tel'],             coords: [1.3778, 103.8363] },
  TE7:  { id: 'TE7',  code: 'TE7',  name: 'Bright Hill',       lineIds: ['tel'],             coords: [1.3617, 103.8327] },
  TE8:  { id: 'TE8',  code: 'TE8',  name: 'Upper Thomson',     lineIds: ['tel'],             coords: [1.3516, 103.8337] },
  TE9:  { id: 'TE9',  code: 'TE9',  name: 'Caldecott',         lineIds: ['tel','ccl'],       coords: [1.3371, 103.8325] },
  TE11: { id: 'TE11', code: 'TE11', name: 'Stevens',           lineIds: ['tel','dtl'],       coords: [1.3193, 103.8263] },
  TE14: { id: 'TE14', code: 'TE14', name: 'Orchard Boulevard', lineIds: ['tel'],             coords: [1.2989, 103.8336] },
  TE15: { id: 'TE15', code: 'TE15', name: 'Orchard',           lineIds: ['tel','nsl'],       coords: [1.3043, 103.8320] },
  TE17: { id: 'TE17', code: 'TE17', name: 'Great World',       lineIds: ['tel'],             coords: [1.2921, 103.8231] },
  TE18: { id: 'TE18', code: 'TE18', name: 'Havelock',          lineIds: ['tel'],             coords: [1.2883, 103.8180] },
  TE19: { id: 'TE19', code: 'TE19', name: 'Outram Park',       lineIds: ['tel','ewl','nel'], coords: [1.2802, 103.8393] },
  TE20: { id: 'TE20', code: 'TE20', name: 'Maxwell',           lineIds: ['tel'],             coords: [1.2783, 103.8445] },
  TE22: { id: 'TE22', code: 'TE22', name: 'Marina Bay',        lineIds: ['tel','nsl'],       coords: [1.2762, 103.8549] },
}

// LINE_STATION_ORDER: lineId → array of stationIds in order
export const LINE_STATION_ORDER = {
  ewl: ['EW29','EW28','EW27','EW26','EW25','EW24','EW23','EW22','EW21','EW20','EW19','EW18','EW17','EW16','EW15','EW14','EW13','EW12','EW11','EW10','EW9','EW8','EW7','EW6','EW5','EW4','EW3','EW2','EW1'],
  nsl: ['NS1','NS2','NS3','NS4','NS5','NS7','NS8','NS9','NS10','NS11','NS12','NS13','NS14','NS15','NS16','NS17','NS18','NS19','NS20','NS21','NS22','NS23','NS24','NS25','NS26','NS27','NS28'],
  nel: ['NE1','NE3','NE4','NE5','NE6','NE7','NE8','NE9','NE10','NE11','NE12','NE13','NE14','NE15','NE16','NE17'],
  ccl: ['CC1','CC2','CC3','CC4','CC5','CC6','CC7','CC8','CC9','CC10','CC11','CC12','CC13','CC14','CC15','CC16','CC17','CC19','CC20','CC21','CC22','CC23','CC24','CC25','CC26','CC27','CC28','CC29'],
  dtl: ['DT1','DT2','DT3','DT5','DT6','DT7','DT8','DT9','DT10','DT11','DT12','DT13','DT14','DT15','DT16','DT17','DT18','DT19','DT20','DT21','DT22','DT23','DT24','DT25','DT26','DT27','DT28','DT29','DT30','DT31','DT32','DT33','DT34','DT35'],
  tel: ['TE1','TE2','TE3','TE4','TE5','TE6','TE7','TE8','TE9','TE11','TE14','TE15','TE17','TE18','TE19','TE20','TE22'],
}

// Generate SEGMENTS from LINE_STATION_ORDER
// Underground = roughly latitude < 1.325 for both endpoints (city center area)
function isUndergroundSegment(fromStation, toStation) {
  return fromStation.coords[0] < 1.325 && toStation.coords[0] < 1.325
}

const _segments = []
for (const [lineId, stationIds] of Object.entries(LINE_STATION_ORDER)) {
  for (let i = 0; i < stationIds.length - 1; i++) {
    const fromId = stationIds[i]
    const toId = stationIds[i + 1]
    const fromSt = STATIONS[fromId]
    const toSt = STATIONS[toId]
    if (!fromSt || !toSt) continue
    _segments.push({
      id: `${fromId}-${toId}`,
      lineId,
      fromId,
      toId,
      isUnderground: isUndergroundSegment(fromSt, toSt),
    })
  }
}

export const SEGMENTS = _segments

// Helper functions
export function getStationById(id) {
  return STATIONS[id] || null
}

export function getSegmentsForLine(lineId) {
  return SEGMENTS.filter(s => s.lineId === lineId)
}

export function getLineById(id) {
  return LINES.find(l => l.id === id) || null
}

// Convenience aliases for components that expect map-style lookups
export const STATION_MAP = STATIONS
export const LINE_MAP = Object.fromEntries(LINES.map(l => [l.id, { ...l, name: l.code }]))
