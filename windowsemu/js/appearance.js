// Усі значення, зокрема зі старого збереження, проходять через білий список.
const choices = {
  theme: { light: 'Світла', dark: 'Темна', auto: 'Як у системі' },
  wallpaper: {
    flow: 'Сині хвилі', bloom: 'Синій цвіт', mint: 'М’ятні арки',
    lake: 'Гірське озеро', dusk: 'Сутінки', aurora: 'Полярне сяйво',
    silk: 'Шовк', prism: 'Призма', dunes: 'Золоті дюни'
  },
  accent: { blue: 'Синій', teal: 'Бірюзовий', violet: 'Фіолетовий', rose: 'Малиновий' },
  effects: { auto: 'Автоматично', lite: 'Економно', full: 'Усі ефекти' }
};
export const defaults = { theme:'light', wallpaper:'flow', accent:'blue', effects:'auto' };
const dark = matchMedia('(prefers-color-scheme: dark)');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const limited = navigator.hardwareConcurrency <= 4 || navigator.deviceMemory <= 4 || navigator.connection?.saveData;
export function applyAppearance(s) {
  for (const key of Object.keys(choices)) if (!Object.hasOwn(choices[key], s[key])) s[key] = defaults[key];
  const root = document.documentElement.dataset;
  root.theme = s.theme === 'auto' ? (dark.matches ? 'dark' : 'light') : s.theme;
  root.accent = s.accent;
  root.wallpaper = s.wallpaper;
  root.lite = String(reduced.matches || s.effects === 'lite' || (s.effects === 'auto' && !!limited));
}
export function watchAppearance(s) {
  applyAppearance(s);
  for (const media of [dark,reduced]) media.addEventListener('change', () => applyAppearance(s));
}
export function personalPage(s) {
  const options = key => Object.entries(choices[key]).map(([v,t]) =>
    `<button data-pref="${key}" data-value="${v}" aria-pressed="${v === s[key]}" title="${t}" aria-label="${t}">${key === 'wallpaper' ? `<img src="windowsemu/walls/thumbs/${v}.jpg" alt=""><span>${t}</span>` : key === 'accent' ? '' : t}</button>`).join('');
  return `<div class="sa-crumb">Персоналізація</div>
    <div class="wall-current">
      <div class="wall-sample" aria-hidden="true"><div></div></div>
      <div><h3>Фон робочого стола</h3><span>${choices.wallpaper[s.wallpaper]}</span></div>
    </div>
    <div class="pref-row wall-gallery">${options('wallpaper')}</div>
    <h3>Тема</h3><div class="pref-row">${options('theme')}</div>
    <h3>Колір акценту</h3><div class="pref-row">${options('accent')}</div>
    <h3>Візуальні ефекти</h3><div class="pref-row">${options('effects')}</div>
    <p class="sa-lead">Економний режим вимикає розмиття й анімації та спрощує прев’ю вікон. Автоматичний режим враховує можливості комп’ютера. Системне обмеження руху завжди має пріоритет.</p>`;
}
