# AriaAlFabLabSensors

Sensori per la misura di qualità dell'aria al FabLab: schede ESPHome che
mandano i dati a Home Assistant, più l'app web Airò (`app/`).

## Indice

- [Schede](#schede)
- [Configurazione e flash](#configurazione-e-flash)
- [NodeMCU-32S: attenzione ai pin](#nodemcu-32s-attenzione-ai-pin)
- Schede: [esp32-aria](#esp32-aria) ·
  [esp8266-scd40](#esp8266-scd40) · [esp8266-c8](#esp8266-c8) ·
  [esp32-sgp](#esp32-sgp) · [esp32-mics4514](#esp32-mics4514)
- [Cosa vedono i sensori (stampa 3D)](#cosa-vedono-i-sensori-stampa-3d)
- [Dati: Home Assistant e app](#dati-home-assistant-e-app)
- [Riferimenti](#riferimenti)

## Schede

| File | Scheda | Sensori | Misura |
|---|---|---|---|
| [`esp32-aria.yaml`](#esp32-aria) | NodeMCU-32S | SDS011, SCD40, GY-SGP30 | PM2.5/PM10, CO2, temperatura, umidità, TVOC, eCO2 |
| [`esp8266-scd40.yaml`](#esp8266-scd40) | NodeMCU v2 (ESP8266) | SCD40 | CO2, temperatura, umidità |
| [`esp8266-c8.yaml`](#esp8266-c8) | NodeMCU v3 LoLin (ESP8266) | CO2-C8 V4 | CO2 |
| [`esp32-sgp.yaml`](#esp32-sgp) | NodeMCU-32S | GY-SGP30, SGP41 | eCO2, TVOC, indice VOC, indice NOx |
| [`esp32-mics4514.yaml`](#esp32-mics4514) | NodeMCU-32S | MiCS-4514, SDS011, AHT20+BMP280 | CO e NO2 stimati, PM2.5/PM10, temperatura, umidità, pressione |

Altri file:

- `web/co2.js`: pagina web con la CO2 a tutto schermo (schede SCD40 e C8).
- `docs/ha-webhook.md`: ricevere i dati in Home Assistant da qualsiasi rete.
- `app/`: app web Airò, vedi [`app/README.md`](app/README.md).

## Configurazione e flash

### Segreti

In `secrets.yaml` (non versionato):

| Segreto | Schede |
|---|---|
| `wifi_ssid`, `wifi_password` | tutte |
| `ha_webhook_aria`, `ha_webhook_scd40`, `ha_webhook_c8`, `ha_webhook_sgp`, `ha_webhook_esp32` | una per scheda, vedi [`docs/ha-webhook.md`](docs/ha-webhook.md) |
| `sensor_community_id`, `open_sensor_box_id`, `open_sensor_id`, `opensense_token` | `esp8266-scd40` |
| `c8_sensor_community_id`, `c8_open_sensor_box_id`, `c8_open_sensor_id`, `c8_opensense_token` | `esp8266-c8` (upload disattivati) |

### Flash

Scarica l'immagine ESPHome per Docker:

`docker pull ghcr.io/esphome/esphome`

Prima volta, via USB (da questa cartella):

`docker run --rm --privileged -v "${PWD}":/config --device=/dev/ttyUSB0 -it ghcr.io/esphome/esphome run <scheda>.yaml --device /dev/ttyUSB0`

Quando la scheda è già in rete, aggiornamento via Wi-Fi (OTA), senza cavo né
pulsanti:

`docker run --rm --net=host -v "${PWD}":/config -it ghcr.io/esphome/esphome run <scheda>.yaml --device <ip-della-scheda>`

Il flash via USB serve solo la prima volta o se la scheda non entra in Wi-Fi
(per es. password cambiata in `secrets.yaml` dopo l'ultimo flash: nel log
seriale `4-Way Handshake Timeout`, poi `Association Failed`).

### Flash via USB: se resta su "Connecting……"

Alcune schede (la NodeMCU-32S della MiCS-4514) non entrano da sole in modalità
download. Mettercela a mano, mentre esptool è su "Connecting":

1. tenere premuto **IO0** (il pulsante BOOT);
2. premere e rilasciare **EN** (reset);
3. rilasciare **IO0**.

Se il flash si interrompe a metà (`The chip stopped responding`) o nel log del
kernel compaiono errori USB (`urb status: -71`):

- **scollegare il 5V dei sensori** (SDS011, MiCS-4514): ventola e riscaldatore
  sottraggono corrente durante la scrittura della flash;
- collegare la scheda **direttamente al portatile**, non a un hub, con un cavo
  corto;
- staccare e riattaccare il cavo USB, poi ripetere la sequenza IO0/EN.

Un flash interrotto cancella l'inizio della flash: la scheda non si avvia più
finché un flash non va a buon fine, ma la modalità download resta sempre
disponibile, quindi basta ripetere.

## NodeMCU-32S: attenzione ai pin

Vale per `esp32-aria`, `esp32-sgp` ed `esp32-mics4514`.

- Le etichette sono **solo sul retro**: a scheda dritta le file sono
  specchiate. 5V è l'ultimo pin della fila sinistra, lato USB.
- **CMD** (accanto a 5V) sembra "GND" ma è un pin della flash: collegarci GND o
  5V blocca l'avvio (reset continui con `flash read err` nel log seriale, I2C
  bloccato). Lo stesso vale per SD2, SD3, CLK, SD0, SD1.
- Prova col tester: rispetto al guscio metallico dell'USB un vero GND dà 0 V,
  CMD dà 3.3 V.

## esp32-aria

`esp32-aria.yaml`: NodeMCU-32S con SDS011 (polveri sottili) + SCD40 (CO2,
temperatura, umidità) + GY-SGP30 (TVOC, eCO2). Un LED per sensore più un LED di
stato della scheda. Ogni modulo arriva con un connettore da 5 fili.

### Cablaggio

| Modulo | Pin modulo | ESP32 | Note |
|---|---|---|---|
| 1 SDS011 | GND / 5V | GND / **5V** (VIN) | serve 5 V: a 3.3 V risponde ma la ventola gira piano e le letture sono sballate |
| 1 SDS011 | TXD / RXD | GPIO16 (RX2) / GPIO17 (TX2) | incrociati; logica 3.3 V |
| 1 LED PM | | GPIO25 | |
| 2 SCD40 | GND / VCC | GND / 3V3 | indirizzo 0x62 |
| 2 SCD40 | SDA / SCL | GPIO21 / GPIO22 | |
| 2 LED CO2 | | GPIO26 | |
| 3 GY-SGP30 | GND / VIN | GND / 3V3 | indirizzo 0x58 |
| 3 GY-SGP30 | SDA / SCL | GPIO21 / GPIO22 | in parallelo all'SCD40 |
| 3 LED VOC | | GPIO27 | |
| LED ESP | | GPIO33 | |

GPIO33, 25, 26, 27 sono vicini sulla fila sinistra e non sono pin di boot.
Vedi anche [NodeMCU-32S: attenzione ai pin](#nodemcu-32s-attenzione-ai-pin).

### LED

Cablaggio: 3V3 → resistenza 220–330 Ω → anodo, catodo → pin (acceso con pin a
LOW, `inverted: true` nel YAML).

| LED | Acceso quando |
|---|---|
| PM | PM2.5 ≥ 25 µg/m³ |
| CO2 | CO2 ≥ 1000 ppm |
| VOC | TVOC ≥ 660 ppb |
| ESP | **fisso** = Wi-Fi connesso e tutti e tre i sensori hanno letto di recente; **lampeggia** = in avvio, senza Wi-Fi o un sensore non risponde (controllarne i fili) |

Soglie modificabili in `substitutions` in cima al YAML.

### Note

- **SDS011**: legge ogni 5 minuti (si accende 30 s prima). Dopo l'avvio il LED
  ESP lampeggia finché non arriva la prima lettura.
- **SGP30**: compensato con umidità e temperatura dell'SCD40. eCO2 è una stima
  dai VOC: la CO2 vera è quella dell'SCD40. Baseline in flash, ~12 h per
  stabilizzarsi su un sensore nuovo.
- **Calibrazione CO2**: come per [`esp8266-scd40`](#esp8266-scd40) (3+ minuti
  all'aperto, poi il pulsante **"Calibrate CO2 to 430 ppm (outdoor air)"**).
- **Flash via USB**: scollegare prima il 5V dell'SDS011.
- **Upload**: webhook Home Assistant ogni 60 s (`ha_webhook_aria`).

## esp8266-scd40

`esp8266-scd40.yaml`: NodeMCU v2 (ESP8266) + Sensirion SCD40 (CO2 NDIR
fotoacustico, più temperatura e umidità) su I2C.

### Cablaggio

| Sensore | Pin sensore | NodeMCU | Note |
|---|---|---|---|
| SCD40 | VCC / GND | 3V3 / G | alimentazione non indicata nel YAML: da verificare sulla scheda |
| SCD40 | SDA / SCL | D2 (GPIO4) / D1 (GPIO5) | indirizzo 0x62 |

### LED

LED allarme CO2, collegati al contrario rispetto al C8 (3V3 → resistenza →
anodo, catodo → pin): il pin assorbe corrente, il LED si accende con pin a LOW.
Così D3 (GPIO0, pin di boot) resta alto all'avvio.

| LED | NodeMCU | Soglia |
|---|---|---|
| LED 1 | D3 (GPIO0) | ≥ 1000 ppm |
| LED 2 | D5 (GPIO14) | ≥ 1500 ppm (si aggiunge al LED 1) |

LED blu sulla scheda (D4): **fisso** = Wi-Fi connesso e lettura CO2 negli ultimi
3 minuti; **lampeggia** = in avvio, senza Wi-Fi o sensore bloccato.

### Note

- **Lettura**: l'SCD40 legge ogni 60 s.
- **Calibrazione**: tenere il sensore 3+ minuti all'aperto (all'ombra, senza
  nessuno che ci respiri vicino), poi premere **"Calibrate CO2 to 430 ppm
  (outdoor air)"** nella pagina web.
- **Pagina web**: CO2 a tutto schermo (`web/co2.js`); il link "details" apre
  l'interfaccia standard di ESPHome. In pagina anche motivo dell'ultimo
  riavvio, uptime, heap libero.
- **Upload**: sensor.community ogni 145 s (CO2, temperatura, umidità),
  openSenseMap (CO2), webhook Home Assistant ogni 60 s (`ha_webhook_scd40`).

## esp8266-c8

`esp8266-c8.yaml`: NodeMCU v3 LoLin (ESP8266) + sensore NDIR "CO2-C8 V4" (case
argentato, stesso formato di un MH-Z19C ma **non** compatibile: niente comandi
MH-Z19, invia da solo un frame da 16 byte al secondo, `42 4D … HI LO … CS`,
CO2 = byte 6-7). Quindi basta un filo dati: Tx del sensore → D6. Il componente
`mhz19` di ESPHome non funziona; il frame è letto da un parser nel YAML.

### Cablaggio

Pin contati partendo dal lato della scritta "CO2-C8 V4". Verificati sul campo
(il pinout Winsen MH-Z19C **non** vale per la fila da 5).

![Pinout CO2-C8](docs/co2-c8-pinout.jpg)

| Fila | Pin (dal lato "CO2-C8 V4") | NodeMCU | Note |
|---|---|---|---|
| 4 pin | 1° Vin | **VU** (5V diretti da USB) | **non** Vin (su questa NodeMCU v3 è quasi a 0) né 3V3 |
| 4 pin | 2° GND | G | |
| 5 pin | 3° (centrale) Tx | D6 (GPIO12) | logica 3.3 V |
| altri | — | — | scollegati. 1° della fila da 5 sta a 3.3 V: non metterlo a GND |

### LED

LED allarme CO2 (anodo al pin, catodo → resistenza 220–330 Ω → GND):

| LED | NodeMCU | Soglia |
|---|---|---|
| giallo | D1 (GPIO5) | ≥ 1000 ppm |
| rosso | D2 (GPIO4) | ≥ 1500 ppm |

### Note

- **Valore**: media degli ultimi 60 s.
- **Pagina web**: la stessa CO2 a tutto schermo della SCD40 (`web/co2.js`).
- **Upload**: webhook Home Assistant ogni 60 s (`ha_webhook_c8`).
  sensor.community e openSenseMap disattivati (commentati in fondo al YAML):
  per attivarli servono i segreti `c8_*` (vedi [Segreti](#segreti)).

## esp32-sgp

`esp32-sgp.yaml`: NodeMCU-32S con GY-SGP30 (eCO2, TVOC) + SGP41 (indice VOC,
indice NOx), tutti e due sullo stesso bus I2C.

### Cablaggio

| Sensore | Pin sensore | ESP32 | Note |
|---|---|---|---|
| GY-SGP30 | VIN / GND | 3V3 / GND | indirizzo 0x58 |
| GY-SGP30 | SDA / SCL | GPIO21 / GPIO22 | |
| SGP41 | VIN / GND | 3V3 / GND | indirizzo 0x59 |
| SGP41 | SDA / SCL | GPIO21 / GPIO22 | in parallelo all'SGP30 |

**GND dei sensori: non usare il pin accanto a 5V** (è CMD, vedi
[NodeMCU-32S: attenzione ai pin](#nodemcu-32s-attenzione-ai-pin)).

### Note

- **SGP30**: eCO2 è stimato dai VOC, **non** è una misura di CO2 (per quella
  serve un NDIR come SCD40 o C8). I primi 15 s dà 400 ppm / 0 ppb. La baseline
  si salva in flash ogni ora; su un sensore nuovo servono ~12 h per stabilizzarla.
- **SGP41**: indici relativi, non concentrazioni. VOC 100 = media recente della
  stanza (>100 peggio), NOx 1 = pulito. Valori utili dopo ~1 h (VOC) e alcune ore
  (NOx).
- Nessun sensore di temperatura/umidità sulla scheda: niente compensazione
  dell'umidità.
- **Upload**: webhook Home Assistant ogni 60 s (`ha_webhook_sgp`).

## esp32-mics4514

`esp32-mics4514.yaml`: NodeMCU-32S con MiCS-4514 + SDS011 (polveri sottili) +
modulo AHT20+BMP280 (temperatura, umidità, pressione).

### Cablaggio

| Sensore | Pin sensore | ESP32 | Note |
|---|---|---|---|
| MiCS-4514 | VCC / GND | 5V / GND | PRE scollegato |
| MiCS-4514 | RED / NOX | GPIO35 / GPIO34 | ciascuno tramite partitore 10k/10k |
| SDS011 | 5V | **5V** (VIN) | serve 5 V, non 3V3 |
| SDS011 | GND | GND | |
| SDS011 | TXD | GPIO16 (RX2) | logica 3.3 V |
| SDS011 | RXD | GPIO17 (TX2) | serve per mettere in pausa ventola e laser |
| AHT20+BMP280 | VIN / GND | 3V3 / GND | |
| AHT20+BMP280 | SDA / SCL | GPIO21 / GPIO22 | indirizzi 0x38 (AHT20), 0x77 (BMP280; 0x76 su alcuni moduli, vedi scan I2C nel log) |

Vedi anche [NodeMCU-32S: attenzione ai pin](#nodemcu-32s-attenzione-ai-pin).
Se una resistenza del partitore non arriva a GND il pin riceve fino a 5 V e la
lettura supera i 5 V (ADC saturo): da correggere subito.

### MiCS-4514

Due sensori a ossido metallico riscaldati nello stesso contenitore:

- **RED**: gas riducenti (CO, etanolo, H2, NH3, CH4, VOC).
- **NOX**: gas ossidanti (NO2).

Catena: volt lato sensore (`multiply: 2.0` compensa il partitore, media 60 s)
→ resistenza del sensore Rs (resistenze di carico sulla scheda: 47k RED, 22k NOX,
codici SMD 473 / 223, in parallelo col partitore da 20k) → Rs/R0 → ppm stimati
(curve MiCS-6814 della libreria Seeed: CO = 4.385·(Rs/R0)^-1.179,
NO2 = (Rs/R0)^1.007 / 6.855).

R0 è la Rs in aria pulita: impostata in automatico 10 minuti dopo il primo avvio
e salvata in flash. Dopo ~24 h di funzionamento in aria pulita premere il
pulsante **"MiCS calibrate R0 (clean air)"** nella pagina web.

**I ppm sono stime** (errore di un fattore 2 o più): utili per le variazioni,
non come valori assoluti. Il riscaldatore ha bisogno di qualche minuto prima di
letture sensate (24 h+ di burn-in per valori stabili). Prova rapida: alito o
alcol vicino al sensore, RED deve cambiare in pochi secondi.

### Note

- **SDS011**: misura ogni 5 minuti (si accende 30 s prima della lettura) per
  allungare la vita del laser.
- **Flash via USB**: scollegare prima il 5V di SDS011 e MiCS-4514; per la
  modalità download vedi [Flash via USB](#flash-via-usb-se-resta-su-connecting).
- **Upload**: webhook Home Assistant ogni 60 s (`ha_webhook_esp32`).

## Cosa vedono i sensori (stampa 3D)

| Sensore | Misura | Stampa 3D |
|---|---|---|
| SGP30 (TVOC) | VOC totali, ppb relativi | **il più utile**: reagisce allo stirene dell'ABS in meno di un minuto. Valore relativo (baseline automatica), utile per le variazioni |
| SDS011 (PM2.5/PM10) | particelle ≥ 0.3 µm, ogni 5 min | quasi cieco: le stampanti emettono soprattutto particelle ultrafini (< 0.1 µm). Un PM10 che sale con PM2.5 fermo è polvere (persone, spostamenti), non la stampa |
| SCD40 (CO2) | CO2 reale | non riguarda la stampa: misura le persone e il ricambio d'aria |

## Dati: Home Assistant e app

- **Home Assistant**: ogni scheda fa un `POST` a un webhook di HA ogni 60 s,
  così i dati arrivano da qualsiasi rete. Configurazione in
  [`docs/ha-webhook.md`](docs/ha-webhook.md).
- **App Airò**: https://fablabtorino.github.io/aria/, legge i sensori da HA.
  Setup e deploy in [`app/README.md`](app/README.md).
- **Pagina web della scheda**: ogni scheda espone l'interfaccia ESPHome sul
  suo IP (porta 80).

## Riferimenti

- [ESPHome Web Server](https://esphome.io/components/web_server/)
- Componenti ESPHome usati:
  [SDS011](https://esphome.io/components/sensor/sds011/) ·
  [SCD4X](https://esphome.io/components/sensor/scd4x/) ·
  [SGP30](https://esphome.io/components/sensor/sgp30/) ·
  [SGP4x](https://esphome.io/components/sensor/sgp4x/) ·
  [AHT10/AHT20](https://esphome.io/components/sensor/aht10/) ·
  [BMP280](https://esphome.io/components/sensor/bmp280/)
- [Wiring the MiCS-4514](https://claude.ai/artifact/MAE24was7vLtyxyCMvfCsm)
