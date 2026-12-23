# Dati in Home Assistant da qualsiasi rete (webhook)

L'integrazione ESPHome di HA si collega lei alla scheda: funziona solo se HA
raggiunge la rete della scheda (cioè a casa). Per avere i dati anche fuori casa,
ogni scheda fa un `POST` JSON ogni 60 s a un webhook di HA:

| Scheda | Segreto in `secrets.yaml` (ESPHome) | Campi JSON |
|---|---|---|
| `esp32-mics4514` | `ha_webhook_esp32` | `pm2_5`, `pm10`, `co`, `no2`, `temperature`, `humidity`, `pressure` |
| `esp8266-scd40` | `ha_webhook_scd40` | `co2`, `temperature`, `humidity` |
| `esp8266-c8` | `ha_webhook_c8` | `co2` |
| `esp32-sgp` | `ha_webhook_sgp` | `eco2`, `tvoc`, `voc_index`, `nox_index` |
| `esp32-aria` | `ha_webhook_aria` | `pm1_0`, `pm2_5`, `pm10`, `pm0_3um`, `co2`, `temperature`, `humidity`, `eco2`, `tvoc` |

Ogni segreto è l'URL completo `https://ha.38c.it/api/webhook/<id>`.
L'`<id>` fa da password: chi lo conosce può scrivere su quei sensori.
Valori non disponibili arrivano come `null`.

## Lato Home Assistant

In `secrets.yaml` di HA, solo l'ultima parte dell'URL (l'`<id>`):

```yaml
aria_webhook_esp32: "aria-esp32-..."
aria_webhook_scd40: "aria-scd40-..."
aria_webhook_c8: "aria-c8-..."
aria_webhook_sgp: "aria-sgp-..."
aria_webhook_aria: "aria-aria-..."
```

In `configuration.yaml` (poi Strumenti per sviluppatori → YAML → Ricarica
entità template, o riavvio):

```yaml
template:
  - trigger:
      - trigger: webhook
        webhook_id: !secret aria_webhook_esp32
        allowed_methods: [POST]
        local_only: false
    sensor:
      - name: "ESP32 PM2.5"
        unique_id: aria_esp32_pm2_5
        unit_of_measurement: "µg/m³"
        device_class: pm25
        state_class: measurement
        state: "{{ trigger.json.pm2_5 }}"
        availability: "{{ trigger.json.pm2_5 is number }}"
      - name: "ESP32 PM10"
        unique_id: aria_esp32_pm10
        unit_of_measurement: "µg/m³"
        device_class: pm10
        state_class: measurement
        state: "{{ trigger.json.pm10 }}"
        availability: "{{ trigger.json.pm10 is number }}"
      - name: "ESP32 CO (stima)"
        unique_id: aria_esp32_co
        unit_of_measurement: "ppm"
        device_class: carbon_monoxide
        state_class: measurement
        state: "{{ trigger.json.co | round(1) }}"
        availability: "{{ trigger.json.co is number }}"
      - name: "ESP32 NO2 (stima)"
        unique_id: aria_esp32_no2
        unit_of_measurement: "ppm"
        state_class: measurement
        state: "{{ trigger.json.no2 | round(3) }}"
        availability: "{{ trigger.json.no2 is number }}"
      - name: "ESP32 Temperatura"
        unique_id: aria_esp32_temperature
        unit_of_measurement: "°C"
        device_class: temperature
        state_class: measurement
        state: "{{ trigger.json.temperature | round(1) }}"
        availability: "{{ trigger.json.temperature is number }}"
      - name: "ESP32 Umidità"
        unique_id: aria_esp32_humidity
        unit_of_measurement: "%"
        device_class: humidity
        state_class: measurement
        state: "{{ trigger.json.humidity | round(1) }}"
        availability: "{{ trigger.json.humidity is number }}"
      - name: "ESP32 Pressione"
        unique_id: aria_esp32_pressure
        unit_of_measurement: "hPa"
        device_class: atmospheric_pressure
        state_class: measurement
        state: "{{ trigger.json.pressure | round(1) }}"
        availability: "{{ trigger.json.pressure is number }}"

  - trigger:
      - trigger: webhook
        webhook_id: !secret aria_webhook_scd40
        allowed_methods: [POST]
        local_only: false
    sensor:
      - name: "SCD40 CO2"
        unique_id: aria_scd40_co2
        unit_of_measurement: "ppm"
        device_class: carbon_dioxide
        state_class: measurement
        state: "{{ trigger.json.co2 | round(0) }}"
        availability: "{{ trigger.json.co2 is number }}"
      - name: "SCD40 Temperatura"
        unique_id: aria_scd40_temperature
        unit_of_measurement: "°C"
        device_class: temperature
        state_class: measurement
        state: "{{ trigger.json.temperature | round(1) }}"
        availability: "{{ trigger.json.temperature is number }}"
      - name: "SCD40 Umidità"
        unique_id: aria_scd40_humidity
        unit_of_measurement: "%"
        device_class: humidity
        state_class: measurement
        state: "{{ trigger.json.humidity | round(1) }}"
        availability: "{{ trigger.json.humidity is number }}"

  - trigger:
      - trigger: webhook
        webhook_id: !secret aria_webhook_c8
        allowed_methods: [POST]
        local_only: false
    sensor:
      - name: "C8 CO2"
        unique_id: aria_c8_co2
        unit_of_measurement: "ppm"
        device_class: carbon_dioxide
        state_class: measurement
        state: "{{ trigger.json.co2 | round(0) }}"
        availability: "{{ trigger.json.co2 is number }}"

  - trigger:
      - trigger: webhook
        webhook_id: !secret aria_webhook_sgp
        allowed_methods: [POST]
        local_only: false
    sensor:
      - name: "SGP eCO2"
        unique_id: aria_sgp_eco2
        unit_of_measurement: "ppm"
        state_class: measurement
        state: "{{ trigger.json.eco2 | round(0) }}"
        availability: "{{ trigger.json.eco2 is number }}"
      - name: "SGP TVOC"
        unique_id: aria_sgp_tvoc
        unit_of_measurement: "ppb"
        device_class: volatile_organic_compounds_parts
        state_class: measurement
        state: "{{ trigger.json.tvoc | round(0) }}"
        availability: "{{ trigger.json.tvoc is number }}"
      - name: "SGP indice VOC"
        unique_id: aria_sgp_voc_index
        state_class: measurement
        state: "{{ trigger.json.voc_index | round(0) }}"
        availability: "{{ trigger.json.voc_index is number }}"
      - name: "SGP indice NOx"
        unique_id: aria_sgp_nox_index
        state_class: measurement
        state: "{{ trigger.json.nox_index | round(0) }}"
        availability: "{{ trigger.json.nox_index is number }}"

  - trigger:
      - trigger: webhook
        webhook_id: !secret aria_webhook_aria
        allowed_methods: [POST]
        local_only: false
    sensor:
      - name: "Aria PM1.0"
        unique_id: aria_aria_pm1_0
        unit_of_measurement: "µg/m³"
        device_class: pm1
        state_class: measurement
        state: "{{ trigger.json.pm1_0 | round(1) }}"
        availability: "{{ trigger.json.pm1_0 is number }}"
      - name: "Aria PM2.5"
        unique_id: aria_aria_pm2_5
        unit_of_measurement: "µg/m³"
        device_class: pm25
        state_class: measurement
        state: "{{ trigger.json.pm2_5 | round(1) }}"
        availability: "{{ trigger.json.pm2_5 is number }}"
      - name: "Aria PM10"
        unique_id: aria_aria_pm10
        unit_of_measurement: "µg/m³"
        device_class: pm10
        state_class: measurement
        state: "{{ trigger.json.pm10 | round(1) }}"
        availability: "{{ trigger.json.pm10 is number }}"
      - name: "Aria particelle ≥ 0.3 µm"
        unique_id: aria_aria_pm0_3um
        unit_of_measurement: "/dL"
        state_class: measurement
        state: "{{ trigger.json.pm0_3um | round(0) }}"
        availability: "{{ trigger.json.pm0_3um is number }}"
      - name: "Aria CO2"
        unique_id: aria_aria_co2
        unit_of_measurement: "ppm"
        device_class: carbon_dioxide
        state_class: measurement
        state: "{{ trigger.json.co2 | round(0) }}"
        availability: "{{ trigger.json.co2 is number }}"
      - name: "Aria Temperatura"
        unique_id: aria_aria_temperature
        unit_of_measurement: "°C"
        device_class: temperature
        state_class: measurement
        state: "{{ trigger.json.temperature | round(1) }}"
        availability: "{{ trigger.json.temperature is number }}"
      - name: "Aria Umidità"
        unique_id: aria_aria_humidity
        unit_of_measurement: "%"
        device_class: humidity
        state_class: measurement
        state: "{{ trigger.json.humidity | round(1) }}"
        availability: "{{ trigger.json.humidity is number }}"
      - name: "Aria eCO2"
        unique_id: aria_aria_eco2
        unit_of_measurement: "ppm"
        state_class: measurement
        state: "{{ trigger.json.eco2 | round(0) }}"
        availability: "{{ trigger.json.eco2 is number }}"
      - name: "Aria TVOC"
        unique_id: aria_aria_tvoc
        unit_of_measurement: "ppb"
        device_class: volatile_organic_compounds_parts
        state_class: measurement
        state: "{{ trigger.json.tvoc | round(0) }}"
        availability: "{{ trigger.json.tvoc is number }}"
```

Se il blocco `template:` esiste già in `configuration.yaml`, aggiungi questi
elementi alla lista esistente invece di creare una seconda chiave `template:`.

## Verifica

Senza la scheda, dal computer:

```sh
curl -X POST -H 'Content-Type: application/json' -d '{"co2": 500}' \
  https://ha.38c.it/api/webhook/<id-c8>
```

Il sensore "C8 CO2" deve passare a 500 ppm (poi la scheda lo sovrascrive
entro un minuto).
