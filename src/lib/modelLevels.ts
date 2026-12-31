/**
 * How strong each public model is, in words a customer understands, and what it
 * is good for, in the site's nine languages. The chat site keeps the same file
 * (app/lib/modelLevels.ts): change both together.
 */
export type Level = 1 | 2 | 3 | 4;
export type LevelLang = "en" | "ar" | "sq" | "fr" | "de" | "es" | "it" | "tr" | "pt";

const LEVEL_OF: Record<string, Level> = {
  "pulse.core.swift": 1,
  "pulse.core.flow": 2, "pulse.core.prime": 2, "pulse.core.zenith": 2, "pulse.nexus.insight": 2, "pulse.nova.aurora": 2,
  "pulse.nexus.fusion": 3, "pulse.nexus.horizon": 3, "pulse.nexus.summit": 3,
  "pulse.nova.nebula": 3, "pulse.nova.stellar": 3, "pulse.nova.cosmos": 3,
  "pulse.quantum.vector": 4, "pulse.quantum.catalyst": 4, "pulse.quantum.apex": 4, "pulse.quantum.singularity": 4,
};
const ORDER = Object.keys(LEVEL_OF);
export const LEVELS: Level[] = [1, 2, 3, 4];
export const DEFAULT_MODEL_ID = "pulse.core.flow";
/** Where someone starts: the everyday model. */
export const defaultModel = <T extends { id: string }>(models: T[]): T => models.find((m) => m.id === DEFAULT_MODEL_ID) ?? models[0];
/** One choice per level, for the short list. */
export const QUICK_IDS = ["pulse.core.swift", "pulse.core.flow", "pulse.nexus.summit", "pulse.quantum.singularity"];

/** A model added later has no level here yet: its family gives one. */
export const levelOf = (id: string, group?: string | null): Level =>
  LEVEL_OF[id] ?? (({ core: 2, nexus: 3, nova: 3, quantum: 4 } as Record<string, Level>)[group ?? ""] ?? 2);

export const byLevel = <T extends { id: string }>(models: T[], groupOf: (m: T) => string | null | undefined): { level: Level; models: T[] }[] => {
  const place = (m: T) => { const i = ORDER.indexOf(m.id); return i < 0 ? 99 : i; };
  return LEVELS.map((level) => ({
    level, models: models.filter((m) => levelOf(m.id, groupOf(m)) === level).sort((a, b) => place(a) - place(b)),
  })).filter((g) => g.models.length);
};

/** The short list; the model in use is always on it. */
export const quickModels = <T extends { id: string }>(models: T[], selectedId: string | undefined, groupOf: (m: T) => string | null | undefined): T[] => {
  const short = models.filter((m) => QUICK_IDS.includes(m.id) || m.id === selectedId);
  return byLevel(short.length ? short : models, groupOf).flatMap((g) => g.models);
};

interface Copy { choose: string; all: string; back: string; level: [string, string, string, string]; note: [string, string, string, string]; model: string[] }

// `model` follows the order of LEVEL_OF
const COPY: Record<LevelLang, Copy> = {
  en: {
    choose: "Choose a model", all: "All models", back: "Back",
    level: ["Fast", "Balanced", "Advanced", "Strongest"],
    note: ["Instant replies, lightest usage", "Everyday work, normal usage", "Thinks deeper, higher usage", "Thinks longest, highest usage"],
    model: ["Quick questions, short replies", "Best for most chats", "Writing, summaries, translation", "Everyday, with more thought first", "Work, messages and planning", "Ideas and creative writing",
      "Long documents, many sources", "Careful analysis, clear writing", "Complex, multi-step work", "Large creative projects", "Long, polished writing", "Research, writing and analysis",
      "Step-by-step problem solving", "Deep analysis, hard decisions", "The hardest problems, takes its time", "Our most capable model"],
  },
  ar: {
    choose: "اختار الموديل", all: "كل الموديلات", back: "رجوع",
    level: ["سريع", "متوازن", "متقدم", "الأقوى"],
    note: ["رد فوري، أقل استهلاك", "للاستخدام اليومي، استهلاك عادي", "تفكير أعمق، استهلاك أعلى", "أطول تفكير، أعلى استهلاك"],
    model: ["أسئلة سريعة وردود قصيرة", "الأنسب لمعظم المحادثات", "كتابة وتلخيص وترجمة", "يومي، ويفكر أكتر قبل الرد", "شغل ومراسلات وتنظيم", "أفكار وكتابة إبداعية",
      "مستندات طويلة ومصادر كتير", "تحليل هادي وكتابة مرتبة", "شغل معقد بخطوات كتير", "مشاريع إبداعية كبيرة", "نصوص طويلة بأسلوب راقي", "بحث وكتابة وتحليل مع بعض",
      "حل المسائل خطوة بخطوة", "تحليل عميق وقرارات صعبة", "أصعب المسائل، وبياخد وقته", "أقوى موديل عندنا"],
  },
  sq: {
    choose: "Zgjidh modelin", all: "Të gjitha modelet", back: "Kthehu",
    level: ["I shpejtë", "I balancuar", "I avancuar", "Më i forti"],
    note: ["Përgjigje e menjëhershme, përdorim minimal", "Për çdo ditë, përdorim normal", "Mendon më thellë, përdorim më i lartë", "Mendon më gjatë, përdorimi më i lartë"],
    model: ["Pyetje të shpejta, përgjigje të shkurtra", "Më i miri për shumicën e bisedave", "Shkrim, përmbledhje, përkthim", "Për çdo ditë, me më shumë mendim", "Punë, mesazhe dhe planifikim", "Ide dhe shkrim krijues",
      "Dokumente të gjata, shumë burime", "Analizë e kujdesshme, shkrim i qartë", "Punë komplekse me shumë hapa", "Projekte të mëdha krijuese", "Shkrim i gjatë dhe i rafinuar", "Kërkim, shkrim dhe analizë",
      "Zgjidhje problemesh hap pas hapi", "Analizë e thellë, vendime të vështira", "Problemet më të vështira, me kohën e vet", "Modeli ynë më i aftë"],
  },
  fr: {
    choose: "Choisir un modèle", all: "Tous les modèles", back: "Retour",
    level: ["Rapide", "Équilibré", "Avancé", "Le plus puissant"],
    note: ["Réponse immédiate, usage minimal", "Au quotidien, usage normal", "Réflexion plus poussée, usage plus élevé", "Réflexion la plus longue, usage maximal"],
    model: ["Questions rapides, réponses courtes", "Idéal pour la plupart des discussions", "Rédaction, résumés, traduction", "Au quotidien, avec plus de réflexion", "Travail, messages et organisation", "Idées et écriture créative",
      "Longs documents, sources multiples", "Analyse soignée, écriture claire", "Travail complexe en plusieurs étapes", "Grands projets créatifs", "Textes longs et soignés", "Recherche, rédaction et analyse",
      "Résolution de problèmes pas à pas", "Analyse approfondie, décisions difficiles", "Les problèmes les plus durs, sans se presser", "Notre modèle le plus performant"],
  },
  de: {
    choose: "Modell wählen", all: "Alle Modelle", back: "Zurück",
    level: ["Schnell", "Ausgewogen", "Fortgeschritten", "Am stärksten"],
    note: ["Sofortige Antwort, geringster Verbrauch", "Für jeden Tag, normaler Verbrauch", "Denkt gründlicher, höherer Verbrauch", "Denkt am längsten, höchster Verbrauch"],
    model: ["Schnelle Fragen, kurze Antworten", "Ideal für die meisten Chats", "Schreiben, Zusammenfassen, Übersetzen", "Für jeden Tag, denkt mehr nach", "Arbeit, Nachrichten und Planung", "Ideen und kreatives Schreiben",
      "Lange Dokumente, viele Quellen", "Sorgfältige Analyse, klare Texte", "Komplexe Arbeit in vielen Schritten", "Große kreative Projekte", "Lange, ausgefeilte Texte", "Recherche, Texte und Analyse",
      "Probleme Schritt für Schritt lösen", "Tiefe Analyse, schwere Entscheidungen", "Die schwersten Probleme, nimmt sich Zeit", "Unser leistungsfähigstes Modell"],
  },
  es: {
    choose: "Elige un modelo", all: "Todos los modelos", back: "Volver",
    level: ["Rápido", "Equilibrado", "Avanzado", "El más potente"],
    note: ["Respuesta inmediata, consumo mínimo", "Para el día a día, consumo normal", "Piensa más a fondo, mayor consumo", "Piensa más tiempo, consumo máximo"],
    model: ["Preguntas rápidas, respuestas cortas", "Ideal para la mayoría de los chats", "Redacción, resúmenes y traducción", "Para el día a día, piensa un poco más", "Trabajo, mensajes y planificación", "Ideas y escritura creativa",
      "Documentos largos, muchas fuentes", "Análisis cuidadoso, escritura clara", "Trabajo complejo de varios pasos", "Grandes proyectos creativos", "Textos largos y cuidados", "Investigación, redacción y análisis",
      "Resuelve problemas paso a paso", "Análisis profundo, decisiones difíciles", "Los problemas más difíciles, con su tiempo", "Nuestro modelo más capaz"],
  },
  it: {
    choose: "Scegli un modello", all: "Tutti i modelli", back: "Indietro",
    level: ["Veloce", "Bilanciato", "Avanzato", "Il più potente"],
    note: ["Risposta immediata, consumo minimo", "Per ogni giorno, consumo normale", "Ragiona più a fondo, consumo maggiore", "Ragiona più a lungo, consumo massimo"],
    model: ["Domande veloci, risposte brevi", "Ideale per la maggior parte delle chat", "Scrittura, riassunti e traduzione", "Per ogni giorno, riflette di più", "Lavoro, messaggi e pianificazione", "Idee e scrittura creativa",
      "Documenti lunghi, molte fonti", "Analisi attenta, scrittura chiara", "Lavoro complesso in più passaggi", "Grandi progetti creativi", "Testi lunghi e curati", "Ricerca, scrittura e analisi",
      "Risolve problemi passo dopo passo", "Analisi profonda, decisioni difficili", "I problemi più difficili, con calma", "Il nostro modello più capace"],
  },
  tr: {
    choose: "Model seç", all: "Tüm modeller", back: "Geri",
    level: ["Hızlı", "Dengeli", "Gelişmiş", "En güçlü"],
    note: ["Anında yanıt, en az kullanım", "Günlük işler, normal kullanım", "Daha derin düşünür, daha çok kullanım", "En uzun düşünür, en yüksek kullanım"],
    model: ["Hızlı sorular, kısa yanıtlar", "Çoğu sohbet için en uygunu", "Yazı, özet ve çeviri", "Günlük, yanıttan önce daha çok düşünür", "İş, mesajlar ve planlama", "Fikirler ve yaratıcı yazı",
      "Uzun belgeler, çok kaynak", "Dikkatli analiz, açık anlatım", "Çok adımlı karmaşık işler", "Büyük yaratıcı projeler", "Uzun ve özenli metinler", "Araştırma, yazı ve analiz",
      "Adım adım problem çözme", "Derin analiz, zor kararlar", "En zor problemler, acele etmez", "En yetenekli modelimiz"],
  },
  pt: {
    choose: "Escolher um modelo", all: "Todos os modelos", back: "Voltar",
    level: ["Rápido", "Equilibrado", "Avançado", "O mais potente"],
    note: ["Resposta imediata, consumo mínimo", "Para o dia a dia, consumo normal", "Pensa mais a fundo, maior consumo", "Pensa mais tempo, consumo máximo"],
    model: ["Perguntas rápidas, respostas curtas", "Ideal para a maioria das conversas", "Escrita, resumos e tradução", "Para o dia a dia, pensa um pouco mais", "Trabalho, mensagens e planeamento", "Ideias e escrita criativa",
      "Documentos longos, muitas fontes", "Análise cuidada, escrita clara", "Trabalho complexo em vários passos", "Grandes projetos criativos", "Textos longos e cuidados", "Pesquisa, escrita e análise",
      "Resolve problemas passo a passo", "Análise profunda, decisões difíceis", "Os problemas mais difíceis, sem pressa", "O nosso modelo mais capaz"],
  },
};

export const levelLang = (codes: readonly (string | undefined)[]): LevelLang => {
  for (const code of codes) {
    const lang = (code ?? "").toLowerCase().split("-")[0];
    if (lang in COPY) return lang as LevelLang;
  }
  return "en";
};

export const levelCopy = (lang: string) => {
  const c = COPY[lang as LevelLang] ?? COPY.en;
  return {
    choose: c.choose, all: c.all, back: c.back,
    level: (l: Level) => c.level[l - 1],
    note: (l: Level) => c.note[l - 1],
    /** What a model is good for; one this file does not know keeps the server's words. */
    model: (id: string, fallback?: string | null) => c.model[ORDER.indexOf(id)] ?? fallback ?? "",
  };
};
