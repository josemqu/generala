# Generala: el club de la mesa

La app se ve y se siente como un juego móvil: fondo violeta, piezas con volumen que parecen fichas apoyadas sobre la mesa, y amarillo reservado para la acción principal y para quien va ganando. La planilla sigue siendo el centro; el estilo suma carácter sin restar legibilidad durante una partida presencial.

## Color y apariencia

| Rol | Claro | Oscuro |
| --- | --- | --- |
| Fondo (`--ground`) | `#5934a6` | `#211438` |
| Superficie (`--surface`) | `#fffaf0` | `#34224e` |
| Ficha (`--tile`) | `#ffffff` | `#432c63` |
| Texto (`--ink`) | `#33244d` | `#fff7eb` |
| Texto secundario | `#776780` | `#c4b4d7` |
| Acento sobre superficie | `#5934a6` | `#c8acff` |
| Barra y encabezados (`--chrome`) | `#472783` | `#1a102e` |
| Acción y líder (`--yellow`) | `#ffcf54` | `#ffcf54` |
| Canto del botón | `#c0831f` | `#c0831f` |

Colores de apoyo, iguales en ambos modos: rosa `#ff8daf`, lila `#b69aff` y menta `#7fe0c3`. Se usan en avatares, fichas de estadísticas, dados decorativos y confeti. Llevan siempre texto oscuro fijo (`#33244d`).

El fondo suma un resplandor superior y una trama de puntos muy tenue. En la primera visita se respeta la apariencia del sistema; el selector del encabezado guarda la preferencia en `generala.theme.v1`. El `theme-color` del navegador coincide con el fondo de cada modo.

## Tipografía y forma

Fredoka Variable (`@fontsource-variable/fredoka`, empaquetada por Vite, sin pedidos a terceros), con `ui-rounded` como respaldo. Títulos de 20 a 58 px en peso 700 con sombra dura inferior cuando van sobre el fondo; texto de 15 a 17 px; etiquetas en mayúsculas de 11 px con espaciado amplio. Todos los números usan cifras tabulares.

El volumen se logra con cantos sólidos (`box-shadow: 0 Npx 0 color`), nunca con sombras difusas. Paneles: radio 24 px y canto de 7 px. Botones: radio 16 a 20 px y canto de 5 px que se hunde al presionar. Los únicos degradados son el brillo del botón amarillo y el resplandor del fondo.

Los dados de la planilla y de los diálogos se dibujan con CSS (`diceFace()` en `src/app.js` y `.dice-face` en los estilos): una grilla de 3×3 puntos que se muestran según la cara. El tamaño y los colores salen de `--die`, `--die-bg`, `--pip` y `--die-edge`.

Los tres dados del inicio son modelos 3D hechos con Three.js (`src/dice3d.js`): aristas redondeadas, puntos hundidos y pintados, y caras opuestas que suman 7, como en un dado real. El módulo se carga aparte. Si no hay WebGL o falla la carga, quedan los dados de CSS.

## Estructura y navegación

El encabezado muestra la marca (dado amarillo inclinado, nombre y lema) y el selector de apariencia. Partida, Historial y Jugadores viven en una barra flotante al pie en celular, con el destino activo como ficha amarilla elevada; en escritorio pasan al encabezado como píldoras.

La aplicación ocupa `100dvh`. El contenido desplaza dentro de `.page`; durante una partida, la planilla tiene su propio desplazamiento vertical y horizontal. En celular, la barra flota sobre el contenido, y la planilla ocupa todo el ancho y sigue por detrás de ella hasta el borde inferior.

## Inicio

Titular grande, tres dados 3D (marfil, amarillo y rosa) que caen girando, en una posición al azar en cada carga, y quedan flotando y, debajo, el panel "Armá tu equipo". Cada jugador elegido es una ficha con avatar de color e inicial. Con dos o más jugadores, cada ficha se arrastra desde su manija de puntos (o con las flechas del teclado) para cambiar el orden; el primero empieza. Los habituales aparecen como píldoras para sumar con un toque. "¡A jugar!" se habilita desde dos jugadores. Desde 960 px el titular y el panel se ubican en dos columnas.

## Tanteador

- Nombres en una franja oscura fija; totales en una franja lila fija debajo.
- El máximo positivo se muestra como ficha amarilla con canto. Los empates reciben el mismo tratamiento; los ceros iniciales no destacan.
- La columna de quien tiene el turno se pinta de lila (`--turn`), con el nombre sobre `--lilac`. El turno es de quien tiene menos casilleros cargados; si hay empate, del primero en el orden de la mesa. Corregir un puntaje no cambia el turno.
- Las jugadas del 1 al 6 se identifican con su dado (con texto accesible oculto); las especiales llevan un símbolo amarillo y su nombre. Dados y símbolos miden lo mismo y comparten el eje. La columna tiene ancho fijo (102 px en celular, 122 px en pantallas anchas) y el resto se reparte entre los jugadores.
- Sin cargar: casillero hundido con `·`. Tachado: `×` en tono de alerta, con etiqueta accesible "tachado, 0 puntos".
- Durante la partida, el alto libre se reparte entre las 11 jugadas (de 45 a 54 px cada una) para evitar el desplazamiento. En celular, Abandonar y Finalizar van en el encabezado, y el título y el conteo quedan solo como texto accesible.
- Una barra amarilla muestra el avance real de casilleros completados.
- Cada botón de puntaje mide al menos 44 px en ambas dimensiones.
- El editor sube desde abajo con borde superior amarillo; las opciones son fichas grandes y la actual queda en amarillo. Corregir requiere confirmación.
- Al finalizar, el diálogo muestra cinco dados en seis (una generala) y confeti con la paleta de la app.

## Historial y jugadores

El historial muestra cada partida como una ficha compacta de unos 60 px: medalla, ganador, fecha y puntaje. Al tocarla se abren los puntajes, la planilla y la opción de eliminar. La planilla expandida reutiliza el tanteador en modo lectura. Eliminar exige confirmación.

Jugadores presenta cuatro fichas de color con los totales y un ranking con medallas de oro, plata y bronce para los tres primeros. Los valores salen de las partidas locales; no se inventan estadísticas.

## Movimiento

Dados que flotan y ruedan a otra cara al pasar el cursor o tocarlos, estrellas que titilan, rebote al abrir editor, diálogos y avisos, y botones que se hunden. Al cambiar de pestaña, la ficha amarilla se desliza hasta el nuevo destino en 220 ms. Con movimiento reducido se desactivan las animaciones decorativas, el confeti y las transiciones.

## Accesibilidad y persistencia

Foco visible (amarillo sobre el fondo, acento sobre las superficies), controles táctiles de al menos 44 px, etiquetas completas para celdas y acciones, fondo inerte durante diálogos y ciclo de teclado dentro de ellos. Se mantiene la clave de datos `generala.club.v1`; el rediseño no migra ni elimina partidas.
