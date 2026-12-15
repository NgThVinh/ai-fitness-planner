import 'i18next';
import type { resources } from './config';

declare module 'i18next' {
  interface CustomTypeOptions {
    defaultNS: 'common';
    resources: typeof resources.vi;
    strictKeyChecks: true;
    enableSelector: false;
  }
}
