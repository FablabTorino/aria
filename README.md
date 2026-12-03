# AriaAlFabLabSensors
Sensori per la misura di qualità dell'aria al FabLab

## Esphome setup

Scarica immagine esphome per docker

`docker pull ghcr.io/esphome/esphome`

Poi da questa cartella flasha l'esp32 con

`docker run --rm --privileged -v "${PWD}":/config --device=/dev/ttyUSB0 -it ghcr.io/esphome/esphome run air-fablab.yaml`

## Cablaggio MH-Z19 (`esp8266-mhz19.yaml`)

NodeMCU v2 (ESP8266) + MH-Z19C versione pin (case argentato, PCB "CO2-C8 V4").
Nessuna scritta sui pin: si riconoscono dalla fila da 4 e da quella da 5.
Pin contati partendo dal lato della scritta "CO2-C8 V4" (vale con il sensore in
qualsiasi verso). Fonte: Winsen MH-Z19C manual v1.2, Fig. 3.

![Pinout MH-Z19C](docs/mhz19c-pinout.jpg)

| Fila | Pin (dal lato "CO2-C8 V4") | NodeMCU | Note |
|---|---|---|---|
| 4 pin | 1° Vin | **VU** (5V diretti da USB) | il sensore vuole 5.0 ± 0.1 V. **Non** Vin (su questa NodeMCU v3 era quasi a 0) né 3V3 |
| 4 pin | 2° GND | G | |
| 4 pin | 3° AOT, 4° PWM | — | scollegati |
| 5 pin | 1° Vo | — | scollegato |
| 5 pin | 2° Rx | D5 (GPIO14) | TX/RX **incrociati**; logica 3.3 V |
| 5 pin | 3° Tx | D6 (GPIO12) | |
| 5 pin | 4° SR, 5° HD | — | scollegati (HD a GND per 7 s = zero calibration) |

LED allarme CO2 (anodo al pin, catodo → resistenza 220–330 Ω → GND):

| LED | NodeMCU | Soglia |
|---|---|---|
| giallo | D1 (GPIO5) | ≥ 1000 ppm |
| rosso | D2 (GPIO4) | ≥ 1500 ppm |

Il sensore impiega ~3 min per letture stabili. Calibrazione manuale: 20 min all'aperto,
poi bottone "Calibrate CO2 to 400 ppm" (web UI / Home Assistant).

Segreti extra in `secrets.yaml`: `mhz19_sensor_community_id`, `mhz19_open_sensor_box_id`,
`mhz19_open_sensor_id`, `mhz19_opensense_token`.

## Riferimenti

- [ESPHome Web Server](https://esphome.io/components/web_server/) - componente web server per esporre i dati dei sensori
- [ESPHome PMSx003 Sensor](https://esphome.io/components/sensor/pmsx003/) - componente per il sensore di particolato Plantower
- [Plantower PMS5003 - Manuale (PDF)](https://www.aqmd.gov/docs/default-source/aq-spec/resources-page/plantower-pms5003-manual_v2-3.pdf) - datasheet del sensore PMS5003
- [ESP32-C6 Super Mini](https://www.espboards.dev/esp32/esp32-c6-super-mini/) - scheda ESP32-C6 utilizzata nel progetto

Credenziali (WiFi, Home Assistant): `CREDENTIALS.md`, non versionato. Segreti ESPHome in `secrets.yaml`, non versionato.
