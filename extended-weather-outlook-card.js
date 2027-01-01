const CARD_TAG = 'extended-weather-outlook-card';
const EDITOR_TAG = 'extended-weather-outlook-card-editor';
const DEFAULT_TITLE = 'Extended Outlook';
const FORECAST_REFRESH_MS = 600000;
const FORECAST_RETRY_MS = 60000;

const ROW_STYLES = ['bars', 'table'];
const SUMMARY_STYLES = ['overview', 'rain_total'];
const TOGGLE_KEYS = ['show_condition', 'show_precip', 'show_range', 'show_wind', 'show_summary', 'show_column_headers', 'show_legend'];

const CONDITION_LABELS = {
  'clear-night': 'Clear Night',
  cloudy: 'Cloudy',
  exceptional: 'Exceptional',
  fog: 'Fog',
  hail: 'Hail',
  lightning: 'Thunderstorm',
  'lightning-rainy': 'Thunderstorm',
  partlycloudy: 'Partly Cloudy',
  pouring: 'Pouring',
  rainy: 'Rainy',
  snowy: 'Snowy',
  'snowy-rainy': 'Snow & Rain',
  sunny: 'Sunny',
  windy: 'Windy',
  'windy-variant': 'Windy',
};

const DROP_SVG = '<svg class="drop" viewBox="0 0 14 16" aria-hidden="true"><path d="M7 1.2C7 1.2 1.8 7.4 1.8 10.6a5.2 5.2 0 1 0 10.4 0C12.2 7.4 7 1.2 7 1.2z" fill="currentColor"/></svg>';
const WIND_SVG = '<svg class="wind-ico" width="15" height="13" viewBox="0 0 18 14" aria-hidden="true"><path d="M1 5h11a2 2 0 1 0-2-2M1 9h14a2 2 0 1 1-2 2M1 12h7" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>';

let uidCounter = 0;

function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

function toNumber(value) {
  if (value === null || value === undefined || typeof value === 'boolean') return null;
  const text = String(value).trim();
  if (!text || text === 'unavailable' || text === 'unknown' || text === 'none') return null;
  const num = Number(text);
  return Number.isFinite(num) ? num : null;
}

function normalizeConfig(raw) {
  const src = raw && typeof raw === 'object' ? raw : {};
  const density = ['compact', 'standard', 'comfortable'].includes(src.density) ? src.density : 'standard';
  let days = Math.round(Number(src.days));
  if (!Number.isFinite(days)) days = 8;
  days = clamp(days, 3, 10);
  const out = {
    ...src,
    type: src.type || 'custom:' + CARD_TAG,
    title: src.title !== undefined && src.title !== null ? String(src.title) : DEFAULT_TITLE,
    weather_entity: typeof src.weather_entity === 'string' ? src.weather_entity.trim() : '',
    temperature_entity: typeof src.temperature_entity === 'string' ? src.temperature_entity.trim() : '',
    days,
    density,
    row_style: ROW_STYLES.includes(src.row_style) ? src.row_style : 'bars',
    summary_style: SUMMARY_STYLES.includes(src.summary_style) ? src.summary_style : 'overview',
  };
  TOGGLE_KEYS.forEach((key) => {
    out[key] = src[key] !== false;
  });
  return out;
}

function conditionLabel(condition) {
  const key = String(condition || '').toLowerCase();
  if (CONDITION_LABELS[key]) return CONDITION_LABELS[key];
  if (!key) return '';
  return key.replace(/[-_]+/g, ' ').replace(/\b\w/g, (m) => m.toUpperCase());
}

function conditionIcon(condition, size) {
  const c = String(condition || '').toLowerCase();
  const id = 'ewo' + (++uidCounter);
  const cloud = (top, bottom) => '<defs><linearGradient id="' + id + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="' + top + '"/><stop offset="100%" stop-color="' + bottom + '"/></linearGradient></defs>';
  const wrap = (inner) => '<svg class="wx" width="' + size + '" height="' + size + '" viewBox="0 0 36 36" aria-hidden="true">' + inner + '</svg>';
  const cloudPath = (d) => '<path d="' + d + '" fill="url(#' + id + ')"/>';
  const mainCloud = cloudPath('M10 22h16a6 6 0 0 0 1-11.9A8 8 0 0 0 11.4 8.5 5.5 5.5 0 0 0 10 22z');
  const sun = (cx, cy, r) => '<circle cx="' + cx + '" cy="' + cy + '" r="' + r + '" fill="#fbbf24" stroke="#f59e0b" stroke-width="0.8"/>' +
    '<g stroke="#fbbf24" stroke-width="1.8" stroke-linecap="round">' +
    '<line x1="' + cx + '" y1="' + (cy - r - 5) + '" x2="' + cx + '" y2="' + (cy - r - 2) + '"/><line x1="' + cx + '" y1="' + (cy + r + 2) + '" x2="' + cx + '" y2="' + (cy + r + 5) + '"/>' +
    '<line x1="' + (cx - r - 5) + '" y1="' + cy + '" x2="' + (cx - r - 2) + '" y2="' + cy + '"/><line x1="' + (cx + r + 2) + '" y1="' + cy + '" x2="' + (cx + r + 5) + '" y2="' + cy + '"/>' +
    '<line x1="' + (cx - r - 3.5) + '" y1="' + (cy - r - 3.5) + '" x2="' + (cx - r - 1.5) + '" y2="' + (cy - r - 1.5) + '"/><line x1="' + (cx + r + 1.5) + '" y1="' + (cy + r + 1.5) + '" x2="' + (cx + r + 3.5) + '" y2="' + (cy + r + 3.5) + '"/>' +
    '<line x1="' + (cx + r + 1.5) + '" y1="' + (cy - r - 1.5) + '" x2="' + (cx + r + 3.5) + '" y2="' + (cy - r - 3.5) + '"/><line x1="' + (cx - r - 3.5) + '" y1="' + (cy + r + 3.5) + '" x2="' + (cx - r - 1.5) + '" y2="' + (cy + r + 1.5) + '"/>' +
    '</g>';
  const moon = () => '<defs><linearGradient id="' + id + 'm" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#fef08a"/><stop offset="100%" stop-color="#f59e0b"/></linearGradient></defs>' +
    '<path d="M21.5 6.5a11.5 11.5 0 1 0 8 19.5A9.6 9.6 0 0 1 21.5 6.5z" fill="url(#' + id + 'm)"/>' +
    '<circle cx="26.5" cy="10.5" r="1.6" fill="#fde047"/><circle cx="30" cy="16" r="1.1" fill="#fef08a"/><circle cx="23.5" cy="16" r="0.9" fill="#fde047"/>';
  const rainLine = (x) => '<line x1="' + x + '" y1="25" x2="' + (x - 2) + '" y2="31" stroke="#38bdf8" stroke-width="2.3" stroke-linecap="round"/>';

  if (c.includes('lightning')) {
    return wrap(cloud('#cbd5e1', '#64748b') + mainCloud +
      '<polygon points="18,18 13,26 17.5,26 15.5,33 23,23.5 18.5,23.5 21,18" fill="#facc15" stroke="#ca8a04" stroke-width="0.6"/>' +
      (c.includes('rain') ? '<line x1="10" y1="25" x2="8.5" y2="29" stroke="#38bdf8" stroke-width="2" stroke-linecap="round"/><line x1="25" y1="25" x2="23.5" y2="29" stroke="#38bdf8" stroke-width="2" stroke-linecap="round"/>' : ''));
  }
  if (c.includes('snowy-rainy') || c.includes('hail')) {
    return wrap(cloud('#e2e8f0', '#94a3b8') + mainCloud +
      '<line x1="12" y1="25" x2="10" y2="30" stroke="#38bdf8" stroke-width="2.3" stroke-linecap="round"/>' +
      '<circle cx="18" cy="28" r="1.8" fill="#f8fafc"/><circle cx="25" cy="28" r="1.8" fill="#f8fafc"/>');
  }
  if (c.includes('snow')) {
    return wrap(cloud('#e2e8f0', '#94a3b8') + mainCloud +
      '<circle cx="12" cy="28" r="1.8" fill="#f8fafc"/><circle cx="18.5" cy="30" r="1.8" fill="#f8fafc"/><circle cx="25" cy="28" r="1.8" fill="#f8fafc"/>');
  }
  if (c.includes('rain') || c.includes('pouring')) {
    return wrap(cloud('#e2e8f0', '#94a3b8') + mainCloud + rainLine(12) + rainLine(18.5) + rainLine(25));
  }
  if (c.includes('fog')) {
    return wrap(cloud('#e2e8f0', '#94a3b8') + cloudPath('M10 20h16a6 6 0 0 0 1-11.9A8 8 0 0 0 11.4 6.5 5.5 5.5 0 0 0 10 20z') +
      '<line x1="7" y1="25" x2="29" y2="25" stroke="#cbd5e1" stroke-width="2" stroke-linecap="round"/>' +
      '<line x1="10" y1="30" x2="26" y2="30" stroke="#94a3b8" stroke-width="2" stroke-linecap="round"/>');
  }
  if (c.includes('partly')) {
    const front = cloud('#f1f5f9', '#94a3b8') + cloudPath('M11 27h15a5.5 5.5 0 0 0 1-10.9A7.5 7.5 0 0 0 12.3 14.6 5 5 0 0 0 11 27z');
    if (c.includes('night')) return wrap(moon() + front);
    return wrap(sun(13, 13, 5.5) + front);
  }
  if (c === 'clear-night' || c.includes('clear-night')) return wrap(moon());
  if (c.includes('cloud') || c.includes('windy-variant')) {
    return wrap(cloud('#e2e8f0', '#94a3b8') + cloudPath('M10 25h16a6 6 0 0 0 1-11.9A8 8 0 0 0 11.4 11.5 5.5 5.5 0 0 0 10 25z'));
  }
  if (c.includes('windy')) {
    return wrap(sun(17, 15, 6) +
      '<line x1="5" y1="27" x2="27" y2="27" stroke="#cbd5e1" stroke-width="2" stroke-linecap="round"/>' +
      '<line x1="9" y1="32" x2="31" y2="32" stroke="#94a3b8" stroke-width="2" stroke-linecap="round"/>');
  }
  if (c.includes('exceptional')) {
    return wrap(sun(18, 18, 7) + '<circle cx="18" cy="18" r="12.5" fill="none" stroke="#fb7185" stroke-width="1.6" stroke-dasharray="3 3"/>');
  }
  if (!c || c === 'unknown' || c === 'unavailable') {
    return wrap('<circle cx="18" cy="18" r="11" fill="none" stroke="#94a3b8" stroke-width="1.8"/><text x="18" y="23" text-anchor="middle" fill="#94a3b8" font-size="15" font-weight="800">?</text>');
  }
  return wrap(sun(18, 18, 7));
}

function parseForecastDate(value) {
  if (value instanceof Date) return Number.isNaN(value.getTime()) ? null : value;
  const text = String(value || '').trim();
  if (!text) return null;
  const dateOnly = /^(\d{4})-(\d{2})-(\d{2})$/.exec(text);
  if (dateOnly) return new Date(Number(dateOnly[1]), Number(dateOnly[2]) - 1, Number(dateOnly[3]), 12);
  const parsed = new Date(text);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

function sameLocalDay(a, b) {
  return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
}

function tempUnitKind(unit) {
  const u = String(unit || '').toUpperCase();
  if (u.includes('F')) return 'F';
  if (u.includes('C')) return 'C';
  if (u.includes('K')) return 'K';
  return '';
}

function convertTemp(value, from, to) {
  if (value === null) return null;
  if (!from || !to || from === to) return value;
  let c = value;
  if (from === 'F') c = (value - 32) * 5 / 9;
  else if (from === 'K') c = value - 273.15;
  if (to === 'F') return c * 9 / 5 + 32;
  if (to === 'K') return c + 273.15;
  return c;
}

function precipUnitInfo(unit) {
  const u = String(unit || '').toLowerCase().replace(/\s+/g, '');
  if (u.startsWith('mm')) return { suffix: ' mm', decimals: 1 };
  if (u.startsWith('cm')) return { suffix: ' cm', decimals: 1 };
  return { suffix: '"', decimals: 2 };
}

function formatPrecip(value, info) {
  if (value === null) return '';
  return value.toFixed(info.decimals) + info.suffix;
}

function formatTemp(value) {
  if (value === null || value === undefined) return '—';
  const rounded = Math.round(value);
  return (Object.is(rounded, -0) ? 0 : rounded) + '°';
}

function isInsidePicker(el) {
  let node = el;
  let guard = 0;
  while (node && guard < 60) {
    guard += 1;
    const name = String(node.localName || '').toLowerCase();
    if (name === 'hui-card-picker' || name === 'hui-card-preview' || name === 'hui-dialog-create-card') return true;
    if (node.parentNode) node = node.parentNode;
    else if (node.host) node = node.host;
    else break;
    if (node && node.nodeType === 11 && node.host) node = node.host;
  }
  return false;
}

function demoForecast() {
  const base = new Date();
  base.setHours(12, 0, 0, 0);
  const rows = [
    ['partlycloudy', 64, 48, 10, 0, 8],
    ['sunny', 67, 46, 0, 0, 6],
    ['cloudy', 62, 47, 20, 0, 10],
    ['rainy', 58, 49, 70, 0.32, 14],
    ['pouring', 56, 48, 90, 0.86, 18],
    ['lightning-rainy', 57, 50, 80, 0.41, 16],
    ['snowy-rainy', 41, 33, 60, 0.18, 12],
    ['snowy', 38, 29, 50, 0.12, 11],
    ['fog', 52, 40, 20, 0, 4],
    ['partlycloudy', 60, 42, 10, 0, 7],
  ];
  return rows.map((row, i) => {
    const d = new Date(base.getTime());
    d.setDate(base.getDate() + i);
    return {
      datetime: d.toISOString(),
      condition: row[0],
      temperature: row[1],
      templow: row[2],
      precipitation_probability: row[3],
      precipitation: row[4],
      wind_speed: row[5],
    };
  });
}

function autoDetectEntities(hass) {
  if (!hass || !hass.states) return {};
  const states = Object.values(hass.states);
  const patch = {};
  const usable = (s) => s.state !== 'unavailable' && s.state !== 'unknown';

  const weathers = states.filter((s) => String(s.entity_id || '').startsWith('weather.'));
  if (weathers.length) {
    const score = (s) => {
      const features = Number(s.attributes?.supported_features) || 0;
      const text = (s.entity_id + ' ' + String(s.attributes?.friendly_name || '')).toLowerCase();
      return (usable(s) ? 0 : 4) + ((features & 1) ? 0 : 2) + (/forecast|daily|home|weather/.test(text) ? -1 : 0);
    };
    weathers.sort((a, b) => score(a) - score(b) || a.entity_id.length - b.entity_id.length);
    patch.weather_entity = weathers[0].entity_id;
  }

  const dc = (s) => String(s.attributes?.device_class || '').toLowerCase();
  const text = (s) => (s.entity_id + ' ' + String(s.attributes?.friendly_name || '')).toLowerCase().replace(/[_-]+/g, ' ');
  const temps = states.filter((s) => String(s.entity_id || '').startsWith('sensor.') && dc(s) === 'temperature' && usable(s) && toNumber(s.state) !== null);
  const excluded = /feel|apparent|dew|indoor|inside|room|wet bulb|wetbulb|heat index|wind chill|battery|cpu|gpu|disk|water|soil|year|month|high|low|max|min|average|avg|swing|record/;
  const candidates = temps.filter((s) => !excluded.test(text(s)));
  const ranked = [
    (s) => /weather|outdoor|outside|exterior|station/.test(text(s)),
    () => true,
  ];
  for (const predicate of ranked) {
    const hits = candidates.filter(predicate).sort((a, b) => a.entity_id.length - b.entity_id.length);
    if (hits.length) {
      patch.temperature_entity = hits[0].entity_id;
      break;
    }
  }
  return patch;
}

class ExtendedWeatherOutlookCard extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: 'open' });
    this._config = normalizeConfig({});
    this._hass = null;
    this._rendered = false;
    this._forecast = null;
    this._forecastFor = '';
    this._lastFetch = 0;
    this._lastAttemptFor = '';
    this._lastAttemptAt = 0;
    this._fetching = false;
    this._unsubscribe = null;
    this._subscribedFor = '';
    this._subscribingFor = '';
    this._subToken = 0;
    this._subFailedFor = '';
    this._subFailedAt = 0;
    this._forecastSettledFor = '';
    this._timer = null;
    this._lastSig = '';
  }

  static getConfigElement() {
    return document.createElement(EDITOR_TAG);
  }

  static getStubConfig() {
    return { title: DEFAULT_TITLE, days: 8, density: 'standard' };
  }

  setConfig(config) {
    if (!config || typeof config !== 'object') throw new Error('Invalid configuration');
    const previous = this._config.weather_entity;
    this._config = normalizeConfig(config);
    if (previous !== this._config.weather_entity) {
      this._forecast = null;
      this._forecastFor = '';
      this._lastFetch = 0;
      this._lastAttemptFor = '';
      this._lastAttemptAt = 0;
      this._subFailedFor = '';
      this._subFailedAt = 0;
      this._forecastSettledFor = '';
      this._teardownSubscription();
    }
    this._lastSig = '';
    this._renderShell();
    this._update();
  }

  set hass(hass) {
    this._hass = hass;
    if (!this._rendered) this._renderShell();
    this._ensureForecast();
    this._update();
  }

  connectedCallback() {
    if (!this._rendered) this._renderShell();
    if (!this._timer) {
      this._timer = setInterval(() => {
        this._ensureForecast();
        this._update();
      }, 60000);
    }
    this._ensureForecast();
    this._update();
  }

  disconnectedCallback() {
    if (this._timer) {
      clearInterval(this._timer);
      this._timer = null;
    }
    this._teardownSubscription();
  }

  getCardSize() {
    return 2 + Math.ceil(this._config.days * (this._config.density === 'compact' ? 0.8 : 1));
  }

  getGridOptions() {
    return { columns: 12, min_columns: 6 };
  }

  _isDemo() {
    return !this._config.weather_entity || isInsidePicker(this);
  }

  _state(id) {
    if (!id || !this._hass || !this._hass.states) return null;
    return this._hass.states[id] || null;
  }

  _teardownSubscription() {
    this._subToken += 1;
    const unsub = this._unsubscribe;
    this._unsubscribe = null;
    this._subscribedFor = '';
    this._subscribingFor = '';
    if (typeof unsub === 'function') {
      try {
        const result = unsub();
        if (result && typeof result.catch === 'function') result.catch(() => {});
      } catch (_) {}
    }
  }

  _ensureForecast() {
    if (this._isDemo() || !this._hass || !this.isConnected) return;
    const entityId = this._config.weather_entity;
    if (!entityId) return;
    const connection = this._hass.connection;
    if (connection && typeof connection.subscribeMessage === 'function') {
      if (this._subscribedFor === entityId && this._unsubscribe) return;
      if (this._subscribingFor === entityId) return;
      if (this._subFailedFor === entityId && Date.now() - this._subFailedAt < FORECAST_RETRY_MS) {
        this._fetchForecast();
        return;
      }
      this._teardownSubscription();
      const token = ++this._subToken;
      this._subscribingFor = entityId;
      try {
        const pending = connection.subscribeMessage(
          (msg) => {
            if (token !== this._subToken || this._config.weather_entity !== entityId) return;
            if (msg && Array.isArray(msg.forecast)) {
              const now = Date.now();
              this._forecast = msg.forecast;
              this._forecastFor = entityId;
              this._forecastSettledFor = entityId;
              this._lastFetch = now;
              this._lastAttemptFor = entityId;
              this._lastAttemptAt = now;
              this._subFailedFor = '';
              this._subFailedAt = 0;
              this._update();
            }
          },
          { type: 'weather/subscribe_forecast', forecast_type: 'daily', entity_id: entityId }
        );
        Promise.resolve(pending).then((unsub) => {
          if (token !== this._subToken || !this.isConnected || this._config.weather_entity !== entityId) {
            if (typeof unsub === 'function') {
              try {
                const res = unsub();
                if (res && typeof res.catch === 'function') res.catch(() => {});
              } catch (_) {}
            }
            return;
          }
          this._subscribingFor = '';
          this._subscribedFor = entityId;
          this._unsubscribe = typeof unsub === 'function' ? unsub : null;
          this._subFailedFor = '';
          this._subFailedAt = 0;
        }).catch(() => {
          if (token !== this._subToken) return;
          this._subscribingFor = '';
          this._subscribedFor = '';
          this._unsubscribe = null;
          this._subFailedFor = entityId;
          this._subFailedAt = Date.now();
          this._fetchForecast();
        });
      } catch (_) {
        if (token === this._subToken) {
          this._subscribingFor = '';
          this._subscribedFor = '';
          this._unsubscribe = null;
          this._subFailedFor = entityId;
          this._subFailedAt = Date.now();
          this._fetchForecast();
        }
      }
      return;
    }
    this._fetchForecast();
  }

  async _fetchForecast() {
    const entityId = this._config.weather_entity;
    if (!entityId || !this._hass || this._fetching) return;
    const haveData = this._forecastFor === entityId && Array.isArray(this._forecast) && this._forecast.length > 0;
    const waitMs = haveData ? FORECAST_REFRESH_MS : FORECAST_RETRY_MS;
    if (this._lastAttemptFor === entityId && Date.now() - this._lastAttemptAt < waitMs) return;
    const hass = this._hass;
    this._fetching = true;
    this._lastAttemptFor = entityId;
    this._lastAttemptAt = Date.now();
    try {
      let list = null;
      if (typeof hass.callWS === 'function') {
        const res = await hass.callWS({
          type: 'call_service',
          domain: 'weather',
          service: 'get_forecasts',
          service_data: { type: 'daily' },
          target: { entity_id: entityId },
          return_response: true,
        }).catch(() => null);
        const candidate = res?.response?.[entityId]?.forecast;
        if (Array.isArray(candidate)) list = candidate;
      }
      if (!list && typeof hass.callApi === 'function') {
        const res = await hass.callApi('POST', 'services/weather/get_forecasts?return_response', {
          entity_id: entityId,
          type: 'daily',
        }).catch(() => null);
        const candidate = res?.service_response?.[entityId]?.forecast;
        if (Array.isArray(candidate)) list = candidate;
      }
      if (this._config.weather_entity === entityId) {
        if (list) {
          this._forecast = list;
          this._forecastFor = entityId;
        }
        const now = Date.now();
        this._lastFetch = now;
        this._lastAttemptFor = entityId;
        this._lastAttemptAt = now;
        this._forecastSettledFor = entityId;
      }
    } catch (_) {
      if (this._config.weather_entity === entityId) {
        const now = Date.now();
        this._lastFetch = now;
        this._lastAttemptFor = entityId;
        this._lastAttemptAt = now;
      }
    } finally {
      this._fetching = false;
      this._update();
      if (this._config.weather_entity && this._config.weather_entity !== entityId) this._ensureForecast();
    }
  }

  _dailyForecast() {
    const entityId = this._config.weather_entity;
    if (this._forecastFor === entityId && Array.isArray(this._forecast) && this._forecast.length) return this._forecast;
    const st = this._state(entityId);
    const legacy = st && st.attributes ? st.attributes.forecast : null;
    if (Array.isArray(legacy) && legacy.length) return legacy;
    return [];
  }

  _weatherUnits() {
    const st = this._state(this._config.weather_entity);
    const a = st && st.attributes ? st.attributes : {};
    const sysTemp = this._hass?.config?.unit_system?.temperature || '';
    const windUnit = a.wind_speed_unit || (String(sysTemp).includes('C') ? 'km/h' : 'mph');
    return {
      temp: tempUnitKind(a.temperature_unit) || tempUnitKind(sysTemp) || 'F',
      precip: precipUnitInfo(a.precipitation_unit || (String(sysTemp).includes('C') ? 'mm' : 'in')),
      wind: String(windUnit),
    };
  }

  _currentTemp(targetUnit) {
    const sensor = this._state(this._config.temperature_entity);
    if (sensor) {
      const value = toNumber(sensor.state);
      if (value !== null) {
        const from = tempUnitKind(sensor.attributes?.unit_of_measurement) || targetUnit;
        return convertTemp(value, from, targetUnit);
      }
    }
    const weather = this._state(this._config.weather_entity);
    const value = weather && weather.attributes ? toNumber(weather.attributes.temperature) : null;
    return value;
  }

  _collect() {
    const c = this._config;
    const demo = this._isDemo();
    const units = demo ? { temp: 'F', precip: precipUnitInfo('in'), wind: 'mph' } : this._weatherUnits();
    const raw = demo ? demoForecast() : this._dailyForecast();
    const today = new Date();
    const days = raw.slice(0, c.days).map((item, index) => {
      const d = item && typeof item === 'object' ? item : {};
      const date = parseForecastDate(d.datetime);
      const high = toNumber(d.temperature);
      const lowRaw = toNumber(d.templow);
      const low = lowRaw !== null ? lowRaw : high;
      const pop = toNumber(d.precipitation_probability);
      const amount = toNumber(d.precipitation);
      const isToday = date ? sameLocalDay(date, today) : index === 0;
      let name;
      if (isToday) name = 'Today';
      else if (date) name = date.toLocaleDateString(undefined, { weekday: 'short' });
      else name = 'Day ' + (index + 1);
      return {
        index,
        date,
        isToday,
        name,
        dateText: date ? date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' }) : '',
        condition: String(d.condition || ''),
        high: high !== null ? high : low,
        low: low !== null ? low : high,
        pop: pop === null ? null : Math.round(clamp(pop, 0, 100)),
        amount: amount === null ? null : Math.max(0, amount),
        wind: toNumber(d.wind_speed),
      };
    });
    const current = demo ? 52 : this._currentTemp(units.temp);
    return { demo, days, units, current, loading: !demo && !days.length };
  }

  _signature(data) {
    return JSON.stringify([this._config, data.demo, data.units, data.current, data.days.map((d) => [d.name, d.dateText, d.condition, d.high, d.low, d.pop, d.amount, d.wind, d.isToday])]);
  }

  _renderShell() {
    if (this._rendered) return;
    this._rendered = true;
    this.shadowRoot.innerHTML = '<style>' + this._styles() + '</style><ha-card><div class="card" id="root"></div></ha-card>';
    this.shadowRoot.addEventListener('click', (ev) => {
      const target = ev.target && ev.target.closest ? ev.target.closest('[data-eid]') : null;
      if (!target) return;
      const entityId = target.getAttribute('data-eid');
      if (!entityId || this._isDemo()) return;
      this.dispatchEvent(new CustomEvent('hass-more-info', { bubbles: true, composed: true, detail: { entityId } }));
    });
  }

  _update() {
    if (!this._rendered) return;
    const data = this._collect();
    const sig = this._signature(data);
    if (sig === this._lastSig) return;
    this._lastSig = sig;
    const root = this.shadowRoot.getElementById('root');
    if (root) root.innerHTML = this._html(data);
    const card = this.shadowRoot.querySelector('ha-card');
    if (card) card.classList.toggle('demo', data.demo);
  }

  _summary(data) {
    const days = data.days;
    const lows = days.map((d) => d.low).filter((v) => v !== null);
    const highs = days.map((d) => d.high).filter((v) => v !== null);
    const parts = [];
    if (lows.length && highs.length) {
      parts.push(formatTemp(Math.min(...lows)) + '–' + formatTemp(Math.max(...highs)));
    }
    let wettest = null;
    days.forEach((d) => {
      if (d.amount !== null && d.amount > 0 && (!wettest || d.amount > wettest.amount)) wettest = d;
    });
    if (wettest) {
      parts.push('Wettest ' + wettest.name + ' ' + formatPrecip(wettest.amount, data.units.precip));
    } else {
      let chance = null;
      days.forEach((d) => {
        if (d.pop !== null && d.pop > 0 && (!chance || d.pop > chance.pop)) chance = d;
      });
      if (chance) parts.push('Wettest ' + chance.name + ' ' + chance.pop + '%');
      else parts.push(days.length + (days.length === 1 ? ' Day' : ' Days'));
    }
    return parts.join(' · ');
  }

  _precipPill(day, units) {
    const hasPop = day.pop !== null;
    const hasAmount = day.amount !== null && day.amount > 0;
    if (!hasPop && day.amount === null) return '<span class="pp pp-empty">—</span>';
    const low = (!hasPop || day.pop <= 25) && !hasAmount;
    const heavy = hasAmount && day.amount >= (units.precip.suffix === '"' ? 0.5 : 12);
    const text = [];
    if (hasPop) text.push('<span class="pp-pop">' + day.pop + '%</span>');
    if (hasAmount) text.push('<span class="pp-amt">' + escapeHtml(formatPrecip(day.amount, units.precip)) + '</span>');
    if (!text.length) text.push('<span class="pp-pop">0' + escapeHtml(units.precip.suffix) + '</span>');
    return '<span class="pp' + (low ? ' low' : '') + (heavy ? ' heavy' : '') + '">' + DROP_SVG + text.join('<span class="pp-sep">·</span>') + '</span>';
  }

  _rangeBar(day, scale, current) {
    if (day.low === null || day.high === null) return '<div class="bar"><div class="track"></div></div>';
    const span = scale.max - scale.min;
    const pos = (v) => (span > 0 ? clamp(((v - scale.min) / span) * 100, 0, 100) : 50);
    const left = pos(Math.min(day.low, day.high));
    const right = pos(Math.max(day.low, day.high));
    const width = Math.max(right - left, 0);
    let dot = '';
    if (day.isToday && current !== null && current !== undefined) {
      dot = '<span class="now" style="left:' + pos(current).toFixed(2) + '%" title="Now ' + escapeHtml(formatTemp(current)) + '"></span>';
    }
    return '<div class="bar"><div class="track"></div>' +
      '<div class="fill" style="left:' + left.toFixed(2) + '%;width:' + width.toFixed(2) + '%;min-width:8px;background-size:' + (width > 0 ? (10000 / Math.max(width, 0.01)).toFixed(2) : '100') + '% 100%;background-position:' + (width > 0 && width < 100 ? ((left / (100 - width)) * 100).toFixed(2) : '0') + '% 0"></div>' +
      dot + '</div>';
  }

  _html(data) {
    const c = this._config;
    const eid = !data.demo && c.weather_entity ? ' data-eid="' + escapeHtml(c.weather_entity) + '"' : '';
    const title = c.title.trim();
    let headerRight = '';
    if (c.show_summary && data.days.length) {
      if (c.summary_style === 'rain_total') {
        const totalRain = data.days.reduce((a, d) => a + Math.max(0, d.amount ?? 0), 0);
        headerRight = '<div class="head-right">' +
          '<span class="summary"' + eid + '>' + DROP_SVG + ' ' + data.days.length + '-DAY RAIN: ' + escapeHtml(formatPrecip(totalRain, data.units.precip)) + '</span>' +
          '<span class="head-days">' + data.days.length + '-DAY</span>' +
        '</div>';
      } else {
        headerRight = '<span class="summary"' + eid + '>' + escapeHtml(this._summary(data)) + '</span>';
      }
    }
    const header = (title || headerRight)
      ? '<div class="head">' +
          (title ? '<span class="title"' + eid + '>' + escapeHtml(title) + '</span>' : '<span></span>') +
          headerRight +
        '</div>'
      : '';

    if (!data.days.length) {
      const st = this._state(c.weather_entity);
      const message = !st
        ? 'Weather entity not found.'
        : (st.state === 'unavailable' ? 'Weather entity is unavailable.' : (this._forecastSettledFor === c.weather_entity ? 'No daily forecast available' : 'Loading daily forecast…'));
      return '<div class="card-inner density-' + c.density + '">' + header + '<div class="empty">' + escapeHtml(message) + '</div></div>';
    }

    const lows = data.days.map((d) => d.low).filter((v) => v !== null);
    const highs = data.days.map((d) => d.high).filter((v) => v !== null);
    const scaleValues = lows.concat(highs);
    if (data.current !== null && data.current !== undefined && data.days.some((d) => d.isToday)) scaleValues.push(data.current);
    const scale = scaleValues.length ? { min: Math.min(...scaleValues), max: Math.max(...scaleValues) } : { min: 0, max: 1 };

    const iconSize = c.density === 'compact' ? 28 : (c.density === 'comfortable' ? 36 : 32);
    const windHtml = (day) => '<div class="wind">' + WIND_SVG + '<span>' + (day.wind !== null && day.wind !== undefined ? Math.round(day.wind) + ' ' + escapeHtml(data.units.wind) : '—') + '</span></div>';

    if (c.row_style === 'table') {
      const tCls = ['t-rows'];
      if (!c.show_precip) tCls.push('no-precip');
      if (!c.show_wind) tCls.push('no-wind');
      const colHead = c.show_column_headers
        ? '<div class="t-cols' + (!c.show_precip ? ' no-precip' : '') + (!c.show_wind ? ' no-wind' : '') + '">' +
            '<span>Day</span><span>Sky</span><span>High / Low</span>' +
            (c.show_precip ? '<span>Rain %</span><span class="tc-amt">Rain ' + (data.units.precip.suffix === '"' ? 'In' : escapeHtml(data.units.precip.suffix.trim())) + '</span>' : '') +
            (c.show_wind ? '<span class="tc-wind">Wind</span>' : '') +
          '</div>'
        : '';
      const tRows = data.days.map((day) => {
        const heavy = day.amount !== null && day.amount >= (data.units.precip.suffix === '"' ? 0.5 : 12);
        const rainClass = day.amount !== null && day.amount > 0 ? (heavy ? 'heavy' : '') : 'none';
        const rainTxt = day.amount !== null && day.amount > 0 ? formatPrecip(day.amount, data.units.precip) : '—';
        return '<div class="t-row' + (day.isToday ? ' today' : '') + '"' + eid + '>' +
          '<div class="day"><span class="day-name">' + escapeHtml(day.name) + '</span>' + (day.dateText ? '<span class="day-date">' + escapeHtml(day.dateText) + '</span>' : '') + '</div>' +
          '<div class="icon">' + conditionIcon(day.condition, iconSize) + '</div>' +
          '<div class="t-temps"><span class="t-hi">' + escapeHtml(formatTemp(day.high)) + '</span><span class="t-slash">/</span><span class="t-lo">' + escapeHtml(formatTemp(day.low)) + '</span></div>' +
          (c.show_precip ? '<div class="t-pop' + (day.pop !== null && day.pop <= 25 ? ' low' : '') + '">' + DROP_SVG + ' ' + (day.pop !== null ? day.pop + '%' : '—') + '</div>' : '') +
          (c.show_precip ? '<div class="t-amt-cell"><span class="t-rain-in ' + rainClass + '">' + escapeHtml(rainTxt) + '</span></div>' : '') +
          (c.show_wind ? windHtml(day) : '') +
        '</div>';
      }).join('');
      return '<div class="card-inner table-mode density-' + c.density + '">' + header + colHead + '<div class="' + tCls.join(' ') + '">' + tRows + '</div></div>';
    }

    const classes = ['rows'];
    if (!c.show_condition) classes.push('no-cond');
    if (!c.show_precip) classes.push('no-precip');
    if (!c.show_range) classes.push('no-range');
    if (c.show_wind) classes.push('has-wind');

    const rows = data.days.map((day) => {
      const cond = conditionLabel(day.condition);
      return '<div class="row' + (day.isToday ? ' today' : '') + '"' + eid + '>' +
        '<div class="day"><span class="day-name">' + escapeHtml(day.name) + '</span>' + (day.dateText ? '<span class="day-date">' + escapeHtml(day.dateText) + '</span>' : '') + '</div>' +
        '<div class="icon">' + conditionIcon(day.condition, iconSize) + '</div>' +
        (c.show_condition ? '<div class="cond">' + escapeHtml(cond || '—') + '</div>' : '') +
        (c.show_precip ? '<div class="precip">' + this._precipPill(day, data.units) + '</div>' : '') +
        '<div class="lo">' + escapeHtml(formatTemp(day.low)) + '</div>' +
        (c.show_range ? '<div class="range">' + this._rangeBar(day, scale, data.current) + '</div>' : '') +
        '<div class="hi">' + escapeHtml(formatTemp(day.high)) + '</div>' +
        (c.show_wind ? windHtml(day) : '') +
      '</div>';
    }).join('');

    const legend = c.show_legend && c.show_range && data.current !== null && data.current !== undefined && data.days.some((d) => d.isToday)
      ? '<div class="legend"><span class="legend-dot"></span><span>Now ' + escapeHtml(formatTemp(data.current)) + '</span><span class="legend-sep">·</span><span>Range ' + escapeHtml(formatTemp(scale.min)) + ' to ' + escapeHtml(formatTemp(scale.max)) + '</span></div>'
      : (c.show_legend && c.show_range ? '<div class="legend"><span>Range ' + escapeHtml(formatTemp(scale.min)) + ' to ' + escapeHtml(formatTemp(scale.max)) + '</span></div>' : '');

    return '<div class="card-inner density-' + c.density + '">' + header + '<div class="' + classes.join(' ') + '">' + rows + '</div>' + legend + '</div>';
  }

  _styles() {
    return [
      ':host { display: block; container-type: inline-size; container-name: ewo-card; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Inter, sans-serif; color: #f8fafc; }',
      'ha-card { display: block; background: transparent; border: none; box-shadow: none; }',
      '*, *::before, *::after { box-sizing: border-box; }',
      '.card { display: block; border-radius: 16px; background: linear-gradient(155deg, rgba(17, 24, 39, 0.95), rgba(9, 13, 20, 0.97)); border: 1px solid rgba(148, 163, 184, 0.18); box-shadow: 0 8px 26px rgba(0, 0, 0, 0.45), inset 0 1px 0 rgba(255, 255, 255, 0.04); overflow: hidden; }',
      '.card-inner { display: flex; flex-direction: column; gap: 12px; padding: 16px 18px 14px; }',
      '.head { display: flex; align-items: center; justify-content: space-between; gap: 10px 12px; flex-wrap: wrap; }',
      '.title { font-size: 14px; font-weight: 800; letter-spacing: 1px; text-transform: uppercase; color: #cbd5e1; line-height: 1.3; overflow-wrap: anywhere; }',
      '.head-right { display: inline-flex; align-items: center; gap: 12px; flex-wrap: wrap; }',
      '.head-days { font-size: 14px; font-weight: 700; color: #38bdf8; letter-spacing: 0.3px; white-space: nowrap; }',
      '.summary { display: inline-flex; align-items: center; white-space: nowrap; gap: 6px; padding: 4px 11px; border-radius: 999px; background: rgba(56, 189, 248, 0.15); border: 1px solid rgba(56, 189, 248, 0.4); color: #7dd3fc; font-size: 13px; font-weight: 800; font-variant-numeric: tabular-nums; line-height: 1.35; max-width: 100%; }',
      '.rows { display: flex; flex-direction: column; gap: 5px; }',
      '.row { display: grid; align-items: center; column-gap: 10px; row-gap: 6px; padding: 7px 12px; border-radius: 10px; background: rgba(15, 23, 42, 0.42); border: 1px solid rgba(148, 163, 184, 0.08); grid-template-columns: 64px 36px minmax(0, 1fr) 136px 42px minmax(80px, 1.5fr) 42px; grid-template-areas: "day icon cond precip lo range hi"; }',
      '.rows.no-cond .row { grid-template-columns: 64px 36px 136px 42px minmax(80px, 1.8fr) 42px; grid-template-areas: "day icon precip lo range hi"; }',
      '.rows.no-precip .row { grid-template-columns: 64px 36px minmax(0, 1fr) 42px minmax(80px, 1.8fr) 42px; grid-template-areas: "day icon cond lo range hi"; }',
      '.rows.no-cond.no-precip .row { grid-template-columns: 64px 36px 42px minmax(80px, 2fr) 42px; grid-template-areas: "day icon lo range hi"; }',
      '.rows.no-range .row { grid-template-columns: 64px 36px minmax(0, 1fr) 136px 1fr 46px 46px; grid-template-areas: "day icon cond precip . lo hi"; }',
      '.rows.no-range.no-cond .row { grid-template-columns: 64px 36px 136px 1fr 46px 46px; grid-template-areas: "day icon precip . lo hi"; }',
      '.rows.no-range.no-precip .row { grid-template-columns: 64px 36px minmax(0, 1fr) 1fr 46px 46px; grid-template-areas: "day icon cond . lo hi"; }',
      '.rows.no-range.no-cond.no-precip .row { grid-template-columns: 64px 36px 1fr 46px 46px; grid-template-areas: "day icon . lo hi"; }',
      '.rows.has-wind .row { grid-template-columns: 64px 36px minmax(108px, 1fr) 136px 40px minmax(64px, 1.3fr) 40px 76px; grid-template-areas: "day icon cond precip lo range hi wind"; }',
      '.rows.has-wind.no-cond .row { grid-template-columns: 64px 36px 136px 40px minmax(64px, 1.5fr) 40px 76px; grid-template-areas: "day icon precip lo range hi wind"; }',
      '.rows.has-wind.no-precip .row { grid-template-columns: 64px 36px minmax(108px, 1fr) 40px minmax(64px, 1.5fr) 40px 76px; grid-template-areas: "day icon cond lo range hi wind"; }',
      '.rows.has-wind.no-cond.no-precip .row { grid-template-columns: 64px 36px 40px minmax(64px, 1.8fr) 40px 76px; grid-template-areas: "day icon lo range hi wind"; }',
      '.rows.has-wind.no-range .row { grid-template-columns: 64px 36px minmax(0, 1fr) 136px 42px 42px 76px; grid-template-areas: "day icon cond precip lo hi wind"; }',
      '.rows.has-wind.no-range.no-cond .row { grid-template-columns: 64px 36px 136px 1fr 42px 42px 76px; grid-template-areas: "day icon precip . lo hi wind"; }',
      '.rows.has-wind.no-range.no-precip .row { grid-template-columns: 64px 36px minmax(0, 1fr) 42px 42px 76px; grid-template-areas: "day icon cond lo hi wind"; }',
      '.rows.has-wind.no-range.no-cond.no-precip .row { grid-template-columns: 64px 36px 1fr 42px 42px 76px; grid-template-areas: "day icon . lo hi wind"; }',
      '.wind { grid-area: wind; display: inline-flex; align-items: center; justify-content: flex-end; gap: 5px; font-size: 15px; font-weight: 700; color: #cbd5e1; font-variant-numeric: tabular-nums; white-space: nowrap; }',
      '.wind-ico { color: #64748b; flex-shrink: 0; }',
      '.card-inner.table-mode { gap: 8px; padding: 14px 16px; }',
      '.t-cols, .t-row { display: grid; grid-template-columns: minmax(68px, 1.05fr) 44px minmax(92px, 1.25fr) minmax(68px, 0.9fr) minmax(72px, 0.95fr) minmax(72px, 0.95fr); align-items: center; column-gap: 8px; }',
      '.t-cols.no-precip, .t-rows.no-precip .t-row { grid-template-columns: minmax(68px, 1.1fr) 44px minmax(96px, 1.4fr) minmax(76px, 1fr); }',
      '.t-cols.no-wind, .t-rows.no-wind .t-row { grid-template-columns: minmax(68px, 1.1fr) 44px minmax(96px, 1.3fr) minmax(70px, 0.95fr) minmax(76px, 1fr); }',
      '.t-cols.no-precip.no-wind, .t-rows.no-precip.no-wind .t-row { grid-template-columns: minmax(68px, 1.2fr) 44px 1fr; }',
      '.t-cols { padding: 0 12px 7px; border-bottom: 1px solid rgba(148, 163, 184, 0.16); font-size: 12px; font-weight: 800; letter-spacing: 0.7px; text-transform: uppercase; color: #94a3b8; }',
      '.t-cols .tc-amt { text-align: center; }',
      '.t-cols .tc-wind { text-align: right; }',
      '.t-rows { display: flex; flex-direction: column; gap: 4px; }',
      '.t-row > .day, .t-row > .icon, .t-row > .wind { grid-area: auto; }',
      '.t-row > .day { grid-column: 1; }',
      '.t-row > .icon { grid-column: 2; }',
      '.t-row > .t-temps { grid-column: 3; }',
      '.t-row > .t-pop { grid-column: 4; }',
      '.t-row > .t-amt-cell { grid-column: 5; }',
      '.t-row > .wind { grid-column: 6; }',
      '.t-rows.no-precip .t-row > .wind { grid-column: 4; }',
      '.t-rows.no-wind .t-row > .t-pop { grid-column: 4; }',
      '.t-pop .drop, .summary .drop { width: 12px; height: 14px; flex: 0 0 auto; display: block; color: #38bdf8; }',
      '.t-pop.low .drop { color: #64748b; }',
      '.t-row { padding: 6px 12px; border-radius: 10px; background: rgba(15, 23, 42, 0.36); border: 1px solid rgba(148, 163, 184, 0.08); }',
      '.t-row.today { background: rgba(56, 189, 248, 0.10); border-color: rgba(56, 189, 248, 0.28); }',
      '.t-temps { display: flex; align-items: baseline; gap: 6px; font-variant-numeric: tabular-nums; white-space: nowrap; }',
      '.t-hi { font-size: 19px; font-weight: 800; color: #fb7185; min-width: 34px; text-align: right; }',
      '.t-slash { font-size: 15px; color: #475569; font-weight: 600; }',
      '.t-lo { font-size: 17px; font-weight: 700; color: #38bdf8; min-width: 32px; }',
      '.t-pop { display: inline-flex; align-items: center; gap: 4px; font-size: 15.5px; font-weight: 800; color: #38bdf8; font-variant-numeric: tabular-nums; white-space: nowrap; }',
      '.t-pop.low { color: #64748b; }',
      '.t-amt-cell { display: flex; justify-content: center; }',
      '.t-rain-in { display: inline-flex; align-items: center; justify-content: center; font-size: 14.5px; font-weight: 800; color: #e0f2fe; background: rgba(14, 165, 233, 0.18); border: 1px solid rgba(56, 189, 248, 0.32); border-radius: 8px; padding: 2px 9px; min-width: 68px; font-variant-numeric: tabular-nums; white-space: nowrap; }',
      '.t-rain-in.heavy { background: rgba(14, 165, 233, 0.30); border-color: rgba(56, 189, 248, 0.60); color: #ffffff; }',
      '.t-rain-in.none { background: transparent; border-color: transparent; color: #475569; }',
      '.density-compact .t-row { padding: 4px 10px; }',
      '.density-compact .t-hi { font-size: 17px; }',
      '.density-compact .t-lo { font-size: 15.5px; }',
      '.density-compact .t-pop { font-size: 14.5px; }',
      '.density-compact .wind { font-size: 14px; }',
      '.row.today { background: rgba(56, 189, 248, 0.10); border-color: rgba(56, 189, 248, 0.30); }',
      '.day { grid-area: day; display: flex; flex-direction: column; line-height: 1.15; min-width: 0; }',
      '.day-name { font-size: 17px; font-weight: 800; color: #f8fafc; white-space: nowrap; }',
      '.row.today .day-name { color: #7dd3fc; }',
      '.day-date { font-size: 12.5px; font-weight: 600; color: #94a3b8; white-space: nowrap; }',
      '.icon { grid-area: icon; display: flex; align-items: center; justify-content: center; }',
      '.icon svg { display: block; }',
      '.cond { grid-area: cond; font-size: 14.5px; font-weight: 600; color: #cbd5e1; line-height: 1.25; min-width: 0; overflow-wrap: anywhere; }',
      '.precip { grid-area: precip; display: flex; justify-content: flex-end; min-width: 0; }',
      '.pp { display: inline-flex; align-items: center; gap: 5px; padding: 3px 9px; border-radius: 8px; background: rgba(14, 165, 233, 0.18); border: 1px solid rgba(56, 189, 248, 0.32); color: #e0f2fe; font-size: 14px; font-weight: 800; font-variant-numeric: tabular-nums; white-space: nowrap; line-height: 1.3; }',
      '.pp .drop { width: 10px; height: 12px; flex: 0 0 auto; color: #38bdf8; }',
      '.pp.low { background: rgba(30, 41, 59, 0.55); border-color: rgba(148, 163, 184, 0.18); color: #94a3b8; }',
      '.pp.low .drop { color: #64748b; }',
      '.pp.heavy { background: rgba(14, 165, 233, 0.32); border-color: rgba(56, 189, 248, 0.62); color: #ffffff; }',
      '.pp-empty { background: transparent; border-color: transparent; color: #64748b; }',
      '.pp-sep { color: #7dd3fc; font-weight: 700; }',
      '.lo, .hi { font-variant-numeric: tabular-nums; white-space: nowrap; text-align: right; line-height: 1.1; }',
      '.lo { grid-area: lo; font-size: 17px; font-weight: 700; color: #7dd3fc; }',
      '.hi { grid-area: hi; font-size: 19px; font-weight: 800; color: #fda4af; }',
      '.range { grid-area: range; min-width: 0; display: flex; align-items: center; padding: 0 2px; }',
      '.bar { position: relative; width: 100%; height: 8px; }',
      '.track { position: absolute; inset: 0; border-radius: 999px; background: rgba(148, 163, 184, 0.16); }',
      '.fill { position: absolute; top: 0; bottom: 0; border-radius: 999px; background-image: linear-gradient(90deg, #38bdf8 0%, #818cf8 38%, #f59e0b 72%, #fb7185 100%); box-shadow: 0 0 8px rgba(56, 189, 248, 0.18); }',
      '.now { position: absolute; top: 50%; width: 14px; height: 14px; margin-left: -7px; margin-top: -7px; border-radius: 50%; background: #f8fafc; border: 2.5px solid #0b1322; box-shadow: 0 0 0 1.5px rgba(248, 250, 252, 0.55), 0 1px 4px rgba(0, 0, 0, 0.6); }',
      '.legend { display: flex; align-items: center; justify-content: flex-end; flex-wrap: wrap; gap: 6px; font-size: 12px; font-weight: 600; color: #94a3b8; font-variant-numeric: tabular-nums; padding: 0 4px; }',
      '.legend-dot { width: 10px; height: 10px; border-radius: 50%; background: #f8fafc; border: 2px solid #0b1322; box-shadow: 0 0 0 1.5px rgba(248, 250, 252, 0.5); }',
      '.legend-sep { color: #64748b; }',
      '.empty { font-size: 14.5px; color: #94a3b8; padding: 8px 2px 6px; }',
      '[data-eid] { cursor: pointer; }',
      '.density-compact.card-inner { padding: 12px 14px 11px; gap: 9px; }',
      '.density-compact .rows { gap: 3px; }',
      '.density-compact .row { padding: 4px 10px; }',
      '.density-compact .day-name { font-size: 15.5px; }',
      '.density-compact .day-date { font-size: 11.5px; }',
      '.density-compact .cond { font-size: 13.5px; }',
      '.density-compact .pp { font-size: 13px; padding: 2px 8px; }',
      '.density-compact .lo { font-size: 15.5px; }',
      '.density-compact .hi { font-size: 17px; }',
      '.density-compact .bar { height: 7px; }',
      '.density-comfortable.card-inner { padding: 20px 22px 18px; gap: 15px; }',
      '.density-comfortable .rows { gap: 7px; }',
      '.density-comfortable .row { padding: 10px 14px; }',
      '.density-comfortable .day-name { font-size: 19px; }',
      '.density-comfortable .cond { font-size: 15.5px; }',
      '.density-comfortable .lo { font-size: 18px; }',
      '.density-comfortable .hi { font-size: 21px; }',
      '.density-comfortable .bar { height: 10px; }',
      '@container ewo-card (max-width: 600px) {',
      '  .row, .rows.no-cond .row, .rows.no-precip .row, .rows.no-cond.no-precip .row { grid-template-columns: 62px 34px minmax(0, 1fr) auto; grid-template-areas: "day icon cond precip" "lo range range hi"; column-gap: 9px; }',
      '  .rows.no-cond .row { grid-template-areas: "day icon . precip" "lo range range hi"; }',
      '  .rows.no-precip .row { grid-template-areas: "day icon cond cond" "lo range range hi"; }',
      '  .rows.no-cond.no-precip .row { grid-template-areas: "day icon . ." "lo range range hi"; }',
      '  .rows.no-range .row, .rows.no-range.no-cond .row, .rows.no-range.no-precip .row, .rows.no-range.no-cond.no-precip .row { grid-template-columns: 62px 34px minmax(0, 1fr) auto auto auto; grid-template-areas: "day icon cond precip lo hi"; }',
      '  .rows.no-range.no-cond .row { grid-template-areas: "day icon . precip lo hi"; }',
      '  .rows.no-range.no-precip .row { grid-template-areas: "day icon cond . lo hi"; }',
      '  .rows.no-range.no-cond.no-precip .row { grid-template-areas: "day icon . . lo hi"; }',
      '  .precip { justify-content: flex-end; }',
      '  .range { padding: 0 4px; }',
      '  .rows.has-wind .row { grid-template-columns: 62px 34px minmax(0, 1fr) auto auto; grid-template-areas: "day icon cond precip wind" "lo range range range hi"; }',
      '  .rows.has-wind.no-cond .row { grid-template-columns: 62px 34px minmax(0, 1fr) auto auto; grid-template-areas: "day icon . precip wind" "lo range range range hi"; }',
      '  .rows.has-wind.no-precip .row { grid-template-columns: 62px 34px minmax(0, 1fr) auto auto; grid-template-areas: "day icon cond cond wind" "lo range range range hi"; }',
      '  .rows.has-wind.no-cond.no-precip .row { grid-template-columns: 62px 34px minmax(0, 1fr) auto auto; grid-template-areas: "day icon . . wind" "lo range range range hi"; }',
      '  .rows.has-wind.no-range .row { grid-template-columns: 62px 34px minmax(0, 1fr) auto auto auto auto; grid-template-areas: "day icon cond precip lo hi wind"; }',
      '  .rows.has-wind.no-range.no-cond .row { grid-template-columns: 62px 34px minmax(0, 1fr) auto auto auto auto; grid-template-areas: "day icon . precip lo hi wind"; }',
      '  .rows.has-wind.no-range.no-precip .row { grid-template-columns: 62px 34px minmax(0, 1fr) auto auto auto auto; grid-template-areas: "day icon cond . lo hi wind"; }',
      '  .rows.has-wind.no-range.no-cond.no-precip .row { grid-template-columns: 62px 34px minmax(0, 1fr) auto auto auto auto; grid-template-areas: "day icon . . lo hi wind"; }',
      '}',
      '@container ewo-card (max-width: 400px) {',
      '  .card-inner { padding: 13px 12px 11px; gap: 10px; }',
      '  .row { padding: 6px 9px; column-gap: 7px; }',
      '  .row, .rows.no-cond .row, .rows.no-precip .row, .rows.no-cond.no-precip .row { grid-template-columns: 56px 30px minmax(0, 1fr) auto; }',
      '  .row, .rows.no-cond .row { grid-template-areas: "day icon precip precip" "day icon cond cond" "lo range range hi"; }',
      '  .rows.no-cond .row { grid-template-areas: "day icon precip precip" "lo range range hi"; }',
      '  .rows.no-precip .row { grid-template-areas: "day icon cond cond" "lo range range hi"; }',
      '  .rows.no-cond.no-precip .row { grid-template-areas: "day icon . ." "lo range range hi"; }',
      '  .precip { justify-content: flex-start; }',
      '  .rows.no-range .row { grid-template-columns: 56px 30px minmax(0, 1fr) auto auto; grid-template-areas: "day icon precip lo hi" "day icon cond lo hi"; }',
      '  .rows.no-range.no-cond .row { grid-template-columns: 56px 30px minmax(0, 1fr) auto auto; grid-template-areas: "day icon precip lo hi"; }',
      '  .rows.no-range.no-precip .row { grid-template-columns: 56px 30px minmax(0, 1fr) auto auto; grid-template-areas: "day icon cond lo hi"; }',
      '  .rows.no-range.no-cond.no-precip .row { grid-template-columns: 56px 30px 1fr auto auto; grid-template-areas: "day icon . lo hi"; }',
      '  .day-name { font-size: 16px; }',
      '  .cond { font-size: 13.5px; }',
      '  .summary { font-size: 12.5px; }',
      '  .rows.has-wind .row { grid-template-columns: 56px 30px minmax(0, 1fr) auto; grid-template-areas: "day icon precip precip" "day icon cond wind" "lo range range hi"; }',
      '  .rows.has-wind.no-cond .row { grid-template-columns: 56px 30px minmax(0, 1fr) auto; grid-template-areas: "day icon precip precip" "day icon . wind" "lo range range hi"; }',
      '  .rows.has-wind.no-precip .row { grid-template-columns: 56px 30px minmax(0, 1fr) auto; grid-template-areas: "day icon cond wind" "lo range range hi"; }',
      '  .rows.has-wind.no-cond.no-precip .row { grid-template-columns: 56px 30px minmax(0, 1fr) auto; grid-template-areas: "day icon . wind" "lo range range hi"; }',
      '  .rows.has-wind.no-range .row { grid-template-columns: 56px 30px minmax(0, 1fr) auto auto; grid-template-areas: "day icon precip lo hi" "day icon cond wind wind"; }',
      '  .rows.has-wind.no-range.no-cond .row { grid-template-columns: 56px 30px minmax(0, 1fr) auto auto; grid-template-areas: "day icon precip lo hi" "day icon . wind wind"; }',
      '  .rows.has-wind.no-range.no-precip .row { grid-template-columns: 56px 30px minmax(0, 1fr) auto auto; grid-template-areas: "day icon cond lo hi" "day icon cond wind wind"; }',
      '  .rows.has-wind.no-range.no-cond.no-precip .row { grid-template-columns: 56px 30px minmax(0, 1fr) auto auto; grid-template-areas: "day icon . lo hi" "day icon . wind wind"; }',
      '}',
      '@container ewo-card (max-width: 340px) {',
      '  .rows.has-wind .wind-ico { display: none; }',
      '  .rows.has-wind .cond { overflow-wrap: normal; }',
      '}',
    ].join('');
  }
}

class ExtendedWeatherOutlookCardEditor extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: 'open' });
    this._config = normalizeConfig({});
    this._hass = null;
    this._rendered = false;
    this._form = null;
    this._detectStatus = '';
  }

  setConfig(config) {
    this._config = normalizeConfig(config);
    if (!this._rendered) this._render();
    this._syncAll();
  }

  set hass(hass) {
    this._hass = hass;
    if (this._rendered) this._syncForm();
  }

  _emit(next) {
    this._config = normalizeConfig(next);
    this.dispatchEvent(new CustomEvent('config-changed', {
      detail: { config: this._config },
      bubbles: true,
      composed: true,
    }));
  }

  _update(patch) {
    this._emit({ ...this._config, ...patch });
    this._syncAll();
  }

  _toggleRow(key, label) {
    return '<label class="toggle-row">' +
      '<span class="toggle-lbl">' + escapeHtml(label) + '</span>' +
      '<input type="checkbox" class="toggle-chk" data-key="' + key + '" />' +
      '<span class="switch-ui"></span>' +
    '</label>';
  }

  _render() {
    this._rendered = true;
    const dayOptions = [];
    for (let n = 3; n <= 10; n += 1) dayOptions.push('<option value="' + n + '">' + n + ' Days</option>');
    this.shadowRoot.innerHTML =
      '<style>' +
        '*, *::before, *::after { box-sizing: border-box; }' +
        ':host { display: block; font-family: var(--paper-font-body1_-_font-family, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif); color: var(--primary-text-color, #e2e8f0); }' +
        '.wrap { display: flex; flex-direction: column; gap: 12px; padding: 4px 0 8px; }' +
        'details.sec { border: 1px solid var(--divider-color, rgba(148, 163, 184, 0.24)); border-radius: 12px; background: var(--card-background-color, rgba(15, 23, 42, 0.35)); overflow: hidden; }' +
        'details.sec > summary { list-style: none; cursor: pointer; padding: 12px 14px; font-size: 14px; font-weight: 700; color: var(--primary-text-color, #e2e8f0); display: flex; align-items: center; justify-content: space-between; user-select: none; background: var(--secondary-background-color, rgba(148, 163, 184, 0.08)); }' +
        'details.sec > summary::-webkit-details-marker { display: none; }' +
        'details.sec > summary::after { content: "▾"; font-size: 13px; color: var(--secondary-text-color, #94a3b8); transition: transform 0.15s ease; }' +
        'details.sec:not([open]) > summary::after { transform: rotate(-90deg); }' +
        '.sec-body { padding: 14px; display: flex; flex-direction: column; gap: 12px; border-top: 1px solid var(--divider-color, rgba(148, 163, 184, 0.16)); }' +
        '.grid2 { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; }' +
        '@media (max-width: 520px) { .grid2 { grid-template-columns: 1fr; } }' +
        '.fld { display: flex; flex-direction: column; gap: 5px; min-width: 0; }' +
        '.fld label { font-size: 12.5px; font-weight: 600; color: var(--secondary-text-color, #94a3b8); }' +
        '.fld input[type="text"], .fld select { width: 100%; padding: 8px 10px; border-radius: 9px; border: 1px solid var(--divider-color, rgba(148, 163, 184, 0.3)); background: var(--secondary-background-color, rgba(15, 23, 42, 0.55)); color: var(--primary-text-color, #f1f5f9); font-size: 13.5px; font-family: inherit; outline: none; }' +
        '.fld select option { color: var(--primary-text-color, #f1f5f9); background: var(--card-background-color, #ffffff); }' +
        '.fld input:focus, .fld select:focus { border-color: var(--primary-color, #38bdf8); }' +
        '.toggle-list { display: flex; flex-direction: column; gap: 6px; }' +
        '.toggle-row { display: flex; align-items: center; justify-content: space-between; gap: 10px; cursor: pointer; padding: 4px 0; user-select: none; }' +
        '.toggle-lbl { font-size: 13.5px; font-weight: 500; color: var(--primary-text-color, #e2e8f0); }' +
        '.toggle-chk { position: absolute; opacity: 0; width: 0; height: 0; }' +
        '.switch-ui { position: relative; width: 38px; height: 22px; border-radius: 999px; background: var(--switch-unchecked-track-color, rgba(148, 163, 184, 0.45)); transition: background 0.18s ease; flex: 0 0 auto; }' +
        '.switch-ui::after { content: ""; position: absolute; top: 3px; left: 3px; width: 16px; height: 16px; border-radius: 50%; background: #ffffff; box-shadow: 0 1px 2px rgba(0,0,0,0.3); transition: transform 0.18s ease; }' +
        '.toggle-chk:checked + .switch-ui { background: var(--primary-color, #38bdf8); }' +
        '.toggle-chk:checked + .switch-ui::after { transform: translateX(16px); }' +
        '.toggle-chk:focus-visible + .switch-ui { outline: 2px solid var(--primary-color, #38bdf8); outline-offset: 2px; }' +
        '.bar-actions { display: flex; gap: 8px; flex-wrap: wrap; align-items: center; }' +
        '.btn { padding: 8px 14px; border-radius: 9px; font-family: inherit; font-size: 13.5px; font-weight: 700; cursor: pointer; }' +
        '.btn-primary { background: var(--primary-color, #0284c7); color: var(--text-primary-color, #ffffff); border: 1px solid var(--primary-color, #0284c7); }' +
        '.btn-primary:hover { filter: brightness(1.08); }' +
        '.btn-secondary { border: 1px solid var(--divider-color, rgba(148, 163, 184, 0.4)); background: var(--secondary-background-color, rgba(30, 41, 59, 0.7)); color: var(--primary-text-color, #e2e8f0); }' +
        '.hint { font-size: 12.5px; line-height: 1.45; color: var(--secondary-text-color, #94a3b8); }' +
        '.status-note { font-size: 12.5px; color: var(--primary-text-color, #e2e8f0); font-weight: 600; }' +
        '.status-note:empty { display: none; }' +
        'ha-form { display: block; width: 100%; }' +
      '</style>' +
      '<div class="wrap">' +
        '<details class="sec" open>' +
          '<summary>General &amp; Layout</summary>' +
          '<div class="sec-body">' +
            '<div class="grid2">' +
              '<div class="fld"><label for="ewo-title">Title</label><input id="ewo-title" type="text" data-text="title" placeholder="Extended Outlook" /></div>' +
              '<div class="fld"><label for="ewo-density">Density</label><select id="ewo-density" data-select="density">' +
                '<option value="compact">Compact</option>' +
                '<option value="standard">Standard</option>' +
                '<option value="comfortable">Comfortable</option>' +
              '</select></div>' +
              '<div class="fld"><label for="ewo-days">Days Shown</label><select id="ewo-days" data-select="days">' + dayOptions.join('') + '</select></div>' +
              '<div class="fld"><label for="ewo-row-style">Row Style</label><select id="ewo-row-style" data-select="row_style">' +
                '<option value="bars">Temperature Range Bars</option>' +
                '<option value="table">Compact Table (Day / Sky / Hi-Lo / Rain / Wind)</option>' +
              '</select></div>' +
              '<div class="fld"><label for="ewo-sum-style">Header Summary Style</label><select id="ewo-sum-style" data-select="summary_style">' +
                '<option value="overview">Temp Range &amp; Wettest Day</option>' +
                '<option value="rain_total">Total Rain Pill + Day Count</option>' +
              '</select></div>' +
            '</div>' +
          '</div>' +
        '</details>' +
        '<details class="sec" open>' +
          '<summary>Weather Entities</summary>' +
          '<div class="sec-body">' +
            '<div class="bar-actions">' +
              '<button type="button" class="btn btn-primary" id="btn-detect">Auto-Detect Entities</button>' +
              '<button type="button" class="btn btn-secondary" id="btn-clear">Clear Entities</button>' +
            '</div>' +
            '<span class="status-note" id="detect-status"></span>' +
            '<div class="hint">Pick a weather entity that provides a daily forecast. The optional temperature sensor places the current-temperature marker on the Today row; without it, the weather entity\'s own temperature is used.</div>' +
            '<div id="entity-form"></div>' +
          '</div>' +
        '</details>' +
        '<details class="sec" open>' +
          '<summary>Visible Elements</summary>' +
          '<div class="sec-body"><div class="toggle-list">' +
            this._toggleRow('show_summary', 'Show Summary Pill') +
            this._toggleRow('show_column_headers', 'Show Table Column Headers') +
            this._toggleRow('show_condition', 'Show Condition Text (Range Bars)') +
            this._toggleRow('show_precip', 'Show Precipitation (Rain % & Amount)') +
            this._toggleRow('show_range', 'Show Temperature Range Bars') +
            this._toggleRow('show_wind', 'Show Wind Speed') +
            this._toggleRow('show_legend', 'Show Footer Range Legend') +
          '</div></div>' +
        '</details>' +
      '</div>';

    const root = this.shadowRoot;
    root.querySelector('input[data-text]').addEventListener('input', (ev) => this._update({ title: ev.target.value }));
    root.querySelectorAll('select[data-select]').forEach((sel) => {
      sel.addEventListener('change', (ev) => {
        const key = ev.target.dataset.select;
        this._update({ [key]: key === 'days' ? Number(ev.target.value) : ev.target.value });
      });
    });
    root.querySelectorAll('input.toggle-chk').forEach((chk) => {
      chk.addEventListener('change', () => this._update({ [chk.dataset.key]: chk.checked }));
    });

    const schema = [
      { name: 'weather_entity', label: 'Weather Entity (Daily Forecast)', selector: { entity: { domain: ['weather'] } } },
      { name: 'temperature_entity', label: 'Current Temperature Sensor (Optional)', selector: { entity: { domain: ['sensor'], device_class: ['temperature'] } } },
    ];
    const form = document.createElement('ha-form');
    form.schema = schema;
    form.computeLabel = (s) => s.label || s.name;
    form.addEventListener('value-changed', (ev) => {
      ev.stopPropagation();
      const value = ev.detail.value || {};
      this._detectStatus = '';
      this._update({
        weather_entity: value.weather_entity || '',
        temperature_entity: value.temperature_entity || '',
      });
    });
    this._form = form;
    root.getElementById('entity-form').appendChild(form);

    root.getElementById('btn-detect').addEventListener('click', () => {
      const found = autoDetectEntities(this._hass);
      const count = Object.keys(found).length;
      this._detectStatus = count
        ? 'Auto-detected ' + count + ' ' + (count === 1 ? 'entity' : 'entities') + '.'
        : 'No weather entities found. Pick them manually.';
      this._update(found);
    });
    root.getElementById('btn-clear').addEventListener('click', () => {
      this._detectStatus = 'Entities cleared. The card shows a demo forecast until a weather entity is selected.';
      this._update({ weather_entity: '', temperature_entity: '' });
    });
    this._syncAll();
  }

  _syncForm() {
    if (!this._form) return;
    const data = {};
    if (this._config.weather_entity) data.weather_entity = this._config.weather_entity;
    if (this._config.temperature_entity) data.temperature_entity = this._config.temperature_entity;
    this._form.data = data;
    if (this._hass) this._form.hass = this._hass;
  }

  _syncAll() {
    if (!this._rendered) return;
    const root = this.shadowRoot;
    const c = this._config;
    const title = root.querySelector('input[data-text]');
    if (title && root.activeElement !== title) title.value = c.title;
    root.querySelectorAll('select[data-select]').forEach((sel) => {
      sel.value = String(c[sel.dataset.select]);
    });
    root.querySelectorAll('input.toggle-chk').forEach((chk) => {
      chk.checked = Boolean(c[chk.dataset.key]);
    });
    const note = root.getElementById('detect-status');
    if (note) note.textContent = this._detectStatus;
    this._syncForm();
  }
}

if (!customElements.get(CARD_TAG)) {
  customElements.define(CARD_TAG, ExtendedWeatherOutlookCard);
}
if (!customElements.get(EDITOR_TAG)) {
  customElements.define(EDITOR_TAG, ExtendedWeatherOutlookCardEditor);
}

window.customCards = window.customCards || [];
if (!window.customCards.some((card) => card.type === CARD_TAG)) {
  window.customCards.push({
    type: CARD_TAG,
    name: 'Extended Weather Outlook Card',
    description: 'Dark-glass multi-day outlook with daily conditions, precipitation chances and amounts, and temperature range bars scaled across the forecast — fully editable in the UI.',
    preview: true,
    documentationURL: 'https://github.com/iBgeek/extended-weather-outlook-card',
  });
}
