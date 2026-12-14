# Cómo personalizar tu página de felicitación 🌸

¡Tu página en estilo **Rosa Romántico & Scrapbook** ya está lista!

## Forma rápida (desde la misma página)
1. Abre `index.html` haciendo doble clic en él.
2. Haz clic en **Abrir mi regalo**.
3. En la esquina inferior derecha verás un botón discreto que dice **Personalizar**.
4. Desde ahí puedes cambiar el nombre, el mensaje, la firma y cargar fotos/videos de prueba para ver cómo queda, o descargar tu nuevo `config.js`.

## Cómo agregar tus fotos y videos reales (para compartirla)
1. Copia tus fotos dentro de la carpeta `media/fotos/` (por ejemplo: `foto1.jpg`, `foto2.png`, `viaje.jpeg`).
2. Copia tus videos dentro de la carpeta `media/videos/` (por ejemplo: `video1.mp4`, `saludo.mp4`).
3. *(Opcional)* Si quieres una canción especial de fondo, copia un `.mp3` como `media/musica.mp3`.
4. Abre el archivo `config.js` con el Bloc de notas, VS Code o cualquier editor, y cambia:
   - `nombre`, `titulo`, `carta` (tu mensaje lindo) y `firma`.
   - En `fotos` y `videos`, pon los nombres exactos de tus archivos (puedes añadir tantos como quieras copiando un bloque `{ ... }`).
   - Cuando termines y vayas a enviarle la página, cambia `mostrarBotonPersonalizar: true` a `false` en `config.js`.

## Cómo compartirla con tu amiga
- Puedes subir toda esta carpeta gratis a **Netlify Drop** (`app.netlify.com/drop`), **Vercel** o **GitHub Pages** para obtener un enlace y enviárselo por WhatsApp.
