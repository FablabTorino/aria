# AriaAlFabLabSensors

Misura della qualità dell'aria al FabLab. Una scheda ESP32 con firmware
ESPHome (`esp32-aria.yaml`) legge polveri sottili (PMS5003), CO2, temperatura e
umidità (SCD41) e composti organici volatili (SGP30), e segnala i superamenti
di soglia con dei LED. Ogni 60 s manda le letture via webhook a Home Assistant,
che le raccoglie da qualsiasi rete e ne tiene lo storico. L'app web Airò
(`app/`, https://fablabtorino.github.io/aria/) legge i dati da Home Assistant
e li mostra sul telefono. Ogni scheda ha anche una pagina web locale (ESPHome)
sul suo IP.

```
sensori → esp32-aria ──webhook 60 s──→ Home Assistant ──API──→ app Airò
              └─ LED di soglia, pagina web locale
```

Altre schede di prova (solo CO2, MiCS-4514, SGP41, …):
[`docs/altre-schede.md`](docs/altre-schede.md).

## Scheda esp32-aria

NodeMCU-32S con PMS5003 (polveri sottili) + SCD41 (CO2, temperatura, umidità) +
GY-SGP30 (TVOC, eCO2). Un LED per sensore più un LED di stato della scheda.
Ogni modulo arriva con un connettore da 5 fili.

### Cablaggio

![Schema elettrico di esp32-aria](docs/schema-esp32-aria.svg)

| Modulo | Pin modulo | ESP32 | Note |
|---|---|---|---|
| 1 GY-SGP30 | GND / VIN | GND / 3V3 | indirizzo 0x58 |
| 1 GY-SGP30 | SDA / SCL | GPIO22 / GPIO21 | in parallelo all'SCD41 |
| 1 LED VOC | | GPIO27 | |
| 2 SCD41 | GND / VCC | GND / 3V3 | indirizzo 0x62 |
| 2 SCD41 | SDA / SCL | GPIO22 / GPIO21 | al contrario della coppia I2C abituale dell'ESP32 (SDA 21, SCL 22): la scheda è cablata così |
| 2 LED CO2 | | GPIO26 | |
| 3 PMS5003 | VCC (pin 1) / GND (pin 2) | **5V** (VIN) / GND | serve 5 V: la ventola deve dare il flusso d'aria previsto dalla calibrazione |
| 3 PMS5003 | TX (pin 5) / RX (pin 4) | GPIO16 (RX2) / GPIO17 (TX2) | incrociati; logica 3.3 V. RX serve per mettere in standby ventola e laser |
| 3 PMS5003 | SET (pin 3) / RESET (pin 6) | scollegati | pull-up interni: il sensore resta acceso |
| 3 LED PM | | GPIO25 | |
| LED ESP | | GPIO33 | |

### LED

Cablaggio:

- PM (giallo) ed ESP (rosso): alimentazione (5V per PM, 3V3 per ESP) →
  resistenza 220 Ω → anodo, catodo → pin; acceso con pin a LOW (`inverted:
  true` nel YAML).
- CO2 (blu) e VOC (verde): pin → anodo, catodo → GND; acceso con pin a HIGH.

Stato attuale: solo il LED PM (giallo) ha la
resistenza; ESP (rosso), CO2 (blu) e VOC (verde) ne sono privi, da aggiungere;
nel frattempo `drive_strength: 5mA` nel YAML limita la corrente dei loro pin.

| LED | Acceso quando |
|---|---|
| PM | PM2.5 ≥ 25 µg/m³ |
| CO2 | CO2 ≥ 1000 ppm |
| VOC | TVOC ≥ 660 ppb |
| ESP | **fisso** = Wi-Fi connesso e tutti e tre i sensori hanno letto di recente; **lampeggia** = in avvio, senza Wi-Fi o un sensore non risponde (controllarne i fili) |
| Blu sulla scheda (GPIO2) | Wi-Fi connesso. Con questo acceso e ESP che lampeggia, il problema è un sensore |

Soglie modificabili in `substitutions` in cima al YAML.

### Sensori

- **PMS5003**: legge ogni 5 minuti (si accende 30 s prima, poi torna in
  standby, per allungare la vita di ventola e laser). Ingresso e uscita
  dell'aria sono sullo stesso lato: lasciarlo libero, lontano dalle pareti
  della scatola. Dopo l'avvio il LED ESP lampeggia finché non arriva la prima
  lettura.
- **SCD41**: la CO2 vera. Calibrazione: tenere la scheda 3+ minuti all'aperto
  (all'ombra, senza nessuno che ci respiri vicino), poi premere **"Calibrate
  CO2 to 430 ppm (outdoor air)"** nella pagina web.
- **SGP30**: compensato con umidità e temperatura dell'SCD41. eCO2 è una stima
  dai VOC, non una misura di CO2. Baseline salvata in flash, ~12 h per
  stabilizzarsi su un sensore nuovo.

### Cosa vedono i sensori (stampa 3D)

| Sensore | Misura | Stampa 3D |
|---|---|---|
| SGP30 (TVOC) | VOC totali, ppb relativi | **il più utile**: reagisce allo stirene dell'ABS in meno di un minuto. Valore relativo (baseline automatica), utile per le variazioni |
| PMS5003 (PM1.0/PM2.5/PM10, conteggio ≥ 0.3 µm) | particelle ≥ 0.3 µm, ogni 5 min | vede poco: le stampanti emettono soprattutto particelle ultrafini (< 0.1 µm). Il conteggio ≥ 0.3 µm sale con la stampa prima che si muova il PM2.5: è quello da guardare. Un PM10 che sale con PM2.5 fermo è polvere (persone, spostamenti), non la stampa. Con umidità alta tutti i valori leggono in eccesso |
| SCD41 (CO2) | CO2 reale | non riguarda la stampa: misura le persone e il ricambio d'aria |

## Configurazione e flash

Segreti in `secrets.yaml` (non versionato):

| Segreto | Uso |
|---|---|
| `wifi_ssid`, `wifi_password` | rete Wi-Fi |
| `ha_webhook_aria` | URL del webhook Home Assistant, vedi [`docs/ha-webhook.md`](docs/ha-webhook.md) |

Le altre schede usano altri segreti: vedi [`docs/altre-schede.md`](docs/altre-schede.md).

Scarica l'immagine ESPHome per Docker:

`docker pull ghcr.io/esphome/esphome`

Prima volta, via USB (da questa cartella; **scollegare prima il 5V
del PMS5003**):

`docker run --rm --privileged -v "${PWD}":/config --device=/dev/ttyUSB0 -it ghcr.io/esphome/esphome run esp32-aria.yaml --device /dev/ttyUSB0`

Poi, con la scheda in rete, aggiornamento via Wi-Fi (OTA), senza cavo né
pulsanti:

`docker run --rm --net=host -v "${PWD}":/config -it ghcr.io/esphome/esphome run esp32-aria.yaml --device <ip-della-scheda>`

Stessi comandi per le altre schede, cambiando il file YAML. Se il flash non
parte: [Risoluzione problemi](#risoluzione-problemi).

## Dati: Home Assistant e app

- **Home Assistant**: il webhook (`POST` JSON ogni 60 s) fa arrivare i dati da
  qualsiasi rete, anche se HA non raggiunge la scheda. Configurazione in
  [`docs/ha-webhook.md`](docs/ha-webhook.md).
- **App Airò**: https://fablabtorino.github.io/aria/. Setup e deploy in
  [`app/README.md`](app/README.md).
- **Pagina web della scheda**: interfaccia ESPHome sull'IP della scheda
  (porta 80), con il pulsante di calibrazione CO2.

## Riferimenti

- [ESPHome Web Server](https://esphome.io/components/web_server/)
- Componenti ESPHome usati:
  [PMSX003](https://esphome.io/components/sensor/pmsx003/) ·
  [SCD4X](https://esphome.io/components/sensor/scd4x/) ·
  [SGP30](https://esphome.io/components/sensor/sgp30/)

## Risoluzione problemi

### La scheda non entra in Wi-Fi

Il flash via USB serve solo la prima volta o se la scheda non entra in Wi-Fi.
Tipico: password cambiata in `secrets.yaml` dopo l'ultimo flash (nel log
seriale `4-Way Handshake Timeout`, poi `Association Failed`). Rifare il flash
via USB.

### Flash via USB: resta su "Connecting……"

Alcune schede (per es. la NodeMCU-32S della MiCS-4514) non entrano da sole in
modalità download. Mettercela a mano, mentre esptool è su "Connecting":

1. tenere premuto **IO0** (il pulsante BOOT);
2. premere e rilasciare **EN** (reset);
3. rilasciare **IO0**.

### Flash via USB: si interrompe a metà

Se il flash si interrompe (`The chip stopped responding`) o nel log del kernel
compaiono errori USB (`urb status: -71`):

- **scollegare il 5V dei sensori** (PMS5003, SDS011, MiCS-4514): ventola e riscaldatore
  sottraggono corrente durante la scrittura della flash;
- collegare la scheda **direttamente al portatile**, non a un hub, con un cavo
  corto;
- staccare e riattaccare il cavo USB, poi ripetere la sequenza IO0/EN.

Un flash interrotto cancella l'inizio della flash: la scheda non si avvia più
finché un flash non va a buon fine, ma la modalità download resta sempre
disponibile, quindi basta ripetere.

### NodeMCU-32S: pin

Vale per tutte le schede ESP32 (`esp32-aria`, `esp32-sgp`, `esp32-mics4514`).

- Le etichette sono **solo sul retro**: a scheda dritta le file sono
  specchiate. 5V è l'ultimo pin della fila sinistra, lato USB.
- **CMD** (accanto a 5V) sembra "GND" ma è un pin della flash: collegarci GND o
  5V blocca l'avvio (reset continui con `flash read err` nel log seriale, I2C
  bloccato). Lo stesso vale per SD2, SD3, CLK, SD0, SD1.
- Prova col tester: rispetto al guscio metallico dell'USB un vero GND dà 0 V,
  CMD dà 3.3 V.
