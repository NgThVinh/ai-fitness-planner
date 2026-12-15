import { describe, expect, it } from 'vitest';
import { displayContext, displayPlan } from '../src/data/demo';
import { getPlanState, resetPlanStore, seedPlan, setPreferredLanguage } from '../src/data/planStore';
import { resources, readLanguage, appLanguageKey, preferredLanguageKey } from '../src/i18n/config';
import { translate, setAppLanguage } from '../src/i18n';
import { formatFor } from '../src/i18n/formatters';
import { presentation } from '../src/mockData';

describe('Localization', () => {
  it('covers every namespace, key, plural form and placeholder in both languages', () => {
    const vars = (value: string) => (value.match(/{{\w+}}/g) ?? []).sort();
    expect(Object.keys(resources.en).sort()).toEqual(Object.keys(resources.vi).sort());
    for (const ns of Object.keys(resources.vi) as (keyof typeof resources.vi)[]) {
      const en: Record<string, string> = resources.en[ns];
      const vi: Record<string, string> = resources.vi[ns];
      const expected = Object.keys(vi).flatMap(key => key.endsWith('_other')
        ? [key, key.replace(/_other$/, '_one')] : [key]);
      expect(Object.keys(en).sort()).toEqual(expected.sort());
      for (const key of expected) {
        const source = vi[key.replace(/_one$/, '_other')];
        expect(source.trim() && en[key].trim()).toBeTruthy();
        expect(vars(en[key])).toEqual(vars(source));
      }
    }
  });

  it.each(['vi', 'en'] as const)('keeps %s interface copy independent of assistant output', ui => {
    for (const ai of ['vi', 'en'] as const) {
      const data = presentation(ui, ai);
      expect(data.homePresentation.copy.title).toBe(resources[ui].common.today);
      expect(data.chatMessages.find(message => message.sender === 'assistant')?.text).toBe(resources[ai].demo.short);
      expect(data.sessionDetails.safety).toBe(resources[ai].demo.safety);
      const plan = seedPlan();
      plan.context.preferredLanguage = ai;
      expect(displayPlan(plan).guides.find(g => g.id === 'water')?.title).toBe(resources[ai].demo.water_title);
    }
  });

  it('preserves edits, original messages and stored plan language across changes', () => {
    const plan = structuredClone(seedPlan());
    plan.context.preferredLanguage = 'en';
    plan.context.training[0].value = 'My own words';
    plan.guides[0].description = 'Original note';
    plan.versions[0].demo = false;
    const stored = structuredClone(plan);
    const view = displayPlan(plan);
    expect(displayContext(view.context.training[0], 'en').value).toBe('My own words');
    expect(view.guides[0]).toEqual(stored.guides[0]);
    expect(view.versions[0]).toEqual(stored.versions[0]);
    expect(view.weeks[1].days[0].workout?.summary).toBe(resources.en.demo.upper);
    expect(view.weeks[3].days[4].date).toBe('2027-01-01');
    expect(plan).toEqual(stored);
  });

  it('formats dates across years and chooses English plurals', () => {
    const week = seedPlan().weeks[3];
    expect(formatFor('en').range(week)).toBe('Dec 28 – Jan 3');
    expect(formatFor('vi').range(week)).toBe('28/12 – 3/1');
    expect(translate('en')('exerciseCount', { count: 1 })).toBe('1 exercise');
    expect(translate('en')('exerciseCount', { count: 2 })).toBe('2 exercises');
  });

  it('defaults invalid preferences, restores saved preferences and rolls back failed writes', async () => {
    const previous = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
    const storage = new Map([[appLanguageKey, 'invalid']]);
    let fail = false;
    Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: {
      getItem: (key: string) => storage.get(key) ?? null,
      setItem: (key: string, value: string) => {
        if (fail) throw new Error('Storage blocked');
        storage.set(key, value);
      },
    } });
    try {
      expect(readLanguage(appLanguageKey)).toBe('vi');
      expect(readLanguage(preferredLanguageKey)).toBe('vi');
      resetPlanStore();
      getPlanState();
      await setPreferredLanguage('en');
      expect(readLanguage(appLanguageKey)).toBe('vi');
      resetPlanStore();
      const reloaded = getPlanState();
      expect(reloaded.status === 'ready' && reloaded.data.context.preferredLanguage).toBe('en');
      fail = true;
      await expect(setPreferredLanguage('vi')).rejects.toThrow('Storage blocked');
      await expect(setAppLanguage('en')).rejects.toThrow('Storage blocked');
      expect(getPlanState()).toBe(reloaded);
      expect(readLanguage(appLanguageKey)).toBe('vi');
    } finally {
      resetPlanStore();
      if (previous) Object.defineProperty(globalThis, 'localStorage', previous);
      else Reflect.deleteProperty(globalThis, 'localStorage');
    }
  });
});
