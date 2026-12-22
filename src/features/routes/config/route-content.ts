import { getMessages, DEFAULT_LOCALE } from '@/foundation/i18n';

const defaults = getMessages(DEFAULT_LOCALE);

export const pageLabels: Record<string, string> = defaults.meta.pageTitles;
export const aboutChapters = defaults.about.chapters;
export const contactReasons = defaults.forms.contactReasons;
export const careerFocuses = defaults.forms.careerFocuses;
