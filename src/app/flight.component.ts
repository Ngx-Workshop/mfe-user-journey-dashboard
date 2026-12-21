import { ChangeDetectionStrategy, Component, input } from '@angular/core';
declare const __webpack_public_path__: string;
const root = typeof __webpack_public_path__ === 'undefined' ? '' : __webpack_public_path__;

// Figma Take flight layers in paint order. Bounds are percentages of the 360 × 254 artboard.
const illustrations: Record<string, [string, number, number, number, number][]> = {
  academy: [
    ['academy-flight-path', 16.128, 19.945, 33.621, 27.907],
    ['academy-paper-airplane', 9.583, 52.601, 26.749, 26.502],
    ['academy-blue-cover', 44.197, 14.511, 70.138, 46.371],
    ['academy-page-block', 43.443, 16.756, 65.927, 44.743],
    ['academy-open-pages', 41.063, 17.026, 65.108, 43.864],
    ['academy-bookmark', 52.142, 35.407, 8.796, 37.447],
    ['academy-pencil', 58.323, 76.759, 9.587, 32.074],
    ['academy-mint-sparkles', 30.533, 12.655, 73.579, 27.123],
  ],
  welcome: [
    ['welcome-flight-path', 16.128, 19.945, 33.621, 27.907],
    ['welcome-paper-airplane', 9.583, 52.601, 26.749, 26.502],
    ['welcome-blue-cover', 44.197, 14.511, 70.138, 46.371],
    ['welcome-page-block', 43.443, 16.756, 65.927, 44.743],
    ['welcome-open-pages', 41.063, 17.026, 65.108, 43.864],
    ['welcome-bookmark', 52.142, 35.407, 8.796, 37.447],
    ['welcome-pencil', 58.323, 76.759, 9.587, 32.074],
    ['welcome-mint-sparkles', 30.533, 12.655, 73.579, 27.123],
  ],
  phone: [
    ['phone-flight-path', 16.128, 19.945, 33.621, 27.907],
    ['phone-paper-airplane', 9.583, 52.601, 26.749, 26.502],
    ['phone-blue-cover', 44.197, 14.511, 70.138, 46.371],
    ['phone-page-block', 43.443, 16.756, 65.927, 44.743],
    ['phone-open-pages', 41.063, 17.026, 65.108, 43.864],
    ['phone-bookmark', 52.142, 35.407, 8.796, 37.447],
    ['phone-pencil', 58.323, 76.759, 9.587, 32.074],
    ['phone-mint-sparkles', 30.533, 12.655, 73.579, 27.123],
  ],
  rewind: [
    ['rewind-flight-marks', 8.373, 8.956, 72.087, 61.603],
    ['rewind-checker-pennant', 15.353, 20.274, 15.493, 30.315],
    ['rewind-binder', 35.371, 17.734, 49.052, 58.779],
    ['rewind-paper-airplane', 12.605, 34.726, 51.938, 44.481],
    ['rewind-pink-pencil', 54.712, 72.294, 17.912, 33.376],
    ['rewind-memphis-accents', 10.437, 12.291, 79.797, 83.462],
  ],
  'rewind-welcome': [
    ['rewind-welcome-flight-marks', 8.373, 8.956, 72.087, 61.603],
    ['rewind-welcome-checker-pennant', 15.353, 20.274, 15.493, 30.315],
    ['rewind-welcome-binder', 35.371, 17.734, 49.052, 58.779],
    ['rewind-welcome-paper-airplane', 12.605, 34.726, 51.938, 44.481],
    ['rewind-welcome-pink-pencil', 54.712, 72.294, 17.912, 33.376],
    ['rewind-welcome-memphis-accents', 10.437, 12.291, 79.797, 83.462],
  ],
  'dark-welcome': [
    ['dark-welcome-flight-marks', 8.373, 8.956, 72.087, 61.603],
    ['dark-welcome-checker-pennant', 15.353, 20.274, 15.493, 30.315],
    ['dark-welcome-binder', 35.371, 17.734, 49.052, 58.779],
    ['rewind-welcome-paper-airplane', 12.605, 34.726, 51.938, 44.481],
    ['rewind-welcome-pink-pencil', 54.712, 72.294, 17.912, 33.376],
    ['rewind-welcome-memphis-accents', 10.437, 12.291, 79.797, 83.462],
  ],
  'rewind-phone': [
    ['rewind-phone-flight-marks', 8.373, 8.956, 72.087, 61.603],
    ['rewind-phone-checker-pennant', 15.353, 20.274, 15.492, 30.315],
    ['rewind-phone-binder', 35.371, 17.734, 49.052, 58.779],
    ['rewind-phone-paper-airplane', 12.605, 34.726, 51.938, 44.481],
    ['rewind-phone-pink-pencil', 54.712, 72.294, 17.912, 33.376],
    ['rewind-phone-memphis-accents', 10.437, 12.291, 79.797, 83.462],
  ],
  'dark-phone': [
    ['dark-phone-flight-marks', 8.373, 8.956, 72.087, 61.603],
    ['rewind-phone-checker-pennant', 15.353, 20.274, 15.492, 30.315],
    ['dark-phone-binder', 35.371, 17.734, 49.052, 58.779],
    ['rewind-phone-paper-airplane', 12.605, 34.726, 51.938, 44.481],
    ['rewind-phone-pink-pencil', 54.712, 72.294, 17.912, 33.376],
    ['dark-phone-memphis-accents', 10.437, 12.291, 79.797, 83.462],
  ],
};
function layers(slot: string) {
  return illustrations[slot]
    .map(([name, top, left, width, height]) => {
      const x = (left / (100 - width)) * 100;
      const y = (top / (100 - height)) * 100;
      return (
        'url("' +
        root +
        'dashboard/' +
        name +
        '.svg") ' +
        x +
        '% ' +
        y +
        '% / ' +
        width +
        '% ' +
        height +
        '% no-repeat'
      );
    })
    .reverse()
    .join(',');
}
@Component({
  selector: 'ngx-flight',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    'aria-hidden': 'true',
    '[class.intro]': 'welcome()',
    '[style.--flight-academy]': "art['academy']",
    '[style.--flight-welcome]': "art['welcome']",
    '[style.--flight-phone]': "art['phone']",
    '[style.--flight-rewind]': "art['rewind']",
    '[style.--flight-rewind-welcome]': "art['rewind-welcome']",
    '[style.--flight-dark-welcome]': "art['dark-welcome']",
    '[style.--flight-rewind-phone]': "art['rewind-phone']",
    '[style.--flight-dark-phone]': "art['dark-phone']",
  },
  template: '',
  styles: [
    `
      :host {
        display: block;
        aspect-ratio: 360/254;
        width: 36.6%;
        position: absolute;
        right: 2.3%;
        top: 8%;
        --standard-art: var(--flight-academy);
        --intro-art: var(--flight-welcome);
        --small-art: var(--flight-phone);
        background: var(--standard-art);
      }
      :host(.intro) {
        width: min(32%, 351px);
        right: 5%;
        top: 8%;
        background: var(--intro-art);
      }
      :host-context([data-ngx-theme^='rewind']) {
        --standard-art: var(--flight-rewind);
        --intro-art: var(--flight-rewind-welcome);
        --small-art: var(--flight-rewind-phone);
      }
      :host-context([data-ngx-theme='rewind-dark']) {
        --intro-art: var(--flight-dark-welcome);
        --small-art: var(--flight-dark-phone);
      }
      @container widget (max-width:610px) {
        :host,
        :host(.intro) {
          width: min(37.5%, 155px);
          right: 5%;
          top: auto;
          bottom: 7%;
          background: var(--small-art);
        }
      }
    `,
  ],
})
export class FlightComponent {
  readonly welcome = input(false);
  readonly art = flightArt;
}
const flightArt = Object.fromEntries(Object.keys(illustrations).map((key) => [key, layers(key)]));
