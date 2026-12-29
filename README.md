# Extended Weather Outlook Card

A standalone dark-glass Home Assistant multi-day forecast card showing 3 to 10 days of weather conditions, precipitation probability and amounts, temperature range bars scaled across the forecast window, wind speed, and a top-right summary pill.

## Screenshots

All screenshots use demo data.

### Standard layout

![Extended Weather Outlook Card standard layout](docs/images/view-standard.png)

### Visual editor

![Extended Weather Outlook Card visual editor](docs/images/view-editor.png)

## Features

- Displays 3 to 10 days from any Home Assistant weather entity with a daily forecast
- Top-right overview badge summarizing the temperature range and wettest day
- Two row styles: scaled temperature range bars (`bars`) or structured forecast columns (`table`)
- Precipitation pills combining rain probability and expected accumulation
- Wind speed column and optional column headers and range legend
- Full visual editor with Auto-Detect Entities and demo preview in the card picker

## Installation

### Marketplace

Once **Extended Weather Outlook Card** is available in the Marketplace, you can install it by searching for it:

1. Open **Settings > Marketplace** (HACS).
2. Search for **Extended Weather Outlook Card**.
3. Open it and click **Download**.
4. Reload your browser.

Until then, use the custom repository steps below.

### Manual: add as a custom repository

1. Open the Marketplace (**Settings > Marketplace**) or **HACS**.
2. Open the top-right menu and choose **Custom repositories**.
3. Add `https://github.com/iBgeek/extended-weather-outlook-card` and set the category to **Dashboard**.
4. Install **Extended Weather Outlook Card**.
5. Refresh your browser if prompted.

### Manual

1. Copy `extended-weather-outlook-card.js` to `/config/www/extended-weather-outlook-card/extended-weather-outlook-card.js`.
2. Add a dashboard resource (**Settings > Dashboards > ⋮ > Resources**):

```yaml
url: /local/extended-weather-outlook-card/extended-weather-outlook-card.js
type: module
```

3. Refresh your browser and add **Extended Weather Outlook Card** from the card picker.

## Configuration

| Option | Default | Description |
| --- | --- | --- |
| `title` | `Extended Outlook` | Card header title. |
| `weather_entity` | none | Weather entity with a daily forecast. |
| `temperature_entity` | none | Optional live temperature sensor for current-day marker. |
| `days` | `8` | Number of forecast days (`3` to `10`). |
| `density` | `standard` | `compact`, `standard`, or `comfortable`. |
| `row_style` | `bars` | `bars` or `table`. |
| `summary_style` | `overview` | `overview` or `rain_total`. |

Visibility toggles (all default to `true`): `show_condition`, `show_precip`, `show_range`, `show_wind`, `show_summary`, `show_column_headers`, `show_legend`.

### YAML example

```yaml
type: custom:extended-weather-outlook-card
title: Extended Outlook
days: 8
density: standard
weather_entity: weather.harbor_station
```

## License

MIT. See [LICENSE](LICENSE).
