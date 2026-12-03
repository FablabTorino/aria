# AriaAlFabLabSensors
Sensori per la misura di qualità dell'aria al FabLab

## Esphome setup

Scarica immagine esphome per docker

`docker pull ghcr.io/esphome/esphome`

Poi da questa cartella flasha l'esp32 con

`docker run --rm --privileged -v "${PWD}":/config --device=/dev/ttyUSB0 -it ghcr.io/esphome/esphome run air-fablab.yaml`

## Cablaggio sensore CO2-C8 (`esp8266-c8.yaml`)

NodeMCU v3 LoLin (ESP8266) + sensore NDIR "CO2-C8 V4" (case argentato, stesso
formato di un MH-Z19C ma **non** compatibile: niente comandi MH-Z19, invia da solo
un frame da 16 byte al secondo, `42 4D … HI LO … CS`, CO2 = byte 6-7).
Quindi basta un filo dati: Tx del sensore → D6. Il componente `mhz19` di ESPHome
non funziona; il frame è letto da un parser nel YAML.

Pin contati partendo dal lato della scritta "CO2-C8 V4". Verificati sul campo
(il pinout Winsen MH-Z19C **non** vale per la fila da 5).

![Pinout CO2-C8](docs/co2-c8-pinout.jpg)

| Fila | Pin (dal lato "CO2-C8 V4") | NodeMCU | Note |
|---|---|---|---|
| 4 pin | 1° Vin | **VU** (5V diretti da USB) | **non** Vin (su questa NodeMCU v3 è quasi a 0) né 3V3 |
| 4 pin | 2° GND | G | |
| 5 pin | 3° (centrale) Tx | D6 (GPIO12) | logica 3.3 V |
| altri | — | — | scollegati. 1° della fila da 5 sta a 3.3 V: non metterlo a GND |

LED allarme CO2 (anodo al pin, catodo → resistenza 220–330 Ω → GND):

| LED | NodeMCU | Soglia |
|---|---|---|
| giallo | D1 (GPIO5) | ≥ 1000 ppm |
| rosso | D2 (GPIO4) | ≥ 1500 ppm |

Il valore pubblicato è la media degli ultimi 60 s.

Upload sensor.community / openSenseMap disattivati (commentati in fondo al YAML).
Per attivarli: segreti `c8_sensor_community_id`, `c8_open_sensor_box_id`,
`c8_open_sensor_id`, `c8_opensense_token` in `secrets.yaml`.

## Riferimenti

- [ESPHome Web Server](https://esphome.io/components/web_server/) - componente web server per esporre i dati dei sensori
- [ESPHome PMSx003 Sensor](https://esphome.io/components/sensor/pmsx003/) - componente per il sensore di particolato Plantower
- [Plantower PMS5003 - Manuale (PDF)](https://www.aqmd.gov/docs/default-source/aq-spec/resources-page/plantower-pms5003-manual_v2-3.pdf) - datasheet del sensore PMS5003
- [ESP32-C6 Super Mini](https://www.espboards.dev/esp32/esp32-c6-super-mini/) - scheda ESP32-C6 utilizzata nel progetto

Credenziali (WiFi, Home Assistant): `CREDENTIALS.md`, non versionato. Segreti ESPHome in `secrets.yaml`, non versionato.
