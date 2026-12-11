"use strict";
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);
var i18n_exports = {};
__export(i18n_exports, {
  join: () => join,
  t: () => t
});
module.exports = __toCommonJS(i18n_exports);
const WORDS = {
  "Scan for devices": {
    en: "Scan for devices",
    de: "Nach Ger\xE4ten suchen",
    ru: "\u041F\u043E\u0438\u0441\u043A \u0443\u0441\u0442\u0440\u043E\u0439\u0441\u0442\u0432",
    pt: "Procurar dispositivos",
    nl: "Zoeken naar apparaten",
    fr: "Rechercher des appareils",
    it: "Cerca dispositivi",
    es: "Buscar dispositivos",
    pl: "Szukaj urz\u0105dze\u0144",
    uk: "\u041F\u043E\u0448\u0443\u043A \u043F\u0440\u0438\u0441\u0442\u0440\u043E\u0457\u0432",
    "zh-cn": "\u641C\u7D22\u8BBE\u5907"
  },
  "Scan duration (s)": {
    en: "Scan duration in seconds (empty: %s)",
    de: "Suchdauer in Sekunden (leer: %s)",
    ru: "\u0414\u043B\u0438\u0442\u0435\u043B\u044C\u043D\u043E\u0441\u0442\u044C \u043F\u043E\u0438\u0441\u043A\u0430 \u0432 \u0441\u0435\u043A\u0443\u043D\u0434\u0430\u0445 (\u043F\u0443\u0441\u0442\u043E: %s)",
    pt: "Dura\xE7\xE3o da procura em segundos (vazio: %s)",
    nl: "Zoekduur in seconden (leeg: %s)",
    fr: "Dur\xE9e de la recherche en secondes (vide : %s)",
    it: "Durata della ricerca in secondi (vuoto: %s)",
    es: "Duraci\xF3n de la b\xFAsqueda en segundos (vac\xEDo: %s)",
    pl: "Czas wyszukiwania w sekundach (puste: %s)",
    uk: "\u0422\u0440\u0438\u0432\u0430\u043B\u0456\u0441\u0442\u044C \u043F\u043E\u0448\u0443\u043A\u0443 \u0432 \u0441\u0435\u043A\u0443\u043D\u0434\u0430\u0445 (\u043F\u043E\u0440\u043E\u0436\u043D\u044C\u043E: %s)",
    "zh-cn": "\u641C\u7D22\u65F6\u957F\uFF08\u79D2\uFF0C\u7559\u7A7A\uFF1A%s\uFF09"
  },
  Scanning: {
    en: "Scanning for BLE devices\u2026",
    de: "Suche nach BLE-Ger\xE4ten\u2026",
    ru: "\u041F\u043E\u0438\u0441\u043A BLE-\u0443\u0441\u0442\u0440\u043E\u0439\u0441\u0442\u0432\u2026",
    pt: "A procurar dispositivos BLE\u2026",
    nl: "Zoeken naar BLE-apparaten\u2026",
    fr: "Recherche d\u2019appareils BLE\u2026",
    it: "Ricerca di dispositivi BLE\u2026",
    es: "Buscando dispositivos BLE\u2026",
    pl: "Wyszukiwanie urz\u0105dze\u0144 BLE\u2026",
    uk: "\u041F\u043E\u0448\u0443\u043A BLE-\u043F\u0440\u0438\u0441\u0442\u0440\u043E\u0457\u0432\u2026",
    "zh-cn": "\u6B63\u5728\u641C\u7D22 BLE \u8BBE\u5907\u2026"
  },
  "Devices found: %s": {
    en: "Devices found: %s",
    de: "Gefundene Ger\xE4te: %s",
    ru: "\u041D\u0430\u0439\u0434\u0435\u043D\u043E \u0443\u0441\u0442\u0440\u043E\u0439\u0441\u0442\u0432: %s",
    pt: "Dispositivos encontrados: %s",
    nl: "Gevonden apparaten: %s",
    fr: "Appareils trouv\xE9s : %s",
    it: "Dispositivi trovati: %s",
    es: "Dispositivos encontrados: %s",
    pl: "Znalezione urz\u0105dzenia: %s",
    uk: "\u0417\u043D\u0430\u0439\u0434\u0435\u043D\u043E \u043F\u0440\u0438\u0441\u0442\u0440\u043E\u0457\u0432: %s",
    "zh-cn": "\u5DF2\u627E\u5230\u8BBE\u5907\uFF1A%s"
  },
  "No new devices found": {
    en: 'No new devices found. Devices that send no data are only listed if "Allow creation of devices without advertised data" is set.',
    de: "Keine neuen Ger\xE4te gefunden. Ger\xE4te, die keine Daten senden, werden nur aufgef\xFChrt, wenn \u201EGer\xE4te ohne gesendete Daten anlegen\u201C eingeschaltet ist.",
    ru: "\u041D\u043E\u0432\u044B\u0435 \u0443\u0441\u0442\u0440\u043E\u0439\u0441\u0442\u0432\u0430 \u043D\u0435 \u043D\u0430\u0439\u0434\u0435\u043D\u044B. \u0423\u0441\u0442\u0440\u043E\u0439\u0441\u0442\u0432\u0430 \u0431\u0435\u0437 \u043F\u0435\u0440\u0435\u0434\u0430\u0432\u0430\u0435\u043C\u044B\u0445 \u0434\u0430\u043D\u043D\u044B\u0445 \u043F\u043E\u043A\u0430\u0437\u044B\u0432\u0430\u044E\u0442\u0441\u044F, \u0442\u043E\u043B\u044C\u043A\u043E \u0435\u0441\u043B\u0438 \u0432\u043A\u043B\u044E\u0447\u0435\u043D\u043E \xAB\u0421\u043E\u0437\u0434\u0430\u0432\u0430\u0442\u044C \u0443\u0441\u0442\u0440\u043E\u0439\u0441\u0442\u0432\u0430 \u0431\u0435\u0437 \u043F\u0435\u0440\u0435\u0434\u0430\u0432\u0430\u0435\u043C\u044B\u0445 \u0434\u0430\u043D\u043D\u044B\u0445\xBB.",
    pt: 'Nenhum dispositivo novo encontrado. Dispositivos que n\xE3o enviam dados s\xF3 s\xE3o listados se "Criar dispositivos sem dados anunciados" estiver ativo.',
    nl: 'Geen nieuwe apparaten gevonden. Apparaten die geen gegevens sturen, worden alleen getoond als "Apparaten zonder verzonden gegevens aanmaken" aan staat.',
    fr: "Aucun nouvel appareil trouv\xE9. Les appareils qui n\u2019envoient pas de donn\xE9es ne sont list\xE9s que si \xAB Cr\xE9er des appareils sans donn\xE9es annonc\xE9es \xBB est activ\xE9.",
    it: 'Nessun nuovo dispositivo trovato. I dispositivi che non inviano dati sono elencati solo se "Crea dispositivi senza dati pubblicizzati" \xE8 attivo.',
    es: 'No se encontraron dispositivos nuevos. Los dispositivos que no env\xEDan datos solo aparecen si "Crear dispositivos sin datos anunciados" est\xE1 activado.',
    pl: "Nie znaleziono nowych urz\u0105dze\u0144. Urz\u0105dzenia, kt\xF3re nie wysy\u0142aj\u0105 danych, s\u0105 pokazywane tylko po w\u0142\u0105czeniu \u201ETw\xF3rz urz\u0105dzenia bez rozg\u0142aszanych danych\u201D.",
    uk: "\u041D\u043E\u0432\u0438\u0445 \u043F\u0440\u0438\u0441\u0442\u0440\u043E\u0457\u0432 \u043D\u0435 \u0437\u043D\u0430\u0439\u0434\u0435\u043D\u043E. \u041F\u0440\u0438\u0441\u0442\u0440\u043E\u0457 \u0431\u0435\u0437 \u043F\u0435\u0440\u0435\u0434\u0430\u043D\u0438\u0445 \u0434\u0430\u043D\u0438\u0445 \u043F\u043E\u043A\u0430\u0437\u0443\u044E\u0442\u044C\u0441\u044F, \u043B\u0438\u0448\u0435 \u044F\u043A\u0449\u043E \u0432\u0432\u0456\u043C\u043A\u043D\u0435\u043D\u043E \xAB\u0421\u0442\u0432\u043E\u0440\u044E\u0432\u0430\u0442\u0438 \u043F\u0440\u0438\u0441\u0442\u0440\u043E\u0457 \u0431\u0435\u0437 \u043F\u0435\u0440\u0435\u0434\u0430\u043D\u0438\u0445 \u0434\u0430\u043D\u0438\u0445\xBB.",
    "zh-cn": "\u672A\u627E\u5230\u65B0\u8BBE\u5907\u3002\u53EA\u6709\u542F\u7528\u201C\u521B\u5EFA\u65E0\u5E7F\u64AD\u6570\u636E\u7684\u8BBE\u5907\u201D\u65F6\uFF0C\u624D\u4F1A\u5217\u51FA\u4E0D\u53D1\u9001\u6570\u636E\u7684\u8BBE\u5907\u3002"
  },
  "Nearby devices": {
    en: "Nearby devices",
    de: "Ger\xE4te in der N\xE4he",
    ru: "\u0423\u0441\u0442\u0440\u043E\u0439\u0441\u0442\u0432\u0430 \u043F\u043E\u0431\u043B\u0438\u0437\u043E\u0441\u0442\u0438",
    pt: "Dispositivos pr\xF3ximos",
    nl: "Apparaten in de buurt",
    fr: "Appareils \xE0 proximit\xE9",
    it: "Dispositivi nelle vicinanze",
    es: "Dispositivos cercanos",
    pl: "Urz\u0105dzenia w pobli\u017Cu",
    uk: "\u041F\u0440\u0438\u0441\u0442\u0440\u043E\u0457 \u043F\u043E\u0431\u043B\u0438\u0437\u0443",
    "zh-cn": "\u9644\u8FD1\u7684\u8BBE\u5907"
  },
  "Select the devices to add": {
    en: "Select the devices to add. Their states are created right away, and the monitored services and plugins are extended if they need it.",
    de: "W\xE4hle die Ger\xE4te aus, die angelegt werden sollen. Ihre Datenpunkte werden sofort erstellt; die \xFCberwachten Dienste und Plugins werden erg\xE4nzt, falls n\xF6tig.",
    ru: "\u0412\u044B\u0431\u0435\u0440\u0438\u0442\u0435 \u0443\u0441\u0442\u0440\u043E\u0439\u0441\u0442\u0432\u0430 \u0434\u043B\u044F \u0434\u043E\u0431\u0430\u0432\u043B\u0435\u043D\u0438\u044F. \u0418\u0445 \u0441\u043E\u0441\u0442\u043E\u044F\u043D\u0438\u044F \u0441\u043E\u0437\u0434\u0430\u044E\u0442\u0441\u044F \u0441\u0440\u0430\u0437\u0443, \u0430 \u043E\u0442\u0441\u043B\u0435\u0436\u0438\u0432\u0430\u0435\u043C\u044B\u0435 \u0441\u0435\u0440\u0432\u0438\u0441\u044B \u0438 \u043F\u043B\u0430\u0433\u0438\u043D\u044B \u043F\u0440\u0438 \u043D\u0435\u043E\u0431\u0445\u043E\u0434\u0438\u043C\u043E\u0441\u0442\u0438 \u0434\u043E\u043F\u043E\u043B\u043D\u044F\u044E\u0442\u0441\u044F.",
    pt: "Selecione os dispositivos a adicionar. Os seus estados s\xE3o criados de imediato e os servi\xE7os monitorizados e plugins s\xE3o completados se necess\xE1rio.",
    nl: "Kies de apparaten die toegevoegd moeten worden. Hun states worden meteen aangemaakt en de bewaakte services en plugins worden aangevuld als dat nodig is.",
    fr: "Choisissez les appareils \xE0 ajouter. Leurs \xE9tats sont cr\xE9\xE9s imm\xE9diatement, et les services surveill\xE9s et les plugins sont compl\xE9t\xE9s si n\xE9cessaire.",
    it: "Scegli i dispositivi da aggiungere. I loro stati vengono creati subito e i servizi monitorati e i plugin vengono integrati se necessario.",
    es: "Elige los dispositivos que quieres a\xF1adir. Sus estados se crean enseguida y los servicios supervisados y los plugins se completan si hace falta.",
    pl: "Wybierz urz\u0105dzenia do dodania. Ich stany zostan\u0105 od razu utworzone, a monitorowane us\u0142ugi i wtyczki zostan\u0105 w razie potrzeby uzupe\u0142nione.",
    uk: "\u0412\u0438\u0431\u0435\u0440\u0456\u0442\u044C \u043F\u0440\u0438\u0441\u0442\u0440\u043E\u0457 \u0434\u043B\u044F \u0434\u043E\u0434\u0430\u0432\u0430\u043D\u043D\u044F. \u0407\u0445\u043D\u0456 \u0441\u0442\u0430\u043D\u0438 \u0441\u0442\u0432\u043E\u0440\u044E\u044E\u0442\u044C\u0441\u044F \u043E\u0434\u0440\u0430\u0437\u0443, \u0430 \u0432\u0456\u0434\u0441\u0442\u0435\u0436\u0443\u0432\u0430\u043D\u0456 \u0441\u0435\u0440\u0432\u0456\u0441\u0438 \u0439 \u043F\u043B\u0430\u0433\u0456\u043D\u0438 \u0437\u0430 \u043F\u043E\u0442\u0440\u0435\u0431\u0438 \u0434\u043E\u043F\u043E\u0432\u043D\u044E\u044E\u0442\u044C\u0441\u044F.",
    "zh-cn": "\u9009\u62E9\u8981\u6DFB\u52A0\u7684\u8BBE\u5907\u3002\u5176\u72B6\u6001\u4F1A\u7ACB\u5373\u521B\u5EFA\uFF0C\u5E76\u5728\u9700\u8981\u65F6\u8865\u5145\u53D7\u76D1\u63A7\u7684\u670D\u52A1\u548C\u63D2\u4EF6\u3002"
  },
  "No name": {
    en: "No name",
    de: "Ohne Namen",
    ru: "\u0411\u0435\u0437 \u0438\u043C\u0435\u043D\u0438",
    pt: "Sem nome",
    nl: "Geen naam",
    fr: "Sans nom",
    it: "Senza nome",
    es: "Sin nombre",
    pl: "Bez nazwy",
    uk: "\u0411\u0435\u0437 \u043D\u0430\u0437\u0432\u0438",
    "zh-cn": "\u65E0\u540D\u79F0"
  },
  "Plugin: %s": {
    en: "Plugin: %s",
    de: "Plugin: %s",
    ru: "\u041F\u043B\u0430\u0433\u0438\u043D: %s",
    pt: "Plugin: %s",
    nl: "Plugin: %s",
    fr: "Plugin : %s",
    it: "Plugin: %s",
    es: "Plugin: %s",
    pl: "Wtyczka: %s",
    uk: "\u041F\u043B\u0430\u0433\u0456\u043D: %s",
    "zh-cn": "\u63D2\u4EF6\uFF1A%s"
  },
  "Services: %s": {
    en: "Services: %s",
    de: "Dienste: %s",
    ru: "\u0421\u0435\u0440\u0432\u0438\u0441\u044B: %s",
    pt: "Servi\xE7os: %s",
    nl: "Services: %s",
    fr: "Services : %s",
    it: "Servizi: %s",
    es: "Servicios: %s",
    pl: "Us\u0142ugi: %s",
    uk: "\u0421\u0435\u0440\u0432\u0456\u0441\u0438: %s",
    "zh-cn": "\u670D\u52A1\uFF1A%s"
  },
  "Manufacturer: %s": {
    en: "Manufacturer: %s",
    de: "Hersteller: %s",
    ru: "\u041F\u0440\u043E\u0438\u0437\u0432\u043E\u0434\u0438\u0442\u0435\u043B\u044C: %s",
    pt: "Fabricante: %s",
    nl: "Fabrikant: %s",
    fr: "Fabricant : %s",
    it: "Produttore: %s",
    es: "Fabricante: %s",
    pl: "Producent: %s",
    uk: "\u0412\u0438\u0440\u043E\u0431\u043D\u0438\u043A: %s",
    "zh-cn": "\u5236\u9020\u5546\uFF1A%s"
  },
  "Raw data only": {
    en: "raw data only (no plugin)",
    de: "nur Rohdaten (kein Plugin)",
    ru: "\u0442\u043E\u043B\u044C\u043A\u043E \u043D\u0435\u043E\u0431\u0440\u0430\u0431\u043E\u0442\u0430\u043D\u043D\u044B\u0435 \u0434\u0430\u043D\u043D\u044B\u0435 (\u0431\u0435\u0437 \u043F\u043B\u0430\u0433\u0438\u043D\u0430)",
    pt: "apenas dados brutos (sem plugin)",
    nl: "alleen ruwe gegevens (geen plugin)",
    fr: "donn\xE9es brutes uniquement (aucun plugin)",
    it: "solo dati grezzi (nessun plugin)",
    es: "solo datos sin procesar (sin plugin)",
    pl: "tylko surowe dane (brak wtyczki)",
    uk: "\u043B\u0438\u0448\u0435 \u043D\u0435\u043E\u0431\u0440\u043E\u0431\u043B\u0435\u043D\u0456 \u0434\u0430\u043D\u0456 (\u0431\u0435\u0437 \u043F\u043B\u0430\u0433\u0456\u043D\u0430)",
    "zh-cn": "\u4EC5\u539F\u59CB\u6570\u636E\uFF08\u65E0\u63D2\u4EF6\uFF09"
  },
  "Devices added: %s": {
    en: "Devices added: %s",
    de: "Angelegte Ger\xE4te: %s",
    ru: "\u0414\u043E\u0431\u0430\u0432\u043B\u0435\u043D\u043E \u0443\u0441\u0442\u0440\u043E\u0439\u0441\u0442\u0432: %s",
    pt: "Dispositivos adicionados: %s",
    nl: "Toegevoegde apparaten: %s",
    fr: "Appareils ajout\xE9s : %s",
    it: "Dispositivi aggiunti: %s",
    es: "Dispositivos a\xF1adidos: %s",
    pl: "Dodane urz\u0105dzenia: %s",
    uk: "\u0414\u043E\u0434\u0430\u043D\u043E \u043F\u0440\u0438\u0441\u0442\u0440\u043E\u0457\u0432: %s",
    "zh-cn": "\u5DF2\u6DFB\u52A0\u8BBE\u5907\uFF1A%s"
  },
  "Settings extended: %s": {
    en: "The settings were extended (%s). The adapter restarts now.",
    de: "Die Einstellungen wurden erg\xE4nzt (%s). Der Adapter startet jetzt neu.",
    ru: "\u041D\u0430\u0441\u0442\u0440\u043E\u0439\u043A\u0438 \u0434\u043E\u043F\u043E\u043B\u043D\u0435\u043D\u044B (%s). \u0410\u0434\u0430\u043F\u0442\u0435\u0440 \u0441\u0435\u0439\u0447\u0430\u0441 \u043F\u0435\u0440\u0435\u0437\u0430\u043F\u0443\u0441\u0442\u0438\u0442\u0441\u044F.",
    pt: "As defini\xE7\xF5es foram completadas (%s). O adaptador reinicia agora.",
    nl: "De instellingen zijn aangevuld (%s). De adapter start nu opnieuw.",
    fr: "Les param\xE8tres ont \xE9t\xE9 compl\xE9t\xE9s (%s). L\u2019adaptateur red\xE9marre maintenant.",
    it: "Le impostazioni sono state integrate (%s). L\u2019adattatore si riavvia ora.",
    es: "Se complet\xF3 la configuraci\xF3n (%s). El adaptador se reinicia ahora.",
    pl: "Ustawienia zosta\u0142y uzupe\u0142nione (%s). Adapter uruchamia si\u0119 teraz ponownie.",
    uk: "\u041D\u0430\u043B\u0430\u0448\u0442\u0443\u0432\u0430\u043D\u043D\u044F \u0434\u043E\u043F\u043E\u0432\u043D\u0435\u043D\u043E (%s). \u0410\u0434\u0430\u043F\u0442\u0435\u0440 \u0437\u0430\u0440\u0430\u0437 \u043F\u0435\u0440\u0435\u0437\u0430\u043F\u0443\u0441\u0442\u0438\u0442\u044C\u0441\u044F.",
    "zh-cn": "\u8BBE\u7F6E\u5DF2\u8865\u5145\uFF08%s\uFF09\u3002\u9002\u914D\u5668\u73B0\u5728\u91CD\u65B0\u542F\u52A8\u3002"
  },
  "monitored services: %s": {
    en: "monitored services: %s",
    de: "\xFCberwachte Dienste: %s",
    ru: "\u043E\u0442\u0441\u043B\u0435\u0436\u0438\u0432\u0430\u0435\u043C\u044B\u0435 \u0441\u0435\u0440\u0432\u0438\u0441\u044B: %s",
    pt: "servi\xE7os monitorizados: %s",
    nl: "bewaakte services: %s",
    fr: "services surveill\xE9s : %s",
    it: "servizi monitorati: %s",
    es: "servicios supervisados: %s",
    pl: "monitorowane us\u0142ugi: %s",
    uk: "\u0432\u0456\u0434\u0441\u0442\u0435\u0436\u0443\u0432\u0430\u043D\u0456 \u0441\u0435\u0440\u0432\u0456\u0441\u0438: %s",
    "zh-cn": "\u53D7\u76D1\u63A7\u7684\u670D\u52A1\uFF1A%s"
  },
  "plugins: %s": {
    en: "plugins: %s",
    de: "Plugins: %s",
    ru: "\u043F\u043B\u0430\u0433\u0438\u043D\u044B: %s",
    pt: "plugins: %s",
    nl: "plugins: %s",
    fr: "plugins : %s",
    it: "plugin: %s",
    es: "plugins: %s",
    pl: "wtyczki: %s",
    uk: "\u043F\u043B\u0430\u0433\u0456\u043D\u0438: %s",
    "zh-cn": "\u63D2\u4EF6\uFF1A%s"
  },
  "all services": {
    en: "all services (*), because a device sends no service UUID",
    de: "alle Dienste (*), weil ein Ger\xE4t keine Dienst-UUID sendet",
    ru: "\u0432\u0441\u0435 \u0441\u0435\u0440\u0432\u0438\u0441\u044B (*), \u043F\u043E\u0442\u043E\u043C\u0443 \u0447\u0442\u043E \u0443\u0441\u0442\u0440\u043E\u0439\u0441\u0442\u0432\u043E \u043D\u0435 \u043F\u0435\u0440\u0435\u0434\u0430\u0451\u0442 UUID \u0441\u0435\u0440\u0432\u0438\u0441\u0430",
    pt: "todos os servi\xE7os (*), porque um dispositivo n\xE3o envia UUID de servi\xE7o",
    nl: "alle services (*), omdat een apparaat geen service-UUID stuurt",
    fr: "tous les services (*), car un appareil n\u2019envoie aucun UUID de service",
    it: "tutti i servizi (*), perch\xE9 un dispositivo non invia alcun UUID di servizio",
    es: "todos los servicios (*), porque un dispositivo no env\xEDa ning\xFAn UUID de servicio",
    pl: "wszystkie us\u0142ugi (*), poniewa\u017C urz\u0105dzenie nie wysy\u0142a UUID us\u0142ugi",
    uk: "\u0443\u0441\u0456 \u0441\u0435\u0440\u0432\u0456\u0441\u0438 (*), \u0431\u043E \u043F\u0440\u0438\u0441\u0442\u0440\u0456\u0439 \u043D\u0435 \u043F\u0435\u0440\u0435\u0434\u0430\u0454 UUID \u0441\u0435\u0440\u0432\u0456\u0441\u0443",
    "zh-cn": "\u6240\u6709\u670D\u52A1\uFF08*\uFF09\uFF0C\u56E0\u4E3A\u67D0\u4E2A\u8BBE\u5907\u4E0D\u53D1\u9001\u670D\u52A1 UUID"
  },
  "Bluetooth is not ready": {
    en: "Bluetooth is not ready. Check the Bluetooth source in the settings and the log.",
    de: "Bluetooth ist nicht bereit. Pr\xFCfe die Bluetooth-Quelle in den Einstellungen und das Log.",
    ru: "Bluetooth \u043D\u0435 \u0433\u043E\u0442\u043E\u0432. \u041F\u0440\u043E\u0432\u0435\u0440\u044C\u0442\u0435 \u0438\u0441\u0442\u043E\u0447\u043D\u0438\u043A Bluetooth \u0432 \u043D\u0430\u0441\u0442\u0440\u043E\u0439\u043A\u0430\u0445 \u0438 \u0436\u0443\u0440\u043D\u0430\u043B.",
    pt: "O Bluetooth n\xE3o est\xE1 pronto. Verifique a origem Bluetooth nas defini\xE7\xF5es e o registo.",
    nl: "Bluetooth is niet gereed. Controleer de Bluetooth-bron in de instellingen en het log.",
    fr: "Le Bluetooth n\u2019est pas pr\xEAt. V\xE9rifiez la source Bluetooth dans les param\xE8tres et le journal.",
    it: "Il Bluetooth non \xE8 pronto. Controlla la sorgente Bluetooth nelle impostazioni e il log.",
    es: "El Bluetooth no est\xE1 listo. Revisa la fuente Bluetooth en la configuraci\xF3n y el registro.",
    pl: "Bluetooth nie jest gotowy. Sprawd\u017A \u017Ar\xF3d\u0142o Bluetooth w ustawieniach i dziennik.",
    uk: "Bluetooth \u043D\u0435 \u0433\u043E\u0442\u043E\u0432\u0438\u0439. \u041F\u0435\u0440\u0435\u0432\u0456\u0440\u0442\u0435 \u0434\u0436\u0435\u0440\u0435\u043B\u043E Bluetooth \u0443 \u043D\u0430\u043B\u0430\u0448\u0442\u0443\u0432\u0430\u043D\u043D\u044F\u0445 \u0456 \u0436\u0443\u0440\u043D\u0430\u043B.",
    "zh-cn": "\u84DD\u7259\u5C1A\u672A\u5C31\u7EEA\u3002\u8BF7\u68C0\u67E5\u8BBE\u7F6E\u4E2D\u7684\u84DD\u7259\u6765\u6E90\u548C\u65E5\u5FD7\u3002"
  },
  "A scan is already running": {
    en: "A scan is already running",
    de: "Es l\xE4uft bereits eine Suche",
    ru: "\u041F\u043E\u0438\u0441\u043A \u0443\u0436\u0435 \u0432\u044B\u043F\u043E\u043B\u043D\u044F\u0435\u0442\u0441\u044F",
    pt: "J\xE1 est\xE1 a decorrer uma procura",
    nl: "Er loopt al een zoekopdracht",
    fr: "Une recherche est d\xE9j\xE0 en cours",
    it: "\xC8 gi\xE0 in corso una ricerca",
    es: "Ya hay una b\xFAsqueda en curso",
    pl: "Wyszukiwanie ju\u017C trwa",
    uk: "\u041F\u043E\u0448\u0443\u043A \u0443\u0436\u0435 \u0432\u0438\u043A\u043E\u043D\u0443\u0454\u0442\u044C\u0441\u044F",
    "zh-cn": "\u641C\u7D22\u5DF2\u5728\u8FDB\u884C\u4E2D"
  },
  Rename: {
    en: "Rename",
    de: "Umbenennen",
    ru: "\u041F\u0435\u0440\u0435\u0438\u043C\u0435\u043D\u043E\u0432\u0430\u0442\u044C",
    pt: "Mudar o nome",
    nl: "Hernoemen",
    fr: "Renommer",
    it: "Rinomina",
    es: "Cambiar el nombre",
    pl: "Zmie\u0144 nazw\u0119",
    uk: "\u041F\u0435\u0440\u0435\u0439\u043C\u0435\u043D\u0443\u0432\u0430\u0442\u0438",
    "zh-cn": "\u91CD\u547D\u540D"
  },
  Name: {
    en: "Name",
    de: "Name",
    ru: "\u0418\u043C\u044F",
    pt: "Nome",
    nl: "Naam",
    fr: "Nom",
    it: "Nome",
    es: "Nombre",
    pl: "Nazwa",
    uk: "\u041D\u0430\u0437\u0432\u0430",
    "zh-cn": "\u540D\u79F0"
  },
  "Delete device": {
    en: "Delete the device",
    de: "Ger\xE4t l\xF6schen",
    ru: "\u0423\u0434\u0430\u043B\u0438\u0442\u044C \u0443\u0441\u0442\u0440\u043E\u0439\u0441\u0442\u0432\u043E",
    pt: "Eliminar o dispositivo",
    nl: "Apparaat verwijderen",
    fr: "Supprimer l\u2019appareil",
    it: "Elimina il dispositivo",
    es: "Eliminar el dispositivo",
    pl: "Usu\u0144 urz\u0105dzenie",
    uk: "\u0412\u0438\u0434\u0430\u043B\u0438\u0442\u0438 \u043F\u0440\u0438\u0441\u0442\u0440\u0456\u0439",
    "zh-cn": "\u5220\u9664\u8BBE\u5907"
  },
  "Delete device confirmation": {
    en: "Delete the device and all its states? It is created again only if new devices are accepted or it is added by a scan.",
    de: "Das Ger\xE4t und alle seine Datenpunkte l\xF6schen? Es wird nur wieder angelegt, wenn neue Ger\xE4te angenommen werden oder es per Suche hinzugef\xFCgt wird.",
    ru: "\u0423\u0434\u0430\u043B\u0438\u0442\u044C \u0443\u0441\u0442\u0440\u043E\u0439\u0441\u0442\u0432\u043E \u0438 \u0432\u0441\u0435 \u0435\u0433\u043E \u0441\u043E\u0441\u0442\u043E\u044F\u043D\u0438\u044F? \u041E\u043D\u043E \u0431\u0443\u0434\u0435\u0442 \u0441\u043E\u0437\u0434\u0430\u043D\u043E \u0441\u043D\u043E\u0432\u0430, \u0442\u043E\u043B\u044C\u043A\u043E \u0435\u0441\u043B\u0438 \u0440\u0430\u0437\u0440\u0435\u0448\u0435\u043D\u043E \u0434\u043E\u0431\u0430\u0432\u043B\u0435\u043D\u0438\u0435 \u043D\u043E\u0432\u044B\u0445 \u0443\u0441\u0442\u0440\u043E\u0439\u0441\u0442\u0432 \u0438\u043B\u0438 \u043E\u043D\u043E \u0431\u0443\u0434\u0435\u0442 \u0434\u043E\u0431\u0430\u0432\u043B\u0435\u043D\u043E \u0447\u0435\u0440\u0435\u0437 \u043F\u043E\u0438\u0441\u043A.",
    pt: "Eliminar o dispositivo e todos os seus estados? S\xF3 \xE9 criado de novo se forem aceites novos dispositivos ou se for adicionado por uma procura.",
    nl: "Het apparaat en al zijn states verwijderen? Het wordt alleen opnieuw aangemaakt als nieuwe apparaten worden geaccepteerd of als het via een zoekopdracht wordt toegevoegd.",
    fr: "Supprimer l\u2019appareil et tous ses \xE9tats ? Il n\u2019est recr\xE9\xE9 que si de nouveaux appareils sont accept\xE9s ou s\u2019il est ajout\xE9 par une recherche.",
    it: "Eliminare il dispositivo e tutti i suoi stati? Viene ricreato solo se si accettano nuovi dispositivi o se viene aggiunto con una ricerca.",
    es: "\xBFEliminar el dispositivo y todos sus estados? Solo se vuelve a crear si se aceptan dispositivos nuevos o si se a\xF1ade con una b\xFAsqueda.",
    pl: "Usun\u0105\u0107 urz\u0105dzenie i wszystkie jego stany? Zostanie utworzone ponownie tylko wtedy, gdy nowe urz\u0105dzenia b\u0119d\u0105 akceptowane lub zostanie dodane przez wyszukiwanie.",
    uk: "\u0412\u0438\u0434\u0430\u043B\u0438\u0442\u0438 \u043F\u0440\u0438\u0441\u0442\u0440\u0456\u0439 \u0456 \u0432\u0441\u0456 \u0439\u043E\u0433\u043E \u0441\u0442\u0430\u043D\u0438? \u0419\u043E\u0433\u043E \u0431\u0443\u0434\u0435 \u0441\u0442\u0432\u043E\u0440\u0435\u043D\u043E \u0437\u043D\u043E\u0432\u0443, \u043B\u0438\u0448\u0435 \u044F\u043A\u0449\u043E \u0434\u043E\u0437\u0432\u043E\u043B\u0435\u043D\u043E \u043D\u043E\u0432\u0456 \u043F\u0440\u0438\u0441\u0442\u0440\u043E\u0457 \u0430\u0431\u043E \u0439\u043E\u0433\u043E \u0431\u0443\u0434\u0435 \u0434\u043E\u0434\u0430\u043D\u043E \u0447\u0435\u0440\u0435\u0437 \u043F\u043E\u0448\u0443\u043A.",
    "zh-cn": "\u5220\u9664\u8BE5\u8BBE\u5907\u53CA\u5176\u6240\u6709\u72B6\u6001\uFF1F\u53EA\u6709\u5728\u63A5\u53D7\u65B0\u8BBE\u5907\u6216\u901A\u8FC7\u641C\u7D22\u6DFB\u52A0\u65F6\u624D\u4F1A\u91CD\u65B0\u521B\u5EFA\u3002"
  },
  Values: {
    en: "Values",
    de: "Werte",
    ru: "\u0417\u043D\u0430\u0447\u0435\u043D\u0438\u044F",
    pt: "Valores",
    nl: "Waarden",
    fr: "Valeurs",
    it: "Valori",
    es: "Valores",
    pl: "Warto\u015Bci",
    uk: "\u0417\u043D\u0430\u0447\u0435\u043D\u043D\u044F",
    "zh-cn": "\u6570\u503C"
  },
  Device: {
    en: "Device",
    de: "Ger\xE4t",
    ru: "\u0423\u0441\u0442\u0440\u043E\u0439\u0441\u0442\u0432\u043E",
    pt: "Dispositivo",
    nl: "Apparaat",
    fr: "Appareil",
    it: "Dispositivo",
    es: "Dispositivo",
    pl: "Urz\u0105dzenie",
    uk: "\u041F\u0440\u0438\u0441\u0442\u0440\u0456\u0439",
    "zh-cn": "\u8BBE\u5907"
  },
  "Address type": {
    en: "Address type",
    de: "Adresstyp",
    ru: "\u0422\u0438\u043F \u0430\u0434\u0440\u0435\u0441\u0430",
    pt: "Tipo de endere\xE7o",
    nl: "Adrestype",
    fr: "Type d\u2019adresse",
    it: "Tipo di indirizzo",
    es: "Tipo de direcci\xF3n",
    pl: "Typ adresu",
    uk: "\u0422\u0438\u043F \u0430\u0434\u0440\u0435\u0441\u0438",
    "zh-cn": "\u5730\u5740\u7C7B\u578B"
  },
  Connectable: {
    en: "Connectable",
    de: "Verbindbar",
    ru: "\u0414\u043E\u043F\u0443\u0441\u043A\u0430\u0435\u0442 \u043F\u043E\u0434\u043A\u043B\u044E\u0447\u0435\u043D\u0438\u0435",
    pt: "Permite liga\xE7\xE3o",
    nl: "Verbindbaar",
    fr: "Connectable",
    it: "Connettibile",
    es: "Admite conexi\xF3n",
    pl: "Mo\u017Cliwe po\u0142\u0105czenie",
    uk: "\u0414\u043E\u043F\u0443\u0441\u043A\u0430\u0454 \u043F\u0456\u0434\u043A\u043B\u044E\u0447\u0435\u043D\u043D\u044F",
    "zh-cn": "\u53EF\u8FDE\u63A5"
  },
  "Last seen": {
    en: "Last seen",
    de: "Zuletzt gesehen",
    ru: "\u041F\u043E\u0441\u043B\u0435\u0434\u043D\u0438\u0439 \u0440\u0430\u0437 \u0432\u0438\u0434\u0435\u043D",
    pt: "Visto pela \xFAltima vez",
    nl: "Laatst gezien",
    fr: "Vu pour la derni\xE8re fois",
    it: "Visto l\u2019ultima volta",
    es: "Visto por \xFAltima vez",
    pl: "Ostatnio widziany",
    uk: "\u0412\u043E\u0441\u0442\u0430\u043D\u043D\u0454 \u0431\u0430\u0447\u0438\u043B\u0438",
    "zh-cn": "\u6700\u540E\u4E00\u6B21\u51FA\u73B0"
  },
  "Signal strength": {
    en: "Signal strength",
    de: "Signalst\xE4rke",
    ru: "\u0423\u0440\u043E\u0432\u0435\u043D\u044C \u0441\u0438\u0433\u043D\u0430\u043B\u0430",
    pt: "Intensidade do sinal",
    nl: "Signaalsterkte",
    fr: "Puissance du signal",
    it: "Intensit\xE0 del segnale",
    es: "Intensidad de la se\xF1al",
    pl: "Si\u0142a sygna\u0142u",
    uk: "\u0420\u0456\u0432\u0435\u043D\u044C \u0441\u0438\u0433\u043D\u0430\u043B\u0443",
    "zh-cn": "\u4FE1\u53F7\u5F3A\u5EA6"
  },
  "Used by %s": {
    en: "used by %s",
    de: "belegt von %s",
    ru: "\u0438\u0441\u043F\u043E\u043B\u044C\u0437\u0443\u0435\u0442\u0441\u044F %s",
    pt: "usado por %s",
    nl: "in gebruik door %s",
    fr: "utilis\xE9 par %s",
    it: "usato da %s",
    es: "en uso por %s",
    pl: "u\u017Cywany przez %s",
    uk: "\u0432\u0438\u043A\u043E\u0440\u0438\u0441\u0442\u043E\u0432\u0443\u0454\u0442\u044C\u0441\u044F %s",
    "zh-cn": "\u5DF2\u88AB %s \u4F7F\u7528"
  },
  stopped: {
    en: "stopped",
    de: "gestoppt",
    ru: "\u043E\u0441\u0442\u0430\u043D\u043E\u0432\u043B\u0435\u043D",
    pt: "parado",
    nl: "gestopt",
    fr: "arr\xEAt\xE9",
    it: "fermato",
    es: "detenido",
    pl: "zatrzymany",
    uk: "\u0437\u0443\u043F\u0438\u043D\u0435\u043D\u043E",
    "zh-cn": "\u5DF2\u505C\u6B62"
  }
};
function t(key, ...args) {
  const result = {};
  for (const [lang, text] of Object.entries(WORDS[key])) {
    let i = 0;
    result[lang] = text.replace(/%s/g, () => {
      var _a;
      const arg = args[i++];
      return typeof arg === "object" && arg ? (_a = arg[lang]) != null ? _a : arg.en : String(arg != null ? arg : "");
    });
  }
  return result;
}
function join(separator, texts) {
  const result = {};
  for (const lang of Object.keys(WORDS.Name)) {
    result[lang] = texts.map((text) => {
      var _a;
      return typeof text === "string" ? text : (_a = text[lang]) != null ? _a : text.en;
    }).join(separator);
  }
  return result;
}
// Annotate the CommonJS export names for ESM import in node:
0 && (module.exports = {
  join,
  t
});
//# sourceMappingURL=i18n.js.map
