import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import enCommon from './locales/en-US/common.json';
import enMissions from './locales/en-US/missions.json';
import ptCommon from './locales/pt-BR/common.json';
import ptMissions from './locales/pt-BR/missions.json';

void i18n.use(initReactI18next).init({
  resources: {
    'en-US': {
      common: enCommon,
      missions: enMissions,
    },
    'pt-BR': {
      common: ptCommon,
      missions: ptMissions,
    },
  },
  lng: 'pt-BR',
  fallbackLng: 'en-US',
  defaultNS: 'common',
  interpolation: {
    escapeValue: false,
  },
});

export default i18n;
