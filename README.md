# Mystery Radio Cache

## Archivos principales
- `index.html`: portada y selector de transmisiones.
- `radio.html`: interfaz de la radio retro.
- `transmissions.js`: nombre del caché, listado, frecuencias y archivos de audio.
- `app.js` y `style.css`: motor de sintonización y diseño de la radio.
- `assets/radio-mystery-logo.png`: logo.

## Añadir transmisiones
Edita `transmissions.js` y añade un objeto al array `transmissions`, con `id`, `title`, `targetFrequency`, `startFrequency`, `audio` y `tolerance`. Después añade el MP3 correspondiente dentro de `assets/`.

Las coordenadas deben estar únicamente en la locución. La interfaz no muestra una transcripción ni imprime las coordenadas en pantalla.
