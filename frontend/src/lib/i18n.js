export const LANGUAGES = [
  { code: "en", label: "English" },
  { code: "zu", label: "isiZulu" },
  { code: "xh", label: "isiXhosa" },
  { code: "st", label: "Sesotho" },
  { code: "tn", label: "Setswana" },
  { code: "af", label: "Afrikaans" },
  { code: "nso", label: "Sepedi" },
  { code: "ss", label: "siSwati" },
  { code: "ts", label: "Xitsonga" },
  { code: "ve", label: "Tshivenda" },
  { code: "nr", label: "isiNdebele" },
];

const COPY = {
  en: {
    tagline: "Teaching Township Mothers and Girls to Code",
    startLearning: "Start Learning",
    login: "Login",
    mission: "Empowering women with practical digital skills and confidence.",
  },
  zu: {
    tagline: "Sifundisa omama namantombazane ase lokishini ukubhala ikhodi",
    startLearning: "Qala Ukufunda",
    login: "Ngena",
    mission: "Sinika abesifazane amakhono edijithali nokuzethemba.",
  },
  xh: {
    tagline: "Sifundisa oomama namantombazana ukubhala ikhowudi",
    startLearning: "Qalisa Ukufunda",
    login: "Ngena",
    mission: "Sakha izakhono zedijithali kubasetyhini noluntu.",
  },
  st: {
    tagline: "Re ruta bo mme le banana ho etsa coding",
    startLearning: "Qala ho Ithuta",
    login: "Kena",
    mission: "Re matlafatsa basadi ka bokgoni ba dijithale.",
  },
  tn: {
    tagline: "Re ruta bomme le basetsana go dira coding",
    startLearning: "Simolola go Ithuta",
    login: "Tsena",
    mission: "Re matlafatsa basadi ka bokgoni jwa digital.",
  },
};

export const getCopy = (lang) => COPY[lang] || COPY.en;

export const labelForLanguage = (code) =>
  LANGUAGES.find((lang) => lang.code === code)?.label || "English";
