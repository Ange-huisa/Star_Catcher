# STAR CATCHER 🚀

Videojuego arcade espacial desarrollado con **HTML5, CSS3 y JavaScript**. El objetivo es controlar una nave, recoger estrellas y evitar meteoritos hasta alcanzar los 200 puntos.

## Contenido del proyecto

```text
STAR-CATCHER/
├── index.html   # Página principal del videojuego
├── style.css    # Diseño y estilos
├── script.js    # Lógica, controles y sonido
├── README.md    # Información del proyecto
└── .gitignore   # Archivos que Git no necesita subir
```

## Cómo ejecutar el juego

1. Descarga o clona este repositorio.
2. Abre `index.html` en un navegador actualizado (Chrome, Edge o Firefox).
3. Pulsa **JUGAR**.

No necesita instalar dependencias ni ejecutar un servidor: es un proyecto web estático.

## Controles

| Tecla | Acción |
|---|---|
| Flechas o W, A, S, D | Mover la nave |
| P | Pausar o reanudar |
| Enter o Espacio | Iniciar / volver a jugar desde las pantallas correspondientes |

## Reglas

- Cada estrella recogida suma 10 puntos.
- Al llegar a 100 puntos se activa el nivel 2, con mayor velocidad.
- Evita los meteoritos: tienes 3 vidas.
- Al alcanzar 200 puntos completas la misión.

## Publicar gratis con GitHub Pages

1. Crea un repositorio nuevo en GitHub.
2. Sube **los archivos y carpetas que están dentro** de esta carpeta del proyecto. `index.html` debe quedar en la raíz del repositorio, al mismo nivel que `style.css` y `script.js`.
3. En el repositorio, entra a **Settings → Pages**.
4. En **Build and deployment**, selecciona **Deploy from a branch**.
5. Selecciona la rama `main` y la carpeta `/(root)`, luego pulsa **Save**.
6. Espera a que GitHub Pages publique el sitio. La dirección aparecerá en esa misma sección de Pages.

> Importante: conserva exactamente los nombres `index.html`, `style.css` y `script.js`, porque están conectados entre sí mediante rutas relativas.

## Tecnologías

- HTML5
- CSS3
- JavaScript (Vanilla)
- Canvas API
- Web Audio API

## Nota

La tipografía se carga desde Google Fonts. Si no hay conexión a Internet, el juego puede usar las fuentes alternativas definidas por el navegador.
