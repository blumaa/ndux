import i18next from 'i18next';
import { applySiteCopy, nestKeys } from './siteCopy';

describe('nestKeys', () => {
  it('turns dotted keys into nested objects', () => {
    expect(nestKeys([{ key: 'home.cta', value: 'Book' }, { key: 'home.title', value: 'Hi' }])).toEqual({
      home: { cta: 'Book', title: 'Hi' },
    });
  });
});

describe('applySiteCopy', () => {
  it('overlays DB copy on bundled strings, per language, keeping the rest', async () => {
    const i18n = i18next.createInstance();
    await i18n.init({ lng: 'en', resources: { en: { translation: { nav: { book: 'Book now', home: 'Home' } } }, es: { translation: { nav: { book: 'Reservar' } } } } });
    applySiteCopy(i18n, [
      { key: 'nav.book', lang: 'en', value: 'Book a session' },
      { key: 'nav.book', lang: 'es', value: 'Reserve una sesión' },
    ]);
    expect(i18n.t('nav.book')).toBe('Book a session');
    expect(i18n.t('nav.home')).toBe('Home');
    expect(i18n.getFixedT('es')('nav.book')).toBe('Reserve una sesión');
  });

  it('ignores blank values (bundled string stays)', async () => {
    const i18n = i18next.createInstance();
    await i18n.init({ lng: 'en', resources: { en: { translation: { nav: { home: 'x' } } } } });
    applySiteCopy(i18n, [{ key: 'nav.home', lang: 'en', value: '  ' }]);
    expect(i18n.t('nav.home')).toBe('x');
  });
});
