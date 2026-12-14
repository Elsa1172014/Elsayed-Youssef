/**
 * Free-to-air TV channels at the Nilesat position (7°W: Nilesat 201/301 and Eutelsat 7 West A), as listed clear
 * (no encryption) on LyngSat and KingOfSat in December 2026. Encrypted packages (OSN, beIN, the BetaCrypt/Irdeto/
 * VideoGuard/VeriMatrix muxes) are not here. This list only names channels: a channel is added to a viewer's list
 * only when the free catalog already holds a public stream for it.
 *
 * Each line: "Name|CC|alias;alias". CC is the channel's country (blank when unknown). Groups are in display order, as the viewer asked: MBC first, then films and drama, sports, Egyptian channels, then the rest.
 */
export interface NilesatGroup { id: string; label: string; category: string; lines: string[] }

export const NILESAT_GROUPS: NilesatGroup[] = [
  { id: "mbc", label: "مجموعة MBC", category: "entertainment", lines: [
    "MBC 1|SA|MBC1;MBC One", "MBC 2|SA|", "MBC 3|SA|", "MBC 4|SA|", "MBC 5|SA|", "MBC Action|SA|", "MBC Max|SA|", "MBC Drama|SA|", "MBC Bollywood|SA|", "MBC Masr|SA|",
    "MBC Masr 2|SA|", "MBC Masr Drama|SA|", "MBC Iraq|SA|", "MBC Mood|SA|",
  ] },
  { id: "drama", label: "الأفلام والدراما", category: "movies", lines: [
    "Al Nahar Drama|EG|Al-Nahar Drama", "CBC Drama|EG|", "DMC Drama|EG|", "ON Drama|EG|", "Sada El Balad Drama|EG|Sada Elbalad Drama", "Al Hayat Musalsalat|EG|Alhayah Mosalsalat",
    "Al Shams Drama|EG|", "DMC Masraheyat|EG|", "PNC Drama|EG|", "PNC Drama 2|EG|", "PNC Film|EG|", "5 Movies|EG|5Movies", "Top Drama|EG|", "Top Zaman|EG|",
    "New Drama|EG|", "New Drama 2|EG|", "Alatwla Cinema|EG|", "Alatwla Drama|EG|", "Alatwla Hekayat|EG|", "El Khoulasa Cinema|EG|", "El Khoulasa Monawaat|EG|",
    "Alhwanem Drama|EG|", "Beit El Drama|EG|", "Rotana Cinema|SA|Rotana Cinema KSA", "Rotana Cinema Egypt|EG|Rotana Cinema Masr", "Rotana Classic|EG|", "Rotana Drama|SA|",
    "Thikrayat|SA|Thikrayat TV", "iFilm Arabic|IR|iFilm", "Zee Alwan|IN|", "Zee Alwan Egypt|IN|", "Lana TV|LB|Lana", "Prime TV|SY|",
  ] },
  { id: "sports", label: "الرياضة", category: "sports", lines: [
    "ON Sport|EG|On Sport 1;ON Sport HD;ON Time Sports;ON Time Sport", "ON Sport Max|EG|ON Sport Max HD", "ON Sport Plus|EG|ON Sport Plus HD;ON Sport 2", "Nile Sport|EG|Nile Sports",
    "Al Ahly TV|EG|Al Ahly", "Zamalek TV|EG|Zamalek Sports;Zamalek", "Al Kass One|QA|Al Kass;Alkass One;Al Kass 1", "Al Kass Two|QA|Alkass Two;Al Kass 2", "Al Kass Three|QA|Alkass Three;Al Kass 3",
    "Al Kass Four|QA|Alkass Four;Al Kass 4", "Al Kass Nine|QA|Alkass Nine", "Al Kass Ten|QA|Alkass Ten", "Abu Dhabi Sports 1|AE|Abu Dhabi Sports TV 1;AD Sports 1",
    "Abu Dhabi Sports 2|AE|Abu Dhabi Sports TV 2;AD Sports 2", "Yas TV|AE|Yas", "KSA Sport 1|SA|Saudi Sport 1;SSC 1 Free;KSA Sports 1", "KSA Sport 2|SA|Saudi Sport 2;KSA Sports 2",
    "KSA Sport 3|SA|KSA Sports 3;Saudi Sport 3", "Oman TV Sport|OM|Oman Sports TV;Oman TV Sports", "Oman TV Live|OM|Oman TV Mubashir", "Jordan Sport|JO|Jordan Sports Channel;Jordan Sports",
    "Libya Sport 1|LY|Libya Sport TV 1", "Libya Sport 2|LY|Libya Sport TV 2", "Arryadia|MA|Arryadia TNT", "Arryadia Olympics|MA|", "El Heddaf TV|DZ|El Heddaf",
    "Sport Plus|DZ|", "Red Bull TV|AT|", "Sports First|AU|", "Outdoor Channel|US|Outdoor Channel International", "World Fishing Network|CA|",
  ] },
  { id: "maspero", label: "التلفزيون المصري الرسمي", category: "general", lines: [
    "Egyptian TV|EG|Al Oula;El Oula;Egypt Channel 1;Channel 1 Egypt;Al Masriya Al Oula", "Egyptian TV 2|EG|Al Thania Egypt;Channel 2 Egypt;Egypt Channel 2",
    "Al Masriyah|EG|Al Masriya;Egyptian Satellite Channel;ESC", "Nile TV International|EG|Nile TV;Nile International", "Nile News|EG|", "Nile Life|EG|", "Nile Drama|EG|",
    "Nile Cinema|EG|", "Nile Comedy|EG|", "Nile Culture|EG|Nile Thakafeya", "Maspero Zaman|EG|", "Misr Al Zeraya|EG|Misr Al Zera3eya;Agriculture Egypt", "Qanaat 1|EG|Al Qahera;Cairo TV",
    "Qanaat 2|EG|", "Nile Education Channel|EG|Nile Educational", "Madrasetna 1|EG|Madrastna 1", "Madrasetna 2|EG|Madrastna 2", "Madrasetna 3|EG|Madrastna 3",
    "Egypt Quran Kareem|EG|Misr Quran Kareem;Egyptian Quran",
  ] },
  { id: "egypt", label: "قنوات مصرية عامة", category: "general", lines: [
    "Al Hayat|EG|Alhayah;Al Hayah;AlHayat TV", "Alhayah Alaan|EG|Al Hayat Alaan", "Alhayat We Alnas|EG|", "Al Nahar TV|EG|Al-Nahar TV;Al Nahar", "Al Nahar Life|EG|Al-Nahar Life",
    "CBC|EG|CBC Egypt", "Al Kahera Wal Nas|EG|Alkahera Walnas", "Al Kahera Wal Nas 2|EG|Al Kahera Wal Nas +2", "Sada El Balad|EG|Sada Elbalad", "Sada El Balad 2|EG|Sada Elbalad 2",
    "ON E|EG|ON Ent", "DMC|EG|DMC TV", "Ten|EG|Ten TV", "Al Mehwar|EG|El Mehwar;Al Mehwar TV", "Al Shams TV|EG|Al Shams", "Elnas TV|EG|Al Nas TV;El Nas", "Al Nada TV|EG|",
    "El Mahrousah TV|EG|Al Mahrousa", "Almasrawya TV|EG|Al Masrawya", "Al Sabah TV|EG|", "AlHadath Alyoum|EG|Al Hadath Al Youm", "Modern MTI|EG|Modern", "Hya TV|EG|Hya",
    "Mix One|EG|", "Mix TV|EG|Mix", "Mix Bel Araby|EG|", "Wanas TV|EG|Wanas", "Nawader TV|EG|Nawader", "El Waha|EG|Al Waha", "Alsay3da|EG|", "Cima Channel|EG|Cima",
    "ME Sat|EG|", "Al Janoub Al Youm|EG|", "Al Ganob|EG|", "North Africa TV|EG|", "Beity TV|SA|Beity",
  ] },
  { id: "news", label: "الأخبار", category: "news", lines: [
    "Extra News|EG|", "Extra Live|EG|", "Al Qahera News|EG|Alqahera News;Cairo News", "Al Ghad|EG|Alghad TV;Al Ghad TV", "Sky News Arabia|AE|Sky News Arabic",
    "Al Arabiya|AE|Alarabiya", "Al Hadath|AE|AlHadath", "BBC News Arabic|GB|BBC Arabic", "France 24 Arabic|FR|France 24 (in Arabic);France 24 Arabe", "RT Arabic|RU|Russia Today Arabic",
    "CGTN Arabic|CN|", "TRT Arabi|TR|TRT Arabic", "Al Araby TV|GB|Alaraby TV;Al Araby", "Al Araby 2|GB|Alaraby TV 2;Al Araby TV 2", "Al Mayadeen|LB|Al Mayadeen TV",
    "Al Mayadeen Plus|LB|", "Al Alam|IR|Alalam;Al Alam News", "Alsharqiya News|IQ|Al Sharqiya News", "Al Ekhbariya|SA|Ekhbariya TV;Al Ekhbariya TV", "Alikhbaria Syria|SY|Al Ikhbariya Syria;Syria News",
    "AL 24 News|DZ|AL24 News", "AL 24 News International|DZ|", "Echorouk News|DZ|Echorouk TV News", "Medi 1 TV Arabic|MA|Medi1 TV Arabic", "I News|IQ|iNEWS",
    "Iraq 24|IQ|", "Ava News|IQ|", "Kurdistan 24|IQ|", "Al Quds Today|PS|Al Quds Al Yawm", "Palestine Al Yawm|PS|Palestine Today", "Alkofiya TV|PS|Alkofiya",
    "Press TV|IR|", "CGTN|CN|", "CGTN Global Biz|CN|", "BBC News Middle East|GB|BBC World News", "TV5Monde Info|FR|", "RT News|RU|RT;Russia Today", "GB News|GB|",
  ] },
  { id: "kids", label: "الأطفال والأسرة", category: "kids", lines: [
    "Space Toon|AE|Spacetoon;Space Toon Arabic", "5 Kids|EG|5Kids", "4Kids|DZ|", "Cartoon Network Arabic|US|Cartoon Network Arabia", "Majid TV|AE|Majid", "Toyor Aljanah|JO|Toyor Al Janah",
    "Karameesh|JO|Karameesh TV", "Yaman Kids TV|YE|", "Kartoon Channel|US|", "Sat 7 Kids|CY|SAT-7 Kids", "Zarok TV|TR|Zarok TV Sorani",
  ] },
  { id: "religious", label: "القنوات الدينية", category: "religious", lines: [
    "Saudi Quran|SA|Al Quran Al Kareem;Quran TV;Saudi Quran TV", "Saudi Sunnah|SA|Sunna TV;Al Sunnah Al Nabawiyah", "Holy Quran Channel|SA|", "Qatar TV Holy Quran|QA|",
    "Al Rahma|EG|Al Rahma TV", "Azhari TV|JO|Azhari", "Alfath TV|EG|Al Fath", "Alfath Sonnah TV|EG|Al Fath Sonnah", "Al Majd|SA|Al-Majd Channel;Almajd", "Zad TV|SA|Zad",
    "Al Resalah|KW|Alresalah", "Riyad Al Salihin|JO|", "Al Basira TV|EG|Al Basira", "Al Hedaya TV|LY|", "Menhag TV|EG|", "El Moled|EG|", "Alburhan Roukia TV|EG|",
    "Taqwa Rawhaniat|LB|", "Mdeeh|EG|", "Alistiqama|OM|Al Istiqama TV", "Al Kawthar|IR|Alkawthar TV", "Al Iman TV|LB|Al-Iman TV", "Taha TV|LB|", "Al Sirat TV|LB|",
    "Thaqalayn TV|TR|", "Al Eshraq TV|IQ|", "Dua Channel|IQ|", "Nabaa TV|GB|", "Al Naeem TV|IQ|", "Imam Reza Channel|IR|Imam Reza International Channel", "Al Maaref TV|KW|",
    "Al Haqiqa|GB|", "Aghapy TV|EG|Aghapy", "Al Karma TV Family|US|Alkarma TV Family", "Al Karma TV Praise|US|", "Al Karma TV Discipleship|US|", "Al Kalema TV|US|",
    "Almagd TV|US|Al Magd", "The Grace TV|US|", "Noursat|LB|Nour Sat", "Sat 7 Arabic|CY|SAT-7 Arabic", "SBN Global|US|", "Angel TV Arabic|IN|", "Daystar TV|US|Daystar Arabic",
    "LuaLua TV|GB|", "TCTT|EG|", "MTA 3 Al Arabia|GB|MTA3", "KTO|FR|", "Supreme Master TV|TW|", "Hodhod Arabic TV|IR|",
  ] },
  { id: "variety", label: "المنوعات والموسيقى والطبخ", category: "entertainment", lines: [
    "Mazzika|EG|Mazzika 1", "Nogoum FM TV|EG|Nogoum FM", "Rotana Music|SA|Rotana Music Channel", "Rotana Clip|SA|", "Rotana Khalijiah|SA|Rotana Khaleejiah",
    "CBC Sofra|EG|", "PNC Food|EG|", "TV5Monde+ Chefs|FR|", "TV5Monde+ Voyage|FR|", "World Fashion Channel|RU|World Fashion Channel International", "Music India|IN|",
    "Wanasah TV|JO|Wanasah", "National Geographic Abu Dhabi|AE|Nat Geo Abu Dhabi", "KBS World|KR|", "WedoTV Big Stories|CH|", "Ayozat TV|GB|", "StoryChannel TV|EG|",
    "Forsa TV|EG|", "Al Qamar TV|EG|",
  ] },
  { id: "gulf", label: "الخليج", category: "general", lines: [
    "Saudi TV|SA|Saudi Channel 1;Al Saudiya;KSA 1", "SBC|SA|SBC TV", "Saudia Alaan|SA|Saudia Alaan TV", "Al Sahraa|SA|", "Oyoun Al Watan|SA|Oyoun AlWatan", "Qatar TV|QA|",
    "Qatar TV 2|QA|", "QBC|QA|", "Abu Dhabi TV|AE|", "Al Emarat TV|AE|Emarat TV", "Baynounah TV|AE|", "Ajman TV|AE|", "Oman TV|OM|", "Oman TV Culture|OM|Oman TV Cultural",
  ] },
  { id: "levant", label: "العراق والشام واليمن", category: "general", lines: [
    "Jordan TV|JO|Al Urdun;Jordan HD", "Roya TV|JO|Roya", "Al Mamlaka|JO|Almamlaka TV;Al Mamlaka TV", "Amman TV|JO|", "Jordan Amen|JO|Amen Jordan TV", "Dr Zrzr|JO|",
    "A TV|JO|", "Syrian TV|SY|Syria TV HD", "Syria TV|TR|", "Syria 2|SY|Syria 2 HD", "Alsouriya TV|SY|Al Souriya TV", "Al Thania|SY|Althania TV", "Al Alam Syria|SY|",
    "Palestine TV|PS|PSC;Palestinian Satellite Channel", "LBC Sat|LB|LBC International", "Alsharqiya|IQ|Al Sharqiya", "Baghdad TV|IQ|", "Al Rasheed TV|IQ|Al Rasheed",
    "Alsumaria|IQ|Al Sumaria", "UTV|IQ|UTV Iraq", "Dijlah TV|IQ|Dijlah", "Al Rabiaa TV|IQ|Al Rabiaa", "Alahad TV|IQ|Al Ahd", "Iraq Alhadath|IQ|", "1 Iraq TV|IQ|",
    "NTV Iraq|IQ|", "Al Salam TV|IQ|", "Alghadeer TV|IQ|Al Ghadeer", "Anbar TV|IQ|", "Afaq TV|IQ|", "Al Etejah TV|IQ|Al-Etejah TV", "Iraq Now|IQ|", "Al Janoub TV|IQ|",
    "Kurdistan TV|IQ|", "Rudaw|IQ|Rûdaw", "Zagros TV|IQ|", "Zagros 24|IQ|", "Payam TV|IQ|", "Bangawaz TV|IQ|", "Ronahi TV|SY|Ronahî TV", "Cira TV|DE|Çira TV",
    "TRT Kurdi|TR|TRT Kurdî", "Turkmeneli TV|IQ|Türkmeneli TV", "Sahar Kurdish|IR|Sahar TV Kurdish", "Almustakillah TV|GB|", "Yemen TV|YE|Al Yemen", "Aden TV|YE|Aden",
    "Saba TV|YE|", "Suhail TV|YE|", "Almahriah TV|YE|", "Yemen Today|YE|Yemen Today TV", "Yemen Shabab|YE|Yemen Shabab Channel", "Al Joumhouriyah TV|YE|Al Jomhoria",
    "Almasirah|YE|Almasirah TV", "Reef Yemen|YE|", "AIC TV|YE|", "Hadramout TV|YE|Hadhramaut TV;Hadramout Channel", "Al Saeedah TV Yemen|YE|Al Saeedah",
  ] },
  { id: "maghreb", label: "المغرب العربي والسودان", category: "general", lines: [
    "Libya Al Ahrar|LY|Libya Al-Ahrar TV", "Almasar TV|LY|Almasar", "Alwatania Libya|LY|Al Wataniya Libya", "Libya Alrasmia|LY|Libya Al Rasmia", "Libya Alhadath|LY|",
    "BN TV|LY|", "Watania 1|TN|El Watania 1", "Watania 2|TN|El Watania 2", "Elhiwar Ettounsi|TN|El Hiwar Ettounsi", "Tunisna TV|TN|", "Attessia TV|TN|Attessia",
    "Telvza TV|TN|", "Al Janoubiya TV|TN|", "Carthage+|TN|Carthage Plus", "Al Insen TV|TN|", "Hannibal TV|TN|", "Jawhara FM TV|TN|Jawhara TV", "Nessma|TN|Nessma Ejdida",
    "Echorouk TV|DZ|", "One TV|DZ|", "Bahia TV|DZ|", "El Hayat TV|DZ|", "El Djazair N1|DZ|El Djazaïr N1", "El Bilad TV|DZ|", "Samira TV|DZ|", "Ennahar TV|DZ|",
    "Zahra TV|DZ|", "Chebab TV|DZ|", "Canal Algerie|DZ|Canal Algérie", "TV4 Amazigh|DZ|TV 4 Amazigh", "TV5 Coran|DZ|TV 5 Coran", "TV6 Algeria|DZ|TV 6", "TV7 Algeria|DZ|TV 7",
    "TV8 Algeria|DZ|TV 8", "TV9 Algeria|DZ|TV 9", "Thalitha A3|DZ|", "Berbere TV|FR|Berbère TV", "Chaine Nord Africaine|DZ|Chaîne Nord-Africaine", "Al Aoula|MA|Al Aoula Inter",
    "2M|MA|2M Monde;2M TV", "Al Maghribia|MA|", "Athaqafia|MA|", "Assadissa|MA|", "Tamazight|MA|", "Laayoune TV|MA|", "Medi 1 TV Maghreb|MA|", "Chada TV|MA|",
    "Tele Maroc|MA|Télé Maroc", "M24 TV|MA|M24", "Sudan TV|SD|", "Tele Tchad|TD|Télé Tchad",
  ] },
  { id: "world", label: "قنوات دولية", category: "general", lines: [
    "TV5Monde Maghreb-Orient|FR|TV5 Monde Maghreb Orient", "EriTV|ER|EriPM",
  ] },
];

export interface NilesatEntry { group: NilesatGroup; name: string; country?: string; keys: string[]; order: number }

const STRIP = new Set(["tv", "hd", "sd", "fhd", "channel", "قناة", "the", "television", "sat"]);
/** Folds a channel name to a comparable key: no accents, case, punctuation, "TV"/"HD"/"channel" words or spaces. */
export function nameKey(name: string): string {
  return name
    .normalize("NFKD").replace(/[̀-ͯ]/g, "").toLowerCase()
    .replace(/\(.*?\)|\[.*?\]/g, " ")
    .replace(/[^\p{L}\p{N}+]+/gu, " ")
    .split(" ").filter((w) => w && !STRIP.has(w))
    .map((w) => (w === "sports" ? "sport" : w === "one" ? "1" : w === "two" ? "2" : w === "three" ? "3" : w === "four" ? "4" : w))
    .join("");
}

export function nilesatEntries(): NilesatEntry[] {
  const out: NilesatEntry[] = [];
  for (const group of NILESAT_GROUPS) for (const line of group.lines) {
    const [name = "", cc = "", aliases = ""] = line.split("|");
    const keys = [...new Set([name, ...aliases.split(";")].map((x) => x.trim()).filter(Boolean).map(nameKey).filter(Boolean))];
    out.push({ group, name, country: cc || undefined, keys, order: out.length });
  }
  return out;
}

/** Pairs each Nilesat channel with at most one catalog channel (same name key; same country when both are known). */
export function matchNilesat<T extends { id: string; name: string; country?: string }>(entries: NilesatEntry[], catalog: T[]): { entry: NilesatEntry; match?: T }[] {
  const byKey = new Map<string, T[]>();
  for (const c of catalog) {
    const k = nameKey(c.name);
    if (!k) continue;
    const list = byKey.get(k) ?? [];
    list.push(c);
    byKey.set(k, list);
  }
  const used = new Set<string>();
  return entries.map((entry) => {
    for (const k of entry.keys) {
      const hit = (byKey.get(k) ?? []).find((c) => !used.has(c.id) && (!entry.country || !c.country || c.country.toUpperCase() === entry.country));
      if (hit) { used.add(hit.id); return { entry, match: hit }; }
    }
    return { entry };
  });
}
