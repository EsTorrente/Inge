# Una pequeña visita: tarjeta AR

## Probar en tu ordenador
    npm install
    npm run dev
La cámara funciona en `localhost`. Desde el teléfono hace falta HTTPS (usa GitHub Pages).

## Publicar en GitHub Pages
1. Crea un repositorio y sube todo el contenido de esta carpeta (incluida `.github`) a la rama `main`.
2. En el repositorio: Settings → Pages → Source: **GitHub Actions**.
3. En Actions, espera a que termine "Deploy" (o ejecútalo con "Run workflow").
4. Abre `https://TU-USUARIO.github.io/TU-REPO/` en Safari o Chrome (no dentro de WhatsApp o Instagram).

## Personalizar
Todo está en `src/config/experienceConfig.js`: mensaje, animaciones, tamaño, sensibilidad, posiciones y partículas.
El modelo está en `public/models/butterfly.glb`.

## Notas
- La cámara se procesa en el teléfono. MediaPipe va incluido en `public/mediapipe`; solo las fuentes se descargan de fuera.
- La mariposa se dibuja sobre el vídeo; los dedos no pueden taparla.
- Modelo: "Animated Butterfly" de Artistic_side, CC BY 4.0. Mantén el crédito.
