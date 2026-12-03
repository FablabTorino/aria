# AriaAlFabLabSensors
Sensori per la misura di qualità dell'aria al FabLab

## Esphome setup

Scarica immagine esphome per docker

`docker pull ghcr.io/esphome/esphome`

Poi da questa cartella flasha l'esp32 con

`docker run --rm --privileged -v "${PWD}":/config --device=/dev/ttyUSB0 -it ghcr.io/esphome/esphome run air-fablab.yaml`

## Riferimenti

- [ESPHome Web Server](https://esphome.io/components/web_server/) - componente web server per esporre i dati dei sensori
- [ESPHome PMSx003 Sensor](https://esphome.io/components/sensor/pmsx003/) - componente per il sensore di particolato Plantower
- [Plantower PMS5003 - Manuale (PDF)](https://www.aqmd.gov/docs/default-source/aq-spec/resources-page/plantower-pms5003-manual_v2-3.pdf) - datasheet del sensore PMS5003
- [ESP32-C6 Super Mini](https://www.espboards.dev/esp32/esp32-c6-super-mini/) - scheda ESP32-C6 utilizzata nel progetto

Credenziali (WiFi, Home Assistant): `CREDENTIALS.md`, non versionato. Segreti ESPHome in `secrets.yaml`, non versionato.
